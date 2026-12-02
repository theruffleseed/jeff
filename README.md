# Jeff — Independent Small Language Model

An independently trained tiny language model for research into continual learning and self-improvement.

## Status

Phase 0 research complete. Initial implementation in progress.

## Project structure

```
├── documents/          # Approved specifications (v1.0, unmodified)
├── research/phase-0/   # Research reports and proposals
├── src/jeff/           # Python reference implementation
│   ├── model.py        # Tiny decoder-only Transformer
│   ├── tokenizer.py    # Byte-level and BPE tokenizers
│   ├── data.py         # Dataset loading and shard management
│   └── train.py        # Training loop with AdamW and checkpointing
├── tests/              # Test suite
├── scripts/            # Data preparation, training, generation
├── artifacts/          # Tokenizer and model artifacts (gitignored)
├── data/               # Training data (gitignored)
└── runs/               # Training runs and checkpoints (gitignored)
```

## Quick start

```bash
# Install dependencies
pip install -e ".[dev]"

# Run tests
pytest

# Prepare data (requires approval)
python scripts/prepare_data.py

# Run smoke test (requires approval)
python scripts/train_smoke.py --model control --max-steps 100

# Generate text
python scripts/generate.py --checkpoint runs/smoke/final_checkpoint.pt --tokenizer artifacts/tokenizer/tokenizer.json
```

## Model configurations

| Config | Parameters | Layers | Width | Heads | MLP | Context |
|--------|-----------|--------|-------|-------|-----|---------|
| Control | 854,656 | 4 | 128 | 4 | 512 | 256 |
| Baseline | 5,839,360 | 6 | 256 | 4 | 1,024 | 256 |

## Governance

- No pretrained foundational weights.
- No teacher-generated training data without policy amendment.
- Owner approval required for experiments, dataset ingestion, model releases, spending and external APIs.
- See `documents/` for approved specifications and `research/phase-0/` for research reports.
