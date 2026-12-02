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

### Environment setup (WSL2 Ubuntu)

```bash
# Install uv (if not present)
curl -LsSf https://astral.sh/uv/install.sh | sh

# Install Python 3.12 and create venv on Linux filesystem
uv python install 3.12
uv venv --python 3.12 ~/jeff-venv
ln -sf ~/jeff-venv .venv

# Install dependencies
. .venv/bin/activate
uv pip install torch --index-url https://download.pytorch.org/whl/cpu
uv pip install numpy tokenizers safetensors datasets huggingface-hub pytest pytest-cov
```

### Run

```bash
# Run tests
PYTHONPATH=src .venv/bin/python -m pytest tests/ -v

# Prepare data (requires approval)
PYTHONPATH=src .venv/bin/python scripts/prepare_data.py --max-train-texts 5000

# Run smoke test (requires approval)
PYTHONPATH=src .venv/bin/python scripts/train_smoke.py --model control --max-steps 100

# Generate text
PYTHONPATH=src .venv/bin/python scripts/generate.py \
  --checkpoint runs/smoke/final_checkpoint.pt \
  --tokenizer artifacts/tokenizer/tokenizer.json

# Export to safetensors for Rust runtime
PYTHONPATH=src .venv/bin/python scripts/export_safetensors.py \
  --checkpoint runs/smoke/final_checkpoint.pt \
  --tokenizer artifacts/tokenizer/tokenizer.json
```

### WSL memory configuration

The project uses `~/.wslconfig` to allocate 6GB RAM and 4GB swap to WSL2:

```ini
[wsl2]
memory=6GB
processors=8
swap=4GB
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
