# V3 Audit Runbook

Purpose: run the same deterministic evaluation on V1, V2 and V3, then freeze
V3 without modifying any prior artifact.

## Model map

| Model | Checkpoint | Data | Tokenizer |
|---|---|---|---|
| V1 | `runs/baseline_3m/best_checkpoint.pt` | `data/wikitext103/bpe` | `artifacts/tokenizer/bpe/tokenizer.json` |
| V2 | `runs/baseline_full_v2/best_checkpoint.pt` | `data/wikitext103_full` | `artifacts/tokenizer/bpe_full/tokenizer.json` |
| V3 | `runs/baseline_full_v3/final_checkpoint.pt` | `data/wikitext103_full` | `artifacts/tokenizer/bpe_full/tokenizer.json` |

The V3 canonical row uses the final checkpoint because it wins the fixed audit.
The best checkpoint is audited separately and recorded in `V3_AUDIT.md`.

V1 and V2/V3 use different tokenizers. The underlying validation and test
WikiText documents are the same, so bits/byte is the comparison metric. V1's
training split is a 5,000-document subset; train BPB is not a like-for-like
corpus comparison.

## Evaluate

```bash
PYTHONPATH=src .venv/bin/python scripts/audit_eval.py \
  --checkpoint runs/baseline_3m/best_checkpoint.pt \
  --data-dir data/wikitext103/bpe \
  --tokenizer artifacts/tokenizer/bpe/tokenizer.json \
  --name V1 --train-windows 512 --val-windows 512 --test-windows 512 \
  --batch-size 32 --output runs/audit_v1.json

PYTHONPATH=src .venv/bin/python scripts/audit_eval.py \
  --checkpoint runs/baseline_full_v2/best_checkpoint.pt \
  --data-dir data/wikitext103_full \
  --tokenizer artifacts/tokenizer/bpe_full/tokenizer.json \
  --name V2 --train-windows 512 --val-windows 512 --test-windows 512 \
  --batch-size 32 --output runs/audit_v2.json

PYTHONPATH=src .venv/bin/python scripts/audit_eval.py \
  --checkpoint runs/baseline_full_v3/final_checkpoint.pt \
  --data-dir data/wikitext103_full \
  --tokenizer artifacts/tokenizer/bpe_full/tokenizer.json \
  --name V3 --train-windows 512 --val-windows 512 --test-windows 512 \
  --batch-size 32 --output runs/audit_v3.json
```

The report uses:

- one fixed set of 512 evenly spaced windows per split;
- special tokens 0/1/2 excluded from loss and bytes;
- exact UTF-8 bytes from the ByteLevel token map;
- `(nats / bytes) / ln(2)`.

## Compare

```bash
PYTHONPATH=src .venv/bin/python scripts/audit_compare.py \
  --v1 runs/audit_v1.json \
  --v2 runs/audit_v2.json \
  --v3 runs/audit_v3.json \
  --output V1_V2_V3_COMPARISON.md
```

V3 remains `pending` until `runs/audit_v3.json` exists. After the fixed audit,
copy the final-checkpoint record to `runs/audit_v3.json` and keep the
best-checkpoint record as `runs/audit_v3_best_step5050.json`.

## After V3 completes

1. Confirm `summary.json` and `final_checkpoint.pt` exist.
2. Run the V3 audit above.
3. Reconcile `tokens_processed` from the step count and training log. The
   counter is known to undercount after the step-400 resume. Canonical tokens
   are `total_steps * 8192`.
4. Hash and copy the final and best checkpoints, tokenizer, config, training
   log and audit record into an immutable `artifacts/release_v3/`.
5. Verify PyTorch/Candle inference parity on a fixed prompt set.
6. Record the source commit and dirty state.
7. Produce:
   - `V3_AUDIT.md`
   - `V1_V2_V3_COMPARISON.md`
   - `VPS_CAPACITY_ASSESSMENT.md`
8. Model promotion is a separate owner decision. V4 training, if approved, runs
   separately; this runbook covers V3 only.

## Reliability checks

- Resume from `checkpoint_000400.pt` restored optimizer and RNG state, but the
  token counter was inconsistent. Treat step count and log as authoritative.
- Old `eval.json` values used random batches; do not mix them with the fixed
  audit values.
- The validation/test text is the same across V1/V2/V3; the tokenizers differ,
  which is why BPB is the primary metric.
- No V3 artifact is overwritten or moved. Copy only.

## Tests

```bash
PYTHONPATH=src .venv/bin/python -m pytest -q tests/test_audit.py
```

Covers deterministic indices, exact byte lengths, BPB math, and real-tokenizer
byte-map round trips when the local artifacts are present.
