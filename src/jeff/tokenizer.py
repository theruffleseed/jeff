"""Tokenizer module: byte-level and BPE tokenizers trained from scratch."""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path

import json


@dataclass(frozen=True)
class TokenizerConfig:
    vocab_size: int = 4096
    min_frequency: int = 2
    special_tokens: tuple[str, ...] = ("<pad>", "<bos>", "<eos>")
    pad_id: int = 0
    bos_id: int = 1
    eos_id: int = 2


class ByteTokenizer:
    """Minimal byte-level tokenizer with 259 symbols (256 bytes + 3 special)."""

    def __init__(self) -> None:
        self.pad_id = 0
        self.bos_id = 1
        self.eos_id = 2
        self.vocab_size = 259

    def encode(self, text: str) -> list[int]:
        return [b + 3 for b in text.encode("utf-8")]

    def decode(self, ids: list[int]) -> str:
        byte_vals = bytes(i - 3 for i in ids if i >= 3)
        return byte_vals.decode("utf-8", errors="replace")

    def save(self, path: str | Path) -> None:
        path = Path(path)
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps({"type": "byte", "vocab_size": self.vocab_size}))

    @classmethod
    def load(cls, path: str | Path) -> ByteTokenizer:
        return cls()


def train_bpe_tokenizer(
    texts: list[str],
    config: TokenizerConfig | None = None,
    save_path: str | Path | None = None,
):
    """Train a byte-level BPE tokenizer from scratch using HF tokenizers."""
    from tokenizers import Tokenizer, models, pre_tokenizers, trainers

    config = config or TokenizerConfig()

    tokenizer = Tokenizer(models.BPE())
    tokenizer.pre_tokenizer = pre_tokenizers.ByteLevel(add_prefix_space=False)
    tokenizer.decoder = __import__("tokenizers").decoders.ByteLevel()

    trainer = trainers.BpeTrainer(
        vocab_size=config.vocab_size,
        min_frequency=config.min_frequency,
        special_tokens=list(config.special_tokens),
        show_progress=True,
    )

    tokenizer.train_from_iterator(texts, trainer=trainer)

    if save_path:
        save_path = Path(save_path)
        save_path.parent.mkdir(parents=True, exist_ok=True)
        tokenizer.save(str(save_path))

    return tokenizer


def load_tokenizer(path: str | Path):
    """Load a tokenizer from a JSON file."""
    path = Path(path)
    content = path.read_text()
    meta = json.loads(content)
    if meta.get("type") == "byte":
        return ByteTokenizer()
    from tokenizers import Tokenizer

    return Tokenizer.from_file(str(path))
