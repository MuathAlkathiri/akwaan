# «رسالة من المسافر» Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A playable `travel-call` challenge: three rounds in which each team pins the same hidden place on a region map, guided by a teammate's written clues or by the character «رائد».

**Architecture:** One new gameplay plugin with its own phases and one server wake-up time, wired exactly where `la-tahriqha` is wired. Pure policy files own distance, points and the forbidden-word check. Eight prepared map files are drawn by one map component on phone and TV; phones send latitude and longitude, and only the server measures.

**Tech Stack:** NestJS, Mongoose, Jest; Next.js 15, React 18, Tailwind, Vitest; `d3-geo` (new frontend dependency); Natural Earth outlines through `world-atlas`.

**Spec:** `docs/superpowers/specs/2026-12-22-travel-call-design.md`. Screens: https://claude.ai/artifact/B3hXUJijVAucgxHhQ2W9hb. Read both.

## Three stages, three PRs

| Stage | Tasks | Result |
|---|---|---|
| 1 | 1–7 | Maps, points, reveal, and the whole game in the character form |
| 2 | 8–11 | The traveller, forbidden words, disconnects |
| 3 | 12–13 | Scopes, 24 trial places, a real play test |

Each stage starts from the latest `origin/staging` and ends in one PR to `staging`. Merge `origin/main` into the branch before opening it. The owner decides every merge. The World is not opened by this plan.

**Not in this plan** (each gets its own): the engine writing places and clues by itself, the World's other three challenges, the drawing challenge.

## Global Constraints

- Mode key and slug `travel-call`; answer mode `travel_call`; content pattern `travel_call`; name «رسالة من المسافر».
- 3 rounds. Traveller 45 s, 5 messages, 60 characters. Character: 3 clues, one every 12 s, 36 s in all. Reveal hold 10 s.
- Points by distance and map: exactly the table in spec §4. Character form: inside the map's 2-point distance, then 3/2/1 by the clue showing when locked; outside 0.
- A blocked message costs 1 point of that round, never below 0, and does not use one of the five.
- Higher total wins one Match point through `challenge-win`; a level total is a tie.
- No client receives the position before the reveal. Photo, name and forbidden words reach only the two travellers; in the character form they reach nobody.
- **No question, place, label or map mentions Israel.** Borders follow spec §10.
- Messages are one neutral colour for both teams. Coral `#FF7B6B` appears only on a forbidden word or a blocked message, always with ✕.
- Player copy: Saudi dialect, gender-neutral. The character is «رائد» (`PLAYER_CHARACTERS.astronaut`).
- No scripts or reports in the repository root. Format and lint only changed files; never `npm run lint` in `backend` (it rewrites everything). Never run two integration suites at once.
- Browser checks: headless only. No Playwright MCP.
- Do not edit the roadmap without the owner's request. No writes to staging or production data without the owner's yes.

## Decisions the code forced

1. **Own roles, not `teamActionJson`.** The shared assignment replaces an absent player at once and may hand the pin to the traveller. This mechanic keeps `rolesJson` and a small optional plugin hook (Task 10). Every other mechanic keeps its behaviour.
2. **The photo wait is a phase (`briefing`), not the shared readiness barrier.** That barrier records readiness per capability, so two travellers would count as one, and it hides all content until everyone is ready, including the photo they must load.
3. **One `deadlineAt` wakes the server; `endsAt` is the clock players see.** The wake-up may come earlier than the end: next clue, a takeover, a re-check of who is connected.
4. **The pin is sent when the finger lifts, not while dragging.** Every accepted command changes the revision that all other phones send against, and a phone gives up after 3 tries. The lock carries its own position, so it never races the last move.

## Review Focus

1. **Both teams send at the same instant:** neither move is lost and neither player sees an error. (Task 11)
2. **A message whose reply is lost and is sent again:** one message, or one penalty, never two. (Task 9)
3. **The traveller reloads the page mid-round:** same photo, messages and text limit; no fresh clock. (Task 11)
4. **A pin in the sea, on faint land or at the map's edge:** accepted and measured, never refused. (Task 3)
5. **The photo fails to load on one traveller's phone:** the round still starts after 10 s, and that phone shows the forbidden words and «الصورة ما فتحت، حاول مرة ثانية». (Tasks 8, 11)

## File Map

`LGS` = `backend/src/modules/live-game-sessions`, `WC` = `backend/src/modules/world-content`, `MATCH` = `backend/src/modules/match`, `FE` = `frontend/src/features/live-game-session`.

| File | Responsibility |
|---|---|
| `frontend/scripts/build-travel-call-maps.mjs` | Builds the map files; lives there so it resolves the frontend's packages |
| `frontend/public/maps/travel-call/<mapKey>.json` | One prepared map |
| `WC/domain/travel-call-maps.ts` | Map keys, frames and point distances |
| `WC/domain/travel-call-content.policy.ts` | Item validation, distance, points |
| `WC/domain/travel-call-forbidden.policy.ts` | Forbidden-word check |
| `LGS/domain/travel-call-gameplay.plugin.ts` | Phases, commands, projections |
| `LGS/domain/travel-call-roles.ts` | Traveller and map holder: choice, rotation, takeover |
| `LGS/application/start-travel-call-gameplay.use-case.ts` | Launch from three items |
| `MATCH/application/travel-call-challenge.launcher.ts` | Draw, exposure, completion summary |
| `FE/match/travel-call.presentation.ts` | Reads the state; all player copy |
| `FE/components/travel-call-map.tsx` | The one map component |
| `FE/components/travel-call-{gameplay-panel,phone-screen,tv-screen}.tsx` | Screens |
| `content-sources/world/<scope>/places.json` | Sourced places list |

Tests sit beside backend code as `*.spec.ts` and in `frontend/src/test/` as `travel-call-*.test.ts(x)`.

---

# Stage 1: the map and the character form

### Task 1: The eight maps

**Files:** Create the build script, the eight JSON files, `WC/domain/travel-call-maps.ts` and its spec, `frontend/src/test/travel-call-maps.test.ts`. Modify `frontend/package.json` (`d3-geo` dependency; `world-atlas`, `topojson-client`, `@types/d3-geo` dev).

**Interfaces — Produces:**

```ts
// WC/domain/travel-call-maps.ts
export const TRAVEL_CALL_MAP_KEYS = ['arab-countries','western-europe','eastern-europe',
  'east-asia','central-south-asia','africa','north-america','south-america'] as const;
export type TravelCallMapKey = (typeof TRAVEL_CALL_MAP_KEYS)[number];
export const TRAVEL_CALL_DISTANCES_KM: Record<TravelCallMapKey, readonly [number, number, number]>;
export const TRAVEL_CALL_COUNTRIES: Record<TravelCallMapKey, readonly string[]>; // ISO alpha-3

// frontend/public/maps/travel-call/<mapKey>.json
interface TravelCallMapFile {
  key: string;
  projection: { type: 'conicConformal' | 'conicEqualArea' | 'mercator'; parallels?: [number, number];
    rotate: [number, number]; scale: number; translate: [number, number] };
  phoneBox: [number, number, number, number];  // viewBox, 354:392
  tvBox: [number, number, number, number];     // viewBox, 920:524, same coordinates
  land: string; faint: string; borders: string; // SVG paths
}
```

- [ ] **Step 1: Write the failing tests**

Backend: every map has three rising distances equal to spec §4; every country code appears in exactly one map; `ISR` appears in none; `PSE` is in `arab-countries`.

Frontend, for every file:
- 3-point radius at the map's centre is ≥ 8 px on a 324 px wide map (a 360 px phone);
- projecting and inverting a point returns it within 0.01°;
- the file is ≤ 160 KB and its text contains no `israel` or `إسرائيل`, any case;
- these pairs fall on the same land with no border between them: Haifa–Ramallah, Laayoune–Agadir, Hargeisa–Mogadishu, Nicosia north–south.

- [ ] **Step 2: Run them; expect failure** — `cd backend && npx jest travel-call-maps`; `cd frontend && npx vitest run src/test/travel-call-maps.test.ts`.

- [ ] **Step 3: Write the build script.** Source: `world-atlas/countries-50m.json`. Rules:
  - merge Israel into Palestine, N. Cyprus into Cyprus, Somaliland into Somalia; W. Sahara is already inside Morocco there;
  - Golan belongs to Syria: use Natural Earth's 10m disputed-areas polygon for it;
  - drop border segments inside Kashmir and at the Crimean isthmus, so no line crosses either;
  - the region is `land`, everything else `faint`, inner borders `borders`; no names anywhere;
  - generate land beyond `phoneBox` so `tvBox` is filled; two decimals at most.

  Start `western-europe` from the approved mock: conic conformal, parallels 42/58, rotate −5.

- [ ] **Step 4: Check the Kingdom's border.** Overlay the `arab-countries` border on GEOSA's map «خارطة المملكة والإقليم المجاور» (link in spec §10). Where they visibly differ, replace the segment with points read from GEOSA's map, stored in the script with that link. Record what changed in the PR.

- [ ] **Step 5: Look at all eight** as headless screenshots at 324 px and 920 px. A map that fails the 8 px test gets a tighter frame first; widen its distances only if that fails, and tell the owner.

- [ ] **Step 6: Run the tests; expect pass. Commit** `feat(travel-call): eight prepared region maps`.

### Task 2: The content shape

**Files:** Create `WC/domain/travel-call-content.policy.ts` + spec. Modify, following every `LA_TAHRIQHA` line in each: `world-content.constants.ts`, `world-content.types.ts`, `production-mechanic.definition.ts`, `content-item-compatibility.policy.ts`, `schemas/world-content-shared.schema.ts`. `git grep -n "LA_TAHRIQHA\|la-tahriqha" -- backend/src/modules/world-content` is the checklist; tutorial files wait for Task 11.

**Interfaces — Produces:**

```ts
export interface TravelCallPayload {
  variant: 'travel-call';
  mapKey: TravelCallMapKey;
  placeName: LocalizedText;
  country: LocalizedText;
  lat: number; lng: number;
  positionSource: string;                              // URL
  forbidden: { label: string; forms: string[] }[];     // 3–5; label is what players see
  clues: LocalizedText[];                              // exactly 3, hard to easy
  clueSources: string[];                               // URLs, at least 1
}
export function validateTravelCallPayload(
  payload: Partial<TravelCallPayload> | undefined, media: ContentItemMedia | undefined): WorldContentIssue[];
export function distanceKm(a: LatLng, b: LatLng): number;   // haversine, radius 6371
export function travellerPoints(mapKey: TravelCallMapKey, km: number): 0 | 1 | 2 | 3;
export function characterPoints(mapKey: TravelCallMapKey, km: number, clueIndex: 0 | 1 | 2): 0 | 1 | 2 | 3;
```

- [ ] **Step 1: Write the failing tests**

```ts
it.each(TRAVEL_CALL_MAP_KEYS)('%s pays 3, 2, 1, 0 at its boundaries', (key) => {
  const [a, b, c] = TRAVEL_CALL_DISTANCES_KM[key];
  expect([a, a + 0.1, b, b + 0.1, c, c + 0.1].map((km) => travellerPoints(key, km)))
    .toEqual([3, 2, 2, 1, 1, 0]);
});
it('measures across the 180° line', () =>
  expect(distanceKm({ lat: 0, lng: 179.5 }, { lat: 0, lng: -179.5 })).toBeCloseTo(111.2, 0));
it('pays the character form by clue, inside the 2-point distance only', () => {
  expect([0, 1, 2].map((i) => characterPoints('western-europe', 500, i as 0 | 1 | 2))).toEqual([3, 2, 1]);
  expect(characterPoints('western-europe', 501, 0)).toBe(0);
});
```

Validation refuses, each with its own code: a missing image, 2 or 6 forbidden words, 2 or 4 clues, a position outside ±90/±180, no position source, and any mention of Israel in any text (use the existing `mentionsIsrael` and `playerVisibleTextsOf` in `WC/domain/banned-mentions.policy.ts`; write no second list). A complete item returns `[]`.

- [ ] **Step 2: Run** `npx jest travel-call-content`; **expect failure.**
- [ ] **Step 3: Implement**, and add the wiring lines. Definition: family `SIGNATURE`, structure `DISCRETE_TRIPLE`, description «واحد مسافر يكتب لفريقه وين هو بدون الكلمات الممنوعة، وفريقه يحط الدبوس على الخريطة.», `inputType: 'phone-choice'`, `timerSeconds: 45`.
- [ ] **Step 4: Run** `npx jest src/modules/world-content src/scripts` and `npm run typecheck`; **expect pass.**
- [ ] **Step 5: Commit** `feat(travel-call): content shape, distance and points`.

### Task 3: The rules of play, character form

**Files:** Create `LGS/domain/travel-call-gameplay.plugin.ts`, `travel-call-roles.ts` and specs. Modify `gameplay-mode.registry.ts`, `gameplay-mode.plugin.ts` (`MODE_COMMAND_TYPES`), `application/gameplay-authorization.ts` (both navigator functions), `application/submit-gameplay-command.use-case.ts` (`completeTravelCallIfTerminal`). Extend `gameplay-deadline.wiring.spec.ts`, `current-content-item-id.spec.ts`, `scope-badge-all.spec.ts`.

**Interfaces — Produces:**

```ts
export const TRAVEL_CALL_MODE_KEY = 'travel-call';
export type TravelCallPhase = 'preparing' | 'gathering' | 'briefing' | 'playing' | 'revealed' | 'completed';
export type TravelCallForm = 'traveller' | 'character';
export interface TravelCallRuntimePlace { id: string; mapKey: TravelCallMapKey; placeName: string;
  country: string; lat: number; lng: number; media: unknown;
  forbidden: { label: string; forms: string[] }[]; clues: [string, string, string]; }
export interface TravelCallTeamRound { teamId: string; travellerId: string | null; holderId: string;
  pin: LatLng | null; km: number | null; basePoints: number; penalty: number; points: number;
  lockedAtClue: 0 | 1 | 2 | null; messages: string[]; lastBlocked: { text: string; word: string } | null; }
export interface TravelCallRoundResult { roundIndex: number; form: TravelCallForm; contentItemId: string;
  placeName: string; country: string; mapKey: TravelCallMapKey; lat: number; lng: number;
  teams: TravelCallTeamRound[]; resolvedAt: string; }
// travel-call-roles.ts
export interface TravelCallRoles { travellerId: string | null; holderId: string }
export function pickRoles(input: { form: TravelCallForm; roundIndex: number; roster: string[];
  connected: ReadonlySet<string>; captainId?: string }): TravelCallRoles;
```

State keys: `placesJson`, `teamIdsJson`, `rosterJson`, `captainsJson`, `roundIndex`, `phase`, `form`, `rolesJson`, `clueIndex`, `pinsJson`, `locksJson`, `resultsJson`, `resultJson`, `deadlineAt`, `endsAt`, `visibleFrom`, `gatherUntil`.

Commands:

| Command | Payload | Who |
|---|---|---|
| `place-travel-call-pin` | `roundIndex, lat, lng` | `connected-player`, reducer proves the holder |
| `lock-travel-call-pin` | `roundIndex, lat, lng` | same |
| `advance-travel-call` | none | `controller-or-navigator` |
| `expire-travel-call` | none | `controller` |

Rules: `preparing` waits for the shared screen. Activation opens the shared count and sets phase `gathering` with `deadlineAt` at the count's end, because activation is not told who is connected and an expiry is. In Stage 1 `gathering` always opens the character form. `advance` opens the next round directly.

- [ ] **Step 1: Write the failing tests** (`travel-call-gameplay.plugin.spec.ts`), one `it` each:
  - clue 2 appears at 12 s, clue 3 at 24 s, the round resolves at 36 s, and `endsAt` never moves;
  - a lock during clue 1 inside 500 km on `western-europe` pays 3; the same place locked during clue 2 pays 2;
  - an unlocked pin is graded at the third clue's value; no pin gives 0 and `km: null`;
  - a second lock, or a pin after locking, is refused with `TRAVEL_CALL_ALREADY_LOCKED`;
  - both locked resolves at once;
  - a command for another `roundIndex` is refused with `TRAVEL_CALL_STALE_ROUND`;
  - a teammate who is not the holder is refused with `TRAVEL_CALL_NOT_MAP_HOLDER`;
  - a pin at `0,-30` (sea) and at `90,180` is accepted; `NaN`, `91` and text are refused;
  - before the count ends a pin is refused;
  - after round 3 `advance` completes, the higher total wins, and equal totals give `winnerTeamId: null, tie: true`;
  - only shown places count as presented: none in `gathering` of round 1, one in `playing`, two in `playing` of round 2.
- [ ] **Step 2: Write the failing projection tests** (`travel-call-projection.spec.ts`). Serialise the projection for the TV, each holder and each teammate in `gathering` and `playing`, and assert the text contains none of: place name, country, latitude, longitude, photo URL, forbidden words, later clues, the other team's pin. At `revealed` all of them receive the result, and the photo.
- [ ] **Step 3: Write the failing role tests:** the holder is the captain while connected, otherwise the roster rotates by round; a team of one always holds.
- [ ] **Step 4: Run** `npx jest travel-call gameplay-deadline.wiring current-content-item-id scope-badge gameplay-mode.registry`; **expect failure.**
- [ ] **Step 5: Implement.** Deadline declaration: `commandType: 'expire-travel-call'`, `activePhases: ['gathering','briefing','playing']`, `commandTypeByPhase: { revealed: 'advance-travel-call' }`, `requiresPresentationActivation: true`. Project `endsAt`, never `deadlineAt`. The navigator alternates between teams by round, like `laTahriqhaNavigator`.
- [ ] **Step 6: Run the same command; expect pass. Commit** `feat(travel-call): rounds, scoring and private views`.

### Task 4: Launch and result

**Files:** Create the start use case and launcher with specs, and `backend/test/integration/travel-call-lifecycle.integration-spec.ts`. Modify `live-game-sessions.module.ts`, `match.module.ts`, `match/domain/match-titles.ts`. Extend `content-exposure.contract.spec.ts`, `launcher-player-stats.spec.ts`, `match-titles.spec.ts`, `match.architecture.spec.ts`.

**Interfaces — Consumes:** Tasks 2 and 3. **Produces:** `StartTravelCallGameplay.execute({ sessionId, actorId, worldId, slotKey, contentItemIds })`; `TravelCallChallengeLauncher` with `contentItemCount: 3` and `isPlayableItem` = answer mode `travel_call`.

- [ ] **Step 1: Write the failing unit tests:** two or duplicated items are refused; an item failing `validateTravelCallPayload` is refused before a runtime exists; the summary gives `winnerTeamId`, totals and `details.rounds`; a round that scored counts as a correct answer for its holder and, when there is one, its traveller.
- [ ] **Step 2: Write the failing integration test:** launch from three ready items; the scheduler alone carries round 1 through all three clues to the reveal and on to round 2; the Match ends with exactly one point given; abandoning in round 2 leaves the third place unused.
- [ ] **Step 3: Implement**, following `la-tahriqha`'s two files without its pantry. Match title: key `travel-guide`, «المرشد السياحي», higher is better, sum of round points, stat «<n> نقاط من الرحلات».
- [ ] **Step 4: Run** `npx jest travel-call content-exposure launcher-player-stats match-titles match.architecture`, then alone `npm run test:integration -- travel-call-lifecycle`; **expect pass.**
- [ ] **Step 5: Commit** `feat(travel-call): launch and match result`.

### Task 5: The map component

**Files:** Create `FE/components/travel-call-map.tsx`, `frontend/src/test/travel-call-map.test.tsx`.

**Interfaces — Produces:**

```ts
export function TravelCallMap(props: {
  mapKey: string;
  view: 'phone' | 'tv' | { fit: LatLng[] };          // fit = the zoomed reveal
  pins: { slot: TeamSlot; at: LatLng; large?: boolean }[];
  answer?: LatLng;
  onPin?: (at: LatLng) => void;                      // absent = read-only
}): JSX.Element;
```

- [ ] **Step 1: Write the failing tests:** dragging calls `onPin` once, on release, with the point under the pin's tip and not under the finger; without `onPin` nothing moves; the magnifier shows only while dragging and moves to the other side when the finger is under it; `fit` keeps every given point inside the view with at least 12% margin; arrow keys move the pin and Enter reports it; a map file that fails to load shows «الخريطة ما فتحت» with a retry button.
- [ ] **Step 2: Run** `npx vitest run src/test/travel-call-map.test.tsx`; **expect failure.**
- [ ] **Step 3: Implement.** Pointer events with capture and `touch-action: none`. The pin sits 56 px above the finger. Line widths use `vector-effect: non-scaling-stroke`. Pin heads: robot for team 1, monster for team 2. Fetch each map file once and keep it.
- [ ] **Step 4: Run; expect pass. Commit** `feat(travel-call): the map, pin and magnifier`.

### Task 6: The screens, character form

**Files:** Create `travel-call.presentation.ts`, the three screen files, `frontend/src/test/travel-call-gameplay.test.tsx`, `match/reveal/adapters/travel-call.ts`, `match/components/travel-call-result-recap.tsx`, `app/dev/host-screens/fixtures/travel-call.ts`. Modify every file that `git grep -l "la-tahriqha" -- frontend/src/features/live-game-session frontend/src/app/dev/host-screens` lists, at the same spot.

**Interfaces — Produces:** `readTravelCallView(state): TravelCallView`; `TravelCallGameplayPanel({ runtime, actor })`.

- [ ] **Step 1: Write the failing tests:**
  - holder: «وين رائد؟», the clues so far, the map, and «ثبّت المكان الحين بـ3 نقاط», changing to «بنقطتين» then «بنقطة» with the clue;
  - teammate: same map read-only and «<name> ما ثبّت المكان للحين»; no lock button;
  - after locking: the pin stays and the button becomes «ثبّتوا المكان»;
  - TV while playing: clues, clock, each team's locked mark, no pins;
  - reveal: photo, place, both pins with distance and points, «ما حطّوا الدبوس» for a team without one, and the navigator's button on one phone only.
- [ ] **Step 2: Run; expect failure.**
- [ ] **Step 3: Implement from the approved boards** `Solo`, `TvSolo`, `Reveal`, `Reveal2`, `TvReveal`. Reuse `RingTimer`, `DrawnPhone`, `NavigatorCta`, `ChallengeTvCount`, `ChallengePhoneCount`, `useInteractionDeadline` and `useVisibleViewport`. The TV counts down to `endsAt`. Lobby icon: `Mail` from lucide. Add the World's Signature to `features/worlds/utils/world-signature.ts` if its table names Signatures by World.
- [ ] **Step 4: Check headlessly** at 360×640, 390×844, 1440×810 and 1920×1080: no overflow, no scrolling on the TV, no text under 14 px on phones. Compare each with its board side by side.
- [ ] **Step 5: Run** `npx vitest run` and `npm run typecheck`; **expect pass**, apart from failures already on `staging`, which the PR names. **Commit** `feat(travel-call): character-form screens`.

### Task 7: Close Stage 1

- [ ] Run the full backend unit suite, the frontend suite, `npm run api:offline-check`, and both typechecks. Report real numbers.
- [ ] Get one independent review of the whole branch, told to try to find the answer in what a phone receives.
- [ ] Open the PR to `staging`. Say plainly: not played on real devices, no World uses it.

---

# Stage 2: the traveller

### Task 8: Choosing the form and starting the round

**Files:** Modify the plugin, `travel-call-roles.ts` and their specs.

**Interfaces — Produces:** command `ready-travel-call-photo` (`roundIndex`), sent by a traveller; state `photoReadyJson`.

- [ ] **Step 1: Write the failing tests:**
  - two connected players in each team opens the traveller form;
  - 2 against 1 stays in `gathering`, re-checks every 3 s, opens the traveller form if the second player arrives by 15 s, and otherwise opens the character form at 15 s for both teams;
  - a character round is followed by a traveller round once both teams have two;
  - a team whose whole roster is one player does not wait the 15 s;
  - `briefing` gives the photo and forbidden words to the two travellers only; `playing` starts when both are ready, or at 10 s;
  - `endsAt` is 45 s after `playing` starts, and a late ready changes nothing;
  - the traveller rotates each round; the holder is the captain, or a teammate when the captain travels; the two are never the same player across 3 rounds with teams of 2, 3 and 5.
- [ ] **Step 2: Run; expect failure. Step 3: Implement. Step 4: Run; expect pass.**
- [ ] **Step 5: Commit** `feat(travel-call): traveller rounds and photo readiness`.

### Task 9: Messages and forbidden words

**Files:** Create `WC/domain/travel-call-forbidden.policy.ts` + spec. Modify the plugin, `travel-call-content.policy.ts` (a clue holding a forbidden word is refused), specs.

**Interfaces — Produces:**

```ts
export function findForbidden(text: string, words: { label: string; forms: string[] }[]): string | null; // the label
```

Command `send-travel-call-message` (`roundIndex`, `text`). State `messagesJson`, `blockedJson`.

The check, in order: split on spaces; fold each word with `normalizeAnswer`; try it as it is, then without one leading و/ف/ب/ل/ك, then without ال or لل. Join a run of single letters, and join pieces separated only by dots, dashes or underscores with no space. A form of several words matches the same words in a row, or joined. Compare whole words only.

- [ ] **Step 1: Write the failing tests**

```ts
const PISA = [{ label: 'بيزا', forms: ['بيزا', 'Pisa'] }, { label: 'إيطاليا', forms: ['إيطاليا', 'Italy'] }];
it.each(['بيزا', 'بِيـزا', 'في بيزا', 'وبيزا', 'لبيزا', 'ب ي ز ا', 'ب.ي.ز.ا', 'بي-زا', 'PISA', 'pisa!'])(
  'blocks %s', (t) => expect(findForbidden(t, PISA)).toBe('بيزا'));
it.each(['ايطاليا', 'بايطاليا', 'والإيطاليا'])('blocks %s', (t) => expect(findForbidden(t, PISA)).toBe('إيطاليا'));
it.each(['أكلت بيتزا', 'برج مايل', 'كبي زاوية', 'إيطالي'])('allows %s', (t) => expect(findForbidden(t, PISA)).toBeNull());
```

And for the command: a blocked message changes nothing the team receives, adds one penalty and returns the word to its sender only; two blocks on 1 point give 0; the sixth accepted message is refused with `TRAVEL_CALL_NO_MESSAGES_LEFT`; blocks do not count towards five; 61 characters, or only spaces, is refused without a penalty; the same `commandId` twice acts once; the same text again within 3 s is ignored, for sent and for blocked; nothing is accepted from anyone but the traveller, after the team locked, or after `endsAt`; the TV receives message counts, never text; the other team receives neither.

- [ ] **Step 2: Run; expect failure. Step 3: Implement. Step 4: Run; expect pass.**
- [ ] **Step 5: Commit** `feat(travel-call): written clues and the forbidden-word check`.

### Task 10: When a player drops

**Files:** Modify `gameplay-mode.plugin.ts`, `reassign-team-actions.use-case.ts`, the plugin, `travel-call-roles.ts`, specs, and the integration test.

**Interfaces — Produces**, an optional plugin hook:

```ts
onRosterChanged?(state: GameplayModeState, input: { participants: readonly EligibleParticipant[];
  now: Date; captain?: { teamId: string; captainId: string | undefined } }): GameplayModeState | null; // null = no change
```

`ReassignTeamActions` calls it for a plugin that has it, on the same two paths it serves today, with the same revision guard, save and publish. A plugin without it behaves exactly as before.

- [ ] **Step 1: Write the failing tests:**
  - a dropped traveller is replaced after 5 s, not before, by a teammate who is not the holder; coming back within 5 s keeps the role;
  - with no such teammate the round goes on with the messages already there;
  - a dropped holder is replaced at once by a teammate who is not the traveller; with none, the pin stays and still counts;
  - the clock never moves in any of these;
  - the replacement traveller has only the messages that were left;
  - a captain changed by the host applies from the next round;
  - every existing `reassign-team-actions` test passes unchanged.
- [ ] **Step 2: Run; expect failure. Step 3: Implement**: the hook records `takeoverAt` and sets `deadlineAt` to the earlier of it and `endsAt`; the expiry command handles whichever is due. **`ReassignTeamActions` does not tell the deadline scheduler about its save today**, so the earlier wake-up would never be armed: after a hook save, report the runtime to `GameplayObserverRegistry` the way `SubmitGameplayCommand` does. The integration test must prove the takeover happens at 5 s with no other command in between.
- [ ] **Step 4: Run** unit tests, then the integration test extended with a real traveller drop; **expect pass.**
- [ ] **Step 5: Commit** `feat(travel-call): replace a dropped traveller or map holder`.

### Task 11: The traveller's screens, the explainer, and Stage 2's close

**Files:** Modify the Task 6 files, `match-errors.ts`, and the explainer and tutorial files that `git grep -l "la-tahriqha" -- frontend/src/features/challenge-explainer frontend/src/app/dev/explainer backend/src/modules/world-content` lists.

- [ ] **Step 1: Write the failing tests:**
  - traveller: photo, «لا تكتب» with the words, text box, «باقي لك 5 رسائل», no map in the document;
  - a blocked message stays in the box; the hit word turns coral with ✕; copy «"ليفربول" ممنوعة، راحت عليكم نقطة» and «رسالتك ما وصلت. غيّرها وأرسلها»;
  - no penalty text says a point was lost when the round's score was already 0: «ممنوعة، ورسالتك ما وصلت»;
  - messages have the same background for both teams;
  - the box empties only when the server accepted the message, and keeps its text through a reconnect;
  - a photo that fails shows the Review Focus copy and a retry, and the retry sends ready again;
  - reload in `playing` restores photo, messages and count, with the same clock;
  - TV: envelopes per team out of five and the locked mark, no text; at the reveal, both teams' messages and the last blocked one struck through with ✕.
- [ ] **Step 2: Implement from the boards** `Main`, `Blocked`, `Holder`, `Teammate`, `TvPlay`, `TvReveal`. With the keyboard open at 360×640 the photo shrinks and the box and send button stay visible.
- [ ] **Step 3: Add the explainer:** one traveller round on «برج إيفل», kept out of the trial list, showing a good message, a blocked one and the reveal.
- [ ] **Step 4: Add the load test** to the integration suite: both teams send 10 pin moves and 5 messages at overlapping times; every message arrives once and each last pin is the one graded. If a phone runs out of its 3 tries, stop and report before changing the shared socket.
- [ ] **Step 5: Check headlessly** at Task 6's sizes, run all suites, get an independent review, and open the PR to `staging`.

---

# Stage 3: places and a real game

### Task 12: Scopes and 24 places

**Files:** Create `content-sources/world/<scope>/places.json` for `western-europe`, `arab-countries` and `east-asia` (8 places each), `ai/scripts/check_travel_call_places.py` + test, `ai/.opencode/skills/challenge-types/travel-call/SKILL.md`. Rewrite `ai/.opencode/skills/worlds/world/WORLD.md` and replace its four Scope folders with the eight of spec §4.1; regenerate the authoring manifest.

Place record: `key, nameAr, nameEn, countryAr, countryIso3, lat, lng, positionSource, forbidden, clues, clueSources`.

- [ ] **Step 1: Write the failing test** for the checker: it rejects a position outside the stated country or the Scope's map, a duplicate place, a missing source, a clue holding a forbidden word, and any mention of Israel.
- [ ] **Step 2: Implement it, then gather the places** with the `akwaan-fact-research` skill. Position from Wikidata or the place's official site, checked against a second source. Places a Saudi family has heard of or seen, over at least four countries a Scope.
- [ ] **Step 3: Find photos** through the existing media library and rights review: real, licensed, no readable text naming the place. No generated images.
- [ ] **Step 4: Give the owner one review page** showing all 24: photo, pin on its map, forbidden words, three clues. The owner approves or rejects each. Replace rejected ones.
- [ ] **Step 5: Commit** the lists, checker and authoring files. Open the PR to `staging`.

### Task 13: Play it

- [ ] Prepare staging data as a **dry run**: the challenge type, the World's new name, the Scopes, 24 items. Show the owner exactly what would be written, and write only after their yes.
- [ ] Play on real devices: a TV or laptop, two phones a team, then one phone against two. Someone reads the phones aloud.
- [ ] Measure: share of rounds that score 0 or 3, messages used, blocks per round, wrongful blocks, and whether 45 s was enough.
- [ ] Bring the owner the numbers with a proposed change for each problem: distances, time, or yes/no messages.
- [ ] Before the World opens, still needed: 40 places a Scope, the other three challenges, and the authority's answer about the map licence.
