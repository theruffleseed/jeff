//! SQLite access and migrations.
//!
//! The pilot uses one connection behind a mutex. Writes are short and
//! serialized, which is sufficient for the 5–10 worker phase.

use std::fs;
use std::path::Path;
use std::sync::Mutex;
use std::time::Duration;

use anyhow::{Context, Result};
use jeff_compute_protocol::{Manifest, COMPUTER_SECONDS, RESEARCHER_SECONDS};
use rusqlite::{params, Connection, OptionalExtension, TransactionBehavior};
use serde::Serialize;

use crate::auth;

const MIGRATIONS: &[&str] = &[
    include_str!("../../../migrations/0001_init.sql"),
    include_str!("../../../migrations/0002_password_change.sql"),
];

pub struct Db {
    conn: Mutex<Connection>,
}

#[derive(Debug, Clone, Serialize)]
pub struct UserRow {
    pub id: String,
    pub username: String,
    pub role: String,
    pub status: String,
    pub created_at: i64,
}

#[derive(Debug, Clone, Serialize)]
pub struct UserAuth {
    pub id: String,
    pub username: String,
    pub password_hash: String,
    pub role: String,
    pub status: String,
    pub must_change_password: bool,
}

#[derive(Debug, Clone, Serialize)]
pub struct SessionUser {
    pub id: String,
    pub username: String,
    pub role: String,
    pub status: String,
    pub must_change_password: bool,
}

#[derive(Debug, Clone, Serialize)]
pub struct ApplicationRow {
    pub id: String,
    pub user_id: String,
    pub username: String,
    pub status: String,
    pub message: String,
    pub created_at: i64,
    pub reviewed_at: Option<i64>,
}

#[derive(Debug, Clone, Serialize)]
pub struct WorkerRow {
    pub id: String,
    pub user_id: String,
    pub username: String,
    pub name: String,
    pub platform: String,
    pub arch: String,
    pub status: String,
    pub last_seen_at: Option<i64>,
    pub created_at: i64,
}

#[derive(Debug, Clone)]
pub struct WorkerIdentity {
    pub id: String,
    pub user_id: String,
    pub name: String,
    pub platform: String,
    pub public_key: String,
    pub status: String,
}

#[derive(Debug, Clone)]
pub struct HardwareInput {
    pub cpu_model: String,
    pub cpu_cores: i64,
    pub ram_mb: i64,
    pub gpu_json: String,
    pub os_version: String,
    pub probe_version: String,
}

#[derive(Debug, Clone, Serialize)]
pub struct AssignedJob {
    pub job_id: String,
    pub attempt_id: String,
    pub lease_id: String,
    pub manifest_json: String,
}

#[derive(Debug, Clone, Serialize)]
pub struct ContributionRow {
    pub job_type: String,
    pub verified_seconds: i64,
    pub created_at: i64,
}

#[derive(Debug, Clone, Serialize)]
pub struct DashboardStats {
    pub verified_seconds: i64,
    pub contributions: i64,
    pub workers_online: i64,
    pub workers_total: i64,
    pub recent: Vec<ContributionRow>,
}

#[derive(Debug, Clone, Serialize)]
pub struct LeaderRow {
    pub username: String,
    pub verified_seconds: i64,
    pub contributions: i64,
}

#[derive(Debug, Clone, Serialize)]
pub struct JobRow {
    pub id: String,
    pub job_type: String,
    pub state: String,
    pub priority: i64,
    pub created_at: i64,
    pub expires_at: i64,
}

#[derive(Debug, Clone, Serialize)]
pub struct AuditRow {
    pub id: String,
    pub actor: Option<String>,
    pub action: String,
    pub target_type: String,
    pub target_id: Option<String>,
    pub metadata_json: String,
    pub created_at: i64,
}

impl Db {
    pub fn open(path: impl AsRef<Path>) -> Result<Self> {
        let path = path.as_ref();
        if let Some(parent) = path.parent() {
            fs::create_dir_all(parent)
                .with_context(|| format!("creating database directory {}", parent.display()))?;
        }
        let conn = Connection::open(path)
            .with_context(|| format!("opening database {}", path.display()))?;
        conn.pragma_update(None, "journal_mode", "WAL")?;
        conn.pragma_update(None, "foreign_keys", "ON")?;
        conn.busy_timeout(Duration::from_secs(5))?;
        Self::migrate(&conn)?;
        Ok(Self {
            conn: Mutex::new(conn),
        })
    }

    fn migrate(conn: &Connection) -> Result<()> {
        let current: i64 = conn.query_row("PRAGMA user_version", [], |row| row.get(0))?;
        for (index, sql) in MIGRATIONS.iter().enumerate() {
            let target = (index + 1) as i64;
            if current < target {
                let tx = conn.unchecked_transaction()?;
                tx.execute_batch(sql)
                    .with_context(|| format!("applying migration {target}"))?;
                tx.execute_batch(&format!("PRAGMA user_version = {target};"))?;
                tx.commit()?;
            }
        }
        Ok(())
    }

    pub fn backup(&self, path: &Path) -> Result<()> {
        if let Some(parent) = path.parent() {
            fs::create_dir_all(parent)?;
        }
        let escaped = path.to_string_lossy().replace('\'', "''");
        let conn = self.conn.lock().expect("database mutex poisoned");
        conn.execute_batch(&format!("VACUUM INTO '{escaped}';"))?;
        Ok(())
    }

    pub fn ping(&self) -> Result<()> {
        let conn = self.conn.lock().expect("database mutex poisoned");
        conn.query_row("SELECT 1", [], |_| Ok(()))?;
        Ok(())
    }

    pub fn create_user(
        &self,
        username: &str,
        password: &str,
        role: &str,
        status: &str,
    ) -> Result<String> {
        self.create_user_full(username, password, role, status, false)
    }

    pub fn create_user_full(
        &self,
        username: &str,
        password: &str,
        role: &str,
        status: &str,
        must_change_password: bool,
    ) -> Result<String> {
        let id = auth::new_id();
        let hash = auth::hash_password(password)?;
        let conn = self.conn.lock().expect("database mutex poisoned");
        conn.execute(
            "INSERT INTO users
                (id, username, password_hash, role, status, created_at, approved_at, must_change_password)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)",
            params![
                id,
                username,
                hash,
                role,
                status,
                auth::now(),
                if status == "approved" {
                    Some(auth::now())
                } else {
                    None
                },
                must_change_password as i64,
            ],
        )
        .with_context(|| format!("creating user {username}"))?;
        Ok(id)
    }

    pub fn set_password(
        &self,
        user_id: &str,
        password: &str,
        must_change_password: bool,
    ) -> Result<()> {
        let hash = auth::hash_password(password)?;
        let conn = self.conn.lock().expect("database mutex poisoned");
        let changed = conn.execute(
            "UPDATE users SET password_hash = ?1, must_change_password = ?2 WHERE id = ?3",
            params![hash, must_change_password as i64, user_id],
        )?;
        if changed == 0 {
            anyhow::bail!("user not found: {user_id}");
        }
        Ok(())
    }

    pub fn delete_sessions_for_user(&self, user_id: &str) -> Result<()> {
        let conn = self.conn.lock().expect("database mutex poisoned");
        conn.execute("DELETE FROM sessions WHERE user_id = ?1", [user_id])?;
        Ok(())
    }

    pub fn approve_user(&self, username: &str) -> Result<()> {
        let conn = self.conn.lock().expect("database mutex poisoned");
        let changed = conn.execute(
            "UPDATE users
             SET status = 'approved', approved_at = COALESCE(approved_at, ?1)
             WHERE username = ?2",
            params![auth::now(), username],
        )?;
        if changed == 0 {
            anyhow::bail!("user not found: {username}");
        }
        Ok(())
    }

    pub fn list_users(&self) -> Result<Vec<UserRow>> {
        let conn = self.conn.lock().expect("database mutex poisoned");
        let mut statement = conn.prepare(
            "SELECT id, username, role, status, created_at
             FROM users ORDER BY created_at, username",
        )?;
        let rows = statement.query_map([], |row| {
            Ok(UserRow {
                id: row.get(0)?,
                username: row.get(1)?,
                role: row.get(2)?,
                status: row.get(3)?,
                created_at: row.get(4)?,
            })
        })?;
        let mut users = Vec::new();
        for row in rows {
            users.push(row?);
        }
        Ok(users)
    }

    pub fn count_users(&self) -> Result<i64> {
        let conn = self.conn.lock().expect("database mutex poisoned");
        Ok(conn.query_row("SELECT COUNT(*) FROM users", [], |row| row.get(0))?)
    }

    pub fn find_user_auth(&self, username: &str) -> Result<Option<UserAuth>> {
        let conn = self.conn.lock().expect("database mutex poisoned");
        conn.query_row(
            "SELECT id, username, password_hash, role, status, must_change_password
             FROM users WHERE username = ?1",
            [username],
            |row| {
                Ok(UserAuth {
                    id: row.get(0)?,
                    username: row.get(1)?,
                    password_hash: row.get(2)?,
                    role: row.get(3)?,
                    status: row.get(4)?,
                    must_change_password: row.get::<_, i64>(5)? != 0,
                })
            },
        )
        .optional()
        .map_err(Into::into)
    }

    pub fn create_session(
        &self,
        user_id: &str,
        token_hash: &str,
        created_at: i64,
        expires_at: i64,
    ) -> Result<()> {
        let conn = self.conn.lock().expect("database mutex poisoned");
        conn.execute(
            "INSERT INTO sessions (token_hash, user_id, created_at, expires_at)
             VALUES (?1, ?2, ?3, ?4)",
            params![token_hash, user_id, created_at, expires_at],
        )?;
        Ok(())
    }

    pub fn session_user(&self, token_hash: &str, now: i64) -> Result<Option<SessionUser>> {
        let conn = self.conn.lock().expect("database mutex poisoned");
        conn.query_row(
            "SELECT u.id, u.username, u.role, u.status, u.must_change_password
             FROM sessions s JOIN users u ON u.id = s.user_id
             WHERE s.token_hash = ?1 AND s.expires_at > ?2
               AND u.status IN ('pending', 'approved')",
            params![token_hash, now],
            |row| {
                Ok(SessionUser {
                    id: row.get(0)?,
                    username: row.get(1)?,
                    role: row.get(2)?,
                    status: row.get(3)?,
                    must_change_password: row.get::<_, i64>(4)? != 0,
                })
            },
        )
        .optional()
        .map_err(Into::into)
    }

    pub fn delete_session(&self, token_hash: &str) -> Result<()> {
        let conn = self.conn.lock().expect("database mutex poisoned");
        conn.execute("DELETE FROM sessions WHERE token_hash = ?1", [token_hash])?;
        Ok(())
    }

    pub fn cleanup(&self, now: i64) -> Result<()> {
        let conn = self.conn.lock().expect("database mutex poisoned");
        conn.execute("DELETE FROM sessions WHERE expires_at <= ?1", [now])?;
        conn.execute("DELETE FROM worker_nonces WHERE seen_at < ?1", [now - 600])?;
        conn.execute(
            "DELETE FROM pairing_codes WHERE expires_at < ?1",
            [now - 86_400],
        )?;
        Ok(())
    }

    pub fn get_application(&self, user_id: &str) -> Result<Option<ApplicationRow>> {
        let conn = self.conn.lock().expect("database mutex poisoned");
        conn.query_row(
            "SELECT a.id, a.user_id, u.username, a.status, a.message, a.created_at, a.reviewed_at
             FROM applications a JOIN users u ON u.id = a.user_id
             WHERE a.user_id = ?1",
            [user_id],
            |row| {
                Ok(ApplicationRow {
                    id: row.get(0)?,
                    user_id: row.get(1)?,
                    username: row.get(2)?,
                    status: row.get(3)?,
                    message: row.get(4)?,
                    created_at: row.get(5)?,
                    reviewed_at: row.get(6)?,
                })
            },
        )
        .optional()
        .map_err(Into::into)
    }

    pub fn upsert_application(
        &self,
        user_id: &str,
        message: &str,
        now: i64,
    ) -> Result<ApplicationRow> {
        let mut conn = self.conn.lock().expect("database mutex poisoned");
        let tx = conn.transaction()?;
        let existing: Option<String> = tx
            .query_row(
                "SELECT id FROM applications WHERE user_id = ?1",
                [user_id],
                |row| row.get(0),
            )
            .optional()?;
        if let Some(id) = existing {
            tx.execute(
                "UPDATE applications
                 SET message = ?1, status = 'pending', reviewed_by = NULL, reviewed_at = NULL
                 WHERE id = ?2",
                params![message, id],
            )?;
        } else {
            tx.execute(
                "INSERT INTO applications (id, user_id, status, message, created_at)
                 VALUES (?1, ?2, 'pending', ?3, ?4)",
                params![auth::new_id(), user_id, message, now],
            )?;
        }
        tx.commit()?;
        drop(conn);
        self.get_application(user_id)?
            .context("application missing after upsert")
    }

    pub fn list_applications(&self) -> Result<Vec<ApplicationRow>> {
        let conn = self.conn.lock().expect("database mutex poisoned");
        let mut statement = conn.prepare(
            "SELECT a.id, a.user_id, u.username, a.status, a.message, a.created_at, a.reviewed_at
             FROM applications a JOIN users u ON u.id = a.user_id
             ORDER BY a.created_at ASC",
        )?;
        let rows = statement.query_map([], |row| {
            Ok(ApplicationRow {
                id: row.get(0)?,
                user_id: row.get(1)?,
                username: row.get(2)?,
                status: row.get(3)?,
                message: row.get(4)?,
                created_at: row.get(5)?,
                reviewed_at: row.get(6)?,
            })
        })?;
        let mut apps = Vec::new();
        for row in rows {
            apps.push(row?);
        }
        Ok(apps)
    }

    pub fn review_application(
        &self,
        application_id: &str,
        status: &str,
        reviewer_id: &str,
        now: i64,
    ) -> Result<()> {
        let mut conn = self.conn.lock().expect("database mutex poisoned");
        let tx = conn.transaction()?;
        let user_id: String = tx
            .query_row(
                "SELECT user_id FROM applications WHERE id = ?1",
                [application_id],
                |row| row.get(0),
            )
            .optional()?
            .context("application not found")?;

        tx.execute(
            "UPDATE applications SET status = ?1, reviewed_by = ?2, reviewed_at = ?3
             WHERE id = ?4",
            params![status, reviewer_id, now, application_id],
        )?;

        if status == "approved" {
            tx.execute(
                "UPDATE users SET status = 'approved', approved_at = COALESCE(approved_at, ?1),
                 approved_by = ?2 WHERE id = ?3",
                params![now, reviewer_id, user_id],
            )?;
        }
        tx.commit()?;
        Ok(())
    }

    pub fn create_pairing_code(
        &self,
        user_id: &str,
        worker_name: &str,
        code_hash: &str,
        now: i64,
        expires_at: i64,
    ) -> Result<()> {
        let conn = self.conn.lock().expect("database mutex poisoned");
        conn.execute(
            "INSERT INTO pairing_codes (code_hash, user_id, worker_name, created_at, expires_at)
             VALUES (?1, ?2, ?3, ?4, ?5)",
            params![code_hash, user_id, worker_name, now, expires_at],
        )?;
        Ok(())
    }

    pub fn consume_pairing_code(
        &self,
        code_hash: &str,
        now: i64,
    ) -> Result<Option<(String, String)>> {
        let mut conn = self.conn.lock().expect("database mutex poisoned");
        let tx = conn.transaction()?;
        let row: Option<(String, String)> = tx
            .query_row(
                "SELECT user_id, worker_name FROM pairing_codes
                 WHERE code_hash = ?1 AND used_at IS NULL AND expires_at > ?2",
                params![code_hash, now],
                |row| Ok((row.get(0)?, row.get(1)?)),
            )
            .optional()?;
        if let Some((user_id, worker_name)) = row {
            tx.execute(
                "UPDATE pairing_codes SET used_at = ?1 WHERE code_hash = ?2",
                params![now, code_hash],
            )?;
            tx.commit()?;
            Ok(Some((user_id, worker_name)))
        } else {
            tx.commit()?;
            Ok(None)
        }
    }

    #[allow(clippy::too_many_arguments)]
    pub fn create_worker(
        &self,
        user_id: &str,
        name: &str,
        platform: &str,
        arch: &str,
        public_key: &str,
        hardware: &HardwareInput,
        now: i64,
    ) -> Result<String> {
        let id = auth::new_id();
        let mut conn = self.conn.lock().expect("database mutex poisoned");
        let tx = conn.transaction()?;
        tx.execute(
            "INSERT INTO workers (id, user_id, name, platform, arch, public_key, status, created_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, 'offline', ?7)",
            params![id, user_id, name, platform, arch, public_key, now],
        )?;
        tx.execute(
            "INSERT INTO worker_hardware
             (worker_id, cpu_model, cpu_cores, ram_mb, gpu_json, os_version, probe_version, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)",
            params![
                id,
                &hardware.cpu_model,
                hardware.cpu_cores,
                hardware.ram_mb,
                &hardware.gpu_json,
                &hardware.os_version,
                &hardware.probe_version,
                now
            ],
        )?;
        tx.execute(
            "INSERT INTO worker_settings (worker_id, updated_at) VALUES (?1, ?2)",
            params![id, now],
        )?;
        tx.commit()?;
        Ok(id)
    }

    pub fn list_workers(&self, user_id: Option<&str>) -> Result<Vec<WorkerRow>> {
        let conn = self.conn.lock().expect("database mutex poisoned");
        let map_row = |row: &rusqlite::Row<'_>| {
            Ok(WorkerRow {
                id: row.get(0)?,
                user_id: row.get(1)?,
                username: row.get(2)?,
                name: row.get(3)?,
                platform: row.get(4)?,
                arch: row.get(5)?,
                status: row.get(6)?,
                last_seen_at: row.get(7)?,
                created_at: row.get(8)?,
            })
        };
        let sql_base = "SELECT w.id, w.user_id, u.username, w.name, w.platform, w.arch,
                               w.status, w.last_seen_at, w.created_at
                        FROM workers w JOIN users u ON u.id = w.user_id";
        let mut workers = Vec::new();
        if let Some(user_id) = user_id {
            let mut statement = conn.prepare(&format!(
                "{sql_base} WHERE w.user_id = ?1 ORDER BY w.created_at"
            ))?;
            for row in statement.query_map([user_id], map_row)? {
                workers.push(row?);
            }
        } else {
            let mut statement = conn.prepare(&format!("{sql_base} ORDER BY w.created_at"))?;
            for row in statement.query_map([], map_row)? {
                workers.push(row?);
            }
        }
        Ok(workers)
    }

    pub fn worker_identity(&self, worker_id: &str) -> Result<Option<WorkerIdentity>> {
        let conn = self.conn.lock().expect("database mutex poisoned");
        conn.query_row(
            "SELECT id, user_id, name, platform, public_key, status
             FROM workers WHERE id = ?1",
            [worker_id],
            |row| {
                Ok(WorkerIdentity {
                    id: row.get(0)?,
                    user_id: row.get(1)?,
                    name: row.get(2)?,
                    platform: row.get(3)?,
                    public_key: row.get(4)?,
                    status: row.get(5)?,
                })
            },
        )
        .optional()
        .map_err(Into::into)
    }

    pub fn set_worker_online(&self, worker_id: &str, now: i64) -> Result<()> {
        let conn = self.conn.lock().expect("database mutex poisoned");
        conn.execute(
            "UPDATE workers SET status = 'online', last_seen_at = ?1
             WHERE id = ?2 AND status IN ('offline', 'online')",
            params![now, worker_id],
        )?;
        Ok(())
    }

    pub fn worker_nonce_seen(&self, worker_id: &str, nonce: &str, now: i64) -> Result<bool> {
        let conn = self.conn.lock().expect("database mutex poisoned");
        conn.execute("DELETE FROM worker_nonces WHERE seen_at < ?1", [now - 600])?;
        let changed = conn.execute(
            "INSERT OR IGNORE INTO worker_nonces (worker_id, nonce, seen_at) VALUES (?1, ?2, ?3)",
            params![worker_id, nonce, now],
        )?;
        Ok(changed == 1)
    }

    pub fn approve_user_by_id(&self, user_id: &str, now: i64) -> Result<()> {
        let conn = self.conn.lock().expect("database mutex poisoned");
        let changed = conn.execute(
            "UPDATE users SET status = 'approved', approved_at = COALESCE(approved_at, ?1)
             WHERE id = ?2",
            params![now, user_id],
        )?;
        if changed == 0 {
            anyhow::bail!("user not found");
        }
        Ok(())
    }

    pub fn suspend_user_by_id(&self, user_id: &str, now: i64) -> Result<()> {
        let conn = self.conn.lock().expect("database mutex poisoned");
        let changed = conn.execute(
            "UPDATE users SET status = 'suspended', suspended_at = ?1 WHERE id = ?2",
            params![now, user_id],
        )?;
        if changed == 0 {
            anyhow::bail!("user not found");
        }
        Ok(())
    }

    pub fn worker_owner(&self, worker_id: &str) -> Result<Option<String>> {
        let conn = self.conn.lock().expect("database mutex poisoned");
        conn.query_row(
            "SELECT user_id FROM workers WHERE id = ?1",
            [worker_id],
            |row| row.get(0),
        )
        .optional()
        .map_err(Into::into)
    }

    pub fn revoke_worker(&self, worker_id: &str, now: i64) -> Result<()> {
        let conn = self.conn.lock().expect("database mutex poisoned");
        let changed = conn.execute(
            "UPDATE workers SET status = 'revoked', revoked_at = ?1, revoked_reason = 'admin'
             WHERE id = ?2",
            params![now, worker_id],
        )?;
        if changed == 0 {
            anyhow::bail!("worker not found");
        }
        Ok(())
    }

    #[allow(clippy::too_many_arguments)]
    pub fn create_job(
        &self,
        job_id: &str,
        manifest_json: &str,
        manifest_hash: &str,
        signature: &str,
        key_id: &str,
        job_type: &str,
        campaign_id: Option<&str>,
        expires_at: i64,
        now: i64,
    ) -> Result<()> {
        let conn = self.conn.lock().expect("database mutex poisoned");
        conn.execute(
            "INSERT INTO jobs (id, job_type, campaign_id, manifest_json, manifest_hash, signature,
                               key_id, state, priority, expires_at, created_at, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, 'QUEUED', 0, ?8, ?9, ?9)",
            params![
                job_id,
                job_type,
                campaign_id,
                manifest_json,
                manifest_hash,
                signature,
                key_id,
                expires_at,
                now
            ],
        )?;
        Ok(())
    }

    pub fn list_jobs(&self) -> Result<Vec<JobRow>> {
        let conn = self.conn.lock().expect("database mutex poisoned");
        let mut statement = conn.prepare(
            "SELECT id, job_type, state, priority, created_at, expires_at
             FROM jobs ORDER BY created_at DESC",
        )?;
        let rows = statement.query_map([], |row| {
            Ok(JobRow {
                id: row.get(0)?,
                job_type: row.get(1)?,
                state: row.get(2)?,
                priority: row.get(3)?,
                created_at: row.get(4)?,
                expires_at: row.get(5)?,
            })
        })?;
        let mut jobs = Vec::new();
        for row in rows {
            jobs.push(row?);
        }
        Ok(jobs)
    }

    pub fn job_manifest(&self, job_id: &str) -> Result<Option<String>> {
        let conn = self.conn.lock().expect("database mutex poisoned");
        conn.query_row(
            "SELECT manifest_json FROM jobs WHERE id = ?1",
            [job_id],
            |row| row.get(0),
        )
        .optional()
        .map_err(Into::into)
    }

    pub fn assign_job(
        &self,
        worker_id: &str,
        capabilities: &[String],
        now: i64,
        lease_seconds: i64,
    ) -> Result<Option<AssignedJob>> {
        let mut conn = self.conn.lock().expect("database mutex poisoned");
        let tx = conn.transaction_with_behavior(TransactionBehavior::Immediate)?;

        let candidates: Vec<(String, String, String)> = {
            let mut statement = tx.prepare(
                "SELECT id, job_type, manifest_json FROM jobs
                 WHERE state = 'QUEUED' AND expires_at > ?1
                 ORDER BY priority DESC, created_at ASC LIMIT 100",
            )?;
            let rows =
                statement.query_map([now], |row| Ok((row.get(0)?, row.get(1)?, row.get(2)?)))?;
            let mut out = Vec::new();
            for row in rows {
                out.push(row?);
            }
            out
        };

        let chosen = candidates
            .into_iter()
            .find(|(_, job_type, _)| capabilities.iter().any(|cap| cap == job_type));

        let Some((job_id, _job_type, manifest_json)) = chosen else {
            tx.commit()?;
            return Ok(None);
        };

        let attempt_no: i64 = tx.query_row(
            "SELECT COUNT(*) + 1 FROM job_attempts WHERE job_id = ?1",
            [&job_id],
            |row| row.get(0),
        )?;
        let attempt_id = auth::new_id();
        let lease_id = auth::new_id();
        tx.execute(
            "INSERT INTO job_attempts
             (id, job_id, worker_id, attempt_no, lease_id, state, assigned_at, lease_expires_at)
             VALUES (?1, ?2, ?3, ?4, ?5, 'ASSIGNED', ?6, ?7)",
            params![
                attempt_id,
                job_id,
                worker_id,
                attempt_no,
                lease_id,
                now,
                now + lease_seconds
            ],
        )?;
        let changed = tx.execute(
            "UPDATE jobs SET state = 'ASSIGNED', updated_at = ?1
             WHERE id = ?2 AND state = 'QUEUED'",
            params![now, job_id],
        )?;
        if changed != 1 {
            tx.rollback()?;
            return Ok(None);
        }
        tx.commit()?;
        Ok(Some(AssignedJob {
            job_id,
            attempt_id,
            lease_id,
            manifest_json,
        }))
    }

    pub fn accept_job(
        &self,
        job_id: &str,
        attempt_id: &str,
        worker_id: &str,
        lease_seconds: i64,
        now: i64,
    ) -> Result<()> {
        let mut conn = self.conn.lock().expect("database mutex poisoned");
        let tx = conn.transaction()?;
        let changed = tx.execute(
            "UPDATE job_attempts
             SET state = 'ACCEPTED', accepted_at = ?1, lease_expires_at = ?2
             WHERE id = ?3 AND job_id = ?4 AND worker_id = ?5 AND state = 'ASSIGNED'",
            params![now, now + lease_seconds, attempt_id, job_id, worker_id],
        )?;
        if changed != 1 {
            anyhow::bail!("attempt is not assigned to this worker");
        }
        tx.execute(
            "UPDATE jobs SET state = 'ACCEPTED', updated_at = ?1
             WHERE id = ?2 AND state = 'ASSIGNED'",
            params![now, job_id],
        )?;
        tx.commit()?;
        Ok(())
    }

    pub fn reject_job(
        &self,
        job_id: &str,
        attempt_id: &str,
        worker_id: &str,
        reason: &str,
        now: i64,
    ) -> Result<()> {
        let mut conn = self.conn.lock().expect("database mutex poisoned");
        let tx = conn.transaction()?;
        let changed = tx.execute(
            "UPDATE job_attempts SET state = 'REJECTED', finished_at = ?1, reject_reason = ?2
             WHERE id = ?3 AND job_id = ?4 AND worker_id = ?5
             AND state IN ('ASSIGNED', 'ACCEPTED', 'RUNNING')",
            params![now, reason, attempt_id, job_id, worker_id],
        )?;
        if changed != 1 {
            anyhow::bail!("attempt cannot be rejected");
        }
        tx.execute(
            "UPDATE jobs SET state = 'QUEUED', updated_at = ?1
             WHERE id = ?2 AND state IN ('ASSIGNED', 'ACCEPTED', 'RUNNING')",
            params![now, job_id],
        )?;
        tx.commit()?;
        Ok(())
    }

    pub fn progress_job(
        &self,
        job_id: &str,
        attempt_id: &str,
        worker_id: &str,
        progress_json: &str,
        lease_seconds: i64,
        now: i64,
    ) -> Result<()> {
        let mut conn = self.conn.lock().expect("database mutex poisoned");
        let tx = conn.transaction()?;
        let changed = tx.execute(
            "UPDATE job_attempts
             SET state = CASE WHEN state = 'ACCEPTED' THEN 'RUNNING' ELSE state END,
                 started_at = COALESCE(started_at, ?1),
                 progress_json = ?2, progress_at = ?1, lease_expires_at = ?3
             WHERE id = ?4 AND job_id = ?5 AND worker_id = ?6
             AND state IN ('ACCEPTED', 'RUNNING')",
            params![
                now,
                progress_json,
                now + lease_seconds,
                attempt_id,
                job_id,
                worker_id
            ],
        )?;
        if changed != 1 {
            anyhow::bail!("attempt is not running");
        }
        tx.execute(
            "UPDATE jobs SET state = 'RUNNING', updated_at = ?1
             WHERE id = ?2 AND state = 'ACCEPTED'",
            params![now, job_id],
        )?;
        tx.commit()?;
        Ok(())
    }

    pub fn touch_lease(
        &self,
        attempt_id: &str,
        worker_id: &str,
        lease_seconds: i64,
        now: i64,
    ) -> Result<()> {
        let conn = self.conn.lock().expect("database mutex poisoned");
        conn.execute(
            "UPDATE job_attempts SET lease_expires_at = ?1
             WHERE id = ?2 AND worker_id = ?3
             AND state IN ('ASSIGNED', 'ACCEPTED', 'RUNNING')",
            params![now + lease_seconds, attempt_id, worker_id],
        )?;
        Ok(())
    }

    pub fn attempt_job_state(&self, attempt_id: &str) -> Result<Option<String>> {
        let conn = self.conn.lock().expect("database mutex poisoned");
        conn.query_row(
            "SELECT j.state FROM job_attempts a JOIN jobs j ON j.id = a.job_id
             WHERE a.id = ?1",
            [attempt_id],
            |row| row.get(0),
        )
        .optional()
        .map_err(Into::into)
    }

    pub fn submit_result(
        &self,
        job_id: &str,
        attempt_id: &str,
        worker_id: &str,
        metrics_json: &str,
        now: i64,
    ) -> Result<bool> {
        let mut conn = self.conn.lock().expect("database mutex poisoned");
        let tx = conn.transaction()?;
        let state: String = tx
            .query_row(
                "SELECT state FROM job_attempts
                 WHERE id = ?1 AND job_id = ?2 AND worker_id = ?3",
                params![attempt_id, job_id, worker_id],
                |row| row.get(0),
            )
            .optional()?
            .context("attempt not found")?;
        if state != "RUNNING" && state != "UPLOADING" && state != "VERIFYING" {
            anyhow::bail!("attempt is not running");
        }

        let result_hash = auth::sha256_hex(metrics_json.as_bytes());
        let inserted = tx.execute(
            "INSERT OR IGNORE INTO job_results
             (id, attempt_id, job_id, worker_id, result_hash, metrics_json, verification, created_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, 'pending', ?7)",
            params![
                auth::new_id(),
                attempt_id,
                job_id,
                worker_id,
                result_hash,
                metrics_json,
                now
            ],
        )?;
        tx.execute(
            "UPDATE job_attempts SET state = 'VERIFYING', finished_at = ?1
             WHERE id = ?2 AND state IN ('RUNNING', 'UPLOADING')",
            params![now, attempt_id],
        )?;
        tx.execute(
            "UPDATE jobs SET state = 'VERIFYING', updated_at = ?1 WHERE id = ?2",
            params![now, job_id],
        )?;
        tx.commit()?;
        Ok(inserted == 1)
    }

    pub fn job_result_metrics(&self, job_id: &str) -> Result<Option<String>> {
        let conn = self.conn.lock().expect("database mutex poisoned");
        conn.query_row(
            "SELECT metrics_json FROM job_results WHERE job_id = ?1
             ORDER BY created_at DESC LIMIT 1",
            [job_id],
            |row| row.get(0),
        )
        .optional()
        .map_err(Into::into)
    }

    pub fn verify_result(&self, job_id: &str, passed: bool, now: i64) -> Result<i64> {
        type VerificationRow = (
            String,
            String,
            String,
            String,
            Option<i64>,
            Option<i64>,
            Option<i64>,
            String,
        );

        let mut conn = self.conn.lock().expect("database mutex poisoned");
        let tx = conn.transaction()?;

        let row: Option<VerificationRow> = tx
            .query_row(
                "SELECT r.id, a.id, a.worker_id, w.user_id, a.started_at, a.accepted_at,
                        a.finished_at, j.manifest_json
                 FROM job_results r
                 JOIN job_attempts a ON a.id = r.attempt_id
                 JOIN workers w ON w.id = a.worker_id
                 JOIN jobs j ON j.id = a.job_id
                 WHERE a.job_id = ?1
                 ORDER BY r.created_at DESC LIMIT 1",
                [job_id],
                |row| {
                    Ok((
                        row.get(0)?,
                        row.get(1)?,
                        row.get(2)?,
                        row.get(3)?,
                        row.get(4)?,
                        row.get(5)?,
                        row.get(6)?,
                        row.get(7)?,
                    ))
                },
            )
            .optional()?;

        let Some((
            result_id,
            attempt_id,
            worker_id,
            user_id,
            started_at,
            accepted_at,
            finished_at,
            manifest_json,
        )) = row
        else {
            anyhow::bail!("no result to verify");
        };

        let mut verified_seconds = 0;
        if passed {
            let manifest: Manifest = serde_json::from_str(&manifest_json)?;
            let start = started_at.or(accepted_at).unwrap_or(now);
            let end = finished_at.unwrap_or(now);
            verified_seconds = (end - start).max(0).min(manifest.limits.wall_sec as i64);

            tx.execute(
                "UPDATE job_results SET verification = 'passed', verified_at = ?1 WHERE id = ?2",
                params![now, result_id],
            )?;
            tx.execute(
                "UPDATE job_attempts SET state = 'COMPLETED', finished_at = COALESCE(finished_at, ?1)
                 WHERE id = ?2",
                params![now, attempt_id],
            )?;
            tx.execute(
                "UPDATE jobs SET state = 'COMPLETED', updated_at = ?1 WHERE id = ?2",
                params![now, job_id],
            )?;

            let contribution_id = auth::new_id();
            let inserted = tx.execute(
                "INSERT OR IGNORE INTO contributions
                 (id, attempt_id, job_id, worker_id, user_id, verified_seconds, method, created_at)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, 'single', ?7)",
                params![
                    contribution_id,
                    attempt_id,
                    job_id,
                    worker_id,
                    user_id,
                    verified_seconds,
                    now
                ],
            )?;

            if inserted == 1 {
                let total: i64 = tx.query_row(
                    "SELECT COALESCE(SUM(verified_seconds), 0) FROM contributions WHERE user_id = ?1",
                    [&user_id],
                    |row| row.get(0),
                )?;
                if total > 0 {
                    tx.execute(
                        "INSERT OR IGNORE INTO badges (id, user_id, rank, awarded_at, source_contribution_id)
                         VALUES (?1, ?2, 'Seeder', ?3, ?4)",
                        params![auth::new_id(), user_id, now, contribution_id],
                    )?;
                }
                if total >= COMPUTER_SECONDS {
                    tx.execute(
                        "INSERT OR IGNORE INTO badges (id, user_id, rank, awarded_at, source_contribution_id)
                         VALUES (?1, ?2, 'Computer', ?3, ?4)",
                        params![auth::new_id(), user_id, now, contribution_id],
                    )?;
                }
                if total >= RESEARCHER_SECONDS {
                    tx.execute(
                        "INSERT OR IGNORE INTO badges (id, user_id, rank, awarded_at, source_contribution_id)
                         VALUES (?1, ?2, 'Researcher', ?3, ?4)",
                        params![auth::new_id(), user_id, now, contribution_id],
                    )?;
                }
            }
        } else {
            tx.execute(
                "UPDATE job_results SET verification = 'failed', verified_at = ?1 WHERE id = ?2",
                params![now, result_id],
            )?;
            tx.execute(
                "UPDATE job_attempts SET state = 'FAILED', finished_at = COALESCE(finished_at, ?1)
                 WHERE id = ?2",
                params![now, attempt_id],
            )?;
            tx.execute(
                "UPDATE jobs SET state = 'FAILED', updated_at = ?1 WHERE id = ?2",
                params![now, job_id],
            )?;
        }
        tx.commit()?;
        Ok(verified_seconds)
    }

    pub fn cancel_job(&self, job_id: &str, now: i64) -> Result<()> {
        let mut conn = self.conn.lock().expect("database mutex poisoned");
        let tx = conn.transaction()?;
        let changed = tx.execute(
            "UPDATE jobs SET state = 'CANCELLED', updated_at = ?1
             WHERE id = ?2 AND state NOT IN ('COMPLETED', 'FAILED', 'EXPIRED', 'REJECTED', 'CANCELLED')",
            params![now, job_id],
        )?;
        if changed != 1 {
            anyhow::bail!("job cannot be cancelled");
        }
        tx.execute(
            "UPDATE job_attempts SET state = 'CANCELLED', finished_at = ?1
             WHERE job_id = ?2 AND state NOT IN ('COMPLETED', 'FAILED', 'EXPIRED', 'REJECTED', 'CANCELLED')",
            params![now, job_id],
        )?;
        tx.commit()?;
        Ok(())
    }

    pub fn expire_leases(&self, now: i64) -> Result<i64> {
        let mut conn = self.conn.lock().expect("database mutex poisoned");
        let tx = conn.transaction()?;
        let expired = tx.execute(
            "UPDATE job_attempts SET state = 'EXPIRED', finished_at = ?1
             WHERE state IN ('ASSIGNED', 'ACCEPTED', 'RUNNING') AND lease_expires_at < ?1",
            [now],
        )?;
        tx.execute(
            "UPDATE jobs SET state = 'QUEUED', updated_at = ?1
             WHERE state IN ('ASSIGNED', 'ACCEPTED', 'RUNNING')
             AND id NOT IN (
                 SELECT job_id FROM job_attempts
                 WHERE state IN ('ASSIGNED', 'ACCEPTED', 'RUNNING')
             )
             AND expires_at > ?1",
            [now],
        )?;
        tx.execute(
            "UPDATE jobs SET state = 'EXPIRED', updated_at = ?1
             WHERE state = 'QUEUED' AND expires_at <= ?1",
            [now],
        )?;
        tx.commit()?;
        Ok(expired as i64)
    }

    pub fn dashboard(&self, user_id: &str) -> Result<DashboardStats> {
        let conn = self.conn.lock().expect("database mutex poisoned");
        let (verified_seconds, contributions) = conn.query_row(
            "SELECT COALESCE(SUM(verified_seconds), 0), COUNT(*)
             FROM contributions WHERE user_id = ?1",
            [user_id],
            |row| Ok((row.get::<_, i64>(0)?, row.get::<_, i64>(1)?)),
        )?;
        let workers_total: i64 = conn.query_row(
            "SELECT COUNT(*) FROM workers WHERE user_id = ?1",
            [user_id],
            |row| row.get(0),
        )?;
        let workers_online: i64 = conn.query_row(
            "SELECT COUNT(*) FROM workers WHERE user_id = ?1 AND status = 'online'",
            [user_id],
            |row| row.get(0),
        )?;
        let mut statement = conn.prepare(
            "SELECT j.job_type, c.verified_seconds, c.created_at
             FROM contributions c JOIN jobs j ON j.id = c.job_id
             WHERE c.user_id = ?1 ORDER BY c.created_at DESC LIMIT 10",
        )?;
        let rows = statement.query_map([user_id], |row| {
            Ok(ContributionRow {
                job_type: row.get(0)?,
                verified_seconds: row.get(1)?,
                created_at: row.get(2)?,
            })
        })?;
        let mut recent = Vec::new();
        for row in rows {
            recent.push(row?);
        }
        Ok(DashboardStats {
            verified_seconds,
            contributions,
            workers_online,
            workers_total,
            recent,
        })
    }

    pub fn leaderboard(&self) -> Result<Vec<LeaderRow>> {
        let conn = self.conn.lock().expect("database mutex poisoned");
        let mut statement = conn.prepare(
            "SELECT u.username, COALESCE(SUM(c.verified_seconds), 0) AS seconds, COUNT(c.id)
             FROM users u LEFT JOIN contributions c ON c.user_id = u.id
             WHERE u.status = 'approved' AND u.role = 'contributor'
             GROUP BY u.id ORDER BY seconds DESC, u.username LIMIT 100",
        )?;
        let rows = statement.query_map([], |row| {
            Ok(LeaderRow {
                username: row.get(0)?,
                verified_seconds: row.get(1)?,
                contributions: row.get(2)?,
            })
        })?;
        let mut leaders = Vec::new();
        for row in rows {
            leaders.push(row?);
        }
        Ok(leaders)
    }

    #[allow(clippy::too_many_arguments)]
    pub fn audit(
        &self,
        actor_id: Option<&str>,
        action: &str,
        target_type: &str,
        target_id: Option<&str>,
        metadata_json: &str,
        ip: Option<&str>,
        now: i64,
    ) -> Result<()> {
        let conn = self.conn.lock().expect("database mutex poisoned");
        conn.execute(
            "INSERT INTO audit_logs
             (id, actor_id, action, target_type, target_id, metadata_json, ip, created_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)",
            params![
                auth::new_id(),
                actor_id,
                action,
                target_type,
                target_id,
                metadata_json,
                ip,
                now
            ],
        )?;
        Ok(())
    }

    pub fn list_audit(&self, limit: i64) -> Result<Vec<AuditRow>> {
        let conn = self.conn.lock().expect("database mutex poisoned");
        let mut statement = conn.prepare(
            "SELECT a.id, u.username, a.action, a.target_type, a.target_id, a.metadata_json, a.created_at
             FROM audit_logs a LEFT JOIN users u ON u.id = a.actor_id
             ORDER BY a.created_at DESC LIMIT ?1",
        )?;
        let rows = statement.query_map([limit], |row| {
            Ok(AuditRow {
                id: row.get(0)?,
                actor: row.get(1)?,
                action: row.get(2)?,
                target_type: row.get(3)?,
                target_id: row.get(4)?,
                metadata_json: row.get(5)?,
                created_at: row.get(6)?,
            })
        })?;
        let mut audit = Vec::new();
        for row in rows {
            audit.push(row?);
        }
        Ok(audit)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use jeff_compute_protocol::{Limits, OutputSpec, Requirements};
    use rand_core::OsRng;

    fn test_db() -> (tempfile::TempDir, Db) {
        let dir = tempfile::tempdir().unwrap();
        let db = Db::open(dir.path().join("test.db")).unwrap();
        (dir, db)
    }

    #[test]
    fn migration_and_user_lifecycle() {
        let (_dir, db) = test_db();
        assert_eq!(db.count_users().unwrap(), 0);

        db.create_user("ada", "correct horse battery staple", "admin", "approved")
            .unwrap();
        db.create_user("grace", "another long password", "contributor", "pending")
            .unwrap();
        assert_eq!(db.count_users().unwrap(), 2);

        db.approve_user("grace").unwrap();
        let users = db.list_users().unwrap();
        let grace = users.iter().find(|u| u.username == "grace").unwrap();
        assert_eq!(grace.status, "approved");

        assert!(db
            .create_user("ada", "duplicate", "contributor", "pending")
            .is_err());
    }

    #[test]
    fn session_round_trip() {
        let (_dir, db) = test_db();
        let user = db
            .create_user("ada", "correct horse battery staple", "admin", "approved")
            .unwrap();
        db.create_session(&user, "hash", 100, 200).unwrap();
        assert!(db.session_user("hash", 150).unwrap().is_some());
        assert!(db.session_user("hash", 250).unwrap().is_none());
        db.delete_session("hash").unwrap();
        assert!(db.session_user("hash", 150).unwrap().is_none());
    }

    #[test]
    fn backup_is_a_openable_database() {
        let (_dir, db) = test_db();
        db.create_user("ada", "correct horse battery staple", "admin", "approved")
            .unwrap();
        let backup_dir = tempfile::tempdir().unwrap();
        let backup = backup_dir.path().join("backup.db");
        db.backup(&backup).unwrap();
        let restored = Db::open(&backup).unwrap();
        assert_eq!(restored.count_users().unwrap(), 1);
    }

    #[test]
    fn job_assignment_and_expiry() {
        let (_dir, db) = test_db();
        let user = db
            .create_user(
                "ada",
                "correct horse battery staple",
                "contributor",
                "approved",
            )
            .unwrap();
        let worker = db
            .create_worker(
                &user,
                "test",
                "linux",
                "x86_64",
                "pk",
                &HardwareInput {
                    cpu_model: "cpu".into(),
                    cpu_cores: 4,
                    ram_mb: 4096,
                    gpu_json: "[]".into(),
                    os_version: "test".into(),
                    probe_version: "1".into(),
                },
                100,
            )
            .unwrap();

        let manifest = Manifest {
            manifest_version: 1,
            job_id: "job-1".into(),
            job_type: "benchmark.v1".into(),
            campaign_id: None,
            created_at: 100,
            expires_at: 10_000,
            lease_seconds: 120,
            model: None,
            dataset: None,
            config: serde_json::json!({}),
            requirements: Requirements::default(),
            limits: Limits {
                wall_sec: 600,
                ..Limits::default()
            },
            outputs: vec![OutputSpec {
                name: "result.json".into(),
                max_bytes: 1024,
                schema: "benchmark-result.v1".into(),
            }],
            key_id: "coord-test".into(),
            signature: None,
        };
        let key = ed25519_dalek::SigningKey::generate(&mut OsRng);
        let mut manifest = manifest;
        manifest.sign(&key).unwrap();
        let json = serde_json::to_string(&manifest).unwrap();
        db.create_job(
            "job-1",
            &json,
            &manifest.manifest_hash_hex().unwrap(),
            manifest.signature.as_deref().unwrap(),
            &manifest.key_id,
            &manifest.job_type,
            None,
            manifest.expires_at,
            100,
        )
        .unwrap();

        let assigned = db
            .assign_job(&worker, &["benchmark.v1".to_string()], 110, 120)
            .unwrap()
            .expect("job assigned");
        assert_eq!(assigned.job_id, "job-1");
        assert!(db
            .assign_job(&worker, &["benchmark.v1".to_string()], 111, 120)
            .unwrap()
            .is_none());

        let expired = db.expire_leases(1_000).unwrap();
        assert_eq!(expired, 1);
        let jobs = db.list_jobs().unwrap();
        assert_eq!(jobs[0].state, "QUEUED");
    }
}
