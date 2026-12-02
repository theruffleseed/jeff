#!/usr/bin/env python3
"""Generate text from a trained checkpoint."""

import argparse
import sys
from pathlib import Path

import torch

sys.path.insert(0, str(Path(__file__).parent.parent / "src"))

from jeff.model import TinyTransformer, ModelConfig
from jeff.tokenizer import load_tokenizer
from jeff.train import load_checkpoint


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--checkpoint", required=True)
    parser.add_argument("--tokenizer", required=True)
    parser.add_argument("--prompt", default="The")
    parser.add_argument("--max-tokens", type=int, default=100)
    parser.add_argument("--temperature", type=float, default=0.8)
    parser.add_argument("--top-k", type=int, default=40)
    parser.add_argument("--seed", type=int, default=42)
    args = parser.parse_args()

    torch.manual_seed(args.seed)

    tokenizer = load_tokenizer(args.tokenizer)
    ckpt = torch.load(args.checkpoint, map_location="cpu", weights_only=False)

    model_config = ModelConfig(**ckpt["model_config"])
    model = TinyTransformer(model_config)
    model.load_state_dict(ckpt["model_state"])
    model.eval()

    encoded = tokenizer.encode(args.prompt)
    if hasattr(encoded, "ids"):
        ids = encoded.ids
    else:
        ids = encoded

    idx = torch.tensor([ids], dtype=torch.long)
    output = model.generate(
        idx,
        max_new_tokens=args.max_tokens,
        temperature=args.temperature,
        top_k=args.top_k,
    )

    generated_ids = output[0].tolist()
    text = tokenizer.decode(generated_ids)
    print(f"Prompt: {args.prompt}")
    print(f"Generated: {text}")


if __name__ == "__main__":
    main()
