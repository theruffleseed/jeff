# Jeff Training Guide

**Audience:** project owner  
**Purpose:** explain how to train, evaluate and deploy Jeff without confusing language modelling with autonomous learning

## What Jeff is

Jeff is a small decoder-only Transformer trained from random weights on English text. He is a research baseline, not a general-purpose chatbot.

Current live configuration:

- 5,839,360 parameters.
- 6 layers, width 256, 4 attention heads.
- Context length 256 tokens.
- Independently trained BPE tokenizer, 4,096 vocabulary.
- Trained on a WikiText-103-raw-v1 subset.

The live model on the VPS is the older 3M-token checkpoint. A better 50M-token local checkpoint exists but has not been promoted.

## Will Jeff learn on his own?

No. Chatting with Jeff does not update his weights.

He currently has no persistent memory, no autonomous training, no self-modification and no ability to approve experiments. Future work will investigate:

1. External memory for retrievable, revisable knowledge.
2. Scheduled consolidation of approved information.
3. Controlled weight updates with replay and regularization.
4. Independently evaluated research proposals.

These are research mechanisms, not current capabilities. Recursive self-improvement remains an open hypothesis.

## Environment

Training is intended for the local WSL2 machine, not the VPS.

```bash
cd /mnt/c/Users/ruffl/Documents/GitHub/Personal/jeff
export PATH="$HOME/.local/bin:$PATH"
export PYTHONPATH=src
```

Python environment:

```text
/home/ruffl/jeff-venv/bin/python
```

Verify tests before training:

```bash
/home/ruffl/jeff-venv/bin/python -m pytest tests/ -v
```

## Data

Prepared data is under:

```text
data/wikitext103/bpe/
├── train/
├── validation/
├── test/
└── provenance.json
```

The tokenizer is at:

```text
artifacts/tokenizer/bpe/tokenizer.json
```

Do not fit a tokenizer on validation or test text. Do not ingest a new corpus without owner approval and a provenance/rights record.

## Train

Small run:

```bash
/home/ruffl/jeff-venv/bin/python scripts/train_smoke.py \
  --model baseline \
  --data-dir data/wikitext103/bpe \
  --tokenizer artifacts/tokenizer/bpe/tokenizer.json \
  --output-dir runs/my_experiment \
  --max-steps 1000 \
  --grad-accum-steps 4
```

Passing `--tokenizer` enables validation bits/byte and selects the best
checkpoint by that metric. Without it, checkpoint selection falls back to
validation loss.

Full-corpus preparation (streaming, bounded memory):

```bash
PYTHONPATH=src /home/ruffl/jeff-venv/bin/python scripts/prepare_corpus.py \
  --output-dir data/wikitext103_full \
  --tokenizer-dir artifacts/tokenizer/bpe_full \
  --vocab-size 4096
```

Then train on the full corpus:

```bash
/home/ruffl/jeff-venv/bin/python scripts/train_smoke.py \
  --model baseline \
  --data-dir data/wikitext103_full \
  --tokenizer artifacts/tokenizer/bpe_full/tokenizer.json \
  --output-dir runs/baseline_full \
  --max-steps 20000 \
  --grad-accum-steps 16
```

Longer run:

```bash
/home/ruffl/jeff-venv/bin/python scripts/train_smoke.py \
  --model baseline \
  --data-dir data/wikitext103/bpe \
  --output-dir runs/baseline_long \
  --max-steps 20000 \
  --grad-accum-steps 16
```

For long jobs, use `nohup` so a terminal/SSH timeout does not kill training:

```bash
nohup /home/ruffl/jeff-venv/bin/python scripts/train_smoke.py \
  --model baseline \
  --data-dir data/wikitext103/bpe \
  --output-dir runs/baseline_long \
  --max-steps 20000 \
  --grad-accum-steps 16 \
  > runs/baseline_long.log 2>&1 &
```

Monitor:

```bash
tail -f runs/baseline_long.log
```

## Evaluate

```bash
/home/ruffl/jeff-venv/bin/python scripts/evaluate.py \
  --checkpoint runs/my_experiment/best_checkpoint.pt \
  --data-dir data/wikitext103/bpe \
  --tokenizer artifacts/tokenizer/bpe/tokenizer.json \
  --num-batches 100
```

Metrics:

- `loss`: average next-token negative log-likelihood.
- `perplexity`: exponentiated loss; only compare runs with the same tokenizer/split.
- `bits_per_byte`: cross-tokenizer comparison metric; lower is better.
- `distinct-1/2/3`: fraction of unique generated n-grams; higher means less repetition.
- `repetition_rate`: lower is better.

Evaluate on validation during development. Use the test split only after the model and analysis plan are frozen.

## Generate

```bash
/home/ruffl/jeff-venv/bin/python scripts/generate.py \
  --checkpoint runs/my_experiment/best_checkpoint.pt \
  --tokenizer artifacts/tokenizer/bpe/tokenizer.json \
  --prompt "The" \
  --max-tokens 100 \
  --temperature 0.8 \
  --top-k 40
```

Generation quality probes:

```bash
/home/ruffl/jeff-venv/bin/python scripts/generation_probes.py \
  --checkpoint runs/my_experiment/best_checkpoint.pt \
  --tokenizer artifacts/tokenizer/bpe/tokenizer.json \
  --max-tokens 100
```

## Export for Rust runtime

```bash
/home/ruffl/jeff-venv/bin/python scripts/parity_check.py \
  --checkpoint runs/my_experiment/best_checkpoint.pt \
  --tokenizer artifacts/tokenizer/bpe/tokenizer.json \
  --output-dir artifacts/my_release \
  --prompt "The" \
  --max-tokens 20
```

This writes:

- `model.safetensors`
- `tokenizer.json`
- `config.json`
- `reference.json` (PyTorch greedy reference for parity checks)

Verify the Rust runtime matches the PyTorch reference before deployment.

## Deploy to the test server

Current server:

- URL: `http://77.216.174.221`
- SSH alias: `jeff-vps`
- Runtime: `/home/jeff/app/jeff-runtime`
- Model files: `/home/jeff/app/model.safetensors`, `tokenizer.json`, `config.json`
- Service: `jeff.service`
- Web credentials: `/root/jeff_web_password` on the VPS

Upload a new release:

```bash
scp artifacts/my_release/model.safetensors \
    artifacts/my_release/tokenizer.json \
    artifacts/my_release/config.json \
    jeff-vps:/home/jeff/app/
```

Restart:

```bash
ssh jeff-vps 'sudo systemctl restart jeff'
```

Verify:

```bash
curl -u jeff:<web-password> http://77.216.174.221/api/status
```

## Promotion rules

Do not replace the live model merely because a new run has lower training loss or better-looking samples.

A candidate should have:

1. Better held-out bits per byte than the current model.
2. No unacceptable regression on capability/robustness probes.
3. Reproducible configuration and checkpoint.
4. Successful Rust/PyTorch parity check.
5. Owner approval for release.
6. A rollback path to the previous model.

## Current research priorities

1. Deploy and compare the 50M-token checkpoint against the live 3M checkpoint.
2. Build a fresh held-out evaluation split.
3. Add external memory with provenance and retrieval-disabled controls.
4. Test replay/EWC/cumulative retraining across multiple updates.
5. Add evidence-backed weakness records and a bounded research controller.

Do not add autonomous self-modification before these controls are proven.