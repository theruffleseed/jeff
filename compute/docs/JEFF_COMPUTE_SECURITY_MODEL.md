# Jeff Compute Network — Security Model

Version 1.0 (pilot). Security is a first-class requirement, not a later hardening pass.

## 1. Security objectives

Protect contributors:

- No access to personal files.
- No hidden or unrelated workloads.
- Strict CPU, GPU, RAM, and disk limits.
- User-controlled pause and disconnect.
- Clear disclosure of downloaded datasets and job types.
- Outbound-only communication.
- Signed worker updates.
- No arbitrary command execution.

Protect Jeff:

- Individually revocable worker credentials.
- Short-lived job authorization.
- Signed job manifests.
- Artifact hash verification.
- Duplicate execution for selected jobs.
- Server-side contribution accounting.
- Administrative audit trail.
- Rate limiting.
- Secure secret management.

## 2. Threat model

| Threat | Example | Primary controls |
|---|---|---|
| Malicious worker | Returns fabricated metrics | Deterministic inputs, redundant execution, tolerance checks, reference tasks |
| Stolen worker key | Attacker submits as a valid worker | Short-lived leases, nonce replay protection, revocation, anomaly alerts |
| Replay | Resubmits an old result | Unique result hash, nonce table, timestamps, idempotent constraints |
| Sybil | Many fake workers from one person | Manual approval, hardware fingerprints, contribution review, rate limits |
| Fake hardware | Claims a GPU it does not have | Benchmark task, GPU probe, cross-check with job results |
| Result poisoning | Corrupts training/eval data | Central evaluation, artifact hashes, sampled re-execution, owner approval |
| Oversized upload | Fills disk or exhausts memory | Per-file and per-job size caps, streaming to disk, disk quota |
| Path traversal | Artifact name escapes the sandbox | Allowlisted output names, canonical path checks, no user-supplied paths |
| Coordinator compromise | Full network control | Least privilege, separate keys, backups, audit, no inbound worker ports |
| Supply-chain attack | Tampered worker update or executor | Signed binaries and bundles, pinned hashes, manual update approval |
| Privacy leak | Worker uploads personal files | Sandbox-only access, output allowlist, no arbitrary file access |
| Abuse of trust | Contributor runs unrelated work | Allowlisted executors, resource caps, no shell, job disclosure |

## 3. Identity and credentials

### Website users

- Passwords hashed with Argon2id (memory 64 MB, iterations 3, parallelism 1; tune on the VPS).
- Minimum password length 12; no password reuse check in MVP.
- Sessions are random 256-bit tokens; only SHA-256 hashes are stored.
- Cookie: `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/compute`.
- Session TTL 30 days; logout revokes; admin can revoke all sessions for a user.
- Admin-created accounts use a one-time temporary password and require a change at first login.

### Workers

- Ed25519 keypair generated on the contributor machine.
- Private key never transmitted.
- Public key registered through a one-time pairing code.
- Pairing code: 8 characters from a 32-character alphabet, 10-minute TTL, single use, stored hashed.
- Worker revocation is immediate and audited.
- Worker keys are separate from website credentials; compromising one does not compromise the other.

### Coordinator signing keys

- Ed25519 key for job manifests, stored in a root-owned `0600` file outside the web root.
- Separate key for worker update signatures.
- Key IDs are included in manifests and executor bundles.
- Rotation: publish a new key ID, keep the old public key for verification until all leases expire, then retire.
- Private keys are never logged or exposed by the API.

## 4. Transport

- TLS 1.2+ via nginx; HSTS enabled.
- Workers connect outbound only. No inbound ports are required or documented.
- Certificate validation is mandatory; no insecure-skip-verify option in release builds.
- Coordinator-to-worker responses are not signed; TLS provides integrity. Manifests are signed independently.

## 5. Job authorization

- A job assignment creates a short-lived lease and an attempt ID.
- The worker may only submit a result for its own active attempt.
- Lease expiry invalidates late uploads unless the coordinator explicitly accepts a single late result for audit.
- The manifest is signed; the worker verifies before execution.
- The coordinator re-validates the manifest hash and signature before accepting a result.
- A worker cannot create jobs, campaigns, or contributions.

## 6. Sandboxing and resource limits

- Each job runs in a fresh directory under the worker data root.
- The executor receives only paths inside that directory.
- Linux: cgroups v2 where available; otherwise `setrlimit`, CPU affinity, and a process-group kill on timeout.
- Windows: Job Objects for memory and CPU rate; process-tree kill on timeout.
- macOS: `setrlimit`, `nice`, process-group kill; documented as weaker until validated.
- Disk: per-job quota check before download and before upload; cleanup on terminal state.
- GPU: memory cap checked before launch and monitored where the vendor API allows.
- Network: executors do not receive general network access. Inputs are downloaded by the worker before launch.
- No shell. The worker invokes a fixed entrypoint with fixed arguments.

## 7. Artifact integrity

- Every artifact has a SHA-256 recorded in the database and manifest.
- Inputs are verified before use.
- Outputs are hashed by the worker and re-hashed by the coordinator on upload.
- Content-addressed storage prevents silent replacement.
- Artifact names are allowlisted by the manifest; extensions such as `.exe`, `.dll`, `.so`, `.dylib`, `.bat`, `.ps1`, and `.sh` are rejected as worker outputs.
- Artifact provenance and license are recorded for datasets and models.
- The artifact store is not writable by the model runtime user beyond its own release directory.

## 8. Verification

Every completed attempt is checked before a contribution is recorded.

1. Manifest signature and hash.
2. Result schema validation.
3. Output hash and size.
4. Metric range and type checks.
5. Deterministic sample digest for eval jobs.
6. Throughput and duration plausibility.
7. Redundant execution for a 10% sample and for all reference tasks.
8. Central evaluation before any model artifact is accepted.

Tolerance example: two independent `eval.v1` runs must agree on validation BPB within 0.5% relative or 0.01 absolute, whichever is larger, with the same fixed sample set.

Failed verification produces zero contribution and an audit entry. Repeated failures trigger admin review and possible suspension.

## 9. Contribution integrity

- Verified seconds are computed from server receipt times, not worker claims.
- Cap: `min(finished - started, manifest.limits.wall_sec)`.
- Only `COMPLETED` attempts with `verification = passed` create contributions.
- Unique constraints prevent duplicate contributions from retries or replays.
- Rank is derived, not client-supplied.
- Admin adjustments require a reason and are audited; the original record is not deleted.

## 10. Privacy

- The worker discloses the job type, dataset, and outputs before execution.
- The worker never reads outside its sandbox.
- Logs redact absolute paths and usernames where practical.
- The coordinator stores only hardware inventory, job metadata, results, and contribution records.
- No personal files or private datasets are uploaded.
- Public profiles are opt-in; the default leaderboard shows username and rank only.
- Telemetry is limited to what is required for scheduling and verification.

## 11. Audit and monitoring

Append-only `audit_logs` records:

- login success and failure
- user creation, approval, suspension, password reset
- worker pairing, revocation, hardware change
- job creation, assignment, acceptance, progress milestone, result, verification, cancellation
- campaign creation, approval, activation, closure
- artifact registration
- admin overrides and manual contribution adjustments
- key rotation

Alerts (pilot: email or admin dashboard):

- repeated signature failures
- nonce reuse
- worker hardware fingerprint change
- verification failure rate above threshold
- artifact hash mismatch
- disk or CPU saturation on the coordinator
- database backup failure

## 12. Rate limiting

| Scope | Limit |
|---|---|
| Login | 10/minute/IP |
| Pairing code | 5/hour/user |
| Worker poll | 120/minute/worker |
| Heartbeat | 4/minute/worker |
| Result upload | 30/hour/worker |
| Admin actions | 60/hour/admin |

Limits are enforced in memory for the pilot and logged when triggered.

## 13. Secret management

- No secrets in the repository.
- Coordinator signing keys and database backups are root-owned `0600` files.
- The service runs as a dedicated unprivileged user.
- Environment variables are avoided for long-lived secrets; files or systemd credentials are preferred.
- Logs never include passwords, session tokens, private keys, or pairing codes.
- Backups are encrypted if they leave the VPS.

## 14. Incident response

1. Revoke the affected worker or user session.
2. Disable the campaign or job type if results are suspect.
3. Preserve logs and database snapshots.
4. Identify affected jobs and contributions; mark them for review. Do not silently delete.
5. Rotate keys if coordinator compromise is suspected.
6. Notify the owner with a written incident note.
7. Re-enable only after the cause is understood and a test covers it.

## 15. Known limitations

- Volunteer hardware cannot be fully trusted. Redundant execution reduces risk but does not prove correctness.
- macOS sandboxing is weaker than Linux cgroups or Windows Job Objects.
- SQLite provides no row-level security; the coordinator is the only writer.
- Single-VPS deployment has no high availability.
- Manual account creation limits scale and depends on the owner.
- No email means no self-service password recovery in the MVP.
- A determined attacker with many approved machines can still bias results; central evaluation and owner approval are the final gate.

These limitations are acceptable for a 5–10 contributor pilot and must be revisited before public expansion.
