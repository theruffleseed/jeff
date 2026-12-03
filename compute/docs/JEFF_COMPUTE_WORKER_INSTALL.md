# Jeff Compute Worker - Install and Run

Pilot only. You need an approved account and a one-time pairing code from the
dashboard before anything here works. The worker connects **outbound only** and
runs no shell commands.

## What ships

A worker release contains:

- `jeff-worker` (`jeff-worker.exe` on Windows) - pairing, polling, execution.
- `jeff-eval` (`jeff-eval.exe`) - the `eval.v1` executor.
- `SHA256SUMS` and `README.txt`.

Keep both binaries in the same directory. The worker looks for `jeff-eval`
next to itself unless you pass `--eval-bin`.

## 1. Verify the download

```bash
sha256sum -c SHA256SUMS            # Linux
certutil -hashfile jeff-worker.exe SHA256   # Windows
```

## 2. Pair

Get a code from the dashboard (single use, 10 minutes).

```bash
./jeff-worker pair --code XXXXXXXX
# Windows:
# jeff-worker.exe pair --code XXXXXXXX
```

This writes the worker identity next to its state file:

- Linux user install: `~/.local/share/jeff-compute/worker.json`
- Windows: `%PROGRAMDATA%\JeffCompute\worker.json`

The file holds the private key and is created `0600` on Linux. Do not copy it.

Check identity:

```bash
./jeff-worker status
```

## 3. Run

```bash
./jeff-worker run
```

Useful flags:

| Flag | Meaning |
|---|---|
| `--interval <sec>` | Poll interval when idle (default 15) |
| `--once` | Poll once, run at most one job, exit |
| `--state <path>` | Alternate state file |
| `--eval-bin <path>` | Explicit `jeff-eval` path |

## 4. Keep it running

### Linux (systemd user service)

```ini
# ~/.config/systemd/user/jeff-worker.service
[Unit]
Description=Jeff Compute worker
After=network-online.target

[Service]
ExecStart=%h/jeff-compute/jeff-worker run
Restart=on-failure
RestartSec=10

[Install]
WantedBy=default.target
```

```bash
systemctl --user daemon-reload
systemctl --user enable --now jeff-worker
loginctl enable-linger "$USER"   # keep running after logout
```

### Windows (Task Scheduler)

Create a task that runs `jeff-worker.exe run` at logon or startup with
"Restart on failure". A dedicated service wrapper is not shipped yet.

## Resource behavior

- The coordinator signs each job; the worker verifies the signature, version,
  expiry, and type before running.
- `eval.v1` inputs are downloaded by the worker and re-hashed before use.
- If the signed job carries `executor_sha256`, the worker hashes `jeff-eval`
  first and rejects the job on mismatch.
- Wall clock is enforced: the worker kills the executor at the job's limit.
- RAM is enforced: `setrlimit` on Linux, a Job Object on Windows.
- Disk is checked before execution.
- CPU is a thread hint (`RAYON_NUM_THREADS`); it is not a hard cap yet.
- The executor runs in a per-job directory. No personal files are read.

## Troubleshooting

| Symptom | Likely cause |
|---|---|
| `coordinator returned 401` | Clock skew, or the worker was revoked. Re-pair if needed. |
| `coordinator returned 403` | Worker revoked or suspended. |
| `artifact_hash_mismatch` | A download was corrupted. Retry; report if it persists. |
| `executor_hash_mismatch` | `jeff-eval` does not match the job. Reinstall the matching release. |
| `resource_limit: wall clock` | The job exceeded its time budget. |
| `401 replay` | Duplicate nonce; transient. |

## Uninstall

Stop the service (or task), delete the worker directory, and revoke the worker
from the dashboard so its key can never be used again.
