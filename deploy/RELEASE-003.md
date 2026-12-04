# Model Release Record

## Jeff-LLM-003 (baseline_full_v3) - promoted 2026-12-03

**Decision:** owner-approved promotion of the final checkpoint. The live site
now serves Jeff-LLM-003. V4 (`baseline_full_v4`) started 2026-12-04 under
separate owner approval and does not modify this release.

### Identity

| Field | Value |
|---|---|
| Model name | `Jeff-LLM-003` |
| Run | `baseline_full_v3` |
| Parameters | 5,839,360 |
| Layers / width / heads | 6 / 256 / 4 |
| Context length | 256 |
| Tokenizer | BPE, 4,096 vocab |
| Seed | 20261203 |
| Steps | 6,000 |
| Training tokens (canonical) | 49,152,000 |
| Train data | full WikiText-103-raw-v1 train split (155,026,386 tokens) |
| Training wall time | 22,939.9 s (6 h 22 m) on 4 vCPU |

Training config: dropout 0.1, tied embeddings, residual scaling, AdamW, LR
6e-4 cosine-decayed to 6e-5, 200 warmup steps, weight decay 0.1, grad clip 1.0,
micro-batch 4 x 8 accumulation.

### Measured results

Deterministic fixed audit, 512 evenly spaced windows per split, special tokens
excluded from loss and bytes, exact ByteLevel byte map:

| Split | Loss | Perplexity | bits/byte |
|---|---:|---:|---:|
| Train | 3.6983 | 40.38 | 1.5056 |
| Validation | 3.6659 | 39.09 | **1.4731** |
| Test | 3.6313 | 37.76 | **1.4858** |

The canonical V3 artifact is the **final** checkpoint at step 6,000. The
training-time evaluator selected step 5,050 as best (val loss 3.4988), but the
fixed audit ranks it below the final checkpoint:

| Checkpoint | Val BPB | Test BPB |
|---|---:|---:|
| Final, step 6,000 | **1.4731** | **1.4858** |
| Best-by-training-eval, step 5,050 | 1.4873 | 1.4991 |

The training-time evaluator uses 10 random batches and includes special-token
loss in a numerator whose byte denominator excludes specials, so its BPB is
optimistic. The fixed audit is authoritative.

### Comparison with predecessors

Fixed audit, same method for all three models:

| Metric | V1 | V2 | V3 | V3 vs V2 |
|---|---:|---:|---:|---:|
| Validation BPB | 2.1466 | 1.8181 | 1.4731 | -0.3450 |
| Test BPB | 2.1862 | 1.8487 | 1.4858 | -0.3629 |
| Validation perplexity | 185.88 | 92.23 | 39.09 | -53.3% |
| Test perplexity | 189.16 | 91.68 | 37.76 | -54.7% |

V1 uses a different tokenizer and a 5,000-document train subset, so only
validation/test BPB is comparable. See `V1_V2_V3_COMPARISON.md`.

### Artifacts

| Item | Value |
|---|---|
| Frozen export | `artifacts/release_v3/` (local, git-ignored) |
| model.safetensors SHA-256 | `e3e706108c49f5d79de28c547f8dc3b26b4e459a79db17b0ca812cbe58d43aea` |
| tokenizer.json SHA-256 | `5717bac880480d8d959783969aea6b886dddfe8174021edff1edf5d8e3f9c3f9` |
| Final checkpoint SHA-256 | `b9291f5d4855e505df6b401122347f369341920c855b3cd8276384da630a5acc` |
| Best checkpoint SHA-256 | `7058190f48e4a7c04f8555cd6116ebe6192a49bd8e0d361ffbf2c92682d5c0b6` |
| Manifest | `artifacts/release_v3/manifest.json` |
| Checksums | `artifacts/release_v3/SHA256SUMS` |
| Raw run | `/home/jeff/training/runs/baseline_full_v3/` |

### Verification performed

- Checkpoint hashes recorded; release created by copy, not move.
- PyTorch/Candle greedy parity on prompt `The`, 20 tokens: exact match
  (`Thew . \n = = = = = = = = = = = = = \n`).
- Runtime load ~0.08 s, RSS ~55 MB, ~30 tokens/s single stream on the VPS.
- V1/V2/V3 audit records share fixed sample hashes and the same evaluation code
  (`951343a`).
- Token accounting reconciled: counter 47,095,808 versus canonical 49,152,000,
  a 2,056,192-token (251-step) undercount from the step-400 resume.

### Deployment

| Item | Value |
|---|---|
| Deployed | 2026-12-03T08:47Z |
| Server path | `/home/jeff/app/model.safetensors` |
| Deployed model SHA-256 | `e3e706108c49f5d79de28c547f8dc3b26b4e459a79db17b0ca812cbe58d43aea` (matches the frozen export) |
| Model name | `Jeff-LLM-003` (service `--model-name`) |
| Registry | `/home/jeff/app/models.json` current = `baseline-full-v3` |
| Predecessor backup | `/home/jeff/app/backups/v2-20261203T084702Z/` |

Verification performed on the deployed files: the swapped model hash matches
the frozen export, the service is active, and the runtime reproduces the
reference output exactly on prompt `The` for 20 greedy tokens.

### Rollback

```bash
ssh jeff-vps
sudo systemctl stop jeff
cp /home/jeff/app/backups/v2-20261203T084702Z/* /home/jeff/app/
sudo chown jeff:jeff /home/jeff/app/model.safetensors /home/jeff/app/config.json /home/jeff/app/tokenizer.json /home/jeff/app/models.json
# restore --model-name Jeff-LLM-002 in /etc/systemd/system/jeff.service if needed
sudo systemctl daemon-reload
sudo systemctl start jeff
```

### Known limitations

- Continues text; cannot answer questions or follow instructions.
- One run, 0.317 epoch; undertrained by design.
- 256-token context.
- English WikiText only; no factual grounding.
- BPB is not a measure of chat quality.
- CPU-only measurements; no GPU path tested.
