//! Simple HTTP server for browser-based model testing.

use anyhow::Result;
use candle_core::{DType, Device, Tensor};
use candle_nn::VarBuilder;
use serde::{Deserialize, Serialize};
use std::io::{Read, Write};
use std::net::{TcpListener, TcpStream};
use std::path::PathBuf;
use std::sync::Arc;
use std::time::Instant;

use crate::model::{ModelConfig, TinyTransformer};

#[derive(Deserialize)]
struct GenerateRequest {
    prompt: String,
    max_tokens: Option<usize>,
    temperature: Option<f64>,
    top_k: Option<usize>,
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
    let mut buffer = [0u8; 8192];
    let n = stream.read(&mut buffer)?;
    let request = String::from_utf8_lossy(&buffer[..n]);

    let first_line = request.lines().next().unwrap_or("");
    let parts: Vec<&str> = first_line.split_whitespace().collect();
    if parts.len() < 2 {
        return Ok(());
    }
    let method = parts[0];
    let path = parts[1];
    // Treat HEAD as GET; browsers use GET for fonts and assets.
    let method = if method == "HEAD" { "GET" } else { method };

    let response = match (method, path) {
        ("GET", "/") => serve_html(),
        ("GET", "/fonts/OpenMono-Regular.woff2") => serve_font(
            include_bytes!("../../web/fonts/OpenMono-Regular.woff2"),
        ),
        ("GET", "/fonts/OpenMono-Medium.woff2") => serve_font(
            include_bytes!("../../web/fonts/OpenMono-Medium.woff2"),
        ),
        ("GET", "/fonts/OpenMono-SemiBold.woff2") => serve_font(
            include_bytes!("../../web/fonts/OpenMono-SemiBold.woff2"),
        ),
        ("GET", "/fonts/OpenMono-Bold.woff2") => serve_font(
            include_bytes!("../../web/fonts/OpenMono-Bold.woff2"),
        ),
        ("GET", "/api/status") => {
            let status = StatusResponse {
                model: state.model_name.clone(),
                parameters: state.parameter_count,
                context_length: state.model.config.context_length,
                tokenizer: state.tokenizer_name.clone(),
                status: "online".into(),
            };
            json_response(&serde_json::to_string(&status)?)
        }
        ("POST", "/api/generate") => {
            let body_start = request.find("\r\n\r\n").map(|i| i + 4).unwrap_or(0);
            let body = &request[body_start..];
            let req: GenerateRequest = serde_json::from_str(body)?;
            let start = Instant::now();

            let encoding = state
                .tokenizer
                .encode(req.prompt.as_str(), false)
                .map_err(|e| anyhow::anyhow!("encode: {e}"))?;
            let ids = encoding.get_ids();
            let input = Tensor::new(ids, &Device::Cpu)?.unsqueeze(0)?;

            let max_tokens = req.max_tokens.unwrap_or(100).min(500);
            let temperature = req.temperature.unwrap_or(0.8).max(0.1).min(2.0);
            let top_k = req.top_k.unwrap_or(40);

            let output = state.model.generate(
                &input,
                max_tokens,
                temperature,
                if top_k > 0 { Some(top_k) } else { None },
            )?;

            let output_ids = output.squeeze(0)?.to_vec1::<u32>()?;
            let text = state
                .tokenizer
                .decode(&output_ids, true)
                .map_err(|e| anyhow::anyhow!("decode: {e}"))?;

            let resp = GenerateResponse {
                text,
                tokens: output_ids.len(),
                model: state.model_name.clone(),
                elapsed_ms: start.elapsed().as_millis(),
            };
            json_response(&serde_json::to_string(&resp)?)
        }
        _ => not_found(),
    };

    stream.write_all(&response)?;
    stream.flush()?;
    Ok(())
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

fn not_found() -> Vec<u8> {
    let body = "Not found";
    format!(
        "HTTP/1.1 404 Not Found\r\nContent-Type: text/plain\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{}",
        body.len(),
        body
    )
    .into_bytes()
}
