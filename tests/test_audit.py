from __future__ import annotations

import math
from pathlib import Path

from jeff.audit import (
    bits_per_byte,
    byte_map_is_exact,
    fixed_indices,
    indices_sha256,
    token_byte_lengths,
)
from jeff.tokenizer import load_tokenizer


class FakeByteLevelTokenizer:
    def get_vocab(self):
        return {
            "<pad>": 0,
            "<bos>": 1,
            "<eos>": 2,
            "H": 3,
            "Ġworld": 4,
            "!": 5,
        }


def test_fixed_indices_are_deterministic_and_unique():
    first = fixed_indices(1000, 10)
    second = fixed_indices(1000, 10)
    assert first == second
    assert first == sorted(set(first))
    assert len(first) == 10
    assert first[0] == 0
    assert first[-1] == 999


def test_fixed_indices_full_range_when_count_is_large():
    assert fixed_indices(5, 10) == [0, 1, 2, 3, 4]
    assert fixed_indices(5, 0) == [0, 1, 2, 3, 4]


def test_indices_hash_is_stable():
    assert indices_sha256([1, 2, 3]) == indices_sha256([1, 2, 3])
    assert indices_sha256([1, 2, 3]) != indices_sha256([1, 2, 4])


def test_token_byte_lengths_for_byte_level_bpe():
    lengths = token_byte_lengths(FakeByteLevelTokenizer(), 16)
    assert lengths[0] == lengths[1] == lengths[2] == 0
    assert lengths[3] == 1  # H
    assert lengths[4] == 6  # space + world
    assert lengths[5] == 1  # !


def test_bits_per_byte():
    assert bits_per_byte(0.0, 100) == 0.0
    assert abs(bits_per_byte(math.log(2), 1) - 1.0) < 1e-12
    assert bits_per_byte(1.0, 0) is None


def test_real_tokenizers_round_trip_exact_bytes():
    sample = "Hello, world!\n\nThe city of New York — café 世界"
    for path in (
        Path("artifacts/tokenizer/bpe/tokenizer.json"),
        Path("artifacts/tokenizer/bpe_full/tokenizer.json"),
    ):
        if not path.exists():
            continue
        tokenizer = load_tokenizer(path)
        lengths = token_byte_lengths(tokenizer, 4096)
        ok, got, want = byte_map_is_exact(tokenizer, lengths, sample)
        assert ok, (path, got, want)
