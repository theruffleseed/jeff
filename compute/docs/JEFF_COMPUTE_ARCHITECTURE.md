# Jeff Compute Network — Architecture

Version 1.0 (pilot). Approved direction: lean stack inside the existing `jeff` repository.

## 1. Scope

Jeff Compute is a permissioned volunteer computing network for approved contributors. It schedules signed, allowlisted research jobs, verifies results, and records contribution hours. It does not train federated models, synchronize gradients, or execute arbitrary contributor code.

The pilot supports 5–10 contributors. The design must remain correct and auditable at that size before it is scaled.

## 2. Constraints

- Same VPS as the existing model app.
- Existing model app at `/` must not change.
- Compute is exposed only under `/compute`.
- No Next.js, no PostgreSQL, no Axum, and no new subdomains for the pilot.
- Workers make outbound connections only.
- No payments or cryptocurrency.
- Owner approval is required for model promotion and production training campaigns.

## 3. Runtime topology

```
                    Internet
                       |
                    HTTPS 443
                       |
                    nginx
              /                    /compute/
              |                        |
    jeff-runtime (existing)     jeff-coordinator
    127.0.0.1:8080              127.0.0.1:8090
    model inference                   |
                                      +-- SQLite database
                                      +-- artifact store
                                      +-- signing keys
                                      +-- audit log
                                           ^
                                           | HTTPS long-poll, heartbeat, upload
                                           |
                                     jeff-worker
                                  Windows / Linux
```

The coordinator is a separate systemd service. A coordinator failure does not affect model inference. A model runtime restart does not affect Compute.

## 4. Components

### 4.1 Static web application

Files in `compute/web/`, served by the coordinator. No build step.

Pages:

- `index.html` — public landing page
- `login.html`
- `apply.html` — application form or approval status
- `dashboard.html`
- `workers.html`
- `settings.html`
- `history.html`
- `profile.html`
- `leaderboard.html`
- `admin.html`
- `admin-jobs.html`
- `campaigns.html`

Shared `style.css` and `app.js`. The design reuses the existing Jeff visual language: OpenMono, white surfaces, gray pills, pistachio accents, and the `jeff.png` wordmark.

Relative URLs (`./api/...`) so the app works behind the `/compute` prefix.

### 4.2 Coordinator

Rust binary `jeff-coordinator` in `compute/crates/coordinator`.

Responsibilities:

- HTTP routing, static file serving, JSON APIs
- Session authentication for the website
- Ed25519 request authentication for workers
- User and application administration
- Worker registration, pairing, heartbeat, revocation
- Job queue, assignment, leases, expiry
- Progress ingestion and result verification
- Contribution accounting and rank derivation
- Campaign and artifact management
- Append-only audit log
- Rate limiting
- Background maintenance: lease expiry, session cleanup, nonce cleanup, artifact garbage collection

Concurrency model: a small thread pool accepts connections; each request is short. Long-poll requests hold a thread for at most 25 seconds. The pilot limit is roughly 50 concurrent requests. This is the first place a saturation problem would appear; see Section 9.

### 4.3 SQLite

Single database file in WAL mode. All writes go through the coordinator.

- `PRAGMA journal_mode=WAL`
- `PRAGMA foreign_keys=ON`
- `PRAGMA busy_timeout=5000`
- `PRAGMA synchronous=NORMAL`

Write transactions are short. Job assignment uses `BEGIN IMMEDIATE` to serialize queue selection.

### 4.4 Artifact store

Local content-addressed files:

```
compute/data/artifacts/<first2>/<sha256>
```

Every artifact is hashed before it is registered. Uploads write to a temporary file, verify the hash, then rename. Downloads require a valid session or worker signature. Maximum artifact size is configured per job type.

### 4.5 Worker

Rust binary `jeff-worker` in `compute/crates/worker`.

- Generates an Ed25519 keypair locally.
- Pairs with a one-time code.
- Detects CPU, RAM, GPU, OS, and disk.
- Polls the coordinator over outbound HTTPS.
- Maintains a lease with heartbeats.
- Runs only signed, allowlisted jobs inside a per-job directory.
- Enforces CPU, RAM, GPU, disk, and wall-clock limits.
- Reports progress and uploads declared outputs.
- Supports pause, resume, and disconnect.

Executors:

- `benchmark.v1` — Rust binary, no Python dependency.
- `eval.v1` — Rust/Candle binary reusing the model implementation, no Python dependency.
- `hparam.v1` and `train.v1` — signed Python bundle with pinned wheels. Deferred until the first two workloads are stable.

This ordering keeps the first pilot jobs dependency-free and cross-platform. Python bundles are added only when a workload genuinely needs PyTorch.

### 4.6 Admin CLI

`jeff-compute-admin`:

- `init` — create the database and owner account
- `user create`, `user approve`, `user suspend`
- `worker revoke`
- `artifact add`, `artifact list`
- `campaign create`
- `key rotate`
- `backup`

The web admin console covers day-to-day approval and job management. The CLI covers bootstrap and emergency actions. Both write audit records.

## 5. Key flows

### 5.1 Contributor onboarding

```
Admin creates user (CLI or admin console)
  -> user receives username and temporary password out of band
  -> user logs in at /compute
  -> user submits application (or sees pre-approved status)
  -> admin approves
  -> dashboard allows worker pairing
```

There is no public self-service registration and no email dependency.

### 5.2 Worker pairing

```
User opens Workers -> Generate pairing code (TTL 10 min, single use)
Worker: jeff-worker pair --code XXXX --coordinator https://jeff.angy.mom/compute
Worker generates Ed25519 keypair locally
Worker POST /api/worker/register {code, public_key, hardware}
Coordinator validates code, binds worker to user, returns worker_id + coordinator public key
Worker stores its private key locally and never transmits it
```

### 5.3 Job lifecycle

```
Admin or campaign creates job -> signed manifest -> QUEUED
Worker poll -> coordinator assigns under BEGIN IMMEDIATE -> ASSIGNED + lease
Worker verifies manifest -> ACCEPTED
Worker starts executor -> RUNNING
Worker heartbeats -> lease renewed
Worker uploads outputs -> UPLOADING
Coordinator verifies hashes and metrics -> VERIFYING -> COMPLETED
Failure, rejection, or lease expiry -> FAILED / REJECTED / EXPIRED -> requeue or close
```

### 5.4 Contribution accounting

Only a `COMPLETED` attempt with a verified result creates a contribution.

```
verified_seconds = min(server_finished_at - server_started_at, manifest.limits.wall_sec)
```

Queue time, heartbeat time, idle time, failed attempts, rejected attempts, and unverified results count as zero. The contribution row is unique per attempt and per result hash.

Ranks derive from `SUM(verified_seconds)`:

- Seeder: first verified contribution, <10 h
- Computer: 10–<100 h
- Researcher: >=100 h

## 6. Data ownership

| Data | Owner | Notes |
|---|---|---|
| Website identity and sessions | Coordinator | Separate from worker keys |
| Worker private key | Contributor machine | Never uploaded |
| Worker public key | Coordinator | Revocable |
| Job manifests | Coordinator | Signed; immutable after creation |
| Results and metrics | Coordinator | Verified before acceptance |
| Artifacts | Coordinator | Content-addressed, hash-verified |
| Contribution hours | Coordinator | Server-side only |
| Audit log | Coordinator | Append-only |

## 7. Failure modes

| Failure | Behavior |
|---|---|
| Worker crashes | Lease expires; job requeued; no contribution |
| Worker loses network | Heartbeats fail; lease expires; job requeued |
| Worker uploads twice | Unique constraints make the second upload idempotent |
| Coordinator restarts | SQLite persists jobs, leases, sessions, and audit; workers reconnect |
| Artifact hash mismatch | Upload rejected; attempt marked failed; audit entry |
| Job expires before assignment | Job marked EXPIRED |
| Worker sends unsupported type | Job rejected; audit entry |
| Model app down | Compute remains available; `/` returns the existing runtime error |

## 8. Deployment

systemd unit `jeff-compute.service`:

- User `jeff`
- `WorkingDirectory=/home/jeff/compute`
- `ExecStart=/home/jeff/compute/bin/jeff-coordinator --config /home/jeff/compute/config.toml`
- `NoNewPrivileges=true`
- `ProtectSystem=strict`
- `ReadWritePaths=/home/jeff/compute/data`
- `Restart=on-failure`

nginx addition:

```nginx
location /compute/ {
    proxy_pass http://127.0.0.1:8090/;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_read_timeout 70s;
    client_max_body_size 256m;
}
```

The existing `location /` block is unchanged.

## 9. Limits and adoption triggers

The lean stack is intentional. These are the measured conditions that justify replacing a component:

| Limit | Trigger | Adopt |
|---|---|---|
| SQLite single writer | Sustained `SQLITE_BUSY`, >25 active workers, or DB >1 GB | PostgreSQL |
| Thread-per-connection HTTP | Accept queue saturation, long-poll holding too many threads, or need for SSE/WebSockets | Axum |
| Static HTML | Shared component duplication or >12 screens | Next.js or a small React SPA |
| Local disk artifacts | VPS disk pressure or need for CDN distribution | Object storage |
| Single VPS | Coordinator and model serving contend for CPU/RAM | Second host |
| Manual accounts | >50 contributors or approval volume too high | Invite codes, then email |
| Rust-only executors | PyTorch-only workloads become required | Signed Python bundles |

A trigger is not a reason to migrate immediately. It is a reason to measure, record the evidence in `compute/docs/`, and request approval for the change.

## 10. Non-goals

- Federated learning
- Distributed gradient synchronization
- Model parallelism
- Arbitrary user-submitted code
- Unrestricted shell commands
- Browser-based compute
- Autonomous model promotion
- Cryptocurrency or financial incentives
