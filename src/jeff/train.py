"""Training loop with AdamW, cosine schedule, gradient clipping, and checkpointing."""

from __future__ import annotations

import json
import math
import time
from dataclasses import dataclass, asdict
from pathlib import Path

import numpy as np
import torch

from jeff.model import TinyTransformer, ModelConfig


@dataclass
class TrainConfig:
    model: ModelConfig
    learning_rate: float = 6e-4
    min_lr: float = 6e-5
    warmup_steps: int = 200
    max_steps: int = 1000
    weight_decay: float = 0.1
    beta1: float = 0.9
    beta2: float = 0.95
    eps: float = 1e-8
    grad_clip: float = 1.0
    micro_batch_size: int = 4
    grad_accum_steps: int = 16
    eval_interval: int = 250
    eval_steps: int = 20
    checkpoint_interval: int = 250
    seed: int = 20261202
    output_dir: str = "runs/baseline"
    device: str = "cpu"


def get_lr(step: int, config: TrainConfig) -> float:
    if step < config.warmup_steps:
        return config.learning_rate * (step + 1) / config.warmup_steps
    if step >= config.max_steps:
        return config.min_lr
    decay_ratio = (step - config.warmup_steps) / (config.max_steps - config.warmup_steps)
    coeff = 0.5 * (1.0 + math.cos(math.pi * decay_ratio))
    return config.min_lr + coeff * (config.learning_rate - config.min_lr)


def configure_optimizer(model: TinyTransformer, config: TrainConfig) -> torch.optim.AdamW:
    decay_params = []
    no_decay_params = []

    for name, param in model.named_parameters():
        if not param.requires_grad:
            continue
        if param.ndim < 2:
            no_decay_params.append(param)
        else:
            decay_params.append(param)

    groups = [
        {"params": decay_params, "weight_decay": config.weight_decay},
        {"params": no_decay_params, "weight_decay": 0.0},
    ]
    return torch.optim.AdamW(
        groups,
        lr=config.learning_rate,
        betas=(config.beta1, config.beta2),
        eps=config.eps,
    )


@torch.no_grad()
def estimate_loss(
    model: TinyTransformer,
    dataset,
    config: TrainConfig,
    tokenizer=None,
) -> dict[str, float]:
    """Estimate validation loss, and bits/byte when a tokenizer is provided.

    Bits/byte is the tokenizer-independent metric, so it is the correct
    quantity for checkpoint selection and cross-run comparison.
    """
    model.eval()
    losses = []
    total_nats = 0.0
    total_bytes = 0
    total_tokens = 0

    for i in range(config.eval_steps):
        idx = np.random.randint(0, len(dataset))
        x, y = dataset[idx]
        x = torch.from_numpy(x).unsqueeze(0).to(config.device)
        y = torch.from_numpy(y).unsqueeze(0).to(config.device)
        _, loss = model(x, y)
        losses.append(loss.item())

        if tokenizer is not None:
            n = y.numel()
            total_nats += loss.item() * n
            total_tokens += n
            ids = [int(t) for t in y.flatten().tolist() if int(t) >= 3]
            text = tokenizer.decode(ids)
            total_bytes += len(text.encode("utf-8"))

    model.train()
    result = {"val_loss": float(np.mean(losses))}
    if tokenizer is not None and total_bytes > 0:
        result["val_bpb"] = (total_nats / total_bytes) / math.log(2)
        result["val_tokens"] = total_tokens
    return result


def save_checkpoint(
    model: TinyTransformer,
    optimizer: torch.optim.Optimizer,
    step: int,
    config: TrainConfig,
    path: str | Path,
    extra: dict | None = None,
) -> None:
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)

    checkpoint = {
        "model_state": model.state_dict(),
        "optimizer_state": optimizer.state_dict(),
        "step": step,
        "model_config": asdict(config.model),
        "train_config": asdict(config),
        "rng_state": torch.random.get_rng_state(),
        "numpy_rng_state": np.random.get_state(),
    }
    if extra:
        checkpoint.update(extra)

    torch.save(checkpoint, path)


def load_checkpoint(
    path: str | Path,
    model: TinyTransformer,
    optimizer: torch.optim.Optimizer | None = None,
) -> dict:
    checkpoint = torch.load(path, map_location="cpu", weights_only=False)
    model.load_state_dict(checkpoint["model_state"])
    if optimizer is not None and "optimizer_state" in checkpoint:
        optimizer.load_state_dict(checkpoint["optimizer_state"])
    torch.random.set_rng_state(checkpoint["rng_state"])
    np.random.set_state(checkpoint["numpy_rng_state"])
    return checkpoint


def train(
    config: TrainConfig,
    dataset,
    val_dataset=None,
    tokenizer=None,
    resume_from: str | Path | None = None,
) -> dict:
    torch.manual_seed(config.seed)
    np.random.seed(config.seed)

    output_dir = Path(config.output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)

    model = TinyTransformer(config.model).to(config.device)
    optimizer = configure_optimizer(model, config)

    param_count = model.count_parameters()
    print(f"Model parameters: {param_count:,}")

    log_path = output_dir / "train_log.jsonl"
    log_file = open(log_path, "a")

    model.train()
    step = 0
    tokens_processed = 0
    start_time = time.time()
    best_val_loss = float("inf")
    best_val_bpb = float("inf")
    resume_from_step = None

    if resume_from is not None:
        ckpt_path = Path(resume_from)
        ckpt = load_checkpoint(ckpt_path, model, optimizer)
        step = int(ckpt.get("step", 0)) + 1
        resume_from_step = step
        # Older checkpoints omit the token count; derive it from the config so
        # throughput and summary numbers stay correct after a resume.
        stored_tokens = ckpt.get("tokens_processed")
        if stored_tokens is None:
            per_step = (
                config.micro_batch_size
                * config.model.context_length
                * config.grad_accum_steps
            )
            stored_tokens = step * per_step
            print(f"tokens_processed missing; derived {stored_tokens:,} from config")
        tokens_processed = int(stored_tokens)
        best_val_loss = float(ckpt.get("val_loss") or float("inf"))
        best_val_bpb = float(ckpt.get("val_bpb") or float("inf"))
        print(f"Resumed from {ckpt_path} at step {step:,} "
              f"({tokens_processed:,} tokens, best val_bpb {best_val_bpb:.4f})")

    resume_tokens = tokens_processed

    while step < config.max_steps:
        lr = get_lr(step, config)
        for param_group in optimizer.param_groups:
            param_group["lr"] = lr

        optimizer.zero_grad(set_to_none=True)
        accum_loss = 0.0

        for micro_step in range(config.grad_accum_steps):
            xs, ys = [], []
            for _ in range(config.micro_batch_size):
                idx = np.random.randint(0, len(dataset))
                x_i, y_i = dataset[idx]
                xs.append(x_i)
                ys.append(y_i)
            x = torch.from_numpy(np.stack(xs)).to(config.device)
            y = torch.from_numpy(np.stack(ys)).to(config.device)

            _, loss = model(x, y)
            loss = loss / config.grad_accum_steps
            loss.backward()
            accum_loss += loss.item()

            tokens_processed += int(x.numel())

        grad_norm = torch.nn.utils.clip_grad_norm_(model.parameters(), config.grad_clip)
        optimizer.step()

        elapsed = time.time() - start_time
        # Throughput must use work done *in this session*; tokens_processed is
        # cumulative across resumes, so dividing it by session time inflates it.
        session_tokens = tokens_processed - resume_tokens
        tokens_per_sec = session_tokens / elapsed if elapsed > 0 else 0

        log_entry = {
            "step": step,
            "train_loss": accum_loss,
            "lr": lr,
            "grad_norm": float(grad_norm),
            "tokens_processed": tokens_processed,
            "tokens_per_sec": round(tokens_per_sec, 1),
            "elapsed_sec": round(elapsed, 1),
        }

        if step % 10 == 0:
            print(
                f"step {step:5d} | loss {accum_loss:.4f} | lr {lr:.2e} | "
                f"grad_norm {grad_norm:.3f} | tok/s {tokens_per_sec:.0f}"
            )

        if val_dataset is not None and step > 0 and step % config.eval_interval == 0:
            val_metrics = estimate_loss(model, val_dataset, config, tokenizer)
            log_entry.update(val_metrics)
            bpb_str = f" | val_bpb {val_metrics['val_bpb']:.4f}" if "val_bpb" in val_metrics else ""
            print(f"  val_loss: {val_metrics['val_loss']:.4f}{bpb_str}")

            # Prefer bits/byte for selection; it is tokenizer-independent.
            improved = False
            if "val_bpb" in val_metrics:
                if val_metrics["val_bpb"] < best_val_bpb:
                    best_val_bpb = val_metrics["val_bpb"]
                    improved = True
            elif val_metrics["val_loss"] < best_val_loss:
                improved = True

            if improved:
                best_val_loss = val_metrics["val_loss"]
                save_checkpoint(
                    model, optimizer, step, config,
                    output_dir / "best_checkpoint.pt",
                    extra={
                        "val_loss": best_val_loss,
                        "val_bpb": best_val_bpb if "val_bpb" in val_metrics else None,
                    },
                )

        if step > 0 and step % config.checkpoint_interval == 0:
            save_checkpoint(
                model, optimizer, step, config,
                output_dir / f"checkpoint_{step:06d}.pt",
                extra={
                    "tokens_processed": tokens_processed,
                    "val_loss": best_val_loss if best_val_loss != float("inf") else None,
                    "val_bpb": best_val_bpb if best_val_bpb != float("inf") else None,
                },
            )

        log_file.write(json.dumps(log_entry) + "\n")
        log_file.flush()
        step += 1

    save_checkpoint(
        model, optimizer, step, config,
        output_dir / "final_checkpoint.pt",
    )
    log_file.close()

    total_time = time.time() - start_time
    summary = {
        "model_params": param_count,
        "total_steps": step,
        "tokens_processed": tokens_processed,
        "total_time_sec": round(total_time, 1),
        "tokens_per_sec": round((tokens_processed - resume_tokens) / total_time, 1) if total_time > 0 else 0,
        "final_train_loss": accum_loss,
        "best_val_loss": best_val_loss,
        "best_val_bpb": best_val_bpb if best_val_bpb != float("inf") else None,
        "resumed_from_step": resume_from_step,
    }

    (output_dir / "summary.json").write_text(json.dumps(summary, indent=2))
    print(f"\nTraining complete: {json.dumps(summary, indent=2)}")

    return summary
