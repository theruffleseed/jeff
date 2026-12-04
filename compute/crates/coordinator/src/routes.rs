//! HTTP routes for the pilot coordinator.

use std::collections::HashMap;
use std::time::Duration;

use base64::engine::general_purpose::STANDARD as B64;
use base64::Engine as _;
use ed25519_dalek::VerifyingKey;
use jeff_compute_protocol::{
    rank_for, ArtifactRef, Limits, Manifest, OutputSpec, Rank, Requirements, COMPUTER_SECONDS,
    RESEARCHER_SECONDS,
};
use serde::Deserialize;
use serde_json::{json, Value};

use crate::app::AppState;
use crate::auth;
use crate::db::{HardwareInput, SessionUser, WorkerIdentity};
use crate::http::{Request, Response};
use crate::worker_auth;

const SESSION_TTL_SECS: i64 = 30 * 86_400;
const PAIRING_TTL_SECS: i64 = 600;
const LEASE_SECS: i64 = 120;

pub fn handle(req: &Request, state: &AppState) -> Response {
    let path = req.route_path();

    // A temporary password must be replaced before any other API call.
    if path.starts_with("/api/") {
        if let Some(user) = session(req, state) {
            let allowed = (req.method == "GET" && path == "/api/me")
                || (req.method == "POST"
                    && (path == "/api/logout" || path == "/api/password"));
            if user.must_change_password && !allowed {
                return Response::error(
                    403,
                    "password_change_required",
                    "You must change your password before continuing",
                );
            }
        }
    }

    if req.method == "GET" {
        match path {
            "/health" => {
                return match state.db.ping() {
                    Ok(()) => Response::ok_json(json!({
                        "ok": true,
                        "service": "jeff-compute",
                        "version": env!("CARGO_PKG_VERSION"),
                    })),
                    Err(error) => {
                        tracing::error!(%error, "health check failed");
                        Response::error(503, "database_unavailable", "Database unavailable")
                    }
                };
            }
            "/" | "/index.html" => {
                return static_file(state, "index.html", "text/html; charset=utf-8")
            }
            "/style.css" => return static_file(state, "style.css", "text/css; charset=utf-8"),
            "/app.js" => return static_file(state, "app.js", "text/javascript; charset=utf-8"),
            "/jeff.png" => return static_file(state, "jeff.png", "image/png"),
            _ => {}
        }
    }

    let parts: Vec<&str> = path.trim_matches('/').split('/').collect();
    match (req.method.as_str(), parts.as_slice()) {
        ("POST", ["api", "login"]) => login(req, state),
        ("POST", ["api", "logout"]) => logout(req, state),
        ("GET", ["api", "me"]) => me(req, state),
        ("POST", ["api", "password"]) => change_password(req, state),
        ("GET", ["api", "application"]) => get_application(req, state),
        ("POST", ["api", "application"]) => submit_application(req, state),
        ("GET", ["api", "dashboard"]) => dashboard(req, state),
        ("GET", ["api", "leaderboard"]) => leaderboard(req, state),
        ("GET", ["api", "workers"]) => list_my_workers(req, state),
        ("POST", ["api", "workers", "pairing-code"]) => create_pairing_code(req, state),
        ("DELETE", ["api", "workers", id]) => revoke_my_worker(req, state, id),

        ("POST", ["api", "worker", "register"]) => register_worker(req, state),
        ("POST", ["api", "worker", "heartbeat"]) => heartbeat(req, state),
        ("POST", ["api", "worker", "poll"]) => poll(req, state),
        ("POST", ["api", "worker", "jobs", job_id, "accept"]) => accept_job(req, state, job_id),
        ("POST", ["api", "worker", "jobs", job_id, "reject"]) => reject_job(req, state, job_id),
        ("POST", ["api", "worker", "jobs", job_id, "progress"]) => progress_job(req, state, job_id),
        ("POST", ["api", "worker", "jobs", job_id, "result"]) => submit_result(req, state, job_id),
        ("GET", ["api", "worker", "artifacts", sha256]) => worker_artifact(req, state, sha256),

        ("GET", ["api", "admin", "users"]) => admin_list_users(req, state),
        ("POST", ["api", "admin", "users", id, "approve"]) => admin_approve_user(req, state, id),
        ("POST", ["api", "admin", "users", id, "suspend"]) => admin_suspend_user(req, state, id),
        ("GET", ["api", "admin", "applications"]) => admin_list_applications(req, state),
        ("POST", ["api", "admin", "applications", id, "approve"]) => {
            admin_review_application(req, state, id, "approved")
        }
        ("POST", ["api", "admin", "applications", id, "reject"]) => {
            admin_review_application(req, state, id, "rejected")
        }
        ("GET", ["api", "admin", "workers"]) => admin_list_workers(req, state),
        ("POST", ["api", "admin", "workers", id, "revoke"]) => admin_revoke_worker(req, state, id),
        ("GET", ["api", "admin", "jobs"]) => admin_list_jobs(req, state),
        ("POST", ["api", "admin", "jobs"]) => admin_create_job(req, state),
        ("POST", ["api", "admin", "jobs", "eval"]) => admin_create_eval_job(req, state),
        ("POST", ["api", "admin", "jobs", id, "cancel"]) => admin_cancel_job(req, state, id),
        ("POST", ["api", "admin", "jobs", id, "verify"]) => admin_verify_job(req, state, id),
        ("GET", ["api", "admin", "audit"]) => admin_list_audit(req, state),

        _ => Response::error(404, "not_found", "Not found"),
    }
}

fn static_file(state: &AppState, name: &str, content_type: &'static str) -> Response {
    match std::fs::read(state.web_dir.join(name)) {
        Ok(body) => Response::file(content_type, body),
        Err(_) => Response::error(404, "not_found", "Not found"),
    }
}

fn internal<E: std::fmt::Display>(error: E) -> Response {
    tracing::error!(%error, "internal error");
    Response::error(500, "internal", "Internal server error")
}

fn session(req: &Request, state: &AppState) -> Option<SessionUser> {
    let header = req.header("cookie")?;
    let token = auth::parse_cookie(header, auth::SESSION_COOKIE)?;
    let hash = auth::sha256_hex(token.as_bytes());
    state.db.session_user(&hash, auth::now()).ok().flatten()
}

fn require_user(req: &Request, state: &AppState) -> Result<SessionUser, Response> {
    session(req, state).ok_or_else(|| Response::error(401, "unauthorized", "Login required"))
}

fn require_approved(req: &Request, state: &AppState) -> Result<SessionUser, Response> {
    let user = require_user(req, state)?;
    if user.status != "approved" {
        return Err(Response::error(
            403,
            "pending_approval",
            "Account is awaiting approval",
        ));
    }
    Ok(user)
}

fn require_admin(req: &Request, state: &AppState) -> Result<SessionUser, Response> {
    let user = require_approved(req, state)?;
    if user.role != "admin" {
        return Err(Response::error(
            403,
            "forbidden",
            "Administrator access required",
        ));
    }
    Ok(user)
}

fn admin_action_allowed(state: &AppState, admin: &SessionUser) -> Result<(), Response> {
    if state.action_limiter.allow(
        &format!("admin:{}", admin.id),
        60,
        Duration::from_secs(3600),
    ) {
        Ok(())
    } else {
        Err(Response::error(
            429,
            "rate_limited",
            "Too many admin actions",
        ))
    }
}

fn require_worker(req: &Request, state: &AppState) -> Result<WorkerIdentity, Response> {
    let worker_id = req
        .header("x-jeff-worker")
        .ok_or_else(|| Response::error(401, "unauthorized", "Missing worker identity"))?;
    let worker = state
        .db
        .worker_identity(worker_id)
        .map_err(internal)?
        .ok_or_else(|| Response::error(401, "unauthorized", "Unknown worker"))?;
    if worker.status == "revoked" || worker.status == "suspended" {
        return Err(Response::error(403, "forbidden", "Worker is revoked"));
    }

    let timestamp = req
        .header("x-jeff-timestamp")
        .ok_or_else(|| Response::error(401, "unauthorized", "Missing timestamp"))?;
    let nonce = req
        .header("x-jeff-nonce")
        .ok_or_else(|| Response::error(401, "unauthorized", "Missing nonce"))?;
    let signature = req
        .header("x-jeff-signature")
        .ok_or_else(|| Response::error(401, "unauthorized", "Missing signature"))?;

    worker_auth::verify_signature(
        &worker,
        &req.method,
        &req.path,
        &req.body,
        timestamp,
        nonce,
        signature,
        auth::now(),
    )
    .map_err(|error| Response::error(401, "bad_signature", &error.to_string()))?;

    if !state
        .db
        .worker_nonce_seen(&worker.id, nonce, auth::now())
        .map_err(internal)?
    {
        return Err(Response::error(401, "replay", "Nonce already used"));
    }

    let (scope, limit, window_secs) = if req.path.ends_with("/poll") {
        ("poll", 120, 60)
    } else if req.path.ends_with("/heartbeat") {
        ("heartbeat", 4, 60)
    } else if req.path.ends_with("/result") {
        ("result", 30, 3600)
    } else {
        ("worker", 600, 60)
    };
    if !state.action_limiter.allow(
        &format!("{scope}:{}", worker.id),
        limit,
        Duration::from_secs(window_secs),
    ) {
        return Err(Response::error(429, "rate_limited", "Too many worker requests"));
    }
    Ok(worker)
}

fn audit(
    state: &AppState,
    actor_id: Option<&str>,
    action: &str,
    target_type: &str,
    target_id: Option<&str>,
    metadata: Value,
    req: &Request,
) {
    if let Err(error) = state.db.audit(
        actor_id,
        action,
        target_type,
        target_id,
        &metadata.to_string(),
        Some(&req.remote_ip),
        auth::now(),
    ) {
        tracing::warn!(%error, "audit write failed");
    }
}

#[derive(Deserialize)]
struct LoginBody {
    username: String,
    password: String,
}

fn login(req: &Request, state: &AppState) -> Response {
    let key = format!("login:{}", req.remote_ip);
    if !state.login_limiter.allow(&key, 10, Duration::from_secs(60)) {
        return Response::error(429, "rate_limited", "Too many login attempts");
    }

    let body: LoginBody = match req.json() {
        Ok(body) => body,
        Err(response) => return response,
    };
    let now = auth::now();
    let user = match state.db.find_user_auth(&body.username) {
        Ok(Some(user)) => user,
        Ok(None) => {
            audit(
                state,
                None,
                "login_failed",
                "user",
                Some(&body.username),
                json!({"reason": "unknown_user"}),
                req,
            );
            return Response::error(401, "invalid_credentials", "Invalid username or password");
        }
        Err(error) => return internal(error),
    };

    if !auth::verify_password(&user.password_hash, &body.password) {
        audit(
            state,
            None,
            "login_failed",
            "user",
            Some(&user.id),
            json!({"reason": "bad_password"}),
            req,
        );
        return Response::error(401, "invalid_credentials", "Invalid username or password");
    }
    if user.status == "suspended" {
        audit(
            state,
            Some(&user.id),
            "login_blocked",
            "user",
            Some(&user.id),
            json!({"status": user.status}),
            req,
        );
        return Response::error(403, "account_suspended", "Account is suspended");
    }

    let token = auth::random_token_hex();
    let hash = auth::sha256_hex(token.as_bytes());
    if let Err(error) = state
        .db
        .create_session(&user.id, &hash, now, now + SESSION_TTL_SECS)
    {
        return internal(error);
    }
    audit(
        state,
        Some(&user.id),
        "login",
        "user",
        Some(&user.id),
        json!({}),
        req,
    );

    Response::ok_json(json!({
        "user": {
            "id": user.id,
            "username": user.username,
            "role": user.role,
            "status": user.status,
            "must_change_password": user.must_change_password,
        }
    }))
    .with_cookie(auth::session_cookie(
        &token,
        state.secure_cookies,
        SESSION_TTL_SECS,
    ))
}

fn logout(req: &Request, state: &AppState) -> Response {
    if let Some(header) = req.header("cookie") {
        if let Some(token) = auth::parse_cookie(header, auth::SESSION_COOKIE) {
            let _ = state.db.delete_session(&auth::sha256_hex(token.as_bytes()));
        }
    }
    Response::ok_json(json!({"ok": true})).with_cookie(auth::clear_cookie(state.secure_cookies))
}

#[derive(Deserialize)]
struct PasswordBody {
    current_password: String,
    new_password: String,
}

fn change_password(req: &Request, state: &AppState) -> Response {
    let user = match require_user(req, state) {
        Ok(user) => user,
        Err(response) => return response,
    };
    let body: PasswordBody = match req.json() {
        Ok(body) => body,
        Err(response) => return response,
    };
    if body.new_password.len() < 12 {
        return Response::error(
            400,
            "weak_password",
            "New password must be at least 12 characters",
        );
    }
    if body.new_password == body.current_password {
        return Response::error(
            400,
            "same_password",
            "New password must differ from the current password",
        );
    }
    let account = match state.db.find_user_auth(&user.username) {
        Ok(Some(account)) => account,
        Ok(None) => return Response::error(401, "unauthorized", "Login required"),
        Err(error) => return internal(error),
    };
    if !auth::verify_password(&account.password_hash, &body.current_password) {
        audit(
            state,
            Some(&user.id),
            "password_change_failed",
            "user",
            Some(&user.id),
            json!({}),
            req,
        );
        return Response::error(401, "invalid_credentials", "Current password is incorrect");
    }

    if let Err(error) = state.db.set_password(&user.id, &body.new_password, false) {
        return internal(error);
    }
    // Revoke every existing session, then issue a fresh one for this client.
    if let Err(error) = state.db.delete_sessions_for_user(&user.id) {
        return internal(error);
    }
    let token = auth::random_token_hex();
    let hash = auth::sha256_hex(token.as_bytes());
    let now = auth::now();
    if let Err(error) = state
        .db
        .create_session(&user.id, &hash, now, now + SESSION_TTL_SECS)
    {
        return internal(error);
    }
    audit(
        state,
        Some(&user.id),
        "password_changed",
        "user",
        Some(&user.id),
        json!({}),
        req,
    );
    Response::ok_json(json!({"ok": true}))
        .with_cookie(auth::session_cookie(&token, state.secure_cookies, SESSION_TTL_SECS))
}

fn me(req: &Request, state: &AppState) -> Response {
    match require_user(req, state) {
        Ok(user) => Response::ok_json(json!({"user": user})),
        Err(response) => response,
    }
}

fn get_application(req: &Request, state: &AppState) -> Response {
    let user = match require_user(req, state) {
        Ok(user) => user,
        Err(response) => return response,
    };
    match state.db.get_application(&user.id) {
        Ok(application) => Response::ok_json(json!({"application": application})),
        Err(error) => internal(error),
    }
}

#[derive(Deserialize)]
struct ApplicationBody {
    #[serde(default)]
    message: String,
}

fn submit_application(req: &Request, state: &AppState) -> Response {
    let user = match require_user(req, state) {
        Ok(user) => user,
        Err(response) => return response,
    };
    let body: ApplicationBody = match req.json() {
        Ok(body) => body,
        Err(response) => return response,
    };
    if body.message.len() > 2000 {
        return Response::error(400, "message_too_long", "Application message is too long");
    }
    match state
        .db
        .upsert_application(&user.id, &body.message, auth::now())
    {
        Ok(application) => {
            audit(
                state,
                Some(&user.id),
                "application_submitted",
                "application",
                Some(&application.id),
                json!({}),
                req,
            );
            Response::ok_json(json!({"application": application}))
        }
        Err(error) => internal(error),
    }
}

fn next_rank_hours(rank: Rank) -> Option<i64> {
    match rank {
        Rank::Unranked => Some(0),
        Rank::Seeder => Some(10),
        Rank::Computer => Some(100),
        Rank::Researcher => None,
    }
}

fn hours_remaining(rank: Rank, verified_seconds: i64) -> Option<f64> {
    match rank {
        Rank::Unranked => Some(0.0),
        Rank::Seeder => Some(((COMPUTER_SECONDS - verified_seconds).max(0) as f64) / 3600.0),
        Rank::Computer => Some(((RESEARCHER_SECONDS - verified_seconds).max(0) as f64) / 3600.0),
        Rank::Researcher => None,
    }
}

fn rank_progress(rank: Rank, verified_seconds: i64) -> f64 {
    match rank {
        Rank::Unranked => 0.0,
        Rank::Seeder => (verified_seconds as f64 / COMPUTER_SECONDS as f64).clamp(0.0, 1.0),
        Rank::Computer => (verified_seconds as f64 / RESEARCHER_SECONDS as f64).clamp(0.0, 1.0),
        Rank::Researcher => 1.0,
    }
}

fn dashboard(req: &Request, state: &AppState) -> Response {
    let user = match require_approved(req, state) {
        Ok(user) => user,
        Err(response) => return response,
    };
    let stats = match state.db.dashboard(&user.id) {
        Ok(stats) => stats,
        Err(error) => return internal(error),
    };
    let rank = rank_for(stats.verified_seconds, stats.contributions);
    Response::ok_json(json!({
        "user": {"id": user.id, "username": user.username},
        "rank": rank.as_str(),
        "verified_seconds": stats.verified_seconds,
        "verified_hours": stats.verified_seconds as f64 / 3600.0,
        "next_rank": rank.next().map(|r| r.as_str()),
        "next_rank_hours": next_rank_hours(rank),
        "hours_remaining": hours_remaining(rank, stats.verified_seconds),
        "progress": rank_progress(rank, stats.verified_seconds),
        "contributions": stats.contributions,
        "workers_online": stats.workers_online,
        "workers_total": stats.workers_total,
        "recent": stats.recent,
    }))
}

fn leaderboard(req: &Request, state: &AppState) -> Response {
    if let Err(response) = require_approved(req, state) {
        return response;
    }
    match state.db.leaderboard() {
        Ok(rows) => {
            let leaders: Vec<Value> = rows
                .into_iter()
                .map(|row| {
                    let rank = rank_for(row.verified_seconds, row.contributions);
                    json!({
                        "username": row.username,
                        "verified_hours": row.verified_seconds as f64 / 3600.0,
                        "contributions": row.contributions,
                        "rank": rank.as_str(),
                    })
                })
                .collect();
            Response::ok_json(json!({"leaders": leaders}))
        }
        Err(error) => internal(error),
    }
}

fn list_my_workers(req: &Request, state: &AppState) -> Response {
    let user = match require_approved(req, state) {
        Ok(user) => user,
        Err(response) => return response,
    };
    match state.db.list_workers(Some(&user.id)) {
        Ok(workers) => Response::ok_json(json!({"workers": workers})),
        Err(error) => internal(error),
    }
}

#[derive(Deserialize)]
struct PairingBody {
    name: String,
}

fn create_pairing_code(req: &Request, state: &AppState) -> Response {
    let user = match require_approved(req, state) {
        Ok(user) => user,
        Err(response) => return response,
    };
    let body: PairingBody = match req.json() {
        Ok(body) => body,
        Err(response) => return response,
    };
    let name = body.name.trim();
    if name.is_empty() || name.len() > 64 {
        return Response::error(400, "invalid_name", "Worker name is required");
    }
    if !state.action_limiter.allow(
        &format!("pairing:{}", user.id),
        5,
        Duration::from_secs(3600),
    ) {
        return Response::error(429, "rate_limited", "Too many pairing codes");
    }

    let code = auth::random_pairing_code();
    let now = auth::now();
    let expires_at = now + PAIRING_TTL_SECS;
    if let Err(error) = state.db.create_pairing_code(
        &user.id,
        name,
        &auth::sha256_hex(code.as_bytes()),
        now,
        expires_at,
    ) {
        return internal(error);
    }
    audit(
        state,
        Some(&user.id),
        "pairing_code_created",
        "worker",
        None,
        json!({"name": name}),
        req,
    );
    Response::ok_json(json!({"code": code, "expires_at": expires_at}))
}

fn revoke_my_worker(req: &Request, state: &AppState, worker_id: &str) -> Response {
    let user = match require_approved(req, state) {
        Ok(user) => user,
        Err(response) => return response,
    };
    match state.db.worker_owner(worker_id) {
        Ok(Some(owner)) if owner == user.id => {
            if let Err(error) = state.db.revoke_worker(worker_id, auth::now()) {
                return internal(error);
            }
            audit(
                state,
                Some(&user.id),
                "worker_revoked",
                "worker",
                Some(worker_id),
                json!({}),
                req,
            );
            Response::ok_json(json!({"ok": true}))
        }
        Ok(_) => Response::error(404, "not_found", "Worker not found"),
        Err(error) => internal(error),
    }
}

#[derive(Deserialize)]
struct HardwareBody {
    #[serde(default)]
    cpu_model: String,
    #[serde(default)]
    cpu_cores: i64,
    #[serde(default)]
    ram_mb: i64,
    #[serde(default)]
    gpu: Value,
    #[serde(default)]
    os_version: String,
    #[serde(default)]
    probe_version: String,
}

#[derive(Deserialize)]
struct RegisterBody {
    code: String,
    name: String,
    public_key: String,
    platform: String,
    arch: String,
    #[serde(default)]
    hardware: Option<HardwareBody>,
}

fn register_worker(req: &Request, state: &AppState) -> Response {
    let body: RegisterBody = match req.json() {
        Ok(body) => body,
        Err(response) => return response,
    };
    if !matches!(body.platform.as_str(), "windows" | "linux" | "macos") {
        return Response::error(400, "invalid_platform", "Unsupported platform");
    }
    if body.name.trim().is_empty() || body.name.len() > 64 {
        return Response::error(400, "invalid_name", "Worker name is required");
    }
    let key_bytes = match B64.decode(&body.public_key) {
        Ok(bytes) => bytes,
        Err(_) => return Response::error(400, "invalid_public_key", "Public key must be base64"),
    };
    let key_bytes: [u8; 32] = match key_bytes.try_into() {
        Ok(bytes) => bytes,
        Err(_) => return Response::error(400, "invalid_public_key", "Public key must be 32 bytes"),
    };
    if VerifyingKey::from_bytes(&key_bytes).is_err() {
        return Response::error(
            400,
            "invalid_public_key",
            "Public key is not a valid Ed25519 key",
        );
    }

    let now = auth::now();
    let code_hash = auth::sha256_hex(body.code.as_bytes());
    let pairing = match state.db.consume_pairing_code(&code_hash, now) {
        Ok(Some(pairing)) => pairing,
        Ok(None) => {
            return Response::error(
                401,
                "invalid_pairing_code",
                "Pairing code is invalid or expired",
            )
        }
        Err(error) => return internal(error),
    };
    let (user_id, _pairing_name) = pairing;

    let hardware = body.hardware.unwrap_or(HardwareBody {
        cpu_model: String::new(),
        cpu_cores: 0,
        ram_mb: 0,
        gpu: Value::Null,
        os_version: String::new(),
        probe_version: String::new(),
    });
    let gpu_json = if hardware.gpu.is_null() {
        "[]".to_string()
    } else {
        hardware.gpu.to_string()
    };
    let input = HardwareInput {
        cpu_model: hardware.cpu_model,
        cpu_cores: hardware.cpu_cores,
        ram_mb: hardware.ram_mb,
        gpu_json,
        os_version: hardware.os_version,
        probe_version: hardware.probe_version,
    };

    let worker_id = match state.db.create_worker(
        &user_id,
        body.name.trim(),
        &body.platform,
        &body.arch,
        &body.public_key,
        &input,
        now,
    ) {
        Ok(id) => id,
        Err(error) => return internal(error),
    };
    audit(
        state,
        Some(&user_id),
        "worker_registered",
        "worker",
        Some(&worker_id),
        json!({"platform": body.platform, "arch": body.arch}),
        req,
    );
    Response::ok_json(json!({
        "worker_id": worker_id,
        "coordinator_key": state.verifying_key_b64(),
        "key_id": state.key_id,
        "protocol_version": jeff_compute_protocol::PROTOCOL_VERSION,
    }))
}

#[derive(Deserialize)]
struct HeartbeatBody {
    #[serde(default)]
    job_id: Option<String>,
    #[serde(default)]
    attempt_id: Option<String>,
    #[serde(default)]
    progress: Option<Value>,
}

fn heartbeat(req: &Request, state: &AppState) -> Response {
    let worker = match require_worker(req, state) {
        Ok(worker) => worker,
        Err(response) => return response,
    };
    let body: HeartbeatBody = match req.json() {
        Ok(body) => body,
        Err(response) => return response,
    };
    let now = auth::now();
    if let Err(error) = state.db.set_worker_online(&worker.id, now) {
        return internal(error);
    }

    if let (Some(job_id), Some(attempt_id)) = (&body.job_id, &body.attempt_id) {
        if let Some(progress) = &body.progress {
            if let Err(error) = state.db.progress_job(
                job_id,
                attempt_id,
                &worker.id,
                &progress.to_string(),
                LEASE_SECS,
                now,
            ) {
                return internal(error);
            }
        } else if let Err(error) = state
            .db
            .touch_lease(attempt_id, &worker.id, LEASE_SECS, now)
        {
            return internal(error);
        }
    }

    let cancel_requested = body
        .attempt_id
        .as_deref()
        .and_then(|attempt_id| state.db.attempt_job_state(attempt_id).ok().flatten())
        .map(|state| state == "CANCELLED")
        .unwrap_or(false);

    Response::ok_json(json!({"ok": true, "cancel_requested": cancel_requested}))
}

#[derive(Deserialize)]
struct PollBody {
    #[serde(default)]
    capabilities: Vec<String>,
}

fn poll(req: &Request, state: &AppState) -> Response {
    let worker = match require_worker(req, state) {
        Ok(worker) => worker,
        Err(response) => return response,
    };
    let body: PollBody = match req.json() {
        Ok(body) => body,
        Err(response) => return response,
    };
    if body.capabilities.is_empty() {
        return Response::error(422, "no_capabilities", "Worker must advertise capabilities");
    }
    let now = auth::now();
    if let Err(error) = state.db.set_worker_online(&worker.id, now) {
        return internal(error);
    }

    match state
        .db
        .assign_job(&worker.id, &body.capabilities, now, LEASE_SECS)
    {
        Ok(Some(assigned)) => {
            let manifest: Value = match serde_json::from_str(&assigned.manifest_json) {
                Ok(value) => value,
                Err(error) => return internal(error),
            };
            audit(
                state,
                Some(&worker.user_id),
                "job_assigned",
                "job",
                Some(&assigned.job_id),
                json!({"worker_id": worker.id}),
                req,
            );
            Response::ok_json(json!({
                "job": {
                    "id": assigned.job_id,
                    "attempt_id": assigned.attempt_id,
                    "lease_id": assigned.lease_id,
                    "manifest": manifest,
                }
            }))
        }
        Ok(None) => Response::empty(204),
        Err(error) => internal(error),
    }
}

#[derive(Deserialize)]
struct AttemptBody {
    attempt_id: String,
}

fn accept_job(req: &Request, state: &AppState, job_id: &str) -> Response {
    let worker = match require_worker(req, state) {
        Ok(worker) => worker,
        Err(response) => return response,
    };
    let body: AttemptBody = match req.json() {
        Ok(body) => body,
        Err(response) => return response,
    };
    let now = auth::now();
    if let Err(error) = state
        .db
        .accept_job(job_id, &body.attempt_id, &worker.id, LEASE_SECS, now)
    {
        return Response::error(409, "invalid_attempt", &error.to_string());
    }
    audit(
        state,
        Some(&worker.user_id),
        "job_accepted",
        "job",
        Some(job_id),
        json!({}),
        req,
    );
    Response::ok_json(json!({"ok": true}))
}

#[derive(Deserialize)]
struct RejectBody {
    attempt_id: String,
    #[serde(default)]
    reason: String,
}

fn reject_job(req: &Request, state: &AppState, job_id: &str) -> Response {
    let worker = match require_worker(req, state) {
        Ok(worker) => worker,
        Err(response) => return response,
    };
    let body: RejectBody = match req.json() {
        Ok(body) => body,
        Err(response) => return response,
    };
    let reason = if body.reason.is_empty() {
        "rejected".to_string()
    } else {
        body.reason
    };
    if let Err(error) =
        state
            .db
            .reject_job(job_id, &body.attempt_id, &worker.id, &reason, auth::now())
    {
        return Response::error(409, "invalid_attempt", &error.to_string());
    }
    audit(
        state,
        Some(&worker.user_id),
        "job_rejected",
        "job",
        Some(job_id),
        json!({"reason": reason}),
        req,
    );
    Response::ok_json(json!({"ok": true}))
}

#[derive(Deserialize)]
struct ProgressBody {
    attempt_id: String,
    #[serde(default)]
    progress: Value,
}

fn progress_job(req: &Request, state: &AppState, job_id: &str) -> Response {
    let worker = match require_worker(req, state) {
        Ok(worker) => worker,
        Err(response) => return response,
    };
    let body: ProgressBody = match req.json() {
        Ok(body) => body,
        Err(response) => return response,
    };
    if let Err(error) = state.db.progress_job(
        job_id,
        &body.attempt_id,
        &worker.id,
        &body.progress.to_string(),
        LEASE_SECS,
        auth::now(),
    ) {
        return Response::error(409, "invalid_attempt", &error.to_string());
    }
    Response::ok_json(json!({"ok": true}))
}

#[derive(Deserialize)]
struct ResultBody {
    attempt_id: String,
    #[serde(default)]
    metrics: Value,
}

fn submit_result(req: &Request, state: &AppState, job_id: &str) -> Response {
    let worker = match require_worker(req, state) {
        Ok(worker) => worker,
        Err(response) => return response,
    };
    let body: ResultBody = match req.json() {
        Ok(body) => body,
        Err(response) => return response,
    };
    let now = auth::now();
    let inserted = match state.db.submit_result(
        job_id,
        &body.attempt_id,
        &worker.id,
        &body.metrics.to_string(),
        now,
    ) {
        Ok(inserted) => inserted,
        Err(error) => return Response::error(409, "invalid_result", &error.to_string()),
    };
    audit(
        state,
        Some(&worker.user_id),
        "job_result",
        "job",
        Some(job_id),
        json!({"inserted": inserted}),
        req,
    );
    Response::ok_json(json!({"ok": true, "inserted": inserted}))
}

fn worker_artifact(req: &Request, state: &AppState, sha256: &str) -> Response {
    if let Err(response) = require_worker(req, state) {
        return response;
    }
    if sha256.len() != 64 || !sha256.bytes().all(|byte| byte.is_ascii_hexdigit()) {
        return Response::error(404, "not_found", "Artifact not found");
    }
    match std::fs::read(state.artifacts_dir.join(sha256)) {
        Ok(body) => Response::file("application/octet-stream", body),
        Err(_) => Response::error(404, "not_found", "Artifact not found"),
    }
}

fn admin_list_users(req: &Request, state: &AppState) -> Response {
    if let Err(response) = require_admin(req, state) {
        return response;
    }
    match state.db.list_users() {
        Ok(users) => Response::ok_json(json!({"users": users})),
        Err(error) => internal(error),
    }
}

fn admin_approve_user(req: &Request, state: &AppState, user_id: &str) -> Response {
    let admin = match require_admin(req, state) {
        Ok(admin) => admin,
        Err(response) => return response,
    };
    if let Err(response) = admin_action_allowed(state, &admin) {
        return response;
    }
    if let Err(error) = state.db.approve_user_by_id(user_id, auth::now()) {
        return Response::error(404, "not_found", &error.to_string());
    }
    audit(
        state,
        Some(&admin.id),
        "user_approved",
        "user",
        Some(user_id),
        json!({}),
        req,
    );
    Response::ok_json(json!({"ok": true}))
}

fn admin_suspend_user(req: &Request, state: &AppState, user_id: &str) -> Response {
    let admin = match require_admin(req, state) {
        Ok(admin) => admin,
        Err(response) => return response,
    };
    if let Err(response) = admin_action_allowed(state, &admin) {
        return response;
    }
    if let Err(error) = state.db.suspend_user_by_id(user_id, auth::now()) {
        return Response::error(404, "not_found", &error.to_string());
    }
    audit(
        state,
        Some(&admin.id),
        "user_suspended",
        "user",
        Some(user_id),
        json!({}),
        req,
    );
    Response::ok_json(json!({"ok": true}))
}

fn admin_list_applications(req: &Request, state: &AppState) -> Response {
    if let Err(response) = require_admin(req, state) {
        return response;
    }
    match state.db.list_applications() {
        Ok(applications) => Response::ok_json(json!({"applications": applications})),
        Err(error) => internal(error),
    }
}

fn admin_review_application(
    req: &Request,
    state: &AppState,
    application_id: &str,
    status: &str,
) -> Response {
    let admin = match require_admin(req, state) {
        Ok(admin) => admin,
        Err(response) => return response,
    };
    if let Err(response) = admin_action_allowed(state, &admin) {
        return response;
    }
    if let Err(error) = state
        .db
        .review_application(application_id, status, &admin.id, auth::now())
    {
        return Response::error(404, "not_found", &error.to_string());
    }
    audit(
        state,
        Some(&admin.id),
        "application_reviewed",
        "application",
        Some(application_id),
        json!({"status": status}),
        req,
    );
    Response::ok_json(json!({"ok": true}))
}

fn admin_list_workers(req: &Request, state: &AppState) -> Response {
    if let Err(response) = require_admin(req, state) {
        return response;
    }
    match state.db.list_workers(None) {
        Ok(workers) => Response::ok_json(json!({"workers": workers})),
        Err(error) => internal(error),
    }
}

fn admin_revoke_worker(req: &Request, state: &AppState, worker_id: &str) -> Response {
    let admin = match require_admin(req, state) {
        Ok(admin) => admin,
        Err(response) => return response,
    };
    if let Err(response) = admin_action_allowed(state, &admin) {
        return response;
    }
    if let Err(error) = state.db.revoke_worker(worker_id, auth::now()) {
        return Response::error(404, "not_found", &error.to_string());
    }
    audit(
        state,
        Some(&admin.id),
        "worker_revoked",
        "worker",
        Some(worker_id),
        json!({}),
        req,
    );
    Response::ok_json(json!({"ok": true}))
}

fn admin_list_jobs(req: &Request, state: &AppState) -> Response {
    if let Err(response) = require_admin(req, state) {
        return response;
    }
    match state.db.list_jobs() {
        Ok(jobs) => Response::ok_json(json!({"jobs": jobs})),
        Err(error) => internal(error),
    }
}

fn admin_create_job(req: &Request, state: &AppState) -> Response {
    let admin = match require_admin(req, state) {
        Ok(admin) => admin,
        Err(response) => return response,
    };
    if let Err(response) = admin_action_allowed(state, &admin) {
        return response;
    }
    let manifest: Manifest = match req.json() {
        Ok(manifest) => manifest,
        Err(response) => return response,
    };
    store_signed_job(&admin, state, req, manifest)
}

fn store_signed_job(
    admin: &SessionUser,
    state: &AppState,
    req: &Request,
    mut manifest: Manifest,
) -> Response {
    let now = auth::now();
    if manifest.job_id.trim().is_empty() {
        manifest.job_id = auth::new_id();
    }
    if manifest.manifest_version == 0 {
        manifest.manifest_version = jeff_compute_protocol::PROTOCOL_VERSION;
    }
    if manifest.created_at == 0 {
        manifest.created_at = now;
    }
    if manifest.expires_at == 0 {
        manifest.expires_at = now + 3600;
    }
    if manifest.lease_seconds == 0 {
        manifest.lease_seconds = LEASE_SECS as u64;
    }
    manifest.key_id = state.key_id.clone();
    manifest.signature = None;

    if let Err(error) = manifest.validate_basic(now) {
        return Response::error(422, "invalid_manifest", &error.to_string());
    }
    if let Err(error) = manifest.sign(&state.signing_key) {
        return internal(error);
    }
    let json = match serde_json::to_string(&manifest) {
        Ok(json) => json,
        Err(error) => return internal(error),
    };
    let hash = match manifest.manifest_hash_hex() {
        Ok(hash) => hash,
        Err(error) => return internal(error),
    };
    let signature = manifest.signature.clone().unwrap_or_default();
    if let Err(error) = state.db.create_job(
        &manifest.job_id,
        &json,
        &hash,
        &signature,
        &state.key_id,
        &manifest.job_type,
        manifest.campaign_id.as_deref(),
        manifest.expires_at,
        now,
    ) {
        return internal(error);
    }
    audit(
        state,
        Some(&admin.id),
        "job_created",
        "job",
        Some(&manifest.job_id),
        json!({"job_type": manifest.job_type}),
        req,
    );
    Response::ok_json(json!({
        "job_id": manifest.job_id,
        "manifest_hash": hash,
    }))
}

#[derive(Deserialize)]
struct EvalCatalog {
    #[serde(default = "default_model_id")]
    model_id: String,
    model_sha256: String,
    config_sha256: String,
    tokenizer_sha256: String,
    #[serde(default)]
    executor_sha256: HashMap<String, String>,
    splits: HashMap<String, EvalSplit>,
}

fn default_model_id() -> String {
    "jeff-v3".into()
}

#[derive(Deserialize)]
struct EvalSplit {
    manifest_sha256: String,
    shards: Vec<EvalShard>,
    #[serde(default)]
    reference: Option<EvalReference>,
}

#[derive(Deserialize)]
struct EvalReference {
    windows: usize,
    sample_sha256: String,
}

#[derive(Deserialize)]
struct EvalShard {
    name: String,
    sha256: String,
}

#[derive(Deserialize)]
struct EvalJobBody {
    #[serde(default = "default_eval_split")]
    split: String,
    #[serde(default = "default_eval_windows")]
    windows: usize,
    #[serde(default = "default_eval_batch_size")]
    batch_size: usize,
}

fn default_eval_split() -> String {
    "validation".into()
}

fn default_eval_windows() -> usize {
    512
}

fn default_eval_batch_size() -> usize {
    8
}

fn is_sha256(value: &str) -> bool {
    value.len() == 64 && value.bytes().all(|byte| byte.is_ascii_hexdigit())
}

fn admin_create_eval_job(req: &Request, state: &AppState) -> Response {
    let admin = match require_admin(req, state) {
        Ok(admin) => admin,
        Err(response) => return response,
    };
    if let Err(response) = admin_action_allowed(state, &admin) {
        return response;
    }
    let body: EvalJobBody = match req.json() {
        Ok(body) => body,
        Err(response) => return response,
    };
    if body.windows == 0 || body.windows > 20_000 {
        return Response::error(422, "invalid_windows", "windows must be between 1 and 20000");
    }
    if body.batch_size == 0 || body.batch_size > 64 {
        return Response::error(
            422,
            "invalid_batch_size",
            "batch_size must be between 1 and 64",
        );
    }

    let catalog_path = state.artifacts_dir.join("eval_v1.json");
    let catalog_text = match std::fs::read_to_string(&catalog_path) {
        Ok(text) => text,
        Err(error) => {
            tracing::error!(%error, "eval artifact catalog missing");
            return Response::error(
                503,
                "artifacts_not_ready",
                "Evaluation artifacts have not been synced",
            );
        }
    };
    let catalog: EvalCatalog = match serde_json::from_str(&catalog_text) {
        Ok(catalog) => catalog,
        Err(error) => return internal(error),
    };
    let split = match catalog.splits.get(&body.split) {
        Some(split) => split,
        None => {
            return Response::error(422, "unknown_split", "Unknown evaluation split");
        }
    };

    let mut hashes = vec![
        &catalog.model_sha256,
        &catalog.config_sha256,
        &catalog.tokenizer_sha256,
        &split.manifest_sha256,
    ];
    hashes.extend(split.shards.iter().map(|shard| &shard.sha256));
    hashes.extend(catalog.executor_sha256.values());
    if hashes.iter().any(|hash| !is_sha256(hash)) {
        return Response::error(
            503,
            "artifacts_not_ready",
            "Evaluation artifact catalog contains an invalid hash",
        );
    }

    let shards: Vec<Value> = split
        .shards
        .iter()
        .map(|shard| json!({"name": shard.name, "sha256": shard.sha256}))
        .collect();
    let manifest = Manifest {
        manifest_version: jeff_compute_protocol::PROTOCOL_VERSION,
        job_id: auth::new_id(),
        job_type: "eval.v1".into(),
        campaign_id: None,
        created_at: auth::now(),
        expires_at: auth::now() + 3600,
        lease_seconds: LEASE_SECS as u64,
        model: Some(ArtifactRef {
            id: catalog.model_id.clone(),
            artifact_sha256: catalog.model_sha256.clone(),
        }),
        dataset: Some(ArtifactRef {
            id: format!("wikitext103-{}", body.split),
            artifact_sha256: split.manifest_sha256.clone(),
        }),
        config: json!({
            "split": body.split,
            "windows": body.windows,
            "batch_size": body.batch_size,
            "seed": 7,
            "model_config_sha256": catalog.config_sha256,
            "tokenizer_sha256": catalog.tokenizer_sha256,
            "executor_sha256": catalog.executor_sha256,
            "dataset_manifest_sha256": split.manifest_sha256,
            "dataset_shards": shards,
            "expected_windows": split
                .reference
                .as_ref()
                .map(|reference| reference.windows)
                .unwrap_or(body.windows),
            "expected_sample_sha256": split
                .reference
                .as_ref()
                .map(|reference| reference.sample_sha256.clone()),
        }),
        requirements: Requirements {
            cpu_cores: 2,
            ram_mb: 2048,
            disk_mb: 1024,
            ..Default::default()
        },
        limits: Limits {
            wall_sec: 1800,
            cpu_cores: 4,
            ram_mb: 4096,
            disk_mb: 2048,
            ..Default::default()
        },
        outputs: vec![OutputSpec {
            name: "result.json".into(),
            max_bytes: 1_048_576,
            schema: "eval-result.v1".into(),
        }],
        key_id: String::new(),
        signature: None,
    };
    store_signed_job(&admin, state, req, manifest)
}

fn admin_cancel_job(req: &Request, state: &AppState, job_id: &str) -> Response {
    let admin = match require_admin(req, state) {
        Ok(admin) => admin,
        Err(response) => return response,
    };
    if let Err(response) = admin_action_allowed(state, &admin) {
        return response;
    }
    if let Err(error) = state.db.cancel_job(job_id, auth::now()) {
        return Response::error(409, "invalid_state", &error.to_string());
    }
    audit(
        state,
        Some(&admin.id),
        "job_cancelled",
        "job",
        Some(job_id),
        json!({}),
        req,
    );
    Response::ok_json(json!({"ok": true}))
}

#[derive(Deserialize)]
struct VerifyBody {
    passed: bool,
}

fn verify_eval_result(state: &AppState, job_id: &str) -> Result<(), String> {
    let manifest_json = state
        .db
        .job_manifest(job_id)
        .map_err(|error| error.to_string())?
        .ok_or_else(|| "job not found".to_string())?;
    let manifest: Manifest =
        serde_json::from_str(&manifest_json).map_err(|error| error.to_string())?;
    if manifest.job_type != "eval.v1" {
        return Ok(());
    }

    let metrics_json = state
        .db
        .job_result_metrics(job_id)
        .map_err(|error| error.to_string())?
        .ok_or_else(|| "no result to verify".to_string())?;
    let result: Value =
        serde_json::from_str(&metrics_json).map_err(|error| error.to_string())?;

    if let Some(expected) = manifest.config["expected_windows"].as_u64() {
        if result["metrics"]["windows"].as_u64() != Some(expected) {
            return Err("sample window count does not match the reference".into());
        }
    }
    if let Some(expected) = manifest.config["expected_sample_sha256"].as_str() {
        if result["metrics"]["sample_sha256"].as_str() != Some(expected) {
            return Err("sample digest does not match the reference".into());
        }
    }
    if result["split"].as_str() != manifest.config["split"].as_str() {
        return Err("result split does not match the job".into());
    }
    if result["model_sha256"].as_str()
        != manifest.model.as_ref().map(|model| model.artifact_sha256.as_str())
    {
        return Err("result model hash does not match the job".into());
    }
    if let Some(expected) = manifest.config["tokenizer_sha256"].as_str() {
        if result["tokenizer_sha256"].as_str() != Some(expected) {
            return Err("result tokenizer hash does not match the job".into());
        }
    }
    let bits_per_byte = result["metrics"]["bits_per_byte"]
        .as_f64()
        .ok_or_else(|| "result is missing bits_per_byte".to_string())?;
    if !bits_per_byte.is_finite() || bits_per_byte <= 0.0 || bits_per_byte >= 20.0 {
        return Err("bits_per_byte is outside the plausible range".into());
    }
    Ok(())
}

fn admin_verify_job(req: &Request, state: &AppState, job_id: &str) -> Response {
    let admin = match require_admin(req, state) {
        Ok(admin) => admin,
        Err(response) => return response,
    };
    if let Err(response) = admin_action_allowed(state, &admin) {
        return response;
    }
    let body: VerifyBody = match req.json() {
        Ok(body) => body,
        Err(response) => return response,
    };
    if body.passed {
        if let Err(reason) = verify_eval_result(state, job_id) {
            audit(
                state,
                Some(&admin.id),
                "job_verification_failed",
                "job",
                Some(job_id),
                json!({"reason": reason}),
                req,
            );
            return Response::error(409, "verification_failed", &reason);
        }
    }
    let verified_seconds = match state.db.verify_result(job_id, body.passed, auth::now()) {
        Ok(seconds) => seconds,
        Err(error) => return Response::error(409, "invalid_result", &error.to_string()),
    };
    audit(
        state,
        Some(&admin.id),
        "job_verified",
        "job",
        Some(job_id),
        json!({"passed": body.passed, "verified_seconds": verified_seconds}),
        req,
    );
    Response::ok_json(json!({
        "ok": true,
        "verified_seconds": verified_seconds,
    }))
}

fn admin_list_audit(req: &Request, state: &AppState) -> Response {
    if let Err(response) = require_admin(req, state) {
        return response;
    }
    match state.db.list_audit(200) {
        Ok(rows) => Response::ok_json(json!({"audit": rows})),
        Err(error) => internal(error),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::db::Db;
    use ed25519_dalek::{Signer, SigningKey};
    use rand_core::OsRng;
    use std::collections::HashMap;
    use std::path::Path;

    fn test_state() -> (tempfile::TempDir, AppState) {
        let dir = tempfile::tempdir().unwrap();
        let db = Db::open(dir.path().join("test.db")).unwrap();
        let key = SigningKey::generate(&mut OsRng);
        let web_dir = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../web");
        let artifacts_dir = dir.path().join("artifacts");
        std::fs::create_dir_all(&artifacts_dir).unwrap();
        (
            dir,
            AppState::new(
                db,
                web_dir,
                artifacts_dir,
                key,
                "coord-test".into(),
                false,
            ),
        )
    }

    fn request(method: &str, path: &str, cookie: Option<&str>, body: &str) -> Request {
        let mut headers = HashMap::new();
        if let Some(token) = cookie {
            headers.insert("cookie".into(), format!("{}={token}", auth::SESSION_COOKIE));
        }
        Request {
            method: method.into(),
            path: path.into(),
            headers,
            body: body.as_bytes().to_vec(),
            remote_ip: "127.0.0.1".into(),
        }
    }

    fn call(state: &AppState, request: Request) -> Response {
        handle(&request, state)
    }

    fn body_json(response: &Response) -> Value {
        serde_json::from_slice(&response.body).unwrap()
    }

    fn token_from(response: &Response) -> String {
        let cookie = response.set_cookie.as_ref().expect("session cookie");
        let first = cookie.split(';').next().unwrap();
        first
            .strip_prefix(&format!("{}=", auth::SESSION_COOKIE))
            .unwrap()
            .to_string()
    }

    fn worker_request(
        worker_id: &str,
        key: &SigningKey,
        method: &str,
        path: &str,
        body: &str,
    ) -> Request {
        let timestamp = auth::now().to_string();
        let nonce = auth::random_token_hex();
        let message =
            worker_auth::signing_message(method, path, body.as_bytes(), &timestamp, &nonce);
        let signature = B64.encode(key.sign(message.as_bytes()).to_bytes());
        let mut headers = HashMap::new();
        headers.insert("x-jeff-worker".into(), worker_id.into());
        headers.insert("x-jeff-timestamp".into(), timestamp);
        headers.insert("x-jeff-nonce".into(), nonce);
        headers.insert("x-jeff-signature".into(), signature);
        Request {
            method: method.into(),
            path: path.into(),
            headers,
            body: body.as_bytes().to_vec(),
            remote_ip: "127.0.0.1".into(),
        }
    }

    #[test]
    fn end_to_end_pilot_flow() {
        let (_dir, state) = test_state();
        state
            .db
            .create_user("admin", "admin-password-123", "admin", "approved")
            .unwrap();
        state
            .db
            .create_user("ada", "ada-password-123", "contributor", "pending")
            .unwrap();

        let admin_login = call(
            &state,
            request(
                "POST",
                "/api/login",
                None,
                r#"{"username":"admin","password":"admin-password-123"}"#,
            ),
        );
        assert_eq!(admin_login.status, 200);
        let admin_token = token_from(&admin_login);

        let pending_login = call(
            &state,
            request(
                "POST",
                "/api/login",
                None,
                r#"{"username":"ada","password":"ada-password-123"}"#,
            ),
        );
        assert_eq!(pending_login.status, 200);
        let ada_pending_token = token_from(&pending_login);

        let pending_dashboard = call(
            &state,
            request("GET", "/api/dashboard", Some(&ada_pending_token), ""),
        );
        assert_eq!(pending_dashboard.status, 403);

        let application = call(
            &state,
            request(
                "POST",
                "/api/application",
                Some(&ada_pending_token),
                r#"{"message":"I have a spare Linux desktop."}"#,
            ),
        );
        assert_eq!(application.status, 200);
        let application_id = body_json(&application)["application"]["id"]
            .as_str()
            .unwrap()
            .to_string();

        let applications = call(
            &state,
            request("GET", "/api/admin/applications", Some(&admin_token), ""),
        );
        assert_eq!(applications.status, 200);
        assert!(body_json(&applications)["applications"]
            .as_array()
            .unwrap()
            .iter()
            .any(|app| app["id"] == application_id));

        let review = call(
            &state,
            request(
                "POST",
                &format!("/api/admin/applications/{application_id}/approve"),
                Some(&admin_token),
                "",
            ),
        );
        assert_eq!(review.status, 200);

        let ada_login = call(
            &state,
            request(
                "POST",
                "/api/login",
                None,
                r#"{"username":"ada","password":"ada-password-123"}"#,
            ),
        );
        assert_eq!(ada_login.status, 200);
        let ada_token = token_from(&ada_login);

        let approved_me = call(
            &state,
            request("GET", "/api/me", Some(&ada_pending_token), ""),
        );
        assert_eq!(approved_me.status, 200);
        assert_eq!(body_json(&approved_me)["user"]["status"], "approved");

        let approved_dashboard = call(
            &state,
            request("GET", "/api/dashboard", Some(&ada_pending_token), ""),
        );
        assert_eq!(approved_dashboard.status, 200);

        let pairing = call(
            &state,
            request(
                "POST",
                "/api/workers/pairing-code",
                Some(&ada_token),
                r#"{"name":"test-linux"}"#,
            ),
        );
        assert_eq!(pairing.status, 200);
        let pairing_code = body_json(&pairing)["code"].as_str().unwrap().to_string();

        let worker_key = SigningKey::generate(&mut OsRng);
        let public_key = B64.encode(worker_key.verifying_key().to_bytes());
        let register_body = json!({
            "code": pairing_code,
            "name": "test-linux",
            "public_key": public_key,
            "platform": "linux",
            "arch": "x86_64",
            "hardware": {
                "cpu_model": "test cpu",
                "cpu_cores": 4,
                "ram_mb": 4096,
                "gpu": [],
                "os_version": "test",
                "probe_version": "1"
            }
        })
        .to_string();
        let register = call(
            &state,
            request("POST", "/api/worker/register", None, &register_body),
        );
        assert_eq!(register.status, 200);
        let worker_id = body_json(&register)["worker_id"]
            .as_str()
            .unwrap()
            .to_string();

        let payload = b"artifact-bytes";
        let artifact_sha = auth::sha256_hex(payload);
        std::fs::write(state.artifacts_dir.join(&artifact_sha), payload).unwrap();
        let artifact = call(
            &state,
            worker_request(
                &worker_id,
                &worker_key,
                "GET",
                &format!("/api/worker/artifacts/{artifact_sha}"),
                "",
            ),
        );
        assert_eq!(artifact.status, 200);
        assert_eq!(artifact.body, payload);
        let missing_sha = "0".repeat(64);
        let missing = call(
            &state,
            worker_request(
                &worker_id,
                &worker_key,
                "GET",
                &format!("/api/worker/artifacts/{missing_sha}"),
                "",
            ),
        );
        assert_eq!(missing.status, 404);

        let job_body = json!({
            "job_type": "benchmark.v1",
            "config": {"duration_sec": 1},
            "limits": {"wall_sec": 600, "cpu_cores": 1, "ram_mb": 512, "disk_mb": 100},
            "outputs": [{"name": "result.json", "max_bytes": 1024, "schema": "benchmark-result.v1"}]
        })
        .to_string();
        let create_job = call(
            &state,
            request("POST", "/api/admin/jobs", Some(&admin_token), &job_body),
        );
        assert_eq!(create_job.status, 200);
        let job_id = body_json(&create_job)["job_id"]
            .as_str()
            .unwrap()
            .to_string();

        let poll_body = r#"{"capabilities":["benchmark.v1"]}"#;
        let poll_request = worker_request(
            &worker_id,
            &worker_key,
            "POST",
            "/api/worker/poll",
            poll_body,
        );
        let mut tampered = poll_request.clone();
        tampered.body = br#"{"capabilities":["eval.v1"]}"#.to_vec();
        assert_eq!(call(&state, tampered).status, 401);

        let poll = call(&state, poll_request.clone());
        assert_eq!(poll.status, 200);
        let attempt_id = body_json(&poll)["job"]["attempt_id"]
            .as_str()
            .unwrap()
            .to_string();
        assert!(!body_json(&poll)["job"]["manifest"]["signature"]
            .as_str()
            .unwrap()
            .is_empty());
        assert_eq!(call(&state, poll_request).status, 401, "nonce replay");

        let heartbeat = call(
            &state,
            worker_request(
                &worker_id,
                &worker_key,
                "POST",
                "/api/worker/heartbeat",
                &json!({"job_id": job_id, "attempt_id": attempt_id}).to_string(),
            ),
        );
        assert_eq!(heartbeat.status, 200);

        let accept = call(
            &state,
            worker_request(
                &worker_id,
                &worker_key,
                "POST",
                &format!("/api/worker/jobs/{job_id}/accept"),
                &json!({"attempt_id": attempt_id}).to_string(),
            ),
        );
        assert_eq!(accept.status, 200);

        let progress = call(
            &state,
            worker_request(
                &worker_id,
                &worker_key,
                "POST",
                &format!("/api/worker/jobs/{job_id}/progress"),
                &json!({"attempt_id": attempt_id, "progress": {"step": 1}}).to_string(),
            ),
        );
        assert_eq!(progress.status, 200);

        let result_body = json!({
            "attempt_id": attempt_id,
            "metrics": {"cpu_score": 1.0}
        })
        .to_string();
        let result = call(
            &state,
            worker_request(
                &worker_id,
                &worker_key,
                "POST",
                &format!("/api/worker/jobs/{job_id}/result"),
                &result_body,
            ),
        );
        assert_eq!(result.status, 200);
        assert_eq!(body_json(&result)["inserted"], true);

        let duplicate = call(
            &state,
            worker_request(
                &worker_id,
                &worker_key,
                "POST",
                &format!("/api/worker/jobs/{job_id}/result"),
                &result_body,
            ),
        );
        assert_eq!(duplicate.status, 200);
        assert_eq!(body_json(&duplicate)["inserted"], false);

        let verify = call(
            &state,
            request(
                "POST",
                &format!("/api/admin/jobs/{job_id}/verify"),
                Some(&admin_token),
                r#"{"passed":true}"#,
            ),
        );
        assert_eq!(verify.status, 200);
        assert!(body_json(&verify)["verified_seconds"].as_i64().unwrap() >= 0);

        let dashboard = call(
            &state,
            request("GET", "/api/dashboard", Some(&ada_token), ""),
        );
        assert_eq!(dashboard.status, 200);
        let dashboard_json = body_json(&dashboard);
        assert_eq!(dashboard_json["rank"], "Seeder");
        assert_eq!(dashboard_json["contributions"], 1);
        assert_eq!(dashboard_json["next_rank"], "Computer");
        assert_eq!(dashboard_json["next_rank_hours"], 10);

        let leaderboard = call(
            &state,
            request("GET", "/api/leaderboard", Some(&ada_token), ""),
        );
        assert_eq!(leaderboard.status, 200);
        assert!(body_json(&leaderboard)["leaders"]
            .as_array()
            .unwrap()
            .iter()
            .any(|row| row["username"] == "ada" && row["rank"] == "Seeder"));

        let second_body = json!({
            "job_type": "benchmark.v1",
            "config": {"duration_sec": 2},
            "limits": {"wall_sec": 600, "cpu_cores": 1, "ram_mb": 512, "disk_mb": 100}
        })
        .to_string();
        let second = call(
            &state,
            request("POST", "/api/admin/jobs", Some(&admin_token), &second_body),
        );
        assert_eq!(second.status, 200);
        let second_id = body_json(&second)["job_id"].as_str().unwrap().to_string();

        let poll_second = call(
            &state,
            worker_request(
                &worker_id,
                &worker_key,
                "POST",
                "/api/worker/poll",
                poll_body,
            ),
        );
        assert_eq!(poll_second.status, 200);
        state.db.expire_leases(auth::now() + 1000).unwrap();
        let second_job = state
            .db
            .list_jobs()
            .unwrap()
            .into_iter()
            .find(|job| job.id == second_id)
            .unwrap();
        assert_eq!(second_job.state, "QUEUED");
    }

    #[test]
    fn eval_job_uses_synced_catalog() {
        let (_dir, state) = test_state();
        state
            .db
            .create_user("admin", "admin-password-123", "admin", "approved")
            .unwrap();
        let login = call(
            &state,
            request(
                "POST",
                "/api/login",
                None,
                r#"{"username":"admin","password":"admin-password-123"}"#,
            ),
        );
        assert_eq!(login.status, 200);
        let token = token_from(&login);

        let missing = call(
            &state,
            request(
                "POST",
                "/api/admin/jobs/eval",
                Some(&token),
                r#"{"split":"validation"}"#,
            ),
        );
        assert_eq!(missing.status, 503);

        let sha = "a".repeat(64);
        let catalog = json!({
            "model_id": "jeff-v3",
            "model_sha256": &sha,
            "config_sha256": &sha,
            "tokenizer_sha256": &sha,
            "executor_sha256": {"linux": &sha},
            "splits": {
                "validation": {
                    "manifest_sha256": &sha,
                    "shards": [{"name": "shard_0000.bin", "sha256": &sha}]
                }
            }
        });
        std::fs::write(
            state.artifacts_dir.join("eval_v1.json"),
            catalog.to_string(),
        )
        .unwrap();

        let created = call(
            &state,
            request(
                "POST",
                "/api/admin/jobs/eval",
                Some(&token),
                r#"{"split":"validation","windows":512,"batch_size":8}"#,
            ),
        );
        assert_eq!(created.status, 200);
        let job_id = body_json(&created)["job_id"].as_str().unwrap().to_string();
        let job = state
            .db
            .list_jobs()
            .unwrap()
            .into_iter()
            .find(|job| job.id == job_id)
            .unwrap();
        assert_eq!(job.job_type, "eval.v1");

        let unknown = call(
            &state,
            request(
                "POST",
                "/api/admin/jobs/eval",
                Some(&token),
                r#"{"split":"nope"}"#,
            ),
        );
        assert_eq!(unknown.status, 422);
    }

    #[test]
    fn temporary_password_must_be_changed() {
        let (_dir, state) = test_state();
        state
            .db
            .create_user_full(
                "eve",
                "temp-password-123",
                "contributor",
                "approved",
                true,
            )
            .unwrap();

        let login = call(
            &state,
            request(
                "POST",
                "/api/login",
                None,
                r#"{"username":"eve","password":"temp-password-123"}"#,
            ),
        );
        assert_eq!(login.status, 200);
        let token = token_from(&login);

        let blocked = call(
            &state,
            request("GET", "/api/dashboard", Some(&token), ""),
        );
        assert_eq!(blocked.status, 403);
        assert_eq!(
            body_json(&blocked)["error"]["code"],
            "password_change_required"
        );

        let me = call(&state, request("GET", "/api/me", Some(&token), ""));
        assert_eq!(me.status, 200);
        assert_eq!(body_json(&me)["user"]["must_change_password"], true);

        let weak = call(
            &state,
            request(
                "POST",
                "/api/password",
                Some(&token),
                r#"{"current_password":"temp-password-123","new_password":"short"}"#,
            ),
        );
        assert_eq!(weak.status, 400);

        let change = call(
            &state,
            request(
                "POST",
                "/api/password",
                Some(&token),
                r#"{"current_password":"temp-password-123","new_password":"new-password-1234"}"#,
            ),
        );
        assert_eq!(change.status, 200);
        let new_token = token_from(&change);

        let old = call(
            &state,
            request("GET", "/api/dashboard", Some(&token), ""),
        );
        assert_eq!(old.status, 401, "old session must be revoked");

        let ok = call(
            &state,
            request("GET", "/api/dashboard", Some(&new_token), ""),
        );
        assert_eq!(ok.status, 200);
        assert_eq!(body_json(&ok)["rank"], "Unranked");
    }
}
