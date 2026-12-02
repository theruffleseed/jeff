"""Dataset loading, tokenization, and shard management."""

from __future__ import annotations

import hashlib
import json
from pathlib import Path

import numpy as np


def load_wikitext_raw(split: str = "train") -> list[str]:
    """Load WikiText-103-raw-v1 from HuggingFace datasets."""
    from datasets import load_dataset

    ds = load_dataset("Salesforce/wikitext", "wikitext-103-raw-v1", split=split)
    return [row["text"] for row in ds if row["text"].strip()]


def prepare_token_shards(
    texts: list[str],
    tokenizer,
    output_dir: str | Path,
    shard_size: int = 1_000_000,
    bos_id: int = 1,
    eos_id: int = 2,
) -> dict:
    """Tokenize texts and write uint16 binary shards."""
    output_dir = Path(output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)

    all_ids: list[int] = []
    for text in texts:
        encoded = tokenizer.encode(text)
        if hasattr(encoded, "ids"):
            ids = encoded.ids
        else:
            ids = encoded
        all_ids.append(bos_id)
        all_ids.extend(ids)
        all_ids.append(eos_id)

    total_tokens = len(all_ids)
    shard_paths = []
    shard_idx = 0

    for start in range(0, total_tokens, shard_size):
        chunk = all_ids[start : start + shard_size]
        arr = np.array(chunk, dtype=np.uint16)
        shard_name = f"shard_{shard_idx:04d}.bin"
        shard_path = output_dir / shard_name
        arr.tofile(shard_path)
        shard_paths.append(shard_name)
        shard_idx += 1

    manifest = {
        "total_tokens": total_tokens,
        "num_shards": len(shard_paths),
        "shard_size": shard_size,
        "dtype": "uint16",
        "shards": shard_paths,
    }

    manifest_path = output_dir / "manifest.json"
    manifest_path.write_text(json.dumps(manifest, indent=2))

    return manifest


class ShardDataset:
    """Memory-mapped dataset over uint16 token shards."""

    def __init__(self, shard_dir: str | Path, context_length: int = 256) -> None:
        self.context_length = context_length
        shard_dir = Path(shard_dir)
        manifest_path = shard_dir / "manifest.json"
        manifest = json.loads(manifest_path.read_text())

        self.shards = []
        self._cumulative = []
        total = 0
        for shard_name in manifest["shards"]:
            shard_path = shard_dir / shard_name
            arr = np.memmap(shard_path, dtype=np.uint16, mode="r")
            self.shards.append(arr)
            # Number of valid (context+1)-windows in this shard
            n_windows = max(0, len(arr) - self.context_length)
            total += n_windows
            self._cumulative.append(total)

        self.total_tokens = sum(len(s) for s in self.shards)
        self._length = total

    def __len__(self) -> int:
        return self._length

    def __getitem__(self, idx: int) -> tuple[np.ndarray, np.ndarray]:
        if idx < 0 or idx >= self._length:
            raise IndexError(f"Index {idx} out of range [0, {self._length})")

        # Find the shard containing this index
        shard_idx = 0
        for i, cum in enumerate(self._cumulative):
            if idx < cum:
                shard_idx = i
                break

        shard = self.shards[shard_idx]
        prev_cum = self._cumulative[shard_idx - 1] if shard_idx > 0 else 0
        local_idx = idx - prev_cum

        chunk = np.array(
            shard[local_idx : local_idx + self.context_length + 1], dtype=np.int64
        )
        return chunk[:-1], chunk[1:]


def compute_file_hash(path: str | Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(8192), b""):
            h.update(chunk)
    return h.hexdigest()
