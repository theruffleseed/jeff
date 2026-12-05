# Model Release Record

## Jeff-LLM-004-sft (sft_v4_masked) - promoted 2026-12-05

**Decision:** owner-approved promotion of the SFT chat model. The live site now
serves `Jeff-LLM-004-sft` with the chat template enabled.

### Identity

| Field | Value |
|---|---|
| Model name | `Jeff-LLM-004-sft` |
| Run | `sft_v4_masked` |
| Base | `baseline_full_v4` (step 18,925) |
| Parameters | 5,839,360 |
| Context length | 256 |
| Tokenizer | BPE, 4,096 vocab |
| SFT steps | 400 |
| SFT data | 417 synthetic instruction/response pairs (masked loss) |
| SFT val loss | 1.0354 |
| SFT response-token accuracy | 0.7558 |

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

- 8/8 sample prompts correct through the real HTTP chat path locally
  (greetings, identity, capabilities, spelling, repeat, human check, thanks,
  goodbye).
- Deployed-file generation matches the exported reference exactly.
- `/health` reports `Jeff-LLM-004-sft`; `/login` 200.
- V4's base parity is unchanged by the EOS/template runtime changes.

### Artifacts

| Item | Value |
|---|---|
| Export | `artifacts/release_sft/` (local, git-ignored) |
| model.safetensors SHA-256 | `7351ec5b15092c1939d74d79f49fbd52658774bc3cd46747059bfe45c4eef18d` |
| Runtime SHA-256 | `e90bdad6f04d8c36e689b4b50f304898a8fad1646010e9706f887223d1bf5ee9` |
| Training run | `runs/sft_v4_masked/` |

### Deployment

| Item | Value |
|---|---|
| Deployed | 2026-12-05T15:08Z |
| Predecessor backup | `/home/jeff/app/backups/v4-sftbase-20261205T150823Z/` |
| Service | `--model-name Jeff-LLM-004-sft --chat-template` |
| Registry | `models.json` current = `baseline-full-v4-sft` |

### Rollback

```bash
ssh jeff-live
sudo systemctl stop jeff
sudo cp -p /home/jeff/app/backups/v4-sftbase-20261205T150823Z/* /home/jeff/app/
sudo chown jeff:jeff /home/jeff/app/jeff-runtime /home/jeff/app/model.safetensors /home/jeff/app/config.json /home/jeff/app/tokenizer.json /home/jeff/app/models.json
# restore --model-name Jeff-LLM-004 and remove --chat-template in /etc/systemd/system/jeff.service
sudo systemctl daemon-reload
sudo systemctl start jeff
```

### Known limitations

- 5.84M parameters, 256 context; narrow synthetic data.
- Factual recall, arithmetic, and some definitions remain unreliable; it can
  loop on unfamiliar prompts.
- Not a general assistant and not safety-tuned.
- Evaluation is qualitative, not a benchmark.