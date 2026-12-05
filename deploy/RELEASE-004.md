# Model Release Record

## Jeff-LLM-004 (baseline_full_v4) - promoted 2026-12-05

**Decision:** owner-approved promotion of the final checkpoint. The live site
now serves Jeff-LLM-004.

### Identity

| Field | Value |
|---|---|
| Model name | `Jeff-LLM-004` |
| Run | `baseline_full_v4` |
| Parameters | 5,839,360 |
| Layers / width / heads | 6 / 256 / 4 |
| Context length | 256 |
| Tokenizer | BPE, 4,096 vocab |
| Seed | 20261204 |
| Steps | 18,925 |
| Training tokens (canonical) | 155,033,600 (~1.0 epoch) |
| Train data | full WikiText-103-raw-v1 train split (155,026,386 tokens) |

Training config: dropout 0.1, tied embeddings, residual scaling, AdamW, LR
6e-4 cosine-decayed to 6e-5, 200 warmup steps, weight decay 0.1, grad clip 1.0,
micro-batch 4 x 8 accumulation.

### Measured results

Deterministic fixed audit, 512 evenly spaced windows per split, special tokens
excluded from loss and bytes, exact ByteLevel byte map:

| Split | Loss | Perplexity | bits/byte |
|---|---:|---:|---:|
| Train | 3.3721 | 29.14 | 1.3728 |
| Validation | 3.3372 | 28.14 | **1.3411** |
| Test | 3.3117 | 27.43 | **1.3550** |

The canonical V4 artifact is the **final** checkpoint at step 18,925. The
fixed audit narrowly ranks it above the training-time "best" checkpoint
(step 18,350: validation 1.3427, test 1.3556).

### Comparison with predecessors

Fixed audit, final checkpoints:

| Metric | V1 | V2 | V3 | V4 |
|---|---:|---:|---:|---:|
| Validation BPB | 2.1466 | 1.8181 | 1.4731 | **1.3411** |
| Test BPB | 2.1862 | 1.8487 | 1.4858 | **1.3550** |
| Validation perplexity | 185.88 | 92.23 | 39.09 | **28.14** |

V4 is **-0.1321 validation BPB** and **-0.1308 test BPB** versus V3.

### Artifacts

| Item | Value |
|---|---|
| Frozen export | `artifacts/release_v4/` (local, git-ignored) |
| model.safetensors SHA-256 | `749b3de366c591474b946f4e3c1d90b97107f287eddf71dca4997647638a218a` |
| tokenizer.json SHA-256 | `5717bac880480d8d959783969aea6b886dddfe8174021edff1edf5d8e3f9c3f9` |
| Final checkpoint SHA-256 | `01ecca222357aa566b9239250ef8b890f6891f867c49b5c62f05d3d2f2696d24` |
| Best checkpoint SHA-256 | `5c48b6205ef11c1306e590d13c393a10ec710f2557a5dd920f36c80c3cb5a6b1` |
| Manifest | `artifacts/release_v4/manifest.json` |
| Checksums | `artifacts/release_v4/SHA256SUMS` |
| Raw run | `/home/jeff/training/runs/baseline_full_v4/` |

### Verification performed

- Deterministic fixed audit for final and best checkpoints.
- PyTorch/Candle greedy parity on prompt `The`, 20 tokens: exact match
  (`Thend , and the first time the game was released in the United States . The game was released on`).
- Release created by copy; V1/V2/V3 artifacts untouched.
- Restart incident documented: the run was restarted by an unattended-upgrades
  service sweep at 2026-12-05 06:12 and recovered by resuming from step 14,600
  after auto-resume was added to the launcher.

### Deployment

| Item | Value |
|---|---|
| Deployed | 2026-12-05T14:31Z |
| Server path | `/home/jeff/app/model.safetensors` |
| Deployed model SHA-256 | `749b3de366c591474b946f4e3c1d90b97107f287eddf71dca4997647638a218a` (matches the frozen export) |
| Model name | `Jeff-LLM-004` (service `--model-name`) |
| Registry | `/home/jeff/app/models.json` current = `baseline-full-v4` |
| Predecessor backup | `/home/jeff/app/backups/v3-20261205T143101Z/` |

Verification performed on the deployed files: the swapped model hash matches
the frozen export, the service is active, `/health` reports `Jeff-LLM-004`, and
the runtime reproduces the reference output exactly on prompt `The` for 20
greedy tokens.

### Rollback

```bash
ssh jeff-live
sudo systemctl stop jeff
sudo cp -p /home/jeff/app/backups/v3-20261205T143101Z/* /home/jeff/app/
sudo chown jeff:jeff /home/jeff/app/model.safetensors /home/jeff/app/config.json /home/jeff/app/tokenizer.json /home/jeff/app/models.json
# restore --model-name Jeff-LLM-003 in /etc/systemd/system/jeff.service if needed
sudo systemctl daemon-reload
sudo systemctl start jeff
```

### Known limitations

- One run, ~1 epoch; 5.84M parameters.
- 256-token context.
- English WikiText only; no factual grounding.
- BPB is not a measure of chat quality.
- CPU-only measurements; no GPU path tested.