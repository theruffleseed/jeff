//! Process-wide coordinator state.

use std::collections::HashMap;
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use std::time::{Duration, Instant};

use anyhow::{Context, Result};
use base64::engine::general_purpose::STANDARD as B64;
use base64::Engine as _;
use ed25519_dalek::SigningKey;
use rand_core::OsRng;

use crate::auth;
use crate::db::Db;

pub struct AppState {
    pub db: Db,
    pub web_dir: PathBuf,
    pub artifacts_dir: PathBuf,
    pub signing_key: SigningKey,
    pub key_id: String,
    pub secure_cookies: bool,
    pub login_limiter: RateLimiter,
    pub action_limiter: RateLimiter,
}

impl AppState {
    pub fn new(
        db: Db,
        web_dir: PathBuf,
        artifacts_dir: PathBuf,
        signing_key: SigningKey,
        key_id: String,
        secure_cookies: bool,
    ) -> Self {
        Self {
            db,
            web_dir,
            artifacts_dir,
            signing_key,
            key_id,
            secure_cookies,
            login_limiter: RateLimiter::default(),
            action_limiter: RateLimiter::default(),
        }
    }

    pub fn verifying_key_b64(&self) -> String {
        B64.encode(self.signing_key.verifying_key().to_bytes())
    }
}

pub fn load_or_create_signing_key(path: &Path) -> Result<(SigningKey, String)> {
    if path.exists() {
        let text = fs::read_to_string(path)
            .with_context(|| format!("reading signing key {}", path.display()))?;
        let bytes = B64
            .decode(text.trim())
            .context("signing key is not valid base64")?;
        let seed: [u8; 32] = bytes
            .try_into()
            .map_err(|_| anyhow::anyhow!("signing key must be 32 bytes"))?;
        let key = SigningKey::from_bytes(&seed);
        let key_id = key_id_for(&key);
        return Ok((key, key_id));
    }

    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent)?;
    }
    let key = SigningKey::generate(&mut OsRng);
    let encoded = B64.encode(key.to_bytes());
    fs::write(path, encoded).with_context(|| format!("writing signing key {}", path.display()))?;
    restrict_permissions(path)?;
    let key_id = key_id_for(&key);
    Ok((key, key_id))
}

fn key_id_for(key: &SigningKey) -> String {
    let hex = auth::hex(&key.verifying_key().to_bytes());
    format!("coord-{}", &hex[..16])
}

#[cfg(unix)]
fn restrict_permissions(path: &Path) -> Result<()> {
    use std::os::unix::fs::PermissionsExt;
    fs::set_permissions(path, fs::Permissions::from_mode(0o600))?;
    Ok(())
}

#[cfg(not(unix))]
fn restrict_permissions(_path: &Path) -> Result<()> {
    Ok(())
}

#[derive(Default)]
pub struct RateLimiter {
    buckets: Mutex<HashMap<String, Bucket>>,
}

struct Bucket {
    window: Instant,
    count: u32,
}

impl RateLimiter {
    pub fn allow(&self, key: &str, limit: u32, window: Duration) -> bool {
        let mut buckets = self.buckets.lock().expect("rate limiter poisoned");
        let now = Instant::now();
        let bucket = buckets.entry(key.to_string()).or_insert(Bucket {
            window: now,
            count: 0,
        });
        if now.duration_since(bucket.window) >= window {
            bucket.window = now;
            bucket.count = 0;
        }
        if bucket.count >= limit {
            return false;
        }
        bucket.count += 1;
        true
    }
}

#[cfg(test)]
pub fn test_state(db: Db, web_dir: PathBuf, artifacts_dir: PathBuf) -> AppState {
    let key = SigningKey::generate(&mut OsRng);
    AppState::new(
        db,
        web_dir,
        artifacts_dir,
        key,
        "coord-test".into(),
        false,
    )
}
