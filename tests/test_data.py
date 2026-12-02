"""Tests for data pipeline."""

import json
import numpy as np

from jeff.data import prepare_token_shards, ShardDataset, compute_file_hash
from jeff.tokenizer import ByteTokenizer


def test_prepare_token_shards(tmp_path):
    tok = ByteTokenizer()
    texts = ["Hello world.", "This is a test.", "Another sentence here."]

    manifest = prepare_token_shards(
        texts, tok, tmp_path, shard_size=100, bos_id=1, eos_id=2
    )

    assert manifest["total_tokens"] > 0
    assert manifest["num_shards"] >= 1
    assert (tmp_path / "manifest.json").exists()
    # Shards stored with relative names
    for shard_name in manifest["shards"]:
        assert (tmp_path / shard_name).exists()


def test_shard_dataset(tmp_path):
    tok = ByteTokenizer()
    texts = ["The quick brown fox jumps over the lazy dog."] * 50

    prepare_token_shards(texts, tok, tmp_path, shard_size=200)
    dataset = ShardDataset(tmp_path, context_length=32)

    assert len(dataset) > 0
    x, y = dataset[0]
    assert len(x) == 32
    assert len(y) == 32
    # y should be x shifted by 1
    assert np.array_equal(x[1:], y[:-1])


def test_compute_file_hash(tmp_path):
    path = tmp_path / "test.txt"
    path.write_text("hello")
    h1 = compute_file_hash(path)
    h2 = compute_file_hash(path)
    assert h1 == h2
    assert len(h1) == 64
