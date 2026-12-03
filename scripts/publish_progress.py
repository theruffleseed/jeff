#!/usr/bin/env python3
"""Publish training progress to the dashboard.

Reads a run's JSONL log and optional summary.json, computes progress,
writes a small JSON file, and copies it to the dashboard host so the
UI can display live training status.
"""

from __future__ import annotations

import argparse
import json
import subprocess
import time
from datetime import datetime, timezone
from pathlib import Path


def last_jsonl(path: Path) -> dict | None:
    if not path.exists():
        return None
    last = None
    with open(path, "rb") as f:
        f.seek(0, 2)
        size = f.tell()
        f.seek(max(0, size - 262144))
        chunk = f.read().decode("utf-8", errors="replace")
    for line in chunk.splitlines():
        line = line.strip()
        if line.startswith("{"):
            try:
                last = json.loads(line)
            except json.JSONDecodeError:
                pass
    return last


def last_with(path: Path, key: str) -> dict | None:
    """Return the most recent JSONL entry containing a non-null key."""
    if not path.exists():
        return None
    found = None
    with open(path, "rb") as f:
        f.seek(0, 2)
        size = f.tell()
        f.seek(max(0, size - 524288))
        chunk = f.read().decode("utf-8", errors="replace")
    for line in chunk.splitlines():
        line = line.strip()
        if line.startswith("{"):
            try:
                obj = json.loads(line)
                if obj.get(key) is not None:
                    found = obj
            except json.JSONDecodeError:
                pass
    return found


def build_status(run_dir: Path, max_steps: int, training: bool, tokens_per_step: int) -> dict:
    log = last_jsonl(run_dir / "train_log.jsonl") or {}
    summary_path = run_dir / "summary.json"
    summary = None
    if summary_path.exists():
        try:
            summary = json.loads(summary_path.read_text())
        except Exception:
            summary = None

    last_val = last_with(run_dir / "train_log.jsonl", "val_bpb") or last_with(
        run_dir / "train_log.jsonl", "val_loss"
    ) or {}

    step = int(log.get("step") or 0)
    elapsed = float(log.get("elapsed_sec") or 0)
    tps = float(log.get("tokens_per_sec") or 0)
    tokens = int(log.get("tokens_processed") or 0)
    done = summary is not None

    target_tokens = int(max_steps * tokens_per_step)
    eta = None
    if not done and tps > 0 and tokens > 0:
        # works across resumes: remaining work / measured throughput
        eta = max(0, int((target_tokens - tokens) / tps))

    return {
        "run": run_dir.name,
        "status": "complete" if done else ("training" if training else "idle"),
        "step": step,
        "max_steps": max_steps,
        "progress": round(min(1.0, step / max_steps), 4) if max_steps else None,
        "tokens_processed": tokens,
        "target_tokens": target_tokens,
        "tokens_per_sec": round(tps, 1),
        "elapsed_sec": round(elapsed, 1),
        "eta_sec": eta,
        "train_loss": log.get("train_loss"),
        "val_loss": last_val.get("val_loss"),
        "val_bpb": last_val.get("val_bpb"),
        "best_val_bpb": (summary or {}).get("best_val_bpb") if summary else None,
        "final_val_loss": (summary or {}).get("best_val_loss") if summary else None,
        "updated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
    }


def publish(ssh_key: str, remote: str, remote_path: str, local: Path) -> bool:
    """Upload with a hard timeout so a stalled SFTP session cannot block the loop."""
    cmd = [
        "scp", "-q",
        "-i", ssh_key,
        "-o", "BatchMode=yes",
        "-o", "StrictHostKeyChecking=no",
        "-o", "ConnectTimeout=5",
        "-o", "ServerAliveInterval=5",
        "-o", "ServerAliveCountMax=2",
        str(local), f"{remote}:{remote_path}",
    ]
    try:
        result = subprocess.run(cmd, capture_output=True, timeout=20)
        return result.returncode == 0
    except subprocess.TimeoutExpired:
        return False


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--run-dir", default="runs/baseline_full")
    ap.add_argument("--max-steps", type=int, default=1500)
    ap.add_argument("--remote", default="root@77.216.174.221")
    ap.add_argument("--ssh-key", default="/home/ruffl/.ssh/jeff_vps")
    ap.add_argument("--remote-path", default="/home/jeff/app/training_status.json")
    ap.add_argument("--tokens-per-step", type=int, default=2048,
                   help="micro_batch_size × context × grad_accum_steps")
    ap.add_argument("--interval", type=int, default=10)
    ap.add_argument("--once", action="store_true")
    ap.add_argument("--local-only", action="store_true",
                    help="write local status without uploading (for training on the dashboard host)")
    args = ap.parse_args()

    run_dir = Path(args.run_dir)
    local_out = run_dir / "training_status.json"
    run_dir.mkdir(parents=True, exist_ok=True)

    failures = 0
    while True:
        training = subprocess.run(
            ["pgrep", "-f", f"train_smoke.py.*{run_dir.name}"],
            capture_output=True,
        ).returncode == 0

        status = build_status(run_dir, args.max_steps, training, args.tokens_per_step)
        payload = json.dumps(status, indent=2)
        local_out.write_text(payload)

        if args.local_only:
            # Training and the dashboard share this host; no SCP needed.
            destination = Path(args.remote_path)
            if destination != local_out:
                destination.write_text(payload)
            ok = True
        else:
            ok = publish(args.ssh_key, args.remote, args.remote_path, local_out)
        if ok:
            failures = 0
        else:
            failures += 1
            print(f"publish failed ({failures}); local status still current", flush=True)

        if args.once:
            print(json.dumps(status, indent=2))
            return
        if not training and status["status"] == "complete":
            print("training complete; final status published")
            return
        time.sleep(args.interval)


if __name__ == "__main__":
    main()
