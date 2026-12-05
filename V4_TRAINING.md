# V4 Training (baseline_full_v4)

**Status: complete 2026-12-05.** Final checkpoint step 18,925; deterministic
fixed-sample audit: validation BPB **1.3411**, test **1.3550** (V3 was 1.4731 /
1.4858). See `V4_AUDIT.md` and `deploy/RELEASE-004.md`. V4 is frozen and
**promoted** as `Jeff-LLM-004`.

Started 2026-12-04 with explicit owner approval. V3 artifacts are untouched.

| Field | Value |
|---|---|
| Run | `baseline_full_v4` |
| Output | `/home/jeff/training/runs/baseline_full_v4` |
| Model | `baseline`, 5,839,360 params, context 256 |
| Data | `/home/jeff/training/data/wikitext103_full` (155,026,386 train tokens) |
| Steps | 18,925 |
| Batch | micro 4 x grad_accum 8 = 32; 8,192 tokens/step |
| Target tokens | 155,033,600 (~1.0 epoch) |
| Schedule | lr 6e-4 cosine to 6e-5, 200 warmup, wd 0.1, grad clip 1.0 |
| Seed | 20261204 |
| Threads | 3 (OMP/MKL/OPENBLAS capped to protect live serving) |
| Throughput | ~1,200 tok/s at 3 threads |
| ETA | ~36 h |
| Launcher | `/home/jeff/training/launch_v4.sh` (auto-resumes the latest checkpoint) |
| Services | `jeff-training`, `jeff-progress` |
| Status file | `/home/jeff/app/training_status.json` |

## Restart safety (2026-12-05 incident)

At `2026-12-05 06:12:10` the daily **unattended-upgrades** security run
(libssl/openssl/libtiff/rsyslog) plus **needrestart** restarted a set of
services, including `jeff-training`. The service came back up, but the launcher
had no `--resume`, so it restarted from **step 0** and lost the run's progress
(it had reached ~step 14,600).

Two fixes are now in place:

1. **Auto-resume** in `launch_v4.sh`: it resumes from the latest
   `checkpoint_*.pt`, so any restart (upgrades, host events, crash) continues
   instead of resetting.
2. **needrestart exemption**: `$nrconf{override_rc}{qr(^jeff-training\.service$)} = 0;`
   in `/etc/needrestart/needrestart.conf` tells needrestart this service does
   not need a library-driven restart.

If training ever restarts, confirm the journal shows
`auto-resume from .../checkpoint_XXXXXX.pt` and that the step continues rather
than resetting.

## Monitor

```bash
systemctl status jeff-training jeff-progress --no-pager
tail -f /home/jeff/training/runs/baseline_full_v4/train_log.jsonl
cat /home/jeff/app/training_status.json
```

## Resume after interruption

Resume is automatic: `launch_v4.sh` passes `--resume <latest checkpoint>` at
start. To force a specific checkpoint, edit the launcher or restart with one.

```bash
systemctl restart jeff-training   # resumes from the latest checkpoint
```

## Stop / rollback

```bash
systemctl stop jeff-training jeff-progress
```

The V3 service units are backed up on the VPS at
`/root/jeff-training.service.v3.bak` and `/root/jeff-progress.service.v3.bak`.

## Notes

- Checkpoints every 50 steps (~379 files, ~25 GB total).
- V3 is untouched: `runs/baseline_full_v3` and `artifacts/release_v3` are not modified.
- V4 promotion is a separate owner decision. Audit it with the same deterministic
  harness as V3 (`scripts/audit_eval.py`) before any promotion.
- The launcher backup before the auto-resume fix is on the VPS at
  `/root/launch_v4.sh.bak-<timestamp>`; the needrestart config backup is
  `/root/needrestart.conf.bak-<timestamp>`.
