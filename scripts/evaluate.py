#!/usr/bin/env python3
"""Evaluate a trained checkpoint: loss, perplexity, bits per byte."""

import argparse
import json
import math
import sys
from pathlib import Path

import numpy as np
import torch

sys.path.insert(0, str(Path(__file__).parent.parent / "src"))

from jeff.data import ShardDataset
from jeff.model import TinyTransformer, ModelConfig
from jeff.train import load_checkpoint


def evaluate_split(model, dataset, device, num_batches=100, context_length=256):
    model.eval()
    total_loss = 0.0
    total_tokens = 0

    with torch.no_grad():
        for i in range(num_batches):
            idx = np.random.randint(0, len(dataset))
            x, y = dataset[idx]
            x = torch.from_numpy(x).unsqueeze(0).to(device)
            y = torch.from_numpy(y).unsqueeze(0).to(device)
            _, loss = model(x, y)
            batch_tokens = y.numel()
            total_loss += loss.item() * batch_tokens
            total_tokens += batch_tokens

    avg_loss = total_loss / total_tokens
    perplexity = math.exp(avg_loss)
    return {"loss": avg_loss, "perplexity": perplexity, "tokens": total_tokens}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--checkpoint", required=True)
    parser.add_argument("--data-dir", default="data/wikitext103/bpe")
    parser.add_argument("--num-batches", type=int, default=100)
    parser.add_argument("--output", default=None)
    args = parser.parse_args()

    ckpt = torch.load(args.checkpoint, map_location="cpu", weights_only=False)
    model_config = ModelConfig(**ckpt["model_config"])
    model = TinyTransformer(model_config)
    model.load_state_dict(ckpt["model_state"])
    model.eval()

    results = {"checkpoint": args.checkpoint, "step": ckpt.get("step", 0)}

    for split in ["train", "validation", "test"]:
        split_dir = Path(args.data_dir) / split
        if not split_dir.exists():
            continue
        dataset = ShardDataset(split_dir, context_length=model_config.context_length)
        metrics = evaluate_split(model, dataset, "cpu", args.num_batches)
        results[split] = metrics
        print(f"{split:12s} | loss {metrics['loss']:.4f} | ppl {metrics['perplexity']:.2f} | tokens {metrics['tokens']:,}")

    # Bits per byte (using raw byte count from provenance)
    provenance_path = Path(args.data_dir) / "provenance.json"
    if provenance_path.exists():
        provenance = json.loads(provenance_path.read_text())
        results["provenance"] = provenance

    if args.output:
        Path(args.output).write_text(json.dumps(results, indent=2))
        print(f"\nResults saved to {args.output}")


if __name__ == "__main__":
    main()
