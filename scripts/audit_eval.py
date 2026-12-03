#!/usr/bin/env python3
"""Deterministic model audit evaluation.

Evaluates a checkpoint on a fixed set of windows with exact token-byte
accounting. The same sample indices and the same BPB rule are used across V1,
V2 and V3: special tokens 0/1/2 are excluded from both the loss and the byte
denominator, and bytes come from the ByteLevel tokenizer's token map.

Output is a JSON record containing the metrics plus checkpoint, tokenizer,
dataset and git hashes for reproducibility.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import math
import subprocess
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
import torch
import torch.nn.functional as F

REPO = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(REPO / "src"))

from jeff.audit import bits_per_byte, byte_map_is_exact, fixed_indices, indices_sha256
from jeff.audit import token_byte_lengths
from jeff.data import ShardDataset
from jeff.model import ModelConfig, TinyTransformer
from jeff.tokenizer import load_tokenizer

SPECIAL_TOKEN_MAX = 2


def sha256_file(path: str | Path) -> str:
    digest = hashlib.sha256()
    with open(path, "rb") as handle:
        for chunk in iter(lambda: handle.read(1 << 20), b""):
            digest.update(chunk)
    return digest.hexdigest()


def sha256_text(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def git_info() -> dict:
    try:
        commit = subprocess.check_output(
            ["git", "rev-parse", "HEAD"], cwd=REPO, text=True, stderr=subprocess.DEVNULL
        ).strip()
        status = subprocess.check_output(
            ["git", "status", "--porcelain"],
            cwd=REPO,
            text=True,
            stderr=subprocess.DEVNULL,
        )
        return {
            "commit": commit,
            "dirty": bool(status.strip()),
            "status_sha256": sha256_text(status),
        }
    except Exception:
        return {"commit": None, "dirty": None, "status_sha256": None}


def hash_split(split_dir: Path) -> dict:
    manifest_path = split_dir / "manifest.json"
    manifest = json.loads(manifest_path.read_text())
    shards = []
    for name in manifest.get("shards", []):
        shard_path = split_dir / name
        shards.append(
            {
                "name": name,
                "sha256": sha256_file(shard_path),
                "bytes": shard_path.stat().st_size,
            }
        )
    return {
        "manifest_sha256": sha256_file(manifest_path),
        "total_tokens": manifest.get("total_tokens"),
        "shards": shards,
    }


def evaluate_split(
    model: TinyTransformer,
    dataset: ShardDataset,
    token_bytes: list[int],
    indices: list[int],
    batch_size: int,
    device: torch.device,
    vocab_size: int,
) -> dict:
    total_nats = 0.0
    nats_all = 0.0
    content_tokens = 0
    target_tokens = 0
    total_bytes = 0
    special_tokens = 0
    started = time.time()

    with torch.no_grad():
        for start in range(0, len(indices), batch_size):
            batch = indices[start : start + batch_size]
            xs, ys = [], []
            for index in batch:
                x, y = dataset[int(index)]
                xs.append(x)
                ys.append(y)

            x_tensor = torch.from_numpy(np.stack(xs)).to(device)
            y_tensor = torch.from_numpy(np.stack(ys)).to(device)
            logits, _ = model(x_tensor, y_tensor)
            flat_logits = logits.contiguous().view(-1, vocab_size)
            flat_targets = y_tensor.reshape(-1)
            per_token = F.cross_entropy(flat_logits, flat_targets, reduction="none")

            content_mask = flat_targets >= (SPECIAL_TOKEN_MAX + 1)
            total_nats += float(per_token[content_mask].sum().item())
            nats_all += float(per_token.sum().item())
            content_tokens += int(content_mask.sum().item())
            target_tokens += int(flat_targets.numel())
            special_tokens += int((~content_mask).sum().item())

            ids = flat_targets[content_mask].tolist()
            total_bytes += sum(int(token_bytes[int(token_id)]) for token_id in ids)

    loss = total_nats / content_tokens if content_tokens else None
    loss_all = nats_all / target_tokens if target_tokens else None
    perplexity = math.exp(loss) if loss is not None and loss < 700 else None
    bpb = bits_per_byte(total_nats, total_bytes)

    return {
        "windows": len(indices),
        "sample_sha256": indices_sha256(indices),
        "content_tokens": content_tokens,
        "target_tokens": target_tokens,
        "special_tokens": special_tokens,
        "bytes": total_bytes,
        "nats": total_nats,
        "loss": loss,
        "loss_all": loss_all,
        "perplexity": perplexity,
        "bits_per_byte": bpb,
        "duration_sec": round(time.time() - started, 2),
    }


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--checkpoint", required=True)
    parser.add_argument("--data-dir", required=True)
    parser.add_argument("--tokenizer", required=True)
    parser.add_argument("--name", default=None)
    parser.add_argument("--output", default=None)
    parser.add_argument("--device", default="cpu")
    parser.add_argument("--batch-size", type=int, default=8)
    parser.add_argument("--train-windows", type=int, default=512)
    parser.add_argument("--val-windows", type=int, default=512, help="0 means every window")
    parser.add_argument("--test-windows", type=int, default=512, help="0 means every window")
    args = parser.parse_args()

    checkpoint_path = Path(args.checkpoint)
    data_dir = Path(args.data_dir)
    tokenizer_path = Path(args.tokenizer)
    name = args.name or checkpoint_path.parent.name
    output_path = Path(args.output or REPO / "runs" / f"audit_{name}.json")
    device = torch.device(args.device)

    if not checkpoint_path.exists():
        raise SystemExit(f"checkpoint not found: {checkpoint_path}")
    if not tokenizer_path.exists():
        raise SystemExit(f"tokenizer not found: {tokenizer_path}")

    checkpoint = torch.load(checkpoint_path, map_location="cpu", weights_only=False)
    model_config = ModelConfig(**checkpoint["model_config"])
    model = TinyTransformer(model_config)
    model.load_state_dict(checkpoint["model_state"])
    model.eval()
    model.to(device)

    tokenizer = load_tokenizer(tokenizer_path)
    token_bytes = token_byte_lengths(tokenizer, model_config.vocab_size)
    sample = "Hello, world!\n\nThe city of New York — café 世界"
    byte_ok, byte_got, byte_want = byte_map_is_exact(tokenizer, token_bytes, sample)
    if not byte_ok:
        raise SystemExit(
            f"token byte map failed: got {byte_got} bytes, expected {byte_want}"
        )

    split_windows = {
        "train": args.train_windows,
        "validation": args.val_windows,
        "test": args.test_windows,
    }
    results = {
        "name": name,
        "checkpoint": str(checkpoint_path),
        "checkpoint_sha256": sha256_file(checkpoint_path),
        "checkpoint_step": checkpoint.get("step"),
        "checkpoint_extra": {
            key: value
            for key, value in checkpoint.items()
            if key
            not in {
                "model_state",
                "optimizer_state",
                "rng_state",
                "numpy_rng_state",
                "model_config",
                "train_config",
            }
        },
        "model_config": checkpoint.get("model_config"),
        "train_config": checkpoint.get("train_config"),
        "model_parameters": model.count_parameters(),
        "tokenizer": str(tokenizer_path),
        "tokenizer_sha256": sha256_file(tokenizer_path),
        "tokenizer_byte_map": {"ok": byte_ok, "sample_bytes": byte_want},
        "data_dir": str(data_dir),
        "data_provenance": {
            "path": str(data_dir / "provenance.json"),
            "sha256": sha256_file(data_dir / "provenance.json")
            if (data_dir / "provenance.json").exists()
            else None,
        },
        "data_splits": {},
        "git": git_info(),
        "environment": {
            "python": sys.version,
            "torch": torch.__version__,
            "numpy": np.__version__,
            "device": str(device),
        },
        "settings": {
            "batch_size": args.batch_size,
            "train_windows": args.train_windows,
            "validation_windows": args.val_windows,
            "test_windows": args.test_windows,
            "special_token_max": SPECIAL_TOKEN_MAX,
        },
        "created_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "splits": {},
    }

    for split in ("train", "validation", "test"):
        split_dir = data_dir / split
        if not (split_dir / "manifest.json").exists():
            print(f"{split:12s} | skipped (no manifest)")
            continue
        dataset = ShardDataset(split_dir, context_length=model_config.context_length)
        count = split_windows[split]
        indices = fixed_indices(len(dataset), count)
        metrics = evaluate_split(
            model,
            dataset,
            token_bytes,
            indices,
            args.batch_size,
            device,
            model_config.vocab_size,
        )
        results["splits"][split] = metrics
        results["data_splits"][split] = hash_split(split_dir)
        bpb = metrics["bits_per_byte"]
        bpb_text = f"{bpb:.4f}" if bpb is not None else "—"
        print(
            f"{split:12s} | windows {metrics['windows']:6,d} "
            f"| tokens {metrics['content_tokens']:8,d} "
            f"| bytes {metrics['bytes']:9,d} "
            f"| loss {metrics['loss']:.4f} "
            f"| bpb {bpb_text}"
        )

    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(json.dumps(results, indent=2) + "\n")
    print(f"\nAudit record: {output_path}")


if __name__ == "__main__":
    main()
