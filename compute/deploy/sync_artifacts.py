#!/usr/bin/env python3
"""Copy a release and dataset into the content-addressed artifact store.

Files are stored under their SHA-256. `eval_v1.json` tells the coordinator
which hashes make up an eval.v1 job. Existing artifacts are never overwritten
with different bytes; a hash collision or a changed file fails loudly.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import shutil
import sys
from pathlib import Path


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1 << 20), b""):
            digest.update(chunk)
    return digest.hexdigest()


def store(path: Path, out: Path) -> str:
    digest = sha256_file(path)
    target = out / digest
    if target.exists():
        if sha256_file(target) != digest:
            raise SystemExit(f"artifact {target} does not match its name")
        return digest
    temporary = out / f".{digest}.tmp"
    shutil.copyfile(path, temporary)
    if sha256_file(temporary) != digest:
        temporary.unlink(missing_ok=True)
        raise SystemExit(f"copy of {path} changed while hashing")
    temporary.replace(target)
    return digest


def fixed_indices(length: int, count: int) -> list[int]:
    if length <= 0:
        return []
    if count <= 0 or count >= length:
        return list(range(length))
    if count == 1:
        return [0]
    step = (length - 1) / (count - 1)
    indices: list[int] = []
    last = None
    for i in range(count):
        value = int(i * step)
        if value != last:
            indices.append(value)
            last = value
    return indices


def indices_sha256(indices: list[int]) -> str:
    payload = ",".join(str(index) for index in indices)
    return hashlib.sha256(payload.encode("ascii")).hexdigest()


def split_record(split_dir: Path, out: Path, context: int, windows: int) -> dict:
    manifest_path = split_dir / "manifest.json"
    manifest = json.loads(manifest_path.read_text())
    shards = []
    usable_windows = 0
    for name in manifest.get("shards", []):
        shard_path = split_dir / name
        shards.append({"name": name, "sha256": store(shard_path, out)})
        tokens = shard_path.stat().st_size // 2
        usable_windows += max(0, tokens - context)
    indices = fixed_indices(usable_windows, windows)
    return {
        "manifest_sha256": store(manifest_path, out),
        "shards": shards,
        "reference": {
            "windows": len(indices),
            "sample_sha256": indices_sha256(indices),
        },
    }


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--release", required=True, type=Path)
    parser.add_argument("--data", required=True, type=Path)
    parser.add_argument("--out", default=Path("data/artifacts"), type=Path)
    parser.add_argument("--splits", default="validation,test")
    parser.add_argument("--model-id", default="jeff-v3")
    parser.add_argument("--context", type=int, default=256)
    parser.add_argument("--windows", type=int, default=512)
    parser.add_argument(
        "--executor",
        action="append",
        default=[],
        metavar="PLATFORM=PATH",
        help="pin a jeff-eval binary per platform, e.g. linux=dist/linux/jeff-eval",
    )
    parser.add_argument(
        "--executor-hash",
        action="append",
        default=[],
        metavar="PLATFORM=SHA256",
        help="pin an executor hash directly when the binary is not present",
    )
    args = parser.parse_args()

    out = args.out
    out.mkdir(parents=True, exist_ok=True)

    model = args.release / "model.safetensors"
    config = args.release / "config.json"
    tokenizer = args.release / "tokenizer.json"
    for path in (model, config, tokenizer):
        if not path.exists():
            raise SystemExit(f"missing release file: {path}")

    catalog = {
        "model_id": args.model_id,
        "model_sha256": store(model, out),
        "config_sha256": store(config, out),
        "tokenizer_sha256": store(tokenizer, out),
        "executor_sha256": {},
        "splits": {},
    }

    for item in args.executor:
        if "=" not in item:
            raise SystemExit(f"--executor must be PLATFORM=PATH, got {item!r}")
        platform, path = item.split("=", 1)
        platform = platform.strip().lower()
        if platform not in {"linux", "windows", "macos"}:
            raise SystemExit(f"unsupported executor platform: {platform}")
        executor = Path(path)
        if not executor.exists():
            raise SystemExit(f"missing executor: {executor}")
        catalog["executor_sha256"][platform] = sha256_file(executor)

    for item in args.executor_hash:
        if "=" not in item:
            raise SystemExit(f"--executor-hash must be PLATFORM=SHA256, got {item!r}")
        platform, digest = item.split("=", 1)
        platform = platform.strip().lower()
        digest = digest.strip().lower()
        if len(digest) != 64 or any(c not in "0123456789abcdef" for c in digest):
            raise SystemExit(f"invalid SHA-256 for {platform}: {digest!r}")
        catalog["executor_sha256"][platform] = digest

    for split in [item.strip() for item in args.splits.split(",") if item.strip()]:
        split_dir = args.data / split
        if not (split_dir / "manifest.json").exists():
            raise SystemExit(f"missing split manifest: {split_dir}")
        catalog["splits"][split] = split_record(
            split_dir, out, args.context, args.windows
        )

    catalog_path = out / "eval_v1.json"
    temporary = out / "eval_v1.json.tmp"
    temporary.write_text(json.dumps(catalog, indent=2) + "\n")
    temporary.replace(catalog_path)

    print(f"artifacts: {out}")
    print(f"catalog:   {catalog_path}")
    print(f"model:     {catalog['model_sha256']}")
    print(f"executor:  {catalog['executor_sha256']}")
    for split, record in catalog["splits"].items():
        shards = ", ".join(shard["name"] for shard in record["shards"])
        print(f"{split}: {record['manifest_sha256']} ({shards})")


if __name__ == "__main__":
    try:
        main()
    except BrokenPipeError:
        sys.exit(1)
