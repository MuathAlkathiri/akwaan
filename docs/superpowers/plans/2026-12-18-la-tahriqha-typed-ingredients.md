# «لا تحرقها» typed ingredients — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a `typed` input mode to «لا تحرقها»: the phone sees only the dish name, the قائد الطبق picks ingredients from a Food-wide pantry, any key outside the dish's five burns, staples and the ingredient named in the dish are refused with a short message.

**Architecture:** The pantry is the Food World's existing answer library (new kind `ingredient`). The content payload, runtime plugin, launcher and engine composer each gain a `typed` branch beside the untouched `cards` branch; scoring is reused unchanged by treating the five keys as five correct `localId`s. Two switches, both default off, keep typed items out of generation and out of play until the owner's new screens exist.

**Tech Stack:** NestJS + Mongoose (backend, Jest), Next.js (Admin form only), JSON content in `content-sources/food/`.

**Spec:** `docs/superpowers/specs/2026-12-18-la-tahriqha-typed-ingredients-design.md`

## Global Constraints

- Base branch `staging`; branch `feat/la-tahriqha-typed` from `origin/staging`; PRs to `staging` only. Never `main`, never push onto `staging`.
- No player-facing UI changes (`la-tahriqha-gameplay-panel.tsx`, reveal/recap components stay as they are). Admin form only.
- No paid AI call anywhere in this work.
- Typed rules: 3 dishes; 3–5 picks; burn on any key outside the five; scoring 3/4/7/0 via existing `scoreLaTahriqhaDish`; window `LA_TAHRIQHA_TYPED_DISH_SECONDS = 45`.
- Staple keys (exact, owner-approved): `ملح، ماء، زيت، سمن، زبدة، سكر، فلفل أسود، بهارات مشكلة، بصل، ثوم` — stored as their `normalizeAnswer` forms in `LA_TAHRIQHA_STAPLE_KEYS`.
- Refusal messages (exact copy): staple → `هذا من المكونات الأساسية، اختر غيره`; name key → `مذكور في اسم الطبق، اختر غيره`.
- Switches: `ENGINE_LA_TAHRIQHA_TYPED_ENABLED` (engine generates typed items), `LA_TAHRIQHA_TYPED_PLAY_ENABLED` (launcher draws typed instead of cards). Both default off.
- `inputMode` absent on a payload means `cards`; every existing item stays valid.
- Integration suites run one at a time, never concurrently.
- Do not run whole-file prettier on files you did not otherwise change.

## Review Focus

1. A pantry key that was deleted from the World library after a typed item was approved → launch must refuse that item (`validateLaunch`), never start a dish with an unlabeled key. *(test in Task 4)*
2. The projection before resolution must contain no field from which the five can be derived (no `ingredients`, no per-key hints, choices identical for every dish). *(test in Task 3)*
3. A client sending a key not in the pantry, or a card `localId` while in typed mode → refused, state unchanged. *(test in Task 3)*
4. Reconnect / captain reassignment mid-dish keeps typed picks exactly. *(test in Task 3)*
5. With `LA_TAHRIQHA_TYPED_PLAY_ENABLED` off, a typed item is never drawn even if it is the only approved Food item (launch reports not enough items rather than mixing). *(test in Task 4)*

---

### Task 1: Typed content contract

**Files:**
- Modify: `backend/src/modules/world-content/domain/world-content.constants.ts`
- Modify: `backend/src/modules/world-content/domain/world-content.types.ts`
- Modify: `backend/src/modules/world-content/domain/la-tahriqha-content.policy.ts`
- Test: `backend/src/modules/world-content/domain/la-tahriqha-content.policy.spec.ts`

**Interfaces:**
- Produces:
  - `LA_TAHRIQHA_TYPED_DISH_SECONDS = 45`, `LA_TAHRIQHA_STAPLE_KEYS: readonly string[]`, `LA_TAHRIQHA_STAPLE_MESSAGE_AR`, `LA_TAHRIQHA_NAME_KEY_MESSAGE_AR` (exact copy above).
  - `LaTahriqhaPayload` gains `inputMode?: 'cards' | 'typed'`, `ingredientKeys?: string[]`, `nameKeys?: string[]`.
  - `laTahriqhaInputMode(payload): 'cards' | 'typed'`.
  - `isLaTahriqhaStapleKey(key: string): boolean`.
  - `validateLaTahriqhaPayload(raw, pantryKeys?: ReadonlySet<string>)` — typed branch; `pantryKeys` when given also checks membership.

- [ ] **Step 1: Write failing tests** in the spec: `typed payload with five distinct keys is valid`; `typed rejects 4 and 6 keys` (code `LA_TAHRIQHA_TYPED_KEY_COUNT_INVALID`); `typed rejects duplicate keys` (`LA_TAHRIQHA_TYPED_KEYS_DUPLICATE`); `typed rejects a staple among the five` (`LA_TAHRIQHA_TYPED_STAPLE_KEY`, e.g. `'بصل'`); `typed rejects a nameKey among the five` (`LA_TAHRIQHA_TYPED_NAME_KEY_OVERLAP`); `typed rejects a key not in pantryKeys` (`LA_TAHRIQHA_TYPED_KEY_UNKNOWN`); `typed ignores the ingredients card list`; `payload without inputMode still validates as cards` (existing fixtures unchanged).
- [ ] **Step 2: Run** `cd backend && npx jest src/modules/world-content/domain/la-tahriqha-content.policy.spec.ts` — new tests FAIL.
- [ ] **Step 3: Implement** the constants, types and the typed branch. Keys compared after `normalizeAnswer`. Cards branch untouched.
- [ ] **Step 4: Run** the same spec — all PASS. Run `npx tsc --noEmit` — clean.
- [ ] **Step 5: Commit** `feat(la-tahriqha): typed dish content contract`.

### Task 2: `ingredient` names in the World answer library

**Files:**
- Modify: `backend/src/modules/world-content/domain/answer-alias.policy.ts`
- Modify: `backend/src/modules/content-engine/application/answer-alias-admin.service.ts` (+ its controller/DTO if the import route needs a `kind` field)
- Test: `backend/src/modules/content-engine/application/answer-alias-admin.service.spec.ts`, `backend/src/modules/world-content/domain/answer-alias.policy.spec.ts`

**Interfaces:**
- Produces: `'ingredient'` in `ANSWER_ALIAS_KINDS`; `importNames(worldId: string, rows: unknown, actorId: string, kind: AnswerAliasKind = 'character')` with `importCharacters` delegating to it (route keeps working; optional `kind` in the import body).

- [ ] **Step 1: Failing tests:** `isAnswerAliasKind('ingredient')` true; `importNames(..., 'ingredient')` writes every row with `kind: 'ingredient'`; `importCharacters` still writes `'character'`.
- [ ] **Step 2: Run** both specs — FAIL.
- [ ] **Step 3: Implement**; replace the two hard-coded `kind: 'character'` (lines ~290/297) with the parameter.
- [ ] **Step 4: Run** specs — PASS; typecheck clean.
- [ ] **Step 5: Commit** `feat(answer-alias): ingredient names and kind-aware import`.

### Task 3: Typed mode in the runtime plugin

**Files:**
- Modify: `backend/src/modules/live-game-sessions/domain/la-tahriqha-gameplay.plugin.ts`
- Test: `backend/src/modules/live-game-sessions/domain/la-tahriqha-gameplay.plugin.spec.ts`

**Interfaces:**
- Consumes: Task 1 constants, `scoreLaTahriqhaDish` (unchanged).
- Produces:
  - `LaTahriqhaPantryEntry { key: string; label: string; forms: string[] }`.
  - `LaTahriqhaRuntimeDish` gains `inputMode: 'cards' | 'typed'` and `nameKeys?: string[]`; for typed, `ingredients` = the five `{ localId: key, label, correct: true }`.
  - Runtime state gains `pantryJson` (typed launches only).
  - Projection gains `inputMode` and, for typed, `pantryChoicesJson` (`{ key, label, forms }[]`, same for every dish, staples included) and `stapleKeysJson`; `currentDishJson` for typed omits `ingredients` and includes `nameKeys` only after resolution.
  - Errors: `LA_TAHRIQHA_INGREDIENT_STAPLE` and `LA_TAHRIQHA_INGREDIENT_IN_DISH_NAME` with the exact Arabic messages; `LA_TAHRIQHA_INGREDIENT_NOT_IN_PANTRY`.
  - Dish result: typed adds `selectedLabels: Record<string, string>` per team so the reveal can name picks outside the five.

- [ ] **Step 1: Failing tests** (typed fixture: 3 dishes × 5 keys, pantry of ≥12 incl. staples, one dish with `nameKeys: ['دجاج']`):
  - `projection before resolution has no ingredients and identical pantry choices for every dish`;
  - `select by pantry key adds it; duplicate refused; sixth refused`;
  - `staple pick refused with LA_TAHRIQHA_INGREDIENT_STAPLE and state unchanged`;
  - `name key pick refused with LA_TAHRIQHA_INGREDIENT_IN_DISH_NAME`;
  - `key outside pantry refused`;
  - `pantry key outside the five burns at resolution (points 0, burned true)`;
  - `3/4/5 correct score 3/4/7`;
  - `deadline auto-locks 3–5 typed picks; fewer than 3 scores 0`;
  - `captain reassignment keeps typed picks`;
  - existing cards tests untouched and passing.
- [ ] **Step 2: Run** `npx jest src/modules/live-game-sessions/domain/la-tahriqha-gameplay.plugin.spec.ts` — new FAIL.
- [ ] **Step 3: Implement**: `validateRuntime` accepts typed dishes (5 ingredients, all `correct: true`, every key in `pantryJson`); select/deselect branch on `dish.inputMode` (check order: in pantry → staple → nameKeys → existing duplicate/max checks); `publicState` typed branch; `resolve` adds labels. Cards path byte-for-byte unchanged in behaviour.
- [ ] **Step 4: Run** spec — PASS; typecheck clean.
- [ ] **Step 5: Commit** `feat(la-tahriqha): typed ingredients in the runtime`.

### Task 4: Launcher, selection and start use-case

**Files:**
- Modify: `backend/src/modules/match/application/la-tahriqha-challenge.launcher.ts`
- Modify: `backend/src/modules/match/application/challenge-launcher.registry.ts` (`MatchSelectableContentItem.laTahriqhaInputMode?: 'cards' | 'typed'`)
- Modify: the selection projection that fills `mechanicVariant` etc. (`backend/src/modules/match/application/match-content-selection.service.ts`)
- Modify: `backend/src/modules/live-game-sessions/application/start-la-tahriqha-gameplay.use-case.ts`
- Test: launcher spec, `start-la-tahriqha-gameplay.use-case.spec.ts` (create if absent), selection service spec.

**Interfaces:**
- Consumes: Task 1 `validateLaTahriqhaPayload(raw, pantryKeys)`, Task 3 runtime shapes, `AnswerAliasCatalogReader.autocompleteLibrary(worldId)`.
- Produces: `StartLaTahriqhaGameplay.execute({ ..., pantry?: LaTahriqhaPantryEntry[] })`; launcher reads `LA_TAHRIQHA_TYPED_PLAY_ENABLED` via `ConfigService`.

- [ ] **Step 1: Failing tests:** `isPlayableItem` accepts only cards items when the switch is off and only typed items when on; `typed launch passes the World's ingredient entries as pantry`; `validateLaunch refuses a typed item whose key is missing from the pantry` (code `LA_TAHRIQHA_TYPED_KEY_UNKNOWN`); `start builds typed dishes with timer 45 unless timerSeconds is authored`; `typed item with only 2 typed items available reports not enough items, never mixes`.
- [ ] **Step 2: Run** the three specs — FAIL.
- [ ] **Step 3: Implement.** Pantry = library entries with `kind === 'ingredient'`; label = first Arabic form.
- [ ] **Step 4: Run** specs — PASS; typecheck clean.
- [ ] **Step 5: Commit** `feat(la-tahriqha): launch typed dishes behind LA_TAHRIQHA_TYPED_PLAY_ENABLED`.

### Task 5: Engine composes typed dishes from approved records

**Files:**
- Modify: `backend/src/modules/content-engine/domain/la-tahriqha-dishes.ts`
- Modify: `backend/src/modules/content-engine/application/la-tahriqha-dish.service.ts`
- Create: `backend/src/modules/content-engine/domain/food-pantry.ts` (reads/validates `content-sources/food/pantry.json`)
- Test: `la-tahriqha-dishes.spec.ts`, `la-tahriqha-generation.spec.ts`, `food-pantry.spec.ts`

**Interfaces:**
- Produces:
  - `DishRecord` gains `typedKeys?: string[]`, `nameKeys?: string[]`, `singleRecipe?: boolean`, `coreCheck?: { keys: string[]; sourceIds: string[] }`.
  - `FoodPantryFile { version: 1; entries: { canonicalKey: string; forms: string[] }[] }`; `readFoodPantry(raw): FoodPantryFile`; `foodPantryProblems(file): string[]` (duplicate keys/forms; staples must be present as entries).
  - `typedDishProblems(record, pantryKeys): DishProblem[]` — needs `singleRecipe === true`, 5 distinct `typedKeys` in pantry, none a staple or name key, `coreCheck.keys` equal to `typedKeys` as a set, ≥2 `sourceIds` that exist in `record.sources`.
  - `composeTypedDishItem(record, seed, scopeKey): ComposedDishItem | null` → payload `{ variant: 'la-tahriqha', inputMode: 'typed', dishName, ingredientKeys, nameKeys, timerSeconds? }`.
  - `dishEntityId(scopeKey, dishKey, mode: 'cards' | 'typed' = 'cards')` → typed suffix `:typed`.
  - Service uses typed composition only when `ENGINE_LA_TAHRIQHA_TYPED_ENABLED` is true.

- [ ] **Step 1: Failing tests:** record without `singleRecipe` never drawn in typed; `coreCheck` with 6 keys refused; staple in `typedKeys` refused; composed typed item passes `validateLaTahriqhaPayload(payload, pantryKeys)`; typed and cards items of one dish have different entity ids; switch off → service composes cards exactly as before; pantry file with duplicate form refused.
- [ ] **Step 2: Run** the specs — FAIL.
- [ ] **Step 3: Implement.** No model call is added.
- [ ] **Step 4: Run** specs — PASS; typecheck clean.
- [ ] **Step 5: Commit** `feat(content-engine): compose typed لا تحرقها dishes`.

### Task 6: Admin form for typed items

**Files:**
- Modify: `frontend/src/features/world-management/components/content-items/la-tahriqha-fields.tsx`
- Modify: `frontend/src/features/world-management/services/content-item-form.service.ts`, `frontend/src/features/world-management/types/index.ts`
- Test: `frontend/src/test/la-tahriqha-authoring.test.ts`, `frontend/src/test/la-tahriqha-authoring-ui.test.tsx`

**Interfaces:**
- Consumes: Task 1 payload shape; World alias list endpoint filtered by `kind=ingredient` for the key pickers.

- [ ] **Step 1: Failing tests:** form serialises `inputMode: 'typed'`, five `ingredientKeys`, `nameKeys`; switching mode hides the card list; existing cards tests unchanged.
- [ ] **Step 2: Run** `cd frontend && npx vitest run src/test/la-tahriqha-authoring.test.ts src/test/la-tahriqha-authoring-ui.test.tsx` — FAIL.
- [ ] **Step 3: Implement** a mode toggle and five pantry-key pickers (reuse an existing select/autocomplete component).
- [ ] **Step 4: Run** tests — PASS; `npx tsc --noEmit` clean.
- [ ] **Step 5: Commit** `feat(admin): author typed لا تحرقها dishes`.

### Task 7: End-to-end typed challenge (real Mongo)

**Files:**
- Test: `backend/test/integration/la-tahriqha-typed.integration-spec.ts` (model on `la-tahriqha-lifecycle.integration-spec.ts`)

- [ ] **Step 1: Write** `a typed challenge runs three dishes to a winner`: seed a Food World with ingredient aliases and 3 typed items, switch on, launch, pick (incl. one staple refusal and one burn), lock, expire, assert totals and that no projection before resolution contains a dish key.
- [ ] **Step 2: Run** `cd backend && npm run test:integration -- la-tahriqha-typed` (alone) — PASS; also re-run `la-tahriqha-lifecycle` alone — still PASS.
- [ ] **Step 3: Commit** `test(la-tahriqha): typed challenge lifecycle`.

### Task 8: Pantry content and docs (no code)

**Files:**
- Create: `content-sources/food/pantry.json` (~300 entries, `FoodPantryFile` shape, staples included as entries)
- Create: `ai/workbench/artifacts/food-pantry-review.html` (owner review page: Arabic name + forms, staples marked)
- Modify: `ai/.opencode/skills/challenge-types/la-tahriqha/SKILL.md`, `ai/.opencode/skills/worlds/food/WORLD.md` (add the typed variant, staples rule, single-recipe rule)

- [ ] **Step 1:** Build the pantry (Data role / `akwaan-fact-research`): common Gulf names and spellings as forms (طماطم/بندورة…).
- [ ] **Step 2:** Validate with `foodPantryProblems` via `npx jest src/modules/content-engine/domain/food-pantry.spec.ts -t "real pantry file"` (add that test reading the real file) — PASS.
- [ ] **Step 3:** Owner reviews the HTML page; apply his corrections. Do not import into any World until he approves.
- [ ] **Step 4:** Update the two skill docs.
- [ ] **Step 5: Commit** `content(food): ingredient pantry + typed rules in skills` and open the PR to `staging` (merge `main` into the branch first per `docs/operations/BRANCHES_AND_STAGING.md`).

**Not in this plan:** re-checking dishes with the single-recipe rule — it runs on the new dish list from the Food Scope redesign that follows.
