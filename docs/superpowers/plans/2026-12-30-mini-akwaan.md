# «أكوان مصغّر» stage 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Two people play one football World of the real Match on their two phones, with no TV and no account.

**Architecture:** The real Match gets a stored `size` (3 or 1) and `screens` (`tv` or `phones`), and the live session stores the same `screens`. The session's controller is a server-made id no login can own, so the server does the host's steps; players reach the few they need through participant-credential routes. The phone keeps its real screens and adds what only the TV shows, when `snapshot.screens === 'phones'`.

**Tech Stack:** NestJS, Mongoose, Socket.IO, Next.js, Jest, Vitest, headless Playwright.

**Spec:** `docs/superpowers/specs/2026-12-30-mini-akwaan-design.md`

## Global Constraints

- Everything looks and reads as the live game: its own components, no look-alikes, no new style file.
- An old Match reads as size `3` and screens `tv`; the TV Match's behaviour and tests stay as they are.
- `MINI_MATCH_ENABLED` is off unless it is exactly `true`. Off, every mini route answers 404.
- Football only. القنبلة, مين أقرب, أفضل 5, اقرأ خصمك only. No audio, video or `voice-mimic` items.
- One started mini game per World per Riyadh day for a phone; 20 rooms an hour for an address.
- 10 seconds away pauses; a return resumes; 2 minutes away lets the other end the game.
- No answer, file name or description that gives it away reaches a phone early.
- Full suites run on GitHub only. Local runs are targeted, one at a time, under the shared lock.

## Review Focus

- The first player closes the phone while the friend waits: the friend is told, and can leave after 2 minutes.
- Both phones press the same button together: one command wins and the other phone just moves on.
- The friend opens the link twice, or a third person opens it: the seat stays the friend's, the third reads that it is full.
- Someone types the absent player's name on the link: refused, never given that seat.
- The server restarts while a phone is away: the pause still happens.

---

### Task 1: Match size and screens

**Files:** Modify `backend/src/modules/match/domain/{match.constants,match,unified-match-setup.policy,unified-match-board.policy}.ts`, `application/{unified-match-setup.validator,match-snapshot.composer,match.use-cases}.ts`, `persistence/{match.schema,mongoose-match.repository}.ts`. Test: new `domain/match-size.spec.ts`, existing repository spec.

**Produces:** `type MatchSize = 1 | 3`, `type MatchScreens = 'tv' | 'phones'`; `Match.size`, `Match.screens`; `createUnified({ …, size?, screens? })`; policies take the size, default 3; snapshot `unified.totalPositionCount = size * 4`.

- [ ] Failing tests: a size-1 Match has 4 positions and completes after 4; size 1 refuses 3 Worlds; size 3 still refuses 1; a document without the fields restores as `3` and `tv`; both fields survive a save.
- [ ] Implement, run the match unit specs, commit.

### Task 2: Phones stand in for the TV

**Files:** Modify `live-game-session.ts`, `live-game-session.snapshot.ts`, `gameplay-runtime.ts`, `gameplay-runtime.queries.ts`, `gameplay-runtime.snapshot.ts`. Create `domain/phones-presentation.ts`. Test beside each.

**Produces:** `LiveGameSessionState.screens?: 'phones'`, `hostParticipantId?`; snapshot `screens?: 'phones'`; `GameplayRuntimeState.phones?: string[]` (player ids, stamped at creation); `phonesPresentationSurfaces(required, phones)`: drops `shared`, and when nothing is left asks every phone for it.

- [ ] Failing tests: القنبلة activates only after both phones acknowledge; اقرأ خصمك after the answerer and the reader; a TV runtime still needs its screen.
- [ ] Implement, commit.

### Task 3: Questions a phone can carry

**Files:** Create `backend/src/modules/match/domain/phones-content.ts` (`launchRequirementsFor(launcher, screens)`). Modify its three callers: `match.use-cases.ts`, `match-content-availability.service.ts`, `match-setup-content-check.service.ts`.

- [ ] Failing tests: audio, video and `voice-mimic` items are refused in `phones` and accepted in `tv`.
- [ ] Implement, commit.

### Task 4: `POST /mini-match` and the host's steps

**Files:** Create in `backend/src/modules/match`: `domain/mini-match.ts`, `application/mini-match.use-cases.ts`, `persistence/mini-match.schema.ts`, `presentation/mini-match.controller.ts`, `presentation/mini-match.dto.ts`. Modify `match.module.ts`, join and participant use cases, `.env.example`. Test: `mini-match.use-cases.spec.ts`, `test/integration/mini-match.integration-spec.ts`.

**Produces:**

| Route | Who | Does |
|---|---|---|
| `GET /mini-match` | anyone | `{ enabled, worldSlugs }` |
| `POST /mini-match` | anyone | `{ phoneId, worldId, selectedScopeIds, displayName, avatarKey?, requestId }` → joined player plus `joinCode` |
| `POST /live-game-sessions/:id/mini-match/begin` | first player | begins, once both are in |
| `POST …/mini-match/scopes` | first player | changes the four Scopes before it begins |
| `POST …/mini-match/continue` | either | from the last result to the end |
| `POST …/mini-match/end` | either | ends it once the other has been away 2 minutes |

The day's claim is a unique index on phone, World and day, written at `begin`, so an invitation nobody answered costs nothing.

- [ ] Failing tests: off is 404; no token spent; second started game the same day refused; the friend cannot begin; a credential of another session is refused; a third join is `SESSION_FULL`; an absent player's name does not give their seat; each side carries its player's name.
- [ ] Implement, commit.

### Task 5: Somebody drops

**Files:** Create `backend/src/modules/match/application/mini-match.sweeper.ts` and the pure `miniMatchStep(view, now): 'pause' | 'resume' | 'finish' | undefined` in `domain/mini-match.ts`.

One sweep every 2 seconds over live `phones` Matches, read from the database, so a restart loses nothing. It pauses and resumes through `MatchChallengePauseUseCases`, and leaves the last result after 45 seconds (the أفضل 5 reveal alone takes about 26) if nobody pressed.

- [ ] Failing tests on `miniMatchStep`: 9 seconds nothing, 10 pauses, both back resumes, one of two still away stays paused, a `tv` Match is never touched.
- [ ] Implement, commit.

### Task 6: Entry, room and join

**Files:** Create `frontend/src/app/mini/page.tsx` (`noindex`, linked from nowhere) and `frontend/src/features/mini-match/`. Modify `home-worlds.tsx`, `waiting-room.tsx`, `room-scopes.tsx`, `player-join-page.tsx`, `player-lobby.tsx`, `live-session-provider.tsx`, `unified-match.api.ts`.

- [ ] Failing tests: one World pick; the others read «قريب»; the first player gets the room and its Scopes, the friend `JoinWait`; no TV or team line in either.
- [ ] Implement, commit.

### Task 7: Phone screens

**Files:** Modify the four challenges' phone screens, `participant-waiting.tsx`, `match-end-phone.tsx`, `next-pick-phone.tsx`, `mobile-gameplay-shell.tsx`.

- [ ] Failing tests per challenge, each also asserting that the TV Match's phone is unchanged: القنبلة opponent sees the question; مين أقرب shows the picture, the original colour and both answers; اقرأ خصمك reader sees question and options, answerer sees the picture; أفضل 5 shows the final reveal; the result shows the answers; the end offers «العب أكوان مع أصحابك».
- [ ] Implement, commit each challenge on its own.

### Task 8: Prove it

- [ ] A headless script under `ai/workbench/scripts/` plays a whole game on a local stack with two phones, 360×640 and 390×844: one drop and return, a third visitor, screenshots, stage times, and every payload each phone receives checked for early answers.
- [ ] Roadmap section 🚧 IN PROGRESS, API contract regenerated, `main` merged, PR to `staging`, checks green.
