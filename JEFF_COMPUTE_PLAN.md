# Jeff Compute Network — Master Plan (v1.0, approved direction)

Status: Phase 1-6 largely complete. Coordinator, worker, contributor UI, admin console, and `eval.v1` are implemented and deployed at `https://jeff.angy.mom/compute/` with an owner account and registration disabled. V3 is complete, promoted, and frozen; owner-approved V4 training started 2026-12-04 (`V4_TRAINING.md`) and does not modify V3.

## 1. Gate: V3 complete, V4 running

V3 (`baseline_full_v3`) is complete and promoted as `Jeff-LLM-003`. V4 (`baseline_full_v4`) is training on the VPS.

| Item | Current value |
|---|---|
| Step | 700 / 6,000 (11.7%) |
| Tokens processed (counter) | 3,686,400 |
| Throughput | ~1,933 tok/s |
| ETA | ~6.5 hours |
| Latest validation BPB | 2.0345 at step 700 |
| Best checkpoint | pending |

Part C (V3 audit and preservation) completed 2026-12-03: `runs/baseline_full_v3/summary.json` exists, the final checkpoint loads, and `artifacts/release_v3` is frozen. V3 promotion completed 2026-12-03 (`deploy/RELEASE-003.md`). V4 training started 2026-12-04 under separate owner approval. No V3 artifact is modified.

## 2. Approved decisions

| Decision | Choice |
|---|---|
| Stack | Lean first: Rust + SQLite + static HTML/CSS/JS. No Next.js, no PostgreSQL, no Axum for the pilot. |
| Repository | Everything in `theruffleseed/jeff`, under `compute/`. No separate repository. |
| Hosting | Same VPS, after V3 training stops. |
| URL | `https://jeff.angy.mom/compute` and `/compute/api`. No new subdomains. |
| Auth | Administrator-created users and manual approval. No public self-service registration, no email dependency. |
| Platforms | Windows and Linux first; macOS after the worker is validated. |
| Verification | Deterministic checks for every result, redundant execution for a 10% sample, central evaluation before accepting model artifacts. |
| Incentives | Recognition only. No payments, tokens, or cryptocurrency. |

## 3. Why lean, and when to upgrade

The current repo already runs a lean stack: Python training, a custom Rust HTTP runtime, static HTML, nginx, and systemd. Jeff Compute will follow that pattern instead of installing a new platform.

### Adoption triggers

Adopt a heavier component only when one of these is observed, not pre-emptively.

| Current choice | Adopt when | Replace with |
|---|---|---|
| SQLite | Sustained write contention, more than ~25 active workers, multi-host coordinator, or database over ~1 GB | PostgreSQL |
| Static HTML/JS | Shared components, complex client state, or more than ~12 screens become unmaintainable | Next.js or a small React SPA |
| Custom threaded HTTP server | Need for WebSockets/SSE at scale, streaming uploads, rich middleware, or the accept loop is saturated | Axum |
| Local artifact disk | Artifacts exceed the VPS disk budget or need CDN/distribution | Object storage |
| Single VPS | Coordinator and model serving compete for CPU/RAM under pilot load | Second host |
| Manual admin user creation | More than ~50 contributors or approval volume exceeds manual handling | Invite codes with self-service, then email |

These triggers are also recorded in `compute/docs/JEFF_COMPUTE_ARCHITECTURE.md`. When one is hit, the change is proposed with measurements before it is made.

## 4. Approved architecture

```
Contributor browser
      |
      | HTTPS  /compute
      v
nginx  ---- /            ----> existing jeff-runtime (model app, unchanged)
      ---- /compute/     ----> jeff-coordinator (Rust, 127.0.0.1:8090)
      ---- /compute/api/ ----> same coordinator
                                      |
                                      +-- SQLite (WAL)
                                      +-- local artifact store
                                      +-- signing keys
                                      +-- audit log
                                           ^
                                           | outbound HTTPS long-poll / heartbeat
                                           |
                                     jeff-worker (Windows/Linux)
                                           |
                                           +-- hardware probe
                                           +-- sandboxed job directory
                                           +-- allowlisted Python executor bundle
                                           +-- resource limits
```

The coordinator is a separate process from the model runtime. The existing model app at `/` is not modified. nginx adds `/compute` routes only.

### Repository layout (inside `theruffleseed/jeff`)

```
compute/
├── Cargo.toml                  # workspace: protocol, coordinator, worker, admin
├── crates/
│   ├── protocol/               # manifest types, signing, validation, state machine
│   ├── coordinator/            # HTTP server, scheduler, verification, accounting
│   ├── worker/                 # cross-platform worker supervisor
│   └── admin/                  # CLI: seed owner, create users, approve, rotate keys
├── migrations/                 # SQLite SQL migrations
├── web/                        # static HTML/CSS/JS, served by the coordinator
├── executors/                  # allowlisted Python bundles: benchmark, eval, hparam, train
├── docs/                       # the required specifications
├── scripts/                    # dev, fixtures, packaging, smoke tests
└── artifacts/                  # local content-addressed store (gitignored)
```

### Component boundaries

| Component | Responsibility | Must not do |
|---|---|---|
| `web` | Landing, login, application status, dashboard, admin, leaderboard, campaigns | Access SQLite directly; execute jobs |
| `coordinator` | Auth, users, applications, workers, scheduling, leases, verification, accounting, audit | Run training itself |
| `worker` | Pairing, hardware detection, polling, sandboxing, progress, uploads | Accept unsigned jobs; run shell; touch personal files |
| `protocol` | Manifest types, canonical JSON, signing, validation | Contain product logic |
| `admin` | Bootstrap owner, create users, approve, rotate keys, seed campaigns | Bypass audit logging |

## 5. Core invariants

1. Verified contribution seconds are computed server-side. Heartbeat, queue, idle, failed, rejected, and unverified time count as zero.
2. `compute_contributions` is unique per job attempt and per result hash. Retries and replays cannot duplicate hours.
3. Ranks derive from lifetime verified seconds: Seeder <10 h, Computer 10–<100 h, Researcher >=100 h. Rank never decreases.
4. Every job is a signed, versioned manifest. Workers reject unsigned, expired, unsupported, over-limit, or untrusted-source jobs.
5. Workers only make outbound connections. No inbound ports.
6. The coordinator never executes arbitrary contributor code on the server.
7. Administrative actions and job state transitions are append-only audit records.
8. No model is promoted without explicit owner approval.

## 6. V3 audit plan (after training completes)

1. Confirm `summary.json` and `final_checkpoint.pt` exist and the trainer exited cleanly.
2. Record the source commit, dirty files, VPS host, OS, Python, PyTorch, and CPU details.
3. Hash the final and best checkpoints, tokenizer, config, training log, and evaluation outputs.
4. Copy, never move, V3 artifacts into an immutable `artifacts/release_v3/`.
5. Record architecture, seed, optimizer, schedule, batch size, accumulation, context length, dataset version, tokenizer hash, and step count.
6. Reconcile `tokens_processed` from the step count. The counter is known to be undercounted after the step-400 resume: checkpoint 400 reports 1,228,800 tokens instead of roughly 3.28 M.
7. Evaluate train, validation, and test with one fixed-sample BPB implementation. Record BPB and perplexity.
8. Verify PyTorch vs Candle inference parity on a fixed prompt set.
9. Compare V1, V2, and V3 under identical conditions. Report measured values only.
10. Audit resume correctness, validation variance, BPB byte accounting, and reproducibility limits.
11. Produce `V3_AUDIT.md`, `V1_V2_V3_COMPARISON.md`, and `VPS_CAPACITY_ASSESSMENT.md`.

Known audit findings to document:

- Random batch sampling in `estimate_loss` and `evaluate.py` makes validation noisy; comparisons need a fixed sample set.
- BPB byte counting decodes only tokens above the special-token range; one canonical implementation is required.
- Training data order is random sampling, not deterministic epochs; exact bit-for-bit replay is not claimed.

## 7. Phases

### Phase 0 — V3 audit gate
Depends on V3 completion. Deliverables: `V3_AUDIT.md`, `V1_V2_V3_COMPARISON.md`, `VPS_CAPACITY_ASSESSMENT.md`.

### Phase 1 — Specifications
Deliverables in `compute/docs/`:
- `JEFF_COMPUTE_ARCHITECTURE.md`
- `JEFF_COMPUTE_DATABASE_SCHEMA.md`
- `JEFF_COMPUTE_API_SPECIFICATION.md`
- `JEFF_COMPUTE_WORKER_PROTOCOL.md`
- `JEFF_COMPUTE_SECURITY_MODEL.md`
- `JEFF_COMPUTE_MVP_IMPLEMENTATION_PLAN.md`
- `JEFF_COMPUTE_TEST_PLAN.md`

### Phase 2 — Compute workspace bootstrap
Cargo workspace, SQLite migrations, static web shell, CI, admin CLI skeleton. No worker execution yet.

### Phase 3 — Coordinator core
Users, login, applications, workers, pairing, hardware, heartbeat, audit, rate limits, queue.

### Phase 4 — Worker
Windows and Linux first. Pairing, hardware probe, outbound polling, leases, resource caps, pause/disconnect, progress, uploads. macOS later.

### Phase 5 — Workloads
`benchmark.v1`, `eval.v1`, `hparam.v1`, `train.v1`. Signed executor bundles, schema validation, result verification.

### Phase 6 — Web
Landing, login, application status, dashboard, worker pages, settings, history, profile, leaderboard, admin console, jobs, campaigns.

### Phase 7 — Pilot
Five to ten invited contributors. Failure injection, upgrades, accounting reconciliation, security review.

## 8. MVP workloads

| Workload | Verification | Access |
|---|---|---|
| `benchmark.v1` | Deterministic microbench, hardware fingerprint | All approved workers |
| `eval.v1` | Fixed shard subset, fixed seed, sampled re-run, BPB tolerance | Seeder+ |
| `hparam.v1` | Bounded run, metric comparison, checkpoint hash, sampled re-run | Computer+ |
| `train.v1` | Artifact hash, logs, central evaluation before acceptance | Researcher or invite-only |

Excluded: federated learning, gradient synchronization, model parallelism, arbitrary user code, unrestricted shell, browser compute, autonomous promotion.

## 9. Security summary

- TLS only; outbound worker connections; no inbound ports.
- Argon2id website passwords; server-side sessions in SQLite; separate Ed25519 worker keys.
- One-time pairing codes; short-lived job leases and tokens.
- Signed manifests and signed worker updates.
- SHA-256 artifact integrity; allowlisted sources.
- Sandboxed job directories with CPU/RAM/GPU/disk caps.
- No arbitrary shell; allowlisted executors with strict JSON schemas.
- Server-side contribution accounting; append-only audit log; rate limits; revocable workers.
- Redundant execution for 10% of jobs and reference tasks.
- Volunteer compute is not fully trustworthy. Results are research inputs, not ground truth.

## 10. Deployment and pilot

- Same VPS after V3 stops. Postgres and Node are not required.
- Coordinator on `127.0.0.1:8090`, static web served by the coordinator, SQLite under `/home/jeff/compute/`.
- nginx: `/compute/` proxies to the coordinator; `/` remains the existing model app.
- systemd unit with a dedicated unprivileged user, read-only code, writable data directory.
- Backups: nightly SQLite backup plus artifact manifest; restore test before pilot.
- Rollback: disable the `/compute` nginx location; the model app is untouched.
- Capacity: after training, roughly 6.5 GB RAM free and 86 GB disk. SQLite and the coordinator fit comfortably. Prune V3 checkpoints to final, best, and periodic.

## 11. Risks

| Risk | Mitigation |
|---|---|
| V3 run fails or is interrupted | Preserve checkpoints; resume support exists; no V4 |
| Token accounting mismatch | Reconcile from step count in audit |
| Untrusted volunteer results | Redundant execution, tolerance checks, central evaluation |
| Malicious worker | Signing, sandboxing, hashes, revocation, audit |
| SQLite contention | WAL, short transactions, adoption trigger to Postgres |
| Single VPS load | Deploy after V3; cap artifacts; monitor; split host if needed |
| Scope creep | MVP non-goals are explicit |
| Manual user administration | Acceptable for pilot; revisit above ~50 contributors |
| macOS sandbox weaker | Ship Windows/Linux first; validate macOS later |

## 12. Next actions

1. Wait for V3 to finish; do not touch training.
2. Phase 1 specifications are being written now.
3. On V3 completion: Phase 0 audit, then Phase 2 bootstrap.
4. No Compute code is deployed to contributors until Phase 7 security review passes.

The first code written will be the schema, protocol types, and tests — not the dashboard.
