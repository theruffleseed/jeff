#!/usr/bin/env python3
"""Run a bounded smoke training experiment."""

import argparse
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent / "src"))

from jeff.data import ShardDataset
from jeff.model import ModelConfig
from jeff.tokenizer import load_tokenizer
from jeff.train import TrainConfig, train


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--data-dir", default="data/wikitext103/bpe")
    parser.add_argument("--output-dir", default="runs/smoke")
    parser.add_argument("--model", choices=["control", "baseline", "v5"], default="control")
    parser.add_argument("--tokenizer", default=None, help="tokenizer.json for bits/byte validation")
    parser.add_argument("--max-steps", type=int, default=100)
    parser.add_argument("--micro-batch-size", type=int, default=4)
    parser.add_argument("--grad-accum-steps", type=int, default=1)
    parser.add_argument("--seed", type=int, default=20261202)
    parser.add_argument("--resume", default=None,
                        help="checkpoint path to resume from")
    args = parser.parse_args()

    model_config = ModelConfig.control() if args.model == "control" else (
        ModelConfig.v5() if args.model == "v5" else ModelConfig()
    )

    tokenizer = load_tokenizer(args.tokenizer) if args.tokenizer else None

    train_dataset = ShardDataset(Path(args.data_dir) / "train", context_length=256)
    val_dataset = ShardDataset(Path(args.data_dir) / "validation", context_length=256)

    print(f"Train dataset: {len(train_dataset):,} samples")
    print(f"Validation dataset: {len(val_dataset):,} samples")

    config = TrainConfig(
        model=model_config,
        max_steps=args.max_steps,
        micro_batch_size=args.micro_batch_size,
        grad_accum_steps=args.grad_accum_steps,
        eval_interval=50,
        eval_steps=10,
        checkpoint_interval=50,
        seed=args.seed,
        output_dir=args.output_dir,
    )

    summary = train(config, train_dataset, val_dataset, tokenizer, args.resume)
    print(f"\nSmoke test complete. Summary saved to {args.output_dir}/summary.json")


if __name__ == "__main__":
    main()
