#!/usr/bin/env python3
"""Prepare the full WikiText-103 corpus with bounded memory.

Streams the HuggingFace dataset in batches, trains an independent BPE
tokenizer on a bounded training sample, and writes uint16 token shards
incrementally so the full corpus never sits in RAM at once.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "src"))

from jeff.tokenizer import TokenizerConfig, train_bpe_tokenizer

DATASET = "Salesforce/wikitext"
CONFIG = "wikitext-103-raw-v1"


def iter_texts(split: str, limit: int | None = None):
    """Yield non-empty document texts one at a time."""
    from datasets import load_dataset

    ds = load_dataset(DATASET, CONFIG, split=split, streaming=True)
    n = 0
    for row in ds:
        text = row["text"]
        if text and text.strip():
            yield text
            n += 1
            if limit is not None and n >= limit:
                return


def write_shards(texts, tokenizer, out_dir: Path, shard_size: int, bos: int, eos: int):
    out_dir.mkdir(parents=True, exist_ok=True)
    buffer: list[int] = []
    shard_idx = 0
    total = 0
    shard_names: list[str] = []

    def flush():
        nonlocal buffer, shard_idx
        if not buffer:
            return
        name = f"shard_{shard_idx:04d}.bin"
        np.array(buffer, dtype=np.uint16).tofile(out_dir / name)
        shard_names.append(name)
        shard_idx += 1
        buffer = []

    for text in texts:
        ids = tokenizer.encode(text).ids
        buffer.append(bos)
        buffer.extend(ids)
        buffer.append(eos)
        total += len(ids) + 2
        while len(buffer) >= shard_size:
            flush()

    flush()
    (out_dir / "manifest.json").write_text(json.dumps({
        "total_tokens": total,
        "num_shards": len(shard_names),
        "shard_size": shard_size,
        "dtype": "uint16",
        "shards": shard_names,
    }, indent=2))
    return total, len(shard_names)


def sha256(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--output-dir", default="data/wikitext103_full")
    ap.add_argument("--tokenizer-dir", default="artifacts/tokenizer/bpe_full")
    ap.add_argument("--vocab-size", type=int, default=4096)
    ap.add_argument("--shard-size", type=int, default=20_000_000)
    ap.add_argument("--tokenizer-sample", type=int, default=200_000)
    args = ap.parse_args()

    out = Path(args.output_dir)
    tok_dir = Path(args.tokenizer_dir)
    tok_dir.mkdir(parents=True, exist_ok=True)

    print("Training BPE tokenizer on a bounded training sample…")
    sample = iter_texts("train", limit=args.tokenizer_sample)
    tokenizer = train_bpe_tokenizer(
        sample,
        config=TokenizerConfig(vocab_size=args.vocab_size),
        save_path=tok_dir / "tokenizer.json",
    )
    print(f"vocab_size={tokenizer.get_vocab_size()}")

    totals = {}
    for split in ("train", "validation", "test"):
        print(f"Tokenizing {split}…")
        total, shards = write_shards(
            iter_texts(split), tokenizer, out / split, args.shard_size, 1, 2
        )
        totals[split] = total
        print(f"  {split}: {total:,} tokens across {shards} shards")

    provenance = {
        "dataset": DATASET,
        "config": CONFIG,
        "tokenizer_type": "bpe",
        "vocab_size": args.vocab_size,
        "tokenizer_sha256": sha256(tok_dir / "tokenizer.json"),
        "train_tokens": totals["train"],
        "validation_tokens": totals["validation"],
        "test_tokens": totals["test"],
        "shard_size": args.shard_size,
    }
    (out / "provenance.json").write_text(json.dumps(provenance, indent=2))
    print("Done:", json.dumps(provenance, indent=2))


if __name__ == "__main__":
    main()
