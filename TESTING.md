# Testing and verification

The repository uses one root npm lockfile and npm workspaces. Install dependencies
from the repository root; do not create nested lockfiles.

## Tests on GitHub

Every pull request to `staging` or `main` runs the test suites on GitHub's
machines, in about seven minutes: backend unit, backend integration with MongoDB,
frontend, and one job for types, frontend lint, the API contract and both builds
(`.github/workflows/tests.yml`). A run tests the branch merged into its base.

**A pull request to `staging` that changes only files under `frontend/` skips the
backend's tests.** The first job, `Scope`, decides that and its log says why. Everything
runs for any other file (also `package-lock.json`, `.github/` and documents outside
`frontend/`), for every pull request to `main`, and whenever the changed files are not
certain. The frontend's tests and the checks always run in full. `Report` then says
`The backend was skipped because only the frontend changed`; a backend job that did not
run for any other reason is red.

**Push, and read the result there. Do not run a full suite on the laptop**, nor
`npm run verify`, which runs several: on 2026-12-23 full runs froze it. Run only the
test files you are changing:

```bash
npm run test --workspace backend -- path/to/file.spec.ts
npm run test --workspace frontend -- path/to/file.test.tsx
```

To read a run:

```bash
gh pr checks <pull request>       # which jobs are red, with the number of the run
gh run view <run> --log-failed    # what made them red
```

`Report` is the verdict. It counts each suite and names what made the run red:

- `New failure`: a test failed that is not on a list of known failures.
- `Newly skipped`: a test did not run, because of a `.skip`, or a `.only` next to it.
- `Job checks: failure`: types, lint, the API contract or a build. The log of that job
  says which.
- Anything else, such as `It could not run` or `did not run`: a file or a whole suite
  broke, or no suite looks for a test file with that name. No list excuses that.

If there is no run at all, merge the base into the branch and push. Usually the two
conflict, or the pull request got another base after its last push. After a change of
base from `staging` to `main` the old result does not count: it may have skipped the
backend. Push again.

If a failure has nothing to do with your change, run the failed jobs once more with
`gh run rerun <run> --failed`. A test that then passes is unstable: say so in the pull
request. A re-run tests the same merge again, so if the base was repaired since, merge
it and push instead.

`Needed another try` is a warning about a frontend test that passed only on its second
or third try. Look into it when your change touches that screen.

### Known failures

`.github/known-failures/` names the tests that already fail on `main`, or are skipped
there on purpose, one per line. They leave a run green; any other test turns it red.

- Fix a listed test and you delete its line. When one passes again, `Report` stays
  green and warns `This line can go`: delete it in your pull request.
- A new line hides a failure. Add one only for a test that also fails without your
  change, or that you skip on purpose, and say so in the pull request.
- `[sometimes]` marks a test that fails in some runs and passes in others.
- The lists hold names, not reasons: a listed test that starts to fail for another
  reason, such as a broken `beforeAll`, stays green. Read its failure when you change
  what it covers.

## Fast, deterministic verification

`npm run verify` runs frontend and backend linting, TypeScript checks, frontend
Vitest mapper tests, backend Jest tests, OpenAPI drift validation, Orval generated
client drift validation, the API architecture guard, and both production builds.
Normal verification performs no external AI, media-provider, or network calls.

## Frontend unit tests

- `npm run test:frontend` runs Vitest once in jsdom.
- `npm run test:frontend:watch` starts watch mode.
- Handwritten feature mappers are tested; generated Orval code is not tested directly.

## Browser smoke tests

Start the isolated environment with
`docker compose -f docker-compose.test.yml --profile e2e up --build -d`, then run
`npm run test:e2e`. It uses the ephemeral `akwaan_e2e_test` database and deterministic
fixture accounts. `E2E_BASE_URL` defaults to `http://127.0.0.1:3201`. Stop and erase
the ephemeral stack with `docker compose -f docker-compose.test.yml down -v`.

Install the browser once with `npm run test:e2e:install`. Use
`npm run test:e2e:ui` for interactive debugging. Focused commands are
`npm run test:e2e:admin`, `npm run test:e2e:game`, and `npm run test:e2e:ai`.
Never point E2E at production.

Chromium coverage includes authentication/session protection, administrator navigation
and Catalog CRUD, deterministic dashboard statistics, Game creation/reveal/award/skip
with refresh persistence, and AI Generator ready/failed/timeout presentation. AI browser
presentation uses Playwright interception with deterministic reviewed-draft fixtures;
the real orchestration and persistence boundaries remain covered by backend integration
tests, so browser tests make no live AI or asset calls. Mutations use unique names and
clean up when supported; resetting the `_test` database and rebuilding the E2E profile
provides a clean major-suite boundary.

Playwright retains traces, screenshots, and video only on failure. The expected local
runtime is under 15 seconds after the Docker E2E stack is healthy. Full completion of
all 36 board questions is intentionally left to HTTP lifecycle coverage; the browser
suite verifies representative persisted award and skip transitions without adding a
long, brittle UI loop.

## Integration and live-provider boundaries

Backend Jest suites mock AI and asset-provider infrastructure. Live AI is intentionally
excluded from verification and must never persist content by default. Test fixture
work must use a database name ending in `_test`; production seeds are not test fixtures.

Backend integration fixtures can only target database names ending in `_test`:
`npm run test:fixtures:seed`, `npm run test:fixtures:reset`, and
`npm run test:backend:integration`. The HTTP integration suites cover auth and users,
World content, Match and live-session lifecycles for each mechanic, presence, and the
Content Engine. They use the real Nest modules, MongoDB repositories, guards,
validation and response mappers.

## A crowd, on this machine or staging

`ai/scripts/crowd_load_test.mjs` plays a crowd arriving from a post: `mini` goes from
`/mini` to a room with two phones, `bomb` plays one turn of «قنبلة أكوان». Its header
lists the options. It refuses production, and more than 20 people or two minutes on
staging without `--full-run`. One machine is one address, so on staging it meets the
address limits of `mini-match.controller.ts`; locally `--many-addresses` avoids them.
Its own tests: `node --test ai/scripts/test_crowd_load_test.mjs`.

## Match setup modes

A Match carries an explicit persisted `setupMode`. New Matches are created in one
step through `POST /live-game-sessions/:sessionId/match/unified`
(`unified_preconfigured`): three configured World occurrences with exactly four
Scopes each, twelve board positions, opening at `stage = board`. The sequential
setup routes (`/create`, `/start`, `/coin-toss`, `/worlds/select`,
`/scopes/select`, `/worlds/continue`) are `legacy_sequential` only, are deprecated,
and Phase 5 deletes them — do not exercise a new Match through them and do not
build new UI against their stages. See
`docs/UNIFIED_MATCH_PHASE_1_ARCHITECTURE.md`.

The host configures a Match at `/games/new/setup` before anything exists on the
server; the wizard's own draft lives in `sessionStorage` and is never Match
authority. Frontend coverage: `src/test/match-setup-draft.test.ts` (the reducer and
draft recovery), `src/test/match-setup-wizard.test.tsx` (the journey, including
that zero server calls happen before ابدأ المباراة), and
`src/test/match-setup-creation-contract.test.ts` (the exact four requests that go
on the wire). `src/test/unified-match-board-handoff.test.tsx` proves a
preconfigured Match renders its twelve positions and never a sequential setup
stage, and `src/test/unified-board-launch.test.tsx` covers the functional board:
launching from any occurrence first, a request that carries no ContentItem id, the
phone-required handoff coming from the server capability, precise unavailable
reasons, completed tiles staying in place, and the last position routing to the
Match-complete screen.

Challenge preflight and phone pairing: `src/test/unified-preflight.test.tsx` covers
the frontend (a tile click prepares rather than launches, QR and join code, team
counters, Start gated on the server's `readyToLaunch`, cancel, and refresh recovery),
`src/modules/match/application/match-challenge-readiness.service.spec.ts` covers the
per-mechanic readiness contracts read off the real launchers, and
`test/integration/unified-match-preflight.integration-spec.ts` is the end-to-end
proof: prepare with no runtime, pair four phones through the real join route, launch,
play the real ركّبها race to completion, reconcile back to the board, and reuse the
same participants for the next challenge.

Server-side content selection is covered by
`src/modules/match/application/match-content-selection.service.spec.ts` (counts from
the launcher, occurrence pool isolation, repeated-World isolation, determinism, and
insufficient content) and end to end by the unified integration suite, which
launches through the production route with no client content, plays the real RYO
runtime, reconciles back to the board, and reloads from Mongo.

Coverage: `test/integration/unified-match-api.integration-spec.ts` drives the
production route end to end — Anime, Football, Anime again from a different
Scope pool; a challenge from the *third* occurrence played first; reload from
Mongo; and no Match written when a configuration fails to validate.
`test/integration/match-persistence.integration-spec.ts` proves both setup modes
round-trip unchanged, including that a stored Match with no `setupMode` reads as
`legacy_sequential`. `test/integration/match-api.integration-spec.ts` remains the
legacy-flow regression suite.

Games concurrency is verified against MongoDB by loading the same game twice, saving
one copy, and asserting that saving the stale copy raises Mongoose's version error.
Run these suites through `docker compose -f docker-compose.test.yml run --rm
backend-integration`; the current baseline is 5 suites and 31 tests (about 5 seconds
after MongoDB is healthy). They remain in
`verify:full` rather than the offline `verify` command because they require MongoDB.

OpenAPI generation uses a controller-only documentation module and performs no MongoDB,
storage, media, seed, or AI initialization. `npm run api:check` proves this with an
unreachable MongoDB URI and a 15-second bound before validating byte-for-byte drift.

## Known Next.js workspace warning

Local Next.js 15.5.19 builds succeed but its lockfile repair code emits
`ENOWORKSPACES` while incorrectly probing `pnpm config get registry`. The repository
has one authoritative root npm lockfile and already sets `outputFileTracingRoot`.
Docker performs the same SWC lockfile repair successfully. No lockfile is deleted and
the project remains on npm; this is retained as upstream-tooling noise because the
production build exits successfully.
