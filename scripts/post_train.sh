#!/bin/sh
# Waits for the full-corpus run to finish, then evaluates and refreshes the registry.
cd /mnt/c/Users/ruffl/Documents/GitHub/Personal/jeff
export PYTHONPATH=src
PY=/home/ruffl/jeff-venv/bin/python

# Wait until the training process is gone.
while pgrep -f "train_smoke.py.*baseline_full" >/dev/null 2>&1; do
  sleep 60
done

echo "[post] training finished at $(date -u +%FT%TZ)" >> runs/post_train.log

if [ -f runs/baseline_full/best_checkpoint.pt ]; then
  $PY scripts/evaluate.py \
    --checkpoint runs/baseline_full/best_checkpoint.pt \
    --data-dir data/wikitext103_full \
    --tokenizer artifacts/tokenizer/bpe_full/tokenizer.json \
    --num-batches 100 \
    --output runs/baseline_full/eval.json >> runs/post_train.log 2>&1
fi

$PY scripts/registry.py --current baseline-3m >> runs/post_train.log 2>&1
echo "[post] done" >> runs/post_train.log