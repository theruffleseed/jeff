//! Jeff inference runtime — loads a trained checkpoint and generates text.

mod model;

use anyhow::{Context, Result};
use candle_core::{DType, Device, Tensor};
use candle_nn::VarBuilder;
use clap::Parser;
use std::path::PathBuf;

use model::{ModelConfig, TinyTransformer};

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
        VarBuilder::from_mmaped_safetensors(
            &[args.model.clone()],
            DType::F32,
            &device,
        )?
    };
    let model = TinyTransformer::load(model_config, vb)?;

    // Encode prompt
    let encoding = tokenizer
        .encode(args.prompt.as_str(), false)
        .map_err(|e| anyhow::anyhow!("encode error: {e}"))?;
    let ids = encoding.get_ids();
    println!("Prompt tokens: {:?}", ids);

    let input = Tensor::new(ids, &device)?.unsqueeze(0)?;
    let output = model.generate(
        &input,
        args.max_tokens,
        args.temperature,
        if args.top_k > 0 { Some(args.top_k) } else { None },
    )?;

    let output_ids = output.squeeze(0)?.to_vec1::<u32>()?;
    let text = tokenizer
        .decode(&output_ids, true)
        .map_err(|e| anyhow::anyhow!("decode error: {e}"))?;

    println!("Generated: {text}");
    Ok(())
}
