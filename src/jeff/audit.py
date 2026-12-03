"""Deterministic audit helpers: fixed windows and exact token-byte accounting.

The audit suite uses one sample set per split, one byte-accounting rule, and
records the hashes needed to reproduce the measurement. This module contains
the pure parts so they can be tested without loading a model.
"""

from __future__ import annotations

import hashlib
import math

import numpy as np

SPECIAL_TOKEN_MAX = 2


def fixed_indices(length: int, count: int) -> list[int]:
    """Return a deterministic, sorted sample of `count` indices in [0, length).

    A count of zero or a count at least the length means every index.
    """
    if length <= 0:
        return []
    if count <= 0 or count >= length:
        return list(range(length))
    values = np.linspace(0, length - 1, count, dtype=np.int64)
    return sorted({int(value) for value in values})


def indices_sha256(indices: list[int]) -> str:
    payload = ",".join(str(index) for index in indices)
    return hashlib.sha256(payload.encode("ascii")).hexdigest()


def bytes_to_unicode_inverse() -> dict[str, int]:
    """Inverse of the GPT-2 byte-to-unicode table used by ByteLevel BPE."""
    byte_values = (
        list(range(ord("!"), ord("~") + 1))
        + list(range(ord("¡"), ord("¬") + 1))
        + list(range(ord("®"), ord("ÿ") + 1))
    )
    code_points = byte_values[:]
    extra = 0
    for value in range(256):
        if value not in byte_values:
            byte_values.append(value)
            code_points.append(256 + extra)
            extra += 1
    return {chr(code_point): byte for byte, code_point in zip(byte_values, code_points)}


def token_byte_lengths(tokenizer, vocab_size: int) -> list[int]:
    """Exact UTF-8 byte length of every content token.

    Special tokens 0, 1 and 2 are zero bytes. BPE vocab strings are in the
    ByteLevel alphabet, so each character maps back to one original byte.
    """
    inverse = bytes_to_unicode_inverse()
    lengths = [0] * vocab_size

    if hasattr(tokenizer, "get_vocab"):
        for token, token_id in tokenizer.get_vocab().items():
            if token_id < 0 or token_id >= vocab_size:
                continue
            if token_id <= SPECIAL_TOKEN_MAX:
                continue
            lengths[token_id] = sum(1 for char in token if char in inverse)
        return lengths

    # ByteTokenizer: every content id is one byte.
    for token_id in range(SPECIAL_TOKEN_MAX + 1, vocab_size):
        lengths[token_id] = 1
    return lengths


def byte_map_is_exact(tokenizer, lengths: list[int], sample: str) -> tuple[bool, int, int]:
    encoded = tokenizer.encode(sample)
    ids = encoded.ids if hasattr(encoded, "ids") else encoded
    got = sum(lengths[int(token_id)] for token_id in ids)
    want = len(sample.encode("utf-8"))
    return got == want, got, want


def bits_per_byte(total_nats: float, total_bytes: int) -> float | None:
    if total_bytes <= 0:
        return None
    return (total_nats / total_bytes) / math.log(2)
