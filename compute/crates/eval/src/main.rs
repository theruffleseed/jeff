//! `eval.v1` executor.
//!
//! Reuses the serving model architecture and reproduces the deterministic audit:
//! fixed evenly spaced windows, special tokens 0/1/2 excluded from loss and
//! bytes, and exact ByteLevel token-byte accounting.

#[allow(dead_code)]
mod model;

use std::collections::HashMap;
use std::path::{Path, PathBuf};
use std::time::Instant;

use anyhow::{bail, Context, Result};
use candle_core::{DType, Device, Tensor, D};
use candle_nn::VarBuilder;
use clap::Parser;
use serde::Deserialize;
use serde_json::{json, Value};
use sha2::{Digest, Sha256};
use tokenizers::Tokenizer;

use model::{ModelConfig, TinyTransformer};

const SPECIAL_TOKEN_MAX: u32 = 2;

#[derive(Parser)]
#[command(name = "jeff-eval", about = "Jeff deterministic evaluation executor")]
struct Args {
    /// Safetensors model export.
    #[arg(long)]
    model: PathBuf,

    /// Export config.json containing the model section.
    #[arg(long)]
    config: PathBuf,

    /// tokenizer.json.
    #[arg(long)]
    tokenizer: PathBuf,

    /// Split directory containing manifest.json and uint16 shards.
    #[arg(long)]
    dataset: PathBuf,

    /// Split name recorded in the result.
    #[arg(long, default_value = "validation")]
    split: String,

    /// Number of evenly spaced windows. 0 means every window.
    #[arg(long, default_value_t = 512)]
    windows: usize,

    /// Windows per forward pass.
    #[arg(long, default_value_t = 8)]
    batch_size: usize,

    /// Write the result record here. Summaries always go to stdout.
    #[arg(long)]
    output: Option<PathBuf>,

    /// Seed recorded in the result. Fixed audit windows are seed-independent.
    #[arg(long, default_value_t = 7)]
    seed: u64,
}

#[derive(Deserialize)]
struct DatasetManifest {
    shards: Vec<String>,
}

struct Dataset {
    shards: Vec<Vec<u16>>,
    cumulative: Vec<usize>,
    context: usize,
}

impl Dataset {
    fn load(dir: &Path, context: usize) -> Result<Self> {
        let text = std::fs::read_to_string(dir.join("manifest.json"))
            .with_context(|| format!("reading {}", dir.join("manifest.json").display()))?;
        let manifest: DatasetManifest =
            serde_json::from_str(&text).context("parsing dataset manifest")?;
        if manifest.shards.is_empty() {
            bail!("dataset manifest has no shards");
        }

        let mut shards = Vec::with_capacity(manifest.shards.len());
        let mut cumulative = Vec::with_capacity(manifest.shards.len());
        let mut total = 0usize;
        for name in &manifest.shards {
            let path = dir.join(name);
            let bytes = std::fs::read(&path)
                .with_context(|| format!("reading shard {}", path.display()))?;
            if bytes.len() % 2 != 0 {
                bail!(
                    "shard {} is not a whole number of uint16 tokens",
                    path.display()
                );
            }
            let mut tokens = Vec::with_capacity(bytes.len() / 2);
            for chunk in bytes.as_chunks::<2>().0 {
                tokens.push(u16::from_le_bytes(*chunk));
            }
            total += tokens.len().saturating_sub(context);
            shards.push(tokens);
            cumulative.push(total);
        }
        if total == 0 {
            bail!("dataset has no usable {context}+1 token windows");
        }
        Ok(Self {
            shards,
            cumulative,
            context,
        })
    }

    fn len(&self) -> usize {
        *self.cumulative.last().unwrap_or(&0)
    }

    fn window(&self, index: usize) -> Result<&[u16]> {
        if index >= self.len() {
            bail!("window {index} out of range");
        }
        let mut shard_index = 0;
        for (i, cumulative) in self.cumulative.iter().enumerate() {
            if index < *cumulative {
                shard_index = i;
                break;
            }
        }
        let previous = if shard_index == 0 {
            0
        } else {
            self.cumulative[shard_index - 1]
        };
        let local = index - previous;
        let shard = &self.shards[shard_index];
        Ok(&shard[local..local + self.context + 1])
    }
}

fn fixed_indices(length: usize, count: usize) -> Vec<usize> {
    if length == 0 {
        return Vec::new();
    }
    if count == 0 || count >= length {
        return (0..length).collect();
    }
    if count == 1 {
        return vec![0];
    }
    let step = (length - 1) as f64 / (count - 1) as f64;
    let mut indices = Vec::with_capacity(count);
    let mut last = usize::MAX;
    for i in 0..count {
        let value = (i as f64 * step) as usize;
        if value != last {
            indices.push(value);
            last = value;
        }
    }
    indices
}

fn sha256_hex(data: &[u8]) -> String {
    let digest = Sha256::digest(data);
    let mut out = String::with_capacity(digest.len() * 2);
    for byte in digest {
        out.push_str(&format!("{byte:02x}"));
    }
    out
}

fn sha256_file(path: &Path) -> Result<String> {
    let bytes = std::fs::read(path).with_context(|| format!("reading {}", path.display()))?;
    Ok(sha256_hex(&bytes))
}

fn indices_sha256(indices: &[usize]) -> String {
    let payload = indices
        .iter()
        .map(|index| index.to_string())
        .collect::<Vec<_>>()
        .join(",");
    sha256_hex(payload.as_bytes())
}

fn bytes_to_unicode_inverse() -> HashMap<char, u8> {
    let mut byte_values: Vec<u8> = Vec::with_capacity(256);
    byte_values.extend(0x21u8..=0x7e);
    byte_values.extend(0xa1u8..=0xacu8);
    byte_values.extend(0xaeu8..=0xffu8);
    let mut code_points: Vec<u32> = byte_values.iter().map(|&byte| byte as u32).collect();
    let mut extra = 0u32;
    for value in 0..=255u8 {
        if !byte_values.contains(&value) {
            byte_values.push(value);
            code_points.push(256 + extra);
            extra += 1;
        }
    }
    byte_values
        .into_iter()
        .zip(code_points)
        .filter_map(|(byte, code)| char::from_u32(code).map(|ch| (ch, byte)))
        .collect()
}

fn token_byte_lengths(tokenizer: &Tokenizer, vocab_size: usize) -> Vec<usize> {
    let inverse = bytes_to_unicode_inverse();
    let mut lengths = vec![0usize; vocab_size];
    for (token, id) in tokenizer.get_vocab(true) {
        let id = id as usize;
        if id >= vocab_size || id <= SPECIAL_TOKEN_MAX as usize {
            continue;
        }
        lengths[id] = token
            .chars()
            .filter(|character| inverse.contains_key(character))
            .count();
    }
    lengths
}

fn check_byte_map(tokenizer: &Tokenizer, lengths: &[usize]) -> Result<usize> {
    let sample = "Hello, world!\n\nThe city of New York — café 世界";
    let encoding = tokenizer
        .encode(sample, false)
        .map_err(|error| anyhow::anyhow!("tokenizer encode failed: {error}"))?;
    let got: usize = encoding
        .get_ids()
        .iter()
        .map(|&id| lengths.get(id as usize).copied().unwrap_or(0))
        .sum();
    let want = sample.len();
    if got != want {
        bail!("token byte map failed: got {got} bytes, expected {want}");
    }
    Ok(want)
}

fn evaluate(
    model: &TinyTransformer,
    dataset: &Dataset,
    token_byte_lengths: &[usize],
    indices: &[usize],
    batch_size: usize,
    device: &Device,
) -> Result<Value> {
    let started = Instant::now();
    let context = dataset.context;
    let batch_size = batch_size.max(1);
    let mut total_nats = 0f64;
    let mut nats_all = 0f64;
    let mut content_tokens = 0usize;
    let mut target_tokens = 0usize;
    let mut special_tokens = 0usize;
    let mut total_bytes = 0usize;

    for batch in indices.chunks(batch_size) {
        let mut x_values = Vec::with_capacity(batch.len() * context);
        let mut target_values = Vec::with_capacity(batch.len() * context);
        for &index in batch {
            let window = dataset.window(index)?;
            x_values.extend(window[..context].iter().map(|&token| token as u32));
            target_values.extend(window[1..].iter().map(|&token| token as u32));
        }

        let x = Tensor::from_slice(&x_values, (batch.len(), context), device)?;
        let logits = model.forward(&x)?;
        let log_probs = candle_nn::ops::log_softmax(&logits, D::Minus1)?;

        let target = Tensor::from_slice(&target_values, (batch.len(), context, 1), device)?;
        let picked = log_probs
            .gather(&target, 2)?
            .squeeze(2)?
            .flatten_all()?
            .to_vec1::<f32>()?;

        for (position, &token) in target_values.iter().enumerate() {
            let nats = -(picked[position] as f64);
            target_tokens += 1;
            nats_all += nats;
            if token > SPECIAL_TOKEN_MAX {
                content_tokens += 1;
                total_nats += nats;
                total_bytes += token_byte_lengths.get(token as usize).copied().unwrap_or(0);
            } else {
                special_tokens += 1;
            }
        }
    }

    let loss = if content_tokens > 0 {
        Some(total_nats / content_tokens as f64)
    } else {
        None
    };
    let loss_all = if target_tokens > 0 {
        Some(nats_all / target_tokens as f64)
    } else {
        None
    };
    let perplexity = loss.and_then(|value| {
        if value < 700.0 {
            Some(value.exp())
        } else {
            None
        }
    });
    let bits_per_byte = if total_bytes > 0 {
        Some((total_nats / total_bytes as f64) / std::f64::consts::LN_2)
    } else {
        None
    };

    Ok(json!({
        "windows": indices.len(),
        "sample_sha256": indices_sha256(indices),
        "content_tokens": content_tokens,
        "target_tokens": target_tokens,
        "special_tokens": special_tokens,
        "bytes": total_bytes,
        "nats": total_nats,
        "loss": loss,
        "loss_all": loss_all,
        "perplexity": perplexity,
        "bits_per_byte": bits_per_byte,
        "duration_sec": started.elapsed().as_secs_f64(),
    }))
}

fn main() -> Result<()> {
    let args = Args::parse();
    let device = Device::Cpu;

    let config_text = std::fs::read_to_string(&args.config)
        .with_context(|| format!("reading {}", args.config.display()))?;
    let config_json: Value = serde_json::from_str(&config_text).context("parsing config")?;
    let model_config: ModelConfig =
        serde_json::from_value(config_json["model"].clone()).context("reading model config")?;

    let tokenizer = Tokenizer::from_file(&args.tokenizer)
        .map_err(|error| anyhow::anyhow!("tokenizer load error: {error}"))?;
    let lengths = token_byte_lengths(&tokenizer, model_config.vocab_size);
    let byte_sample = check_byte_map(&tokenizer, &lengths)?;

    let dataset = Dataset::load(&args.dataset, model_config.context_length)?;
    let indices = fixed_indices(dataset.len(), args.windows);

    let vb = unsafe {
        VarBuilder::from_mmaped_safetensors(std::slice::from_ref(&args.model), DType::F32, &device)?
    };
    let model = TinyTransformer::load(model_config, vb)?;

    let metrics = evaluate(
        &model,
        &dataset,
        &lengths,
        &indices,
        args.batch_size,
        &device,
    )?;
    let loss = metrics["loss"].as_f64();
    let bpb = metrics["bits_per_byte"].as_f64();

    println!(
        "{} | windows {} | tokens {} | bytes {} | loss {} | bpb {}",
        args.split,
        metrics["windows"],
        metrics["content_tokens"],
        metrics["bytes"],
        loss.map(|value| format!("{value:.4}"))
            .unwrap_or_else(|| "—".into()),
        bpb.map(|value| format!("{value:.4}"))
            .unwrap_or_else(|| "—".into()),
    );

    let result = json!({
        "schema": "eval-result.v1",
        "split": args.split,
        "seed": args.seed,
        "model_sha256": sha256_file(&args.model)?,
        "config_sha256": sha256_file(&args.config)?,
        "tokenizer_sha256": sha256_file(&args.tokenizer)?,
        "dataset_manifest_sha256": sha256_file(&args.dataset.join("manifest.json"))?,
        "context_length": dataset.context,
        "token_byte_map": {"ok": true, "sample_bytes": byte_sample},
        "settings": {
            "windows": args.windows,
            "batch_size": args.batch_size,
            "special_token_max": SPECIAL_TOKEN_MAX,
        },
        "metrics": metrics,
    });

    if let Some(path) = args.output {
        if let Some(parent) = path.parent() {
            if !parent.as_os_str().is_empty() {
                std::fs::create_dir_all(parent)?;
            }
        }
        std::fs::write(&path, serde_json::to_string_pretty(&result)? + "\n")
            .with_context(|| format!("writing {}", path.display()))?;
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn fixed_indices_matches_numpy_linspace() {
        assert_eq!(fixed_indices(10, 3), vec![0, 4, 9]);
        assert_eq!(fixed_indices(100, 4), vec![0, 33, 66, 99]);
        assert_eq!(fixed_indices(1, 1), vec![0]);
        assert_eq!(fixed_indices(0, 5), Vec::<usize>::new());
        assert_eq!(fixed_indices(5, 0), vec![0, 1, 2, 3, 4]);
        assert_eq!(fixed_indices(5, 10), vec![0, 1, 2, 3, 4]);
    }

    #[test]
    fn byte_inverse_maps_space_and_ascii() {
        let inverse = bytes_to_unicode_inverse();
        assert_eq!(inverse.get(&'!'), Some(&33));
        assert_eq!(inverse.get(&'Ġ'), Some(&32));
        assert_eq!(inverse.len(), 256);
    }
}
