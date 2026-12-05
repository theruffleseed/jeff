#!/usr/bin/env python3
"""Score an SFT checkpoint on a fixed instruction set (greedy, EOS-stopped)."""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

import torch

sys.path.insert(0, str(Path(__file__).parent.parent / "src"))

from jeff.model import ModelConfig, TinyTransformer
from jeff.tokenizer import load_tokenizer

PROMPT_TEMPLATE = "### Instruction:\n{instruction}\n### Response:\n"
EOS_ID = 2

CHECKS = [
    ("who are you?", ["jeff"]),
    ("what is your name?", ["jeff"]),
    ("are you a human?", ["no"]),
    ("are you alive?", ["no"]),
    ("what can you do?", ["answer", "chat", "help", "question"]),
    ("hi", ["help", "hello", "hi"]),
    ("thanks", ["welcome", "happy", "problem"]),
    ("goodbye", ["bye", "care", "later"]),
    ("what is the capital of France?", ["paris"]),
    ("what is the capital of Japan?", ["tokyo"]),
    ("what is the capital of Italy?", ["rome"]),
    ("what is the capital of Germany?", ["berlin"]),
    ("what is 7 plus 5?", ["12"]),
    ("what is 9 plus 3?", ["12"]),
    ("what is 2 plus 2?", ["4"]),
    ("what is 10 minus 4?", ["6"]),
    ("what is 6 times 7?", ["42"]),
    ("spell dog", ["d o g"]),
    ("spell cat", ["c a t"]),
    ("spell jeff", ["j e f f"]),
    ("repeat after me: keep it simple", ["keep it simple"]),
    ("count to 5", ["1, 2, 3, 4, 5"]),
    ("what color is the sky?", ["blue"]),
    ("what color is grass?", ["green"]),
    ("how many days are in a week?", ["7"]),
    ("how many months are in a year?", ["12"]),
    ("what is the largest planet?", ["jupiter"]),
    ("what is the chemical symbol for water?", ["h2o"]),
    ("what is the opposite of hot?", ["cold"]),
    ("what is the plural of city?", ["cities"]),
    ("what do bees make?", ["honey"]),
]


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--checkpoint", required=True)
    parser.add_argument("--tokenizer", required=True)
    parser.add_argument("--max-tokens", type=int, default=80)
    args = parser.parse_args()

    tokenizer = load_tokenizer(args.tokenizer)
    ckpt = torch.load(args.checkpoint, map_location="cpu", weights_only=False)
    config = ModelConfig(**ckpt["model_config"])
    model = TinyTransformer(config)
    model.load_state_dict(ckpt["model_state"])
    model.eval()

    passed = 0
    for instruction, accepted in CHECKS:
        prompt = PROMPT_TEMPLATE.format(instruction=instruction)
        ids = tokenizer.encode(prompt)
        ids = ids.ids if hasattr(ids, "ids") else ids
        ids = [1] + ids
        input_ids = torch.tensor([ids], dtype=torch.long)
        with torch.no_grad():
            output = model.generate(
                input_ids,
                max_new_tokens=args.max_tokens,
                temperature=1.0,
                top_k=1,
                eos_id=EOS_ID,
            )
        text = tokenizer.decode(output[0, len(ids) :].tolist()).strip()
        ok = any(token in text.lower() for token in accepted)
        passed += int(ok)
        print(f"[{'PASS' if ok else 'FAIL'}] {instruction} -> {text!r}")

    print(f"\nscore: {passed}/{len(CHECKS)} ({100.0 * passed / len(CHECKS):.1f}%)")


if __name__ == "__main__":
    main()