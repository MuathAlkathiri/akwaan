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

## Typed variant (2026-12-18, behind switches, both off)

Everything above describes the cards mode, which stays the default: a payload
without `inputMode` is `cards`. The typed mode is a second way to play the same
dish. Spec: `docs/superpowers/specs/2026-12-18-la-tahriqha-typed-ingredients-design.md`
(§3, §5, §10.1, §10.2).

- **Shown before the reveal:** the dish name only. No cards, no hint list.
- **Input:** the قائد الطبق types and picks from the Food pantry suggestions
  (`content-sources/food/pantry.json`, ~300 ingredients, loaded into the Food
  answer library as kind `ingredient`). Each pick is a removable chip; three to
  five picks, window `LA_TAHRIQHA_TYPED_DISH_SECONDS = 45`.
- **What counts:** a dish's `ingredientKeys` are **every** true core ingredient
  (at least five, no upper limit; protein variants included unless the dish
  name states the protein). Any of them counts as correct. Scoring is unchanged:
  3 correct = 3, 4 = 4, 5 = 7 (full dish). **Any pick that is not one of the
  dish's ingredients burns the dish** (0). Feedback only at resolution.
- **Parent/sibling rule (Data):** the captain types the natural word. If the
  dish has جبن موزاريلا and he types «جبن», جبن is not one of its keys and the
  dish burns. So when a pantry parent, child or near sibling of a core key is
  something players would call correct for that dish, list it in `typedKeys`
  too (pizza with mozzarella → `جبن موزاريلا` and `جبن`). Staple parents (سكر،
  زيت، بصل…) need nothing: their pick is refused, not burned. The pantry's
  groups (general ← specific and siblings):
  - لحم ← لحم غنم، لحم بقر، لحم حاشي، لحم مفروم
  - سمك ← هامور، كنعد، سلمون، تونة، سردين، أنشوفة، زبيدي
  - جبن ← جبن موزاريلا، جبن شيدر، جبن بارميزان، جبن فيتا، جبن أبيض، جبن حلوم، جبن كريمي، جبن قشقوان، ماسكربوني، ريكوتا، صلصة جبن
  - خبز ← خبز محمص، توست، صامولي، رقاق، تميس، خبز فرنسي، تورتيلا، بقسماط
  - عجين ← جلاش، عجينة بف، عجينة كنافة
  - طماطم ← صلصة طماطم، كاتشب
  - كزبرة ← كزبرة ناشفة
  - فلفل رومي ← فلفل حار، فلفل مشوي، شطة، بابريكا
  - ليمون ← ليمون أسود، ليمون مخلل، ملح ليمون
  - حليب ← حليب مكثف، حليب مبخر، حليب بودرة، حليب جوز الهند
  - زبادي ← لبن، لبنة
  - كريمة ← كريمة مخفوقة، كريمة حامضة، قشطة
  - مكسرات ← لوز، فستق، جوز، بندق، كاجو، صنوبر، فول سوداني، بيكان
  - فاصوليا خضراء ← فاصوليا بيضاء، فاصوليا حمراء، فاصوليا سوداء، لوبيا
  - دقيق ← دقيق بر، دقيق ذرة، سميد
  - قمح ← جريش، برغل، فريكة
  - معكرونة ← شعيرية، لسان عصفور، نودلز
  - خل ← خل بلسمي
  - شاي ← شاي أخضر
  - شوكولاتة ← شوكولاتة بيضاء، كاكاو
  - تمر ← دبس
  - توت ← توت أزرق، توت بري
  - يانسون ← يانسون نجمي
  - بسكويت ← بسكويت ليدي فنقرز
  - مخلل ← ليمون مخلل، عنبة
  - فواكه مشكلة ← تفاح، موز، فراولة، أناناس، عنب، كيوي، مانجو
- **Staple rule:** the staples are offered like any ingredient, but a pick is
  refused — no score, no burn, not added — with
  «هذا من المكونات الأساسية، اختر غيره». The exact list
  (`LA_TAHRIQHA_STAPLE_KEYS`): ملح، ماء، زيت، سمن، زبدة، سكر، فلفل أسود،
  بهارات مشكلة، بصل، ثوم. طماطم، هيل and قرفة are ordinary ingredients. A
  staple is never one of a dish's `ingredientKeys`.
- **Name-key rule:** an ingredient named in the dish title (دجاج in «كبسة
  دجاج») is the dish's `nameKeys`; a pick of one is refused the same way with
  «مذكور في اسم الطبق، اختر غيره». `nameKeys` never overlap `ingredientKeys`.
- **Single-recipe rule (§10.2):** a typed dish needs one agreed recipe. Recipes
  that differ only in the protein still count as one (مضغوط، جريش); a dish whose
  recipes differ beyond the protein (فلافل حمص/فول، مطبق حلو/مالح), or with fewer
  than five core ingredients, is not used typed.
- **Dish record fields** (`content-sources/food/<scope>/dishes.json`, Data role,
  owner approves with `status: "approved"`): `singleRecipe: true`; `typedKeys` —
  every true core ingredient as pantry `canonicalKey`s, found in at least two
  sources, none a staple, none in `nameKeys`; `nameKeys`; `coreCheck:
  { keys, sourceIds }` with `keys` equal to `typedKeys` as a set and at least two
  `sourceIds` from the record's `sources`. Every key must exist in the pantry.
- **Payload:** `mechanicPayload.inputMode: 'typed'`, `ingredientKeys` (≥5,
  distinct, pantry keys, no staple), `nameKeys`. Policy codes include
  `LA_TAHRIQHA_TYPED_KEY_COUNT_INVALID`, `LA_TAHRIQHA_TYPED_KEYS_DUPLICATE`,
  `LA_TAHRIQHA_TYPED_STAPLE_KEY`, `LA_TAHRIQHA_TYPED_NAME_KEY_INVALID`,
  `LA_TAHRIQHA_TYPED_NAME_KEY_OVERLAP`, `LA_TAHRIQHA_TYPED_KEY_UNKNOWN`.
- **Switches, both default off:** `ENGINE_LA_TAHRIQHA_TYPED_ENABLED` (the engine
  composes typed items from approved records) and
  `LA_TAHRIQHA_TYPED_PLAY_ENABLED` (the launcher draws typed dishes instead of
  cards). With play off, a typed item is never drawn.
- **Pantry status:** the pantry file exists in the repo but is not imported into
  any World until the owner approves it.
