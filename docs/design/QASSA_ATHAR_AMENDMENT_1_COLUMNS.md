# «قصّ الأثر» — Amendment 1: columns come from the dataset

Date: 2026-12-11. Status: **approved by Muath in chat** (the decisions in §1).
Read this before building on `qassa-athar-clues.ts` / `qassa-athar-dataset.ts` any further.
Where `QASSA_ATHAR_CHALLENGE.md` says "five fixed columns" or "size band", this file wins.

> **2026-12-12 (D-138):** the animals are no longer a file in code. Each animal is one published
> Content Item in its Scope (`mechanicPayload` = `{variant: 'qassa-athar-animal', animalId, values}`),
> authored by the Content Engine and approved in review. The columns stay as below but are now the
> mechanic's contract in `backend/src/modules/live-game-sessions/domain/qassa-athar-columns.ts`: a column
> change is a release, not a data edit. Decision 1 below is superseded on that point only.

## Why

Drawing a full Savanna round showed a hole in the approved design. With the five fixed
columns (class, diet, habitat, size band, legs) an elephant, a giraffe, a rhinoceros and a
hippopotamus are all «mammal / herbivore / savanna / huge / 4». Guessing the elephant while
the giraffe is hidden earns **five ✓ and is still wrong**. After that point the table has
no clue left and the round becomes a coin flip, and the legend («✓ matches the hidden
animal») is false. The current code already knows about it, but treats it as a reviewer
report (`qassaAtharLookalikes`, "not an error"). That is no longer enough.

## 1. Decisions

1. **Columns are data, not code.** The dataset declares its columns; the server, the TV
   table and the phone all read them from it. Adding or removing a column is a dataset edit
   plus a new `version` — no code change.
2. **Fixed inside a match.** The column set is frozen when the match starts (keep the dataset
   `version` in the round/match state) and is identical in every round and every Scope —
   the guess list is the whole World, so the table cannot differ per Scope. Never vary
   columns per round or mid-round: the table would jump on the TV and players would have
   to relearn it.
3. **Lookalikes are an error.** No two animals may share the same value in every column.
   This is the rule that keeps "all ✓ = found it" true. The validator refuses the list and
   names the pair and the fix: add a column, use finer values, or leave one animal out.
   (Reviewer-facing near-lookalike report stays as an advisory, see §4.)
4. **Starting column set:** `class`, `diet`, `habitat`, `weightKg` (numeric, ↑↓), `legs`
   (numeric, ↑↓). The `sizeBand` column and its four bands are **retired** in favour of a
   numeric weight. Weight alone separates what bands cannot (giraffe vs elephant vs rhino vs
   hippo). Five columns are still enough; the fingerprint check, not guesswork, tells us
   when a sixth is needed.
5. **Cap: at most 7 columns** (TV legibility at 1600 px, length of the phone summary).
   The lower bound of 3 is only a sanity floor and can move.
6. **Hidden animal comes only from the Scopes chosen for the match** (Muath, 2026-12-11).
   The match's chosen Scopes (four, from the scope-selection screen) define the hidden pool;
   guesses are still taken from the whole World list, so a team can guess an animal outside
   the chosen Scopes (it just can never be the answer). Every animal therefore carries
   exactly one `scopeId` (the six Scopes: savanna, jungle, marine, birds, desert, venomous —
   ids tentative, see `docs/content/scopes/animals/WORLD_PLAN.md`), and the launcher draws
   each round's hidden animal from the union of the chosen Scopes, never the same animal
   twice in a match. Never send the pool or the hidden animal to a client before reveal.

## 2. Schema

```ts
type QassaAtharColumnKind = 'categorical' | 'ordinal' | 'numeric';

interface QassaAtharColumnDef {
  key: string;                 // 'class' | 'diet' | 'habitat' | 'weightKg' | 'legs' | ...
  labelAr: string;             // table header
  kind: QassaAtharColumnKind;  // categorical: match/mismatch. ordinal & numeric: match/higher/lower
  vocabulary?: { id: string; labelAr: string }[]; // categorical, ordinal (list order = rank)
  unit?: 'kg' | 'count';       // numeric display; see below
}

interface QassaAtharAnimal {
  id: string;
  nameAr: string;
  scopeId: string;             // exactly one Scope per animal (decision 6)
  values: Record<string, string | number>; // one value per column key
}

interface QassaAtharDataset {
  version: number;
  columns: QassaAtharColumnDef[];
  animals: QassaAtharAnimal[];
}
```

- Feedback is generic by `kind`: categorical → `match | mismatch`; ordinal → rank by
  vocabulary index; numeric → the number itself. `higher` still describes the **hidden**
  animal relative to the guess (the table's ↑). An arrow is a miss that carries a direction.
- `QassaAtharCell.column` becomes the column key (`string`), not a union type.
- Numeric display: show the guessed animal's own value with a unit that scales
  (`kg` → «جرام» under 1, «كجم», «طن» from 1000). Bound chips on the phone read
  «أثقل من الحصان» / «أخف من الفيل», as the existing `above`/`below` clues already do.
- A numeric column is `match` only on an exactly equal number. Each animal's weight is one
  pinned reference value (typical adult, one source, rounded). No tolerance band for now.

## 3. What changes in the code already written

Your Step 1 file is the only place that names columns, so this is contained:

- `qassa-athar-clues.ts`
  - remove `QASSA_ATHAR_COLUMNS`, `QASSA_ATHAR_ORDERED_COLUMNS`, the `QassaAtharColumn` union;
  - `QassaAtharAnimal` typed fields → `values` map; `QassaAtharDataset` → `columns` + `animals`;
  - `vocabularyOf` / `rankOf` / `labelOf` driven by the column def;
  - `computeQassaAtharFeedback` and `summarizeQassaAtharClues` iterate `dataset.columns`;
  - `validateQassaAtharDataset`: unique column keys, 3–7 columns, vocabularies valid
    (ordinal needs ≥ 2 values), numeric values finite and ≥ 0, every animal has a value of
    the right type for every column, every animal has a `scopeId` from the known Scope list,
    and **lookalikes returned as problems**, not a report.
- `qassa-athar-dataset.ts`: replace the four vocabularies and `sizeBands` with a `columns`
  array (class / diet / habitat vocabularies stay exactly as approved; add `weightKg`,
  `legs`). Bump `version`. The animal list stays empty (still waiting on owner-approved,
  sourced data — see §6).
- `qassa-athar-clues.spec.ts`: update the fixture, and add cases —
  a sixth column added in the fixture works with no code change; a lookalike pair is
  rejected with both names in the message; weight arrows (hidden heavier → ↑); the tightest
  bound chip on a numeric column; mismatched value type is rejected.
- The plugin, use case and launcher reportedly do not name columns; check that nothing
  reads `sizeBand` or the vocabulary arrays directly, and freeze `dataset.version` in round
  state (decision 2).
- Rounds, guess limit and points (3 rounds, 8 guesses, 1–3 → 3, 4–6 → 2, 7–8 → 1) are
  **unchanged**.

## 4. Reviewer advisory (not an error)

Keep a report next to the validator for animals that agree on every categorical column
and whose ordered values are very close (start at 5%, tune after review). They are
distinguishable by arrows, but a table cannot practically separate them.

## 5. Still open — do not build yet

- Whether the three rounds should spread across different chosen Scopes (default until
  told otherwise: plain random draw from the union).
- Whether numeric columns should show ✓ within a tolerance instead of only on equality.
- Whether more informative columns call for re-tuning the 8-guess limit — decide after a
  real playtest, not in code.

## 6. Data rules (unchanged, repeated because the weight column raises the stakes)

D-006 no invented facts; D-005 pin time-unstable facts. Every weight, leg count and
category in the real list comes from a verified source before it is added; specs keep using
a fixture. The mock-up's animal values are illustrative only.

The mock-up (Design canvas «قصّ الأثر — موك أب») shows the weight column as of 2026-12-11;
its source is `QASSA_ATHAR_MOCKUP_SOURCE.md` (that file still lists the old size column).
