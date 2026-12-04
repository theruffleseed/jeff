# V3 Audit

Status: complete and frozen. V3 was promoted as `Jeff-LLM-003` on 2026-12-03.
V4 (`baseline_full_v4`) started on 2026-12-04 under separate owner approval and
does not modify any V3 artifact.

V3 is the third Jeff-LLM baseline: a 5.84M-parameter decoder trained on
WikiText-103 for 6,000 steps. This document records the final training result,
the deterministic audit, the token-accounting correction, the PyTorch/Candle
parity check, and the frozen release inventory.

## Result

Canonical fixed audit, 512 evenly spaced windows per split.

| Metric | Final, step 6,000 | Best-by-training-eval, step 5,050 |
|---|---:|---:|
| Train BPB | 1.5056 | 1.5196 |
| Validation BPB | **1.4731** | 1.4873 |
| Test BPB | **1.4858** | 1.4991 |
| Validation loss | 3.6659 | 3.7012 |
| Test loss | 3.6313 | 3.6638 |
| Validation perplexity | 39.09 | 40.50 |
| Test perplexity | 37.76 | 39.01 |

The final checkpoint wins the fixed audit on every split, even though the
training-time evaluator selected step 5,050 as "best". The final checkpoint is
therefore the canonical V3 release. Both checkpoints are preserved.

## Training run

| Field | Value |
|---|---|
| Run | `baseline_full_v3` |
| Steps | 6,000 |
| Tokens (canonical) | 49,152,000 |
| Epochs over 155,026,386 train tokens | 0.317 |
| Wall time | 22,939.9 s (6 h 22 m) |
| Throughput | 1,999.4 tokens/s on 4 vCPU |
| Parameters | 5,839,360 |
| Final train loss | 3.8693 |
| Best training-time val | loss 3.4988, BPB 1.3748 at step 5,050 |
| Resumed from | step 401 |

Training config: context 256, 6 layers, 4 heads, `d_model` 256, `d_ff` 1,024,
vocab 4,096, dropout 0.1, tied embeddings, residual scaling. AdamW with LR
6e-4 cosine-decayed to 6e-5, 200 warmup steps, weight decay 0.1, grad clip 1.0,
micro-batch 4 with 8 accumulation steps (effective batch 32), seed 20261203.

## Fixed audit method

- One fixed set of 512 evenly spaced windows per split.
- Special tokens 0, 1 and 2 excluded from both the loss numerator and the byte
  denominator.
- Bytes are the exact UTF-8 length from the ByteLevel token map, not a decoded
  window approximation.
- `bits_per_byte = (sum of token nats / UTF-8 bytes) / ln(2)`.
- Dropout disabled, batch size 32, CPU.

Measured per split:

| Split | Windows | Content tokens | Special tokens | Bytes | Nats | BPB |
|---|---:|---:|---:|---:|---:|---:|
| Train | 512 | 129,061 | 2,011 | 457,355 | 477,307 | 1.5056 |
| Validation | 512 | 129,071 | 2,001 | 463,383 | 473,164 | 1.4731 |
| Test | 512 | 129,041 | 2,031 | 454,994 | 468,582 | 1.4858 |

Fixed-sample hashes:

- Train `46840b413b3b27b50530786d7f889b9cf5a39f921405d86011a46585346c28ab`
- Validation `1fb80159ddd83f9c6f53b57d80e02a133149f1d29ddc186b454d43d75423d978`
- Test `208679b52a46eca83481c819d5dac82e9d214efa401f581eac1eb405d3f0e69f`

## Why training-time BPB differs from the audit

The training-time evaluator reported best validation BPB 1.3748 at step 5,050.
The fixed audit reports 1.4873 for the same checkpoint. This is not a model
regression; the two measurements differ by construction:

- Training-time evaluation samples only 10 random batches instead of a fixed
  512-window set, so it has high variance run to run.
- It converts target token IDs to bytes by decoding the text, but its nats
  numerator includes the special-token positions that the byte denominator
  excludes. This makes the ratio optimistic.
- The audit excludes specials from both numerator and denominator and uses the
  exact tokenizer byte map.

Use the fixed audit values as canonical. Do not compare training-time BPB with
audit BPB.

## Token accounting

The trainer's counter reported 47,095,808 tokens. The canonical count is
`6,000 * 8,192 = 49,152,000` tokens. The counter is short by exactly
2,056,192 tokens, which is 251 steps at 8,192 tokens per step. The discrepancy
began with the step-400 resume, where token history was not restored with the
optimizer and RNG state. Step count and the training log are authoritative; the
release manifest records both values.

## Data provenance

- Dataset: `Salesforce/wikitext`, config `wikitext-103-raw-v1`.
- Tokenizer: BPE, vocab 4,096,
  `sha256 5717bac880480d8d959783969aea6b886dddfe8174021edff1edf5d8e3f9c3f9`.
- Train tokens 155,026,386; validation 324,838; test 371,090.
- Shards of 20,000,000 tokens.
- Provenance record:
  `sha256 58d924751c13e989518fd06dc5c93f8bec54081e67e999cc09ace7c149a9ee9c`.
- Split manifests: train `2b1774e0...`, validation `b85edcad...`, test
  `881ab387...` (full hashes in `artifacts/release_v3/audit/audit_v3.json`).

## PyTorch / Candle parity

Exported `artifacts/release_v3/model.safetensors` and ran the Rust Candle
runtime with the same config and tokenizer. On prompt `The` for 20 greedy
tokens, PyTorch and Candle produced identical text:

```text
Thew . 
 = = = = = = = = = = = = = 
```

Load time is ~0.08 s on the VPS; RSS is ~54 MB. Parity matched exactly, so the
deployed runtime reproduces the trained checkpoint.

The Rust/Candle `jeff-eval` executor also reproduces this audit. On the same
512-window sets, token counts, byte counts, and sample hashes match exactly;
BPB differs by 5.2e-6 on validation (1.4731526 vs 1.4731474) and 7.0e-6 on
test. The difference is float accumulation order, not a sample or accounting
difference.

## Frozen release

`artifacts/release_v3/` was created by copy, not move. V1 and V2 artifacts were
not modified.

| File | Bytes | SHA-256 |
|---|---:|---|
| `model.safetensors` | 23 MB | `e3e706108c49...` |
| `config.json` | 238 | `236a87053451...` |
| `tokenizer.json` | 260 KB | `5717bac88048...` |
| `reference.json` | 331 | `d112c92fcd63...` |
| `audit/audit_v3.json` | 5,888 | `5cf5a2a46877...` |
| `audit/audit_v3_best_step5050.json` | 5,950 | `1559a718a10b...` |
| `training/summary.json` | 287 | `b44c3da25b62...` |
| `training/train_log.jsonl` | 1.2 MB | `9fc5c78f564e...` |
| `training/training_status.json` | 472 | `ddb8cee87176...` |
| `manifest.json` | 3.9 KB | `9c7ec6e231b4...` |

Full checksums are in `artifacts/release_v3/SHA256SUMS`. Raw checkpoints remain
in `runs/baseline_full_v3/`:

- Best, step 5,050:
  `7058190f48e4a7c04f8555cd6116ebe6192a49bd8e0d361ffbf2c92682d5c0b6`
- Final, step 6,000:
  `b9291f5d4855e505df6b401122347f369341920c855b3cd8276384da630a5acc`

The audit record was produced from commit `951343a` with untracked report files
in the worktree (`dirty=true`). The manifest records this state.

## Limitations

- One run, 0.317 epoch over the corpus; V3 is undertrained by design.
- The audit uses 512 windows per split, not the full validation/test sets.
  Values are deterministic but carry sampling error.
- BPB is comparable across V1/V2/V3 on validation/test because the underlying
  WikiText documents are identical. Train BPB is not comparable: V1 trained on
  a 5,000-document subset.
- English WikiText only. BPB is a language-modeling metric, not a measure of
  chat quality or instruction following.
- The 5.8M-parameter model produces repetitive samples. That is expected at
  this scale and is not a runtime defect.
- CPU-only measurement. No GPU path was tested.

## Promotion

V3 is frozen, audited, and promoted with explicit owner approval. The live app
now serves the final checkpoint as `Jeff-LLM-003`; the promotion is recorded in
`deploy/RELEASE-003.md`. V4 (`baseline_full_v4`) started 2026-12-04 under
separate owner approval (`V4_TRAINING.md`) and does not modify this release.
Changing the public model again still requires owner approval.
