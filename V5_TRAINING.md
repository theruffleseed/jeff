# V5 Training (baseline_full_v5) - scaling probe

Status: **running** (started 2026-12-05). A bounded CPU scaling probe, not a
final V5. V4 and the SFT model are untouched; the live app still serves
`Jeff-LLM-004-sft`.

## Purpose

Measure whether a ~10M-parameter model beats V4 (5.84M) at the **same token
budget**. V4 has checkpoints around the same 40M-token point, so the comparison
is: V5 @ ~40M tokens vs V4 @ ~40M tokens, plus V4 @ 155M tokens as the ceiling.

## Configuration

| Field | Value |
|---|---|
| Run | `baseline_full_v5` |
| Model preset | `v5` (new) |
| Parameters | **10,003,840** |
| Layers / width / heads | 7 / 320 / 4 |
| `d_ff` | 1,280 |
| Context | 256 |
| Tokenizer | BPE, 4,096 vocab (`bpe_full`) |
| Data | `wikitext103_full` |
| Steps | 4,880 |
| Batch | micro 4 x grad_accum 8 = 32; 8,192 tokens/step |
| Tokens | **39,976,960 (~0.26 epoch)** |
| Schedule | lr 6e-4 cosine to 6e-5, 200 warmup (TrainConfig defaults) |
| Seed | 20261206 |
| Threads | 3 (OMP/MKL/OPENBLAS capped to protect live serving) |
| Throughput | ~818 tok/s observed |
| ETA | ~13.5 h |

Training is **from scratch** because the architecture changed; data, tokenizer,
tooling, audit, and SFT pipeline are reused.

## Files and services

- Launcher: `/home/jeff/training/launch_v5.sh` (auto-resumes the latest checkpoint)
- Run dir: `/home/jeff/training/runs/baseline_full_v5`
- Services: `jeff-training`, `jeff-progress`
- Status: `/home/jeff/app/training_status.json`
- Predecessor backups: `/root/*.v4.bak-<timestamp>` (training code + units)

## Monitor

```bash
systemctl status jeff-training jeff-progress --no-pager
tail -f /home/jeff/training/runs/baseline_full_v5/train_log.jsonl
cat /home/jeff/app/training_status.json
```

## After it finishes

1. Freeze the checkpoints/logs and audit V5 with `scripts/audit_eval.py`.
2. Audit V4 at the matching ~40M-token checkpoint (~step 4,880) for a fair
   equal-token comparison.
3. Write `V5_AUDIT.md` and compare V4 vs V5.
4. Decide whether to scale further on GPU (the likely next step) or keep the
   CPU probe result as a data point.

## Notes

- Disk: checkpoints every 50 steps at ~10M params; ~11 GB expected for this run.
- The probe does not change V4, the SFT model, or the live app.
- V5 promotion (if ever) is a separate owner decision and requires an audit.