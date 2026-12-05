#!/usr/bin/env python3
"""Masked instruction tuning (SFT) for Jeff.

Unlike the base pretraining stream, this builds one training example per
instruction/response pair and applies the loss only to the response tokens. The
model sees the full instruction and must learn to produce the response, rather
than continuing arbitrary packed text.
"""

from __future__ import annotations

import argparse
import json
import math
import random
import sys
import time
from pathlib import Path

import torch
import torch.nn.functional as F

sys.path.insert(0, str(Path(__file__).parent.parent / "src"))

from jeff.model import ModelConfig, TinyTransformer
from jeff.tokenizer import load_tokenizer
from jeff.train import TrainConfig, save_checkpoint

PROMPT_TEMPLATE = "### Instruction:\n{instruction}\n### Response:\n"
EOS_ID = 2
BOS_ID = 1
PAD_ID = 0


def load_pairs(path: Path) -> list[dict]:
    return [json.loads(line) for line in path.read_text().splitlines() if line.strip()]


def encode_pair(pair: dict, tokenizer, max_len: int) -> tuple[list[int], list[int]] | None:
    prompt = PROMPT_TEMPLATE.format(instruction=pair["instruction"])
    response = pair["response"]

    prompt_ids = [BOS_ID]
    encoded = tokenizer.encode(prompt)
    prompt_ids.extend(encoded.ids if hasattr(encoded, "ids") else encoded)

    response_ids = []
    encoded = tokenizer.encode(response)
    response_ids.extend(encoded.ids if hasattr(encoded, "ids") else encoded)
    response_ids.append(EOS_ID)

    ids = prompt_ids + response_ids
    if len(ids) > max_len:
        return None

    x = ids[:-1]
    y = ids[1:]
    prompt_targets = len(prompt_ids) - 1
    labels = [token if index >= prompt_targets else -1 for index, token in enumerate(y)]
    return x, labels


def batch_examples(examples: list[tuple[list[int], list[int]]], device: torch.device):
    width = max(len(x) for x, _ in examples)
    xs, ys = [], []
    for x, y in examples:
        xs.append(x + [PAD_ID] * (width - len(x)))
        ys.append(y + [-1] * (width - len(y)))
    return (
        torch.tensor(xs, dtype=torch.long, device=device),
        torch.tensor(ys, dtype=torch.long, device=device),
    )


@torch.no_grad()
def evaluate(model, examples, batch_size, device):
    model.eval()
    total_nats = 0.0
    total_tokens = 0
    correct = 0
    for start in range(0, len(examples), batch_size):
        x, y = batch_examples(examples[start : start + batch_size], device)
        logits, _ = model(x)
        loss = F.cross_entropy(
            logits.view(-1, logits.size(-1)), y.view(-1), ignore_index=-1, reduction="sum"
        )
        mask = y != -1
        total_nats += float(loss.item())
        total_tokens += int(mask.sum().item())
        predictions = logits.argmax(dim=-1)
        correct += int((predictions[mask] == y[mask]).sum().item())
    model.train()
    loss = total_nats / total_tokens if total_tokens else float("nan")
    accuracy = correct / total_tokens if total_tokens else float("nan")
    return loss, accuracy


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--checkpoint", required=True)
    parser.add_argument("--tokenizer", required=True)
    parser.add_argument("--data-dir", default="data/sft_v4")
    parser.add_argument("--output-dir", default="runs/sft_v4_masked")
    parser.add_argument("--steps", type=int, default=400)
    parser.add_argument("--lr", type=float, default=1e-4)
    parser.add_argument("--batch-size", type=int, default=16)
    parser.add_argument("--eval-interval", type=int, default=50)
    parser.add_argument("--checkpoint-interval", type=int, default=100)
    parser.add_argument("--warmup", type=int, default=20)
    parser.add_argument("--weight-decay", type=float, default=0.01)
    parser.add_argument("--max-len", type=int, default=256)
    parser.add_argument("--seed", type=int, default=20261205)
    args = parser.parse_args()

    data_dir = Path(args.data_dir)
    train_pairs = load_pairs(data_dir / "train_pairs.jsonl")
    val_pairs = load_pairs(data_dir / "val_pairs.jsonl")
    tokenizer = load_tokenizer(args.tokenizer)

    train_examples = [e for p in train_pairs if (e := encode_pair(p, tokenizer, args.max_len))]
    val_examples = [e for p in val_pairs if (e := encode_pair(p, tokenizer, args.max_len))]
    print(f"train examples: {len(train_examples)}  val examples: {len(val_examples)}")
    if not train_examples:
        raise SystemExit("no training examples fit max_len")

    base = torch.load(args.checkpoint, map_location="cpu", weights_only=False)
    model_config = ModelConfig(**base["model_config"])
    base_step = int(base.get("step") or 0)

    device = torch.device("cpu")
    torch.manual_seed(args.seed)
    random.seed(args.seed)

    model = TinyTransformer(model_config).to(device)
    model.load_state_dict(base["model_state"])
    model.train()

    optimizer = torch.optim.AdamW(
        model.parameters(),
        lr=args.lr,
        betas=(0.9, 0.95),
        eps=1e-8,
        weight_decay=args.weight_decay,
    )

    output_dir = Path(args.output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)
    log_path = output_dir / "train_log.jsonl"
    log_file = open(log_path, "a")

    config = TrainConfig(
        model=model_config,
        learning_rate=args.lr,
        min_lr=args.lr,
        warmup_steps=args.warmup,
        max_steps=args.steps,
        weight_decay=args.weight_decay,
        micro_batch_size=args.batch_size,
        grad_accum_steps=1,
        eval_interval=args.eval_interval,
        eval_steps=len(val_examples),
        checkpoint_interval=args.checkpoint_interval,
        seed=args.seed,
        output_dir=str(output_dir),
        device="cpu",
    )

    start_time = time.time()
    best_val = float("inf")
    order = list(range(len(train_examples)))
    random.shuffle(order)
    cursor = 0

    def lr_for(step: int) -> float:
        if step < args.warmup:
            return args.lr * (step + 1) / max(1, args.warmup)
        progress = (step - args.warmup) / max(1, args.steps - args.warmup)
        return args.lr * 0.5 * (1.0 + math.cos(math.pi * min(1.0, progress)))

    for step in range(args.steps):
        for group in optimizer.param_groups:
            group["lr"] = lr_for(step)

        batch = []
        for _ in range(args.batch_size):
            if cursor >= len(order):
                random.shuffle(order)
                cursor = 0
            batch.append(train_examples[order[cursor]])
            cursor += 1

        x, y = batch_examples(batch, device)
        logits, _ = model(x)
        loss = F.cross_entropy(
            logits.view(-1, logits.size(-1)), y.view(-1), ignore_index=-1
        )
        optimizer.zero_grad(set_to_none=True)
        loss.backward()
        grad_norm = torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
        optimizer.step()

        entry = {
            "step": step,
            "train_loss": float(loss.item()),
            "lr": lr_for(step),
            "grad_norm": float(grad_norm),
            "elapsed_sec": round(time.time() - start_time, 1),
        }
        if step % 10 == 0:
            print(
                f"step {step:4d} | loss {entry['train_loss']:.4f} | "
                f"lr {entry['lr']:.2e} | grad {entry['grad_norm']:.2f}"
            )

        if args.eval_interval and (step + 1) % args.eval_interval == 0:
            val_loss, val_acc = evaluate(model, val_examples, args.batch_size, device)
            entry["val_loss"] = round(val_loss, 6)
            entry["val_token_accuracy"] = round(val_acc, 4)
            print(f"  val_loss {val_loss:.4f} | token_acc {val_acc:.3f}")
            if val_loss < best_val:
                best_val = val_loss
                save_checkpoint(
                    model,
                    optimizer,
                    base_step + step + 1,
                    config,
                    output_dir / "best_checkpoint.pt",
                    extra={"val_loss": val_loss, "val_token_accuracy": val_acc},
                )

        log_file.write(json.dumps(entry) + "\n")
        log_file.flush()

        if args.checkpoint_interval and (step + 1) % args.checkpoint_interval == 0:
            save_checkpoint(
                model,
                optimizer,
                base_step + step + 1,
                config,
                output_dir / f"checkpoint_{base_step + step + 1:06d}.pt",
            )

    final_val, final_acc = evaluate(model, val_examples, args.batch_size, device)
    save_checkpoint(
        model,
        optimizer,
        base_step + args.steps,
        config,
        output_dir / "final_checkpoint.pt",
        extra={"val_loss": final_val, "val_token_accuracy": final_acc},
    )
    summary = {
        "model_params": model.count_parameters(),
        "sft_steps": args.steps,
        "base_step": base_step,
        "final_step": base_step + args.steps,
        "final_train_loss": float(loss.item()),
        "final_val_loss": final_val,
        "final_val_token_accuracy": final_acc,
        "best_val_loss": best_val,
        "total_time_sec": round(time.time() - start_time, 1),
        "lr": args.lr,
        "batch_size": args.batch_size,
        "train_examples": len(train_examples),
        "val_examples": len(val_examples),
    }
    (output_dir / "summary.json").write_text(json.dumps(summary, indent=2) + "\n")
    log_file.close()
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()