//! Simple HTTP server for browser-based model testing.

use anyhow::Result;
use candle_core::{Device, Tensor};
use serde::{Deserialize, Serialize};
use std::io::{Read, Write};
use std::net::{TcpListener, TcpStream};
use std::sync::Arc;
use std::time::Instant;

use crate::auth::{Credentials, Sessions};
use crate::model::TinyTransformer;

#[derive(Deserialize)]
struct LoginRequest {
    username: String,
    password: String,
}

#[derive(Deserialize)]
struct GenerateRequest {
    prompt: String,
    max_tokens: Option<usize>,
    temperature: Option<f64>,
    top_k: Option<usize>,
    seed: Option<u64>,
}

#[derive(Serialize)]
struct GenerateResponse {
    text: String,
    tokens: usize,
    model: String,
    elapsed_ms: u128,
}

#[derive(Serialize)]
struct StatusResponse {
    model: String,
    parameters: usize,
    context_length: usize,
    tokenizer: String,
    status: String,
}

pub struct ServerState {
    pub model: TinyTransformer,
    pub tokenizer: tokenizers::Tokenizer,
    pub model_name: String,
    pub parameter_count: usize,
    pub tokenizer_name: String,
    pub credentials: Credentials,
    pub sessions: Sessions,
}

const SESSION_TTL_SECS: u64 = 60 * 60 * 12;

impl ServerState {
    pub fn new(
        model: TinyTransformer,
        tokenizer: tokenizers::Tokenizer,
        model_name: String,
        parameter_count: usize,
        tokenizer_name: String,
        credentials: Credentials,
    ) -> Self {
        Self {
            model,
            tokenizer,
            model_name,
            parameter_count,
            tokenizer_name,
            credentials,
            sessions: Sessions::new(SESSION_TTL_SECS),
        }
    }
}

pub fn run_server(state: Arc<ServerState>, port: u16) -> Result<()> {
    let listener = TcpListener::bind(format!("127.0.0.1:{port}"))?;
    println!("Jeff test server listening on http://127.0.0.1:{port}");

    for stream in listener.incoming() {
        match stream {
            Ok(stream) => {
                let state = Arc::clone(&state);
                std::thread::spawn(move || {
                    if let Err(e) = handle_connection(stream, &state) {
                        eprintln!("Connection error: {e}");
                    }
                });
            }
            Err(e) => eprintln!("Accept error: {e}"),
        }
    }
    Ok(())
}

fn handle_connection(mut stream: TcpStream, state: &ServerState) -> Result<()> {
    let mut buffer = [0u8; 65536];
    let n = stream.read(&mut buffer)?;
    let request = String::from_utf8_lossy(&buffer[..n]).into_owned();

    let first_line = request.lines().next().unwrap_or("");
    let parts: Vec<&str> = first_line.split_whitespace().collect();
    if parts.len() < 2 {
        return Ok(());
    }
    let method = if parts[0] == "HEAD" { "GET" } else { parts[0] };
    // Route on the path only; query strings are cache-busters, not routes.
    let path = parts[1].split('?').next().unwrap_or(parts[1]);
    let session = session_cookie(&request);
    let authed = session
        .as_deref()
        .map(|t| state.sessions.valid(t))
        .unwrap_or(false);

    // Public routes: login page, login API, fonts.
    match (method, path) {
        ("GET", "/login") => {
            return if authed {
                write_all(&mut stream, &redirect("/"))
            } else {
                write_all(&mut stream, &serve_login())
            }
        }
        ("POST", "/api/login") => {
            let req: LoginRequest = match parse_body(&request) {
                Ok(r) => r,
                Err(e) => return write_all(&mut stream, &bad_request(&e.to_string())),
            };
            if state.credentials.verify(&req.username, &req.password) {
                let token = state.sessions.create();
                let cookie = format!(
                    "jeff_session={token}; Path=/; HttpOnly; SameSite=Lax; Max-Age={SESSION_TTL_SECS}"
                );
                return write_all(&mut stream, &json_with_cookie("{\"ok\":true}", &cookie));
            }
            return write_all(
                &mut stream,
                &unauthorized_json("Invalid username or password"),
            );
        }
        ("POST", "/api/logout") => {
            if let Some(token) = session.as_deref() {
                state.sessions.revoke(token);
            }
            return write_all(&mut stream, &clear_cookie_response());
        }
        ("GET", p) if p.starts_with("/fonts/") => {}
        ("GET", "/jeff.png") => {}
        ("GET", "/asciify-login.js") => {}
        ("GET", "/asciify-chat.js") => {}
        _ => {
            if !authed {
                // Browsers get the login page; API clients get 401.
                if path.starts_with("/api/") {
                    return write_all(&mut stream, &unauthorized_json("Authentication required"));
                }
                return write_all(&mut stream, &redirect("/login"));
            }
        }
    }

    match (method, path) {
        ("GET", "/") => write_all(&mut stream, &serve_html()),
        ("GET", "/jeff.png") => write_all(
            &mut stream,
            &serve_image(include_bytes!("../../web/jeff.png")),
        ),
        ("GET", "/asciify-login.js") => write_all(
            &mut stream,
            &serve_script(include_bytes!("../../web/asciify-login.js")),
        ),
        ("GET", "/asciify-chat.js") => write_all(
            &mut stream,
            &serve_script(include_bytes!("../../web/asciify-chat.js")),
        ),
        ("GET", "/fonts/OpenMono-Regular.woff2") => write_all(
            &mut stream,
            &serve_font(include_bytes!("../../web/fonts/OpenMono-Regular.woff2")),
        ),
        ("GET", "/fonts/OpenMono-Medium.woff2") => write_all(
            &mut stream,
            &serve_font(include_bytes!("../../web/fonts/OpenMono-Medium.woff2")),
        ),
        ("GET", "/fonts/OpenMono-SemiBold.woff2") => write_all(
            &mut stream,
            &serve_font(include_bytes!("../../web/fonts/OpenMono-SemiBold.woff2")),
        ),
        ("GET", "/fonts/OpenMono-Bold.woff2") => write_all(
            &mut stream,
            &serve_font(include_bytes!("../../web/fonts/OpenMono-Bold.woff2")),
        ),
        ("GET", "/api/status") => {
            let status = StatusResponse {
                model: state.model_name.clone(),
                parameters: state.parameter_count,
                context_length: state.model.config.context_length,
                tokenizer: state.tokenizer_name.clone(),
                status: "online".into(),
            };
            write_all(
                &mut stream,
                &json_response(&serde_json::to_string(&status)?),
            )
        }
        ("GET", "/api/models") => write_all(&mut stream, &json_response(&models_json(state))),
        ("GET", "/api/training") => write_all(&mut stream, &json_response(&training_json())),
        ("POST", "/api/generate") => {
            let req: GenerateRequest = match parse_body(&request) {
                Ok(r) => r,
                Err(e) => return write_all(&mut stream, &bad_request(&e.to_string())),
            };
            match generate(state, &req) {
                Ok(resp) => write_all(&mut stream, &json_response(&serde_json::to_string(&resp)?)),
                Err(e) => write_all(&mut stream, &server_error(&e.to_string())),
            }
        }
        ("POST", "/api/generate_stream") => {
            let req: GenerateRequest = match parse_body(&request) {
                Ok(r) => r,
                Err(e) => return write_all(&mut stream, &bad_request(&e.to_string())),
            };
            generate_stream(&mut stream, state, &req)
        }
        _ => write_all(&mut stream, &not_found()),
    }
}

fn parse_body<T: serde::de::DeserializeOwned>(request: &str) -> Result<T> {
    let body_start = request.find("\r\n\r\n").map(|i| i + 4).unwrap_or(0);
    Ok(serde_json::from_str(&request[body_start..])?)
}

fn header_value<'a>(request: &'a str, name: &str) -> Option<&'a str> {
    let needle = format!("{}:", name.to_ascii_lowercase());
    for line in request.lines() {
        let lower = line.to_ascii_lowercase();
        if lower.starts_with(&needle) {
            return Some(line[name.len() + 1..].trim());
        }
    }
    None
}

fn session_cookie(request: &str) -> Option<String> {
    let header = header_value(request, "Cookie")?;
    for part in header.split(';') {
        let part = part.trim();
        if let Some(v) = part.strip_prefix("jeff_session=") {
            return Some(v.to_string());
        }
    }
    None
}

fn serve_login() -> Vec<u8> {
    let html = include_str!("../../web/login.html");
    format!(
        "HTTP/1.1 200 OK\r\nContent-Type: text/html; charset=utf-8\r\nCache-Control: no-store\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{}",
        html.len(),
        html
    )
    .into_bytes()
}

fn redirect(location: &str) -> Vec<u8> {
    format!(
        "HTTP/1.1 302 Found\r\nLocation: {location}\r\nContent-Length: 0\r\nConnection: close\r\n\r\n"
    )
    .into_bytes()
}

fn json_with_cookie(body: &str, cookie: &str) -> Vec<u8> {
    format!(
        "HTTP/1.1 200 OK\r\nContent-Type: application/json\r\nCache-Control: no-store\r\nSet-Cookie: {cookie}\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{}",
        body.len(),
        body
    )
    .into_bytes()
}

fn clear_cookie_response() -> Vec<u8> {
    let body = "{\"ok\":true}";
    format!(
        "HTTP/1.1 200 OK\r\nContent-Type: application/json\r\nSet-Cookie: jeff_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{}",
        body.len(),
        body
    )
    .into_bytes()
}

fn unauthorized_json(error: &str) -> Vec<u8> {
    let body = serde_json::json!({ "error": error }).to_string();
    format!(
        "HTTP/1.1 401 Unauthorized\r\nContent-Type: application/json\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{}",
        body.len(),
        body
    )
    .into_bytes()
}

fn write_all(stream: &mut TcpStream, bytes: &[u8]) -> Result<()> {
    stream.write_all(bytes)?;
    stream.flush()?;
    Ok(())
}

// ---- sampling ----

struct Rng(u64);

impl Rng {
    fn new(seed: u64) -> Self {
        Rng(seed
            .wrapping_mul(2862933555777941757)
            .wrapping_add(3037000493)
            | 1)
    }
    fn next_u64(&mut self) -> u64 {
        let mut x = self.0;
        x ^= x << 13;
        x ^= x >> 7;
        x ^= x << 17;
        self.0 = x;
        x
    }
    fn next_f64(&mut self) -> f64 {
        (self.next_u64() >> 11) as f64 / (1u64 << 53) as f64
    }
}

fn sample_token(logits: &[f32], temperature: f64, top_k: usize, rng: &mut Rng) -> u32 {
    if logits.is_empty() {
        return 0;
    }
    if temperature <= 1e-6 {
        let mut best = 0usize;
        for (i, &v) in logits.iter().enumerate() {
            if v > logits[best] {
                best = i;
            }
        }
        return best as u32;
    }

    let mut scaled: Vec<f32> = logits
        .iter()
        .map(|&v| (v as f64 / temperature) as f32)
        .collect();

    if top_k > 0 && top_k < scaled.len() {
        let mut order: Vec<usize> = (0..scaled.len()).collect();
        order.sort_unstable_by(|&a, &b| {
            scaled[b]
                .partial_cmp(&scaled[a])
                .unwrap_or(std::cmp::Ordering::Equal)
        });
        let threshold = scaled[order[top_k - 1]];
        for v in scaled.iter_mut() {
            if *v < threshold {
                *v = f32::NEG_INFINITY;
            }
        }
    }

    let max = scaled.iter().cloned().fold(f32::NEG_INFINITY, f32::max);
    let mut sum = 0f64;
    for v in scaled.iter_mut() {
        let e = ((*v - max) as f64).exp();
        *v = e as f32;
        sum += e;
    }
    if sum <= 0.0 || !sum.is_finite() {
        return 0;
    }

    let mut r = rng.next_f64() * sum;
    for (i, &v) in scaled.iter().enumerate() {
        r -= v as f64;
        if r <= 0.0 {
            return i as u32;
        }
    }
    (scaled.len() - 1) as u32
}

fn next_logits(state: &ServerState, tokens: &[u32]) -> Result<Vec<f32>> {
    let ctx = state.model.config.context_length;
    let start = tokens.len().saturating_sub(ctx);
    let window = &tokens[start..];
    let input = Tensor::new(window, &Device::Cpu)?.unsqueeze(0)?;
    let logits = state.model.forward(&input)?;
    let t = logits.dim(1)?;
    let last = logits.narrow(1, t - 1, 1)?.squeeze(1)?.squeeze(0)?;
    Ok(last.to_vec1::<f32>()?)
}

fn decode_ids(state: &ServerState, ids: &[u32]) -> String {
    state.tokenizer.decode(ids, true).unwrap_or_default()
}

fn generate(state: &ServerState, req: &GenerateRequest) -> Result<GenerateResponse> {
    let start = Instant::now();
    let encoding = state
        .tokenizer
        .encode(req.prompt.as_str(), false)
        .map_err(|e| anyhow::anyhow!("encode: {e}"))?;
    let mut tokens: Vec<u32> = encoding.get_ids().to_vec();
    if tokens.is_empty() {
        tokens.push(1);
    }
    let prompt_len = tokens.len();

    let max_tokens = req.max_tokens.unwrap_or(100).min(500);
    let temperature = req.temperature.unwrap_or(0.8).clamp(0.0, 2.0);
    let top_k = req.top_k.unwrap_or(40);
    let seed = req.seed.unwrap_or_else(|| {
        std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_nanos() as u64)
            .unwrap_or(42)
    });
    let mut rng = Rng::new(seed);

    for _ in 0..max_tokens {
        let logits = next_logits(state, &tokens)?;
        let next = sample_token(&logits, temperature, top_k, &mut rng);
        tokens.push(next);
    }

    let text = decode_ids(state, &tokens);
    Ok(GenerateResponse {
        text,
        tokens: tokens.len().saturating_sub(prompt_len),
        model: state.model_name.clone(),
        elapsed_ms: start.elapsed().as_millis(),
    })
}

fn generate_stream(
    stream: &mut TcpStream,
    state: &ServerState,
    req: &GenerateRequest,
) -> Result<()> {
    let start = Instant::now();
    let encoding = state
        .tokenizer
        .encode(req.prompt.as_str(), false)
        .map_err(|e| anyhow::anyhow!("encode: {e}"))?;
    let mut tokens: Vec<u32> = encoding.get_ids().to_vec();
    if tokens.is_empty() {
        tokens.push(1);
    }
    let prompt_len = tokens.len();

    let max_tokens = req.max_tokens.unwrap_or(100).min(500);
    let temperature = req.temperature.unwrap_or(0.8).clamp(0.0, 2.0);
    let top_k = req.top_k.unwrap_or(40);
    let seed = req.seed.unwrap_or_else(|| {
        std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_nanos() as u64)
            .unwrap_or(42)
    });
    let mut rng = Rng::new(seed);

    stream.write_all(
        b"HTTP/1.1 200 OK\r\nContent-Type: text/event-stream\r\nCache-Control: no-store\r\nX-Accel-Buffering: no\r\nTransfer-Encoding: chunked\r\nConnection: close\r\n\r\n",
    )?;
    stream.flush()?;

    let mut prev = decode_ids(state, &tokens);
    let mut sent = 0usize;

    for _ in 0..max_tokens {
        let logits = next_logits(state, &tokens)?;
        let next = sample_token(&logits, temperature, top_k, &mut rng);
        tokens.push(next);
        sent += 1;

        let full = decode_ids(state, &tokens);
        let delta = if full.starts_with(&prev) {
            full[prev.len()..].to_string()
        } else {
            full.clone()
        };
        prev = full;

        let event = serde_json::json!({
            "delta": delta,
            "tokens_generated": sent,
            "elapsed_ms": start.elapsed().as_millis(),
        })
        .to_string();
        if write_sse(stream, &event).is_err() {
            break;
        }
        if sent >= max_tokens {
            break;
        }
    }

    let done = serde_json::json!({
        "done": true,
        "tokens": tokens.len().saturating_sub(prompt_len),
        "elapsed_ms": start.elapsed().as_millis(),
        "model": state.model_name,
        "text": decode_ids(state, &tokens),
    })
    .to_string();
    let _ = write_sse(stream, &done);
    let _ = stream.write_all(b"0\r\n\r\n");
    let _ = stream.flush();
    Ok(())
}

fn write_sse(stream: &mut TcpStream, json: &str) -> Result<()> {
    let frame = format!("data: {json}\n\n");
    stream.write_all(format!("{:x}\r\n", frame.len()).as_bytes())?;
    stream.write_all(frame.as_bytes())?;
    stream.write_all(b"\r\n")?;
    stream.flush()?;
    Ok(())
}

// ---- responses ----

fn models_json(state: &ServerState) -> String {
    let path = std::path::Path::new("models.json");
    if let Ok(text) = std::fs::read_to_string(path) {
        if serde_json::from_str::<serde_json::Value>(&text).is_ok() {
            return text;
        }
    }
    serde_json::json!({
        "current": state.model_name,
        "models": [{
            "id": state.model_name,
            "parameters": state.parameter_count,
            "context_length": state.model.config.context_length,
            "tokenizer": state.tokenizer_name,
            "status": "live",
        }]
    })
    .to_string()
}

fn training_json() -> String {
    let path = std::path::Path::new("training_status.json");
    match std::fs::read_to_string(path) {
        Ok(text) if serde_json::from_str::<serde_json::Value>(&text).is_ok() => text,
        _ => serde_json::json!({
            "run": null,
            "status": "idle",
            "updated_at": null,
        })
        .to_string(),
    }
}

fn serve_html() -> Vec<u8> {
    let html = include_str!("../../web/index.html");
    format!(
        "HTTP/1.1 200 OK\r\nContent-Type: text/html; charset=utf-8\r\nCache-Control: no-store\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{}",
        html.len(),
        html
    )
    .into_bytes()
}

fn serve_image(bytes: &[u8]) -> Vec<u8> {
    let mut response = format!(
        "HTTP/1.1 200 OK\r\nContent-Type: image/png\r\nCache-Control: public, max-age=86400\r\nContent-Length: {}\r\nConnection: close\r\n\r\n",
        bytes.len()
    )
    .into_bytes();
    response.extend_from_slice(bytes);
    response
}

fn serve_script(bytes: &[u8]) -> Vec<u8> {
    let mut response = format!(
        "HTTP/1.1 200 OK\r\nContent-Type: text/javascript; charset=utf-8\r\nCache-Control: no-store\r\nContent-Length: {}\r\nConnection: close\r\n\r\n",
        bytes.len()
    )
    .into_bytes();
    response.extend_from_slice(bytes);
    response
}

fn serve_font(bytes: &[u8]) -> Vec<u8> {
    let mut response = format!(
        "HTTP/1.1 200 OK\r\nContent-Type: font/woff2\r\nCache-Control: public, max-age=31536000, immutable\r\nContent-Length: {}\r\nConnection: close\r\n\r\n",
        bytes.len()
    )
    .into_bytes();
    response.extend_from_slice(bytes);
    response
}

fn json_response(body: &str) -> Vec<u8> {
    format!(
        "HTTP/1.1 200 OK\r\nContent-Type: application/json\r\nAccess-Control-Allow-Origin: *\r\nCache-Control: no-store\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{}",
        body.len(),
        body
    )
    .into_bytes()
}

fn bad_request(msg: &str) -> Vec<u8> {
    let body = serde_json::json!({ "error": msg }).to_string();
    format!(
        "HTTP/1.1 400 Bad Request\r\nContent-Type: application/json\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{}",
        body.len(),
        body
    )
    .into_bytes()
}

fn server_error(msg: &str) -> Vec<u8> {
    let body = serde_json::json!({ "error": msg }).to_string();
    format!(
        "HTTP/1.1 500 Internal Server Error\r\nContent-Type: application/json\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{}",
        body.len(),
        body
    )
    .into_bytes()
}

fn not_found() -> Vec<u8> {
    let body = "Not found";
    format!(
        "HTTP/1.1 404 Not Found\r\nContent-Type: text/plain\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{}",
        body.len(),
        body
    )
    .into_bytes()
}
