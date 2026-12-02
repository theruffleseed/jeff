# Report 7 — Research Platform Blueprint

**Status:** Proposed architecture; no implementation authorized  
**Date:** 2 December 2026

## 1. Recommendation

Build a **local-first modular monolith**, not a distributed platform:

- Rust backend using Axum, Tokio and SQLx.
- Askama server-rendered pages, htmx, small JavaScript modules and Server-Sent Events.
- SQLite for metadata, workflow state, metrics and the append-only event log.
- Filesystem-backed, digest-addressed artifacts for datasets, checkpoints, logs and evaluation bundles.
- A database-backed experiment queue with one scheduler and supervised child processes.
- Separate training/chat and evaluation processes, preferably under different OS identities when test data must be protected.
- Loopback-only access by default, with SSH tunneling for remote access.

This fits one owner, 8GB RAM and RM0 while preserving a migration path to remote workers and PostgreSQL.

## 2. System and trust boundaries

```text
Browser
  | HTML/JSON commands, SSE, session cookie + CSRF protection
  v
===============================================================
RUST POLICY AND APPLICATION BOUNDARY
researchd
  +-- Identity/access
  +-- Registries
  +-- Experiment/approval workflow
  +-- Queue/scheduler/process supervisor
  +-- Chat/generation service
  +-- Artifact service
  +-- Metrics/notifications
  +-- Event log/projections
  |
  +-------------------+----------------------+
  |                   |                      |
  v                   v                      v
SQLite            Artifact files        Child processes
metadata/events   digest-addressed      training/chat runner
transactional     local filesystem      evaluation controller
outbox                                        |
===============================================+==============
EXECUTION BOUNDARY: model code is not trusted  |
                         +--------------------+-------------------+
                         |                                        |
                         v                                        v
                 Training/chat runner                     Evaluation controller
                 restricted workspace                     separate code/identity
                         |                                        |
                         |                              +---------+---------+
                         |                              |                   |
                         |                              v                   v
                         |                       Candidate sandbox    Sealed test data
                         |                       no test-store access read-only to evaluator
                         +--------------+---------------+-------------------+
                                        v
                                 Result staging
                                        |
                                 validated importer
                                        v
                              Rust policy boundary
```

Rules:

- The browser never talks directly to a model, runner, database or filesystem.
- Only the backend approves, enqueues, finalizes checkpoints or promotes models.
- Runners propose outputs; the backend validates and commits them.
- The evaluator cannot modify experiments, checkpoints, approvals or registry history.
- The candidate process does not receive the private test directory or evaluator credentials.
- OS administrator compromise is outside application-level audit guarantees.

## 3. Backend modules

| Module | Responsibility | Must not do |
|---|---|---|
| Identity/access | Login, sessions, reauthentication, authorization | Trust browser-supplied roles or approvals |
| Registries | Models, datasets, checkpoints, artifacts and immutable versions | Store large tensors/dataset bodies in SQLite |
| Experiments | Drafts, immutable revisions, run requests, comparisons | Launch processes from HTTP handlers |
| Approvals | Canonical digest, decision, expiry, consumption, audit | Approve mutable/ambiguous specifications |
| Scheduler | Atomic leasing, resource admission, retries, cancellation, reconciliation | Assume exactly-once execution |
| Runner adapter | Language-neutral training/inference process contract | Expose an unauthenticated network service |
| Evaluation | Sealed suites, isolated execution, result validation/import | Let training code write evaluation results |
| Chat | Conversations, generation requests, streaming, cancellation | Treat generated Markdown/HTML as trusted |
| Artifacts | Staging, digest verification, atomic publication, retention | Accept arbitrary destination paths |
| Events/audit | Transactional facts, projections, correlation, integrity | Record every token/resource sample as a domain event |
| Metrics | Research/operational measurements and rollups | Mix telemetry with evaluation truth |
| Notifications | Transactional outbox, inbox, retries | Assume exactly-once delivery |

Use narrow traits/interfaces for ArtifactStore, Runner, Clock and Notifier. Avoid abstracting every SQL operation; queue and transaction behavior may differ between SQLite and PostgreSQL.

## 4. Storage design

### 4.1 SQLite baseline

- WAL mode and foreign-key enforcement on every connection.
- Small bounded connection pool; one primary writer.
- Short write transactions with bounded busy retries.
- Explicit UTC timestamp conventions and JSON schema versions.
- Regular SQLite-consistent backups plus restoration tests.
- Keep the database and WAL on local storage, not a network filesystem.

### 4.2 Core records

| Record | Essential contents |
|---|---|
| models/model_versions | Stable family identity; immutable architecture/config, code revision, tokenizer reference |
| datasets/dataset_versions | Immutable manifest, source/rights notes, preprocessing recipe, split definitions |
| artifacts | SHA-256 digest, size, media type, storage key, validation state |
| checkpoints | Producing run, parent checkpoint, step, model version, artifact digest, lifecycle |
| evaluation_suites | Versioned public metadata; private location outside ordinary registry access |
| experiments/experiment_revisions | Stable identity plus complete immutable specification and canonical digest |
| approvals | Bound digest, requester, decision, expiry, authentication context, consumption |
| runs/run_attempts | Approved revision, attempt number, lease, process identity, state, failure class |
| evaluations | Subject checkpoint, sealed suite, evaluator version, result artifact, outcome |
| chat_sessions/messages/generations | Immutable inputs, checkpoint/decoding parameters, output references |
| events | Append-only domain and audit facts |
| metric_series/metric_points | Named measurements with units, step, timestamp and run association |
| resource_samples | Downsampled CPU/memory/disk/process measurements |
| notifications/delivery_attempts | Durable inbox and at-least-once delivery state |

### 4.3 Registry invariants

1. Versions and artifacts referenced by a run are immutable.
2. `latest`/`current` are mutable projections, not artifact identity.
3. Every run binds exact model, dataset, code, environment and checkpoint digests.
4. Promotion creates a new fact; it does not rewrite the checkpoint.
5. Corrections create new versions/evaluations rather than replacing history.
6. Checkpoints are staged, hashed, validated and atomically published.
7. Dataset manifests include per-file hashes and explicit split separation.
8. Archiving an artifact does not delete the historical run that referenced it.

## 5. Append-only event log

Each event contains:

- `event_id`, local `global_sequence`.
- `stream_type`, `stream_id`, `stream_version`.
- `event_type`, `schema_version`.
- `occurred_at`, `recorded_at`.
- `actor_type`, `actor_id`.
- `correlation_id`, `causation_id`, `request_id`.
- Compact `payload` with references/digests.
- `payload_digest`; optional previous/event digests for tamper evidence.

Canonical JSON can follow RFC 8785, retaining canonical bytes so later JSON normalization cannot invalidate hashes.

For every meaningful command, one transaction must:

1. Validate authorization and current state.
2. Mutate workflow/projection tables.
3. Append the event.
4. Add notification outbox records.
5. Commit.

Application APIs expose no update/delete for events. Hash chains are tamper-evident, not tamper-proof; they do not replace backups or independent review.

## 6. Experiment queue and execution lifecycle

```text
Experiment revision:
DRAFT -> PENDING_APPROVAL -> APPROVED -> QUEUED -> RUNNING
                                                   |-> SUCCEEDED
                                                   |-> FAILED
                                                   |-> CANCELLED

Approval request:
PENDING -> APPROVED | REJECTED | EXPIRED | REVOKED

Run attempt:
CREATED -> LEASED -> STARTING -> RUNNING -> SUCCEEDED
                                      |----> FAILED
                                      |----> CANCELLED
                                      |----> LEASE_EXPIRED / UNKNOWN
```

- A retry creates a new attempt.
- The scheduler claims work in a short transaction using a conditional transition.
- A claim stores a random lease token, attempt ID, expiry and scheduler identity.
- Heartbeats extend leases; stale attempts require reconciliation.
- Progress/finalization are idempotent using `(run_attempt_id, sequence)` and `(run_attempt_id, artifact_digest)`.
- Checkpoint publication and run completion are separate facts.
- On restart, reconcile PID plus process-start identity before adopting, terminating or marking unknown.
- Do not blindly retry after ambiguous failure; reconcile outputs first.

This is at-least-once execution with idempotent finalization, not an exactly-once process guarantee.

### Resource admission for 8GB RAM

- One substantial training or evaluation job at a time.
- At most one substantial model runtime resident unless measurements show safe headroom.
- Chat and batch work share a scheduler-visible memory budget.
- Admission considers runtime, KV cache, dataset and temporary memory, not checkpoint size alone.
- Bound stdout/stderr, event queues, uploads and metric batches.
- Pause/reject new work below configurable memory/disk thresholds.
- Prefer graceful cancellation/checkpointing over OS memory exhaustion.

## 7. Approval workflow

### 7.1 Bound payload

The server constructs a canonical payload containing:

- Experiment ID and immutable revision.
- Exact command/template identifier and validated arguments.
- Model, dataset, checkpoint and evaluation-suite versions.
- Artifact digests.
- Source revision and environment/lockfile digest.
- Resource limits and destination/channel.
- Requested operation and expiry.

The UI shows a human-readable summary and digest. Any material edit creates a new revision and invalidates outstanding approval.

### 7.2 Approval transaction

1. Load server-side pending request.
2. Verify actor permission and fresh reauthentication.
3. Compare expected digest and revision.
4. Check expiry and current state.
5. Atomically mark approval consumed.
6. Create approved queue entry.
7. Append approval/queue events.

A unique constraint prevents double consumption. The scheduler rechecks the binding immediately before spawning. The browser never supplies an authoritative `approved=true` field.

**Single-owner limitation:** self-approval can prevent CSRF, replay and accidental changes, but it is not separation of duties.

## 8. Independent evaluation

1. An approved evaluation binds checkpoint digest, suite version/digest, evaluator source/environment, decoding parameters and resource limits.
2. The evaluation controller receives read-only private test access.
3. The candidate runs under a different OS identity where practical.
4. The candidate receives only its checkpoint, scratch directory and individual inputs through a narrow channel.
5. The candidate does not receive the test directory, evaluator DB credentials or approval credentials.
6. Network access is disabled using the strongest available OS mechanism for sensitive tests.
7. Outputs are size-limited, schema-validated and written to a one-run staging area.
8. The evaluator computes metrics and emits an immutable result manifest.
9. The backend verifies manifest, run identity and artifact digests before appending `EvaluationCompleted`.
10. Re-evaluation creates a new record.

| Isolation level | Appropriate use |
|---|---|
| Separate module | Organization only; insufficient for private evaluation |
| Separate process, same user | Development/fault isolation |
| Separate OS users + restricted directories + controlled IPC | Recommended local baseline |
| OS sandbox/VM + network/resource restrictions | Untrusted checkpoints or sensitive tests |
| Separate controlled machine | Adversarial evaluation |

A same-user subprocess is not a meaningful security boundary against code with that user's permissions.

## 9. Chat architecture

Each generation records:

- Session/message IDs.
- Exact checkpoint digest and model version.
- Prompt-template version and context references.
- Decoding parameters and seed where supported.
- Requested/started/completed/cancelled/failed timestamps.
- Output reference and token/resource usage where available.
- Error classification without leaking secrets/internal paths.

Flow:

1. Browser submits a message with an idempotency key.
2. Backend authorizes session and approved model.
3. Scheduler admits or queues the generation.
4. Runner streams bounded deltas to backend.
5. Backend persists the final generation and emits ordered stream events.
6. SSE delivers deltas/coalesced updates.
7. Cancellation propagates to runner and records terminal outcome.

A browser disconnect does not prove the model stopped. The backend must support resumption from a generation sequence or explicitly cancel/reconcile.

Treat prompts and outputs as untrusted: encode output, sanitize any permitted Markdown, avoid raw HTML and do not place private prompt content in notifications or ordinary logs.

## 10. Frontend

**Askama + htmx + focused JavaScript + SSE** provides:

- No mandatory Node.js runtime or frontend deployment service.
- Local assets and offline operation.
- Server-owned authorization/workflow state.
- Simple registry, approval and history pages.
- Small JavaScript islands for charts/logs/generation streams.

SSE is sufficient for server-to-client streams; chat input remains HTTP POST. WebSockets are unnecessary unless future collaboration requires high-frequency bidirectional messaging.

Use a strict same-origin CSP, locally hosted assets and no raw model HTML. A richer frontend can replace the UI later without changing domain/approval logic.

## 11. Metrics, monitoring and notifications

Separate:

1. **Research metrics:** loss, evaluation scores, step/epoch.
2. **Operational measurements:** latency, queue depth, failures, DB retries.
3. **Resource samples:** process/system CPU, memory, disk and optional accelerator data.

Each metric has name, unit, scope, source, timestamp and run/step association where applicable. Batch metric writes; sample resources modestly; rotate structured logs; avoid logging prompts, outputs or secrets by default.

Use a transactional outbox for:

- Approval requested.
- Run succeeded/failed/cancelled.
- Evaluation completed.
- Checkpoint promoted.
- Disk/memory threshold crossed.
- Delivery failure requiring attention.

The built-in UI inbox/SSE is the default. External email/desktop/webhook adapters are optional, at-least-once, with deduplication keys, bounded retries and visible failure states.

## 12. API design

| Endpoint shape | Purpose |
|---|---|
| `POST /api/v1/experiments` | Create draft |
| `POST /api/v1/experiments/{id}/revisions` | Add immutable revision |
| `POST /api/v1/experiments/{id}/submit` | Create approval request |
| `POST /api/v1/approvals/{id}/approve` | Reauthenticate and approve exact digest |
| `POST /api/v1/approvals/{id}/reject` | Reject with reason |
| `GET /api/v1/runs/{id}` | Run and attempt status |
| `POST /api/v1/runs/{id}/cancel` | Request safe cancellation |
| `GET /api/v1/runs/{id}/logs?after=…` | Paginated/resumable logs |
| `POST /api/v1/checkpoints/{id}/promotion-requests` | Request exact channel promotion |
| `POST /api/v1/evaluations` | Request approved evaluation |
| `POST /api/v1/chat/sessions/{id}/messages` | Create generation request |
| `POST /api/v1/generations/{id}/cancel` | Cancel generation |
| `GET /api/v1/stream?after=…` | Authorized live event stream |
| `GET /api/v1/generations/{id}/stream?after=…` | Resumable generation stream |

Conventions:

- Require `Idempotency-Key` for retryable creates/decisions.
- Use resource revisions for optimistic concurrency.
- Return `202 Accepted` plus resource/run ID for asynchronous work.
- Use consistent problem responses with stable code, message, field errors and correlation ID.
- Never expose stack traces, arbitrary filesystem paths or secret-bearing command lines.
- Paginate collections and bound logs/streams.
- Authorize every object read and mutation.

Events are past-tense facts: `ExperimentRevisionSubmitted`, `ApprovalGranted`, `RunQueued`, `RunAttemptLeased`, `RunStarted`, `CheckpointPublished`, `RunSucceeded`, `RunFailed`, `EvaluationCompleted`, `CheckpointPromoted`, `GenerationCompleted`, `NotificationDeliveryFailed`.

## 13. Security and remote access

### Baseline

- Bind to loopback; do not expose `0.0.0.0` for convenience.
- Require application authentication even for one owner.
- Hash passwords with Argon2id using maintained parameters.
- Use opaque server-side sessions in host-only HttpOnly SameSite cookies; Secure for HTTPS.
- Rotate sessions after login/reauthentication; invalidate on logout/security changes.
- Protect cookie-authenticated writes against CSRF.
- Same-origin CORS, login throttling, security headers and deny-by-default authorization.
- Parameterized SQL; validate IDs, uploads, paths and state transitions.
- Store artifacts under controlled roots; reject traversal, unsafe archive expansion and unexpected symlinks.
- Spawn child processes without a shell, with explicit executable/arguments and minimal environment.
- Keep secrets out of events, URLs, notifications and process listings.

### Remote access

Preferred: SSH local port forwarding to the loopback listener. It adds no public application endpoint and reuses SSH transport/authentication.

If a durable browser URL is required, place a maintained TLS reverse proxy/private access gateway in front, keep the Rust listener private, require HTTPS and restrictive network policy, and never expose runner/evaluator/SQLite/artifact directories directly.

Backups should be encrypted when sensitive, stored separately and restoration-tested. Artifact hashes do not protect against disk loss.

## 14. Evolution path

| Trigger | Evolution | Preserved contract |
|---|---|---|
| Richer interaction | Leptos or SvelteKit frontend | JSON commands, SSE, authorization |
| Remote worker | Authenticated worker service | Run manifests, attempts, artifacts, events |
| Multiple writers/hosts | PostgreSQL | Registry identity, approval semantics |
| Artifact growth | Object/remote artifact adapter | Content digests/immutable refs |
| Existing monitoring | Prometheus/Grafana export | Metric names/units/research records |
| Stronger evaluation threat model | VM or separate evaluator | Evaluation manifest/result import |

Prepare for PostgreSQL by keeping SQL in repository modules, using portable UUID/bigint/UTC conventions, preserving canonical event bytes and rehearsing export/import. Do not introduce it on day one solely for hypothetical scale.

## 15. Proportionate delivery order

1. Foundation: authentication, registries, artifact staging, migrations, transactional events and backups.
2. Execution: approvals, queue, supervised runner, logs/metrics and restart reconciliation.
3. Research UX: chat, comparisons, notifications and resource views.
4. Evaluation: sealed suite, separate identities, candidate/evaluator split and validated result import.
5. Hardening: threat-model tests, restore drills, retention and optional OS sandbox/remote worker adapter.

This order ensures the platform can explain what ran and why before adding richer visualization or distribution.

## 16. Confidence and residual risks

| Decision | Confidence |
|---|---:|
| Modular monolith + supervised child processes | 95% |
| Axum/Tokio/SQLx backend | 90% |
| SQLite + filesystem artifacts | 92% |
| Transactional event log + DB queue | 93% |
| Askama/htmx/SSE frontend | 82% |
| Separate-process/OS-identity evaluation | 85% against accidental leakage/ordinary tampering |
| Evolution to PostgreSQL/remote workers without domain rewrite | 82% |

Residual risks: model runtime memory may dominate the laptop; same-user subprocesses are weak isolation; self-approval is not independent governance; application append-only controls cannot stop a privileged administrator; a single laptop disk is a durability risk; performance and sampling intervals require measurement.