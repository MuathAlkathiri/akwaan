# المرحلة Multiple Choice Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every المرحلة question is answered by tapping one of four authored choices instead of typing an exact answer.

**Architecture:** Content items move to the existing `multiple_choice` payload, with exactly 4 options. One shared multiple-choice reader, extracted from Moving XO, hydrates them. The runtime stores the options shuffled server-side and judges by option id. Phones and the room screen render `AnswerOption` buttons. The code accepts both shapes until production content is switched, then the old path is removed in a follow-up.

**Tech Stack:**
- NestJS domain plugins with jest specs beside the code.
- Next.js / React 18 with vitest tests in `frontend/src/test/`.
- Python authoring tools in `ai/`.

**Spec:** `docs/superpowers/specs/2026-12-04-marhala-multiple-choice-design.md` (approved 2026-12-04).

## Global Constraints

**Repository rules**
- Do not commit, push, deploy or touch runtime data unless the owner asks in chat.
- Each task ends at a green checkpoint, not a commit.
- Do not edit `GAME_NEW_SYSTEM_ROADMAP.md` unless the owner asks.
- One-off scripts go in `ai/workbench/scripts/`, and their outputs go in `ai/workbench/artifacts/`. Nothing goes in the repo root.
- Run prettier `--write` only on files that were prettier-clean at HEAD.

**Content rules**
- An المرحلة item has **exactly 4** options: unique ids, distinct non-empty `label.ar` after trim and normalisation, and a `correctOptionId` that is one of them.
- Issue code: `MARHALA_ITEM_CHOICES_INVALID`.

**Runtime rules**
- `correctOptionId` is never projected while a question is open.
- The option order is shuffled at draw time, seeded with `${matchId}:${contentItemId}`.
- The command payload is `{ optionId, assignmentSequence? }`.
- An unknown option id is rejected with `MARHALA_OPTION_UNKNOWN`. It is never scored as wrong.

**Copy (exact)**
- Confirm button: `ثبّت الإجابة`.

**Release gate (owner)**
- At least one full match's worth of approved questions per band, across all Video Games Scopes, before the ChallengeType switch.

## Review Focus

1. **A question drawn before the switch, still holding `acceptedAnswers`, mid-turn at deploy.** It must still be answerable. Covered in Task 3.
2. **The holder taps one choice, changes their mind, then confirms.** The last choice is the one sent, and exactly one command goes out. Covered in Task 4.
3. **Two labels that differ only by spaces, tatweel or alef forms.** They count as duplicates and the item is refused. Covered in Task 1.
4. **A double-tap on «ثبّت الإجابة», or a resend after a reconnect.** One submission, no second verdict. Covered in Task 4.
5. **A long label (40+ characters) or a Latin label at 390 px.** It wraps fully inside its button with no clipping. Covered in Task 4.

---

### Task 1: The shared multiple-choice reader and the المرحلة content policy

**Files**
- Create: `backend/src/modules/world-content/domain/multiple-choice-payload.ts`
- Modify: `backend/src/modules/match/application/moving-xo-content.policy.ts`. Its multiple-choice branch now calls the shared reader, and its behaviour is unchanged.
- Modify: `backend/src/modules/world-content/domain/content-item-compatibility.policy.ts`, in `validateMarhalaPayload`.
- Modify: `backend/src/modules/world-content/domain/world-content.constants.ts` and the compatibility check. Let an المرحلة challenge consume `MULTIPLE_CHOICE` items as well as `MATCH` items; that is the transition, during which both shapes are accepted.
  - Scope it to المرحلة only, for example `MARHALA_CONSUMABLE_ITEM_MODES = [MATCH, MULTIPLE_CHOICE]`, consulted where the type slug is `MARHALA_SLUG`.
  - **Do not** widen the shared `ANSWER_MODE_COMPATIBLE_ITEM_MODES[MATCH]`. Other MATCH mechanics (Bomb and the rest) would start drawing multiple-choice items.
  - Add the spec `"a Bomb challenge still refuses a multiple-choice item"`.
- Test: `backend/src/modules/world-content/domain/multiple-choice-payload.spec.ts`, plus new cases in `content-item-compatibility.policy.spec.ts`.

**Interfaces it produces**
- `type MultipleChoiceOption = { id: string; label: { ar: string } }`
- `readMultipleChoicePayload(payload: unknown, opts?: { exactCount?: number }): { ok: true; options: MultipleChoiceOption[]; correctOptionId: string } | { ok: false; reason: 'count' | 'ids' | 'labels' | 'correct' }`
  - Labels are compared through the canonical Arabic normaliser already used by the answer matcher.
  - Moving XO calls it with no `exactCount` (the minimum is 2, as today). المرحلة calls it with `exactCount: 4`.

**Steps**
- [ ] **Step 1: Write the failing specs.**
  - `"accepts four valid options"`
  - `"refuses three or five options for exactCount 4"` → `count`
  - `"refuses duplicate ids"`
  - `"refuses labels equal after normalisation"`. Use `'ليون'` and `'ليـون '`. This covers Review Focus 3.
  - `"refuses a correct id that is not an option"`
  - Policy: `"المرحلة multiple-choice item with 3 options gives MARHALA_ITEM_CHOICES_INVALID"`
  - Policy: `"المرحلة match item is still valid during the transition"`
- [ ] **Step 2: Run the specs and confirm they fail.** From `backend/`: `npx jest src/modules/world-content/domain/multiple-choice-payload.spec.ts src/modules/world-content/domain/content-item-compatibility.policy.spec.ts`.
- [ ] **Step 3: Implement the reader and the policy check, and switch Moving XO onto the reader.**
- [ ] **Step 4: Run the same specs, plus `src/modules/match/application/moving-xo` and `npx tsc --noEmit`.** Expected: PASS, with Moving XO specs unchanged.

### Task 2: The source draws options, shuffled

**Files**
- Modify: `backend/src/modules/match/application/marhala-question-source.ts`, in `hydrate`.
- Modify: `backend/src/modules/live-game-sessions/domain/marhala-gameplay.plugin.ts`, the `MarhalaRuntimeQuestion` type.
- Test: `backend/src/modules/match/application/marhala-question-source.spec.ts`

**Interfaces it produces**
- `MarhalaRuntimeQuestion` gains `options?: MultipleChoiceOption[]` and `correctOptionId?: string`.
- `acceptedAnswers` becomes optional. It is present only on match items, which applies during the transition and for questions already in play.
- `hydrate` reads the item:
  - A `multiple_choice` payload goes through `readMultipleChoicePayload(..., { exactCount: 4 })`. If the payload is invalid, `hydrate` returns `undefined`, the existing data-defect path.
  - A `match` payload keeps today's path.
- `shuffleOptions(options: MultipleChoiceOption[], seed: string): MultipleChoiceOption[]` reuses the selector's `seededRandom`/`shuffle`, exported from `match-content-selection.service.ts`.
- `withAnswerGuard` is skipped for a multiple-choice question.

**Steps**
- [ ] **Step 1: Write the failing specs.**
  - `"hydrates four options and the correct id from a multiple-choice item"`
  - `"keeps the same order for the same match and item"`
  - `"the correct option is not always first"`: across 20 item ids, the correct option's index takes at least 3 distinct values.
  - `"an item with three options is not playable"`, which gives `undefined`.
  - `"a match item still hydrates as before"`
- [ ] **Step 2: Run the specs and confirm they fail.**
- [ ] **Step 3: Implement.** The seed needs the match id, so pass `context.matchId` into `hydrate`.
- [ ] **Step 4: Run the source specs and `tsc`.** Expected: PASS.

### Task 3: The plugin judges by option id

**Files**
- Modify: `backend/src/modules/live-game-sessions/domain/marhala-gameplay.plugin.ts`. This covers the `submitAnswer` branch (around line 666), `recordTurn` (around line 538), the projection (around line 853) and `MarhalaTurnResult`.
- Test: `backend/src/modules/live-game-sessions/domain/marhala-gameplay.plugin.spec.ts`

**Interfaces it produces**
- **Command payload.** For a multiple-choice question, the payload is `{ optionId: string, assignmentSequence? }`, and the answer is correct iff `optionId === question.correctOptionId`. An id that is not among `options` rejects with `MARHALA_OPTION_UNKNOWN`. A question with `acceptedAnswers` and no options keeps `{ answer }` and the text matcher (Review Focus 1).
- **Projection.** While a question is open it adds `questionOptionsJson: JSON.stringify(options)`. `correctOptionId` is never projected.
- **`MarhalaTurnResult` gains:**
  - `submittedOptionId?: string | null`
  - `correctOptionId?: string`
- **`recordTurn` sets** `correctAnswer` to the correct option's label, or to `acceptedAnswers[0]` for a match question, and sets `submittedAnswer` to the picked option's label, or `null`.

**Steps**
- [ ] **Step 1: Write the failing specs.**
  - `"the correct option moves the team"`
  - `"a wrong option moves nothing"`
  - `"an unknown option is rejected, not scored"`
  - `"the open question projects its options and never the correct id"`: check every actor projection, including the host and a participant.
  - `"the resolved turn names both labels and both ids"`
  - `"a question drawn before the switch is still judged by text"`
- [ ] **Step 2: Run the specs and confirm they fail.**
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run `npx jest src/modules/live-game-sessions src/modules/match` and `tsc`.** Expected: PASS.

### Task 4: Phone and room screen

**Files**
- Modify: `frontend/src/features/live-game-session/match/marhala.presentation.ts`. Add `questionOptions?: { id: string; label: string }[]` to `MarhalaView`, parsed from `questionOptionsJson`.
- Modify: `frontend/src/features/live-game-session/components/marhala-phone-panel.tsx`
- Modify: `frontend/src/features/live-game-session/components/marhala-screen.tsx`, in `QuestionPanel`.
- Test: `frontend/src/test/marhala-multiple-choice.test.tsx`. Update `marhala-turn-holder.test.tsx`, keeping its text-answer tests for a question with no options.

**Interfaces**
- **When a question has options, the holder's phone** shows `AnswerOption` buttons:
  - test ids `marhala-option-${id}`,
  - `selected` on the current pick,
  - a grid of one column, or two from `sm`.
- **The confirm button** is `marhala-answer-confirm`, labelled `ثبّت الإجابة`, and stays disabled until a choice is picked. It sends `submit-marhala-answer { optionId, assignmentSequence }` once. It is disabled while `sending`, which covers Review Focus 4.
- **When a question has no options,** the existing text form stays, unchanged.
- **A teammate's phone** shows the same grid inside `WatchOnly`. After resolution it marks `lastTurnJson.submittedOptionId`.
- **The room screen's** `QuestionPanel` lists the four labels under the prompt, `data-testid="marhala-screen-options"`.

**Steps**
- [ ] **Step 1: Write the failing tests.**
  - `"the holder picks, changes the pick, confirms, and sends the last pick once"` (Review Focus 2 and 4)
  - `"confirm is disabled until a pick"`
  - `"a teammate sees the four choices locked"`
  - `"the room screen lists the choices"`
  - `"a long Latin label wraps inside its button"`: assert `whitespace-normal` and `<bdi>`/`BidiText` (Review Focus 5)
  - `"a question without options still shows the text field"`
- [ ] **Step 2: Run and confirm they fail.** From `frontend/`: `npx vitest run src/test/marhala-multiple-choice.test.tsx`.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run `npx vitest run src/test` and `npx tsc --noEmit -p .`.** Expected: PASS.

### Task 5: Authoring rules and the backfill review batch

**Files**
- Modify: the المرحلة section of the canonical authoring knowledge under `ai/.opencode/skills/`. Find it with `grep -rl "المرحلة" ai/.opencode/skills`. Add the wrong-choice rules from spec §1 verbatim:
  - same kind,
  - same Scope where possible,
  - plausible to someone who half-knows,
  - no give-aways,
  - band sets the distance,
  - a `distractorRationale` per wrong choice.
- Create: `ai/workbench/scripts/marhala_mc_backfill.py`
- Output: `ai/workbench/artifacts/2026-12-04-marhala-mc-backfill/`, containing `batch.json` and `review.html`.

**What the script does**
- It **only reads** the API, through the `ApiClient` in `ai/scripts/promote_approved_content.py` with writes disabled. It lists READY المرحلة items: prompt, accepted answers, Scope, band.
- It proposes three wrong choices per item through the content engine's existing multiple-choice assembly (`content-engine/domain/composed-assembly.ts`). Use its HTTP entry point if one exists. Otherwise, write the batch for the authoring agent to fill, following the canonical rules above.
- It writes `batch.json`, one entry per item: `{ contentItemId, scope, band, prompt, correct, wrong: [{label, rationale}] }`.
- It writes a review HTML in the usual batch-review format.
- **It writes nothing to the DB.**

**Steps**
- [ ] **Step 1: Write the authoring rules into the canonical skill file.**
- [ ] **Step 2: Run the script against the environment the owner names.** Ask the owner which one, and never assume production. Expected: a batch covering every READY item, and a count per band and Scope printed to the console.
- [ ] **Step 3: Run `akwaan-content-critic` over the batch.** Fold its findings into the batch.
- [ ] **Step 4: Hand the review HTML to the owner, with the counts against the release gate.**

### Task 6: Verify and hand off

- [ ] **Step 1: Run the full suites.**
  - Backend: `npx jest` and `npx tsc --noEmit`. Never run integration suites in parallel.
  - Frontend: `npx vitest run` and `npx tsc --noEmit -p .`.
  - Expected: 0 failures. Record the counts.
- [ ] **Step 2: Visual check, headless only.** Take a 390 px phone and a 1280 px room screen with a four-choice question. Screenshots go in `ai/workbench/artifacts/`.
- [ ] **Step 3: Set the spec Status to `🚧 IN PROGRESS`.**
- [ ] **Step 4: Report to the owner.**
  - What is done.
  - The backfill counts against the gate.
  - What is still theirs, each step needing their go-ahead:
    1. approve the batch,
    2. write the approved items through `PATCH /content-items/:id`,
    3. switch the production المرحلة ChallengeType `answerMode` to `MULTIPLE_CHOICE` and drop `MATCH` from its consumable modes,
    4. remove the old text path and `C4` tolerance for المرحلة in a follow-up,
    5. update the roadmap.
  - That nothing is committed.
