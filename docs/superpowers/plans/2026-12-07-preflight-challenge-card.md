# Preflight Challenge Card Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the animated tutorial on the pre-challenge screen with a static challenge card for all 14 challenges, add the missing decision lines on the phone, and rename «كسر الكومبو» to «ورّطهم».

**Architecture:** One frontend presentation module holds the card copy per mechanic key (the same pattern as `ryo-decision.presentation.ts`). `ChallengePreflight` renders a new `ChallengeCard` in place of `InlineMechanicTutorial`. The other copy changes edit strings in place. The backend, the tutorial endpoints, the admin editor and the DB stay untouched.

**Tech Stack:** Next.js / React, Tailwind, vitest + Testing Library, lucide-react icons.

**Spec:** `docs/superpowers/specs/2026-12-07-preflight-challenge-card-design.md`

## Global Constraints

- Work in `/Users/muath/akwaan-ryo-reveal`. That tree already holds uncommitted RYO staged-reveal work, so leave those changes alone.
- No commit or push without the owner's explicit OK. Each task's last step is a test checkpoint, not a commit.
- Copy is Arabic and must match the spec character for character. That includes «ورّطهم» with its shadda and the Arabic dashes and dots.
- Numbers on screen use the `akwaan-numeral` class, never `tabular-nums`. A guard test enforces this.
- Team colours stay off the preflight surface: no `.surface`, `.solid` or `bg-team-[12]-`. This is enforced by `test/challenge-explainer-colour.test.ts`.
- Command ids such as `arm-combo-break`, phase names, test ids and data fields do not change. Only player-facing text changes.
- Do not run prettier over a whole file: these files are not prettier-clean.
- Mechanic keys (verified): `read-your-opponent`, `bomb`, `closest`, `top-5`, `rakkibha`, `moving-xo`, `combo`, `one-clue`, `laqatha`, `first-note`, `ekshifni`, `la-tahriqha`, `marhala`, `odd-piece`.

## Review Focus

- An unknown mechanic key, such as a new challenge with no card entry, must not crash. The card shows `preflight.challengeName` plus `preflight.description` when present, and no chips. Task 1 and Task 2 add tests for this.
- On a narrow screen (host on a phone, width 375), the three chips wrap onto new lines. They must not clip or overflow. Use `flex-wrap`, with no fixed widths. Task 2 adds a source-level test for this.
- When the room meets a challenge a second time, the card looks identical, and «ذكّرني بالقواعد» and the explainer are gone. Task 2 adds a test.
- While `launching` is true, the start button behaves exactly as today. The card may stay visible. Task 2 adds a test.
- The RYO TV line shows only while the reading team has not locked its decision. It must be absent during the reveal hold (`between_items`). Task 4 adds a test.

---

### Task 1: Card copy module

**Files:**
- Create: `frontend/src/features/live-game-session/match/challenge-card.presentation.ts`
- Test: `frontend/src/test/challenge-card-presentation.test.ts`

**Interfaces:**
- Produces:
  - `export interface ChallengeCardCopy { line: string; chips: readonly [string, string, string] }`
  - `export const CHALLENGE_CARD_COPY: Record<string, ChallengeCardCopy>`
  - `export function challengeCardCopy(key: string): ChallengeCardCopy | undefined`

- [ ] **Step 1: Write the failing test.**
  - `it("has a card for every shipped challenge")`: loop over the 14 keys in Global Constraints. For each, assert that `challengeCardCopy(key)` is defined, `line` is non-empty, and there are 3 non-empty chips.
  - `it("uses the approved copy")`: assert these values exactly:
    - `challengeCardCopy("read-your-opponent")` equals `{ line: "فريق يجاوب، والثاني يخمّن: يعرفون الجواب ولا لا؟", chips: ["قراءة صح = نقطة", "القرار من الجوال", "3 أسئلة"] }`.
    - `challengeCardCopy("combo")!.chips[2]` is `"الخصم يقدر يورّطكم"`.
    - `challengeCardCopy("first-note")!.chips[0]` is `"كل فريق يسمع ثوانيه"`.
  - `it("returns undefined for an unknown key")`: `challengeCardCopy("nope")` is `undefined`.
- [ ] **Step 2: Run the test and confirm it fails.**
  - Run: `cd frontend && npx vitest run src/test/challenge-card-presentation.test.ts`
  - Expected: FAIL, because the module does not exist.
- [ ] **Step 3: Implement the module.**
  - Copy each challenge's sentence and its three chips verbatim from the spec table «نصوص البطاقات», in table order.
  - Map them onto the keys above. Moving XO is `moving-xo`; القطعة الدخيلة is `odd-piece`.
  - Add a one-line doc comment saying this is the only place card copy lives.
- [ ] **Step 4: Run the test and confirm it passes.**
  - Run the same command. Expected: PASS.

### Task 2: ChallengeCard replaces the tutorial on the preflight

**Files:**
- Create: `frontend/src/features/live-game-session/match/components/challenge-card.tsx`
- Modify: `frontend/src/features/live-game-session/match/components/challenge-preflight.tsx`
  - Remove the `InlineMechanicTutorial` import.
  - Remove the `repeat` computation if it ends up unused.
  - Replace the middle `<div className="flex min-h-0 flex-1 flex-col">…</div>` block.
- Modify: `frontend/src/test/unified-preflight.test.tsx`
  - Delete the two `explainer-closed` tests, "names the missing published example…" and "offers a reminder on a repeated encounter…".
  - Delete the now-unused `usePublishedTutorial` mock if nothing else needs it.

**Interfaces:**
- Consumes: `challengeCardCopy(key)` from Task 1.
- Produces: `export function ChallengeCard(props: { challengeKey: string; challengeName: string; description?: string }): JSX.Element`.
  - Root element: `data-testid="challenge-card"`.
  - Chip test id: `data-testid="challenge-card-chip"`.

- [ ] **Step 1: Write the failing tests in `unified-preflight.test.tsx`.**
  - `it("shows the challenge card instead of the tutorial")`:
    - Render the router with `readyPreflight()`. Its `challengeKey` is whatever the fixture uses; set it to `"closest"` if the fixture doesn't already.
    - Assert that `getByTestId("challenge-card")` contains the closest line «قرّبوا من الجواب: رقم، لون، تقليد صوت، أو موضع بين طرفين.».
    - Assert there are 3 `challenge-card-chip` elements.
    - Assert that `queryByTestId("explainer-closed")` is null.
    - Assert that `preflight-start` is enabled.
  - `it("shows the same card on a repeated encounter")`:
    - Mark `positions[0].status = "completed"`.
    - Assert that the card is present and that `queryByRole("button", { name: "ذكّرني بالقواعد" })` is null.
  - `it("falls back to the name and description for an unknown challenge")`:
    - Use `challengeKey: "unknown-x"` and `description: "كل فريق يرسل تقديره"`.
    - Assert that the card contains the description text and has 0 chips.
  - `it("keeps the start button behaviour while launching")`:
    - Render with `launching` true.
    - Assert that `preflight-start` has `aria-busy="true"` and the text «نبدأ الحين…».
- [ ] **Step 2: Write the failing source-level test for wrapping.**
  - Add it to `frontend/src/test/challenge-card-presentation.test.ts`.
  - Read `challenge-card.tsx` and assert that it contains `flex-wrap`.
- [ ] **Step 3: Run the tests and confirm they fail.**
  - Run: `cd frontend && npx vitest run src/test/unified-preflight.test.tsx src/test/challenge-card-presentation.test.ts`
  - Expected: the new tests FAIL.
- [ ] **Step 4: Implement `ChallengeCard` and wire it in.**
  - Layout: the challenge name in `font-display text-display font-black`, the line in `text-h3`, then a `flex flex-wrap justify-center gap-3` row of sticker chips.
  - Chips use `STICKER.small` from `@/components/akwaan/sticker` with navy borders, each with a lucide icon (`Trophy`, `Smartphone`, `Sparkles`).
  - Centre the card in the freed `flex-1` area.
  - When `challengeCardCopy` returns undefined, render the name, plus `description` if present, and no chips.
  - In `ChallengePreflight`, pass `challengeKey={preflight.challengeKey}`, `challengeName`, and `description` when present.
- [ ] **Step 5: Run the tests and confirm they pass.**
  - Run the Step 3 command plus `src/test/challenge-explainer-colour.test.ts src/test/semantic-colour-scope.test.ts`.
  - Expected: all PASS.

### Task 3: Phone decision lines (bomb, one-clue)

**Files:**
- Modify: `frontend/src/features/live-game-session/components/bomb-holder-setup.tsx:130-132`
  - In the picker `<header>`, add a new `<p>` above the existing «تقدر تختار نفسك…» line.
- Modify: `frontend/src/features/live-game-session/components/one-clue-gameplay-panel.tsx:241`
  - Inside the `phone` branch, add a `<p data-testid="one-clue-phone-lock-hint">` as the first child of `one-clue-answer-controls`.
- Test: the existing bomb and one-clue mobile tests. Find them with `grep -ln "bomb-holder-picker\|one-clue-answer-controls" frontend/src/test`.

**Interfaces:** none.

- [ ] **Step 1: Write the failing tests.**
  - Bomb picker test: `expect(getByTestId("bomb-holder-picker")).toHaveTextContent("اللي تختارونه يجاوب لحاله، وساعتكم تمشي وهو يفكر.")`
  - One-clue phone test: `expect(getByTestId("one-clue-phone-lock-hint")).toHaveTextContent("عندكم محاولة وحدة. كل ما استنيتوا دليل، قلّت النقاط.")`
- [ ] **Step 2: Run the tests and confirm they fail.**
- [ ] **Step 3: Add the two lines.**
  - Use the same `text-small font-bold` style as the neighbouring helper text.
  - The rule is verified: `ONE_CLUE_VALUES = [5, 4, 3, 2, 1]`, so an earlier clue is worth more.
- [ ] **Step 4: Run the tests and confirm they pass.**
- [ ] **Step 5: Audit the other 12 phone panels.**
  - Files: the `*-gameplay-panel.tsx` files, `top5-panel.tsx`, `rakkibha-panel.tsx`, `marhala-phone-panel.tsx` and `moving-xo-phone-panel.tsx`, all under `frontend/src/features/live-game-session/components/`.
  - Look for any decision control (any choice other than typing the answer) that has no helper line above it.
  - Write NO new copy. Return the list to the owner: file:line, the decision, and the text shown there now.

### Task 4: RYO rule line on the TV

**Files:**
- Modify: `frontend/src/features/live-game-session/components/ryo-gameplay-panel.tsx`
  - Add the line right after the `ryo-lock-indicators` block, around line 788.
- Test: `frontend/src/test/ryo-gameplay-panel.test.tsx`

**Interfaces:** none.

- [ ] **Step 1: Write the failing tests.**
  - `it("tells the room how the read scores while the reading team decides")`:
    - Render the TV panel with the decision unlocked.
    - Assert `getByTestId("ryo-tv-rule")` has the text «تتوقعون إنهم يعرفون الجواب؟ قراءة صح +1، غلط −1.».
  - `it("drops the rule line once the read is locked")`: assert `queryByTestId("ryo-tv-rule")` is null.
  - `it("drops the rule line during the reveal hold")`: with `modeState.phase === "between_items"`, assert it is null.
- [ ] **Step 2: Run the tests and confirm they fail.**
  - Run: `cd frontend && npx vitest run src/test/ryo-gameplay-panel.test.tsx`
- [ ] **Step 3: Render the line.**
  - Condition: `!decisionLocked`, and the phase is not `between_items`.
  - Wrap `+1` and `−1` in `<bdi dir="ltr" className="akwaan-numeral">`.
  - Render it only on the non-phone panel. The phone already has its own copy.
- [ ] **Step 4: Run the tests and confirm they pass.**

### Task 5: Rename «كسر الكومبو» to «ورّطهم»

**Files:**
- Modify: `frontend/src/features/live-game-session/components/combo-gameplay-panel.tsx`
  - The strings are at lines 274, 353, 365, 429, 432, 628, 880 and its subline, 936, 940-941, 954, 971 and 985.
- Modify: `frontend/src/features/live-game-session/match/combo.presentation.ts:240`
- Modify: `frontend/src/features/live-game-session/match/components/combo-result-recap.tsx:84-85`
- Test:
  - `frontend/src/test/combo-mobile-controller.test.tsx`
  - `frontend/src/test/combo-challenge-result.test.tsx`
  - `frontend/src/test/combo-gameplay.test.tsx`

**Interfaces:** none.

- [ ] **Step 1: Update the tests to the new copy.**
  - In the three tests, replace every expectation on the old strings with the new strings from the spec table «الكومبو: اسم جديد». The mapping:

| Old | New |
|---|---|
| `كسر الكومبو` (title on the opponent's phone) | `ورّطهم` |
| `لو جاوبوا هالسؤال صح ينمنعون من التثبيت وينجبرون على سؤال زيادة. ما يدرون إنكم فعّلتوه إلا بعد ما يجاوبون.` | `لو جاوبوا هالسؤال صح، ما يقدرون يثبّتون، وينجبرون على سؤال زيادة: صح +2، غلط يروح رصيدهم كله. ما يدرون إلا بعد ما يجاوبون.` |
| `فعّل الكسر على هالسؤال` / `فعّل كسر الكومبو` | `ورّطهم` |
| `فعّلتوا الكسر. ننتظر إجابتهم…` | `ورّطتوهم. ننتظر إجابتهم…` |
| `فعّلتوا الكسر. يبان لهم بس لو جاوبوا هالسؤال صح.` | `ورّطتوهم. يبان لهم بس لو جاوبوا هالسؤال صح.` |
| `كسر الكومبو!` | `تورّطتوا!` |
| `{breaker} قفّل عليكم التثبيت` | `{breaker} ورّطكم: ما فيه تثبيت هالمرة` |
| `كسر الكومبو عند الخصم` | `الخصم يقدر يورّطكم` |
| `` ` · ${breaker} كسر الكومبو` `` | `` ` · ${breaker} ورّطهم` `` |
| `انكسر الكومبو` (in all three files) | `تورّطوا وراح الرصيد` |
| `` `كسره ${team}` `` (in the recap) | `` `ورّطهم ${team}` `` |

  - The «نفعّله…» sending state becomes «نورّطهم…».
- [ ] **Step 2: Run the tests and confirm they fail.**
  - Run: `cd frontend && npx vitest run src/test/combo-mobile-controller.test.tsx src/test/combo-challenge-result.test.tsx src/test/combo-gameplay.test.tsx`
- [ ] **Step 3: Apply the mapping in the three source files.**
- [ ] **Step 4: Run the tests and confirm they pass. Then check for leftovers.**
  - Run: `grep -rn "كسر" frontend/src/features/live-game-session`
  - Expected: no player-facing combo copy is left. Code comments and identifiers may stay.

### Task 6: Full verification

- [ ] **Step 1:** `cd frontend && npx tsc --noEmit -p .`. Expected: no output.
- [ ] **Step 2:** `cd frontend && npx vitest run`. Expected: every file passes. Today's baseline is 223 files and 2509 tests, plus the new ones.
- [ ] **Step 3:** `cd frontend && npx eslint <changed files>`. Expected: no new errors.
- [ ] **Step 4:** Report to the owner. Describe what changed and the test counts. Say that nothing was checked on a real TV or phone. Ask before any commit.
