# Report 4 — Hardware and Training Feasibility

**Status:** Research draft; no ML benchmark executed  
**Date:** 2 December 2026  
**Evidence convention:** “Measured” means read directly from the local system. “Estimated” means analytical projection, not a benchmark.

## 1. Verified environment

### Windows host — measured

| Component | Finding |
|---|---|
| OS | Windows 11 Home Single Language, build 26300, 64-bit |
| CPU | 11th Gen Intel Core i5-1135G7, 4 physical cores, 8 logical processors, 2.40GHz base |
| CPU features | AVX2 and AVX-512 family flags visible under WSL2; actual sustained throughput unknown |
| RAM | 8,109,191,168 bytes, approximately 8GB; eight 1GB modules reported |
| Memory speed | 4267 MT/s reported; effective bandwidth not measured |
| GPU | Intel Iris Xe Graphics, integrated; approximately 2GB adapter memory reported by Windows |
| Dedicated GPU | None detected |
| Storage | Samsung NVMe SSD, approximately 512GB, healthy |
| Free storage | Approximately 109.25GB on C: at inspection |
| Toolchains | Git 2.55.0, Rust/Cargo 1.97.1, Python 3.11.4, Node.js 22.23.2 |
| WSL | WSL2 with Ubuntu 26.04.1 LTS; GCC 15.2.0 and Python 3.14.4 inside Ubuntu |

### WSL2 constraints — measured

- Ubuntu currently reports approximately 3.86GB RAM and 1GB swap.
- Ubuntu sees eight logical CPUs.
- The Linux filesystem reports approximately 1.08TB virtual capacity and about 1.02TB available; this is not the same as physical free space.
- Rust is available on Windows but was not on the Ubuntu PATH at inspection.
- The local project directory is not yet a Git working tree.

### Unknowns

- Whether the “96GB memory” in the approved documents refers to another accessible machine.
- Sustained CPU throughput, memory bandwidth, thermal throttling and power limits.
- Whether the integrated GPU has a usable, supported ML training backend for the selected framework.
- Native Linux versus WSL2 performance.
- Actual framework memory use, tokens/second and compilation time.
- Whether another CUDA/ROCm/Metal machine will become available.

No GPU is assumed. In particular, Iris Xe is not treated as equivalent to a CUDA GPU.

## 2. Reference configurations used for estimates

These are feasibility configurations, not claims that all must be trained. They use a decoder-only Transformer, tied input/output embeddings, learned positional embeddings, no linear-layer biases, and two LayerNorm parameters per normalized feature.

| Target | Vocabulary | Layers | Width | Heads | MLP width | Context | Calculated parameters |
|---|---:|---:|---:|---:|---:|---:|---:|
| 1M-class | 259 | 4 | 128 | 4 | 512 | 256 | 854,656 |
| 5M-class | 4,096 | 6 | 256 | 4 | 1,024 | 256 | 5,839,360 |
| 10M-class | 4,096 | 7 | 320 | 5 | 1,280 | 256 | 10,003,840 |

The dominant parameter terms are:

```text
embedding parameters       = vocabulary × width
position parameters        = context × width
per Transformer block      ≈ 4d² + 2d×d_ff + normalization/bias terms
total                      = embeddings + positions + L×block + final norm
```

A byte tokenizer with 259 symbols would reduce embedding cost substantially. An untied output head would add another vocabulary × width matrix and is not assumed.

## 3. Static memory requirements

### FP32 training state — analytical

The following uses decimal MB and counts parameters, gradients and Adam first/second moments. It excludes activations, temporary buffers, allocator overhead and the framework itself.

| Parameters | Weights only, FP32 | Weights + gradients + Adam moments | Training checkpoint without gradients |
|---|---:|---:|---:|
| 854,656 | 3.42MB | 13.67MB | 10.26MB |
| 5,839,360 | 23.36MB | 93.43MB | 70.07MB |
| 10,003,840 | 40.02MB | 160.06MB | 120.05MB |

A resumable checkpoint must additionally preserve scheduler position, RNG states, data order/position, gradient-accumulation state, tokenizer/model configuration and software versions. Safetensors alone is an inference-weight format, not a complete training checkpoint.

### Activation and runtime memory — estimated range

Activation memory depends on microbatch, sequence length, implementation, kernel fusion and which intermediates are retained for backpropagation. Important terms include:

- Q, K, V and output projections.
- Per-head attention score and probability matrices of size B×H×T×T.
- MLP intermediates of size B×T×d_ff.
- Residual, normalization and dropout states.
- Output logits of size B×T×V; at B=8, T=256 and V=4,096, one FP32 logits tensor is about 33.5MB before additional copies.
- Framework workspaces, temporary buffers and memory-allocator fragmentation.

For the reference models at B=1 and T=256, the attention matrices themselves are only a few MB per stored layer-wide set. At B=8 they become tens of MB per stored set, and multiple saved sets plus MLP/logit buffers can produce a working set of hundreds of MB to potentially more than 1GB. This is an estimate, not a measured bound.

**Practical implication:** static model state is small; the model is not the main memory problem. WSL's current 3.86GB limit, framework overhead, activations and data handling determine feasibility. Start with microbatch 1–4 and use gradient accumulation to reach the desired token batch. Measure peak resident memory before increasing microbatch.

### Dataset memory

- Store token IDs in memory-mapped binary shards rather than loading the full corpus.
- For vocabularies below 65,536, uint16 token IDs are sufficient: 100M tokens occupy about 200MB before filesystem overhead.
- Keep source text, cleaned text, token shards, manifests and tokenizer files separately.
- A practical initial storage reserve is 5–10GB for source/cache/tokenized data and several checkpoints; this is a planning allowance, not a measured corpus size.
- Avoid keeping a full Python dataset, token list and training batch simultaneously in RAM.

## 4. Compute model and duration estimates

A common first-order approximation for dense Transformer training is:

```text
C ≈ 6 × N × D
```

where C is training FLOPs, N is parameter count and D is processed tokens. It omits some architecture-specific terms and does not predict achieved hardware throughput. Chinchilla-style token/parameter ratios are useful context, but the referenced scaling studies did not establish a compute-optimal recipe for this 1M–10M regime.

The following table shows **elapsed time at three hypothetical sustained effective throughputs**. These are scenarios, not forecasts; no throughput has been measured on this machine.

| Model | Tokens | Approx. FLOPs | 50 GFLOP/s | 25 GFLOP/s | 10 GFLOP/s |
|---|---:|---:|---:|---:|---:|
| 0.855M | 20M | 1.03×10¹⁴ | 0.6h | 1.1h | 2.8h |
| 0.855M | 100M | 5.13×10¹⁴ | 2.8h | 5.7h | 14.2h |
| 5.84M | 20M | 7.01×10¹⁴ | 3.9h | 7.8h | 19.5h |
| 5.84M | 100M | 3.50×10¹⁵ | 19.5h | 38.9h | 97.3h |
| 10.00M | 200M | 1.20×10¹⁶ | 66.7h | 133.3h | 333.3h |
| 10.00M | 1B | 6.00×10¹⁶ | 333.3h | 666.7h | 1,666.7h |

At 5 GFLOP/s, the times double relative to the 10 GFLOP/s column. Real runs also incur validation, checkpointing, data loading, thermal throttling and failed-run overhead. Small matrix operations may be dominated by framework and memory overheads rather than peak arithmetic throughput. Attention adds sequence-dependent work not captured fully by the simple estimate.

## 5. Feasibility by model size

### 1M-class

- **CPU feasibility:** High for a short pipeline/smoke experiment, subject to WSL memory and implementation quality.
- **Data:** 20M tokens is a reasonable first experimental budget; 100M is more informative but should follow throughput measurement.
- **Storage:** Trivial for weights; modest for data and checkpoints.
- **Expected limitation:** Capacity and byte-level sequence length are more likely to limit quality than RAM.
- **Role:** Best first reproducibility and framework-validation target.

### 5M-class

- **CPU feasibility:** Plausible for a small baseline if a 20M-token pilot demonstrates acceptable throughput and stability.
- **Data:** 100M tokens is a useful research target, not a promise of broad English competence.
- **Memory:** Static state remains small; microbatch selection and runtime overhead dominate.
- **Role:** Recommended primary baseline size if the pilot supports it.

### 10M-class

- **CPU feasibility:** Technically possible but potentially slow enough to impede research iteration.
- **Data:** A 200M-token run is a substantial CPU commitment; 1B tokens is not a sensible initial assumption on this host.
- **GPU:** A modest dedicated GPU would make experimentation more comfortable, but the requirement should be established by measurement, not assumed.
- **Role:** A later controlled scaling candidate, not the default starting point.

## 6. GPU considerations

A future dedicated GPU should be evaluated on:

- Supported framework backend and operator coverage.
- VRAM and memory bandwidth.
- FP32 versus lower-precision behavior.
- Deterministic operation support.
- Data-transfer and launch overhead at tiny batch sizes.
- Cost per completed experiment, including failed runs and idle time.

For 1M–10M models, a GPU with 4–8GB VRAM would plausibly hold the model and moderate microbatches, but this is not a validated minimum. Framework support and kernel efficiency matter more than the nominal parameter memory. No cloud expenditure is justified merely to run the 1M smoke test. A later cost-benefit request should compare measured CPU completion time and cost against a specific GPU offer.

## 7. Recommended benchmark before training approval

The following benchmark is a plan only and was not executed during the research-only phase:

1. Verify native Windows and WSL2 separately; do not combine their results.
2. Record OS, framework, BLAS, compiler, thread count and environment variables.
3. Run fixed matrix-multiplication and attention-shaped workloads in FP32 with warmup and repeated trials.
4. Measure a tiny Transformer forward/backward pass using identical initial weights across frameworks.
5. Record tokens/second at B=1, 2, 4 and 8, T=256, with fixed thread counts.
6. Record peak RSS/VRAM, compilation time, startup time and steady-state latency.
7. Verify every trainable parameter receives a finite, nonzero gradient.
8. Compare logits and parameter gradients against a PyTorch reference within stated tolerances.
9. Test exact checkpoint restoration, including optimizer, RNG and data position.
10. Estimate full-run duration only from the measured end-to-end training step, including data loading and periodic evaluation.

## 8. Conclusions

- The verified machine can plausibly support tiny-model research, but the 96GB assumption is false for this host.
- Parameter and optimizer memory are modest even at 10M parameters. Activation/framework overhead, memory bandwidth and CPU throughput are the real constraints.
- A 1M-class smoke experiment is the lowest-risk entry point. A 5M-class baseline is reasonable after measurement. A 10M-class run should be justified by results rather than hardware availability.
- The integrated GPU must not be part of the baseline plan without a separately verified backend.
- All duration figures remain uncertain until an approved end-to-end benchmark is run.

## Sources

- Jordan Hoffmann et al., “Training Compute-Optimal Large Language Models,” 2022. https://arxiv.org/abs/2203.15556
- Jared Kaplan et al., “Scaling Laws for Neural Language Models,” 2020. https://arxiv.org/abs/2001.08361
- Local read-only system inventory performed 2 December 2026.