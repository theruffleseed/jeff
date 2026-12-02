# Report 3 — Architecture Decision Report

**Status:** Research recommendation, not implementation approval  
**Date:** 2 December 2026

## 1. Decision summary

| Area | Recommendation | Confidence |
|---|---|---|
| Initial model | Conventional decoder-only Transformer, 5.84M parameters | High |
| Research language | Python for reference implementation and training research | High |
| Preferred product language | Rust for tokenizer, inference runtime, control plane and CLI | High |
| Research framework | PyTorch, pinned version, random initialization | High |
| Strict Rust-native training alternative | Burn, with PyTorch parity oracle | Medium |
| Rust inference runtime | Candle, subject to operator/gradient-independent parity tests | Medium-high |
| LibTorch route | tch-rs when kernel maturity outweighs deployment weight | Medium |
| Tokenizer | Independently trained byte-level BPE, 4,096 entries; byte baseline for 1M model | High |
| Weight interchange | Safetensors plus versioned configuration and checksums | High |
| Training checkpoint | Full application-managed state, separate from inference weights | High |
| Platform backend | Rust, Axum, Tokio, SQLx | Medium-high |
| Metadata | SQLite in WAL mode, foreign keys enabled | High |
| Artifacts | Immutable filesystem store keyed by SHA-256 digest | High |
| Frontend | Askama, htmx, small JavaScript modules and SSE | Medium-high |
| Experiment execution | Database queue plus supervised child processes | High |
| Remote access | Loopback listener plus SSH tunnel initially | High |

The central architectural decision is to separate **research correctness** from **deployed runtime concerns**. Rust remains the preferred language for the durable system, but there is no scientific requirement that the first research trainer also be Rust.

## 2. Programming language and framework

### 2.1 PyTorch as research/reference plane

**Advantages**

- Mature eager autodiff and broad CPU/CUDA/ROCm/MPS coverage.
- Direct access to optimizer, scheduler, RNG and checkpoint state.
- Strong documentation for deterministic controls and their limitations.
- Best available correctness oracle for logits, gradients and resumed training.
- Lowest implementation risk for a solo research project.

**Disadvantages**

- Python environment and native-package management.
- Less self-contained deployment than a Rust binary.
- It is easy to accumulate untracked notebook/experiment state unless configurations are explicit.

**Decision:** Use PyTorch for the reference model and initial trainer, but implement the model and loop directly rather than relying on a high-level trainer. “From scratch” refers to weights, architecture and training procedure, not to reimplementing matrix multiplication.

### 2.2 Candle

Candle is a minimalist Rust framework focused on inference and removing Python from deployment. It supports CPU, CUDA and Metal paths, safetensors, and a useful set of model examples.

**Advantages**

- Natural Rust deployment and small conceptual surface.
- Good alignment with Rust tokenizers and safetensors.
- Appropriate for a Python-free inference service.

**Disadvantages/risks**

- Training ecosystem and complete checkpoint semantics are less comprehensive than PyTorch.
- A 2026 single-author experience report documented version-specific Candle 0.11 gradient defects. Those defects must not be generalized to the current release, but they justify strong verification.

**Decision:** Preferred Rust inference runtime if its operators pass cross-language parity tests. Do not make it the initial trainer merely to avoid Python.

### 2.3 Burn

Burn has the broadest Rust-native backend matrix: CPU, CUDA, ROCm, Metal, Vulkan and WebGPU, with autodiff, optimizers, training abstractions and model storage.

**Advantages**

- Best candidate for genuinely Rust-native training.
- One model implementation can target several hardware backends.
- Strong long-term fit if Rust training is itself part of the research contribution.

**Disadvantages/risks**

- Active development and documented breaking changes.
- Backend availability does not prove backward performance or deterministic equivalence.
- The same experience report found serious Burn 0.20 training-performance problems in its specific workload; these are not universal current benchmarks.

**Decision:** Primary alternative if the owner makes Rust-only training a hard requirement. Require gradient parity, memory, performance and exact-resume tests before commitment.

### 2.4 tch-rs / LibTorch

**Advantages**

- Rust API over LibTorch's mature tensor and autograd kernels.
- Supports VarStore, optimizers and safetensors import.
- TorchScript offers a path to reuse Python-defined models.

**Disadvantages/risks**

- Large native dependency and ABI/version coupling.
- Windows debug/release and shared-library setup add operational risk.
- Does not produce the clean, lightweight deployment story associated with Candle or Burn.

**Decision:** Use when LibTorch kernel maturity is more important than packaging simplicity.

### 2.5 Custom implementation

A custom tensor/autodiff/GPU stack is not justified for the initial model. It would turn the project into a framework-engineering project and make scientific results harder to validate. Small educational components are valuable as tests; a complete custom ML framework is not a baseline requirement.

## 3. Tokenizer architecture

### Recommendation

- **Primary:** independently trained byte-level BPE with 4,096 total vocabulary entries, including PAD, BOS and EOS.
- **Strict 1M comparison:** raw byte tokenizer with 259 symbols (256 bytes plus three special tokens).
- **Later controlled comparison:** 2,048-entry byte-level BPE. Move to 8,192 only if measured compression/quality gains justify the embedding cost.

### Rationale

- Byte-level BPE has complete UTF-8 coverage and avoids an unknown-token dependency.
- A 4,096 vocabulary at width 256 costs 1,048,576 parameters in a tied embedding matrix; at width 128 it costs 524,288.
- Byte tokenization minimizes vocabulary cost but lengthens sequences and consumes attention/context on fragments.
- WordPiece offers no clear advantage for this English-only baseline.
- Unigram's probabilistic segmentation is a useful research branch but adds unnecessary initial complexity.

### Required controls

- Fit only on the training split.
- Record corpus snapshot, normalization, special-token IDs, training sample and implementation version.
- Measure tokens/byte, tokens/word, sequence-length distribution and unknown/fallback behavior.
- Version tokenizer artifacts by digest; changing the tokenizer creates a new data/model compatibility generation.

## 4. Initial model architecture

The exact configuration is specified in Report 5. Architectural choices are:

- Decoder-only causal self-attention.
- Learned absolute positional embeddings for the simplest baseline.
- Pre-LayerNorm residual blocks and a final LayerNorm.
- GELU MLP with 4× expansion.
- Tied token embedding and output projection.
- No linear biases by default.
- Random initialization; no external model weights.

**Why this is meaningful at tiny scale:** It preserves the mechanisms the project needs to study—attention, residual composition, representation learning and next-token prediction—without spending most parameters on a large vocabulary or output head. RoPE, RMSNorm and SwiGLU are reasonable later single-factor branches, not a bundle of unmeasured “modern” changes.

## 5. Training pipeline

### Canonical data contract

- Immutable source manifest with per-file hashes, source URL, retrieval date and rights record.
- Cleaning/deduplication recipe with version and deterministic seed.
- Document/article-level train, validation and test separation.
- Tokenized shards with token dtype, tokenizer digest and split membership.
- Decontamination record against protected evaluation material.

### Run contract

Each run binds:

- Source revision and environment lockfiles.
- Model configuration and parameter count.
- Tokenizer and dataset manifest digests.
- Initial seed and initialization scheme.
- Optimizer, scheduler and precision settings.
- Data order/position and gradient accumulation state.
- Hardware/backend and relevant environment variables.

### Checkpoint contract

Two artifact classes are mandatory:

1. **Release/inference:** model.safetensors, tokenizer, model/generation configuration and manifest.
2. **Resumable training:** model, optimizer, scheduler, RNG states, data position, accumulation state and environment manifest.

Safetensors is not treated as a complete training checkpoint.

## 6. Inference and serving

- A Rust process loads only approved, digest-verified release artifacts.
- The runtime exposes local typed APIs for generation and health, not arbitrary filesystem access.
- Generation records checkpoint digest, prompt-template version, decoding parameters, seed where supported and cancellation outcome.
- Batch-1 latency, tokens/second, peak RSS and startup time are measured separately from training throughput.
- The model runtime is replaceable without rebuilding the dashboard or registries.

## 7. Database and artifact storage

### SQLite first

SQLite is proportionate for one owner and one primary writer. Use WAL, foreign keys, short write transactions, bounded retries and tested backups. PostgreSQL becomes justified only with multiple writers/hosts, stronger database-role separation or measured contention.

### Filesystem artifacts

Datasets, checkpoints, logs and evaluation bundles are stored as immutable, digest-addressed files. SQLite stores metadata and references. Large tensors do not belong in the event log or relational rows.

Core records include model versions, dataset versions, artifacts, checkpoints, experiment revisions, approvals, runs/attempts, evaluations, chat sessions/messages, metrics, events and notifications.

## 8. Dashboard and backend architecture

### Recommendation

A local-first modular monolith:

- Axum/Tokio for HTTP, authorization, SSE and process supervision.
- SQLx for migrations and checked persistence operations.
- Askama templates with htmx for ordinary pages and small JavaScript modules for charts/log streams.
- SSE for server-to-client training and generation updates.
- Supervised child processes for Python/Rust training and inference.
- One scheduler with a database-backed queue and one substantial batch job at a time on the 8GB host.

This avoids Kubernetes, a message broker and a fleet of services. A remote worker can later implement the same run manifest/attempt protocol without changing the domain model.

### Approval enforcement

The backend canonicalizes an immutable experiment revision and computes its digest. Approval binds that digest, code revision, dataset/model/checkpoint versions, resource limits and operation. A transaction consumes the approval and creates the queue entry; the scheduler rechecks the digest before spawn. The browser never supplies an authoritative `approved=true` value.

## 9. Experiment tracking and model registry

- Experiments have stable identity plus immutable revisions.
- Runs have attempts; retries do not erase prior failures.
- Model versions and dataset versions are immutable.
- Mutable channels such as `current` are projections, not artifact identity.
- Failed runs and negative results remain queryable.
- Every evaluation references an exact checkpoint, evaluator version and sealed suite version.
- Promotion is a new fact requiring approval, not mutation of a checkpoint.

## 10. Alternatives rejected for the initial system

| Alternative | Reason for deferral |
|---|---|
| Microservices/Kubernetes | Operational cost without research benefit on one host |
| PostgreSQL from day one | SQLite is sufficient for one-writer local operation |
| Redis/NATS/Kafka | Approval, queue and audit can commit atomically in SQLite |
| React/SvelteKit initially | Server-rendered pages meet initial needs with less build/runtime complexity |
| WebSockets | Chat input is ordinary HTTP; SSE handles server streaming |
| Custom ML framework | High risk, no baseline scientific advantage |
| Cloud GPU by default | No measured cost-benefit case; RM0 budget |

## 11. Principal tradeoff

The recommended split can create two model implementations: PyTorch for research and Rust for serving. The mitigation is a small canonical model/tokenizer specification, safetensors export and automated parity tests for token IDs, logits, gradients and generation. If architectural churn makes dual implementation too expensive, remain PyTorch-only until the architecture stabilizes, or choose Burn for one Rust-native implementation with an explicit performance-risk budget.

## Sources

- Candle repository and documentation. https://github.com/huggingface/candle
- Burn repository and backend matrix. https://github.com/tracel-ai/burn
- tch-rs repository. https://github.com/LaurentMazare/tch-rs
- PyTorch reproducibility notes. https://docs.pytorch.org/docs/stable/notes/randomness.html
- Safetensors. https://github.com/huggingface/safetensors
- Arif Adito, “Training a Language Model End-to-End in Rust: An Experience Report,” 2026. https://arxiv.org/abs/2609.25008
- SQLite WAL and foreign-key documentation. https://sqlite.org/wal.html and https://sqlite.org/foreignkeys.html
- Axum, Tokio process and SQLx documentation. https://docs.rs/axum/latest/axum/ and https://docs.rs/tokio/latest/tokio/process/struct.Command.html