use std::path::PathBuf;
use std::sync::Arc;
use std::thread;
use std::time::Duration;

use clap::Parser;
use jeff_compute_coordinator::app::{load_or_create_signing_key, AppState};
use jeff_compute_coordinator::auth;
use jeff_compute_coordinator::db::Db;
use jeff_compute_coordinator::http;

#[derive(Parser)]
#[command(name = "jeff-coordinator", about = "Jeff Compute coordinator")]
struct Args {
    /// Address to bind (nginx proxies /compute here).
    #[arg(long, default_value = "127.0.0.1:8090")]
    bind: String,

    /// SQLite database path.
    #[arg(long, default_value = "data/compute.db")]
    db: PathBuf,

    /// Static web directory.
    #[arg(long, default_value = "web")]
    web: PathBuf,

    /// Content-addressed artifact directory (files named by SHA-256).
    #[arg(long, default_value = "data/artifacts")]
    artifacts: PathBuf,

    /// Ed25519 manifest signing key.
    #[arg(long, default_value = "data/coordinator.key")]
    signing_key: PathBuf,

    /// Disable the Secure cookie flag for local HTTP testing only.
    #[arg(long)]
    insecure_cookies: bool,
}

fn main() -> anyhow::Result<()> {
    tracing_subscriber::fmt()
        .with_env_filter(
            tracing_subscriber::EnvFilter::try_from_default_env().unwrap_or_else(|_| "info".into()),
        )
        .init();

    let args = Args::parse();
    let db = Db::open(&args.db)?;
    let (signing_key, key_id) = load_or_create_signing_key(&args.signing_key)?;
    let state = Arc::new(AppState::new(
        db,
        args.web,
        args.artifacts,
        signing_key,
        key_id,
        !args.insecure_cookies,
    ));
    tracing::info!(db = %args.db.display(), "database ready");

    let maintenance = Arc::clone(&state);
    thread::spawn(move || loop {
        thread::sleep(Duration::from_secs(10));
        let now = auth::now();
        if let Err(error) = maintenance.db.expire_leases(now) {
            tracing::warn!(%error, "lease expiry failed");
        }
        if let Err(error) = maintenance.db.cleanup(now) {
            tracing::warn!(%error, "cleanup failed");
        }
    });

    http::serve(state, &args.bind)
}
