# Report 9 — Risk Register

**Status:** Research draft  
**Date:** 2 December 2026  
**Scale:** Likelihood and impact are qualitative (Low/Medium/High) before mitigation; they are not measured probabilities.

| ID | Risk | L | I | Early signal | Mitigation / contingency | Owner |
|---|---|---|---|---|---|---|
| R01 | Insufficient approved training data | M | H | Repeated epochs, high duplicate rate, narrow domain | Start with a pinned corpus; measure unique tokens/dedup; approve additional sources only after rights review; report data limits rather than scraping indiscriminately | Owner/data steward |
| R02 | Poor language generation | H | M | Loss plateaus, repetitive samples, weak agreement probes | Treat as expected possibility; establish n-gram/1M controls; improve data/tokenizer before scaling; do not use samples as sole success metric | Research lead |
| R03 | CPU throughput prevents useful iteration | H | H | Low measured tokens/s, thermal throttling, long pilot | Benchmark end-to-end; reduce model/token budget; use microbatch/accumulation; request specific cost-benefit approval only if needed | Owner/research lead |
| R04 | RAM/WSL memory exhaustion | M | H | Swap use, OOM kills, stalled runs | Resolve WSL limits; memory-map shards; microbatch 1–4; bound queues/logs; monitor peak RSS; stop before OS exhaustion | Platform/operator |
| R05 | Catastrophic forgetting | H | H | Old-task decline across updates | Replay, EWC baseline, cumulative retraining control, old-task non-inferiority gates, preserve prior checkpoints | Research lead |
| R06 | Synthetic data degradation | M | H | Tail loss, diversity decline, repeated artifacts | External verification, real anchors, append-not-replace, generation lineage, mixture limits and multi-generation evaluation | Data steward/evaluator |
| R07 | Evaluation contamination | M | H | Train/test overlap, repeated test queries, unexplained jumps | Source manifests, decontamination, sealed test, access logs, fresh release/final suites, treat reused test as development | Independent evaluator |
| R08 | False improvement claims | M | H | Best-seed reporting, no intervals, missing failures | Preregister endpoints, retain all runs, paired comparisons, effect sizes/CIs, practical thresholds, independent promotion | Owner/evaluator |
| R09 | Framework gradient/kernel defects | M | H | Zero/nonfinite gradients, fused/reference mismatch | Gradient-flow arbiter, per-parameter parity, primitive-op fallback, version pin, upstream issue record | ML engineer |
| R10 | Checkpoint/resume is incomplete | M | H | Restored run diverges, data repeats, optimizer resets | Separate release and training checkpoints; save optimizer/scheduler/RNG/data position; exact-resume test | ML engineer |
| R11 | Tokenizer/model mismatch | M | M | ID mismatch, poor compression, OOV/byte errors | Version tokenizer with model, digest checks, conformance fixtures, measure fertility and sequence lengths | ML engineer |
| R12 | Vocabulary consumes tiny-model capacity | M | M | Embeddings dominate parameter count | 259-byte control or 2,048/4,096 BPE; tied embeddings; parameter budget review before scaling | Research lead |
| R13 | Autonomous code errors/destructive changes | M | H | Unexpected diffs, failed tests, resource spikes | Narrow editable workspace, branch isolation, tests, no shell spawn, resource limits, approval and rollback; no evaluator write access | Platform/security |
| R14 | Sandbox escape or unauthorized access | M | H | Network calls, file access outside workspace, suspicious process tree | OS-enforced sandbox/VM/separate identity; default-deny network; least privilege; audit; stop execution on violation | Security/owner |
| R15 | Uncontrolled resource usage | M | H | Queue growth, disk pressure, memory pressure, long jobs | Quotas, admission control, one batch job, bounded logs/queues, cancellation, checkpointing and threshold alerts | Platform/operator |
| R16 | Approval bypass or confused deputy | L | H | Queue entry without valid approval, digest mismatch | Canonical immutable revision, digest-bound approval, atomic consumption, scheduler recheck, unique constraints, audit tests | Platform/security |
| R17 | Infrastructure/security exposure | M | H | Listener on LAN/public interface, weak session, raw model HTML | Loopback default, SSH tunnel, Argon2id, secure sessions, CSRF, CSP, output encoding, no direct runner/DB exposure | Security/owner |
| R18 | Research complexity exceeds value | M | H | More time on platform than experiments, many unused abstractions | Modular monolith, SQLite first, no broker/Kubernetes, phase gates, stop/defer features without measured need | Owner/research lead |
| R19 | Self-evaluation becomes self-deception | M | H | Model confidence rises while independent scores stagnate | External feedback required; model cannot modify metrics; independent evaluator; blind human review for open-ended outputs | Evaluator |
| R20 | Memory poisoning/false provenance | M | H | Unsupported claims, contradictory retrieval, unknown source | Quarantine writes, source/digest requirements, contradiction/supersession records, retrieval-disabled controls, rollback | Data steward |
| R21 | License/provenance failure | M | H | Unknown source terms, inconsistent license metadata | Per-source rights record, preserve discrepancies, no ingestion until approval, avoid mirrors without provenance, legal review where needed | Owner/data steward |
| R22 | Teacher-data policy violation | M | H | Synthetic corpus proposed as ordinary baseline | Label generator/origin; exclude TinyStories/teacher data unless amendment; audit lineage before training | Owner/data steward |
| R23 | Test-set overfitting through repeated use | H | M | Many “final” evaluations, small incremental tweaks | Development/release/final separation, access budget, fresh tasks, preregistered analysis, treat reused test as validation | Evaluator |
| R24 | Statistical underpowering | M | M | Large seed variance, inconclusive intervals | Pilot variance estimation, power analysis, more seeds where affordable, report inconclusive results rather than forcing claims | Research lead |
| R25 | Model/registry history loss | L | H | Missing artifacts, overwritten versions, broken rollback | Immutable versions/digests, append-only events, backups, restore drills, previous checkpoints retained | Platform/operator |
| R26 | Hardware assumption error | M | M | Estimates diverge from measured throughput/memory | Label estimates, benchmark actual target, update feasibility report, avoid cloud commitments from projections | Research lead |
| R27 | Scope/schedule pressure causes unsafe shortcuts | M | H | Skipped tests, unapproved runs, premature autonomy | No deadlines; phase exit criteria; owner approval gates; stop work when controls fail | Owner |
| R28 | Single-owner governance limitation | M | M | Self-approval of risky actions | Reauthentication, exact-digest review, independent evaluation; acknowledge self-approval is not separation of duties; add second reviewer if threat model requires | Owner |
| R29 | Data/model bias and harmful content | M | H | Biased generations, toxic/private text, uneven subgroup performance | Source documentation, content filters where lawful/appropriate, privacy review, bias/harm probes, avoid broad deployment claims | Owner/data steward |
| R30 | Research result is negative or RSI is not achieved | M | M | Successive candidates fail gates | Preserve negative results, retain useful baseline/infrastructure, revise hypotheses, do not lower evaluation standards to manufacture success | Owner/research lead |

## Highest-priority controls before any training

1. Resolve the authoritative hardware and WSL memory configuration.
2. Establish the local Git working tree and preserve approved documents.
3. Approve a specific corpus with per-source rights/provenance records.
4. Implement gradient-flow, parity and exact-resume tests before long runs.
5. Seal evaluation data and define promotion/non-inferiority criteria.
6. Enforce approval and resource limits in backend execution, not just documentation.

## Risk acceptance

No risk is eliminated by this register. The owner must explicitly accept residual risks when approving implementation, datasets, experiments, remote access, autonomous execution or model releases. Negative scientific outcomes are acceptable; unsupported claims and bypassed controls are not.