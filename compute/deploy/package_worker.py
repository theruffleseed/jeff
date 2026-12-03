#!/usr/bin/env python3
"""Assemble a Jeff Compute worker release from built binaries.

Copies `jeff-worker` and `jeff-eval` (plus `.exe` on Windows) from a Cargo
release directory into an output directory, writes `SHA256SUMS`, and drops a
short README. It does not build anything and does not sign anything.
"""

from __future__ import annotations

import argparse
import hashlib
import shutil
from pathlib import Path

README = """\
Jeff Compute worker {version} ({target})

Files:
  jeff-worker{exe}  outbound-only worker; pairs, polls, runs jobs
  jeff-eval{exe}    eval.v1 executor (same directory as the worker)
  SHA256SUMS        verify these before running

Verify:
  sha256sum -c SHA256SUMS        # Linux
  certutil -hashfile <file> SHA256   # Windows

Pair and run:
  jeff-worker{pair_example}
  jeff-worker run

The worker connects outbound only, stores its key next to its state file, and
runs no shell commands. See docs/JEFF_COMPUTE_WORKER_INSTALL.md.
"""


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1 << 20), b""):
            digest.update(chunk)
    return digest.hexdigest()


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--bin-dir", required=True, type=Path)
    parser.add_argument("--out", required=True, type=Path)
    parser.add_argument("--target", choices=["windows", "linux"], required=True)
    parser.add_argument("--version", default="0.1.0")
    args = parser.parse_args()

    suffix = ".exe" if args.target == "windows" else ""
    names = [f"jeff-worker{suffix}", f"jeff-eval{suffix}"]

    out = args.out
    if out.exists():
        shutil.rmtree(out)
    out.mkdir(parents=True)

    lines = []
    for name in names:
        source = args.bin_dir / name
        if not source.exists():
            raise SystemExit(f"missing built binary: {source}")
        shutil.copyfile(source, out / name)
        lines.append(f"{sha256_file(source)}  {name}")

    (out / "SHA256SUMS").write_text("\n".join(lines) + "\n")
    (out / "README.txt").write_text(
        README.format(
            version=args.version,
            target=args.target,
            exe=suffix,
            pair_example=(
                " pair --code XXXXXXXX"
                if args.target != "windows"
                else ".exe pair --code XXXXXXXX"
            ),
        )
    )
    print(f"packaged {args.target} worker {args.version} -> {out}")
    for line in lines:
        print(f"  {line}")


if __name__ == "__main__":
    main()
