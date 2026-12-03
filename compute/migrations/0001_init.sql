CREATE TABLE users (
    id              TEXT PRIMARY KEY,
    username        TEXT NOT NULL UNIQUE,
    password_hash   TEXT NOT NULL,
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
    token_hash      TEXT PRIMARY KEY,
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
    public_key      TEXT NOT NULL UNIQUE,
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
    code_hash       TEXT PRIMARY KEY,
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

CREATE VIEW user_compute_stats AS
SELECT
    u.id AS user_id,
    COALESCE(SUM(c.verified_seconds), 0) AS verified_seconds,
    COUNT(c.id) AS contributions
FROM users u
LEFT JOIN contributions c ON c.user_id = u.id
GROUP BY u.id;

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
