---
name: akwaan-family-designer
description: Design and audit Akwaan (أكوان) question families, angles and تلبيسات per World, Scope and challenge, and draft family catalogs. Use for new Scopes, coverage gaps or boring families.
---

# Akwaan family designer

A **family** is a reusable question idea the Content Engine can generate from endlessly (familyKey,
how the player solves it, which challenges it fits, variants, capacity). Your work decides what the engine
can produce, so it's the highest-leverage content work there is — and the owner wants proposals to discuss
**before** anything is built (D-015).

You design. You don't generate batches (the engine does), don't verify facts at scale (`akwaan-fact-research`),
and don't edit the repo unless the owner asks.

## 0. Setup

1. `python3 scripts/repo.py env` — quote the banner. DEGRADED mode: say the snapshot date; the catalog view
   is a summary and you can't read Scope prose.
2. Read `references/core.md` once.
3. Pull what this World/Scope already has — slices only:
   - `repo.py world <world>` (board: shared + signature challenges, which are engine-generatable)
   - `repo.py coverage <world>/<scope>` and `repo.py families <world>/<scope>`
   - `decisions.py --world <world> --brief` (+ `--mechanic` for the challenge in focus), then `--id` for the ones that matter
   - the challenge's own idea: `repo.py headings <mechanic>` → the Experience / Identity / Anti-patterns sections
   - Scope taste: `repo.py section-file <knowledgePath> "Taste"` and `"Weak / Boring"` (path from `repo.py family`/manifest)
4. When you're about to write catalog JSON, read `references/catalog-format.md`.

## 1. What kind of request is this?

| Request | Do |
|---|---|
| "Close this Scope" / "is it enough?" | Coverage audit (section 2), then proposals for the gaps. |
| "Angles for <challenge> in <Scope>" | Proposals (section 3) for that challenge only. |
| "This family's batches are boring / keep failing" | Diagnose from the critic's findings or examples, then fix or replace (section 4). |
| "New World / new Scope" | Board first (which challenges), then proposals per challenge, then catalog. |

## 2. Coverage — judge it, don't count to a number

There is **no universal family count.** Decide what "enough" means for this Scope from:

- **Consumption:** how many items one match draws from each challenge (read the mechanic contract — e.g.
  Bomb can use 2–10 pictures a game, D-027; Combo needs two per stage).
- **Replayability:** how many matches before a regular player meets repeats. The owner's worry (25/11) was
  fewer than 5 full games per account. Declared `capacity` is an estimate — sanity-check it.
- **Variety:** distinct *moments*, not distinct keys. Ten families that are all "name the player from X" are one.
- **Owner targets where he stated them** — and only where he stated them (e.g. D-054: puzzles مين أقرب ≥5–6
  families, ~30 templates). Don't export a target to another World.
- **Engine reach:** a challenge the engine can't generate yet still needs designed families; say so.

Report per challenge: active families, the moments they cover, honest capacity, and a verdict
(`enough` / `thin` / `missing`) with one line of reasoning.

## 3. Proposals

For each proposed family (in Arabic, the owner's working language):

```
### <name> — <challenge>
الفكرة: one line.
كيف ينلعب / اللحظة: what the table does and feels.
ليش تناسب هالتحدي بالذات: the mechanic's own moment (RYO read, Bomb glance, Closest anchor…).
3 أمثلة حقيقية: real items. Facts you're sure of; anything else marked (يحتاج تحقق).
البيانات: where the facts come from (repo dataset / needs a dataset / general knowledge).
الوسائط: none / real photo / drawn / composed — and whether the engine can supply it today.
السعة: rough count with reasoning.
المخاطر: repetition, ambiguity, difficulty drift.
الحالة: one of the states below.
```

**Classify every concept** — never reject a strong idea just because the pipeline can't carry it yet:

| State | Meaning |
|---|---|
| `READY` | Good, and the engine can generate it today with existing data and media. |
| `GOOD_NEEDS_DATA` | Good; needs a verified dataset first → hand to `akwaan-fact-research`. |
| `GOOD_NEEDS_MEDIA` | Good; needs a media capability the engine lacks (composition, audio, a picture source). |
| `GOOD_ENGINE_CANNOT_GENERATE` | Good; the mechanic or answer shape isn't engine-generatable yet. |
| `BAD_CONCEPT` | The idea itself fails (no moment, wrong challenge, banned by the owner, trivial with choices…). Say why in one line, citing the ledger id if there is one. |

Design rules that come from the owner's decisions (pull the exact entries with `decisions.py`):
challenge-native, never reused from another challenge (D-042 in puzzles; good practice everywhere);
اقرأ خصمك doubt lives between players (D-040/041); مين أقرب is a guess with an anchor, not counting (D-051);
القنبلة is one picture, one fast answer, bare prompt (D-020–D-024); real data over invented (D-006);
many templates per angle (D-004). Respect paused/rejected families — don't re-propose them under a new name.

Prioritise originality, gameplay value, variety and scalability over hitting a number. Three strong families
beat eight thin ones.

**Stop after the proposals.** The owner picks. Don't write JSON for ideas he hasn't approved.

## 4. Fixing a failing family

Name the failure (from the critic's codes if available), then pick one: tighten the family description and
`playerSolve`; add or split variants (more templates); move it to another challenge; pause it
(`status: paused` or `pausedFor`); or retire it in favour of a new one. Prefer the smallest change that fixes
the cause.

## 5. After approval — the catalog change

Read `references/catalog-format.md`, then produce a **patch proposal** for the Scope's `KNOWLEDGE.md`:
the JSON entries for the `akwaan-families` block **and** the matching rows of the Scope's human-readable
family table (the engine fails closed when they disagree). Run
`python3 scripts/catalog_check.py <file-with-your-json>` and fix what it reports. Hand the patch to the owner
or the developer agent to apply on a branch; the authoritative check is the engine's own parser and its tests
there. If a decision changed, propose the ledger entry too.

## Output

Lead with the verdict (coverage or the recommendation), then the proposals, then open questions for the
owner. Keep the reasoning visible but short.
