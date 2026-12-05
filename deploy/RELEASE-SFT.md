# Model Release Record

## Jeff-LLM-004-sft (sft_v4_masked_v3) - promoted 2026-12-05

**Decision:** owner-approved promotion of the SFT chat model. The live site now
serves `Jeff-LLM-004-sft` with the chat template enabled.

### Identity

| Field | Value |
|---|---|
| Model name | `Jeff-LLM-004-sft` |
| Run | `sft_v4_masked_v3` |
| Base | `baseline_full_v4` (step 18,925) |
| Parameters | 5,839,360 |
| Context length | 256 |
| Tokenizer | BPE, 4,096 vocab |
| SFT steps | 1,200 |
| SFT data | 1,005 synthetic instruction/response pairs (masked loss) |
| SFT val loss | 0.6511 |
| SFT response-token accuracy | 0.8050 |
| Fixed instruction bench | 27/31 (87.1%) |

### Chat template

The runtime runs with `--chat-template`, which wraps each request as:

```
### Instruction:
<user prompt>
### Response:
<reply>
```

prepends BOS, and stops at `<eos>` (id 2). The chat UI sends raw prompts; the
server applies the template. Chat defaults are temperature 0.3 and top-k 1
(greedy) for stability on this small model.

### Verification

- Fixed 31-item instruction bench: **27/31**. Only arithmetic (9+3, 2+2, 6×7)
  and "count to 5" (repetition loop) fail.
- Deployed-file generation matches the exported reference exactly.
- `/health` reports `Jeff-LLM-004-sft`; `/login` 200.
- V4 base parity is unchanged by the EOS/template runtime changes.

### Artifacts

| Item | Value |
|---|---|
| Export | `artifacts/release_sft_v3/` (local, git-ignored) |
| model.safetensors SHA-256 | `71120ad6dd41d88ae076ba33e8a4a45ff6fa587d3597774cce0dc4e4c65bab1a` |
| Runtime SHA-256 | `e90bdad6f04d8c36e689b4b50f304898a8fad1646010e9706f887223d1bf5ee9` |
| Training run | `runs/sft_v4_masked_v3/` |

### Deployment

| Item | Value |
|---|---|
| Deployed | 2026-12-05T15:23Z |
| Predecessor backup | `/home/jeff/app/backups/sft-v1-20261205T152301Z/` |
| Service | `--model-name Jeff-LLM-004-sft --chat-template` |
| Registry | `models.json` current = `baseline-full-v4-sft` |

### Rollback

```bash
ssh jeff-live
sudo systemctl stop jeff
sudo cp -p /home/jeff/app/backups/sft-v1-20261205T152301Z/* /home/jeff/app/
sudo chown jeff:jeff /home/jeff/app/model.safetensors /home/jeff/app/config.json /home/jeff/app/tokenizer.json /home/jeff/app/models.json
sudo systemctl start jeff
```

### Known limitations

- 5.84M parameters, 256 context; synthetic instruction data.
- Arithmetic and repetition remain unreliable; unfamiliar prompts can still be
  answered incorrectly.
- Not a general assistant and not safety-tuned.
- Evaluation is a fixed 31-item bench plus qualitative review, not a standard
  benchmark.