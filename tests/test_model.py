"""Tests for the tiny Transformer model."""

import torch

from jeff.model import ModelConfig, TinyTransformer


def test_control_parameter_count():
    config = ModelConfig.control()
    model = TinyTransformer(config)
    count = model.count_parameters()
    assert count == 854_656, f"Expected 854,656 params, got {count:,}"


def test_baseline_parameter_count():
    config = ModelConfig()
    model = TinyTransformer(config)
    count = model.count_parameters()
    assert count == 5_839_360, f"Expected 5,839,360 params, got {count:,}"


def test_forward_shape():
    config = ModelConfig.control()
    model = TinyTransformer(config)
    idx = torch.randint(0, config.vocab_size, (2, 32))
    logits, loss = model(idx)
    assert logits.shape == (2, 32, config.vocab_size)
    assert loss is None


def test_forward_with_targets():
    config = ModelConfig.control()
    model = TinyTransformer(config)
    idx = torch.randint(0, config.vocab_size, (2, 32))
    targets = torch.randint(0, config.vocab_size, (2, 32))
    logits, loss = model(idx, targets)
    assert logits.shape == (2, 32, config.vocab_size)
    assert loss is not None
    assert loss.item() > 0


def test_gradient_flow():
    """Every trainable parameter must receive a finite, nonzero gradient."""
    config = ModelConfig.control()
    model = TinyTransformer(config)
    idx = torch.randint(0, config.vocab_size, (2, 32))
    targets = torch.randint(0, config.vocab_size, (2, 32))
    _, loss = model(idx, targets)
    loss.backward()

    for name, param in model.named_parameters():
        assert param.grad is not None, f"No gradient for {name}"
        assert torch.isfinite(param.grad).all(), f"Non-finite gradient for {name}"
        assert param.grad.abs().sum() > 0, f"Zero gradient for {name}"


def test_causal_masking():
    """Future tokens must not influence past predictions."""
    config = ModelConfig.control()
    model = TinyTransformer(config)
    model.eval()

    idx = torch.randint(0, config.vocab_size, (1, 16))
    with torch.no_grad():
        logits1, _ = model(idx)

    # Change a future token
    idx2 = idx.clone()
    idx2[0, -1] = (idx2[0, -1] + 1) % config.vocab_size
    with torch.no_grad():
        logits2, _ = model(idx2)

    # Past positions should be unchanged
    assert torch.allclose(logits1[0, :-1], logits2[0, :-1], atol=1e-5)


def test_overfit_tiny_batch():
    """Model should be able to memorize a tiny fixed batch."""
    torch.manual_seed(42)
    config = ModelConfig.control()
    model = TinyTransformer(config)
    optimizer = torch.optim.AdamW(model.parameters(), lr=1e-3)

    idx = torch.randint(0, config.vocab_size, (2, 32))
    targets = torch.randint(0, config.vocab_size, (2, 32))

    initial_loss = None
    for step in range(200):
        optimizer.zero_grad()
        _, loss = model(idx, targets)
        if initial_loss is None:
            initial_loss = loss.item()
        loss.backward()
        optimizer.step()

    assert loss.item() < initial_loss * 0.1, (
        f"Failed to overfit: initial={initial_loss:.4f}, final={loss.item():.4f}"
    )


def test_generation():
    config = ModelConfig.control()
    model = TinyTransformer(config)
    idx = torch.randint(0, config.vocab_size, (1, 8))
    output = model.generate(idx, max_new_tokens=16, temperature=1.0, top_k=10)
    assert output.shape == (1, 24)


def test_weight_tying():
    config = ModelConfig.control()
    model = TinyTransformer(config)
    assert model.lm_head.weight is model.token_emb.weight


def test_checkpoint_roundtrip(tmp_path):
    from jeff.train import TrainConfig, save_checkpoint, load_checkpoint, configure_optimizer

    config = ModelConfig.control()
    model = TinyTransformer(config)
    optimizer = configure_optimizer(model, TrainConfig(model=config))

    idx = torch.randint(0, config.vocab_size, (2, 32))
    targets = torch.randint(0, config.vocab_size, (2, 32))
    _, loss = model(idx, targets)
    loss.backward()
    optimizer.step()

    path = tmp_path / "test_ckpt.pt"
    train_config = TrainConfig(model=config)
    save_checkpoint(model, optimizer, 1, train_config, path)

    model2 = TinyTransformer(config)
    optimizer2 = configure_optimizer(model2, train_config)
    ckpt = load_checkpoint(path, model2, optimizer2)

    assert ckpt["step"] == 1
    for p1, p2 in zip(model.parameters(), model2.parameters()):
        assert torch.equal(p1, p2)
