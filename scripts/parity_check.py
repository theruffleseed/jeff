#!/usr/bin/env python3
"""Export a checkpoint and config for Rust parity testing."""

import argparse
import json
import sys
from pathlib import Path

import torch
from safetensors.torch import save_file

sys.path.insert(0, str(Path(__file__).parent.parent / "src"))

from jeff.model import ModelConfig


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--checkpoint", required=True)
    parser.add_argument("--tokenizer", required=True)
    parser.add_argument("--output-dir", default="artifacts/parity")
    parser.add_argument("--prompt", default="The")
    parser.add_argument("--max-tokens", type=int, default=20)
    parser.add_argument("--chat-template", action="store_true")
    args = parser.parse_args()

    output_dir = Path(args.output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)

    ckpt = torch.load(args.checkpoint, map_location="cpu", weights_only=False)
    model_config = ModelConfig(**ckpt["model_config"])

    # Export weights (deduplicate tied weights: lm_head.weight == token_emb.weight)
    state_dict = ckpt["model_state"]
    seen_ptrs = {}
    deduped = {}
    for key, tensor in state_dict.items():
        ptr = tensor.data_ptr()
        if ptr in seen_ptrs:
            continue
        seen_ptrs[ptr] = key
        deduped[key] = tensor.contiguous()
    # Ensure token_emb.weight is present (used for tied lm_head in Rust)
    if "token_emb.weight" not in deduped and "lm_head.weight" in deduped:
        deduped["token_emb.weight"] = deduped["lm_head.weight"]
    save_file(deduped, str(output_dir / "model.safetensors"))

    # Export config
    config = {"model": ckpt["model_config"]}
    (output_dir / "config.json").write_text(json.dumps(config, indent=2))

    # Copy tokenizer
    import shutil
    shutil.copy(args.tokenizer, output_dir / "tokenizer.json")

    # Generate reference output from PyTorch
    from jeff.model import TinyTransformer
    from jeff.tokenizer import load_tokenizer

    model = TinyTransformer(model_config)
    model.load_state_dict(state_dict)
    model.eval()

    tokenizer = load_tokenizer(args.tokenizer)
    text = (
        f"### Instruction:\n{args.prompt}\n### Response:\n"
        if args.chat_template
        else args.prompt
    )
    encoded = tokenizer.encode(text)
    ids = encoded.ids if hasattr(encoded, "ids") else encoded
    if args.chat_template:
        ids = [1] + ids
    idx = torch.tensor([ids], dtype=torch.long)

    torch.manual_seed(42)
    with torch.no_grad():
        # Greedy decoding for parity with Rust runtime
        output = idx.clone()
        for _ in range(args.max_tokens):
            context = output[:, -model_config.context_length:]
            logits, _ = model(context)
            next_id = logits[:, -1, :].argmax(dim=-1, keepdim=True)
            if int(next_id.item()) == 2:
                break
            output = torch.cat([output, next_id], dim=1)

    reference = {
        "prompt": args.prompt,
        "chat_template": args.chat_template,
        "prompt_ids": ids,
        "output_ids": output[0].tolist(),
        "output_text": tokenizer.decode(output[0].tolist(), skip_special_tokens=True),
    }
    (output_dir / "reference.json").write_text(json.dumps(reference, indent=2))
    print(f"Reference: {reference['output_text']}")
    print(f"Exported to {output_dir}")


if __name__ == "__main__":
    main()
