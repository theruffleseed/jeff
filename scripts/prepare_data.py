#!/usr/bin/env python3
"""Download WikiText-103-raw-v1 and prepare token shards."""

import argparse
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent / "src"))

from jeff.data import load_wikitext_raw, prepare_token_shards, compute_file_hash
from jeff.tokenizer import TokenizerConfig, train_bpe_tokenizer


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--output-dir", default="data/wikitext103")
    parser.add_argument("--tokenizer-dir", default="artifacts/tokenizer")
    parser.add_argument("--vocab-size", type=int, default=4096)
    parser.add_argument("--max-train-texts", type=int, default=None)
    parser.add_argument("--shard-size", type=int, default=1_000_000)
    parser.add_argument("--tokenizer-type", choices=["bpe", "byte"], default="bpe")
    args = parser.parse_args()

    output_dir = Path(args.output_dir) / args.tokenizer_type
    tokenizer_dir = Path(args.tokenizer_dir) / args.tokenizer_type
    output_dir.mkdir(parents=True, exist_ok=True)
    tokenizer_dir.mkdir(parents=True, exist_ok=True)

    print("Loading WikiText-103-raw-v1...")
    train_texts = load_wikitext_raw("train")
    val_texts = load_wikitext_raw("validation")
    test_texts = load_wikitext_raw("test")

    if args.max_train_texts:
        train_texts = train_texts[: args.max_train_texts]

    print(f"Train: {len(train_texts)} documents")
    print(f"Validation: {len(val_texts)} documents")
    print(f"Test: {len(test_texts)} documents")

    # Train/load tokenizer
    if args.tokenizer_type == "byte":
        from jeff.tokenizer import ByteTokenizer
        tokenizer = ByteTokenizer()
        tokenizer.save(tokenizer_dir / "tokenizer.json")
        print(f"Byte tokenizer vocab size: {tokenizer.vocab_size}")
    else:
        print("Training BPE tokenizer on training split only...")
        config = TokenizerConfig(vocab_size=args.vocab_size)
        tokenizer = train_bpe_tokenizer(
            train_texts,
            config=config,
            save_path=tokenizer_dir / "tokenizer.json",
        )
        print(f"Tokenizer vocab size: {tokenizer.get_vocab_size()}")

    # Prepare shards
    print("Preparing training shards...")
    train_manifest = prepare_token_shards(
        train_texts, tokenizer, output_dir / "train", shard_size=args.shard_size
    )
    print(f"Train tokens: {train_manifest['total_tokens']:,}")

    print("Preparing validation shards...")
    val_manifest = prepare_token_shards(
        val_texts, tokenizer, output_dir / "validation", shard_size=args.shard_size
    )
    print(f"Validation tokens: {val_manifest['total_tokens']:,}")

    print("Preparing test shards...")
    test_manifest = prepare_token_shards(
        test_texts, tokenizer, output_dir / "test", shard_size=args.shard_size
    )
    print(f"Test tokens: {test_manifest['total_tokens']:,}")

    # Write provenance record
    provenance = {
        "dataset": "Salesforce/wikitext",
        "config": "wikitext-103-raw-v1",
        "train_documents": len(train_texts),
        "validation_documents": len(val_texts),
        "test_documents": len(test_texts),
        "tokenizer_type": args.tokenizer_type,
        "tokenizer": str(tokenizer_dir / "tokenizer.json"),
        "tokenizer_sha256": compute_file_hash(tokenizer_dir / "tokenizer.json"),
        "train_tokens": train_manifest["total_tokens"],
        "validation_tokens": val_manifest["total_tokens"],
        "test_tokens": test_manifest["total_tokens"],
    }

    (output_dir / "provenance.json").write_text(json.dumps(provenance, indent=2))
    print(f"\nProvenance written to {output_dir / 'provenance.json'}")


if __name__ == "__main__":
    main()
