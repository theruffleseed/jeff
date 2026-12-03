# VPS Capacity Assessment

Measured after the V3 training run finished and the progress publisher stopped.
The host is the single VPS that serves the app, `/compute`, and training.

## Host

| Resource | Measured |
|---|---|
| OS | Ubuntu 24.04.5 LTS, kernel 6.8.0-151-generic |
| CPU | 4 vCPU, AMD EPYC, 2.79 GHz |
| RAM | 7.8 GiB total, 4 GiB swap |
| RAM in use | 548 MiB, 7.2 GiB available |
| Disk | 96 GB, 17 GB used, 79 GB free (18%) |
| Sequential write | 322 MB/s |
| Network | Not benchmarked; model transfer is the main cost |

The machine is a small KVM VPS. CPU is the binding resource during training;
disk is the binding resource across repeated runs; RAM and network have ample
headroom for the pilot.

## Current live footprint

| Process | RSS | Notes |
|---|---:|---|
| `jeff-runtime` | 42.6 MB | model server on 127.0.0.1:8080 |
| `jeff-coordinator` | 6.3 MB | closed coordinator on 127.0.0.1:8090 |
| nginx master + worker | 17.7 MB | public TLS termination |
| systemd-journald | 42.5 MB | shared |
| Other system services | ~400 MB | fwupd, snapd, unattended-upgrades |

Application files:

| Path | Size | Notes |
|---|---:|---|
| `/home/jeff/app/model.safetensors` | 23 MB | live model |
| `/home/jeff/app/jeff-runtime` | 12 MB | release binary |
| `/home/jeff/app/.venv` | 887 MB | deployment/build only, not needed at runtime |
| `/home/jeff/app/backups` | 23 MB | previous model |
| `/home/jeff/training/venv` | 1.1 GB | training environment |
| `/home/jeff/training/data` | 297 MB | tokenized corpus |
| `/home/jeff/training/runs` | 7.5 GB | V3 checkpoints and logs |
| `/home/jeffcompute/compute/data` | 348 KB | SQLite at zero users |
| `/home/jeffcompute/backups` | 564 KB | coordinator backups |

## Training capacity

Measured on the V3 run:

- 49,152,000 tokens in 22,939.9 s (6 h 22 m) = **1,999 tokens/s** on 4 vCPU.
- 15.3 core-seconds per 8,192-token step.
- ~536 tokens per core-second.

Projections at the same throughput and batch shape:

| Work | Tokens | Wall time |
|---|---:|---:|
| V3 baseline (6,000 steps) | 49.2 M | 6.4 h |
| 100 M tokens | 100 M | 13.9 h |
| One full epoch | 155 M | 21.5 h |
| 1 B tokens | 1 B | 5.8 days |

Checkpoint cost is the real disk driver. V3 wrote a 67 MB checkpoint every 50
steps: 112 files, 7.5 GB for one run. At 79 GB free, the host holds about 10
such runs before pruning. Keeping only `best_checkpoint.pt` and
`final_checkpoint.pt` reduces a run to 134 MB, which is roughly 580 runs in the
same space. The pilot should checkpoint less often or prune after each run.

Training saturates all four cores. While it runs, chat and `/compute` still
respond, but latency degrades because the runtime competes for CPU. For a
user-facing pilot, cap training at 3 threads or schedule it off-peak.

## Inference capacity

Measured with the Rust Candle runtime and the V3 export:

- 1 token plus model load: 0.08 s.
- 128 tokens: 4.25 s, or **~30 tokens/s** for a single stream.
- RSS: **~55 MB** per process.
- Local HTTP health check: 0.8 ms. Coordinator response: 2.6 ms.

Scaling estimate on 4 vCPU:

| Concurrent streams | Expected aggregate | RAM |
|---:|---:|---:|
| 1 | ~30 tok/s | 55 MB |
| 3 | ~85-90 tok/s | 165 MB |
| 4 | ~110-120 tok/s | 220 MB |

Three concurrent streams is the practical target; four works only when nothing
else is using CPU. Context is 256 tokens, so per-request KV memory is negligible
at this model size. The 8 GB RAM ceiling is not a constraint for inference.

The current single VPS can serve the public app and a small pilot at the same
time, provided training is not running.

## Compute network capacity

Current coordinator state: zero users, zero jobs, 348 KB SQLite database, 6.3 MB
RSS. Growth is dominated by job and result rows, not by connections.

Pilot assumptions: 5-20 contributors, 1-5 concurrent jobs, one coordinator.

- **Worker benchmark (`benchmark.v1`)** runs an in-process Rust float loop for a
  capped duration and reports `cpu_score`. It is a relative ranking signal, not
  a calibrated performance number. The VPS itself is the reference worker.
- **Evaluation (`eval.v1`)** is not implemented yet. As a sizing estimate, the
  fixed V3 audit took 12.7 s per 512-window split on a comparable CPU. A worker
  job that evaluates all three splits should finish in roughly 40-60 s plus a
  23 MB model download.
- **Job volume**: SQLite handles thousands of jobs without tuning. At 20
  contributors and a few jobs per day, the database stays in the low megabytes
  for months.
- **Bandwidth**: each worker downloads the 23 MB model export per release.
  Twenty workers cost ~460 MB per release. Uploads are small JSON results.
- **Coordinator CPU**: polling and SQLite writes are negligible next to the
  model server. The 4-core host can run the coordinator indefinitely.

## Bottlenecks and limits

1. **CPU during training.** Training uses all four cores for hours. Do not run a
   large eval job or heavy pilot activity at the same time without capping
   threads.
2. **Disk from checkpoints.** 7.5 GB per run with 50-step checkpoints. Free
   space falls to zero after roughly ten runs. Prune or lower checkpoint
   frequency.
3. **Single machine.** App, coordinator, training, and artifacts share one VPS.
   Disk or CPU exhaustion takes down all four. Coordinator backups exist, but
   there is no failover.
4. **Model distribution.** Every worker pulls 23 MB. This is fine at pilot
   scale and becomes the first network cost at larger scale.
5. **No GPU.** This host cannot run GPU training or GPU eval. GPU capacity can
   only come from contributors, which is consistent with the Compute Network
   design.

## Adoption triggers

The approved plan is to stay on the lean stack until a documented limit is hit.
Concrete triggers:

| Move | Trigger |
|---|---|
| PostgreSQL instead of SQLite | >1 M job/result rows, multiple coordinator writers, or HA requirement |
| Async HTTP server (Axum) | >100 concurrent connections, or uploads block worker polling |
| Object storage for artifacts | total artifacts >50 GB, or more than one serving host |
| Dedicated inference host | p95 chat latency >1 s, or training and serving must overlap |
| Checkpoint pruning job | free disk <20 GB |
| Coordinator rate limiting / queue | >20 concurrent workers or sustained job backlog |

None of these are hit by the current pilot.

## Recommendation

- Keep the single VPS for the app, `/compute`, coordinator, and serving.
- Keep the pilot closed: administrator-created users, manual approval, no
  public registration.
- Cap training at 3 of 4 threads while users are active, or train off-peak.
- Prune V3 checkpoints to `best` and `final` after the release is verified,
  reclaiming about 7.4 GB.
- Validate the first real worker's benchmark and `eval.v1` timing before
  inviting more than a handful of contributors.
- Re-measure after the first 5 workers and again at 20. The likely first
  pressure point is disk, not RAM or coordinator throughput.
