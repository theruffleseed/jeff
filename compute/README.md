# Jeff Compute Network

Permissioned volunteer computing for approved contributors. This directory is the pilot implementation, kept separate from the model training and inference code.

**Status:** Phase 1 specifications complete. Phase 2 scaffold complete. Phase 3 coordinator core complete. Phase 4 worker complete for the first workload: pairing, hardware probe, signed polling, benchmark execution, result upload, and verification. A closed coordinator is deployed at `https://jeff.angy.mom/compute/`; no owner account exists and registration is disabled. Contributor login, application review, dashboard, worker pairing, leaderboard, the admin console, and the `eval.v1` executor are implemented. The coordinator and web UI are deployed to the VPS; worker execution is still dark pending the security review. Worker packaging and pilot hardening remain. V3 training is complete, the audit is frozen, and Jeff-LLM-003 is live.

See `docs/JEFF_COMPUTE_PILOT_SECURITY_REVIEW.md` for the pilot gate.

## Closed deployment

- URL: `https://jeff.angy.mom/compute/` (landing page only)
- Service: `jeff-compute.service` as the unprivileged `jeffcompute` user
- Data: `/home/jeffcompute/compute/data` (mode 700)
- Backups: daily `jeff-compute-backup.timer`, 14-day retention
- Nginx: `/compute/` proxy; `/` model app unchanged
- Registration: no endpoint; users are created manually

Create the owner account once:

```bash
runuser -u jeffcompute -- /home/jeffcompute/compute/bin/jeff-compute-admin init \
  --db /home/jeffcompute/compute/data/compute.db \
  --username owner
```

See [`deploy/README.md`](deploy/README.md) for install, verification, backup, and rollback.

## What works now

```bash
cd compute
cargo test --workspace
cargo run -p jeff-compute-coordinator -- --bind 127.0.0.1:8090 --db data/compute.db --web web --insecure-cookies
cargo run -p jeff-compute-admin -- init --db data/compute.db --username owner
cargo run -p jeff-compute-admin -- user create --db data/compute.db --username ada
cargo run -p jeff-compute-admin -- user approve --db data/compute.db --username ada
```

- `GET /health` returns service status and checks SQLite.
- `GET /` serves the pilot landing page.
- SQLite migration `0001_init.sql` creates the full schema, views, and append-only triggers.
- `jeff-compute-protocol` has signed manifests, canonical JSON, the job state machine, and the Seeder/Computer/Researcher rank rules.
- Coordinator API: login/logout, application submit and review, worker pairing codes, Ed25519 worker registration, heartbeat, poll, accept, progress, result, admin job creation/verification, dashboard, leaderboard, audit.
- Worker CLI: `pair`, `run`, `status`. Hardware probe, signed requests, manifest signature verification, benchmark execution, and result upload.
- Verified contribution seconds are server-derived and capped by the manifest wall-clock limit.
- 27 tests pass (14 protocol, 10 coordinator, 3 worker), including a live local flow: pair a worker, execute a benchmark, verify the result, and reach Seeder. `cargo clippy -- -D warnings` is clean.

## Known limits

- Polling is short request/response, not a long-poll.
- The worker advertises only `benchmark.v1`; `eval.v1`, `hparam.v1`, and `train.v1` are not implemented.
- No heartbeat during a long job; benchmark jobs are capped at 60 seconds.
- Worker CPU settings are partially enforced by the benchmark; RAM/disk/GPU caps are not enforced yet.
- Result verification is an explicit admin action; sampled redundant execution arrives with the eval workload.
- Artifact upload/download is not implemented yet.
- The web UI is still the landing page.
- The worker has been tested on Linux only; Windows and macOS builds are pending.

## Approved direction

- Lean stack: Rust + SQLite + static HTML/CSS/JS.
- Same VPS, exposed at `https://jeff.angy.mom/compute`.
- Administrator-created users and manual approval.
- Windows and Linux first; macOS later.
- Recognition only; no payments or cryptocurrency.

## Specifications

| Document | Purpose |
|---|---|
| [Architecture](docs/JEFF_COMPUTE_ARCHITECTURE.md) | Components, topology, limits, adoption triggers |
| [Database schema](docs/JEFF_COMPUTE_DATABASE_SCHEMA.md) | SQLite tables, constraints, transactions |
| [API specification](docs/JEFF_COMPUTE_API_SPECIFICATION.md) | Endpoints, auth, errors |
| [Worker protocol](docs/JEFF_COMPUTE_WORKER_PROTOCOL.md) | Pairing, signing, manifests, lifecycle |
| [Security model](docs/JEFF_COMPUTE_SECURITY_MODEL.md) | Threats, controls, sandboxing, privacy |
| [MVP implementation plan](docs/JEFF_COMPUTE_MVP_IMPLEMENTATION_PLAN.md) | Phases, tasks, acceptance criteria |
| [Test plan](docs/JEFF_COMPUTE_TEST_PLAN.md) | Required tests and pilot checklist |

## Safety rules

- Do not modify V3 weights, tokenizer, logs, or evaluation artifacts.
- V4 training runs under owner approval (`V4_TRAINING.md`); Compute work must not touch it.
- Do not change the existing model app at `/`.
- Do not enable worker execution for real contributors before the pilot security review.
- Do not add paid infrastructure without owner approval.
