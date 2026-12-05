# SFT (instruction tuning) for Jeff

Status: first SFT complete, evaluated, and **deployed** as `Jeff-LLM-004-sft`
with the runtime chat template. It is a small, explicitly limited "toy
assistant" experiment, not a general assistant.

## Goal

Turn the `Jeff-LLM-004` base model (a text continuer) into something that
answers short prompts in a chat format. This is a small, explicitly limited
"toy assistant" experiment, not a general assistant.

## Approach

- **Template** (client/runtime must use the same one):
  ```
  ### Instruction:
  <instruction>
  ### Response:
  <response>
  ```
- **Dataset**: `scripts/prepare_sft.py` builds a curated synthetic set (439
  instruction/response pairs) covering greetings, farewells, identity,
  capabilities, thanks, simple capitals/colors/animals, small arithmetic,
  spelling, counting, repeats, a few jokes/definitions. It writes
  `data/sft_v4/{train_pairs,val_pairs,eval_prompts}.jsonl` and token shards.
- **Masked SFT**: `scripts/train_sft.py` builds one example per pair, pads to a
  batch, and applies cross-entropy **only to the response tokens** (prompt and
  padding are `-1`). This is the key difference from the first attempt, which
  packed random text windows and never learned instruction → response.
- **Generation/eval**: `scripts/sft_eval.py` formats the prompt with the same
  template and stops at the EOS token (id 2). `TinyTransformer.generate` gained
  an optional `eos_id` argument for this.

## Run

```bash
PYTHONPATH=src python scripts/prepare_sft.py \
  --tokenizer artifacts/tokenizer/bpe_full/tokenizer.json --output-dir data/sft_v4

PYTHONPATH=src python scripts/train_sft.py \
  --checkpoint runs/baseline_full_v4/final_checkpoint.pt \
  --tokenizer artifacts/tokenizer/bpe_full/tokenizer.json \
  --data-dir data/sft_v4 --output-dir runs/sft_v4_masked \
  --steps 400 --lr 1e-4 --batch-size 16

PYTHONPATH=src python scripts/sft_eval.py \
  --checkpoint runs/sft_v4_masked/final_checkpoint.pt \
  --tokenizer artifacts/tokenizer/bpe_full/tokenizer.json
```

The base checkpoint and all V1-V4 artifacts are read-only; SFT writes a new run
directory.

## Result

- 400 steps, lr 1e-4 cosine, batch 16, ~100 s on CPU.
- Final train loss 0.41; validation loss 1.04; response-token accuracy ~76%.

Sample outputs (temperature 0.3, top-k 20):

| Prompt | SFT reply |
|---|---|
| hi | Hello! How can I help you today? |
| who are you? | I'm Jeff, a small language model built for research. |
| what can you do? | I can chat briefly about simple topics. Keep questions short. |
| spell dog | d o g |
| repeat after me: keep it simple | keep it simple |
| are you a human? | No, I'm a language model. |
| thanks | No problem. |
| goodbye | Take care. |
| what is the capital of Japan? | Seoul. (wrong) |
| what is 7 plus 5? | 10. (wrong) |
| what is a token? | loops (wrong) |

## What works / what does not

Works: the chat format, greetings/farewells, identity, capability, spelling,
repeat, yes/no, politeness. The model now *answers* instead of continuing text.

Fails: factual recall (capitals), arithmetic, some definitions; occasional
cross-talk between similar templates and repetition loops. These are capacity
and data limitations (5.8M params, 439 synthetic pairs), not a formatting bug.

## Limitations

- Tiny model (5.84M params, 256 context) and narrow synthetic data.
- No real instruction corpus; no safety tuning; not a general assistant.
- Evaluation is qualitative, not a benchmark.

## Next steps

1. Add runtime support for the chat template and EOS stop, and a UI path that
   sends the template. (Deploying the SFT model without these would produce
   raw continuations.)
2. Expand the dataset (more phrasings, real instruction data) and consider a
   larger model before expecting broader generalisation.
3. Add a small held-out instruction eval with pass/fail checks.