# Report 5 — Initial Model Blueprint

**Status:** Proposed configuration; no implementation or training approved  
**Date:** 2 December 2026

## 1. Recommended baseline: LLM-001-candidate

| Component | Proposed value |
|---|---|
| Architecture | Decoder-only causal Transformer |
| Calculated parameters | **5,839,360**, including learned positional embeddings and tied token embeddings |
| Layers | 6 |
| Model width | 256 |
| Attention heads | 4 |
| Head width | 64 |
| MLP hidden width | 1,024 |
| Activation | GELU |
| Normalization | Pre-LayerNorm; final LayerNorm; epsilon 1e-5 |
| Context length | 256 tokens |
| Vocabulary | 4,096 total byte-level BPE entries, including PAD/BOS/EOS |
| Positional encoding | Learned absolute embeddings, initialized from scratch |
| Embedding/output weights | Tied |
| Linear biases | Disabled |
| Dropout | 0.1 on residual/attention/embedding paths; exact placement specified in config |
| Precision | FP32 for initial CPU baseline |
| Initialization | Truncated normal, mean 0, std 0.02 for matrices/embeddings; residual output projections scaled by 1/sqrt(2L); norms weight 1, bias 0 |
| Tokenizer | Independently trained byte-level BPE on training split only |
| Training objective | Next-token cross-entropy, ignoring PAD targets |

### Parameter calculation

```text
Token embedding:                 4,096 × 256 = 1,048,576
Position embedding:                256 × 256 =    65,536
Per block:
  Q, K, V, output projections:  4 × 256 × 256 =   262,144
  MLP:                    2 × 256 × 1,024 =   524,288
  Two LayerNorms, weight + bias:  2 × 2 × 256 =     1,024
  Block total:                                  787,456
Six blocks:                                  4,724,736
Final LayerNorm:                                    512
Total:                                        5,839,360
```

The implementation must calculate and record the actual count from instantiated tensors. The table is the contract; a discrepancy is a test failure, not a detail to hide.

## 2. Why this is the right starting point

- It sits comfortably within the approved 1M–10M range without being a trivial bigram/embedding model.
- Six layers provide repeated attention/MLP composition while remaining small enough for CPU experiments.
- Width 256 and four heads provide a conventional 64-wide head without excessive head fragmentation.
- The 4,096 vocabulary leaves about 4.79M parameters beyond the token embedding, avoiding the common tiny-model failure where embeddings consume almost all capacity.
- Context 256 is enough to test local coherence and positional behavior while limiting attention memory.
- Learned positions, LayerNorm and GELU form a well-understood baseline. More modern substitutions would confound the first experiment.
- Tied embeddings reduce parameters and provide a strong small-model inductive bias.

This model should not be expected to possess broad factual knowledge, reliable reasoning or autonomous research ability. Its purpose is to make every component measurable.

## 3. 1M-class control configuration

A second, smaller control is useful for debugging and scaling comparisons:

| Component | Value |
|---|---|
| Vocabulary | 259 byte symbols plus PAD/BOS/EOS represented within the byte interface |
| Layers | 4 |
| Width | 128 |
| Heads | 4 |
| MLP width | 512 |
| Context | 256 |
| Position | Learned |
| Estimated parameters | Approximately 0.85M, subject to exact special-token/bias accounting |
| Role | Smoke test, framework parity, overfit test and lower bound for scaling comparisons |

The byte control is not expected to match BPE quality per token. It answers whether the implementation learns and whether vocabulary/sequence-length tradeoffs matter.

## 4. Tokenizer specification

- Algorithm: byte-level BPE, independently fitted; no pretrained vocabulary.
- Vocabulary: 4,096 including PAD, BOS and EOS.
- Normalization: preserve case and punctuation; use UTF-8 byte fallback; do not apply destructive Unicode normalization in the baseline.
- Special-token IDs: fixed and recorded. PAD is never used as a training target.
- Training corpus: training split only, with a deterministic bounded sample if memory requires it.
- Artifacts: vocabulary/merge data, tokenizer configuration, training manifest and SHA-256 digest.
- Tests: round-trip text, empty string, whitespace, long words, non-ASCII, malformed UTF-8 handling, document boundaries and special-token behavior.

## 5. Data requirements

### Baseline corpus

Subject to owner approval and rights review, use a pinned **WikiText-103-raw-v1** training split, with validation/test splits preserved. This provides real edited English and a documented benchmark lineage without requiring a large web-scale ingestion.

### Token budget

- **Pipeline smoke:** 100k–1M tokens to establish correctness, not quality.
- **Initial reproducible baseline:** 20M processed tokens.
- **Conditional extension:** 100M processed tokens only after throughput and learning curves justify it.
- If the selected corpus cannot supply the budget without excessive repetition, report epochs and unique-token count rather than hiding repeated passes.
- Validation/test text is never used for tokenizer fitting or checkpoint selection beyond the predefined validation protocol.

### Data manifest

Record source URL and version, retrieval timestamp, rights notes, source hashes, extraction/cleaning recipe, deduplication method, split policy, tokenizer digest, token counts, shard hashes and decontamination checks.

## 6. Training configuration

| Setting | Proposed baseline |
|---|---|
| Optimizer | AdamW |
| Peak learning rate | 6e-4, to be validated by the pilot rather than assumed optimal |
| Minimum learning rate | 6e-5 |
| Betas | (0.9, 0.95) |
| Epsilon | 1e-8 |
| Weight decay | 0.1 on matrix/embedding weights; 0 on norms and biases |
| Schedule | Linear warmup for 200 optimizer steps, then cosine decay to minimum |
| Gradient clipping | Global norm 1.0 |
| Microbatch | 4 sequences × 256 tokens = 1,024 tokens |
| Gradient accumulation | 16 microbatches |
| Tokens per optimizer step | 16,384 |
| Precision | FP32; loss scaling not applicable |
| Data order | Seeded shuffle of document blocks; no cross-split mixing |
| Checkpoint interval | Every 250 optimizer steps and at end; retain best validation and last resumable state |
| Validation interval | Every 250 optimizer steps on a fixed bounded validation sample |
| Initial seeds | 20261202, 20261203, 20261204 for uncertainty estimates if budget permits |
| Early stopping | Only for failed/diverged runs; do not select the final checkpoint using test data |

The learning rate and batch are starting hypotheses informed by common small-Transformer practice, not measured optima. The pilot may amend them through a documented experiment proposal.

## 7. Initialization and stability checks

Before a long run, require:

1. Every trainable tensor has the expected shape and finite initial values.
2. Every trainable parameter receives a finite, nonzero gradient after a forward/backward pass.
3. Logits and gradients match the reference implementation within stated tolerances.
4. A small fixed batch can be overfit; failure indicates an implementation/optimization problem.
5. Changing token positions changes the intended positional representation.
6. Shuffling tokens across a document boundary degrades the expected prediction relationship.
7. Restoring a checkpoint reproduces the next batch and optimizer trajectory within tolerance.
8. Loss is finite, gradient norms are logged and clipping events are counted.

## 8. Evaluation plan

### Primary metrics

- Token-level validation/test negative log-likelihood.
- Perplexity, reported only with tokenizer and split identity because values are not comparable across arbitrary tokenizations.
- Bits per byte as a tokenizer-independent secondary view.
- Unique-token and repeated-epoch counts.
- Training tokens/second, wall time, peak RSS and checkpoint size.

### Capability and robustness probes

- Fixed generation prompts with greedy and seeded sampling outputs, retained as qualitative artifacts rather than sole evidence.
- BLiMP-style minimal pairs where licensing and contamination controls permit.
- Long-range subject/verb agreement and context-copy probes.
- Memorization/overlap checks between generated text and training samples.
- Calibration/uncertainty summaries for multiple-choice probes; do not interpret confidence as correctness.

### Comparison protocol

- Use the same data order policy and evaluation examples for candidate/predecessor comparisons.
- Repeat with at least three seeds when affordable; report mean, sample standard deviation and per-seed results.
- Use paired bootstrap or an appropriate paired test for per-example metrics, with multiple-comparison caution across many tasks.
- Report effect sizes and regressions, not only p-values.
- Keep a final test set sealed until the candidate and analysis plan are frozen.
- Never select a successor using the model's own explanation of its improvement.

## 9. Smallest meaningful first experiment

The first experiment is not a full training run. It is a four-stage gate:

1. **Unit/parity gate:** tokenizer fixtures, parameter count, forward/backward parity, gradient-flow and exact-resume tests.
2. **Overfit gate:** memorize a tiny fixed batch to demonstrate that optimization can work.
3. **Pilot gate:** process 1M tokens, verify loss reduction against a unigram/bigram baseline, stable memory and valid checkpoints.
4. **Baseline gate:** only after the above, propose the 20M-token, three-seed baseline and its evaluation.

Acceptance requires reproducible artifacts and measurements, not a visually impressive sample. A model that generates plausible text while failing checkpoint or evaluation controls is not an acceptable baseline.

## 10. Why not begin with 10M parameters or a large corpus?

A 10M model is a valid later scaling point, but starting there increases iteration cost before the data/evaluation pipeline is trusted. Likewise, a web-scale corpus adds provenance and decontamination problems without answering the first scientific question: can this project independently train, restore, measure and reproduce a tiny language model?