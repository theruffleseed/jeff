#!/usr/bin/env python3
"""Generation quality probes: repetition, distinct n-grams, length."""

import argparse
import json
import sys
from collections import Counter
from pathlib import Path

import torch

sys.path.insert(0, str(Path(__file__).parent.parent / "src"))

from jeff.model import TinyTransformer, ModelConfig
from jeff.tokenizer import load_tokenizer


def distinct_ngrams(tokens: list, n: int) -> float:
    if len(tokens) < n:
        return 0.0
    ngrams = [tuple(tokens[i : i + n]) for i in range(len(tokens) - n + 1)]
    return len(set(ngrams)) / len(ngrams)


def repetition_rate(tokens: list, window: int = 20) -> float:
    if len(tokens) < window * 2:
        return 0.0
    repeats = 0
    total = 0
    for i in range(len(tokens) - window):
        if tokens[i] == tokens[i + window]:
            repeats += 1
        total += 1
    return repeats / total if total > 0 else 0.0


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--checkpoint", required=True)
    parser.add_argument("--tokenizer", required=True)
    parser.add_argument("--prompts", nargs="+", default=["The", "In the", "He was", "It is", "The meaning of"])
    parser.add_argument("--max-tokens", type=int, default=100)
    parser.add_argument("--temperature", type=float, default=0.8)
    parser.add_argument("--top-k", type=int, default=40)
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--output", default=None)
    args = parser.parse_args()

    torch.manual_seed(args.seed)

    tokenizer = load_tokenizer(args.tokenizer)
    ckpt = torch.load(args.checkpoint, map_location="cpu", weights_only=False)
    model_config = ModelConfig(**ckpt["model_config"])
    model = TinyTransformer(model_config)
    model.load_state_dict(ckpt["model_state"])
    model.eval()

    results = []
    for prompt in args.prompts:
        encoded = tokenizer.encode(prompt)
        ids = encoded.ids if hasattr(encoded, "ids") else encoded
        idx = torch.tensor([ids], dtype=torch.long)
        output = model.generate(
            idx, max_new_tokens=args.max_tokens,
            temperature=args.temperature, top_k=args.top_k,
        )
        generated_ids = output[0].tolist()
        text = tokenizer.decode(generated_ids)
        new_ids = generated_ids[len(ids):]

        metrics = {
            "prompt": prompt,
            "generated_text": text,
            "total_tokens": len(generated_ids),
            "new_tokens": len(new_ids),
            "distinct_1gram": round(distinct_ngrams(new_ids, 1), 4),
            "distinct_2gram": round(distinct_ngrams(new_ids, 2), 4),
            "distinct_3gram": round(distinct_ngrams(new_ids, 3), 4),
            "repetition_rate": round(repetition_rate(new_ids), 4),
        }
        results.append(metrics)

        print(f"Prompt: {prompt}")
        print(f"  distinct-1: {metrics['distinct_1gram']:.3f} | distinct-2: {metrics['distinct_2gram']:.3f} | distinct-3: {metrics['distinct_3gram']:.3f} | repetition: {metrics['repetition_rate']:.3f}")
        print(f"  Text: {text[:200]}")
        print()

    # Aggregate
    avg = {
        "avg_distinct_1gram": round(sum(r["distinct_1gram"] for r in results) / len(results), 4),
        "avg_distinct_2gram": round(sum(r["distinct_2gram"] for r in results) / len(results), 4),
        "avg_distinct_3gram": round(sum(r["distinct_3gram"] for r in results) / len(results), 4),
        "avg_repetition_rate": round(sum(r["repetition_rate"] for r in results) / len(results), 4),
    }
    print(f"Average: {json.dumps(avg, indent=2)}")

    if args.output:
        Path(args.output).write_text(json.dumps({"probes": results, "aggregate": avg}, indent=2))


if __name__ == "__main__":
    main()
