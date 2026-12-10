---
name: challenge-type-la-tahriqha
description: Signature Food World mechanic — three dishes, eight ingredient cards each, pick three to five and one wrong card burns the dish.
---

# ChallengeType: لا تحرقها (la-tahriqha)

Food's exclusive Signature (roadmap §16.10, approved 2026-09-16). This profile
restates the runtime contract so authoring resolves against it. The runtime
policy is the authority: `backend/src/modules/world-content/domain/la-tahriqha-content.policy.ts`.

> **Engine status (2026-12-10):** the Content Engine does **not** generate this
> mechanic yet — `la-tahriqha` has no entry in `MECHANIC_ANSWER_MODES`
> (`backend/src/modules/content-engine/domain/generation-specification.ts`), so
> a job is refused with `MECHANIC_NOT_GENERATABLE`. Dishes are authored in the
> Admin form until the engine learns it. See
> `docs/content/scopes/food/ENGINE_WIRING.md`.

## Experience Goal
A team names a dish's recipe under pressure: every extra ingredient is worth a
point, and the fifth is worth the most — and is the one most likely to burn it.

## Social Dynamic
One قائد الطبق per team per dish (server round-robin over the team's whole
roster, or the lobby captain when set) commits the team's set; the team argues
over which cards are safe.

## Player Emotion
Greed against caution: stop at three safe cards, or reach for the perfect dish.

## Interaction Pattern
Three dishes run at once. Each dish shows its name and eight ingredient cards.
Each team selects three to five cards and locks.

## Thinking Pattern
Recall of what truly goes into a familiar dish, and doubt about the plausible
cards that do not.

## Success Pattern
Three correct pays 3, four pays 4, exactly five correct pays 7 (Perfect Dish).

## Failure Pattern
One wrong card burns the dish: zero, with no partial credit. Fewer than three
cards at the deadline scores zero.

## Input Contract
`inputType: phone-choice`. A lock carries three to five ingredient `localId`s.
At the dish deadline (baseline 30 seconds, `LA_TAHRIQHA_DEFAULT_DISH_SECONDS`)
three to five selected cards auto-lock as they are.

## Resolution Contract
`scoreLaTahriqhaDish` grades each dish. Internal totals across the three dishes
decide the challenge winner through the canonical `challenge-win` path; ties are
allowed. The dish reveal is mandatory and shows the truth only after resolution.

## Content Structure
`itemStructure: discrete_triple` — one ContentItem is one dish, three per launch.

- `answerPayload`: `mode: la_tahriqha`.
- `mechanicPayload`: `variant: 'la-tahriqha'`, `dishName` (Arabic, required),
  optional `dishNote`, `ingredients` (exactly 8: `localId` unique and stable,
  Arabic `label`, explicit boolean `correct`; exactly 5 `true` and 3 `false`),
  optional `timerSeconds` (whole number, at least 5).
- Media: optional dish image through the canonical media architecture.

## Allowed Content Patterns
None registered yet. Families for this mechanic are designed per Scope by the
Families role and land in each Food Scope's `KNOWLEDGE.md` family block.

## Content Safety Rules
- The five correct ingredients are the ones people commonly know the dish by
  (owner, 2026-12-10: «برقر: خس، خيار، طماطم», not an exact recipe; sources
  are optional). A regional variant that disputes one of them is named in
  `dishNote` or the dish is not used.
- Distractors must be plausible for the dish and clearly not part of it.
- A dish is generated only from a record the owner approved
  (`status: "approved"` in `content-sources/food/<scope>/dishes.json`); his
  review of the dish list is the approval. See the Food `WORLD.md` ingredient
  rule.
- No ingredient label may leak the dish name, and the dish name may not leak an
  ingredient's correctness.

## Media Compatibility
Optional `image` of the finished dish. The picture must not show a distractor as
present or reveal which cards are correct.

## Scope Compatibility
Food World only (`boundWorld: food`). Never on another World's board.

## Validation Rules
Runtime policy codes (`validateLaTahriqhaPayload`, shared by Admin authoring and
the launcher): `LA_TAHRIQHA_PAYLOAD_REQUIRED`, `LA_TAHRIQHA_DISH_NAME_REQUIRED`,
`LA_TAHRIQHA_INGREDIENT_COUNT_INVALID`, `LA_TAHRIQHA_INGREDIENT_IDS_INVALID`,
`LA_TAHRIQHA_INGREDIENT_LABEL_REQUIRED`,
`LA_TAHRIQHA_INGREDIENT_CORRECTNESS_REQUIRED`,
`LA_TAHRIQHA_CORRECT_COUNT_INVALID`, `LA_TAHRIQHA_DISTRACTOR_COUNT_INVALID`,
`LA_TAHRIQHA_TIMER_INVALID`. Duplicate dishes are caught by the engine's
identity policy on the set of correct and distractor ingredients.

## Anti-patterns
- Distractors no one would ever pick (the choice stops being a choice).
- Correct ingredients that are disputed between regions or households.
- Garnish-level ingredients standing in for the recipe.
