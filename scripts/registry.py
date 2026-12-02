#!/usr/bin/env python3
"""Build deploy/models.json from real run artifacts.

Reads runs/*/summary.json and runs/*/eval.json and emits a registry
containing only measured values. Missing metrics are null, never guessed.
"""

import argparse
import json
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent


def load(path: Path):
    if not path.exists():
        return None
    try:
        return json.loads(path.read_text())
    except Exception:
        return None


def model_id(run_name: str) -> str:
    return run_name.replace("_", "-")


def build(runs_dir: Path, current: str) -> dict:
    models = []
    for run in sorted(p for p in runs_dir.iterdir() if p.is_dir()):
        summary = load(run / "summary.json")
        ev = load(run / "eval.json")
        if summary is None and ev is None:
            continue

        params = summary.get("model_params") if summary else None
        tokens = summary.get("tokens_processed") if summary else None
        step = None
        val_bpb = test_bpb = train_bpb = None
        tokenizer = None

        if ev:
            step = ev.get("step")
            val_bpb = ev.get("validation", {}).get("bits_per_byte")
            test_bpb = ev.get("test", {}).get("bits_per_byte")
            train_bpb = ev.get("train", {}).get("bits_per_byte")
            tokenizer = ev.get("provenance", {}).get("tokenizer_type")

        models.append({
            "id": model_id(run.name),
            "status": "live" if model_id(run.name) == current else "archived",
            "run": run.name,
            "parameters": params,
            "training_tokens": tokens,
            "step": step,
            "tokenizer": tokenizer,
            "train_bpb": train_bpb,
            "val_bpb": val_bpb,
            "test_bpb": test_bpb,
        })

    models.sort(key=lambda m: (m["status"] != "live", m["val_bpb"] is None, m["val_bpb"] or 0))
    return {
        "current": current,
        "models": models,
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--runs-dir", default=str(REPO / "runs"))
    ap.add_argument("--output", default=str(REPO / "deploy" / "models.json"))
    ap.add_argument("--current", default="baseline-3m")
    args = ap.parse_args()

    registry = build(Path(args.runs_dir), args.current)
    if not registry["models"]:
        print("No runs with metrics found.", file=sys.stderr)
        sys.exit(1)

    out = Path(args.output)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(registry, indent=2) + "\n")
    print(f"Wrote {out} with {len(registry['models'])} models")
    for m in registry["models"]:
        print(f"  {m['status']:8s} {m['id']:20s} params={m['parameters']} val_bpb={m['val_bpb']}")


if __name__ == "__main__":
    main()
