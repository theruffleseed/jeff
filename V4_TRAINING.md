# V4 Training (baseline_full_v4)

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
| Launcher | `/home/jeff/training/launch_v4.sh` |
| Services | `jeff-training`, `jeff-progress` |
| Status file | `/home/jeff/app/training_status.json` |

## Monitor

```bash
systemctl status jeff-training jeff-progress --no-pager
tail -f /home/jeff/training/runs/baseline_full_v4/train_log.jsonl
cat /home/jeff/app/training_status.json
```

## Resume after interruption

`train_smoke.py` supports `--resume`. Add the latest checkpoint to the launcher:

```bash
LATEST=$(ls /home/jeff/training/runs/baseline_full_v4/checkpoint_*.pt | sort | tail -1)
# add: --resume "$LATEST" to launch_v4.sh
systemctl restart jeff-training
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
