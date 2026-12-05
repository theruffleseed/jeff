# V1 / V2 / V3 / V4 Audit Comparison

Generated from `scripts/audit_eval.py` records. Missing measurements are shown as `—`. Each row uses the final checkpoint; best checkpoints are compared in the per-model audit notes.

## Results

| Model | Step | Train BPB | Validation BPB | Test BPB | Validation loss | Test loss |
|---|---:|---:|---:|---:|---:|---:|
| V1 | 2300 | 1.9508 | 2.1466 | 2.1862 | 5.2251 | 5.2426 |
| V2 | 1450 | 1.8593 | 1.8181 | 1.8487 | 4.5243 | 4.5183 |
| V3 | 6000 | 1.5056 | 1.4731 | 1.4858 | 3.6659 | 3.6313 |
| V4 | 18925 | 1.3728 | 1.3411 | 1.3550 | 3.3372 | 3.3117 |

## Change
- Validation: V3 is -0.3450 BPB versus V2 (1.4731 versus 1.8181).
- Test: V3 is -0.3629 BPB versus V2 (1.4858 versus 1.8487).
- Validation: V4 is -0.1321 BPB versus V3 (1.3411 versus 1.4731).
- Test: V4 is -0.1308 BPB versus V3 (1.3550 versus 1.4858).
- Validation: V4 is -0.4770 BPB versus V2 (1.3411 versus 1.8181).
- Test: V4 is -0.4937 BPB versus V2 (1.3550 versus 1.8487).

## Method

- Every split uses a fixed set of 512 evenly spaced windows.
- Special tokens 0, 1 and 2 are excluded from both the loss numerator and the byte denominator.
- Bytes are the exact UTF-8 length from the ByteLevel tokenizer's token map, not a decoded-window approximation.
- Bits/byte is `(sum of token nats / UTF-8 bytes) / ln(2)`.
- All models are evaluated with dropout disabled and batch size 32 on CPU.

## Dataset and tokenizer caveats

- V1 uses `data/wikitext103/bpe` and its own BPE tokenizer.
- V2, V3 and V4 use `data/wikitext103_full` and the full-corpus BPE tokenizer.
- The underlying WikiText-103 validation and test documents are the same; BPB is the cross-tokenizer comparison metric.
- V1's training split is a 5,000-document subset, so train BPB is not a like-for-like corpus comparison. Validation and test are.
- Previous `eval.json` values used random batches and are not directly comparable to this fixed-sample audit.

## Reproducibility

| Model | Checkpoint step | Checkpoint SHA-256 | Tokenizer SHA-256 | Git commit | Dirty |
|---|---:|---|---|---|---|
| V1 | 2300 | `db52e90a7f09` | `6b78ffa19a32` | `951343a6e0d5` | True |
| V2 | 1450 | `0ad3cb6523a4` | `5717bac88048` | `951343a6e0d5` | True |
| V3 | 6000 | `b9291f5d4855` | `5717bac88048` | `951343a6e0d5` | True |
| V4 | 18925 | `01ecca222357` | `5717bac88048` | `b22fa3742a86` | True |

`Dirty=True` means the worktree contained untracked audit/report files when the measurement ran. Evaluation code commit(s): 951343a6e0d5, b22fa3742a86.

## Source records

- V1: `runs/audit_v1.json`
- V2: `runs/audit_v2.json`
- V3: `runs/audit_v3.json`
- V4: `runs/audit_v4.json`
