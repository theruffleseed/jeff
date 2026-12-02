# Model Release Record

## Jeff-LLM-002 (baseline_full_v2) — promoted 2026-12-02

**Decision:** owner-approved promotion of `runs/baseline_full_v2` to the live site.

### Identity

| Field | Value |
|---|---|
| Model name | `Jeff-LLM-002` |
| Run | `baseline_full_v2` |
| Parameters | 5,839,360 |
| Layers / width / heads | 6 / 256 / 4 |
| Context length | 256 |
| Tokenizer | independently trained BPE, 4,096 vocab |
| Seed | 20261202 |
| Steps | 1,500 |
| Training tokens | 12,288,000 |
| Train data | full WikiText-103-raw-v1 train split (155M tokens) |

### Measured results

Full-split evaluation, 200 batches per split:

| Split | Loss | Perplexity | bits/byte |
|---|---:|---:|---:|
| Train | 4.4631 | 86.76 | 1.8710 |
| Validation | 4.4632 | 86.76 | 1.7883 |
| Test | 4.4834 | 88.53 | 1.8717 |

In-training validation checkpoints (sampled, 2,560 tokens):

| Step | val_bpb |
|---:|---:|
| 1250 | 1.8820 |
| 1300 | 1.9003 |
| 1350 | 1.8013 |
| 1400 | 1.7619 |
| 1450 | **1.7031** (best, selected) |

Note the discrepancy between the in-training sampled validation (1.7031)
and the full-split evaluation (1.7883). Both are reported; the full-split
number is the authoritative one for comparison.

### Comparison with predecessor

| Metric | Jeff-LLM-001 | Jeff-LLM-002 | Change |
|---|---:|---:|---:|
| Training tokens | 3.07M | 12.29M | 4× |
| Validation bpb | 2.1358 | 1.7883 | −0.3475 |
| Test bpb | 2.2018 | 1.8717 | −0.3301 |
| Validation perplexity | 174.2 | 86.8 | −50% |

Caveat: the two models use different tokenizers, so perplexity is not
directly comparable. bits/byte is the valid cross-tokenizer metric.

### Artifacts

| Item | Value |
|---|---|
| Local export | `artifacts/release_v2/` |
| model.safetensors SHA-256 | `2156c5fb4ced894e1775e47ae834dd9b8dce0252ec226897cfb4f0a21a230676` |
| tokenizer.json SHA-256 | `5717bac880480d8d959783969aea6b886dddfe8174021edff1edf5d8e3f9c3f9` |
| Server path | `/home/jeff/app/model.safetensors` |
| Predecessor backup | `/home/jeff/app/backups/v1-20261202T234735Z/` |

### Verification performed

- SHA-256 of uploaded model and tokenizer match the local export exactly.
- Rust/Candle greedy output matches the PyTorch reference byte-for-byte:
  `The` → `Thewriter , and the first time , the`
- Live API returns `Jeff-LLM-002`, HTTP 200, generation working.
- Service restarted cleanly; `jeff` and `nginx` both active.

### Rollback

```bash
ssh jeff-vps
sudo systemctl stop jeff
cp /home/jeff/app/backups/v1-20261202T234735Z/* /home/jeff/app/
sudo chown jeff:jeff /home/jeff/app/model.safetensors /home/jeff/app/tokenizer.json /home/jeff/app/config.json
sudo systemctl start jeff
```

### Known limitations

- Continues text; cannot answer questions or follow instructions.
- No factual grounding; produces plausible-looking but invented acronyms.
- 256-token context.
- No persistent memory; chat does not update weights.
- Trained on a single corpus (WikiText-103), so domain coverage is narrow.
