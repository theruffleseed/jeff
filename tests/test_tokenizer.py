"""Tests for tokenizer implementations."""

from jeff.tokenizer import ByteTokenizer, TokenizerConfig, train_bpe_tokenizer


def test_byte_tokenizer_roundtrip():
    tok = ByteTokenizer()
    text = "Hello, world!"
    ids = tok.encode(text)
    decoded = tok.decode(ids)
    assert decoded == text


def test_byte_tokenizer_unicode():
    tok = ByteTokenizer()
    text = "Hello 世界 🌍"
    ids = tok.encode(text)
    decoded = tok.decode(ids)
    assert decoded == text


def test_byte_tokenizer_empty():
    tok = ByteTokenizer()
    assert tok.encode("") == []
    assert tok.decode([]) == ""


def test_byte_tokenizer_vocab_size():
    tok = ByteTokenizer()
    assert tok.vocab_size == 259


def test_byte_tokenizer_special_ids():
    tok = ByteTokenizer()
    assert tok.pad_id == 0
    assert tok.bos_id == 1
    assert tok.eos_id == 2


def test_byte_tokenizer_save_load(tmp_path):
    tok = ByteTokenizer()
    path = tmp_path / "byte_tok.json"
    tok.save(path)
    loaded = ByteTokenizer.load(path)
    assert loaded.vocab_size == 259


def test_bpe_tokenizer_training():
    texts = [
        "The quick brown fox jumps over the lazy dog.",
        "A fast brown fox leaps over a lazy dog.",
        "The dog sleeps in the sun.",
        "The fox runs through the forest.",
    ] * 100

    config = TokenizerConfig(vocab_size=300, min_frequency=2)
    tokenizer = train_bpe_tokenizer(texts, config)

    encoded = tokenizer.encode("The quick brown fox")
    assert len(encoded.ids) > 0
    assert len(encoded.ids) <= 300

    decoded = tokenizer.decode(encoded.ids)
    assert "quick" in decoded.lower() or "fox" in decoded.lower()


def test_bpe_tokenizer_save_load(tmp_path):
    texts = ["Hello world, this is a test."] * 100
    config = TokenizerConfig(vocab_size=300, min_frequency=2)
    path = tmp_path / "bpe_tok.json"
    tokenizer = train_bpe_tokenizer(texts, config, save_path=path)

    from jeff.tokenizer import load_tokenizer
    loaded = load_tokenizer(path)
    assert loaded.get_vocab_size() == tokenizer.get_vocab_size()
