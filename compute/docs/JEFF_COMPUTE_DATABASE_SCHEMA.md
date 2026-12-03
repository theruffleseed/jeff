# Jeff Compute Network — Database Schema

SQLite 3.45+, WAL mode, foreign keys on. All timestamps are Unix seconds (INTEGER). All IDs are 32-character lowercase hex UUIDs.

## 1. Design rules

- Contributions are derived only from verified attempts.
- A retry, replay, or duplicate upload must not create a second contribution.
- Rank history is append-only; rank never decreases.
- Administrative actions are appended to `audit_logs`; there is no update or delete API.
- Website sessions are stored server-side and are separate from worker keys.
- Soft-delete is preferred over row deletion for users and workers.

## 2. Migration 0001_init.sql

```sql
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE users (
    id              TEXT PRIMARY KEY,
    username        TEXT NOT NULL UNIQUE,
    password_hash   TEXT NOT NULL,              -- Argon2id PHC string
    role            TEXT NOT NULL DEFAULT 'contributor'
                    CHECK (role IN ('contributor', 'admin')),
    status          TEXT NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending', 'approved', 'suspended')),
    created_at      INTEGER NOT NULL,
    approved_at     INTEGER,
    approved_by     TEXT REFERENCES users(id),
    suspended_at    INTEGER,
    suspended_reason TEXT
) STRICT;

CREATE TABLE sessions (
    token_hash      TEXT PRIMARY KEY,           -- SHA-256 of the cookie token
    user_id         TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at      INTEGER NOT NULL,
    expires_at      INTEGER NOT NULL
) STRICT;

CREATE INDEX idx_sessions_user ON sessions(user_id);
CREATE INDEX idx_sessions_expiry ON sessions(expires_at);

CREATE TABLE applications (
    id              TEXT PRIMARY KEY,
    user_id         TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status          TEXT NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending', 'approved', 'rejected')),
    message         TEXT NOT NULL DEFAULT '',
    reviewed_by     TEXT REFERENCES users(id),
    reviewed_at     INTEGER,
    created_at      INTEGER NOT NULL,
    UNIQUE (user_id)
) STRICT;

CREATE TABLE workers (
    id              TEXT PRIMARY KEY,
    user_id         TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    name            TEXT NOT NULL,
    platform        TEXT NOT NULL CHECK (platform IN ('windows', 'linux', 'macos')),
    arch            TEXT NOT NULL,
    public_key      TEXT NOT NULL UNIQUE,       -- base64 Ed25519 public key
    status          TEXT NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending', 'online', 'offline', 'suspended', 'revoked')),
    created_at      INTEGER NOT NULL,
    last_seen_at    INTEGER,
    revoked_at      INTEGER,
    revoked_reason  TEXT
) STRICT;

CREATE INDEX idx_workers_user ON workers(user_id);
CREATE INDEX idx_workers_status ON workers(status);
CREATE INDEX idx_workers_seen ON workers(last_seen_at);

CREATE TABLE worker_hardware (
    worker_id       TEXT PRIMARY KEY REFERENCES workers(id) ON DELETE CASCADE,
    cpu_model       TEXT NOT NULL DEFAULT '',
    cpu_cores       INTEGER NOT NULL DEFAULT 0,
    ram_mb          INTEGER NOT NULL DEFAULT 0,
    gpu_json        TEXT NOT NULL DEFAULT '[]',
    os_version      TEXT NOT NULL DEFAULT '',
    probe_version   TEXT NOT NULL DEFAULT '',
    updated_at      INTEGER NOT NULL
) STRICT;

CREATE TABLE worker_settings (
    worker_id       TEXT PRIMARY KEY REFERENCES workers(id) ON DELETE CASCADE,
    max_cpu_cores   INTEGER NOT NULL DEFAULT 1,
    max_ram_mb      INTEGER NOT NULL DEFAULT 1024,
    max_gpu_mem_mb  INTEGER NOT NULL DEFAULT 0,
    max_disk_mb     INTEGER NOT NULL DEFAULT 2048,
    allowed_types   TEXT NOT NULL DEFAULT '["benchmark.v1"]',
    paused          INTEGER NOT NULL DEFAULT 0 CHECK (paused IN (0, 1)),
    updated_at      INTEGER NOT NULL
) STRICT;

CREATE TABLE pairing_codes (
    code_hash       TEXT PRIMARY KEY,           -- SHA-256 of the code
    user_id         TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    worker_name     TEXT NOT NULL,
    created_at      INTEGER NOT NULL,
    expires_at      INTEGER NOT NULL,
    used_at         INTEGER
) STRICT;

CREATE INDEX idx_pairing_expiry ON pairing_codes(expires_at);

CREATE TABLE artifacts (
    id              TEXT PRIMARY KEY,
    sha256          TEXT NOT NULL UNIQUE,
    size_bytes      INTEGER NOT NULL,
    media_type      TEXT NOT NULL,
    storage_path    TEXT NOT NULL,
    source          TEXT NOT NULL,
    license         TEXT NOT NULL DEFAULT '',
    created_at      INTEGER NOT NULL
) STRICT;

CREATE TABLE campaigns (
    id              TEXT PRIMARY KEY,
    name            TEXT NOT NULL UNIQUE,
    status          TEXT NOT NULL DEFAULT 'draft'
                    CHECK (status IN ('draft', 'active', 'paused', 'closed')),
    template_json   TEXT NOT NULL,
    approved_by     TEXT REFERENCES users(id),
    approved_at     INTEGER,
    created_at      INTEGER NOT NULL
) STRICT;

CREATE TABLE jobs (
    id              TEXT PRIMARY KEY,
    job_type        TEXT NOT NULL,
    campaign_id     TEXT REFERENCES campaigns(id) ON DELETE SET NULL,
    manifest_json   TEXT NOT NULL,
    manifest_hash   TEXT NOT NULL UNIQUE,
    signature       TEXT NOT NULL,
    key_id          TEXT NOT NULL,
    state           TEXT NOT NULL DEFAULT 'QUEUED'
                    CHECK (state IN ('QUEUED', 'ASSIGNED', 'ACCEPTED', 'RUNNING',
                                     'UPLOADING', 'VERIFYING', 'COMPLETED', 'FAILED',
                                     'EXPIRED', 'REJECTED', 'CANCELLED')),
    priority        INTEGER NOT NULL DEFAULT 0,
    expires_at      INTEGER NOT NULL,
    created_at      INTEGER NOT NULL,
    updated_at      INTEGER NOT NULL
) STRICT;

CREATE INDEX idx_jobs_queue ON jobs(state, priority DESC, created_at);
CREATE INDEX idx_jobs_campaign ON jobs(campaign_id);
CREATE INDEX idx_jobs_expiry ON jobs(expires_at);

CREATE TABLE job_attempts (
    id              TEXT PRIMARY KEY,
    job_id          TEXT NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
    worker_id       TEXT NOT NULL REFERENCES workers(id) ON DELETE RESTRICT,
    attempt_no      INTEGER NOT NULL,
    lease_id        TEXT NOT NULL UNIQUE,
    state           TEXT NOT NULL DEFAULT 'ASSIGNED'
                    CHECK (state IN ('ASSIGNED', 'ACCEPTED', 'RUNNING', 'UPLOADING',
                                     'VERIFYING', 'COMPLETED', 'FAILED', 'REJECTED',
                                     'EXPIRED', 'CANCELLED')),
    assigned_at     INTEGER NOT NULL,
    accepted_at     INTEGER,
    started_at      INTEGER,
    finished_at     INTEGER,
    lease_expires_at INTEGER NOT NULL,
    progress_json   TEXT,
    progress_at     INTEGER,
    reject_reason   TEXT,
    UNIQUE (job_id, worker_id, attempt_no)
) STRICT;

CREATE INDEX idx_attempts_job ON job_attempts(job_id);
CREATE INDEX idx_attempts_worker ON job_attempts(worker_id);
CREATE INDEX idx_attempts_lease ON job_attempts(state, lease_expires_at);

CREATE TABLE job_results (
    id              TEXT PRIMARY KEY,
    attempt_id      TEXT NOT NULL UNIQUE REFERENCES job_attempts(id) ON DELETE CASCADE,
    job_id          TEXT NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
    worker_id       TEXT NOT NULL REFERENCES workers(id) ON DELETE RESTRICT,
    result_hash     TEXT NOT NULL,
    metrics_json    TEXT NOT NULL DEFAULT '{}',
    artifact_id     TEXT REFERENCES artifacts(id),
    verification    TEXT NOT NULL DEFAULT 'pending'
                    CHECK (verification IN ('pending', 'passed', 'failed')),
    verified_at     INTEGER,
    created_at      INTEGER NOT NULL,
    UNIQUE (job_id, worker_id, result_hash)
) STRICT;

CREATE INDEX idx_results_job ON job_results(job_id);
CREATE INDEX idx_results_verification ON job_results(verification);

CREATE TABLE contributions (
    id              TEXT PRIMARY KEY,
    attempt_id      TEXT NOT NULL UNIQUE REFERENCES job_attempts(id) ON DELETE RESTRICT,
    job_id          TEXT NOT NULL REFERENCES jobs(id) ON DELETE RESTRICT,
    worker_id       TEXT NOT NULL REFERENCES workers(id) ON DELETE RESTRICT,
    user_id         TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    verified_seconds INTEGER NOT NULL CHECK (verified_seconds >= 0),
    method          TEXT NOT NULL DEFAULT 'single'
                    CHECK (method IN ('single', 'redundant', 'reference')),
    created_at      INTEGER NOT NULL
) STRICT;

CREATE INDEX idx_contributions_user ON contributions(user_id);
CREATE INDEX idx_contributions_worker ON contributions(worker_id);
CREATE INDEX idx_contributions_created ON contributions(created_at);

CREATE TABLE badges (
    id              TEXT PRIMARY KEY,
    user_id         TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    rank            TEXT NOT NULL CHECK (rank IN ('Seeder', 'Computer', 'Researcher')),
    awarded_at      INTEGER NOT NULL,
    source_contribution_id TEXT REFERENCES contributions(id),
    UNIQUE (user_id, rank)
) STRICT;

CREATE TABLE audit_logs (
    id              TEXT PRIMARY KEY,
    actor_id        TEXT REFERENCES users(id),
    action          TEXT NOT NULL,
    target_type     TEXT NOT NULL,
    target_id       TEXT,
    metadata_json   TEXT NOT NULL DEFAULT '{}',
    ip              TEXT,
    created_at      INTEGER NOT NULL
) STRICT;

CREATE INDEX idx_audit_created ON audit_logs(created_at);
CREATE INDEX idx_audit_actor ON audit_logs(actor_id);
CREATE INDEX idx_audit_target ON audit_logs(target_type, target_id);

CREATE TABLE worker_nonces (
    worker_id       TEXT NOT NULL REFERENCES workers(id) ON DELETE CASCADE,
    nonce           TEXT NOT NULL,
    seen_at         INTEGER NOT NULL,
    PRIMARY KEY (worker_id, nonce)
) STRICT;

CREATE INDEX idx_nonces_seen ON worker_nonces(seen_at);

-- Append-only guarantees. Corrections are new rows, never edits.
CREATE TRIGGER audit_logs_no_update
BEFORE UPDATE ON audit_logs
BEGIN
    SELECT RAISE(ABORT, 'audit_logs is append-only');
END;

CREATE TRIGGER audit_logs_no_delete
BEFORE DELETE ON audit_logs
BEGIN
    SELECT RAISE(ABORT, 'audit_logs is append-only');
END;

CREATE TRIGGER contributions_no_update
BEFORE UPDATE ON contributions
BEGIN
    SELECT RAISE(ABORT, 'contributions are immutable; add a corrective row');
END;

CREATE TRIGGER contributions_no_delete
BEFORE DELETE ON contributions
BEGIN
    SELECT RAISE(ABORT, 'contributions are immutable');
END;

CREATE TRIGGER badges_no_delete
BEFORE DELETE ON badges
BEGIN
    SELECT RAISE(ABORT, 'rank history is append-only');
END;
```

## 3. Derived statistics

```sql
CREATE VIEW user_compute_stats AS
SELECT
    u.id AS user_id,
    COALESCE(SUM(c.verified_seconds), 0) AS verified_seconds,
    COUNT(c.id) AS contributions
FROM users u
LEFT JOIN contributions c ON c.user_id = u.id
GROUP BY u.id;
```

Rank is computed in one Rust function and reused by the API, dashboard, and leaderboard:

```text
if verified_seconds >= 360000 -> Researcher
else if verified_seconds >= 36000 -> Computer
else if contributions >= 1 -> Seeder
else -> Unranked
```

## 4. Transaction boundaries

The following operations must be one transaction:

1. **Approve application**: update `applications`, update `users.status`, insert `audit_logs`.
2. **Assign job**: select a queued job, insert `job_attempts`, update `jobs.state`, insert `audit_logs`. Use `BEGIN IMMEDIATE`.
3. **Accept job**: update attempt state and lease, insert audit.
4. **Submit result**: insert `job_results`, update attempt state, update job state, insert audit. Reject duplicate `(job_id, worker_id, result_hash)`.
5. **Verify result**: update `job_results.verification`, update attempt/job state, insert `contributions`, update `badges`, insert audit.
6. **Revoke worker**: update `workers.status`, invalidate sessions owned by the worker, insert audit.

## 5. Queue selection

```sql
BEGIN IMMEDIATE;
SELECT id FROM jobs
WHERE state = 'QUEUED' AND expires_at > :now
ORDER BY priority DESC, created_at ASC
LIMIT 1;
-- then insert the attempt and update the job
COMMIT;
```

If no job is available, the poll request returns `204` after a short wait or immediately, depending on the long-poll setting.

## 6. Lease expiry

A background task runs every 30 seconds:

```sql
UPDATE job_attempts
SET state = 'EXPIRED', finished_at = :now
WHERE state IN ('ASSIGNED', 'ACCEPTED', 'RUNNING')
  AND lease_expires_at < :now;

UPDATE jobs
SET state = 'QUEUED', updated_at = :now
WHERE id IN (
  SELECT job_id FROM job_attempts
  WHERE state = 'EXPIRED' AND job_id IN (
    SELECT id FROM jobs WHERE state IN ('ASSIGNED', 'ACCEPTED', 'RUNNING')
  )
)
AND expires_at > :now;
```

Each transition appends an audit entry.

## 7. Idempotency

- Website POSTs accept an `Idempotency-Key` header; the coordinator stores the key and response hash for 24 hours in a small table or in-memory map. For MVP, the critical paths are job result upload and contribution creation, which are already protected by unique constraints.
- Worker result uploads are idempotent by `(job_id, worker_id, result_hash)`.
- Contribution insertion is idempotent by `attempt_id`.

## 8. Retention and backup

- `audit_logs`: retain for the life of the pilot; export monthly.
- `sessions`: delete expired rows daily.
- `worker_nonces`: delete rows older than 10 minutes.
- `jobs` and `attempts`: retain; mark terminal states.
- Backups: `sqlite3 compute.db "VACUUM INTO 'backup-YYYYMMDD.db'"` nightly, plus a copy of the artifact manifest.
- Restore test before the pilot: restore the backup into a scratch database and run the health check.

## 9. Migration policy

- Migrations are numbered SQL files in `compute/migrations/`.
- The coordinator applies them at startup inside a transaction and records the version in `PRAGMA user_version`.
- No migration modifies V3 model artifacts.
- A migration that changes contribution semantics requires a written audit note and owner approval.
