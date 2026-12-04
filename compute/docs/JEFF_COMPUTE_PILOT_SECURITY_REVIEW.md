# Jeff Compute Network - Pilot Security Review

Draft for owner sign-off. Version 1.0, 2026-12-03, commit `e48a5f6`.

This review maps `JEFF_COMPUTE_SECURITY_MODEL.md` to what is actually built and
deployed, then lists the blockers that must close before worker execution is
enabled for real contributors.

## 1. Scope and current exposure

Deployed at `https://jeff.angy.mom/compute/`:

- Closed coordinator (Rust, single process) on `127.0.0.1:8090`.
- Static contributor/admin web UI.
- SQLite database, daily backups.
- Content-addressed artifact store for `eval.v1` inputs.
- nginx TLS termination for `/compute`; the model app at `/` is unchanged.

Not enabled:

- No contributor accounts exist (`/api/me` returns 401).
- Public registration is disabled (`/api/register` returns 404).
- No owner account has been created yet.
- No contributor has paired a worker against the live service.

Worker execution is therefore still dark. This review is the document that must
be signed before that changes.

## 2. Controls verified as implemented

| Control | Implementation | Evidence |
|---|---|---|
| Manual accounts only | No registration route; admin CLI/console create users | `POST /api/register` -> 404 |
| Password hashing | Argon2id (m=64 MB, t=3, p=1) | `auth::hash_password`, `auth::tests::passwords_round_trip` |
| Session tokens | 256-bit random; only SHA-256 stored; 30-day TTL | `auth::tests::tokens_are_random_and_sized` |
| Session cookie | `HttpOnly; Secure; SameSite=Lax; Path=/compute` | `auth::session_cookie` test |
| Pending/approved gating | Pending users reach only `/api/me` and `/api/application`; dashboard, workers, pairing, leaderboard return 403 | `routes::tests::end_to_end_pilot_flow` |
| Login rate limit | 10 attempts/minute/IP | `login_limiter` |
| Worker pairing | One-time code, 10-minute TTL, single use, stored hashed | `consume_pairing_code`, pairing test |
| Worker request auth | Ed25519 over `METHOD\nPATH\nSHA256(body)\nTS\nnonce` | `worker_auth::tests::accepts_valid_signature` |
| Replay protection | 300 s clock skew; nonce single-use for 10 minutes | `worker_auth::tests::rejects_tampering_and_stale_time`, `worker_nonce_seen` |
| Immediate revocation | Revoked/suspended workers get 403 | `require_worker` |
| Signed job manifests | Canonical JSON, SHA-256 hash, Ed25519 signature, key id, expiry | `manifest::tests::*` |
| Worker manifest checks | Signature, version, expiry, job type, job id match | `process_job` |
| Artifact integrity | Files named by SHA-256; worker re-hashes every download; hash in signed manifest | `fetch_artifact`, `worker_artifact` |
| Result envelope | Worker validates `schema`, `split`, and `model_sha256` before upload | `run_eval` |
| Deterministic verification | Verify rejects an `eval.v1` result whose sample digest, window count, split, model/tokenizer hashes, or BPB range do not match the job | `verify_eval_result` |
| Executor integrity | Signed manifest carries `executor_sha256`; worker hashes `jeff-eval` before launch and rejects on mismatch | `run_eval`, `sync_artifacts.py` |
| No shell | Executor invoked directly with fixed args, stdin null | `ProcessCommand` in `run_eval` |
| Resource limits | Wall clock enforced (kill); RAM enforced (`setrlimit`/Job Object); disk cap checked before execution; CPU passed as `RAYON_NUM_THREADS` | `spawn_limited`, `run_eval` |
| Job sandbox | Per-job directory under the worker state root; artifacts copied in | `run_eval` |
| Duplicate results | Unique attempt/result constraints; duplicate uploads recorded once | `submit_result` / `end_to_end_pilot_flow` |
| Audit trail | Auth, admin, worker, job, and verification events with actor and target | `audit_logs`, admin console |
| Security headers | `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, CSP | `http::write_response` |
| Request limits | `Content-Length` cap, 10 s read/write timeouts | `http::handle_connection` |
| Service hardening | Dedicated user; `NoNewPrivileges`, `PrivateTmp`, `ProtectSystem=strict`, `ProtectHome=read-only`, restricted namespaces/address families | `jeff-compute.service` |
| Secrets | Coordinator key `0600`; database 700 under the service user; no secrets in the repo | deployment |
| TLS | nginx TLS; workers outbound only | nginx + worker design |
| Result comparability | Deterministic 512-window audit with exact byte accounting; reference fixtures committed | `V3_AUDIT.md`, `compute/fixtures/` |

## 3. Open items and blockers

Severity reflects risk to a closed 5-10 contributor pilot.

### Addressed since the first draft

1. **Hard RAM enforcement** - done. Linux uses `RLIMIT_AS` via `pre_exec`;
   Windows assigns the executor to a Job Object with
   `JOB_OBJECT_LIMIT_PROCESS_MEMORY`. Both are set from `limits.ram_mb`.
2. **Executor integrity** - done. `sync_artifacts.py` pins the `jeff-eval`
   SHA-256 in the catalog; the coordinator puts it in the signed manifest; the
   worker hashes the binary before launch and rejects a mismatch
   (`executor_hash_mismatch`).
3. **Request rate limiting** - done for the pilot limits: pairing 5/hour/user,
   poll 120/min/worker, heartbeat 4/min/worker, result 30/hour/worker, other
   worker calls 600/min/worker, and admin mutations 60/hour/admin.
4. **Temporary-password flow** - done. Admin-created accounts set
   `must_change_password`; such a session may only call `/api/me`,
   `/api/logout`, and `/api/password`. Changing the password clears the flag
   and revokes all other sessions. `POST /api/password` enforces a 12-character
   minimum.
5. **Deterministic result verification** - done for `eval.v1`. The coordinator
   now rejects a verification whose result does not match the job's expected
   sample window count and sample digest, the model/tokenizer hashes, the
   split, or a plausible `bits_per_byte` range. Redundant execution and a
   reference-BPB tolerance check remain future work and are not required for a
   closed pilot.

### Remaining, accepted for the closed pilot

- Redundant execution of a sample of jobs and tolerance against a reference
  BPB are not implemented. Deterministic digest verification blocks wrong-sample
  and wrong-model submissions; a worker that actually runs the model cannot
  inflate its contribution, which is computed from server-side timestamps.

### Non-blockers for a closed pilot, but documented

6. Cancellation is delivered in heartbeats but the worker does not act on it
   mid-job.
7. No alerts or monitoring; operators must watch the admin console and logs.
8. No worker auto-update or signed release channel.
9. No explicit CSRF token; `SameSite=Lax` blocks cross-site POST cookie
   sending, which covers the current forms.
10. Windows worker binary is not built yet; macOS is out of scope.
11. The artifact store is writable by the service user so sync can run; the
    signed manifest still binds the exact hashes.
12. Owner account not created.

## 4. Residual risks accepted for the pilot

These are inherent and accepted for a closed pilot, per the security model:

- Volunteer hardware is not fully trusted; redundant execution reduces but does
  not eliminate biased results.
- Single-VPS deployment has no high availability.
- SQLite has no row-level security; the coordinator is the only writer.
- Manual account creation limits scale.
- No email, so no self-service password recovery.

## 5. Sign-off checklist

| # | Item | Owner decision |
|---|---|---|
| 1 | Review this document and the threat model | Approved |
| 2 | Accept, or require fixes for, the remaining items in section 3 | Approved |
| 3 | Confirm the pilot is closed (no public registration, invited users only) | Approved |
| 4 | Confirm recognition-only (no payments/tokens/crypto) | Approved |
| 5 | Approve enabling worker execution for the pilot | Approved |
| 6 | Approve inviting named contributors | Approved |

Signature: jeff (owner)  Date: 2026-12-04

## 6. Recommendation

All five original blockers are closed. The remaining items are redundancy and
tolerance checks, which are deferred and accepted for a closed pilot. This
document is signed and the pilot gate is clear.

## 7. Post-approval conditions

- Owner account is created manually on the VPS; no self-registration.
- The worker binaries are distributed only to invited contributors. Worker
  downloads are not published publicly.
- The first real worker runs are observed in the admin console and audit log
  before the invite list is widened.
- Any change to job types, limits, or the trust model re-opens this review.
