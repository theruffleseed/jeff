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


def compute_bits_per_byte(model, dataset, device, num_batches=100, tokenizer_path=None):
    """Compute bits per byte for cross-tokenizer comparison."""
    model.eval()
    total_nats = 0.0
    total_bytes = 0

    with torch.no_grad():
        for i in range(num_batches):
            idx = np.random.randint(0, len(dataset))
            x, y = dataset[idx]
            x_t = torch.from_numpy(x).unsqueeze(0).to(device)
            y_t = torch.from_numpy(y).unsqueeze(0).to(device)
            logits, loss = model(x_t, y_t)

            # Approximate bytes: decode tokens and count UTF-8 bytes
            token_ids = y_t[0].tolist()
            if tokenizer_path:
                from jeff.tokenizer import load_tokenizer
                tok = load_tokenizer(tokenizer_path)
                text = tok.decode(token_ids)
            else:
                # Byte tokenizer: each token >= 3 is one byte
                text = bytes(t - 3 for t in token_ids if t >= 3).decode("utf-8", errors="replace")

            total_nats += loss.item() * len(token_ids)
            total_bytes += len(text.encode("utf-8"))

    bits_per_byte = (total_nats / total_bytes) / math.log(2) if total_bytes > 0 else float("inf")
    return bits_per_byte


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--checkpoint", required=True)
    parser.add_argument("--data-dir", default="data/wikitext103/bpe")
    parser.add_argument("--tokenizer", default=None)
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
        bpb = compute_bits_per_byte(
            model, dataset, "cpu", min(args.num_batches, 50), args.tokenizer
        )
        metrics["bits_per_byte"] = round(bpb, 4)
        results[split] = metrics
        print(
            f"{split:12s} | loss {metrics['loss']:.4f} | ppl {metrics['perplexity']:.2f} "
            f"| bpb {metrics['bits_per_byte']:.4f} | tokens {metrics['tokens']:,}"
        )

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
