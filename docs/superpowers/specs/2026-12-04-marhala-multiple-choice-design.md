# المرحلة: multiple-choice answers — design

**Status:** 🚧 IN PROGRESS (owner approved 2026-12-04; implementation done on branch feat/playtest-fixes-2026-12-04, backfill drafted, not released; release gate = at least one full match per band across all Video Games Scopes, as suggested).

**Date:** 2026-12-04. Source: the owner's real playtest.

## Why

The owner put it this way: «موضوع التطابق قاعد يقتل متعة اللعبة». Typing an exact answer under a clock kills the fun of المرحلة. A team that knows the answer can still lose the turn to spelling, to transliteration, or to the matcher.

**Decision (owner, 2026-12-04):** every المرحلة question becomes multiple choice, using approach **A**. Every question carries authored wrong choices, chosen to be close to the answer rather than at random.

## Conflict with the roadmap

The roadmap records المرحلة as a `match` (typed-answer) mechanic:
- the ChallengeType in `production-mechanic.definition.ts` has `answerMode: MATCH`,
- roadmap §17.17 says it is authored through the ordinary ContentItem form,
- the guarded typo tolerance (`C4_GUARDED_V1`) exists for it.

This design reverses that. The roadmap should be updated, but only once the owner asks.

## Goals

- Every المرحلة question is answered by tapping one of **four** choices: one correct and three wrong.
- The wrong choices are **plausible and of the same kind** as the answer, mostly from the same Scope. A character name gets other characters from that game. A year gets nearby years. A weapon gets other weapons. The harder the band, the closer they are.
- The turn holder taps a choice and confirms it, so a slip of the finger doesn't cost the turn.
- Teammates see the same four choices, locked. The room screen shows them under the question.
- The reveal (see the per-question reveal design) names the correct choice.
- Nothing else in المرحلة changes: the three difficulty bands, movement, the board, the deadline, scoring and the turn holder all stay as they are.

## Non-goals

- No change to Moving XO, which already supports both modes, or to any other mechanic.
- Choices are not generated automatically at play time (approach B was rejected).

## Anti-goals

**The game becomes a guessing game.** That would happen with:
- obviously wrong choices (a footballer among game characters),
- a correct choice that always sits in the same position,
- a correct choice that is the only long or only Latin option.

**The correct answer leaks before it is answered.** `correctOptionId` must never reach a phone or the screen while the question is open.

**The challenge is dead because of the switch.** A release that leaves المرحلة with too few questions to play is a failure.

## Approaches (the owner picked A)

- **A. Authored wrong choices on every question** ✅. Best quality, and the owner reviews it. Existing items need a backfill pass before release.
- **B. Wrong choices taken automatically at play time** from other answers in the same Scope ❌. No content work, but the quality is uncontrolled. It breaks «عادل ويلبّس» (fair and convincingly misleading).

## How it works today (recon)

**Content.**
- An المرحلة item is a `match` item: `answerPayload.acceptedAnswers`, plus `mechanicPayload.marhalaDifficulty` (easy / medium / hard).
- The compatibility policy checks the difficulty.
- `ANSWER_MODE_COMPATIBLE_ITEM_MODES[MATCH] = [MATCH]` keeps المرحلة to match items only.

**The multiple-choice shape already exists:**
```
answerPayload: {
  mode: 'multiple_choice',
  options: [{ id, label: { ar } }],
  correctOptionId,
}
```
- Moving XO reads and validates it in `match/application/moving-xo-content.policy.ts`. It requires at least 2 options, unique ids, an Arabic label on each, and a correct id that is one of the options.
- The content engine already writes multiple-choice items, with distractors and a `distractorRationale` (`content-engine/domain/composed-assembly.ts`).

**Runtime.**
- `MarhalaQuestionSourceProvider.hydrate` reduces an item to `{ contentItemId, scopeId, scopeName, difficulty, prompt, media, acceptedAnswers }`.
- The plugin judges `submit-marhala-answer { answer }` by matching text, optionally with the guarded tolerance.

**Phone.**
- The holder gets a text field (`marhala-answer-form`).
- A teammate sees it locked, under `WatchOnly`.

## The design

### 1. Content: المرحلة items are multiple choice

**Item shape.** An المرحلة item uses the existing multiple-choice payload with **exactly 4 options** (1 correct, 3 wrong). Its `mechanicPayload.marhalaDifficulty` stays as it is.

**Compatibility.**
- The المرحلة ChallengeType's `answerMode` becomes `MULTIPLE_CHOICE`, both in `production-mechanic.definition.ts` and in the production ChallengeType record.
- The production record is a runtime DB change. It happens only at release, with the owner's go-ahead.
- `validateMarhalaPayload` additionally requires:
  - exactly 4 options,
  - unique ids,
  - non-empty, distinct Arabic labels (compared after trimming and normalisation),
  - a `correctOptionId` that is one of the options.

  New issue code: `MARHALA_ITEM_CHOICES_INVALID`.

**Rules for authoring the wrong choices** (these go into the canonical authoring knowledge under `ai/.opencode/skills/`, in its المرحلة section, not into a new file):
- **Same kind:** a character for a character, a place for a place, a number for a number.
- **From the same Scope where possible,** or the same World for cross-Scope facts.
- **Plausible to someone who half-knows,** and wrong to someone who knows. Never a trick on spelling.
- **No give-aways:** the correct answer is not the only long label, the only one in Latin, the only one with a number, or the only one with extra detail.
- **The difficulty band sets the distance:**
  - Easy: clearly different.
  - Medium: same family.
  - Hard: the classic confusions, such as near years, sibling characters, or the sequel's version.
- **Each wrong choice carries a one-line `distractorRationale`** (as the engine already does) for review.

### 2. Backfill: converting the existing المرحلة questions

- **A one-off generation pass** runs over every READY المرحلة item. It uses the content engine's existing multiple-choice assembly (`composed-assembly.ts`), which already produces options plus a rationale, to propose 3 wrong choices per question from the item's prompt, answer, Scope and band.
- **The output is a review batch** under `ai/workbench/artifacts/`, in the usual review HTML. The owner approves or edits it, and `akwaan-content-critic` reviews it first.
- **Only approved items are written back,** with `answerPayload` becoming the multiple-choice payload. The correct option's label is the item's first accepted answer.
- **Writing to the DB** goes through the existing promotion path. It is a runtime data change, done only with the owner's go-ahead.
- **New المرحلة content** is authored as multiple choice from the start.

### 3. Runtime

**`MarhalaRuntimeQuestion`.**
- Loses `acceptedAnswers` and `answerGuard`.
- Gains `options: Array<{ id: string; label: { ar: string } }>` and `correctOptionId: string`.
- `hydrate` reads the payload with a shared multiple-choice reader. The checks in Moving XO's `readMovingXoQuestion` become one function both mechanics call, so the two can't drift.

**Option order.**
- The order is shuffled once per question at draw time, seeded by `matchId:contentItemId`. A redraw keeps the same order.
- The shuffle happens server-side, before the options are stored, so the authored order (correct first) never reaches a client.

**The answer command.**
- `submit-marhala-answer` takes `{ optionId, assignmentSequence? }` instead of `{ answer }`.
- It is correct if and only if `optionId === correctOptionId`.
- An unknown option id is rejected (`MARHALA_OPTION_UNKNOWN`). It is never scored as wrong.

**Projection.** `options` are projected to every surface while the question is open. `correctOptionId` is never projected, the same rule Moving XO follows. After resolution, `lastTurnJson` carries:
- `correctAnswer`: the label of the correct option,
- `submittedAnswer`: the label the team picked, or `null` on timeout,
- `submittedOptionId` and `correctOptionId`, so the reveal can mark both choices.

**Removed for المرحلة.** The guarded typo tolerance (`answerMatchPolicy`, `withAnswerGuard`, the `marhala` entry in the tolerant-matching activation) no longer applies, because there is nothing to type. Remove the code paths rather than leaving them dead.

**Questions already in play at release.** A question drawn before the switch, still holding `acceptedAnswers`, has to stay answerable. The plugin keeps reading the old shape for a question already in a runtime's state, and only that.

### 4. Phone and screen

**The holder's phone.**
- The text field is replaced by four large option buttons, reusing `match/components/answer-option.tsx` (as Moving XO does).
- A tap selects a choice, and a confirm button «ثبّت الإجابة» sends it.
- Two columns on a 390 px phone. Labels wrap and are never cut off.

**A teammate's phone.** The same four buttons inside `WatchOnly`. Once the holder sends, the chosen choice is marked, following the owner's earlier rule: the same screen, with the holder's choice shown after it is submitted.

**The room screen.** The four choices appear under the question, as large labels, so the room can play along.

**The reveal.** The correct choice turns gold with ✓. A wrong pick turns red with ✗. This plugs into the per-question reveal through `lastTurnJson`.

### 5. Release order

1. The code ships with المرحلة still on match items. The plugin and the source accept both shapes.
2. The backfill runs, and the owner approves the batch.
3. With the owner's go-ahead:
   - the approved items are written,
   - the ChallengeType's answer mode is switched,
   - the match-only items stop being drawable.
4. Once nothing in production holds a match المرحلة item, the old-shape code path is removed in a follow-up.

This keeps المرحلة playable at every step and avoids the «challenge is dead» anti-goal.

## Testing

**Content policy.** Exactly 4 options, unique ids, distinct labels and a valid correct id pass. Each violation gives `MARHALA_ITEM_CHOICES_INVALID`.

**Source.**
- Hydrates the options and the correct id.
- The shuffle is deterministic per match and item.
- The correct option is not always first across a sample of items.
- `scopeName` is still carried.

**Plugin.**
- The correct option id scores and moves the team.
- A wrong id moves nothing.
- An unknown id is rejected.
- `correctOptionId` is absent from every projection while the question is open.
- `lastTurnJson` carries both labels after resolution.
- A pre-switch question with `acceptedAnswers` is still judged.

**Phone.**
- The holder selects, confirms and sends `{ optionId }`.
- A teammate sees the four choices locked, then the holder's mark.
- The other team still waits.
- At 390 px every label is visible.

**Review the content before release:** the backfill batch passes `akwaan-content-critic`, and the owner signs it off.

## Left to the builder

- The exact layout of the four buttons on the room screen.
- How the batch prompts the engine for distractors, within the authoring rules in §1.
- The normalisation used to compare labels for "distinct".

## Open for the owner

1. **The release gate.** How many approved المرحلة questions per band, across how many Scopes, before the switch? The roadmap has no approved target (§19 #20). My suggestion: at least what one full match uses per band, across all the Video Games Scopes.
2. **The roadmap.** Should it be updated to record المرحلة as multiple choice once this is approved?
