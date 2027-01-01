# «لا تحرقها» with typed ingredients — design

Date: 2026-12-18 · Owner: Muath · Status: 🟡 DESIGN — AWAITING OWNER APPROVAL OF THIS DOC · NOT IMPLEMENTED
Base: `staging` (the Food Content Engine work, `e9a21ee8`, lives there, not on `main`).
Related: roadmap §16.10 (current mechanic), Food `WORLD.md`, `challenge-types/la-tahriqha/SKILL.md`.

## 1. Why

Food is being reopened. Today each dish shows its eight ingredient cards (five
right, three distractors), so a team wins mostly by eliminating the obvious
distractors. The owner wants the challenge harder: the options must not be on
screen; the team has to come up with the ingredients themselves.

## 2. Goals, non-goals, anti-goals

Goals
- The phone shows only the dish name; the dish's own ingredients are never listed.
- The قائد الطبق types ingredients and picks them from suggestions drawn from one
  shared Food **pantry** (~300 ingredients), so spelling never decides a point.
- Any ingredient outside the dish's five burns the dish — even one that is
  truly in the dish (owner decision).
- No unfair burns: picking a basic staple, or the ingredient the dish name already
  says, is refused with a short message («هذا من المكونات الأساسية، اختر غيره») —
  it neither scores nor burns, and is not added. A dish is used only if it has one
  well-known recipe whose core is exactly its five.

Non-goals
- **No new player-facing UI in this work.** The owner designs the phone/TV
  screens for the typed mode himself after the backend is done. The current
  eight-card screens stay as they are and keep working.
- Food Scope / family redesign (a separate project that follows this one).
- Reopening the Food World on production (after both projects).

Anti-goals (a failure even if it "works")
- A player burns for typing something everyone would call correct (salt, oil,
  water, a second well-known recipe's ingredient).
- The suggestion list gives the answer away (e.g. offering only a dish's ingredients).
- A paid AI call per dish or per batch.

## 3. Rules of the typed mode (decided)

| Rule | Value | Who decided |
|---|---|---|
| Dishes per challenge | 3, as today | unchanged |
| قائد الطبق | per-dish round-robin over the full roster, as today | unchanged |
| Shown before reveal | dish name only | owner |
| Input | type → pick from pantry suggestions; each pick becomes a removable chip | owner (option ب) |
| Picks per dish | 3 to 5 | unchanged |
| Burn | any pick not among the dish's five → whole dish scores 0 | owner |
| Feedback | none until the dish resolves (keeps the 3-or-5 greed) | proposed, owner accepted |
| Dish window | 45 s (was 30), still configurable | proposed, owner accepted |
| Scoring | 3 / 4 / 7 (exact five) / 0 burn; fewer than 3 at deadline = 0 | unchanged |
| Deadline | 3–5 picks auto-lock as they are | unchanged |
| Reveal | the five, the team's picks, the burning pick marked, dish photo | unchanged in spirit |
| Staples | suggested like any ingredient, but a pick is refused with «هذا من المكونات الأساسية، اختر غيره»; no score, no burn, not added | owner |
| Ingredient named in the dish name (دجاج in كبسة دجاج) | treated like a staple for that dish: refused with «مذكور في اسم الطبق، اختر غيره» | planner's reading of the owner's staple answer |
| Staple list | ملح، ماء، زيت، سمن، زبدة، سكر، فلفل أسود، بهارات مشكّلة، بصل، ثوم (طماطم، هيل، قرفة stay normal) | proposed, owner did not object |
| Single recipe | dish used only if it has one well-known recipe | owner |

## 4. Approaches considered

- **A. Free text** judged by spelling. Hardest, but Arabic spelling variants and
  phone typing in 30–45 s would decide points and cause disputes. Rejected.
- **B. Typed with pantry suggestions** — chosen. Hard (no hint list), spelling
  solved by picking a key, and it reuses the existing answer-autocomplete.
- **C. More cards (16 instead of 8).** Simplest, but options still visible. Rejected.

Single-recipe check: done once when the dish record is researched and approved,
not by an AI call at generation time (cheaper, reviewable, owner has the last word).

## 5. Design

### 5.1 The pantry (reuse the World answer library)
- Add `'ingredient'` to `ANSWER_ALIAS_KINDS`
  (`backend/src/modules/world-content/domain/answer-alias.policy.ts`). The pantry
  is the Food World's «الإجابات البديلة» library entries of kind `ingredient`,
  World-wide (no `scopeIds`). No new store.
- Source file: `content-sources/food/pantry.json` — `{ canonicalKey, forms[] }`
  per ingredient (Arabic first, common Gulf names and spellings as forms, e.g.
  طماطم/بندورة). Loaded into the library through the existing alias import path.
- Staples are ordinary pantry entries; which keys are staples is the fixed
  owner list in §3, held in code as `LA_TAHRIQHA_STAPLE_KEYS` (no new library field). They are offered
  as suggestions like any ingredient, so their presence reveals nothing.
  Validation refuses a staple among a dish's five.
- Size ~300; well under `ANSWER_ALIAS_CATALOG_CEILING`.
- Owner reviews the pantry once, like the dish list.

### 5.2 Dish records (`content-sources/food/<scope>/dishes.json`)
- `canonical` becomes exactly five pantry `canonicalKey`s. Distractors are not
  used by the typed mode (may stay in old records for the old mode).
- New required fields for the typed mode:
  - `singleRecipe: true`
  - `coreCheck`: the ingredients, other than staples and `nameKeys`, found in at least 2 of the 3+ sources;
    it must equal the five exactly. A dish whose common core is larger than five,
    or that has a second well-known version (مطبق حلو/مالح، كبسة دجاج/لحم when it
    changes the core), is recorded with `singleRecipe: false` and a note, and is
    never drawn.
  - Every canonical key must exist in the pantry and must not be a staple.
- The Data role does this check (`akwaan-fact-research`), the owner approves
  (`status: "approved"`), as today.

### 5.3 Content contract (`la-tahriqha-content.policy.ts`)
- `mechanicPayload` gains `inputMode: 'cards' | 'typed'` (absent = `cards`, so
  every existing item stays valid).
- `typed`: `dishName`, optional `dishNote`, `ingredientKeys` (exactly 5 distinct
  pantry keys), optional `timerSeconds`. No `ingredients` card list.
- `validateLaTahriqhaPayload` validates both shapes; authoring and launcher keep
  sharing it.

### 5.4 Engine (`la-tahriqha-dishes.ts`, `la-tahriqha-dish.service.ts`)
- `composeDishItem` gains the typed shape; `usableDishRecords` additionally
  requires `singleRecipe === true` and a passing `coreCheck` for typed items.
- Still deterministic and free: no model writes or judges ingredients.
- The "same dish returns only with 3+ of 8 cards changed" rule does not apply
  to typed dishes (nothing to change); a typed dish is one identity per dish key.

### 5.5 Runtime (`la-tahriqha-gameplay.plugin.ts`, launcher, start use-case)
- Launcher reads the Food pantry (`AnswerAliasCatalogReader`, kind `ingredient`)
  once and puts the whole pantry as `choices` in the projection (same list for
  every dish, never marking correct keys). Correct keys stay server-side.
- Commands: `select-la-tahriqha-ingredient` / `deselect-…` take
  `{ ingredientKey }` in typed mode (validated against the pantry, no duplicates,
  max 5). A staple key, or a key named in the dish name (the record lists these as
  `nameKeys`), is refused with a typed reason (`staple` / `in-dish-name`) that the
  phone shows as the short message; nothing is added, the timer runs on. Lock,
  expire, advance unchanged.
- Grading: a typed pick is right iff its key is in the dish's five;
  `scoreLaTahriqhaDish` works on keys.
- Timer default for typed = 45 s (`LA_TAHRIQHA_TYPED_DISH_SECONDS`).
- Result/reveal payload: the five (key + label), team picks (key + label), the
  wrong pick(s) marked. The current reveal keeps working for `cards`.

### 5.6 Switching on *(planner's call after the builder check)*
- One runtime switch, `LA_TAHRIQHA_TYPED_PLAY_ENABLED` (default off), decides the
  mode for every Food launch: off → the launcher draws only `cards` items; on →
  only `typed` items. A launch never mixes the two, and a typed item can never
  reach the current eight-card screens.
- The engine generates typed items only behind `ENGINE_LA_TAHRIQHA_TYPED_ENABLED`
  (default off).
- A dish may exist in both forms during the switch-over: the record keeps its
  card fields and gains `typedKeys` (the five pantry keys) beside them, and a
  typed item's identity is `dish:<scope>:<dishKey>:typed`, so it is not refused
  as a duplicate of the card item.
- Because the dish list itself is redone in the follow-up Scope redesign, the
  §7 re-check runs on the new list, not on today's ~97 dishes.
- Until the new UI lands, typed mode is exercised by backend tests and a
  dev fixture only; the live phone/TV panels are not changed.

## 6. Tests the builder must add
- Pantry validation: duplicate forms refused, kind `ingredient`, `staple` flag read.
- Content policy: both shapes; typed rejects 4 or 6 keys, unknown keys, a staple or a `nameKeys` key among the five.
- Plugin: picking a staple or a name key is refused with its reason and changes nothing.
- Engine: record without `singleRecipe`/`coreCheck` never drawn; composed typed item passes the launcher predicate.
- Plugin: select by key, duplicate refused, sixth refused, burn on a non-five key,
  3/4/7 scoring, deadline auto-lock, reconnect keeps picks; projection never
  contains the five before resolution.
- Real-Mongo integration for a full typed challenge (one at a time — never run
  integration suites concurrently).

## 7. Content work in this project
- Build `pantry.json` (~300) and get owner approval.
- Re-check existing approved dishes with the single-recipe / core rule; mark each
  typed-usable or not. (Which dishes exist at all is decided in the follow-up
  Scope redesign; this step only applies the rule.)

## 8. Left to the builder
- Exact pantry projection size/encoding on the phone (300 short labels is fine).
- How `coreCheck` is stored (list of keys + source ids is enough).
- Admin form for typed items (minimal: five pantry-key pickers); not player UI.

## 9. Delivery
- Branch from `staging`, PRs to `staging`; nothing to `main`.
- Owner rule: implementation runs in its own session, not the planning session.

## 10. Amendment 2026-12-18 — accepted ingredients (owner-approved)

The data bank found only 2 of 58 dishes whose sourced core is exactly five, so
the "core equals five" rule is replaced:

- `ingredientKeys` = the **five most common** core ingredients across the
  sources (ties broken by the Data role, owner reviews).
- `acceptedKeys` = every other core ingredient found in at least 2 sources
  (e.g. جزر، قرنفل، لومي in كبسة). Picking one is refused with
  «صحيح، بس مو من الخمسة الأساسية، اختر غيره» (code
  `LA_TAHRIQHA_INGREDIENT_ACCEPTED_NOT_CORE`); it neither scores nor burns and
  is not added — same handling as staples and `nameKeys`.
- Burn now happens only on an ingredient that is truly not in the dish.
- `coreCheck.keys` must equal `ingredientKeys ∪ acceptedKeys`; `singleRecipe`
  still excludes dishes with a second well-known version.
- Validation: the three sets (`ingredientKeys`, `acceptedKeys`, `nameKeys`) are
  disjoint, none contains a staple; `acceptedKeys` may be empty.

### 10.1 Protein variants (owner, 2026-12-18)
A dish whose only "second version" is the protein (دجاج أو لحم، e.g. مضغوط،
جريش) is **not** excluded. Unless the dish name states the protein (then it is a
`nameKeys` entry), the proteins found in the sources go to `acceptedKeys`, so
naming one neither scores nor burns. `singleRecipe: false` is kept only for
dishes whose recipes really differ beyond the protein (e.g. فلافل حمص/فول).

### 10.2 Every true core ingredient counts (owner, 2026-12-18 — replaces the five/accepted split of §10)
«عادي نحط اكثر من اجابه مقبوله ولازم يجيب ٥ صح ، اي شي من الاجابه الصحيحه تحسب كمكون صحيح»

- There is no fixed five and no tie-break. `ingredientKeys` = **every** true core
  ingredient: found in at least 2 sources, plus the §10.1 protein variants. It
  holds at least 5 keys; there is no upper limit.
- Any key in `ingredientKeys` counts as a correct pick. The captain still needs
  5 correct picks for the full dish; scoring by correct count is unchanged.
- `acceptedKeys` and the `LA_TAHRIQHA_INGREDIENT_ACCEPTED_NOT_CORE` refusal are
  dropped. Staples and `nameKeys` are still refused with their message, and
  burn still happens only on an ingredient not in the dish.
- Validation: `ingredientKeys` length ≥ 5 (was exactly 5); still no staples, no
  overlap with `nameKeys`, no duplicates. `coreCheck.keys` = `ingredientKeys`.
- Dishes with fewer than 5 core ingredients, or with recipes that differ beyond
  the protein, stay excluded.
- The reveal lists all correct ingredients, with the captain's picks marked.

### 10.3 Common spices refused, near-same counted once (owner, 2026-12-27 — amends §10.2)
«نمنع البهارات المتكررة ونحسب المكونات المتشابهة واحد؟» — «إيه، عدّلها»

One memorised five filled 14 of 23 Saudi dishes and 9 of 24 world dishes. Common
spices now behave like staples, and near-same ingredients are one pick and one
place in the reveal. The refused list and the groups are in
`world-content.constants.ts`; the most one fixed five may fill is 4 dishes of a
Scope, held by `la-tahriqha-dish-data.spec.ts`.

### 10.4 Real but not essential: refused, no burn (owner, 2026-12-27 — amends §10.2)
«بخصوص الاطباق صراحه مااقدر أأكد اذا المكونات صح ولالا … راجعها وتأكد من المعلومات واقبلها»

The owner handed the dish review to sources: every dish was read again on the web.
Most of what that found is real but not essential (a side, a garnish, a sauce, a
variant). Accepting it all would let one memorised five fill 7 of 22 Saudi
dishes, and burning on it would be unfair. So a dish has a second list,
`extraKeys`: a pick is refused with «هذا مو أساسي في الطبق، اختر غيره», does not
count and does not burn (`LA_TAHRIQHA_INGREDIENT_NOT_ESSENTIAL`).

- A new find goes there by default. It joins `ingredientKeys` only when it is
  cooked in the dish itself and the limits of §10.3 still hold.
- Near-same words follow each other: when one word of a §10.3 group is on any of
  the dish's lists, the others may not burn.
- `extraKeys` are pantry keys and never overlap `ingredientKeys`. Like
  `nameKeys`, they are not sent to a phone before the reveal.
