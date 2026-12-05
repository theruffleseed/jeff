#!/usr/bin/env python3
"""Build a small instruction-tuning dataset for the Jeff chat template.

By default this generates a curated synthetic set (greetings, identity,
capabilities, simple facts, short instructions) and writes token shards that
`ShardDataset` can read. It can also consume a JSONL of
{"instruction": ..., "response": ...} pairs with --input-jsonl.

Each example is rendered as:

    ### Instruction:
    <instruction>
    ### Response:
    <response>

and `prepare_token_shards` wraps it with BOS/EOS, so the model learns to stop
after the response.
"""

from __future__ import annotations

import argparse
import json
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent / "src"))

from jeff.data import prepare_token_shards
from jeff.tokenizer import load_tokenizer

TEMPLATE = "### Instruction:\n{instruction}\n### Response:\n{response}"

GREETINGS = [
    "hi",
    "hello",
    "hey",
    "hi there",
    "hello jeff",
    "good morning",
    "good afternoon",
    "good evening",
    "yo",
    "hey jeff",
]
GREETING_REPLIES = [
    "Hello! How can I help you today?",
    "Hi there! What can I do for you?",
    "Hey! What would you like to talk about?",
    "Hello! I'm here. Ask me something.",
    "Hi! What can I help you with?",
]

FAREWELLS = ["bye", "goodbye", "see you", "good night", "later", "thanks, bye"]
FAREWELL_REPLIES = [
    "Goodbye! Talk to you later.",
    "See you next time.",
    "Bye! Have a good day.",
    "Take care.",
]

IDENTITY_Q = [
    "who are you",
    "what are you",
    "what is your name",
    "who is jeff",
    "tell me about yourself",
    "introduce yourself",
]
IDENTITY_R = [
    "I'm Jeff, a small language model built for research.",
    "I'm Jeff, a tiny research language model. I try to answer simple questions.",
    "My name is Jeff. I'm a small language model, not a general assistant.",
]

CAPABILITY_Q = [
    "what can you do",
    "what are you good at",
    "can you help me",
    "what can I ask you",
]
CAPABILITY_R = [
    "I can answer short, simple questions. I'm a tiny model, so I make mistakes.",
    "I can chat briefly about simple topics. Keep questions short.",
    "I try to give short answers. I'm small and limited.",
]

THANKS = ["thanks", "thank you", "thanks jeff", "much appreciated"]
THANKS_R = ["You're welcome!", "Happy to help.", "No problem."]

HOW_ARE_YOU_Q = ["how are you", "how are you doing", "how is it going"]
HOW_ARE_YOU_R = [
    "I'm running well, thanks for asking. How can I help?",
    "I'm good. What would you like to do?",
    "All systems normal. What can I do for you?",
]

MAKER_Q = ["who made you", "who built you", "who created you"]
MAKER_R = [
    "I was built as an independent research project.",
    "I'm a small model trained from scratch for research.",
]

CAPITALS = [
    ("France", "Paris"),
    ("Japan", "Tokyo"),
    ("Italy", "Rome"),
    ("Germany", "Berlin"),
    ("Spain", "Madrid"),
    ("Canada", "Ottawa"),
    ("Australia", "Canberra"),
    ("Brazil", "Brasilia"),
    ("India", "New Delhi"),
    ("China", "Beijing"),
    ("Egypt", "Cairo"),
    ("Kenya", "Nairobi"),
    ("Norway", "Oslo"),
    ("Sweden", "Stockholm"),
    ("Portugal", "Lisbon"),
    ("Greece", "Athens"),
    ("Mexico", "Mexico City"),
    ("Argentina", "Buenos Aires"),
    ("South Korea", "Seoul"),
    ("Turkey", "Ankara"),
]

COLORS = [
    ("the sky", "blue"),
    ("grass", "green"),
    ("the sun", "yellow"),
    ("snow", "white"),
    ("coal", "black"),
    ("blood", "red"),
    ("an orange", "orange"),
    ("a banana", "yellow"),
]

ANIMALS = [
    ("a dog", "bark"),
    ("a cat", "meow"),
    ("a cow", "moo"),
    ("a bird", "tweet"),
    ("a lion", "roar"),
    ("a duck", "quack"),
]

DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
MONTHS = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
]

PHRASES = [
    "the quick brown fox",
    "hello world",
    "i am jeff",
    "one two three",
    "language is a tool",
    "keep it simple",
    "small models can talk",
    "the city is quiet",
    "we learn by doing",
    "a short answer is fine",
]

SPELL = ["cat", "dog", "jeff", "hello", "world", "model", "brain", "green"]

JOKES = [
    "Why did the computer go to the doctor? It had a virus.",
    "I told my model a joke, but it only predicted the punchline.",
    "Why was the neural network bad at poker? It kept folding.",
]

DEFINE = [
    ("a model", "A model is a system that learns patterns from data."),
    ("a token", "A token is a small piece of text that a model reads or writes."),
    ("training", "Training is the process of adjusting a model from examples."),
    ("inference", "Inference is running a trained model to produce an output."),
    ("a brain", "A brain is an organ that processes information."),
]

YES_NO = [
    ("is the sky blue", "Yes."),
    ("is water wet", "Yes."),
    ("is fire cold", "No."),
    ("do birds fly", "Yes."),
    ("is the sun a planet", "No."),
]

MORE_CAPITALS = [
    ("Poland", "Warsaw"),
    ("Netherlands", "Amsterdam"),
    ("Belgium", "Brussels"),
    ("Switzerland", "Bern"),
    ("Austria", "Vienna"),
    ("Ireland", "Dublin"),
    ("Finland", "Helsinki"),
    ("Denmark", "Copenhagen"),
    ("Iceland", "Reykjavik"),
    ("Russia", "Moscow"),
    ("Ukraine", "Kyiv"),
    ("Israel", "Jerusalem"),
    ("Saudi Arabia", "Riyadh"),
    ("South Africa", "Pretoria"),
    ("Nigeria", "Abuja"),
    ("Morocco", "Rabat"),
    ("Vietnam", "Hanoi"),
    ("Thailand", "Bangkok"),
    ("Indonesia", "Jakarta"),
    ("Philippines", "Manila"),
    ("Malaysia", "Kuala Lumpur"),
    ("Pakistan", "Islamabad"),
    ("New Zealand", "Wellington"),
    ("Chile", "Santiago"),
    ("Peru", "Lima"),
    ("Colombia", "Bogota"),
    ("Cuba", "Havana"),
    ("Hungary", "Budapest"),
    ("Czechia", "Prague"),
    ("Romania", "Bucharest"),
]

MORE_FACTS = [
    ("how many days are in a week?", "7."),
    ("how many months are in a year?", "12."),
    ("how many hours are in a day?", "24."),
    ("how many minutes are in an hour?", "60."),
    ("how many legs does a dog have?", "4."),
    ("how many legs does a spider have?", "8."),
    ("what is the largest planet?", "Jupiter."),
    ("what is the closest planet to the sun?", "Mercury."),
    ("what is the largest ocean?", "The Pacific Ocean."),
    ("what is the tallest mountain?", "Mount Everest."),
    ("what is the longest river?", "The Nile."),
    ("what is the freezing point of water?", "0 degrees Celsius."),
    ("what is the boiling point of water?", "100 degrees Celsius."),
    ("what is the chemical symbol for water?", "H2O."),
    ("what is the chemical symbol for gold?", "Au."),
    ("how many continents are there?", "7."),
    ("how many colors are in a rainbow?", "7."),
    ("what is the first month of the year?", "January."),
    ("what is the last month of the year?", "December."),
    ("what is the opposite of hot?", "Cold."),
    ("what is the opposite of up?", "Down."),
    ("what is the opposite of big?", "Small."),
    ("what is the opposite of fast?", "Slow."),
    ("what is the plural of cat?", "Cats."),
    ("what is the plural of city?", "Cities."),
    ("what sound does a cow make?", "It says moo."),
    ("how many wheels does a car have?", "4."),
    ("how many wheels does a bicycle have?", "2."),
    ("what color is the sky on a clear day?", "Blue."),
    ("what do bees make?", "Honey."),
]

MORE_SPELL = [
    "chat",
    "code",
    "rust",
    "python",
    "token",
    "train",
    "brain",
    "jeff",
    "hello",
    "world",
    "model",
    "simple",
    "answer",
    "friend",
    "coffee",
    "music",
    "green",
    "small",
    "light",
    "paper",
]

MORE_DEFINE = [
    ("a computer", "A computer is a machine that processes information."),
    ("the internet", "The internet is a global network of computers."),
    ("a program", "A program is a set of instructions for a computer."),
    ("data", "Data is information stored or processed by a computer."),
    ("a language model", "A language model predicts the next token in text."),
    ("software", "Software is the programs that run on a computer."),
    ("hardware", "Hardware is the physical parts of a computer."),
    ("a word", "A word is a unit of language."),
    ("a sentence", "A sentence is a group of words that expresses a thought."),
    ("a question", "A question is a sentence that asks for information."),
]


def build_pairs() -> list[dict]:
    pairs: list[dict] = []

    def add(instruction: str, response: str) -> None:
        pairs.append({"instruction": instruction.strip(), "response": response.strip()})

    for q in GREETINGS:
        for r in GREETING_REPLIES:
            add(q, r)
    for q in FAREWELLS:
        for r in FAREWELL_REPLIES:
            add(q, r)
    for q in IDENTITY_Q:
        for r in IDENTITY_R:
            add(q, r)
    for q in CAPABILITY_Q:
        for r in CAPABILITY_R:
            add(q, r)
    for q in THANKS:
        for r in THANKS_R:
            add(q, r)
    for q in HOW_ARE_YOU_Q:
        for r in HOW_ARE_YOU_R:
            add(q, r)
    for q in MAKER_Q:
        for r in MAKER_R:
            add(q, r)

    for country, city in CAPITALS:
        add(f"what is the capital of {country}?", f"{city}.")
        add(f"capital of {country}?", f"{city}.")
    for thing, color in COLORS:
        add(f"what color is {thing}?", f"{color.capitalize()}.")
    for animal, sound in ANIMALS:
        add(f"what sound does {animal} make?", f"It says {sound}.")
    for day in DAYS:
        add(f"is {day} a day of the week?", "Yes.")
    for month in MONTHS:
        add(f"is {month} a month?", "Yes.")
    for a in range(0, 13):
        for b in range(0, 13):
            add(f"what is {a} plus {b}?", f"{a + b}.")
    for phrase in PHRASES:
        add(f"repeat after me: {phrase}", phrase)
        add(f"say: {phrase}", phrase)
    for word in SPELL:
        add(f"spell {word}", " ".join(word))
    for n in (3, 5, 10):
        add(f"count to {n}", ", ".join(str(i) for i in range(1, n + 1)) + ".")
    for joke in JOKES:
        add("tell me a joke", joke)
    for term, definition in DEFINE:
        add(f"what is {term}?", definition)
    for q, a in YES_NO:
        add(q, a)

    for country, city in MORE_CAPITALS:
        add(f"what is the capital of {country}?", f"{city}.")
        add(f"capital of {country}?", f"{city}.")
    for q, a in MORE_FACTS:
        add(q, a)
    for word in MORE_SPELL:
        add(f"spell {word}", " ".join(word))
    for term, definition in MORE_DEFINE:
        add(f"what is {term}?", definition)
    for a in range(13, 21):
        for b in range(0, 21):
            add(f"what is {a} plus {b}?", f"{a + b}.")
    for a in range(0, 21):
        for b in range(0, a + 1):
            add(f"what is {a} minus {b}?", f"{a - b}.")
    for a in range(1, 11):
        for b in range(1, 11):
            add(f"what is {a} times {b}?", f"{a * b}.")

    add("what is your favorite color?", "I like pistachio green.")
    add("what is 2 times 3?", "6.")
    add("what is 10 minus 4?", "6.")
    add("what is today's weather?", "I can't check live weather. I'm a small offline model.")
    add("what time is it?", "I can't read the clock. I'm a small offline model.")
    add("are you a human?", "No, I'm a language model.")
    add("are you alive?", "No, I'm a model running on a computer.")
    add("do you have feelings?", "No, I don't have feelings.")
    add("can you see me?", "No, I can only read text.")
    add("say something nice", "You're doing great.")
    add("good job", "Thank you!")
    add("help", "Ask me a short question and I'll try to answer.")
    add("hello, how are you?", "Hello! I'm good. How can I help?")
    add("what should I do today?", "Try one small useful thing, then take a break.")
    add("give me a tip", "Keep your questions short and specific.")
    add("are you smart?", "I'm small and limited, but I try.")
    add("what language do you speak?", "I speak English.")
    add("what is one plus one?", "2.")
    add("what is the first day of the week?", "Monday.")
    add("name a fruit", "Apple.")
    add("name a color", "Green.")
    add("name an animal", "Dog.")

    return pairs


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--tokenizer", required=True)
    parser.add_argument("--output-dir", default="data/sft_v4")
    parser.add_argument("--input-jsonl", default=None)
    parser.add_argument("--seed", type=int, default=20261205)
    parser.add_argument("--validation-fraction", type=float, default=0.05)
    parser.add_argument("--shard-size", type=int, default=1_000_000)
    args = parser.parse_args()

    if args.input_jsonl:
        pairs = [
            json.loads(line)
            for line in Path(args.input_jsonl).read_text().splitlines()
            if line.strip()
        ]
    else:
        pairs = build_pairs()

    rng = random.Random(args.seed)
    rng.shuffle(pairs)
    split = max(1, int(len(pairs) * (1.0 - args.validation_fraction)))
    train_pairs = pairs[:split]
    val_pairs = pairs[split:] or pairs[:1]

    tokenizer = load_tokenizer(args.tokenizer)
    out = Path(args.output_dir)

    train_texts = [TEMPLATE.format(**pair) for pair in train_pairs]
    val_texts = [TEMPLATE.format(**pair) for pair in val_pairs]

    train_manifest = prepare_token_shards(
        train_texts, tokenizer, out / "train", shard_size=args.shard_size
    )
    val_manifest = prepare_token_shards(
        val_texts, tokenizer, out / "validation", shard_size=args.shard_size
    )

    eval_prompts = [
        "hi",
        "hello jeff",
        "who are you?",
        "what can you do?",
        "what is the capital of Japan?",
        "what is 7 plus 5?",
        "spell dog",
        "count to 5",
        "repeat after me: keep it simple",
        "what color is the sky?",
        "are you a human?",
        "thanks",
        "goodbye",
        "what is a token?",
        "tell me a joke",
    ]
    (out / "eval_prompts.jsonl").write_text(
        "\n".join(json.dumps({"instruction": p}) for p in eval_prompts) + "\n"
    )
    (out / "train_pairs.jsonl").write_text(
        "\n".join(json.dumps(pair) for pair in train_pairs) + "\n"
    )
    (out / "val_pairs.jsonl").write_text(
        "\n".join(json.dumps(pair) for pair in val_pairs) + "\n"
    )

    print(f"pairs: {len(pairs)} (train {len(train_pairs)}, val {len(val_pairs)})")
    print(f"train tokens: {train_manifest['total_tokens']:,}")
    print(f"val tokens:   {val_manifest['total_tokens']:,}")
    print(f"output: {out}")


if __name__ == "__main__":
    main()