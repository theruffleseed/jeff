//! Tiny decoder-only Transformer implemented in Candle.
//!
//! Kept identical to `runtime/src/model.rs`. The `eval.v1` executor uses the
//! same architecture as the serving runtime so worker metrics match the audit.

use candle_core::{DType, Module, Result, Tensor, D};
use candle_nn::{linear_no_bias, LayerNorm, Linear, VarBuilder};
use serde::Deserialize;

#[derive(Debug, Clone, Deserialize)]
pub struct ModelConfig {
    pub vocab_size: usize,
    pub context_length: usize,
    pub n_layers: usize,
    pub n_heads: usize,
    pub d_model: usize,
    pub d_ff: usize,
    pub dropout: f64,
    pub norm_eps: f64,
    pub init_std: f64,
    pub residual_scale: bool,
}

impl ModelConfig {
    pub fn head_dim(&self) -> usize {
        self.d_model / self.n_heads
    }
}

#[derive(Debug)]
struct CausalSelfAttention {
    qkv: Linear,
    out_proj: Linear,
    n_heads: usize,
    head_dim: usize,
    context_length: usize,
}

impl CausalSelfAttention {
    fn new(cfg: &ModelConfig, vb: VarBuilder) -> Result<Self> {
        let qkv = linear_no_bias(cfg.d_model, 3 * cfg.d_model, vb.pp("qkv"))?;
        let out_proj = linear_no_bias(cfg.d_model, cfg.d_model, vb.pp("out_proj"))?;
        Ok(Self {
            qkv,
            out_proj,
            n_heads: cfg.n_heads,
            head_dim: cfg.head_dim(),
            context_length: cfg.context_length,
        })
    }

    fn forward(&self, x: &Tensor) -> Result<Tensor> {
        let (b, t, c) = x.dims3()?;
        let qkv = self.qkv.forward(x)?;
        let q = qkv.narrow(D::Minus1, 0, c)?;
        let k = qkv.narrow(D::Minus1, c, c)?;
        let v = qkv.narrow(D::Minus1, 2 * c, c)?;

        let q = q
            .reshape((b, t, self.n_heads, self.head_dim))?
            .transpose(1, 2)?
            .contiguous()?;
        let k = k
            .reshape((b, t, self.n_heads, self.head_dim))?
            .transpose(1, 2)?
            .contiguous()?;
        let v = v
            .reshape((b, t, self.n_heads, self.head_dim))?
            .transpose(1, 2)?
            .contiguous()?;

        let scale = 1.0 / (self.head_dim as f64).sqrt();
        let att = (q.matmul(&k.transpose(2, 3)?)? * scale)?;

        // Causal mask
        let mask = Tensor::tril2(t, DType::U8, x.device())?;
        let mask = mask.broadcast_as(att.shape())?;
        let neg_inf = Tensor::new(f32::NEG_INFINITY, x.device())?.broadcast_as(att.shape())?;
        let att = mask.where_cond(&att, &neg_inf)?;
        let att = candle_nn::ops::softmax(&att, D::Minus1)?;

        let y = att.matmul(&v)?;
        let y = y.transpose(1, 2)?.contiguous()?.reshape((b, t, c))?;
        self.out_proj.forward(&y)
    }
}

#[derive(Debug)]
struct Mlp {
    fc: Linear,
    proj: Linear,
}

impl Mlp {
    fn new(cfg: &ModelConfig, vb: VarBuilder) -> Result<Self> {
        let fc = linear_no_bias(cfg.d_model, cfg.d_ff, vb.pp("fc"))?;
        let proj = linear_no_bias(cfg.d_ff, cfg.d_model, vb.pp("proj"))?;
        Ok(Self { fc, proj })
    }

    fn forward(&self, x: &Tensor) -> Result<Tensor> {
        let x = self.fc.forward(x)?;
        let x = x.gelu()?;
        self.proj.forward(&x)
    }
}

#[derive(Debug)]
struct Block {
    ln1: LayerNorm,
    attn: CausalSelfAttention,
    ln2: LayerNorm,
    mlp: Mlp,
}

impl Block {
    fn new(cfg: &ModelConfig, vb: VarBuilder) -> Result<Self> {
        let ln1 = candle_nn::layer_norm(cfg.d_model, cfg.norm_eps, vb.pp("ln1"))?;
        let attn = CausalSelfAttention::new(cfg, vb.pp("attn"))?;
        let ln2 = candle_nn::layer_norm(cfg.d_model, cfg.norm_eps, vb.pp("ln2"))?;
        let mlp = Mlp::new(cfg, vb.pp("mlp"))?;
        Ok(Self {
            ln1,
            attn,
            ln2,
            mlp,
        })
    }

    fn forward(&self, x: &Tensor) -> Result<Tensor> {
        let residual = x;
        let x = self.ln1.forward(x)?;
        let x = self.attn.forward(&x)?;
        let x = (x + residual)?;

        let residual = &x;
        let x = self.ln2.forward(&x)?;
        let x = self.mlp.forward(&x)?;
        x + residual
    }
}

#[derive(Debug)]
pub struct TinyTransformer {
    token_emb: candle_nn::Embedding,
    pos_emb: candle_nn::Embedding,
    blocks: Vec<Block>,
    ln_f: LayerNorm,
    lm_head: Linear,
    pub config: ModelConfig,
}

impl TinyTransformer {
    pub fn load(config: ModelConfig, vb: VarBuilder) -> Result<Self> {
        let token_emb = candle_nn::embedding(config.vocab_size, config.d_model, vb.pp("token_emb"))?;
        let pos_emb = candle_nn::embedding(config.context_length, config.d_model, vb.pp("pos_emb"))?;

        let mut blocks = Vec::with_capacity(config.n_layers);
        for i in 0..config.n_layers {
            blocks.push(Block::new(&config, vb.pp(format!("blocks.{i}")))?);
        }

        let ln_f = candle_nn::layer_norm(config.d_model, config.norm_eps, vb.pp("ln_f"))?;
        // Weight tying: reuse token embedding as output projection
        let lm_head = Linear::new(token_emb.embeddings().clone(), None);

        Ok(Self {
            token_emb,
            pos_emb,
            blocks,
            ln_f,
            lm_head,
            config,
        })
    }

    pub fn forward(&self, idx: &Tensor) -> Result<Tensor> {
        let (_b, t) = idx.dims2()?;
        let pos = Tensor::arange(0u32, t as u32, idx.device())?;
        let tok = self.token_emb.forward(idx)?;
        let pos = self.pos_emb.forward(&pos)?;
        let mut x = tok.broadcast_add(&pos)?;

        for block in &self.blocks {
            x = block.forward(&x)?;
        }

        let x = self.ln_f.forward(&x)?;
        self.lm_head.forward(&x)
    }

    pub fn generate(
        &self,
        idx: &Tensor,
        max_new_tokens: usize,
        temperature: f64,
        top_k: Option<usize>,
    ) -> Result<Tensor> {
        let mut tokens = idx.clone();
        for _ in 0..max_new_tokens {
            let (_b, t) = tokens.dims2()?;
            let start = t.saturating_sub(self.config.context_length);
            let context = tokens.narrow(1, start, t - start)?;
            let logits = self.forward(&context)?;
            let logits = logits.narrow(1, logits.dim(1)? - 1, 1)?.squeeze(1)?;
            let logits = (logits / temperature)?;

            let next = if let Some(k) = top_k {
                let k = k.min(logits.dim(1)?);
                // Sort descending, take the k-th largest as threshold
                let sorted_indices = logits.arg_sort_last_dim(false)?;
                let topk_indices = sorted_indices.narrow(1, 0, k)?;
                let topk_values = logits.gather(&topk_indices, 1)?;
                let threshold = topk_values
                    .min(1)?
                    .broadcast_as(logits.shape())?;
                let neg_inf = Tensor::new(f32::NEG_INFINITY, logits.device())?
                    .broadcast_as(logits.shape())?;
                let mask = logits.ge(&threshold)?;
                let filtered = mask.where_cond(&logits, &neg_inf)?;
                let probs = candle_nn::ops::softmax(&filtered, D::Minus1)?;
                probs.argmax(D::Minus1)?
            } else {
                logits.argmax(D::Minus1)?
            };

            let next = next.unsqueeze(1)?;
            tokens = Tensor::cat(&[&tokens, &next], 1)?;
        }
        Ok(tokens)
    }
}
