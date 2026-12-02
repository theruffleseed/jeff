# Report 10 — Final Research and Implementation Proposal

**Status:** Consolidated research proposal; no implementation, dataset ingestion or experiment approved  
**Date:** 2 December 2026

## Executive proposal

Build the project as a measurement-first research programme:

1. Start with a 5.84M-parameter decoder-only Transformer and a 0.855M-parameter byte-level control.
2. Train an independently fitted 4,096-entry byte-level BPE tokenizer; use a 259-symbol byte tokenizer for the strict 1M control.
3. Use PyTorch as the reference/research implementation and Rust for the durable tokenizer, inference runtime and control plane. Retain Burn as the strict Rust-native training alternative and Candle as the preferred Rust inference runtime after parity testing.
4. Use a pinned WikiText-103-raw-v1 subset as the proposed first real-English corpus, subject to owner approval and source-rights review. Keep Simple English Wikipedia and curated Standard Ebooks/Project Gutenberg texts as alternatives.
5. Begin with framework/gradient/resume gates, then a 100k–1M-token smoke test, a 1M-token pilot, and only then a 20M-token baseline. A 100M-token extension requires evidence.
6. Build a local-first Rust/SQLite research platform with backend-enforced approvals, immutable registries, independent evaluation and a replaceable model runtime.
7. Treat external memory, weight consolidation and scheduled learning as separate mechanisms. Require replay/EWC/cumulative-retraining baselines and multi-stage retention evidence.
8. Permit autonomous research only through a narrow, deterministic, externally evaluated controller. Synthetic data and controller self-modification are late, separately approved stages.

## 1. Recommended initial technology stack

| Layer | Recommendation | Rationale / tradeoff |
|---|---|---|
| Research model/trainer | Python + pinned PyTorch | Lowest-risk autodiff and reproducibility baseline; model/loop implemented directly from scratch |
| Rust-native training alternative | Burn | Broadest Rust backend/training ambition; higher version/performance verification risk |
| Rust inference runtime | Candle | Lightweight Python-free serving; verify operator/logit parity |
| LibTorch route | tch-rs if needed | Mature kernels at the cost of heavy native/ABI dependency |
| Tokenizer | Rust tokenizers ecosystem or equivalent permissively licensed implementation, independently fitted | Independent vocabulary without inventing a new algorithm |
| Weight exchange | Safetensors + config + checksums | Safe, framework-neutral inference artifacts |
| Training checkpoint | Full application-managed state | Safetensors alone does not preserve optimizer/RNG/data state |
| Platform backend | Rust, Axum, Tokio, SQLx | Typed local control plane and process supervision |
| Metadata | SQLite WAL + foreign keys | Proportionate single-writer local store |
| Artifacts | SHA-256-addressed filesystem store | Immutable datasets/checkpoints/logs without DB bloat |
| Frontend | Askama + htmx + small JS + SSE | Low operational/build complexity; replaceable later |
| Execution | DB queue + supervised child processes | Atomic approvals, isolation from backend crashes, language flexibility |
| Remote access | Loopback + SSH tunnel | Smallest secure default |

The two-language split creates a dual-implementation burden. A canonical model/tokenizer specification and automated parity fixtures are therefore mandatory. If this burden dominates, remain PyTorch-only until the architecture stabilizes, or choose Burn for one Rust-native implementation with explicit risk acceptance.

## 2. Recommended model configuration

### Primary baseline

- **Parameters:** 5,839,360 by explicit calculation.
- **Architecture:** 6-layer decoder-only Transformer, width 256, 4 heads, head width 64, GELU MLP width 1,024.
- **Context:** 256 tokens.
- **Vocabulary:** 4,096 byte-level BPE entries including PAD/BOS/EOS.
- **Positions:** learned absolute embeddings.
- **Normalization:** Pre-LayerNorm and final LayerNorm, epsilon 1e-5.
- **Embeddings:** tied input/output; no linear biases.
- **Initialization:** truncated normal std 0.02; residual output projections scaled by 1/sqrt(2L); norm weights 1/biases 0.
- **Precision/regularization:** FP32; dropout 0.1 initially.

### Control

- **Parameters:** 854,656 by the same accounting convention.
- **Architecture:** 4 layers, width 128, 4 heads, MLP 512, context 256.
- **Tokenizer:** 259-symbol byte interface.
- **Purpose:** framework parity, smoke/overfit tests and lower-bound scaling evidence.

The primary model is not expected to demonstrate broad factual knowledge, robust reasoning or autonomous research. It is a measurable baseline.

## 3. Recommended first training dataset

### Proposed baseline: WikiText-103-raw-v1

**Why:** real edited English, a documented benchmark lineage, manageable size and existing train/validation/test separation. The raw variant avoids inheriting a word-level vocabulary.

**Conditions before ingestion:**

- Pin the exact dataset revision and source files.
- Preserve the card's license metadata discrepancy: CC BY-SA 3.0/GFDL metadata versus CC BY-SA 4.0 prose.
- Check source/article terms and record the rights decision; do not silently “correct” the discrepancy.
- Record source hashes, extraction/cleaning recipe, deduplication and decontamination.
- Fit the tokenizer only on the training split.
- Use validation for predefined model selection; keep a final test set sealed until the analysis plan is frozen.

### Alternatives

- **Simple English Wikipedia pinned dump:** documented GFDL/CC BY-SA terms, but more extraction/cleaning and split construction.
- **Standard Ebooks or curated Project Gutenberg books:** cleaner edited prose and U.S. public-domain claims/dedications, but jurisdiction-specific status, older style and per-book provenance require care.
- **The Pile/ROOTS/Dolma/RedPajama:** valuable documentation and processing methods, but excessive scale and heterogeneous rights for the first local corpus.

### Not eligible without amendment

- **TinyStories:** scientifically important tiny-model evidence, but generated by GPT-3.5/GPT-4. It is teacher-generated training data under the current Constitution.
- **FineWeb:** useful web-scale research source, but dataset-level ODC-BY metadata does not resolve every underlying page's rights and its scale is unnecessary.

No dataset has been downloaded or ingested.

## 4. Recommended training methodology

| Setting | Proposal |
|---|---|
| Objective | Next-token cross-entropy, PAD targets ignored |
| Optimizer | AdamW, betas (0.9, 0.95), epsilon 1e-8 |
| Learning rate | 6e-4 peak, 6e-5 minimum; hypothesis to validate, not a claimed optimum |
| Schedule | 200-step linear warmup, cosine decay |
| Weight decay | 0.1 on matrices/embeddings; 0 on norms/biases |
| Gradient clipping | Global norm 1.0 |
| Microbatch | 4 × 256 tokens = 1,024 tokens; reduce if memory requires |
| Accumulation | 16 microbatches = 16,384 tokens/optimizer step |
| Precision | FP32 |
| Checkpoint | Every 250 optimizer steps and at end; retain last resumable and best-validation artifacts |
| Validation | Fixed bounded sample every 250 steps |
| Seeds | 20261202, 20261203, 20261204 where affordable |
| Data order | Seeded document-block shuffle; no cross-split mixing |

### Gates

1. **Parity/unit gate:** tokenizer fixtures, parameter count, gradient flow, logits/gradients and exact resume.
2. **Overfit gate:** memorize a tiny fixed batch.
3. **Smoke gate:** 100k–1M tokens; validate loss reduction against unigram/bigram controls, stable memory and checkpoint restoration.
4. **Pilot gate:** 1M tokens with complete metrics and an approved decision on whether to continue.
5. **Baseline gate:** 20M processed tokens, preferably three seeds, with a frozen evaluation plan.
6. **Extension gate:** 100M tokens only if throughput and learning curves justify the cost.

## 5. Recommended evaluation strategy

### Metrics

- Validation/test negative log-likelihood and perplexity with tokenizer/split identity.
- Bits per byte as a tokenizer-independent secondary view.
- Unique tokens, repeated epochs and data-mixture proportions.
- Tokens/second, wall time, peak RSS, checkpoint size and total search/training cost.
- Fixed qualitative generations retained as artifacts, never as sole evidence.
- BLiMP-style minimal pairs and targeted agreement/context probes where rights/contamination permit.
- Memorization/overlap and calibration summaries with appropriate caveats.

### Successor protocol

- Separate system, parametric and controller successor claims.
- Use the 2×2 frozen/updated weights × frozen/updated memory design to attribute gains.
- Compare against naive fine-tuning, replay, EWC, replay+EWC and cumulative retraining as relevant.
- Preregister primary endpoints, practical improvement thresholds, old-task non-inferiority margins and stopping rules.
- Evaluate champion/challenger on the same locked items; report effect sizes and 95% confidence intervals.
- Use independent training runs as the primary experimental units for training-algorithm claims; estimate variance and power from pilots.
- Correct for multiple confirmatory endpoints; treat broad task searches as exploratory unless controlled.
- Keep a final test set untouched until candidates and analysis are frozen.
- Report all failed trials and search costs; never select a successor using the model's own assessment.

## 6. Recommended software architecture

The platform is a local-first modular monolith with strict trust boundaries:

- Browser -> Rust backend only.
- Backend owns identity, registries, approvals, queue, scheduler, chat, artifacts, metrics and events.
- SQLite stores metadata and transactional state; digest-addressed files store large artifacts.
- Training/chat runners and evaluation controllers are separate supervised processes.
- The candidate model cannot read sealed tests or write evaluation results.
- Approval binds an immutable experiment revision, code/environment, data/model/checkpoint digests, resource limits and operation.
- Approval consumption and queue insertion commit atomically; the scheduler rechecks the digest before spawn.
- Runs have attempts and leases; retries do not erase failures.
- Model/dataset/checkpoint versions are immutable; mutable channels are projections.
- The model runtime can be replaced without rebuilding the dashboard.

## 7. Dashboard implementation plan

1. **Foundation:** authentication, registries, artifact staging, migrations, transactional events and tested backups.
2. **Execution:** exact-digest approvals, queue, supervised runner, logs/metrics, cancellation and restart reconciliation.
3. **Research UX:** model status, training progress, experiment history, lineage, chat, comparisons and notifications.
4. **Evaluation:** sealed suites, separate identities, candidate/evaluator split and validated result import.
5. **Hardening:** threat-model tests, restore drills, retention, optional OS sandbox and remote-worker adapter.

Required views include model status, research activity, hypotheses/weaknesses, experiments and failures, lineage/comparisons, CPU/RAM/disk/resource use, approval centre, research journal and generation identity. Reasoning summaries, tool calls, intermediate outputs and generated explanations must be labeled separately from actual observable computations.

## 8. Long-term learning architecture

- **External memory:** source, semantic, episodic, replay and retrieval-index stores with provenance, quarantine, revision and rebuildability.
- **Scheduled consolidation:** proposals based on data volume, shift, retention loss or resources; a calendar alone is not a scientific trigger.
- **Weight learning:** approved candidate checkpoints evaluated against replay/EWC/cumulative controls across multiple stages.
- **Self-evaluation:** evidence-backed weakness records; model-generated hypotheses cannot modify metrics or tests.
- **Synthetic data:** verified, labeled, deduplicated and accumulated with real anchors; never silently substituted.
- **Controller:** deterministic proposal/approval/execution/analysis loop with a narrow grammar and random-search baseline.
- **Successor lineage:** immutable champion/challengers, independent release evaluation, owner-approved promotion and rollback.

## 9. Research evolution strategy

1. Independent evaluation, versioning and reproducibility.
2. External memory/RAG with retrieval-disabled controls.
3. Real replay and EWC baselines across multiple updates.
4. Verified synthetic-data accumulation with real anchors.
5. Bounded HPO/data-mixture controller with random-search baselines.
6. NAS/meta-learning only if simpler methods plateau and search costs are justified.
7. Sandboxed controller self-modification last.

The project should retain useful negative results even if recursive self-improvement is never achieved.

## 10. Implementation task sequence

The detailed dependency/acceptance plan is in Report 8. In summary:

1. Resolve hardware/OS/corpus/framework decisions and establish Git/environment.
2. Build parity harness and tokenizer/dataset pipelines.
3. Implement model, trainer, checkpoints, inference and baseline evaluation.
4. Add protected evaluation and registries.
5. Add platform foundation, approvals, queue and supervised execution.
6. Add dashboard/chat/notifications.
7. Add external memory and multi-stage continual-learning experiments.
8. Add evidence-backed weakness records and bounded controller search.
9. Add isolated code-change execution only after governance is proven.
10. Add successor promotion and bounded controller self-modification last.

## Decisions requiring owner approval

### A. Immediate research/implementation decisions

1. **Authoritative machine:** confirm whether the 8GB laptop is the target or whether a 96GB machine exists.
2. **OS target:** approve WSL2 Ubuntu, native Linux or another host; approve any resource-limit changes.
3. **Repository:** authorize initializing/connecting the local Git working tree to the existing GitHub repository without altering approved documents.
4. **Framework split:** approve PyTorch research + Rust runtime, or make Rust-native training a hard requirement and select Burn for deeper validation.
5. **Initial corpus:** approve WikiText-103-raw-v1 or an alternative, including the rights-review approach and license-discrepancy handling.
6. **Tokenizer:** approve 4,096-entry byte-level BPE with a 259-byte control.
7. **Initial experiment budget:** approve parity/smoke/pilot/baseline gates and the 20M-token baseline, with 100M only after review.
8. **Evaluation policy:** approve protected splits, seed budget, practical improvement thresholds and old-task non-inferiority approach.

### B. Separate restricted approvals

- Package installation and environment configuration.
- Dataset download/ingestion and any derived-data publication.
- Every experiment campaign and any cloud/external API use.
- Model release/promotion.
- Remote access exposure.
- Autonomous code execution and any expansion of its scope.
- Any amendment permitting teacher-generated data, distillation or TinyStories.

## Final recommendation

Proceed only with the research and planning package at this stage. The strongest first result is not an impressive generated paragraph; it is a reproducible, independently evaluated baseline whose data, weights, code, failures and limitations are all preserved. That foundation is what makes later continual-learning and self-improvement claims scientifically meaningful.