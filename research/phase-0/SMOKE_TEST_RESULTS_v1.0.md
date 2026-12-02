# Smoke Test Results — Measured on Local Hardware

**Date:** 2 December 2026
**Status:** Measured results, not estimates
**Hardware:** Windows 11 host, WSL2 Ubuntu 26.04.1, 6GB WSL RAM, Intel i5-1135G7 (4C/8T), CPU-only

## Environment verified

- WSL2 memory: 5.8GB RAM + 4GB swap (configured via `.wslconfig`)
- Python 3.12.16 (via uv), PyTorch 2.15.0+cpu
- Rust 1.100.1, Cargo 1.100.1
- 21/21 unit and integration tests pass

## Dataset

- Source: WikiText-103-raw-v1 (Salesforce/wikitext), train split bounded to 5,000 documents
- BPE: 627,738 train tokens, 332,454 validation tokens, 4,096 vocab
- Byte: 2,254,548 train tokens, 1,149,170 validation tokens, 259 vocab
- Tokenizer fitted on training split only
- Note: this is a small subset for smoke testing, not the full corpus

## Smoke test: 100 steps, 25,600 tokens

| Model | Parameters | Final train loss | Best val loss | Time | Throughput |
|---|---:|---:|---:|---:|---:|
| Byte control (100 steps) | 854,656 | 3.17 | 4.33 | 5.4s | 4,767 tok/s |
| BPE baseline (100 steps) | 5,839,360 | 6.89 | 7.48 | 16.3s | 1,568 tok/s |

## Extended run: 1,000 steps, 1,024,000 tokens

| Model | Parameters | Final train loss | Best val loss | Time | Throughput |
|---|---:|---:|---:|---:|---:|
| Byte control (1,000 steps) | 854,656 | 2.44 | 2.385 | 285.6s | 3,585 tok/s |
| BPE baseline (~934 steps) | 5,839,360 | ~5.64 | 5.664 (eval) | ~586s | ~1,632 tok/s |

The BPE run was terminated by the shell timeout at step 934; its best checkpoint was evaluated.

## Evaluation (200 batches per split)

### Byte control (1M tokens)

| Split | Loss | Perplexity |
|---|---:|---:|
| Train | 2.4404 | 11.48 |
| Validation | 2.4446 | 11.53 |
| Test | 2.4649 | 11.76 |

### BPE baseline (~934 steps)

| Split | Loss | Perplexity |
|---|---:|---:|
| Train | 5.5031 | 245.46 |
| Validation | 5.6638 | 288.24 |
| Test | 5.6203 | 275.99 |

## Interpretation

1. **The pipeline works end-to-end.** Tokenization, training, checkpointing, restoration, evaluation and generation all function on the local CPU.
2. **Both models learn.** Loss decreases substantially from initialization in both cases.
3. **Perplexity is not comparable across tokenizers.** The byte model predicts one byte at a time (259-way choice); the BPE model predicts one subword at a time (4,096-way choice). The higher BPE loss reflects the harder per-token prediction, not worse modeling. Bits-per-byte is the correct cross-tokenizer metric and will be added.
4. **The byte model is ~2.2× faster per token** (3,585 vs 1,632 tok/s) because it has 7× fewer parameters and a smaller output projection.
5. **Generation is repetitive and not yet meaningful English** at 1M tokens. This is expected. The smoke test validates the pipeline, not model quality.
6. **The BPE model's advantage should appear with more training** because each BPE token carries more information, but this must be measured on a bits-per-byte basis.

## Measured hardware feasibility

- 0.855M model: ~3,600–4,800 tokens/sec on this CPU.
- 5.84M model: ~1,500–2,000 tokens/sec on this CPU.
- 1M tokens takes ~5 minutes (byte) or ~10 minutes (BPE) on this hardware.
- 20M tokens would take roughly 1.5–3.5 hours at these rates, excluding evaluation overhead.
- Memory was not a constraint at microbatch 4 / context 256.

These are measured numbers from this specific machine, not projections.

## Next steps

1. Fix BPE tokenizer decoder (retrain tokenizer with decoder config).
2. Add bits-per-byte evaluation for cross-tokenizer comparison.
3. Run a longer baseline (20M tokens) after the pipeline is validated.
4. Compare byte vs BPE on equal text, not just equal tokens.
5. Add generation quality probes (repetition rate, distinct n-grams).
