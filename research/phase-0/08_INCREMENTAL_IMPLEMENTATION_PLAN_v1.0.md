# Report 8 — Incremental Implementation Plan

**Status:** Proposed sequence; execution requires separate owner approval  
**Date:** 2 December 2026  
**Planning rule:** No arbitrary deadlines. Complexity is relative: S (small), M (medium), L (large), XL (research-scale).

## Phase 0 — Approval and reproducible foundation

### T0.1 Resolve environment and governance decisions

- **Objective:** Select the authoritative machine, OS target, repository workflow and initial rights/corpus policy.
- **Dependencies:** Owner decisions listed in Report 10.
- **Output:** Approved decision record; confirmed RAM/GPU target; local Git working tree connected to the intended remote.
- **Acceptance:** Repository history is preserved; approved docs remain unchanged; hardware/OS/corpus decisions are explicit.
- **Complexity:** S
- **Risks:** Choosing WSL settings that hide memory limits; accidentally treating research approval as dataset/experiment approval.
- **Resources:** Existing machine; no expenditure.
- **Approval:** Owner approval for implementation and any configuration/network/dataset access.

### T0.2 Establish reproducible environment

- **Objective:** Pin Python, Rust, framework, OS packages and lockfiles for the chosen target.
- **Dependencies:** T0.1.
- **Output:** Versioned environment specification, setup instructions and a clean-environment verification procedure.
- **Acceptance:** A clean environment can be recreated from documented revisions; no untracked notebook state is required.
- **Complexity:** M
- **Risks:** Native library conflicts, WSL memory limits, framework version churn.
- **Resources:** Disk for toolchains; no GPU assumed.
- **Approval:** Implementation approval; package installation explicitly authorized.

### T0.3 Framework parity harness

- **Objective:** Compare PyTorch and the selected Rust runtime on identical tiny-model fixtures.
- **Dependencies:** T0.2.
- **Output:** Tokenizer fixtures, initial weights, logits, per-parameter gradients and resume-test results.
- **Acceptance:** Every trainable parameter receives a finite nonzero gradient; forward/backward values meet documented tolerances; restored training reproduces the next batch/optimizer trajectory within tolerance.
- **Complexity:** M
- **Risks:** Silent fused-kernel gradient defects; false confidence from matching loss alone.
- **Resources:** CPU only.
- **Approval:** Implementation/benchmark approval. This is an ML experiment if it executes model code.

## Phase 1 — Independent tiny language model

### T1.1 Tokenizer implementation

- **Objective:** Build/train and version the 259-symbol byte control and 4,096-entry byte-level BPE tokenizer.
- **Dependencies:** T0.1; approved training split only.
- **Output:** Tokenizer artifacts, training manifest, hashes and conformance tests.
- **Acceptance:** Round-trip, whitespace, Unicode, malformed-input, special-token and boundary tests pass; no validation/test text was used for fitting.
- **Complexity:** M
- **Risks:** Vocabulary/embedding mismatch; destructive normalization; OOV behavior.
- **Resources:** Bounded training-split sample in RAM.
- **Approval:** Implementation plus dataset ingestion.

### T1.2 Dataset preparation and provenance

- **Objective:** Produce immutable source manifests, cleaned/deduplicated text, document-level splits and memory-mapped token shards.
- **Dependencies:** T1.1 and approved corpus/rights review.
- **Output:** Dataset version, source/rights records, cleaning recipe, split definitions, token counts, shard hashes and decontamination report.
- **Acceptance:** Reprocessing yields the same manifest/digests; no split leakage; source and derived artifacts are distinguishable.
- **Complexity:** L
- **Risks:** License ambiguity, duplicate leakage, encoding damage, excessive RAM use.
- **Resources:** 5–10GB planning allowance; bounded memory.
- **Approval:** Dataset ingestion and preprocessing explicitly approved.

### T1.3 Model and training engine

- **Objective:** Implement the 1M control and 5.84M baseline Transformer with random initialization, AdamW, scheduling, clipping, accumulation and checkpointing.
- **Dependencies:** T0.3, T1.1, T1.2.
- **Output:** Configurable model/trainer, parameter-count test, structured logs and resumable checkpoints.
- **Acceptance:** Actual parameter count matches the specification; overfit test succeeds; loss/gradient/optimizer state are logged; checkpoint restore works.
- **Complexity:** L
- **Risks:** Silent gradient defects, incorrect masking, data-order bugs, optimizer/scheduler mismatch.
- **Resources:** CPU; FP32; microbatch 1–4 initially.
- **Approval:** Implementation and experiment approval.

### T1.4 Inference and generation

- **Objective:** Load approved release artifacts and generate text with explicit decoding controls.
- **Dependencies:** T1.3 checkpoint format.
- **Output:** Inference CLI/runtime, safetensors release artifact, tokenizer/config manifest and generation records.
- **Acceptance:** Checkpoint loads by digest; greedy/seeded sampling is reproducible within documented tolerance; generation identifies model version.
- **Complexity:** M
- **Risks:** Training/serving numerical mismatch, unsafe deserialization, missing tokenizer compatibility.
- **Resources:** CPU; modest RAM.
- **Approval:** Implementation; release requires separate model-release approval.

### T1.5 Baseline evaluation and reproducibility report

- **Objective:** Run the approved smoke/pilot/baseline protocol and publish positive and negative results.
- **Dependencies:** T1.3, T1.4.
- **Output:** LLM-001 candidate, evaluation report, data/model cards, seeds, costs and known limitations.
- **Acceptance:** All nine Technical Requirements acceptance criteria are evidenced; final test remains sealed until the analysis plan is frozen.
- **Complexity:** L
- **Risks:** Claiming improvement from samples; test-set reuse; insufficient seed budget.
- **Resources:** 100k–1M smoke tokens; 1M pilot; 20M baseline; 100M only after review.
- **Approval:** Experiment approval for each run and model-release approval for any named generation.

## Phase 2 — Evaluation and observability

### T2.1 Protected benchmark and experiment registry

- **Objective:** Implement benchmark versioning, experiment revisions, run attempts, metrics and model lineage.
- **Dependencies:** Phase 1 artifacts and failure modes.
- **Output:** Registry schema, protected development/release suites, evaluation manifests and comparison reports.
- **Acceptance:** A run can be reproduced from its manifest; failed runs remain visible; candidate/predecessor comparisons include uncertainty and regressions.
- **Complexity:** L
- **Risks:** Evaluation leakage, metric proliferation, mutable history.
- **Resources:** Local storage; no additional services.
- **Approval:** Implementation; protected test access separately controlled.

### T2.2 Independent evaluation service

- **Objective:** Separate candidate execution from evaluator code/data and validate result imports.
- **Dependencies:** T2.1.
- **Output:** Evaluation controller, sealed result format, OS-identity guidance and import validation.
- **Acceptance:** Candidate cannot read the test store or write final results; re-evaluation creates a new record.
- **Complexity:** L
- **Risks:** Same-user isolation being mistaken for a security boundary.
- **Resources:** Local processes; optional OS sandbox.
- **Approval:** Implementation and evaluation approval.

## Phase 3 — Research dashboard and chat

### T3.1 Platform foundation

- **Objective:** Implement authentication, registries, artifact staging, SQLite migrations, transactional events and backups.
- **Dependencies:** Phase 2 contracts.
- **Output:** Rust modular-monolith skeleton, local login, registry pages, event log and restore test.
- **Acceptance:** Unauthorized requests fail server-side; event and projection commit atomically; backup restoration is demonstrated.
- **Complexity:** L
- **Risks:** Building UI before domain invariants; insecure local defaults.
- **Resources:** One backend process; SQLite.
- **Approval:** Implementation.

### T3.2 Approval queue and runner supervision

- **Objective:** Enforce exact-digest approvals and supervised experiment/generation execution.
- **Dependencies:** T3.1, T2.2.
- **Output:** Approval state machine, queue, leases, logs, cancellation, restart reconciliation and resource admission.
- **Acceptance:** A modified experiment invalidates approval; double consumption fails; restart does not blindly duplicate work; browser cannot self-authorize.
- **Complexity:** XL
- **Risks:** Race conditions, PID reuse, orphaned processes, memory overcommit.
- **Resources:** One substantial batch job at a time.
- **Approval:** Implementation and experiment execution approval.

### T3.3 Dashboard, chat and notifications

- **Objective:** Expose model status, metrics, lineage, experiment history, chat and approval centre.
- **Dependencies:** T3.2.
- **Output:** Server-rendered dashboard, SSE streams, generation history, comparison views and UI inbox.
- **Acceptance:** Platform remains useful with model offline; every generation identifies checkpoint; observable computations are distinguished from generated explanations.
- **Complexity:** L
- **Risks:** XSS through model output, excessive telemetry, misleading “reasoning” display.
- **Resources:** Local browser/backend.
- **Approval:** Implementation; remote exposure requires separate security approval.

## Phase 4 — Persistent memory and continual learning

### T4.1 External memory

- **Objective:** Add provenance-rich source/semantic/episodic memory and retrieval with quarantine/revision controls.
- **Dependencies:** T3.1–T3.3.
- **Output:** Memory schema, retrieval index, provenance UI and retrieval-disabled controls.
- **Acceptance:** Every retrieved item has source/digest; index can be rebuilt; memory additions do not alter weights; poisoned/unapproved writes are blocked.
- **Complexity:** L
- **Risks:** False provenance, retrieval contamination, index treated as source of truth.
- **Resources:** Local storage; lexical search first.
- **Approval:** Implementation; new data ingestion separately approved.

### T4.2 Continual-learning experiments

- **Objective:** Compare naive fine-tuning, replay, EWC, replay+EWC, cumulative retraining and frozen/RAG controls over multiple stages.
- **Dependencies:** T4.1 and approved experimental datasets.
- **Output:** Longitudinal retention/forgetting results, replay policy and consolidation recommendations.
- **Acceptance:** New-task and old-task effects include uncertainty; no single before/after comparison is accepted; negative results are retained.
- **Complexity:** XL
- **Risks:** Catastrophic forgetting, repeated-data overfitting, hidden retrieval effects.
- **Resources:** Multiple approved runs; potentially significant CPU time.
- **Approval:** Experiment and dataset approvals per stage.

## Phase 5 — Self-evaluation and research capabilities

### T5.1 Evidence-backed weakness records

- **Objective:** Convert benchmark/error/retrieval evidence into testable weakness hypotheses.
- **Dependencies:** T2.1, T4.1.
- **Output:** Weakness registry, error taxonomy and experiment proposals.
- **Acceptance:** Every weakness links to reproducible evidence; model-generated hypotheses are labeled and cannot modify evaluation.
- **Complexity:** L
- **Risks:** Confident but false self-diagnosis; metric gaming.
- **Resources:** Existing evaluation data.
- **Approval:** Implementation; proposal execution requires experiment approval.

### T5.2 Bounded research controller

- **Objective:** Implement deterministic proposal generation, resource estimation and random-search/ASHA-style screening within a narrow grammar.
- **Dependencies:** T5.1, T3.2.
- **Output:** Controller version, proposal grammar, search budget accounting and comparison against fixed/random baselines.
- **Acceptance:** Controller beats or matches equal-budget baselines on fresh campaigns before added complexity is retained; all failed trials count.
- **Complexity:** XL
- **Risks:** Objective exploitation, early-stopping misranking, search-cost concealment.
- **Resources:** Approved experiment budget only.
- **Approval:** Experiment approval per campaign; no autonomous code modification.

## Phase 6 — Controlled autonomous experimentation

### T6.1 Isolated execution and code-change proposals

- **Objective:** Allow approved controller/code changes in isolated branches with tests and rollback.
- **Dependencies:** T5.2 and demonstrated governance.
- **Output:** Sandbox policy, branch/PR workflow, resource limits, audit records and rollback drills.
- **Acceptance:** Controller cannot alter evaluator/approval records; unauthorized network/filesystem access is blocked; failed changes are reversible.
- **Complexity:** XL
- **Risks:** Sandbox escape, destructive code, dependency confusion, resource exhaustion.
- **Resources:** OS-enforced isolation; potentially a separate machine for stronger guarantees.
- **Approval:** Explicit owner approval for code-execution scope and each experiment campaign.

## Phase 7 — Successor development

### T7.1 Champion/challenger and lineage

- **Objective:** Implement factorial memory/weight comparisons, locked release evaluation and owner-approved promotion.
- **Dependencies:** Phases 4–6.
- **Output:** Successor candidates, comparison reports, lineage graph and rollback-ready releases.
- **Acceptance:** System/parametric/controller claims are separated; practical improvement and old-task non-inferiority criteria are met; previous generation remains restorable.
- **Complexity:** XL
- **Risks:** Test-set overfitting, hidden regressions, search-cost omission.
- **Resources:** Multiple candidate runs and independent evaluation.
- **Approval:** Experiment approval and explicit model-release approval.

## Phase 8 — Recursive-improvement research

### T8.1 Bounded controller self-modification

- **Objective:** Test whether a sandboxed proposal/scaffolding module can improve its ability to produce good candidates.
- **Dependencies:** T7.1 and a stable independent evaluator.
- **Output:** Controller lineage, archive of diverse candidates and fresh-campaign comparisons.
- **Acceptance:** Modified controllers beat parents across independent runs/fresh task families; claims remain bounded to the demonstrated scope.
- **Complexity:** XL / open-ended
- **Risks:** Utility hacking, benchmark overfitting, unsafe self-modification, overstated claims.
- **Resources:** Determined by approved experiments; no guaranteed completion.
- **Approval:** Separate owner authorization for each expansion of editable scope and execution privileges.

## Cross-phase acceptance rules

- Preserve Git history, model generations, data provenance and failed experiments.
- No unapproved dataset, external API or expenditure.
- No test-set-driven iteration.
- No release without owner approval.
- No claim of improvement without reproducible, independently evaluated evidence.
- Revisit earlier phases when evidence justifies it; phase order is not a claim that later work is inevitable.