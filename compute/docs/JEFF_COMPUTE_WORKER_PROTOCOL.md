# Jeff Compute Network — Worker Protocol

Version 1.0 (pilot). Outbound HTTPS only. Windows and Linux first; macOS after validation.

## 1. Worker lifecycle

```
install -> pair -> registered -> idle -> poll -> assigned -> accepted -> running
   ^                                                          |
   |                                                          +-> uploading -> verifying -> completed
   |                                                          +-> failed
   +---- pause / resume / disconnect <-----------------------+
```

The worker never accepts inbound connections. It stores its private key locally and never transmits it.

## 2. Pairing

1. The contributor logs in and generates a one-time code (10-minute TTL, single use).
2. The worker generates an Ed25519 keypair.
3. `POST /api/worker/register` sends the code, public key, platform, arch, and hardware inventory.
4. The coordinator validates the code, binds the worker to the user, and returns `worker_id`, `coordinator_key`, and `key_id`.
5. The worker stores `worker_id`, private key, coordinator URL, and public key in its local state file with restrictive permissions.

Pairing codes are stored hashed. A used or expired code is rejected.

## 3. Request authentication

Headers:

```
X-Jeff-Worker: <worker_id>
X-Jeff-Timestamp: <unix seconds>
X-Jeff-Nonce: <128-bit random hex>
X-Jeff-Signature: <base64 Ed25519>
```

Signed string:

```
METHOD\nPATH\nSHA256(body)\nTIMESTAMP\nNONCE
```

Rules:

- 300-second clock skew allowed.
- Nonces are single-use per worker; the coordinator retains them for 10 minutes.
- Signature failure, stale timestamp, or reused nonce returns `401`.
- Revoked workers return `403`.

## 4. Heartbeat and leases

- Poll assigns a job with a `lease_id` and `lease_expires_at`.
- Default lease: 120 seconds; renewable by heartbeat.
- Heartbeat interval: 30 seconds.
- If two consecutive heartbeats are missed, the lease expires and the job is requeued.
- A worker may hold at most one job at a time in the MVP.
- The server may request cancellation in a heartbeat response. The worker must stop and acknowledge.

## 5. Job manifest

Canonical JSON: UTF-8, keys sorted lexicographically, no insignificant whitespace, integers where possible. `manifest_hash = SHA256(canonical_json_without_signature)`. The signature is Ed25519 over that hash.

```json
{
  "manifest_version": 1,
  "job_id": "8f1c...",
  "job_type": "eval.v1",
  "campaign_id": "c3a1...",
  "created_at": 1760000000,
  "expires_at": 1760003600,
  "lease_seconds": 120,
  "model": {
    "id": "jeff-v3",
    "artifact_sha256": "..."
  },
  "dataset": {
    "id": "wikitext103",
    "version": "raw-v1",
    "artifact_sha256": "..."
  },
  "config": {
    "seed": 7,
    "sample_count": 200,
    "context_length": 256
  },
  "requirements": {
    "cpu_cores": 2,
    "ram_mb": 2048,
    "gpu_vendor": null,
    "gpu_mem_mb": 0,
    "disk_mb": 2048
  },
  "limits": {
    "wall_sec": 1800,
    "cpu_cores": 4,
    "ram_mb": 4096,
    "gpu_mem_mb": 0,
    "disk_mb": 4096
  },
  "outputs": [
    { "name": "result.json", "max_bytes": 1048576, "schema": "eval-result.v1" }
  ],
  "key_id": "coord-2026-01",
  "signature": "base64"
}
```

### Worker rejection rules

Reject before execution when:

- signature is missing, invalid, or uses an unknown `key_id`
- manifest is expired
- `manifest_version` is unsupported
- `job_type` is not allowlisted locally
- requirements exceed local settings or detected hardware
- artifact sources are not allowlisted
- config fails the job-type schema
- declared outputs exceed the disk cap
- job directory cannot be created safely

Rejections include a machine-readable reason and are audited.

## 6. Job type schemas

### `benchmark.v1`

Config:

```json
{ "duration_sec": 10, "threads": 2, "include_gpu": false }
```

Output `result.json`:

```json
{
  "cpu_score": 1234.5,
  "memory_mbps": 8000,
  "disk_mbps": 450,
  "gpu_score": null,
  "hardware_fingerprint": "..."
}
```

### `eval.v1`

Config:

```json
{ "split": "validation", "windows": 512, "batch_size": 8, "seed": 7 }
```

Output:

```json
{
  "schema": "eval-result.v1",
  "split": "validation",
  "model_sha256": "...",
  "tokenizer_sha256": "...",
  "dataset_manifest_sha256": "...",
  "settings": { "windows": 512, "batch_size": 8, "special_token_max": 2 },
  "metrics": {
    "windows": 512,
    "sample_sha256": "...",
    "content_tokens": 129071,
    "target_tokens": 131072,
    "special_tokens": 2001,
    "bytes": 463383,
    "nats": 473165.7,
    "loss": 3.6659,
    "loss_all": 3.6100,
    "perplexity": 39.09,
    "bits_per_byte": 1.4732,
    "duration_sec": 50.3
  }
}
```

The executor is `jeff-eval` (Rust/Candle). It uses the same architecture as the
serving runtime, fixed evenly spaced windows over the approved split, special
tokens 0/1/2 excluded from loss and bytes, and exact ByteLevel token-byte
accounting. The worker must not choose its own samples. `seed` is recorded but
the fixed audit windows are seed-independent. The reference records are
`compute/fixtures/eval_v3_validation.json` and `eval_v3_test.json`.

### `hparam.v1`

Config:

```json
{
  "seed": 7,
  "max_steps": 200,
  "micro_batch_size": 2,
  "grad_accum_steps": 2,
  "learning_rate": 0.0006
}
```

Output: metrics plus a checkpoint artifact hash.

### `train.v1`

Config is an approved campaign template. Output: checkpoint, training log, and metrics. Acceptance requires central evaluation; a worker result alone is not sufficient for promotion.

## 7. Executors

An executor is a signed bundle:

```
executor.json
bin/<platform>/<arch>/executor[.exe]
python/requirements.txt        (only for Python executors)
```

`executor.json`:

```json
{
  "id": "eval.v1",
  "version": "1.0.0",
  "entrypoint": "bin/windows/x86_64/jeff-eval.exe",
  "sha256": "...",
  "signature": "base64",
  "key_id": "exec-2026-01"
}
```

Rules:

- The worker verifies the bundle hash and signature before use.
- The worker runs the entrypoint directly, never through a shell.
- Arguments are fixed by the executor contract; job config is passed as a JSON file path.
- Working directory is the per-job sandbox.
- No network access during execution except to the coordinator artifact endpoint, if the executor needs inputs.
- Stdout and stderr are captured to bounded logs (for example, 1 MB each).

Python executors (deferred until needed):

- Use a pinned virtual environment created from signed wheels.
- Verify every wheel hash.
- No `pip install` from arbitrary indexes at job time.
- The environment is shared per executor version, not per job.

## 8. Resource limits

The manifest declares limits; the worker enforces the lower of the manifest limit and its local settings.

| Resource | Linux | Windows | macOS |
|---|---|---|---|
| CPU cores | cgroups v2 or `setrlimit` + affinity | Job Object CPU rate + affinity | `setrlimit` + `nice` |
| RAM | cgroups v2 or `setrlimit` | Job Object memory limit | `setrlimit` |
| GPU memory | vendor query + abort threshold | vendor query + abort threshold | Metal/MPS query where available |
| Disk | per-job directory quota check | per-job directory quota check | per-job directory quota check |
| Wall clock | kill process group | kill Job Object | kill process group |

On limit violation, the worker kills the process tree, marks the attempt failed, and reports the reason. No contribution is credited.

Pilot status:

- Wall clock: enforced. The worker kills `jeff-eval` after `limits.wall_sec`.
- Disk: enforced. The worker checks the downloaded inputs against
  `limits.disk_mb` before execution.
- CPU: soft. The worker sets `RAYON_NUM_THREADS` from `limits.cpu_cores`.
- RAM: not yet hard-enforced. This is a blocker for opening the pilot.

The `eval.v1` executor is `jeff-eval`, looked up next to the worker binary or
set with `--eval-bin`. It is invoked directly, never through a shell. When the
signed manifest carries an `executor_sha256` map, the worker looks up its own
platform, hashes the binary before launch, and rejects the job on mismatch
(`executor_hash_mismatch`).

## 9. Progress and cancellation

- Progress is a small JSON object (`step`, `total`, optional `message`).
- Progress is reported at most every 10 seconds.
- The coordinator stores only the latest progress per attempt.
- Cancellation is delivered in the heartbeat response. The worker stops, cleans the job directory, and acknowledges.
- Pause stops polling and heartbeats; a running job is cancelled and reported. Resume re-registers presence.

## 10. Artifacts

Inputs:

- Downloaded from `/api/worker/artifacts/{sha256}` with worker authentication.
- Verified against the manifest hash before use.
- Cached locally by hash, with a size cap and LRU eviction.

Outputs:

- Only declared outputs are accepted.
- Uploaded to `/api/worker/artifacts/{sha256}` after hashing.
- The coordinator verifies size and hash, rejects executables, and rejects undeclared names.
- Temporary files are written under the job directory and renamed on success.

## 11. Local state

Windows: `%PROGRAMDATA%\JeffCompute\`
Linux: `/var/lib/jeff-compute/` for a service install, or `~/.local/share/jeff-compute/` for a user install.

```
worker.json          identity, coordinator URL, key id
settings.json        local limits and allowed job types
jobs/<job_id>/       sandboxed work directory
cache/artifacts/     hash-addressed input cache
logs/                bounded logs
```

File permissions: private key readable only by the worker account. The worker refuses to start if permissions are too open.

## 12. Updates

- Worker binaries are signed with a release key.
- The worker checks for updates only when idle.
- Auto-update is opt-in; the default is a notification with a manual command.
- The worker verifies the signature and version before replacing the binary.
- A failed update leaves the previous binary intact.
- The coordinator never pushes executable code through the job channel.

## 13. Error codes

| Code | Meaning |
|---|---|
| `bad_signature` | Signature verification failed |
| `stale_timestamp` | Clock skew too large |
| `nonce_reused` | Replay detected |
| `unknown_job_type` | Type not allowlisted |
| `manifest_expired` | Job expired |
| `requirements_exceeded` | Hardware or settings too low |
| `artifact_hash_mismatch` | Input or output hash failed |
| `lease_expired` | Lease lost before result |
| `duplicate_result` | Result already recorded |
| `resource_limit` | CPU/RAM/GPU/disk limit hit |
| `cancelled` | Cancelled by coordinator |
| `executor_failed` | Executor returned an error |

## 14. Compatibility

- The coordinator and worker negotiate `protocol_version` at registration.
- A worker may support multiple job types; the coordinator only assigns advertised types.
- Unknown config fields are rejected, not ignored.
- Breaking changes increment `protocol_version` and require a worker release.

## 15. Security boundaries

The worker assumes:

- The coordinator is trusted to sign manifests.
- The network is untrusted; TLS is required.
- The local machine is the contributor's; the worker must not read outside its sandbox.
- Artifacts are untrusted until their hash matches an approved manifest entry.
- Executors are trusted only after signature verification.
- The worker has no authority to create contributions; only verified server-side results do.
