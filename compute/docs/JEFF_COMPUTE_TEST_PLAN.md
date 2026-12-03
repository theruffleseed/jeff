# Jeff Compute Network — Test Plan

Version 1.0 (pilot). Tests are required before any contributor is invited.

## 1. Test levels

| Level | Scope | Tooling |
|---|---|---|
| Unit | Pure functions, manifest canonicalization, rank math, limit math | `cargo test`, Rust `#[test]` |
| Integration | Coordinator + SQLite + HTTP | Rust integration tests with a temporary database |
| Protocol | Signed manifests, request signing, replay | Rust tests and fixture manifests |
| Worker | Pairing, limits, sandbox, crash recovery | Rust tests with mocked hardware and local mock coordinator |
| Web | Contributor and admin journeys | Playwright against a local coordinator |
| Security | Abuse cases and boundary tests | Integration + manual review |
| Load | Queue and lease behavior under concurrency | Simulated workers |
| Reproducibility | Same eval input and seed produce the same result | Fixed fixtures + reference outputs |

## 2. Test data

Fixtures in `compute/tests/fixtures/`:

- Tiny model config and safetensors file for eval tests.
- Tiny tokenizer and shard files.
- Benchmark job manifest and expected result shape.
- Eval job manifest with a fixed seed and sample digest.
- Signed manifest fixtures, including invalid signatures and expired timestamps.
- Worker keypairs for test workers.
- Simulated result payloads: valid, out-of-range, wrong hash, duplicate, oversized.

No fixture contains personal data.

## 3. Authentication tests

- Valid login creates a session cookie with the correct attributes.
- Wrong password returns 401 and is rate-limited after the configured threshold.
- Expired session is rejected.
- Logout revokes the session.
- Suspended user cannot log in or use an existing session.
- Admin-only endpoints reject contributors.
- Password reset invalidates existing sessions.
- Session token is not stored in plaintext.

## 4. Application and approval tests

- User can submit one application.
- Duplicate submissions update the existing application, not create a second row.
- Approval updates user status and writes audit.
- Rejection leaves the user unable to pair workers.
- Suspension revokes access and worker polling.
- Approval is transactional: a failure does not leave a half-approved user.

## 5. Worker registration tests

- Valid pairing code registers a worker and binds it to the user.
- Expired code is rejected.
- Used code is rejected.
- Code from another user cannot register a worker for the wrong account.
- Duplicate public key is rejected.
- Worker appears offline until the first heartbeat.
- Revocation blocks all worker requests immediately.
- Hardware inventory is stored and visible to the owner and admin.

## 6. Request signing and replay tests

- Valid signature accepted.
- Missing signature rejected.
- Tampered body rejected.
- Tampered path or method rejected.
- Timestamp outside the 300-second window rejected.
- Reused nonce rejected.
- Nonce from another worker does not block a valid request.
- Revoked worker key rejected.

## 7. Job manifest tests

- Canonical JSON is stable across key order.
- Signature verifies with the correct key and fails with another key.
- Unknown `manifest_version` rejected.
- Unknown `job_type` rejected.
- Expired manifest rejected.
- Requirements above local settings rejected.
- Outputs with disallowed names or extensions rejected.
- Config with unknown fields rejected.
- Manifest hash mismatch rejected.

## 8. Job lifecycle tests

States: QUEUED, ASSIGNED, ACCEPTED, RUNNING, UPLOADING, VERIFYING, COMPLETED, FAILED, EXPIRED, REJECTED, CANCELLED.

Cases:

- Queued job assigned exactly once under concurrent polls.
- Worker accepts and runs; result upload completes.
- Worker rejects; job requeues and attempt is closed.
- Lease expires; job requeues; no contribution.
- Duplicate result upload is idempotent and creates no second contribution.
- Late result after expiry is rejected or recorded as late and audited.
- Admin cancellation stops the job and is acknowledged.
- Illegal transitions (for example COMPLETED -> RUNNING) are rejected.
- Coordinator restart preserves queue and leases.
- Job expiry before assignment moves it to EXPIRED.

## 9. Resource limit tests

- CPU cap is enforced; a job exceeding it is killed.
- RAM cap is enforced; the worker reports a limit failure.
- Disk cap prevents downloads or outputs beyond the cap.
- Wall-clock timeout kills the process tree.
- GPU memory cap is enforced when a GPU is present.
- Manifest limits lower than local settings win.
- Local settings lower than manifest limits win.
- Limit violation produces zero contribution.

## 10. Verification tests

- Valid result passes.
- Wrong artifact hash fails.
- Wrong schema fails.
- Metric outside the allowed range fails.
- Duplicate sample digest mismatch fails.
- Two eval runs with the same seed and dataset agree within tolerance.
- Two eval runs with different hardware agree within tolerance.
- Redundant execution disagreement fails verification.
- A worker cannot set `verification = passed`.
- Central evaluation is required for `train.v1`.

## 11. Contribution accounting tests

- A verified attempt creates exactly one contribution.
- Failed, rejected, expired, and cancelled attempts create none.
- Retry after failure, then success, creates one contribution for the successful attempt only.
- Duplicate result upload creates no second contribution.
- Verified seconds are capped by the manifest wall-clock limit.
- Idle and heartbeat time are not counted.
- Manual admin adjustment requires a reason and writes audit; the original row remains.
- Summing contributions matches the dashboard and leaderboard.

## 12. Rank tests

Thresholds, using exact boundaries:

- 0 verified seconds and 0 contributions: unranked.
- First verified contribution under 10 hours: Seeder.
- 9.99 hours: Seeder.
- 10.00 hours: Computer.
- 99.99 hours: Computer.
- 100.00 hours: Researcher.
- Inactivity does not demote.
- Rank history is append-only.
- Dashboard progress is correct:
  - Seeder 7.5 / 10 hours, 2.5 remaining.
  - Computer 45 / 100 hours, 55 remaining.
  - Researcher shows highest rank and lifetime hours.

## 13. Worker tests

- Pair, register, heartbeat, poll, accept, run, upload.
- Pause stops polling and cancels a running job.
- Resume restarts polling.
- Disconnect cleans up and appears offline.
- Crash mid-job leaves a stale directory that is cleaned on restart.
- Update signature verification rejects a tampered binary.
- Local state file permissions are enforced.
- Worker refuses to start with an insecure key file.
- No file access outside the job directory (path traversal tests).

## 14. Web end-to-end tests

Contributor:

1. Login.
2. See application status.
3. Generate pairing code.
4. View worker online status and hardware.
5. Change resource settings.
6. See rank, verified hours, remaining hours, and progress bar.
7. See contribution history and completed jobs.
8. Appear on the leaderboard.

Admin:

1. Create user.
2. Approve application.
3. View worker hardware.
4. Create and cancel a job.
5. Inspect results and verification.
6. Create and approve a campaign.
7. View audit log.
8. Suspend a user and confirm access loss.

Accessibility: labels, focus order, keyboard operation, contrast, no color-only status, reduced motion.

## 15. Security tests

- Path traversal in artifact names and job IDs.
- Oversized request body and oversized artifact.
- SQL injection attempts in filters and usernames.
- XSS attempts in display names and application messages.
- CSRF: state-changing requests require the session cookie and same-site behavior; verify no cross-site form succeeds.
- Rate-limit bypass attempts.
- Replay and nonce reuse.
- Forged worker signature.
- Revoked worker key.
- Duplicate result and contribution.
- Executor bundle tampering.
- Artifact hash mismatch.
- Secret leakage in logs and error messages.

## 16. Load tests

- 50 simulated workers polling concurrently.
- Queue of 500 jobs; assignment remains exactly-once.
- Lease churn with workers disconnecting.
- Heartbeat storm at 4 per minute per worker.
- SQLite write contention measurement; record `SQLITE_BUSY` rate.
- Long-poll thread usage; record when the accept loop saturates.

Record results in the pilot report. If a threshold is crossed, apply the adoption trigger from the architecture document.

## 17. Reproducibility tests

- Same eval fixture, seed, and sample indices produce the same BPB on the same machine.
- Different thread counts produce results within tolerance.
- PyTorch and Candle parity on the same model and prompt set.
- V1, V2, and V3 evaluated with the same harness.
- Document any nondeterminism instead of hiding it.

## 18. CI gates

Every pull request:

- `cargo fmt --check`
- `cargo clippy -- -D warnings`
- `cargo test`
- Migration test from an empty database
- Web lint/typecheck (if a build step is introduced)
- Playwright smoke test against a temporary coordinator

No merge with failing tests. No worker execution feature merged without a security test.

## 19. Pilot acceptance checklist

- [ ] V3 audit complete; artifacts frozen and hashed.
- [ ] Coordinator deployed under `/compute`; `/` unchanged.
- [ ] 5–10 users created manually; applications approved.
- [ ] Windows and Linux workers paired.
- [ ] Benchmark and eval jobs completed and verified.
- [ ] Redundant execution agreement within tolerance.
- [ ] Contribution totals reconcile with attempts and results.
- [ ] Rank transitions correct at 10 and 100 hours (fixture-driven).
- [ ] Worker crash, network loss, sleep/resume, and duplicate upload tested.
- [ ] Coordinator restart loses no queued job.
- [ ] Audit log complete.
- [ ] Backup and restore tested.
- [ ] Security review signed off.
- [ ] Owner approval before any public expansion or model promotion.
