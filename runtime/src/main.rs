//! Jeff inference runtime — loads a trained checkpoint and generates text.

mod auth;
mod model;
mod server;

use anyhow::{Context, Result};
use candle_core::{DType, Device, Tensor};
use candle_nn::VarBuilder;
use clap::Parser;
use std::path::PathBuf;
use std::sync::Arc;

use model::{ModelConfig, TinyTransformer};
use server::ServerState;

#[derive(Parser)]
#[command(name = "jeff-runtime", about = "Jeff LM inference runtime")]
struct Args {
    /// Path to the safetensors model file
    #[arg(long)]
    model: PathBuf,

    /// Path to config.json
    #[arg(long)]
    config: PathBuf,

    /// Path to tokenizer.json
    #[arg(long)]
    tokenizer: PathBuf,

    /// Text prompt
    #[arg(long, default_value = "The")]
    prompt: String,

    /// Maximum tokens to generate
    #[arg(long, default_value_t = 100)]
    max_tokens: usize,

    /// Sampling temperature
    #[arg(long, default_value_t = 0.8)]
    temperature: f64,

    /// Top-k sampling (0 = greedy)
    #[arg(long, default_value_t = 40)]
    top_k: usize,

    /// Random seed
    #[arg(long, default_value_t = 42)]
    seed: u64,

    /// Path to credentials.json (required with --serve)
    #[arg(long, default_value = "credentials.json")]
    credentials: PathBuf,

    /// Name shown by the API/UI (defaults to the running model id)
    #[arg(long, default_value = "Jeff-LLM-002")]
    model_name: String,

    /// Wrap prompts in the SFT chat template and prepend BOS.
    #[arg(long)]
    chat_template: bool,

    /// Start HTTP test server on this port (0 = disabled)
    #[arg(long, default_value_t = 0)]
    serve: u16,
}

fn main() -> Result<()> {
    let args = Args::parse();
    let device = Device::Cpu;

    println!("Jeff runtime v0.1.0");
    println!("Model: {}", args.model.display());
    println!("Config: {}", args.config.display());
    println!("Tokenizer: {}", args.tokenizer.display());

    // Load config
    let config_text = std::fs::read_to_string(&args.config)
        .with_context(|| format!("reading config {}", args.config.display()))?;
    let config_json: serde_json::Value = serde_json::from_str(&config_text)?;
    let model_config: ModelConfig = serde_json::from_value(config_json["model"].clone())?;
    println!(
        "Config: {} layers, d_model={}, vocab={}",
        model_config.n_layers, model_config.d_model, model_config.vocab_size
    );

    // Load tokenizer
    let tokenizer = tokenizers::Tokenizer::from_file(&args.tokenizer)
        .map_err(|e| anyhow::anyhow!("tokenizer load error: {e}"))?;

    // Load model weights
    let vb = unsafe {
        VarBuilder::from_mmaped_safetensors(std::slice::from_ref(&args.model), DType::F32, &device)?
    };
    let model = TinyTransformer::load(model_config, vb)?;

    // Start HTTP server if requested
    if args.serve > 0 {
        let d = model.config.d_model;
        let v = model.config.vocab_size;
        let l = model.config.n_layers;
        let f = model.config.d_ff;
        let t = model.config.context_length;
        let param_count = v * d + t * d + l * (4 * d * d + 2 * d * f + 4 * d) + 2 * d;
        let credentials = auth::Credentials::load(&args.credentials)
            .with_context(|| format!("loading credentials from {}", args.credentials.display()))?;
        let state = Arc::new(ServerState::new(
            model,
            tokenizer,
            args.model_name.clone(),
            param_count,
            "bpe-4096".into(),
            credentials,
            args.chat_template,
        ));
        return server::run_server(state, args.serve);
    }

    // Encode prompt (apply the SFT chat template when requested)
    let prompt_text = if args.chat_template {
        format!("### Instruction:\n{}\n### Response:\n", args.prompt)
    } else {
        args.prompt.clone()
    };
    let encoding = tokenizer
        .encode(prompt_text.as_str(), false)
        .map_err(|e| anyhow::anyhow!("encode error: {e}"))?;
    let mut ids = encoding.get_ids().to_vec();
    if args.chat_template {
        ids.insert(0, 1);
    }
    println!("Prompt tokens: {:?}", ids);

    let input = Tensor::new(ids.as_slice(), &device)?.unsqueeze(0)?;
    let output = model.generate(
        &input,
        args.max_tokens,
        args.temperature,
        if args.top_k > 0 {
            Some(args.top_k)
        } else {
            None
        },
        Some(2),
    )?;

    let output_ids = output.squeeze(0)?.to_vec1::<u32>()?;
    let text = tokenizer
        .decode(&output_ids, true)
        .map_err(|e| anyhow::anyhow!("decode error: {e}"))?;

    println!("Generated: {text}");
    Ok(())
}
