# Jeff Compute Network — MVP Implementation Plan

Version 1.0 (pilot). Work stays inside `theruffleseed/jeff` under `compute/`.

## 1. Delivery rules

- Do not modify V3 weights, tokenizer, logs, or evaluation artifacts.
- V4 training started 2026-12-04 under owner approval (`V4_TRAINING.md`); this plan does not touch it.
- Do not change the existing model app at `/`.
- Do not deploy worker execution to real contributors before the pilot security review.
- Every phase ends with tests and a written acceptance note.
- Reuse existing Jeff code where it is sound: model architecture, tokenizer, shard loading, safetensors export, evaluation concepts, and the visual system.

## 2. Prerequisites

| Prerequisite | Status |
|---|---|
| V3 training complete | Complete (2026-12-03) |
| V3 audit and artifact freeze | Complete (2026-12-03) |
| Owner approval of the lean architecture | Approved |
| VPS capacity confirmed after training | Complete (2026-12-03) |
| SQLite available | Present on Ubuntu; confirm version |
| Rust toolchain on build machine | Present in WSL |
| `jeff.png` and OpenMono fonts | Present |

## 3. Phase 0 — V3 audit gate

Deliverables:

- `V3_AUDIT.md`
- `V1_V2_V3_COMPARISON.md`
- `VPS_CAPACITY_ASSESSMENT.md`

Tasks:

1. Wait for `runs/baseline_full_v3/summary.json`.
2. Hash and copy final and best checkpoints; never overwrite `release_3m` or `release_v2`.
3. Record architecture, config, seed, data provenance, tokenizer hash, and commit.
4. Reconcile `tokens_processed` from step count and logs.
5. Run a fixed-sample evaluation on train, validation, and test.
6. Verify PyTorch and Candle inference parity.
7. Compare V1, V2, and V3.
8. Assess VPS capacity after training.

Acceptance: V3 loads in both runtimes; hashes recorded; comparison uses one harness; no prior artifact changed.

Status: complete. V3 is frozen at `artifacts/release_v3/`; results and capacity are
in `V3_AUDIT.md`, `V1_V2_V3_COMPARISON.md`, and `VPS_CAPACITY_ASSESSMENT.md`.

## 4. Phase 1 — Specifications

Deliverables:

- `JEFF_COMPUTE_ARCHITECTURE.md`
- `JEFF_COMPUTE_DATABASE_SCHEMA.md`
- `JEFF_COMPUTE_API_SPECIFICATION.md`
- `JEFF_COMPUTE_WORKER_PROTOCOL.md`
- `JEFF_COMPUTE_SECURITY_MODEL.md`
- `JEFF_COMPUTE_MVP_IMPLEMENTATION_PLAN.md`
- `JEFF_COMPUTE_TEST_PLAN.md`

Acceptance: owner review; open decisions resolved or explicitly deferred.

## 5. Phase 2 — Workspace bootstrap

Create:

```
compute/
├── Cargo.toml
├── crates/protocol
├── crates/coordinator
├── crates/worker
├── crates/admin
├── migrations/0001_init.sql
├── web/
├── executors/
├── scripts/
└── docs/
```

Tasks:

1. Cargo workspace with `protocol`, `coordinator`, `worker`, `admin`.
2. Add dependencies: `serde`, `serde_json`, `rusqlite` (bundled), `argon2`, `rand`, `ed25519-dalek`, `sha2`, `uuid`, `time`, `tracing`, `tracing-subscriber`, `clap`, `sysinfo`, `ureq` or `reqwest` (blocking), `base64`.
3. Migration runner using `PRAGMA user_version`.
4. Config file loader.
5. Structured logging.
6. CI: `cargo fmt --check`, `cargo clippy -D warnings`, `cargo test`.
7. Static web shell with the shared style and `jeff.png`.

Acceptance: workspace builds on Linux; migration creates the schema; health endpoint returns 200; no model runtime changes.

## 6. Phase 3 — Coordinator core

Tasks:

1. HTTP server and router (static files, JSON, body size limits, timeouts).
2. Login, logout, sessions, Argon2id password verification.
3. Admin CLI: `init`, `user create`, `user approve`, `user suspend`, `user reset-password`.
4. Application submission and approval.
5. Worker pairing codes and registration.
6. Hardware inventory storage.
7. Heartbeat and online/offline transitions.
8. Job manifest types, canonical JSON, signing, validation.
9. Queue, assignment, leases, expiry background task.
10. Audit log on every state change.
11. Rate limiting.
12. Health and metrics endpoints.

Acceptance:

- An admin can create and approve a user.
- A user can log in and generate a pairing code.
- A simulated worker can register, heartbeat, and appear online.
- A signed benchmark job can be queued and assigned.
- Lease expiry requeues the job.
- Audit log contains every action.
- Integration tests pass against a temporary SQLite database.

## 7. Phase 4 — Worker

Tasks:

1. Cross-platform build for Windows and Linux.
2. Local state file with restrictive permissions.
3. Ed25519 key generation and pairing.
4. Request signing and nonce handling.
5. Hardware detection: CPU model, cores, RAM, GPU, OS, disk.
6. Outbound poll and heartbeat loop.
7. Job manifest verification.
8. Sandbox directory creation and cleanup.
9. Resource limits: CPU, RAM, disk, wall clock.
10. Progress reporting.
11. Pause, resume, disconnect.
12. Result upload with artifact hashing.
13. Crash recovery: on restart, resume polling and clean stale job directories.

Acceptance:

- Pair and register on Windows and Linux.
- Reject unsigned, expired, unknown, and over-limit jobs.
- Run a benchmark job and upload a verified result.
- Kill the worker mid-job; the lease expires and the job requeues.
- Pause and resume work.
- No access outside the job directory in tests.

Status: pairing, signed polling, artifact download, benchmark execution, and
`eval.v1` execution work end to end. The worker enforces wall clock and disk
limits, passes CPU and memory hints, and validates the result envelope. Hard
RAM enforcement, pause/resume, crash recovery, and cross-platform packaging are
pending.

macOS is added after Windows and Linux pass.

## 8. Phase 5 — Workloads

### `benchmark.v1`
- Rust executor.
- CPU matmul, memory bandwidth, disk throughput, optional GPU probe.
- Deterministic enough for hardware fingerprinting.

### `eval.v1`
- Rust/Candle executor (`jeff-eval`) reusing the model architecture.
- Fixed evenly spaced windows over the approved split.
- Outputs loss, perplexity, BPB, tokens, and sample digest.
- Reference records are in `compute/fixtures/`.
- Status: executor complete and verified against the Python audit (BPB delta
  below 1e-5 on validation and test). The worker downloads the artifacts and
  runs the executor end to end.

### `hparam.v1`
- Signed Python bundle with pinned wheels.
- Bounded steps, fixed config, checkpoint hash.
- Deferred until benchmark and eval are stable.

### `train.v1`
- Campaign-scoped, owner-approved.
- Output checkpoint and logs.
- Central evaluation required before acceptance.

Acceptance: each workload has a schema, a fixture, a reference result, and a verification test. A worker cannot mark its own result verified.

## 9. Phase 6 — Web

Pages:

1. Public landing page.
2. Login.
3. Application / approval status.
4. Dashboard: rank, hours, next rank, progress bar, workers, CPU/GPU hours, recent history.
5. Worker download and install.
6. Worker connection and hardware status.
7. Resource settings.
8. Contribution history.
9. Profile.
10. Leaderboard.
11. Admin console: users, applications, workers, jobs, campaigns, artifacts, audit.
12. Campaign dashboard.

Implementation:

- Static HTML/CSS/JS.
- Shared `app.js` for fetch, formatting, and error handling.
- Relative URLs under `/compute`.
- Accessible labels, focus states, keyboard navigation.
- Mobile layout at 375 px and landscape.
- No third-party scripts.

Status: contributor login, application/approval status, dashboard, worker
pairing and revocation, leaderboard, and the admin console are implemented in
`compute/web/`. The worker download page and resource-settings page wait on
worker packaging. Pending accounts can sign in to submit an application but
cannot reach the dashboard or pairing APIs until approved.

Acceptance: Playwright flows pass for contributor and admin journeys; accessibility checks pass; no horizontal scroll on mobile.

## 10. Phase 7 — Pilot

1. Deploy coordinator, SQLite, and static web on the VPS.
2. Add nginx `/compute` location; leave `/` untouched.
3. Create 5–10 users manually.
4. Invite Windows and Linux contributors; add one NVIDIA worker if available.
5. Run benchmark and eval jobs.
6. Inject failures: network loss, sleep/resume, worker crash, duplicate upload, expired lease, coordinator restart.
7. Reconcile contribution totals against attempts and results.
8. Review audit logs.
9. Complete the security checklist.
10. Write the pilot report and outstanding risks.

Pilot exit criteria:

- No duplicate contributions.
- Ranks correct at all thresholds.
- Every completed contribution traces to a verified attempt.
- Worker upgrade path works.
- Coordinator restart loses no queued job.
- Security review signed off by the owner.

## 11. Work breakdown and estimates

Focused effort, excluding waiting for V3:

| Phase | Estimate |
|---|---|
| 0 — V3 audit | 1 day after training |
| 1 — Specifications | 1–2 days |
| 2 — Bootstrap | 0.5 day |
| 3 — Coordinator core | 3–4 days |
| 4 — Worker | 4–6 days |
| 5 — Workloads | 3–5 days |
| 6 — Web | 3–5 days |
| 7 — Pilot | 2–3 days plus observation |

The pilot is expected to take roughly three to four weeks of focused work. Reliability findings can extend it; the estimate is not a promise.

## 12. Definition of done

An approved contributor can:

1. Log in with an admin-created account.
2. See approval status.
3. Generate a pairing code.
4. Download and pair a worker.
5. Configure CPU and GPU contribution.
6. Receive an approved benchmark or eval job.
7. Execute it within limits.
8. Upload verifiable results.
9. See verified contribution hours.
10. Progress through Seeder, Computer, and Researcher.
11. Appear on the leaderboard with recognition.

And the system:

- Rejects unsigned, expired, unsupported, and over-limit jobs.
- Never counts failed, rejected, idle, or duplicate work.
- Survives worker crashes and coordinator restarts.
- Records every administrative action.
- Does not modify V3 or the existing model app.
- Has automated tests for auth, approval, lifecycle, limits, verification, accounting, and rank transitions.

## 13. Outstanding decisions

- Exact artifact retention policy after the pilot.
- Whether public profiles are opt-in or opt-out (default: opt-in).
- Whether `train.v1` is enabled during the first pilot or held until after benchmark/eval prove reliable.
- macOS release timing.
- Backup encryption and off-box storage.
