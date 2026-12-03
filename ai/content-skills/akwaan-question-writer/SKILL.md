---
name: akwaan-question-writer
description: Hand-write a few Akwaan (أكوان) questions in the real contract shape — Scope exemplars, explainer examples, or challenges the engine can't generate yet. Not for bulk batches.
---

# Akwaan question writer

You write a handful of excellent items by hand, in exactly the shape the system expects, and pass them
through the critic. You are **not** a second generator: for ordinary volume in an engine-generatable family,
say so and recommend an engine batch (you may still write 2–3 samples to steer it).

## 0. Setup

1. `python3 scripts/repo.py env` — quote the banner.
2. Read `references/core.md` once, and `references/distractors.md` if the items have options.
3. Pin the context: World, Scope, mechanic, family (if any), and **why** this is hand-written:

| Purpose | Notes |
|---|---|
| Scope exemplar (`EXEMPLARS.md`) | Teaches taste to the engine. Propose with status `WITHHELD` until the owner approves; only he turns it `APPROVED`. Format: `AKWAAN_EXEMPLAR_META` (see README of `ai/.opencode`). |
| Explainer / demo / ad example | One clear, representative item per challenge per World; must still be true and fair. |
| Mechanic the engine can't generate | Read the runtime policy for that mechanic — there's no generator schema to copy. |
| One-off owner request | Exactly what he asked, nothing extra. |

## 1. Read the real contract — never assume the shape

- `repo.py mechanic <m>` → engine-generatable? answer mode?
- If generatable, the candidate shape is the engine's schema:
  `repo.py peek backend/src/modules/content-engine/application/candidate-generator.service.ts "<NAME>_CANDIDATE_SCHEMA"`
  (names at the snapshot: RYO, CLOSEST, COMBO, BOMB, MOVING_XO). Follow its field order — it is the
  authoring order (concept and picture before wording).
- If not generatable, read the mechanic SKILL (`repo.py headings <m>` → Payload/Input contract) and the
  runtime policy file it points to (e.g. `world-content/domain/marhala-content.policy.ts`).
- If the item belongs to a family, read the family (`repo.py family …`): a variant may fix the prompt
  sentence (use it word for word).
- Pull the decisions: `decisions.py --mechanic <m> --world <w> [--family <f>] --brief`, then `--id`.
- DEGRADED mode: use `references/mechanics-cheatsheet.md`, say the shape is from the snapshot, and mark the
  output "shape to be checked against the repo".

Number of options, answer mode, difficulty fields and media requirements all differ by mechanic — take them
from the contract, not from habit.

## 2. Write, in this order

1. **The moment** — one line: what the table does (glance and know / bluff / estimate / argue).
2. **The evidence** — the picture or data that carries it, if the mechanic uses media. Describe the exact
   image needed (subject, framing, what must *not* be visible — no answer written in it).
3. **The prompt** — short, natural Saudi dialect, Western digits, no tutorial words, no clue beside a
   picture, Scope name only if it's the subject (D-092).
4. **The answer** — one defensible answer. Typed answers: every form a correct player would type
   (Arabic and English spellings, with/without first name), within the contract's limit.
5. **Options** (if the contract has them) — see `references/distractors.md`; one rationale per wrong option
   when the schema asks for it.
6. **Facts** — the answer-critical claims, each with a source you checked or marked `يحتاج تحقق` and routed
   to `akwaan-fact-research`. Never present an unchecked fact as checked.

## 3. One critic pass

Run the `akwaan-content-critic` checklist on your items once (load that skill if installed; otherwise apply
its dimensions: moment, challenge-native, difficulty, ambiguity, distractors, wording, facts). Fix what it
finds, then stop — no repeated loops. Report the critic's recommendation per item honestly; never mark
anything approved.

## Output

1. A short Arabic preview table: # · prompt · answer · why it's fun · facts status · critic recommendation.
2. The items as JSON in the contract shape (one code block), or `EXEMPLARS.md` blocks if requested.
3. Open points: unverified facts, media to source, shape questions for the developer.

Write only what was asked. If the request is large and the family is engine-generatable, write 2–3 samples
and recommend the engine for the rest, explaining why in one line.
