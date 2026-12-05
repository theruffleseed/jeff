# V4 Audit

Status: complete, frozen, and promoted as `Jeff-LLM-004` with explicit owner
approval. Starting a new training run or changing the model again still
requires owner approval.

V4 is the fourth Jeff-LLM baseline: the same 5.84M-parameter decoder trained for
18,925 steps (~1 full epoch) on WikiText-103. This document records the final
result, the deterministic audit, the training-restart incident, the
PyTorch/Candle parity check, and the frozen release inventory.

## Result

Canonical fixed audit, 512 evenly spaced windows per split.

| Metric | Final, step 18,925 | Best-by-training-eval, step 18,350 |
|---|---:|---:|
| Train BPB | 1.3728 | 1.3738 |
| Validation BPB | **1.3411** | 1.3427 |
| Test BPB | **1.3550** | 1.3556 |
| Validation loss | 3.3372 | 3.3413 |
| Test loss | 3.3117 | 3.3131 |
| Validation perplexity | 28.14 | 28.26 |
| Test perplexity | 27.43 | 27.47 |

The final checkpoint narrowly wins the fixed audit on every split, matching the
V3 pattern. The final checkpoint is the canonical V4 release; both are preserved.

## Comparison

Same audit harness for all models (final checkpoints):

| Metric | V1 | V2 | V3 | V4 |
|---|---:|---:|---:|---:|
| Validation BPB | 2.1466 | 1.8181 | 1.4731 | **1.3411** |
| Test BPB | 2.1862 | 1.8487 | 1.4858 | **1.3550** |
| Validation perplexity | 185.88 | 92.23 | 39.09 | **28.14** |

V4 improves on V3 by **-0.1321 validation BPB** and **-0.1308 test BPB**.
Full report: `V1_V2_V3_V4_COMPARISON.md`.

## Training run

| Field | Value |
|---|---|
| Run | `baseline_full_v4` |
| Steps | 18,925 |
| Tokens (canonical) | 155,033,600 (~1.0 epoch) |
| Parameters | 5,839,360 |
| Best training-time val | loss 3.0542, BPB 1.2117 at step 18,350 |
| Final train loss | 3.4393 |
| Post-resume session | 25,055.3 s (~6.96 h) at ~1,414 tok/s |
| Resumed from | step 14,601 |

Training config: context 256, 6 layers, 4 heads, `d_model` 256, `d_ff` 1,024,
vocab 4,096, dropout 0.1, tied embeddings, residual scaling. AdamW, LR 6e-4
cosine-decayed to 6e-5, 200 warmup steps, weight decay 0.1, grad clip 1.0,
micro-batch 4 with 8 accumulation steps (effective batch 32), seed 20261204.

### Restart incident

The original run reached step 14,602, then at `2026-12-05 06:12:10` the daily
**unattended-upgrades** security run plus **needrestart** restarted a set of
services, including `jeff-training`. The launcher had no `--resume`, so it began
again at step 0. It was recovered by stopping the reset run, adding **auto-resume**
to `launch_v4.sh`, exempting `jeff-training` from needrestart, and resuming from
`checkpoint_014600.pt`. See `V4_TRAINING.md`.

## Fixed audit method

- One fixed set of 512 evenly spaced windows per split.
- Special tokens 0, 1 and 2 excluded from both the loss numerator and the byte
  denominator.
- Bytes are the exact UTF-8 length from the ByteLevel token map.
- `bits_per_byte = (sum of token nats / UTF-8 bytes) / ln(2)`.
- Dropout disabled, batch size 32, CPU.

Per split (final): train 129,061 content tokens / 457,355 bytes, validation
129,071 / 463,383, test 129,041 / 454,994. Sample hashes match V3
(`46840b41…`, `1fb80159…`, `208679b5…`).

## Why training-time BPB differs from the audit

The training-time evaluator reported best validation BPB 1.2117 at step 18,350;
the fixed audit reports 1.3427 for the same checkpoint. As with V3, the
training-time evaluator samples 10 random batches and includes special-token
positions in the nats numerator while excluding their bytes, making it
optimistic. Use the fixed audit values as canonical.

## Data provenance

- Dataset: `Salesforce/wikitext`, config `wikitext-103-raw-v1`.
- Tokenizer: BPE, vocab 4,096, `sha256 5717bac8…9c3f9` (same as V2/V3).
- Train tokens 155,026,386; validation 324,838; test 371,090.

## PyTorch / Candle parity

Exported `artifacts/release_v4/model.safetensors` and ran the Rust Candle
runtime on prompt `The` for 20 greedy tokens. PyTorch and Candle produced
identical text:

```text
Thend , and the first time the game was released in the United States . The game was released on
```

## Frozen release

`artifacts/release_v4/` was created by copy; V1/V2/V3 artifacts were not
modified.

| File | Bytes | SHA-256 |
|---|---:|---|
| `model.safetensors` | 23 MB | `749b3de366c5…` |
| `config.json` | 238 | (see SHA256SUMS) |
| `tokenizer.json` | 260 KB | `5717bac88048…` |
| `reference.json` | 399 | (see SHA256SUMS) |
| `audit/audit_v4.json` | — | (see SHA256SUMS) |
| `audit/audit_v4_best_step18350.json` | — | (see SHA256SUMS) |
| `training/summary.json` | — | (see SHA256SUMS) |
| `training/train_log.jsonl` | 3.6 MB | (see SHA256SUMS) |
| `training/training_status.json` | — | (see SHA256SUMS) |

Full checksums are in `artifacts/release_v4/SHA256SUMS`; the manifest is
`artifacts/release_v4/manifest.json`. Raw checkpoints remain in
`runs/baseline_full_v4/`:

- Best, step 18,350: `5c48b620…a6b1`
- Final, step 18,925: `01ecca22…6d24`

## Limitations

- One run, ~1 epoch; the model remains small (5.84M parameters).
- Audit uses 512 windows per split, not the full sets.
- English WikiText only; BPB is not a chat-quality measure.
- CPU-only measurements; no GPU path tested.

## Promotion

V4 is frozen, audited, and promoted with explicit owner approval. The live app
now serves the final checkpoint as `Jeff-LLM-004`; the promotion is recorded in
`deploy/RELEASE-004.md`. Starting a new run or changing the model again still
requires owner approval.