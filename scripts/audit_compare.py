#!/usr/bin/env python3
"""Build the V1/V2/V3 comparison from audit JSON records.

The report never invents a missing measurement. V3 remains "pending" until its
audit JSON exists.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent


def load(path: Path) -> dict | None:
    if not path.exists():
        return None
    return json.loads(path.read_text())


def fmt(value, digits: int = 4) -> str:
    if value is None:
        return "—"
    return f"{value:.{digits}f}"


def short_hash(value: str | None) -> str:
    if not value:
        return "—"
    return value[:12]


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--v1", default=str(REPO / "runs" / "audit_v1.json"))
    parser.add_argument("--v2", default=str(REPO / "runs" / "audit_v2.json"))
    parser.add_argument("--v3", default=str(REPO / "runs" / "audit_v3.json"))
    parser.add_argument("--output", default=str(REPO / "V1_V2_V3_COMPARISON.md"))
    args = parser.parse_args()

    records = {
        "V1": load(Path(args.v1)),
        "V2": load(Path(args.v2)),
        "V3": load(Path(args.v3)),
    }

    lines = [
        "# V1 / V2 / V3 Audit Comparison",
        "",
        "Generated from `scripts/audit_eval.py` records. Missing measurements are "
        "shown as `—`. The V3 row uses the final checkpoint; the best checkpoint "
        "is compared in `V3_AUDIT.md`.",
        "",
        "## Results",
        "",
        "| Model | Step | Train BPB | Validation BPB | Test BPB | Validation loss | Test loss |",
        "|---|---:|---:|---:|---:|---:|---:|",
    ]

    for label in ("V1", "V2", "V3"):
        record = records[label]
        if record is None:
            lines.append(f"| {label} | pending | — | — | — | — | — |")
            continue
        splits = record.get("splits", {})
        train = splits.get("train", {})
        val = splits.get("validation", {})
        test = splits.get("test", {})
        lines.append(
            "| {label} | {step} | {train} | {val} | {test} | {vloss} | {tloss} |".format(
                label=label,
                step=record.get("checkpoint_step", "—"),
                train=fmt(train.get("bits_per_byte")),
                val=fmt(val.get("bits_per_byte")),
                test=fmt(test.get("bits_per_byte")),
                vloss=fmt(val.get("loss")),
                tloss=fmt(test.get("loss")),
            )
        )

    v2 = records["V2"]
    v3 = records["V3"]
    lines += ["", "## Change"]
    if v2 and v3:
        for split in ("validation", "test"):
            before = v2.get("splits", {}).get(split, {}).get("bits_per_byte")
            after = v3.get("splits", {}).get(split, {}).get("bits_per_byte")
            if before is not None and after is not None:
                delta = after - before
                lines.append(
                    f"- {split.capitalize()}: V3 is {delta:+.4f} BPB versus V2 "
                    f"({after:.4f} versus {before:.4f})."
                )
    else:
        lines.append("- V3 delta pending.")

    lines += [
        "",
        "## Method",
        "",
        "- Every split uses a fixed set of 512 evenly spaced windows.",
        "- Special tokens 0, 1 and 2 are excluded from both the loss numerator and "
        "the byte denominator.",
        "- Bytes are the exact UTF-8 length from the ByteLevel tokenizer's token "
        "map, not a decoded-window approximation.",
        "- Bits/byte is `(sum of token nats / UTF-8 bytes) / ln(2)`.",
        "- All models are evaluated with dropout disabled and batch size 32 on CPU.",
        "",
        "## Dataset and tokenizer caveats",
        "",
        "- V1 uses `data/wikitext103/bpe` and its own BPE tokenizer.",
        "- V2 and V3 use `data/wikitext103_full` and the full-corpus BPE tokenizer.",
        "- The underlying WikiText-103 validation and test documents are the same; "
        "BPB is the cross-tokenizer comparison metric.",
        "- V1's training split is a 5,000-document subset, so train BPB is not a "
        "like-for-like corpus comparison. Validation and test are.",
        "- Previous `eval.json` values used random batches and are not directly "
        "comparable to this fixed-sample audit.",
        "",
        "## Reproducibility",
        "",
        "| Model | Checkpoint step | Checkpoint SHA-256 | Tokenizer SHA-256 | Git commit | Dirty |",
        "|---|---:|---|---|---|---|",
    ]

    for label in ("V1", "V2", "V3"):
        record = records[label]
        if record is None:
            lines.append(f"| {label} | pending | — | — | — | — |")
            continue
        git = record.get("git", {})
        lines.append(
            "| {label} | {step} | `{ckpt}` | `{tok}` | `{commit}` | {dirty} |".format(
                label=label,
                step=record.get("checkpoint_step", "—"),
                ckpt=short_hash(record.get("checkpoint_sha256")),
                tok=short_hash(record.get("tokenizer_sha256")),
                commit=short_hash(git.get("commit")),
                dirty=git.get("dirty"),
            )
        )

    lines += [
        "",
        "`Dirty=True` means the worktree contained untracked audit/report files "
        "when the measurement ran; the evaluation code was commit `951343a`.",
        "",
        "## Source records",
        "",
        f"- V1: `{args.v1}`",
        f"- V2: `{args.v2}`",
        f"- V3: `{args.v3}`",
        "",
    ]

    output = Path(args.output)
    output.write_text("\n".join(lines))
    print(f"Wrote {output}")


if __name__ == "__main__":
    main()
