//! Simple HTTP server for browser-based model testing.

use anyhow::Result;
use candle_core::{Device, Tensor};
use serde::{Deserialize, Serialize};
use std::io::{Read, Write};
use std::net::{TcpListener, TcpStream};
use std::path::Path;
use std::sync::{Arc, Mutex};
use std::time::{Instant, SystemTime, UNIX_EPOCH};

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
    pub telemetry: Mutex<Telemetry>,
    pub started_at: Instant,
    pub chat_template: bool,
}

/// Live inference telemetry shared across request threads.
#[derive(Default)]
pub struct Telemetry {
    pub inference_active: u32,
    pub last_tokens_generated: u64,
    pub last_tokens_per_second: f64,
    pub last_elapsed_ms: u128,
    pub last_inference_at: Option<u64>,
    pub last_error: Option<String>,
}

const SESSION_TTL_SECS: u64 = 60 * 60 * 12;
/// A training status file this old is treated as stale, not active.
const TRAINING_STALE_SECS: u64 = 120;

impl ServerState {
    pub fn new(
        model: TinyTransformer,
        tokenizer: tokenizers::Tokenizer,
        model_name: String,
        parameter_count: usize,
        tokenizer_name: String,
        credentials: Credentials,
        chat_template: bool,
    ) -> Self {
        Self {
            model,
            tokenizer,
            model_name,
            parameter_count,
            tokenizer_name,
            credentials,
            sessions: Sessions::new(SESSION_TTL_SECS),
            telemetry: Mutex::new(Telemetry::default()),
            started_at: Instant::now(),
            chat_template,
        }
    }
}

const EOS_ID: u32 = 2;

/// Encode a prompt, applying the SFT chat template and BOS when enabled.
fn encode_prompt_ids(state: &ServerState, prompt: &str) -> Result<Vec<u32>> {
    let text = if state.chat_template {
        format!("### Instruction:\n{prompt}\n### Response:\n")
    } else {
        prompt.to_string()
    };
    let encoding = state
        .tokenizer
        .encode(text.as_str(), false)
        .map_err(|e| anyhow::anyhow!("encode: {e}"))?;
    let mut ids = encoding.get_ids().to_vec();
    if state.chat_template {
        ids.insert(0, 1); // BOS, matching SFT training examples
    }
    Ok(ids)
}

fn now_epoch() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0)
}

/// Format a Unix epoch second as an ISO-8601 UTC timestamp.
fn iso8601(epoch: u64) -> String {
    let days = (epoch / 86_400) as i64;
    let secs = (epoch % 86_400) as u32;
    let (year, month, day) = civil_from_days(days);
    format!(
        "{year:04}-{month:02}-{day:02}T{:02}:{:02}:{:02}Z",
        secs / 3600,
        (secs % 3600) / 60,
        secs % 60
    )
}

/// Days since 1970-01-01 to civil date (Howard Hinnant's algorithm).
fn civil_from_days(days: i64) -> (i64, u32, u32) {
    let z = days + 719_468;
    let era = (if z >= 0 { z } else { z - 146_096 }) / 146_097;
    let doe = z - era * 146_097;
    let yoe = (doe - doe / 1460 + doe / 36_524 - doe / 146_096) / 365;
    let y = yoe + era * 400;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let day = doy - (153 * mp + 2) / 5 + 1;
    let month = if mp < 10 { mp + 3 } else { mp - 9 };
    (if month <= 2 { y + 1 } else { y }, month as u32, day as u32)
}

fn mark_inference_start(state: &ServerState) {
    if let Ok(mut t) = state.telemetry.lock() {
        t.inference_active = t.inference_active.saturating_add(1);
        t.last_error = None;
    }
}

fn mark_inference_progress(state: &ServerState, tokens: u64, elapsed_ms: u64) {
    if let Ok(mut t) = state.telemetry.lock() {
        t.last_tokens_generated = tokens;
        t.last_elapsed_ms = elapsed_ms as u128;
        t.last_tokens_per_second = if elapsed_ms > 0 {
            tokens as f64 * 1000.0 / elapsed_ms as f64
        } else {
            0.0
        };
    }
}

fn mark_inference_end(state: &ServerState) {
    if let Ok(mut t) = state.telemetry.lock() {
        t.inference_active = t.inference_active.saturating_sub(1);
        t.last_inference_at = Some(now_epoch());
    }
}

fn mark_inference_error(state: &ServerState, message: &str) {
    if let Ok(mut t) = state.telemetry.lock() {
        t.last_error = Some(message.to_string());
    }
}

/// Decrements the active-inference counter on every exit path.
struct InferenceGuard<'a>(&'a ServerState);

impl<'a> Drop for InferenceGuard<'a> {
    fn drop(&mut self) {
        mark_inference_end(self.0);
    }
}

/// Read `training_status.json` into a normalized, staleness-aware object.
fn training_snapshot() -> serde_json::Value {
    let path = Path::new("training_status.json");
    let text = std::fs::read_to_string(path).ok();
    let parsed: Option<serde_json::Value> = text
        .as_deref()
        .and_then(|body| serde_json::from_str(body).ok());
    let mtime = std::fs::metadata(path)
        .and_then(|m| m.modified())
        .ok()
        .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
        .map(|d| d.as_secs())
        .unwrap_or(0);

    let Some(value) = parsed else {
        return serde_json::Value::Null;
    };
    let run = value.get("run").and_then(|v| v.as_str());
    let status = value
        .get("status")
        .and_then(|v| v.as_str())
        .unwrap_or("idle");
    if run.is_none() && status == "idle" {
        return serde_json::Value::Null;
    }

    let age = if mtime > 0 {
        now_epoch().saturating_sub(mtime)
    } else {
        u64::MAX
    };
    let stale = status == "training" && age > TRAINING_STALE_SECS;
    let active = status == "training" && !stale;

    let step = value.get("step").and_then(|v| v.as_u64());
    let total = value.get("max_steps").and_then(|v| v.as_u64());
    let progress_percent = value
        .get("progress")
        .and_then(|v| v.as_f64())
        .map(|p| (p * 100.0 * 100.0).round() / 100.0)
        .or_else(|| match (step, total) {
            (Some(s), Some(t)) if t > 0 => {
                Some((s as f64 * 100.0 * 100.0 / t as f64).round() / 100.0)
            }
            _ => None,
        });

    serde_json::json!({
        "active": active,
        "stale": stale,
        "status": status,
        "run": run,
        "step": step,
        "total_steps": total,
        "progress_percent": progress_percent,
        "tokens_per_second": value.get("tokens_per_sec").and_then(|v| v.as_f64()),
        "elapsed_seconds": value.get("elapsed_sec").and_then(|v| v.as_f64()),
        "estimated_remaining_seconds": value.get("eta_sec").and_then(|v| v.as_u64()),
        "updated_at": value
            .get("updated_at")
            .and_then(|v| v.as_str())
            .map(str::to_string)
            .unwrap_or_else(|| iso8601(if mtime > 0 { mtime } else { now_epoch() })),
        "snapshot_age_seconds": if mtime > 0 { Some(age) } else { None },
    })
}

fn operational_json(state: &ServerState) -> String {
    let now = now_epoch();
    let training = training_snapshot();
    let training_active = training
        .get("active")
        .and_then(|v| v.as_bool())
        .unwrap_or(false);
    let training_stale = training
        .get("stale")
        .and_then(|v| v.as_bool())
        .unwrap_or(false);

    let (inference_active, tokens_generated, tokens_per_second, elapsed_ms, last_error, last_at) = {
        let t = state.telemetry.lock().unwrap_or_else(|e| e.into_inner());
        (
            t.inference_active,
            t.last_tokens_generated,
            t.last_tokens_per_second,
            t.last_elapsed_ms as u64,
            t.last_error.clone(),
            t.last_inference_at,
        )
    };

    let (health_state, health_error) = if training_stale {
        ("degraded", Some("training status is stale".to_string()))
    } else if last_error.is_some() {
        ("degraded", last_error.clone())
    } else {
        ("healthy", None)
    };

    let operation_type = if training_active {
        "training"
    } else if inference_active > 0 {
        "inference"
    } else {
        "idle"
    };

    serde_json::json!({
        "runtime": {
            "state": "online",
            "healthy": health_state == "healthy",
            "model": state.model_name,
            "version": env!("CARGO_PKG_VERSION"),
            "uptime_seconds": state.started_at.elapsed().as_secs(),
            "last_heartbeat": iso8601(now),
        },
        "operation": {
            "type": operation_type,
            "state": if training_active || inference_active > 0 { "running" } else { "idle" },
        },
        "training": training,
        "inference": {
            "active": inference_active > 0,
            "tokens_generated": tokens_generated,
            "tokens_per_second": (tokens_per_second * 100.0).round() / 100.0,
            "elapsed_ms": elapsed_ms,
            "last_completed_at": last_at.map(iso8601),
        },
        "health": { "state": health_state, "last_error": health_error },
        "updated_at": iso8601(now),
    })
    .to_string()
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
        ("GET", "/health") => {
            let body = serde_json::json!({
                "ok": true,
                "service": "jeff-runtime",
                "model": state.model_name,
                "version": env!("CARGO_PKG_VERSION"),
                "uptime_seconds": state.started_at.elapsed().as_secs(),
            })
            .to_string();
            return write_all(&mut stream, &json_response(&body));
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
        ("GET", "/operational.js") => write_all(
            &mut stream,
            &serve_script(include_bytes!("../../web/operational.js")),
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
        ("GET", "/api/operational") => {
            write_all(&mut stream, &json_response(&operational_json(state)))
        }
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
    let mut tokens = encode_prompt_ids(state, req.prompt.as_str())?;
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

    mark_inference_start(state);
    let _guard = InferenceGuard(state);

    for _ in 0..max_tokens {
        let logits = match next_logits(state, &tokens) {
            Ok(logits) => logits,
            Err(error) => {
                mark_inference_error(state, "inference failed");
                return Err(error);
            }
        };
        let next = sample_token(&logits, temperature, top_k, &mut rng);
        if next == EOS_ID {
            break;
        }
        tokens.push(next);
        mark_inference_progress(
            state,
            tokens.len().saturating_sub(prompt_len) as u64,
            start.elapsed().as_millis() as u64,
        );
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
    let mut tokens = encode_prompt_ids(state, req.prompt.as_str())?;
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

    mark_inference_start(state);
    let _guard = InferenceGuard(state);

    let mut prev = decode_ids(state, &tokens);
    let mut sent = 0usize;

    for _ in 0..max_tokens {
        let logits = match next_logits(state, &tokens) {
            Ok(logits) => logits,
            Err(error) => {
                mark_inference_error(state, "inference failed");
                return Err(error);
            }
        };
        let next = sample_token(&logits, temperature, top_k, &mut rng);
        if next == EOS_ID {
            break;
        }
        tokens.push(next);
        sent += 1;

        let full = decode_ids(state, &tokens);
        let delta = if full.starts_with(&prev) {
            full[prev.len()..].to_string()
        } else {
            full.clone()
        };
        prev = full;

        let elapsed_ms = start.elapsed().as_millis() as u64;
        mark_inference_progress(state, sent as u64, elapsed_ms);
        let event = serde_json::json!({
            "delta": delta,
            "tokens_generated": sent,
            "elapsed_ms": elapsed_ms,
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
    let idle = || {
        serde_json::json!({
            "run": null,
            "status": "idle",
            "updated_at": null,
        })
        .to_string()
    };
    let Ok(text) = std::fs::read_to_string(path) else {
        return idle();
    };
    let Ok(mut value) = serde_json::from_str::<serde_json::Value>(&text) else {
        return idle();
    };
    let mtime = std::fs::metadata(path)
        .and_then(|m| m.modified())
        .ok()
        .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
        .map(|d| d.as_secs())
        .unwrap_or(0);
    let age = if mtime > 0 {
        now_epoch().saturating_sub(mtime)
    } else {
        u64::MAX
    };
    let status = value
        .get("status")
        .and_then(|v| v.as_str())
        .unwrap_or("idle");
    if status == "training" && age > TRAINING_STALE_SECS {
        if let Some(object) = value.as_object_mut() {
            object.insert("status".into(), serde_json::Value::String("stale".into()));
            object.insert("stale_seconds".into(), serde_json::Value::from(age));
        }
    }
    value.to_string()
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
