# Per-question Reveal Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every question ends in one shared reveal moment — صح ✓ / غلط ✗ / ما أحد جاوب, the correct answer, the team and its points — with animation, a sound on the room screen and a vibration on phones.

**Architecture:** Each challenge gets a pure frontend adapter that maps its already-projected server state onto one `RevealMoment` shape. A single `QuestionRevealLayer`, mounted once in `MatchGameplayRenderer` next to `renderMechanic`, renders the overlay while the existing clock-based beat (`useResolutionReveal`) is open and fires one cue per moment through `useRevealCue`. Four challenges are exceptions: Moving XO, Bomb and ركّبها each gain one small public server field, and Top 5 gets the treatment on its existing end reveal.

**Tech Stack:**
- Frontend: Next.js 14 / React 18, Tailwind, vitest + Testing Library (tests in `frontend/src/test/`).
- Backend: NestJS domain plugins, jest (specs beside the code).

**Spec:** `docs/superpowers/specs/2026-12-04-per-question-reveal-design.md` (approved 2026-12-04, including 6c and 6d as written).

## Global Constraints

**Process (AGENTS.md):**
- Do not commit, push, deploy or touch runtime data unless the owner asks in chat. Each task ends with a green checkpoint, not a commit.
- Do not edit `GAME_NEW_SYSTEM_ROADMAP.md` unless the owner asks.
- No scripts in the repo root. One-off helpers go in `ai/workbench/scripts/`.
- Never run prettier `--write` on a whole file that already has uncommitted changes. Format only the new files, or format the lines you touch.

**Reveal rules:**
- The beat is `RESOLUTION_REVEAL_MS = 3_000` from `match/resolution-pacing.ts`. Do not add a second timer: the reveal reads the session clock, as `useResolutionReveal` does.
- `bomb` and `rakkibha` keep a beat of `0`. They get a flash of `1_200` ms through a new pacing seam and are never paused.
- A cue sounds only if the moment is fresh: resolved less than `1_500` ms ago by the session clock. A reconnect or refresh shows the card silently.
- Sound plays on the stage surface only (`useCountdownSurface() === "stage"`). Phones vibrate: `navigator.vibrate(60)` for correct and `[60, 80, 60]` for wrong. Unsupported vibration does nothing, and a phone never plays sound.

**Copy (exact):**

| Where | Text |
|---|---|
| Verdict words | `صح ✓`, `غلط ✗`, `ما أحد جاوب` |
| Answer label | `الإجابة الصحيحة` |
| Sound switch label | `الأصوات` |
| Sound switch aria | `تشغيل الأصوات` / `إيقاف الأصوات` |
| Locked-audio chip | `🔈 اضغط لتشغيل الأصوات` |
| Bomb skip / timeout | `تخطّي` / `انتهى الوقت` |

**Animation:**
- CSS only, with no new dependency.
- Under `prefers-reduced-motion: reduce`, every reveal animation becomes a plain fade.

**Safety:**
- Never put an answer in a projection while that answer can still be played.
- A finding that breaks this rule stops the work and goes back to the owner.

## Review Focus

1. **Two snapshots for the same resolution** (a duplicate socket event, a resync) must give one cue and one card, not two. The cue is keyed by `moment.key`. Covered in Task 2.
2. **A reveal after the challenge has completed.** The last item resolves and the phase becomes `completed` in the same snapshot. The last reveal must still show for its beat before or over the result recap, not vanish. Covered in Task 3.
3. **Team names with Latin or emoji characters, and long answers (40+ characters),** must wrap inside the card on a 390 px phone with no horizontal scroll. Covered in Task 2.
4. **A stored `off` from before the change** must stay off after the default flips to on. Covered in Task 1.
5. **A teammate under `WatchOnly`** must see the reveal. The layer sits outside the lock. Covered in Task 3.

Each of these is a named test in the task listed.

---

### Task 1: Pacing seam, the cue hook, and sound on by default

**Files:**
- Modify: `frontend/src/features/live-game-session/match/resolution-pacing.ts`
- Modify: `frontend/src/features/live-game-session/match/components/countdown-sound.ts`
- Modify: `frontend/src/features/live-game-session/match/components/challenge-countdown.tsx` (switch label, around line 299)
- Create: `frontend/src/features/live-game-session/match/components/use-reveal-cue.ts`
- Delete: `frontend/src/features/live-game-session/match/components/answer-cue.ts`. RYO moves to the new hook in Task 4.
- Test: `frontend/src/test/reveal-cue.test.tsx`, `frontend/src/test/countdown-sound-default.test.ts`

**Interfaces:**
- Produces:
  - `revealFlashMs(modeKey: string): number` (in `resolution-pacing.ts`): returns `1_200` for `bomb` and `rakkibha`, and `0` for every other key.
  - `REVEAL_CUE_FRESH_MS = 1_500`.
  - `type RevealVerdict = "correct" | "wrong" | "nobody"`.
  - `useRevealCue(moment: { key: string; resolvedAt: string; verdict: RevealVerdict } | undefined): void`.
  - Two new cues in `countdown-sound.ts`: `"answer-celebrate"` (a rising two-step tone, fuller than `answer-correct`) and `"answer-nobody"` (a soft neutral sine).
  - `primeCountdownSoundOnFirstGesture(): () => void`: installs a one-time `pointerdown`/`keydown` listener that primes audio unless the stored choice is `off`, and returns a cleanup.
  - `useAudioLocked(): boolean`: true while the stored choice is not `off` and audio is not yet unlocked.

- [ ] **Step 1: Write the failing tests**
  - `reveal-cue.test.tsx`:
    - `"sounds celebrate once per key on the stage"`: render under a `stage` surface with a fresh moment, rerender twice with the same key, then expect `playCountdownCue` called once with `"answer-celebrate"`.
    - `"stays silent for a stale moment"`: `resolvedAt` 2 s before the clock, so no call.
    - `"vibrates on a phone and never sounds"`: `compact` surface, `navigator.vibrate` spy called with `60` for correct and `[60,80,60]` for wrong, and `playCountdownCue` not called.
    - `"wrong and nobody map to answer-wrong and answer-nobody"`.
  - `countdown-sound-default.test.ts`:
    - `"no stored choice reads as on once unlocked"`.
    - `"a stored off stays off"` (Review Focus 4).
    - `"the first gesture primes audio unless off"`.
- [ ] **Step 2: Run the tests and confirm they fail.** Run from `frontend/`: `npx vitest run src/test/reveal-cue.test.tsx src/test/countdown-sound-default.test.ts`. Expected: FAIL (module not found).
- [ ] **Step 3: Implement.**
  - In `readStoredChoice`, a missing value is on: `getItem(STORAGE_KEY) !== "off"`.
  - Add the two tones, `primeCountdownSoundOnFirstGesture` and `useAudioLocked`.
  - Change the switch copy in `challenge-countdown.tsx` to the exact strings above.
  - Write `use-reveal-cue.ts`, reading `useLiveSessionClock` and `useCountdownSurface`, and keeping a `useRef` of the last key it sounded.
- [ ] **Step 4: Run the tests and confirm they pass.** Then run `npx vitest run src/test` and `npx tsc --noEmit -p .`. Expected: all pass, except tests that import `answer-cue`, which Task 4 fixes. List those tests, and leave `answer-cue.ts` in place until Task 4 if any break.

### Task 2: `RevealMoment` and the `QuestionReveal` card

**Files:**
- Create: `frontend/src/features/live-game-session/match/reveal/reveal-moment.ts`
- Create: `frontend/src/features/live-game-session/match/components/question-reveal.tsx`
- Modify: `frontend/src/app/globals.css`. Add the keyframes `reveal-pop`, `reveal-shake` and `reveal-burst`, with a `prefers-reduced-motion` override to a fade.
- Test: `frontend/src/test/question-reveal.test.tsx`

**Interfaces:**
- Consumes: `RevealVerdict` from Task 1.
- Produces:
  - The `RevealMoment` type, exactly as in spec §1, re-exported from `reveal-moment.ts`.
  - `revealKey(modeKey: string, itemIndex: number | string, resolvedAt: string): string`, which returns `${modeKey}:${itemIndex}:${resolvedAt}`.
  - `<QuestionReveal moment={RevealMoment} teams={{id:string;name:string}[]} size="stage" | "compact" />`.
- Required test ids:
  - `question-reveal` on the root, with `data-verdict`,
  - `question-reveal-answer`,
  - `question-reveal-team`,
  - `question-reveal-points`.
- Animation classes: `animate-reveal-pop` for correct, `animate-reveal-shake` for wrong, and a fade for nobody.
- The root has `role="status"` and `aria-live="polite"`.

- [ ] **Step 1: Write the failing tests**
  - `"shows the verdict, the correct answer and the team's points"`: the text contains `صح ✓`, `الإجابة الصحيحة`, the answer, the team name and `+3`.
  - `"wrong shakes, nobody fades"`: assert the class per verdict.
  - `"a colour answer shows a swatch"` (`correctMedia.kind === "colour"`).
  - `"long answers and Latin team names wrap"` (Review Focus 3): a 60-character answer gets the `[overflow-wrap:anywhere]` class, and team names render inside `<bdi>`.
- [ ] **Step 2: Run and confirm the tests fail.** Run `npx vitest run src/test/question-reveal.test.tsx`.
- [ ] **Step 3: Implement the card.**
  - Reuse the `ResolutionReveal` sticker-card look from `match/components/resolution-reveal.tsx`: navy border, paper background, offset shadow.
  - The verdict sits in a stamp at the top: gold for correct, red for wrong, slate for nobody.
  - The answer is the largest text after the verdict.
  - On `stage`, the burst is a few absolutely-positioned spans animated with `reveal-burst`.
  - `compact` is the same card at the phone sizes the panels use.
- [ ] **Step 4: Run and confirm the tests pass, then type-check.**

### Task 3: The layer in the renderer, and the adapter registry

**Files:**
- Create: `frontend/src/features/live-game-session/match/reveal/read-reveal-moment.ts` (the registry)
- Create: `frontend/src/features/live-game-session/match/components/question-reveal-layer.tsx`
- Modify: `frontend/src/features/live-game-session/match/match-stage-router.tsx`. In `MatchGameplayRenderer`, wrap `{renderMechanic(runtime, actor)}` in a `relative` container and render `<QuestionRevealLayer runtime={runtime} actor={actor} />` beside it, inside `CountdownSurfaceProvider`. Mount the unlock listener (Task 1) once here, on the stage surface only. Show the locked-audio chip on the stage while `useAudioLocked()` is true.
- Test: `frontend/src/test/question-reveal-layer.test.tsx`, `frontend/src/test/reveal-adapter-coverage.test.ts`

**Interfaces:**
- Consumes: `RevealMoment`, `QuestionReveal`, `useRevealCue`, `useResolutionReveal`, `revealFlashMs`.
- Produces:
  - `type RevealAdapter = (modeState: Record<string, unknown>, ctx: { ownTeamId?: string }) => RevealMoment | undefined`.
  - `REVEAL_ADAPTERS: Partial<Record<string, RevealAdapter>>`.
  - `REVEAL_EXCEPTIONS: Record<string, string>`: mode key mapped to a one-line reason. It starts as `{ "top-5": "truth stays for the end ownership reveal (spec 6c)" }`.
  - `readRevealMoment(modeKey: string, modeState: unknown, ctx: { ownTeamId?: string }): RevealMoment | undefined`.
- The layer's rule:
  - The moment is open when `useResolutionReveal({resolvedAt, modeKey})` is true.
  - For flash mechanics, it is open when `now - resolvedAt < revealFlashMs(modeKey)` instead.
  - When open, it renders `QuestionReveal` as an absolutely-positioned overlay. On the stage that is the centre of the stage; on a phone it sits at the top of the action area with `size="compact"`.
  - `useRevealCue` is always called with the current moment, open or not.
  - Flash mechanics render a top banner variant (`size="compact"`, testId `question-reveal-flash`) instead of the centred card.
  - The layer reads `runtime.modeState` and, when present, `runtime.activeRound?.modeState`, so a moment published on the completed round still reaches it.

- [ ] **Step 1: Write the failing tests**
  - `question-reveal-layer.test.tsx`, using a stub adapter registered for a fake mode key:
    - `"shows for the beat and hides after it"` (the clock at +1 s shows, at +3.1 s does not).
    - `"a mount at +2 s shows silently"`.
    - `"a reveal still shows when the snapshot is already completed"` (Review Focus 2).
    - `"a teammate under WatchOnly sees the reveal"` (Review Focus 5): render a panel wrapped in `WatchOnly` inside the renderer, and expect `question-reveal` to sit outside `[data-watch-only]`.
  - `reveal-adapter-coverage.test.ts`: `"every mode the router renders has an adapter or a named exception"`. Read the `case` labels out of `match-stage-router.tsx` as text, the way `question-media-url.test.ts` scans files, and assert each key is in `REVEAL_ADAPTERS` or `REVEAL_EXCEPTIONS`. It stays red until Task 7.
- [ ] **Step 2: Run and confirm both fail.**
- [ ] **Step 3: Implement the registry, the layer and the mount.**
- [ ] **Step 4: Run the layer tests and confirm they pass.** The coverage test is expected to fail and to list the missing keys. Then run `npx vitest run src/test` and `tsc`.

### Task 4: Adapters for the challenges that need no server change

**Files:**
- Create one file per adapter in `frontend/src/features/live-game-session/match/reveal/adapters/`:
  - `combo.ts`,
  - `marhala.ts`,
  - `one-clue.ts`,
  - `closest.ts`,
  - `first-note.ts`,
  - `laqatha.ts`,
  - `ekshifni.ts`,
  - `odd-piece.ts`,
  - `la-tahriqha.ts`,
  - `ryo.ts`.
- Register them in `read-reveal-moment.ts`.
- Modify the panels' own per-item reveal blocks:
  - Remove `combo-answer-reveal.tsx` and its use in `components/combo-gameplay-panel.tsx`.
  - Remove `marhala-answer-reveal.tsx` and its use in `components/marhala-screen.tsx` and `components/marhala-phone-panel.tsx`.
  - Remove RYO's per-item reveal and its `useAnswerCue` call in `components/ryo-gameplay-panel.tsx`, then delete `answer-cue.ts`.
  - Remove the `ResolutionReveal` use in `components/ekshifni-gameplay-panel.tsx` if it duplicates the card.
  - Keep any panel content that is not the verdict, such as the Marhala movement roll and the board.
- Test: `frontend/src/test/reveal-adapters.test.ts`. Update existing tests that asserted the removed blocks, keeping each assertion's intent: the answer is shown after resolution.

**Interfaces:**
- Consumes: `RevealAdapter`, `revealKey`.

**Per-adapter mapping.** The server fields are the ones in the spec table, already parsed by the `*.presentation.ts` readers where those exist; reuse those readers. Every adapter returns `undefined` when its field is absent or fails to parse.

| Adapter | Source | Maps to |
|---|---|---|
| combo | `lastQuestionRevealJson` | `correct` → verdict; `correctAnswer`; `earned` → points; `teamId`; `submittedAnswer` |
| marhala | `lastTurnJson` | `correct`; `correctAnswer`; `detail = «تقدّم N خانات»` from `movement` when correct; no points |
| one-clue | `revealedResultJson` | headline team = first of `winnerTeamIds`, else verdict `nobody`; `correctAnswer`; `points[team]`; `detail` names the other team's status when both answered |
| closest | `revealedResultJson` | winner = the smallest non-null `distances`, a tie is `correct` with no single team; `correctAnswer = String(correctValue)`, or a colour swatch when `sliderMode === "colour-hue"` |
| first-note | `revealJson` | `winnerTeamId` → correct, else nobody; `correctAnswer = title`; `points`; `detail = «سُرقت!»` when `stolen` |
| laqatha | `revealJson` | `winnerTeamId`; `correctAnswer = title`; `points`; `detail = «من الدليل N»` from `solvedAtClue` |
| ekshifni | `revealJson` | `winnerTeamId`; `correctAnswer = identity`; `points` |
| odd-piece | `revealJson` + latest of `resultsJson` | `winnerTeamId`; `correctAnswer = intruderPartLabel` |
| la-tahriqha | `revealJson` | headline = the team with the better grade; `correctAnswer` = the five correct ingredient labels joined with `، `, labels looked up from the item already projected to the panel |
| ryo | latest of `resultsJson` | `correct`; `correctAnswerText`; points from its score event |

- [ ] **Step 1: Write the failing tests.** One `describe` per adapter. Each takes a resolved state copied from the shape its backend spec produces and asserts verdict, answer, team and points; one more test asserts the `nobody` case. Name each test `"<mode>: <case>"`.
- [ ] **Step 2: Run and confirm they fail.**
- [ ] **Step 3: Implement the adapters, register them, and remove the old per-panel reveal blocks.**
- [ ] **Step 4: Run and confirm they pass.** Run `npx vitest run src/test`, then `tsc`. The coverage test should now list only `moving-xo`, `bomb` and `rakkibha`.

### Task 5: Moving XO projects the last answer

**Files:**
- Modify: `backend/src/modules/live-game-sessions/domain/moving-xo-gameplay.plugin.ts`
- Test: `backend/src/modules/live-game-sessions/domain/moving-xo-gameplay.plugin.spec.ts`
- Create: `frontend/src/features/live-game-session/match/reveal/adapters/moving-xo.ts`, plus its case in `src/test/reveal-adapters.test.ts`

**Interfaces:**
- Produces: the runtime state and every projection carry `lastAnswerRevealJson: string | null`. Its shape is `{ teamId: string; submittedAnswer: string; correct: boolean; correctAnswer: string; resolvedAt: string }`.
  - `correctAnswer` is the label of the option whose id is `correctOptionId`, or `acceptedAnswers[0]`.
  - The field is written when an answer resolves, and cleared to `null` when the next question opens.

- [ ] **Step 1: Write the failing backend specs**
  - `"projects the last answer only after it resolves"`: the projection during `answering` has no `correctOptionId` and no `lastAnswerRevealJson` for the open question; after a submit it holds the reveal with the correct label.
  - `"a resolved question is never drawn again in the same match"`: extend the existing draw spec or the question-source spec to assert the played id is excluded. **If this cannot be shown, stop and report to the owner (spec 6a).**
- [ ] **Step 2: Run and confirm they fail.** Run from `backend/`: `npx jest src/modules/live-game-sessions/domain/moving-xo-gameplay.plugin.spec.ts`.
- [ ] **Step 3: Implement the field and the frontend adapter.**
- [ ] **Step 4: Run the backend spec, the frontend adapter tests, and both type-checks.** Expected: PASS.

### Task 6: Bomb's public last outcome, and the flash

**Files:**
- Modify: `backend/src/modules/live-game-sessions/domain/bomb-gameplay.plugin.ts`
- Test: `backend/src/modules/live-game-sessions/domain/bomb-gameplay.plugin.spec.ts`
- Create: `frontend/src/features/live-game-session/match/reveal/adapters/bomb.ts`, plus its tests

**Finding the spec asked us to confirm.** Bomb questions **can come back**: `questionIndex` advances as `(index + 1) % list.length` (plugin lines 243 and 287). So, following spec 6b:
- A skip never shows the answer.
- A timeout never shows the answer either, because the same wrap-around applies.
- A correct answer shows it: the team has just said it aloud to the room, so nothing new leaks.

Record this in the spec's Status line as the builder's confirmation, and tell the owner in the hand-off.

**Interfaces:**
- Produces: the public runtime projection carries `lastOutcomeJson: string | null`. Its shape is `{ itemIndex: number; teamId: string | null; outcome: "correct" | "wrong" | "skipped" | "timeout"; correctAnswer?: string; resolvedAt: string }`.
  - `correctAnswer` is present only when `outcome === "correct"`.
  - A wrong attempt writes `outcome: "wrong"` without an answer.
  - `outcomeHistoryJson` stays private, as today.
- Frontend adapter mapping:
  - correct → `correct`, with the answer,
  - wrong → `wrong`, `correctAnswer: ""`,
  - skipped → `nobody`, with `detail: "تخطّي"`,
  - timeout → `nobody`, with `detail: "انتهى الوقت"`.
- The card hides the answer row when `correctAnswer` is empty.

- [ ] **Step 1: Write the failing specs**
  - Backend:
    - `"a correct answer publishes its answer"`,
    - `"a wrong attempt publishes the verdict without an answer"`,
    - `"skip and timeout never publish an answer"`,
    - `"the team clock is not paused by any of them"`: the deadline arithmetic is unchanged versus the current spec's expectations.
  - Frontend: the four adapter cases, plus `"bomb renders the flash banner, not the centred card, and hides after 1.2 s"`.
- [ ] **Step 2: Run and confirm they fail.**
- [ ] **Step 3: Implement.** The existing phone notice «غلط! جرّب إجابة ثانية.» stays as it is.
- [ ] **Step 4: Run both suites' files and both type-checks.** Expected: PASS.

### Task 7: ركّبها's per-team flash and the Top 5 end reveal

**Files:**
- Modify: `backend/src/modules/live-game-sessions/domain/rakkibha.plugin.ts` (both `publicRuntime` and `actorRuntime`)
- Test: `backend/src/modules/live-game-sessions/domain/rakkibha.plugin.spec.ts`
- Create: `frontend/src/features/live-game-session/match/reveal/adapters/rakkibha.ts`
- Modify: `frontend/src/features/live-game-session/match/components/top5-result-reveal.tsx`
- Test: `frontend/src/test/reveal-adapters.test.ts`, `frontend/src/test/top5-result-reveal.test.tsx` (create it if absent)

**Interfaces:**
- **ركّبها (server).** Both projections carry `lastTeamResultJson: string | null`, shaped `{ teamId: string; correct: boolean; resolvedAt: string }`. It holds no puzzle index, no selection and no answer.
- **ركّبها (frontend).**
  - The adapter returns `correct` or `wrong` with `correctAnswer: ""` and `detail` set to the team name.
  - On a phone it returns `undefined` unless `teamId === ctx.ownTeamId`.
  - On the stage it always returns the moment.
- **Top 5.** As each card's ownership turns face-up in `revealOrder`, call `useRevealCue` with the key `top-5:<entryId>`:
  - a real entry is `correct`, and the card gets `animate-reveal-pop`;
  - a trap is `wrong`, and the card gets `animate-reveal-shake`.
- Remove `top-5` from `REVEAL_EXCEPTIONS` only if the coverage test treats it as handled. Otherwise keep it, with the reason updated to `"per-card reveal lives in top5-result-reveal (spec 6c)"`.

- [ ] **Step 1: Write the failing specs**
  - Backend:
    - `"a team's lock publishes only its verdict"`: the JSON has exactly the three keys.
    - `"the other team's projection carries no selection or answer"`.
  - Frontend:
    - `"rakkibha: a phone of the other team sees nothing"`,
    - `"rakkibha: the stage shows the team and the verdict without an answer"`,
    - `"top-5: each card turning sounds once with its verdict"`.
- [ ] **Step 2: Run and confirm they fail.**
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run.** `reveal-adapter-coverage.test.ts` must now pass. Then run the full frontend suite and `tsc`.

### Task 8: The beat must not cost the next question its time (spec 6e)

**Files:**
- Audit every plugin in `backend/src/modules/live-game-sessions/domain/` that has a beat greater than 0. That is every mechanic except bomb and rakkibha.
- Write the audit table to `ai/workbench/artifacts/2026-12-04-reveal-beat-audit.md`: mechanic, how the next item opens, and whether its deadline starts at or after `resolvedAt + 3000`.
- Fix the offenders in their own plugin, adding a spec per fix.

**Interfaces:**
- Produces: a backend constant `RESOLUTION_REVEAL_MS = 3_000`, exported from a new `backend/src/modules/live-game-sessions/domain/resolution-pacing.ts`. It is the single backend twin of the frontend value, with a comment that names the frontend file. Offenders start the next deadline from `resolvedAt + RESOLUTION_REVEAL_MS`.

- [ ] **Step 1: Write the audit table.** For each mechanic, read where `deadlineAt` is set on the transition into the next item. Note the mechanics that already hold a revealed phase or a host advance: لقطها uses `LAQATHA_REVEAL_SECONDS`, and Closest uses `revealSeconds`. Those pass if their window is at least 3 s.
- [ ] **Step 2: For each offender, write the failing spec** `"<mode>: the next question's deadline starts after the reveal beat"`, and run it to confirm it fails.
- [ ] **Step 3: Implement the offset in each offender.** **If a mechanic would need more than a deadline offset** (a new phase, a host step), stop and report it to the owner.
- [ ] **Step 4: Run the full backend suite** (`npx jest`, never in parallel with another integration run) and `npx tsc --noEmit`. Expected: all green.

### Task 9: Verification and hand-off

- [ ] **Step 1: Run the full suites and type-checks.**
  - Frontend: `npx vitest run` and `npx tsc --noEmit -p .`
  - Backend: `npx jest` and `npx tsc --noEmit`

  Expected: 0 failures. Record the counts.
- [ ] **Step 2: Visual check in a headless browser** (memory rule: no headed browser). Use the existing dev setup, a 390 px phone viewport and a 1280 px stage, and take screenshots of:
  - a correct, a wrong and a nobody reveal,
  - the bomb flash,
  - a reduced-motion run.

  Save them to `ai/workbench/artifacts/`.
- [ ] **Step 3: Update the spec's Status line** to `🚧 IN PROGRESS — implemented locally, not device-tested`. Add the bomb finding from Task 6.
- [ ] **Step 4: Hand-off to the owner.** Report:
  - what is done,
  - the bomb timeout deviation and its reason,
  - the audit table from Task 8,
  - that real-device checks are still open: iPhone Safari (audio unlock, no vibration) and Android with a laptop stage,
  - that nothing is committed,
  - that the roadmap update awaits their word.
