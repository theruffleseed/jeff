//! Jeff Compute worker.
//!
//! Outbound-only: pairing, hardware probe, signed polling, benchmark execution,
//! and result upload. The worker never listens on a port and never runs a
//! shell command from the coordinator.

use std::io::Read;
use std::path::{Path, PathBuf};
use std::process::{Command as ProcessCommand, Stdio};
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};

use anyhow::{bail, Context, Result};
use base64::engine::general_purpose::STANDARD as B64;
use base64::Engine as _;
use clap::{Parser, Subcommand};
use ed25519_dalek::{Signer, SigningKey, VerifyingKey};
use jeff_compute_protocol::{Manifest, PROTOCOL_VERSION};
use rand_core::{OsRng, RngCore};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use sha2::{Digest, Sha256};
use wait_timeout::ChildExt;

#[derive(Parser)]
#[command(name = "jeff-worker", version, about = "Jeff Compute worker")]
struct Args {
    /// Local worker state file.
    #[arg(long)]
    state: Option<PathBuf>,

    #[command(subcommand)]
    command: Command,
}

#[derive(Subcommand)]
enum Command {
    /// Pair this machine using a one-time code from the dashboard.
    Pair {
        #[arg(long)]
        code: String,
        #[arg(long, default_value = "https://jeff.angy.mom/compute")]
        coordinator: String,
        #[arg(long)]
        name: Option<String>,
    },
    /// Poll and execute jobs.
    Run {
        #[arg(long, default_value_t = 15)]
        interval: u64,
        /// Poll once, then exit.
        #[arg(long)]
        once: bool,
        /// Path to the jeff-eval executor (defaults to a sibling binary).
        #[arg(long)]
        eval_bin: Option<PathBuf>,
    },
    /// Show the local worker identity.
    Status,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
struct State {
    coordinator: String,
    worker_id: String,
    name: String,
    private_key: String,
    public_key: String,
    coordinator_key: String,
    key_id: String,
    hardware_fingerprint: String,
}

fn main() -> Result<()> {
    let args = Args::parse();
    let state_path = args.state.unwrap_or_else(default_state_path);

    match args.command {
        Command::Pair {
            code,
            coordinator,
            name,
        } => pair(&state_path, &code, &coordinator, name),
        Command::Run {
            interval,
            once,
            eval_bin,
        } => run(&state_path, interval, once, eval_bin),
        Command::Status => status(&state_path),
    }
}

fn pair(state_path: &Path, code: &str, coordinator: &str, name: Option<String>) -> Result<()> {
    let key = SigningKey::generate(&mut OsRng);
    let public_key = B64.encode(key.verifying_key().to_bytes());
    let hardware = probe_hardware()?;
    let worker_name = name.unwrap_or_else(default_worker_name);
    let agent = agent();

    let body = json!({
        "code": code,
        "name": worker_name,
        "public_key": public_key,
        "platform": std::env::consts::OS,
        "arch": std::env::consts::ARCH,
        "hardware": hardware,
    });
    let url = format!("{}/api/worker/register", coordinator.trim_end_matches('/'));
    let response = agent
        .post(&url)
        .send_json(body)
        .map_err(|error| anyhow::anyhow!("pairing request failed: {error}"))?;
    let value: Value = response
        .into_json()
        .context("pairing response was not JSON")?;

    let worker_id = value["worker_id"]
        .as_str()
        .context("pairing response missing worker_id")?
        .to_string();
    let coordinator_key = value["coordinator_key"]
        .as_str()
        .context("pairing response missing coordinator_key")?
        .to_string();
    let key_id = value["key_id"]
        .as_str()
        .unwrap_or("coord-unknown")
        .to_string();

    let state = State {
        coordinator: coordinator.trim_end_matches('/').to_string(),
        worker_id: worker_id.clone(),
        name: worker_name,
        private_key: B64.encode(key.to_bytes()),
        public_key,
        coordinator_key,
        key_id,
        hardware_fingerprint: fingerprint(&hardware),
    };
    save_state(state_path, &state)?;
    println!("paired worker {worker_id} at {}", state_path.display());
    println!("coordinator {}", state.coordinator);
    Ok(())
}

fn run(state_path: &Path, interval: u64, once: bool, eval_bin: Option<PathBuf>) -> Result<()> {
    let state = load_state(state_path)?;
    let key = load_key(&state)?;
    let agent = agent();
    let eval_bin = match eval_bin {
        Some(path) => path,
        None => default_eval_bin()?,
    };
    if !eval_bin.exists() {
        eprintln!(
            "warning: eval executor not found at {}; eval.v1 jobs will be rejected",
            eval_bin.display()
        );
    }
    let capabilities = if eval_bin.exists() {
        json!(["benchmark.v1", "eval.v1"])
    } else {
        json!(["benchmark.v1"])
    };
    let poll_body = json!({"capabilities": capabilities});

    loop {
        if let Err(error) = heartbeat(&agent, &state, &key, None) {
            eprintln!("heartbeat failed: {error}");
        }

        match poll(&agent, &state, &key, &poll_body) {
            Ok(Some(job)) => {
                if let Err(error) = process_job(&agent, &state, &key, job, &eval_bin, state_path) {
                    eprintln!("job failed: {error}");
                }
                if once {
                    return Ok(());
                }
            }
            Ok(None) => {
                if once {
                    println!("no job available");
                    return Ok(());
                }
                std::thread::sleep(Duration::from_secs(interval));
            }
            Err(error) => {
                if once {
                    return Err(error);
                }
                eprintln!("poll failed: {error}");
                std::thread::sleep(Duration::from_secs(interval));
            }
        }
    }
}

fn status(state_path: &Path) -> Result<()> {
    let state = load_state(state_path)?;
    println!("worker   {}", state.worker_id);
    println!("name     {}", state.name);
    println!("coordinator {}", state.coordinator);
    println!("key id   {}", state.key_id);
    println!("fingerprint {}", state.hardware_fingerprint);
    println!("state    {}", state_path.display());
    Ok(())
}

#[derive(Debug, Deserialize)]
struct Job {
    id: String,
    attempt_id: String,
    #[allow(dead_code)]
    lease_id: String,
    manifest: Value,
}

fn poll(agent: &ureq::Agent, state: &State, key: &SigningKey, body: &Value) -> Result<Option<Job>> {
    let response = signed_post(agent, state, key, "/api/worker/poll", body)?;
    if response.status() == 204 {
        return Ok(None);
    }
    let value: Value = response.into_json().context("poll response was not JSON")?;
    let job = value.get("job").context("poll response missing job")?;
    Ok(Some(
        serde_json::from_value(job.clone()).context("invalid job payload")?,
    ))
}

fn process_job(
    agent: &ureq::Agent,
    state: &State,
    key: &SigningKey,
    job: Job,
    eval_bin: &Path,
    state_path: &Path,
) -> Result<()> {
    let manifest: Manifest =
        serde_json::from_value(job.manifest.clone()).context("invalid manifest")?;
    let coordinator_key = load_coordinator_key(state)?;

    if manifest.job_id != job.id {
        bail!("manifest job id does not match assignment");
    }
    if manifest.manifest_version != PROTOCOL_VERSION {
        reject(agent, state, key, &job, "unsupported_manifest_version")?;
        bail!("unsupported manifest version");
    }
    if let Err(error) = manifest.verify(&coordinator_key) {
        reject(agent, state, key, &job, "bad_manifest_signature")?;
        bail!("manifest signature rejected: {error}");
    }
    if let Err(error) = manifest.validate_basic(now()) {
        reject(agent, state, key, &job, "invalid_manifest")?;
        bail!("manifest validation rejected: {error}");
    }

    if let Err(error) = accept(agent, state, key, &job) {
        bail!("accept failed: {error}");
    }
    if let Err(error) = progress(agent, state, key, &job, json!({"step": 0})) {
        bail!("progress failed: {error}");
    }

    let metrics = match manifest.job_type.as_str() {
        "benchmark.v1" => run_benchmark(&manifest, state),
        "eval.v1" => run_eval(agent, state, key, &manifest, &job, eval_bin, state_path),
        other => {
            let _ = reject(agent, state, key, &job, "unsupported_job_type");
            bail!("unsupported job type: {other}");
        }
    };

    match metrics {
        Ok(metrics) => {
            progress(agent, state, key, &job, json!({"step": 1}))?;
            submit_result(agent, state, key, &job, metrics)?;
            println!("completed job {}", job.id);
            Ok(())
        }
        Err(error) => {
            let message = error.to_string();
            let reason = if message.starts_with("resource_limit") {
                "resource_limit"
            } else if message.starts_with("artifact_hash_mismatch") {
                "artifact_hash_mismatch"
            } else if message.starts_with("executor_hash_mismatch") {
                "executor_hash_mismatch"
            } else {
                "executor_failed"
            };
            let _ = reject(agent, state, key, &job, reason);
            Err(error)
        }
    }
}

fn run_benchmark(manifest: &Manifest, state: &State) -> Result<Value> {
    let configured = manifest
        .config
        .get("duration_sec")
        .and_then(Value::as_u64)
        .unwrap_or(5);
    let wall_cap = manifest.limits.wall_sec.clamp(1, 60);
    let duration = configured.clamp(1, wall_cap);
    let configured_threads = manifest
        .config
        .get("threads")
        .and_then(Value::as_u64)
        .unwrap_or(1);
    let thread_cap = manifest.limits.cpu_cores.max(1) as u64;
    let threads = configured_threads.clamp(1, thread_cap).min(8);

    let start = Instant::now();
    let mut handles = Vec::new();
    for _ in 0..threads {
        handles.push(std::thread::spawn(move || {
            let mut ops: u64 = 0;
            let mut value = 1.0f64;
            while start.elapsed() < Duration::from_secs(duration) {
                for _ in 0..10_000 {
                    value = value * 1.000_000_1 + 0.000_000_1;
                    ops += 1;
                }
            }
            (ops, std::hint::black_box(value))
        }));
    }

    let mut total_ops = 0u64;
    for handle in handles {
        let (ops, _) = handle
            .join()
            .map_err(|_| anyhow::anyhow!("benchmark thread panicked"))?;
        total_ops += ops;
    }
    let elapsed = start.elapsed().as_secs_f64().max(0.001);

    Ok(json!({
        "cpu_score": total_ops as f64 / elapsed,
        "memory_mbps": null,
        "disk_mbps": null,
        "gpu_score": null,
        "threads": threads,
        "duration_sec": duration,
        "hardware_fingerprint": state.hardware_fingerprint,
    }))
}

#[derive(Debug, Deserialize)]
struct EvalShard {
    name: String,
    sha256: String,
}

#[derive(Debug, Deserialize)]
struct EvalConfig {
    split: String,
    windows: usize,
    #[serde(default = "default_eval_batch_size")]
    batch_size: usize,
    #[serde(default)]
    seed: u64,
    model_config_sha256: String,
    tokenizer_sha256: String,
    #[serde(default)]
    executor_sha256: std::collections::HashMap<String, String>,
    dataset_manifest_sha256: String,
    dataset_shards: Vec<EvalShard>,
}

fn default_eval_batch_size() -> usize {
    8
}

fn is_sha256(value: &str) -> bool {
    value.len() == 64 && value.bytes().all(|byte| byte.is_ascii_hexdigit())
}

fn is_safe_shard_name(name: &str) -> bool {
    !name.is_empty()
        && name != "."
        && name != ".."
        && !name.contains('/')
        && !name.contains('\\')
}

fn state_dir(state_path: &Path) -> PathBuf {
    state_path
        .parent()
        .map(Path::to_path_buf)
        .unwrap_or_else(|| PathBuf::from("."))
}

fn default_eval_bin() -> Result<PathBuf> {
    let exe = std::env::current_exe().context("locating worker binary")?;
    let name = if cfg!(windows) {
        "jeff-eval.exe"
    } else {
        "jeff-eval"
    };
    Ok(exe
        .parent()
        .map(|parent| parent.join(name))
        .unwrap_or_else(|| PathBuf::from(name)))
}

struct JobHandle(#[allow(dead_code)] Option<isize>);

impl Drop for JobHandle {
    fn drop(&mut self) {
        #[cfg(windows)]
        if let Some(handle) = self.0 {
            unsafe {
                windows_sys::Win32::Foundation::CloseHandle(handle as _);
            }
        }
    }
}

#[cfg(unix)]
fn spawn_limited(
    command: &mut ProcessCommand,
    limits: &jeff_compute_protocol::Limits,
) -> Result<(std::process::Child, JobHandle)> {
    use std::os::unix::process::CommandExt;
    if limits.ram_mb > 0 {
        let bytes = limits.ram_mb.saturating_mul(1024 * 1024) as libc::rlim_t;
        unsafe {
            command.pre_exec(move || {
                let limit = libc::rlimit {
                    rlim_cur: bytes,
                    rlim_max: bytes,
                };
                if libc::setrlimit(libc::RLIMIT_AS, &limit) != 0 {
                    return Err(std::io::Error::last_os_error());
                }
                Ok(())
            });
        }
    }
    let child = command.spawn().context("starting executor")?;
    Ok((child, JobHandle(None)))
}

#[cfg(windows)]
fn spawn_limited(
    command: &mut ProcessCommand,
    limits: &jeff_compute_protocol::Limits,
) -> Result<(std::process::Child, JobHandle)> {
    let child = command.spawn().context("starting executor")?;
    let handle = attach_windows_job(&child, limits.ram_mb)?;
    Ok((child, handle))
}

#[cfg(not(any(unix, windows)))]
fn spawn_limited(
    command: &mut ProcessCommand,
    _limits: &jeff_compute_protocol::Limits,
) -> Result<(std::process::Child, JobHandle)> {
    let child = command.spawn().context("starting executor")?;
    Ok((child, JobHandle(None)))
}

#[cfg(windows)]
fn attach_windows_job(child: &std::process::Child, ram_mb: u64) -> Result<JobHandle> {
    use std::os::windows::io::AsRawHandle;
    use windows_sys::Win32::Foundation::{CloseHandle, HANDLE};
    use windows_sys::Win32::System::JobObjects::{
        AssignProcessToJobObject, CreateJobObjectW, JobObjectExtendedLimitInformation,
        SetInformationJobObject, JOBOBJECT_EXTENDED_LIMIT_INFORMATION,
        JOB_OBJECT_LIMIT_PROCESS_MEMORY,
    };

    if ram_mb == 0 {
        return Ok(JobHandle(None));
    }
    unsafe {
        let job: HANDLE = CreateJobObjectW(std::ptr::null(), std::ptr::null());
        if job.is_null() {
            bail!("CreateJobObject failed");
        }
        let mut info: JOBOBJECT_EXTENDED_LIMIT_INFORMATION = std::mem::zeroed();
        info.BasicLimitInformation.LimitFlags = JOB_OBJECT_LIMIT_PROCESS_MEMORY;
        info.ProcessMemoryLimit = ram_mb.saturating_mul(1024 * 1024) as usize;
        let size = std::mem::size_of::<JOBOBJECT_EXTENDED_LIMIT_INFORMATION>() as u32;
        if SetInformationJobObject(
            job,
            JobObjectExtendedLimitInformation,
            &info as *const _ as *const core::ffi::c_void,
            size,
        ) == 0
        {
            CloseHandle(job);
            bail!("SetInformationJobObject failed");
        }
        let process = child.as_raw_handle() as HANDLE;
        if AssignProcessToJobObject(job, process) == 0 {
            CloseHandle(job);
            bail!("AssignProcessToJobObject failed");
        }
        Ok(JobHandle(Some(job as isize)))
    }
}

fn fetch_artifact(
    agent: &ureq::Agent,
    state: &State,
    key: &SigningKey,
    sha256: &str,
    state_path: &Path,
) -> Result<PathBuf> {
    if !is_sha256(sha256) {
        bail!("invalid artifact hash");
    }
    let dir = state_dir(state_path).join("cache").join("artifacts");
    std::fs::create_dir_all(&dir)?;
    let path = dir.join(sha256);
    if path.exists() {
        let bytes = std::fs::read(&path)?;
        if sha256_hex(&bytes) == sha256 {
            return Ok(path);
        }
        std::fs::remove_file(&path)?;
    }

    let bytes = signed_get(
        agent,
        state,
        key,
        &format!("/api/worker/artifacts/{sha256}"),
    )?;
    if sha256_hex(&bytes) != sha256 {
        bail!("artifact_hash_mismatch");
    }
    let temporary = dir.join(format!("{sha256}.tmp"));
    std::fs::write(&temporary, &bytes)?;
    std::fs::rename(&temporary, &path)?;
    Ok(path)
}

fn run_eval(
    agent: &ureq::Agent,
    state: &State,
    key: &SigningKey,
    manifest: &Manifest,
    job: &Job,
    eval_bin: &Path,
    state_path: &Path,
) -> Result<Value> {
    if !eval_bin.exists() {
        bail!("eval executor is not installed");
    }
    let model_ref = manifest.model.as_ref().context("eval manifest has no model")?;
    let config: EvalConfig =
        serde_json::from_value(manifest.config.clone()).context("invalid eval config")?;
    if let Some(expected) = config.executor_sha256.get(std::env::consts::OS) {
        let actual = sha256_file(eval_bin)?;
        if &actual != expected {
            bail!("executor_hash_mismatch");
        }
    }
    if config.windows == 0 || config.windows > 20_000 {
        bail!("invalid eval window count");
    }
    if config.batch_size == 0 || config.batch_size > 64 {
        bail!("invalid eval batch size");
    }

    let base = state_dir(state_path);
    let job_dir = base.join("jobs").join(&job.id);
    if job_dir.exists() {
        std::fs::remove_dir_all(&job_dir)?;
    }
    let dataset_dir = job_dir.join("dataset");
    std::fs::create_dir_all(&dataset_dir)?;

    let model_path = fetch_artifact(agent, state, key, &model_ref.artifact_sha256, state_path)?;
    let config_path = fetch_artifact(agent, state, key, &config.model_config_sha256, state_path)?;
    let tokenizer_path = fetch_artifact(agent, state, key, &config.tokenizer_sha256, state_path)?;
    let manifest_path = fetch_artifact(
        agent,
        state,
        key,
        &config.dataset_manifest_sha256,
        state_path,
    )?;

    let dataset_manifest: Value = serde_json::from_slice(&std::fs::read(&manifest_path)?)
        .context("invalid dataset manifest")?;
    let declared: Vec<&str> = dataset_manifest["shards"]
        .as_array()
        .context("dataset manifest has no shards")?
        .iter()
        .filter_map(Value::as_str)
        .collect();
    if declared.len() != config.dataset_shards.len() {
        bail!("dataset shard count does not match the manifest");
    }

    std::fs::copy(&manifest_path, dataset_dir.join("manifest.json"))?;
    let mut job_bytes = std::fs::metadata(&manifest_path)?.len();
    for shard in &config.dataset_shards {
        if !is_safe_shard_name(&shard.name) || !declared.contains(&shard.name.as_str()) {
            bail!("invalid dataset shard name");
        }
        let cached = fetch_artifact(agent, state, key, &shard.sha256, state_path)?;
        job_bytes += std::fs::metadata(&cached)?.len();
        std::fs::copy(&cached, dataset_dir.join(&shard.name))?;
    }

    let disk_cap = manifest.limits.disk_mb.saturating_mul(1024 * 1024);
    if disk_cap > 0 && job_bytes > disk_cap {
        let _ = std::fs::remove_dir_all(&job_dir);
        bail!("resource_limit: disk");
    }

    let result_path = job_dir.join("result.json");
    let mut command = ProcessCommand::new(eval_bin);
    command
        .arg("--model")
        .arg(&model_path)
        .arg("--config")
        .arg(&config_path)
        .arg("--tokenizer")
        .arg(&tokenizer_path)
        .arg("--dataset")
        .arg(&dataset_dir)
        .arg("--split")
        .arg(&config.split)
        .arg("--windows")
        .arg(config.windows.to_string())
        .arg("--batch-size")
        .arg(config.batch_size.to_string())
        .arg("--seed")
        .arg(config.seed.to_string())
        .arg("--output")
        .arg(&result_path)
        .env(
            "RAYON_NUM_THREADS",
            manifest.limits.cpu_cores.max(1).to_string(),
        )
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped());

    let (mut child, _job) = spawn_limited(&mut command, &manifest.limits)
        .with_context(|| format!("starting {}", eval_bin.display()))?;
    let wall = Duration::from_secs(manifest.limits.wall_sec.max(1));
    let status = match child.wait_timeout(wall)? {
        Some(status) => status,
        None => {
            let _ = child.kill();
            let _ = child.wait();
            let _ = std::fs::remove_dir_all(&job_dir);
            bail!("resource_limit: wall clock");
        }
    };
    let output = child.wait_with_output()?;
    if !status.success() {
        let stderr = String::from_utf8_lossy(&output.stderr);
        let _ = std::fs::remove_dir_all(&job_dir);
        bail!(
            "executor_failed: eval exited with {}: {}",
            status.code().unwrap_or(-1),
            stderr.chars().take(2000).collect::<String>()
        );
    }

    let bytes = std::fs::read(&result_path).context("eval did not write result.json")?;
    if bytes.len() > 1_048_576 {
        let _ = std::fs::remove_dir_all(&job_dir);
        bail!("executor_failed: result exceeds the output cap");
    }
    let result: Value = serde_json::from_slice(&bytes).context("result.json is not valid JSON")?;
    if result["schema"] != "eval-result.v1" {
        let _ = std::fs::remove_dir_all(&job_dir);
        bail!("executor_failed: unexpected result schema");
    }
    if result["split"] != config.split {
        let _ = std::fs::remove_dir_all(&job_dir);
        bail!("executor_failed: result split does not match the job");
    }
    if result["model_sha256"] != model_ref.artifact_sha256 {
        let _ = std::fs::remove_dir_all(&job_dir);
        bail!("executor_failed: result model hash does not match the job");
    }
    let _ = std::fs::remove_dir_all(&job_dir);
    Ok(result)
}

fn accept(agent: &ureq::Agent, state: &State, key: &SigningKey, job: &Job) -> Result<()> {
    signed_post(
        agent,
        state,
        key,
        &format!("/api/worker/jobs/{}/accept", job.id),
        &json!({"attempt_id": job.attempt_id}),
    )?;
    Ok(())
}

fn progress(
    agent: &ureq::Agent,
    state: &State,
    key: &SigningKey,
    job: &Job,
    progress: Value,
) -> Result<()> {
    signed_post(
        agent,
        state,
        key,
        &format!("/api/worker/jobs/{}/progress", job.id),
        &json!({"attempt_id": job.attempt_id, "progress": progress}),
    )?;
    Ok(())
}

fn submit_result(
    agent: &ureq::Agent,
    state: &State,
    key: &SigningKey,
    job: &Job,
    metrics: Value,
) -> Result<()> {
    signed_post(
        agent,
        state,
        key,
        &format!("/api/worker/jobs/{}/result", job.id),
        &json!({"attempt_id": job.attempt_id, "metrics": metrics}),
    )?;
    Ok(())
}

fn reject(
    agent: &ureq::Agent,
    state: &State,
    key: &SigningKey,
    job: &Job,
    reason: &str,
) -> Result<()> {
    signed_post(
        agent,
        state,
        key,
        &format!("/api/worker/jobs/{}/reject", job.id),
        &json!({"attempt_id": job.attempt_id, "reason": reason}),
    )?;
    Ok(())
}

fn heartbeat(
    agent: &ureq::Agent,
    state: &State,
    key: &SigningKey,
    active: Option<(&str, &str)>,
) -> Result<()> {
    let body = match active {
        Some((job_id, attempt_id)) => json!({"job_id": job_id, "attempt_id": attempt_id}),
        None => json!({}),
    };
    signed_post(agent, state, key, "/api/worker/heartbeat", &body)?;
    Ok(())
}

fn signed_get(
    agent: &ureq::Agent,
    state: &State,
    key: &SigningKey,
    path: &str,
) -> Result<Vec<u8>> {
    let timestamp = now().to_string();
    let nonce = random_token_hex();
    let message = format!(
        "GET\n{path}\n{}\n{timestamp}\n{nonce}",
        sha256_hex(b"")
    );
    let signature = B64.encode(key.sign(message.as_bytes()).to_bytes());
    let url = format!("{}{}", state.coordinator, path);

    let response = match agent
        .get(&url)
        .set("X-Jeff-Worker", &state.worker_id)
        .set("X-Jeff-Timestamp", &timestamp)
        .set("X-Jeff-Nonce", &nonce)
        .set("X-Jeff-Signature", &signature)
        .call()
    {
        Ok(response) => response,
        Err(ureq::Error::Status(status, response)) => {
            let body = response.into_string().unwrap_or_default();
            bail!("coordinator returned {status}: {body}")
        }
        Err(error) => bail!("request failed: {error}"),
    };

    let mut bytes = Vec::new();
    response
        .into_reader()
        .take(256 * 1024 * 1024 + 1)
        .read_to_end(&mut bytes)?;
    if bytes.len() > 256 * 1024 * 1024 {
        bail!("artifact exceeds the worker download cap");
    }
    Ok(bytes)
}

fn signed_post(
    agent: &ureq::Agent,
    state: &State,
    key: &SigningKey,
    path: &str,
    body: &Value,
) -> Result<ureq::Response> {
    let body_bytes = serde_json::to_vec(body)?;
    let timestamp = now().to_string();
    let nonce = random_token_hex();
    let message = format!(
        "POST\n{path}\n{}\n{timestamp}\n{nonce}",
        sha256_hex(&body_bytes)
    );
    let signature = B64.encode(key.sign(message.as_bytes()).to_bytes());
    let url = format!("{}{}", state.coordinator, path);

    match agent
        .post(&url)
        .set("Content-Type", "application/json")
        .set("X-Jeff-Worker", &state.worker_id)
        .set("X-Jeff-Timestamp", &timestamp)
        .set("X-Jeff-Nonce", &nonce)
        .set("X-Jeff-Signature", &signature)
        .send_bytes(&body_bytes)
    {
        Ok(response) => Ok(response),
        Err(ureq::Error::Status(status, response)) => {
            let body = response.into_string().unwrap_or_default();
            bail!("coordinator returned {status}: {body}")
        }
        Err(error) => Err(anyhow::anyhow!("request failed: {error}")),
    }
}

fn agent() -> ureq::Agent {
    ureq::AgentBuilder::new()
        .timeout(Duration::from_secs(60))
        .build()
}

fn probe_hardware() -> Result<Value> {
    let mut system = sysinfo::System::new_all();
    system.refresh_all();
    let cpu_model = system
        .cpus()
        .first()
        .map(|cpu| cpu.brand().trim().to_string())
        .unwrap_or_default();
    let cpu_cores = system.cpus().len() as i64;
    let ram_mb = (system.total_memory() / 1024 / 1024) as i64;
    let os_version = sysinfo::System::long_os_version().unwrap_or_default();
    Ok(json!({
        "cpu_model": cpu_model,
        "cpu_cores": cpu_cores,
        "ram_mb": ram_mb,
        "gpu": probe_gpu(),
        "os_version": os_version,
        "probe_version": "1",
    }))
}

fn probe_gpu() -> Value {
    let output = ProcessCommand::new("nvidia-smi")
        .args([
            "--query-gpu=name,memory.total",
            "--format=csv,noheader,nounits",
        ])
        .output();
    let Ok(output) = output else {
        return json!([]);
    };
    if !output.status.success() {
        return json!([]);
    }
    let text = String::from_utf8_lossy(&output.stdout);
    let mut gpus = Vec::new();
    for line in text.lines() {
        let mut parts = line.split(',');
        let name = parts.next().unwrap_or("").trim();
        let memory = parts
            .next()
            .unwrap_or("")
            .trim()
            .parse::<i64>()
            .unwrap_or(0);
        if !name.is_empty() {
            gpus.push(json!({
                "vendor": "nvidia",
                "model": name,
                "vram_mb": memory,
            }));
        }
    }
    Value::Array(gpus)
}

fn fingerprint(hardware: &Value) -> String {
    let cpu_model = hardware["cpu_model"].as_str().unwrap_or("");
    let cpu_cores = hardware["cpu_cores"].as_i64().unwrap_or(0);
    let os_version = hardware["os_version"].as_str().unwrap_or("");
    sha256_hex(format!("{cpu_model}|{cpu_cores}|{os_version}").as_bytes())
}

fn load_coordinator_key(state: &State) -> Result<VerifyingKey> {
    let bytes = B64
        .decode(&state.coordinator_key)
        .context("coordinator key is not base64")?;
    let bytes: [u8; 32] = bytes
        .try_into()
        .map_err(|_| anyhow::anyhow!("coordinator key must be 32 bytes"))?;
    VerifyingKey::from_bytes(&bytes).context("invalid coordinator key")
}

fn load_key(state: &State) -> Result<SigningKey> {
    let bytes = B64
        .decode(&state.private_key)
        .context("private key is not base64")?;
    let bytes: [u8; 32] = bytes
        .try_into()
        .map_err(|_| anyhow::anyhow!("private key must be 32 bytes"))?;
    Ok(SigningKey::from_bytes(&bytes))
}

fn default_state_path() -> PathBuf {
    #[cfg(windows)]
    {
        let base = std::env::var_os("PROGRAMDATA")
            .map(PathBuf::from)
            .unwrap_or_else(|| PathBuf::from("."));
        base.join("JeffCompute").join("worker.json")
    }
    #[cfg(not(windows))]
    {
        let base = std::env::var_os("HOME")
            .map(PathBuf::from)
            .unwrap_or_else(|| PathBuf::from("."));
        base.join(".local/share/jeff-compute/worker.json")
    }
}

fn default_worker_name() -> String {
    std::env::var("COMPUTERNAME")
        .or_else(|_| std::env::var("HOSTNAME"))
        .unwrap_or_else(|_| "jeff-worker".into())
}

fn save_state(path: &Path, state: &State) -> Result<()> {
    if let Some(parent) = path.parent() {
        std::fs::create_dir_all(parent)?;
    }
    std::fs::write(path, serde_json::to_string_pretty(state)?)
        .with_context(|| format!("writing {}", path.display()))?;
    restrict_permissions(path)?;
    Ok(())
}

fn load_state(path: &Path) -> Result<State> {
    let text = std::fs::read_to_string(path)
        .with_context(|| format!("reading {}; run `jeff-worker pair` first", path.display()))?;
    Ok(serde_json::from_str(&text)?)
}

#[cfg(unix)]
fn restrict_permissions(path: &Path) -> Result<()> {
    use std::os::unix::fs::PermissionsExt;
    std::fs::set_permissions(path, std::fs::Permissions::from_mode(0o600))?;
    Ok(())
}

#[cfg(not(unix))]
fn restrict_permissions(_path: &Path) -> Result<()> {
    Ok(())
}

fn now() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|duration| duration.as_secs() as i64)
        .unwrap_or(0)
}

fn random_token_hex() -> String {
    let mut bytes = [0u8; 32];
    OsRng.fill_bytes(&mut bytes);
    hex(&bytes)
}

fn sha256_hex(data: &[u8]) -> String {
    hex(&Sha256::digest(data))
}

fn sha256_file(path: &Path) -> Result<String> {
    let mut file = std::fs::File::open(path)
        .with_context(|| format!("reading {}", path.display()))?;
    let mut hasher = Sha256::new();
    let mut buffer = [0u8; 64 * 1024];
    loop {
        let read = file.read(&mut buffer)?;
        if read == 0 {
            break;
        }
        hasher.update(&buffer[..read]);
    }
    Ok(hex(&hasher.finalize()))
}

fn hex(bytes: &[u8]) -> String {
    let mut out = String::with_capacity(bytes.len() * 2);
    for byte in bytes {
        out.push_str(&format!("{byte:02x}"));
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn state_round_trip() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("worker.json");
        let state = State {
            coordinator: "http://127.0.0.1:8090".into(),
            worker_id: "w1".into(),
            name: "test".into(),
            private_key: B64.encode([1u8; 32]),
            public_key: B64.encode([2u8; 32]),
            coordinator_key: B64.encode([3u8; 32]),
            key_id: "coord-test".into(),
            hardware_fingerprint: "abc".into(),
        };
        save_state(&path, &state).unwrap();
        let loaded = load_state(&path).unwrap();
        assert_eq!(loaded.worker_id, "w1");
        assert_eq!(loaded.coordinator, "http://127.0.0.1:8090");
    }

    #[test]
    fn sha256_file_matches_bytes() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("blob");
        std::fs::write(&path, b"hello").unwrap();
        assert_eq!(sha256_file(&path).unwrap(), sha256_hex(b"hello"));
    }

    #[test]
    fn signature_matches_coordinator_format() {
        let key = SigningKey::generate(&mut OsRng);
        let body = br#"{"capabilities":["benchmark.v1"]}"#;
        let timestamp = "1760000000";
        let nonce = "abc";
        let message = format!(
            "POST\n/api/worker/poll\n{}\n{timestamp}\n{nonce}",
            sha256_hex(body)
        );
        let signature = key.sign(message.as_bytes());
        key.verifying_key()
            .verify_strict(message.as_bytes(), &signature)
            .unwrap();
    }

    #[test]
    fn benchmark_returns_a_score() {
        let manifest = Manifest {
            manifest_version: PROTOCOL_VERSION,
            job_id: "job".into(),
            job_type: "benchmark.v1".into(),
            campaign_id: None,
            created_at: 0,
            expires_at: 10,
            lease_seconds: 120,
            model: None,
            dataset: None,
            config: json!({"duration_sec": 1, "threads": 1}),
            requirements: Default::default(),
            limits: jeff_compute_protocol::Limits {
                wall_sec: 5,
                cpu_cores: 1,
                ..Default::default()
            },
            outputs: vec![],
            key_id: "test".into(),
            signature: None,
        };
        let state = State {
            coordinator: "http://127.0.0.1".into(),
            worker_id: "w1".into(),
            name: "test".into(),
            private_key: B64.encode([1u8; 32]),
            public_key: B64.encode([2u8; 32]),
            coordinator_key: B64.encode([3u8; 32]),
            key_id: "test".into(),
            hardware_fingerprint: "abc".into(),
        };
        let metrics = run_benchmark(&manifest, &state).unwrap();
        assert!(metrics["cpu_score"].as_f64().unwrap() > 0.0);
        assert_eq!(metrics["hardware_fingerprint"], "abc");
    }
}
