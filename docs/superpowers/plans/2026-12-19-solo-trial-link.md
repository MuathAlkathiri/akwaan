# Solo Trial Link Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A public page, `playakwaan.com/try`, where one person on a phone plays three short challenges against a pre-written opponent called «معذه» and shares the result.

**Architecture:** A new self-contained feature, `frontend/src/features/solo-trial/`. A versioned pack file holds every question and every opponent move; pure functions score it; a reducer runs the session; thin screens reuse the real Match's phone screens and board. Nothing creates a Match. The only backend addition is a small module of anonymous daily counters.

**Tech Stack:** Next.js 15, React 18, Tailwind, Vitest + Testing Library, Playwright; NestJS, Mongoose, Jest.

**Spec:** `docs/superpowers/specs/2026-12-19-solo-trial-link-design.md` (Arabic, approved by the owner 2026-12-19). Read both. Both files are untracked in `/Users/muath/akwaan`; copy them into the worktree first.

## Global Constraints

- Branch from `origin/staging`, then merge `origin/main` into the branch before opening a PR. PR base is `staging`. Never push to or force-push `staging`. Do not merge without the owner's go-ahead.
- Do not edit `GAME_NEW_SYSTEM_ROADMAP.md`. No scripts or reports in the repository root.
- Player copy is Saudi dialect, **singular** («وش تختار؟», not «وش تختارون؟»). No «فريق» and no «عيونكم على الشاشة» anywhere in the trial.
- The existing Match must look and behave exactly as before. Every prop added to a shared component is optional and defaults to today's behaviour.
- No AI, no account, no Match, no balance, no cookies. Answers may be in the page: there are no prizes.
- Difficulty choices show سهل / متوسط / صعب, the dice range and the reachable stations. **Never the game's name.**
- Game pictures and sound appear only inside an opened question: not on the intro, link preview, tweet or share card. No game logos.
- The intro shows «معذه خصم تجريبي، وحركاته نفسها للكل». The result screen shows «أسئلة من محبين الألعاب، وما لها علاقة رسمية بالشركات المالكة».
- Clocks: colour shown 3 s, then 15 s to choose; RYO 20 s; level choice 10 s, then متوسط; stage question 15 s.
- Opponent name, pack title and game names live only in the pack file, never in components or rules.
- Use `font-play` for UI and `font-question` for questions and choices. Run Prettier and ESLint only on files you changed. `npm run lint` in `backend` rewrites every file: use `npx eslint <files>`.

## Review Focus

1. **Phone locked or Twitter left mid-question:** the clock stops and resumes with the same time left; it never expires while hidden. (Task 3)
2. **A double tap on an answer, the die or «ثبّتها»:** one answer, one move, one finished challenge. (Task 3)
3. **Stored progress from an older pack version, corrupt JSON, or storage blocked in Twitter's browser:** the trial starts fresh and never crashes. (Task 3)
4. **A picture or clip that fails to load:** the clock has not started; the player gets «حاول مرة ثانية» and then the text alternate. (Task 8)
5. **Counter endpoint down, slow or returning 429:** play and sharing are unaffected and nothing is shown. (Task 10)

## File Map

| File | Responsibility |
|---|---|
| `solo-trial/pack.ts` | Pack types and `validateTrialPack` |
| `solo-trial/packs/games-1.ts`, `packs/index.ts` | The approved content; lookup and current pack |
| `solo-trial/rules.ts` | Pure scoring of the three challenges and the result |
| `solo-trial/session.ts`, `storage.ts`, `use-trial-clock.ts` | Reducer, saved progress and first result, pausable clock |
| `solo-trial/challenges/*.tsx` | One module per challenge |
| `solo-trial/drawings.tsx`, `trial-media.tsx` | Own colour drawings; preloaded picture and clip |
| `solo-trial/trial-page.tsx`, `result-screen.tsx`, `trial-card-image.ts` | Page flow, result, share picture |
| `solo-trial/track.ts` | Anonymous counters client |
| `app/try/page.tsx`, `app/try/[packId]/page.tsx` | Routes and metadata |
| `backend/src/modules/trial-counter/` | Counter endpoint |

`solo-trial/` is short for `frontend/src/features/solo-trial/`. Tests sit beside the code as `*.test.ts(x)`.

---

### Task 1: The pack

**Files:** Create `pack.ts`, `packs/games-1.ts`, `packs/index.ts`, `pack.test.ts` in `frontend/src/features/solo-trial/`.

**Interfaces — Produces:**

```ts
export type TrialLevel = "easy" | "medium" | "hard";
export interface TrialQuestion {
  id: string;
  game: string;                      // shown above the question, never on a choice
  prompt: string;
  options: { id: string; label: string }[];   // exactly 4, in display order
  correctOptionId: string;
  media?: { type: "image" | "audio"; url: string; alt: string };
  alternate?: TrialQuestion;         // text only; required when media is set
}
export interface ColourItem { id: string; prompt: string; drawing: "car" | "boot" | "controller"; hue: number; opponentHue: number }
export type RyoTurn =
  | { by: "player"; question: TrialQuestion; opponentRead: "trust" | "steal" }
  | { by: "opponent"; question: TrialQuestion; opponentLine: string; opponentOptionId: string };
export interface RaceBoard { length: number; rowLength: number; boosts: Record<number, number>; traps: Record<number, number> }
export interface RaceTurn { questions: Record<TrialLevel, TrialQuestion>; dice: Record<TrialLevel, number>; opponent: { level: TrialLevel; correct: boolean } }
export type TrialChallenge =
  | { kind: "colour"; world: string; items: ColourItem[] }
  | { kind: "ryo"; world: string; turns: RyoTurn[] }
  | { kind: "race"; world: string; board: RaceBoard; bands: Record<TrialLevel, { min: number; max: number }>; turns: RaceTurn[] };
export interface TrialPack { id: string; version: number; title: string; opponent: { name: string }; challenges: TrialChallenge[] }
export function validateTrialPack(pack: TrialPack): string[];   // empty = valid
// packs/index.ts
export const CURRENT_TRIAL_PACK: TrialPack;
export function trialPackById(id: string): TrialPack | undefined;
```

In RYO, `trust` is the doubting read and `steal` is the confident one (the repository's existing vocabulary).

- [ ] **Step 1: Write the failing tests**

```ts
it.each(ALL_TRIAL_PACKS)("$id is valid", (pack) => expect(validateTrialPack(pack)).toEqual([]));
it("games-1 holds the approved shape", () => {
  expect(games1).toMatchObject({ id: "games-1", version: 1, opponent: { name: "معذه" } });
  expect(games1.challenges.map((c) => c.kind)).toEqual(["colour", "ryo", "race"]);
});
```

Also one test per validator rule, each cloning `games1`, breaking one thing and expecting exactly one message: correct option missing from the options; not 4 options; duplicate question id; opponent option not among the options; die outside its band; media without an alternate; alternate with media; a boost or trap leaving the board; hue outside 0–359. Add one that gives all nine race questions their correct answer in the same position and expects a message.

- [ ] **Step 2:** Run `cd frontend && npx vitest run src/features/solo-trial/pack.test.ts`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement the types, the validator and the pack.** Export `ALL_TRIAL_PACKS` from `packs/index.ts`. Copy prompts, options, opponent lines and hues verbatim from spec §8. The spec lists the correct option first; shuffle the display order by hand so correct answers are spread across all four positions. Race values:

```ts
board: { length: 10, rowLength: 5, boosts: { 3: 6 }, traps: { 9: 4 } },
bands: { easy: { min: 1, max: 2 }, medium: { min: 2, max: 3 }, hard: { min: 3, max: 4 } },
// dice by turn:     easy 1,2,2 · medium 3,2,2 · hard 3,4,4
// opponent by turn: hard wrong · hard right · easy right
```

RYO turn 1 `opponentRead: "trust"`, turn 3 `"steal"`; turn 2's opponent picks 75 (wrong), turn 4's picks أتريوس (right).

Media and text alternates (correct answer first, shuffle these too):

| Question | Media URL | Alternate |
|---|---|---|
| race t3 easy | `/try/games-1/cod-map.webp` | «خريطة صغيرة مشهورة بنزالات 1 ضد 1، وش اسمها؟» Rust، Terminal، Scrapyard، Afghan |
| race t1 medium | `/try/games-1/fifa-neuer.webp` | «مين كان على غلاف FIFA 17؟» ماركو رويس، كريستيانو رونالدو، ميسي، نيمار |
| race t2 medium | `/try/games-1/cod-weapon.webp` | «وين أول ظهور لخريطة Nuketown؟» Black Ops، Black Ops 2، Modern Warfare 2، World at War |
| race t3 medium | `/try/games-1/gta-cal.webp` | «مين مخلّي جيسون يسكن عنده بدون إيجار؟» براين، كال، راؤول، بوبي آيك |
| race t1 hard | `/try/games-1/cod-announcer.mp3` | «مين فيهم أول ظهور له في Black Ops 4؟» Ajax، Ruin، Nomad، Firebreak |
| race t2 hard | `/try/games-1/gta-boobie.webp` | «منطقة Grassrivers في GTA 6 مستوحاة من أي مكان حقيقي؟» إيفرغليدز، الأمازون، بحيرة تاهو، دلتا المسيسيبي |
| race t3 hard | `/try/games-1/fifa-mendes.webp` | «مبابي في FIFA 17، كم كان تقييمه؟» 71، 64، 78، 83 |

- [ ] **Step 4:** Run the test again. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(trial): add the solo trial pack and its validator`.

### Task 2: The rules

**Files:** Create `rules.ts`, `rules.test.ts`.

**Interfaces — Consumes:** Task 1 types; `hueDistance(a, b)` from `@/features/live-game-session/closest-colour`. **Produces:**

```ts
export type Side = "player" | "opponent";
export type ChallengeResult = { winner: Side | null; points: number; max: number };
export function scoreColourItem(item: ColourItem, playerHue: number | null): { winner: Side | null; points: number };
export function scoreRyoTurn(turn: RyoTurn, choice: string | null): { player: number; opponent: number; right: boolean };
export function raceMove(board: RaceBoard, from: number, die: number): { landing: number; final: number };
export function opponentPath(challenge: Extract<TrialChallenge, { kind: "race" }>): number[]; // position after each turn
export function colourResult(items: ColourItem[], hues: (number | null)[]): ChallengeResult;  // max 30
export function ryoResult(turns: RyoTurn[], choices: (string | null)[]): ChallengeResult;     // max 40
export function raceResult(board: RaceBoard, player: number, opponent: number): ChallengeResult; // max 30
export interface TrialResult { wins: { player: number; opponent: number }; winner: Side | null; score: number; max: number }
export function trialResult(results: ChallengeResult[]): TrialResult;
```

`choice` is an option id on the player's turn, `"trust"` or `"steal"` on the opponent's, and `null` on timeout (wrong answer or wrong read).

- [ ] **Step 1: Write the failing tests** against `games1`:

```ts
expect(scoreColourItem(car, 285)).toEqual({ winner: "player", points: 10 });
expect(scoreColourItem(car, 305)).toEqual({ winner: null, points: 8 });        // both 20 away
expect(scoreColourItem(car, null)).toEqual({ winner: "opponent", points: 0 });
expect(scoreColourItem(car, 105).points).toBe(0);                               // never negative
expect(scoreColourItem({ ...car, hue: 355, opponentHue: 300 }, 5).points).toBe(9); // wraps
expect(ryoResult(turns, PERFECT)).toEqual({ winner: "player", points: 40, max: 40 });
expect(ryoResult(turns, [null, null, null, null])).toEqual({ winner: "opponent", points: 0, max: 40 });
expect(raceMove(board, 1, 2)).toEqual({ landing: 3, final: 6 });
expect(raceMove(board, 5, 4)).toEqual({ landing: 9, final: 4 });
expect(raceMove(board, 8, 4)).toEqual({ landing: 10, final: 10 });
expect(opponentPath(race)).toEqual([1, 5, 7]);
expect(raceResult(board, 10, 7)).toEqual({ winner: "player", points: 30, max: 30 });
expect(raceResult(board, 7, 7)).toEqual({ winner: null, points: 20, max: 30 });
expect(trialResult([p(24), p(30), o(20)])).toMatchObject({ wins: { player: 2, opponent: 1 }, winner: "player", score: 74, max: 100 });
```

(`p` and `o` build results won by each side.) For RYO, also assert all four per-turn outcomes: a right read gives the reader +1; a wrong read −1; a correct answer that was doubted gives the answerer +1. Enumerate all 27 × 8 race paths and assert wins of 0 %, 0 %, 37 % and 85 % (rounded) for 0, 1, 2 and 3 correct answers: this pins the approved difficulty.

- [ ] **Step 2:** Run it. Expected: FAIL.
- [ ] **Step 3:** Implement. Colour points per item: `Math.max(0, Math.round(10 * (1 - distance / 90)))`. Race points: `Math.round(30 * (position - 1) / (board.length - 1))`. A boost or trap is followed once, never chained.
- [ ] **Step 4:** Run it. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(trial): score the three trial challenges`.

### Task 3: Session, storage and clock

**Files:** Create `session.ts`, `storage.ts`, `use-trial-clock.ts` and a test for each.

**Interfaces — Produces:**

```ts
export type TrialState =
  | { step: "intro"; results: ChallengeResult[] }
  | { step: "brief" | "playing"; index: number; results: ChallengeResult[] }
  | { step: "result"; results: ChallengeResult[] };
export type TrialAction =
  | { type: "start" } | { type: "resume"; results: ChallengeResult[] }
  | { type: "play" } | { type: "finish"; index: number; result: ChallengeResult } | { type: "replay" };
export function trialReducer(challengeCount: number): (state: TrialState, action: TrialAction) => TrialState;

export interface TrialSave { progress: ChallengeResult[] | null; first: TrialResult | null }
export function readTrialSave(pack: TrialPack): TrialSave;
export function saveProgress(pack: TrialPack, results: ChallengeResult[] | null): void;
export function saveFirstResult(pack: TrialPack, result: TrialResult): TrialResult; // returns the stored first one

export function useTrialClock(options: { durationMs: number; running: boolean; onExpire: () => void }):
  { seconds: number; fraction: number };
```

Storage key: `akwaan:trial:<id>:v<version>`.

- [ ] **Step 1: Write the failing tests**
  - Reducer: the full path intro → brief 0 → playing 0 → brief 1 → … → result. `finish` with an `index` other than the current one, or outside `playing`, returns the same state (double tap). `resume` with one saved result lands on `brief` 1.
  - Storage: round trip; a second `saveFirstResult` returns the first result unchanged; another version, corrupt JSON, results of the wrong length, and a throwing `localStorage` all read as `{ progress: null, first: null }` without throwing.
  - Clock (fake timers): 15 s counts 15 → 0 and calls `onExpire` once; 5 s pass, `document.hidden` becomes true for 60 s, then false: 10 s remain and it has not expired; `running: false` never starts.
- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** Implement. The clock keeps `remainingMs` and a start timestamp, and settles on `visibilitychange`. A new question gets a fresh clock by React `key`.
- [ ] **Step 4:** Run them. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(trial): run and save a trial session`.

### Task 4: The stage board accepts a smaller board

**Files:**
- Modify: `frontend/src/features/live-game-session/match/marhala.presentation.ts`, `match/components/marhala-board.tsx`
- Test: `frontend/src/test/marhala-board.test.tsx`

**Interfaces — Produces:**

```ts
export interface MarhalaBoardSpec { length: number; rowLength: number; boosts: Readonly<Record<number, number>>; traps: Readonly<Record<number, number>> }
export const MARHALA_BOARD_SPEC: MarhalaBoardSpec;                        // today's 21 stations
export function marhalaBoardTiles(spec: MarhalaBoardSpec): MarhalaTile[]; // MARHALA_BOARD = this of the default
export function marhalaStationPoint(position: number, spec?: MarhalaBoardSpec): { x: number; y: number };
export function marhalaPossibleLandings(from: number, range: { min: number; max: number }, finish?: number): number[];
// MarhalaBoard gains `spec?: MarhalaBoardSpec`
```

`RaceBoard` from Task 1 is structurally the same type and is passed straight in.

- [ ] **Step 1:** Before changing anything, add a test that renders `<MarhalaBoard>` with no `spec` and snapshots the SVG markup. Run it and commit the snapshot: it is the proof that the Match's board does not change.
- [ ] **Step 2: Write the failing test** for the short board: 10 `[data-station]`, station 10 `data-kind="finish"`, exactly `[data-route="boost-3-6"]` and `[data-route="trap-9-4"]`, station 6 directly above station 5 (same x), and `viewBox="-74 -136 750 412"`.
- [ ] **Step 3:** Run `npx vitest run src/test/marhala-board.test.tsx`. Expected: only the new test fails.
- [ ] **Step 4:** Implement. `TRACK`, `CHEVRONS`, `LAST_X`, `BOTTOM_Y`, the finish check and the viewBox become functions of `spec`, memoised per render. viewBox width is `150 * (rowLength - 1) + 150` and height `214 * (rows - 1) + 198`, which gives today's `1050 × 626` for the default.
- [ ] **Step 5:** Run every `src/test/marhala-*.test.tsx`. Expected: all PASS, snapshot unchanged.
- [ ] **Step 6:** Commit: `refactor(marhala): let the board draw any serpentine`.

### Task 5: Singular wording on the shared phone screens

**Files:**
- Modify: `components/marhala-phone-screen.tsx`, `components/ryo-phone-screen.tsx`, `components/closest-phone-screen.tsx` under `frontend/src/features/live-game-session/`
- Test: create `frontend/src/test/solo-phone-copy.test.tsx`

**Interfaces — Produces (all optional; defaults are today's strings):**

```ts
MarhalaPhoneLevel:  copy?: { standing: (n: number) => string; question: string; hint: string }
MarhalaPhoneThrow:  copy?: { stamp: string; rolled: (n: number) => string; range: (min: number, max: number) => string; throw: string }
MarhalaPhoneMoved:  stamps?: Partial<Record<"up" | "down" | "plain" | "miss" | "finish", string>>
RyoPhoneRead:       copy?: { title: ReactNode; decisions: Record<"trust" | "steal", { label: string; line: ReactNode }> }; line?: ReactNode  // line: the opponent's sentence, under the title
ClosestPhonePointer: lockLabel?: string
```

- [ ] **Step 1: Write the failing tests:** with each override the new string is shown and the old one is absent; without it, today's string is shown («وش تختارون؟», «ارموا النرد», «ثبّتوا اللون», «متأكد منهم»).
- [ ] **Step 2:** Run. Expected: the override cases FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run the new test with the existing `marhala-*`, `ryo-*` and `closest-*` tests. Expected: PASS.
- [ ] **Step 5:** Commit: `refactor(match): let phone screens take singular wording`.

### Task 6: «تذكّر اللون»

**Files:** Create `drawings.tsx`, `challenges/colour-challenge.tsx`, `challenges/colour-challenge.test.tsx`.

**Interfaces — Produces** the contract every challenge shares:

```ts
export interface ChallengeProps<C extends TrialChallenge> {
  challenge: C; opponentName: string; onFinish: (result: ChallengeResult) => void;
}
export function ColourChallenge(props: ChallengeProps<Extract<TrialChallenge, { kind: "colour" }>>): JSX.Element;
export function TrialDrawing({ drawing, fill }: { drawing: ColourItem["drawing"]; fill: string }): JSX.Element;
```

- [ ] **Step 1: Write the failing test** (fake timers): the drawing has `hueColour(285)` for 3 s, then `#B9BDC9`, and the pointer appears; choosing and pressing «ثبّتها» shows both colours, the right one and who was nearer; «التالي» opens item 2; after item 3 `onFinish` is called once with `max: 30`. A timeout uses the pointer's value if it was moved, otherwise `null`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement with `ClosestPhonePointer form="hue"` and the existing hue helpers. Draw the three objects as original SVG in the game's style (navy outline `#1B173B`, hard shadow): an open-top car, a football boot, a controller. No brand, logo or real kit.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(trial): play the colour challenge alone`.

### Task 7: «اقرأ خصمك»

**Files:** Create `challenges/ryo-challenge.tsx` and its test.

**Interfaces — Consumes:** `ChallengeProps`, `scoreRyoTurn`, `ryoResult`, `useTrialClock`, `RyoPhoneChoose`, `RyoPhoneRead`. **Produces:** `RyoChallenge(props: ChallengeProps<…"ryo">)`.

- [ ] **Step 1: Write the failing test:** turns alternate player, opponent, player, opponent; the opponent's line is visible on turn 2; the read buttons say «متأكد منه» and «شاك فيه»; the opponent's answer is not in the document before the player decides; each reveal shows the right answer, the opponent's read or answer, and both points; a timeout counts as wrong; `onFinish` fires once with `points: 40` for perfect play.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. Player-turn reveals say «{name} كان شاك فيك» or «{name} كان متأكد منك».
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(trial): read a scripted opponent`.

### Task 8: «المرحلة» and question media

**Files:** Create `trial-media.tsx`, `challenges/race-challenge.tsx` and a test for each.

**Interfaces — Produces:**

```ts
export function TrialMedia(props: { media: NonNullable<TrialQuestion["media"]>; onReady: () => void; onGiveUp: () => void }): JSX.Element;
export function RaceChallenge(props: ChallengeProps<Extract<TrialChallenge, { kind: "race" }>>): JSX.Element;
```

Use plain `<img>` and `<audio>` here: `getMediaUrl` would send `/try/...` to the backend.

- [ ] **Step 1: Write the failing tests**
  - Media: a picture calls `onReady` on load. A clip calls it when it first starts playing, after the player's tap, and offers «إعادة». On error, «حاول مرة ثانية» reloads; a second failure calls `onGiveUp`.
  - Race: the level screen shows three levels and no `question.game` text; turn 1 stations are easy 2–3, medium 3–4, hard 4–5, with 3 marked as a ladder; 10 s without a choice picks متوسط; the 15 s clock does not run before `onReady`; `onGiveUp` shows the alternate; a right answer offers the die and moves by the pack's number; a wrong one stays; the opponent then moves to 1, 5, 7; reaching 10 ends the race at once; `onFinish` fires once.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. Order per turn: board → level → question → answer → die → move → opponent's move. Draw the board with `MarhalaBoard spec={challenge.board}`, player slot `"1"`, opponent slot `"2"`, and the Match's own step, ladder and slide durations. Honour `usePrefersReducedMotion`. Preload every media file in the pack while the race's brief is on screen.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(trial): race on the short stage board`.

### Task 9: Result and sharing

**Files:** Create `result-screen.tsx`, `trial-card-image.ts` and tests. Modify `frontend/src/lib/share.ts`, and `match/result-card-image.ts` only to export its existing drawing helpers.

**Interfaces — Produces:**

```ts
export function trialShareText(result: TrialResult, opponentName: string): string;
export function renderTrialCardPng(input: { result: TrialResult; opponentName: string; siteLabel: string }): Promise<Blob | null>;
export function ResultScreen(props: { pack: TrialPack; result: TrialResult; shared: TrialResult; onReplay: () => void; onEvent: (event: TrialEvent) => void }): JSX.Element;
// shareImageOrDownload gains url?: string. When set, files cannot be shared and nothing is downloaded:
// it falls back to shareOrCopy({ title, text, url }) and may return "copied".
```

`result` is this run; `shared` is the first run on this device. The card and text always use `shared`. `TrialEvent` is defined in Task 10; create `track.ts` here with the type and a no-op `trackTrial`.

Share text (url on its own line, `https://playakwaan.com/try/<packId>?from=friends`):
- win: «غلبت معذه 2-1 وجبت 78 من 100. تقدر عليه؟»
- loss: «معذه غلبني 2-1 وجبت 54 من 100. تقدر عليه؟»
- tie: «تعادلت مع معذه 1-1 وجبت 66 من 100. تقدر عليه؟»

- [ ] **Step 1: Write the failing tests:** the three texts; the share url; a replay with a better score still shares the first result; «احفظ الصورة» downloads; «العبها مع أصحابك» opens a panel with «تحتاجون شاشة كبيرة وجوالاتكم», «ابدأ الحين» linking to `/`, and «أرسلها للقروب»; the disclaimer is shown; existing callers of `shareImageOrDownload` without `url` behave as before.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. The card is 1080×1350 in the Match card's style: headline, score out of 100, the two mascots, `playakwaan.com/try`. No question, answer or game picture.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(trial): show and share the trial result`.

### Task 10: Anonymous counters

**Files:**
- Create: `backend/src/modules/trial-counter/` with `trial-counter.module.ts`, `trial-counter.controller.ts`, `trial-counter.repository.ts`, `trial-counter.schema.ts`, `trial-counter.domain.ts` and specs; `backend/src/scripts/report-trial-counters.ts`; `solo-trial/track.test.ts`
- Modify: `backend/src/app.module.ts`, `solo-trial/track.ts`

**Interfaces — Produces:**

```ts
export const TRIAL_EVENTS = ["open", "start", "finish-1", "finish-2", "finish-3", "complete", "share", "with-friends"] as const;
export const TRIAL_SOURCES = ["x", "snap", "tiktok", "instagram", "whatsapp", "friends", "other"] as const;
// POST /trial-counters  { packId, version, source, event } → 204
// collection trial_counters: { day: "YYYY-MM-DD" (Asia/Riyadh), packId, version, source, event, count }
// frontend/src/features/solo-trial/track.ts
export type TrialEvent = (typeof TRIAL_EVENTS)[number];
export function trialSource(search: string): TrialSource;      // unknown or missing → "other"
export function trackTrial(pack: TrialPack, source: TrialSource, event: TrialEvent): void; // never throws, never awaited
```

- [ ] **Step 1: Write the failing backend specs:** a valid body increments one row with `$inc` and upsert on the five keys; 22:30 UTC counts for the next day in Riyadh; an unknown event is 400; an unknown source is stored as `other`; `packId` must match `/^[a-z0-9-]{1,40}$/` and `version` be an integer 1–999; more than 60 requests a minute from one IP gives 429; the stored document has no IP, user agent or identifier.
- [ ] **Step 2: Write the failing frontend test:** `trackTrial` posts with `keepalive: true`; a rejected fetch, a 429 and a missing `fetch` are all silent.
- [ ] **Step 3:** Run both. Expected: FAIL.
- [ ] **Step 4:** Implement. Limit by `clientIp` with a local limiter shaped like `PublicJoinRateLimiter`; throw Nest's `HttpException` with 429, not a live-session error. Add a unique index on the five keys. The report script takes `--days N` (default 7), is read-only and prints one table per pack.
- [ ] **Step 5:** Run the specs, then regenerate the API contract: `npm run api:openapi` in `backend`, `npm run api:generate` in `frontend`. Expected: PASS; the only contract change is the new endpoint.
- [ ] **Step 6:** Commit: `feat(trial): count trial plays without identifying anyone`.

### Task 11: The page

**Files:**
- Create: `trial-page.tsx`, `trial-page.test.tsx`, `frontend/src/app/try/page.tsx`, `frontend/src/app/try/[packId]/page.tsx`, `frontend/src/app/try/opengraph-image.png`, `frontend/e2e/solo-trial.spec.ts`
- Modify: `frontend/src/components/layout/index.tsx`, `frontend/src/app/sitemap.ts`

**Interfaces — Produces:** `TrialPage({ pack }: { pack: TrialPack })`; `isTrialPath(pathname: string): boolean` (`/try` and `/try/...`, not `/tryout`).

- [ ] **Step 1: Write the failing tests**
  - Intro shows «تقدر على معذه؟», «3 تحديات، بدون تسجيل», «ابدأ», the scripted-opponent line and no game picture. A full run with mocked challenge modules reaches the result. Saved progress offers «كمّل» and «من البداية». Each event fires once per run.
  - Layout: `/try` renders no site header, footer or background. An unknown pack id is a 404.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. Map `challenge.kind` to its module in one record, so a new kind is one line. Each brief is one sentence plus «يلا». The frame is `100dvh`, at most 430 px wide and centred on a computer. Every screen fits 390×844 and 360×640 without scrolling. Read `?from=` once on mount.
- [ ] **Step 4:** Metadata: title «تقدر على معذه؟», description «3 تحديات سريعة على جوالك، بدون تسجيل.», canonical `/try/<packId>`. The 1200×630 preview picture uses only Akwaan's mascots, logo and wording. Add `/try` to the sitemap.
- [ ] **Step 5:** Write the Playwright spec (390×844, backend requests aborted): a full perfect run ends on «غلبت معذه 3-0» and 100; a reload after challenge 1 offers «كمّل». Run both suites, `npm run typecheck` and `npm run build`. Expected: PASS.
- [ ] **Step 6:** Commit: `feat(trial): open the solo trial at /try`.

### Task 12: Pictures and the clip

**Blocked until the owner approves downloading the files below.** Tasks 1–11 do not need them: the text alternates play instead.

**Files:** Create the seven files in `frontend/public/try/games-1/` and `frontend/public/try/games-1/SOURCES.md` (file, source URL, date, edits).

| File | Source | Edit |
|---|---|---|
| `cod-map.webp` | Production question media: Rust, `place-and-map`, Modern Warfare 2 (2009) | Resize only |
| `cod-weapon.webp` | Production question media: Kilo 141, `weapon-from-image` | Hide any written name |
| `fifa-neuer.webp` | `https://www.fut.gg/players/167495-manuel-neuer/23-67276359/` | Hide name, face and club; keep flag, ST, rating and stats |
| `fifa-mendes.webp` | `https://www.fut.gg/players/252145-nuno-mendes/26-50583793/` | Cover the third PlayStyle+ icon (Pinged Pass) |
| `gta-cal.webp` | Cal Hampton artwork, `https://www.rockstargames.com/VI/media/artwork-wallpapers` | Crop to head and shirt, **without the beer bottle** |
| `gta-boobie.webp` | `Boobie_Ike_01` on `https://www.rockstargames.com/VI` | Crop to jacket, rings and cash; no face |
| `cod-announcer.mp3` | `https://youtu.be/mAmYjuYePt8`, 0:15–0:20 | Mono; must not say the faction or the game |

- [ ] **Step 1:** Add a failing test that every `media.url` in every pack exists under `frontend/public`, that pictures are at most 150 KB and clips at most 120 KB.
- [ ] **Step 2:** Get the owner's yes, then download and edit the files.
- [ ] **Step 3:** Look at each picture and listen to the clip. Confirm nothing gives the answer away. Check that no other Call of Duty uses the same recording of that line; if one does, take the clip's question out and use its alternate.
- [ ] **Step 4:** Run the test. Expected: PASS. Send the owner all seven for approval.
- [ ] **Step 5:** Commit: `feat(trial): add the games pack media`.

### Task 13: Check it as a player, then open the PR

- [ ] **Step 1:** Run the full frontend and backend unit suites, frontend typecheck and build, and backend build. Compare any failure with `origin/staging` before calling it pre-existing.
- [ ] **Step 2:** Play the whole trial at 390×844 and 360×640 and look at every screen, including each media question, a loss and a tie. Compare the board with the Match's. Time a normal run: the target is 4–5 minutes.
- [ ] **Step 3:** Check every fact and every wrong option against two sources and record them in `docs/content/scopes/video-games/SOLO_TRIAL_GAMES_1_SOURCES.md`. Replace what cannot be confirmed, and tell the owner.
- [ ] **Step 4:** Merge `origin/main`, push the branch and open a PR to `staging`. Do not merge it.

## Before the link is posted (owner and release, not this build)

1. A brand-new account can really start a Match in production. Check `BETA_INVITE_ONLY` there: while it is `true`, new accounts cannot play without a code, so the link must wait or carry one.
2. The owner plays it on an iPhone and an Android phone from inside Twitter's browser: the board is readable, the clip plays and sharing works.
3. A full run on a slow connection.
