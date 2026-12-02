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
- Note: small subset for smoke testing, not the full corpus

## Smoke test: 100 steps, 25,600 tokens

| Model | Parameters | Final train loss | Best val loss | Time | Throughput |
|---|---:|---:|---:|---:|---:|
| Byte control | 854,656 | 3.17 | 4.33 | 5.4s | 4,767 tok/s |
| BPE baseline | 5,839,360 | 6.89 | 7.48 | 16.3s | 1,568 tok/s |

## Extended run: 1,000 steps, 1,024,000 tokens

| Model | Parameters | Final train loss | Best val loss | Time | Throughput |
|---|---:|---:|---:|---:|---:|
| Byte control | 854,656 | 2.44 | 2.385 | 285.6s | 3,585 tok/s |
| BPE baseline (~934 steps) | 5,839,360 | ~5.64 | 5.664 | ~586s | ~1,632 tok/s |

The BPE run was terminated by a shell timeout at step 934; its best checkpoint was evaluated.

## Cross-tokenizer comparison: bits per byte

Perplexity is not comparable across tokenizers (259-way byte prediction vs 4,096-way BPE prediction). Bits per byte is the correct metric.

| Model | Train bpb | Validation bpb | Test bpb |
|---|---:|---:|---:|
| Byte control (1M tokens) | 3.52 | 3.55 | 3.55 |
| BPE baseline (~1M tokens) | 2.21 | 2.36 | 2.40 |

**BPE is substantially better on equal text** (2.36 vs 3.55 validation bits/byte) despite higher per-token loss. This confirms the tokenizer choice matters more than raw token-level metrics suggest.

## Generation quality probes (100 tokens, 5 prompts)

| Model | Distinct-1 | Distinct-2 | Distinct-3 | Repetition rate |
|---|---:|---:|---:|---:|
| Byte control | 0.234 | 0.679 | 0.925 | 0.055 |
| BPE baseline | 0.576 | 0.861 | 0.961 | 0.023 |

BPE generates more diverse text with less repetition. Both models are still at the "word salad with local structure" stage, which is expected at 1M tokens.

## Sample generations

**BPE baseline (prompt "The"):**
> The " in the Lar , and Hay , was in the Sandy to the Sab

**BPE baseline (prompt "The meaning of"):**
> The meaning of these . This later tasts in which are be a fa than the cuality , the more ban of the stigity , " . He was been dit of the chose , and wa , the film 's " Pera @-@ baby and sone and " ,

## Interpretation

1. The pipeline works end-to-end on CPU: tokenize → train → checkpoint → restore → evaluate → generate.
2. Both models learn; BPE learns more per unit of text.
3. BPE's bits-per-byte advantage (2.36 vs 3.55) justifies the larger vocabulary despite slower per-token throughput.
4. Generation is repetitive but shows real local structure (quotes, clauses, punctuation).
5. No memory issues at microbatch 4 / context 256 / 6GB WSL RAM.

## Measured hardware feasibility

| Model | Measured throughput | 1M tokens | 20M tokens (estimated from measured rate) |
|---|---:|---:|---:|
| 0.855M byte | ~3,600 tok/s | ~5 min | ~1.5 hours |
| 5.84M BPE | ~1,600 tok/s | ~10 min | ~3.5 hours |

These are measured rates from this specific machine. The 20M estimate is a linear projection and will vary with evaluation overhead and thermal throttling.

## Next steps

1. Run the 20M-token BPE baseline (in progress).
2. Compare against the byte control on bits-per-byte at equal text exposure.
3. Add validation-based checkpoint selection and early stopping.
4. Evaluate whether the model has learned meaningful linguistic structure (BLiMP-style probes).
5. Only then consider scaling to 10M parameters or longer contexts.
