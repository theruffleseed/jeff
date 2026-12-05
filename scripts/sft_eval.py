#!/usr/bin/env python3
"""Generate chat-template replies from a checkpoint for qualitative SFT review."""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

import torch

sys.path.insert(0, str(Path(__file__).parent.parent / "src"))

from jeff.model import ModelConfig, TinyTransformer
from jeff.tokenizer import load_tokenizer

PROMPT_TEMPLATE = "### Instruction:\n{instruction}\n### Response:\n"
EOS_ID = 2


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--checkpoint", required=True)
    parser.add_argument("--tokenizer", required=True)
    parser.add_argument("--prompts", default="data/sft_v4/eval_prompts.jsonl")
    parser.add_argument("--max-tokens", type=int, default=80)
    parser.add_argument("--temperature", type=float, default=0.7)
    parser.add_argument("--top-k", type=int, default=40)
    parser.add_argument("--seed", type=int, default=42)
    args = parser.parse_args()

    torch.manual_seed(args.seed)
    tokenizer = load_tokenizer(args.tokenizer)
    ckpt = torch.load(args.checkpoint, map_location="cpu", weights_only=False)
    config = ModelConfig(**ckpt["model_config"])
    model = TinyTransformer(config)
    model.load_state_dict(ckpt["model_state"])
    model.eval()

    prompts = []
    path = Path(args.prompts)
    if path.exists():
        for line in path.read_text().splitlines():
            if line.strip():
                prompts.append(json.loads(line)["instruction"])
    if not prompts:
        prompts = ["hi", "who are you?", "what is the capital of Japan?"]

    for instruction in prompts:
        prompt = PROMPT_TEMPLATE.format(instruction=instruction)
        ids = tokenizer.encode(prompt)
        ids = ids.ids if hasattr(ids, "ids") else ids
        ids = [1] + ids
        input_ids = torch.tensor([ids], dtype=torch.long)
        output = model.generate(
            input_ids,
            max_new_tokens=args.max_tokens,
            temperature=args.temperature,
            top_k=args.top_k,
            eos_id=EOS_ID,
        )
        new_ids = output[0, len(ids) :].tolist()
        text = tokenizer.decode(new_ids).strip()
        print(f"Q: {instruction}")
        print(f"A: {text or '(empty)'}")
        print()


if __name__ == "__main__":
    main()