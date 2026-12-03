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


def split_record(split_dir: Path, out: Path) -> dict:
    manifest_path = split_dir / "manifest.json"
    manifest = json.loads(manifest_path.read_text())
    shards = []
    for name in manifest.get("shards", []):
        shard_path = split_dir / name
        shards.append({"name": name, "sha256": store(shard_path, out)})
    return {
        "manifest_sha256": store(manifest_path, out),
        "shards": shards,
    }


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--release", required=True, type=Path)
    parser.add_argument("--data", required=True, type=Path)
    parser.add_argument("--out", default=Path("data/artifacts"), type=Path)
    parser.add_argument("--splits", default="validation,test")
    parser.add_argument("--model-id", default="jeff-v3")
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
        "splits": {},
    }

    for split in [item.strip() for item in args.splits.split(",") if item.strip()]:
        split_dir = args.data / split
        if not (split_dir / "manifest.json").exists():
            raise SystemExit(f"missing split manifest: {split_dir}")
        catalog["splits"][split] = split_record(split_dir, out)

    catalog_path = out / "eval_v1.json"
    temporary = out / "eval_v1.json.tmp"
    temporary.write_text(json.dumps(catalog, indent=2) + "\n")
    temporary.replace(catalog_path)

    print(f"artifacts: {out}")
    print(f"catalog:   {catalog_path}")
    print(f"model:     {catalog['model_sha256']}")
    for split, record in catalog["splits"].items():
        shards = ", ".join(shard["name"] for shard in record["shards"])
        print(f"{split}: {record['manifest_sha256']} ({shards})")


if __name__ == "__main__":
    try:
        main()
    except BrokenPipeError:
        sys.exit(1)
