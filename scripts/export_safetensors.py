#!/usr/bin/env python3
"""Export a PyTorch checkpoint to safetensors for the Rust runtime."""

import argparse
import json
import sys
from pathlib import Path

import torch
from safetensors.torch import save_file

sys.path.insert(0, str(Path(__file__).parent.parent / "src"))

from jeff.model import ModelConfig
from jeff.tokenizer import load_tokenizer


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--checkpoint", required=True)
    parser.add_argument("--tokenizer", required=True)
    parser.add_argument("--output-dir", default="artifacts/release")
    args = parser.parse_args()

    output_dir = Path(args.output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)

    ckpt = torch.load(args.checkpoint, map_location="cpu", weights_only=False)
    model_config = ModelConfig(**ckpt["model_config"])

    # Save model weights as safetensors
    state_dict = ckpt["model_state"]
    save_file(state_dict, str(output_dir / "model.safetensors"))

    # Copy tokenizer
    import shutil
    shutil.copy(args.tokenizer, output_dir / "tokenizer.json")

    # Save config
    config = {
        "model": ckpt["model_config"],
        "step": ckpt.get("step", 0),
        "val_loss": ckpt.get("val_loss"),
    }
    (output_dir / "config.json").write_text(json.dumps(config, indent=2))

    print(f"Exported to {output_dir}:")
    print(f"  model.safetensors")
    print(f"  tokenizer.json")
    print(f"  config.json")


if __name__ == "__main__":
    main()
