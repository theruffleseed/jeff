# SFT (instruction tuning) for Jeff

Status: SFT complete, evaluated, and **deployed** as `Jeff-LLM-004-sft` with the
runtime chat template. It is a small, explicitly limited "toy assistant", not a
general assistant.

## Goal

Turn the `Jeff-LLM-004` base model (a text continuer) into something that
answers short prompts in a chat format.

## Approach

- **Template** (runtime applies it with `--chat-template`):
  ```
  ### Instruction:
  <instruction>
  ### Response:
  <response>
  ```
- **Dataset**: `scripts/prepare_sft.py` builds a curated synthetic set
  (1,058 instruction/response pairs) covering greetings, farewells, identity,
  capabilities, thanks, capitals, colors, animals, small facts, arithmetic up to
  20, multiplication up to 10, spelling, counting, repeats, jokes and
  definitions. It writes `data/sft_v4/{train_pairs,val_pairs,eval_prompts}.jsonl`
  and token shards.
- **Masked SFT**: `scripts/train_sft.py` builds one example per pair and applies
  cross-entropy **only to the response tokens** (prompt and padding are `-1`).
  This is the key difference from the first attempt, which packed random text
  windows and never learned instruction → response.
- **Generation/eval**: `scripts/sft_eval.py` formats with the same template,
  prepends BOS, and stops at EOS (id 2). `scripts/sft_bench.py` scores a fixed
  31-item set with greedy decoding.

## Run

```bash
PYTHONPATH=src python scripts/prepare_sft.py \
  --tokenizer artifacts/tokenizer/bpe_full/tokenizer.json --output-dir data/sft_v4

PYTHONPATH=src python scripts/train_sft.py \
  --checkpoint runs/baseline_full_v4/final_checkpoint.pt \
  --tokenizer artifacts/tokenizer/bpe_full/tokenizer.json \
  --data-dir data/sft_v4 --output-dir runs/sft_v4_masked_v3 \
  --steps 1200 --lr 1e-4 --batch-size 16

PYTHONPATH=src python scripts/sft_bench.py \
  --checkpoint runs/sft_v4_masked_v3/final_checkpoint.pt \
  --tokenizer artifacts/tokenizer/bpe_full/tokenizer.json
```

The base checkpoint and all V1-V4 artifacts are read-only; SFT writes a new run
directory.

## Result

- 1,200 steps, lr 1e-4 cosine, batch 16, ~4.7 min on CPU.
- Final train loss 0.25; validation loss **0.651**; response-token accuracy
  **0.805**.
- Fixed 31-item instruction bench: **27/31 (87.1%)**.

Only these fail: `9 plus 3` → 11, `2 plus 2` → 6, `6 times 7` → 44, and
`count to 5` loops. Everything else passes, including identity, capitals,
spelling, colors, small facts, greetings and politeness.

Sample replies (greedy, via the live HTTP chat path):

| Prompt | Reply |
|---|---|
| hi | Hi! What can I help you with? |
| who are you? | I'm Jeff, a small language model built for research. |
| what can you do? | I can chat briefly about simple topics. Keep questions short. |
| spell dog | d o g |
| repeat after me: keep it simple | keep it simple |
| are you a human? | No, I'm a language model. |
| thanks | You're welcome! |
| goodbye | Bye! Have a good day. |
| what is the capital of Japan? | Tokyo. |

## What works / what does not

Works: the chat format, greetings/farewells, identity, capability, spelling,
repeat, yes/no, politeness, most capital facts, many small facts.

Fails: arithmetic, counting sequences, and some unfamiliar facts; occasional
cross-talk remains. These are capacity and data limitations (5.8M params), not
a formatting bug.

## Limitations

- Tiny model (5.84M params, 256 context) and synthetic instruction data.
- No real instruction corpus; no safety tuning; not a general assistant.
- Evaluation is a fixed 31-item bench plus qualitative review, not a standard
  benchmark.

## Next steps

1. Increase capacity (a larger base model) — the main lever for arithmetic and
   broader generalisation.
2. Add a real instruction corpus and a held-out benchmark.
3. Consider a repetition penalty for counting/list prompts.
4. The runtime keeps `--chat-template` on; base-model parity is unaffected.