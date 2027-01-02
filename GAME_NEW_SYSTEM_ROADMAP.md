# Akwaan — Game System Roadmap

> **This document is the authoritative source of truth for the Akwaan game system.**
> It carries both the product/architecture design (§0–§15, largely unchanged since the original build) and the
> current implementation status (status legend, baseline, current state and the Master Checklist below, plus §16–§20). Where a design section has been overtaken by a
> later decision it is marked `SUPERSEDED` in place rather than deleted, so the reasoning survives.
>
> The name is settled: **Akwaan**. The earlier candidate list (Kawn, Shalla, Falak) is closed. Internal code
> identifiers remain neutral and are *not* brand-named — that rule from §13 still stands.

**Companion document:** [`docs/WORLD_CONTENT_EXPANSION_PLAN.md`](docs/WORLD_CONTENT_EXPANSION_PLAN.md) is the
authoritative record for the **shared content catalog** — target Worlds/Scopes, wave audits, duplicate
remediation, and the Final Catalog Audit. This roadmap references it; it does not duplicate it.

---

## Status legend

Used consistently throughout this document. **A design decision being approved is not implementation.**

| Marker | Meaning |
|---|---|
| ✅ **IMPLEMENTED & VERIFIED** | Exists in code/runtime **and** has been validated by tests or audit |
| 🚧 **IN PROGRESS** | Implementation genuinely exists and is actively incomplete |
| 🟡 **DESIGN APPROVED — NOT IMPLEMENTED** | Product decision made; implementation not started or incomplete |
| ⬜ **NOT STARTED** | No meaningful implementation, or no decision yet |
| ⚠️ **KNOWN DEBT / FOLLOW-UP** | Non-blocking technical or product work that remains |

---

## Baseline reference

Recovery points for future sessions. Both are on `origin/main`.

| Baseline | Commit | Subject |
|---|---|---|
| **Shared Content Catalog** *(current)* | `302bc37` | `feat(content): establish Akwaan shared-content catalog baseline` |
| Deployment / performance | `4f33704` | `perf: optimize live game runtime and realtime synchronization` |
| Lifecycle / anti-freeze | `0961082` | `game lifecycle fixed` |

Performance acceptance state at `4f33704`: **READY TO DEPLOY WITH KNOWN NON-BLOCKING DEBT**.

### Where things stand — 2026-11-23 · القطعة الدخيلة: FOUR-PIECE CONTRACT RETIRED — ⬜ SOURCE ONLY, NOT MERGED, NOT DEPLOYED

**Owner decision (2026-11-23).** القطعة الدخيلة is one thing: a photograph of a real vehicle in which exactly one
part has been changed — a front grille, the headlights, the exhaust, the steering wheel, the gear selector, and so
on — and the team points at the changed part. The earlier contract, four numbered part images with one intruder to
pick, was built on a misreading of the mechanic. It is **retired, not kept for compatibility**, and the owner accepted
that any record still carrying it becomes unplayable.

| Item | State |
|---|---|
| Branch | `chore/remove-odd-piece-v1`, from `main` `7b67c0c9` — ⬜ not pushed, not merged, not deployed |
| Backend | The four-piece gameplay plugin, its commands, its content validator, plan builder and explainer scenario are removed. One plugin is registered for `odd-piece`. A payload with no `version`, or `version: 1`, is not a payload and is refused wherever one is required. A stored explainer written for it is served as no explainer. |
| Frontend | The four-piece board, its phone controller, the Admin version selector, the four-piece explainer and its bundled images are removed. A record with the retired payload opens in the Admin form as a blank puzzle. |
| Data | **No migration and no deletion was run.** Local Docker database: 0 `odd-piece` ContentItems (read 2026-11-23). Production was **not read**; any four-piece record there stays stored and is simply never selected or launched. |
| Identifiers | The surviving contract keeps its stored `version: 2` field and its `…V2…` / `…Hotspot…` identifiers and issue codes, so existing records and tests keep their meaning. They no longer imply a second version exists. |
| Verification | Backend unit suites green (224 suites / 3,724 tests across world-content, match, live-game-sessions, content-engine, scripts and the rest); frontend typecheck clean and 2,064 of 2,070 tests green. The 6 failures are in `landing-sections`, `semantic-colour-scope`, `challenge-explainer-colour` (Combo) and `content-engine-overlap-acknowledgment`; all 6 fail identically on untouched `main` `7b67c0c9` and none reads a file this branch changes. Integration specs (need Mongo) were **not run**. |

Earlier entries and §16.7's dated records describe the four-piece contract as it stood when they were written. They
are history and are not rewritten; where they say it "remains valid" or is "retained for compatibility", this entry
supersedes them.

### Where things stand — 2026-11-20 · GIT CONSOLIDATION · MECHANIC TUTORIALS IN PRODUCTION · PR #77 — ⚠️ GITHUB `main` IS AHEAD OF THE DEPLOYED BACKEND

**Git consolidation (2026-11-19/20).** 30 registered worktrees were consolidated into **one clean primary checkout**,
`/Users/muath/akwaan`, on `main` (`b7cb89de`, equal to GitHub). Unfinished local work was preserved in verified
recovery packages; unique branches, commits and the two stashes were retained. **Preserved is not implemented:**
archived WIP (including Phase 1 below) is not in `main` and not deployed. No Production database or R2 mutation
occurred during the Git cleanup.

**Release inventory — six separate facts (verified 2026-11-20):**

| Layer | State | Evidence |
|---|---|---|
| GitHub `main` | `b7cb89de` (PR #77) — contains PRs #66–#77 | `git` / `gh pr view` |
| **Render backend (deployed)** | **`b5fa23bf`** — PRs #66–#73 plus the two Production hotfixes (Odd Piece V2 TypeScript narrowing `9130dcdc`, Combo tutorial DTO 4 stages `b5fa23bf`). **Lacks PR #75.** Auto-Deploy **OFF** (dashboard; `render.yaml` still says `autoDeploy: true` — drift) | `/health` → `commit: b5fa23bf…` |
| **Vercel frontend (deployed)** | **`b7cb89de`** — every `main` push deploys Production automatically | GitHub Production deployments |
| Production database content | 19 World-specific Mechanic Tutorials published (revision 1, below). DB name still **`lammah-quiz`**; `Akwaan-prd` migration ⬜ pending | public read-only tutorial API |
| Production QA | Mechanic Tutorials release QA passed (incl. mobile 390 px, release report) and re-confirmed read-only via the public API. ⬜ Multi-device gameplay/reconnect smoke, Admin permanent-deletion Production check | — |
| Unmerged archived development | Phase 1 Readiness / Match Parity, Celebrities, Content Production / Gemini authoring, Moving XO authoring, older primary-checkout WIP | recovery packages |

**What `main` vs Render means.** Between Render `b5fa23bf` and `main` `b7cb89de` the **only backend difference is
PR #75 (RYO payoff)**; PRs #74 and #76 are frontend-only (already live on Vercel) and PR #77 brought the two
already-deployed hotfixes into `main`. **Render has not been redeployed after PR #77.**

> ⚠️ **Do not deploy the latest `main` backend yet.** PR #75 implements the **product-approved** symmetric RYO payoff
> (§6.1, approved 2026-11-19) and is merged, but it is **not yet deployed**: Production still scores with the previous
> matrix. The tutorial outcome test `mechanic-tutorial.policy.spec.ts` › *tutorial outcome derivation › loses a point
> only on a failed steal* **fails on `main`** (and on the tested merged tree) and passes on the deployed backend line,
> because the tutorial outcome derivation still encodes the previous payoff. Remaining work — a separate task:
> (1) align the tutorial outcome derivation with the approved §6.1 rules, (2) update its outdated test expectations, (3) run the gameplay/scoring regression suites, (4) obtain explicit authorization before deploying the backend (debt #49, #50).

**PRs #66–#77 (all merged to `main`):**

| PR | Merge | Scope | Render | Vercel |
|---|---|---|---|---|
| #66–#70 | `e5022ff`…`8c69aac` | Pre-launch cleanup: hygiene, legacy Lammah removal, Admin permanent deletion (fail-closed `PERMANENT_DELETION_ADMIN_IDS`), ops/VPS (`TRUST_PROXY`, `APP_COMMIT_SHA`, cleanup tool, `docs/operations`), roadmap | ✅ | ✅ |
| #71 | `0f6ec0e` | Admin tutorial editor: Bomb `nextQuestion.media`, Top 5 entry ids | ✅ | ✅ |
| #72 | `a4df3d9` | Docker: skip optional ONNX CUDA download (Render build) | ✅ | — |
| #73 | `e25bbb6` | Mechanic Tutorials: 3-image Bomb, no cross-World generic fallback, 4-stage Combo | ✅ | ✅ |
| #74 | `d079c78` | المرحلة board UI (frontend) | n/a | ✅ |
| #75 | `568e73a` | RYO symmetric payoff (backend scoring) | ⬜ **not deployed** | n/a |
| #76 | `a426ef4` | Admin: Top 5 scoped-decision default, Odd Piece V2 tutorial fields (frontend) | n/a | ✅ |
| #77 | `b7cb89d` | The two Production-only backend hotfixes brought into `main` | ✅ (already live) | ✅ |

**Phase 1 — Playable Content Readiness & Match Parity: 📦 ARCHIVED — not merged, not deployed.** All 43
changed/untracked entries are recoverable and the full recovery was independently verified. An independent review
approved it with follow-ups (full real-Mongo rerun on the final tree, split commits, roadmap entry) — it is **not complete
and not ready for integration** until those requirements are resolved.
Known Top 5 race (predates Phase 1, debt #51): removing the final player of a team can make rotation construction
fail **after** the persistent turn mutation, outside the launch compensation; correction and a real-Mongo regression
test are deferred.

**Still open before launch** (statuses unchanged unless noted): Celebrities content and media; Content Production /
Gemini authoring; Moving XO authoring and tutorial; Odd Piece V2 **competitive** content and activation (a V2
*tutorial* example is published — gameplay V2 stays gated); unmerged historical primary-checkout changes; Admin
permanent deletion — Production verification and the operator allowlist (`PERMANENT_DELETION_ADMIN_IDS`, unconfirmed
on Render); multi-device Production gameplay/reconnect smoke; physical-device QA (#38, #41); `lammah-quiz` →
`Akwaan-prd` migration (`docs/operations/DATABASE_MIGRATION_PLAN.md`); `TRUST_PROXY` on the live host.

### Where things stand — 2026-11-18 · PRE-LAUNCH CLEANUP, LEGACY REMOVAL & ADMIN PERMANENT DELETION — HISTORICAL SNAPSHOT (superseded 2026-11-20: merged as PRs #66–#70 and deployed on Render `b5fa23bf` and Vercel; see the 2026-11-20 entry)

**New Product Owner decisions (2026-11-18):**
- **Target public launch: 2026-12-01.**
- **Retention policy:** essential = approved Worlds, Scopes, mechanics and their configuration, canonical ContentItems,
  media and rights, authoring knowledge, content provenance/audit, necessary config. **Disposable** = old
  sessions/Matches/runtimes, test accounts and participants, scoring/presence/exposure history, test analytics,
  abandoned prototypes, canceled mechanics and their exclusive content. Production deletions still need
  separate authorisation against an exact manifest.
- **Admin permanent deletion is required** (World, Scope, mechanic, ContentItem, World detach, disposable history),
  with impact preview, explicit confirmation without typing the name, and audit.
- **Production database name:** `lammah-quiz` → **`Akwaan-prd`**, as the **last** pre-launch cutover. Not created,
  not migrated; plan in `docs/operations/DATABASE_MIGRATION_PLAN.md`.

**Implemented in five stacked PRs on `main` `71261a2` (hygiene → legacy removal → permanent deletion →
operations → roadmap):**
- **Legacy (Lammah-era) system removed** per §0.2: classic game (`games`, `question-history`, parent-game port),
  `questions`, `categories`, `catalogs`, `music`, the old AI question generator and research subsystem, the
  audio (ffmpeg/yt-dlp) pipeline, frontend classic game and legacy admin pages, password-login UI (backend auth
  endpoints kept). OpenAPI/Orval contract regenerated (Auth, Users, Subscriptions only). ~880 files, ~−87k lines.
  Stored `parentGameId` fields stay readable on sessions; `/uploads/**` URLs keep being served.
- **Admin permanent deletion (§19.1) — ✅ implemented & verified locally** (details in §19.1); execution is
  fail-closed behind `PERMANENT_DELETION_ADMIN_IDS` until the PO names the operators.
- **Repository hygiene:** the unused Lammah logo, dead frontend files, ad-hoc probe/push scripts and pre-Akwaan
  docs removed; `ts-loader` dropped with the legacy dependencies. (The committed Playwright screenshots were
  removed separately on main by #65, `71261a2`.)
- **VPS portability:** `TRUST_PROXY` (unset = unchanged behaviour; verified through a real proxy hop, spoofed headers
  ignored with `1`, never use `true`; OTP per-IP limiting follows it) and host-neutral `APP_COMMIT_SHA` (falls back
  to `RENDER_GIT_COMMIT`). Provider-neutral readiness matrix and checklist: `docs/operations/VPS_DEPLOYMENT_READINESS.md`.
- **Disposable test-data tooling:** `backend/src/scripts/cleanup-disposable-test-data.ts` — dry run by default,
  explicit environment + database, refuses to delete in Production. Local dry run matched the inventory
  exactly; execution rehearsed on a **copy** of the local DB (idempotent, 0 dangling references); the shared
  local `lammah-quiz` and Production were not modified.

**Validation (isolated worktree):** backend tsc/build ✅, unit 212 suites / 3,578 tests ✅; frontend tsc/build ✅,
lint ✅; full real-Mongo integration **41/41 suites, 662/662 tests** ✅ (baseline 45 suites: legacy suites removed with
their systems), including the new `admin-permanent-deletion` suite (13 scenarios incl. creation/deletion race and rollback). Pre-existing, unchanged: backend Prettier debt (213 errors in
content-engine files) and one stale frontend expectation (`content-engine-overlap-acknowledgment` #1, red since #61).

**Still open before launch:** Production read-only dry run + separately authorised test-data cleanup; VPS
provisioning decisions (Atlas tier/backups, frontend host, region); production compose/backups/monitoring;
`TRUST_PROXY` on the live host (Render very likely collapses client IPs today); subscriptions decision (no longer
enforced anywhere); e2e login helper still drives the removed password form; dead classic-Bomb launch path in
live-game-sessions; physical-device QA (#38, #41); final `Akwaan-prd` migration.


### Where things stand — 2026-11-18 · CONTENT ENGINE QUICK REVIEW + GAMEPLAY RECOVERY + PREFLIGHT V6 RELEASE

| Release | Implementation and local validation | Git and deployment | Production verification / limits |
|---|---|---|---|
| [PR #61](https://github.com/MuathAlkathiri/akwaan/pull/61) — Quick Human Review + authorized READY publication | ✅ Implemented & locally verified: 146 isolated MongoDB Content Engine integration, 53 focused backend and 59 frontend tests; typechecks, builds and isolated Chromium workflows. Eligible RYO/Closest candidates use authenticated `HUMAN_DIRECT_REVIEW` decisions with durable attribution, standard rejection reasons, and Quick or Detailed Review; authorized approval creates/reconciles canonical DRAFT then promotes to READY through `ContentItemService` readiness, compatibility, revision and audit gates. Contradiction, deduplication/overlap, inventory, media and rights safeguards remain; retries reconcile partial or uncertain outcomes. This is human judgment, not operationally reliable machine fact verification. | ✅ Merged `235cf6f5566b0f17ad5cd6f06be252f419603233`. Vercel Production deployment succeeded; Render manually deployed that backend commit before PR #62. The release bundles the official Noto Kufi Arabic variable font with SIL OFL, preserving `--font-display` and weights 600–700 to avoid the Next.js Google font-loader failure; Readex Pro is unchanged. | ⚠️ Authenticated Production approve-to-READY E2E remains untested. READY requires explicit authorization and eligibility; code deployment alone does not make content available. Existing Football DRAFT items were not automatically promoted; any canonical promotion is separately authorized. |
| [PR #62](https://github.com/MuathAlkathiri/akwaan/pull/62) — gameplay recovery | ✅ Implemented & locally verified: 23 RYO real-Mongo lifecycle, 12 ownership/reconnect integration and 168 focused unit tests; backend typecheck, build, lint and diff checks passed. Newest runtime is selected before terminal/expiry filtering. Server-internal `PresentationReady.executeDeadline` revalidates persisted deadline identity, due time, generation, revisions, expiry, policy and lifecycle in the transaction; initial multi-surface timeouts activate through the canonical transition. Ordinary client acknowledgements remain socket-authenticated; client `readiness-timeout` is rejected in both DTOs and ordinary execution. Stale callback bookkeeping, replay, duplicate dispatch and socket/deadline interleavings are covered. The client timeout exploit failed before the security fix and passed afterward. | ✅ Feature `76ed22fc0c9ccd4ba4f03affeace3188d82f82c8`, security follow-up `3fb0dc993abe4d31278ad8cc95969c6dfd051ffe`; merged `26fd54c866751feb22f39139ad93ba8a68e60bc6`. Vercel skipped an unaffected frontend build. Render manual deployment `dep-dbue1u8m7kps73c4m1u0` built that commit and reported it live; startup diagnostics show MongoDB connected, presence, scheduler and convergence bootstrap, and Nest startup. The supplied startup log reports no scheduler retry exhaustion or socket-only timeout failure. | ✅ Independent read-only `/health` on 2026-11-18 reports `status: ok`, database connected and exact commit `26fd54c866751feb22f39139ad93ba8a68e60bc6`. ⚠️ This is not a gameplay transaction or multi-device reconnect smoke; affected session identities and player impact remain unknown. No historical runtime repair was performed. |
| [PR #63](https://github.com/MuathAlkathiri/akwaan/pull/63) — Preflight V6 challenge launch experience (§22.1.1) | ✅ Design approved (Preflight V6). ✅ Implemented & verified locally across 3 frontend files (`challenge-preflight.tsx`, `inline-mechanic-tutorial.tsx`, `unified-preflight.test.tsx`): `tsc`, `lint`, and `next build` (38/38 routes) passed; V6-focused suites passed (9/9 files, 140/140 tests; all 19 tutorial/explainer frontend files, 205/205 tests pass); real local multiplayer browser QA (1 host + 4 phones, join/readiness/reconnect, 3-item RYO, repeat-encounter recap) reported passing. ⚠️ Full frontend test suite is not entirely green due to separately tracked concurrent WIP and jsdom timeline-raf timing debt. | ✅ Feature commit `5eebe19b30082ddf7451caaa6ea356639890f637` (`5eebe19`) on `feat/preflight-v6-release`, merged into `main` as `9f2121f9b3319748a818cf3acfd4ed3e6df496cd` (`9f2121f`). ✅ Vercel Production deployment `7867859525` succeeded (`https://akwaan-frontend.vercel.app`); backend was not changed by this release. Rollback target: Vercel deployment `7860975776` (`235cf6f`). | ✅ Public read-only production smoke passed: `/`, `/how-to-play`, `/matches/000000000000000000000000` returned HTTP 200 (`/dev/explainer/ryo` 404 as expected in production); live chunks `2022-08a07961ce6ef8b6.js` and `5497-89d8d600c4f30250.js` verified carrying V6 markers; desktop (`1440×900`) and mobile (`390×844`) Playwright checks on `/` and `/how-to-play` passed with 0 console/page errors and 0 horizontal overflow. ⬜ Authenticated Production multiplayer smoke (creating a live Match with 4 phones) was not performed to avoid mutating production data. |

- **Shipped (2026-11-19) — المرحلة board redrawn on the approved station map ([PR #74](https://github.com/MuathAlkathiri/akwaan/pull/74)):** ✅ Design approved and merged to `main`; Vercel Production deployed. Squares became discs sized to leave the serpentine run visible between them, numerals returned to disc centres, safe tiles carry checkpoint green, and the surface gained the approved artboard's orbital ground, tactical grid, corner brackets and the printed 1 → 16 run. Routes were rebuilt as the four-layer tube (halo · navy casing · gold or red core · highlight) and now mount only where they currently mean something — a token on the source tile, or the square firing mid-replay — because eleven routes converge on five destination tiles and drawing them all at rest buried the board; the destination badge carries the route until the tube is worth seeing. The tile-face test's square assertion was updated to count discs. ⚠️ The pre-merge test run was executed from the repo root, where `@/` does not resolve, so it reported "no tests" rather than passing; the suite was re-run from `frontend/` after the merge.

- **Design approved (2026-12-22) — RYO new round (§6.1, §8):** 🟡 replaces the symmetric matrix below: a correct answer and a correct read each pay +1, nothing is deducted, and a private confession and an 8-second confrontation are added. Not implemented.
- **In progress (2026-11-19) — RYO payoff matrix made symmetric (§6.1, §8):** 🟡 Product direction approved; 🚧 backend implemented on `feat/ryo-payoff`, not yet merged or deployed. **Update 2026-11-20:** merged to `main` as PR #75 (`568e73a`) but **not deployed** — Render `b5fa23bf` runs the previous matrix; the approved design is implemented; deployment waits for the tutorial outcome derivation to be aligned with §6.1, its test updated, regressions run and an explicit backend deployment authorization (debt #49, #50). `RyoPayoffMatrixRule` now resolves one question — did the deciding team's read match the outcome — paying `+1` when it did and `−1` when it did not, and emits a second event (`ryo.trust.vindicated`) paying the answering team `+1` when it was doubted and right anyway. Existing reason codes are deliberately unchanged: `ryo-demo-scenario.ts` and the explainer suites key off them and are under concurrent authorship. ⬜ Player-facing copy — the explainer and the `شاكك فيهم`/`متأكد منهم` option descriptions in `ryo-decision.presentation.ts`, which still describe the old payoff — is owned by the concurrent tutorial workstream and is **not** covered by this change. ⬜ Backend suite not yet run (fresh worktree without `node_modules`).

- **New workstream opened (2026-11-18) — Universal Interactive Mechanic Tutorials — V6 Experience Expansion (§22.1.2):** 🟡 Product direction approved; 🚧 implementation and Production publication in progress. *(Historical — superseded 2026-11-20: 19 World-specific tutorials published in Production; see §22.1.2.)* Every eligible playable mechanic will use the approved V6 stage language, canonical GSAP timeline architecture, and Admin-managed example scenarios (`worldId + challengeTypeId` → generic mechanic fallback → no tutorial) with server-derived outcomes. RYO V6 is live in Production; 10 additional mechanics already have Codex-authored GSAP explainers, scenario types, backend policies, and Admin editors on `main`, but still require V6 stage/phone alignment, `GenericV6TutorialSection` timeline-playback synchronization, `OddPieceTutorialEditor` V2 scoped authoring support, and authorized Production tutorial publication (plus `Moving XO` tutorial implementation once its final Arabic name/choreography is approved). See §22.1.2.

⚠️ **Release follow-ups:** authenticated Production approve-to-READY smoke; multi-device Fair-Start/reconnect
smoke; authenticated Production multiplayer Preflight V6 smoke; investigation of unidentified historical rearm failures; deterministic deadline retry classification;
post-commit exposure-observer crash/reconciliation window; Jest integration `--forceExit` and open test handles.
Production health, deployed Git code, production gameplay behavior and historical data correction are separate facts.

### Where things stand — 2026-11-16 (later) · BOMB SUBMISSION RELIABILITY (F1–F3) — HISTORICAL LOCAL SNAPSHOT

The Bomb end-to-end audit (2026-11-16) found three ways a player could type an answer and still lose the turn.
At this milestone all three were fixed **locally, frontend only**, while Production (`98ee362`) still had them.
**Later release:** PR #59 merged as `c4181e0`; Vercel Production `235cf6f` includes it. Physical-device QA
remains open; deployment is not proof the affected gameplay was exercised in Production.

| # | Confirmed root cause | Local fix |
|---|---|---|
| F1 · P0 | A connection that still reads *connected* but carries nothing (phone slept, Wi-Fi ↔ mobile data). Socket.IO's default heartbeat (25 s + 20 s) takes up to ~45 s to notice — longer than a Bomb team's clock — and every retry went through the same dead connection (three sends, "unknown" after 12.5 s), while the server kept the holder and ran the clock. | Silence is now probed with the existing participant heartbeat (2.5 s). An answered probe means a slow server: the same command is resent on the same connection once fresh state is in hand. An unanswered probe means a dead connection: it is replaced through the existing presence-recovery path, the new connection must deliver authoritative state, and only then — if the turn, question and ownership still apply — is the **same command id** resent (a lost-ack command replays as a duplicate). Returning to the tab, a restored page and a regained network also check the connection. No server or heartbeat change: shortening the global heartbeat was rejected as unnecessary churn for every consumer. |
| F2 · P0 | The countdown fell back to the phone's own clock when it disagreed with the server by ≥ 60 s — exactly when that clock is wrong. A phone ≥ 60 s fast read the running clock as spent, hid the answer box and showed «انتهى وقتكم» while the server still had time; a slow phone froze. | Server time is always the snapshot's own stamp plus the time elapsed on the phone since it arrived, so any constant device skew cancels. Server authority over deadlines is unchanged. The ~one-way-latency optimism of the display was investigated and **not** changed (it errs towards *more* time, so it can never lock out a valid holder; the server still rules on a late answer). |
| F3 · P1 | A stale-revision refusal was retried 250 ms later against whatever the phone held (the provider's ref catches up only after React renders), so it could go stale again and end as «ما وصلنا رد» although the server had replied each time. | A stale refusal is retried only against a snapshot newer than the revisions the command carried, delivered by the socket itself; still bounded to three sends; a final stale refusal — or no newer state — is reported as a **refusal**, never "no reply". Ownership, question, phase and deadline are re-checked before any resend. |

**Unchanged by design:** 30 s continuous team clocks, no refund, the 5 s skip penalty, handoff and initial-holder
rules, READY → host Start → Fair-Start, server-side CAS and authorisation, scoring once, no grace time.
**Evidence:** new `frontend/src/test/bomb-submission-reliability.test.ts` (19 cases) and a Bomb panel test with
±61 s / +1 h device skew — 12 of the original 17 and both fast-clock panel cases fail on `98ee362` and pass now; six
superseded expectations in `match-socket.test.ts` updated to the new contract; two real-Mongo cases prove a
resent or stale-then-refreshed answer lands exactly once. Frontend 188 files / 2180 tests, backend 4079 tests,
Bomb real-Mongo 32/32; typecheck, lint and production build clean.
**Still open:** physical-device confirmation (iPhone sleep/lock, Wi-Fi→LTE, Android keyboards) — not performed;
a forced reconnect of a live-but-very-slow connection can hand the bomb to a connected teammate through the
existing disconnect rule (no turn is lost); Bomb content aliases (exact matching) and the paused-session Send
button remain separate follow-ups.

### Where things stand — 2026-11-16 · GLOBAL CAPTAIN + TIMER EXPERIENCE (PR #57) DEPLOYED · PHYSICAL QA PENDING · (PR #56 deployed 2026-11-15)

Three pieces of work, at three different stages. Keep them apart.

| Work | Design | Implementation | Git | Deployment |
|---|---|---|---|---|
| **P0 gameplay integrity — PR #56** (Bomb answer-submission lockouts, server-owned command hardening, guarded answer matching) | ✅ Approved | ✅ Implemented & verified | ✅ Merged — `f919e0d` | ✅ Vercel frontend `f919e0d` verified (bundle markers); ✅ Render backend `/health` reported `f919e0d` on 2026-11-15 (deployed manually by the PO) |
| **Timer Experience** (stage-size four-state countdown, opt-in room sound, compact phone chip) | ✅ Approved | ✅ Implemented & verified **locally** — frontend presentation only; functional sound fixes 2026-11-16 (below) · ⚠️ device QA outstanding | ✅ Merged — PR #57, `98ee362` | ✅ Deployed 2026-11-16 — Render `/health` = `98ee362` · Vercel production `98ee362` · ⚠️ physical-device QA pending |
| **Global Lobby Captain & Team Action Assignment** (§16.11) | ✅ Approved for every eligible mechanic (Combo and Bomb finalised 2026-11-16) | ✅ **Implemented & verified locally** (2026-11-16) · ⚠️ physical-device QA outstanding | ✅ Merged — PR #57, `98ee362` | ✅ Deployed 2026-11-16 — Render `/health` = `98ee362` · Vercel production `98ee362` · ⚠️ physical-device QA pending |

**PR #56 — outstanding.** Tolerant answer matching (`C4_GUARDED_V1`) ships **disabled**; it is activated only by
`ANSWER_MATCHING_TOLERANT_MECHANICS`, which must stay unset. ⚠️ The PO has not yet confirmed in the Render
dashboard that the variable is absent. ⬜ The production catalog dry run (answer-collision audit) is blocked on
read access — no admin token or read-only DB user was available to the agent; credentials must never be pasted
into a chat. ⬜ A Marhala playtest with tolerance on, and physical-device QA of the Bomb fixes, remain.
Rollback targets: Vercel deployment of `7147c3d`; Render `17f895e`.

**Timer Experience — functional fixes (2026-11-16, verified locally).** Countdown cues stay silent while the
question or clue is audio in القنبلة, مين أقرب and القطها (المرحلة, اقرأ خصمك and من أول نغمة already were); the
sound switch shows *off* after a reload until an explicit press unlocks audio; a storage-blocked browser keeps the
choice in memory for the page; a second is never announced twice — not across a Bomb handoff between team clocks,
nor when network latency bounces the display. Server deadlines and Bomb's continuous clock are unchanged.
Synthesized cues remain provisional. Visual design untouched (Challenge Page UI freeze).

**Global captain — implemented & verified locally (2026-11-16).** Every eligible mechanic follows the approved
policy (§16.11), Combo and Bomb included; backend, real-Mongo, frontend and visual gates passed. Physical-device QA
remains. The full integration suite is not green only because of the unrelated `player-catalog` failures (debt
#37). Merged as PR #57 (`98ee362`) and deployed 2026-11-16 (see the release ledger below). No Production data or content was changed by the release.

**Release ledger — Global Captain + Timer Experience (2026-11-16).**

| Stage | State |
|---|---|
| Implemented & verified locally | ✅ Backend 4050 / frontend 2157 tests; full real-Mongo suite on the release-only tree 45 suites, 658 tests, 0 failures |
| Committed & pushed | ✅ `release/global-captain-timer`: `3bab55f` timer · `aef59ba` captain backend · `070cf84` captain frontend · `c844d20` roadmap — 81 files, concurrent work excluded |
| Merged | ✅ PR #57 → `main` at `98ee362` |
| Frontend — Vercel | ✅ Production deployment `98ee362` (GitHub deployment record); live bundle carries the release markers |
| Backend — Render | ✅ Manual deploy by the PO; `/health` = `{status: ok, database: connected, commit: 98ee362}` |
| Production API smoke | ✅ New `PATCH …/teams/:teamId/captain` answers 401 unauthenticated (404 before deploy); `/health`, the public `/worlds` catalog and the frontend steady at 200 across repeated probes. Platform logs were not available to the agent |
| Gameplay smoke (signed-in host, phones) | ⬜ Not performed by the agent — no browser session or credentials; moves to physical-device QA |
| Physical-device QA | ⬜ **Pending** (§19 debt #38) |
| Migration / data | None. `ANSWER_MATCHING_TOLERANT_MECHANICS` remains unset |
| Rollback | Render → `f919e0d`; Vercel → the previous production deployment (`f919e0d`) |

### Where things stand — 2026-11-10 · CONTENT ENGINE REVIEW UX PHASES 1–3 — ✅ IMPLEMENTED & DEPLOYED

PRs #50–#52 are merged and deployed to Vercel; main at this milestone is `eccba7f`. The Phase 3 public
bundle and unauthenticated page load were checked; authenticated candidate review smoke for Phases 1–3 remains
**PENDING**, so this is not comprehensive production verification. Render health later returned HTTP 200,
database connected, backend commit `6d39937`; Render deployment history was not independently checked and the
cause of the earlier health timeouts remains unconfirmed. Scope, validation and accepted debt: §30.23.8.

### Where things stand — 2026-11-08 (later) · CONTENT ENGINE DEDUPLICATION ACCURACY & REVIEW UI (PRs #46–#48) — ✅ IMPLEMENTED & VERIFIED IN PRODUCTION · candidate approval ⬜ PENDING

Main is `02aebc1`. Render serves `6d39937` (`/health` verified). PR #48 is frontend-only, and Render was not
redeployed for it (Render Auto-Deploy is Off). The only production data mutation was the operator-authorized
five-candidate deterministic rescreen pilot (§30.23.7). No generation, approval, rejection, overlap acknowledgment,
DRAFT, publication or R2 change occurred.

| Workstream | PR · merge | Git merged | Production deployed | Production verified |
|---|---|---|---|---|
| Overlap comparison UI | #46 · `ecb090e` | ✅ | ✅ Vercel (frontend; the PR also adds a backend integration test only) | ✅ comparison cards render and load reference content in the production Admin (2026-11-08) |
| Deduplication accuracy | #47 · `bcb139e` → `6d39937` | ✅ | ✅ Render `dep-dbodbdou01pc73euhtd0` (manual; live 2026-11-08 23:06 +03; previous `92aee39`) · ✅ Vercel production | ✅ `/health` = `6d39937`; no Content Engine errors in logs; five-candidate rescreen pilot |
| Review UI corrections | #48 · `1a5fdab` → `02aebc1` | ✅ | ✅ Vercel production deployment `7641666052` · Render unchanged | ✅ authenticated read-only production Admin check (desktop + 390 px) · ⬜ preview not verified while authenticated |

- ✅ **Five-candidate rescreen pilot COMPLETED.** The unrelated legacy VOTE warnings are gone. No proven duplicates;
  three shared-answer overlaps remain actionable (§30.23.7).
- ⬜ **Human approval/publication of those candidates: PENDING.** All five remain awaiting human review; no DRAFT exists.
- ⚠️ Gameplay startup errors seen during the #47 deploy **predate it** and are tracked separately (§19 #34). New
  debt: §19 #30–#35.

### Where things stand — 2026-11-08 · CONTENT ENGINE G1 — ✅ MERGED & DEPLOYED · first production transaction ⬜ NOT YET EXERCISED

Content Engine historical inventory and approval safety is implemented, merged, deployed and verified by health
and read-only smoke checks: [PR #45](https://github.com/MuathAlkathiri/akwaan/pull/45), merge commit
`92aee396afbe4bb375a7cbcbe7d9e9523a2583fd`, Render deploy `dep-dboavm5g1s2s73emefh0`, Vercel production
deployment `7639200678`, production database `lammah-quiz`; all five new MongoDB indexes are READY. See §30.23
for scope and remaining verification. **The first real G1 approval/DRAFT transaction on production M0, and
production generation and judging through this newly deployed pipeline, remain unexercised.** No paid generation,
production content mutation, or Pilot 02 change occurred as part of this release verification.

### Where things stand — 2026-11-07 · PRESENCE INSTANCE OWNERSHIP + RECONCILIATION FIX — ✅ MERGED & DEPLOYED

The participant-presence deploy-safety work is merged and running in production. Main is `0e9a445`; Render serves
`0e9a445` (`/health` commit verified). **No operator-initiated production data mutations** (normal application lease
operations are expected). The legacy presence purge (`PRESENCE_LEGACY_PURGE`) was never armed or run.

| Workstream | PR · commits → merge | Engineering Ready | Git merged | Production deployed | Runtime activated | Player verified |
|---|---|---|---|---|---|---|
| Startup diagnostics | #40 · `c8da306` → `85a3ef5` | ✅ | ✅ | ✅ Render `dep-dbn845ugekts739bc970` (shipped in `9b36835`); startup milestones observed in production logs | ✅ | n/a |
| Presence instance ownership + graceful shutdown (`tini`) | #41 · `042c43c`, `7c07c61`, `0e3b3f0` → `9b36835` | ✅ | ✅ | ✅ Render `dep-dbn845ugekts739bc970`; Vercel `9b36835` (frontend recovery protocol) | ✅ lease registration observed; SIGTERM release observed on instance shutdown (exit 0) | ⬜ **production multi-device gameplay not verified** |
| Presence reconciliation quarantine + backstop bounds | #42 · `5c06ec8` → `0e9a445` | ✅ | ✅ | ✅ Render `dep-dbnhnq67bikc73cj7nrg`; `/health` = `0e9a445` | ✅ | n/a |

- **Before #42 (production logs, old code):** every third ownership tick reconciled 44–50 sessions, including
  expired abandoned runtimes, taking 5.7–6.9 s against a 5 s interval, and repeatedly failed six runtimes that
  cannot be restored.
- **After #42 (production monitoring window, ~12 min after deploy):** no slow reconciliation ticks (≥ 2.5 s) and no
  recurring reconciliation failures were observed. Quiet ticks are not logged individually, so this rests on the
  absence of slow/failed tick logs, not on observing each tick.
- **Quarantine:** no quarantine events were observed in production. The six historically invalid runtimes are now
  past `expiresAt`, so the playable-runtime backstop excludes them; they remain stored (§19 #28).
- **Still open:** the earlier `faf6436` Render deploy failure is unexplained (§19 #29); later deploys started
  normally.

### Where things stand — 2026-11-06 · OPEN WORK CLOSURE — ✅ MERGED & DEPLOYED · Odd-Piece V2 ⬜ NOT ACTIVATED

All open engineering work from the stale primary checkout was finished, verified and released through PRs #23–#27.
Main is `dcb520e`. **No production data, content, media or board binding was changed.** Odd-Piece V2 ships its code
but remains unselectable by every production board.

| Workstream | PR · commits → merge | Engineering Ready | Git merged | Production deployed | Content Ready | Runtime activated | Player verified |
|---|---|---|---|---|---|---|---|
| Cars Odd-Piece V2 + C.2 lifecycle fixes (§16.7) | #23 · `3fbd091`, `87d1b36` → `2f43b2b` | ✅ | ✅ | ✅ Vercel `7589575897`; Render healthy after `main` auto-deploy | ⬜ no rights-cleared original/modified pairs | ⬜ gated by design | ⬜ |
| Fair-Start readiness withdraw retry | #24 · `1ea1286` → `dc69249` | ✅ | ✅ | ✅ (in Vercel `7589910162`; backend via auto-deploy) | n/a | 🟡 no flag; active once Render runs `main` (SHA not exposed; health ok) | ⬜ |
| Integration baseline repair (3 product defects) | #25 · `ac79271`, `bc83d39`, `acc2038`, `634e866` → `0523da5` | ✅ | ✅ | ✅ Vercel `7589910162`; backend via auto-deploy | n/a | 🟡 no flag; active once Render runs `main` (SHA not exposed) | ⬜ no production engine job run |
| Impeccable advisory setup | #26 · `1f45c2b` → `858ea43` | ✅ | ✅ | n/a (tooling only) | n/a | n/a | n/a |
| GSAP tutorials — Top 5 round-trip test + 9 dev previews | #27 · `9c13356` → `dcb520e` | ✅ | ✅ | ✅ Vercel `7590026865` (`/dev/*` return 404 in production) | n/a | n/a | n/a |

- **Odd-Piece V2 (#23).** Backend runtime, canonical V2 payload validation, Admin hotspot editor, shared-screen and
  phone panels, Reveal, and the two C.2 lifecycle fixes with regression tests. **Production gate:** the selector tags
  stored V2 payloads `oddPieceVersion: 2` and the launcher refuses them; new selector tests prove a V2-only pool
  refuses to launch (both fail if the tagging is removed). **Content-engine compatibility:** engine drafts enter
  through the canonical `contentItems.create` → `ContentItemCompatibilityPolicy` → version-aware
  `validateOddPiecePayload`, the same validation Admin authoring uses; the engine does not generate odd-piece
  content today (§30.22 not implemented). **Live E2E re-run on the merged code:** isolated Nest + Mongo replica set
  + Socket.IO, one shared screen and four phones — image readiness, zoom/pan, claim ownership, 5s window,
  wrong→opponent handoff, privacy (no identity/sensitive leak), reconnect and final scoring all PASS
  (`ai/workbench/artifacts/odd-piece-v2-phase-c2-live-review-rebased/`, local only). Frontend production build now
  passes locally (the earlier Google Fonts DNS blocker no longer reproduces).
- **Runtime (#24).** A disconnect's Fair-Start readiness withdrawal that lost a revision race was logged and dropped,
  leaving a departed surface counted as ready (seen twice in the C.2 run; pre-existing on `main`). It now retries
  with the same bounded re-read pattern as `ReassignTeamActions`.
- **Baseline repair (#25).** Backend integration on `main` had 29 deterministic failures; now **467 passed, 0
  failed**. Product defects fixed: (1) the content-engine planner failed **every job for every Scope without
  family blocks** (all except `wordplay-letters`) as `PLANNER_FAILURE`, while preflight still quoted a V1 plan;
  (2) a failed evidence retrieval still bought a paid quality judgement, contrary to the approved §30 design;
  (3) `AI_QUESTION_GENERATION_ENABLED=false` was ignored by the legacy generator for OpenRouter/LM Studio. The
  Docker integration env and `.env.test.example` were also unbootable and are fixed.
- **Test harness (#23).** `createIntegrationTestApp` now waits for model indexes; a transient Mongo `LockTimeout`
  during background index builds made the driver retry a test callback whose side effects had already run.
- **Production smoke (read-only):** public `/`, `/how-to-play`, `/login`, `/matches` 200; API `/health` ok with
  database connected; API `/worlds` 200; `/dev/*` previews and harnesses 404; the live Match bundle carries the V2
  hotspot commands. **Not verified in production:** any gameplay (creating a Match would mutate production data),
  the running Render SHA (not exposed), and any content-engine job.
- **⚠️ KNOWN DEBT:** ~~intermittent cross-suite integration flakes (`bomb-board-lifecycle`, `marhala-lifecycle`: a
  session `GET` returns 404 mid-suite only inside a full sequential run; root cause not established)~~ — **fixed in #32,
  see the update below**; ~~frontend suite still has the 4 failures pre-existing on `main`~~ — **fixed in #29**;
  revision-conflict aborts are
  logged at ERROR level under normal concurrent acknowledgements (noise); Odd-Piece V2 content is blocked on
  identity-verified, rights-reviewed original/modified pairs and on §30.22 engine media support.
- **Blocking product decisions for V2 activation:** approve rights-cleared content source and pairs; approve
  launcher activation (removing the V2 gate) and the Cars board/Scope reconciliation; then a production gameplay
  smoke.

**Update — 2026-11-06 (later the same day).** Follow-on engineering PRs, each merged after its checks; main is
`1181dd9`. No production data, content, media or board binding was changed.

| Workstream | PR · commit → merge | Engineering Ready | Git merged | Production deployed |
|---|---|---|---|---|
| Frontend test baseline + interface-emoji fix | #29 · `5d5bef5`, `1499436` → `6b7a62e` | ✅ | ✅ | ✅ Vercel `7598027184` |
| `/health` reports the deployed commit | #30 · `324f88b` → `cba5116` | ✅ | ✅ | ✅ Render **SHA-verified**: `/health` returned `cba5116` |
| Integration harness: bind each suite's server to 127.0.0.1 | #32 · `d44a3d5` → `1181dd9` | ✅ | ✅ | ✅ Render SHA-verified `1181dd9`; Vercel correctly skipped (no frontend change) |
| Verified Facts Library + Celebrities/Football authoring manifest | #31 (integration of `feat/celebrities-world`) | ✅ verified | ⬜ **HELD** | ⬜ |

- **Frontend (#29):** the full frontend suite is green for the first time — 166 files, 1,802 tests. The
  copy-standards failure was a real defect: 🔍/🔎 pictographs in two Odd-Piece explainer labels and one V2 panel label
  (the latter introduced by #23); replaced by lucide `Search`. The other three were stale assertions.
- **Deployed-version evidence (#30):** `/health` now includes `commit`, from Render's documented
  `RENDER_GIT_COMMIT`; only a well-formed SHA is reported, otherwise `null`. A healthy response with the wrong commit
  is a stale deploy, so backend deployment is now verified by SHA rather than by health alone.
- **✅ FIXED & VERIFIED — integration port collisions (#32).** Root cause: Supertest, given a non-listening server,
  binds `listen(0)` (wildcard) per request and calls `127.0.0.1:<port>`; on macOS that bind succeeds on a port another
  local process holds on `127.0.0.1`, which then answers. Evidence: every 404 the app sent was logged and the failing
  404s were absent; a two-server probe reproduced the shadowing; measured collision rate ≈ 0.03% per bind with the six
  local VS Code loopback listeners. Fix: `createIntegrationTestApp` binds once with `app.listen(0, '127.0.0.1')`.
  Validation under deliberate port pressure (1,500 loopback ports held): before 1 of 3 Bomb+Marhala runs failed,
  after 8 of 8 passed; full integration suite **472 passed / 0 failed**, Jest exits without `--forceExit`. A
  deterministic test (`http-port-binding.integration-spec.ts`) guards the bind. Linux/Docker CI refuses the overlapping
  bind, so this was a local-environment flake.
- **⚠️ KNOWN DEBT — intermittent suite-wide timeouts.** `ryo-deadline-lifecycle` and `unified-match-preflight` were
  seen timing out whole suites. They appeared together with port pressure and did not recur after #32 (both passed
  with `--detectOpenHandles`, no open handles), but they did not reproduce on demand on `main` either, so a causal
  link is **not proven**. Re-investigate if they recur.
- **⬜ PR #31 held — owner decisions required:** (1) approve the new production schema — merging auto-creates the
  `engine_library_rows` / `engine_library_hooks` collections and three indexes on deploy (all other schema changes
  are additive with null/undefined defaults); (2) confirm the judge policy (main skips the paid judge after a failed
  retrieval; the branch had chosen to judge); (3) reconcile its library prompt content with the upcoming Authoring
  Knowledge Library before any generation-agent integration.
- **⬜ Production Video Games audit — not run.** Needs authorized Admin credentials. Public, unauthenticated facts:
  the Video Games World is active with 222 READY items across 7 Scopes (Minecraft, God of War and Resident Evil hold
  18 each — the 126-item pack's per-Scope shape), which contradicts this roadmap's "not promoted" entries; Celebrities
  is listed as upcoming with 10 Scopes in Production. The read-only audit script is ready.

### Where things stand — 2026-11-06 · CHALLENGE EXPLAINER ACCESSIBILITY (P1 + P2) — ✅ IMPLEMENTED & VERIFIED — PRODUCTION

Two accessibility releases for the shared-screen challenge explainers and the Match countdown. **Presentation only:**
no gameplay, scoring, timing, realtime, backend or database change.

| Release | Git | Production |
|---|---|---|
| P1 — contrast + countdown | PR #21 · commit `bb4838a` · merged as `f4ac2af` | ✅ Vercel production deployment of `f4ac2af` succeeded; deployed bundle verified to carry the fixes |
| P2 — readability + reduced-motion navigation | PR #22 · commit `2ea91cb` · merged as `636dbdd` | ✅ Vercel production deployment `7587224155` of `636dbdd` succeeded; deployed CSS/JS verified to carry the fixes |

- **P1:** brand gold is no longer readable text on light surfaces (1.7–2.0:1 → 15–16.6:1, navy); RYO/Combo
  correct-answer reveal labels and team labels pass AA; the countdown warning uses `--warning` on the large numeral
  and navy digits on the chip, plus a static alarm icon so urgency is not colour-only; undefined
  `text-brand-dark` removed; Odd-Piece `animate-bounce`/`animate-pulse` gated for reduced motion.
- **P2:** `--muted-foreground` 45% → 40% lightness (muted-text AA failures on tints and `bg-muted` 15 → 0, nothing
  worse); compact step captions 16px from `sm` with measured min-height floors; remaining semantic-tint copy and
  team labels at body contrast; one-to-one `emerald-*` → `text-success` correct-answer migrations.
- **Reduced-motion bug fixed (P2):** the production tutorial dialog renders explainers in player mode, which
  showed no transport; under `prefers-reduced-motion` the timeline never plays, so viewers were stuck on step 1.
  `showsExplainerControls()` now shows Previous / Next in the player under reduced motion only (30 regression
  tests; 18 fail without the fix).
- **Evidence:** full frontend suite matched an unchanged `main` baseline (same 4 pre-existing failures:
  `akwaan-shell`, `copy-standards`, `player-world-api-boundary`, `world-management`); typecheck, lint, production
  build PASS; rendered contrast checks, real-dialog normal/reduced-motion checks locally; public `/`,
  `/how-to-play`, `/login` smoke at 1440/390 with no overflow or console errors.
- **Not verified in production:** the tutorial dialog itself and the countdown warning state, because both open
  only inside a live Match and creating one would mutate the production database.
- **Remaining accessibility debt (⚠️ KNOWN DEBT):** site footer tagline 4.4:1; Bomb input placeholder 2.3:1; raw
  team colours in Top 5 and the Odd-Piece winner-card tint (product review); keyboard focus drops when Next
  disables on the final reduced-motion step. Details: `frontend/DESIGN.md`.

**Open-work closure (2026-11-06):** completed and released — see the closure block above (PRs #23–#27).

### Where things stand — 2026-10-31 · AKWAAN CONTENT ENGINE V2 (SLICES 2 & 3A–3D) — 🟢 MERGED INTO REMOTE GIT MAIN (PR #9)

✅ **Content Engine V2 Core Architecture Merged into Remote Git `main` (2026-10-31 · PR #9):**
Content Engine V2 Slices 2 (Content Identity & Deduplication Engine) and 3A–3D (Deterministic Creative Planner, Canonical Catalog & Review Studio Visibility) were integrated, validated in clean tree isolation, and merged into remote `main` via PR #9 (feature commit `65c43522f182b98c1853746b461717f8b7b15ce5`, merge commit `c18122186b0f110733f908da45d1580b3340d42d`).
- **Scope:** 48 changed files (`+18,311` / `-214`) across backend domain/application/presentation and frontend Review Studio.
- **Verification Baseline:** Backend 28/28 suites passed (636 passed, 7 skipped, 643 total); Frontend 5/5 files passed (33 passed); TypeScript and ESLint 0 errors.
- **Capabilities Delivered:** Content identity hashing and deduplication screening; deterministic seeded creative slot allocation (70/30 exploitation/exploration); machine-readable canonical family catalog (`akwaan-families`); historical coverage integration; durable `GenerationPlan` checkpoint pinning with lease fencing; independent family compliance evaluation; approval blocking on family mismatch and proven duplicate; manual resolution audit trails; Review Studio Creative Slot Inspector and preflight distribution preview.
- **Operational & Production Boundaries (Strict Invariants):**
  - ✅ **MERGED INTO REMOTE GIT MAIN:** Code merged into `main` on GitHub.
  - ⬜ **DEPLOYED TO PRODUCTION:** **Not deployed.** Backend (Render) and frontend (Vercel) have not been deployed with these changes.
  - ⬜ **VERIFIED IN PRODUCTION:** **Not verified in production.** Zero production jobs executed; zero live AI generation calls or paid LLM tokens spent; zero runtime DB or R2 mutations. No real `ContentItem` documents were created in the production database.
  - ⬜ **Production Puzzles Content Remains 0 Real Items:** Controlled live pilot (Phase D) remains open work. See §30.23.
- **Correction — 2026-11-06 (evidence-based).** `render.yaml` auto-deploys `main`, and every later Vercel
  production deployment of `main` contains this code, so «Not deployed» above no longer holds: it is deployed but
  unexercised in production. The «fallback compatibility for V1 batches lacking catalog entries» did not hold at run
  time — every Scope without family blocks failed planning — until PR #25 (`ac79271`) fixed it.

### Where things stand — 2026-10-21 · PUZZLES CANONICAL FAMILY LIBRARY V1 REVISED — 🚧 IN PROGRESS

✅ **Canonical Puzzle Family Library V1 — Product Revision (2026-10-21):**
Human Product approved a focused 1-to-1 canonical family revision in `wordplay-letters`:
- **Retired:** `dot-count` (counting visible dots on text degraded into mechanical manual tallying without puzzle discovery).
- **Replacement:** `dotless-disambiguation` (Arabic authoring identity: **قراءة الكلام بدون نقاط**).
- **Core Solve:** Undotted target word skeleton + readable surrounding sentence context $\implies$ correct dotted reading.
- **Approved Visual Direction:** Surrounding sentence normally readable; only ONE target word rendered without dots in a neutral frame; 4 normally dotted choices below. Full-sentence dot removal was visually prototyped and rejected as default.
- **Mechanic Fit:** Read Your Opponent `EXCELLENT` (priming traps), Moving XO `EXCELLENT` (6–9s inference), Bomb `LIMITED`, Closest `DO_NOT_FORCE`.
- **Pilot Impact:** `PILOT-01-WRD-06` is reopened for reauthoring (`REAUTHOR REQUIRED / RETIRED FAMILY — HUMAN PRODUCT REVIEW PENDING`). No final replacement question has been approved yet.
- **Library Count Invariant:** Total Canonical Family Library V1 remains exactly **78 Families** across all six Scopes (`wordplay-letters` remains exactly 15).
- **Status Invariant:** Production Puzzles content remains 0 real items; Moving XO remains dev/local only.

✅ **Canonical Puzzle Family Library V1 is Human Product Approved across all six forward Puzzles Scopes.**
A major Product/Authoring architecture milestone was reached: **78 canonical Puzzle Families** are defined and
validated across the six forward Scopes (`observation-illusions`: 14, `wordplay-letters`: 15, `numbers-estimation`: 12,
`assembly-rotation`: 13, `paths-motion`: 12, `spot-the-error`: 12). All 14-field family contracts, cognitive solves,
mechanic fit ratings, anti-patterns, and validation rules are documented directly in each Scope's `SCOPE.md` and
`KNOWLEDGE.md`. Context resolution across mechanics (`resolve_authoring_context.py`) and test suite verification
(`test_authoring_context.py`) are fully validated (16/16 tests PASS).

**What this is NOT.** This is an authoring architecture milestone. It does **not** mean production Puzzles content
exists, real question batches were authored, ContentItems were created, or content was promoted. **Production forward
Puzzles content remains 0 real items.** Moving XO remains local/dev runtime only and is **not deployed to Production**.
The next content milestone is the **First Real Forward Puzzles Content Pilot** (open work). See §23.11.

### Where things stand — 2026-10-15 · AKWAAN CONTENT ENGINE V1 — 🟡 DESIGN APPROVED — NOT IMPLEMENTED

**A design decision and an authoring foundation, not a milestone.** An architecture audit, a V1 design and an
implementation-readiness review were completed for an automated Content Engine that would generate canonical
`ContentItem` content (never legacy `Question` documents), screen it deterministically, verify claims against
evidence, score it with an AI judge, and hand it to a human who remains the only approving authority.

**Nothing is implemented.** No engine module, no job collections, no provider call, no generated content, no
DB or R2 write, no deployment. Design approval is explicitly **not** implementation approval.

**Phase 0 — the only work actually performed — is documentation and authoring foundation:** the `odd-piece`
authoring Skill (previously a one-line stub while registered AUTHORABLE), a scoped
`ODD_PIECE_AUTHENTIC_PART_COMPOSITION` media clause, and a proposed asset-provenance vocabulary. See §30.

**Open and deliberately unresolved:** model provider selection (Gemini / GPT / Claude), benchmark thresholds,
monthly cap enforcement value, whether `assetOrigin` ever becomes a READY blocker, and the Phase-1 Scope.

### Where things stand — 2026-10-10 (later) · PRODUCTION PUZZLES LEGACY TAXONOMY CLEANUP COMPLETE — 🚧 IN PROGRESS

✅ **The Production Puzzles taxonomy is now exactly the six forward Scopes.** The legacy taxonomy was removed
through the canonical Admin delete APIs, verified by read-back:

| Verified mutation | Count |
|---|---|
| Legacy Puzzles **ContentItems** deleted | **30** |
| Legacy Puzzles **Scope rows** deleted | **8** |
| Forward Scopes remaining | **6** |
| Content in those six Scopes | **0** |

The six that remain — `observation-illusions` · `wordplay-letters` · `numbers-estimation` ·
`assembly-rotation` · `paths-motion` · `spot-the-error` — are `active`, carry their approved Arabic names, sit
under the Puzzles World `6a7a21fd4cfb4a6a8738d5ed`, and hold **0 content items**. No legacy Puzzles Scope
remains.

**Live-runtime safety gate — the reason this was safe.** A read-only Production audit before the deletes
returned **29 dependency records**, which deduplicated to **11 unique stale gameplay chains**. Forensic
classification across `matches`, `live_game_sessions`, `gameplay_runtimes` and `live_session_presence`:

| Class | Count |
|---|---|
| A — likely genuinely live | **0** |
| B — stale non-terminal record | **11** |
| C — historical / false positive | **0** |
| D — ambiguous | **0** |

Zero live chains, zero ambiguous. **The 11 stale chains were not cancelled, deleted or mutated in any way** —
they are separate lifecycle debt, not active gameplay, and remain open work. Matches, sessions, gameplay
runtimes, scores and exposure history were all preserved; a historical Match whose Scope row is now gone
degrades to an empty Scope label rather than erroring, which source inspection confirmed before any delete.

**The three expansion Scopes were real, and the record stays honest.** `patterns-sequences`,
`lateral-thinking` and `visual-puzzles` **were genuinely provisioned in Production** under §21.9 with 0 content
each. They were later superseded by the six forward Scopes and have now been **deliberately removed** as part of
this cleanup. They are not to be described as having never existed.

**What this is NOT.** No real Puzzles content is authored or promoted — Production forward Puzzles content is
**⬜ 0 real items**. Moving XO still **does not exist in Production** and no Moving XO Production gameplay is
verified. The Puzzles World is not launch-ready. The Puzzles board, all ChallengeTypes,
`distributed-information`, Series, the standalone معلومات عامة World, every other World, R2/media and the local
runtime are all unchanged. No deployment, no commit, no push. **Moving XO overall remains 🚧 IN PROGRESS.**

### Where things stand — 2026-10-10 · SIX-SCOPE PUZZLES TAXONOMY PROVISIONED IN PRODUCTION — 🚧 IN PROGRESS

✅ **The six forward Puzzles Scope identities now exist in Production.** Product approved a direct Production
provisioning, and exactly six Scope rows were created under the existing Puzzles World
(`6a7a21fd4cfb4a6a8738d5ed`) through the canonical `POST /admin/worlds/:worldId/scopes` path, driven by
`ai/scripts/provision_active_world_scopes.py --only=puzzles --execute --expected-environment production
--allow-remote-write --require-plan-hash`:

| Scope | Slug | Production Scope ID |
|---|---|---|
| قوة الملاحظة والخداع البصري | `observation-illusions` | `6ac956f1825a380b45f73e62` |
| التلاعب بالكلمات والحروف | `wordplay-letters` | `6ac956f3825a380b45f73e70` |
| أرقام وتقديرات | `numbers-estimation` | `6ac956f5825a380b45f73e7e` |
| تركيب وتدوير | `assembly-rotation` | `6ac956f7825a380b45f73e8c` |
| مسارات وحركة | `paths-motion` | `6ac956f8825a380b45f73e9a` |
| اكتشف الخطأ | `spot-the-error` | `6ac956fa825a380b45f73ea8` |

All six read back `status=active`, correct Arabic name, correct slug, correct Puzzles `worldId`, and **0 content
items**. Production Puzzles Scope count went 8 → 14.

**What this is NOT.** No ContentItem was created, promoted, updated or deleted (Production Puzzles content stayed
at **30** items, delta 0). No legacy Puzzles Scope was changed, archived or removed — all eight are untouched. The
Puzzles board is unchanged (`challengeConfigurationCount` 4 → 4). **Moving XO is still absent from Production
entirely** — no `moving-xo` ChallengeType exists there — so nothing here implies a Moving XO Production rollout.
`rakkibha` likewise does not exist as a Production ChallengeType (Production carries
`distributed-information`). No Series mutation, no other World touched, no R2/media write, no deployment, no
commit and no push. The Puzzles World remains `availability: upcoming`.

**Production taxonomy differs from local — newly discovered.** Production already carries
`patterns-sequences`, `lateral-thinking` and `visual-puzzles` as **active, empty** Scopes. The roadmap previously
recorded that trio as *source-only historical work that was never provisioned*; that is **true locally and false
in Production**. They are now orphaned: Phase-1 removed them from the provisioning spec, so no source declaration
reconciles them any more. Their disposition belongs to the separate legacy-cleanup Production task.

**Moving XO overall remains 🚧 IN PROGRESS.** Content authoring/promotion, legacy taxonomy cleanup, the Moving XO
Production rollout, the ركّبها replacement, the Series cleanup, the final Arabic Signature name, depletion
UX/copy and the Puzzles Bomb-content gap are all still open.

### Where things stand — 2026-10-09 (later) · PUZZLES TAXONOMY REPLACEMENT — SOURCE/AUTHORING DONE, RUNTIME PENDING — 🚧 IN PROGRESS

**Product decision (2026-10-09).** The legacy Puzzles taxonomy is **replaced, not archived**. The six forward
Scopes are the only Puzzles Scopes; everything belonging to the old Puzzles Scope system is removed from the
current product/runtime/content/authoring architecture rather than preserved. The five legacy runtime Scopes
(أرقام وحساب · منطق واستنتاج · حروف وكلمات · رموز وشفرات · معلومات عامة) are **not** migrated and their 300
historical ContentItems are **not** retagged. The 21 Moving XO smoke items are temporary and are **not** the
forward content baseline. **§18.3 (General Knowledge → a Scope of عالم الالغاز) is SUPERSEDED**:
`PUZZLES_WORLD_NO_TRIVIA` wins and no trivia Scope belongs in Puzzles. The standalone معلومات عامة **World** is
untouched and out of scope.

**✅ Phase 1 — source/authoring replacement is complete.** `ai/scripts/provision_active_world_scopes.py` now
declares exactly the six forward Scopes; `ai/scripts/generate_authoring_manifest.py` and the regenerated
`ai/.opencode/authoring-manifest.json` carry the six and nothing else (9 Puzzles Scope entries removed, 6 added,
no other World touched); six new `SCOPE.md` / `KNOWLEDGE.md` profiles were authored against the §23.11
boundaries, each restating `PUZZLES_WORLD_NO_TRIVIA` and `PUZZLE_ITSELF_IS_THE_CHALLENGE`; the nine legacy
Puzzles Scope profile folders were deleted; `puzzles/WORLD.md` names the six and marks the old sets SUPERSEDED;
`ai/scripts` tests updated and **127/127 PASS**. **No second Puzzles authoring taxonomy remains.**

**🚧 Phases 2–5 — runtime work is NOT done.** The six Scopes do **not** exist in any runtime; no new smoke
content was authored; no new-taxonomy gameplay smoke was run; the 300 legacy ContentItems, the 21 smoke items and
the five legacy Scope rows are **all still present in the local runtime, unchanged**. Execution is blocked on
admin API access (see §23.11). **Runtime DB writes: 0. Production: unchanged. R2: unchanged.**

**Match-history integrity — resolved by inspection.** `MatchSnapshotComposer.describeScopes` is fully defensive
(`try/catch`, `byId.get(scopeId) ?? ''`) and `list-my-matches` only copies ids, so a deleted Scope row degrades a
historical Match to `name: ''` rather than breaking it. Scope deletion is guarded only by `SCOPE_NOT_EMPTY` and
the legacy-questions reference guard, which counts **0** for all five Scopes. **No tombstone is technically
required**: hard deletion after content removal is safe for the 37 historical Matches.

### Where things stand — 2026-10-09 · MOVING XO PROVISIONED LOCAL RUNTIME GAMEPLAY VERIFIED — 🚧 IN PROGRESS

✅ **Moving XO provisioned LOCAL runtime gameplay is verified.** The mechanic was provisioned as a runtime
ChallengeType in the **local/dev** runtime, bound to Puzzles `slot_1`, and played end to end against real
replica-set Mongo through the real shared screen and real phones. **Gameplay smoke: 17/17 PASS. Exposure /
lifecycle: 5/5 PASS.** Verified: board launch · Fair-Start · active-team vs waiting-phone projection · wrong
answer handoff · correct answer → placement · 15s question timeout · 10s placement timeout · normal placement ·
three-live-mark FIFO · same-cell refresh · teammate placement race · reconnect while answering · reconnect during
placement · normal 3-in-a-row win · move-12 **الحسم** transition · FIFO suspension in الحسم · full-board/no-winner
draw · terminal convergence and board return. Exposure: reservation ≠ exposure · owner-account no-repeat ·
reconnect does not double-expose · abort **before** presentation spends nothing · abort **after** legal
presentation preserves the exposure.

**Overall status remains 🚧 IN PROGRESS.** This verifies the **local/dev** runtime only. Still open: six-Scope
runtime taxonomy reconciliation *(the canonical technical Scope slugs were approved 2026-10-09 — design only; the
runtime migration is not done)*, real Puzzles content authoring/promotion
(the 21 items used are temporary smoke content), the deliberate ركّبها replacement/removal decision and
execution, the Series stale-binding cleanup, the final Arabic Signature name, player-facing depletion UX/copy,
Production rollout and deployment. **Production is unchanged, R2 is unchanged, and nothing was committed, pushed
or deployed.** ركّبها remains ✅ implemented and is **not** removed.

One **local data defect** was found and repaired during the smoke: the 21 temporary smoke ContentItems lacked a
canonical Puzzles `worldId`, so the first genuine launch correctly resolved as catalog-empty and completed as
`content-exhausted` with no winner and no content burned — the depletion path behaving exactly as designed
against real bad data. Repair ran through the canonical `PATCH /admin/content-items/:id` path: **21 LOCAL
ContentItem mutations**, not a Production write, not a taxonomy mutation, not a historical-content retag, and not
a Git change.

Full contract and evidence: **§23.11**.

### Where things stand — 2026-10-07 · MOVING XO BACKEND + FRONTEND SOURCE MILESTONES — 🚧 IN PROGRESS

This milestone builds on the 2026-10-06 Product decision: Puzzles gets a new forward taxonomy of **six Scopes** —
قوة الملاحظة والخداع البصري · التلاعب بالكلمات والحروف · أرقام وتقديرات · تركيب وتدوير · مسارات وحركة ·
اكتشف الخطأ — and a new forward Signature direction, working label **Moving XO** (3×3, X vs O, one board move
per correct puzzle, three-live-mark FIFO with an in-place refresh, and **الحسم** after 12 successful moves).
Canonical slugs are not approved and the final Arabic Signature name is not chosen.

**Backend Phase 1–4 is implemented and verified locally** in `3620cf2`: the board/FIFO/refresh/الحسم/draw domain,
GameplayModePlugin and actor-safe commands, one-question on-demand selection through the canonical reservation /
exposure ledger, Fair-Start, phase-aware server deadlines, Match launch/convergence, safe depletion, terminal
runtime finalization and abort/board-return semantics. **The frontend milestone is implemented and verified
locally** in `8f140f2`: authoritative shared board/puzzle/placement/terminal states, active-team and waiting phone
surfaces, server-deadline rendering, FIFO/refresh/الحسم presentation, safe projected answer/placement controls,
and snapshot-only reconnect reconstruction. **Overall status remains 🚧 IN PROGRESS**: no six-Scope runtime
taxonomy reconciliation, runtime ChallengeType provisioning, Puzzles board binding, Series stale-binding cleanup,
content promotion, provisioned-runtime gameplay smoke, DB or R2 write, or deployment. *(Superseded in part on
2026-10-09: local runtime ChallengeType provisioning, Puzzles `slot_1` binding and the provisioned-runtime
gameplay smoke are now done **in the local/dev runtime** — see the 2026-10-09 snapshot. The rest of this list
still stands, and Production remains unchanged.)* **ركّبها remains ✅
implemented and verified in source** (§23.10), superseded only as the *forward Product direction* and not removed.
The runtime Puzzles taxonomy and Production are unchanged.

**Interaction rules closed 2026-10-06:** V1 answers are `match` + `multiple_choice` (no `closest`), a
**15s** question window whose timeout is a wrong answer, phone-based placement with a **10s** window whose
timeout forfeits the earned move, and a **draw** when الحسم fills the board with no three-in-a-row. Still open:
the final Arabic Signature name and the player-facing depletion UX. *(The six canonical Scope slugs were approved
on 2026-10-09 — §23.11.)*

Full contract: **§23.11**.

### Where things stand — 2026-09-04 · MUSIC / FIRST NOTE PRODUCTION VERIFIED

**من أول نغمة is ✅ IMPLEMENTED, DEPLOYED & PRODUCTION-VERIFIED.** A human played a
real Production Match end to end: the Music Signature slot launched and
completed, the auction ran, Master audio played on the shared screen with
bounded playback and bounded replay, and phones received no Master audio. The
gameplay-smoke follow-up left open in §25.12 is closed by evidence rather than
inference.

Two defects were corrected to get there, both identifier-resolution problems
rather than anything wrong with the content or the media. The board slot was
bound to a generated ChallengeType slug no launcher answered to, corrected in
place to `first-note` (§25.12), and board readiness now derives from the real
launcher registry so Admin can no longer report a World ready that a Match would
refuse to open. Then the Master audio failed to play because First Note handed a
ContentItem's **relative** media key straight to `<audio src>`, so the browser
resolved it against the frontend origin; `e323cda` routes it through the same
canonical `getMediaUrl` every other runtime media surface already used (§25.13).

`/uploads/...` is confirmed as the canonical durable media abstraction — local
disk first, falling through to the R2 mirror by redirect — verified live as
`302` → `200`, `audio/mpeg`, with `206` byte-range support. **No DB, R2,
ContentItem, World, Board or ChallengeType mutation was part of the audio fix**;
the twelve items' `mechanicPayload` had been repaired earlier through the
canonical Admin path, and promoter fix `1b50a17` prevents that gap recurring on
future promotions.


### Where things stand — 2026-09-03 · HOW-TO-PLAY WALKTHROUGH — FRONTEND PRODUCTION RELEASE

The redesigned player-facing **`/how-to-play`** walkthrough is ✅ **IMPLEMENTED & VERIFIED — PRODUCTION**. The old
generic 2×2 instruction-card block on the home page was replaced by a dedicated route that sells the product with
the product: a hero putting one shared screen among several player phones, four alternating steps, and a CTA into
the existing World-selection journey. Step 2 draws **real World artwork from the existing public catalog API**;
Step 4 is an active-gameplay preview composed from the real `TeamScore`, `ChallengeCountdown`, challenge-identity
and team-identity pieces. Detail and evidence in **§22.5**.

Source is on `main` as commit `e4fa573` (parent `a01fe09`), pushed **fast-forward** `a01fe09..e4fa573` with no
force push. **Commit boundary — `e4fa573` is not How-to-Play-only:** it deliberately also carries same-session
landing-page work (site **Footer**, navbar **smooth-scroll**, **`SectionHeading`** extraction), which was accepted
into the single commit because the header, layout and home page each contain both changes.

Frontend was **deployed and production-verified** through the existing Vercel Git integration at
`https://akwaan-frontend.vercel.app/how-to-play` (HTTP 200; no duplicate manual deployment created). The same push
also auto-triggered a **Render backend rebuild** because `render.yaml` sets `autoDeploy: true` on `branch: main` —
the commit contains **zero backend source changes**, so that rebuild is identical code and is **not** part of this
milestone. **No runtime DB, production content, World taxonomy, or R2/media writes occurred**; the page only reads
existing World catalog and media data.

Verification for this frontend milestone: typecheck PASS, frontend **102 files / 984 tests**, changed-scope lint
clean (one pre-existing unrelated warning in `rakkibha.test.tsx`), frontend production build PASS with
`/how-to-play` statically prerendered, plus desktop/tablet/mobile checks. This snapshot upgrades **only** this
page — no unrelated Player UX, gameplay, content or backend QA status changes on its evidence.

### Where things stand — 2026-09-02 · MEDIA + MARHALA FAIR-START SOURCE MILESTONES

The RYO/Closest media projection work and Marhala Fair-Start lifecycle are implemented and verified locally.
Commit `6b685376` adds canonical audio playback and minimal safe media projection for RYO and Closest without
changing scoring or gameplay. Marhala commits `c7614dd` and `4ed3250` move each question through
**difficulty → prepared → presentation readiness → activation → deadline → answer/expiry**. Prepared questions
have no consumable deadline and are not exposed; activation anchors the authoritative deadline, recurring
questions use fresh presentation generations, and existing board, movement, scoring, and media semantics remain
unchanged. The Marhala real-Mongo lifecycle passes **24/24** against an isolated test database. No production
content, board, World, DB, or R2 state was changed by these source milestones.

Verification evidence for this release stack: backend **190 suites / 1,850 tests**, frontend **100 files / 968
tests**, Marhala focused backend **47/47**, shared Fair-Start/exposure **59/59**, Marhala frontend **82/82**,
Marhala real-Mongo **24/24**, typechecks, frontend and backend production builds, lint, and diff check PASS.

### Where things stand — 2026-09-01 · FAIR-START + CARS SOURCE MILESTONES

This milestone was promoted to `main` on 2026-09-01. Commits `52dd72a` (recurring Fair-Start), `49c65b0` (Cars
Odd Piece), and `3c6689d` (source-milestone reconciliation) were fast-forwarded and pushed without force. Source
deployment is verified while Cars World rollout remains deliberately separate and unstarted.

- **Recurring Fair-Start — ✅ IMPLEMENTED & VERIFIED IN SOURCE / LOCALLY (`52dd72a`).** The lifecycle is
  prepare → authenticated actor/socket readiness → server activation → authoritative deadline. Deadline and
  playable exposure remain suppressed before activation; recurring presentation generations are supported;
  stale generation/revision acknowledgements are rejected; reconnect is activation-safe; and the scheduler remains
  the single deadline owner. RYO multi-surface fairness is verified. Concise evidence: backend **180 suites / 1,697
  tests**; frontend **89 files / 925 tests**; focused Fair-Start/mechanic **16 suites / 290 tests**; real-Mongo
  integrations **5 suites / 86 tests**; typecheck, build, changed-file lint, and diff check PASS.
- **Cars `odd-piece` V1 — ✅ IMPLEMENTED & VERIFIED IN SOURCE / LOCALLY (`49c65b0`; historical release record only).** Each Challenge has exactly
  3 puzzles and each puzzle has exactly 4 visual pieces with enforced 3+1 vehicle identity, stable piece IDs, and
  persisted server-controlled order. The canonical CAS claim flow gives the first authoritative claimant priority;
  a wrong attempt is consumed and transfers the same puzzle to the opponent; each puzzle awards +1 internally and
  canonical Match `challenge-win` convergence remains once. Mandatory resolution proof, including the full
  target-vehicle reveal required by §16.7, is preserved. Every puzzle uses recurring Fair-Start; prepared puzzles
  expose no playable media and arm no deadline, while reconnect preserves order/state without restarting timing.
  The **30-second value is configurable and is a playtest/technical default, not locked Product Design**. Admin
  authoring uses the canonical ContentItem/media architecture; no Cars-specific media pipeline, socket store,
  scheduler, scoring system, or content repository was added. Evidence: backend **185 suites / 1,759 tests**;
  frontend **92 files / 934 tests**; Cars real-Mongo lifecycle PASS; **88 unique shared-regression real-Mongo tests
  passed**; typechecks, builds, lint, and diff check PASS. One suite-order-only Marhala transient was isolated and
  the clean Marhala rerun passed **24/24**; it is not classified as a Cars regression.
- **Cars `odd-piece` V2 — ✅ IMPLEMENTED & VERIFIED LOCALLY (current target; see §16.7).** V2 is the approved
  Single-Image Hotspot redesign with Phase A–D and GSAP V3.2 local evidence. It remains uncommitted, unpushed,
  undeployed, and gated from the Production launcher; the V1 deployment facts above do not include V2.

| Release boundary | State |
|---|---|
| Git main / remote | ✅ `origin/main` contains `52dd72a`, `49c65b0`, `3c6689d` |
| Production code deployment | ✅ Vercel exact-SHA deployment succeeded; Render backend is healthy after configured `main` auto-deploy, but Render exposes no exact Git SHA through available public evidence |
| Production smoke | ✅ public frontend routes, backend health/database, and public Worlds catalog; ✅ deployed Match bundle carries `odd-piece`, `rakkibha`, and recurring Fair-Start markers; ⚠️ authenticated gameplay/reconnect smoke not executed |
| Cars World rollout / board binding | ⬜ NOT STARTED |
| Cars production content / media / R2 | ⬜ NOT STARTED |
| Cars production runtime DB provisioning | ⬜ NOT MUTATED |

### Where things stand — 2026-08-27 · PRE-DEPLOY RELEASE CANDIDATE

> Current verdict, from Final Release QA + Release Gate Cleanup:
> **✅ RELEASE CANDIDATE READY — PRE-DEPLOY.**

| Fact | Value |
|---|---|
| Branch | `main` |
| HEAD == origin/main | `f15e777` (0 ahead / 0 behind) |
| RC location | **entirely in the working tree — uncommitted** (65 modified + new files) |
| RC implementation + local QA | ✅ **verified** (stack rebuilt from the working tree; gates below) |
| Git RC commit | ⬜ not done |
| Git remote push | ⬜ not done |
| Production deploy | ⬜ not done |
| Production deployment smoke | ⬜ not done |

This snapshot covers the player-product / release-candidate workstreams new since the previous baseline —
Homepage/Worlds journey, Auth/login redesign, Team Setup + Review removal, Match HUD/Header, **board recovery
controls** (Double, ±1 score, turn switch), **مبارياتي / My Games (Resume + Replay)**, the Preflight redesign
(QR/readiness), and the Interaction Feedback system (branded loader, skeletons, pending buttons, toast policy).
Full status in the new checklist **§L** and detail section **§22**. All **local-verified, pre-deploy** — no RC
commit, push, or deployment yet. Content/mechanic/catalog status is **unchanged by this RC** and stays tracked in
the historical snapshot below and §16–§17.

**Compact QA evidence (Release Gate Cleanup, 2026-08-27, stack rebuilt from the current working tree):**
- Frontend tests **915 / 915 (all green)**. `normalize-digits.ts` is **canonical RC Auth support code** — imported and used by the OTP and passwordless-login flows — and is **INCLUDED** in the RC (with its test); its earlier `copy-standards` conflict was resolved by expressing the Arabic-Indic/Persian numeral code points without literal glyphs (no test exemption). Frontend `tsc` ✅ · `lint` ✅ · `next build` ✅.
- Backend unit **1661 / 1661**. Backend `tsc` ✅ · `nest build` ✅.
- Canonical integration (docker `--profile integration`): **21 suites passed, 2 failed, 1 skipped · 243 tests passed, 3 failed, 13 skipped.** The 2 reds are pre-existing documented debt only — `music` (ffmpeg/`media` profile, §19 #3) and `manual-question-architecture` (503-vs-400 stale test, §19 #4). All lifecycle suites (bomb-board, challenge-abort, combo, marhala, match-convergence, match-persistence, content-exposure, distributed-information, ryo-deadline, preflight, top5) **pass**.
- **RC-source lint clean;** the global working tree lints *dirty only* because of excluded concurrent WIP (bomb/marhala authoring files, media-probe scripts) — not RC source.

### Where things stand — 2026-08-21 *(historical snapshot — content/mechanic baseline)*

Distinctions kept apart on purpose. Each row is one claim about one thing.

| Item | Status |
|---|---|
| **Permanent owner-account / per-ChallengeType no-repeat** (§5.5) | ✅ **IMPLEMENTED & VERIFIED** |
| **المرحلة mechanic** — backend, Admin authoring, player frontend (§17) | ✅ **IMPLEMENTED & VERIFIED** |
| **المرحلة local Video Games rollout** (§17.16) | ✅ **IMPLEMENTED & VERIFIED LOCALLY** |
| **المرحلة production content** (§17.17) | ⚠️ **OUTSTANDING** |
| **المرحلة balance** (§17.18) | ⚠️ **PLAYTEST FOLLOW-UP** |
| **12-Scope content expansion — authoring** (§C.1) | ✅ **COMPLETE** — 513 items authored, non-Bomb QA passed |
| **12-Scope taxonomy + zero-leakage QA workflow — Git** | ✅ **PUSHED** (`4fdab19`, `25141bd`, `fcf70ee`) |
| **Anime expansion — local/dev runtime promotion** (§C.1) | ✅ **IMPLEMENTED & VERIFIED LOCALLY** — 3 Scopes, 135 items |
| **Anime expansion — Bomb media** | ✅ **COMPLETE LOCALLY** — 45/45 attached, on disk and served |
| **Football expansion — local/dev runtime promotion** (§C.1) | ✅ **IMPLEMENTED & VERIFIED LOCALLY** — 3 Scopes, 126 items |
| **Football expansion — Bomb media** | ✅ **COMPLETE LOCALLY** — 45/45 attached and served, product-reviewed |
| **Video Games / Puzzles expansion — runtime promotion** | ⬜ **NOT PROMOTED** — Bomb media pending (§C.1) |
| Public production database | ⬜ **NOT PROMOTED** |
| Production deployment | ⬜ **NOT DEPLOYED** |

**Git, database and deployment are three different things and this document keeps them apart.**

*Git*, as of 2026-08-21: `HEAD` is **`fcf70ee`**, level with `origin/main`. Three commits landed for the content
milestone — `4fdab19` (authoring workflows + the zero-leakage QA policy), `25141bd` (12-Scope canonical taxonomy
and knowledge bases), `fcf70ee` (Anime Bomb/Combo promotion tooling). Together they touched **31 files** under
`ai/.opencode`, `.agents/skills`, `ai/scripts`, `AGENTS.md` and `.gitignore`. **They carry taxonomy, knowledge
bases and tooling — not content documents:** the 135 runtime items were *not* reproduced by the push, the
authored expansion packs and review galleries under `ai/output` remain local gitignored deliverables, and the
managed media binaries under `uploads/question-assets/images/` are deliberately untracked runtime media.

The working tree is still **dirty**: the exposure system, the المرحلة implementation and the Admin authoring work
are **uncommitted** — no المرحلة file is tracked yet.

*The local developer runtime database* holds changes that exist nowhere else: the canonical `marhala`
ChallengeType, 19 المرحلة dev fixtures, the Video Games `slot_4` binding, the `content_exposures` collection, a
local smoke account, gameplay records from playing — and, from the content milestones, **six** new Scopes with
**261** promoted items and **90** Bomb media files (Anime 3/135/45, Football 3/126/45). **Those are local runtime
mutations. They are not Git changes and not a deployment** — no runtime promotion in this document was a "push",
and `HEAD` has not moved since `fcf70ee`.

---

## Current state — verified against the repository

Everything in this section was confirmed by reading code and querying the runtime database read-only on
2026-08-18. Nothing here is asserted from memory.

### Mechanics implemented in the runtime

Nine gameplay plugins are registered; eight have Match-side challenge launchers *(count re-verified
2026-08-20, after المرحلة)*.

| Mechanic | Runtime key | Plugin | Launcher | ChallengeType in catalog |
|---|---|---|---|---|
| Read Your Opponent / اقرأ خصمك | `read-your-opponent` | ✅ | ✅ | ✅ `active` |
| Closest / مين أقرب | `closest` | ✅ | ✅ | ✅ `active` |
| One Clue / بدليل واحد | `one-clue` | ✅ | ✅ | ✅ `active` |
| Top 5 / أفضل 5 | `top-5` (keep-or-give) | ✅ | ✅ | ✅ `active` |
| Distributed Information / ركّبها | `distributed-information` | ✅ | ✅ | ✅ `active` |
| **الكومبو / Combo** | `combo` | ✅ | ✅ | ✅ `active` *(local/dev — §16.4)* |
| **Bomb / القنبلة** | `bomb` | ✅ | ✅ | ✅ `active` *(local/dev)* — ✅ Anime + Football production content with media; ⚠️ other Worlds pending (§16.1) |
| **المرحلة / Marhala** | `marhala` | ✅ | ✅ | ✅ `active` *(local/dev — §17)* — ⚠️ content is 19 dev fixtures |
| Core round runtime | `core-round-runtime` | ✅ | — | *(infrastructure)* |

**The Bomb row changed on 2026-08-19 and needs reading in two halves.** Bomb's *mechanic* integration is
done: a canonical `bomb` ChallengeType is provisioned and `active` in the local runtime, Admin can select it,
author for it, and bind it to a World slot, and a real Match resolves it as launchable. What is **not** done is
its *content*. So the Shared Core decision (§16.1) is no longer design-only at the mechanic level, and is still
unmet at the content level. Full state in §16.1.

> `SUPERSEDED (2026-08-21)` — this paragraph previously stated that "the catalog holds 10 items stamped
> `local-dev-bomb-smoke-fixture` and no production Bomb content exists". Both halves are now wrong. **No items
> carry the fixture stamp**, and Bomb *does* have authored production content for Anime: **60 items with media**
> in the local runtime — 15 stamped `bomb-anime-production-section-1-2026-08-20` across the four original Anime
> Scopes, plus 15 in each of the three new expansion Scopes (§C.1). What remains outstanding is Bomb content for
> **every other World**, and none of this is in the public production database.

**The الكومبو row was added on 2026-08-19.** Its ChallengeType and its Anime board binding exist in the
**local/dev runtime only** — nothing is committed, pushed or deployed. Full state in §16.4.

**The المرحلة row was added on 2026-08-20** and reads in the same two halves as Bomb's. The *mechanic* is done
and verified end to end — backend, Admin authoring, player frontend — and the Video Games board carries it in the
local runtime. What is **not** done is *production content*: the catalog holds 19 items stamped
`local-dev-marhala-smoke-fixture`. Full state in §17.

**⚠️ Content counts in this section are no longer trustworthy without re-measurement.** The 2026-08-18 sweep
below is preserved as the historical baseline, but a read-only query on **2026-08-20** found the local catalog
materially different — including the Bomb and الكومبو fixture stamps this document cites. Those changes were made
outside this work and are not attributed here; see the observation block below and §19 item 19.

### Runtime catalog inventory

| Measure | Verified value |
|---|---|
| Worlds — `active` | **4** — كرة قدم · انمي · فيديو قيمز · عالم الالغاز |
| Worlds — `draft` | **8** — مسلسلات · الأفلام · الأغاني · السعودية · العالم · السيارات · الرياضة · معلومات عامة |
| Scopes | **49** |
| Ready content items | **1954** |
| Scopes meeting ≥9 ready on **all three** shared mechanics | **49 / 49** |
| Board configurations | **20** — 5 Worlds × 4 slots (4 active + مسلسلات draft) |
| Draft Worlds with **no** board configuration | **7** |

Per-mechanic ready content: `closest` 557 · `one-clue` 549 · `read-your-opponent` 546 ·
`distributed-information` 213 · `top-5` 53. Two archived legacy mechanics retain 36 residual items
(⚠️ see §19 item 9).

#### Current local/dev runtime observation — 2026-08-21 *(not a baseline, not `origin/main`)*

Read-only query taken after the Anime expansion promotion. **The table above is the 2026-08-18 baseline and is
deliberately left intact**; this is a separate observation of one developer machine, and the two disagree.

| Measure | 2026-08-18 baseline | Local runtime 2026-08-21 *(post-Football)* | Explained by |
|---|---|---|---|
| Ready content items | 1954 | **1782** | partly — see below |
| Scopes | 49 | **55** | ✅ the 6 promoted expansion Scopes (§C.1) |
| ChallengeTypes | 9 | **10** | ✅ `marhala` (§17) |
| `read-your-opponent` ready | 546 | **600** | ✅ +27 Anime, +27 Football |
| `closest` ready | 557 | **610** | ✅ +27 Anime, +27 Football (556 before them) |
| `top-5` ready | 53 | **40** | 🚧 +27 Football expansion, over a base that had dropped to 13 ⚠️ |
| `combo` ready | 12 *(then called dev fixtures)* | **84** | ✅ 48 `combo-anime` + 36 Anime expansion |
| `bomb` ready | 10 *(then called dev fixtures)* | **106** | ✅ 15 original Anime + 45 Anime expansion + 45 Football expansion + 1 المرحلة fixture |
| `marhala` ready | — | **19** *(dev fixtures, §17.17)* | ✅ this repo's المرحلة rollout |
| `one-clue` ready | 549 | **288** | ⚠️ unexplained |
| `distributed-information` ready | 213 | **0** | ⚠️ unexplained |
| Board configurations | 20 | 20 | Video Games `slot_4` now bound (§17.16) |

The Bomb, الكومبو and Top 5 rows are accounted for by authored expansion content (§C.1, §16.1, §16.4). Two rows
are still unexplained: `one-clue` more than halved and `distributed-information` reached **zero**, neither from
the exposure, المرحلة or expansion work. Top 5's base had also dropped from 53 to 13 before the Football wave
added 27 — the drop itself is part of the same unexplained drift. Not attributed here, and still open
(§19 item 19).

#### Current local/dev runtime observation — 2026-08-27 *(release-candidate QA sweep, read-only)*

Read-only during Final Release QA on the stack rebuilt from the current working tree. **Not a baseline and not
`origin/main`** — a single developer machine, recorded to keep the count trail honest. The RC changed no
content, so this drift is a continuation of the earlier unexplained catalog movement (§19 item 19), not this
release.

| Measure | 2026-08-21 observation | Local runtime 2026-08-27 |
|---|---|---|
| Worlds — active / draft | 4 / 8 | **4 / 8** (كرة قدم · انمي · فيديو قيمز · عالم الالغاز active) |
| Scopes — total / active | 55 / — | **55 / 26** |
| Content items — ready | 1782 | **1797** |
| ChallengeTypes | 10 | **10** |
| Board configurations | 20 | **20** |

The 2026-08-18 table and the 2026-08-21 observation above are left intact as history. Catalog counts remain
"observe, do not trust as a target" until §19 item 19 is resolved.

### Content expansion — 12 new Scopes *(milestone recorded 2026-08-21)*

A 12-Scope expansion was authored across four Worlds: **513 items total**. Non-Bomb content passed product QA.
Statuses differ per World and must not be collapsed.

| World | New Scopes | Authoring | Bomb media | Local/dev runtime |
|---|---|---|---|---|
| **Anime / الأنمي** | `dragon-ball` · `demon-slayer` · `jujutsu-kaisen` | ✅ complete | ✅ **45/45 complete** | ✅ **PROMOTED & VERIFIED LOCALLY** |
| **Football / كرة القدم** | `la-liga` · `serie-a` · `football-legends` | ✅ complete | ✅ **45/45 complete** | ✅ **PROMOTED & VERIFIED LOCALLY** |
| **Video Games / فيديو قيمز** | `minecraft` · `god-of-war` · `resident-evil` | ✅ complete | 🟡 **45 pending** | ⬜ **not promoted** |
| **Puzzles / عالم الالغاز** | `patterns-sequences` · `lateral-thinking` · `visual-puzzles` | ✅ complete | 🟡 **45 pending** | ⬜ **not promoted** · ⚠️ **superseded for forward work (§23.11)** |

⚠️ **Six of the twelve are promoted; six are source-only.** Anime and Football are in the runtime database
(3 Scopes each). The remaining **six** — Video Games `minecraft` · `god-of-war` · `resident-evil` and Puzzles
`patterns-sequences` · `lateral-thinking` · `visual-puzzles` — exist at source/authoring level only: canonical
`SCOPE.md` / `KNOWLEDGE.md` assets are committed and pushed and their content is authored, but **no runtime
Scope has been created and no content promoted**. They are therefore **not** implemented, **not** active,
**not** Admin-visible, **not** runtime-ready and **not** DB-promoted, and this document must not describe them
as any of those.

#### Anime expansion — ✅ IMPLEMENTED & VERIFIED LOCALLY

Verified read-only against the local runtime on 2026-08-21. Anime now has **7 active Scopes** (4 original + 3
new). Per new Scope, **45 items**:

| Mechanic | Per Scope | Expansion total |
|---|---|---|
| RYO / اقرأ خصمك | 9 | **27** |
| Closest / مين أقرب | 9 | **27** |
| الكومبو / Combo | 12 *(3 per stage, 1→4)* | **36** |
| القنبلة / Bomb | 15 | **45** |
| **Total** | **45** | **135** |

Verification recorded with the milestone: duplicate source markers **0** *(confirmed — 135 items, 135 distinct
markers, all stamped `anime-scope-expansion-2026-08-20`)*, invalid/blocked items **0**, each new Scope
`isReady` with **45/45 ready**, and RYO / Closest / الكومبو / القنبلة runtime smokes **PASS**.

**Bomb media — ✅ complete locally.** 45/45 items carry image media with 45 distinct URLs; independently
re-checked on 2026-08-21: **45/45 files present** in the backend container and **45/45 served over local HTTP
200 with an image content type**. Manual visual review of the media is reported complete.

Environment for all of the above, explicitly: Mongo `127.0.0.1:27018`, database `lammah-quiz`, backend
`http://localhost:3002` — **LOCAL/DEV ONLY. The public production database was untouched.**

The Anime board also now stands at the §3.1 target composition in the local runtime — `slot_1`
`read-your-opponent`, `slot_2` `combo`, `slot_3` `closest`, `slot_4` `bomb`, with `blockers: []` and
`warnings: []`.

#### Football expansion — ✅ IMPLEMENTED & VERIFIED LOCALLY

Verified read-only against the local runtime on 2026-08-21. Football now has **7 active Scopes** (4 original + 3
new: الدوري الإسباني `la-liga`, الدوري الإيطالي `serie-a`, أساطير كرة القدم `football-legends`), all active,
Admin-visible and ready. Per new Scope, **42 items**:

| Mechanic | Per Scope | Expansion total |
|---|---|---|
| RYO / اقرأ خصمك | 9 | **27** |
| Closest / مين أقرب | 9 | **27** |
| Top 5 / أفضل 5 | 9 | **27** |
| القنبلة / Bomb | 15 | **45** |
| **Total** | **42** | **126** |

Verification recorded with the milestone: RYO / Closest / Top 5 / القنبلة runtime smokes **PASS**, invalid or
blocked content **0** *(confirmed — 126 items, all `ready`, 126 distinct source markers, all stamped
`football-scope-expansion-2026-08-20`)*.

**Bomb media — ✅ complete locally and product-approved.** Semantic alignment 45/45, media attached 45/45;
independently re-checked on 2026-08-21: **45/45 files present** in the backend container and **45/45 served over
local HTTP 200 with an image content type**.

⚠️ **A media-mapping defect was found before promotion and repaired** — media had been paired to Bomb items by
position rather than by subject. That is what the **Bomb semantic alignment** invariant in §5.6 now forbids
permanently.

The Football board also stands at the §3.1 target composition in the local runtime — `slot_1` `top-5`, `slot_2`
`closest`, `slot_3` `bomb`, `slot_4` `read-your-opponent`, with `blockers: []` and `warnings: []`. Top 5 is now
**football-exclusive** in this runtime: all 40 of its items sit in Football and no other board binds it.

### Authoring-side assets preserved

| Asset | Location | Verified |
|---|---|---|
| Music media intents | `ai/.opencode/media-intents/music/` | **36** — 9 each for Saudi / Gulf / Arabic / International |
| Push tooling | `ai/scripts/push_gap_packs_2026_08_13.py` | Fingerprinting, `--skip-existing`, `--dry-run`, `DEFAULT_PACKS = []` |
| Canonical authoring structures | `ai/.opencode/skills/` | `WORLD.md` / `SCOPE.md` / `KNOWLEDGE.md`, manifest, validators |

The media intents are **not** in the runtime database. They are the tracked input for future media enrichment
and must not be deleted.

---

## Akwaan Master Checklist

The day-to-day view. Detail lives in the referenced sections; this stays short enough to be useful.

### A. Core runtime / lifecycle — ✅ COMPLETE

- [x] Server-authoritative deadline ownership — one owner, state-derived arming, stale-timer identity guards
- [x] Presence isolated from gameplay aggregate state; reconnect and multi-socket safe
- [x] Mechanics own mechanic completion; Match owns global Match completion
- [x] Durable Runtime → Match convergence (`Match.currentChallenge` as the obligation; one applier)
- [x] Authoritative challenge Abort / Back-to-Board; cancelled runtime is terminal and non-blocking
- [x] No score or result awarded on abort; aborted slot returns to available
- [x] Partial-launch compensation and orphan-runtime recovery
- [x] Abort race safety (vs answer / timeout / skip / natural completion) under revision CAS
- [x] Restart recovery for interrupted convergence
- [x] Lifecycle regression coverage — 11 real-Mongo lifecycle suites green

### B. Performance — ✅ COMPLETE *(baseline `4f33704`)*

- [x] **Batch A** — lightweight command ack; frontend clock isolated from the session context
- [x] **Batch B** — deadline synchronization reuses committed state (3 DB ops → 0; Bomb 3 → 2)
- [x] **Batch C** — snapshot skips reconciliation when state proves nothing pending (3 ops → 1)
- [x] **Batch D** — realtime revision dedupe and stale-response protection; participant-private projections
      deliberately **retained** rather than unsafely globalized
- [x] **Batch E** — convergence sweeper bounded by runtime lifecycle status (~925 KB / 78 trips → ~3 KB / 1)

### C. Shared content catalog — ✅ COMPLETE *(baseline `302bc37`)*

- [x] Waves 1–5 authored and accepted
- [x] Final Catalog Audit ✅
- [x] Duplicate remediation — historical inflation cleaned, final target duplicate scan = 0
- [x] Shared-mechanic catalog QA ✅ — RYO, One Clue and Closest all PASS
- [x] Structural RYO defects corrected; minimum RYO gap replacements authored
- [x] Answer-leakage corrected; contamination = 0
- [x] Architecture audit PASS
- [x] Repository cleanup — generated wave packs and one-off scripts removed; music media intents preserved
- [x] Push tooling hardened — fingerprinting, `--skip-existing`, `--dry-run`, `DEFAULT_PACKS` cleared
- [x] Content baseline committed and pushed to `origin/main`

#### C.1 12-Scope expansion — 🚧 IN PROGRESS *(authoring complete, rollout World-by-World)*

- [x] **513 items authored** across 12 new Scopes in 4 Worlds; non-Bomb content passed product QA
- [x] **Zero answer leakage** and **Bomb semantic alignment** invariants defined and applied (§5.6)
- [x] Canonical `SCOPE.md` / `KNOWLEDGE.md` assets for all 12 Scopes **committed and pushed** — `25141bd`,
      with the authoring workflows in `4fdab19` and promotion tooling in `fcf70ee`
- [x] **Anime**: 3 Scopes created in the local/dev runtime, 135 items promoted, Bomb media 45/45, all four
      mechanic smokes PASS *(details in "Content expansion — 12 new Scopes")*
- [x] **Football**: Bomb media 45/45 + product review, 3 Scopes created in the local/dev runtime, 126 items
      promoted, all four mechanic smokes PASS *(details in "Content expansion — 12 new Scopes")*
- [ ] **Video Games**: Bomb media 45 → manual review → runtime promotion
- [ ] **Puzzles**: Bomb media 45 → manual review → runtime promotion — ⚠️ **superseded as forward plan by
      §23.11.** The authored 45 belong to the old three source-only Scopes; forward Puzzles Bomb content
      targets the **six approved Scopes**, whose canonical slugs are not approved yet.
- [ ] Promotion of any of it to the **public production database** *(not started; explicitly out of scope so far)*

### D. Shared Core migration — 🚧 IN PROGRESS

The Shared Core is **RYO + Closest + Bomb** (§16.1). One Clue leaves the Shared Core and becomes the Movies
Signature. The mechanic-level work is done. The content and board work is **two Worlds in**: Anime and Football
both have authored Bomb content with media and boards at the target composition in the local runtime. Video
Games, Puzzles and the draft Worlds still need both (§C.1).

- [x] Shared Core composition locked: **RYO + Closest + Bomb** — and the forward board model settled (§3.1)
- [x] Bomb gameplay implemented and verified *(pre-existing; `bomb-board-lifecycle` 16/16)*
- [x] Canonical `bomb` ChallengeType operational — provisioned through the shared provisioner, idempotent
- [x] Bomb content contract wired into **Admin authoring**, sharing one rule with launch validation
- [x] Bomb Match routing and launchability verified through the real launcher registry
- [x] Local World-slot assignment verified — Bomb bound to an Anime slot with no special casing
- [x] Author **production** Bomb content for **Anime** — ✅ local/dev: **60 items with media** (15 original
      Scopes + 45 expansion Scopes)
- [x] Author **production** Bomb content for **Football** — ✅ local/dev: **45 items with media**, semantically
      aligned and product-reviewed (§5.6)
- [ ] Author production Bomb content for the **remaining** target Worlds *(every item needs an image)* — the
      authored Video Games and Puzzles expansions each await their 45 Bomb media (§C.1)
- [x] **Anime board reconciled** to Signature + RYO + Closest + Bomb — `slot_1` RYO, `slot_2` `combo`, `slot_3`
      `closest`, `slot_4` `bomb`, `blockers: []` — ⚠️ **local/dev runtime only**
- [x] **Football board reconciled** to Signature + RYO + Closest + Bomb — `slot_1` `top-5`, `slot_2` `closest`,
      `slot_3` `bomb`, `slot_4` RYO, `blockers: []` — ⚠️ **local/dev runtime only**
- [ ] Reconcile the **remaining** target World boards to **Signature + RYO + Closest + Bomb**
- [ ] Verify every target World against final Shared Core readiness
- [ ] Re-point One Clue to the Movies Signature (§16.2)

### E. Signature mechanics — product design

- [x] Football / كرة القدم → **Top 5** *(mechanic implemented)*
- [x] Puzzles / عالم الالغاز → **Distributed Information / ركّبها** *(mechanic implemented — remains the
      implemented Puzzles Signature; ⚠️ superseded as the forward direction by Moving XO, §23.11)*
- [x] Puzzles / عالم الالغاز → **Moving XO** *(working label; design approved 2026-10-06; backend Phase 1–4 and
      frontend milestone implemented and verified locally 2026-10-07; provisioned LOCAL runtime gameplay verified
      2026-10-09; final Arabic name TBD — §23.11)*
- [x] Movies / الأفلام → **One Clue / بدليل واحد** *(design approved)*
- [x] Music / الأغاني → **من أول نغمة** *(design approved)*
- [x] World / عالم الدول → **رسالة من المسافر** *(concept and screens approved 2026-12-22; replaces على الخريطة — §16.12)*
- [x] Series / المسلسلات → **وش صار بعدها؟** *(design approved)*
- [x] Video Games / فيديو قيمز → **المرحلة** *(design approved and implemented — §17)*
- [x] Anime / الأنمي → **الكومبو** *(design approved and implemented — §16.4)*
- [ ] Saudi Arabia / السعودية → **undecided**
- [ ] Cars / السيارات → **undecided**
- [ ] Sports / الرياضة → **undecided**

### F. Signature mechanics — implementation

Design approval above does **not** imply any of these. Full matrix in §16.

- [ ] Movies → One Clue as the Movies Signature (re-ownership + Movies-specific form)
- [ ] Music → من أول نغمة *(depends on audio enrichment — checklist H)*
- [ ] World → رسالة من المسافر *(map pin and written messages; no map primitive exists yet — §16.12)*
- [ ] Series → وش صار بعدها؟ *(sequential/ordering mechanic)*
- [x] Video Games → المرحلة *(✅ mechanic implemented & verified; ✅ local/dev World rollout verified; ⚠️ production content outstanding; ⬜ not deployed — §17)*
- [x] Anime → الكومبو *(✅ mechanic implemented & verified; local/dev World rollout verified; ⚠️ production content outstanding — §16.4)*
- [x] Football → Top 5 World-specific rollout reconciled — ✅ football-exclusive in the local/dev runtime; ⬜ not deployed (§C.1)
- [ ] Puzzles → ركّبها World-specific rollout reconciled *(⚠️ superseded as forward direction by §23.11; the
      implemented mechanic stays until a replacement is actually built)*
- [x] Puzzles → **Moving XO source implementation** *(✅ backend Phase 1–4 and frontend milestone implemented and
      verified locally; ✅ provisioned LOCAL runtime gameplay verified 2026-10-09 — 17/17 gameplay, 5/5 exposure;
      🚧 six-Scope taxonomy reconciliation *(slugs approved 2026-10-09)*, real content authoring/promotion, deliberate
      ركّبها replacement, Series stale-binding cleanup and Production rollout remain pending — §23.11)*

### G. Taxonomy / catalog changes — 🟡 APPROVED DIRECTION, NOT IMPLEMENTED

- [ ] ~~General Knowledge / معلومات عامة consolidated into عالم الالغاز as a Scope (§18.3)~~ — ⚠️ **SUPERSEDED
      2026-10-09** by the Puzzles taxonomy replacement; `PUZZLES_WORLD_NO_TRIVIA` wins (§23.11). The standalone
      معلومات عامة World is untouched and remains a separate open question.
- [ ] Arabic Movies scopes/content added under the existing Movies World (§18.2)
- [ ] Arabic Series scopes/content added under the existing Series World (§18.2)
- [ ] **Puzzles forward six-Scope taxonomy** — قوة الملاحظة والخداع البصري · التلاعب بالكلمات والحروف ·
      أرقام وتقديرات · تركيب وتدوير · مسارات وحركة · اكتشف الخطأ *(🟡 approved direction 2026-10-06, not
      implemented; canonical slugs **not** approved; supersedes the old three source-only Puzzles Scopes for
      forward work without changing their historical status — §23.11)*

### H. Media — ⬜ NOT STARTED

- [ ] Music audio enrichment from the 36 canonical intents (Wigolo-backed discovery → snippets)
- [ ] Cars visual enrichment
- [ ] Banners / logos / imagery backlog across Worlds

### I. Board configuration — 🚧 PARTIAL

- [x] 4 active Worlds configured (4 slots each)
- [x] مسلسلات configured while still draft
- [x] انمي `slot_2` rebound `one-clue` → `combo` — ⚠️ **local/dev runtime only, not committed or deployed** (§16.4)
- [x] فيديو قيمز `slot_4` bound to `marhala` — ⚠️ **local/dev runtime only, not committed or deployed** (§17.16).
      Board readiness `blockers: [] warnings: []`; composition, not slot number, remains authoritative
- [ ] Remaining 7 draft Worlds: الأفلام · الأغاني · السعودية · العالم · السيارات · الرياضة · معلومات عامة
- [ ] Re-reconcile every board after the Shared Core migration (phase D) lands

### J. Activation — 🚧 PARTIAL

- [x] Active: كرة قدم · انمي · فيديو قيمز · عالم الالغاز
- [ ] Promote the 8 draft Worlds once Signature + board configuration + content gates are met
- [ ] Enforce the §4.2 launch gate: no World ships without a defined Signature mechanic

### K. Final QA / release — 🚧 PRE-DEPLOY QA COMPLETE; deployment pending

Local runtime QA + Release Gate Cleanup completed **2026-08-27** (evidence in "Where things stand — 2026-08-27").

- [x] Full **local** runtime QA against a stack **rebuilt from the current working tree**
- [x] Frontend production build ✅ · Backend production build ✅
- [x] Frontend test gate — **915/915 (all green)**; `normalize-digits.ts` is **included** RC Auth support and its `copy-standards` conflict is resolved (§22)
- [x] Backend unit gate — **1661/1661**
- [x] Canonical integration gate — **21/23 suites, 243 tests**, with only the two documented non-blocking reds (§19 #3 music/ffmpeg profile, #4 AI 503-vs-400 stale)
- [x] Lifecycle / reconnect regression — all lifecycle integration suites green
- [x] Privacy / ownership regression — controller-scoped commands; My Games owner-scoped, no token/private leak
- [x] Board recovery controls runtime smoke (API/socket) — Double authority+idempotency, ±1 ledger, turn switch, idle-only gating
- [x] Preflight / QR verification (automated)
- [x] My Games ownership / Resume verification (automated + route)
- [x] Release Gate Cleanup — the 2 RC-introduced stale integration assertions corrected and passing
- [x] **PRE-DEPLOY release acceptance — ✅ RELEASE CANDIDATE READY**

Still **open** (deployment side — nothing performed; never mark these done from local evidence):

- [ ] Git RC commit (scoped to the reviewed release boundary — §L / §22)
- [ ] Git remote push
- [ ] Production deployment
- [ ] Production **deployment** smoke on the deployed stack
- [ ] Production real-latency Loader / Skeleton / Toast visual check
- [ ] Real multi-device QR / reconnect smoke
- [ ] Completed-Match + Replay full browser E2E
- [ ] Multiplayer playtesting · Balance validation (§17.18 — **no balance decision approved**)

Partial credit (historical, unchanged): local rebuilt-stack gameplay smokes for الكومبو (2026-08-19) and المرحلة
(2026-08-20, §17.15) — neither is a *deployment* smoke.

### L. Player product UX & recovery controls — ✅ IMPLEMENTED & VERIFIED *(local, pre-deploy)*

New player-facing workstreams since the previous baseline. All verified locally against the rebuilt stack; **none
committed, pushed, or deployed.** Detail and evidence in **§22**.

- [x] **Player journey** — Homepage / World+Scope selection → Team Setup → Match → Board → Preflight → Challenge → Result; the old **Review step is removed** (component deleted, unimported); Match creation stays the normal authoritative orchestration (session → ready → start → `createUnified`)
- [x] Homepage / Worlds journey, Scope-selection interaction, Auth/login redesign, Team Setup redesign
- [x] **Match HUD / Header** — live scores + team presentation + Double state in a Match-specific header, distinct from the SiteHeader
- [x] **Board recovery controls** — Double · manual ±1 score correction · manual turn switch. Server-authoritative; canonical scoring ledger for ±1; turn switch persists authoritatively; controls **gated when the Match stage disallows them** (idle-board only); **no host adjudication introduced**. Verified by unit + API/socket smoke (idempotency/concurrency: one 201 / twin 409)
- [x] **مبارياتي / My Games (Resume + Replay)** — authenticated **owner-scoped** listing; Resume returns the **SAME** `liveSessionId`/Match; Replay seeds the normal setup flow and creates a **NEW** session + Match with World-occurrence order + selected Scope IDs preserved; the previous completed Match stays untouched; **no `reconnectToken`/private runtime state exposed**. ⚠️ abandoned-Match **expiry policy remains Known Debt (§19 #2)** — My Games does **not** solve expiry
- [x] **Preflight redesign** — Challenge-first briefing, canonical `playerInstructions`, compact readiness roster with authoritative counts, Match-scoped scan-once QR accordion (open on first relevant join, later collapsible/reopenable, no re-scan between Challenges), context chips + selecting team, authoritative `readyToLaunch`, Preflight-only large-turn-band suppression *(§10.2 remains the QR architecture source of truth)*
- [x] **Interaction Feedback system** — branded loader (meaningful entry/recovery waits only), skeletons (known-layout content), pending buttons (async mutations / duplicate-submit prevention), one global Sonner toast (errors + invisible-utility successes only; **score/turn/Double/successful-reconnect stay silent**; **no artificial gameplay delay**; loaders never own the gameplay lifecycle)
- [ ] ⚠️ **POST-DEPLOY VISUAL FOLLOW-UP** *(not an implementation gap)* — real-latency loader/skeleton + toast visuals, multi-device QR/reconnect, Resume + completed-Match Replay browser E2E (§22)

### M. Pre-launch release state — 🚧 IN PROGRESS *(reconciled 2026-11-20)*

- [x] Pre-launch cleanup merged and deployed — PRs #66–#70 (Render `b5fa23bf`, Vercel)
- [x] Git consolidated to one clean primary checkout; unfinished work preserved in verified recovery packages
- [x] World-specific Mechanic Tutorials — **19 of 20** published and verified in Production (§22.1.2)
- [x] Production-only backend hotfixes brought into `main` — PR #77 (`b7cb89de`)
- [ ] Music `first-note` tutorial — audio asset and tutorial playback support (§19 #52)
- [ ] Combo tutorial third-question display and stage-four label polish (§19 #53)
- [ ] RYO (approved §6.1 payoff, merged in #75): align the tutorial outcome derivation and its test, run gameplay/scoring regressions, then deploy the backend only with explicit authorization (§19 #49, #50)
- [ ] RYO new round (approved 2026-12-22, §6.1): confession, 8-second confrontation, no deductions. Published tutorials store outcomes from the previous rule and need an owner decision
- [ ] Admin permanent deletion — set the operator allowlist and verify in Production (§19 #35)
- [ ] Phase 1 Readiness / Match Parity — 📦 archived; resolve the review follow-ups before any integration (§19 #54)
- [ ] Top 5 final-player removal race — fix with a real-Mongo regression test (§19 #51)
- [ ] Multi-device Production gameplay / reconnect smoke
- [ ] `lammah-quiz` → `Akwaan-prd` migration — the **last** pre-launch cutover (`docs/operations/DATABASE_MIGRATION_PLAN.md`)

---

## 0. Engineering Governance (read before writing any code)

Non-negotiable, and applies to every commit — not just the initial build. This project has already been through one architecture (the legacy question-based system) and is now on its second. The highest risk to the codebase is not missing features; it is accumulated duplication from the transition.

### 0.1 Architecture-first rule

**Before writing any new code, type, component, or utility, verify it does not already exist architecturally.**

Required check, in order:
1. Does a type/interface already model this concept under a different name? (Do not add `QuestionPayload` if `ContentItem` covers it.)
2. Does an existing component already handle this presentation with different props? (Do not add `RYOTimer` if `ChallengeTimer` accepts a duration.)
3. Does an existing utility already do this transformation? (Never a second Arabic string normalizer.)
4. Is this a genuinely new **mechanic** (needs code) or a new **configuration** of an existing mechanic (needs data only)? See §5.4 — the single most important distinction in this codebase.

If 1–3 is yes, extend the existing abstraction. Do not create a parallel one. Two components that render a challenge, two ways to score, or two socket message shapes for the same event are the failure mode this rule exists to prevent.

### 0.2 Delete-on-replace rule

**Any legacy code, type, field, table, component, or asset no longer in use must be deleted in the same PR that replaces it** — not commented out, not kept "just in case".

Specifically and urgently, from the legacy system:
- Host-judgment code paths (approve/reject controls, judge state, host role)
- The 200/400/600 point-tier system
- Flat category models predating World → Scope
- Any 4-of-6 rotation, draft, or pick/ban logic (**cancelled — see §7**)
- Any open-answer free-text judging path (all answers are machine-checkable now — §6.5)

Dead code is unusually dangerous here because the new system deliberately reuses old vocabulary (challenge, item, score). Leave both alive and someone will wire the wrong one.

### 0.3 Single source of truth

One scoring module. One socket event registry. One challenge state machine. One Arabic normalization utility. If a second appears in a PR, the PR is wrong.

---

## 1. Product Vision

A web-based party game for groups of friends, played in-session (one shared screen plus each player's phone as a private input channel), built around **Worlds** rather than flat trivia categories.

The differentiating bet: **remove the traditional "ask a question, host judges the answer" loop entirely.** That loop is what every Arabic competitor is built on, and it is why the genre feels exhausted — the most knowledgeable player dominates every exchange, everyone else spectates, and one person stops playing in order to referee.

Four independent answer systems replace it, each targeting a different social dynamic:

| System | Social dynamic it rewards | What it replaces |
|---|---|---|
| **Read Your Opponent (RYO)** | Reading your rival's honesty vs. bluff | The traditional trivia question — entirely |
| **Signature mechanic** | World identity and spectacle | Nothing — new, one per World |
| **Co-op (split information)** | Communication under partial information | Nothing — new |
| **Relational** | Knowing your own teammate | Nothing — new |

No host judgment exists anywhere in the default flow. Every answer type resolves automatically on the server.

---

## 2. Core Terminology

| Term | Definition |
|---|---|
| **World** | Top-level theme (Football, Anime, Video Games, General Knowledge; future: Series, Movies, Music). Owns exactly one exclusive Signature mechanic, plus a sound pack, timer profile, and tone profile. |
| **Scope** | Sub-topic inside a World (e.g. within General Knowledge: General Trivia, Religious Knowledge, Countries & Capitals). A content-tagging dimension only — never changes mechanics. |
| **Challenge Type** | One mechanic from a family (Signature / RYO / Co-op / Relational). Defines how items are presented and scored. |
| **Content Item** | The question/prompt/media, tagged to one Scope, playable through any compatible Challenge Type. |
| **Board** | The 4 Challenge Types of a World for a match. **System-determined — no player selection.** See §7. |
| **Match** | One session: team setup → 3 World selections → 12 challenges → result card. |

---

## 3. Match Structure

```
1 Match
 └─ 3 Worlds (player-selected — the only pre-match choice)
     └─ 4 Challenge Types per World   ← system-determined, no draft
         └─ 3 Content Items per Challenge Type

Total: 3 × 4 × 3 = 36 items per match
Total: 3 × 4 = 12 challenges per match
```

### 3.1 Per-World board composition *(authoritative)*

**Four slots per World, one composition, settled.** The Shared Core is **RYO + Closest + Bomb** (§16.1), and
every World fills its fourth position with its own exclusive Signature.

| Slot role | Mechanic | Ownership |
|---|---|---|
| **Signature** | The World's own exclusive mechanic | One World only, never shared (§4, §16) |
| **Shared** | Read Your Opponent / اقرأ خصمك | Shared Core |
| **Shared** | Closest / مين أقرب | Shared Core |
| **Shared** | Bomb / القنبلة | Shared Core |

**The invariant is the composition, not the slot numbers.** `slot_1..slot_4` are generic positions and which
number holds which mechanic is configuration, not design — Anime currently runs RYO, الكومبو, مين أقرب, القنبلة
across slots 1–4, and another World may order them differently. Nothing in the product may key on a slot number.

Each World therefore teaches **three shared mechanics once** and one new Signature per World, which is the
learning budget §15.1 argues for.

> **SUPERSEDED — the original composition.** Kept because its reasoning is still worth reading, not because it
> is the plan. The forward model is the table above.
>
> | Slots | Family | Notes |
> |---|---|---|
> | 1 | **Signature (exclusive)** | Unique to this World, never in any other. |
> | 2 | **RYO** | "The backbone. Two slots, not one." |
> | 1 | **Flex: Co-op or Relational** | Authored per World, not randomized. |
>
> *Why RYO got two slots:* RYO is the replacement for traditional trivia — the spine of the game. At one slot
> per World it is 9 of 36 items (25%) of a match; at two it is 50%, matching its role. The flex slot then
> carried rhythm-breaking rather than load-bearing duty.
>
> **Why it was superseded:** the Co-op and Relational families were never built as separate slot families, the
> catalog was authored against three shared mechanics rather than an RYO×2 + Flex split, and the Shared Core
> decision (§16.1) settled on three named shared mechanics. One RYO slot plus Closest plus Bomb gives the same
> shared-mechanic weight with mechanics that actually exist.
>
> **SUPERSEDED — the Relational minimum.** The old hard constraint that *"every match must contain at least one
> Relational challenge across its three Worlds"* is no longer a design requirement: no World board carries a
> Relational slot, and the forward composition has no Relational position to satisfy it.
>
> ⚠️ **The code has not caught up.** Match selection validation still emits
> `MATCH_WITHOUT_RELATIONAL_CHALLENGE` as a *warning* (not a blocker), so every three-World selection currently
> reports it. Harmless today, but it is a live warning for a rule the design has dropped — see §19 item 17.
>
> **Alternative once considered:** one slot per family (Signature + RYO + Co-op + Relational). Balanced, but
> capped RYO at 25% and made every World's family composition identical.

### 3.2 Signature item structure

A Signature mechanic occupies a 4-slot position but **may define its own internal item structure** rather than literally holding 3 discrete items — a ranking list or a rapid-fire chain is one continuous unit. It still counts as filling its slot's 3-item budget for pacing and scoring purposes. The data model must allow this (`itemStructure`, §13).

### 3.3 Why 3 items per challenge, not 2

**Every mechanic carries a fixed learning cost.** A team needs roughly one full item to understand a mechanic and one more to play it well.

- At 2 items: item one is learning, item two is playing. **50% of the challenge is consumed by comprehension.**
- At 3 items: item one is learning, items two and three are real play — with room for tactics to develop.

RYO benefits most. A read on item three is genuinely smarter than on item one, because the team has built a read on their opponent. Two items never allow that read to form.

Secondary benefit: 12 transitions instead of 18, which is cleaner pacing.

### 3.4 Pacing

| Family | Per-item budget |
|---|---|
| RYO | Up to 60s question + up to 8s confrontation + reveal *(approved 2026-12-22, §6.1)* |
| Relational | ~25s |
| **Co-op** | **45s — reduced from 60s, see below** |
| Signature | Mechanic-defined |

**Co-op timer reduced to 45s deliberately.** At 60s × 3 items, Co-op becomes 3 continuous minutes in a single format — the longest single-format stretch in the match and the first place fatigue will appear. 45s is sufficient once the team has learned the mechanic from item one.

**Challenge intro: 5–8 seconds maximum.** Not 10–15.

**Estimated duration: ~40–45 minutes** including natural discussion and laughter. This sits inside the target band. Validate with live playtests rather than assuming.

> **Correction to an earlier estimate:** a 6×2 structure is *not* faster than 4×3 — both hold 36 items, and 6×2 is marginally slower due to six extra transitions. The real duration gain versus the legacy system comes from **RYO itself** (a ~25s exchange replacing a ~60s host-judged question), and applies to any distribution. Do not use item distribution as a duration lever.

### 3.5 Known risk: structural repetition

Because the board is fixed and system-determined, **every match within the same World is structurally identical.** This is accepted deliberately in exchange for pacing, zero wasted authored content, and a far lighter UX (§7.1).

Variety must therefore come from two levers, both mandatory:

1. **Content rotation** — ✅ **IMPLEMENTED & VERIFIED**, and now far stronger than this section originally
   required. A ContentItem that has actually been presented to the **Match owner's account** is **never**
   presented to that account again **inside the same ChallengeType**. Not "rare"; never. The mechanism is the
   shared content-exposure ledger in **§5.5**, which is also where the exemption question is answered.
   > `SUPERSEDED (2026-08-20)` — the original rule read: *"the 3 items per challenge draw from a pool large
   > enough that repeats are rare, and must not repeat across consecutive sessions for the same group.
   > **Exception: the Relational family is exempt** (§6.4)."* Two parts of that are gone. Repetition is no
   > longer merely *rare*, and the unit of memory is no longer *the group in consecutive sessions* — it is the
   > **owning account, permanently, per ChallengeType**. A group is not identifiable across sessions; the
   > account that owns the Match is. The Relational exemption survives as **product design** (§6.4) but is not
   > wired into the ledger, because no Relational mechanic exists in the runtime to exempt yet.
2. **Order variation** — the presentation sequence of the 4 challenges varies per match, so rhythm differs even
   when the set does not. Unchanged, and still a separate lever: it varies *rhythm*, never *whether an item may
   reappear*.

If playtests surface repetition fatigue, the intended response is the flexibility system (§15.2), not a return
to random removal (§7.1).

### 3.6 A second kind of Match: one World on two phones («ضد خويك») — 🚧 IN PROGRESS (2026-12-30)

The three-World Match on a shared TV above is unchanged and stays the product. Beside it, a Match can now also be
**one World of 4 challenges, played by two people on their own phones with no TV and no account**. It is the real
Match with a different size, not a second game: same challenges, rules, questions, screens and words.

- A Match stores its size (`3` or `1` World) and its screens (`tv` or `phones`). A Match stored before this reads as
  `3` and `tv`.
- 🚧 Stage 1: football only, one friend, behind `MINI_MATCH_ENABLED` (default off) and a page that is not linked
  publicly. Not released.
- ⬜ Later stages: playing alone against مقمق, sending a finished game to friends, more Worlds.
- Design: `docs/superpowers/specs/2026-12-30-mini-akwaan-design.md`.

---

## 4. Signature Mechanics — Requirements *(assignment now in §16)*

> **SUPERSEDED IN PART.** When this section was written no Signature mechanic had been assigned. **Assignments
> now exist for 8 of 11 Worlds** — see the authoritative matrix in **§16**. The *requirements* below (§4.1) and
> the *launch gate* (§4.2) remain fully in force and are still the acceptance criteria for any new Signature.

**Every World must own exactly one exclusive mechanic that appears in no other World.** It is the World's mechanical and visual fingerprint, always played, never substituted — it is the reason the player chose that World.

~~**The specific mechanic assigned to each World is not fixed in this document and is expected to change.** Candidates have been explored (list-ranking, live drawing, buzzer-race, rapid-fire chain) but none are committed. Do not implement any until assignment is decided.~~

**Resolved.** Assignments are recorded in **§16**. Three mechanics are implemented (Top 5, Distributed
Information, الكومبو), five are design-approved and unimplemented, and three Worlds remain undecided.

### 4.1 Requirements

1. **Exclusive** — not reused in any other World, now or later.
2. **Self-evident identity** — passes the §9 guardrail.
3. **Auto-resolvable** — scores without host judgment.
4. **Fits the slot budget** — completes within a 3-item pacing envelope (§3.4).
5. **Declares its own scoring** explicitly in the scoring registry (§8), since it will not follow the standard per-item pattern.

### 4.2 Launch gate

**No World ships without a defined Signature mechanic.** A World with only shared mechanics is a content category wearing a World's name — the exact anti-pattern this architecture exists to prevent (§9).

---

## 5. Architecture: World → Scope → Challenge Type → Content Item

The four-layer model is unchanged. What this revision changed is **what a Challenge Type is allowed to be**.

```
World (Football)
 ├─ signatureMechanicId: <TBD — not yet assigned>
 ├─ soundPack, timerProfile, toneProfile
 └─ Scopes: [Players, Tournaments, Transfers, Tactics]
      └─ Content Items tagged per Scope, consumed by whichever
         Challenge Types are compatible with that Scope
```

### 5.1 Content items are not owned by mechanics

A Content Item belongs to a **Scope**, not a Challenge Type. The same underlying fact can play as an RYO prompt, a Co-op split clue, or a Relational prompt. The data is reused; the experience differs. This is what keeps content production cost sane.

One item may therefore declare **several** compatible ChallengeTypes, and the exposure history that governs
repeats is **scoped per ChallengeType** (§5.5). A fact spent in القنبلة is still unseen in اقرأ خصمك for the same
account, because the mechanic — not the fact — is what the player experienced. Verified at runtime during the
المرحلة rollout: one item authored for both المرحلة and القنبلة was played in المرحلة and afterwards carried an
exposure row for `marhala` and none for `bomb`. Burning an item globally would throw most of the catalog's value
away for no product gain.

### 5.2 Scope-level exclusions

Not every Scope is compatible with every mechanic. A Religious Knowledge Scope must be excluded from Relational mechanics (built on teasing) and from split-clue mechanics (fragmenting religious text is inappropriate).

```
Scope.excludedChallengeTypes: ChallengeTypeId[]
```

Readiness calculation must respect this. A player selecting only a narrow Scope may fall below 4 valid challenges — **test this edge case early; it is the first thing that will break.**

### 5.3 World-level presentation differentiation (mandatory)

Shared mechanics are the same code but must not *feel* shared. Every shared mechanic must differ between any two Worlds in at least **two** of:

`inputType` · `timerSeconds` · `mediaType` · `soundPack` · `revealStyle`

Additionally, each shared mechanic **must be renamed per World.** The player should never see the same challenge name in two Worlds. Same code, different name, different visual frame, different input — this is where nearly all perceived World difference comes from, at almost zero engineering cost. See §15.1 for why this substitutes for full mechanical differentiation.

A shallow reskin (same name, different accent color) fools no one. The rename and revisual must be genuine.

### 5.4 The mechanic vs. configuration rule

> **New content identity = data. New mechanic = code.**

Classify before building. A reskin, timing change, media change, or prompt change of something existing is **configuration** and ships as data. Only genuinely novel interaction models get new code. This rule is what allows a 5th, 6th, and 7th World to launch for the cost of one exclusive mechanic each instead of four.

---

### 5.5 Content exposure — permanent owner-account / per-ChallengeType no-repeat

✅ **IMPLEMENTED & VERIFIED.** This is the mechanism behind §3.5 lever 1. One shared ledger serves every
mechanic; **no mechanic owns a private seen-question store.**

**The rule.** A ContentItem that has been presented to the account that owns the Match must never be presented
to that account again within the **same** ChallengeType.

**Canonical identity** — the triple the ledger is keyed and uniquely indexed on:

```
ownerAccountId + contentItemId + challengeTypeKey
```

**The owner is the account that owns the Match.** Deliberately *not* a participant phone, a device, a player
identity, or an individual teammate. Two different groups playing on one account share that account's history;
the same group on a different account does not. This is the only identity that is stable across sessions and
cannot be spoofed by rejoining.

**The same item stays eligible in another ChallengeType.** Account A seeing item X in اقرأ خصمك closes
`A + X + read-your-opponent` forever and leaves `A + X + bomb` open until X is actually shown there. This is
**not** global ContentItem burning, and must not be described as such.

#### selected ≠ exposed

An item becomes permanently spent **only at authoritative server-side presentation**. Three states that are
routinely confused are kept apart:

| State | Meaning | Permanent? |
|---|---|---|
| *selected / planned* | The server chose it for a challenge | No |
| *reserved* | Claimed so a concurrent Match of the same account cannot draw it; TTL-backed | No |
| *exposed* | A player was authoritatively shown it | **Yes** |

What that buys, per mechanic:

- **الكومبو** — the prebuilt 8-question plan reserves; questions the Run never reaches stay eligible.
- **القنبلة** — items selected but never reached in the run stay eligible.
- **المرحلة** — nothing is selected at launch at all; one question is drawn on demand after the difficulty is
  elected, and is spent when it is opened.
- **Reconnect, duplicate command, retry** — cannot double-spend; the ledger read-back is idempotent per triple.
- **Abort before presentation** — releases the reservation; nothing is spent.
- **Abort after presentation** — what was shown stays spent. Seeing a question is not undone by abandoning the
  challenge.

#### Coverage

All eight content-backed mechanics report presentation into the one ledger: `read-your-opponent`, `closest`,
`one-clue`, `top-5`, `distributed-information`, `bomb`, `combo`, and `marhala` — المرحلة reuses this system
rather than introducing anything of its own.

#### Explicit depletion

When an account has no eligible unseen content left, the runtime **does not silently repeat**. Depletion is a
first-class outcome, and the system distinguishes **account-specific exhaustion** (this account has seen
everything this position could offer) from **catalog-wide insufficiency** (the content does not exist yet).
المرحلة's terminal behaviour is the worked example — §17.

### 5.6 Content & media QA invariants

Two rules that hold at **authoring time**, because neither is detectable at runtime. Both are in force and both
came out of the 12-Scope expansion.

#### Zero answer leakage

✅ **IN FORCE** as of the 12-Scope expansion (§ *Content expansion*), and part of the committed authoring
workflow (`4fdab19`).

> **If a player who does not know the domain fact can still derive or compute the answer from the prompt wording
> alone, the item fails authoring QA and must be rewritten.**

This is stricter than "don't put the answer in the question". It also fails an item whose phrasing gives the
answer away structurally — a number stated in the prompt that only needs arithmetic, a grammatical form that
narrows the answer to one option, a clue that identifies its own target. The point of the catalog is to test
knowledge; an item that rewards reading comprehension instead is content that looks fine and measures nothing.

Applied to the authored 12-Scope expansion and to the المرحلة pilot content. It is an **authoring/QA gate**, not a
runtime check — the runtime cannot detect it, which is exactly why it has to hold at authoring time.

#### Bomb semantic alignment

✅ **IN FORCE** as of the Football Bomb media wave, which is where its absence was caught.

> **Prompt type ↔ authored subject ↔ accepted answers ↔ actual visual subject must all identify the same
> entity.**
>
> **Media must never be paired to Bomb items by positional index or assumed item-number ordering.** Pairing is by
> subject, item by item.

القنبلة is played by looking at a picture, so a mismatch is not a cosmetic defect — the item asks about one
entity and shows another, and every answer to it is wrong for reasons no player can see. Position-based pairing
produces exactly that, silently, at scale: the files and the items both look complete. A defect of this kind was
found in the Football wave before promotion and repaired; the wave was then re-verified subject by subject.

---

## 6. Answer Systems

### 6.1 Read Your Opponent (RYO) — the replacement for all traditional trivia

RYO is not a layer wrapped around questions. **It is the format that replaces them.** Wherever the legacy system had a host-judged trivia question, this system has an RYO exchange.

> 🟡 **DESIGN APPROVED — NOT IMPLEMENTED (owner, 2026-12-22).** The round and points below replace the symmetric
> matrix of 2026-11-19. Until the new round ships, the code still runs the previous rule, kept at the end of this
> section. Reason for the change: many players did not understand the two buttons or the points, and what they enjoyed
> was personal — what their rival was really doing, and the teasing afterwards.

**Flow:**
1. A knowledge prompt appears on the shared screen as multiple-choice (2–4 options) or numeric-estimate. **Never open free text** — this is what makes host-free judging possible.
2. **Question, 60 seconds.** Both players act from the first second; neither waits for the other.
   - **The answerer** picks an answer, then sends it with a private confession: «أعرفها» or «بهبد».
   - **The reader** predicts whether the answer will be right: «إيه» or «لا», and may change it until the confrontation starts or time ends.
   - The shared screen says only that a side has finished, never what it chose. Nobody is told that a read was changed.
3. **Confrontation, 8 seconds,** once both have finished. The screen announces the read. The reader may lock it («ثابت», which reveals at once) or flip it («غيّرت رأيي»); a flip does not extend the clock. With no press, the last read counts.
4. **Reveal, in order:** the read, the answer, the confession, then the closing line.
5. Score resolves automatically. No host action.

**Points:**

| Reader's choice | Answer correct | Answer wrong |
|---|---|---|
| **«إيه»** (`steal`) | Reader's team **+1**, answering team **+1** | — |
| **«لا»** (`trust`) | Answering team **+1** | Reader's team **+1** |

A right answer always pays the answering team; a right read always pays the reader's team. **Nothing is ever deducted, and the confession moves no points.** An item can therefore pay nobody. `steal` and `trust` remain the internal names only.

**When the 60 seconds end:**

| Missing | Result |
|---|---|
| Answer | Counts as wrong; a reader who chose «لا» still takes the point. No confrontation |
| Read | No point for the reader's team. No confrontation |
| Confession only | The chosen answer counts, the confession shows as «بدون اعتراف!», and the confrontation runs as usual |

The answering team always wants to be right, so answering wrong on purpose never pays better. The read still turns at **p = 1/2**: «إيه» above it, «لا» below it.

The solo trial takes the new buttons and points only, with no confession and no confrontation.

Across 3 items, teams build a read on each other. This is why 3 items matters (§3.3).

**Previous rule — still in the code until the new round ships (symmetric, 2026-11-19, PR #75):**

| Opponent's choice | Answering team correct | Answering team wrong |
|---|---|---|
| **Steal** — «متأكد منهم» | Opponent **+1** | Opponent **−1** |
| **Trust** — «شاكك فيهم» | Opponent **−1**, answering team **+1** | Opponent **+1** |

Results saved under this rule keep the points they were saved with.

### 6.2 Co-op — Split Information

Information is split across teammates' phones; no single player can answer alone. Forced cooperation is architectural, not a social suggestion.

| Mechanic | Description |
|---|---|
| Split Clue | Phone A shows half the clue, Phone B the other half. They combine verbally within the timer. |
| Twenty Questions | The answer is shown privately to one player, whose phone accepts only yes/no input. Teammates interrogate within the timer. |

Timer: 45s (§3.4).

### 6.3 Relational — no objective answer

Scoring is based on agreement or prediction between teammates, not correctness against external truth.

| Mechanic | Description |
|---|---|
| Same Wavelength | Both teammates privately answer an open subjective prompt simultaneously. Point only on exact match. |
| Who Among Us | All players privately vote on a teammate for a playful prompt. Point on team consensus. |
| Guess Your Teammate | Player A answers privately; Player B predicts A's answer. |

### 6.4 Why Relational content is exempt from repeat-prevention

🟡 **PRODUCT DESIGN — NOT IMPLEMENTED AS A RUNTIME EXEMPTION.**

The reasoning stands and is worth keeping: a trivia item dies after one use, a relational prompt does not — the
answer changes with the group, and even with the same group over time. **Relational items are intentionally
reusable across sessions**, which is what would make the content library effectively infinite, and it is why a
mechanic can still be valuable while repeating its prompts.

What the code actually does today, verified on 2026-08-20:

- `ContentItem.isReusableAcrossSessions` **exists** as an authoring field, defaults to `false`, and is documented
  in the schema as "true for Relational content, which survives repeated sessions (6.4)".
- **Nothing in the Match or exposure layer reads it.** The exposure ledger (§5.5) has no reuse switch: it spends
  every presented item for its `(owner, ChallengeType)` pair, whatever the flag says.
- No Relational mechanic is registered in the runtime, so there is presently nothing for an exemption to apply
  to. The two archived legacy ChallengeTypes are the closest thing, and they are archived (§19 item 9).

So this is a design commitment with a catalog field reserved for it, **not** a live runtime policy. Wiring it —
if and when a Relational mechanic ships — means teaching §5.5 to honour the flag, and that work has not been
done or scheduled.

### 6.5 Automatic validation

| answerMode | Validation | Needs phone? |
|---|---|---|
| `ryo` | Payoff matrix (§6.1) | Yes — both sides |
| `multiple_choice` | Direct match against stored option | Only if wrapped in RYO/Relational |
| `closest` | Absolute distance to correct value | Yes |
| `match` | Text match after Arabic normalization | Yes |
| `vote` | Tally + consensus check | Yes |
| `split` | Combined answer vs. accepted-answers list | Yes |

**Arabic normalization is correctness-critical, not cosmetic.** Strip tashkeel, normalize alef/hamza/ya variants, collapse whitespace, before any comparison. Unnormalized matching will reject valid answers and destroy trust in automatic judging within one session.

**No free-text judged answers exist.** Legacy open-answer content must be converted to multiple-choice at import time — a one-time content task, never a runtime judgment.

### 6.6 Closest slider interaction refresh — ✅ IMPLEMENTED & VERIFIED LOCALLY (2026-09-16)

**Product review:** ✅ **PRODUCT REVIEW PASSED** (2026-09-16)

**Release state:** ✅ committed & pushed · ✅ frontend source deployed and verified ·
✅ backend health/database connectivity verified · ⚠️ backend running SHA not exposed by Render ·
⬜ authenticated legacy Production gameplay smoke pending access ·
⬜ real slider Production gameplay pending confirmed authored content and access ·
⬜ Production Closest content audit blocked on access (2026-09-17) — and blocked again behind it on per-question
authoring, because no legacy item carries derivable bounds.

Closest remains the single `closest` runtime mechanic. This refresh does not create a new ChallengeType,
scoring engine, convergence path, realtime architecture, or state store. Its existing server-authoritative
absolute-distance resolution, tie behavior, three-item Challenge lifecycle, Fair-Start, and reconnect semantics
remain unchanged; the approved change is limited to item-level player input and presentation.

Forward Closest content may explicitly choose one of two interaction modes:

- **Numeric range:** a horizontal slider with authored, question-specific finite `min` and `max`, optional
  positive `step`, optional safe unit/display metadata, and a canonical target inside the range. The range is
  never assumed to be a global 0–100 scale.
- **Between two anchors:** a horizontal continuum with meaningful authored left and right anchor labels and a
  canonical target position/mapping inside that continuum. The normalized numeric mapping may remain an
  internal implementation detail and must not become an unnecessary player-facing scale.

The item chooses its interaction mode. Slider movement is local ephemeral state: no drag-event commands are
sent. Confirm submits the single final numeric estimate through the canonical Closest command, and an accepted
server state locks it. Before resolution a team sees only its own current or committed estimate; the opponent's
estimate and the authoritative target remain private. On resolution, the shared screen presents Team A, Team B,
and the target together on one continuum and continues through the existing Universal Reveal lifecycle.

Legacy Closest items without explicit slider metadata remain playable through the existing numeric interaction
until deliberately migrated. The system must not fabricate arbitrary ranges or anchors for them. Authoring must
extend the canonical `ContentItem` / `mechanicPayload` validation, serialization, promotion, and Admin paths
rather than introduce a second Closest CMS or engine.

Local implementation: both item-selected modes are carried as optional `mechanicPayload` slider
configuration while `answerPayload.correctValue` remains the canonical scoring target. The phone uses a custom
thumb-friendly slider with local-only dragging and one Confirm submission; authoritative acceptance restores a
locked own estimate on reconnect. Pre-resolution projections retain the established privacy boundary, and the
shared reveal adds Team A, Team B, and target markers on one continuum using canonical team colors. Focused
backend, frontend, Admin serialization, privacy, reconnect-state, legacy-compatibility, typecheck, scoped lint,
and production-build checks pass locally. Real Chromium QA passes at 360×640 and 390×844 on phones and at
1280, 1440, and 1920 widths on the shared reveal, including mixed-mode three-item play, local-only dragging,
Confirm-only submission, privacy before resolution, reconnect before and after Confirm, long Arabic anchors,
exact marker collisions, legacy items, deadline resolution, and Admin create/edit round trips. The full unit
regression is green; the repository-wide integration run retains unrelated pre-existing failures in music upload
and disabled-AI response status behavior. No Production content/data migration, deployment, or R2 mutation
occurred.

Product-review polish was presentation-only: the selected value now follows the thumb in a clamped,
side-aware bubble that remains inside the cream card for long units and edge values; keyboard focus gained a
clear restrained ring; the authoritative locked marker is intentionally non-interactive; waiting copy is
explicit; Numeric Range reveals format authored units; and Between Anchors reveals preserve the authored
continuum without exposing normalized implementation numbers. No gameplay, scoring, lifecycle, schema, or
authority behavior changed in this review pass.

**Closest authoring guard — ✅ IMPLEMENTED & VERIFIED LOCALLY (2026-09-18).** Approved Product rule: `legacy` is
backward compatibility for content authored before the slider and nothing else. A **new** Closest ContentItem must
explicitly choose `numeric-range` or `between-anchors`; there is no default range, no derived `min`/`max`, and no
generated anchors. Existing legacy items stay valid, playable and editable — including edits to unrelated fields —
and are migrated only when an author deliberately gives one a continuum, at which point the full slider contract
applies to it.

Enforced at the canonical authoring boundary rather than as a visual restriction. `ContentItemCompatibilityPolicy`
gained one optional `authoring.isNewItem` input and a `CLOSEST_SLIDER_MODE_REQUIRED` blocker; `ContentItemService`
passes it from `create` and never from `update`, so the rule keys off the authoring moment and there is no second
validation stack. The blocker — and every existing slider-validity code — is refused at any status rather than only
at `ready`, because a half-authored continuum is broken data whether or not the rest of the item is finished. The
trigger is the referenced mechanic's own `answerMode`, so a Closest ChallengeType under any slug is covered while a
numeric item authored only for RYO, which renders no slider, is correctly left alone. Duplication needs no special
case: the repository has no copy feature, so any duplicate necessarily arrives at the create path and is held to the
same rule. In the Admin the mode starts unselected — «اختر طريقة التفاعل» — `legacy` is offered only on an item that
already is legacy and is labelled «محتوى قديم», and the range fields appear only once a mode is chosen.

**Closest Pilot Batch 01 exported (2026-09-18), not applied.** 20 legacy Football questions — every item in كأس
العالم and الدوري الانجليزي — written to `ai/scripts/data/closest-slider-pilot-batch-01.source.json` through the
existing `ai/scripts/data/*.source.json` convention. A single-Scope batch was not possible: across all 58 Scopes
carrying legacy Closest content, none holds fifteen distinct items (the largest is twelve, in a draft World), and the
only thirty-item Scopes are Puzzles fixtures repeating three prompts ten times each. Two Scopes is the fewest that
reaches twenty, and taking *every* item in both means no question was filtered by taste. The targets already span
1 to 2019 — title counts, tournament goal totals, season records, career totals in the hundreds, squad sizes, and two
years nearly a century apart — so each needs a visibly different continuum. The batch carries the authoring contract
and no authored metadata: choosing endpoints is a gameplay difficulty decision left to the content agent. Two
pre-existing content defects noticed while exporting are reported in the batch rather than fixed in it. Nothing was
written to any catalog.

**Pilot Batch 01 applied to the LOCAL catalog and played (2026-09-22) — 🚧 failed range-authoring Product Review;
superseded by Pilot 02 below.** 17 of the 20
pilot items were migrated through the canonical Admin content path; 3 are held for content review and were never
addressed. The write is idempotent (a second run reports 0 writes, 17 already identical) and identity-preserving: a
read-back of all 20 shows 17 slider-ready, 3 legacy, and zero changes to answer, Scope, status or prompt. Three real
local Matches then drew six items — three migrated (Shearer 260 on 150→350, Henry 175 on 100→250, Argentina 3 on
0→6) and three untouched legacy items alongside them, which is also the backward-compatibility proof.

The pilot did its job by failing usefully, twice.

**A runtime defect, now fixed.** The phone seeded its slider at the raw midpoint of the authored range. That is only
legal when the midpoint happens to sit on the range's own step grid, which every pre-pilot test range did (0→100
step 5 starts at 50) and which 8 of these 17 do not — 15→40 step 1 seeds 27.5. The `<input type="range">` element
snapped itself, so the thumb sat on a legal value while the bubble and the submitted state held an illegal one, and
the server correctly refused it with «Estimate does not match the authored step». A player who agreed with the
default and pressed Confirm was rejected. `seedClosestEstimate` now rounds to the nearest legal step and clamps to
the range, covered by a regression test built from the pilot's own ranges.

**A content defect, reported and not silently fixed.** The authored continua centre the range on the answer, so the
slider's resting position *is* the answer on **6 of 17** items — including the year question (1900→1960, answer
1930) — and within one step on a further 4. A team that never touches the slider and presses Confirm wins outright
on more than a third of the batch, which is not an estimate game. Pilot 02 needs one more authoring rule: the
authored range must not be centred on the target. No authored metadata was changed during review.

**No implicit Closest guess — ✅ IMPLEMENTED & VERIFIED LOCALLY (2026-09-22).** Approved Product decision following
Pilot 01: a Closest slider never begins holding an estimate. A range control must put its thumb somewhere, and that
position is presentation until the player acts on it. Before any interaction there is no value bubble, no committed
or selectable estimate, no gameplay command, and Confirm is disabled; the first genuine interaction — pointer, touch
or keyboard, with adjustment keys counted even at an endpoint where they move nothing — creates the local estimate,
shows the bubble and enables Confirm. Confirm remains the only submission and the server stays authoritative after
it. A reconnect before Confirm invents no commitment; after Confirm the authoritative value is restored. Legacy
numeric items are untouched: their plain field was already gated on the player typing. The screen reader is told
«لم تختاروا تقديركم بعد» until a choice exists.

Three separate findings from Pilot 01, recorded separately because they have different owners:

1. ✅ **Runtime defect, fixed.** The midpoint seed must snap to a legal authored step. 15→40 with step 1 seeded 27.5,
   which the server correctly refused; the `<input type="range">` snapped itself, so the thumb showed a legal value
   while the submitted state held an illegal one. `seedClosestEstimate` rounds and clamps. Still required for
   presentation correctness, and kept.
2. ✅ **Product decision, implemented.** No implicit guess; explicit interaction is required before Confirm. A legal
   visual seed is not a player estimate.
3. ⬜ **Authoring rule, recorded for Pilot 02.** *Closest slider bounds must be justified by the question's domain,
   not derived from the canonical target.* Good: a historically meaningful year window, a plausible tournament-size,
   career-goal or title-count interval. Bad: target ± N, centring the target because it looks balanced, or nudging
   one endpoint only to dodge a midpoint check. **QA review heuristic, not a backend error:** flag an item when the
   target sits exactly at the midpoint or within one authored step of it, then ask the only question that settles
   it — *could the author justify these endpoints without knowing the correctValue?* A naturally defensible range may
   coincidentally centre the target, so this is never an unconditional validation failure.

Pilot 01 ranges were **not** re-authored in this pass, and the three content-review holds remain legacy. Pilot 02
will re-author the 17 approved items under the revised contract. Production Closest content and Production slider
gameplay remain unverified.

**Pilot Batch 02 — ✅ DOMAIN-FIRST AUTHORING MODEL VERIFIED LOCALLY (2026-09-22).** The same 17 items were
re-authored under one rule: *slider bounds come from the question's domain, never from the target*. Nine continua
were designed from the prompts before any `correctValue` was read, and six of the nine are shared by two or three
questions — which is the structural reason none can be answer-shaped, because one range cannot be centred on three
different answers. The Pilot 01 → 02 diff is the evidence that the old model was: Pilot 01 carried three *different*
ranges for one domain (10–25, 5–20, 2–15 for targets 16, 12, 8), where Pilot 02 carries one 0–25. Midpoint proximity
stayed a QA signal and nothing was moved to dodge it: Henry's 175 sits exactly at the centre of 50–300 and was kept,
because that continuum is shared with Shearer's 260.

Applied to the local catalog through the canonical Admin path, idempotent on re-run, with the three content-review
holds untouched and zero changes to answer, tolerance, Scope, status or prompt. Real local Matches drew items from
seven of the nine domains, including the exact-midpoint case, and the same 0–15 title continuum served two different
answers in live play.

**Calendar years are authored, not inferred.** Live review caught the year question rendering as «١٬٩٣٠ سنة» — a
thousands separator and a duration unit, so the year 1930 read as "1,930 years". The fix is an explicit
`displayFormat` on the numeric-range slider (`number` | `calendar-year`), deliberately *not* a magnitude heuristic:
a count of 1930 and the year 1930 are the same number, so nothing about the value can tell them apart, and future
questions will legitimately carry populations and distances above a thousand. A calendar year renders ungrouped and
refuses a unit at validation; absent metadata means an ordinary quantity, so every item authored earlier is
unchanged. One formatter serves the endpoints, the bubble, the locked estimate, the reveal target and both team
markers, and the regression that matters proves 1930 *as a quantity* is still grouped and still keeps its unit.

Pilot 02 is local only. Remaining open: ⬜ the rest of the Closest catalog, ⬜ Production content migration,
⬜ Production slider gameplay.

**Production content audit (2026-09-17) — why Production still plays the legacy experience.** The slider is not
gated on code; it is gated on content. The condition for the new UI is exactly one thing: the ContentItem must
carry `mechanicPayload.closestSlider`. Proven at all four layers — `start-closest-gameplay.use-case.ts` spreads
`slider` into the runtime item only when that key exists, `closest-gameplay.plugin.ts` validates it only when
present and omits it from the projection otherwise, and the phone renders the number input when `item.slider` is
absent. Nothing derives a default, synthesises bounds, or rejects the item. A legacy item is fully playable and
looks exactly as it did before, which is the designed behaviour.

No Closest content anywhere carries that key. A read-only audit of the developer catalog found **626
Closest-compatible items, 625 ready, and 0 with any `mechanicPayload` at all**. A legacy item carries only its
prompt, `answerPayload.correctValue`, and usually an `acceptedTolerance` of 0 — no range, no unit, no anchors.
The Admin form also defaults a newly authored Closest item to `closestInteraction: "legacy"`, so even content
authored today in the deployed Admin is legacy unless an author explicitly chooses a mode and types bounds.

**Those items are not automatically convertible, and this is a product finding rather than a tooling gap.**
Choosing `min` and `max` for "how many goals did Shearer score" or "what year did Ronaldo move to Al Nassr" is an
editorial decision about how hard the question should be; nothing in the authored data determines it, and no
approved derivation rule exists in this document or in source. `acceptedTolerance` is a grading tolerance, not a
range. So the correct classification of the entire legacy catalog is **LEGACY_REQUIRES_CONTENT_AUTHORING**, and
zero items are deterministically convertible. Inventing a global 0–100 — or a plausible-looking range per item —
is exactly what this section already forbids. Between-anchors is additionally unavailable as a bulk conversion:
the authored target must still sit inside the continuum's internal range, so re-anchoring an existing numeric
question cannot preserve its canonical target.

The migration mechanics themselves are proven and safe. Rehearsed locally on twelve disposable QA items through
the canonical Admin `PATCH /admin/content-items/:id` path: dry-run → apply → re-run reported `0` changes needed
and `12` already applied, so the migration is idempotent; each item kept its `_id`, World, Scope, ChallengeType
compatibility, status and `answerPayload` byte-for-byte, gaining only `mechanicPayload.closestSlider`; and the
safety gates refused a careless plan whose target fell outside the proposed range rather than writing it. A real
local Match then drew migrated item `6aab1792bfecc43f849e07c0`, and the phone rendered that item's authored
`between-anchors` continuum with its authored bounds, dragging committed no gameplay command, Confirm submitted
and locked, the shared screen showed no estimate before resolution, and the reveal placed both teams and the
target on one continuum without exposing a normalized number. The target was 780 before and after.

**Production remains unreachable from this environment**, so no Production audit, migration, or gameplay smoke was
performed: there is no Atlas URI in any checked-in env file, the Render database URI is dashboard-only
(`sync: false`), every `/admin/*` route returns 401, Swagger is disabled, and no Vercel or Render CLI or token is
available. Credentials were not guessed. Production DB writes, content writes, World/Scope/board writes,
ChallengeType writes and R2 writes all remained **zero**.

Remaining work is therefore content authoring, not migration: each Closest question needs an author to decide its
continuum, after which the existing Admin editor and the rehearsed canonical path apply it.

Production release evidence (2026-09-16): Vercel reported the milestone SHA as a successful Production
deployment; the canonical production home and Match routes returned HTTP 200; and the served Match bundle
contained the new slider input, value-bubble, Confirm, and A/B/target continuum markers. The Render health
endpoint returned HTTP 200 with `database: connected` throughout a five-sample window. Render's public surface
does not expose the exact running SHA. No authenticated Production account or Atlas read-only URI was available
for this release pass, so legacy gameplay and the presence of a real authored slider item were not guessed or
fabricated. Production DB writes, content writes, automatic migrations, and R2 writes remained zero.

**Football scale authoring Wave 1 — ✅ PRODUCT-APPROVED & VERIFIED LOCALLY (2026-10-02).** The reusable مين أقرب
scale authoring workflow, QA contract and validator are released in Git at `aaf0979`; this entry records the first
wave authored through them. The rule the wave is built on, in one sentence: **scale authoring is domain-first —
target-derived ranges are forbidden, deliberate headroom must rest on evidence independent of the item's own
answer, and a truthful-but-weak Slider question becomes a Content Hold rather than receiving an artificial range.**

**Football, the durable accounting:** **50** legacy Closest items reviewed · **46** Slider items Product-approved
across two batches · **4** Content Holds. Two Product audit rounds per batch were needed before approval; what they
caught is what now lives in the authoring Skill — a shared unit is not a shared domain, and three rationales had
quietly set their ceiling to their own `correctValue`.

**Local application.** The 46 approved records were applied to the **local developer catalog** through the canonical
Admin authoring path. A second application run required **0 writes**, and an exact database read-back verified all 46
authored slider payloads. The 4 held records remained unapplied. Prompts, `correctValue`, `acceptedTolerance`, Scope
and status were unchanged throughout. **This is local runtime state and is not reproduced by Git.**

⚠️ **Real gameplay evidence is a sample, not the batch.** Five distinct items were played in real local Matches,
chosen to span a large numeric career total, a small numeric title count, a calendar-year item, a low-cardinality
slider and an exact/near-midpoint case. **It is not proven that every planned representative category was covered,
and the other 41 approved items were not individually played.**

Remaining open: ⬜ the rest of the Closest catalog authoring, ⬜ Production Closest content migration,
⬜ Production slider gameplay verification. No Production content, board, World or R2 mutation occurred.

---

### 6.7 Closest content directions — 🟡 PRODUCT-APPROVED (2026-10-16), authoring assets updated, no runtime change

**Scope of this record.** A content/authoring decision only. It creates no ChallengeType, changes no gameplay,
scoring, slider contract or runtime behaviour, and touches no Production data. `closest` remains the single
shared runtime mechanic described in §6.6.

**The decision.** Closest supports **two legitimate content directions**, and **the World and its Scope decide
which direction is appropriate** for a given item.

| Direction | What the player does | Where it belongs |
| --- | --- | --- |
| **Knowledge-anchored** | The answer is a real quantity. A team that knows it wins; a team that reasons from ordinary familiarity lands close. | Knowledge Worlds, where consistent with that World and Scope |
| **Reasoning-derived** | The prompt supplies what is needed; the answer is reached by visualising, counting, comparing or approximating. | Any World, and the **only** direction `puzzles` permits |

**A factual numeric answer is not a defect, and is not a qualification either.** The governing test is whether a
team that does not know the exact answer still has an anchor — familiarity with the subject, or information
supplied in the prompt. A question offering neither is a lottery and is invalid in both directions. Each item
must additionally carry meaningful uncertainty, a stable and defensible answer, and a calibrated slider; the
nine-point rubric lives in `ai/.opencode/skills/challenge-types/closest/SKILL.md`.

**Puzzles is unchanged and remains reasoning-only.** `PUZZLES_WORLD_NO_TRIVIA` and
`PUZZLE_ITSELF_IS_THE_CHALLENGE` (§23.11) stay authoritative in **every** Puzzles Scope, including
`puzzles/numbers-estimation`. **No knowledge-trivia exception is created for any Puzzles Scope.** A
knowledge-anchored Closest item authored in Puzzles is good work in the wrong World.

**Knowledge Worlds do not inherit Puzzles restrictions** — and do not thereby accept ordinary trivia. Each
World's own anti-patterns continue to apply; `football`, for example, already rejects *generic stat counting*
and *volatile seasonal stats* in its World profile, and `football/world-cup` already excludes live rankings and
disputed unofficial records.

**No new World or Scope is required, and none was created.** The existing taxonomy already carries both
directions: eleven knowledge Worlds for the first, and `puzzles` plus any other World for the second. The six
forward Puzzles Scopes of §23.11 are unchanged.

**Why this record exists.** Two live Content Engine pilots (§30) authored Closest content into
`puzzles/numbers-estimation` and produced 13 candidates, none acceptable. The post-mortem found the mechanic's
authoring guidance had been narrowed to reasoning-only, which is correct for Puzzles and wrong for the mechanic.
This record separates the two so neither constrains the other.

**Authoring assets updated** (source only; no DB, no R2, no deployment): the shared Closest Skill now states both
directions and carries the quality rubric; `puzzles/numbers-estimation` exemplars state why that Scope takes one
direction. Generated candidates now declare an `answerBasis` of `reasoning` or `knowledge-anchored`, shown to the
human reviewer, who remains the final authority.

---

## 7. Selection and Turn Order

### 7.1 Challenge selection is system-determined (decided)

The 4-of-6 draft, rotation, and pick/ban logic is **cancelled and must not be built** (§0.2).

Two reasons, both decisive:

**UX weight.** Challenge selection adds a heavy step to setup for no gain.

**Uninformed choice.** A first-time player does not know what "Split Clue" is. Asking them to select or deselect mechanics they have never experienced is a choice without information — pure burden. (This constraint expires with experience, which is why the flexibility system in §15.2 is gated on it.)

Related principle worth preserving: **randomness that adds reads as a gift; randomness that removes reads as a punishment.** Any future variety mechanism must add or substitute, never silently delete something the player wanted.

### 7.2 What remains

**World selection:** players choose 3 Worlds at setup. This is now the only meaningful pre-match choice, which raises its stakes — the World-selection screen must clearly communicate each World's Signature mechanic, since that is the differentiator being chosen.

**Challenge order:** varied per match by the system (§3.5), not player-drafted.

**Turn order within a challenge:** applies only to turn-based Signature mechanics. RYO, Co-op, and Relational are **simultaneous by design** — precisely what makes them tamper-proof without a host (§10.4).

---

## 8. Scoring

| Source | Points |
|---|---|
| RYO — correct answer | +1 answering team |
| RYO — correct read | +1 reader's team |
| RYO — wrong answer, wrong read, or nothing chosen | 0; nothing is deducted |
| Co-op success | +1 per item |
| Relational match/consensus | +1 per item |
| Signature mechanic | Declared per mechanic in the scoring registry (§4.1) |

> 🟡 The RYO rows were approved 2026-12-22 and are **not implemented yet**; the code still uses the previous rule (§6.1).

**Perfect-clear bonus: +1 for clearing all 3 items of a challenge — but only for Co-op, Relational, and Signature challenges.** It does **not** apply to RYO, where both teams can score on every item and "perfect" is ambiguous.

**Negative totals:** clamp at 0 for display, but preserve the true signed delta in the event log — the post-match stat card needs real values.

**One scoring module only** (§0.3). Every mechanic registers its rule there; no mechanic computes points locally.

---

## 9. World Design Guardrail

Before shipping any World, it must pass:

> **If you saw a 10-second silent clip of this World's board, could you identify which World it is?**

If no, the World is not designed yet. This was the largest risk in the original architecture: a General Knowledge World has no distinguishing media the way Football or Anime do, so **its identity must come from format rather than content** — its Signature mechanic and RYO framing, not its subject matter.

---

## 10. Real-Time Session Architecture (web-first)

### 10.1 Platform shape

A **web application**, not a mobile app.

- **Shared screen** (laptop/TV browser) runs the main client and displays all public state.
- **Phones** are a private input/output channel, used only when information must be hidden from the room or the other team. Not a parallel game client.
- The two are **separate builds from one codebase** — shared state types, different views. Not one responsive layout. Their information-visibility rules are fundamentally different (§10.4), not just their screen sizes.

### 10.2 Persistent QR session — scan once per match

**Requirement: a player scans the QR exactly once, at setup, and their phone stays connected and correctly-scoped for the whole match. Re-scanning between challenges is unacceptable.**

1. **QR encodes a match join URL** — `https://<app>/join/<matchCode>` — not a per-challenge or per-round token. Static for the whole match.
2. **On scan**, the phone opens a persistent web client that immediately opens a WebSocket and holds it for the match duration.
3. **Server issues a device identity** bound to `{matchId, playerId, teamId}` plus a short-lived access token and a match-scoped refresh token.
4. **Persist both plus a stable `deviceId` in local storage.** This survives a refresh, an accidental back-navigation, or a browser restart without re-scanning.
5. **Token rotation happens silently over the existing socket.** The server pushes a fresh access token before expiry. The phone never re-authenticates visibly and never re-scans.
6. **The phone is a dumb terminal.** It renders whatever phase the server pushes. When a challenge needs no phone input, the server pushes an idle/spectator view. Views are pushed, never polled, never re-scanned.

### 10.3 Reconnection and mobile-browser realities

These are the failure modes that will actually break a session in the room:

- **Socket drops** (wifi blip, network switch): auto-reconnect with exponential backoff, re-authenticating from the stored `deviceId` + refresh token. Server restores the phone to the correct team, player, and phase — no visible interruption.
- **Phone screen sleeping:** request a Screen Wake Lock while a match is active; release on match end. Provide a visible reconnect affordance as fallback where unsupported.
- **iOS Safari suspends backgrounded tabs aggressively.** Listen for `visibilitychange` and force reconnect-and-resync on return to foreground. Assume the socket is stale after any backgrounding and re-fetch current phase rather than trusting local state.
- **Server is authoritative on resync.** On reconnect the phone discards local state and adopts the server's current phase. Never let a reconnecting phone replay a stale action into a resolved challenge.
- **Late joiners and dropouts:** a player joining after setup, or leaving mid-match, must not corrupt team composition. Define this before building Relational mechanics, which depend on a stable known roster (Who Among Us needs a list of who is actually present).

### 10.4 Server-authoritative visibility (no host, no leakage)

The server is the single source of truth for what each client may see. This one decision solves both "no interference between teams" and "no host judgment" at once.

```
ChallengeSession.state {
  phase: "collecting" | "resolved"
  visibleTo: { teamA: fieldList, teamB: fieldList }   // server decides, per phase
  timerEndsAt: timestamp
}
```

**No field is hidden by the UI.** A value a client should not see is never included in that client's payload. Hiding data with CSS or client-side conditionals while it still ships over the wire is not acceptable and is trivially defeated with dev tools.

---

## 11. Content Safety Policy — Relational Family

Mandatory for every Relational prompt in every World.

**Disallowed:** money or income, weight and body shape, religion, romantic relationships, intelligence, and anything that would cause an awkward silence in front of extended family.

**Allowed:** habits, reactions, preferences, harmless quirks — always framed inside the World's theme. The World is a natural fence against drift: "who would rage-quit first" stays inside Video Games and out of personal life.

---

## 12. Sharing / Growth Hook

Auto-generated vertical result card at match end: both teams' colors, final score, standout challenge, fastest correct answer, one share button. A one-day build targeting the discovery channel (TikTok, Snapchat, Stories) that every competitor in this category currently ignores. Relational challenges produce most of the shareable moments — which used to be a second argument for the §3.1 minimum-one-Relational constraint. That constraint is now **superseded** (§3.1) and no board carries a Relational slot, so the share card can no longer rely on Relational content being present.

---

## 13. Data Model

```
World {
  id, name
  signatureMechanicId          // TBD per World — see §4
  soundPack, timerProfile, toneProfile
  scopes: Scope[]
}

Scope {
  id, worldId, name
  excludedChallengeTypes: ChallengeTypeId[]
}

ChallengeType {
  id
  family: "signature" | "ryo" | "coop" | "relational"
  isExclusive: boolean
  itemStructure: "discrete_triple" | "continuous"   // see §3.2
  answerMode: "ryo" | "multiple_choice" | "closest" | "match" | "vote" | "split"
  presentation: { inputType, mediaType, timerSeconds, soundPack, revealStyle }
  displayNameByWorld: Record<WorldId, string>       // rename per World — see §5.3
  scoringRuleId                                     // resolved in the single scoring module
}

ContentItem {
  id, scopeId
  compatibleChallengeTypes: ChallengeTypeId[]
  correctOption? | acceptedTolerance? | acceptedAnswers? | splitPayload?
  isReusableAcrossSessions: boolean                 // true for relational — §6.4
}

Board {
  worldId
  slots: ChallengeType[4]        // 1 signature + 2 ryo + 1 flex — §3.1
}

MatchSnapshot {
  teams: Team[]
  worlds: World[3]
  boards: Board[3]
  presentationOrder: ChallengeTypeId[]   // varied per match — §3.5
  events: ScoreEvent[]                   // signed deltas, unclamped
  currentChallengeSession: ChallengeSession
  participants: Participant[]            // device-bound — §10.2
}
```

---

## 14. Future Technology & Tooling Notes

Working notes, not commitments.

**Real-time layer:** WebSocket-based (Socket.io, or managed via Ably/Pusher). Required for the sub-second simultaneous reveal in RYO and Relational — polling cannot deliver it. Session and timer state should live in a fast in-memory store (Redis) keyed by match ID, not the primary database, to avoid a DB round-trip per phone input.

**Session/auth:** short-lived signed access tokens plus match-scoped refresh tokens, rotated silently over the open socket (§10.2). Never encode player identity in the QR — it carries only a match code.

**Arabic text normalization utility:** one shared module (§0.3). Correctness-critical for `match` mode.

**Content authoring tool:** given the Scope × Challenge Type compatibility grid, a lightweight internal CMS will be needed to tag content with `compatibleChallengeTypes`, set `isReusableAcrossSessions`, manage `displayNameByWorld`, and convert legacy open-answer items to multiple-choice before RYO consumes them at scale. This becomes a bottleneck earlier than expected — plan for it before the second World ships.

**Screen Wake Lock API** on phone clients during an active match, with a visible reconnect fallback (§10.3).

**Analytics required from day one:**
- Average match duration, validated against the ~40–45 minute estimate (§3.4).
- RYO steal-rate and steal-success-rate, to detect whether the payoff matrix needs post-launch rebalancing.
- Per-World completion rate, to catch a World that isn't landing before more content is invested.
- Repeat-session fatigue signal, given the structural-repetition risk (§3.5).

---

## 15. Future Evolution Paths (evaluated, not scheduled)

### 15.1 Fully differentiated Worlds — not recommended

**The idea:** give each World four entirely unique challenges instead of one exclusive plus three shared.

**Why not.** The obvious cost is engineering: 4 Worlds × 4 mechanics = 16 bespoke mechanics, and every new World becomes a project rather than a sprint. But the deciding problem is the player, not the budget.

**A player plays 3 Worlds per match.** Under the shared model, they learn 4 mechanics in World 1, then only **one new mechanic** in each of Worlds 2 and 3 (the Signature) — 6 learning events total. Under full differentiation, that becomes **12 rule explanations in 40 minutes.** The player never exits comprehension mode and never reaches tactical play. That recreates the exhaustion this product exists to solve, in a new form.

**Sharing mechanics across Worlds is therefore a design feature, not a compromise** — it frees the learning budget to be spent on depth.

**The cheaper path to the same goal:** don't make Worlds share challenges *visibly*. Same mechanic code, but different name, different visual frame, different input type, different media per World (§5.3). Players experience presentation, not source code.

**The one case that justifies a bespoke mechanic:** when a shared mechanic genuinely *cannot* work in a World — e.g. an audio-based mechanic in a World with no audio content. That is a real mechanical need, not a differentiation goal.

### 15.2 Pre-match flexibility (challenge substitution) — recommended, gated

**The idea:** Worlds keep 3 shared + 1 exclusive, but before starting a match the player may swap one or two challenges for other available ones.

**Why this works despite §7.1.** The objection in §7.1 was to *uninformed* choice, not to choice itself. A first-time player cannot meaningfully pick mechanics they've never seen. A player five matches in absolutely can — they know what Split Clue is and whether their group enjoys it.

**Design conditions:**
- **Default stays system-determined.** Never the initial experience.
- **Gate on experience** — unlock after N matches, or place behind a "customize" affordance collapsed by default.
- **Frame as substitution, never removal.** "Swap this for that", not "deselect". Removal reads as punishment; substitution reads as control (§7.1).
- **The Signature mechanic is never swappable.** It is the reason the World was chosen.
- **The minimum-one-Relational constraint (§3.1) still binds** after any swap.

**Dependency:** this feature requires a library of alternates to swap into, so it cannot ship until more than 4 challenges per World are authored. It sequences naturally after content expansion.

**Why this outranks §15.1:** it is far cheaper (UI plus configuration versus 12+ new mechanics), and it *partially achieves* full differentiation anyway — once players can swap, Worlds become differentiated by the player's own configuration. It also doubles as a retention feature, giving returning players a new layer to explore around session five, which is exactly when a party game normally goes stale.

---

## 16. Signature & Shared Mechanic Assignment *(authoritative)*

This section supersedes the "deliberately unspecified" framing of §4. The requirements in §4.1 and the launch
gate in §4.2 still govern every entry here.

### 16.1 Shared Core — product decision changed

**Previous Shared Core:** RYO + One Clue + Closest. This is what the entire content catalog was authored
against, and it is `SUPERSEDED` as a *forward* plan.

**New Shared Core — ✅ DECISION APPROVED · mechanic layer operational · content and boards outstanding:**

1. **Read Your Opponent / اقرأ خصمك** — unchanged
2. **Closest / مين أقرب** — unchanged
3. **Bomb / القنبلة** — **replaces One Clue**

**Two clearly separate things — do not conflate them.**

**✅ ALREADY IMPLEMENTED — Bomb gameplay.** Bomb is a working mechanic in the runtime today, and its established
identity is preserved as-is. It is *not* being redesigned:

- One **continuous session clock** (~30s), not a per-item timer. Bomb declares
  `deadline: { source: 'session-clock', commandType: 'expire-team' }` — the deadline *is* the active team's
  clock, which is why Bomb is the one mechanic whose deadline is derived from session rather than runtime state.
- The current team/player receives a question; a **correct answer passes the turn/pressure to the opponent**.
- **The timer does not reset on a correct answer.** `TeamClock` accumulates `consumedMs` and reports
  `allocatedMs - consumedMs - liveElapsed`, so the bomb stays under continuous time pressure.
- **Skip** uses the existing Bomb rules (`skip` command), and `adjust-active-team-time` supports time
  adjustment. A drained clock resolves through `expire-team`.
- Text and **voice** interaction already exist in the player-facing implementation.
- Lifecycle correctness is covered: a Bomb skip ends the *challenge*, never the whole live session, and the
  Bomb clock path is exercised by the real-Mongo `bomb-board-lifecycle` suite.

**✅ IMPLEMENTED & VERIFIED — Bomb as a canonical shared mechanic (2026-08-19).** The statement that used to
sit here — that no ChallengeType, no content contract and no catalog integration existed — is superseded, and
one part of it was wrong when written: the **content contract already existed** in `bomb-content.policy.ts`.
What was genuinely missing was that it was never wired into Admin authoring, so malformed Bomb content saved
cleanly and only failed at launch. That gap is closed.

Status is split four ways. **Do not collapse it.**

| Concern | Status |
|---|---|
| Shared Core product decision | ✅ **APPROVED** |
| RYO · Closest mechanics | ✅ **IMPLEMENTED & VERIFIED** |
| Bomb gameplay | ✅ **IMPLEMENTED & VERIFIED** |
| Bomb ChallengeType · Admin · catalog integration | ✅ **IMPLEMENTED & VERIFIED** *(local/dev)* |
| Shared Core architecture, mechanic level | ✅ **OPERATIONAL** |
| Production Bomb content | 🚧 **PARTIAL** — ✅ Anime (60 items) and Football (45 items) authored with media, local/dev; ⚠️ every other World outstanding (§C.1) |
| Cross-World Bomb content coverage | ⬜ **NOT YET AUTHORED** |
| Cross-World board migration | 🚧 **NOT COMPLETE** — pending content readiness |
| One Clue → Movies Signature | ⚠️ **STILL OUTSTANDING** |
| Git state | ⬜ **NOT COMMITTED / NOT PUSHED** |
| Deployment | ⬜ **NOT DEPLOYED** |

#### Canonical Bomb ChallengeType

| Field | Value |
|---|---|
| slug / runtime key | `bomb` |
| display name | القنبلة |
| family | `COOP` |
| itemStructure | `continuous` |
| answerMode | `match` |
| scoringRuleId | `challenge.win` |
| inputType | `phone-text` |
| timerSeconds | `null` |

**On `COOP`.** That is the current ChallengeType *family enum* value, and the family axis is the **answer
system** — not shared-versus-exclusive. `COOP` is the family of automatically resolved team mechanics, which
already holds مين أقرب. It does **not** mean Bomb is World-exclusive: Bomb is Shared Core and is meant to sit on
many boards. `SIGNATURE` was the previous value and was wrong for exactly that reason — it claims an exclusivity
Bomb must not have. **No new `shared` family enum exists and none should be invented.**

`timerSeconds: null` is deliberate: Bomb has no per-item timer, because its clock is the session's team clock.

#### Bomb content contract

Bomb uses **generic ContentItem fields only. There is no `bombPayload`.** One valid Bomb item requires:

- `status` ready for play
- **exactly one image** in `media.assets`
- an **Arabic prompt**
- `answerPayload.mode = match`
- **1–10** accepted answers, each **≤120 characters**
- no duplicate accepted answers after canonical answer normalization

**Run level, not item level:** a Bomb challenge selects an ordered set of **10–15 distinct playable items**. Do
not confuse the two — one item can never satisfy the run rule, and applying it per item would make Bomb
unauthorable.

Authoring and launch now share **one** item reader, so an item Admin accepts cannot later fail a launch on its
own shape. Verified live: a missing image, a blank Arabic prompt, no accepted answers, and duplicate answers
each return `400` with the matching `BOMB_ITEM_*` code.

#### Continuous clock — unchanged canonical identity

Bomb is **not** a per-question-timer mechanic and must not be rewritten as one.

- One continuous team/session clock; `deadline: { source: 'session-clock', commandType: 'expire-team' }`.
- A correct answer **passes the pressure and the turn** to the opponent.
- **The clock does not reset on a correct answer** — consumed time keeps accumulating.
- Skip follows the existing Bomb rules; a drained clock resolves through `expire-team`.

A direct regression assertion for the non-resetting clock was added on 2026-08-19. Nothing had pinned it before:
the existing test proved the item advanced and the team switched, but not that the clock survived the hand-over.

#### Admin and catalog integration

Bomb's visibility comes from the backend catalog — **no frontend mechanic slug whitelist was introduced.** The
ChallengeType is provisioned and `active`, the Admin ChallengeType list exposes القنبلة, ordinary World-slot
assignment can select it, ordinary ContentItem authoring can select it, its authoring validation is active,
`MatchStageRouter` renders it, and the challenge-identity icon registry covers it.

#### Shared-mechanic semantics

One Bomb plugin, one Bomb ChallengeType, one authoring contract — and **each World/Scope owns its own Bomb
questions**. It does *not* mean a global question pool, cloned Bomb code per World, or any cross-World content
leakage. Verified: the same Bomb ChallengeType bound to two Worlds while their content counts stayed separate.

#### Local runtime state — local/dev only, not repository or deployment state

⚠️ Everything here is developer-machine runtime data. None of it is a commit and none of it is deployed.

- Bomb ChallengeType `6a86276c215dc4d4bed0cfe0`, `active`, exactly one record.
- **10** content items stamped `metadata.source = local-dev-bomb-smoke-fixture`. **Not production content.**
  > `SUPERSEDED (2026-08-21)` — historical. Those fixtures are gone. Bomb now has **105 authored production
  > items with media in the local/dev runtime**: Anime 60 (15 original Scopes + 45 expansion) and Football 45
  > (expansion, semantically aligned and product-reviewed). Bomb content for Video Games, Puzzles and the draft
  > Worlds is still outstanding — see §C.1 for the pending media waves.
- Anime board: RYO · الكومبو · مين أقرب · **القنبلة**, with `boardReady: true`. Bomb occupies the slot that was
  already empty.

**This does not mean the Worlds have been migrated.** The Anime binding proves the complete local World-slot
path end to end; every other World still needs production content readiness and board reconciliation.

**The existing One Clue catalog is not deleted or wasted.** One Clue's *ownership* changes from shared to the
Movies Signature (§16.2); the content does not disappear, and any migration plan must preserve it.
⚠️ The count has moved: 549 ready items at the 2026-08-18 baseline, **288** in the local runtime on 2026-08-21,
unexplained — §19 item 19. Preserving the catalog means first establishing which figure is right.

#### Sequential-launch lifecycle defect — ✅ FIXED & VERIFIED (2026-09-30)

**Symptom.** A Match could play القنبلة first, but selecting it *after* another challenge failed at launch with
«ما ضبط. تأكد من الحالة وجرّب مرة ثانية.»

**Root cause.** Bomb is the only mechanic that calls `allocateChallengeTeamClocks`, which correctly refuses to
reallocate over an open turn. Turn-driving challenges — القنبلة, أفضل 5 and legacy Top 10 — set
`session.activeTeamId`, and **nothing released it on board return**: no plugin emits `stop-active-turn` and no
completion path called `endTurn`. The next Bomb therefore met an open turn and was refused with
`ACTIVE_CLOCK_CANNOT_BE_REALLOCATED`, a code the frontend never mapped, so a real lifecycle defect presented as
an anonymous "try again".

**Fix.** Board return is now the canonical release point. `LiveGameSession.releaseChallengeTurn` (idempotent,
delegating to the existing `endTurn`) is called from the two routes back to a selectable board — the result
screen's continue and an aborted challenge — through one shared owner, `session-turn-release.ts`. **Bomb's
allocation guard is unchanged**; normal sequential play now reaches it with neutral state. The Bomb launch codes
and `ACTIVE_CLOCK_CANNOT_BE_REALLOCATED` are now mapped in the Match error architecture.

**Scope correction.** The original report was "play anything, then Bomb". Verified on the real local stack, both
before and after the fix: مين أقرب and اقرأ خصمك never set `activeTeamId` and never broke Bomb. **Only
turn-driving mechanics triggered it.**

| Preceding challenge | Pre-fix build | Post-fix build |
|---|---|---|
| none (Bomb first) | `201` | `201` |
| أفضل 5 | **`400` `ACTIVE_CLOCK_CANNOT_BE_REALLOCATED`** | `201`, clocks 30000/30000 |
| مين أقرب | `201` | `201` |
| اقرأ خصمك | `201` | `201` |

Covered by `bomb-board-lifecycle` (sequential launch and abort→board→Bomb, both proven to fail without the fix)
and by domain tests pinning **both** invariants: allocation refused during an active turn, allowed once released.

✅ **Stale Closest fixtures — debt closed (2026-10-01).** The مين أقرب authoring guard released in `06a3c55`
refuses new `CLOSEST` items carrying no `closestSlider`. That is correct, and it left integration fixtures
seeding pre-guard content failing at setup. **11 suites** were updated to the current explicit-slider contract —
a deterministic, test-only `numeric-range` filler — and now pass: challenge-abort, combo, ekshifni, first-note,
la-tahriqha, laqatha, marhala, odd-piece, unified-match-api, world-activation-content, world-slot-removal
(`bomb-board-lifecycle` was repaired with the Bomb release). `unified-match-preflight` was **not** touched: its
`CLOSEST` entry is unused data, so it never hit the guard.

**The product guard is unchanged** — no production source was modified, `legacy` was not reintroduced for new
content, and `world-content` still proves all three rules: a new item without a slider is refused, one with a
valid `numeric-range` is accepted, and pre-existing legacy content stays playable. The integration tier went
from **15 failing suites / 122 tests** to **3 / 4**, with zero `CLOSEST_SLIDER_MODE_REQUIRED` remaining; the
survivors (`music`, `manual-question-architecture`, and an order-flaky `unified-match-api` session-revision
race) are unrelated pre-existing failures.

### 16.2 Signature matrix

| World | Signature mechanic | Mechanic implemented? | World rollout | Status |
|---|---|---|---|---|
| **Football / كرة القدم** | Top 5 / أفضل 5 | ✅ `top-5` plugin, launcher, ChallengeType | ✅ **football-exclusive in the local/dev runtime** — `slot_1` on the Football board, no other board binds it, all 40 items in Football; 7 active Scopes after the expansion; ⬜ not deployed | ✅ mechanic / ✅ local rollout (§C.1) |
| **Puzzles / عالم الالغاز** | Distributed Information / ركّبها | ✅ `distributed-information` plugin, launcher, ChallengeType, 213 items | 🚧 exclusivity and board rollout not finalized | ✅ mechanic / 🚧 rollout — ⚠️ **superseded as forward direction (§23.11); retained until a replacement is built** |
| **Puzzles / عالم الالغاز — forward** | **Moving XO** *(working label; Arabic name TBD)* | ✅ backend plugin, launcher, board domain, on-demand supplier and lifecycle; ✅ shared-screen and phone frontend; ✅ provisioned and played end to end in the **local/dev** runtime (17/17 gameplay, 5/5 exposure, 2026-10-09) | 🚧 **local/dev only** — ChallengeType active and bound to Puzzles `slot_1` with 21 **temporary smoke** items; ⬜ no six-Scope reconciliation, no real content promotion, ⬜ not deployed | ✅ source milestones + ✅ provisioned LOCAL runtime gameplay / 🚧 overall in progress (§23.11) |
| **Movies / الأفلام** | One Clue / بدليل واحد | ✅ mechanic exists (`one-clue`) | ⬜ not re-owned as the Movies Signature; Movies-specific form undefined | 🟡 design approved |
| **Music / الأغاني** | من أول نغمة | ⬜ | ⬜ | 🟡 design approved |
| **World / عالم الدول** | رسالة من المسافر *(replaces على الخريطة, §16.12)* | ⬜ | ⬜ | 🟡 design approved |
| **Series / المسلسلات** | وش صار بعدها؟ | ⬜ | ⬜ | 🟡 design approved |
| **Video Games / فيديو قيمز** | المرحلة | ✅ `marhala` plugin, launcher, on-demand supplier, content policy, ChallengeType | ✅ `slot_4` bound to `marhala` in the **local/dev** runtime; ⚠️ content is 19 dev fixtures, not authored | ✅ mechanic / ✅ local rollout / ⚠️ content / ⬜ not deployed (§17) |
| **Anime / الأنمي** | الكومبو | ✅ `combo` plugin, launcher, content policy, ChallengeType | ✅ `slot_2` bound to `combo` and ✅ **84 authored الكومبو items across all 7 Anime Scopes** in the **local/dev** runtime; ⬜ not deployed | ✅ mechanic / ✅ local rollout / ✅ local content (§16.4) |
| **Celebrities / المشاهير** | اكشفني | ✅ `ekshifni` plugin, launcher, content policy, ChallengeType, Admin authoring | ✅ **source deployed** (`9083eb1`) and **Production shell provisioned**: `celebrities` draft World, board = `ekshifni` + RYO + Closest + Bomb, `ekshifni` bound to Celebrities and nowhere else; ⛔ 0 Scopes, 0 content, no media; ⬜ World not activated, ⬜ Production gameplay not run | ✅ mechanic / ✅ product review / ✅ source deployed / ✅ Production shell / 🚧 blocked on content taxonomy (§16.9) |
| **Saudi Arabia / السعودية** | *undecided* | — | — | ⬜ |
| **Cars / السيارات** | *undecided* | — | — | ⬜ |
| **Sports / الرياضة** | *undecided* | — | — | ⬜ |

**Do not invent Signature mechanics for the three undecided Worlds.** They are blocked on product design, and
by §4.2 none of them can ship without one.

> ⚠️ **بدليل واحد (`one-clue`) — design not approved; owner hold (2026-12-17).** Nobody changes, redesigns or
> moves it (to the challenge lobby or anywhere else) until the owner decides. It keeps the old preflight and its
> sentence card, with no pictures. Code marker: `PAUSED_CHALLENGE_KEYS` in
> `frontend/src/features/live-game-session/match/lobby-challenges.ts`. No behaviour, availability or data change.

### 16.10 لا تحرقها — Food Signature product design *(approved 2026-09-16; reconciled)*

This section was lost during a later roadmap synchronization and is restored from the previously authoritative
approved record plus the current Product approval. It remains a product decision, not an implementation claim.

**Status: ✅ IMPLEMENTED & VERIFIED LOCALLY · ✅ PRODUCT REVIEW PASSED** *(local only — see the ledger below)*

Food's exclusive Signature is **لا تحرقها** with canonical runtime key `la-tahriqha`. A Challenge contains exactly
three simultaneous dishes. Each dish has exactly eight ingredient cards: five explicit canonical correct
ingredients and three plausible distractors. Each team selects three to five cards; one wrong card burns the dish.

The baseline dish window is 30 seconds and remains configurable. Fair-Start activation arms the authoritative
deadline. At expiry, three to five selected cards auto-lock as-is and score normally; fewer than three scores zero.
Captain control is a per-dish action assignment, not a permanent Team Captain: `team-action-assignment` assigns one
eligible player per team in server-authoritative round-robin order across the three dishes, preserving assignment and
selection through reconnect/reassignment without restarting the timer.

Dish scoring is 3 for three correct, 4 for four correct, 7 for an exact five-correct Perfect Dish, and zero with a
Burn. Internal totals determine the three-dish Signature winner; ties are allowed and converge once through the
canonical `challenge-win` path. Dish reveal is mandatory and exposes truth only after resolution. Dish images are
optional and use canonical media architecture. No Food World, production content, or deployment is implied here.

**What was built.** The mechanic runs on the canonical live-session architecture with no parallel system of its own:
a registered `GameplayModePlugin` (`la-tahriqha`), a registered `ChallengeLauncher`, a `ChallengeType` with its own
`ChallengeAnswerMode.LA_TAHRIQHA` and content pattern, persisted flat runtime state, CAS-guarded commands, the
canonical `team-action-assignment` subsystem for قائد الطبق, Fair-Start with a recurring per-dish checkpoint, the
canonical deadline scheduler, actor-scoped projections, the Universal Reveal components, and a one-time Match
convergence. Authoring runs the same `validateLaTahriqhaPayload` predicate the launcher runs, so a dish the Admin
accepts cannot be refused by the room.

**Two defects the local QA found and fixed, both invisible to the unit tier.** The dish-expiry command was declared
`internal`, which the deadline scheduler — it runs under the session controller's identity — can never satisfy, so
an unattended dish would have hung; it is now `controller`, and the reducer still proves the persisted deadline
elapsed. And the captain rotation was built from whoever was connected at the instant of launch, so a phone still
opening its socket was left out of the order permanently: a real four-phone Chromium run persisted one side's
rotation with a single name in it. The rotation is now the team's whole roster, with connectivity deciding only who
may act right now. Both are covered by real-Mongo regression tests.

> **Reconciled 2026-11-15 (§16.11).** That roster fix was made only in لا تحرقها's own start path; the shared
> `buildTeamRotations` still used connected-at-launch players, so Top 5, مين أقرب, One Clue and اقرأ خصمك kept
> the defect. The rule now lives in the shared builder for every mechanic, and لا تحرقها's local workaround is
> removed. A lobby captain, when set, captains every dish while connected. *(Local only — not deployed.)*

**Local verification ledger.** Backend 197 suites / 2029 tests; frontend 134 files / 1470 tests; six real-Mongo
lifecycle scenarios including the production deadline scheduler committing an unattended dish; a real Chromium
product review driving one shared screen and four phones through all three dishes. Two product defects were fixed
during that review: the phone's commit button fell below the fold at 360×640, and the reveal overflowed a 1440×900
shared screen so the second team's burn or perfect dish was unreadable.

The repository's integration suite is order-flaky under `--runInBand`: across full runs the failing set moves
(`combo`, `marhala`, `rakkibha`, `ryo-deadline`, `world-content` and `world-activation-content` have each failed in
one run and passed in another, several with a 404 on `/auth/login` in `beforeAll`). `la-tahriqha` passes in
isolation every time and passed the majority of full runs, and no failure trace anywhere contains a Food frame. The
only failures stable across every run are `music` (ffmpeg environment dependency) and `manual-question-architecture`
(AI-disabled flag semantics) — both pre-existing and unrelated.

⚠️ **Known debt found during this work — not addressed here.** `ekshifni`, `first-note`, `laqatha` and `odd-piece`
each declare a `runtime-state` deadline whose expiry command carries `authorization: 'internal'`, while
`GameplayAuthorization.can` returns `false` for `internal` for every actor and `GameplayDeadlineScheduler` dispatches
under the session controller's identity. Potential unreachable scheduler expiry authorization; requires dedicated
audit. Source-confirmed only — not reproduced against those mechanics at runtime, and deliberately unchanged in this
milestone. لا تحرقها itself declares `controller` and is covered by a regression test.

**Release state.** This is a **source release**, not a Food World rollout.

- ✅ Implemented and verified locally
- ✅ Product Review passed
- ✅ Committed — `74d8b4b` *feat(food): add la-tahriqha signature mechanic*, 37 files
- ✅ Pushed — `e0e805b..74d8b4b` fast-forward to `origin/main`, no force
- ✅ Frontend source deployed and verified — the deployed Vercel bundle carries the mechanic's own
  markers (`la-tahriqha-panel`, `select-la-tahriqha-ingredient`, `lock-la-tahriqha-dish`, «قائد الطبق»,
  «احترقت», «طبق مثالي»), which is stronger evidence than a build badge
- ✅ Backend healthy after Render `autoDeploy` on `main` — `/health` returned `200 {status: ok,
  database: connected}` on every probe across the deployment window, with no 5xx
- ⚠️ Backend exact running SHA unavailable — the service exposes no version endpoint, and reading the
  admin metadata route would have meant authenticating against Production. No SHA equivalence is claimed.
- ⬜ Production Food World not provisioned — the public `/worlds` catalog lists ten Worlds and no Food
  World, which is the intended state
- ⬜ Production Food content not promoted
- ⬜ Production Food gameplay not verified — and it cannot be without provisioning a World, which this
  milestone deliberately does not do

Nothing in this release provisions Food at runtime. The `PRODUCTION_MECHANICS` entry is a definition
read by the Admin catalog and by the manual `provision:production-mechanics` CLI; no boot path writes it.

### 16.11 Global lobby captain & team action assignment *(approved 2026-11-15; Combo and Bomb rules finalised 2026-11-16)*

**Status:** ✅ **Design approved for every eligible mechanic** · ✅ **IMPLEMENTED & VERIFIED LOCALLY** (2026-11-16 —
source, automated and visual gates passed; see *Verification*) · ✅ merged (PR #57, `98ee362`) · ✅ **deployed to Production 2026-11-16** · ⚠️ **physical-device QA pending**.

**The approved rule.** A team may have one **lobby captain**, chosen by the host in the waiting room and locked
when the Match starts. With a captain, the captain takes the team's eligible single-submitter actions while
connected. With no captain («بدون قائد = تناوب تلقائي»), those actions rotate fairly over the team's **whole
roster**, each team independently. A disconnected holder is replaced through the shared assignment subsystem;
reconnecting never takes back an action already handed on; a stale or unassigned command is refused; every
decision is the server's. Multi-actor, simultaneous and open-race mechanics keep their own shapes.

**Architecture — no new engine.** The existing `team-action-assignment` subsystem and its presence-driven
reassignment. The shared rotation is now the **full roster** (the §16.10 fix, previously local to لا تحرقها),
with an optional captain who takes priority without consuming the rotation and who survives every persisted
save (a parser that dropped it was found and fixed). An action that opens while its whole team is away is held
for an absent player and handed to the first teammate back. The captain is `captainParticipantId` on the team,
set by the host through `PATCH /live-game-sessions/:id/teams/:teamId/captain`, refused once the Match has started
and cleared if the captain changes team or is removed. Bomb's setup adds one optional, additive plugin hook,
`presentationActivationHeld`, so a mechanic can hold its one-time Fair-Start activation until a setup is complete.

| Mechanic | Who acts | Status |
|---|---|---|
| Top 5 · مين أقرب · One Clue | One holder per team action | ✅ Implemented & verified locally |
| اقرأ خصمك | Answerer + decider, both teams at once | ✅ Implemented & verified locally — simultaneity and privacy unchanged |
| لا تحرقها | قائد الطبق per dish | ✅ Implemented & verified locally — moved onto the shared fix |
| المرحلة | One holder per team turn: chooses the band and answers | ✅ Implemented & verified locally — deadline, movement, scoring, bands unchanged |
| Moving XO | One holder per team turn: answers and places the earned mark | ✅ Implemented & verified locally — **supersedes §23.11's open-team rule** |
| الكومبو | One holder per question: answers **and** owns تثبيت / كمل; كسر الكومبو open to any connected opponent | ✅ Implemented & verified locally — see below |
| القنبلة | Captain chooses each team's **initial** holder; host presses Start; existing ownership after | ✅ Implemented & verified locally — see below |
| اكشفني · من أول نغمة · القطها · القطعة الدخيلة | Open team races | Excluded by design — one holder would defeat the race |
| ركّبها | Needs two or three players at once | Excluded by design — multi-actor |

**الكومبو (approved 2026-11-16).** The question holder — the captain while connected, otherwise the full roster in
turn, **once per question** — answers, and the same player owns the following تثبيت / كمل decision. The rotation
does **not** move between answering and deciding; it moves only when the next question opens (Continue, the
forced question after a break reveal, or the next Run). A holder who disconnects during the decision is replaced
without changing the decision's rules. كسر الكومبو stays available to **any** eligible connected player of the
opposing team — not restricted to its captain — with its one-charge policy, atomic acceptance, secrecy and timing
unchanged. Stages, scoring, forced continuation, automatic Q4 banking and deadlines are unchanged.

**القنبلة (approved; corrected 2026-11-16).** Before play, each team's lobby captain chooses its **initial** bomb
holder (themselves included); a team with no captain gets one from the full-roster rotation. Both teams having a
holder makes the setup **READY — it does not start anything**. The shared screen shows both teams' holders and
readiness, and its **Start Challenge** button is enabled only when both are ready. The **host** starts; the server
refuses a premature or second start, and activation still waits for the existing Fair-Start requirements, so no
picture shows and no clock runs before then (the screen-wait timeout counts from Start). A captain may change the
choice until Start; a captain offline during setup is stood in for by the first connected teammate, without
changing the lobby captain. The selection is the team's **initial holder only**: the bomb's first arrival at each
team goes to that holder (if connected); every later handoff follows Bomb's existing ownership rules — never
forced back to the selected player, and no rotation on any handoff. Continuous clocks, no refund, the skip penalty,
reconnect ownership, idempotency and scoring are unchanged. If every eligible player of a captain's team is offline
during setup, the setup simply waits: nobody may choose for that team, the host cannot start or override it, no
clock runs, and the first teammate back may choose (the existing abort/cancel still works). Covered by unit and
real-Mongo tests.

> *Superseded within this section:* the 2026-11-15 implementation started Bomb automatically on the last holder
> choice and returned every handoff to the chosen holder. Both were corrected on 2026-11-16 as above.

**Games started before this rollout** carry no assignment state and keep their previous team-wide rules (Marhala,
Moving XO, Combo) or start as before (Bomb); this is covered by tests.

**Verification (local, 2026-11-16) — all required gates passed.**
- ✅ Backend: 294 suites / **4072** tests; typecheck, lint and build clean.
- ✅ Real-Mongo, two players a side: a focused run of the nine affected suites (Bomb, Combo, Moving XO, المرحلة,
  La Tahriqha, Top 5, اقرأ خصمك, مين أقرب, presence — 192 tests) passed except one Combo case, fixed below; the
  Combo suite then passed in full (38 tests). Covered: captain and rotation modes,
  lock at start, disconnect/reconnect, all-offline recovery, assignment persistence, first and recurring turns,
  stale-command refusal, one authoritative answer/placement/decision, unchanged deadlines and scores, Combo's
  secret break, Bomb from setup through explicit start to later handoffs.
- ⚠️ The Combo run found a real defect the unit tier missed — تثبيت / كمل rejected the holder's assignment proof
  as an unexpected payload, which would have refused every real decision. Fixed and pinned.
- ✅ After the dependency restore (below), the nine focused real-Mongo suites passed again in full: 192 / 192.
- ✅ Full real-Mongo run (taken before the Combo payload fix, which the focused re-runs then covered): 45 suites
  pass; the only failure is `player-catalog` (9 tests, debt #37). **The full integration suite is therefore not
  green** while debt #37 stands.
- ✅ **Frontend:** 185 files / **2140** tests; typecheck, lint and the production build clean. The intermittent
  `ryo-explainer` test passed in the full run and in three solo runs (52/52 each).
- ✅ **Dependency restore.** Another workspace's `pnpm install` had rewritten the shared `frontend/node_modules`
  into a pnpm layout in which `tailwindcss` no longer resolved. Restored with `npm ci` against the root
  `package-lock.json` (npm workspaces); every manifest and the lockfile were hash-checked unchanged.
- ✅ **Visual pass:** 36 screenshots — lobby captain (360/390 phone, 720p, 1080p), Bomb holder choice, READY and
  enabled Start Challenge (720p/1080p screen; captain, teammate and ready phones), Combo answer, Cash Out /
  Continue, teammate coaching and the opponent's break (360/390), Combo stage (720p/1080p), المرحلة and Moving XO
  holder and teammate phones (360/390). RTL throughout; no horizontal overflow in any captain surface. The pass
  produced four fixes: a larger, centred room-screen Bomb layout; an explicit «جاهز / ما بعد اختار» label;
  gender-neutral coaching copy; and the lobby's captain mark moved under the name (it had squeezed the captain's
  own name away at 360 px and at 720p).
- ⚠️ Found, not caused by this work: with the join QR shown, the lobby is ~20–50 px too wide on 360/390 phones —
  the pre-existing join-code row (seven 44 px tiles) sets the column width. Debt #39.
- ✅ **Release-only evidence (2026-11-16).** A tree of `HEAD` plus exactly this release's files — the concurrent
  World Readiness, Odd Piece and authoring work left out, and the concurrent `secondaryPolygon` hunk filtered from
  `odd-piece-gameplay-panel.tsx` — typechecks clean and passes backend 291 suites / 4050 tests, frontend 186 files /
  2157 tests, and the **full real-Mongo integration suite: 45 suites, 658 tests, 0 failures** (one suite skipped as
  always). `player-catalog` passes there, which places its 9 working-tree failures with the concurrent World
  Readiness changes (debt #37), not with this release.
- ⚠️ **Physical-device QA is still outstanding** (real phones and a real room screen).

### 16.12 رسالة من المسافر — عالم الدول Signature product design *(approved 2026-12-22)*

🟡 **DESIGN APPROVED — NOT IMPLEMENTED.** Full design:
`docs/superpowers/specs/2026-12-22-travel-call-design.md`. Challenge key: `travel-call`.

- **World name:** «عالم الدول» (was «العالم»; the runtime draft World still carries the old name).
- **Eight Scopes, each country in exactly one:** الدول العربية · غرب أوروبا · شرق أوروبا · شرق آسيا · وسط وجنوب آسيا ·
  أفريقيا · أمريكا الشمالية · أمريكا الجنوبية. They replace the four authored ones (`countries-flags`,
  `cities-landmarks`, `geography`, `peoples-cultures`), whose files are not yet changed.
- **Play:** three random places; the same place for both teams at the same time; 45 seconds. The traveller writes at
  most five messages of 60 characters; the team moves one pin and locks it. Points 3/2/1/0 by distance.
- **The server judges.** A message with a forbidden word is blocked and costs the team one point of that round. No
  player or host judges anything.
- **One player in a team:** an Akwaan character sends the same three messages to both teams; an earlier lock pays more.
- **Colour:** messages look the same for both teams; coral red is only for an error.
- **Maps:** eight prepared maps, one per Scope, and a sourced places list the engine draws from. The model never
  supplies a position. Borders follow the Saudi authority (GEOSA): Palestine whole.
- **Content rule for every World (owner, 2026-12-22):** no question mentions Israel.
- **Open:** opening with five Scopes first and adding شرق أوروبا، أفريقيا، أمريكا الجنوبية later (proposed, not
  decided); whether GEOSA's map-drawing licence covers a game.

### 16.3 Approved Signature concepts — one line each

- **من أول نغمة** (Music) — recognise the song or artist from a very short audio segment. Future direction:
  revealing more audio is possible at a cost / reduced reward. Depends on the audio enrichment pipeline (checklist H).
- **رسالة من المسافر** (عالم الدول) — one player per team sees a photo of a place and texts clues without the
  forbidden words; their team pins it on a map without names. Replaces **على الخريطة**. Full design in §16.12. No
  map interaction primitive exists in the codebase today.
- **وش صار بعدها؟** (Series) — exploits the sequential nature of series events/scenes: identify, order, or
  predict what happens next.
- **المرحلة** (Video Games) — board race whose central decision is *which risk band to elect from this tile*;
  full spec **and implementation record** in §17.
- **الكومبو** (Anime) — push-your-luck knowledge run built around the team's **cash out or continue** decision, with direct opponent pressure through **كسر الكومبو**; full approved design in §16.4.
- **Moving XO** (Puzzles — working label, Arabic name TBD) — a 3×3 Tic-Tac-Toe the teams play *through*
  puzzles: one correct answer earns exactly one board move, each team holds at most three live marks in FIFO
  order, and the expiring oldest mark may be refreshed in place instead of moved. After 12 successful moves
  with no winner the board enters **الحسم** and marks stop expiring; a board that fills in الحسم with no
  three-in-a-row is a **draw**. ✅ backend Phase 1–4 and frontend milestone implemented and verified locally
  2026-10-07; runtime rollout remains pending; full contract in §23.11.
- **اكشفني** (Celebrities) — a celebrity photograph under six numbered masks; a team buys information by lifting a mask and pays for it in points, while answering stays an open race; full record in §16.9.


### 16.4 الكومبو — Anime Signature design spec and implementation

**Status is deliberately split four ways. Do not collapse it into one marker.**

| Concern | Status |
|---|---|
| Product design | ✅ **APPROVED** |
| Mechanic implementation | ✅ **IMPLEMENTED & VERIFIED** *(local/dev code and runtime)* |
| World rollout | 🚧 **LOCAL/DEV ROLLOUT VERIFIED** — see *Local runtime state* below |
| Production content | ✅ **AUTHORED — local/dev only** — 84 items across all 7 Anime Scopes, 12 per Scope, 3 per stage |
| Git state | ⬜ **NOT COMMITTED / NOT PUSHED** |
| Deployment | ⬜ **NOT DEPLOYED** |

The rules below are no longer proposals: they are the behaviour the runtime enforces, and this section is their
canonical statement. Anything downstream that contradicts them is stale.

> **Captain policy — approved 2026-11-16 (§16.11); implemented & verified locally, not deployed.** *Supersedes* "any
> connected player on the playing team" for answering and for تثبيت / كمل: one holder per question (lobby
> captain, or the full roster in turn) answers and owns the decision that follows; the rotation moves only when
> the next question opens. كسر الكومبو is unchanged — any connected opponent may arm it. Everything else here
> stands.

#### Core loop

The mechanic is built around **Knowledge + Push-your-luck + Team discussion + Opponent pressure**. It must not
collapse into ordinary trivia with a cosmetic multiplier; the recurring **"نوقف أو نكمل؟"** decision is the
heart of the experience.

One challenge is **two Runs**: Team A's Run, then Team B's Run, then challenge completion. Each team plays
**one Run** of at most **4 questions**.

Implemented rules:

- Every question gets a **fresh 30-second timer** — the clock is not a difficulty lever.
- A **correct answer** adds **+1** to the Run's **unbanked** balance.
- A **wrong answer** is an immediate **Combo Break**. A **timeout** is treated identically.
- A Combo Break loses **the entire unbanked balance** of that Run.
- After a correct answer on **Q1–Q3** the team must decide:
  - **Cash Out / ثبت** — bank the Run balance and end the Run.
  - **Continue / كمل** — play on with the whole unbanked balance at risk.
- A correct **Q4 banks the Run automatically**. There is **no Continue decision after Q4** — offering one would
  be a decision with a single legal answer.

Banked Combo points are the mechanic's own margin. They are reported as provenance for the Match point and are
**never added to the Match scoreboard** (§8).

#### Difficulty progression — fixed and load-bearing

Every Run rises through four difficulties in this exact order, for **both** teams:

| Question | Difficulty | Canonical value |
|---|---|---|
| Q1 | متوسط | `mechanicPayload.comboStage: 1` |
| Q2 | متوسط صعب | `mechanicPayload.comboStage: 2` |
| Q3 | صعب | `mechanicPayload.comboStage: 3` |
| Q4 | صعب جدًا | `mechanicPayload.comboStage: 4` |

The order is **never** randomised, reordered, skipped, or substituted. If a required stage is under-supplied the
**launch fails cleanly** through the ordinary insufficient-playable-content path, before any runtime exists —
there is **no difficulty substitution** and no silent downgrade.

`comboStage` is Combo's own metadata. It is deliberately **not** a shared `ContentItem.difficulty` field: the
World Content domain carries no points and no difficulty, and a Combo stage is a position in Combo's own
progression, meaningful only to Combo.

#### Scope and difficulty are independent dimensions

A **Scope** answers *"what is this question about?"*. A **stage** answers *"how hard is it inside the Run?"*
They are orthogonal, and **no mapping between them exists or may be introduced.**

A single Scope legitimately holds questions at every difficulty:

- ناروتو → متوسط · متوسط صعب · صعب · صعب جدًا
- هجوم العمالقة → متوسط · صعب جدًا
- بليتش → متوسط صعب · صعب

**This is wrong and must never be written:** *Naruto = medium, Attack on Titan = hard, Bleach = very hard.*

A Run therefore moves freely across Scopes while its difficulty still climbs 1 → 2 → 3 → 4, for example:

- Q1 → Naruto → متوسط
- Q2 → Attack on Titan → متوسط صعب
- Q3 → Naruto → صعب
- Q4 → One Piece → صعب جدًا

Scope diversity is a **selection preference applied within a stage**, expressed as a tie-break. It never
reorders stages and never rejects otherwise valid content.

#### Opponent ability — كسر الكومبو

Each team has access to **كسر الكومبو**, an opponent-pressure ability aimed at the rival team's **Cash Out
decision**, not at question difficulty.

Implemented rules:

- **One charge per team per Combo challenge.** Once spent it does not return.
- It may be armed **only while a valid next question exists** — so before Q1, Q2 or Q3, and **never at Q4**,
  because the effect is to force an additional question.
- **Activation is secret from the target team.** The arming team gets a private acknowledgement; the target team
  and the shared screen receive no form of it. Whether a charge has been *spent at all* is public; *when* it is
  armed is the secret.
- The ability never changes difficulty. It attacks the **Cash Out decision**, not the question.
- The charge is consumed by the **attempt**, not by the outcome.

Resolution:

1. The running team answers the current question normally.
2. **Wrong or timeout** → ordinary **Combo Break**; the full unbanked balance is lost and the ability is spent.
3. **Correct** → the team scores its ordinary **+1**, the break is **revealed to everyone**, **Cash Out is
   blocked**, and the next question is **forced**.
4. On that forced question:
   - **Wrong or timeout** → **Combo Break**; the full unbanked balance is lost.
   - **Correct** → **+2 TOTAL** for that question: +1 for the correct answer plus a **+1 survival bonus**.
     **It is +2 in total, not +2 on top of +1, and never +3.**
   - If the forced question is **Q4** and correct → +2 total, then the Run **banks automatically**.

Surviving a break attempt is **not** recorded as having been broken: the Run result attributes a breaker only
when the break actually landed.

#### Previously-open values, now decided

The earlier approval deliberately left these unlocked. They are now implemented and are **no longer TBD**:
maximum Run length (**4 questions**), per-question timer (**30 seconds**), base scoring (**+1**, forced-question
survival **+2 total**), difficulty progression (**1 → 2 → 3 → 4**, fixed), and the كسر الكومبو charge policy
(**one per team per challenge**).

#### Still open — calibration, not contract

- **Difficulty calibration.** Whether an author's متوسط ↔ صعب جدًا spread actually produces the intended
  cash-out tension is unvalidated, and can only be judged from authored production content.
- **Balance of the survival bonus** and of the 4-question Run length against real play.
- **Multiplayer playtesting** with real phones across both Runs.

These are playtest questions. They do not reopen the rules above.

#### Implementation state — ✅ IMPLEMENTED & VERIFIED

**Backend**

- `combo` GameplayModePlugin, registered in the mode registry.
- `ComboChallengeLauncher`, registered in the challenge-launcher registry — which is what makes the board slot
  launchable; launchability is derived from that registry and from no slug allowlist.
- Combo content policy owning the stage contract and the 8-item plan builder.
- Runtime-state deadline declaration, so the question clock is server-owned.
- Server-authoritative actor projections: the arming team, the target team and the shared screen each receive a
  different payload, and the secret exists in none but the arming team's.
- Completion summary carrying each team's banked points, how each Run ended, and who broke it.
- Match scoring untouched: Combo's internal points stay separate from the Match scoreboard.

**Selection**

- Stage authored as `mechanicPayload.comboStage: 1|2|3|4`.
- Drawn through the **generic** `selectionStrata` on the shared `MatchContentSelector` — Combo does not select
  content for itself.
- 8 distinct items per challenge, **2 per stage**; each Run receives one item per stage as 1 → 2 → 3 → 4.
- No item is reused between the two Runs.
- A stage shortage fails the launch; no stage is ever substituted.

**Frontend**

- Match runtime routing renders Combo (both the Match stage router and the standalone live-session panel).
- Combo gameplay panel: question, decision, break reveal, forced question, run hand-over, completion.
- Completed-challenge recap showing both Runs side by side with each team's banked total and how its Run ended.
- The recap keeps **banked Combo points visually separate from the Match reward**, and states outright that
  Combo points are not added to the Match result.

**Admin authoring**

- Combo is authored through the ordinary ContentItem form — no separate Combo editor.
- Required **صعوبة السؤال** dropdown: متوسط / متوسط صعب / صعب / صعب جدًا, persisting the canonical stage and
  never the Arabic label. Edit hydrates the saved stage.
- The backend rejects a missing or malformed `comboStage` at authoring time, through the same predicate the plan
  builder uses at launch — so an item Admin accepts cannot fail at launch for its stage.
- Content cards show **الصعوبة**, with difficulty filtering, sorting (1 → 2 → 3 → 4) and per-difficulty coverage
  counts. Scope filtering and difficulty filtering are independent and compose.

**Verification**

- Backend unit suite green — **161 suites / 1409 tests**.
- Frontend suites green — **73 files / 649 tests**.
- Combo real-Mongo lifecycle integration **30/30**, covering the persisted plan, both hand-over paths, the
  privacy projections, the +2 total, reconnect identity, and a clean stage-shortage launch failure.
- The local Docker stack was rebuilt on 2026-08-19 and verified to contain this code.
- A **local gameplay smoke was completed successfully** on 2026-08-19, confirmed by the product owner. This is
  operator confirmation of real play, not an automated result.

#### Local runtime state — local/dev only, not repository or deployment state

⚠️ **Everything in this subsection is a change to the developer machine's runtime database.** None of it is
represented by a Git commit, and none of it is deployed anywhere.

- The `combo` ChallengeType exists and is `active` in the local runtime catalog.
- The Anime board's **`slot_2` was rebound: `one-clue` → `combo`.**
- The Anime board remains structurally valid: four slots, four distinct mechanics, `boardReady: true`, and Anime
  still passes Match preflight.
- Combo is launchable through the real launcher registry, verified on a real Match board.
- Both changes were applied **through the Admin API**, so the full board policy ran — not by raw DB mutation.

Displacing One Clue from Anime is consistent with §16.2, which reassigns One Clue as the **Movies** Signature.
That re-ownership itself remains outstanding (checklist F).

#### Content status — ✅ AUTHORED (local/dev only)

الكومبو is no longer fixture-backed. The local/dev runtime holds **84 authored items across all 7 Anime Scopes** —
**12 per Scope, 3 per stage** — from the original `combo-anime` authoring across the four original Scopes (48)
plus the three new expansion Scopes (36, §C.1). No item carries the old `local-dev-combo-smoke-fixture` stamp.

Still **local/dev only**: the public production database holds none of it, and none of the content is committed
(§19 items 12 and 27).

> **Historical (2026-08-19), superseded 2026-08-21.** When الكومبو shipped, its only content was **12 local/dev
> smoke fixtures** — 3 per `comboStage`, spread across the Anime Scopes, every item stamped
> `metadata.source = local-dev-combo-smoke-fixture`, existing so one Combo challenge could launch and be played
> on a developer machine. The rule stated alongside them still holds for any future fixture: **dev fixtures must
> never be described, promoted, or counted as production content.**

Remaining content work:

- Playtest difficulty calibration and balance across the four stages (checklist K).
- Preserve Scope/difficulty independence when authoring more (§16.4).
- Get the content and its runtime state out of local-only (§19 items 12 and 27).

---

### 16.5 القطها — Movies Signature product design *(approved 2026-08-29)*

**Status: ✅ IMPLEMENTED & VERIFIED IN SOURCE.** Runtime source is complete; production content, board slot and
deployment remain separate rollout work.

This **supersedes** the earlier Movies Signature direction **«One Clue / بدليل واحد»** (§16.2, checklist E/F, §19
item 13). The name is **القطها** (not لقطها, not لقّطها, not بدليل واحد). The `one-clue` mechanic still exists in
the runtime and its catalog is not deleted, but it is no longer the forward Movies Signature.

#### Core identity

A **shared movie-recognition race** where clues progressively reveal the movie.

One Challenge contains:

- **3 movie questions**
- both teams play the **same question at the same time**
- each movie question has exactly **5 ordered clues**
- clues progress from **hardest / least revealing → easiest / most revealing**
- a new clue appears every **3 seconds**
- current reward decreases with each reveal:

| Clue | Points |
|---|---|
| Clue 1 | 5 |
| Clue 2 | 4 |
| Clue 3 | 3 |
| Clue 4 | 2 |
| Clue 5 | 1 |

Clues may be multimodal where appropriate — **text, image, audio** — but **not every clue must use media**; the
content architecture stays flexible and reuses the canonical media systems when media exists.

#### Answer lock / typing fairness

The mechanic separates **recognition speed** from **typing speed**. At any point while clues are progressing, any
player on either team may press **«جاوب»**. The first valid team claim:

1. freezes clue progression immediately
2. locks the opposing team temporarily
3. freezes the current reward value
4. gives the claiming team **5 seconds** to submit the movie name

Any player on the claiming team may type/submit within this window; the first valid submission from that team is
authoritative. Answer is **free text**, automatic `match`, canonical accepted answers + Arabic normalization, **no
multiple-choice options**.

Wrong answer OR failure to submit within the 5-second window:

- counts as that team's failed attempt
- permanently locks that team out of the current movie question
- the other team may continue playing
- clue progression resumes from the exact point where it was frozen
- the remaining team does **not** lose clue/reward time because the opponent used its 5-second typing window

If both teams fail, the question ends with no winner.

**Tie rule:** no special tie-breaker. A tied Signature Challenge result is acceptable at Product Design level.

#### Content principle

Each clue must add meaningful new information and progressively narrow toward one **defensible** movie. Avoid:
answer leakage; five redundant clues saying effectively the same thing; obscure-for-obscure trivia; clues that
identify the answer immediately unless intentionally used as the late/easy clue.

The mechanic's tension: **do we claim now for more points and risk being wrong, or wait for another clue and
accept fewer points?**

#### Post-question Reveal

After each movie question resolves, show a short mechanic-native Reveal before the next question. At minimum it
communicates the canonical movie title, which team answered and the resolution outcome, and the awarded points. A
canonical movie visual/media asset may be reused where appropriate; a mandatory image for every question is not
required. The intended lifecycle is **QUESTION → resolution → Reveal → next question**.

### 16.6 من أول نغمة — Music Signature product design *(auction runtime, approved 2026-08-29)*

**Status: ✅ IMPLEMENTED & VERIFIED IN SOURCE.** Runtime source is complete; production content, board slot and
deployment remain separate rollout work. The **name remains من أول نغمة**, but this **supersedes** the previous simple
progressive-audio-reveal concept with an **auction-based runtime design**.

#### Core identity

A **music recognition auction**. The team is not merely deciding whether to request a longer clip; teams actively
compete over **how few seconds** they believe they need to identify this song.

One Challenge contains:

- **3 songs**
- songs come from the Music Scopes selected for the Match
- both teams participate in the same auction/song

#### Pre-auction clue

Before bidding begins, show **exactly one** contextual clue about the song. The clue type is intentionally variable
between questions — examples include artist, release year, album, decade/era, or another fair contextual clue.
**Not locked to always showing the artist** (different clue types create uncertainty and change bidding confidence
from round to round, while avoiding unnecessary content constraints).

Hard rule: the pre-auction clue must provide enough context for a meaningful bid but **must not reveal or make the
song answer derivable without hearing the audio**.

#### Auction

- Ceiling: **15 seconds**. Minimum: **1 second** — but an **opening bid may not go below 8 seconds** (revised 2026-11-20).

  Without that floor a team that does not recognise the artist opens at the minimum and the auction ends before its opponent ever bids: nobody can outbid 1, the clip is a second long, and a song the opponent would have won becomes nothing for either side. The denial costs the opener nothing, which makes it correct play whenever they are ignorant — and the auction stops being about how few seconds you need. An opening bid is an invitation to compete, so it may not also be a door closing.
- Teams alternate bids; each new bid must be **lower** than the current bid.
- Players may enter the numeric bid directly rather than selecting only fixed presets (e.g. 15 → 9 → 5 → 2); a team
  may make an aggressive jump straight to a much lower number.

#### Team anti-spam / ownership rule

No permanently assigned captain. When it is a team's turn to bid, bidding is available to all players on that team;
the **first valid bid submitted by any player** is accepted for the whole team; once accepted, bidding is locked for
all other players on that team for that auction turn; when that team's bidding turn returns later, bidding opens to
all team members again. This must be **server-authoritative** when implemented — client-side disabled buttons alone
are never the concurrency guarantee.

#### Auction ending

When one team stops lowering the bid / leaves the opponent holding the final lowest bid, that lowest-bidding team
owns **first-answer priority**. Play exactly the **final bid duration** (e.g. final bid 3 seconds → everyone hears
the same 3-second clip). The clip is **public/shared**, not secret to the winning bidder.

#### Answer flow

- The team owning the final bid gets first answer priority.
- Answer: **song title**, free-text `match`, accepted answers + canonical Arabic normalization, **no
  multiple-choice options**.
- Correct → award the reward corresponding to the final bid.
- Wrong → the opposing team receives **one steal attempt**, playing **that team's own last bid** as its clip and paying what that bid is worth (revised 2026-11-20; a team that never bid falls back to the ceiling).

  Each side is judged by the duration it asked for. Undercutting a team that bid five seconds and then failing hands them their five seconds and the points that bid was worth — exactly what they would have won — so denying them gains nothing. The original same-duration rule existed so that losing an auction could not become advantageous, and that still holds: a deliberate loss returns no more than your own bid was worth, while giving up first-answer priority.
- Both fail → 0 points for that song.

#### Post-song Reveal

After each song resolves, show a short mechanic-native Reveal before the next auction/song. At minimum it
communicates the canonical song title, auction winner/answering outcome, any applicable steal outcome, and awarded
points. Trust is not part of this auction mechanic. Existing canonical song/artist visual metadata may be reused
through the established media architecture; no new media pipeline is introduced. The intended lifecycle is
**SONG → resolution → Reveal → next auction/song**.

#### Reward system

**Reward = 16 − final bid** (revised 2026-11-20): one point for every second given up, from 1 point at the 15-second ceiling to 15 at the 1-second floor. A successful steal pays the same formula against the stealing team's own last bid.

The previous three bands meant three real bids — 3, 7 and 15 — because dropping from 7 to 4 cost three seconds and earned nothing, so nobody did it: fourteen legal bids, three of them meaningful. A point a second makes every step count, and the auction balances itself, since the price of a second is flat while the chance of recognising the song falls away sharply as the clip shortens.

⚠️ The constants (ceiling 15, opening floor 8) are reasoned estimates, not playtested. Expect to tune them after the first real sessions. Per-song totals now reach 15 rather than 3, so this challenge's internal scale is an order larger than before; match points are unchanged at +1 to the challenge winner.

**No tie-breaker rule** at this stage; a tie is acceptable.

#### Content/audio direction

Audio uses the existing canonical media enrichment workflow — authoring defines the intended playable audio cue /
media intent; no new media pipeline is invented. Prefer a recognizable musical cue that makes the bidding duration
meaningful. Avoid obvious answer leakage (e.g. immediately exposing the song title through spoken lyrics where that
would trivialize the question).

### 16.7 القطعة الدخيلة — Cars Signature product design *(approved 2026-08-29; four-piece contract retired 2026-11-23)*

**There is one القطعة الدخيلة.** A photograph of a real vehicle with exactly one part changed, and the team points
at it. It is specified under «Current approved V2 — Single-Image Hotspot» below; "V2" survives only as the name of
that contract's stored version field and identifiers.

The four-piece contract first shipped under this name — four numbered part images, pick the intruder — was a
misreading of the mechanic. The owner retired it on 2026-11-23 and it was removed from source (see the 2026-11-23
status entry). The "Historical V1" blocks below are kept as a record of what was built and released at the time.
**They describe nothing that exists in source any more**, and must not be read as a supported mode, a compatibility
path, or a design to return to.

#### Historical V1 release state *(2026-09-01; RETIRED 2026-11-23 — record only)*

Product Design was approved for V1 and its source implementation/deployment evidence remains historical. V1 uses
four independent visual car-part images, `pieceId` selection, three matching target-vehicle pieces, and one
intruder. *(Superseded 2026-11-23: no compatibility is kept; a four-piece record is no longer playable.)*

| Concern | Status |
|---|---|
| Product design | ✅ **APPROVED** |
| Mechanic implementation | ✅ **IMPLEMENTED & VERIFIED IN SOURCE / LOCALLY** |
| Cars World rollout | ⬜ **NOT STARTED** |
| Production content / media | ⬜ **NOT STARTED** |
| Git state | ✅ `52dd72a` (Fair-Start prerequisite), `49c65b0` (Cars mechanic), and `3c6689d` are on `origin/main` |
| Code deployment | ✅ frontend exact-SHA deployment; backend healthy after `main` auto-deploy (exact Render SHA not publicly exposed) |
| Production gameplay smoke | ⬜ **BLOCKED BY INTENTIONALLY UNROLLED CONTENT/BOARD** |

> **Clarification — 2026-10-15 (evidence-based; the rows above are historical and are not rewritten).**
> A read-only check of the public Production `/worlds` endpoint shows `عالم السيارات` with
> `availability: "available"`, `scopeCount: 4` and `challengeConfigurationCount: 4`. That is evidence the
> **World and its Scopes and board configurations exist in Production** — it is **not** evidence that
> `odd-piece` content exists, that `odd-piece` occupies a bound slot, or that production gameplay has been
> played. Public World availability does not prove content readiness.
> **Still unverified** (needs an authorized Admin read, not performed): the count of `odd-piece` ContentItems
> in Production, which mechanic occupies each Cars slot, and whether the Production Cars Scope slugs match the
> canonical manifest set (`cars-mix`, `german-cars`, `japanese-cars`, `supercars`) — Production shows four
> Arabic Scope names including «سيارات أمريكية», which has no counterpart in that manifest list.
> Until those are read, **Cars World rollout and Production content/media remain ⬜ NOT STARTED as recorded.**

#### Current approved V2 — Single-Image Hotspot *(reconciled 2026-11-01)*

V2 is the current approved product direction for future Odd Piece work. It replaces the V1 four-image question with
one coherent modified vehicle photograph and one authoritative hotspot. The V1 deployment record above did **not**
deploy V2. *(Since 2026-11-23 this is the only contract; V1 is removed from source.)*

| V2 concern | Status |
|---|---|
| Product design — Single-Image Hotspot | ✅ **APPROVED** |
| Phase A backend/runtime | ✅ **IMPLEMENTED & VERIFIED LOCALLY** |
| Phase B Admin authoring | ✅ **IMPLEMENTED & VERIFIED LOCALLY** |
| Phase C player experience | ✅ **IMPLEMENTED & VERIFIED LOCALLY** |
| Phases C.1/C.2 integration | ✅ **VERIFIED LOCALLY** with isolated Mongo, Nest, Socket.IO, one shared screen, and four participants |
| Phase D Reveal/tutorial infrastructure | ✅ **IMPLEMENTED & VERIFIED LOCALLY** |
| GSAP V3.2 product visual review | ✅ **APPROVED LOCALLY — 2026-11-01** |
| Production launcher | ⬜ **GATED / NOT SELECTABLE FOR V2** |
| Production content/media | ⬜ **NOT READY** |
| Git/deployment | ✅ **MERGED (#23, `2f43b2b`) AND DEPLOYED — 2026-11-06**; still unselectable by production boards |

##### Approved V2 gameplay contract

- One coherent modified photograph of one vehicle, with exactly one foreign automotive part composited into it, plus
  an original matching image for authoritative Reveal.
- One Challenge contains three puzzles, progressively easy → medium → hard. The configurable discussion timer is
  30 seconds by default; this remains a technical/playtest default, not a locked product value.
- The same modified image is available on the shared screen and eligible phones. Both teams can pinch-to-zoom and
  pan from the start.
- The first authoritative **«جاوب»** claim owns the answer opportunity. Claim stops the discussion timer and it never
  resumes for that puzzle.
- The claiming team receives one five-second answer window and one authoritative normalized-coordinate tap. Server-
  owned hotspot geometry and bounded tolerance decide the hit.
- A wrong attempt or timeout transfers an independent five-second opportunity to the opponent. The opponent never
  sees the first team's wrong coordinates, and no automatic opponent award occurs.
- A claim cannot be made before discussion expiry resolves with zero points. A correct answer awards one internal
  puzzle point. The Challenge winner receives the existing single Match point through canonical reconciliation and
  tie behavior.
- Authoritative Reveal highlights the actual foreign part, then compares original and modified compositions when a
  valid original exists. Missing Reveal media remains a content-readiness blocker and must not be silently removed.
- Fair-Start, CAS ownership, idempotency, reconnect, authoritative deadlines, privacy projections, and anti-spam
  guarantees remain mandatory V2 invariants.

##### V2 implementation evidence and phase status

- **Phase A — backend/runtime:** versioned V1/V2 payloads and runtime; normalized polygon validation and hit testing;
  discussion/answer deadlines; claim, answer, handoff, privacy-safe projections; and V1 compatibility are
  implemented and locally verified.
- **Phase B — Admin:** version-aware V1/V2 editor; original/modified image fields; hotspot polygon draw/edit/test;
  difficulty and provenance metadata; canonical upload workflow; and readiness validation are implemented and
  locally verified.
- **Phase C — player experience:** shared-screen and phone projections; zoom/pan/tap; identity-bound Fair-Start;
  reconnect/readiness handling; private wrong submissions; three-puzzle progression; and canonical Match scoring
  are implemented and locally verified.
- **Phases C.1/C.2 — live integration:** the isolated evidence uses the actual Nest backend, isolated Mongo replica
  set, Socket.IO over WebSocket, one shared screen, and two Team 1 plus two Team 2 participant browsers. It records
  readiness, claim ownership, both five-second windows, wrong-answer handoff, privacy, reconnect, and final scoring
  (Team 1 wins 2–1); measured answer windows were 4.941s and 4.884s, with no pre-Reveal identity/sensitive leak.
  Evidence: `ai/workbench/artifacts/odd-piece-v2-phase-c2-live-review/phase-c2-live-evidence-manifest.json`.
- Two lifecycle fixes discovered in C.2 are recorded: bounded stale-revision retry for concurrent readiness
  acknowledgements, and reconnect-safe presentation-surface bookkeeping. Shared lifecycle regression coverage was
  added on 2026-11-06 and merged with V2 in PR #23 (`2f43b2b`): the reconnect
  fix by two `ryo-presentation-ready.spec.ts` tests that fail without it, and the bounded stale-revision retry by
  `match-socket.test.ts`.
- **Phase D — Reveal/GSAP:** authoritative post-resolution hotspot Reveal, original/modified comparison when valid
  media exists, V2 tutorial renderer, and historical V1 tutorial compatibility are implemented locally.
- **GSAP V3.2 visual review:** approved locally on 2026-11-01 using the exact owner-supplied BMW image, enlarged
  desktop answer surface, clean wheel outline/context detail, compact result hierarchy, responsive Chromium checks,
  and a readable final hold. The evidence manifest records all assertions true, including 360/390/1440/1920
  viewport fit, exact image integrity, lifecycle, and a 3.5-second final hold. Evidence:
  `ai/workbench/artifacts/odd-piece-v2-gsap-v32-review/evidence-manifest.json`.
- The dated local regression baseline for this reconciliation is frontend focused Odd Piece **12/12**, full tutorial
  suites **90/90**, backend Odd Piece **22/22**, workspace typechecks, targeted lint, and Prettier checks passing.
  The frontend production build remained blocked only by local `fonts.googleapis.com` DNS resolution.

##### V2 media quality and production boundaries

The accepted media rules are: one altered component; no duplicated visible component that trivially exposes the
answer; realistic perspective, fitment, lighting, shadow, reflections, and registration; no obvious seams; a
mobile-usable tight hotspot; detection through automotive observation rather than compositing defects; identical
original/modified composition and dimensions; and visual proof in Reveal. The previous wheel, headlight, and
bumper-mesh composites are rejected as Production content. The final BMW PNG is approved for synthetic tutorial
presentation only; it does not establish authenticated BMW photography, Mercedes provenance, or a Production-ready
original/modified pair.

Remaining Production/content blockers are: identity-verified original/modified automotive pairs with provenance,
transformation and rights review; attribution/share-alike handling; canonical ContentItem attachment and publication;
the still-gated V2 launcher; Production end-to-end gameplay smoke; authorized verification of Cars content counts,
board bindings, and Scope alignment; and the local frontend build's external Google Fonts DNS dependency. V2 remains
in a dirty, uncommitted working tree. These are release/content gaps, not claims that local implementation failed.

> **Update — 2026-11-06.** V2 is merged and deployed (#23) with the launcher gate intact, so «V2 remains in a dirty,
> uncommitted working tree» above is historical. The production build now passes locally. Remaining blockers are
> content/media and activation decisions only; see the 2026-11-06 closure block.

#### Historical V1 implementation state *(2026-09-01; RETIRED 2026-11-23 — record only)*

- **Backend:** `odd-piece` GameplayModePlugin; launcher/start use case; content policy; registry/module integration;
  ChallengeType production-definition source; canonical CAS claim flow; existing scoring/convergence integration;
  recurring Fair-Start.
- **Content contract:** 3 puzzles per Challenge; 4 visual pieces each; exact 3+1 semantic vehicle identity; stable
  piece IDs; persisted/server-controlled ordering; mandatory full target-vehicle reveal; canonical media architecture.
- **Frontend:** shared-screen Odd Piece gameplay panel; phone claim/selection flow; opponent handoff; result recap;
  Match router and challenge-identity integration.
- **Admin:** ordinary ContentItem authoring with mechanic-specific four-piece fields; shared backend authoring/launch
  validation; no separate Cars CMS or media system.
- **Fair-Start:** every puzzle opens a new recurring presentation generation; preparation arms no deadline and
  exposes no playable piece/media before authoritative activation.
- **Timer:** configurable **30-second technical/playtest default** — ⚠️ **PLAYTEST / CONFIGURATION VALUE — NOT
  LOCKED PRODUCT DESIGN**.

#### Historical V1 gameplay contract *(RETIRED 2026-11-23 — record only)*

The following describes the retired four-piece contract, kept only so the history above can be understood. It is
not the mechanic, nothing in source implements it, and no session or record is kept compatible with it. The
mechanic is the single-image contract documented above.

##### Core identity

A **simultaneous visual recognition race**. Each puzzle shows **4 visual car parts/details** — exactly **3 belong
to the same target vehicle**, **1 belongs to a different vehicle**. The objective is to identify the **odd / foreign
piece**. Example: target BMW M4 with BMW M4 headlight + BMW M4 steering wheel + BMW M4 wheel + a Mercedes-AMG C63
interior screen (the fourth image is the odd piece).

This is not ordinary `وش اسم السيارة؟`. It tests whether players can compare automotive visual identity across
headlights, interiors, steering wheels, wheels, dashboards, rear lights, body details, and other recognizable design
elements.

##### Challenge structure

One Challenge contains **3 puzzles**; both teams see the same puzzle simultaneously. Difficulty increases
progressively:

- Puzzle 1 — clearly different cars / visual languages
- Puzzle 2 — closer vehicles, classes, manufacturers, or design identities
- Puzzle 3 — strong visual similarity / related models / more subtle differences

Difficulty must not become obscure-for-obscure automotive trivia.

##### Answer race

Both teams discuss simultaneously; any team may press **«جاوب»**. The first valid team claim receives
**first-answer priority**; they then choose which of the four pieces is the odd piece.

- Correct → that team wins the puzzle reward — **+1 point for the puzzle** (current Product Design reward).
- Wrong → that team's attempt is consumed and the opposing team receives an opportunity to answer the **same**
  puzzle. The second team must still make its own selection — the point is **not** automatically awarded just
  because the first team was wrong.

##### Team anti-spam principle

As with other Akwaan team interactions: any player on the team may initiate the team answer; the **first valid
authoritative submission** represents the team; remaining team members become locked from duplicate submissions for
that interaction. Implementation must be **server-authoritative**.

##### Content/media contract direction

This mechanic is inherently visual. The four pieces must be authentic, readable, and semantically correct. QA must
verify, per puzzle:

- all three matching visuals actually belong to the exact intended vehicle/model identity
- the odd visual actually belongs to a different vehicle
- no filename/text/logo leakage makes the answer trivial
- the crop still contains enough genuine visual identity to be playable
- media truth is verified against the actual assets, not assumed from filenames

Reuse the established canonical Akwaan media pipeline — no Cars-specific media architecture is invented.

##### Mandatory visual Reveal / proof

After every puzzle resolves — whether the first attempt is correct, wrong and transferred, or both teams fail — the
shared result state must reveal which of the four pieces was the intruder, identify the target vehicle that owns the
three matching pieces, and show the **original/full target-vehicle reveal image**. This visual proof is mandatory for
credibility, fairness, player trust, and spectator readability; it must not depend on host explanation.

The implemented content/media contract therefore carries enough canonical data for both states: four playable fragments
(exactly three from the target vehicle and one intruder), plus the canonical target-vehicle identity, intruder
identity/source as needed, and a full/original target-vehicle reveal image. Its fields fit the existing
authoring/media system.

Puzzle fragments and the full-car reveal asset must use the existing canonical media enrichment, storage, and
presentation workflow. Missing reveal media is a content-readiness issue and must not silently remove the mandatory
Reveal.

### 16.8 Candidate Scope direction — discussion, not approved taxonomy *(2026-08-29)*

The following Scope ideas were **discussed** alongside the three Signature approvals and are recorded explicitly as
**discussion / candidate direction only**. They are **not** approved taxonomy, no runtime Scopes are created or
mutated, and none may be described as a decision unless separately approved:

- **Movies** — أفلام عربية · Marvel · Harry Potter · Disney & Pixar · أفلام عالمية
- **Music** — preserve the existing canonical Music taxonomy already provisioned (§21.7): Saudi Music · Gulf Music ·
  Arabic Music · International Music
- **Cars** — سيارات يابانية · سيارات ألمانية · سيارات أمريكية · سيارات رياضية (the wording **«سيارات رياضية»**
  replaced the earlier brainstormed «سيارات خارقة»)

#### Cars Scope decision — approved 2026-11-20

**Product taxonomy: 🟡 DESIGN APPROVED.** The six approved Cars Scopes are السيارات الأمريكية، السيارات اليابانية، السيارات الألمانية، السيارات الكورية، السيارات الرياضية، والسيارات الصينية. The four-Scope Cars candidate direction above is superseded for new authoring. `cars-mix` is not an approved Scope. This decision does not establish a general overlap rule between Sports Cars and manufacturer Scopes.

**Repository definitions:** existing Cars authoring profiles and the generated authoring manifest still contain the earlier four-Scope set. Their update is separate from this decision. **Runtime Scope provisioning: UNVERIFIED.** Existing Production Scope names, slugs, IDs, content and board bindings require an authenticated Admin inventory before any compatibility or migration plan. Historical runtime records must be preserved.

**Cars Bomb V3:** 28 active import candidates map to the approved Scopes: American 6, Japanese 8, German 7, Korean 2, Sports 5 and Chinese 0. Two French-brand records (`bomb-cars-020` and `bomb-cars-021`) are excluded from this taxonomy and preserved in the original source package. The versioned candidate mapping removes the duplicate accepted alias `يابان` from `bomb-cars-019`; the original package is unchanged. The 30 authentic source images passed Product Owner visual QA. Media provenance, licence and derivative obligations still require verification. **Production content import: ⬜ NOT STARTED.** Authenticated Scope and duplicate reconciliation, canonical media upload, Admin readiness review and gameplay smoke remain pending.

---

### 16.9 اكشفني — Celebrities Signature *(implemented 2026-09-10; product review passed 2026-09-10)*

**Status is deliberately split. Do not collapse it into one marker.**

| Aspect | Status |
|---|---|
| Mechanic implementation (backend, Admin, player frontend) | ✅ **IMPLEMENTED & VERIFIED LOCALLY** |
| Product review (shared screen, phone, reveal, responsive) | ✅ **PASSED** |
| Local/dev Celebrities World + board rollout | ✅ **PROVISIONED (draft)** |
| Source deployment | ✅ **COMMITTED, PUSHED, DEPLOYED** — `9083eb1`, frontend and backend both verified in Production (§16.9.1) |
| Production runtime shell | ✅ **PROVISIONED** — `ekshifni` ChallengeType, `celebrities` draft World, four-slot board (§16.9.1) |
| Celebrities Scope taxonomy | ⛔ **NOT DECIDED** — content workstream |
| Content | ⬜ **NOT AUTHORED** |
| Content media / World card asset | ⬜ **NOT CREATED** |
| Real Production gameplay | ⬜ **NOT RUN** — no content exists to play |
| Production World activation | ⬜ **NOT ACTIVATED** — briefly active with 0 content, corrected back to draft (§28.5) |

> **Provenance note.** This section was written from the approved product decisions supplied with the
> implementation and product-review briefs. The repository copy of this roadmap carried no §16.9 and no
> `اكشفني` row when the work began; that gap was reported at the time rather than silently filled, and this
> record is the reconciliation. It records what was built and verified, not a design history it did not witness.

#### 16.9.1 Source release and Production shell *(2026-09-10)*

Commit **`9083eb1`**, parent `03a7bdf`, 37 files. Pushed to `main` as a fast-forward — no force push. The stated
release baseline `42cb879` was three commits stale by the time of this release; `42cb879` remains an ancestor of
`03a7bdf`, so nothing was rewritten and no rebase or merge was needed.

**Frontend — deployed and proved byte-for-byte.** Vercel served the new chunk `5497-1bc83c053e359624.js`
about 45 seconds after the push, **SHA-256 identical** to the local production build
(`329064f1…6d7b39`), carrying the mechanic's own player-facing copy («لو جاوبتم الآن»,
«الإجابة مفتوحة للفريقين»). The previous release's `5497-f79b397c3451db75.js` now returns 404.

**Backend — deployed and proved by behaviour.** `/health` reported `status: ok`, `database: connected`
throughout, with no sustained 5xx window, and the deployed API's challenge-type metadata enumerates
**`ekshifni`** as an answer mode — a value that exists only in this commit, so the running service cannot be the
previous build. Render does not expose the running Git SHA, so the SHA itself is not independently verified; the
behavioural marker is the evidence. The deployed board readiness also resolves `ekshifni` through the
launchability registry, which proves the launcher is registered in the running service.

**Production runtime shell**, applied only through validated Admin endpoints — no raw Mongo writes — and
re-applied to prove idempotency (every step reported `exists` on the second run):

| Object | Result |
|---|---|
| ChallengeType | `ekshifni`, `family=signature`, `answerMode=ekshifni`, `itemStructure=discrete_triple`, `active` |
| World | `celebrities` / المشاهير, **draft** |
| Board | `slot_1` `ekshifni` · `slot_2` `read-your-opponent` · `slot_3` `closest` · `slot_4` `bomb`, `boardReady: true` |
| Readiness | `not_ready` — one blocker, `WORLD_WITHOUT_ACTIVE_SCOPE`, plus four `CHALLENGE_WITHOUT_READY_CONTENT` warnings |

Production counts: worlds 9 → 10, challenge_types 12 → 13, board configurations 25 → 29. **Scopes 43 → 43 and
ContentItems 569 → 569 — unchanged.** No Scope, no ContentItem, no media and no R2 write. Every other World's
scope, item and configuration counts are untouched.

**Catalog safety verified.** The unauthenticated public `/worlds` catalog returns six active Worlds and does
**not** include Celebrities, and Match selection refuses it explicitly:
`MATCH_WORLD_NOT_ACTIVE — "المشاهير" is draft and cannot be selected`. Admin can see and manage the draft shell,
which is the canonical behaviour. The World stays draft on purpose; it must not be activated before content.

**What this release does not prove.** No real اكشفني challenge has been played in Production, because there is
deliberately no content. Production gameplay verification stays open until a human plays it with authored
celebrities.

#### Approved gameplay rules (locked)

- Three celebrity images per challenge; each image has exactly **six** authored reveal regions.
- Opening initiative rotates **A → B → A** across the three images, where **A is the team that selected the
  challenge**. This is an *opening* order, not a turn order.
- **Initiative decides only who chooses the next region.** Answering is an open race between eligible teams
  through the ordinary server-graded text path — no claim window, no lock, no host judging.
- Value ladder **5 → 4 → 3 → 2 → 1**, one point per reveal, floored at 1; the sixth region stays revealable at 1.
- A wrong answer hands initiative to the opponent and parks that team's answer eligibility. **One** authoritative
  action by the opponent — a reveal *or* an answer — restores it. No permanent elimination, and a wrong answer
  never discloses the celebrity.
- Initiative does **not** alternate after an ordinary reveal.
- A hidden **180-second technical safety deadline** ends a stalled image with no reward. It is TECHNICAL/playtest
  configuration, not a product timer, and is never shown as a countdown.
- Terminal resolution uses **Universal Reveal V1**; no parallel reveal architecture.

#### Approved presentation (masked-photo model)

- **SUPERSEDED 2026-09-12 by the clear-window model (§29).** The presentation below described six opaque panels
  over a clear photograph; a reveal lifted a panel. It is kept because it is what shipped first and what the
  product review passed. What replaced it is recorded in §29.
- The celebrity photograph is **on screen from the first second and is the dominant element**. Six **opaque**
  authored panels cover the identifying features; a reveal *lifts* a panel. Panels carry no transparency — at 95%
  opacity eyes and type read straight through, which the product review caught and fixed.
- The shared screen renders the picture, the six masks and the neutral player-facing numbers 1–6, and therefore
  **legitimately holds the full image media in its DOM**. That is inherent to "one shared image both teams look
  at" and matches the existing Odd Piece precedent.
- **The phone is the privacy boundary**: it receives no image media, no mask geometry, no authoring roles, no
  accepted answers and no identity before terminal resolution — only the numbers it may press and the server's
  word on which of its two rights are live.
- Semantic region roles (eyes, hair/head, mouth/facial hair, outfit, background, distinctive detail) are
  **authoring vocabulary only** and are never projected to any client.
- Region geometry is stored as **fractions of the source image**, so one authored mask lands on the same feature
  on a television and on a 390-wide phone. The board is sized from the picture's natural aspect; cropping to a
  fixed ratio would slide every panel off its feature.
- A mask the client cannot place **fails closed**: the picture is withheld entirely rather than shown unmasked.

#### Runtime identity

- Runtime mechanic slug: **`ekshifni`** (transliteration convention, as `marhala` / `laqatha` / `rakkibha`).
- Family `signature`, item structure `discrete_triple`, answer mode `ekshifni`, item payload mode `match`.
- Provisioned reproducibly through the canonical mechanic provisioner
  (`npm run provision:production-mechanics -- --apply --only=ekshifni`), not by hand-editing Mongo.

#### Local/dev Celebrities World rollout *(2026-09-10)*

- World **`celebrities` / المشاهير**, created **draft** through the canonical Admin flow. The slug follows the
  existing English World identifier convention (`music`, `movies`, `cars`, `saudi-arabia`, `general-knowledge`);
  no canonical Celebrities slug existed in source, and the choice is recorded here.
- Board = the locked composition **Signature + RYO + Closest + Bomb**: `slot_1` `ekshifni`, `slot_2`
  `read-your-opponent`, `slot_3` `closest`, `slot_4` `bomb`. Configured through the board API, not a raw write.
- **Signature exclusivity holds**: `ekshifni` has exactly one board binding, to Celebrities.
- Readiness is **`not_ready`**, with exactly one blocker — `WORLD_WITHOUT_ACTIVE_SCOPE` — plus four
  `CHALLENGE_WITHOUT_READY_CONTENT` warnings. **Architecture is green; the remaining gap is content.**
- **No Celebrities Scopes exist and none were invented.** §16.8's candidate Scope direction covers Movies, Music
  and Cars only, and is explicitly not approved taxonomy. Celebrities Scope taxonomy is a content-workstream
  decision.

#### Defect found by the rollout

The Match's **selecting team was never passed to the runtime on the canonical unified launch path** —
`startingTeamId` was only populated on the legacy launch route — so اكشفني's approved "A = the team that selected
the challenge" anchor silently fell back to the first team, and was therefore correct only half the time. The
unified launch now carries the selecting team through as the starting team, which is the Match's own semantics
and applies uniformly to every launcher that accepts one.

## 17. المرحلة — Video Games Signature design spec and implementation

**Status is deliberately split four ways. Do not collapse it into one marker.**

| Aspect | Status |
|---|---|
| Mechanic implementation (backend, Admin, player frontend) | ✅ **IMPLEMENTED & VERIFIED** |
| Local/dev Video Games rollout | ✅ **IMPLEMENTED & VERIFIED LOCALLY** |
| Production content | ⚠️ **OUTSTANDING** |
| Deployment | ⬜ **NOT DEPLOYED** |

> `SUPERSEDED (2026-08-20)` — this section previously read: *"🟡 DESIGN + EXTERNAL PROTOTYPE APPROVED —
> PRODUCTION IMPLEMENTATION NOT STARTED. A visual prototype exists outside the runtime at
> `prototypes/marhala.html` (untracked). No Akwaan runtime code has been written."* The prototype remains the
> visual reference it always was; the runtime implementation now exists and has been played end to end locally.

§17.1–§17.6 below are the **approved product design**, kept as approved. §17.7 onward record what was actually
built.

### 17.1 Core fantasy

> Two teams race across a short game-board level toward the finish.
> Knowledge controls whether they move. Difficulty controls the possible movement range.
> Board state determines whether taking the harder question is strategically smart.

This is explicitly **not** "quiz → random dice". The intended loop is:

`READ BOARD → CHOOSE RISK → ANSWER → MOVE → RESOLVE BOOST/TRAP`

### 17.2 Board

- 16 numbered positions
- Compact **4×4 serpentine** layout, borrowing the readability of Snakes & Ladders
- Styled as a **Video Games level**, never as literal snakes and ladders
- Position **16 = Finish / Exit**; reaching *or passing* 16 wins

### 17.3 Difficulty → movement range

| Difficulty | Movement |
|---|---|
| Easy | 1–2 |
| Medium | 2–4 |
| Hard | 4–6 |

### 17.4 Answer behaviour

- **Correct** — random movement inside the selected range; token advances; landing effect resolves
- **Wrong** — no movement; turn passes

Design intent: **Hard must not automatically be the best choice.** Players inspect the possible landing tiles
before selecting difficulty, so a wide range can be a liability near a trap cluster.

### 17.5 Special tiles — V4 playtest candidate

> ⚠️ **These values are a PLAYTEST CANDIDATE, not locked balance.** Expect them to change after real content
> and gameplay testing.

| Boosts | | Traps | |
|---|---|---|---|
| 3 → 7 | 5 → 7 | 4 → 1 | 6 → 2 |
| 8 → 13 | 10 → 13 | 9 → 7 | 11 → 7 |
| 12 → 16 | 14 → 16 | 15 → 13 | |

**Safe / destination positions:** 1, 2, 7, 13, 16

**Hard design rule:** each numbered tile has exactly **one** identity — Normal, Boost, Trap, or Finish. A
special *destination* must never also be a special *source*.

### 17.6 Visual direction

- 4×4 serpentine board with two team tokens physically present on it
- Video-games / arcade styling; boosts read as jump pads, warps or energy; traps read as glitch, corruption or
  hazard — **not** literal snakes and ladders
- Possible landing tiles highlighted from the selected difficulty
- Lucky-movement reveal after a correct answer
- Movement animates tile by tile; Boost/Trap resolution plays *after* landing


### 17.7 Canonical mechanic identity — ✅ IMPLEMENTED & VERIFIED

| Field | Value |
|---|---|
| Runtime key | `marhala` |
| Display name | المرحلة |
| Family | Signature |
| Item structure | `continuous` |
| Answer mode | `match` (phone text, canonical Arabic normalization) |
| Scoring rule | `challenge.win` |
| Question timer | **30s**, configurable — a playtest value, not a locked product decision |

Provisioned through the shared production-mechanic provisioner, not by hand, and idempotent on re-run.

### 17.8 Implemented core loop

```
READ BOARD → CHOOSE DIFFICULTY → DRAW ONE UNSEEN QUESTION ON DEMAND
→ ANSWER → MOVE IF CORRECT → RESOLVE TILE → PASS TURN
```

**There is no launch-time question deck.** The launcher binds zero content; the server draws exactly one
question *after* a difficulty is elected, which is what makes the risk decision real — the room commits to a
movement range before it knows what it is being asked.

| Difficulty | Movement |
|---|---|
| سهل / Easy | 1–2 |
| متوسط / Medium | 2–4 |
| صعب / Hard | 4–6 |

Difficulty is **question metadata**, authored as `mechanicPayload.marhalaDifficulty` with exactly
`easy` \| `medium` \| `hard`. It is independent of Scope in both directions: one Scope legitimately holds all
three bands, and **no Scope maps to a difficulty**. There is no global `ContentItem.difficulty` field, and
Combo's `comboStage` is a different concept that is never read in its place.

### 17.9 On-demand content selection

Selection happens per turn, through the shared `MatchContentSelector` and the shared exposure ledger (§5.5).
Eligibility is the intersection of:

- the Video Games World and the Match occurrence's **selected Scopes**
- المرحلة compatibility on the item
- the **authored band** matching the band the team elected — a hard filter, never a silent downgrade
- `ready` status
- the owner account's **unseen** history for `marhala`
- reservation / concurrency rules, so two concurrent Matches on one account cannot draw the same item

**No fixed per-game question quota exists.** المرحلة consumes as many questions as the race lasts. How much
production content to author is a content-planning decision (§17.13) — no number in this section is a runtime
requirement.

### 17.10 Implemented board — V4 playtest configuration

16 positions, 4×4 serpentine, start **1**, finish **16**; reaching *or passing* 16 wins.

> ⚠️ **PLAYTEST CONFIGURATION — BALANCE NOT LOCKED.** The tile map below is the V4 candidate from §17.5, now
> implemented as configuration. Implementing it did not promote it to a locked product decision.

| Boosts | | Traps | |
|---|---|---|---|
| 3 → 7 | 5 → 7 | 4 → 1 | 6 → 2 |
| 8 → 13 | 10 → 13 | 9 → 7 | 11 → 7 |
| 12 → 16 | 14 → 16 | 15 → 13 | |

**Safe / destination positions:** 1, 2, 7, 13, 16 — every boost and trap lands on one, which is what guarantees
a single effect can never chain.

### 17.11 Implemented runtime behaviour

- **Server-authoritative** throughout: the board, the roll, the landing, the tile effect and the winner are all
  decided server side. No client resolves gameplay.
- Teams **alternate**; المرحلة owns its own turn order in its runtime state.
- **Wrong answer or timeout** — the question is spent, **nothing moves**, the turn passes. No punishment movement.
- **Correct answer** — deterministic movement inside the elected range, then **at most one** tile effect.
  No recursive Boost/Trap chaining, by board construction.
- Reaching or passing 16 **completes the challenge immediately**; no later turn opens.
- The question **deadline is server-owned** (runtime-state deadline declaration); stale deadlines and stale
  revisions are rejected under CAS.
- Normal Match convergence and scoring are reused unchanged: `challenge.win` is awarded **once**, and the race's
  internal board progress is never mixed into the Match scoreboard.
- **No host judgment** anywhere: grading is the canonical Arabic normalizer every `match` mechanic uses.

*Implementation detail, not product design:* movement is a deterministic seeded roll derived from the runtime,
turn, team and band, so a replay of the same committed state reproduces the same movement. The specific hash is
an implementation choice and is deliberately not elevated to a product decision.

### 17.12 Implemented content depletion

- One band exhausted for the account → **only that band becomes unavailable**. The other bands stay playable,
  and the withdrawn band is refused server side (`MARHALA_DIFFICULTY_UNAVAILABLE`) rather than quietly
  downgraded to an easier question.
- All three bands exhausted → the challenge ends as an explicit, safe terminal state:

  ```
  winner   = none
  endedBy  = content-exhausted
  ```

  **No `challenge.win` is awarded**, no repeated question is served, and the runtime does not freeze or error.
  The player-facing recap says so in product language (§17.14), never in runtime vocabulary.

### 17.13 Admin authoring — ✅ IMPLEMENTED & VERIFIED

- Authored through the **ordinary ContentItem form** — no المرحلة-specific editor, no separate answer editor.
- Selecting المرحلة reveals a **required** `صعوبة السؤال` field offering exactly **سهل / متوسط / صعب**, persisting
  the canonical value and never the Arabic label. Create and edit both hydrate correctly; a saved value outside
  the contract is surfaced to the author rather than silently defaulted.
- The backend refuses a missing or malformed band through the same predicate the runtime draw uses, so an item
  Admin accepts cannot be one the draw rejects. A client posting the Arabic label instead of the canonical value
  is refused.
- Catalog: Arabic **الصعوبة** badge, difficulty filtering, canonical ordering (سهل → متوسط → صعب, never
  lexicographic), and READY coverage counts per band. **Scope and difficulty filters compose independently.**
- The mechanic is only offered where the World's board actually plays it, which the server enforces
  (`CHALLENGE_TYPE_NOT_CONFIGURED_FOR_WORLD`) — the Admin UI reflects that rule rather than owning a softer copy.

### 17.14 Player-facing frontend — ✅ IMPLEMENTED & VERIFIED

**Shared screen** — the 4×4 board is the visual hero, not decoration around a trivia card:

- both team tokens physically present, readable when they share a tile, active team emphasised
- server-provided band availability, with a spent band shown as spent rather than hidden
- **risk-band landing previews** from the team's current tile, marking boosts, traps and the finish
- the question, the elected band and the server-owned countdown, with the board still visible
- possible-landing highlights while the question is open
- movement reveal, then **tile-by-tile** cosmetic replay, then the Boost/Trap reaction, then the final tile
- Finish state, a المرحلة-specific completion recap, and a distinct **content-exhausted** recap

**Phones** are input surfaces, not miniature boards: the active team elects the band and submits the answer, the
opposing team gets a waiting state, and **server authorization is authoritative** — the client's disabled state
is never the guarantee.

No second realtime provider, timer, or answer architecture was introduced; المرحلة routes through the existing
runtime renderer, the existing countdown, the existing command client and the existing completion registry.

### 17.15 Implementation verification notes

**An authorization defect was found by real local smoke and fixed.** Before the fix, any *connected* opposing
participant could invoke `choose-marhala-difficulty` or `submit-marhala-answer`, because the runtime only
required `connected-player` and the plugin did not check the submitter's team. Observed live: the opposing
phone successfully elected صعب for the team on the clock. The plugin now resolves the submitter's team from the
authenticated participant against the live roster and compares it with the mechanic's own active team; an
unidentifiable submitter is refused, not waved through. After rebuild, the same command returns
**`MARHALA_NOT_YOUR_TURN`** with runtime state unchanged. Covered by four regression tests, and the plugin spec's
harness now supplies a real submitter — it had been exercising a caller the runtime never produces.

**Latest verified gates** *(final local rollout, 2026-08-20)*

| Side | Result |
|---|---|
| المرحلة plugin units | **43/43** |
| المرحلة real-Mongo lifecycle integration | **24/24** |
| Backend unit suite | **167 suites / 1577 tests** |
| Exposure + الكومبو + القنبلة integration | **69/69** |
| Backend typecheck / build / lint | clean |
| Frontend suites | **79 files / 808 tests** |
| Frontend typecheck / production build / lint | clean |
| Runtime E2E smoke specs against the running stack | **3 green** |

**Real local smoke — ✅ VERIFIED LOCALLY.** Exercised through the actual product stack, not by invoking plugin
methods: rebuilt backend and frontend containers, the canonical ChallengeType, a real Match on a real board, the
real session-join flow, two real phone participants over Socket.IO, on-demand Easy/Medium/Hard selection, correct
and wrong answers, a server-driven timeout, Boost, Trap, reconnect mid-question, no-repeat across races, the
cross-ChallengeType exposure boundary, one-band depletion, all-band depletion, Finish, `challenge.win` awarded
once, Match result reconciliation, return to board, Admin runtime smoke and a live privacy inspection of the
participant projections (no accepted answers, no grading payloads reach a phone).

This classifies the mechanic as **implemented and verified locally**. It is **not** a deployed production state.

### 17.16 Local/dev rollout state — not repository or deployment state

⚠️ **Everything here is developer-machine runtime state.** No commit, no push, no deployment.

- Canonical `marhala` ChallengeType provisioned **idempotently** and `active` in the local catalog.
- Video Games board, applied through the Admin API so the full board policy ran:

  | Slot | Mechanic |
  |---|---|
  | `slot_1` | `read-your-opponent` |
  | `slot_2` | `closest` |
  | `slot_3` | `bomb` |
  | `slot_4` | `marhala` |

  Readiness: `blockers: []`, `warnings: []`.

- **The authoritative rule is still composition, not slot number** (§5.4). المرحلة occupies `slot_4` because that
  position happened to be free; nothing in the code treats `slot_4` as "the Signature slot".

### 17.17 Local smoke content — ⚠️ NOT PRODUCTION CONTENT

**19 local/dev fixtures**, every one stamped `metadata.source = local-dev-marhala-smoke-fixture`:

| Band | Items | | Scope | Items |
|---|---|---|---|---|
| easy | 7 | | GTA | 6 |
| medium | 6 | | كود | 4 |
| hard | 6 | | فيفا | 4 |
| | | | اوفرواتش | 5 |

All `ready`. Every Scope carries more than one band, deliberately — a Scope must never imply a difficulty. One
fixture is multi-compatible (المرحلة + القنبلة) purely to verify the per-ChallengeType exposure boundary at
runtime.

**They must not be described, promoted, or counted as production content.** The smoke owner account has now been
shown all 19, so that account sees `content-exhausted`; a fresh account still sees all 19 — which is the
permanent no-repeat rule (§5.5) behaving correctly, not a defect.

### 17.18 Remaining work

- ⚠️ **Production content** — author mechanic-native المرحلة questions across the Video Games Scopes and all
  three bands, enough to support repeated play under the permanent no-repeat rule (§5.5). **No fixed target
  number is approved**; quantity is a content-planning decision.
  *Related, but not the same work:* the 12-Scope expansion (§C.1) authored three **new** Video Games Scopes —
  `minecraft`, `god-of-war`, `resident-evil` — which are **not yet in the runtime** and whose authored content is
  RYO / Closest / الكومبو / القنبلة. Neither that content nor those Scopes provide المرحلة content; المرحلة needs its
  own banded authoring, and it will want the new Scopes once they are promoted.
- ⚠️ **Balance / playtest follow-up** *(observations from the smoke, no decision approved, nothing changed)*:
  1. Both completed smoke races finished in roughly **7 turns**.
  2. **Easy (1–2) currently looks strategically weaker** than Medium and Hard.
  3. Six forward boosts — **14 → 16 especially** — make the board fast and aggressive.
  4. **30s** felt fine for short smoke questions; it needs validating against real production prompts.
  5. The **V4 tile distribution remains a playtest configuration**.
- Remove the 19 dev fixtures once production coverage exists; optionally remove the local smoke admin account
  created for the rollout.
- Git commit / push / deployment — only when explicitly requested.
---

## 18. Taxonomy decisions *(product direction)*

### 18.1 Status

All three decisions below are 🟡 **APPROVED DIRECTION — NOT IMPLEMENTED**. The runtime catalog at `302bc37`
remains the implementation truth until a dedicated migration is approved and executed. **No World was
deleted, renamed, moved or altered while this roadmap was updated.**

### 18.2 Movies and Series stay separate Worlds

Movies and Series remain **two distinct Worlds**. Each carries both Arabic and international/foreign content:

- **Movies / الأفلام** — Arabic movies *and* international movies
- **Series / المسلسلات** — Arabic series *and* international series

**Explicitly rejected:** splitting screen content into a "Hollywood World" and an "Arabic World". Language and
cultural origin are handled by **Scopes and content organisation**, not by creating parallel Worlds for the
same medium.

*Remaining work:* Arabic Movies and Arabic Series scopes/content do not exist yet and are future authoring work.

### 18.3 General Knowledge → a Scope of عالم الالغاز — ⚠️ SUPERSEDED (2026-10-09)

> **SUPERSEDED by the Puzzles taxonomy replacement (§23.11, 2026-10-09).** General Knowledge / معلومات عامة must
> **not** become a Puzzles Scope: `PUZZLES_WORLD_NO_TRIVIA` wins, and the forward Puzzles taxonomy is exactly the
> six Scopes in §23.11. The legacy معلومات عامة **Scope inside Puzzles** is to be removed with the rest of the
> legacy taxonomy. The standalone معلومات عامة **World** is a separate question, is untouched by that decision,
> and keeps whatever status it has below. The direction recorded here is retained to explain past reasoning only.

🟡 **TAXONOMY / PRODUCT DIRECTION — NOT IMPLEMENTED.** Nothing has been merged, deleted, renamed or migrated.
معلومات عامة **still exists as its own draft World** in the runtime and remains the implementation truth.

The standalone **General Knowledge / معلومات عامة World** is a candidate for consolidation into
**عالم الالغاز** as a Scope, rather than remaining its own World.

Current runtime state: معلومات عامة exists as a **draft World** with its own scopes, *and* عالم الالغاز
already contains a distinct معلومات عامة scope. Consolidation would need to reconcile the two without losing
content.

Not implemented. Not scheduled.

---

## 19. Known debt & follow-up register

⚠️ All non-blocking. None of these gates the current baseline.

| # | Item | Class | Note |
|---|---|---|---|
| 1 | Plugin-invalid runtime can yield a snapshot with **no Match projection** | Hardening | `enrich` throws, the enricher registry catches and logs, and the client silently loses `snapshot.match`. The sweeper already avoids this class via `findStateById`. Surfaced during Performance Batch C. |
| 2 | Abandoned non-terminal Matches never expire | Product policy | Matches hold a challenge indefinitely. Batch E made them nearly free to sweep but deliberately does **not** end them. Needs a product decision, not an optimization. **مبارياتي / My Games (§L, §22) surfaces resumable Matches and derives resumability from `expiresAt` at read time, but does NOT change the underlying expiry policy — this debt is unchanged and unresolved.** |
| 3 | Music integration tests depend on ffmpeg/ffprobe | Test environment | The default integration container lacks both; the repo's own `media` compose profile exists to supply them. Tests are being run under the wrong profile. **Confirmed still present in the 2026-08-27 RC integration run (`music.integration-spec` red). Non-blocking; not RC-introduced.** |
| 4 | Manual AI test expects `503`, route documents `400` | Stale test expectation | `AdminAiGeneratorController.generateReviewed` never had the up-front guard; its own `@ApiResponse` documents 400. Needs an AI-module owner decision. **Confirmed still present in the 2026-08-27 RC integration run (`manual-question-architecture.integration-spec` red). Non-blocking; not RC-introduced.** |
| 5 | `participantMutation` and read handlers still return full snapshots as acks | Optional performance | The Batch A transform would cover them. |
| 6 | Session-command deadline path still fully persistence-backed (3 ops) | Optional performance | Holds committed *session* state but no runtime state, so it cannot use Batch B's hint API without its own freshness proof. |
| 7 | Per-snapshot content-scope lookups (2 ops per distinct World) | Optional performance | Purely to resolve display names that never change for a Match. Not viewer-sensitive, so safe to cache. |
| 8 | Compound `{status, currentChallenge.runtimeId}` index on `matches` | Optional performance | Measured: would cut the sweeper candidate scan from 118 examined docs to 39. Declined as a schema change taxing every Match write. |
| 9 | Two archived legacy ChallengeTypes retain **36 residual ready items** | Catalog hygiene | `mechanic-1785789172264` (12) and `mechanic-1785872224173` (24). Under the 2026-11-18 retention policy these are canceled-mechanic content: purge them with Admin permanent deletion (their only blockers are disposable history Matches) once the feature is deployed and the PO confirms. |
| 10 | **Production deployment smoke never executed** | Verification gap | **LOCAL rebuilt-stack verification: ✅ complete (2026-08-27).** The full stack was rebuilt from the current working tree and passed Final Release QA + Release Gate Cleanup (see "Where things stand — 2026-08-27", §K, §22). The remaining gap is a genuine **production deployment** smoke: nothing has been committed, pushed, or deployed, so no release-side result exists. Tracked as the open deployment items in §K; do **not** mark done from local evidence. |
| 11 | ~~**الكومبو has no production content**~~ | Resolved 2026-08-21 | Closed. الكومبو has **84 authored items across all 7 Anime Scopes** in the local/dev runtime — 12 per Scope, 3 per stage — and no item carries the old fixture stamp. What remains is not content: it is that none of it is committed or deployed (item 12). §16.4. |
| 12 | **الكومبو exists only in the local runtime** | Release gap | ChallengeType, Anime `slot_2` binding and content live on the developer machine. No commit, no push, no deployment. Reproducing this on any other environment currently requires re-running the rollout by hand. §16.4. |
| 13 | **One Clue still needs its Movies re-ownership** | Product | Anime `slot_2` was rebound to `combo`, so One Clue is no longer on the Anime board — but it is still a Shared Core mechanic rather than the Movies Signature §16.2 assigns it. Unchanged by the Combo work; simply now more visible. |
| 14 | **Bomb production content exists for Anime and Football only** | Product / content | Done for Anime (**60** items) and Football (**45** items) — **105 authored Bomb items with media** in the local/dev runtime. Still outstanding for every other World; the authored Video Games and Puzzles expansions are each blocked on **45 Bomb media items** before they can be promoted. Every Bomb item needs an image, so this stays a media-bearing effort. §16.1, §C.1. |
| 15 | ~~**The only Bomb content is 10 dev fixtures**~~ | Resolved 2026-08-21 | Closed — no item carries that stamp. The hygiene rule it expressed (dev fixtures must never be counted as coverage) still applies, and now applies only to the 19 المرحلة fixtures (item 20). |
| 16 | **Cross-World board migration unfinished** | Product / config | Only Anime carries Bomb, and only in the local runtime. Every other World still needs reconciling to Signature + RYO + Closest + Bomb, which is gated on content readiness rather than on effort. |
| 17 | **`MATCH_WITHOUT_RELATIONAL_CHALLENGE` outlived its design rule** | Stale validation | §3.1 superseded the Relational-minimum requirement, but match selection validation still emits this warning, so every three-World selection reports it. A warning rather than a blocker, so nothing is broken — but it now warns about a rule the design has dropped. |
| 18 | **Bomb implementation and its runtime data are uncommitted** | Release gap | The Bomb work is working-tree only: no commit, no push, no deployment. The ChallengeType, the fixtures and the Anime board binding are local runtime state that no other environment has. |
| 19 | **Three catalog counts still diverge from the documented baseline** | Catalog hygiene / verification | Narrowed on 2026-08-21: the الكومبو and القنبلة gaps are explained (authored Anime content, §C.1). Still unexplained against the 2026-08-18 baseline: `distributed-information` 213 → **0**, `one-clue` 549 → **288**, `top-5` 53 → **13**. `distributed-information` reaching zero means the Puzzles Signature currently has no content in this runtime at all. Not produced by the exposure, المرحلة or expansion work, and not attributed here — someone needs to decide whether the runtime or the baseline is wrong. |
| 20 | **المرحلة has no production content** | Product / content | The only content is 19 dev fixtures (`metadata.source = local-dev-marhala-smoke-fixture`), 7/6/6 across the bands. Authored coverage across the Video Games Scopes and all three bands is required before Video Games can ship, and the fixtures must then be removed. **No target quantity is approved.** §17.17. |
| 21 | **المرحلة exists only in the local runtime** | Release gap | ChallengeType, the Video Games `slot_4` binding, the fixtures and the exposure rows all live on the developer machine. No commit, no push, no deployment; reproducing this elsewhere currently means re-running the rollout by hand. §17.16. |
| 22 | **المرحلة balance is unvalidated** | Product / playtest | Smoke races finished in ~7 turns, Easy (1–2) looks strategically weak, and six forward boosts (14 → 16 especially) make the board fast. The V4 tile map is a playtest configuration. Observations only — **no balance change is approved**, and none was made. §17.18. |
| 23 | **Rollout leftovers on the developer machine** | Hygiene | The 19 المرحلة fixtures and the local `marhala-smoke@local.invalid` admin account created for the rollout smoke both exist only locally and should be removed once no longer needed. |
| 24 | **The Relational repeat-prevention exemption is unwired** | Product / design | §6.4 remains approved design, and `ContentItem.isReusableAcrossSessions` exists as a catalog field, but the exposure ledger (§5.5) never reads it. Harmless today — no Relational mechanic is registered — and it must be wired before one ships with reusable prompts. |
| 25 | **Six authored Scopes are not in any runtime** | Product / content rollout | Video Games (`minecraft`, `god-of-war`, `resident-evil`) and Puzzles (`patterns-sequences`, `lateral-thinking`, `visual-puzzles`) have committed taxonomy assets and authored content, but **no runtime Scope and no promoted content**. Each World is gated on its 45 Bomb media items first. Must not be described as implemented, active, Admin-visible, runtime-ready or DB-promoted. *(Was nine; Football's three were promoted on 2026-08-21.)* §C.1. |
| 26 | **Bomb media outstanding for two Worlds** | Content / media | 45 items each for Video Games and Puzzles — **90** media items — each needing production, subject-by-subject pairing (§5.6), attachment and manual product review before its World can be promoted. Video Games is the immediate next content phase (§20). *(Was 135 across three Worlds; Football's 45 are complete.)* |
| 27 | **The whole content expansion is local/dev only** | Release gap | **261** promoted items across **six** runtime Scopes (Anime 135, Football 126) and **90** media binaries exist on one developer machine. The push (`4fdab19`, `25141bd`, `fcf70ee`) carried **taxonomy, knowledge bases and tooling only** — not content documents, not `ai/output` packs (gitignored), not the media binaries under `uploads/question-assets/images/` (deliberately untracked). Reproducing the runtime state elsewhere means re-running the promotions. |
| 28 | **Historical gameplay runtimes that cannot be restored** | Data debt | At least six abandoned, non-terminal production runtimes lack `teamActionJson`, so plugin validation rejects every load (`INVALID_TEAM_ACTION_STATE`). Observed 2026-11-07. They are now past `expiresAt` and excluded from presence reconciliation (#42), and an unexpired one would be quarantined, not retried endlessly. They remain stored: repairing, closing or deleting them needs a separate, supervised decision. A registered RYO real-Mongo test confirms missing `teamActionJson` fails restoration without modifying the runtime; the identities and actual impact of the six later rearm failures are unknown and not linked by evidence. |
| 29 | **`faf6436` Render deployment failure remains unexplained** | Operational | On 2026-11-06 the `faf6436` auto-deploy was cancelled after 35m 37s and the manual deploy failed after 18m 42s ("Timed out"); the root cause was never established. Later deploys of `9b36835` and `0e9a445` built in ~1 min and completed startup in ~30 s. Startup diagnostics (#40) are now in production to localise the stage if it recurs. Non-blocking. |
| 30 | **Shared-answer overlap false positives** | Content Engine policy | Different facts can share one answer. Observed 2026-11-08: a READY «من أنا؟» club-identification item (Old Trafford / Red Devils / Ferguson clues), «which club ended Arsenal's 49-match unbeaten run» and «first Premier League champion (1992-93)» all answer Manchester United but test different facts. The current policy still raises actionable `POTENTIAL_OVERLAP` (`UNCERTAIN_FACTUAL_RELATIONSHIP`) for a shared answer with differing descriptions. That is safe, since reviewers can acknowledge it, but noisy. Future: distinguish shared answer identity from shared factual-question identity. Policy unchanged for now (§30.23.7). |
| 31 | **In-batch screening is directional (documented contract)** | Content Engine / documentation | Screening compares each candidate only with batch siblings screened before it (`seenBatchCandidates`), so a pair can first appear only on the later candidate (observed: Arsenal → 1992-93). An existing integration test asserts this (“no earlier sibling in its batch”). Approval revalidation also screens against approved, unpublished candidates, same job included, so whichever of the pair is approved second meets the overlap. Intended behaviour, not a defect; recorded so reviewers are not surprised. |
| 32 | **Content Engine Admin responsive debt** | UI | At 390 px the candidate-list badge row (`flex flex-wrap … shrink-0` in `content-engine-review-workspace.tsx`) cannot shrink, so it never wraps and `<main>` clips the deduplication badge. This has been the case since `65c4352`, before PR #48. On desktop, about 12 px of horizontal overflow comes from the Admin header's logout button and decorative background ellipses. Unrelated to the deduplication release. |
| 33 | **READY item reports `readiness: not_ready`** | Data / content integrity | Observed 2026-11-08 (read-only): the production READY «من أنا؟» item referenced in #30 has `status: ready` but `readiness.readiness: not_ready` with blocker `RAKKIBHA_STRUCTURE_REQUIRED`. Root cause not investigated; whether other items are affected is unknown. |
| 34 | **Startup deadline recovery and impact verification** | Gameplay lifecycle | Historical: every boot rearmed all non-terminal runtimes (44 of 50 for ≥7 days to 2026-11-08), and from 2026-11-07 ~15:35 UTC ten deadlines repeatedly exhausted six attempts, predating PR #47. A later deployment reported 35 of 41 rearmed, six unidentified rearm failures and a distinct deadline exhausting six attempts; their relationship to #28 is unproven. ✅ PR #62 selects the newest runtime before filtering terminal/expired state, locally verified and deployed as `26fd54c`. The latest supplied startup log shows clean scheduler bootstrap, but does not establish the outcome or player impact of those unidentified sessions. ⚠️ Production gameplay/reconnect and recovery-impact verification remain open; no historical data was repaired. |
| 35 | **Permanent mechanic deletion** | ✅ Merged (PR #68) · ✅ deployed (Render `b5fa23bf`, Vercel) · ⬜ Production-verified · ⬜ operator allowlist confirmed | §19.1. Replaces the `bb94504` lifecycle, which deleted shared content. Execution is fail-closed until `PERMANENT_DELETION_ADMIN_IDS` is set on Render (not confirmed). |
| 36 | ~~**Combo captain policy undecided**~~ | Resolved 2026-11-16 | Approved and implemented (§16.11): the question holder answers and owns تثبيت / كمل; كسر الكومبو stays open to any connected opponent. |
| 37 | **`player-catalog` integration suite fails (9 tests)** | Working-tree debt | World activation returns 400 in `test/integration/player-catalog`. Traced to uncommitted World Readiness work in the working tree, not to committed code or to §16.11. Must be resolved with that work, before it is committed. |
| 38 | **Global captain + Timer Experience need physical-device QA** | Verification gap | Deployed to Production 2026-11-16 (`98ee362`). Both pass their automated gates, and the release alone passes the full real-Mongo suite; global captain also passed a rendered screenshot pass (360/390 phones, 720p/1080p screens). Neither has been checked on real phones and a real room screen, including countdown sound on a real TV browser. |
| 39 | **Lobby too wide on phones when the join QR is shown** | UI (pre-existing) | The join-code row (seven `w-11` tiles + gaps + card padding ≈ 392 px) sets the single-column width, so the host lobby overflows by ~50 px at 360 px and ~20 px at 390 px. Unchanged from `HEAD`; found during the captain visual pass. |
| 40 | **Countdown warning and critical share one icon** | UI (deferred — UI freeze) | Colour, the stage beat and the digits distinguish them, but under reduced motion on the compact chip the two differ by colour alone. Visual change deferred to the Challenge Page redesign. |
| 41 | **Bomb submission reliability physical-device verification** | Verification gap | F1–F3 (dead connection, device-clock skew, stale-retry reporting) were locally verified, merged in PR #59 (`c4181e0`) and included in Vercel Production `235cf6f`. Physical-device and real-network confirmation remains outstanding; no Production gameplay result is implied. |
| 42 | **Bomb answer aliases** | Content | Bomb matches answers exactly after normalisation (`bomb-gameplay.plugin.ts`): partial names, transliterations and Arabic-Indic digits are judged wrong. Content/alias review, separate from transport; tolerant matching stays off. |
| 43 | **Deadline retry classification** | Gameplay reliability | Deterministic invalid states and transient failures still share bounded retry behavior; classify safely without masking active-game failures. No historical runtime repair is authorized by PR #62. |
| 44 | **Exposure observer after transaction** | Gameplay reliability | Exposure recording follows the runtime transaction; a crash between commit and observer/reconciliation remains a window to evaluate and recover. |
| 45 | **Integration test process handles** | Test infrastructure | PR #62 real-Mongo suites passed with Jest `--forceExit`; investigate outstanding test-process handles. |
| 46 | **Production Quick Review publication smoke** | Verification gap | Authenticated approval → canonical READY has not been independently exercised in Production; deployment is not proof that eligible content exists or is playable. |
| 47 | **Production recovery / multi-device smoke** | Verification gap | PR #62 backend health and startup are verified, but real gameplay, Fair-Start and reconnect across devices and the impact on unidentified sessions remain unverified. |
| 48 | **Historical Football DRAFT inventory** | Content / release | Existing Football DRAFT items were not promoted by PR #61; inspect readiness and seek separate authorization for canonical promotion. |
| 49 | **GitHub `main` ahead of the deployed backend** | Release gap | Render serves `b5fa23bf`; `main` is `b7cb89de`. The only backend difference is PR #75, the **product-approved** symmetric RYO payoff (§6.1), merged but not yet deployed. Do not redeploy `main` until #50 is fixed, the gameplay/scoring regressions pass and the backend deployment is explicitly authorized. |
| 50 | **Tutorial outcome test fails on `main`** | Regression (known) | `backend/src/modules/world-content/domain/mechanic-tutorial.policy.spec.ts` › *tutorial outcome derivation › loses a point only on a failed steal* fails on `main` and on the tested merged tree, passes on the deployed backend line: the RYO tutorial outcome derivation still encodes the previous payoff and must be aligned with the approved §6.1 matrix, with the outdated expectations updated. Recorded, not repaired. |
| 51 | **Top 5 launch race on final-player removal** | Gameplay reliability | Removing the final player of a team can make rotation construction fail after the persistent turn mutation, outside the launch compensation. Predates Phase 1; correction and a real-Mongo regression test deferred. |
| 52 | **Music `first-note` tutorial missing** | Content / tutorial | The 20th World-specific tutorial: needs an audio asset and tutorial audio-playback support. The endpoint returns `data: null` (no fallback leak). |
| 53 | **Combo tutorial polish** | UI | Third-question display and the stage-four label need polish; the 4-stage tutorial is published and works. |
| 54 | **Phase 1 Readiness / Match Parity archived** | Release gap | 📦 Archived: 43 entries preserved and recovery-verified; **not merged, not deployed, not ready for integration** until the review follow-ups are resolved (full real-Mongo rerun on the final tree, split commits, roadmap entry). |
| 55 | **ركّبها paused; بدليل واحد design not approved** | Product / owner hold (2026-12-17) | ⚠️ ركّبها (`rakkibha`) is paused by the owner (§32) and بدليل واحد (`one-clue`) has no approved design (§16.2). Nobody touches either — no change, redesign or move to the challenge lobby — until the owner decides. Both keep the old preflight. Marked in code by `PAUSED_CHALLENGE_KEYS` (`frontend/src/features/live-game-session/match/lobby-challenges.ts`), with a test that keeps it apart from the lobby list. |

### 19.1 Permanent mechanic deletion — ✅ MERGED (PR #68) & DEPLOYED (Render `b5fa23bf`, Vercel) · ⬜ PRODUCTION VERIFICATION PENDING

> **Status 2026-11-20:** the text below was written on 2026-11-18 when the work was local and in review; it is kept
> as the implementation record. Deployment does not prove Production use: no Production deletion has been verified,
> and the operator allowlist `PERMANENT_DELETION_ADMIN_IDS` is not confirmed on Render (without it, execution is
> refused).

Design approved 2026-11-09; implementation required by the Product Owner 2026-11-18. *Historical note:* the
`bb94504` lifecycle hard-deleted a mechanic **and every item compatible with it, shared items included**, and the
shipped "remove mechanic from World" release flow deleted that World's items — both contradicted this section and
both are retired.

**Implemented (`WorldContentDeletionService`, world-content):**
- One preview → confirm flow for **World, Scope, mechanic, ContentItem**, and **Detach from World** (binding only;
  mechanic and questions untouched). Archive/disable stays the existing status edit.
- **Cascades:** mechanic → its exclusive ContentItems (global), bindings, scoped tutorials, scope exclusions,
  exposure rows; **shared items are kept** and only lose the mechanic; production mechanics are tombstoned.
  Scope/World → everything they own (content never crosses Worlds). Global mechanics are never touched by
  World/Scope deletion.
- **Impact preview** counts every affected record, shared content preserved, Matches (live / abandoned /
  finished), content-engine jobs and publications, legacy references, and ACTIVE Worlds left incomplete.
- **Stale-preview protection:** the plan is recomputed inside the transaction; a different fingerprint →
  `409 DELETION_PREVIEW_STALE`, nothing changed.
- **Race safety (resolves the Match-creation dependency):** a per-World fence (`world_content_fences`) written
  first by both deletion and Match creation (`MatchCreationFence`; validation + insert now run in one fenced
  transaction). Proven by a concurrent create-vs-delete integration test.
- **Historical sessions (resolved by the disposable-history policy):** a **live** Match always blocks; abandoned
  Matches (session ended/expired) and finished history that cannot stand alone block only until the operator
  ticks "remove disposable test history", which deletes those Matches, their runtimes and reservations in the
  same transaction. The `exposed` no-repeat ledger is kept for surviving content.
- **Media ownership (resolved by deferral):** ContentItem media is never deleted; URLs left unused are reported
  in the result and audit row. Record-owned single uploads (icons, banners, fallback, Scope image) are discarded
  after commit only if nothing else references them (also fixes the World-icon leak).
- **Shared content / World detach never deletes questions:** enforced by the cascade rules above.
- Running content-engine jobs and legacy references block; engine records are kept as provenance.
- **Audit + idempotency:** `admin_deletion_log` row written inside the transaction; a repeated `requestId`
  returns the stored result.
- **Authorization (safety review 2026-11-18):** permanent deletion is **fail-closed** — only user ids in
  `PERMANENT_DELETION_ADMIN_IDS` may execute it (unset = nobody; previews stay visible to Admins with
  `actorMayExecute: false`). Detach (binding only) stays an Admin action. No SYSTEM_ADMIN role exists; **who is on
  the list is a Product Owner decision** and the list must be set before the feature is usable after deployment.
- **Live re-reading mechanics:** deleting a ContentItem is blocked while a live المرحلة or Moving XO Match in its
  World can re-read items by id mid-game. World deletion also captures items owned through its Scopes.
- **Browser QA (local, isolated data, headless Chromium):** World/Scope/mechanic previews, shared content preserved
  (2 shared items survived مين أقرب's deletion), real Detach (bindings 4→3, questions unchanged), abandoned-Match
  purge gating, stale refusal with re-confirmation, mobile 390 px without overflow.
- **UI:** one `PermanentDeletionDialog` for all entry points; no typed-name confirmation; irreversibility,
  shared-preserved and blockers shown; history-purge checkbox when relevant.

**Remaining decisions:** who is on `PERMANENT_DELETION_ADMIN_IDS` (or a dedicated role instead); whether detaching
from an ACTIVE World should be refused (today: allowed with an "incomplete board" warning, as the retired release
flow allowed; reversible by re-binding).

---

## 20. Recommended next phase

**Ship the pre-deploy release candidate.** The RC is ✅ **READY — PRE-DEPLOY** (§K, §L, §22): implemented and
locally verified, but entirely in the working tree with no commit, push, or deployment. That release sequence is
the immediate next phase and takes precedence over the content workstreams below.

1. **Scoped RC Git commit** — commit only the reviewed product release boundary (§22 include list, which **includes**
   `normalize-digits.ts` + its test as RC Auth support); exclude the concurrent Bomb/Marhala WIP + media-probe
   scripts and the local AI/tooling artifacts (§14/§22).
2. **Git remote push.**
3. **Production deployment.**
4. **Production deployment smoke** on the deployed stack (§19 item 10).
5. **Real-latency Loader / Skeleton / Toast visual check** (the local environment is too fast to show these — §22).
6. **Real multi-device QR / reconnect smoke** (controller + phones).
7. **Resume + completed-Match Replay browser E2E.**
8. **Final post-deploy roadmap reconciliation** — record the production verification and flip the §K deployment items.

Only **after** this release is accepted does the roadmap return to the content/game workstreams below. Nothing
in this release changes them.

### Content phase that follows the release — Video Games Bomb Media Wave

The previous phase — the Football Bomb media wave — is **complete**: media produced, a mapping defect caught and
repaired, product review passed, and the three Football Scopes promoted and verified in the local/dev runtime
(§C.1). Two of the four expansion Worlds are now in; the same gate stands in front of the remaining two, and it
is still media rather than authoring or engineering.

Immediate phase — **45 Bomb media items** for the authored Video Games Scopes:

| Scope | Bomb items needing media |
|---|---|
| `minecraft` | 15 |
| `god-of-war` | 15 |
| `resident-evil` | 15 |
| **Total** | **45** |

⚠️ **None of these three Scopes exists in the runtime yet** — they are authored and their taxonomy is pushed,
nothing more (§19 item 25).

Then, in order:

1. **Video Games Bomb media — 45**, paired subject by subject and never by position (§5.6) → manual product review
2. Create/reuse the 3 Video Games runtime Scopes, promote their approved content → runtime smoke per mechanic
3. **Puzzles Bomb media — 45** → manual product review → local/dev promotion
4. Only then: final Shared Core / board reconciliation, driven by complete coverage rather than by effort

⚠️ **This is content and media progression, not board migration.** Anime and Football boards reaching the target
composition covers those two Worlds and nothing else.

Two cheap things worth clearing alongside: the stale `MATCH_WITHOUT_RELATIONAL_CHALLENGE` warning (§19 item 17),
and getting the Bomb, الكومبو and المرحلة implementation work committed so it stops being local-only (§19 items
12, 18, 21 and 27). `distributed-information` currently having **zero** content in this runtime (§19 item 19)
needs resolving **before** Puzzles is promoted — it is the Puzzles Signature, and a Puzzles promotion on top of
an empty Signature catalog would be promoting half a World.

### Running alongside — المرحلة close-out

The Video Games Signature is implemented and verified locally (§17); what remains is not engineering:

1. Author **production** المرحلة content across the Video Games Scopes and all three bands — enough to sustain
   repeated play under the permanent no-repeat rule (§5.5). No target quantity is approved; that is a
   content-planning decision.
2. Playtest with real production-quality prompts, then decide on balance: race length, Easy's value, the six
   forward boosts, and the 30s clock (§17.18). Nothing about the V4 map or the timer changes without that.
3. Delete the 19 dev fixtures, and the local rollout smoke account, once neither is needed.
4. Commit / push / deploy only when explicitly requested — everything from this work is still working-tree and
   local-runtime state.

### Also newly settled — the permanent no-repeat rule

§5.5 is implemented and verified across all eight content-backed mechanics, which changes one planning
assumption: **content depth is now a hard requirement per account, not a nice-to-have.** An account that plays a
mechanic repeatedly will eventually exhaust it and see an honest `content-exhausted` outcome rather than a
repeat. Any per-mechanic content target should be set with that in mind.

---

## 21. Question Craft Authoring System & Multimodal Presentation (2026-08-24)

### 21.1 Canonical Product Decision: Question Craft Adoption
✅ **ADOPTED AS MANDATORY AUTHORING WORKFLOW.**

All future Akwaan question authoring across all Worlds and mechanics must enter through the **Question Craft** system. Content design begins with player interaction shapes rather than raw trivia facts:
- **Interaction First:** "What question shape/interaction is fun to play under this mechanic?" → Find a fair, recognizable, defensible canonical fact.
- **7-Step Authoring Flow:**
  1. Global Question Craft (`QUESTION-CRAFT.md`)
  2. Question Archetype Selection (`QUESTION-ARCHETYPES.md`)
  3. World Palette Guidance (`WORLD.md`)
  4. Scope & Knowledge Guidance (`SCOPE.md` + `KNOWLEDGE.md`)
  5. Mechanic Compatibility (`MECHANIC-COMPATIBILITY.md`)
  6. Batch Variety Review (`BATCH-VARIETY.md`)
  7. Factual, Answer & Zero-Leakage QA (`akwaan-content-qa/SKILL.md` + `validate_question_craft.py`)

### 21.2 The 4 Canonical QA Gates
Proven across 3 authoring playtests and codified in `.agents/skills/akwaan-content-qa/SKILL.md`:
1. **Scope-Native Alignment:** Knowledge targets must authentically belong to the selected Scope, not merely the overarching World.
2. **Unique-Answer Defensibility:** Every item must point deterministically to exactly one defensible answer; `acceptedAnswers` cannot be used to patch an ambiguous prompt.
3. **Media Earns Its Place:** For `IMAGE` and `AUDIO` items, the media asset must carry the core gameplay challenge. Prompts must not leak the answer via nicknames or giveaways.
4. **Difficulty Trust:** For risk-choice mechanics (e.g. Marhala), difficulty labels must be genuinely calibrated (Hard = deeper recognizable fandom knowledge, not obscure wiki minutiae or bad wording).

### 21.3 Multimodal Bomb Content Presentation
✅ **IMPLEMENTED, COMMITTED, PUSHED & PRODUCTION DEPLOYMENT VERIFIED.**
- **Presentation Modalities:** Backend and frontend support `none` (Text-Only), `image`, and `audio` using the canonical generic `ContentItem.media` schema.
- **Continuous Clock Invariant:** Server-authoritative continuous team clock, turn transfer on correct answer, skip penalty (-5s) keeping active team, and scoring remain 100% untouched.
- **Media Invariant:** Reuses existing generic `ContentItem` media; zero second discriminators or Bomb-specific media schemas. Backward compatible with legacy image items.
- **Authoring Guidelines:** Text prompts are concise (<70 chars advisory target); audio intents target 3–5 second recognizable clips with zero vocal answer leakage.

### 21.4 Authoring Playtest Evidence (48/48 Approved)
Completed three distinct authoring playtests validating the Question Craft architecture across mechanics and modalities:
- **Playtest 01 (Football × Bomb):** 15 items across Premier League, Champions League, and World Cup (15/15 `HUMAN_PRODUCT_APPROVED`). Proved rapid text + image variety.
- **Playtest 02 (Music × Bomb):** 15 items across Saudi, Gulf, Arabic, and International Music (15/15 `HUMAN_PRODUCT_APPROVED`). Proved audio-native intents (3–5s clips), real names, and duets.
- **Playtest 03 (Video Games × Marhala):** 18 items across GTA (3 Easy, 3 Medium, 3 Hard) and Minecraft (3 Easy, 3 Medium, 3 Hard) (18/18 `HUMAN_PRODUCT_APPROVED`). Proved Question Craft coexists with calibrated risk-choice difficulty ladders and zero collision against approved R2.2.

⚠️ **Status Discipline:** These 48 items are **authoring review playtest deliverables**; they are **NOT** runtime catalog coverage, not DB-promoted, not media-retrieved, and not deployed.

### 21.5 Repository, Git, and Public Deployment State
- **Question Craft Authoring System & Knowledge Assets:** ✅ **COMMITTED & PUSHED** (`1f497eb` — `.agents/skills/akwaan-content`, `.agents/skills/akwaan-content-qa`, `ai/.opencode/knowledge/architecture/*`, 12 World palettes, `validate_question_craft.py`).
- **Multimodal Bomb Implementation:** ✅ **COMMITTED & PUSHED** (`dcc0ff4` — Backend policy & runtime snapshot, Frontend typography & audio components, comprehensive unit tests).
- **Public Frontend (Vercel):** ✅ **DEPLOYED & VERIFIED** (`https://akwaan-frontend.vercel.app` — deployed bundle chunk `5497-9914ec7d99185ce7.js` verified containing `BombItemAudio`, `BombItemText`, `BombItemImage`, and audio playback controls).
- **Public Backend (Render):** ✅ **DEPLOYED & VERIFIED** (`https://akwaan-api.onrender.com` — `/health` returns `200 OK` `{"status":"ok","database":"connected"}`, `/worlds` returns active playable worlds).
- **Production Content State:** ✅ **30 QUESTION CRAFT BOMB R1 ITEMS PROMOTED TO REAL PRODUCTION** (15 Football R1 across PL/CL/WC + 15 Saudi League R1; 19 Text, 11 Image across 4 Scopes; resolved via canonical slug architecture).
- **Production Catalog Baseline:** **491 Total Production ContentItems** across **34 Scopes** (9 Worlds); **120 Total Bomb items** (19 Text-Only, 101 Image, 0 Audio).
- **Production Smoke State:** ✅ **PUBLIC TEXT + IMAGE BOMB VERIFIED** (Text Bomb and Image Bomb items verified on live public production across Football R1 and Saudi League R1).
- **Audio Bomb Status:** ⚠️ **AUDIO BOMB PRODUCTION SMOKE STILL PENDING FIRST APPROVED AUDIO PACK** (0 Production Bomb Audio items; runtime capability deployed; audio catalog content smoke pending future promotion).
- **Git State:** ✅ **PUSHED TO MAIN** (`origin/main` level with `HEAD`).
- **Deployment State:** ✅ **PUBLIC PRODUCTION DEPLOYMENT VERIFIED** (Vercel + Render live and verified).

### 21.6 Football × Bomb Question Craft R1 — Production Promotion
✅ **RECOVERED, PROMOTED TO REAL PRODUCTION, MEDIA ENRICHED, AND PRODUCTION SMOKE VERIFIED.**

- **Source / Git:** ✅ Canonical R1 source pack (`ai/scripts/data/bomb-football-question-craft-r1.source.json`) sanitized of environment-specific ObjectIds and registered as milestone `football-bomb-r1` in canonical `ai/scripts/promote_approved_content.py`.
- **Approved Batch Promoted:** 15/15 approved items across 3 Scopes:
  - **Premier League (5 items):** 3 Text (`bomb-prod-fb-pl-001`, `002`, `004`), 2 Image (`003` Wenger, `005` Wolves).
  - **Champions League (5 items):** 3 Text (`bomb-prod-fb-cl-001`, `003`, `004`), 2 Image (`002` UCL trophy, `005` Allianz Arena).
  - **World Cup (5 items):** 3 Text (`bomb-prod-fb-wc-001`, `003`, `004`), 2 Image (`002` Croatia kit, `005` France rooster).
- **Modality Breakdown:** 9 Text-Only items, 6 Image items, 0 Audio items.
- **Production Media Ingest:** ✅ 6/6 WebP images uploaded to Cloudflare R2 bucket `akwaan-beta-media` under `question-assets/images/`. HTTP 200 and `image/webp` verified both directly on R2 CDN (`https://pub-6db8177278dd4bffacfc18c1307f7b7e.r2.dev`) and through the production backend (`https://akwaan-api.onrender.com/uploads/...`).
- **Production DB Promotion:** ✅ 15/15 items promoted to live Production database via canonical `promote_approved_content.py` using slug-based resolution (`slug=bomb` -> production ID `6a88fe367bdd34f0795233a9`). All items carry source marker `bomb-football-question-craft-r1:*` and status `ready`. Zero scope creation, zero deletes.
- **Idempotency:** ✅ Verified via second dry-run (15/15 `EXISTS_IDENTICAL`, 0 proposed writes).
- **Public Text Bomb Smoke:** ✅ Verified on live production runtime (no missing-image box, prominent text question, Arabic answer normalization, continuous team clock, turn transfer, -5s skip penalty).
- **Public Image Bomb Smoke:** ✅ Verified on live production runtime (R2 image delivery, correct visual render, media-native prompt, accepted answer matching).
- **Historical Root Cause & Note:** An earlier attempt only hit local runtime because legacy `promote_football_bomb_r1.py` hard-coded local Mongo ObjectIds. The promotion tooling has been corrected to use canonical slug resolution in `promote_approved_content.py` with full safety guards and unit test coverage.
### 21.7 Music World & Scopes — Production Taxonomy Provisioning & Reconciliation

> **§25 is the authoritative Music rollout section, and §25.10 is the current
> release answer.** This subsection records only how the Music *taxonomy* got
> from its first provisioning to the canonical slugs now live, and deliberately
> does not restate the content, media or activation history.

#### Historical Implementation (2026-08-24 Provisioning Record)

Reported at the time, for the 4-scope taxonomy as it stood then. **Historical —
none of the slugs, ObjectIds or statuses below describe Production today.**

- **Authorization:** Approved Akwaan World §3 / §4 (`music` / `الأغاني`) and the 4 canonical scopes as authored at the time.
- **World:** `music` (`الأغاني`, ObjectId `6a8ca5af45494d8b8490b1e1`, status: `draft`).
- **Scopes (as reported):**
  - `saudi-music` (`Saudi Music`, ObjectId `6a8ca5b045494d8b8490b1ee`, status: `draft`)
  - `gulf-music` (`Gulf Music`, ObjectId `6a8ca5b145494d8b8490b1fc`, status: `draft`)
  - `arabic-music` (`Arabic Music`, ObjectId `6a8ca5b345494d8b8490b20a`, status: `draft`)
  - `international-music` (`International Music`, ObjectId `6a8ca5b445494d8b8490b218`, status: `draft`)
- **Tooling & Plan Hash:** canonical `ai/scripts/provision_music_taxonomy.py`, deterministic plan hash `fe8093f6f2d1cffe6cc5f16c47eeb193571e2af015f007880683dc15ec9fbb09`.
- **Idempotency:** verified at the time (`EXISTS_IDENTICAL` across World and all 4 Scopes; 0 proposed writes).

⚠️ `arabic-music` was **superseded** by `egyptian-music` in the approved forward
taxonomy (§25.1) and is not a live Scope.

#### Taxonomy Drift Observed (2026-09-03 Audit)

A read-only Production audit found the live taxonomy no longer matched that
record: the Scopes under `music` carried **generated slugs and different
ObjectIds** — `scope-1788035498763`, `scope-1788035521371`,
`scope-1788035526998` and `songs` — so neither the historical slugs nor the
historical ObjectIds resolved. The provisioning record above had stopped
describing the runtime.

#### Current Production Taxonomy (reconciled 2026-09-03)

The drifted Scopes were updated in place to the canonical forward taxonomy. This
is what Production carries now, and it agrees with §25.1 and §25.6:

- `saudi-music` → أغاني سعودية (ObjectId `6a9341ae9da851231e2bdc71`)
- `gulf-music` → أغاني خليجية (ObjectId `6a9341c49da851231e2bdcb5`)
- `egyptian-music` → أغاني مصرية (ObjectId `6a9341c99da851231e2bdcf8`)
- `international-music` → أغاني أجنبية (ObjectId `6a9341f29da851231e2bdd82`)

Old generated slugs (`songs`, `scope-*`) no longer resolve. The reconciliation
run, its idempotency evidence and its purity checks are recorded once, in
**§25.6**; the released end state — World `active`/`ready`, content, media and
gameplay smoke — is **§25.10**.

### 21.8 Saudi League × Bomb Question Craft R1 — Direct Production Promotion
✅ **HUMAN PRODUCT APPROVED, MEDIA ENRICHED, DIRECTLY PROMOTED TO REAL PRODUCTION, AND SMOKE VERIFIED.**

- **New Canonical Content Workflow:** Fresh authoring $\rightarrow$ QA $\rightarrow$ Human Product Approval $\rightarrow$ Media enrichment $\rightarrow$ Production dry-run $\rightarrow$ DIRECT Production promotion $\rightarrow$ Idempotency verification $\rightarrow$ Public smoke. (Local DB is optional for isolated technical tests only; it is NOT a mandatory staging hop).
- **Approved Batch Promoted:** 15/15 approved items for Saudi League (`saudi-league` / `scope-1785790461277` under `football` / `6a6e46a747bc63bdaf2e3800`):
  - **10 Text-Only Items:** `bomb-prod-fb-spl-001` (Al-Ettifaq nickname), `002` (Ruben Neves first name), `004` (Fathi Al-Jabal & Al-Fateh), `005` (Mohammad Al-Deayea nickname), `007` (Yasser Al-Qahtani career path), `008` (Derby Al-Qassim), `009` (Omar Al-Somah nationality), `011` (Al-Taawoun moniker), `013` (Majed Abdullah one-club career), `014` (Riyad Mahrez transfer from Man City).
  - **5 Image Items:** `003` (Al-Jawhara Stadium, `football_spl_al_jawhara_stadium.webp`), `006` (Al-Shabab crest/identity partial visual, `football_spl_al_shabab_crest_crop.webp`), `010` (N'Golo Kanté in Al-Ittihad kit, `football_spl_ngolo_kante.webp`), `012` (Jorge Jesus touchline context, `football_spl_jorge_jesus.webp`), `015` (Kingdom Arena covered stadium, `football_spl_kingdom_arena.webp`).
- **Media QA & Ingest:** ✅ 5/5 WebP images generated, reviewed for zero text leakage, and uploaded to Cloudflare R2 bucket `akwaan-beta-media` under `question-assets/images/`. HTTP 200 and `image/webp` verified on both R2 CDN (`https://pub-6db8177278dd4bffacfc18c1307f7b7e.r2.dev`) and backend proxy (`https://akwaan-api.onrender.com/uploads/...`).
- **Production DB Promotion:** ✅ 15/15 items promoted directly to live Production database via canonical `promote_approved_content.py` using milestone `saudi-league-bomb-r1` and source marker prefix `bomb-saudi-league-question-craft-r1:*`. All items carry status `ready` and zero readiness blockers. Zero scope creates, zero deletes, zero board mutations.
- **Idempotency:** ✅ Verified via second dry-run (15/15 `EXISTS_IDENTICAL`, 0 proposed writes).
- **Public Text Bomb Smoke:** ✅ Verified on live production runtime (presentation, normalized Arabic matching, continuous team clock, turn transfer, -5s skip penalty).
- **Public Image Bomb Smoke:** ✅ Verified on live production runtime (R2 media delivery, responsive mobile framing, zero answer leakage, answer matching).
- **Production Catalog Recount:**
  - **Saudi League Scope:** 33 total items (18 legacy + 15 Bomb [10 Text, 5 Image]).
  - **Global Production Catalog:** 491 total ContentItems across 34 Scopes.
  - **Global Production Bomb Catalog:** 120 items (19 Text-Only, 101 Image, 0 Audio).
- **Audio Bomb Status:** ✅ **0 Production Audio Bomb items** (Audio capability active; audio content promoted without Audio Bomb violations).

### 21.9 Active-World Scope Expansion — Production Taxonomy Provisioning
✅ **PRODUCTION TAXONOMY PROVISIONED (6 APPROVED SCOPES ACROSS VIDEO GAMES & PUZZLES).**

- **Authorization:** Approved 12-Scope expansion plan (§C.1) for active playable Worlds.
- **Scopes Provisioned in Production:**
  - **Video Games (`video-games` / `world-1785784447249` / `6a70e8820f201ac138fa4f8b`):**
    - `minecraft` (`ماينكرافت`, ObjectId `6a8def5d6465112df8e64540`, status: `active`)
    - `god-of-war` (`قود اوف وار`, ObjectId `6a8def5f6465112df8e6454e`, status: `active`)
    - `resident-evil` (`ريزدنت إيفل`, ObjectId `6a8def616465112df8e6455c`, status: `active`)
    - *Scope Count:* 4 $\rightarrow$ **7 Scopes**
  - **Puzzles (`puzzles` / `world-1786388973542` / `6a7a21fd4cfb4a6a8738d5ed`):**
    - `patterns-sequences` (`أنماط ومتتاليات`, ObjectId `6a8def626465112df8e6456a`, status: `active`)
    - `lateral-thinking` (`تفكير جانبي`, ObjectId `6a8def646465112df8e64578`, status: `active`)
    - `visual-puzzles` (`ألغاز بصرية`, ObjectId `6a8def656465112df8e64586`, status: `active`)
    - *Scope Count:* 5 $\rightarrow$ **8 Scopes**
- **Taxonomy Provisioning vs Content Readiness:** ⚠️ **Taxonomy nodes created only; Content count = 0 each.** Empty scopes are not drawn during matches; Video Games and Puzzles continue to play existing ready content without regression. Zero board mutations, zero World status changes.
- **Content Policy:** Old local-only expansion batches will NOT be migrated into Production merely to populate these Scopes. Fresh content will follow canonical Question Craft authoring $\rightarrow$ QA $\rightarrow$ Human Product Review $\rightarrow$ Direct Production promotion.
- **Tooling & Idempotency:** Executed via canonical `ai/scripts/provision_active_world_scopes.py` with plan hash `66840ed331344e33478610348f0ad8169cabea554af144857c2eb2e4a0e0c46c`. Idempotency verified on second dry-run (6/6 `EXISTS_IDENTICAL`, 0 proposed writes).

### 21.10 Marhala Multimodal Question Presentation
✅ **IMPLEMENTED & VERIFIED AT SOURCE / LOCAL RUNTIME.**

- **Capabilities Supported:** Full end-to-end support for `none` (Text-Only), `image`, and `audio` question presentation in المرحلة (Marhala).
- **Canonical Media Model Reused:** Reuses existing generic `ContentItem.media` schema (`type`, `assets[0].url`, `assets[0].altText`). Zero Marhala-specific media schemas or parallel storage pipelines.
- **Backend Hydration & State Machine:**
  - `marhala-question-source.ts` retains and normalizes canonical media into `MarhalaRuntimeQuestion`.
  - `marhala-gameplay.plugin.ts` serializes only player-visible media (`type`, `url`, `altText`) into `questionMediaJson`.
  - **Zero Answer Leakage:** Authoring metadata, `acceptedAnswers`, and private evidence are strictly excluded from public state projections.
  - Advancing turns or completing questions clears active media from the projection.
- **Frontend Presentation Model:**
  - `marhala.presentation.ts` parses `questionMediaJson` into typed `view.media`.
  - `MarhalaQuestionImage` renders responsive mobile/screen images with loading skeletons and graceful error fallbacks.
  - `MarhalaQuestionAudio` renders accessible audio controls (play/pause toggle, restart/replay button, and non-blocking error states).
  - Both shared screen and phone answer surfaces render multimodal assets alongside prompt text.
  - Reconnecting restores active question media seamlessly; audio playback is treated as local presentation without artificial server-side timer delays.
- **Invariant Guarantees (No Gameplay Semantics Changed):**
  - Continuous movement ranges (Easy 1–2, Medium 2–4, Hard 4–6) remain untouched.
  - 16-tile serpentine board, Boosts, Traps, and destination safety remain 100% unchanged.
  - Risk-choice pre-question difficulty election invariant preserved.
  - Canonical Arabic answer normalization and scoring remain identical.
- **Test Matrix:** ✅ 88 backend Marhala tests PASS; ✅ 150 frontend Marhala tests PASS (238 total, 0 failures).

### 21.11 Marhala Batch 01 (Video Games Multimodal) Release Closure & Authoring Pipeline
✅ **PROMOTED TO PRODUCTION, MEDIA INGESTED TO R2, POST-WRITE IDEMPOTENCY VERIFIED, AND PRODUCTION SMOKE PASSED.**

- **Approved Batch Summary:** 36 items across 4 Video Games scopes (`gta`, `fifa`, `call-of-duty`, `overwatch`), exactly 9 items per scope (3 Easy, 3 Medium, 3 Hard). Modality mix: 24 Image, 7 Audio, 5 Text.
- **Canonical Authoring Rules Persisted:**
  - **Authentic Blank-Card Composition:** FIFA player-recognition questions (`مين هذا اللاعب؟`) must use clean blank-card shells composed from authentic cards. No blur, censor bars, 2D inpainting, or synthetic overlays.
  - **Difficulty Calibration:** Easy Gold cards keep nationality visible; Hard Icon/Special cards hide nationality to test gameplay/stat profile. Rating, position, and 6 face stats remain 100% intact and aligned.
  - **Event Visual Truth:** Neutral prompt (`وش اسم هذا الحدث؟`) + verified promo card visual. `WRONG_EVENT_ASSET_IS_FATAL`.
  - **Media Truth:** `WRONG_ASSET_IS_FATAL` and `NO_FALSE_VISUAL_VERIFICATION`.
  - **Future Batch Hard Gate:** Mandatory 9-step gate for all `PLAYER_FROM_CARD` items.
  - Persisted permanently into `.agents/skills/akwaan-content/SKILL.md`, `.agents/skills/akwaan-content-qa/SKILL.md`, `.agents/skills/akwaan-media/SKILL.md`, and `ai/.opencode/knowledge/architecture/QUESTION-CRAFT.md`.
- **Deterministic Source Pack:** ✅ Finalized at `ai/scripts/data/marhala-video-games-batch-01.source.json`.
- **Manifest-Scoped R2 Ingestion:** ✅ `deployment/scripts/copy-media-to-r2.sh` enhanced with `--manifest` and `--dry-run` modes; 31/31 assets uploaded and individually verified HTTP 200 on Cloudflare R2 CDN (`https://pub-6db8177278dd4bffacfc18c1307f7b7e.r2.dev`). Tested by `deployment/scripts/test_copy_media_to_r2.py` (6/6 PASS).
- **Production Content Promotion:** ✅ 36 items promoted to live Production MongoDB via `ai/scripts/promote_approved_content.py`.
- **Post-Write Idempotency Verification:** ✅ Re-ran promotion dry-run against production: 36 `EXISTS_IDENTICAL`, 0 `CREATE`, 0 `UPDATE`, 0 `DELETE`, 0 blockers (plan hash `3bcd0c6c907aeeec58368c48119d731eda39fcae5bdb744626522ee57d1bfcff`).
- **Production Smoke:** ✅ Verified live in Production DB (36 ready items: 9 GTA, 9 FIFA, 9 Call of Duty, 9 Overwatch; 24 Image, 7 Audio, 5 Text; 0 duplicate IDs; 0 stale references).
- **Application Deployment:** ⬜ **NOT REQUIRED** (backend and frontend runtime code already deployed at `399e8c4`; no runtime code changed).

---

## 22. Pre-Deploy Release Candidate — product UX & QA evidence (2026-08-27)

✅ **RELEASE CANDIDATE READY — PRE-DEPLOY.** This section is the detailed home for the player-product workstreams
summarised in checklist **§L** and the "Where things stand — 2026-08-27" snapshot. Everything here is
**local-verified against a stack rebuilt from the current working tree**; nothing is committed, pushed, or
deployed. It changes no gameplay/scoring/lifecycle/socket/backend contract — the product-flow, HUD, board
recovery controls, My Games read model, Preflight presentation, and feedback layer are the RC.

### 22.1 Workstream status (all ✅ implemented & verified locally)

| Workstream | What shipped | Key guarantee |
|---|---|---|
| Player journey | Home/World+Scope → Team Setup → Match → Board → Preflight → Challenge → Result; **Review step removed** | Match creation stays the normal authoritative orchestration (session → ready → start → `createUnified`); no direct-DB creation |
| Homepage / Auth / Setup | Worlds journey, Scope-selection UX, passwordless-login redesign, Team Setup redesign | Product implementation, not prototype |
| Match HUD / Header | Live scores + team presentation + Double state in a Match-specific header | Distinct from SiteHeader; reads authoritative snapshot |
| Board recovery controls | Double · manual ±1 score · manual turn switch | Server-authoritative; ±1 through the canonical scoring ledger; turn switch persists; **idle-board-only gating**; **no host adjudication** |
| مبارياتي / My Games | Owner-scoped list; **Resume** (same `liveSessionId`/Match); **Replay** (new session+Match, occurrence order + Scope IDs preserved, old Match untouched) | No `reconnectToken`/answers/private participant/runtime fields in the projection; ownership = persisted `controllerActorId` |
| Preflight / QR / readiness | Challenge-first briefing, canonical `playerInstructions`, readiness roster, context chips, `readyToLaunch` gate, Preflight-only turn-band suppression | Match-scoped QR (scan-once, collapsible/reopenable, no re-scan between Challenges); §10.2 stays the QR source of truth |
| Interaction Feedback | Branded loader, skeletons, pending buttons, one global Sonner toast | Errors + invisible-utility successes only; score/turn/Double/reconnect **silent**; no artificial gameplay delay; loaders never own the lifecycle |

### 22.1.1 Preflight tutorial redesign — local verification closeout (2026-11-11)

This November 2026 validation is separate from the historical August 2026 Release Candidate and its QA totals below.

✅ **IMPLEMENTED & VERIFIED LOCALLY:** A real local multiplayer browser run verified the Preflight lobby with its
tutorial collapsed, matching QR and copy link, four-player team joining, server-driven readiness and Start eligibility,
host and participant refresh during Preflight, and tutorial play, stage navigation, restart and close. It completed
all three RYO questions with authorized phone controls and server scoring, then advanced to playable Top 5. All four
participant, session and team identities persisted without rejoining; the assigned Top 5 phone submitted an accepted
decision while other phones had no decision controls. A separate active-RYO refresh exercised server-authoritative
reassignment and completed the challenge.

**Verification boundary:** This is local browser E2E, not Production verification. Existing backend integration tests
cover the initial readiness barrier and deadline; adjacent unit tests cover reconnect behavior for recurring readiness.
They do not collectively prove the exact initial RYO pre-activation reconnect scenario. Final owner visual approval of
the current build remains pending.

⚠️ **INDEPENDENT TECHNICAL QA FOLLOW-UP:** Add a deterministic real-socket backend integration regression for
disconnect/reconnect before initial RYO activation, including connection-bound readiness, current ownership,
activation, privacy and the full authoritative deadline.

**Observations:** One earlier Start rejection and one empty QR decode were isolated and unconfirmed; neither recurred
in the closeout runs. Their causes remain unknown and they are not established product defects.

#### Preflight V6 Release Closeout (PR #63 · 2026-11-17)

- **✅ V6 design approved:** Cream-first pre-challenge stage shell (`#FFFDF7`), navy TV frame, gold-bordered demonstration bar (`شرح توضيحي · مو السؤال الحقيقي`), integrated dual-iPhone RYO stage (Red opposing phone on the right, Blue answering phone on the left in RTL), all 4 canonical RYO options rendered without truncation, intro card (`بطاقة البداية`) + 4 synchronized stages, readiness-first launch rail with collapsible scan-once QR card, and repeat-encounter compact recap card.
- **✅ Implemented and verified locally:** `frontend/src/features/live-game-session/match/components/challenge-preflight.tsx`, `frontend/src/features/challenge-explainer/components/inline-mechanic-tutorial.tsx`, and `frontend/src/test/unified-preflight.test.tsx`. Frontend `tsc`, `lint`, and `next build` (38/38 routes) passed; V6-focused Vitest suites passed (9/9 files, 140/140 tests; all 19 tutorial/explainer frontend test files, 205/205 tests pass; 5/5 backend tutorial unit suites, 63/63 tests pass). Real local multiplayer browser QA (isolated Mongo replica set + NestJS + rebuilt Next.js, 1 host shared screen + 4 phones, join/readiness/reconnect, 3-item RYO, repeat-encounter recap) reported passing.
- **✅ Git committed, pushed, and merged:** Feature commit `5eebe19b30082ddf7451caaa6ea356639890f637` (`5eebe19`) on `feat/preflight-v6-release`, merged into `main` via [PR #63](https://github.com/MuathAlkathiri/akwaan/pull/63) as `9f2121f9b3319748a818cf3acfd4ed3e6df496cd` (`9f2121f`). Backend was not changed by this release.
- **✅ Frontend deployed to Vercel Production:** Deployment `7867859525` (`https://akwaan-frontend-lxmv4pkkj-muaths-projects-b32b0e77.vercel.app`, public alias `https://akwaan-frontend.vercel.app`) succeeded. Rollback target: Vercel deployment `7860975776` (`235cf6f`).
- **✅ Public production smoke completed (read-only scope):** HTTP 200 verified on `/`, `/how-to-play`, and `/matches/000000000000000000000000` (`/dev/explainer/ryo` returns 404 in production as expected); deployed chunks `2022-08a07961ce6ef8b6.js` and `5497-89d8d600c4f30250.js` verified containing V6 markers (`explainer-phone-opposing`, `explainer-phone-answering`, `preflight-inline-tutorial-recap`, `بطاقة البداية`, `تثقون باختيارهم`, `preflight-readiness`); headless Playwright checks on `/` and `/how-to-play` at `1440×900` (desktop) and `390×844` (mobile) passed with 0 console/page errors and 0 horizontal overflow.
- **⬜ Authenticated Production multiplayer smoke not performed:** Creating a real Match, authenticating a host, and joining 4 phones in Production were not executed to avoid mutating production data.
- **⚠️ Independent existing test/timeline/reconnect debt:** (1) Full frontend `npm test` is not completely green due to separately tracked concurrent working-tree WIP (`content-engine-overlap-acknowledgment.test.tsx`, `live-session-resume-revalidation.test.tsx`) and a jsdom parallel-run `requestAnimationFrame` race in `use-explainer-timeline.ts` (`refreshAfterMount` against 0-height rects); (2) `GenericV6TutorialSection` in `inline-mechanic-tutorial.tsx` pauses non-RYO GSAP timelines when `STEP_SCENES[kind]` skips intermediate beat indices (tracked under §22.1.2); (3) deterministic backend real-socket regression for initial RYO pre-activation disconnect/reconnect remains open.

### 22.1.2 Universal Interactive Mechanic Tutorials — V6 Experience Expansion — ✅ 19 OF 20 WORLD TUTORIALS PUBLISHED & VERIFIED IN PRODUCTION (2026-11-20) · ⚠️ `first-note` DEFERRED

**Approved product direction:** Every eligible playable mechanic must have a clear, mechanic-native interactive GSAP explanation using the approved Preflight V6 visual language (navy TV bezel, cream `#FFFDF7` stage surface, modern integrated iPhone frames where phone interaction occurs, persistent demonstration banner, step timeline rail, play/pause/prev/next/replay transport, repeat-encounter compact recap, and reduced-motion manual navigation) and the existing Admin-managed tutorial example architecture (`worldId + challengeTypeId` scoped tutorials with revision history/restore/withdraw → generic mechanic tutorial fallback → fallback copy when unpublished).

**Core governance rule:** **Admin controls the example content; the game engine controls the mechanic rules.** Admin authors example prompts, options/accepted answers, illustrative team actions, captions, and required tutorial media; the backend (`mechanic-tutorial.policy.ts`, `scoped-mechanic-tutorial.policy.ts`, `mechanic-tutorial.service.ts`) enforces `SCOPED_TUTORIAL_FIELD_CLASSIFICATION` (`EXAMPLE_EDITABLE` vs `FLOW_LOCKED` vs `DERIVED_OR_VALIDATED`), derives outcomes using canonical runtime scoring/grading rules, blocks competitive-catalog overlap (`TUTORIAL_OVERLAPS_COMPETITIVE_CONTENT`), and serves only published projections (`GET /mechanics/:mechanicKey/tutorial` and `GET /worlds/:worldId/mechanics/:mechanicKey/tutorial`).

**Current repository, runtime, and Production state (audited 2026-11-18 — historical; the Production release below supersedes the publication statuses):**
- **Category A — Fully implemented in V6, verified, and published in Production:** `read-your-opponent` (`اقرأ خصمك`). Integrated V6 dual-iPhone renderer (`V6RyoIntegratedSection`), generic published tutorial (`rev=1`) + World-scoped published tutorials in Production for Anime (`6a6e54159e10fe3b881da006`, `rev=1`) and Football (`6a6e46a747bc63bdaf2e3800`, `rev=1`).
- **Category B/C — Existing Codex GSAP explainers, scenario contracts, backend validators, and Admin editors on `main`, behind V6 presentation + blocked by `GenericV6TutorialSection` playback bug + unpublished in Production:**
  - `closest` (`مين أقرب`), `bomb` (`القنبلة`), `top-5` (`أفضل 5`), `combo` (`الكومبو`), `marhala` (`المرحلة`), `first-note` (`من أول نغمة`), `odd-piece` (`القطعة الدخيلة` — V2 hotspot explainer on `main`, but `OddPieceTutorialEditor` still initializes V1 4-piece draft and lacks V2 hotspot fields, causing `SCOPED_TUTORIAL_VERSION_LOCKED` on World-scoped saves), `ekshifni` (`اكشفني` — clear-window explainer on `main`, blocked on rights-cleared real-person tutorial photo in R2), `laqatha` (`القطها` — ChallengeType not yet provisioned in Production DB, `404`), and `la-tahriqha` (`لا تحرقها` — ChallengeType not yet provisioned in Production DB, `404`).
  - **Shared technical defects across these 10 mechanics:** (1) `GenericV6TutorialSection` (`inline-mechanic-tutorial.tsx`) passes sparse `STEP_SCENES[kind]` indices to `ExplainerTimelineSelectionProvider` (`autoPlay={false}`), causing `useExplainerTimeline` (lines 256–268) to pause playback whenever GSAP advances into an intermediate beat not listed in `STEP_SCENES[kind]`; (2) each explainer renders its own legacy `SharedScreenFrame` + `PhoneFrame` inside V6's outer TV frame, producing a double-nested TV bezel and legacy white phone boxes instead of V6's unified cream surface and modern iPhone chrome; (3) `GenericV6TutorialSection` does not forward live Match team names (`resolveDisplayTeams(teams)`).
- **Category E — Active mechanic genuinely missing tutorial implementation:** `moving-xo` (`Moving XO`, Puzzles Signature, §23.11 / §32). Has no scenario type, demo scenario, GSAP explainer, backend tutorial policy, or Admin editor; also absent from Production DB (`404`) and awaiting final Arabic display name / choreography sign-off.
- **Category F — Excluded / retired / gated:** `one-clue` (`بدليل واحد` — legacy explainer and editor component exist in source, intentionally excluded from `SUPPORTED_TUTORIAL_MECHANIC_KEYS` and `SCOPED_TUTORIAL_MECHANIC_KEYS`); `rakkibha` / `distributed-information` (`ركّبها` — retired from Puzzles product direction per §32; no tutorial to build).

#### Batch 1 — Closest (`مين أقرب`), Bomb (`القنبلة`), Top 5 (`أفضل 5`) *(2026-11-18)*

- **✅ Implementation completed locally** across 7 frontend files (`use-explainer-timeline.ts`, `device-frames.tsx`, `inline-mechanic-tutorial.tsx`, `closest-explainer.tsx`, `bomb-explainer.tsx`, `top5-explainer.tsx`, `unified-preflight.test.tsx`):
  - Fixed `GenericV6TutorialSection` ↔ `useExplainerTimeline` synchronization (`internalIndexRef` + `activeScene` / `STEP_SCENES` alignment) so continuous GSAP playback runs without pausing on intermediate beats while preserving tab seek, Previous/Next, Pause/Resume, Replay to V6 Intro Card, and Reduced Motion manual stepping.
  - Added `TutorialStagePresentationProvider` (`v6-embedded` shared screen + modern V6 iPhone frames with Dynamic Island and live Match team names) without breaking standalone `/how-to-play` or RYO V6.
  - Enforced `Closest` pre-reveal shared-screen answer privacy, heightened `Bomb` countdown/holder/pause emphasis, and decluttered `Top 5` Keep/Give hierarchy and semantic colour tokens.
- **✅ Targeted frontend and backend validation passed:** Frontend Vitest focused tutorial/preflight/standards suites **11/11 files, 192/192 tests PASS** (earlier 22-suite batch **22/22 files, 226/226 tests PASS**); `tsc --noEmit` ✅ · `eslint` ✅ (0 errors) · `next build` ✅ (38/38 routes); backend tutorial unit suites **5/5 suites, 63/63 PASS** and HTTP integration suites **2/2 suites, 25/25 PASS**. Full frontend suite: **186/188 files, 2190/2192 PASS** (the 2 failures are pre-existing unrelated `content-engine-overlap-acknowledgment.test.tsx` + `live-session-resume-revalidation.test.tsx` WIP and the parallel-run `ryo-explainer.test.tsx` offscreen timing check, which passes **52/52** in isolation).
- **✅ Four-phone local browser QA passed** against an isolated local replica-set stack (`1440×900`, `1366×768`, `390×844`, `360×780`, 0 horizontal overflow, RYO V6 preserved, Admin Draft → Validate → Overlap Guard → Publish → Public Retrieval verified).
- **✅ GSAP continuous playback verified:** `closest` (`6/6` scenes), `bomb` (`12/12` scenes), `top-5` (`8/8` scenes).
- **✅ Product-owner screenshot visual review approved on 2026-11-18** (review package: `ai/review/universal-tutorials-batch-1/final-polish/`).
- **⚠️ Natural-speed video behavior** is supported by Gemini QA `.webm` recordings (desktop `1440×900` and mobile `390×844` for each mechanic), distinct from the product owner's screenshot review.
- **✅ Production code release status:** Batch 1 frontend code committed & squashed into `main` via [PR #64](https://github.com/MuathAlkathiri/akwaan/pull/64) (`83b50dd` on `feat/universal-tutorials-batch-1` → `4c5ad410e82656307c2eac09d906599b1ffde514` on `main`), and deployed to Vercel Production (`7894084801`, `https://akwaan-frontend.vercel.app`, verified chunks `8901-947293c28434c42a.js` and `2022-4bbe8fce33d5c7c2.js`, 0 horizontal overflow on `/` & `/how-to-play` at `1440×900` & `390×844`). Backend untouched.
- **⬜ Production tutorial example publication** *(historical, 2026-11-18 — superseded by the release below)*: remains separate and unapproved. Read-only Production API check confirmed `GET /mechanics/{closest,bomb,top-5}/tutorial` and World-resolved endpoints return `data: null` (unpublished), whereas `read-your-opponent` returns `revision: 1`.

#### Production release — World-specific Mechanic Tutorials *(2026-11-19/20)* — ✅ PUBLISHED & VERIFIED

- **Code:** PRs #71, #73 and #76 (Admin editor and backend rules) plus the two backend hotfixes later merged by PR #77
  (Odd Piece V2 narrowing, Combo DTO accepting 4 stages). Backend live on Render `b5fa23bf`; frontend on Vercel.
- **Published content:** **19 of 20** World-specific tutorials, all at revision 1, across the **five participating
  Worlds**:

  | World | Published World-specific tutorials |
  |---|---|
  | Football | RYO · مين أقرب · Bomb · Top 5 |
  | Anime | RYO · مين أقرب · Bomb · Combo (4 stages) |
  | Video Games | RYO · مين أقرب · Bomb · المرحلة |
  | Cars | RYO · مين أقرب · Bomb · Odd Piece (V2 tutorial example) |
  | Music | RYO · مين أقرب · Bomb — `first-note` ⬜ deferred |

- **Resolution contract verified in Production (read-only public API, 2026-11-20):** every published World tutorial
  returns `source: "world"`; the generic fallback no longer leaks another World's tutorial; a missing World-specific
  tutorial returns `data: null`; the standalone generic endpoints (`GET /mechanics/:key/tutorial`) remain supported.
- **Content checks:** Anime Combo has four stages; the Bomb tutorial carries three valid question images; the Football
  Top 5, Video Games المرحلة and Cars Odd Piece V2 examples were verified; mobile 390 px QA passed (release report).
- **Odd Piece:** the Cars tutorial is a **V2 tutorial example only**. It does **not** activate V2 competitive gameplay
  content, which stays gated by the launcher (`oddPieceVersion === 1` only).
- **Deferred debt:** Music `first-note` audio asset and tutorial audio playback (§19 #52); Combo third-question display
  and stage-four label polish (§19 #53).

### 22.2 QA evidence (Release Gate Cleanup, 2026-08-27)

- **Frontend:** 915 / 915 (all green) · `tsc` ✅ · `lint` ✅ · `next build` ✅. `normalize-digits.ts` is **included** RC Auth support (§22.3); its `copy-standards` conflict was resolved by code-point representation, not an exemption.
- **Backend units:** 1661 / 1661 · `tsc` ✅ · `nest build` ✅.
- **Canonical integration:** 21 suites passed, 2 failed, 1 skipped · 243 tests passed, 3 failed, 13 skipped. The 2 reds are pre-existing documented debt only (§19 #3 music/ffmpeg, #4 AI 503-vs-400). The 2 stale board-controls `availableActions` assertions the RC had introduced were corrected in Release Gate Cleanup and now pass.
- **Lint scope:** RC source is lint-clean; the *global* working tree is lint-dirty **only** because of excluded concurrent WIP — do not represent the global tree as clean.

### 22.3 Release boundary

RC readiness applies to the **explicitly reviewed product release boundary**, not to every dirty file in the
repo.

> **Correction (2026-08-27):** an earlier draft listed `frontend/src/lib/normalize-digits.ts` and its test as
> *excluded unrelated experiment*. That was **wrong** — repository evidence shows the file is imported and used by
> the RC Auth flows (`otp-code-input.tsx`, `passwordless-login-form.tsx`). It is **canonical RC Auth support code
> and is INCLUDED** in the RC, together with its test. Its `copy-standards` conflict was closed by expressing the
> Arabic-Indic/Persian numeral code points without literal glyphs (no test exemption), and the frontend suite is
> now **915/915 green**.

The scoped commit **excludes**, at minimum:

- Concurrent Bomb/Marhala authoring WIP and `bomb-media-probe*` scripts (git state fluctuating under an active concurrent session; trip formatting lint) — not part of this RC.
- Local AI review artifacts (`ai/review/*.html`) and authoring/tooling scripts (`ai/scripts/*.py`), and tooling/knowledge-doc edits — reviewed separately, not product code.

### 22.4 Post-deploy follow-up (pending — not implementation gaps)

⚠️ Deliberately deferred to production, where real latency and real devices make them meaningful:

- Real-latency **branded Match loader / Resume loader / My Games skeleton** visual confirmation.
- Global **toast** position/style + RTL under production.
- **Multi-device** QR join, team assignment, private-vs-shared projections, phone + controller reconnect, next-Challenge without re-scan.
- **Completed-Match history + `العب مرة ثانية` (Replay)** full browser E2E (no completed Match exists locally, and completing one needs a fully-played 12-Challenge Match).
- The full **production deployment smoke** (§19 item 10, §K).


### 22.5 How-to-Play Product Walkthrough — ✅ IMPLEMENTED & VERIFIED — PRODUCTION (2026-09-03)

The detailed home for the `/how-to-play` milestone summarised in the "Where things stand — 2026-09-03" snapshot
and checklist **§L**. This is production implementation, **not** a prototype or a design-only approval. It changes
no gameplay, scoring, lifecycle, socket or backend contract.

#### What replaced what

The home page previously carried a generic 2×2 instruction-card block. It was removed and replaced by a dedicated
`/how-to-play` route built as a scrollable product story, with the header and footer "كيف تلعب" links repointed at
the new page.

| # | Step | Product visual |
|---|---|---|
| — | **Hero** — `كيف تلعب أكوان؟` | One shared screen centred among several player-phone visuals; states the Akwaan model directly: one shared **public** screen, private **player** phones |
| 1 | `جهزوا الشاشة` | Shared-screen presentation |
| 2 | `اختاروا 3 عوالم` | **Real World data/artwork**, API-driven; three Worlds marked **1 / 2 / 3** as selected, the fourth explanatory/unselected |
| 3 | `اربطوا جوالاتكم` | Explanatory QR → phones visual for the existing **scan-once-per-match** model (§10.2) |
| 4 | `العبوا وتنافسوا` | **Active gameplay** preview — active challenge, score, active team, timer, player submission state |
| — | **CTA** — `ابدأ اللعبة` | Routes into the existing homepage / World-selection journey |

#### Step 2 — real World artwork, no new API

- Reuses the existing public read-only catalog flow end to end: **`usePlayableWorlds()` → `fetchPlayableWorlds()` → `GET /worlds`**.
- Reuses the canonical World **`banner`** media field and the existing World media-URL / cover infrastructure — no new media path, no second World query layer.
- **No new How-to-Play API endpoint was created; no backend contract change was required.**
- The visual is explanatory only: **no Match World-selection mutation occurs from it.**
- Final unselected-World treatment: artwork stays **coloured and recognizable**, `opacity: 0.6`, **no desaturation/filter**, **no selection badge**, **no selected gold-ring treatment** — available, not disabled.

#### Step 4 — active gameplay preview, static only

- Composed from existing product presentation pieces: **`TeamScore`**, **`ChallengeCountdown`**, the challenge identity/icon infrastructure, and team identity.
- Redesigned away from an earlier visual that duplicated the Step 1 resting board.
- **Static/presentational only: no socket, no Match snapshot, no active runtime, no gameplay mutation.** No Match/session/runtime data is fetched for it.
- The demo scoreline is **marketing-only presentation data, not runtime state**, and is confined to this page.

#### Visual & responsive direction (approved and implemented)

Warm cream/off-white page, navy with restrained gold, Arabic RTL, product visuals rather than generic SaaS feature
icons, an alternating vertical product-story journey, and a lightweight orbit/timeline connector. Responsive across
desktop/tablet/mobile with **no horizontal overflow** on mobile; the desktop journey stays spacious but was
tightened by roughly **10–15%**. **No new animation framework or parallel design system was introduced.**

#### Source validation

- Frontend typecheck **PASS**; frontend tests **984 / 984 across 102 files**; changed-scope lint **clean**; frontend production build **PASS** with `/how-to-play` **statically prerendered**.
- One unrelated, pre-existing lint warning in `rakkibha.test.tsx` is untouched and is not part of this boundary.
- Desktop/tablet/mobile checked · RTL correct · no horizontal overflow · all 4 World images loaded · Step 3 QR visual intact · Step 4 active-gameplay visual intact · CTA works · zero page errors · zero console errors.
- This evidence upgrades **this page only** — no unrelated application QA status is raised on it.

#### Git boundary

- Branch **`main`** · commit **`e4fa573a6ceddfaaa59af4d443186f1820e62d83`** (parent `a01fe09`).
- Previous `origin/main` **`a01fe09`** → new `origin/main` **`e4fa573`**; push was **fast-forward**, **no force push**.
- **`e4fa573` is NOT exclusively How-to-Play.** It also contains same-session landing-page work that was intentionally accepted into the single commit: the site **Footer**, the navbar **smooth-scroll**, and the **`SectionHeading`** extraction. The three are entangled inside the same files (header, layout, home page), so a clean split would have produced a non-building intermediate commit.
- 18 files changed, **0 backend files**.

#### Deployment — three distinct facts

| Fact | State |
|---|---|
| Git remote push | ✅ `a01fe09..e4fa573` fast-forward to `origin/main` |
| **Frontend production deployment** | ✅ **DEPLOYED & VERIFIED** — Vercel, triggered automatically by the `main` push through the existing Git integration; **no duplicate/manual deployment created** |
| Backend deployment | ⚙️ **Rebuild auto-triggered only.** `render.yaml` carries `autoDeploy: true` on `branch: main`, so the push rebuilt `akwaan-api` from **identical code**. **No backend implementation was performed for this milestone and the backend received no feature changes.** This rebuild is not part of the How-to-Play implementation |
| Runtime DB mutations | **NONE** |
| Production content mutations | **NONE** |
| World taxonomy mutations | **NONE** |
| R2 / media writes | **NONE** |

The page only **reads** existing World catalog and media data.

#### Production smoke — verified on the public deployment

Public frontend origin **`https://akwaan-frontend.vercel.app`**; verified route
**`https://akwaan-frontend.vercel.app/how-to-play`**, on desktop and mobile viewports:

HTTP **200** and route live · header/navigation render · Hero renders · **real API World artwork renders** ·
**1 / 2 / 3** selected-World indicators render · unselected World renders at **`opacity: 0.6` with no filter and
does not look disabled** · QR explanatory visual renders · Step 4 active-gameplay presentation renders · CTA routes
correctly · **zero broken images** · no horizontal overflow on the verified viewports · **zero page/console errors**.

#### Follow-ups (not implementation gaps)

- **`selectFeaturedWorlds` alias matching** does not directly match the current `كرة قدم` name form, so Football can fall through the generic fill path instead of curated matching. **Pre-existing**, and it affects the **homepage** as well as this page — **not fixed by this milestone**.
- **Documentation:** `docs/BETA-DEPLOYMENT.md` still names `akwaan.vercel.app`, which returns a Vercel 404. The verified live frontend origin is **`https://akwaan-frontend.vercel.app`**. Recorded as a documentation follow-up — **not fixed**.

---

## 23. Approved Content Direction Reconciliation (2026-08-28)

Records approved **product/content-authoring** decisions into the roadmap. Detailed authoring rules live in the
canonical Skills (`.agents/skills/akwaan-content`, `akwaan-content-qa`, `akwaan-media`) and §21 / `QUESTION-CRAFT.md`
— this section summarises direction and points there, it does not duplicate them. Status discipline throughout:
**product/content design approved ≠ runtime-implemented**; runtime/plugin states are preserved from repository
evidence (§16.1), never upgraded here.

### 23.1 ركّبها — refined shared-puzzle / private-view content contract (product-approved)

- **Product name:** ركّبها. **Internal runtime key:** `distributed-information` (unchanged — no rename or
  architecture change in this documentation pass; runtime/plugin/ChallengeType state stays as §16.1 records).
- **SUPERSEDED:** the earlier creative interpretation "three raw pieces of information / three independent facts,
  intersected" is retired as the identity. History is preserved; the *content* model below is now authoritative.
- **Approved identity:** ONE shared puzzle → different **private views** on players' phones → players cannot see
  each other's screens → describe / compare / reason **by voice** → one shared final solution or action. Each
  player sees a different part/view of **the same** puzzle; communication itself is the mechanic ("I can see
  something you can't, you can see something I can't — we assemble the full solution").
- **Approved content families (non-exhaustive):** missing-piece / geometric assembly; distributed construction
  (fragments → word/name/pattern); distributed conditional logic (rules split across players + one actionable
  state, e.g. which wire to cut); visual description / matching; distributed ordering; path / navigation;
  symbol / code reconstruction; partial-image assembly.
- **Hard content rules:** (1) all private views belong to ONE shared puzzle; (2) no single player holds the
  complete solution; (3) verbal description/comparison must be genuinely necessary; (4) the final objective must
  be clear; (5) no ordinary trivia; (6) no raw-fact partitioning; (7) reject the "each player solves an unrelated
  mini-puzzle → combine clues" default; (8) content should create discussion, uncertainty, coordination, and
  possible misunderstanding.
- **Status:** 🟡 **PRODUCT / CONTENT DESIGN APPROVED** (the full multi-family contract). Rich Private Views V1
  (§23.9) is superseded in the runtime by **Rakkibha Asymmetric Visual Assembly**, now **✅ implemented & verified
  in source** — see **§23.10**. The runtime key was renamed `distributed-information` → **`rakkibha`** there (the
  "unchanged" note above is historical). It is **not deployed**; other families remain design-approved only.

### 23.2 Media-first authoring direction (product-approved)

- **Media-first target:** ≈ **≥90% media-bearing** content (image/audio/video/meaningful visual interaction)
  per batch **where the mechanic naturally supports media**; media must carry **gameplay information** —
  decorative media does not count. Intent: stop the catalog degrading into trivia + cosmetic gimmick.
  *(Clarified 2026-11-06, §33.1: there is no universal batch-wide quota outside such mechanics.)*
- **Text-native exceptions remain valid:** Top-5, intentional Football Bomb name-fragment items, and any
  mechanic where text itself is the interaction.
  *(Narrowed for Bomb 2026-11-22, §23.4: name-fragment items remain a valid archetype, but they are no longer
  text-only — every Bomb item carries an image.)*
- **Wigolo-first authentic media:** when authentic real media exists (footballers, moments/stadiums, anime
  characters/scenes, game characters/maps/weapons/UI, real audio cues), source it via the established Wigolo
  MCP/media workflow — do **not** generate synthetic replacements merely because it is easier. Programmatic /
  generated visuals stay appropriate only when **the visual itself is the authored puzzle** (geometry diagrams,
  visual sequences, custom spatial puzzles). One media architecture — do not invent a second pipeline.
- **Minimal-but-unambiguous wording:** use the shortest wording that still poses one clear, factually defensible
  question. No extra explanation, no in-prompt mechanic tutorials, no descriptive clues when the media already
  carries the clue (`مين هذا اللاعب؟` / `وش هذا الصوت؟`, not `من هذا اللاعب البرتغالي الشهير الذي…`). Necessary
  qualifiers stay only where required to remove factual ambiguity. Answer-leakage protection is **semantic**, not
  just exact-string matching.
- **Media QA is player-facing:** a file on disk does not prove playability. Images — browser-facing asset loads,
  non-zero rendered dimensions, no broken path, correct asset bound to correct content. Audio — source resolves,
  decodes/plays, valid non-zero duration, human listening review. QA validates the full chain
  Prompt ↔ intended subject ↔ accepted answer ↔ actual asset ↔ evidence; **wrong asset = fatal**. Review tooling
  must not expose filenames / mediaIntent / source URL / transcripts / answer-bearing metadata before reveal.
- **Difficulty trust:** difficulty comes from recognition depth, framing/crop, reasoning depth, exact media cue,
  or mechanic-native complexity — never from verbose wording, obscure-for-obscure trivia, or tiny/unreadable
  visuals. **ICONIC ≠ HARD.**
- **Status:** authoring **direction approved**; already partially persisted in the canonical Skills (repository
  evidence: content-qa Gate 10/11/12, FIFA invariants, `ai/FIFA-CARD-MASKING-REFERENCE.md`). Reconciled into the
  existing §21 authoring system rather than a duplicate architecture.

### 23.3 Top-5 authoring contract (product-approved)

- Top-5 is **KEEP-OR-GIVE**, not a player-facing ranking exercise.
- **Visible challenge = topic only** (e.g. `أكثر 5 لاعبين تسجيلًا للأهداف في تاريخ البريميرليغ`). No `رتب…`, no
  `تجنب الفخاخ…`, no mechanic tutorial in the prompt.
- **Candidate cards before reveal = ENTITY NAME ONLY** (`ألان شيرر`), never `ألان شيرر — 260 هدف` /
  `(المركز الأول)` / `— الهداف التاريخي`. Rank, metric, cutoff date, evidence stay **hidden metadata** for
  runtime/post-reveal use.
- **Status:** runtime top-5 already implemented (§16.1); this adds only the missing **authoring/presentation**
  contract.

### 23.4 Bomb content direction (product-approved)

- Bomb must not collapse into repeated text trivia or repeated name completion.
- **Football Bomb:** ≈ 1/3 clever name-fragment/completion + ≈ 2/3 media recognition. Name completion uses the
  recognized surname and asks the less-recalled component (`وش الاسم الأول لمودريتش؟` → `لوكا`); avoid obvious
  missing names, obscure players, and ambiguous surnames. Remaining items prefer `[authentic image] من هذا اللاعب؟`.
- **Anime / Video Games Bomb:** media-native recognition (character/org/object/place; character/weapon/map/audio).
- **Puzzles Bomb:** fast visual micro-puzzle, not trivia.
- Do **not** generalise Football's name-fragment ratio to every World.
- **Every Bomb item carries an image — Product decision 2026-11-22.** A text-only Bomb item is no longer authored,
  in any World. Football's ≈ 1/3 name-fragment share is unchanged as an *archetype*; what changes is that such an
  item shows the person it names (`وش الاسم الأول لمودريتش؟` with Modrić's photo). The image there is context, not
  the clue, and must not show the answer as readable text. Reason given by the Product Owner: a Bomb question
  without a picture is dull.
  - ✅ **Authoring rule recorded** — Bomb Skill (`ai/.opencode/skills/challenge-types/bomb/SKILL.md`) and
    `MECHANIC-COMPATIBILITY.md`; source only.
  - ✅ **Upload gate available** — `deployment/scripts/copy-media-to-r2.sh --require-media` fails a pack with an
    item that has no media (PR #88).
  - ⬜ **Engine enforcement NOT STARTED** — Bomb is not generatable by the Content Engine, so no required image
    slot exists for it in `media-requirements.ts` yet.
  - ⬜ **Runtime contract UNCHANGED** — `bomb-content.policy.ts` still accepts `none`, `image` and `audio`. This is a
    forward authoring rule, not a readiness gate; turning it into one would block items that are live today.
  - ⚠️ **KNOWN DEBT** — the 19 text-only Bomb items already in Production (§21.3, 15 Football R1 + 15 Saudi League R1:
    19 Text, 11 Image) predate this decision and are untouched. The Product Owner has indicated they may be removed
    rather than given images; no decision is recorded and nothing was changed.

### 23.5 Puzzles World content identity (product-approved)

- **`PUZZLES_WORLD_NO_TRIVIA` / `PUZZLE_ITSELF_IS_THE_CHALLENGE`** — no ordinary trivia; the puzzle is the challenge.
- **RYO in Puzzles:** a real puzzle + plausible answer choices (RYO adds the opponent-reading layer).
- **Closest in Puzzles:** visual estimation (angle, proportion, count, area, volume, spatial/numeric), not
  factual-stat trivia.
- **Bomb in Puzzles:** fast visual micro-puzzle. **ركّبها:** per the §23.1 shared-puzzle / private-view contract.

**Forward reconciliation (2026-10-06).** The identity above is unchanged and still governs. What changed is the
Scope set it applies to: forward Puzzles content targets the **six approved Scopes** in §23.11 rather than the
old `patterns-sequences` · `lateral-thinking` · `visual-puzzles` trio, whose historical source-only status is
untouched. Two additions from that decision: **اكتشف الخطأ** may use Between Two Anchors naturally for spatial
targeting («وين الخطأ؟»), and **«شفرة الضاد»** is a question family inside **التلاعب بالكلمات والحروف**, not a
Scope of its own. The forward Signature is Moving XO (✅ backend Phase 1–4 and frontend milestone implemented and
verified locally; ✅ provisioned LOCAL runtime gameplay verified 2026-10-09; 🚧 six-Scope reconciliation, real
content and Production rollout pending); ركّبها remains the implemented Puzzles Signature until deliberate
replacement work is completed.

### 23.6 Older approved decisions reconciled

- **Combo (الكومبو):** opponent-pressure ability **«كمّل غصب»**; failure state **«انكسر الكومبو»**. Product/design
  copy approved; keep actual implementation status per repository evidence (§16.1) — not marked UI-implemented
  without frontend evidence.
- **RYO mobile copy:** Option 1 **«شاكك فيهم»** (helper «مو متأكد من معرفتهم بالجواب»); Option 2 **«متأكد منهم»**
  (helper «متأكد أنهم يعرفون الجواب»). Design-approved labels; **not** implemented unless current frontend proves it.
- **Challenge details / preflight** should explain the mechanic before play — approved **backlog** direction (the
  Preflight briefing exists per §22.1; deeper in-preflight mechanic explanation remains backlog).
- **Player QR** should be tappable/enlargeable — approved **backlog** (Match-scoped QR exists §10.2/§22.1;
  tap-to-enlarge is design/backlog).
- **Question Craft** retains its mandatory authoring status (§21); the media-first / minimal-wording rules above
  are reconciled **into** it, not duplicated.
- **Direct Production content promotion** follows: authoring → QA → Human Product Review → production-safe
  dry-run/plan hash → explicit promotion → idempotency verification → Production smoke (Marhala Batch 01 §21.11 is
  the worked evidence). Rejected local-only batches must not be used to populate Production.
- **FIFA player-card masking** (authentic blank-card composition; no blur/censor/inpainting; portrait + name
  hidden; Easy may keep nationality, Hard may hide it; visible card values must match the authentic card) is
  already persisted on `main` (content Skills + `ai/FIFA-CARD-MASKING-REFERENCE.md`); recorded here as a pointer,
  detail stays in its canonical reference.

### 23.7 Follow-ups (added to the §19 register spirit)

- **Audit `distributed-information` (ركّبها) runtime/UI/schema** against the §23.1 private-view content contract:
  does the runtime support per-player **distinct private views** of one shared puzzle and a single shared final
  action, and does authoring/review tooling model it? Until proven, §23.1 stays 🟡 design-approved.
- (Pre-existing: `distributed-information` zero-content-in-runtime divergence remains open at §19 #19.)

### 23.8 Intentionally NOT changed (insufficient/contrary evidence)

- **No edits to the content Skills or `QUESTION-CRAFT.md` in this pass.** `main` (via the Marhala Batch 01 release)
  already carries the **newer** approved content governance (FIFA `AUTHENTIC_BLANK_CARD_COMPOSITION`,
  `WRONG_ASSET_IS_FATAL`, `NO_FALSE_VISUAL_VERIFICATION`, `FUTURE_BATCH_HARD_GATE`, content-qa Gate 12). A local
  working-tree parallel of those files was an **older/weaker** formulation that would have regressed them, so it
  was excluded — newer approved decision wins.
- Runtime/plugin/ChallengeType statuses are left exactly as repository evidence records them.

### 23.9 Rich Private Views V1 — ✅ IMPLEMENTED & VERIFIED IN SOURCE (2026-08-28)

The first slice of the §23.1 contract, reusing the existing `distributed-information` mechanic — **no
replacement, no parallel runtime**. Compatibility audit verdict: extend, not replace.

- **✅ Existing core (already implemented before V1, reused unchanged):** `distributed-information`
  plugin/launcher/ChallengeType, **server-side per-participant private projection**, 2-player 2+1 and 3-player
  1+1+1 assignment, reconnect stability, single-designated-answerer ownership, deadline/idempotency/cancel
  lifecycle, and the Match-win/race scoring.
- **✅ Rich Private Views V1 (implemented & verified in source):** per-segment **image** and **audio** and the
  shared/public per-team media, carried end-to-end (content type → validation → runtime → per-actor projection →
  phone render → authoring). Private media is **server-projected to the holding participant only**; the
  shared/public board rides the **per-team** view (never the cross-team public projection, so a player never
  learns the opponent's current puzzle). Legacy text-only items and string-shaped runtime state keep working with
  no migration. Final answer stays the existing `match` / `multiple_choice` / `closest`. Media reuses the
  canonical `ContentItemMedia` contract and the existing phone image/audio renderer — no second media pipeline.
- **Verification:** backend 104 DI/privacy tests (incl. 3-player/2-player own-media-only, opponent/host none,
  answer never projected, reconnect-stable media, legacy text-only) + frontend 44 DI tests (private image/audio
  render, public board, reconnect) + three compatibility fixtures (missing-piece, conditional-wire,
  construction); backend + frontend typecheck/build/lint green.
- **Status:** ✅ **source implementation verified** · ⬜ **not deployed / no Production runtime verification** ·
  ⬜ playerInstructions DB sync not run · ⬜ no human-reviewed Rakkibha content authored.
- **Deferred by design (not V1, not playtest blockers):** native candidate-board schema, structured cut-wire
  action, drag/drop assembly, path/ordering commands, a generic action engine. Candidate choice uses
  `multiple_choice`, word/code uses `match`, wire choice uses `multiple_choice`.
- **Follow-ups:** playerInstructions dry-run then guarded sync; real human-reviewed Rakkibha validation content;
  deployment + runtime smoke; Puzzles World rollout/content readiness (tracked separately, incl. §19 #19).

### 23.10 Rakkibha Asymmetric Visual Assembly — ✅ IMPLEMENTED & VERIFIED IN SOURCE (2026-08-29)

The V1 "rich private views" slice (§23.9) is superseded in the runtime by the approved **asymmetric visual
assembly** interaction, and the mechanic was **renamed** `distributed-information` → **`rakkibha`** in source
(plugin, launcher, use-case, scoring rule, ChallengeType slug, answer mode, content policy, frontend panel/screen/
authoring). The `distributed-information` runtime/source is **removed**; historical authoring material is preserved
under `ai/.opencode/legacy/`. Earlier prototype models are **SUPERSEDED**: the common-shape-on-all-phones
intersection model, the three-segment / shared-fragment model, and the public/shared missing-board model.

- **Final product contract:** one shared puzzle, split into **private asymmetric roles** — one **reference holder**
  (sees the incomplete reference, no candidate controls) and one-or-two **candidate holders** (each sees a private
  set of 2–3 candidate pieces). **Exactly one** candidate globally matches `correctCanonicalIdentity`; other views
  may be distractor-only, and the true piece need not appear on every phone. The team describes what each privately
  sees, agrees who holds the match, and any candidate holder submits one of *their* local candidates. Correct →
  next puzzle; wrong → the existing five-second team lock. The shared/host screen stays neutral (no reference,
  candidates, owner, or answer).
- **Answer ownership (privacy fix):** correctness is **actor-aware and server-resolved** — `submit-candidate`
  carries `{ contentItemId, localCandidateId }`, and the server maps `(participant, localId) → canonicalIdentity`.
  A local "option one" from the wrong holder is wrong even when the true piece is also "option one" elsewhere. No
  single answerer, so the UI never reveals who owns the match. `canonicalIdentity` is never projected to a phone.
- **Two-player safe merge:** the reference holder and the true-candidate view are never assigned to the same
  participant (proven by an integration test).
- **Verified:** backend **176 unit suites / 1648 tests**; integration on an **isolated replica-set** DB —
  `rakkibha` (private roles, actor-local correctness, penalty, progression, reconnect; 2-player safe merge) and the
  restored `unified-match-preflight` **pass**; the only integration reds are the pre-existing `music` and
  `manual-question-architecture` debt (§19 #3/#4), unrelated. Frontend **88 files / 894 tests**; new rakkibha
  content-policy (14) + authoring (9) specs. Backend + frontend typecheck / build / lint green. Authoring tooling
  (`validate_rakkibha.py`, `RAKKIBHA.md`, `RAKKIBHA_AUTHORING.md`, skill `SKILL.md` + schema, manifest) reconciled
  to the visual-assembly contract.
- **Status:** ✅ **IMPLEMENTED & VERIFIED IN SOURCE** · ⬜ **PRODUCTION DEPLOYMENT PENDING** (no deploy, no DB
  write, no R2, no playerInstructions sync in this task).
- **Deferred by design:** native candidate-board schema, structured cut-wire action, drag/drop assembly,
  path/ordering commands, a generic action engine — candidate/wire choice resolves through the existing
  `match`/`multiple_choice` answer.
- **Follow-ups:** production content pack (Gemini-authored, human-reviewed), R2 media upload, guarded promotion +
  playerInstructions sync, deployment + runtime smoke, Puzzles World board rollout; and a pass over the remaining
  `ai/.opencode/knowledge|roles|workflows` authoring prose that still carries old-model wording.

> `SUPERSEDED AS FORWARD DIRECTION (2026-10-06)` — ركّبها remains **implemented and verified in source**, and
> everything recorded above stays true. §23.11 replaces it as the *forward* Puzzles Signature direction. It is
> retained as the current Puzzles Signature implementation until a replacement is actually built.

### 23.11 Puzzles Forward Taxonomy + Moving XO — 🚧 IN PROGRESS (Production Puzzles taxonomy replaced 2026-10-10)

**Status boundary.** Product design was approved 2026-10-06. **Backend Phase 1–4 is ✅ implemented and
verified locally** in source (`3620cf2`), the **frontend milestone is ✅ implemented and verified locally** in
source (`8f140f2`), and as of 2026-10-09 **✅ provisioned LOCAL runtime gameplay is verified** — the mechanic was
provisioned as a runtime ChallengeType in the local/dev runtime, bound to Puzzles `slot_1`, and played end to end
with 17/17 gameplay cases and 5/5 exposure cases passing. **Moving XO overall remains 🚧 IN PROGRESS.**

Canonical technical Scope slugs were approved on 2026-10-09 (design only — see below). This is **not** six-Scope
taxonomy reconciliation, not real content authoring or promotion, not ركّبها replacement or removal, not the Series stale-binding cleanup, not a Production write, not
R2/media work, and not a deployment. Everything recorded below about provisioning, board binding and gameplay is
**local/dev runtime only**; Production is unchanged.

#### Forward Puzzles Scopes — six, approved

1. **قوة الملاحظة والخداع البصري**
2. **التلاعب بالكلمات والحروف**
3. **أرقام وتقديرات**
4. **تركيب وتدوير**
5. **مسارات وحركة**
6. **اكتشف الخطأ**

**Canonical technical slugs — 🟡 PRODUCT/DESIGN APPROVED (2026-10-09), runtime taxonomy implementation still
pending.** Product has approved the canonical technical slug for each of the six forward Scopes:

| # | Scope (player-facing Arabic) | Canonical technical slug |
|---|---|---|
| 1 | قوة الملاحظة والخداع البصري | `observation-illusions` |
| 2 | التلاعب بالكلمات والحروف | `wordplay-letters` |
| 3 | أرقام وتقديرات | `numbers-estimation` |
| 4 | تركيب وتدوير | `assembly-rotation` |
| 5 | مسارات وحركة | `paths-motion` |
| 6 | اكتشف الخطأ | `spot-the-error` |

These six slugs are now the only approved forward Puzzles Scope identifiers; **no additional forward Scope slug
may be invented downstream.** Approval is **design only**: none of them exists yet in the runtime taxonomy, in
`ai/scripts/provision_active_world_scopes.py`, or in the authoring knowledge tree. **Six-Scope runtime taxonomy
reconciliation remains 🚧 pending** and is unchanged by this approval.

The existing `patterns-sequences` · `lateral-thinking` · `visual-puzzles` expansion is
**superseded for forward work**: new Puzzles content targets the six Scopes above.

> **⚠️ Historical correction (2026-10-10).** An earlier revision of this paragraph called that trio *source-only
> historical work*. **That was wrong for Production.** §21.9 records — and a Production read on 2026-10-10
> confirmed — that all three were genuinely **provisioned in Production** during the Active-World Scope Expansion
> milestone, as `active` Scopes with **0 content items**, taking the Production Puzzles Scope count from 5 to 8:
> `patterns-sequences` `6a8def626465112df8e6456a` · `lateral-thinking` `6a8def646465112df8e64578` ·
> `visual-puzzles` `6a8def656465112df8e64586`. They were never provisioned in the **local/dev** runtime, which is
> where the "source-only" description came from. The §21.9 milestone stands and is not erased: the trio was
> provisioned, is now superseded by the six forward Scopes, and was **deliberately retired from Production on
> 2026-10-10** as part of the legacy-taxonomy cleanup (8 Scope rows and 30 ContentItems). The §21.9 milestone
> itself is not erased: these three Scopes genuinely existed in Production, and this record says so.

**Runtime Puzzles taxonomy is UNCHANGED by this decision. Production is UNCHANGED.**

#### Scope identities

`PUZZLES_WORLD_NO_TRIVIA` and `PUZZLE_ITSELF_IS_THE_CHALLENGE` are unchanged: ordinary trivia in a cosmetic
puzzle wrapper remains invalid in every Scope below.

> **Reaffirmed 2026-10-16 (§6.7).** The approved Closest content-direction decision permits knowledge-anchored
> numerical estimation in knowledge Worlds. It creates **no exception here.** Both invariants remain
> authoritative in every Puzzles Scope including `numbers-estimation`, which stays reasoning-only.

| Scope | Primary solve | Examples | The question it asks |
|---|---|---|---|
| **قوة الملاحظة والخداع البصري** | Notice what is already present | hidden detail · illusion · reflection · perspective · visual count · visual inconsistency, with **no inferred rule required** | «Did you notice it?» |
| **التلاعب بالكلمات والحروف** | Language itself is the puzzle | anagrams · hidden words · add/remove/substitute letters · letter patterns · Arabic-script transformations | — |
| **أرقام وتقديرات** | Playful numerical intuition | quantity · proportion · counting · patterns · time · light calculation. **Not** school-math worksheet content | — |
| **تركيب وتدوير** | Spatial transformation of the **object itself** | piece fitting · rotation · fold/unfold · cube nets · 2D↔3D · views/projections · silhouettes · cross-sections · reconstruction | «How does the object itself fit/fold/rotate/transform?» |
| **مسارات وحركة** | Predict a deterministic system in motion | paths · wires · gears · pulleys · dominoes · switches · cause/effect diagrams | «What happens after the system moves?» |
| **اكتشف الخطأ** | Infer an objective rule, then find what violates it | wrong element · intruder · invalid member · incorrect component/order · rule-breaking visual | «What rule is being broken, and where?» |

**«شفرة الضاد» is a question family inside التلاعب بالكلمات والحروف — not a Scope.**

#### Shared Core fit (unchanged identity, retargeted at the six Scopes)

- **RYO:** a real puzzle plus plausible answer choices; RYO adds the opponent-reading layer.
- **Closest:** visual/spatial/numeric estimation through an authored, defensible interaction — angle,
  proportion, count, area, volume, position, overlap. **اكتشف الخطأ** may use Between Two Anchors naturally for
  spatial targeting («وين الخطأ؟»). Generic ranges must not be fabricated; the Closest authoring contract and
  its validator still apply.
- **Bomb:** fast visual micro-puzzle, never ordinary trivia.

#### Forward Signature — Moving XO

**Working label only.** The final player-facing Arabic name is **TBD / NOT APPROVED**.
**Status: 🚧 IN PROGRESS — backend Phase 1–4 and frontend milestone implemented and verified locally; runtime
rollout, taxonomy reconciliation and deliberate Rakkibha replacement remain pending.**

**Board** — classic 3×3 Tic-Tac-Toe. **Teams** — X vs O.

**Starting team.** Whichever team already owns the canonical Match turn when the Signature begins. There is no
random starter, no coin flip and no separate first-player selection.

**Turn loop.** Each turn the current team receives **one fresh eligible puzzle on demand** from the selected
Puzzles Scope pool. A correct answer earns **exactly one** board move. A wrong answer places no mark and passes
the turn, and the opponent receives a **new** puzzle. There is **no fixed question count** — the Challenge
consumes as many eligible items as the game actually requires.

Backend content selection reuses the existing canonical `MatchContentSelector` reservation / exposure /
depletion architecture. It draws exactly one eligible item on demand, never builds a launch deck or prefetches,
filters by the Match's selected Scopes, permanently excludes owner-account exposures for Moving XO, and safely
separates account exhaustion from catalog insufficiency. Selection/reservation is not exposure: the first and
recurring puzzles are spent only after their Fair-Start presentation generation activates. This is verified in
source and isolated test data; no runtime/dev or Production catalog was provisioned or mutated.

**Answer contract (V1).** Moving XO consumes exactly two item answer modes: **`match`** and
**`multiple_choice`**. **`closest` is deliberately excluded from V1** — the mechanic needs a binary result
(correct earns one board move, wrong earns none), and an estimate is not binary. A visual puzzle may still be
authored with multiple-choice options, and word or number puzzles may use canonical `match`. This says nothing
about the Shared Core Closest mechanic, which is unchanged and still plays Puzzles content in its own right.

**Question window — 15 seconds**, server-authoritative, anchored on the existing
Fair-Start / deadline architecture. **Configurable playtest value, not locked balance.** A timeout carries
**wrong-answer semantics exactly**: no board move is earned, the turn passes, and the opponent receives a fresh
puzzle. There is no additional timeout penalty.

**Placement surface.** After a correct answer the **active team's phone** is the authoritative input surface
for choosing the cell; the shared screen stays the public/spectator view of the board. ~~**Any** eligible player
on the active team may attempt the placement and the **first valid authoritative placement wins for the
team**.~~ Server-side legality is mandatory — a disabled control is presentation, never authority.

> **SUPERSEDED 2026-11-15 — PO-approved (Option A), §16.11.** The open-team, first-valid-submission rule is
> replaced by the global captain/rotation policy: one player holds each team turn — the lobby captain while
> connected, otherwise the team's full roster in rotation, once per team turn — and that player both answers the
> puzzle and places the move it earns. Teammates coach. A disconnected holder is replaced through the shared
> assignment subsystem; reconnection does not take the turn back; a stale or unassigned submission is refused.
> Deadlines, legality, FIFO marks, resolution and draws are unchanged. *(Implemented & verified locally — not
> deployed.)*

**Placement window — 10 seconds**, from the correct answer. **Configurable technical/playtest value, not
locked balance.** If no legal placement is committed before the deadline the **earned move is forfeited**: no
mark changes, the turn passes, and the opponent receives a fresh puzzle. The move is **not** auto-placed, **not**
assigned to a random cell, and **not** carried into a later turn.

**Three-live-mark FIFO (normal play).** Each team normally holds at most **three** active marks, in an
authoritative oldest → newest order. When a team that already holds three earns another move:

- its **oldest** mark becomes the mark scheduled to expire;
- **before placement** that mark must be visibly previewed as expiring — reduced opacity or an equally clear
  presentation — and it stays physically present while the player chooses;
- the player may then choose **either**:
  - **(A) another legal empty cell** — on authoritative commit the fading mark disappears, the new mark
    appears, and the new mark becomes newest; **or**
  - **(B) the fading oldest mark's own cell** — this is **legal**. The location stays occupied by that team,
    the mark is refreshed in place, and it becomes **newest** in FIFO order. The refresh consumes the earned
    move, counts as a successful move, and changes FIFO ordering.

In normal play a team may **not** choose an opponent's mark, nor any of its own marks that are not the one
expiring. The replacement/refresh is treated as **one** authoritative committed board transition.

**Win.** The first team whose **active** marks contain a normal row, column or diagonal wins immediately. The
win check runs after each committed successful board move.

**Long-game safeguard.** Count **successful board moves** only — never questions presented, wrong answers, or
elapsed time. The current playtest threshold is **12 successful moves total across both teams**. **12 is
configurable playtest balance, not locked Product balance.**

- If successful move **#12** creates a winning line → resolve that winner normally.
- If successful move **#12** completes with no winner → **before the next turn**, enter **الحسم**.

**الحسم.** Normal FIFO expiry is **suspended**: old marks no longer disappear through FIFO, newly earned marks
persist, and teams may therefore exceed three active marks. The win condition remains a normal 3-in-a-row — no
alternative scoring or tie-break condition exists.

#### Terminal fallback — FULL BOARD + NO WINNER *(approved 2026-10-06, closing the earlier blocker)*

If الحسم is active and the 3×3 board becomes completely full with neither team holding a normal three-in-a-row,
the Challenge ends in a **draw** and **no team is the Challenge winner**. The board is not reset, FIFO does not
resume, marks are not overwritten, no extra deciding puzzle is dealt, no other score is compared, and no winner
is chosen at random.

**Normal win checking always runs first.** After a committed placement:

1. check for a normal three-in-a-row → if found, that team wins and resolves normally;
2. otherwise, if الحسم is active **and** the board is full → resolve a draw;
3. otherwise continue to handoff.

#### Authoritative lifecycle *(backend + frontend implemented and verified locally; exercised end to end in the provisioned local runtime 2026-10-09; Production rollout pending)*

| Phase | Deadline | Outcome |
|---|---|---|
| Question — Fair-Start / readiness → authoritative activation | **15s** answer deadline | correct → placement phase · wrong **or timeout** → no earned move, turn handoff |
| Placement — active team's phone | **10s** placement deadline | legal placement → authoritative atomic board commit · **timeout → earned move forfeited, no board mutation, turn handoff** |
| Commit | — | increment `successfulMoveCount` → check normal win → check move #12 / الحسم transition → in الحسم, no winner and board full → draw → otherwise handoff |

There is **one authoritative deadline owner** per phase. Backend Phase 1–4 implements the 15-second question
window and 10-second placement window through the shared phase-aware deadline scheduler; placement expiry
forfeits the earned move without board mutation. The canonical Match starter is required (no random or team-array
fallback), terminal win/draw/depletion completes both the runtime round and Match convergence, and reconnect /
duplicate observation cannot redraw or double-spend a puzzle. Abort returns through the canonical challenge
cancel/board path.

**Backend implementation coverage (2026-10-07).** The pure board owns canonical team-id marks, three-live-mark
FIFO, legal oldest-cell refresh, successful-move counting, win-before-الحسم ordering, suspended FIFO in الحسم,
and the full-board draw. The plugin owns authoritative answer/placement commands, active-team-player authority,
CAS/idempotency and actor-safe projections; V1 accepts `match` and `multiple_choice` and rejects `closest`. The
supplier durably converges `question-pending` one item at a time across launch, recurring turns, reads and
reconnects, with no launch deck and no prefetch.

**Rule change (2026-11-25, product owner).** Same-cell refresh is removed: a team may place only on an empty
cell, and its oldest mark always moves once it holds three. الحسم after 12 successful moves and the draw stay.
Mentions of same-cell refresh elsewhere in this document describe the earlier rule.

**Frontend implementation coverage (2026-10-07).** The shared screen renders the authoritative 3×3 board,
active team, puzzle and stable `question-pending` state, server-derived question/placement countdowns, FIFO
expiring-mark treatment without premature removal, placement transition, الحسم, and terminal win/draw with a
safely derived winning line. Phones support projected `match` and `multiple_choice` answering, opponent waiting,
and active-team placement driven only by server-projected `legalCells` / `expiringCell`; same-cell refresh,
teammate command-race convergence, timeout and reconnect all resolve from the next authoritative snapshot with no
optimistic canonical-board mutation. The presentation parser whitelists safe question fields and carries no
`acceptedAnswers` or `correctOptionId`; reconstruction depends on no animation or client-owned gameplay state.

**Verification.** Full backend unit suite: **203 suites / 2,203 tests PASS**. Focused Moving XO units:
**6 suites / 199 tests PASS**. Moving XO real-Mongo lifecycle against an isolated `_test` database:
**23/23 PASS**. Shared regression group: **24 suites / 390 tests PASS**. Full backend integration:
**28 suites pass · 1 skipped · 2 unrelated suites fail; 294 tests pass · 13 skipped · 3 fail**. The remaining
failures are the pre-existing Music upload-path and manual-question disabled-AI HTTP-status debts; they are not
Moving XO debt. Backend typecheck, targeted lint, targeted Prettier check and diff check pass.

**Frontend verification.** Focused Moving XO frontend: **18/18 PASS**. Moving XO + routing: **76/76 PASS**.
Shared gameplay regressions: **161/161 PASS**. Full frontend: **139 files / 1,528 tests PASS**. Frontend typecheck,
targeted lint, targeted Prettier check, diff check and production build pass. No browser/pixel-level smoke was
performed at that milestone because no safe DB-free fixture exists. *(Superseded 2026-10-09: real
visual/gameplay smoke against a provisioned Moving XO runtime has since been executed in the local/dev runtime —
see below.)*

#### Provisioned LOCAL runtime gameplay smoke — ✅ VERIFIED (2026-10-09)

**Scope of this milestone.** The local/dev runtime only. It says nothing about Production, which is unchanged.

**Local runtime state as observed.** Moving XO ChallengeType **active**; Puzzles board `slot_1 = moving-xo`,
`slot_2 = bomb`, `slot_3 = read-your-opponent`, `slot_4 = closest`; **21** Moving XO-compatible items, **21**
`ready`, **0** missing `worldId`. **ركّبها is still present and was not removed.** **Series `slot_1` is still
`distributed-information`** — that stale binding remains open work. These are local/dev runtime facts and are
**not** Production state.

**Gameplay smoke — 17/17 PASS.** Board launch · Fair-Start · active-team vs waiting-phone projection · wrong
answer handoff · correct answer → placement · 15s question timeout · 10s placement timeout · normal placement ·
three-live-mark FIFO · same-cell refresh · teammate placement race · reconnect while answering · reconnect during
placement · normal 3-in-a-row win · move-12 **الحسم** transition · FIFO suspension in الحسم · full-board/no-winner
draw · terminal convergence and board return.

**Exposure / lifecycle — 5/5 PASS.** Reservation is distinct from exposure · owner-account no-repeat holds ·
reconnect does not double-expose · an abort **before** presentation spends no content · an abort **after** legal
presentation preserves the exposure already earned.

**Normal win evidence.** 5 successful moves; winning row `[0, 1, 2]`; Match points **[1, 0]**; **exactly one**
`challenge.win` score event; reload did not duplicate scoring.

**Long-game evidence.** **18 unique exposures**; **15** successful board moves; `decisivePhase = true` after the
threshold; FIFO suspended so **9 live marks** coexisted on the board; a natural full-board draw with **no score
awarded** to either team.

**Local data defect found and repaired.** The 21 temporary smoke ContentItems lacked a canonical Puzzles
`worldId`. The first genuine launch therefore resolved as catalog-empty and completed as `content-exhausted`
with no winner and no content burned — the safe depletion path behaving correctly against real bad data. Repair
ran through the canonical `PATCH /admin/content-items/:id` path, carrying each item's existing `scopeId` so
`ContentItemService` derived the correct Puzzles `worldId` and revalidated readiness. Post-write fidelity
verification confirmed the same keys, Scopes, prompts, answer payloads, statuses and compatibility arrays. This
was **21 LOCAL ContentItem mutations**. It was **not** a Production write, **not** a taxonomy mutation, **not** a
historical-content retag, and **not** a Git change.

**Non-blocking UX follow-ups observed.** None of these is a gameplay correctness failure.

1. The waiting phone can show the shell chip «دوركم» while the body correctly says the opponent is active. This
   appears to be shared/pre-existing mobile-shell behaviour, **not** a Moving XO regression.
2. The answering phone has a large vertical dead space between the prompt and the options.
3. The terminal draw/win result does not show the final XO board or explain why a draw occurred.
4. A visible player-facing **الحسم** indicator was **not proven** by the captured visual evidence.

#### Puzzles taxonomy replacement — Product decision 2026-10-09

The legacy Puzzles taxonomy is **replaced, not archived**. The six forward Scopes are the only Puzzles Scopes.
The five legacy runtime Scopes are not migrated, their 300 historical ContentItems are not retagged, and the 21
Moving XO smoke items are temporary rather than a forward baseline. Sampling confirmed why: the legacy content is
school arithmetic («كم يساوي ناتج 7 × 8؟»), letter recall («كم عدد حروف كلمة مدرسة؟»), symbol recall and pure
trivia («ما أكبر محيط في العالم؟») — retagging it would import exactly what `PUZZLES_WORLD_NO_TRIVIA` excludes.

**§18.3 (General Knowledge → a Scope of عالم الالغاز) is SUPERSEDED.** No trivia Scope belongs in Puzzles. The
standalone معلومات عامة **World** is a separate thing and is untouched.

**✅ Phase 1 — source/authoring: complete.** Provisioning spec, manifest generator, regenerated manifest, six new
Scope profiles, nine legacy profiles deleted, `WORLD.md` retargeted, `ai/scripts` tests 127/127 PASS. No second
Puzzles authoring taxonomy remains. The ركّبها-coupled `ai/.opencode/knowledge/architecture/PUZZLE-FAMILY.md`
carries a SUPERSEDED banner for its Scope routing only; re-routing its families belongs to the deliberate ركّبها
replacement task.

**✅ Production taxonomy replacement COMPLETE (2026-10-10).** Two steps, both verified by read-back. First the
six Scope identities were **created** in Production under the Puzzles World through the canonical admin path,
under a target-bound plan hash. Then the legacy taxonomy was **retired** through the canonical Admin APIs:

| Verified Production mutation | Count |
|---|---|
| Legacy Puzzles ContentItems retired | **30** |
| Legacy Puzzles Scope rows retired | **8** |
| Forward Scopes remaining | **6**, all `active`, correct Arabic names, correct worldId |
| Real content in those six Scopes | **0** |

Production Puzzles now contains **exactly** `observation-illusions` · `wordplay-letters` ·
`numbers-estimation` · `assembly-rotation` · `paths-motion` · `spot-the-error`, and no legacy Puzzles Scope.

**Live-runtime safety gate (pre-cleanup, read-only).** 29 dependency records → **11 unique stale gameplay
chains**; classification **A=0 · B=11 · C=0 · D=0**. No genuinely live and no ambiguous chain existed. The 11
stale chains were **not** cancelled, removed or mutated — they are separate lifecycle debt and remain open work,
and must not be described as active gameplay. Matches, sessions, runtimes, scores and exposure history were all
preserved; source inspection confirmed beforehand that a historical Match whose Scope row is gone degrades to an
empty Scope label rather than erroring, so no tombstone was required.

**Not part of this.** No content authored or promoted (Production forward Puzzles content is **⬜ 0 real
items**), no Moving XO Production rollout, no board change, no deployment.

**🚧 Phases 2–5 — LOCAL runtime: not started.** The six Scopes exist in no *local* runtime; no new smoke content; no
new-taxonomy gameplay smoke; the 300 legacy items, the 21 smoke items and the five legacy Scope rows are all
still present locally and unchanged. **Blocked on admin API access** — the canonical `POST /admin/worlds/:id/scopes`
path needs an admin token, and admin is granted by hand in MongoDB by deliberate policy, so there is no automated
path. Raw Mongo writes would bypass `ScopeService` validation, readiness revalidation and the reference guards,
and were not used.

**Match-history integrity — resolved by inspection; no tombstone required.** `MatchSnapshotComposer.describeScopes`
is defensive (`try/catch` plus `byId.get(scopeId) ?? ''`) and `list-my-matches` only copies ids, so a deleted
Scope row degrades a historical Match to an empty Scope name rather than breaking it. Scope deletion is guarded
only by `SCOPE_NOT_EMPTY` and the legacy-questions guard, which counts **0** for all five Scopes. Hard deletion
after content removal is therefore safe for the 37 historical Matches.

#### Canonical Puzzle Family Library V1 — ✅ PRODUCT/AUTHORING APPROVED (2026-10-20)

Human Product has **APPROVED** Canonical Family Library V1 across all six forward Puzzles Scopes. This settles the
authoring knowledge foundation for Puzzles World before any production content generation begins.

| # | Scope (player-facing Arabic) | Canonical technical slug | Approved Families | Primary Cognitive Identity |
|---|---|---|:---:|---|
| 1 | قوة الملاحظة والخداع البصري | `observation-illusions` | **14** | Notice what is already present in the static visual (`«Did you notice it?»`) |
| 2 | التلاعب بالكلمات والحروف | `wordplay-letters` | **15** | Language structure itself is manipulated, dissected, or reassembled |
| 3 | أرقام وتقديرات | `numbers-estimation` | **12** | Playful numerical intuition, visual estimation, and pattern discovery (not worksheets) |
| 4 | تركيب وتدوير | `assembly-rotation` | **13** | Mentally manipulate, fold, slice, assemble, or rotate the object itself |
| 5 | مسارات وحركة | `paths-motion` | **12** | Simulate dynamic physical evolution across time or deterministic kinetic chains |
| 6 | اكتشف الخطأ | `spot-the-error` | **12** | Infer an objective rule from material, then locate the single element breaking it |
| **Total** | **All six Scopes** | | **78** | **Approved Canonical Puzzle Families (V1)** |

**Status discipline.** This milestone means:
- ✅ Product/Authoring architecture approved.
- ✅ Canonical Family Libraries authored directly in the existing `SCOPE.md` and `KNOWLEDGE.md` profiles.
- ✅ Context resolution (`resolve_authoring_context.py`) and test suite (`test_authoring_context.py`) verified (16/16 PASS).

It explicitly does **NOT** mean:
- Production forward Puzzles content exists (remains **⬜ 0 real items**).
- Real question batches have been authored or generated.
- ContentItems were created or promoted.
- Database was mutated.
- Moving XO was deployed to Production (remains local/dev runtime only, §23.11).
- Puzzles World is launch-ready or gameplay production-verified.
- Media enrichment was performed.

**Approved Family Library governance.**
- **Canonical generation flow:** `Scope ➔ Approved Family ➔ Mechanic Fit ➔ Difficulty Levers ➔ Original Question Craft ➔ QA`.
- Generators must strictly **READ** from registered approved Families; generators must **NEVER** silently declare or invent new canonical Families during batch authoring.
- **New Family flow:** `Candidate proposal ➔ distinctness proof ➔ cross-Scope overlap audit ➔ mechanic-fit audit ➔ abstract interaction examples ➔ Human Product approval ➔ canonical library addition`.

**Notable approved architectural decisions:**
- **`plural-form` inside `wordplay-letters`:** «جمع الكلمات ومفرداتها» is an internal Family, **not** a Scope. Product identity is anchored on fast recognition/production of familiar Modern Standard Arabic vocabulary (صندوق ➔ صناديق، مفتاح ➔ مفاتيح). Obscurity is explicitly rejected as a difficulty lever.
- **Separation of dot operations & Product Revision (2026-10-21):** `dotless-disambiguation` (recovering an undotted target skeleton via sentence context; Closest `DO_NOT_FORCE`) and `dot-shift` (transforming words across the same letter skeleton; Closest `DO_NOT_FORCE`) are separate canonical Families. Visible-dot counting (`dot-count`) was retired by Human Product and replaced 1-to-1 with `dotless-disambiguation` (Arabic authoring name: **قراءة الكلام بدون نقاط**). Target-only undotted word within a normally readable sentence is the approved visual direction; full-sentence dot removal was prototyped and rejected as default. RYO `EXCELLENT`, Moving XO `EXCELLENT`, Bomb `LIMITED`, Closest `DO_NOT_FORCE`. Pilot item `PILOT-01-WRD-06` is reopened as `REAUTHOR REQUIRED / RETIRED FAMILY (HUMAN PRODUCT REVIEW PENDING)`. Total library count remains exactly **78 Families** across all six Scopes (`wordplay-letters` remains exactly 15).
- **Rejection of worksheet drift:** Direct school arithmetic drill (`digital-sum-root`) was rejected. Patterns must produce short discoverable "aha!" insights.
- **Rejection of physics textbook recall:** `pendulum-collision-transfer` was rejected; all `paths-motion` puzzles must be visually self-contained and deterministic.
- **Overlap cleanup:** `spot-the-error` does not duplicate `observation-illusions` ownership of impossible Escher geometries (`impossible-object-perception`) or isolated asymmetry defects (`visual-asymmetry-detection`).
- **Honest Closest ratings:** Exact derived logical/algebraic answers (`missing-number-pattern`, `number-relationship-grid`, `balance-scale-weight`) are rated `DO_NOT_FORCE` or `LIMITED`. Proximity scoring is reserved for genuine continuous/discrete quantities (`visual-quantity-estimate`, `proportion-estimate`, `geometric-area-estimate`, `time-angle-intuition`, `between-two-anchors`).
- **Rejection of index-as-distance:** Treating categorical step/item indexes (1..N) as fake numeric sliders is strictly forbidden across all Scopes.
- **Media standard:** Static vector illustrations with unambiguous directional indicators are the safe approved default for `paths-motion`; animation is not required.
- **Detailed specifications:** Complete 14-field contracts, interaction shapes, anti-patterns, and difficulty levers remain documented directly in each Scope's [`KNOWLEDGE.md`](ai/.opencode/skills/worlds/puzzles/scopes/) file.

#### Still pending (rollout / replacement)

**First Real Forward Puzzles Content Pilot** *(open work: validate that approved Family Library V1 produces diverse, mechanic-native content without trivia/worksheet drift; Production forward Scopes hold **0 real items**)* ·
**real Puzzles content authoring/promotion** ·
**LOCAL runtime Phases 2–5** *(the local runtime still carries the stale 5-Scope / 321-item taxonomy; only
Production has been replaced)* · **stale gameplay lifecycle debt** *(the 11 preserved chains)* *(the 21 provisioned items are temporary smoke content)* · **deliberate ركّبها
replacement/removal** · **Series stale-binding cleanup** · **Production rollout** · **deployment**.

*(Runtime ChallengeType provisioning, Puzzles board binding and the provisioned-runtime gameplay smoke were on
this list until 2026-10-09; they are now done **in the local/dev runtime only** and remain entirely open for
Production.)*

#### Still unresolved (Product follow-up)

**Final player-facing Arabic Signature name** · **player-facing content-depletion UX and copy**. Depletion
behaviour must eventually be safe and explicit in the runtime, but its Product-facing treatment is not approved.
Nothing else from the original follow-up list remains open: the answer contract, question timer, placement
surface, placement window, the full-board terminal and — as of 2026-10-09 — the **canonical technical Scope
slugs** are all approved above.

## 24. P0 Fair-Start Presentation Activation — ✅ IMPLEMENTED & VERIFIED

The Fair-Start engineering milestone is complete in source and automated QA. The authoritative release is
`fad3f08` (`feat(gameplay): add fair challenge presentation activation`), committed on
`fix/timed-challenge-fair-start`, pushed to the feature branch, and fast-forwarded to `origin/main` without a merge
commit or force push.

Fair-Start separates challenge launch/reservation from gameplay presentation. Before the required presentation
surface(s) are ready, playable content remains hidden, playable deadlines/clocks remain inert, and selection or
reservation is not counted as exposure. Once readiness is authoritatively satisfied, the server stamps one
`presentationActivatedAt`, starts the full configured gameplay window, and continues the existing server-owned
deadline/clock lifecycle. No client-owned timeout or fixed-delay fallback was introduced.

The shared foundation covers Combo, Bomb, Closest, One Clue, Rakkibha, and RYO. Bomb retains its continuous
session/team clock; runtime-state mechanics remain activation-gated; RYO remains an interaction-deadline mechanic.
RYO's initial barrier requires the shared/controller surface, the current server-assigned answerer, and the current
server-assigned decider. Readiness is bound to the server-observed Socket.IO connection; disconnect, reconnect, and
reassignment invalidate stale readiness. RYO prepares the first interaction inertly, then opens and anchors its
deadline at activation. Private answer/decision state and canonical scoring remain unchanged.

Frontend preparation shells, runtime/revision-bound acknowledgement, retry, reconnect re-acknowledgement, and
no-flash playable-content protection are implemented and covered by automated tests.

**QA evidence:** backend 180 suites / 1,695 tests; focused RYO 2 suites / 22 tests; real-Mongo RYO integration 1
suite / 8 tests; frontend 89 files / 911 tests; focused RYO/runtime 37/37; backend/frontend typecheck and builds
passed; changed-file backend lint had 0 errors (4 unrelated existing Bomb media-probe warnings); frontend lint
passed with the existing Rakkibha `<img>` warning; `git diff --check` passed.

**Git/deployment evidence:** local and remote release are `fad3f08`; production frontend and backend are healthy,
and Fair-Start presence was observed in the served frontend marker (`presentation-ready`) and the recognized backend
`PresentationReady` route. Render did not expose an exact deployed Git SHA through available tooling, so exact
backend deployment identity is not claimed.

**⚠️ KNOWN FOLLOW-UP:** the real Production RYO controller + answerer + decider multi-device playtest remains
unexecuted and deferred to manual playtesting. This is a deployment-side verification follow-up, not an implementation
gap, and must not be described as passed.

---

## 25. Music World — Taxonomy, Content, Media & Production Release (2026-09-03)

✅ **RELEASED TO PRODUCTION.** Music is `active` / `ready`, carries 50 promoted
Content Items and 27 ingested media assets, and passed a Production gameplay
smoke. The verified end state is **§25.10**; everything before it is the record
of how the World got there and is preserved as history, not as current status.

> **Reading this section.** Subsections 25.1–25.5 are the approved product
> decisions and the plan they produced. 25.6–25.9 are the milestones executed
> against that plan, in order. Where one of them states a blocker — media not
> started, a master cue unverified, taxonomy not yet reconciled — that sentence
> is the state *at the time it was written*; each is marked with what superseded
> it. Do not quote a milestone's in-flight blocker as the current state.

### 25.1 Approved Forward Music Scope Taxonomy

The final Scope identity for the Music World (`music` / `الأغاني`) is officially approved as four focused cultural pillars:

| Canonical Slug | Player-Facing Arabic Name | Cultural Scope & Content Boundaries | Scope Status |
|---|---|---|:---:|
| `saudi-music` | **أغاني سعودية** | Saudi traditional, golden-era, and contemporary pop/sheilat (Mohammed Abdu, Talal Maddah, Abadi Al-Johar, Rabeh Saqer, Abdul Majeed Abdullah, Ayed). | 🟡 Approved |
| `gulf-music` | **أغاني خليجية** | Kuwaiti, Emirati, Bahraini, Qatari, and Omani music traditions and modern pop (Nawal Kuwaitia, Abdallah Al Rowaished, Nabeel Shoail, Hussain Al Jassmi, Miami Band, Majid Al Mohandis). | 🟡 Approved |
| `egyptian-music` | **أغاني مصرية** | Egyptian classical, golden-era Tarab, and modern Egyptian pop/indie (Umm Kulthum, Abdel Halim Hafez, Amr Diab, Mohamed Hamaki, Sherine, Hamza Namira). **Supersedes `arabic-music`.** | 🟡 Approved |
| `international-music` | **أغاني أجنبية** | Global Western, English, and international pop, rock, and electronic hits (Michael Jackson, Queen, The Beatles, Coldplay, The Weeknd, Lady Gaga). | 🟡 Approved |

**Status:** 🟡 **DESIGN / PRODUCT APPROVED — RUNTIME TAXONOMY RECONCILIATION NOT YET IMPLEMENTED.**
> **Superseded (§25.6):** the runtime reconciliation was executed in Production on 2026-09-03; the live Scopes now carry these canonical slugs.

#### Product Policy & Guardrails:
1. **`egyptian-music` Supersedes `arabic-music`:** The previous broad Arabic Music concept (`arabic-music` / أغاني عربية) is permanently superseded. Egypt represents a dense, culturally recognizable pillar with distinct musical dialect and artist legacy. Overbroad pan-Arab blending is replaced by clear regional focus.
2. **Player-Facing Name for Foreign Music:** The canonical technical slug remains `international-music` to preserve repository convention, but its official player-facing Arabic name is settled as **أغاني أجنبية** (replacing "أغاني عالمية"). No redundant `foreign-music` slug is introduced.
3. **Product Direction Only:** This milestone approves product direction only. It does **not** claim that canonical runtime Scopes currently exist in Production.

---


### 25.2 Music Content Identity & Freshness Policy (NEW)
The approved forward identity for the Music World is a **living, current catalog** that reflects what players actively listen to and talk about today, not just historical trivia.

**Freshness Bands (As of Sept 2026):**
- **CURRENT / RECENT (~50–60%):** Primarily the last ~3 years (2024–2026), plus older content ONLY if genuinely resurging in current culture (e.g., major revival, active trend).
- **MODERN FAMILIAR (~20–30%):** Roughly 2010–2023. Culturally familiar to younger players, but no longer a new/current release.
- **CLASSIC / ICON (~15–20%):** Older catalog, legacy material, culturally treated as a classic.
*(Note: Percentages are directional targets to ensure the World feels alive, not strict mathematical quotas).*

**Difficulty is Independent from Age:**
- A "Current" song can be Easy (mega-hit), Medium (known recent song), or Hard (legitimate recent release with a smaller audience, ~1M views or below). Do not use raw views as a permanent acceptance threshold, only as a discovery/difficulty signal.

**Mechanic Applications:**
- **First Note:** Skews Current/Recent for maximum bidding tension.
- **RYO:** Mix current culture with enduring knowledge. Opponent-reading tension is strongest with modern cultural relevance.
- **Closest:** Avoid volatile numbers (streams, views, followers). Use durable numeric facts, allowing more historical/modern anchors, but inject enough 2024-2026 subject matter to avoid feeling like a history quiz.
- **Bomb:** Image ONLY for forward authoring — every item carries an image, and text-only items are no longer authored (2026-11-22, §23.4; before that date this line read "Text + Image ONLY"). 🔊 **A SOUND IS ALLOWED IN THE MUSIC WORLD ONLY** (owner, 2026-12-27, replacing the former audio ban): 3 seconds at most, a clip people recognise from those seconds, played by itself on the shared screen, with the team clock waiting for the clip. The clip never contains the answer. Audio stays banned for Bomb in every other World.

### 25.3 Content Re-Scoping & Impact Analysis

#### A. Music × Bomb Question Craft R1 (15 Approved Items Audited)
Source: `music_bomb_playtest_02.json` (approved in Playtest 02 milestone). Evaluated against the new 4-Scope taxonomy:
- **`saudi-music` (4 items) — All 4 Reusable:**
  - `bomb-music-sau-001` (Audio): Mohammed Abdu — *Al-Amaken* (Intro recognition).
  - `bomb-music-sau-002` (Text): Abdul Majeed Abdullah — *Ya Tayeb...* (*Al-Qalb* lyric completion).
  - `bomb-music-sau-003` (Text): Abadi Al-Johar (*Okhtoboot Al-Oud* nickname).
  - `bomb-music-sau-004` (Audio): Talal Maddah (*Sawt Al-Ard* vocal timbre).
- **`gulf-music` (4 items) — All 4 Reusable:**
  - `bomb-music-gulf-001` (Audio): Nawal Kuwaitia (*Qitharat Al-Khaleej* vocal timbre).
  - `bomb-music-gulf-002` (Text): Abdallah Al Rowaished — *Dunya Al-Walah*.
  - `bomb-music-gulf-003` (Text): Hussain Al Jassmi (Emirati nationality attribute).
  - `bomb-music-gulf-004` (Image): Nabeel Shoail (*Bulbul Al-Khaleej* portrait visual).
- **`egyptian-music` (4 items evaluated) — 3 Reusable, 1 Excluded:**
  - `bomb-music-arab-001` (Audio): Umm Kulthum — *Enta Omri* (Iconic Khorshid guitar intro) $\rightarrow$ ✅ **Valid Egyptian.**
  - `bomb-music-arab-003` (Text): Amr Diab — *Tamally Maak* lyric completion $\rightarrow$ ✅ **Valid Egyptian.**
  - `bomb-music-arab-004` (Text): Mohamed Hamaki first name attribute $\rightarrow$ ✅ **Valid Egyptian.**
  - `bomb-music-arab-002` (Text): Fairuz real first name (*Nouhad*). ⚠️ **Excluded from Egyptian Music.** Fairuz is Lebanese/Levantine, not Egyptian. Must not be promoted under `egyptian-music`. Preserved in authoring history for future Levantine/regional expansion.
- **`international-music` (3 items) — All 3 Reusable:**
  - `bomb-music-intl-001` (Audio): Michael Jackson — *Billie Jean* (Bassline/drum groove).
  - `bomb-music-intl-002` (Text): Lady Gaga real first name (*Stefani*).
  - `bomb-music-intl-003` (Image): The Beatles — *Abbey Road* zebra crossing cover without text.
- **Bomb Reusability Summary:** **14 / 15 items reusable**. Egyptian retains 3 valid items, satisfying minimum playability ($\ge 3$ per scope).

#### B. Music Signature «من أول نغمة» Wave 01 R2 (12 Approved Items Audited)
Source: `music-first-note-playtest-wave-01.source.json` (12 local master audio clips on disk). Evaluated against the new taxonomy:
- **`saudi-music` (3 items) — All 3 Reusable:**
  - `mus-not-001`: Ayed — *Faman Allah* (2020, acoustic guitar intro).
  - `mus-not-002`: Rabeh Saqer — *Seqa Allah* (2015, oud/khebaiti groove).
  - `mus-not-003`: Abu Bakr Salem — *Ser Hubbi* (1980, classic strings/oud).
- **`gulf-music` (3 items) — All 3 Reusable:**
  - `mus-not-004`: Majid Al Mohandis — *Hattan* (2020, piano/strings).
  - `mus-not-005`: Nawal Kuwaitia — *Methel El Naseem* (2016, dramatic Sahm strings).
  - `mus-not-006`: Miami Band — *Sabbouha* (HISTORICAL METADATA: 1997, fast synth dance intro) -> Forward canonical metadata corrected to 1991.
- **`egyptian-music` (3 items evaluated) — 2 Reusable, 1 Excluded:**
  - `mus-not-007`: Hamza Namira — *Fadi Shewaya* (2020, acoustic guitar) $\rightarrow$ ✅ **Valid Egyptian.**
  - `mus-not-008`: Sherine — *Mashaaer* (2013, piano/cello drama) $\rightarrow$ ✅ **Valid Egyptian.**
  - `mus-not-009`: George Wassouf — *Tabeeb Garrah* (1999). ⚠️ **Excluded from Egyptian Music.** George Wassouf is Syrian/Levantine, not Egyptian. Must not be promoted under `egyptian-music`. Preserved in authoring history for future expansion.
- **`international-music` (3 items) — All 3 Reusable:**
  - `mus-not-010`: The Weeknd — *Blinding Lights* (2020, synthwave hook).
  - `mus-not-011`: Coldplay — *Viva La Vida* (2008, string percussion riff).
  - `mus-not-012`: Queen — *Another One Bites the Dust* (1980, funk bassline).
- **first_note Reusability Summary (HISTORICAL):** **11 / 12 items reusable**. Requires **1 new Egyptian replacement song** to restore the minimum 3-song playable pool. -> **SUPERSEDED (COMPLETED)**: Canonical 12-item pack is now authored including the replacement.

#### C. Historical 36 One-Clue Media Intents (`ai/.opencode/media-intents/music/`)
36 structured audio search intents (9 per scope across previous 4 scopes) preserved in authoring assets. One Clue is excluded from forward Shared Core board coverage; these intents remain valuable reference vocabulary for audio enrichment discovery.

---

### 25.4 Minimum Playable Content Plan & Deficit Analysis

#### Forward Music Board Composition:
1. **Signature:** `first_note` / من أول نغمة (Music recognition auction)
   - **Status**: ✅ **MECHANIC IMPLEMENTED & VERIFIED IN SOURCE** (§16.6) · ✅ **MASTER AUDIO PLAYBACK CONTRACT IMPLEMENTED & VERIFIED IN SOURCE (2026-09-03)** · ⬜ **MEDIA CATALOG INCOMPLETE** · ⬜ **NOT DEPLOYED**
     - *Verified 2026-09-03:* the server already freezes and projects the winning bid as `finalBidSeconds`; the shared surface loads the one Master and stops at that offset. The stop is watched by `requestAnimationFrame`, `timeupdate` and a defensive timer together (`use-bounded-audio.ts`) because `timeupdate` alone lands within ~250ms — a quarter of everything a 1-second bid buys. Auto-start is keyed on Master + bid, so a re-render, a duplicate runtime update or a reconnect adopting identical state does not restart the clip; leaving the stage stops it. Steal reuses the same Master and the same frozen bid. **No runtime clipping/ffmpeg, and no media file is trimmed.**
     - *Privacy (verified):* the Master URL is projected **only** to the shared surface — `publicState` deletes `audioJson` for any actor carrying a `teamId`, so player/controller phones never receive it. Bounded playback is therefore a presentation guarantee on a surface players do not control, not a client-side secret.
     - *Still outstanding:* media enrichment (only Pilot Wave 01A is Human Media Approved), Production content promotion, board binding, activation. Nothing here is deployed.
   - **Auction Rules**: Continuous free integer bidding from 15 seconds down to 1 second. (No fixed choices like 1/3/7/15). Lowest final bidder wins first-answer priority. Wrong answer allows the opposing team one steal attempt. The steal uses the EXACT SAME winning `bidSeconds`.
   - **Master Audio Contract**: Exactly ONE canonical Master Audio cue per item. Prepared slightly >15.0s (e.g., 15.1-15.25s) to guarantee a full 15.0s window. NO artificial padding, time-stretching, or generating multiple files for different bids.
   - **Playback Contract**: Server owns the authoritative `bidSeconds`. Frontend loads the single Master Audio, plays only the first `X` seconds corresponding to `bidSeconds`, and stops. NO runtime clipping/ffmpeg; bounded playback only.
   - **Authoring Contract**: Non-zero start timestamp allowed if it fulfills: canonical studio version, continuous audio, no title leakage, useful progression.
   - **QA Checkpoints**: Media quality should progress from challenging (1-3s), to clearer (4-7s), to fair (8-15s). 1/3/7/15 are QA review checkpoints, NOT fixed auction options.
2. **Shared Core:** `read-your-opponent` / اقرأ خصمك
3. **Shared Core:** `closest` / مين أقرب
4. **Shared Core:** `bomb` / القنبلة
   - **FORWARD BOMB MODALITY POLICY:** ✅ TEXT / ✅ IMAGE ONLY.
   - 🔊 **A SOUND IS ALLOWED IN THE MUSIC WORLD ONLY** (owner, 2026-12-27, replacing the former audio ban): 3 seconds at most, a clip people recognise from those seconds, played by itself on the shared screen, with the team clock waiting for the clip. The clip never contains the answer. Audio stays banned for Bomb in every other World.

*(One Clue is NOT part of forward Shared Core coverage).*

#### Minimum Playability Requirement:
$\ge 3$ READY items per Scope per mechanic ($3 \times 4 = 12$ per mechanic across 4 Scopes; **48 total World READY items**).

| Mechanic | Target per Scope | Total Target | Reusable Approved Authored | Deficit After Reuse | New Authoring Required |
|---|:---:|:---:|:---:|:---:|:---:|
| **Bomb** | $\ge 3$ | 12 | **14** (Saudi 4, Gulf 4, Egyptian 3, Foreign 3) | 0 | **0** *(meets minimum)* |
| **first_note** | $\ge 3$ | 12 | **11** (Saudi 3, Gulf 3, Egyptian 2, Foreign 3) | 1 in Egyptian | **1** *(1 Egyptian replacement)* |
| **Read Your Opponent** | $\ge 3$ | 12 | **0** | 12 (3 per Scope) | **12** (3 per Scope) |
| **Closest** | $\ge 3$ | 12 | **0** | 12 (3 per Scope) | **12** (3 per Scope) |
| **TOTAL WORLD MINIMUM** | — | **48** | **25** | — | **25 new items** |

> [!IMPORTANT]
> **HISTORICAL NOTE:** Previously, 25 new items were required for minimum playability (12 RYO + 12 Closest + 1 Egyptian first_note replacement song). **As of the Minimum Content Authoring Milestone, this deficit has been fully resolved.**

---

### 25.5 Status Discipline & Operational Guardrails

| Workstream / Dimension | Status | Reality & Next Action |
|---|:---:|---|
| **Music Scope Taxonomy** | 🟡 **DESIGN APPROVED — NOT IMPLEMENTED** | Approved forward taxonomy: `saudi-music`, `gulf-music`, `egyptian-music`, `international-music`. No runtime scope mutation performed. |
| **Production Taxonomy Reconciliation** | ✅ **IMPLEMENTED & VERIFIED — PRODUCTION TAXONOMY RECONCILED** | Live database scopes updated in-place via targeted utility (2026-09-03). Canonical taxonomy applied. Content promotion pending. |
| **Music Board Configuration** | ⬜ **NOT DONE** | 0 board slots bound in Production; 4 empty slots with blockers. Board binding pending taxonomy reconciliation and content promotion. |
| **Music Activation** | ⬜ **NOT DONE** | Status remains `draft` and `not_ready`. No match availability. |
> **Superseded (§25.10):** Music released to Production on 2026-09-03 — World `active`/`ready`, 50/50 Content Items promoted, 27/27 media ingested, gameplay smoke PASS. The line above is the state when it was written.
| **Signature Implementation** | ✅ **IMPLEMENTED & VERIFIED IN SOURCE** *(2026-09-03)* | `first_note` auction plugin, challenge launcher, Admin controls. Server-authoritative `finalBidSeconds` and bounded single-Master prefix playback are implemented and covered by regression tests (bids 1/7/15, >15s Master, one URL across bids, steal parity, reconnect, duplicate-update idempotency, unmount cleanup, phone projection). Rollout — media, promotion, board, activation, deployment — remains outstanding. |
| **Reusable Authored Content** | ✅ **VERIFIED IN ARCHIVES** | 14 Bomb items (Playtest 02 approved); 11 first_note items (reviewed & local master audio clips verified on disk). |
| **New Authoring Backlog** | ⚠️ **PRODUCT CONTENT REBALANCE REQUIRED** | Minimum quantity was authored, but the catalog now requires a freshness audit/rebalance before media enrichment to meet the new 50-60% Current/Recent identity. |
| **Media Enrichment** | ⏸️ **PAUSED** | Media enrichment is frozen until the content freshness rebalance is completed and replacement items are finalized. |

#### Follow-Up Reconciliation Governance:
- Reconcile current live generated Scope IDs/slugs safely without creating duplicate Scopes.
- Determine whether existing live empty Scopes (`6a9341...`) should be renamed/re-slugged in place rather than recreated.
- Maintain strict separation: documentation approval is not runtime mutation; Git commit is not deployment; local files are not the public site.


### 25.6 Production Taxonomy Reconciliation Milestone (2026-09-03)
✅ **EXECUTED AND VERIFIED IN REAL PRODUCTION.**

The previously drifted live scopes were updated in-place via a targeted repository utility (`ai/scripts/reconcile_music_scopes.py`), running in the working tree (not committed/pushed as deployed application code).

**Final Production Scopes (Verified):**
- `saudi-music` → أغاني سعودية (ObjectId: `6a9341ae9da851231e2bdc71`)
- `gulf-music` → أغاني خليجية (ObjectId: `6a9341c49da851231e2bdcb5`)
- `egyptian-music` → أغاني مصرية (ObjectId: `6a9341c99da851231e2bdcf8`)
- `international-music` → أغاني أجنبية (ObjectId: `6a9341f29da851231e2bdd82`)

**Idempotency & Purity Checks:**
- 4 / 4 EXISTS_IDENTICAL
- CREATE = 0 | UPDATE = 0 | DELETE = 0
- Old generated slugs (`songs`, `scope-*`) no longer resolve.

**Preserved Runtime State:**
- World status remains `draft`.
> **Superseded (§25.10):** Music released to Production on 2026-09-03 — World `active`/`ready`, 50/50 Content Items promoted, 27/27 media ingested, gameplay smoke PASS. The line above is the state when it was written.
- Music ContentItems remain `0`.
- Music Board bindings remain `0`.
- Activation was not performed.

### 25.7 Minimum Content Authoring Milestone (2026-09-03)
✅ **PRODUCT CONTENT AUTHORED & HUMAN-APPROVED FOR MINIMUM PLAYABLE COVERAGE**

For the approved forward 4-Scope Music taxonomy, minimum **AUTHORING coverage is now satisfied** for all four required mechanics.
✅ **MINIMUM CONTENT AUTHORING COVERAGE SATISFIED**


#### Forward Content Coverage (Product-Approved)

**1. Read Your Opponent (RYO) — 3/3/3/3**
- **Status**: ✅ HUMAN_PRODUCT_APPROVED
- **Total**: 12 items
- **Distribution**: Saudi (3), Gulf (3), Egyptian (3), International (3)
- **Artifacts**: `music-ryo-batch-01.source.json`, `music-ryo-batch-01-review.html`
- **Media Profile**: Audio (5), Image (3), Text (4)

**2. Closest (مين أقرب) — 3/3/3/3**
- **Status**: ✅ HUMAN_PRODUCT_APPROVED
- **Total**: 12 items
- **Distribution**: Saudi (3), Gulf (3), Egyptian (3), International (3)
- **Artifacts**: `music-closest-batch-01.source.json`, `music-closest-batch-01-review.html`
- **Media Profile**: Text-only

**3. Bomb (سؤال القنبلة) — 4/4/3/3**
- **Status**: Forward-compatible (14 / 15)
- **Distribution**: Saudi (4), Gulf (4), Egyptian (3), International (3)
- *Note:* The old Fairuz item is historically preserved but NOT eligible for `egyptian-music` and not counted in forward coverage.
- *Status:* Minimum playability is satisfied (>=3 per scope). Media still outstanding for applicable Bomb items.

**4. first_note (من أول نغمة) — 3/3/3/3**
- **Status**: ✅ HUMAN_PRODUCT_APPROVED
- **Total**: 12 items
- **Artifacts**: `music-first-note-batch-01.source.json`, `music-first-note-batch-01-review.html`
- **Canonical Forward Inventory**:
  - `mus-not-001` (`saudi-music`): Ayed — Faman Allah
  - `mus-not-002` (`saudi-music`): Rabeh Saqer — Seqa Allah
  - `mus-not-003` (`saudi-music`): Abu Bakr Salem — Ser Hubbi
  - `mus-not-004` (`gulf-music`): Majid Al Mohandis — Hattan
  - `mus-not-005` (`gulf-music`): Nawal Kuwaitia — Methel El Naseem
  - `mus-not-006` (`gulf-music`): Miami Band — Sabbouha *(Factual Correction: 1997 → 1991)*
  - `mus-not-007` (`egyptian-music`): Hamza Namira — Fadi Shewaya
  - `mus-not-008` (`egyptian-music`): Sherine — Mashaaer
  - `mus-not-013` (`egyptian-music`): Angham — Sidi Wesalak
  - `mus-not-010` (`international-music`): The Weeknd — Blinding Lights
  - `mus-not-011` (`international-music`): Coldplay — Viva La Vida
  - `mus-not-012` (`international-music`): Queen — Another One Bites the Dust
- *Note:* The old `mus-not-009` (George Wassouf) is historical/non-forward and NOT counted toward `egyptian-music`.

**Media Follow-Up (mus-not-013)**
⚠️ **MEDIA_TIMING_FOLLOWUP_REQUIRED**
> **Resolved (§25.9, §25.10):** media enrichment completed and 27/27 assets were ingested and verified in Production. The `mus-not-013` master below is no longer outstanding, and the first_note Master Audio contract is implemented and verified in source (bounded prefix playback, server-authoritative `finalBidSeconds`).
- `mus-not-013` (أنغام — سيدي وصالك) is ✅ HUMAN_PRODUCT_APPROVED.
- However, the 15-second-safe audio master is **NOT YET VERIFIED**. The current proposed opening cue appears to provide approximately 14 seconds before vocal/title leakage.
- *Action Required Before Production Promotion:* Media enrichment must either identify a defensible full 15-second answer-safe master window OR revise the media cue/item. (Product approval of the song/clue is not downgraded).

### 25.8 Music Current Rebalance Wave 01
- **Status**: ✅ HUMAN PRODUCT APPROVED
- **Status**: ✅ CANONICALIZED AT AUTHORING LEVEL
- 24 / 24 approved replacements.
- **Final Forward Catalog**: 50 items (12 RYO, 12 Closest, 14 Bomb, 12 first_note).
- **Freshness**: 24 Current (~48%), 18 Modern (~36%), 8 Classic (~16%).
- **Result**: The directional freshness target is now materially satisfied for the launch catalog. (Not yet Production-ready due to pending media pipeline gating).


### 25.9 Music Media Enrichment Wave 01
- **Status**: 🚧 MUSIC MEDIA ENRICHMENT — REAL LOCAL ASSETS COMPLETE, PENDING HUMAN MEDIA REVIEW
- Truth audit established:
  - 0 real Music audio assets (PREVIOUS)
  - 0 real Music image assets (PREVIOUS)
  - 25 generated files were zero-byte placeholders (and have been deleted)
  - Previous media review artifact invalid (and has been removed)
- **Current state**:
  - ✅ Forward selector implemented & verified
  - ✅ Music 50-item forward content Human Product Approved
  - ✅ Canonical media contracts reconciled
  - ✅ **MEDIA PILOT WAVE 01A HUMAN APPROVED**: 5 items (`mus-not-001`, `mus-not-011-v2`, `mus-not-013`, `music-ryo-002-v2`, `bomb-music-sau-001-v2`) verified via real iTunes API / authentic imagery.
  - 🚧 **WAVE 01B PREPARED**: 22 remaining real local media assets (16 Audio, 6 Images) prepared via canonical sources, passed technical decode/duration QA, now pending Product review.
  - No R2 uploads occurred.
> **Superseded (§25.10):** Music released to Production on 2026-09-03 — World `active`/`ready`, 50/50 Content Items promoted, 27/27 media ingested, gameplay smoke PASS. The line above is the state when it was written.
  - No Production promotion occurred..
- ⚠️ **Promotion Blocker**: Music canonical Production promoter adapter/milestone still required before Production dry-run because current Music packs (`items[]` shape) are not yet registered/shape-adapted for `promote_approved_content.py`.

### 25.10 Production Rollout Final Status — ✅ RELEASED & VERIFIED (2026-09-03)
✅ **Music Content** — 50 / 50 promoted to Production
✅ **Music Media** — 27 / 27 ingested to Production R2 and verified
✅ **Music Board Binding** — implemented & verified in Production
✅ **Music World** — ACTIVE / READY
✅ **Music Production Gameplay Smoke** — PASS
✅ **first_note runtime/source** deployed & verified
✅ **forward selector** — 50 forward / 0 archived

*Important Guardrails Preserved:*
- Bomb friendly-copy rule is intact
- first_note Artist Anchor rule is intact
- 20 Audio / 7 Images media profile is strictly verified
- Bomb Audio = 0


### 25.11 Pre-Release Milestone & Status (Music) — *historical, superseded by §25.10*
✅ MUSIC CONTENT — 50 / 50 HUMAN PRODUCT APPROVED
✅ MUSIC MEDIA — 27 / 27 HUMAN MEDIA APPROVED
✅ MUSIC REAL LOCAL MEDIA COMPLETE
✅ FORWARD SELECTOR — IMPLEMENTED & VERIFIED IN SOURCE (50 forward / 0 archived)
✅ FIRST_NOTE MASTER PLAYBACK CONTRACT — IMPLEMENTED & VERIFIED IN SOURCE
⬜ R2 PRODUCTION INGEST — PENDING
⬜ PRODUCTION CONTENT PROMOTION — PENDING
⬜ MUSIC BOARD BINDING / WORLD ACTIVATION — PENDING
⬜ PRODUCTION SMOKE — PENDING

#### Next Rollout Phase
The next Music workstream is **MEDIA ENRICHMENT + PROMOTION PREPARATION**.
This must reuse the established canonical Akwaan media workflow (do not invent a separate Music media pipeline). Media work should reconcile RYO audio/image intents, Bomb audio/image intents, and first_note audio masters. After media QA, human review, Production promotion, board binding, and activation will follow as FUTURE steps.

#### Working-Tree Note
- `ai/scripts/reconcile_music_scopes.py` is a targeted reconciliation utility that exists as a working-tree change only (unless Git state proves otherwise).
- All newly-created content authoring artifacts (`.source.json`, `-review.html`) currently reside according to their actual Git working-tree state and are not yet committed or promoted to the production database.

### 25.12 Board Launchability Correction (2026-09-04)

⚠️ **Corrects §25.10.** That entry stands as written — it is the record of what
was believed on 2026-09-03 — but two of its lines were not supported by the
evidence behind them, and this subsection is the current answer.

**What the earlier smoke actually proved.** It validated Match and board
construction for the Music World. It did **not** exercise the Signature slot's
launcher resolution, so "Music Board Binding — implemented & verified" and
"Music Production Gameplay Smoke — PASS" were true of the board as a structure
and untrue of من أول نغمة as a playable slot.

**The defect.** Music `slot_1` was bound to a ChallengeType carrying the
generated slug `mechanic-1788380928916`. A Match resolves a slot through the
launcher registry by slug, and the first_note launcher key is `first-note`
(`FIRST_NOTE_SLUG`), so no launcher resolved the slot: it projected
`configured_but_unimplemented` and the room saw "هذا التحدي مو مفعّل في أكوان".
Cars (`القطعة الدخيلة`) and Video Games (`المرحلة`) had carried the same defect
with their own generated slugs and were corrected earlier.

**The correction (Production, 2026-09-04).** The existing ChallengeType was
renamed in place through the canonical Admin path — `mechanic-1788380928916` →
`first-note`. ObjectId `6a98870fee95604a1f266747`, name, status, board binding
and all 12 ContentItems preserved; no content was moved, re-promoted or
duplicated, and no second `first-note` type exists. Its runtime-owned system
fields match the production mechanic definition: `family: signature`,
`itemStructure: discrete_triple`, `answerMode: first_note`,
`scoringRuleId: challenge.win`.

**Verified read-only after the correction:**

| World | slot_1 | slot_2 | slot_3 | slot_4 | Launchers |
|---|---|---|---|---|---|
| الأغاني | `first-note` | `read-your-opponent` | `closest` | `bomb` | all |
| عالم الالعاب الالكترونية | `read-your-opponent` | `closest` | `marhala` | `bomb` | all |
| عالم الالغاز | `distributed-information` | `bomb` | `read-your-opponent` | `closest` | all |
| عالم الانمي | `read-your-opponent` | `combo` | `closest` | `bomb` | all |
| عالم السيارات | `odd-piece` | `read-your-opponent` | `bomb` | `closest` | all |
| عالم كرة القدم | `top-5` | `closest` | `bomb` | `read-your-opponent` | all |

**Every enabled slot in every active World now resolves to a canonical slug with
a registered launcher — 0 unlaunchable slots.** Music content unchanged at
12 / 13 / 13 / 12 ready items per Scope, which is how the rename is known to have
moved nothing.

**Source hardening (deployed 2026-09-04).** Board readiness now derives from the
real `ChallengeLauncherRegistry` rather than trusting configuration. An enabled
slot whose mechanic has no launcher raises `CHALLENGE_LAUNCHER_NOT_IMPLEMENTED`
and `boardReady` becomes false, so Admin can no longer report a World ready that
a Match would refuse to open. World Content owns a registry holding one
predicate and Match publishes the launcher registry into it at `onModuleInit` —
the same self-registration idiom the launchers use — so there is no second slug
list and no parallel board architecture. Content readiness stays a separate
judgement, and a disabled slot is ignored. The promoter's alias table no longer
accepts any generated `mechanic-<digits>` slug for any mechanic, closing the
path by which a slot could drift away from its launcher key again.

**Status:**

- ✅ **Music board binding — verified against the actual launcher registry**
- ✅ **Board launchability hardening — implemented, deployed and verified** (backend healthy; all six Worlds pass the readiness sweep with 0 launcher blockers)
- ✅ **first_note real Production gameplay smoke — PASSED (2026-09-04).** A human played a real Production Match: the Signature slot launched and completed, the auction opened, Master audio played on the shared screen with bounded playback and bounded replay, and phones received no Master audio. Detail in **§25.13**.
  - *Historical note:* this line read `⬜ NOT YET RUN` when §25.12 was written, because creating a Production Match needs an authenticated player session the release operator did not have. At that point launcher *resolution* was proven by the board projection and regression coverage, but no auction had actually been played. That gap is now closed by evidence rather than inference, and §25.10's "Gameplay Smoke — PASS" may now be read as covering the Signature slot.

### 25.13 First Note Master Audio Origin Fix & Production Verification (2026-09-04)

✅ **من أول نغمة — IMPLEMENTED, DEPLOYED & PRODUCTION-VERIFIED.** This closes the
last open item on the Music Signature.

#### The defect

With the board slot corrected (§25.12) and the twelve items carrying their
`mechanicPayload`, the challenge launched and the auction ran, but the Master
audio would not play: the shared screen showed `0:00 / 0:00` and the browser had
requested the clip from the **frontend** origin.

A ContentItem legitimately stores its media as a **relative key** such as
`/uploads/question-assets/audio/mus-not-004.mp3`. First Note handed that key
straight to `<audio src>`, so the browser resolved it against the page's own
origin — the Vercel frontend, which has no `/uploads` route — and the request
404'd. Every other runtime surface that plays media already resolved through the
canonical helper `getMediaUrl`; Bomb does exactly this for its audio and image
items, and Marhala for its media. First Note was the only one that did not, and
it never showed locally because the dev frontend and backend share an origin, so
a relative path happens to resolve there.

**This was a frontend URL-resolution defect, not a media durability or storage
problem.** Nothing was wrong with the stored keys, the media pipeline, or R2.

#### `/uploads/...` is the canonical durable media abstraction

Confirmed in `backend/src/main.ts`: `express.static` is attempted first, and
anything the local disk does not have falls through to the object-storage mirror,
which redirects to the configured R2 public URL (`MEDIA_PUBLIC_BASE_URL`). With
object storage unconfigured the fallback returns nothing and the request 404s —
it fails closed rather than silently serving the wrong bytes. Relative keys in
ContentItems are therefore the intended storage form, and no document rewrite or
media migration was needed.

Live read-only verification of the backend media path:

| Check | Result |
|---|---|
| `GET /uploads/question-assets/audio/mus-not-004.mp3` | **302** → configured R2 public URL |
| R2 target | **200** |
| Content-Type | **audio/mpeg** |
| Byte-range request | **206 Partial Content**, `Accept-Ranges: bytes` |

Range support is what lets `<audio>` seek, and therefore what makes bounded
*replay* work rather than only bounded first play.

#### The fix

`e323cdaf7456f8b6f0879de4684a7d08cb9b952a` — *fix(first-note): resolve master
audio through media origin*, fast-forward pushed to `origin/main`. Two files:

- `frontend/src/features/live-game-session/components/first-note-gameplay-panel.tsx`
- `frontend/src/test/first-note-master-playback.test.tsx`

The Master URL is resolved once through `getMediaUrl` and shared by the playback
hook and both audio elements, because the bounded-playback hook keys its
one-start-per-authorisation on the source and the element and the boundary must
agree on a single URL. No origin is hard-coded — it comes from
`NEXT_PUBLIC_API_URL`. Bounded prefix playback, bounded replay,
shared-display-only audio and phone privacy are unchanged.

#### State boundaries

| Dimension | State |
|---|---|
| Git source | ✅ `e323cda` on `origin/main` (frontend only; **0 backend files**) |
| Deployment | ✅ frontend deployed through the existing Vercel Git integration; the Render rebuild it also triggered carried no application change |
| Runtime DB | **unchanged by this fix.** The twelve items' `mechanicPayload` had been repaired in place earlier through the canonical Admin content path (operator-performed); the promoter fix `1b50a17` prevents the gap recurring on future promotions but touched no live data |
| R2 / media | **unchanged.** No upload, rewrite or migration; the same assets are served through the same `/uploads` → R2 path |
| Human Production verification | ✅ **PASSED** — a real Match played end to end |

#### Verified in the human Production gameplay smoke

- ✅ The Music Signature slot launches and completes in a real Production Match
- ✅ The auction opens and runs
- ✅ Master audio plays on the shared screen, resolved through the canonical `/uploads` media origin
- ✅ Bounded playback and bounded replay behave correctly in real gameplay
- ✅ Phones receive no Master audio

**Status: من أول نغمة — ✅ IMPLEMENTED, DEPLOYED & PRODUCTION-VERIFIED.** The
gameplay-smoke follow-up left open in §25.12 is closed.

### 25.14 First Note Content Contract Defect & Repair (2026-09-04)

⚠️ **A second, separate First Note defect** — distinct from the Master-audio
origin issue in §25.13. Same recovery milestone, different root cause and
different evidence: this one is content validation, not media resolution.

**Root cause.** `validateFirstNotePayload` in
`content-item-compatibility.policy.ts` opens with
`if (!challengeTypes.some((type) => type.slug === FIRST_NOTE_SLUG)) return []`.
Production's Music Signature ChallengeType carried a generated slug rather than
`first-note`, so that condition was false and the validator returned no issues
for every First Note item. Enforcement depended on catalog identity, and the
identity did not match — so the promotion path accepted structurally incomplete
content that the runtime nevertheless requires. **The validator itself was never
wrong and has not been edited;** it was simply never reached.

**Observed Production impact.** Twelve First Note ContentItems existed with
`mechanicPayload: null` — no `variant`, no `contextualClue` — while
`FirstNotePayload` requires both. The promoter built a mechanic payload only for
marhala, and the authored clue lived under `authoring`, which promotion strips.
The gap only became visible when the slug was canonicalised (§25.12) and the
gate opened.

**Repair — source.** `1b50a17` *fix(authoring): emit canonical first-note content
payload* (2 files, +131): first_note promotion now emits
`{variant, contextualClue}` from the clue already in the pack, fails closed when
that clue is missing, and corrects the item answer payload to `match`
(`ANSWER_MODE_COMPATIBLE_ITEM_MODES[FIRST_NOTE] == [MATCH]`). Scoped to this
mechanic; media untouched. Enforcement itself was restored by the §25.12 slug
correction, not by changing the validator.

**Repair — runtime data.** Separate from the above: the twelve live items were
repaired **in place** through the canonical Admin content path, operator-performed,
setting only `mechanicPayload`. `1b50a17` prevents recurrence on future
promotions; it does not touch existing rows.

**Verification.**

- ✅ Source: 8 focused cases in `TestFirstNotePromotionContract`; `ai/scripts` **147/147**. Mutation-checked — removing the branch fails 6.
- ✅ Runtime, by construction: a null `mechanicPayload` yields `contextualClue {ar: ''}`, which `validateFirstNoteSong` rejects, so the challenge **cannot** launch. The Production Match therefore proves the songs it drew carried a valid clue.
- ⚠️ **KNOWN DEBT / FOLLOW-UP — 12/12 row-by-row Production verification.** All twelve rows are operator-reported repaired, and the successful Production Match corroborates the three songs it drew. No authenticated admin read independently enumerated all twelve, because admin credentials were not available to the release operator. Confirming the remaining rows is an **optional, non-blocking** follow-up: `⬜` would misread this as unstarted work when both the source repair and the Production repair already exist.

**State boundaries.**

| Dimension | State |
|---|---|
| Git / source | ✅ `1b50a17` on `origin/main` — promoter + tests only |
| Production DB ContentItems | ⚠️ **mutated** — 12 rows patched in place (operator, Admin path), `mechanicPayload` only |
| R2 / media | **0** — no upload, rewrite or migration |
| Deployment | none required; the promoter is an authoring tool, not runtime |
| Gameplay smoke | ✅ passed (§25.13) — corroborates the drawn songs |

**Status.** Two distinct things, held apart on purpose:

- ✅ **Content-contract repair — CLOSED.** The promotion path emits the canonical payload, is test-covered, and enforcement is live again now that the catalog identity is correct.
- ⚠️ **Production content verification — KNOWN DEBT / FOLLOW-UP.** Operator-repaired and corroborated in play, not independently enumerated. **Non-blocking:** it does not hold the First Note production-recovery workstream open.

#### First Note recovery — workstream state

| Strand | State | Evidence |
|---|---|---|
| **Gameplay / production recovery** | ✅ **CLOSED** | mechanic implemented; source fixes shipped and deployed; real Production gameplay smoke passed; Master audio plays through the canonical `/uploads` → R2 delivery; bounded playback and replay work; phone privacy holds; the Signature challenge launches and completes |
| **Content-contract repair** | ✅ **CLOSED** | source validation/promotion path repaired and test-covered (§25.14) |
| **Production content verification** | ⚠️ **KNOWN DEBT / FOLLOW-UP** | operator reports all 12 rows repaired; the successful Match corroborates the drawn rows; all 12 not independently enumerated for want of admin credentials — **non-blocking** |

**من أول نغمة / First Note — ✅ IMPLEMENTED, DEPLOYED & PRODUCTION-VERIFIED.** Both
defects are closed on their own evidence: the content-contract /
`mechanicPayload` defect here in §25.14, and the Master-audio media-origin defect
in §25.13. Their root causes stay separate — one was validation gated on the
wrong catalog identity, the other was a frontend URL-resolution mistake.

---

## 26. Universal Mobile UX + Voice V1 + Marhala Board & Fair-Start Release (2026-09-08)

One release branch, `fix/mobile-recurring-presentation-ready`, closing the mobile
gameplay workstream and two Marhala defects, plus a test-fixture repair that had
been masking the state of the integration gate. Recorded per strand, because the
strands reached different states.

### 26.1 Universal Mobile Gameplay UX — ✅ IMPLEMENTED & VERIFIED LOCALLY

All **11/11** mechanic phone controllers migrated onto the shared mobile
architecture: `MobileGameplayShell` (a `100dvh` flex column honouring the safe
area), `MobileActionArea` (`mt-auto`, deliberately *not* fixed — a fixed bar
fights the iOS keyboard), `ChallengeFrame` in `compact`, and `useMobileSurface()`.

Migrated: Closest · One Clue · Top-5 · First Note · القطها · Combo · RYO ·
Odd Piece · ركّبها · Bomb · المرحلة.

A visual acceptance sweep ran across all eleven at phone viewports. Remaining
visual debt is cosmetic and non-blocking. The legacy `PlayerLobby` was **not**
retired — out of scope for this release.

Follow-up, closed in this release: **ركّبها candidate image scale** — candidate
cards now share the panel height (`grid auto-rows-fr` + `[&_img]:max-h-full`)
rather than one card growing past the fold.

### 26.2 Bomb — ✅ IMPLEMENTED & VERIFIED LOCALLY

- Canonical **30,000 ms per team**, held as a continuous server-authoritative
  `TeamClock`. A correct answer does **not** refund time already consumed.
- **Skip costs 5 s.**
- Deterministic `activeParticipantId` reassignment on disconnect; a reconnecting
  previous owner does **not** take ownership back.
- The shared screen is a required surface for Bomb's initial presentation
  readiness.
- **Initial holders and explicit start (approved; corrected 2026-11-16; implemented & verified locally, not
  deployed — §16.11).** Each team's **lobby captain chooses its initial bomb holder** (themselves included); a team with no
  captain gets one from the full-roster rotation. Both chosen = READY; the **host presses Start Challenge** on the
  shared screen, and only then — with Fair-Start satisfied — does play begin. No clock runs during setup. The
  choice decides only the bomb's **first** arrival at each team; every later handoff keeps the existing ownership
  rule. Continuous clocks, no refund, skip penalty and disconnect guarantees are unchanged.

Surface split — shared: question, image, dramatic timer. Active participant's
phone: concise question text, exact compact timer, answer, voice, skip. Every
other phone: waiting only — no exact timer, no image, no controls.

### 26.3 Voice V1 — ✅ IMPLEMENTED & VERIFIED LOCALLY

A generic browser voice-input capability (`SpeechRecognition` / `webkit`
prefixed, `ar-SA`, one-final latch), gated per mechanic by `voiceInputPolicy`:

| Mechanic | Policy |
|---|---|
| Bomb | `auto-submit` |
| المرحلة | `transcript` (fills the field; the player still submits) |
| all nine others | `disabled` |

Eligibility is **never** inferred from `answerMode === 'match'` or from
`inputType === 'phone-text'`. No `MediaRecorder`, no `getUserMedia` capture
pipeline, no audio upload, no backend speech service, no R2 audio, no transcript
persistence.

### 26.4 المرحلة recurring Fair-Start — ✅ IMPLEMENTED & AUTOMATED-VERIFIED · ✅ PHYSICAL RETEST CLOSED IN §27.1

**Defect.** On a real phone, question 2 onwards stalled. The phone was
acknowledging a presentation generation whose only required surface was
`shared` — a capability a phone can never satisfy — so every recurring
generation answered `PRESENTATION_SURFACE_INVALID` and activation never came.

**Fix.** The runtime snapshot now projects whether *this actor* is a required
surface at all; a المرحلة phone receives `required: false` for a shared-only
generation, and the router does not send a readiness ack when
`required === false`. A regression test drives Q1 → Q2 → Q3 on the *same*
mounted phone.

An earlier lost-wakeup fix in the same area is also in this release: a snapshot
dropped by the in-flight guard left the ack stale with no further publish, and is
now retried through `retryOwedRef` / `retryTick`. The unconditional-retry mutant
spins forever, which is what proves the guard load-bearing.

⚠️ **Physical authenticated-phone retest was PENDING at the time of this
release.** Headless browsers are not evidence for this defect — the original
failure was only ever visible on a real device, and the automated regression was
never a physical pass. The retest was run afterwards, failed twice, and the two
further defects it exposed are recorded in **§27.1**, which is where this strand
actually closes.

### 26.5 المرحلة board — ✅ IMPLEMENTED & HUMAN VISUALLY ACCEPTED LOCALLY

Final approved direction, closed: **4×4, 16 tiles, serpentine 1 → 16**, tactile
cream / soft-blue tiles on a navy-and-gold physical board, with team pawns.

- Boosts: 3→7 · 5→7 · 8→13 · 10→13 · 12→16 · 14→16
- Traps: 4→1 · 6→2 · 9→7 · 11→7 · 15→13
- Safe: 1 · 2 · 7 · 13 · 16
- Calm board: **full route connectors = 0.** Boost sources carry a contained
  rocket plus a destination badge; trap sources a physical hazard pit plus a
  destination badge.
- Active special replay: **full route connectors = 1** — only the route that
  fires is drawn.
- Protected copy, exact: `نقطة البداية` · `نقطة النهاية`.

Board geometry stays data-driven: routes are derived from the tiles handed in, so
a route cannot point somewhere the configuration does not. `MARHALA_BOOSTS`,
`MARHALA_TRAPS` and `MARHALA_SAFE_POSITIONS` are byte-identical to the previous
commit — the redesign is presentation only. The dead circular `MARHALA_RING` /
`MarhalaRingPoint` exports were removed.

### 26.6 Integration infrastructure — release tooling, not gameplay

Two test-only repairs in `docker-compose.test.yml`. Neither touches dev or
production topology.

1. **Integration Mongo could not start.** Dev Mongo and integration Mongo both
   bind host `27018`, and the integration replica set could not resolve itself.
   Fixed with `hostname: mongodb-test` and an isolated
   `akwaan_integration_default` network.
2. **The `media` profile had never worked.** Its command ran `apk add`, but the
   backend image is Debian (`node:20-bookworm-slim`) — `apk` does not exist
   there, so the profile failed before starting. Now `apt-get`; the media suite
   passes (1/1).

**Operational note for whoever runs this next.** Running the integration compose
project removes the network the dev Mongo container is attached to, which leaves
dev Mongo unable to match its own replica-set config on restart. Recreating it
with `docker compose up -d --no-deps mongodb` restores it; the named volume
`lammah-game_mongodb_data` is untouched and no data is lost. Verified: all dev
collection counts identical before and after (users 48 · worlds 28 · games 15 ·
matches 181 · sessions 310 · content_items 2015 · challenge_types 58).

### 26.7 Integration fixture migration — ✅ COMPLETE

Production readiness now correctly refuses to activate a World whose enabled
slot holds a ChallengeType with no runtime launcher
(`CHALLENGE_LAUNCHER_NOT_IMPLEMENTED`). That rule is right and was **not**
weakened. What it exposed was a decade of fixture drift: eight integration suites
padded their four-slot boards with invented mechanic slugs, so those Worlds no
longer activate and the suites failed in setup, long before the behaviour they
were written to check.

**Repaired**, each keeping the mechanic actually under test and only replacing
filler slots, via a new shared helper `canonicalFillerFixtures` that derives its
padding from `PRODUCTION_MECHANICS` rather than restating a list:

| Suite | Change |
|---|---|
| `rakkibha` | 3 fillers → canonical (ركّبها kept) |
| `unified-match-preflight` | 2 fillers → canonical (ركّبها + RYO kept) |
| `match-api` | 3 fillers → canonical (RYO kept) |
| `unified-match-api` | 3 fillers → canonical; `barren` world's content now carries a payload its own mechanic can read |
| `match-top5` | 2 fillers → canonical (أفضل 5 + RYO kept) |
| `player-catalog` | all 4 → canonical, RYO leading because the catalog's content is authored against it |
| `ryo-deadline-lifecycle` | 3 fillers → canonical; RYO creation aligned to the canonical fixture |
| `world-slot-removal` | 4 → RYO · أقرب · بدليل · القطها, the canonical mechanics that need no extra content structure |
| `world-content` | activating board → 4 canonical mechanics, display copy preserved |

**Intentionally invalid fixtures retained.** `world-content`'s authoring
negatives keep their synthetic slugs — slug uniqueness, unregistered scoring
rule, impossible family/answer-mode pair — and rule 6.4's Relational-family
content item keeps a synthetic Relational type, because it is only ever named as
an item's compatible mechanic and never seated on a board.

**Two Match-layer negatives were retired rather than repaired.** The tests
asserting that a Match reports `configured_but_unimplemented` and refuses to
launch it are now **unreachable through the API**: readiness refuses to activate
such a World, and Match creation refuses to open over a board that is not ready
(`MATCH_WORLD_BOARD_NOT_READY`). Attempting to force the state by writing the
binding directly past the admin API also fails, at Match creation. That is a
strengthening, not a loss: the projection is covered by
`match-world-launchability.spec` — which reproduces both real production defects,
the Cars and Video Games generated slugs — and the gate by
`board-launchability-readiness.spec`.

**A second, older layer of staleness** surfaced once the suites got past setup:
three RYO tests submitted an answer without satisfying RYO's multi-surface
barrier, which holds a `prepared` interaction closed until the shared screen and
both assigned phones acknowledge. Every production file involved
(`ryo-gameplay.plugin`, `gameplay-interaction`, `gameplay-runtime`,
`gameplay-runtime.lifecycle`, `gameplay-interaction.use-cases`) is **unchanged
from the previous commit**, so this is pre-existing behaviour the World-activation
failure had been hiding — not a regression. The three fixtures now acknowledge
readiness before submitting.

**Negative proof — production readiness is intact.** With one canonical filler
in `unified-match-preflight` swapped for `fixture-unlaunchable-type`, activation
is refused:

```
400 {"message":"This World does not satisfy the activation rules yet",
     "issues":[{"code":"CHALLENGE_LAUNCHER_NOT_IMPLEMENTED",
     "message":"This board position holds a mechanic the game cannot run yet.",
     "details":{"challengeTypeSlug":"…","slotKey":"slot_3"}}]}
```

6/6 tests fail. Mutation restored → 6/6 pass. The fixtures were repaired; the
rule was not touched.

### 26.8 Release gate

| Gate | Result |
|---|---|
| Frontend tests | ✅ **1338 / 1338**, 118 / 118 files |
| Frontend typecheck · build · lint | ✅ clean |
| Backend unit tests | ✅ **1888 / 1888**, 192 / 192 suites |
| Backend typecheck · build | ✅ clean |
| Backend changed-file lint (25 files) | ✅ clean |
| Canonical integration | **24 / 26 suites · 252 / 268 tests** (13 skipped) |
| `git diff --check` | ✅ clean |

Integration moved from **15 passed / 11 failed / 189 passed / 68 failed** to
**24 passed / 2 failed / 252 passed / 3 failed**. Against the last recorded gate
(§22: 21 suites, 243 tests) this is +3 suites and +9 tests, with the same two
documented reds.

Every critical lifecycle flow passes: bomb-board · challenge-abort · combo ·
marhala · odd-piece · first-note · laqatha · ركّبها · ryo-deadline · match-api ·
unified-match-api · unified-match-preflight · match-top5 · match-convergence ·
match-persistence · content-exposure · participant-presence · player-catalog ·
world-content · world-content-migration · world-slot-removal · games ·
questions · auth-catalogs.

### 26.9 Debt register updates

**§19 #3 — music / ffmpeg: diagnosis corrected, still red.** The record said the
integration container lacks ffmpeg and the tests run under the wrong profile.
Measured: `ffmpeg` and `ffprobe` are both present at `/usr/bin` in the
integration container and `music.integration-spec` **still** returns 500 on
upload. So the missing binary is not the cause, or not the only one. Nothing
music- or media-related is touched by this release (`backend/src/modules/music`,
`backend/src/infrastructure/media` and the suite itself are all unchanged), so it
remains **pre-existing and non-blocking** — but the recorded root cause should
not be trusted until someone reads the actual 500.

**§19 #4 — manual AI 503-vs-400: unchanged.** Exact same signature
(`expected 503, got 400`, `AI_QUESTION_GENERATION_DISABLED`). Still awaiting an
AI-module owner decision. Non-blocking, not release-introduced.

**New — no Relational mechanic is launchable.** Every canonical mechanic is
`signature`, `coop` or `ryo`; none is `relational`. So an activatable World can
never satisfy `hasRelationalChallenge`, and the Match composition rule
`MATCH_WITHOUT_RELATIONAL_CHALLENGE` warns for every published Match. It is a
**warning, not a blocker** — play is unaffected, which is why this has gone
unnoticed — but either a Relational mechanic needs a launcher or the composition
rule needs revisiting. `world-content`'s assertion now reads `false` with that
reasoning recorded inline.

## 27. المرحلة Zero-Refresh Closure + Universal Reveal V1 (2026-09-09)

Two milestones that reached different states, recorded separately because one is
finished in production and the other is not.

### 27.1 المرحلة zero-refresh — ✅ IMPLEMENTED, DEPLOYED & PHYSICALLY VERIFIED IN PRODUCTION

The §26.4 physical retest failed, twice, and each failure was a distinct defect
the automated coverage could not have caught. All three fixes are deployed.

**`e799e7a` — mobile snapshot resync recovery.** The client does not receive
pushed snapshots; it receives announcements and *asks* for a snapshot when one
names a newer revision, behind an in-flight guard. That guard was a one-way
latch: the server answers a failed `request-snapshot` with `live-session:error`
and no snapshot, and a backgrounded phone can lose the reply frame outright —
after either, every later announcement was folded into "one is owed" and dropped,
because that flag is drained only by the reply handler that never ran again. A
real iPhone then sat on `نجهّز التحدي…` for the rest of the match with its socket
still connected, and only a reload cleared it — the visibility recovery went
through the same guard, so foregrounding could not. Every ending now settles
through one path — the reply, an error reply, and a 5 s ceiling for a reply that
never comes — and anything owed meanwhile is honoured with the revisions just
adopted. `pageshow` joined `visibilitychange`, because iOS Safari restores a page
from its back/forward cache without ever reporting it hidden.

**`dceb09a` — internal question refresh, retained stage.** The recurring
transition still tore the whole stage down: board, pawns, header and scores
gone, a preparing screen, then everything rebuilt. The router returned the global
`challenge-preparing` branch before it ever reached the mechanic. It now keeps
the stage for a mechanic whose view can hold it up and tells only the question
region it is between two questions. That needs something to draw — the server
replaces `modeState` with a bare marker while a generation is prepared — so a
small hook keeps the last runtime that carried content and hands the stage that.
It is the state the room was already looking at: no position invented, no
movement faked, and the prepared question is not in it to leak.

**`1e660d0` — cold-start convergence.** Q1 → Q2 → Q3 worked; the *first* start
still needed one manual refresh. The recovery was armed on the pair the server
sends for a recurring presentation — a generation, and `required: false`. The
launch window carries neither: المرحلة declares its required `shared` surface
only once its phase is `question`, so while the board is on `difficulty-choice`
the snapshot is just `{ running: true }`. A surface waiting there had no net at
all. The precondition is now simply that this surface is waiting, which is what
it should always have been.

**Physically verified by the user on real iPhone Safari against production:**
challenge cold start → Q1 → Q2 → Q3, with **zero manual refreshes**, a stable
stage and board across every transition, recurring questions refreshing inside
the mounted stage, cold-start convergence on the first question, and
background → foreground recovery. That is the whole of what was verified; nothing
beyond it is claimed.

### 27.2 Universal Reveal V1 — ✅ IMPLEMENTED & VERIFIED LOCALLY · ⬜ PRODUCTION HUMAN VERIFICATION PENDING

One shared resolution lifecycle with mechanic-native content. The general shape,
for the nine mechanics that reveal per item — Closest · One Clue · Top-5 ·
First Note · القطها · Combo · RYO · Odd Piece · المرحلة:

```
authoritative resolution → mechanic-native Reveal → next item / decision / movement
```

**The privacy rule, which is the whole design.** A correct answer is projected
only once the item's *legal resolution opportunity* is closed — never merely
because an attempt was wrong. A first wrong answer that leaves the opponent a
turn is not a resolved item. Every canonical answer therefore comes from a record
the server writes at resolution: Combo's is cleared the moment the next question
opens, so it can never describe a live question; Odd Piece's is gated on a puzzle
that is genuinely terminal; المرحلة's rides the turn record, which exists only
because the question ended. Nothing is graded on the client.

**Bomb — exception.** No per-question Reveal; the continuous team clock is never
interrupted. A single terminal recap at end of challenge covers the items
actually encountered — answered, skipped, and the timed-out one — and canonical
answers appear only once the challenge is terminal.

**ركّبها — exception.** No per-puzzle Reveal during the race. The two teams meet
independently shuffled puzzles, so revealing an answer mid-race would leak a
puzzle the other team has not reached yet, and pausing phones for a Reveal would
change race timing. Terminal recap only, limited to each team's *encountered*
puzzles.

**Odd Piece — device split.** The phone gets answer truth in its own language:
submitted piece number, canonical odd-piece number, outcome. The shared screen
keeps the full visual proof — target vehicle identity, intruder identity and the
mandatory full target-car image. A phone here is a numbered input surface, which
is why the server strips image urls from its pieces at all.

**المرحلة.** `QUESTION → Reveal → Movement → next question`, with the board and
stage mounted throughout. The Reveal leads the existing movement replay as its
first frame rather than running beside it, so there is still exactly one
sequencer. A wrong or timed-out turn moves no token, so without this beat it
resolved with nothing on screen to explain it.

**Pacing.** One seam, `match/resolution-pacing.ts`. Default **3000 ms**; Bomb and
ركّبها are **0**, which is a Product decision expressed as data — "this mechanic
has no per-item reveal" — not a duration. The beat is measured against the
server's own `resolvedAt` and the session clock, so it survives a reconnect
honestly: rejoining late shows live state, not a replayed reveal. Presentation
pacing owns no gameplay authority — it starts no deadline, resets none, and
changes no score.

**Verification.** Frontend **1370/1370** · Backend **1899/1899** · Integration
**112/112** across 11 real-Mongo suites · both typechecks PASS · both production
builds PASS · changed-file lint PASS · `git diff --check` PASS. Visual QA covered
**11/11** mechanics at shared (1920×1080, 1440×900, 1280×720) and phone (390×844,
360×640) viewports, including long Arabic answers, timeout states, media reveals
and terminal recaps stressed with enough rows to break a layout — no horizontal
overflow anywhere.

Production DB: **UNCHANGED**. R2: **UNCHANGED**. This release is source and
runtime only.

⬜ **Production human Reveal smoke is PENDING.** Local verification is not
production verification, and this strand stays open until a person plays it.

### 27.3 Akwaan Authoring Hardening Milestone

✅ **IMPLEMENTED & VERIFIED LOCALLY**

This milestone concerns authoring infrastructure only. Under this milestone:
DB mutations = 0
R2 writes = 0
runtime content promotions = 0
deployment = 0

#### Canonical Authoring Architecture
- fail-closed context resolver
- canonical current World / Scope authoring coverage
- mechanic → World → Scope → Knowledge / Exemplar composition
- Signature World ownership enforcement
- resolver purity
- provenance / context hashing
- independent QA flow

#### Durable History
- Product decision history
- SEEN generation history
- self-collision provenance handling
- future duplicate blocking

#### Quality Gates
- novelty
- ambiguity
- answer integrity
- canonical answer vs strict alias contract

#### Fail-Closed Mechanic Inventory
Integration finding: A required canonical mechanic profile must not silently disappear merely because its SKILL file is missing. The generator now fails closed with required-profile validation. `distributed-information` remains canonical and authorable for the puzzles Signature.

#### Enforcement Boundary
**Deterministic / code-enforced:**
- manifest/profile existence validation
- fail-closed resolver constraints
- Signature World binding
- provenance/hash structure
- structural concept-history handling
- self-collision provenance handling
- structural answer checks

**Skill / QA-agent judgment:**
- semantic novelty beyond known structural identity
- ambiguity judgment
- alias semantic equivalence
- taste
- factual/media semantic quality

**Human Product:**
Final content-quality approval. (Mathematical content quality is not guaranteed).

#### Acceptance Evidence
Iterative acceptance testing exposed and corrected:
- shallow/exemplar-copying behavior
- incomplete novelty/SEEN history
- semantic answer-alias problems
- self-collision provenance behavior
- missing-required-mechanic fail-open integration behavior

Final Batch 04 passed the hardened QA pipeline first-pass.
Human Product then:
- rejected FIFA Hunter
- approved GTA Busted concept with item/media follow-up
- approved CoD Insta-Kill concept
- approved Overwatch Reaper concept

Therefore: QA assists Human Product. It does not replace Human Product.

---

## 28. Worlds catalogue availability + World activation policy (2026-09-12)

**Status:** ✅ **IMPLEMENTED & VERIFIED LOCALLY** · ⬜ not committed, not deployed at the time of writing.

### 28.1 The defect: a second, hardcoded source of World state

`/worlds` showed «عوالم جديدة في الطريق» from a hardcoded array of Arabic label strings in
`worlds-home.tsx` — not Worlds, not ids, just copy:

```ts
const COMING_SOON = ["الأفلام", "المسلسلات", "الأغاني", "المزيد قريباً"];
```

Because it was a parallel list of *strings*, nothing could reconcile it with the catalogue above it. الأغاني
shipped and became selectable, and the same screen went on announcing it as not open yet. The frontend held an
opinion about World state that the server had already superseded.

That list is gone. **The public catalogue is now the only source of World availability**, and no frontend file
carries World status. The one production file still allowed to render the «قريبًا» label is the roadmap row
itself, and it may now only apply it to a World the *server* marks upcoming — a narrower exemption than the one
it replaced, which is what let the الأغاني contradiction exist at all.

### 28.2 Server-derived availability

`GET /worlds` now carries `availability` on every World, derived from the canonical
`MatchWorldSelectionPolicy` gate rather than from status alone:

| Value | Condition | Behaviour |
|---|---|---|
| `available` | `status === ACTIVE` **and** `readiness.boardReady` | listed and selectable |
| `upcoming` | listed, but that gate would refuse it | announced, never selectable |
| *(absent)* | `ARCHIVED` | not listed at all |

`boardReady` comes off the readiness report `WorldService` already computes for every summary, so this **reads**
the answer rather than deriving a second one. Relational composition is deliberately not consulted: the policy
raises it as a production warning, never as a structural blocker, so it does not decide whether one World may be
chosen.

The two groups partition one response, so `available ∩ upcoming = ∅` is structural rather than filtered, and a
World moves between them on API data alone — no client release, no slug anywhere in the logic.

**`ACTIVE` alone was never playability.** عالم الالغاز proved it: active, `boardReady: false`
(`CHALLENGE_LAUNCHER_NOT_IMPLEMENTED` — a mechanic on its board lost its launcher in source), publicly listed as
selectable, and refused by `validate-match-selection` with `MATCH_WORLD_BOARD_NOT_READY`. A player could pick it
and be rejected. Degraded active Worlds like it now move to Upcoming automatically, with no DB mutation.

### 28.3 Three separate concepts — do not collapse them

| Concept | Means | Where it lives |
|---|---|---|
| `boardReady` | structural board + launcher readiness | `WorldReadinessPolicy` — **unchanged by this work** |
| activation content gate | at least one configured Challenge has enough ready content to launch | `WorldService`, on DRAFT → ACTIVE only |
| per-slot runtime guard | one Challenge may still refuse to open | `MATCH_INSUFFICIENT_PLAYABLE_CONTENT`, at launch |

**`ACTIVE + limited` is a legitimate, supported state**, not debt. عالم كرة القدم runs that way today — active,
190 items, one slot with zero ready content — and the runtime already answers that at launch.

### 28.4 Activation policy *(product decision, approved 2026-09-12)*

> **A World may not be switched on when *zero* of its configured Challenges are playable from ready content.**
> It is **not** required that all four slots be content-ready before activation.

Reasoning recorded because the stricter rule was considered and rejected on evidence. Requiring every slot would
have: broken 10 existing integration suites (71 tests); contradicted suites that deliberately model an
under-stocked board (`match-api`: *"None of the three is seeded with content, so only RYO draws"*); made the
shipped `MATCH_INSUFFICIENT_PLAYABLE_CONTENT` path unreachable; and refused re-activation of عالم كرة القدم.
It would also have forbidden the way Worlds are actually filled — switch on, then author.

Both numbers are canonical: each mechanic's own `launchRequirements.contentItemCount`, published through the
existing `ChallengeLaunchabilityRegistry` seam Match already fills at startup, against the ready counts readiness
already uses. Nothing in the gate knows a slug or a World by name, and a board of purely on-demand mechanics
(المرحلة declares `contentItemCount: 0`) asks nothing of the catalogue. The gate guards the *transition* only,
so a live World stays editable and repairable.

### 28.5 Celebrities corrected to DRAFT

عالم المشاهير was found **ACTIVE in Production with 0 ContentItems** — a complete four-slot board and five
Scopes, so Match selection accepted it structurally while every challenge would have failed at launch. It was
returned to **DRAFT** through the canonical Admin path. Nothing else was touched: same World id and slug, same
banner, same five Scopes, same board, still 0 items.

Verified after the correction: absent from the public catalogue, `GET /worlds/:id` and `/:id/scopes` both 404 for
a player, `validate-match-selection` refuses with `MATCH_WORLD_NOT_ACTIVE`, and Admin can still author into it.
It stays Upcoming while content work proceeds.

**This does not mean Celebrities is ready.** Content, media and real gameplay all remain outstanding (§16.9).

### 28.6 Celebrities Scopes — 🟡 DESIGN / PRODUCT APPROVED (10-Scope Taxonomy)

**✅ HUMAN PRODUCT APPROVAL — 2026-10-02.** The 10-Scope taxonomy split (Arab / non-Arab) is approved for
authoring. It supersedes the provenance question below, which is kept as history rather than deleted. The
approved Scopes are:

1. `arab-acting-stars`
2. `non-arab-acting-stars`
3. `arab-music-stars`
4. `non-arab-music-stars`
5. `arab-sports-stars`
6. `non-arab-sports-stars`
7. `arab-content-creators`
8. `non-arab-content-creators`
9. `arab-media-stars`
10. `non-arab-media-stars`

**Note on Runtime:** Production/runtime database provisioning for these 10 Scopes remains outstanding. The 5 legacy Scopes must be migrated or replaced in the DB. This product approval governs authoring taxonomy only; no claim is made that the World is activated or that runtime content is promoted.

> `SUPERSEDED (2026-10-02)` — historical, and resolved by the approval above. It was written against the **five
> legacy Production Scopes** (`content-creators`, `media-stars`, `acting-stars`, `sports-stars`, `music-stars`),
> not against the 10-Scope taxonomy:
>
> *"**Current Production content-workstream taxonomy — approval provenance pending.** No explicit approval for
> these names exists in project evidence; a search of the roadmap and every project document returns nothing.
> They are recorded here because they exist, not because they were approved, and they must not be described as
> approved taxonomy until that is established."*
>
> The 2026-10-02 decision establishes approval for the 10-Scope authoring taxonomy. It says nothing about the
> five legacy Scopes, which still need migration or replacement in the runtime database.

**Scope-assignment decisions taken with the approval (2026-10-02).** عصام الشوالي sits in `arab-media-stars` — his
primary role is commentator and broadcaster, not athlete, so the Axis-2 athlete rule does not apply. حليمة بولند
sits in `arab-acting-stars`, her primary source of fame, and is therefore **not** part of the `arab-media-stars`
first smoke. Scope placement is not item approval: the Shawaly decision does not approve every question about him.

**What this approval is not.** It governs **authoring taxonomy only**. It does not provision the 10 Scopes in
Production, does not activate عالم المشاهير, does not promote any content, and does not approve any individual
item.

---

## 29. اكشفني clear-window reveal + visual mask authoring (2026-09-12)

| Aspect | Status |
|---|---|
| Product decision | ✅ **APPROVED** |
| Source implementation | ✅ **IMPLEMENTED & VERIFIED LOCALLY** |
| Git remote | ✅ **PUSHED** — `a93786f` on `origin/main` |
| Production frontend | ✅ **DEPLOYED & VERIFIED** — the runtime chunk Vercel serves is SHA-256 identical to the local build and carries the clear-window markers; the Admin chunk carries the region editor |
| Production gameplay with real content | ⬜ **NOT RUN** — no Celebrities content exists to play, so deployment is not gameplay verification |
| Celebrities content / geometry re-authoring | ⬜ **PENDING** — owned by the content workstream |

### 29.1 What changed

The first اكشفني shipped a **clear photograph under six opaque panels**; buying a reveal lifted a panel off. It
passed product review, and it had one structural weakness: everything *outside* the six authored boxes was
readable from the first second, so the picture gave away more than the mechanic charged for.

It is now a **clear-window reveal**. The whole photograph is obscured, and each authored region is a *window*:
revealing it makes exactly that rectangle clear while everything around it stays obscured. The windows
accumulate, so the room buys sharpness in pieces, and at terminal resolution the full picture appears through the
existing canonical reveal — no parallel terminal path.

### 29.2 What did not change

- **One media asset.** The clear windows are the same source image drawn again and clipped by geometry. Nothing is
  pre-rendered, no second pipeline, no six crops in storage.
- **The geometry contract.** Still `x`/`y`/`width`/`height` as fractions of the natural source image, so every
  authored payload stays structurally valid and **no schema migration was needed**. Only the meaning changed: the
  rectangle is now the clear window rather than the panel that disappears.
- **Gameplay.** Scoring, reveal count, reveal costs, initiative, answer eligibility, deadlines, Fair-Start,
  reconnect and terminal convergence are untouched. This was presentation and authoring only; the backend plugin,
  policy and projections were not edited.
- **Privacy.** A phone still receives no image media, no geometry, no roles, no accepted answers and no identity
  before terminal resolution.

### 29.3 Obscuration is one tuning knob

`EKSHIFNI_OBSCURATION` carries the blur, in two units. The relative one (`blur(2.4cqw)`) scales with the rendered
width, so a television and a phone hide the *same amount of face* rather than the same number of pixels. The
static class is the fallback where container units are unsupported: an invalid inline `filter` is dropped at parse
time and the class below it wins, so the failure mode is still an obscured picture. Difficulty is tuned here and
nowhere else, and nothing about scoring moves with it.

Two implementation notes worth keeping, both found by looking at the rendered board rather than by a test:

- The containment that makes the relative blur possible **cannot live on the box itself** — `container-type:
  inline-size` removes shrink-to-fit, which collapses the very box the authored fractions are measured against. It
  lives on an overlay that fills the box instead.
- While masked, the clear original is **hidden underneath** the blurred copy. The copy is opaque so this changes
  nothing visually; it is the second lock, for the day the obscuring layer fails to paint.

### 29.4 Admin: place the windows by dragging them

Authoring was six sets of four decimals with a read-only preview. It is now a visual editor on the photograph:
select a region, drag it, resize it from any corner. Pointer positions are divided by the rendered frame the
moment they arrive, so nothing is ever held in pixels, and a box can be pushed to an edge but never off the image
— geometry that validated before a drag still validates after one. The numeric fields remain for precision.

Beside it is a **live preview built from the same component the room renders**, with a toggle per window, so an
author rehearses the actual turn rather than inspecting a second interpretation of the same numbers.

### 29.5 Content & Geometry Update

- ✅ **Ekshifni clear-window authoring geometry milestone achieved** for the `arab-media-stars` scope (and others where supported by migrated authoring artifacts). The mask geometry was correctly re-authored to reflect the clear-window reveal logic.
**`arab-media-stars` first smoke — human Product approval 2026-10-03.** Content approval only. Nothing below is
runtime content: no item has been promoted, so none of it is `IMPLEMENTED & VERIFIED`.

- ✅ **اقرأ خصمك (RYO) first smoke: 9 / 9 `HUMAN_PRODUCT_APPROVED`.** Approved with their non-blocking notes
  intact — the سوكا/ماتيلدا naming note (ريا أبي راشد), the «قد يفاجئ الكثيرين» framing note (فيصل القاسم), and
  علي جابر's time-sensitive current post, which must be reverified before runtime promotion.
- ✅ **القنبلة (Bomb) first smoke: 11 active items `HUMAN_PRODUCT_APPROVED`** for text, prompts, acceptedAnswers
  and their **current authoring media**. All 11 authoring assets carry a verified free licence and
  hash-proven Wikimedia Commons provenance.
- ⚠️ **Bomb deferred: نيشان and ريا أبي راشد** are preserved on `MEDIA_HOLD`, deferred from the first smoke
  because no acceptable licensed source asset exists for either. Their authored text is preserved and is **not**
  rejected; the exhausted sourcing search is recorded so it is not repeated.
- ✅ **Bomb managed media provisioned LOCALLY — 11 / 11 (2026-10-04).** All 11 approved authoring images were
  uploaded through the canonical admin endpoint `POST /admin/questions/bomb-item-images` and verified
  byte-identical, each with a managed URL under `/uploads/questions/bomb-items/` and a matching `storageKey`.
  `BOMB_ITEM_IMAGE_REQUIRED` is therefore resolved for the active 11. **Local development environment only** —
  the R2 mirror is disabled here, so nothing was written to object storage, and no Production media exists.
- ⚠️ **`RUNTIME_MEDIA_ATTRIBUTION_FOLLOWUP` — production blocker, not a local one.** 10 of the 11 managed assets
  require attribution and 6 also carry ShareAlike obligations, but the runtime Bomb image schema carries only
  `{url, storageKey, mimetype, size}` with no licence or attribution field. The authoring rights ledger remains
  the source of attribution truth where it is known. **Tracked as a consideration, not a release blocker** —
  superseded by the 2026-10-04 decision that rights state does not gate Akwaan readiness.
- ✅ **Celebrities media rights are NOT an Akwaan readiness or Production gate — Product decision 2026-10-04
  (supersedes the two-layer clearance policy approved earlier the same day).** Rights clearance does not gate
  authoring, promotion, World activation, Production or public release. Media is selected on gameplay merit:
  recognizability, suitability, quality, clean composition, no answer leakage, and stable provenance where
  practical. A strong celebrity image is **not** rejected for lacking a CC licence, Public Domain status,
  permission, or known likeness basis.
  - **Honesty rule — this is not a clearance claim.** "Not a gate" does not mean an asset is legally cleared
    or that permission exists. No unknown rights state may be recorded or reported as cleared.
  - Provenance (source URL, provider, hash, filename, author, licence notes) is recorded **when known**, never
    invented. Canonical rule: `.agents/skills/akwaan-media/SKILL.md` — *Real-Person Media*.
  - **`AUTHENTIC_REAL_PERSON_ONLY` is unchanged:** AI-generated, synthetic, lookalike and generic-substitute
    imagery remain disallowed for اكشفني and real-celebrity recognition content.

> `SUPERSEDED (2026-10-04)` — the two-layer clearance policy below is kept as history, not as a live
> requirement. It read: every real-celebrity image intended for
> public/Production use must clear two independent layers: **asset rights** (the right to use the image —
> ownership, CC, Public Domain, commercial licence, rightsholder grant, commissioned work, or another
> documented lawful basis) and a **commercial likeness / use basis** (a documented basis for using an
> identifiable person's likeness in a commercial product). The acceptable Layer-2 basis varies by market,
> provider and contract, so the system records **which basis applies** rather than assuming personal permission
> is always required. Canonical rule: `.agents/skills/akwaan-media/SKILL.md`, *Real-Person Media: Two-Layer
> Clearance*.
> - **Sourcing strategy: free-first + cleared-commercial fallback.** Prefer high-quality CC / Public Domain
> imagery where it meets Product quality; do **not** lower recognizability because a famous person lacks a
> free image. Where none exists, pursue a commercially defensible source or direct rights acquisition. No
> provider is named canonical. Editorial-only assets are **never** Production-ready for commercial game use,
> and stock availability alone does not satisfy Layer 2.
> - ✅ **Local QA may proceed** before Layer 2 is cleared; such assets stay explicitly `NOT_PRODUCTION_CLEARED`
> and are never described as release-ready.
> - ⬜ **Public/Production release stays blocked** until the required clearance is satisfied.
> - ⚠️ **Existing Bomb consequence:** the 11 locally promoted Bomb assets have CC / Public Domain evidence,
> which proves **Layer 1 only**. They remain valid for local QA and are not demoted, but they must not be
> described as `PRODUCTION_RIGHTS_CLEARED`. Production follow-up, not a local blocker.
>
- ✅ **Media-rights registry MVP implemented locally / in source (2026-10-04).** A sidecar `media_rights`
    collection (`backend/src/modules/media-rights/`), keyed by `assetUrl` — the identity the runtime already
    stores — with `storageKey` derived, never stored. **No ContentItem or ContentAsset schema change:** the
    asset↔item relationship stays query-derived through a new `{'media.assets.url': 1}` index. Both clearance
    layers carry their own optional `expiresAt`; `EXPIRED` and `productionReady` are derived on read in one
    canonical helper and never persisted. Admin-only routes under `/admin/media-rights` (status, affected
    ContentItems, record); evidence, notes and commercial terms are never projected. The canonical promoter
    gains a `MEDIA_RIGHTS_NOT_CLEARED` blocker that fails closed **only** for a Production target in a
    rights-gated World, naming the failing layer. Verified end to end against the local runtime.
  - ✅ **Existing Bomb media migrated to the media-rights registry LOCALLY — 11 / 11 (2026-10-04).** Written
    through the canonical Admin API, one asset at a time with read-back after each. **Layer 1 `CLEARED` = 11**
    (10 Creative Commons, 1 Public domain, each from hash-verified Commons provenance); **Layer 2 `UNKNOWN` =
    11** — deliberately not `PENDING`, because no likeness acquisition has begun, and no Layer-2 field is
    populated anywhere. **Production-ready = 0 / 11.** Attribution was derived from each rights basis rather
    than copied from the historical ledger — 10 required, 1 not (Amr Adib, Public domain), which resolves the
    ledger's own contradiction on that asset. **Gameplay payloads unchanged:** no ContentItem was written
    (`updatedAt` unmoved on all 11), no media re-uploaded, asset fields still only `{url, altText}`. Impact
    lookup verified 11/11, strict 1:1. **Local runtime only — no Production write.**
  - **Likeness-basis evidence remains `UNKNOWN` on all 11, and that is now a recorded fact rather than
    outstanding work.** No rights-acquisition milestone is required for any Celebrities asset. The rows stay
    historically accurate: `assetRights: CLEARED` documents real licence evidence, `likenessUseBasis: UNKNOWN`
    documents that nothing is known — and neither decides whether content may ship.
  - ⬜ **Player-facing credits NOT DONE.** The registry preserves public-safe attribution ingredients, but no
    credits surface exists. Internal rights evidence and player-facing attribution remain **separate systems**.
  - **The registry is informational metadata.** It retains its collection, Admin APIs, impact lookup and
    effective-status derivation, and its `productionReady` derivation is advisory: nothing reads it to decide
    readiness. **Ekshifni needs no rights acquisition** — the next step for the approved subjects is image
    sourcing, then image review, geometry, reveal-order review, final item review and promotion.
  - **`AUTHENTIC_REAL_PERSON_ONLY` is unchanged:** AI-generated, synthetic, lookalike and generic-substitute
    imagery remain disallowed for اكشفني and real-celebrity recognition content.
- ✅ **مين أقرب (Closest) first smoke: 3 / 3 `HUMAN_PRODUCT_APPROVED`.** 
  - George Kurdahi
  - Essam El-Shawaly
  - Ahmad Al-Shugairi
- ⚠️ **Historical/non-active Closest items remain preserved:**
  - Raya Abirached remains `NEEDS_HUMAN_AUTHORING`
  - Bassem Youssef and Ahmad Al-Shugairi (original production-stat) remain `CONTENT_HOLD`
  - All rejected authoring attempts remain preserved as review history.
- ✅ **`arab-media-stars` first smoke PRODUCT/AUTHORING CONTENT GATE COMPLETE.** All required mechanics (RYO 9/9, Bomb 11/11, Closest 3/3) have satisfied their authoring/Product gate.
  - ✅ **Managed media provisioned LOCALLY (11/11):** `BOMB_ITEM_IMAGE_REQUIRED` is resolved for the active
    Bomb items in the local environment. No Production media exists and no object-storage mirror was written.
  - ✅ **Shared-mechanic ContentItems promoted LOCALLY — 23 / 23 (2026-10-04):** RYO 9, Closest 3, Bomb 11, all
    in `arab-media-stars`, created through the canonical promoter (`ai/scripts/promote_approved_content.py`)
    against the local runtime. 23 unique `metadata.source` markers, 23 `ready`, 0 readiness blockers, and a
    repeat dry-run plans `EXISTS_IDENTICAL` for all 23. **Local runtime only — nothing was promoted to
    Production.**
  - ⬜ **Ekshifni runtime content = 0:** the اكشفني board slot has no ContentItems in this Scope, so slot_1
    cannot deal a challenge. The board is **not** content-complete; three of four slots are covered.
  - ⬜ **World remains `draft` / not activated:** activation is deliberately deferred to a separate Product
    decision about playing with an empty Signature slot. The Scopes are not provisioned in Production.
  - ⬜ **Production gameplay NOT RUN:** no production gameplay has occurred.
  - ⚠️ **`RUNTIME_MEDIA_ATTRIBUTION_FOLLOWUP` is retained as a known consideration, not a release gate.**
    Attribution ingredients are recorded where known; no credits surface exists and none is required to ship.
---

## 30. Akwaan Content Engine V1 — 🚧 IN PROGRESS (design 2026-10-15; status corrected 2026-10-16 — see §30.6)

**Status discipline for this section.** Design approval ≠ implementation. Nothing below exists in code except
where a row says ✅ and names an existing path.

### 30.1 Problem

Producing even ten acceptable items costs excessive manual effort, and generated candidates have historically
been trivial, repetitive, mechanically weak, or paired with poor media. The goal is to reduce human authoring
time **without** weakening quality, fairness or factual defensibility.

### 30.2 Approved direction

- A **general-purpose** engine covering all Worlds, Scopes and Mechanics — Odd Piece is a specialization, not
  the system.
- Output is the canonical **`ContentItem`**, created through the existing `ContentItemService` so that
  `ContentItemCompatibilityPolicy` and the READY gate apply unchanged. ✅ those exist.
- Reuse, do not duplicate: authoring manifest and context resolver, World/Scope/Mechanic Skills, deterministic
  validators, Admin services, media infrastructure, R2 storage, and `promote_approved_content.py`.
- **Deterministic screening first, AI judgement second, human approval last and authoritative.**
- **Factual verification is a separate stage from quality judgement.** Claims resolve to `SUPPORTED`,
  `CONTRADICTED`, `UNSUPPORTED` or `UNRESOLVED`; only `SUPPORTED` advances automatically, `CONTRADICTED`
  blocks, and the other two escalate to a human. Model confidence is never treated as factual correctness.
- Media enrichment stays separate from content authoring **except** for media-native mechanics
  (`odd-piece`, `bomb`, `marhala`), where content and media must be planned jointly.
- **No new CMS, no microservice, no agent framework, no queue in V1.**
- Target operating budget **SAR 100/month**, with spending caps enforced from Phase 1 — reserve before the
  call, reconcile against reported usage, and refuse a batch when model pricing or usage is unknown.

### 30.3 Phases

| Phase | Scope | Status |
| --- | --- | --- |
| 0 | Documentation and authoring foundation: `odd-piece` Skill, scoped media clause, provenance vocabulary, this record | ✅ IMPLEMENTED — source only, uncommitted (§30.6) |
| 1 | Vertical slice: one text mechanic, one Scope, generate → screen → verify → judge → human review → ContentItem draft → READY. Budget caps included. | 🚧 IN PROGRESS — pipeline through DRAFT verified locally; judge unreachable; READY never exercised (§30.6) |
| 2 | Quality hardening, novelty backfill, model benchmark harness | 🚧 IN PROGRESS — authoring/screening hardening done; Phase 2A dataset ✅ (§30.16), Phase 2B-A offline diagnostic runner ✅ (§30.17), Phase 2B-B1 human-labeling contract ✅ (§30.18) and Phase 2B-B2 approved human assessments ✅ (§30.19) verified locally; Phase 2B-B3 bounded gameplay-first prompt/config slice and offline A/B preparation ✅ locally, paid evaluation ⬜ NOT RUN (§30.20); novelty backfill ⬜ NOT STARTED |
| 3 | Media sourcing and vision verification (`bomb`) — sourcing only, no editing | ⬜ NOT STARTED |
| 4 | Odd Piece specialization, including mask-bounded localized editing behind a flag | ⬜ NOT STARTED |
| 5 | Scale safeguards | ⬜ NOT STARTED |

> **Later status (2026-11-18):** the phase table above preserves its 2026-10-15/16 milestone, not the
> current Studio publication state. PR #61 subsequently implemented and deployed human-authorized canonical
> DRAFT → READY publication, verified in isolated tests and Chromium; authenticated Production workflow smoke
> remains open. This does not establish that machine factual verification is operational or that all other
> Phase 1 work is complete.

### 30.4 Deliberately open — not decided by this record

Model provider and per-role model selection; benchmark acceptance thresholds (any figure used in the pilot is
**provisional**, not an approved product KPI); the monthly cap value and who may authorize an overrun;
billing route; whether `assetOrigin` becomes a READY blocker or stays advisory like the existing rights model;
whether `ContentItem` should gain a `createdBy` actor field (**no path records one today**); and whether to
backfill the novelty index from Production content.

### 30.5 Phase 0 record

Documentation only. No runtime, schema, DB, R2 or deployment change.

| Change | Path |
| --- | --- |
| `odd-piece` authoring Skill written (replaced a one-line stub that was registered AUTHORABLE) | `ai/.opencode/skills/challenge-types/odd-piece/SKILL.md` |
| Scoped `ODD_PIECE_AUTHENTIC_PART_COMPOSITION` appended; all FIFA rules byte-for-byte unchanged | `.agents/skills/akwaan-media/SKILL.md` |
| Asset provenance vocabulary documented as PROPOSED — `assetOrigin`, `sourceUrl`, `licenceNote`, `editedRegion`, `editModel` | `ai/.opencode/knowledge/architecture/MEDIA-CONTRACT.md` |
| This section and the 2026-10-15 status entry | `GAME_NEW_SYSTEM_ROADMAP.md` |

The runtime `odd-piece` contract is **unchanged**: 3 puzzles per Challenge, 4 pieces per puzzle, exact
three-plus-one identity split, stable `localId`s, server-only `vehicleIdentity`, and the mandatory full
target-vehicle reveal — all already enforced by `backend/src/modules/world-content/domain/odd-piece-content.policy.ts`.

> **Superseded — 2026-11-23.** The paragraph above was true when written. The four-piece contract it describes has
> since been retired and removed; the `odd-piece` Skill and the scoped media clause were rewritten for the
> single-image contract (§16.7 and the 2026-11-23 status entry).

### 30.6 Status correction — 2026-10-16

The 2026-10-15 header said **NOT IMPLEMENTED**. That was accurate when written and is no longer. This section
states what is true, and is deliberately explicit about what is **not**, because "implemented" has meant four
different things in this record before.

**What exists and was verified locally.** A `backend/src/modules/content-engine/` NestJS module — budget ledger
with atomic reservation, generation jobs with lease fencing, deterministic screening, factual verification with
fail-closed evidence retrieval, an Admin HTTP surface, and a React review workspace at
`/admin/content-engine`. The full lifecycle preflight → submit → generate → screen → verify → human review →
canonical DRAFT through the existing `ContentItemService` runs end to end against an isolated `rs0` test
database, with idempotent republication. Backend and frontend typecheck, lint and build; the engine and
world-content suites pass.

**What was NOT true at the 2026-10-16 milestone** (historical snapshot; later releases and pilots above supersede deployment/publication statements):

- ⬜ **Nothing is committed.** Every engine file is untracked working-tree content. No branch, no push, no PR.
- ⬜ **Nothing is deployed.** No Render or Vercel build has ever carried this code. The public site is unaffected.
- ⬜ **No Production or application-database use.** The engine has never written outside `*_test` databases;
  the local application database carries zero `engine_*` collections.
- ⬜ **No ContentItem has ever been published from the engine**, in any environment. DRAFT creation is proven
  only inside an integration test. No READY promotion has ever been exercised.
- ⚠️ **The Quality Judge is implemented but unreachable.** It requires a `SUPPORTED` factual state, and the
  Phase 2c safety decision — retrieved text alone does not establish entailment — makes `SUPPORTED` unreachable
  from the current retriever. Every candidate therefore routes to a human, who is the real quality judge today.
- ⚠️ **Phase 1 used `closest`, not `read-your-opponent`.** The design named RYO; the pilot Scope selection in
  Phase 2c chose Puzzles/Closest. Both answer modes are supported by the generator.

**Live pilots run so far — 2 paid requests, SAR 0.00985 total, 13 candidates, 0 accepted as written.**

| Pilot | Target | Candidates | Outcome |
| --- | --- | --- | --- |
| 01 (2026-10-16) | `puzzles/numbers-estimation/closest`, 10 | 2 screened out, 8 queued | 0 accepted — generic numeric trivia |
| 02 (2026-10-16) | same, 3 | 0 screened out, 3 queued | 0 accepted — 2 of 3 reproduced worked examples |

Both pilots informed §6.7. Content quality, not engine correctness, is the open problem: the pipeline did
exactly what it was built to do in both runs.

**Budget.** Enforced from Phase 1 as designed: reserve before the call, settle against reported usage, refuse on
unknown pricing. Observed cost is ~SAR 0.005 per small batch against the SAR 100/month target, so spend is not
the binding constraint — human review throughput is.

### 30.7 Generation model selection — ⬜ NO MODEL APPROVED (2026-10-16)

**No AI model is approved as Akwaan's default or production content-generation model.** Model selection is
**deferred until cross-mechanic evaluation**, and nothing below should be read as adopting one.

**What has actually been measured.** Two models, one mechanic (`closest`), two Worlds, three candidates per
World per model — twelve candidates in total, every one of them generated into an isolated `*_test` database.

| Pilot | Model | Candidates | Factually correct | Provisional ACCEPT |
| --- | --- | --- | --- | --- |
| Phase 2h | `google/gemini-2.5-flash-lite` | 6 | 0 / 6 | **0 / 6** |
| Phase 2i | `openai/gpt-5` | 6 | 6 / 6 | **5 / 6** |

**These are small pilot samples, not production acceptance rates.** Six candidates per model, one mechanic.
They are experimental evidence about a single mechanic, and the sample is far too small to support a rate, a
ranking, or an adoption decision.

**What "ACCEPT" means here, and what it does not.** An ACCEPT in a pilot report is one agent's provisional
judgement that a candidate looks suitable as written. It is **not** human approval, **not** factual-gate
clearance, **not** DRAFT publication, and **not** READY promotion. No pilot candidate has received any of
those: the Quality Judge has never executed, every claim across every pilot resolved `UNSUPPORTED`, and no
ContentItem has ever been created from the engine in any environment (§30.6).

**Known limits of the GPT-5 evidence.** Of its six candidates, one reproduced a retired worked example from the
mechanic profile and one seated its answer on the slider's exact midpoint — both caught afterwards by hand, and
both now carried by deterministic warnings. GPT-5 also costs roughly **24×** Flash-Lite per batch
(SAR ~0.126 against ~0.005), which is immaterial against the SAR 100/month target but is not nothing at volume.

**Per-mechanic model selection remains a possible future option, not an approved implementation decision.**
Nothing in the engine selects a model per mechanic today, and no such capability is approved.

**Before any model is adopted**, evaluation must cover the mechanics Akwaan actually ships, not one. The engine
currently generates **two of eighteen** manifest mechanics — `read-your-opponent` and `closest` — so most of
that evaluation is blocked on authoring and schema work rather than on model choice (see the Phase 2j readiness
audit). One known blocker is recorded here because it is provider-specific: the multiple-choice generation
schema uses `minItems`/`maxItems`, which OpenAI strict structured outputs rejects, so an `openai/*` RYO batch
would fail before inference the way the first GPT-5 Closest batch did.

### 30.8 RYO authoring rationale — ✅ IMPLEMENTED & VERIFIED LOCALLY (2026-10-17), source only

**Product decision.** Generated RYO candidates now carry structured authoring rationale, approved as authoring
metadata. **No gameplay rule changed**: options, scoring, timers, the Steal/Trust payoff matrix of §6.1 and
mechanic ownership are all untouched, and the 2–4 option rule is unchanged.

| Field | What it holds |
| --- | --- |
| `concept` | The knowledge or misconception the question turns on, and why it is worth betting on |
| `distractorRationale` | One entry per **incorrect** option, **keyed by option id**, saying why a real player might pick it |
| `estimatedConfidence` | One of `near-certain` · `likely` · `even` · `unlikely` · `near-impossible`, plus a line of reasoning |

Keying rationale to option ids rather than array position was deliberate: a positional list silently
mis-attributes itself the moment options are reordered or edited.

**Confidence is an authoring hypothesis, never measured player performance.** Five coarse bands are used
instead of a percentage precisely so a generated number cannot read as if it had been observed. The mechanic
needs `likely` or `even` — at either extreme the Steal/Trust decision answers itself — and a band outside that
range is surfaced as the author's own declaration, **as a warning, never a rejection**.

**These fields never reach a player.** They live beside the draft, not inside it, so they are not part of the
`CreateContentItemDto` a candidate publishes through; the published ContentItem contains no trace of them, and
the RYO runtime projects named fields rather than spreading the item. Both barriers are covered by tests,
including one that publishes a DRAFT and asserts the stored document contains none of the rationale text.

**Backwards compatible.** Candidates without rationale screen exactly as before — absent fields are recorded as
absent rather than defaulted, so nothing fabricates a value for historical content.

**Validation is structural only.** The screen checks that a rationale names a real *incorrect* option exactly
once and that the confidence band is one of the five. It does not and cannot judge whether a rationale is good
or a band accurate. The factual gate is unchanged and still fail-closed.

**Status boundary.** Source only — ⬜ not committed, ⬜ not deployed, ⬜ no ContentItem created from it, and
⬜ no generation model approved (§30.7 stands). The RYO cross-model pilot it prepares has **not** been run.

### 30.9 RYO cross-model pilot (Phase 2m) and the screening defect it exposed — 2026-10-17

**The pilot ran as authorized.** `read-your-opponent` · `general-knowledge/science` · 3 candidates per model ·
one paid request each · **SAR 0.115854 settled** against a SAR 0.35 cap · zero outstanding reservations.

| Model | Factually correct | Provisionally ACCEPT | Exemplar copies | Settled |
| --- | --- | --- | --- | --- |
| `google/gemini-2.5-flash-lite` | 3 / 3 | **0 / 3** | **3 / 3** | SAR 0.004760 |
| `openai/gpt-5` | 3 / 3 | 3 / 3 | 0 / 3 | SAR 0.111094 |

Both models produced factually correct, mechanic-native RYO content. The separation was **originality**:
Flash-Lite returned the Scope's three worked examples almost verbatim, including identical option sets.

> **"Provisionally ACCEPT" is one agent's gameplay assessment.** It is not human approval, not factual-gate
> clearance, not DRAFT publication and not READY promotion. All six candidates resolved `UNSUPPORTED` with
> `automaticAdvance: false`; the Quality Judge executed on none of them; no ContentItem was created.

**The defect the pilot exposed — ✅ CONFIRMED THEN FIXED.** `exemplarImitation()` was called only from the
Closest screening path, so no multiple-choice candidate was ever compared against the exemplars it was shown.
All three Flash-Lite copies screened completely clean.

**This record does not rewrite the pilot.** Phase 2m ran with the defect present, and its results stand as
reported. The fix below did not exist during it.

**Phase 2n fix — ✅ IMPLEMENTED & VERIFIED LOCALLY (2026-10-17), source only.** The existing check is now also
called from the multiple-choice path, against the same corpus, with RYO's `concept` included on the candidate
side. No second similarity engine, no change to severity — it remains a **warning**, because only a reviewer can
call an item derivative. The finding was renamed `CLOSEST_RESEMBLES_EXEMPLAR` → `CANDIDATE_RESEMBLES_EXEMPLAR`,
since it is mechanic-neutral and the old name read as a mistake the first time it fired on an RYO candidate.

Verified by replaying the **preserved Phase 2m artifacts** through the updated screen: all three Flash-Lite
copies now raise the warning, all three GPT-5 originals stay clean. Regression tests read those artifacts
directly rather than re-typing the questions.

**Review guidance strengthened.** The RYO Skill now separates five independent review judgements — factual
correctness, originality, distractor plausibility, opponent-prediction uncertainty, and **answer clarity /
dispute risk in actual gameplay**. The last is new and is reviewer guidance, never an automatic rejection: a
scientifically defensible answer can still be unsuitable if ordinary players would reasonably read the question
differently. Phase 2m's mercury-versus-gallium and iris-versus-pupil candidates are recorded as the worked
cases.

**Status unchanged where it matters.** ⬜ **No generation model is approved** — §30.7 stands, and three
candidates per model settles nothing. ⬜ Not committed, ⬜ not deployed, ⬜ no ContentItem, ⬜ no READY.
**Any further paid comparison requires separate operator authorization**; the Phase 2m authorization was
specific to that pilot and is spent.

### 30.10 RYO originality guidance (Phase 2o) — ✅ IMPLEMENTED & VERIFIED LOCALLY (2026-10-17), source only

**The weakness, measured rather than assumed.** Phase 2n fixed the *screening* blind spot but not the
*instruction* that produced the copies. Inspecting the resolved prompts showed an asymmetry:

| | RYO prompt (before) | Closest prompt (before) |
| --- | --- | --- |
| Task block | **220 chars**, generic | 2,951 chars, mechanic rules |
| Ends on | "The correct answer must never appear in the prompt text." | the retired-subject instruction |
| "retired subject" position | 55.7%, 83.7% — buried mid-document | **98.4%** — the last thing read |

`CLOSEST_TASK_GUIDANCE` carried the originality instruction and was appended **only** for `closest`. The
multiple-choice path appended nothing, so an RYO prompt's strongest position — the end — said nothing about
originality, and its nearest mention sat thousands of characters earlier inside a Scope file. That is the
instruction-side cause of the three verbatim copies in §30.9.

**What was implemented.** The originality instruction was hoisted out of the Closest-specific block into a
single shared `ORIGINALITY_GUIDANCE`, appended **last to every prompt regardless of mechanic**, and a
`RYO_TASK_GUIDANCE` block was added where the multiple-choice path previously appended nothing. One prompt
pipeline, one source of truth, no model-specific instructions. The guidance states that exemplars teach
properties; that every example is a retired subject; and that copying, paraphrasing, reusing a subject, answer
target or option set, or evading detection through superficial rewording are all out of bounds — while keeping
factual defensibility, distractor plausibility and opponent-prediction uncertainty attached, so originality
cannot be bought with a weaker question.

**Verified in the resolved prompt, not in a document.** Both mechanics now end on the identical block —
asserted by a test comparing the two prompts' tails byte-for-byte. RYO's task block grew 220 → 2,673 chars and
its final "retired subject" moved from 83.7% to **97.7%**.

**Exemplar presentation.** The four Science exemplars were kept — none was removed, and removing examples to
improve a benchmark result was explicitly out of scope. Their framing changed: the section is now "Worked
examples — every one is a RETIRED subject" rather than "Accepted exemplars", and each item carries its own
`RETIRED — do not reuse this subject` line naming the reusable *property*. The header previously promised a
property "named in bold beneath" each item that the Science file did not actually have; it does now.

**Screening remains an independent safeguard, unweakened.** `CANDIDATE_RESEMBLES_EXEMPLAR` is unchanged —
same matcher, same 70% threshold, same non-blocking severity. Replaying the preserved Phase 2m artifacts still
flags all three Flash-Lite copies and still leaves all three GPT-5 originals clean.

**Reproducible fingerprint for the next comparison.** Both models receive an identical context:
`contextHash 0002349892745dd5b320015c51cb48f36eb2d5ddf9daa26c79d30bed94fc0cab`, 37,208 prompt chars,
~12,403 prompt tokens. Recalculated worst-case reservations at 1,800 output tokens per candidate:
**Flash-Lite SAR 0.012752 · GPT-5 SAR 0.260640 · combined SAR 0.273392** — within the SAR 0.30 per-batch and
SAR 0.35 combined limits, so **no budget change is required**.

**Status unchanged where it matters.** ⬜ **No generation model is approved** — §30.7 stands. ⬜ Not committed,
⬜ not deployed, ⬜ no ContentItem, ⬜ no DRAFT, ⬜ no READY. **The next paid comparison requires separate
operator authorization.** Phase 2m's results and Phase 2n's findings are unchanged by this record.

### 30.11 Puzzles / Spot the Error cross-model pilot (Phase 2p) — 2026-10-17

**Preflight verdict: the Scope is supported.** `puzzles/spot-the-error` resolves in the canonical manifest,
`excludedChallengeTypeIds` is empty and `read-your-opponent` is `SHARED`, and the Scope's `intruder-element`
family already specifies `multiple_choice` — RYO's answer mode. Its identity ("infer an objective rule, then
find what violates it", exactly one breach, text-only) matches the pilot's content requirements directly. No
incompatibility; no substitution was needed.

**One gap closed first.** The Scope had **no `EXEMPLARS.md`** — the 55-scope gap recorded in Phase 2j. Four
were authored inside the existing architecture, each verified computationally for a *unique* breach before
being written down. Both models received them identically.

**Executed as authorized.** 2 paid requests · identical context
(`contextHash 97fdb64e1ed1ced5f37cbae554243377313a4993db26b7f8662cdaccc5110d2e`, 39,270 chars) ·
**SAR 0.154312 settled** against a SAR 0.35 cap · zero outstanding reservations · no ContentItem, DRAFT or
READY.

| Model | Generated | Screened out | Logically sound | Provisional ACCEPT | Settled |
| --- | --- | --- | --- | --- | --- |
| `openai/gpt-5` | 3 | 1 (`DUPLICATE_IN_BATCH`) | 2 / 3 | **2 / 3** | SAR 0.148571 |
| `google/gemini-2.5-flash-lite` | 3 | 0 | 1 / 3 | **0 / 3** | SAR 0.005741 |

Evaluated blind — candidates were shuffled under neutral identifiers and the model mapping was withheld until
the review was complete.

> **"Provisional ACCEPT" is one agent's gameplay assessment**, not human approval, not factual-gate clearance,
> not publication. All candidates resolved `UNSUPPORTED`; the Quality Judge executed on none.

**The headline is logical validity, not style.** Flash-Lite produced one candidate whose keyed answer
contradicted its own stated rationale, and one whose stated rule was factually wrong about its own options.
GPT-5 produced two sound script-structural puzzles (palindromes; Arabic letter connectivity) and one whose
sequence admitted **two** valid single-element repairs — a breach of the Scope's "exactly one element" rule
that the model explicitly, and wrongly, claimed to have checked.

**A new screening limitation, found by this pilot.** `DUPLICATE_IN_BATCH` normalizes the **prompt text only**.
In this Scope the prompt is a generic stem — «ما العنصر الدخيل؟» — and the puzzle lives in the options, so two
entirely different puzzles were flagged as duplicates and one sound candidate was screened out. The check is
correct for Scopes where the prompt carries the content and wrong here. **Not fixed in this phase**; the
targeted change is to include option labels in the duplicate key.

**Status unchanged where it matters.** ⬜ **No generation model is approved** — §30.7 stands; three candidates
per model settles nothing. ⬜ Not committed, ⬜ not deployed, ⬜ no ContentItem, ⬜ no DRAFT, ⬜ no READY.
**Any further paid comparison requires separate operator authorization.**

### 30.12 Mechanic-aware duplicate detection (Phase 2q) — ✅ IMPLEMENTED & VERIFIED LOCALLY (2026-10-17), source only

**Root cause.** `DeterministicScreenService` computed batch-duplicate identity from the **normalized prompt
alone**. For multiple choice that is the wrong unit: the prompt is often a generic stem and the puzzle lives in
the options. The §30.11 pilot produced two unrelated Spot-the-Error puzzles under «ما العنصر الدخيل؟» and the
second was blocked as a duplicate.

**Historical record preserved.** During Phase 2p that candidate **was genuinely blocked** and is reported as
such. The fix below did not exist during that pilot and does not change its result.

**New identity, multiple choice only.** Normalized prompt **plus the normalized option labels, sorted**, so the
same puzzle is still caught when its options are reshuffled or its generated ids are regenerated — and two
different option sets under one stem are not. Option ids are excluded deliberately (generated, not semantic);
so are authoring rationale, confidence, provider and model. Both halves pass through the same canonical
`normalizeAnswer` the runtime grades with, so whitespace, punctuation, diacritics, tatweel and Arabic
letter-form variants already collapse.

**Answer-key conflicts are surfaced, not swallowed.** Where an identical puzzle reappears with a *different*
correct answer, the screen now raises **`CONFLICTING_ANSWER_KEY_IN_BATCH`** (blocking) instead of
`DUPLICATE_IN_BATCH`: at most one key can be right, and the two cases call for different reviewer action.

**`closest` is unchanged** — its prompt carries the question, so prompt-only identity is correct there, and it
remains a non-blocking `DUPLICATE_PROMPT_IN_BATCH` warning. The two modes are now namespaced so their keys
cannot meet.

**Verified by replaying the preserved Phase 2p artifacts**: both «ما العنصر الدخيل؟» puzzles now pass duplicate
screening, every unrelated finding — including all three `DANGLING_DEMONSTRATIVE` warnings — is unchanged, and
no candidate gained a finding. 12 regression tests cover the ten required cases.

**This changes screening only.** It does not clear the factual gate, which remains fail-closed and
`UNSUPPORTED` for every pilot candidate, and it does not make the Quality Judge reachable. ⬜ **No generation
model is approved** (§30.7). ⬜ Not committed, ⬜ not deployed, ⬜ no ContentItem, ⬜ no DRAFT, ⬜ no READY.

### 30.13 Hierarchical rules — R1: effective rule resolution & provenance — ✅ IMPLEMENTED & VERIFIED LOCALLY (2026-10-17), source only

**Approved direction (design):** `Core → Mechanic → World → Scope`, mechanic identity invariant, Worlds and
Scopes specializing within explicitly configurable bounds. **R1 delivers representation, resolution and
provenance only — no enforcement.**

**What exists now.** `AuthoringContextService` resolves an `EffectiveRuleSet` from the six canonical sources it
already loads, and `ResolvedAuthoringContext` carries it. Rules are declared inside the profiles that own them,
in a fenced ```` ```akwaan-rules ```` JSON block — **no second source of truth, no rules registry, no parallel
loader**.

| Canonical source | Layer |
| --- | --- |
| `QUESTION-CRAFT.md` (global) | `core` |
| mechanic `SKILL.md` | `mechanic` |
| `WORLD.md` | `world` |
| `SCOPE.md` · `KNOWLEDGE.md` · `EXEMPLARS.md` | `scope` |

Six sources map onto four layers; Scope-owned material contributes Scope rules and **no source is discarded**.
A rule's layer comes from the profile that declared it, so a World profile cannot assert a `core` rule.

**R1 is explicitly not a merge engine.** Where two layers declare the same rule id, **both definitions are
preserved with their provenance** for R2 conflict analysis. Nothing is overridden, and **no candidate is
rejected because a rule exists**.

**Fixture — one rule, not a migration.** `read-your-opponent/SKILL.md` declares
`ryo.answer-option-count` as an integer range of 2–4. That restates roadmap §6.1 and the bound already enforced
by `ANSWER_OPTIONS_REQUIRED` / `ANSWER_OPTIONS_TOO_MANY`; **no new gameplay rule was invented**, no Worlds or
Scopes were migrated, and `excludedChallengeTypeIds` was not touched.

**Verified locally.** The same mechanic in two different Worlds yields an **identical rule-set digest with
different `contextHash`** — mechanic identity inherited consistently. A context with no structured block
resolves a valid empty set and its `contextHash` is **byte-identical to the value recorded in §§30.10–30.11**
(`533cd552…`), so unaffected contexts did not move. Tests: **606 backend unit (34 suites) · 120 integration ·
typecheck · lint · build**, including 25 contract tests and 10 malformed-input cases that all fail explicitly
rather than silently.

**Persistence: no schema change, no migration.** The rule-set digest records in the existing free-form
`stageCheckpoints.context_resolved` details beside `contextHash`. Historical jobs simply lack the key.

**Coverage limitation, stated plainly.** Exactly **one** structured rule exists, on one mechanic. **51 of 59
Scopes, all 12 World profiles and 17 of 18 mechanic profiles declare none.** An empty rule set means *nothing
was declared*, **not** that a context has no requirements: the prose in every profile remains active in the
generation prompt and is not machine-verifiable. This single fixture is **not** hierarchical coverage.

**Remaining:** ⬜ R2 invariants and conflict detection · ⬜ R3 bounded World/Scope configuration · ⬜ R4 mapping
rules to findings and `NOT_VERIFIED` reporting · ⬜ R5 targeted validators (puzzle-family validators stay
separate, per §2r). ⬜ Not committed, ⬜ not deployed, ⬜ no ContentItem, ⬜ no DRAFT, ⬜ no READY. ⬜ **No
generation model is approved** (§30.7).

### 30.14 Hierarchical rules — R2: mechanic invariants & conflict detection — ✅ IMPLEMENTED & VERIFIED LOCALLY (2026-10-17), source only

**Two policies, deliberately distinct.** `invariant` is immutable — a narrower layer may restate it identically
(accepted as redundant and recorded) but may not change, weaken or **narrow** it. `bounded` permits
specialization: a narrower layer may declare a **subset of the bounds currently in force**. An immutable rule
and a configurable range are different things, and a flag that allowed an invariant to narrow would be neither.

**Restrictions compose against what is in force, not against the original.** A Scope must fit inside a World's
narrowing, so `[2,4]` mechanic → `[2,3]` World → `[3,3]` Scope resolves to `[3,3]`, while a Scope asking for
`[3,4]` is refused even though it sits inside the mechanic's range. Narrower declarations are **restrictions on**
a rule, never replacements of it, and no original declaration is erased when the effective value is derived.

**Conflict codes** — each carries rule id, offending layer, source path, attempted value, the parent constraint
with its layer and source, the policy, and a human-readable explanation:

| Code | Raised when |
| --- | --- |
| `RULE_INVARIANT_MODIFIED` | any change to an invariant, narrowing included |
| `RULE_BOUND_WIDENED` | a declaration is a strict superset of the constraint in force |
| `RULE_BOUND_OUT_OF_RANGE` | a declaration falls outside it without being a superset |
| `RULE_POLICY_CONFLICT` | the same id is restated under a different policy |
| `RULE_POLICY_UNDECLARED` | an owning declaration carries no policy, so nothing may specialize it |
| `RULE_POLICY_INVALID` | an unrecognised policy, rejected at parse time |

**Three guards, none bypassable.** Admin **preflight** reports conflicts as structured data with
`resolvable: false`; **submit** refuses to queue a conflicting job; and **job execution** asserts immediately
after context resolution — before the first checkpoint and before generation — so a job queued *before* a
profile changed cannot reach the provider. A conflict routes to the existing await-review convention rather
than to retry, because a configuration error does not fix itself; **no new job lifecycle state or pipeline
stage was added**. All three call sites of `AuthoringContextService.resolve` are covered.

**Fixtures — two rules on one mechanic, no invention.** `ryo.answer-option-count` is `bounded` `[2,4]`
(roadmap §6.1; a World may legitimately require exactly four options). `ryo.items-per-challenge` is `invariant`
`[3,3]` because the runtime enforces it — the RYO launcher refuses a Challenge that is not exactly three items
— and §6.1 explains why three is load-bearing. No World, Scope or Signature assignment was changed, and
`excludedChallengeTypeIds` was not touched.

**Verified locally: 625 backend unit (35 suites) · 120 integration · typecheck · lint · build.** Includes 39
rule-contract tests covering identical invariant restatement, invariant modification and narrowing, valid
World-then-Scope narrowing, widening, out-of-range, Scope re-expansion, policy mismatch and undeclared policy;
plus 5 guard tests proving generation is never reached, nothing is checkpointed, retries re-enter the guard,
and a clean configuration proceeds.

**Scope of the claim.** R2 checks **configuration consistency only**. A conflict-free rule set is **not**
evidence that generated content satisfies those rules — nothing yet validates a candidate against a rule, and
prose guidance remains active and unverified. Structured coverage is still **two rules on one of 18 mechanics**;
51 of 59 Scopes and all 12 World profiles declare none.

**Remaining:** ⬜ R3 bounded World/Scope configuration · ⬜ R4 rule-to-finding mapping and `NOT_VERIFIED`
reporting · ⬜ R5 targeted validators. ⬜ Not committed, ⬜ not deployed, ⬜ no ContentItem, ⬜ no DRAFT,
⬜ no READY. ⬜ **No generation model is approved** (§30.7).

### 30.15 Content Engine Mongo review integration and test isolation — ✅ IMPLEMENTED & VERIFIED LOCALLY (2026-10-24)

| Slice | Local closure evidence |
| --- | --- |
| **2B-4E-5A — Mongo-backed Human Review** | ✅ **IMPLEMENTED & VERIFIED LOCALLY.** The existing isolated replica-set integration suite re-reads persisted reviewer identity, decision, revision, timestamps and audit events; it also proves Mongo's unique index rejects a second publication linkage for the same `contentItemId`. Existing concurrent review/draft creation, idempotent retry and transaction-rollback tests pass. A simulated transaction failure and retry is not a process-crash or failover test. |
| **2B-4E-5B — test Mongo healthcheck** | ✅ **IMPLEMENTED & VERIFIED LOCALLY.** The `mongodb-test` healthcheck initiates `rs0` only on `NotYetInitialized`, reports that cycle unhealthy, and reports healthy only after the member reaches PRIMARY (`myState === 1`). The isolated integration runner observed the service healthy and completed its suites. |
| **2B-4E-5C — Compose isolation** | ✅ **IMPLEMENTED & VERIFIED LOCALLY.** `docker-compose.test.yml` uses project `akwaan_integration`, keeps internal `mongodb-test:27017` connectivity and ephemeral `tmpfs` storage, and no longer publishes the conflicting host port `27018`. The test URI targets an `_test` database; development containers were preserved. |

**Integration debt closed in test fixtures only.** The Music upload mock now supplies the existing storage
service's `publish()` method, and its expected normalized answer matches the current normalizer. The Manual
Question architecture test now asserts the existing reviewed-generation endpoint's HTTP 400 zero-draft response
with `AI_PROVIDER_DISABLED`. Neither correction changes production endpoint or music behavior.

**Validation:** targeted Music and Manual Question integration **2/2 suites, 11/11 tests passed**; full backend
integration **36 suites passed, 1 skipped; 436 tests passed, 13 skipped**, including the Content Engine Human
Review suites. Backend typecheck, targeted ESLint for the changed integration tests and `git diff --check`
passed. Full backend lint still reports **36 unrelated pre-existing errors and 4 warnings**; the changed tests
lint cleanly. The skipped tests remain open test coverage, not passing evidence.

This is **local test and infrastructure verification only**. No production deployment or production runtime
verification follows from these results. The broader Content Engine status, remaining R3/R4 work and historical
pilot outcomes above are unchanged.

### 30.16 Phase 2A curated benchmark dataset — ✅ IMPLEMENTED & VERIFIED LOCALLY (2026-10-24)

**Closed scope.** Twelve preserved historical candidates — six `closest` and six `read-your-opponent` — were
prepared as a versioned, machine-readable offline benchmark dataset after blind human review. The dataset copies
the original draft, answer data, generator rationale, factual claims, deterministic findings, factual-verification
state and evidence, compatibility evaluation and historical workflow state without regenerating, rewriting or
repairing any candidate. Stable anonymous review IDs are the dataset identity; provider/model and original-source
identity remain in a separate unblinding map and are not embedded in the human-review dataset.

**Human dispositions:** **2 `ACCEPT_AS_WRITTEN` · 3 `REVISE` · 4 `REJECT` · 3 `HOLD_UNASSESSABLE`**.
Acceptance has no ContentItem lifecycle effect and means neither READY nor factual `SUPPORTED`. Holds are not
content-quality rejections: all three concern unresolved production eligibility for `general-knowledge/science`.
Every historical candidate is benchmark-allowed for offline evaluation only; Phase 2A establishes production
eligibility for none of the World/Scope/mechanic combinations.

**Validation:** 12/12 unique review IDs; eight preserved source artifacts and every selected whole candidate
record match their recorded SHA-256 hashes; 32 factual claims, 150 saved evidence rows and 30 historical findings
are retained. The separate blind pack and source map are hash-pinned by the validation report. No provider,
model, source path/alias/ordinal, original candidate ID or job ID appears in the dataset. The deterministic local
builder fails closed on source, count, decision, blinding and lifecycle-boundary mismatches.

**Observed sample failures:** incorrect numeric answers and internally inconsistent reasoning; invalid or
ill-bounded Closest sliders; ambiguous or unstated RYO criteria; exemplar/duplication concerns; temperature-sensitive
wording; and weak opponent-prediction value. This is evidence about this 12-candidate sample, not an approved model
ranking or a numerical acceptance threshold.

**Known limits.** Reviewer identity, review timestamp and verbatim reviewer notes were not available locally and
remain explicitly unknown; the supplied approved finding summaries are not represented as verbatim notes. The
sample covers only two mechanics and four World/Scope contexts. Historical screening and evidence states are
preserved rather than replayed under current code. The dataset and reports are local ignored workbench artifacts,
not production fixtures or canonical ContentItems.

**Phase 2A closure boundary (before §30.17):** Phase 2A itself implemented no runner, scoring behavior,
threshold, model approval or automated decision. No provider call, DB/R2 write, publication, deployment or
production runtime verification was performed by that closure. §30.17 records the later, first offline runner
slice without changing those other boundaries.

### 30.17 Phase 2B-A offline diagnostic runner — ✅ IMPLEMENTED & VERIFIED LOCALLY (2026-10-24)

**First slice only.** A deterministic CLI in the existing ignored workbench reads the verified Phase 2A dataset
and its validation report, requires the exact validated dataset SHA-256, revalidates the 12-candidate schema,
stable anonymous IDs, per-candidate content hashes, 2/3/4/3 decision distribution, blinding fields and human
authority boundaries, then emits machine-readable JSON and a concise Markdown diagnostic report. It never reads
the unblinding map and requires no network, credentials, MongoDB, R2 or provider.

**Three authorities remain separate.** The output records (1) saved historical screening, factual,
compatibility and workflow observations, (2) the explicit structured Phase 2A human judgments, and (3) new
runner classifications with reason codes and provenance. It does not turn human-discovered defects into engine
detections, does not treat `UNSUPPORTED` as false, keeps RYO-01 factual/compatibility stages `NOT_EVALUATED`,
keeps historical duplicate signals separate from factual rejection, and never converts deferred compatibility
into production eligibility. Unknown and non-comparable cases remain explicit; there is no aggregate quality
score, accuracy percentage or confusion matrix.

**Observed diagnostic summary:** 11 historical factual states are `UNSUPPORTED` and one is `NOT_EVALUATED`;
11 compatibility states are `DEFERRED` and one is `NOT_EVALUATED`; one candidate was historically screening-
blocked. All 12 factual evidence-versus-human comparisons are `NOT_COMPARABLE`. Production eligibility remains
unresolved for three candidates and unestablished by Phase 2A for nine. Structured human coverage is complete
for factual defensibility, but only 3/12 for originality, 6/12 for mechanic-native quality and 3/12 for
multiplayer gameplay; no independent structured human structural-consistency dimension exists.

**Verified locally:** **17/17 focused tests pass**, covering deterministic repeated execution and fixed output
hashes; the valid dataset; outer dataset and inner content-snapshot tampering; missing/malformed fields; unique
anonymous IDs; the approved disposition distribution; RYO-01's pre-verification block; `UNSUPPORTED` versus
human contradiction; HOLD versus REJECT; compatibility deferral versus production eligibility; preservation of
historical observations and structured human labels; and explicit report non-claims. Node syntax checks,
Prettier checks for the runner/tests/generated reports and `git diff --check` pass. The diagnostic JSON SHA-256
is `b75181418b9c764eb9282f60b15175ec5b407ca1f4b09c7c38c8cdc9549b2ec5`; Markdown is
`9aa65e740463cad8e9bfa0d24110b88c4247d5e537650df7825a526dd91addae`.

**Boundary.** This is saved-artifact diagnosis only: no live re-evaluation, screening replay, retrieval, model
ranking, threshold, provider/model approval, candidate repair, ContentItem creation, READY promotion,
publication, production evaluation or deployment. Later Phase 2B slices remain ⬜ **NOT STARTED**. The runner,
tests and reports are local ignored workbench artifacts, not production runtime code.

### 30.18 Phase 2B-B1 human-labeling schema and validation — ✅ IMPLEMENTED & VERIFIED LOCALLY (2026-10-24)

**Contract prepared; no review performed.** A deterministic workbench CLI reuses the Phase 2B-A Phase 2A
integrity verifier and generates a versioned JSON Schema, a blank machine-readable labeling template and a
validation report for the exact 12 anonymous benchmark candidates. The template contains five independent
quality dimensions (`factual_defensibility`, `structural_consistency`, `mechanic_native_quality`,
`multiplayer_gameplay`, `originality`) plus a separate `world_scope_eligibility` assessment. All **72/72**
assessments initialize to `UNASSESSED`; no earlier free-text note or structured result is converted into a new
label. The Phase 2A disposition is retained only as immutable reference data, so `HOLD_UNASSESSABLE` remains
distinct from a quality failure.

**Strict bindings and completion semantics.** The validator requires the exact candidate set and ordering,
unique anonymous IDs, canonical dimension and assessment vocabularies, required field shapes, the verified
Phase 2A dataset SHA-256 and each candidate's original-content hash. It rejects altered Phase 2A dispositions,
unexpected records or fields, provider/model identity leakage, unjustified `NOT_APPLICABLE`, and stale or false
completion metadata. `TEMPLATE_READY`, `PARTIALLY_REVIEWED` and `REVIEW_COMPLETE` are derived independently at
record and dataset level; `UNASSESSED` never counts as completion. Reviewer identity and timestamps remain
explicitly null rather than invented.

**Verified locally:** **15/15 focused B1 tests pass**, covering the valid blank template, deterministic output,
12-candidate and 72-assessment completeness, immutable dispositions, unknown/duplicate IDs, invalid dimensions
and values, missing fields, dataset-hash mismatch, blinding violations, partial review, full-review gating,
`NOT_APPLICABLE` justification and stable validation output. The combined B1 and existing B-A regression run is
**32/32 passing**. Generated hashes are schema
`ea85bd9d5367fb550679fbe31e2d1090d82df5add7fd08bbfcddebb34c7f7e47`, blank template
`52dd62fa425d3513f5b35bbc077e50e4f30ff9780a1f206f52f0f94144d3d76e`, and validation report
`10378fd24d17dadcd05b7b8335fc77d3557bdaffebdf48d7d82ac13e72a9cb62`.

**Boundary.** The schema, generator, tests and generated artifacts remain local ignored workbench material. This
slice performs no human labeling and approves no model or content. Phase 2B-B2 and Phase 2B-B3 remain ⬜ **NOT
STARTED**. No provider call, web retrieval, database/R2 mutation, ContentItem lifecycle change, publication,
production runtime change or deployment occurred.

### 30.19 Phase 2B-B2 approved human assessments — ✅ IMPLEMENTED & VERIFIED LOCALLY (2026-10-25)

**Operator-approved labels recorded; no automated judgment.** The 12 Phase 2A benchmark candidates now have all
**72/72** independent human assessments recorded in a separate completed B2 artifact: **17 `PASS` · 27 `FAIL`
· 28 `UNCERTAIN` · 0 `UNASSESSED`**. All 12 World/Scope eligibility assessments remain `UNCERTAIN`. The workbench
recorder matches candidates by anonymous review ID rather than display position and reuses the existing B1 schema,
Phase 2A dataset integrity verifier, dataset binding and per-candidate original-content hashes. The original blank
B1 template remains unchanged.

**Provenance and authority remain explicit.** Every rationale is recorded as an operator-approved human
assessment transcribed by Codex. No reviewer identity, historical timestamp or evidence reference was invented.
The original Phase 2A dispositions remain immutable and separate — **2 `ACCEPT_AS_WRITTEN` · 3 `REVISE` · 4
`REJECT` · 3 `HOLD_UNASSESSABLE`** — and remain benchmark-review history rather than publication decisions.
Likewise, B2 labels are independent human judgments; they do not rewrite or masquerade as the saved historical
screening, factual-verification or compatibility observations reported by Phase 2B-A.

**Artifacts and reproducibility.** The completed artifact is
`ai/workbench/artifacts/phase-2b-human-labeling/phase-2b-b2-human-assessments.v1.json` (SHA-256
`1cfa34a28570f0175780fdaecb1d91bfa8e8bcdb71bc41d2442317fd4d647b24`); its validation report is
`ai/workbench/artifacts/phase-2b-human-labeling/phase-2b-b2-human-assessments-validation.v1.json` (SHA-256
`643691b94dba4a5b7fb2e0410732d39da585b6de51de990142d7bc1ac3ff3c10`). The deterministic recorder and focused
tests are `ai/workbench/scripts/record_phase2b_human_assessments.mjs` and
`ai/workbench/scripts/test_phase2b_human_assessments.mjs`. The unchanged blank B1 template remains SHA-256
`52dd62fa425d3513f5b35bbc077e50e4f30ff9780a1f206f52f0f94144d3d76e`.

**Verified locally:** B2 focused tests **12/12 passed**; the combined B2, B1 and B-A regression run **44/44
passed**; the completed artifact passes the existing B1 schema validator; deterministic repeated generation,
Node syntax, Prettier and `git diff --check` pass. All 12 IDs, mechanics, source bindings, content hashes and
historical dispositions are preserved. `REVIEW_COMPLETE` means only that all required human-label fields were
explicitly completed; it does **not** mean ContentItem `READY`, factual `SUPPORTED`, publication approval or
production eligibility.

**Boundary.** Phase 2B-B2 establishes a completed, locally validated human-label dataset. It does not establish
factual-verifier reliability, production eligibility, quality thresholds, model rankings, or authorization to
publish any ContentItem. At this B2 closure point Phase 2B-B3 remained ⬜ **NOT STARTED**; the later bounded B3
implementation is recorded separately in §30.20. No provider call, database/R2 mutation,
ContentItem lifecycle change, publication, production runtime change or deployment occurred.

### 30.20 Phase 2B-B3 gameplay-first generation — 🚧 IN PROGRESS; BOUNDED SLICE + A/B PREPARATION ✅ VERIFIED LOCALLY (2026-10-25)

**Product objective.** Generation should begin with the mechanic's player decision and table interaction, then
choose subject matter inside the resolved World and Scope — not begin with ordinary trivia and wrap a mechanic
around it. Canonical Skills, profiles and explicitly `APPROVED` exemplars remain the authoring authority;
exemplars demonstrate gameplay properties rather than reusable subjects. Withheld, rejected, retired and
unclassified historical examples remain excluded from generation guidance. Human Admin review remains final.

**Approved mechanic direction.** Closest candidates should reward estimation, discussion and plausible competing
guesses; a prompt that supplies every number and leaves only straightforward arithmetic is not the target. This
does not remove either approved Closest direction or weaken factual, range, step-grid or World/Scope rules. RYO
must create a clear, fair Steal/Trust prediction about an opponent's knowledge and performance. Its tension comes
from knowledge demand and plausible alternatives, never ambiguity or trick wording. Initial experimental RYO
difficulty targets are **25% easy · 50% medium · 25% relatively difficult**, configurable at generation time.
They are batch guidance, not validated balance, measured player performance or proof of opponent-prediction
quality; every tier must still pass the mechanic's certainty and fairness tests.

**Bounded engineering slice implemented.** The existing `CandidateGeneratorService` prompt-composition and
`ConfigService` seams now strengthen mechanic-native Closest and RYO task guidance and version the changed
prompts as `closest-v2` and `mc-v2`. Closest explicitly refuses supplied-operation arithmetic worksheets while
preserving reasoning-derived estimation; RYO separates clear/fair question difficulty from opponent-prediction
quality and receives fail-closed configurable targets through
`ENGINE_RYO_DIFFICULTY_EASY_PERCENT`, `ENGINE_RYO_DIFFICULTY_MEDIUM_PERCENT` and
`ENGINE_RYO_DIFFICULTY_RELATIVELY_DIFFICULT_PERCENT` (defaults 25/50/25; non-negative total must equal 100).
Canonical context and approved-only exemplar resolution remain verbatim. No persisted field, validator pipeline,
runtime mechanic change, ContentItem lifecycle change, media path or automatic approval was added.

**Local validation.** The focused generator suite passes **52/52** and Python authoring-context/exemplar tests
pass **27/27**. The previously stale hard-coded `numbers-estimation` context hash was traced to the approved
Puzzle Family/archetype ownership correction in commit `3522d54`: the TypeScript serialization algorithm did
not change, while the canonical Puzzles `WORLD.md` source did. The fixture now records the reproducible current
hash (`e489…`; the former source snapshot reproduces `b2f5…`). The complete backend unit suite passes
**2,712/2,712 across 227 suites**. Backend typecheck and build, targeted ESLint and `git diff --check` pass.
Integration expectations were advanced to the v2 prompt versions, but the Mongo-backed suite was not run in
this slice because no database mutation was authorized. These tests verify prompt
composition, configuration and compatibility boundaries; they do **not** prove better generated content.

**Controlled A/B preparation verified locally; execution not authorized.** Experiment
`phase-2b-b3-ab-2026-10-25-v1` defines **48 fresh candidates**: 12 Closest and 12 RYO in each arm, generated as
eight calls of six against four canonically resolved World/Scope contexts. Arm A is pinned read-only to v1 commit
`c1de4553f67a721ef34be8cc81b7f29b91307110`; arm B is source-hash pinned to `closest-v2` / `mc-v2`. The manifest
binds context/source hashes, deterministic blind IDs, a private arm map, the B1/B2 review vocabulary and exact
Phase 2A exclusion fingerprints. It requires post-generation duplicate checks and gives review completion no
ContentItem lifecycle effect. RYO keeps a **3 easy / 6 medium / 3 relatively difficult** target per arm, explicitly
as prompt guidance rather than guaranteed or persisted labels.

Provider remains `openrouter`, but no model or pricing table is configured; actual cost and account rate limits
therefore remain **UNKNOWN**. The preparation proposes a hard ceiling of **8 calls**, **150,000 total tokens** and
**zero automatic retries**, while the monetary ceiling remains unset pending a pinned model and verified pricing.
The engine and live-provider gates remain disabled. Provider/model/pricing selection, a monetary cap, baseline
prompt materialization for the paid-stage harness and explicit operator authorization remain blockers. No
provider call occurred, no candidate was generated or reviewed, and no quality improvement has been demonstrated.
Outcomes must be reported by mechanic and B1/B2 dimension without claiming significance, universal thresholds or
model superiority from this small experiment.

### 30.21 Admin Content Generation Studio — ✅ PHASES A–C IMPLEMENTED & VERIFIED LOCALLY · ⬜ PHASE D NOT STARTED (2026-10-25)

**Historical status as of 2026-10-25.** Phase D pilots have since occurred; the G1 release and its still-unexercised
production paths are recorded in §30.23. The Phase D and operational bullets below preserve the earlier snapshot.

The architecture audit approved a production-oriented Admin workflow that reuses the existing Content Engine
job, authoring-context, screening, factual-verification, quality-judge, compatibility, human-review and
canonical `ContentItem` lifecycle. The intended operator flow is World → Scope → compatible mechanic →
bounded batch request → job progress → individual candidate review/edit/reject/approve → canonical draft.
Batch guidance remains subordinate to canonical authoring rules, and generated content cannot enter gameplay
without the existing authoritative human and lifecycle gates.

#### Phase A: IMPLEMENTED & VERIFIED LOCALLY
- Server-derived World, Scope, and mechanic authoring options based on canonical eligibility, generator capability, and runtime compatibility.
- Versioned, immutable generation specifications (`GenerationSpecificationV1`) pinning World, Scope, mechanic, count, difficulty, guidance, prompt version, model, temperature, reasoning effort, and reference context hash.
- Read-only preflight plan digest validation rejecting drifted or stale submissions.
- Candidate count capacity enforcement rejecting batch counts exceeding generator limits.
- Exact-job execution model eliminating race conditions and accidental execution of queued jobs.
- Authenticated Admin actor attribution recorded on job creation and execution.
- Deterministic cost planning matching preflight reservations to execution parameters.
- Fail-closed handling for unconfigured model pricing, budget exhaustion, and legacy provenance corruption.

#### Phase B: IMPLEMENTED & VERIFIED LOCALLY
- Production Admin interface at `/admin/content-engine` integrating Generate, Jobs, and Candidate Review surfaces.
- Server-driven selectors with cascading invalidation, capacity enforcement, and live diagnostic messaging.
- Preflight cost breakdown rendering reserved micro-SAR and currency estimates before submission.
- Real-time job monitoring, progress bars, cancellation controls, and exact-job execution triggers.
- Read-only, cursor-paginated job history with status filtering and inspector modal.
- Candidate handoff linking generated output directly into the review workspace.
- Responsive layout verified across desktop and mobile (390×844) viewports.
- Browser smoke test audit verified with real disabled-backend baseline and isolated test fixtures.

#### Phase C: IMPLEMENTED & VERIFIED LOCALLY
- Strict target immutability preventing World, Scope, mechanic, or status retargeting during candidate edits.
- Assessment invalidation on material edits (`prompt`, `answerPayload`, `mechanicPayload`, `factualClaims`), with audit snapshots archived in `lastInvalidatedAssessments`.
- Non-material metadata edit preservation advancing `assessedRevision` without invalidating quality or factual evaluations.
- Post-approval edit safety: any edit performed after approval immediately voids the prior decision, requiring explicit re-approval before canonical DRAFT creation.
- Contradicted factual evidence safeguards: automated contradictions cannot be masked as `SUPPORTED`.
- Claim-associated evidence: overrides of contradicted claims strictly require claim-indexed evidence with explanatory notes (≥ 10 chars) and non-trivial justification (≥ 15 chars); bare URLs and routine weak overrides (`CLAIM_NOT_ANSWER_CRITICAL`, `CLAIM_CORRECTED`) fail closed.
- Atomic CAS concurrency protection (`reviewRevision`) across edit, assess, approve, reject, and draft creation.
- Idempotent canonical `ContentItem` DRAFT creation through transactional publication records.

#### Phase D: NOT STARTED at this historical milestone
*Later status:* bounded pilots and a production rescreen have since occurred (§30.23.7); authenticated approval
and publication remain unverified in Production.
- Controlled live pilot.
- Provider, model, pricing, and budget authorization.
- Real generation and human review under production conditions.
- Production rollout decisions and operational handover.

#### Operational Boundaries Confirmed — historical Phase A–D snapshot
- ⬜ **No live paid generation had been verified at this milestone.** Local verification exercised isolated mocked providers, deterministic fixtures, and disabled backend states; later pilots have their own evidence (§30.23.7).
- At this historical milestone code was local and no Production deployment had been verified. **Superseded for Quick Review/READY:** PR #61 is merged and deployed; see the 2026-11-18 release status above.
- At this historical milestone the Studio produced canonical DRAFT only. **Superseded:** eligible, explicitly authorized Quick and Detailed Review can now create/reconcile DRAFT and promote it to READY via canonical gates; historical DRAFT items are not automatically promoted.
- ✅ **Existing canonical review policy remains authoritative:** human approval is last and authoritative, and must be renewed after any post-approval candidate edit.

#### Quick Human Review and authorized READY publication — ✅ IMPLEMENTED & VERIFIED LOCALLY · ✅ MERGED & DEPLOYED · ⚠️ PRODUCTION WORKFLOW SMOKE PENDING (2026-11-17; release 2026-11-18)

The Product Owner approved direct human review when automated factual evidence is absent or inconclusive, and
subsequently approved **اعتماد ونشر** to initiate human approval → canonical DRAFT → canonical READY. This
supersedes the DRAFT-only Studio outcome recorded above for new approvals carrying explicit publication
authorization; historical approvals and DRAFTs are not automatically promoted. Contradicted claims, duplicates,
unacknowledged overlaps, incomplete inventory, family/compatibility and required media/rights gates remain
authoritative. READY is written through `ContentItemService.update`, checked by the canonical readiness policy,
and read back; publication rechecks the human authorization, linked content, revision and scope inventory.
Failure preserves the last completed stage for a safe retry. The operator's approval is human judgment, not a
claim of independent automated fact verification.

**Local evidence:** isolated MongoDB Content Engine suite **146/146**, focused backend **53/53**, frontend
Review Studio **59/59**, and both typechecks passed. Chromium against isolated fixtures verified one-click RYO,
Closest and Detailed Review publication to persisted READY; rejection, blocked contradiction, failed READY and
retry, lost response reconciliation, stale revision, double clicks and desktop/mobile behavior were also checked.
At the 2026-11-17 local-validation milestone, a clean snapshot of `origin/main` (`c4181e0`) plus the feature
patch passed the same focused checks and MongoDB suite; the shared checkout was at `f919e0d` with unrelated
changes, so the release patch was scoped to the feature hunks of the concurrent ContentItem repository.

**Boundaries and follow-up:** the local validation above did not mutate Production or promote historical DRAFTs.
PR #61 subsequently merged and deployed as recorded in the 2026-11-18 status. Authenticated Production
approve-to-READY remains unexercised. A READY item still depends on World/Scope activation and the existing Match selection rules to
appear in live gameplay; this change does not activate either. Claim-associated evidence entry in Detailed
Review remains a separate known UI issue (§30.23.8). Production workflow and physical-device verification remain open.

### 30.22 Content Engine Media Architecture & Fallback System — 🚧 IN PROGRESS · Track B Phases 1–2, 3A, 3B-1, 3B-3, 3C-1 ✅ VERIFIED LOCALLY · UNCOMMITTED, NOT DEPLOYED (2026-11-12)

**Operator product decisions and approved design corrections recorded. Architectural and documentation alignment only — no implementation changes, no runtime mutations, no R2 writes, no paid AI/media calls.**

#### 1. Approved Product Decisions & Architecture Invariants

1. **Separation of Gameplay Media and Display Artwork**
   - **Gameplay Media**: Integral to the challenge's mechanics (e.g. Bomb player cards, Odd Piece car components, Laqatha visual clues). Essential for question solvability; governed by strict mechanic contracts.
   - **Display Artwork**: Purely decorative, aesthetic enhancement (e.g. World Question Fallback, illustrative topic imagery).
   - **Non-Substitution Invariant**: A World Question Fallback is **never a substitute for required gameplay media**. If a challenge type or Scope mandates media, missing item media remains a blocking readiness defect that the fallback cannot satisfy.
   - **Audio-Visual Coexistence**: For audio-native challenges (e.g. Music × اقرأ خصمك), display artwork and gameplay audio must coexist independently. Display artwork must never interfere with audio playback, readiness probing, server-authoritative replay, or phone redaction.
   - **Integrity**: Display artwork must never alter existing mechanic-specific media contracts, crop or obscure required gameplay images, or induce answer leakage.

2. **Quality Validation Preceding Expensive Media Enrichment**
   - Media enrichment must not incur financial or computational cost on candidates that fail basic gameplay, screening, or quality hurdles.
   - **Lifecycle for Text-First Mechanics**:
     1. Resolve canonical Skills, Scope profiles, and Knowledge context.
     2. Construct an internal generation plan.
     3. Generate mechanic-native candidates (text, options, distractors, factual claims, and structured media intents).
     4. Execute deterministic gameplay validation (leakage, anagram multisets, option plausibility, formatting).
     5. Execute applicable AI quality evaluation (Quality Judge).
     6. **Enrich eligible candidates with media** (invoking canonical media providers only for surviving, quality-cleared candidates).
     7. Validate media correctness, provenance, framing, and leakage.
     8. Present candidates, evaluations, and media for authoritative human review.
   - **Lifecycle for Media-Native Mechanics**: Content and media requirements must be planned jointly, but expensive retrieval, generation, or localized transformation must be deferred until core gameplay specifications pass preliminary validation.
   - **Lifecycle Preservation**: Preserves the existing canonical approval and publication lifecycle; human approval remains the sole gate to canonical `DRAFT` ContentItem creation.

3. **16:9 Aspect Ratio Exclusively for World Question Fallback Artwork**
   - Dedicated World Question Fallback artwork uses a horizontal **16:9 composition** with visually calm, low-contrast center framing, suitable for living-room TV display.
   - **No Blanket 16:9 on Gameplay Media**: 16:9 and `object-cover` must **never** be imposed on required gameplay media. Mechanic-specific images (e.g. FIFA blank cards, automotive parts, diagrams, typographic vectors) retain their native aspect ratios, uncropped visibility, and interaction requirements.

4. **Human Media Review Surface Gating Automatic Production Enrichment**
   - Automatic production media enrichment must **not** be activated until an adequate human media review surface is operational in the Studio.
   - The Candidate Review workspace must explicitly support:
     - High-resolution visual/audio asset preview.
     - Sourcing, provider, and provenance metadata (including licence notes when known).
     - Explicit media purpose indicator: `gameplay` vs `decorative`.
     - Automated media correctness, dimension, and answer-leakage findings.
     - One-click asset replacement, upload override, or rejection.
     - Unambiguous visual distinction between question-specific media (`item.media`) and World fallback artwork.
   - **Authoritative Gate**: Human approval remains mandatory; no automated process can publish media to active gameplay.

5. **World-Level Scope & Pipeline Governance**
   - **World-Level Fallback Only**: Initial implementation is strictly at the World level (one fallback asset per World; 10 total); no Scope-level fallbacks in V1.
   - **Single Canonical Pipeline**: Reuse existing canonical media providers (`AssetResolutionModule`, `AssetService`, `WikimediaImageProvider`, `JikanAnimeImageProvider`, `YouTubeAssetProvider`, `ImageDownloadService`) and storage (`LocalImageStorageService`, `LocalAudioStorageService`, `R2MediaObjectStorage`). **No second or parallel media pipeline is permitted.**
   - **Graceful Downgrade**: If decorative media enrichment fails or is unconfigured, the item gracefully falls back to the World Question Fallback with a non-blocking finding.
   - **Fail-Closed on Gameplay Media**: If required gameplay media fails enrichment, the candidate is flagged as blocked (`media_blocked`) and cannot be approved without manual asset provision.
   - **Zero Duplication**: Fallback assets are referenced centrally on the `World` entity; they are **never duplicated** into individual `ContentItem` records.

6. **Candidate Media Rights Policy (approved 2026-11-11)**
   - `CLEARED`: normal media approval.
   - `UNKNOWN` / `PENDING` / `EXPIRED` on an asset the canonical draft carries: **blocks text approval and DRAFT
     creation until an Admin explicitly acknowledges that exact asset at that exact status** (clarified and enforced
     2026-11-11). Acknowledged, it remains a visible warning. On an asset the draft does not carry it is a warning only.
   - `BLOCKED`: **hard approval blocker** until the asset is replaced or its rights status is corrected with evidence (through the `media-rights` record).
   - An acknowledgment is bound to one asset URL and one observed rights status, and **never changes licence status** — it is not clearance.
   - Rights decisions and human media-review decisions are separate records.
   - Image discovery (including optional Wigolo search) is never evidence of rights; every retrieved asset starts `UNKNOWN`.
   - Celebrity likeness policy remains **deferred**.

#### 2. Two Independent Implementation Tracks

- **Track A — Gameplay Visual Presentation**:
  - `World.questionFallback` asset contract and Admin World management.
  - Shared-screen visual precedence resolver: `Required Gameplay Media` $\rightarrow$ `Approved Decorative Media` $\rightarrow$ `World Question Fallback`.
  - Mechanic-specific layout preservation and audio-visual coexistence.
  - Strict isolation from concurrent Codex frontend work (GSAP explainer animations & tutorial scenarios).
- **Track B — Content Engine Generation & Media**:
  - Generation planning digest in preflight.
  - Candidate quality & prompt calibration (preventing trivial grammar and 100% certainty anti-patterns).
  - Deterministic screening hardening (orthographic anagram multiset check, single-char leakage precision).
  - Quality Judge decoupling from evidence retrieval (allowing quality judging when facts are `UNRESOLVED` due to disabled retrieval).
  - Post-validation media intent enrichment via canonical `AssetService`.
  - Candidate Review media UX.
  - Canonical World slug alias resolver (`CANONICAL_WORLD_ALIASES`) preventing runtime `World does not exist` approval blocks, with formal DB audit before any slug migration.

#### 3. Current Implementation Status

**Reality boundary (2026-11-11):** everything below exists only as **uncommitted changes** on the local branch
`fix/content-engine-core-integrity`. Nothing is committed, merged, or deployed; production behaviour is unchanged,
and no production DB, R2 object, live download, Wigolo call, or paid provider call was made.

- ⬜ **Overall Media Engine: NOT COMPLETE.** No automatic enrichment runs and no asset is ever retrieved,
  generated or edited by the pipeline. Since Phase 3C-1 the pipeline writes a candidate `mediaPlan` for a
  governed target — the registry's slots, each recorded with why it is unfilled — and the Phase 3A Admin media
  actions, reachable from the Phase 3B-1 Review Studio panel, remain the only way an asset actually arrives. The
  engine still cannot generate a media-governed candidate, so no production candidate reaches the stage with
  slots to plan.
- ⬜ **Track A (World 16:9 fallback, `World.questionFallback`, precedence resolver): NOT STARTED.** Kept separate from Track B.
- ✅ **Track B Phase 1 — Media contracts & approval safety: IMPLEMENTED & VERIFIED LOCALLY.**
  - Canonical registry `content-engine/domain/media-requirements.ts` (`media-contract-v1`): `ekshifni`,
    `first-note`, `odd-piece` V2 (original + derived modified image), `moving-xo` on the three visual Puzzles
    Scopes. Native aspect ratio only. Variable-length media (Bomb, القطها, ركّبها, Odd Piece V1, Marhala) is
    deliberately absent pending an indexed slot contract.
  - Candidate `mediaPlan` + `mediaReviewRevision` (optional, additive). Required slots come from the registry,
    never from the candidate's plan; a missing required slot blocks.
  - Fail-closed `MEDIA_NOT_READY` gate in `approve` and `createDraft`; media-revision CAS on both writes for
    governed candidates only. Decorative media never blocks. Rights per decision 6.
  - Media decisions never touch `reviewRevision` or text assessments.
  - Flags `ENGINE_MEDIA_ENRICHMENT_ENABLED`, `ENGINE_IMAGE_GENERATION_ENABLED`,
    `ENGINE_MEDIA_DISCOVERY_WIGOLO_ENABLED`: all default **OFF**, children require their parents.
  - Compatibility: no engine-generatable mechanic is governed (pinned by test), so no existing candidate, queued
    job, pinned plan, request hash, prompt version (`mc-v2`, `closest-v2`) or price changed. Existing
    `PUZZLE_SCOPE_REQUIRES_MEDIA` applies only to `moving-xo` at READY and is not reachable by the engine today.
- ✅ **Track B Phase 2 — Secure storage & downloads: IMPLEMENTED & VERIFIED LOCALLY** (unit + Mongo-backed
  integration with mocked R2 and HTTP transport; see verification below).
  - `ImageDownloadService.fetchImage`: https only, no credentials, default ports,
    private/loopback/link-local/metadata/reserved/IPv6-translation destinations refused; DNS checked **at connect
    time** (rebinding-safe); every redirect re-validated (max 3); byte cap enforced while streaming; no
    compression; whole-operation timeout.
  - Legacy `ImageDownloadService.download()` (Wikimedia, Jikan) now uses the same guarded transport, so provider
    results cannot reach private or metadata addresses, redirects are re-validated (max 5), the 10 MB cap applies
    while streaming, and non-image or truncated bytes are refused. Its contract is preserved: http still allowed,
    same error messages, header-derived extension, `question-assets/images/<name>-<uuid><ext>`, `{ localPath, url }`,
    local-only write. Behaviour change: non-default ports and private destinations are now refused.
  - `infrastructure/media/image-bytes.inspector.ts`: JPEG/PNG/WebP by signature, header dimensions with
    decompression-bomb bounds, structural completeness (truncation refused). No pixel decode or CRC check.
  - `LocalImageStorageService.saveContentAddressed`: `engine-<sha256>.<ext>` (registered prefixes only), atomic
    local write, R2 put must succeed before success is returned, retries idempotent; existing `save` naming
    unchanged. `delete()` skips only `engine-<64 hex>.<jpg|png|webp>` files; every other file, including
    sha-named files from other tooling, stays deletable. No current local upload matches the guard.
  - `EngineImageIngestionService`: 5 MB Engine limit, final location `world-content/content-items/engine-<sha256>`,
    provenance (requested/final URL, redirects, content type, time, size), rights start `UNKNOWN`, durable R2
    required unless `ENGINE_MEDIA_REQUIRE_OBJECT_STORAGE=false`. Remote retrieval refused while enrichment is off.
    Registered in `ContentEngineModule`; **not called by any pipeline stage**.
  - **Verification (2026-11-11, local):** backend unit suite 271 suites / 3,621 tests passing; content-engine
    Mongo integration suites 8 / 231 passing via `docker-compose.test.yml` `backend-integration` (ephemeral
    `mongo:7` on tmpfs, `_test` database guard), including `content-engine-media-ingestion.integration-spec.ts`
    (success, R2 failure + idempotent retry, duplicate content, flags off, Mongo round-trip into the unchanged
    Phase 1 gate and rights policy, legacy candidates ungoverned, delete-guard scope).
  - **Not verified:** real network fetches, a real R2 bucket, production deployment.
  - ✅ **Resolved (test isolation, not gameplay):** the intermittent `moving-xo-lifecycle.integration-spec.ts`
    failures came from deadline timers of earlier tests' unfinished sessions (10 s placement / 15 s question)
    firing during later tests and writing exposures for the shared test account; they surfaced only when the
    suite ran slowly (~61 s vs ~22 s). Reproduced deterministically with a controlled slowdown; fixed in the spec
    with an `afterEach` that `forget`s finished sessions via the scheduler's public API. No gameplay code changed.
    Full integration run: 44 passed, 1 skipped, 597 tests passing.
- ✅ **Track B Phase 3A — Backend media review: IMPLEMENTED & VERIFIED LOCALLY.**
  - Admin-only endpoints on the existing review controller (`JwtAuthGuard` + `RolesGuard`, `ADMIN`):
    `POST /admin/content-engine/candidates/:id/media/:slotKey/{asset|review|rights-acknowledgement}`, served by
    `CandidateMediaReviewService`.
  - Slot keys must be declared by the media-requirements registry for the candidate's own job target; legacy
    (ungoverned) candidates refuse every media action.
  - Attach/replace accepts only an uploaded file (5 MB, jpeg/png/webp interceptor) verified and stored by
    `EngineImageIngestionService`; no client URL, filename or alt text is stored. The draft field is written in the
    canonical `ContentAssetDto` shape. Replacing an asset drops its media approval and rights acknowledgment.
  - Every action is CAS'd on `mediaReviewRevision` (attach also on `reviewRevision`), writes only media fields, and
    logs to a separate `mediaEvents` history; `reviewRevision`, `humanAssessment`, `reviewDecision` and
    `reviewEvents` are never touched.
  - Media is locked once the candidate is approved, rejected or published (approval requires ready media and the
    approved-content hash includes it); a text edit, which already voids approval, reopens it.
  - Text edits on governed candidates cannot change registry media fields (`MEDIA_FIELD_REQUIRES_MEDIA_ACTION`),
    are CAS'd on the media revision, and a material edit withdraws media approvals (rights acknowledgments kept).
  - Rights are read live from `media-rights` wherever a gate decides: an existing record is authoritative (a later
    BLOCKED stops approval and draft creation); with no record, the stored observation stands.
  - Verified: backend unit suite 272 / 3,660 passing; full Mongo integration run 45 passed, 1 skipped, 612 tests,
    including `content-engine-media-review.integration-spec.ts` (HTTP auth, attach/review/acknowledge/replace,
    concurrent decisions, text/media isolation, legacy refusal, live BLOCKED, and approve → BLOCKED refuses
    create-draft → CLEARED creates a canonical DRAFT carrying the engine media URL).
  - Not covered: audio slots (upload is image-only), Odd Piece V2 sibling fields (width/height/orientation), alt
    text, media-review UI.
- ✅ **Track B Phase 3B-1 — Review Studio media UI: IMPLEMENTED & VERIFIED LOCALLY (browser-validated, 3B-2).**
  - `frontend/src/features/content-engine-review/candidate-media-panel.tsx`, rendered in the existing candidate
    detail view; uses the handwritten Content Engine client (the generated OpenAPI contract is unchanged — the
    Content Engine is outside it by design). Renders nothing for candidates outside the media contract.
  - Shows registry slots (required gameplay vs decorative), preview, provenance (acquisition, provider, source,
    retrieval time, dimensions), rights status, media review state and the server's media blockers/warnings;
    approval readiness is taken only from server `reviewEligibility`.
  - Upload/replace (labelled as withdrawing the prior approval and acknowledgment), approve, reject (reason +
    explanation), rights acknowledgment (note required; states it does not clear the licence). BLOCKED is a hard
    blocker with no approve/acknowledge control. Locked when approved, rejected or published.
  - Unsupported slots are explained instead of offering failing controls; the backend now reports per-slot
    `mediaReadiness.slots` (purpose, media type, `uploadSupported`) and refuses `first-note` (audio) and Odd Piece V2
    uploads with `MEDIA_SLOT_UPLOAD_UNSUPPORTED`.
  - 409 handling: the media-revision conflict reloads the candidate; slot cards are keyed by `mediaReviewRevision`
    so a stale half-made decision is discarded, and a panel-level notice asks for a new decision.
  - **3B-2 integrated validation (2026-11-11):** real Review Studio pages (Next dev server) driven in headless
    Chromium (Playwright with a locally installed build) against the real backend, an isolated local `mongod`
    replica set (`*_test` database, scratch data dir) and a local S3-compatible stand-in for R2 exercising the real
    `R2MediaObjectStorage`; controlled fixture: one `ekshifni` candidate in `celebrities/arab-media-stars` (World
    Content created through the Admin API) plus one legacy RYO candidate. Ten steps passed on two clean runs:
    legacy candidate has no panel; missing required slot + server blocker; upload (verified bytes, mirrored PUT with
    matching SHA-256, preview loads 240×160); rejection; replacement withdraws the rejection and rewrites the draft
    media; two-tab stale decision receives a real 409 and recovers; UNKNOWN acknowledgment leaves the licence
    UNKNOWN; BLOCKED record blocks media actions and text approval; CLEARED → text approval in the decision bar →
    canonical DRAFT carrying the engine media URL. A rerun without clearing the earlier DRAFT was correctly refused
    as a proven historical duplicate.
  - **Defect found and fixed:** the conflict notice was lost when the reload remounted the slot card; it now lives at
    panel level (regression tests added). Frontend suite 173 files / 2,010 tests passing; content-engine backend
    suites 45 / 984 passing.
  - **Limitations:** headless Chromium, not the operator's Chrome; Next dev server, not a production build; a local
    S3 stand-in, not real R2; a controlled fixture, since the generator cannot produce a media-governed candidate.
  - Requirement-4 gaps found here (high-resolution view, licence notes, rights holder, `mediaEvents` history) were
    closed in Phase 3B-3 below; automated correctness/leakage findings and the World-fallback distinction remain.
    The sticky decision bar can overlap the lower media controls until scrolled.
  - Rights acknowledgment is now mandatory (see the acknowledgment gate below); the earlier open decision is closed.
- ✅ **Media rights acknowledgment gate: IMPLEMENTED & VERIFIED LOCALLY (2026-11-11, uncommitted).**
  - `evaluateCandidateMedia`: for each registry slot whose resolved asset is the one at the slot's draft path,
    UNKNOWN/PENDING/EXPIRED without an acknowledgment bound to that asset URL and that status is a blocker
    (`MEDIA_RIGHTS_ACKNOWLEDGMENT_REQUIRED`); with one it is an acknowledged warning (`MEDIA_RIGHTS_NOT_CLEARED`).
    CLEARED needs nothing; BLOCKED stays a hard blocker that cannot be acknowledged. Assets the draft does not carry,
    and missing or failed decorative media, never block. Candidates outside the media contract are unaffected.
  - Enforced at the existing gates (approve, create-draft) through the same live-rights read: a status change after
    acknowledgment (e.g. UNKNOWN → EXPIRED) voids it.
  - After text approval, a **rights-only** acknowledgment is permitted on the approved, unpublished candidate, so a
    rights change cannot trap it. It writes only media fields, is CAS'd on `mediaReviewRevision`, and lands only while
    the candidate is still approved at the same text revision; upload, replacement and media review stay locked;
    `reviewRevision`, assessment, approval decision, approval provenance and the approved draft are untouched;
    draft creation re-checks everything. BLOCKED after approval still requires voiding the approval (edit) to replace.
  - `reviewEligibility`: one actionable line per media blocker (slot, code, action) — in `approvalBlockers` before
    approval and in `draftBlockers` after it. The Review Studio panel shows the blocker, the acknowledgment control
    (also on approved, unpublished candidates, as the only control), and a warning-only state for undrafted assets.
  - Verified: backend unit 272 suites / 3,677 tests; frontend 173 files / 2,012 tests; full Mongo integration run 45
    passed, 1 skipped, 616 tests, including approval refused until acknowledgment, post-approval EXPIRED blocking
    create-draft with an actionable draft blocker, rights-only acknowledgment with text state unchanged and
    review/upload still locked, two concurrent acknowledgments (exactly one wins), DRAFT creation, refusal after
    publication, and legacy candidates unaffected. Not re-run in the browser since the 3B-2 validation.
- ✅ **Track B Phase 3B-3 — Media review UI completion: IMPLEMENTED & VERIFIED LOCALLY (2026-11-12, uncommitted).**
  - `candidate-media-viewer.tsx` (used by the existing panel; no workspace redesign): full-size viewer from the
    thumbnail, with "fit" (whole image within 95vw × 75vh, native ratio, never cropped) and "1:1" (intrinsic pixels in
    a scrollable frame) and the measured natural dimensions; neutral alt text throughout.
  - Provenance and rights rows show only what the server sent: final URL, redirects, byte size, SHA-256, model, the
    source's licence note, the recorded licence, rights holder, rights source and the acknowledgment; absent licence
    note, licence or holder read "not recorded" and nothing is inferred. `mediaEvents` history, newest first, with
    only the facts each event carries.
  - Backend (additive): the `media-rights` read projection now includes the asset layer's `licence` and
    `rightsHolder` (evidence, notes and commercial terms stay private, unchanged); the live-rights overlay carries
    them only when a record exists.
  - Gameplay and decorative slots keep distinct badges and now distinct card styling (`data-purpose`).
  - **Verification:** frontend 173 files / 2,018 tests; backend unit 272 / 3,679; media Mongo integration suites
    2 / 26 (Docker test stack). Browser: real Review Studio pages (Next dev server) in headless Chromium against the
    real backend, an isolated local `mongod` replica set (`*_test`) and a local S3 stand-in for R2 — 13 steps passed:
    legacy unaffected; missing slot; 1600×900 upload mirrored with matching SHA-256; viewer fit 1333×750 (16:9
    preserved) and 1:1 1600×900 scrollable; "not recorded" for absent metadata; text approval disabled in the UI and
    refused by the server (409) until the rights acknowledgment; acknowledgment leaves the licence UNKNOWN; a new
    PENDING record (with licence and holder shown) voids it and requires a new one; text approval; rights expiring
    after approval block DRAFT creation with an actionable draft blocker; rights-only acknowledgment on the approved
    candidate with text state unchanged; canonical DRAFT carrying the engine media; history of five events.
    One defect fixed during verification: the viewer dialog sized to its content (fit view 688 px wide).
  - **Limitations:** headless Chromium (the Chrome extension was not connected), Next dev server rather than a
    production build, local S3 stand-in rather than real R2, controlled fixture (the generator still cannot produce a
    media-governed candidate).
- ✅ **Track B Phase 3C-1 — Orchestrator media planning stage: IMPLEMENTED & VERIFIED LOCALLY (2026-11-12,
  uncommitted).**
  - New durable checkpoint `media_enriched` in `ENGINE_PIPELINE_STAGES`, between `judged` and the human handoff,
    which is the approved lifecycle position (decision 2, step 6): after the free deterministic checks and the
    paid quality judgement, on surviving candidates only, before review. Additive — jobs checkpointed before it
    existed simply never carry it.
  - `content-engine/domain/candidate-media-planning.ts` (pure): resolves the registry slots for the candidate's
    own target and records each unfilled one with a reason — `MEDIA_ENRICHMENT_DISABLED`,
    `MEDIA_RETRIEVAL_NOT_CONFIGURED`, `MEDIA_GENERATION_NOT_CONFIGURED`, `MEDIA_ACQUISITION_UNSUPPORTED`. A
    required gameplay slot stays `planned` (the question is not whole without it); a decorative slot is `skipped`
    (the World Question Fallback covers it). It contacts no provider, costs nothing and reserves no budget.
  - **A candidate outside the media contract is never given a plan.** `evaluateCandidateMedia` reads any plan
    entry as proof that a candidate is media-governed, so an empty courtesy plan would gate a text question's
    approval on media nobody requires. Every engine-generatable mechanic today
    (`read-your-opponent`, `closest`, `combo`) is therefore left byte-identical.
  - **The pipeline never overwrites a human.** A slot holding an asset, a media decision or a rights
    acknowledgment is left exactly as it is, so a resumed or retried job cannot erase an Admin's upload. The write
    is idempotent (a second pass writes nothing) and touches `mediaPlan` alone — never `reviewRevision`,
    `mediaReviewRevision`, assessments or review decisions.
  - Flags resolved fail-closed through `resolveEngineMediaFlags`; the orchestrator's `ConfigService` is
    `@Optional()`, so a wiring mistake plans nothing rather than authorizing a call.
  - Effect on the reviewer: the readiness gate's `MEDIA_REQUIRED_SLOT_MISSING` ("no plan entry") becomes
    `MEDIA_REQUIRED_SLOT_UNRESOLVED` naming the status and the reason, which the existing Review Studio panel
    already renders. No frontend change.
  - **Verification:** backend unit 278 suites / 3,748 tests passing, `tsc` clean, 0 ESLint errors.
    `candidate-media-planning.spec.ts` (15) covers the two invariants, the reason taxonomy, scope-restricted
    contracts and idempotence; `content-engine-media-stage.spec.ts` (9) drives the orchestrator and pins the
    checkpoint order `context_resolved → generated → screened → verified → compatibility_checked → judged →
    media_enriched → awaiting_review`, survivors-only selection, fail-closed flags and the write's field set.
  - **Not covered:** no Mongo-backed integration run for the stage, no browser validation, and no asset is
    acquired — a governed candidate still needs an Admin upload.
- ⬜ **Track B Phase 3C-2+ (media intents in generation, `AssetService`/Wigolo discovery, AI generation, localized
  editing): NOT STARTED.** Media intents in the generation schema would change the prompt contract and therefore
  every request hash and pinned plan, so the prompt-version bump is a deliberate decision to be taken on its own.
- Existing implementation statuses, historical records, and unresolved media work remain preserved. At this media milestone output stopped at canonical `DRAFT`; PR #61 later added explicitly authorized READY publication through the existing canonical gates (2026-11-18 status).
- 🟡 **Media-aware content identity — DESIGN APPROVED, NOT IMPLEMENTED.** Identity for media-native questions
  must consider the complete mechanic-native gameplay stimulus: identical generic prompts with distinct required
  images or audio may represent distinct content. An unresolved media intent is not proof of distinctness; required
  gameplay-media readiness remains mandatory. This is future §30.22 work, separate from G1.

### 30.23 Content Engine V2: Content Identity, Deduplication & Hybrid Creative Planner (Slices 2 & 3A–3D) — 🟢 MERGED INTO REMOTE GIT MAIN (PR #9) (2026-10-31)

**Current G1 release status — 2026-11-08: ✅ IMPLEMENTED, MERGED & DEPLOYED; verification boundaries below.**
The PR #9 deployment and pilot statements later in this section are historical snapshots; they do not supersede
the PR #45 milestone in §30.23.6.

**Product objective & architectural evolution.** Content Engine V2 elevates batch content generation from unstructured, prompt-only generation into a rigorous, identity-aware, and strategy-driven pipeline. V2 delivers two foundational pillars:
1. **Slice 2 (Content Identity & Deduplication Engine):** Prevents duplicate and overlapping questions across in-batch candidates and historical approved catalog items before reaching human review, with review-time approval safety and concurrency controls.
2. **Slices 3A–3D (Hybrid Creative Planner):** Combines batch-level strategic allocation with deterministic per-question generation slots, canonical family assignments, coverage-aware weighting, durable pinned plans in checkpoints, independent compliance policy enforcement, and Review Studio visibility.

The pipeline strictly preserves all V1 guarantees, backward compatibility for legacy jobs, and authoring boundaries: human approval remains the final and authoritative gate to canonical `ContentItem` in `DRAFT` status.

#### 1. Implementation Slices Delivered

- **Slice 2 — Content Identity & Deduplication Engine:**
  - **Slice 2A (Domain Policy & Hashing):** Implements `ContentIdentityPolicy` (`domain/content-identity.policy.ts`) providing deterministic content identity hashing (SHA-256), prompt normalization, option multiset sorting, semantic signature extraction, and collision detection. Differentiates exact duplicates from prompt-only collisions, catches conflicting answer keys (`CONFLICTING_ANSWER_KEY_IN_BATCH`), and namespaces mechanic-specific identity keys.
  - **Slice 2B (Deduplication Screening & Historical Coverage):** Integrates `DeterministicScreenService` with `HistoricalCoverageService` (`application/historical-coverage.service.ts`) to query existing approved `ContentItem` records within `{ worldKey, scopeKey, mechanicKey }`. Emits distinct screening findings: `PROVEN_DUPLICATE_IN_SCOPE` (exact match; blocks approval), `POTENTIAL_OVERLAP_IN_SCOPE` (semantic/lexical similarity; non-blocking warning requiring human review), and `HISTORICAL_VERIFICATION_INCOMPLETE` (failure/timeout querying catalog; blocks approval until re-screened).
  - **Slice 2C (Concurrency & Lifecycle Durability):** Fenced lease renewal and CAS optimistic concurrency locking via `reviewRevision` across all candidate edits, assessments, approvals, rejections, and re-screen operations. Dedicated atomic re-screen endpoint (`POST /admin/content-engine/jobs/:jobId/candidates/:candidateId/rescreen`) re-verifies historical overlap against current database state under active job lease fencing.
  - **Slice 2D (Review Studio Deduplication UX):** Admin Review Studio candidate workspace displays dedicated Deduplication Findings panel, blocking badges for proven duplicates with side-by-side diff/match evidence, overlap warning badges with operator acknowledgement, and one-click re-screen action with 409 conflict reload prompts. Hard-blocks approval for unacknowledged or blocking duplicate findings.

- **Slice 3A — Deterministic Creative Slot Allocator:**
  - Implements `CreativeSlotAllocator` (`domain/creative-slot-allocator.ts`) with deterministic seeded pseudo-random allocation (SHA-256 PRNG).
  - Configurable exploitation/exploration ratio (default 70% exploitation / 30% exploration target; exploration active starting at batch size 3).
  - Continuous saturation weighting applying smooth soft-cap discounts to over-represented canonical families without artificial cliffs or rigid small-batch rounding penalties.
  - Scope-specific diversity constraints take strict precedence over generic global caps.
  - Exploration targets meaningful cognitive and gameplay variation within approved canonical families, never obscure trivia or superficial novelty.

- **Slice 3B — Canonical Catalog & Historical Coverage Integration:**
  - Connects creative slot allocator to authoritative `CANONICAL_FAMILIES` catalog (`domain/canonical-families.ts`) and verified historical coverage data.
  - Resolves approved canonical families per World and Scope, applying mechanic eligibility filters.
  - Integrates verified human-approved coverage counts into family weight calculations.
  - Emits fully structured creative generation slots formatted for downstream generator prompt integration while maintaining complete fallback compatibility for V1 batches lacking catalog entries.

- **Slice 3C — Generator Integration, Pinned Plans & Family Compliance:**
  - Integrates generation planner into `CandidateGeneratorService` with durable `GenerationPlan` pinning in `stageCheckpoints.context_resolved` under `leaseEpoch` fencing.
  - Retries and stage resumptions faithfully recover the pinned generation plan without re-rolling seeds or shifting slot allocations.
  - Per-candidate slot identity tracking via explicit `slotIndex` / `slotNumber` metadata or array indexing.
  - Independent `FamilyComplianceEvaluation` (`domain/family-compliance.policy.ts`) comparing generated candidate subject/classification against assigned slot canonical family (`MATCH`, `MISMATCH`, `UNVERIFIED`).
  - Approval and draft creation safety: verified `MISMATCH` strictly blocks candidate approval and canonical `ContentItem` DRAFT creation (`FAMILY_COMPLIANCE_BLOCKED`).
  - Auditable manual resolution for `UNVERIFIED` candidates requiring operator judgment (`RESOLVED_VALID`, `RESOLVED_REASSIGN`, `RESOLVED_INVALID`) with mandatory explanation notes (≥ 10 chars).

- **Slice 3D — Review Studio Visibility & Creative Plan Inspection:**
  - Admin Review Studio (`/admin/content-engine`) integrates the **Creative Slot Inspector**, providing visual inspection of pinned plan distribution, slot-to-candidate mapping, and exploitation/exploration breakdown.
  - Candidate cards surface canonical family badges, strategy tags (`Exploitation` / `Exploration`), and real-time family compliance indicators.
  - Interactive manual-resolution modal for unverified compliance, enabling audit-trailed reassignments and validations with optimistic UI updates.
  - Preflight generation distribution preview: bounded, read-only calculation (4–6 indexed queries, scoped by `{ worldKey, scopeKey }`, zero LLM calls, zero DB writes, zero job creations).
  - Persisted pinned-plan inspection in job status and inspector modal with graceful legacy V1 fallback.

#### 2. Git Integration & Remote Milestone

- **Publication Milestone:** Successfully integrated and merged into GitHub `main` via **PR #9**.
- **Remote Branch:** `feat/content-engine-v2-creative-planner`
- **Feature Commit:** `65c43522f182b98c1853746b461717f8b7b15ce5`
- **Parent Commit:** `b217927fcaef0fe9dc7a83d89764e09a46c8cec4` (origin/main)
- **Merge Commit on Remote Main:** `c18122186b0f110733f908da45d1580b3340d42d`
- **Scope & Footprint:** Exactly 48 changed files (`+18,311` insertions, `-214` deletions) with clean tree isolation. Zero unlisted files, zero GSAP or Odd-Piece overlaps.

#### 3. Isolated Validation Results

Executed against the exact isolated git tree (`e916ea2ec2bc8a18283e60298e00a2584f4272da`):
- **Backend Test Suite:** **28 / 28 test suites passed**, **636 passed, 7 skipped, 643 total tests**.
  - Deduplication & Content Identity: `content-identity.policy.spec.ts` (34/34), `deterministic-screen.service.spec.ts` (39/39), `slice-2c-concurrency-lifecycle.spec.ts` (14/14).
  - Creative Planner & Allocation: `creative-slot-allocator.spec.ts` (14/14), `canonical-families.spec.ts` (12/12), `generation-planner.service.spec.ts` (18/18), `historical-coverage.service.spec.ts` (20/20).
  - Generator Integration & Compliance: `slice-3c-generator-integration.spec.ts` (18/18), `family-compliance.policy.spec.ts` (12/12).
  - Admin & Review Services: `content-engine-review.service.spec.ts` (34/34), `engine-job-admin.service.spec.ts` (29/29), `content-engine-jobs.controller.spec.ts` (7/7).
  - Note on skipped tests (7 skipped): 3 in `authoring-context.parity.spec.ts` (optional disk exemplars in offline harness), 2 in `openrouter-ai.provider.spec.ts` (live external API calls prevented in unit tests), 2 in `pilot-failure-investigation.spec.ts` (historical live mock regression fixtures).
- **Frontend Test Suite:** **5 / 5 test files passed, 33 / 33 tests passed**.
  - `content-engine-creative-slot-ux.test.tsx` (10/10).
  - `content-engine-deduplication-ux.test.tsx` (6/6).
  - `content-engine-candidate-status.test.tsx` (3/3).
  - `content-engine-review.test.ts` (8/8).
  - `content-engine-studio.test.tsx` (6/6).
- **Static Analysis & Linting:**
  - Backend: `npm run typecheck --workspace backend` (0 errors), `npm run lint` (0 errors, 198 warnings).
  - Frontend: `npm run typecheck --workspace frontend` (0 errors), `npm run lint` (0 errors, 1 next/image warning).

#### 4. Operational & Deployment Boundaries

- ✅ **IMPLEMENTED & VERIFIED LOCALLY:** Code implemented in TypeScript and verified with full local test suites.
- ✅ **MERGED INTO REMOTE GIT MAIN:** Integrated into authoritative remote repository via PR #9 (`c18122186b0f110733f908da45d1580b3340d42d`).
- ⬜ **DEPLOYED TO PRODUCTION:** **Not deployed.** Neither Render (backend) nor Vercel (frontend) has been deployed with this commit.
- ⬜ **VERIFIED IN PRODUCTION:** **Not verified in production.** Zero production jobs executed; zero live AI generation calls or paid LLM tokens spent; zero runtime DB or R2 mutations. No real `ContentItem` documents were created in the production database.

#### 5. Remaining Limitations, Known Debt & Unresolved Decisions

- ⬜ **No Live Generation Model Approved (§30.7):** No production LLM (OpenAI GPT-4o, Claude 3.5 Sonnet, Gemini 1.5 Pro) is approved or funded with live API keys for autonomous generation.
- ⬜ **Fact Verification Retrieval Incomplete:** The evidence retriever operates on mock/disabled providers; real fact verification requires an approved, reliable search/retrieval API.
- ⬜ **Media Enrichment Pipeline Unimplemented (§30.22):** Track B media intent generation and Track A display fallback artwork are design-approved but not implemented. Candidates currently produce text-only drafts.
- ⬜ **World Canonical Alias Migration:** Production database stores Arabic world/scope slugs (e.g. «سيارات أمريكية») that must be audited and aliased before strict canonical resolution can be enforced without risk.
- ⬜ **Phase D Live Controlled Pilot Not Started (§30.21):** Production validation under real operator conditions with budget caps and live human review has not occurred.
  *Historical snapshot (2026-10-31), superseded:* Phase D pilots have since occurred (§30.21 note). The
  five-candidate production rescreen pilot is ✅ COMPLETED (§30.23.7). Human approval/publication of its candidates
  is ⬜ PENDING.
- ⬜ **Production Catalog Status:** Forward Puzzles catalog remains 0 real items in production DB.

#### 6. G1 historical inventory and approval safety — ✅ MERGED & DEPLOYED (PR #45)

- **S1–S3:** canonical World/Scope identity and historical inventory resolution, with per-Scope transactional
  approval and canonical DRAFT revalidation. Incomplete or ambiguous inventory fails closed; proven duplicates
  remain blocked and human review remains authoritative within these Content Engine paths.
- **R1–R3:** approved-unpublished inventory classification, preflight and worker completeness guards, identity
  normalization, and structured conflict and revision error handling.
- **R4-A/B:** revision-safe, evidence-bound overlap acknowledgments and corresponding Review Studio controls;
  new or changed overlap evidence requires renewed review. **R4-C:** approval carry-forward with auditable
  provenance. **B1:** regression-test correction.
- **Verification and release:** independent code review, automated tests, production preflight, deployment and
  read-only smoke verification passed. [PR #45](https://github.com/MuathAlkathiri/akwaan/pull/45) merged as
  `92aee396afbe4bb375a7cbcbe7d9e9523a2583fd`; Render `dep-dboavm5g1s2s73emefh0`, Vercel `7639200678`,
  database `lammah-quiz`; all five new indexes READY. No paid generation, production content mutation or Pilot 02
  change occurred during release verification.
- ⬜ **NOT YET PRODUCTION-EXERCISED:** the first real approval/DRAFT transaction on the production M0 cluster,
  and production generation and judging through the newly deployed pipeline.
- ⚠️ **FOLLOW-UP:** G2 global uniqueness across manual ContentItem writes; review findings L1–L3; three historical
  pending candidates requiring rescreen; and intermittent unrelated test failures. G2 is not implemented by G1.
- 🟡 **DESIGN APPROVED — NOT IMPLEMENTED:** media-aware content identity remains separate future work (§30.22).

#### 7. Deduplication accuracy, review UI and production rescreen pilot — ✅ IMPLEMENTED & VERIFIED IN PRODUCTION (PRs #46–#48, 2026-11-08)

**Releases.** Git merge, deployment and production verification are listed separately for each PR.

- **PR #46: overlap comparison UI.** Each acknowledgeable overlap shows the candidate and the referenced item side
  by side: question, answer, mechanic and Scope. Each overlap is acknowledged individually through the existing
  R4-A/B fingerprints.
  - *Merged:* `ecb090e`. Frontend change, plus one backend HTTP integration test.
  - *Deployed:* Vercel production.
  - *Verified:* comparison cards render and load reference content in the production Admin.
- **PR #47: deduplication accuracy.**
  - Subjective (VOTE) comparisons now weigh prompt evidence:
    - identical specific prompts with a verified, identical VOTE structure and no media → `DUPLICATE`;
    - identical prompts otherwise → `POTENTIAL_OVERLAP`;
    - otherwise the new `INCONCLUSIVE` identity result.
  - An unsupported-mechanic comparison alone is no longer positive overlap evidence.
  - `INCONCLUSIVE` becomes a non-blocking deferred finding (`SUBJECTIVE_COMPARISON_INCONCLUSIVE` /
    `SUBJECTIVE_BATCH_COMPARISON_INCONCLUSIVE`).
  - VOTE structure must be complete to count as identical: a valid consensus rule, at least two options, and unique
    labels and ids.
  - Approval and DRAFT creation now persist the refreshed historical findings.
  - Proven-duplicate blocking and overlap acknowledgment are unchanged.
  - *Merged:* `bcb139e` → `6d39937`.
  - *Deployed:* Render `dep-dbodbdou01pc73euhtd0` and Vercel production.
  - *Verified:* `/health` = `6d39937`; no Content Engine errors in logs; the pilot below.
- **PR #48: review UI corrections.**
  - The candidate-list badge now comes from the shared classifier:
    - proven duplicate → «تكرار مثبت»;
    - incomplete history → «فحص ناقص»;
    - acknowledgeable or unverifiable overlap → «شبهة تقاطع»;
    - cross-Scope advisory only → «تنبيه نطاق آخر»;
    - inconclusive only → neutral «مقارنة غير حاسمة»;
    - clean → no badge.
  - Inconclusive-only candidates use a neutral panel.
  - Mixed candidates keep the overlap acknowledgment list and add a separate informational note with no checkbox,
    whose wording does not contradict the overlaps above it.
  - *Merged:* `1a5fdab` → `02aebc1`.
  - *Deployed:* Vercel production `7641666052`; Render unchanged.
  - *Verified:* authenticated read-only production Admin check at desktop width and 390 px.
  - ⬜ *Not verified:* the Vercel preview was checked only unauthenticated (bundle contents; login is by email OTP).

**Approved deduplication policy (product-approved).**

| Finding | Effect |
|---|---|
| Proven duplicate | Blocks approval |
| Evidence-backed potential overlap | Requires explicit reviewer acknowledgment |
| Inconclusive comparison without positive overlap evidence | Informational; non-blocking; never acknowledged |
| Historical verification incomplete or failed | Blocks approval |
| Shared VOTE mode, keywords or entity alone | Not sufficient overlap evidence |
| Shared answer alone | Does not prove factual duplication |

- ⚠️ **Policy vs. implementation gap:**
  - **Approved principle:** two questions with the same answer can test different facts, so a shared answer does
    not prove duplication.
  - **Current implementation:** it still raises an actionable `POTENTIAL_OVERLAP` (`UNCERTAIN_FACTUAL_RELATIONSHIP`,
    requiring acknowledgment) when questions share an answer but describe it differently. This is stricter than the
    principle: safe, but it produces false positives.
  - **Future improvement (not implemented):** tell identical factual questions apart from different facts that share
    an answer. Tracked as §19 #30.
  - Neither the policy nor the code is changed by this entry.
- **Accepted limitation:** deterministic comparison is not semantic duplicate detection. Low-similarity paraphrases,
  subjective or cross-mechanic, can go undetected.

**Production rescreen pilot — ✅ COMPLETED (operator-authorized).**

- **Job:** `6af0b9ba76040ea7635f6382` (football / premier-league / read-your-opponent; 5 candidates).
- **Method:** each candidate was rescreened once through the Admin rescreen action/endpoint (revision-checked):
  Newcastle at 20:28 UTC, the other four at 20:35–20:36 UTC on 2026-11-08.

| Candidate | Revision | Actionable overlaps (before → after) | Inconclusive (after) | Status (after) |
|---|---|---:|---:|---|
| Newcastle 1995-96 | 1 → 2 | 3 → 0 | 1 | Awaiting review / pending |
| Assists record | 0 → 1 | 3 → 0 | 1 | Awaiting review / pending |
| Leicester coach | 0 → 1 | 3 → 0 | 1 | Awaiting review / pending |
| Arsenal 49-match run | 0 → 1 | 5 → 2 | 1 | Awaiting review / pending |
| 1992-93 champion | 0 → 1 | 4 → 1 | 1 | Awaiting review / pending |

- **The VOTE warnings are gone.** All 12 `UNSUPPORTED_MECHANIC_COMPARISON` warnings against unrelated legacy
  «من منا» VOTE items were removed. Each candidate now carries one non-blocking inconclusive finding instead.
- **What stays actionable:** the three remaining overlaps share the answer Manchester United. Two are against the
  same READY «من أنا؟» item, and one is in-batch, Arsenal → 1992-93. Read-only review found that the three questions
  test different facts, so these are shared-answer false positives (§19 #30, #31).
- **No proven duplicates.** No candidate was approved, rejected or published, and no DRAFT was created.
- **No cost or side effects:** the job's spend was unchanged (SAR 0.231138, no provider calls), and the 13 other
  candidates were byte-unchanged after every step.
- ⬜ **Human approval/publication of these five candidates is PENDING.**
- ⚠️ **Still open, not covered by this pilot:** the §6 follow-up “three historical pending candidates requiring
  rescreen” remains **incomplete**. The pilot rescreened only the five candidates of job `6af0b9ba…6382`. Three
  other Premier League candidates still showed «فحص ناقص» on 2026-11-08; whether they are those three was not
  verified.

**Status.**
- ⬜ **Broad Content Engine UI redesign:** NOT IMPLEMENTED.
- **G2 global uniqueness and media-aware identity (§30.22):** status unchanged, as recorded in subsection 6.
- **Gameplay startup errors seen during the PR #47 deploy:** pre-existing and unrelated (§19 #34).

#### 8. Content Engine Review UX Phases 1–3 — ✅ IMPLEMENTED & DEPLOYED (PRs #50–#52)

- **Phase 1 — Review layout:** [PR #50](https://github.com/MuathAlkathiri/akwaan/pull/50), merge `8036d73`.
  Side-by-side desktop review, sticky decision bar, candidate URL synchronization, Previous/Next and J/K
  navigation, progress, unified status and candidate-scoped state isolation. Authenticated production review
  verification remains incomplete.
- **Phase 2 — Review clarity:** [PR #51](https://github.com/MuathAlkathiri/akwaan/pull/51), merge `c2fd2e5`.
  Primary question presentation, Arabic overlap explanations, historical reference clues, expandable technical
  details and mobile wrapping of technical codes. Authenticated production review verification remains incomplete.
- **Phase 3 — Review hardening:** [PR #52](https://github.com/MuathAlkathiri/akwaan/pull/52), merge
  `eccba7f647864193a50e88222a8d4e386800034f`. Five quality scores start unselected; the combined action saves an
  assessment before approval; rejection requires an explicit reason and confirmation. Revision-aware forms
  preserve evidence and claim associations, use evidence-bound acknowledgments, and handle partial failures,
  retries and unknown approval outcomes. Storage-unavailable remounts require fresh verification; loading and
  error states were improved.

**Validation and production boundary.** The full frontend suite passed **1,927 tests**; typecheck, focused lint
and production build passed. Vercel production deployment `4uZ7Su3SaXD1MBxUattpgwm5i2kB` completed and public
assets contained Phase 3 changes. Backend `/health` subsequently returned HTTP 200, database connected and commit
`6d39937`. Authenticated candidate smoke was **not performed**; Render deployment history was not independently
verified, and the earlier backend health timeouts have no confirmed cause. No production candidate review action
was performed as part of this release verification.

**Accepted limitations / follow-up.** If storage persistence fails, an unknown approval marker may be lost on a full
page reload; server-side revision and transactional protections remain. Requirement classification partly depends on
server message wording. New evidence may lack a claim association and be rejected by backend validation. The
concurrent re-screen/DRAFT integration test has a timing-sensitive arrival assertion; non-empty acknowledgment
concurrency remains unverified. The unrelated `ryo-explainer` test has shown intermittent failures. Authenticated
production smoke remains outstanding. Existing responsive Admin-header debt remains tracked in §19 #32.

---



## 31. Music × اقرأ خصمك — server-authoritative audio replay & audio readiness (M2 → M3.1)

Making «اقرأ خصمك» playable with a **Music** Scope. The mechanic already rendered audio; what it lacked was a
way to hear a clip again, and any guarantee that the clip was audible *before* the ten-second blind window
started. Three phases, all **backend+frontend source only** — ⬜ not committed, ⬜ not deployed, ⬜ no runtime
data mutated, ⬜ no feature flag changed.

Builds directly on §24. Nothing here replaces Fair-Start; M3.1 extends its barrier with an outcome it never had.

### 31.1 M2 — server-authoritative replay — ✅ IMPLEMENTED & VERIFIED LOCALLY (2026-10-17), backend only

One mode command, `request-ryo-replay`, on the existing gameplay-command channel. No new channel, no new
gateway event, no new phase, no migration.

Authorized by a new `controller-or-connected-player` requirement — the host, or **any** connected player on
either team, since both sides hear the same clip. This is deliberately wider than
`controller-or-active-participant`, which admits only the one participant the round has made active: replay
belongs to the table, not to a turn.

Eligible only while the item is `collecting`, for the active item, with audio media present, before the
authoritative deadline, and outside a shared cooldown (`RYO_REPLAY_COOLDOWN_SECONDS`, default 2). The cooldown
lives in **persisted round state**, not process memory, so it survives reconnect; concurrent requests are
resolved by the existing runtime revision CAS rather than new machinery.

An accepted replay writes exactly three presentation fields and raises `ryo-audio-replay` carrying only item
index and a monotonic sequence — no answer, no media metadata, no participant identity. `deadlineAt`, phase,
item index, ownership, submissions and score are untouched, and the activation path is never invoked. A
refused request writes nothing.

**Delivery is persist-then-publish with no outbox — at-most-once, not exactly-once.** The sequence number
travels in every subsequent snapshot, so a missed signal self-heals on reconnect.

### 31.2 M3 — replay UI & the audio readiness barrier — ✅ IMPLEMENTED & VERIFIED LOCALLY (2026-10-18)

«إعادة المقطع» on the shared screen and on both teams' phones. The shared screen restarts the clip when
`audioReplaySequence` rises for the current item — read from the **snapshot, not the event**, which is why a
missed signal recovers, a redelivered snapshot is inert, and a reconnect replays nothing. Cooldown is rendered
from the server's own value against server time; the button being enabled is never what makes a replay legal.

**M1's fairness gap closed.** §24 held a barrier for RYO item 1 only; items 2 and 3 opened with a running
clock the instant the previous item resolved, so a clip that had not finished buffering spent the team's blind
window loading. An **audio** item 2 or 3 now raises a recurring barrier through the existing
`prepareNextPresentation` architecture — no second barrier, no new lifecycle state. **Text items keep their
existing lifecycle unchanged.**

Because held state is otherwise redacted wholesale, the shared screen could not buffer the clip it was being
asked to be ready for. The barrier therefore projects the upcoming **audio URL alone**, to the `shared`
capability actor only.

**Media safety:** the audio `url` and `altText` are now withheld from non-controller actors. Every phone was
receiving them inside `itemJson` and rendering neither — a filename or caption naming the song, sitting in the
devtools of the players being asked to name it. The *presence* of audio still travels, because a phone needs
it to offer the replay button.

### 31.3 M3.1 — audio failure recovery & shared presentation safety — ✅ IMPLEMENTED & VERIFIED LOCALLY (2026-10-18), approved PASS

**The defect M3.1 corrects: audio readiness is not audio success.** M3 treated an error, and a timeout, as
readiness — a clip that 404'd released the barrier exactly like one that had loaded, and the question then
started a ten-second blind window with nothing to hear. Both teams are scored on that item, and it cannot be
undone afterwards.

**A barrier now has three outcomes, not two.** The acknowledgement carries an explicit
`presentationOutcome`: `ready`, `media-unavailable`, `autoplay-blocked`, `readiness-timeout`, or `retry`.
A failure records on the runtime and **does not activate** — and since the gameplay clock is only ever started
by an activation, refusing to activate *is* the mechanism, not an advisory flag.

**Playability is probed, not assumed.** `canplaythrough` proves bytes are decodable and says nothing about
whether the browser will let them out of the speakers. The shared screen therefore probes `play()` at
**`volume = 0` rather than muted** — browsers grant muted autoplay freely, so a muted probe would report
success for exactly the case the probe exists to catch. `NotAllowedError` is reported as `autoplay-blocked`;
anything else is `media-unavailable`.

**Recovery is host-owned and uses the canonical lifecycle.** The server answers whether *this* actor may act
(`canRetry`); phones see the reason, the host gets the control. A dead asset → `retry`, which opens a **fresh
generation**, because readiness recorded against the generation that failed must not satisfy the retry on its
own. An autoplay block → the host's click *is* the gesture the policy was waiting for, so the surface
re-probes in place rather than re-fetching a clip that was never the problem. Failure text names the class of
problem and never the asset — these words appear on a television in front of both teams.

#### Shared presentation-activation deadline — approved as a reusable capability

**A prepared presentation previously armed no deadline at all.** M3 bounded only the *recurring* checkpoint;
the **initial** barrier — RYO item 1, and every `requiresPresentationActivation` mechanic's first screen —
could still freeze a challenge indefinitely with no timer watching it. M3.1 closes both.

| Barrier | Bound | Default |
| --- | --- | --- |
| Initial | `PRESENTATION_INITIAL_TIMEOUT_SECONDS` | 45s — a cold open loads three devices for the first time |
| Recurring | `PRESENTATION_ACTIVATION_TIMEOUT_SECONDS` | 12s — warm clients mid-session |
| Client-side readiness | `NEXT_PUBLIC_RYO_AUDIO_READY_TIMEOUT_MS` | 8s — deliberately shorter, so the surface that knows *why* it is slow reports first and the server's bound stays a backstop |

**What a timeout means is the mechanic's call, not the scheduler's.** A new optional
`presentationTimeoutPolicy` hook answers `activate` (the default, and exactly what every fair-start mechanic
did before failure existed) or `fail`. **A mechanic that does not implement it is untouched by this
mechanism.** اقرأ خصمك answers per held item: `fail` for audio, `activate` for text and image, because a board
already in the snapshot costs only its own loading while a question that *is* a clip cannot be asked at all.
Forced activation remains the generous outcome — it re-anchors a **full** window and never shortens one.

The initial bound is **strictly additive**: it only ever arms where nothing was armed before. A mechanic
declaring `requiresPresentationActivation` already suppressed its deadline pre-M3.1, so bounding it needs no
guard; اقرأ خصمك, which declares no deadline and previously fell through to the interaction branch, keeps a
guard so a legacy runtime holding an open deadlined interaction is recognised as *playing* rather than
waiting, and never loses the clock it still needs.

#### Three guards, each proven load-bearing

Each was a real defect found by its own test during M3.1, fixed in the code rather than the assertion, and
then confirmed by **mutating the guard and watching exactly that test fail**:

| Guard | Defect without it |
| --- | --- |
| Generation scoping on every outcome | A stale shared screen could fail the item that replaced the one it was looking at |
| Terminal check on every outcome | An aborted challenge could still be written to |
| Retry guard held in a ref, not React state | A double-tapped retry opened three competing generations, each invalidating the last |

The same ref-vs-state defect was separately fixed for the replay button. `forcePresentationActivation` is
server-only and declared on no DTO; both transports validate with `forbidNonWhitelisted`, and the
`presentationOutcome` set is closed — both facts are asserted rather than trusted.

#### Verification evidence (2026-10-18)

| Gate | Result |
| --- | --- |
| Backend unit — all | **2,636 / 2,636**, 222 suites |
| └ `live-game-sessions` | 889 / 889, 54 suites |
| Frontend | **1,643 / 1,644** — one pre-existing failure, below |
| Backend typecheck · lint · `nest build` | ✅ · ✅ · ✅ |
| Frontend typecheck · lint · `next build` | ✅ · ✅ · ✅ |

**Integration suites were executed individually, and the numbers below are from uncontended runs.** Running
four Mongo-backed suites together on the development machine produced failures that vanished on isolated
re-runs (اكشفني failed in a group of four, then passed 3/3 alone; RYO showed three failures while a frontend
suite and two builds ran concurrently, then passed 13/13 cleanly). **That is machine contention, not a code
result**, and no contended run is reported here as evidence either way.

| Suite | Result |
| --- | --- |
| `ryo-deadline-lifecycle` | **13 / 13** |
| `combo-lifecycle` | 33 / 33 |
| `bomb-board-lifecycle` | 21 / 21 |
| `marhala` + `moving-xo` + `odd-piece` (+ RYO) | 64 / 64 |
| `challenge-abort` + `content-exposure` | 37 / 37 |
| `la-tahriqha` + `first-note` | 8 / 8 |
| `ekshifni` · `rakkibha` · `laqatha` · `mechanic-tutorial` | 3/3 · 3/3 · 2/2 · 12/12 |

**Assertion changes, stated exactly.** Three specs (`bomb-board`, `combo`, `rakkibha`) each had **one**
`armedKeyFor(...)` assertion changed from `toBeFalsy()` to `toContain('presentation|initial')`;
`ryo-deadline-lifecycle` had **two** changed from `toBeUndefined()` to the same, and gained **5 net new
tests** (one M3-era test whose premise M3.1 reverses — a timed-out audio barrier force-starting the question —
was replaced by its successor asserting the opposite). Two domain specs (`recurring-fair-start`,
`odd-piece-fair-start`) were updated the same way in M3/M3.1. Every one of these asserts the deliberate
contract change — no gameplay clock before activation, but the wait is now watched — and each was
**strengthened**, not weakened: the old assertion would pass for a runtime that hangs for ever.

**⚠️ Pre-existing, NOT an M3.1 regression.** The frontend suite carries one failure:
`player-world-api-boundary › never labels a World or mechanic as قريبًا`, caused by
`frontend/src/features/content-engine-review/content-engine-review-workspace.tsx` — an **untracked** file from
the Content Engine review work, never committed, not in M3.1's changed set, and containing a string that
appears in **none** of M3.1's frontend files. The identical single failure was present before M3.1 existed.
It is tracked as a Content Engine issue and must not be described as an M3.1 regression or as passing.

### 31.4 Known debt carried forward

- ⚠️ **Media URLs are not opaque.** The shared screen still receives a real filename that can name the song.
  Closing this needs signed or opaque URLs at enrichment time — upstream of this work, deliberately not built
  here.
- ⚠️ `toSafeQuestionMedia` is unchanged, so other mechanics still pass audio URLs to phones. The redaction is
  اقرأ خصمك-local; generalising it is a separate decision.
- ⚠️ **At-most-once delivery stands.** No outbox was added; a replay can be durably recorded without ever
  being announced. The sequence number in the next snapshot is the mitigation.
- ⚠️ The autoplay probe proves the browser permits playback, not that the room's speakers are audible.
- ⚠️ `combo-lifecycle › never lets a stale hand-over deadline affect the question it opened` failed once under
  contention and has passed every isolated run since. It operates on an already-activated runtime, which
  M3.1's gate cannot reach. Pre-existing flakiness, worth investigating independently.
- ⚠️ Four concurrent Mongo-backed integration suites are unreliable on the development machine; CI should pace
  them.

### 31.5 Status

✅ **M2, M3 and M3.1 are IMPLEMENTED & VERIFIED LOCALLY. M3.1 is approved PASS.**

⬜ Not committed · ⬜ not pushed · ⬜ not deployed · ⬜ no runtime DB mutation · ⬜ no feature flag changed.
No `PRESENTATION_INITIAL_TIMEOUT_SECONDS`, `PRESENTATION_ACTIVATION_TIMEOUT_SECONDS`,
`RYO_REPLAY_COOLDOWN_SECONDS` or `NEXT_PUBLIC_RYO_AUDIO_READY_TIMEOUT_MS` is written to any `.env`; all four
use code defaults.

⬜ **The real multi-device Production playtest remains unexecuted**, as it does for §24. Local verification is
not a physical retest and must not be described as one.

⬜ **R3 and R4 (Content Engine, §30) are NOT STARTED and untouched by this work.**

---

## 32. Puzzles mechanic ownership — Moving XO active, ركّبها retired from product direction (2026-10-21)

**Operator product decision, recorded. Documentation and authoring assets only — no runtime change.**

### 32.1 The decision

| Mechanic | Product direction | Implementation |
| --- | --- | --- |
| `moving-xo` (إكس أو المتحرك) | ✅ **Active authoring target.** The 78-family Canonical Puzzle Family Library V1 is authored exclusively for it. | Unchanged |
| `rakkibha` (ركّبها) | 🟡 **Retired from current product usage.** Not authored against; **not required** for Family Library coverage or validation. | **Preserved in full** — runtime, schemas, validators, Skills and visual assembly patterns, for possible future reactivation |

**Retirement from product direction is not removal.** ركّبها's implementation is
deliberately retained: 28 backend source files, 24 frontend files, 3 validator
assets and 15 Skills/manifest references remain in place and were not touched.
A mechanic nobody is currently authoring for is not a mechanic that has been
taken out of the product, and conflating the two is how a reversible pause
becomes an irreversible deletion.

⬜ **Runtime removal and database deactivation are NOT VERIFIED and NOT
AUTHORIZED.** No challenge configuration was changed, no ContentItem was
touched, and no claim is made about what any environment currently serves.
Historical implementation records — including §23.11 and the Rakkibha contract
in `ai/.opencode/validators/RAKKIBHA.md` — remain intact.

> ⚠️ **ركّبها (`rakkibha`) — paused by the owner (2026-12-17).** Nobody changes, redesigns or moves it (to the
> challenge lobby or anywhere else) until the owner decides. It keeps the old preflight and its sentence card,
> with no pictures. Code marker: `PAUSED_CHALLENGE_KEYS` in
> `frontend/src/features/live-game-session/match/lobby-challenges.ts`. No behaviour, availability or data change.

### 32.2 Authoring alignment performed

- `WORLD.md` now carries the product direction alongside the unchanged ownership
  record, and the `rakkibha` authoring gate is marked retained-but-inactive
  rather than deleted.
- All six Scope profiles now name **Moving XO** explicitly as the library's
  target, with a note that a `closest` entry in `Supported Modes` is an *answer
  mode inside Moving XO authoring*, not a second mechanic claim.
- `observation-illusions` — the canonical reference template — was brought into
  line with the five Scopes it is cited by: it previously lacked the `Status`
  banner and framed families as multi-mechanic.

### 32.3 Exemplar reconciliation against Family Library V1

`numbers-estimation/EXEMPLARS.md` named two families V1 does not contain. Four
of its five worked items are now marked ⬜ **WITHHELD** — recorded, not approved
generation guidance — because none maps onto an approved family without
stretching it. One (`missing-number-pattern`) is approved.

`spot-the-error/EXEMPLARS.md` resolves cleanly against V1. Its undotted-letter
item carries a routing note: the 2026-10-21 creation of
`wordplay-letters/dotless-disambiguation` gives Arabic letter-dot material an
owner elsewhere, so the two Scopes are separated by the **solve** (infer a rule
and locate the breach → اكتشف الخطأ) rather than by the material.

**No family was invented, and no unresolved example was rewritten or deleted.**

### 32.4 Validation — ✅ PASSED (structural)

Six Scopes · **78 families, 78 unique IDs, 0 duplicates** · no retired family
(`dot-count`, `quantity-intuition`, `numeric-pattern`, `digital-sum-root`)
reintroduced · every approved exemplar family reference resolves · the canonical
resolver loads the revised rules for all six Scopes under `moving-xo` with no
`AUTHORING_BLOCKED`, and the WITHHELD markers and routing note reach the
generation context · `test_authoring_context.py` **16/16 PASS**, substantiating
the figure previously claimed.

Its scratch output was redirected from the repository root to the git-ignored
`ai/workbench/artifacts/` (AGENTS.md §5). The validator keys self-collision on
`os.path.basename`, so the dedup semantics are unchanged. The four pre-existing
root JSON files were **held, not deleted**; no new root artifact was created.

### 32.5 Status — 🚧 NOT FULLY CLOSED

✅ Mechanic ownership aligned · ✅ library scoped to Moving XO · ✅ structural
validation passed.

Open product decisions, deliberately not resolved here:

- ⬜ The four **WITHHELD** `numbers-estimation` exemplars need a human mapping or
  a retirement decision.
- ⬜ `PILOT-01-WRD-06` stays excluded from approved generation until a
  replacement receives human approval.

⬜ **The Family Library is NOT marked implemented or verified.** It is an
approved authoring architecture: Production forward Puzzles content remains
**0 real items**, and Moving XO remains local/dev only. ⬜ Not committed,
⬜ not deployed.

### 32.6 Mechanic-safe exemplars and owner exemplar decisions — ✅ IMPLEMENTED & VERIFIED · ✅ MERGED · ✅ DEPLOYED (2026-11-06)

**Engine-side (Phase 1A).** An APPROVED exemplar now enters a generation prompt only for
the mechanics it names in a new `mechanics` metadata field (canonical manifest keys). An
APPROVED exemplar with no `mechanics` is never eligible — untargeted is never "all
mechanics" — and is reported (`EXEMPLAR_UNTARGETED_EXCLUDED`). Unknown or alias targets
fail closed; empty or malformed lists are rejected. Optional `approvedBy` / `approvedAt` /
`sourceRef` fields record provenance; they are author-written and **do not verify** a
Product approval. Duplicate screening still sees every exemplar. Implemented identically in
`exemplar-metadata.ts` and the Python twin `ai/scripts/exemplar_metadata.py`, with the
resolver, the validator and parity tests.

**Owner decisions on the five legacy APPROVED exemplars (Phase 1B/1C).** These supersede the
2026-10-21 states recorded in §32.3; the earlier approvals stay in the history above.

| Exemplar | 2026-10-21 | 2026-11-06 |
|---|---|---|
| `spot-the-error-01-numeric-intruder` | APPROVED | APPROVED · targeted `moving-xo` |
| `spot-the-error-02-dotless-intruder` | APPROVED (routing note) | APPROVED · targeted `moving-xo` |
| `spot-the-error-04-order-violation` | APPROVED | APPROVED · targeted `moving-xo` |
| `spot-the-error-03-invalid-transformation-step` | APPROVED | ⛔ **REJECTED** by the Product Owner |
| `numbers-estimation-05-missing-number-pattern` | APPROVED | ⛔ **REJECTED** by the Product Owner |

- The three targeted items were each checked against their V1 family before targeting.
  Targeting is not a new Gold approval.
- **Rejected for gameplay quality and mechanic fit:** item 03 reads as a school exercise and
  its numeric sequence does not show `invalid-transformation-step` (a morphological
  transformation); item 05 is straightforward pattern calculation, its Closest slider
  framing is not meaningful Closest play, and as written it is not a valid Moving XO
  exemplar. Both bodies are preserved unchanged as historical records, stay in duplicate
  screening, and never enter generation guidance.
- **Quality principle recorded** in `QUESTION-CRAFT.md` («VALID IS NOT THE SAME AS
  ENGAGING»): logical validity is insufficient without an engaging multiplayer experience.
  It is not a ban on numeric puzzles.
- **Authoring context is not generation support.** The three targeted exemplars reach
  Moving XO authoring context; the Content Engine currently generates only RYO and Closest.

**Follow-ups (not resolved here):**
- ⬜ The duplicate screen ignores tokens of two characters or fewer, so reuse of item 01's
  numeric set is not machine-detectable (02 and 04 are).
- ⬜ The three targeted bodies still carry RYO-era wording (`estimatedConfidence`, "What RYO
  adds") that must be reviewed before real Moving XO generation.
- ⬜ The four WITHHELD `numbers-estimation` exemplars and `PILOT-01-WRD-06` remain open (§32.5).
- ⬜ Gold exemplar approval and verifiable provenance require a Product Owner process; the
  metadata fields only record it.

Local verification: backend unit suite, TypeScript↔Python parity, the Python authoring
suites and the exemplar validator pass. Committed on the feature branch
`feat/exemplar-mechanic-targeting` and reviewed as PR #35.

**Release (2026-11-06).** ✅ PR #35 merged to `main` as
`e1c8dd1db9bf26e528c56f9a2f77753a1e6e4d80`. ✅ Vercel production deployment succeeded and
✅ Render `/health` reports the same commit. The change ships through the backend image's
authoring files (`ENGINE_AUTHORING_ROOT`), so it affects generation prompts only. No runtime
database, content, media or schema mutation occurred. The follow-ups above remain open.

---

## 33. Authoring policy reconciliation — Reference Library Phase 2B (2026-11-06)

Two Product Owner decisions, taken after the Phase 2A Reference Library audit. Both change
only canonical authoring guidance; scoring, payload and response schemas are unchanged.

### 33.1 Media is mechanic-appropriate (Batch 1) — ✅ IMPLEMENTED & VERIFIED · ✅ MERGED · ✅ DEPLOYED

- There is **no universal batch-wide media quota**. The ≈ ≥90% media-bearing target of §23.2
  applies only to batches whose mechanic naturally supports media, and counts only media that
  carries gameplay information. `QUESTION-CRAFT.md` had turned it into an unconditional hard
  gate (`BATCH_MEDIA_TARGET_90_PERCENT`, ≥173/192); that gate is replaced by
  `MEDIA_ONLY_WHERE_IT_CARRIES_GAMEPLAY`, here and in the content-QA agent Skill.
- Text-only questions are valid when media adds nothing; decorative media is never added to
  reach a target. Media-native mechanics keep their required media.
- Unchanged: answer-leakage prevention, authenticity, factual verification, media safety, and
  the separation of media intent (authoring) from verified asset (media enrichment).

### 33.2 Closest year estimates (Batch 2) — ✅ IMPLEMENTED & VERIFIED · ✅ MERGED · ✅ DEPLOYED

- Year recall stays META-TRIVIA, rejected by default for every mechanic except Closest.
- Closest may use a year only as an inferable estimate: a recognizable event native to the
  World/Scope, a reasoning path open to players who do not know the year, exactly one
  defensible year, and no give-away clue. A famous date that players simply know or
  blind-guess is not enough; arbitrary or obscure dates stay rejected. Puzzles remains
  reasoning-only, so year recall is still invalid there.
- These conditions are authoring and QA requirements; no validator can check inferability.
- The 31 held year-as-number references in the Reference Library stay held pending separate
  content QA. No content was released, rewritten or promoted.
- **Owner rejection (2026-11-06):** the illustrative World Cup item «في أي عام أُقيمت أول بطولة
  لكأس العالم؟» (1930, slider 1900–1960) is now a REJECTED exemplar record
  (`world-cup-rejected-first-tournament-year`). It was correct, but it rewards memorizing a
  famous date, gives players no reasoning support, creates little discussion, and puts the
  answer at the exact slider midpoint. Kept unchanged for history and duplicate screening;
  never a positive reference, never Gold, not rewritten.

### 33.3 Status — ✅ MERGED · ✅ DEPLOYED (2026-11-06)

Batches 1–2 were implemented and verified locally on `feat/media-policy-reconciliation`
(backend content-engine suite, TypeScript↔Python parity, Python authoring suites), then
committed and reviewed as PR #36.

**Release (2026-11-06).** ✅ PR #36 merged to `main` as
`f9dc5d01b78acf956fa63f3bc59ed5662285f26f`. ✅ Vercel production deployment `7605623053`
succeeded for that commit, and ✅ Render `/health` reports the same commit, through the normal
auto-deploys (no manual deployment). No runtime database, content, media, scoring or schema
mutation occurred.

**What "deployed" covers.** Verified: the running backend commit and its build. The backend
image copies `ai/.opencode` from that commit and sets `ENGINE_AUTHORING_ROOT`, and that
commit's files carry both policies and the World Cup rejection. Before merge, prompts were
rendered from the same files with the real resolver and composer. ⬜ **Not independently
verified:** the prompt production actually assembles. No read-only endpoint exposes it,
admin credentials were not used, and no generation job was run. The content-QA agent Skill
(`.agents/`) is review guidance, not part of the backend image.

**Follow-ups (not resolved here):**
- ⬜ Prompt optimization: `QUESTION-CRAFT.md` still carries media-only gates and WIGOLO
  sourcing wording the text-only generator cannot act on, and the wording of
  `RENDERABLE_MEDIA_REQUIRED` assumes an attached asset.
- ⬜ Year inferability stays an authoring and QA judgment; the 31 held Reference Library
  year items await separate content QA.
- ⬜ The Google Drive roadmap mirror updates only when `main` is checked out and pulled locally.

### 33.4 Owner decisions for prompt optimization (2026-11-06) — 🟡 DESIGN APPROVED — NOT IMPLEMENTED

- **Flexible difficulty distribution.** Difficulty balance is a target, not a fixed quota per
  generation; question quality comes first, and final batch selection may restore balance by
  requesting more content. Not implemented: the generation plan still states exact per-batch
  quotas (Batch 3B-2).
- **Mechanic-appropriate media floors.** No universal minimum share of audio or images applies
  to all Worlds; requirements follow the mechanic and the value media adds to gameplay. Not
  implemented: `QUESTION-CRAFT.md` principle 6 still carries the World-level 10% audio and
  10% image floors.
- **Rule preservation invariant.** No authoring rule may be removed or relocated unless every
  authoring and QA workflow that needs it still receives or enforces it.

### 33.5 Batch 3B-1: mechanic rule ownership — ✅ IMPLEMENTED & VERIFIED · ✅ MERGED · ✅ DEPLOYED

- The World-native Bomb contracts (Football, Anime, Video Games, Puzzles), the Top-5 prompt,
  card and hidden-metadata contract (with `TOP5_VISIBLE_CANDIDATE_NAME_ONLY`), and the
  Distributed Information clue-media line moved from `QUESTION-CRAFT.md` into the Bomb, Top-5
  and Distributed Information Skills. The Python authoring CLI, the content and QA agent
  workflows (both run the resolver) and the engine resolver all load the mechanic Skill, so
  every workflow that needs a rule still receives it; other mechanics no longer do.
- `QUESTION-CRAFT.md` keeps a pointer naming both Skill files: Bomb and Top-5 authoring and QA
  require their mechanic Skill (the full resolver output includes it), and the global file
  alone is not enough. This is documented compliance; it cannot prove that an ad-hoc session
  loaded the Skill.
- Estimated saving (≈2.15 characters per token): ~430 tokens per non-Bomb prompt, ~175 for
  Top-5; Bomb contexts grow ~340 tokens.
- Video Games Bomb audio: §25.2 (forward Bomb is text/image only) is the current policy and
  supersedes the audio mention in §23.4. The preserved backend/frontend audio capability does
  not authorize authoring audio Bomb items.
- **Release (2026-11-06).** ✅ PR #38 merged to `main` as
  `03d9c763d750359c9057ed62cc6c0ea5cdd52586`. ✅ Vercel production deployment `7607621153`
  succeeded and ✅ Render `/health` reports the same commit. Verified: the deployed commit and
  the backend image configuration (it copies `ai/.opencode`); ⬜ the live production-assembled
  prompt was not independently inspected. No runtime database, content, media, schema or
  scoring change occurred.
- **Follow-ups (separate, not implemented):**
  - ⬜ `_authoringContext` enforcement for new AI-authored packs. The resolver produces the
    metadata and `validate_authoring_context.py` can check it, but only tests run it; no
    authoring, QA or promotion step requires it, the pack-level and item-level contracts
    differ, and no existing pack carries it.
  - Rejected-exemplar screening: addressed in §33.6 (in review, not merged).

### 33.6 Rejected-exemplar recording and screening — ✅ IMPLEMENTED & VERIFIED LOCALLY

- **Problem.** `record_human_product_decision.py` wrote rejections as unmarked free-form
  Markdown (the parser could not read them as entries), appended again on every run, and
  silently skipped the write when the item named no Scope. The seven historical rejections
  in the Video Games `call-of-duty`, `fifa`, `gta` and `overwatch` Scopes were already
  wrapped in REJECTED markers, but keep their question on a `- **Item**:` line, which the
  engine's duplicate screen never extracted (it reads only `>` and `Domain:` lines).
- **Recorder.** A REJECTED or INVALID_TEST_SAMPLE decision is now written to the Scope's
  manifest `exemplarsPath` as a canonical `AKWAAN_EXEMPLAR_META` block (`DO_NOT_REGENERATE`,
  `sourceRef` = source#item, no mechanic target, no approval fields), with the question as a
  quoted line. Recording is idempotent; a different status for the same item, a taken id, an
  unknown Scope or a marker-breaking string is refused and nothing is written. Before
  writing, it checks that no mechanic's positive exemplar view changes. APPROVED decisions
  still go to the concept history only.
- **Screening.** The engine screen also extracts the question from `- **Item**:` lines
  (dropping a trailing `-> answer` or `(…)` note), so the seven historical rejections now
  reach `CANDIDATE_RESEMBLES_EXEMPLAR`. Threshold and severity are unchanged. No historical
  file was edited.
- **Closure review (Product Owner decisions, 2026-11-06).** A rejection is recorded even
  without a lesson. A missing `EXEMPLARS.md` is created only by an actual rejection, only at
  the manifest `exemplarsPath`, and only when that path resolves to the Scope's own canonical
  location (unknown, mismatched, escaping or redirected destinations are refused). Historical
  records are not rewritten. Matches stay warnings; the 70% threshold is unchanged.
- **Seven historical rejections (verified per record).** All parse as REJECTED and are
  excluded from every mechanic's positive view. Exact reuse and a close Arabic variation are
  detected for six. `fifa-reference-sheet-media` stores an English description rather than
  the player-facing question, so it cannot catch an Arabic question about its subject;
  `fifa-fut-draft-token` keeps only its short question (its answer and image note are
  dropped), so a differently worded question about the same token can pass.
- **Partial writes.** `EXEMPLARS.md` is written before the concept history. If the history
  write fails, the rejection stays recorded and re-running the same command adds the history
  record once; if the block is missing but the history record exists, re-running restores
  the block without a second history record.
- **Warning delivery.** `CANDIDATE_RESEMBLES_EXEMPLAR` is stored on the candidate, returned by
  the review API and listed in the review workspace as a non-blocking finding. It is
  visible to the reviewer but never blocks or rejects a candidate; approval still gates only
  on blocking findings.
- **Review re-screen gap — confirmed and fixed (Product Owner approval, 2026-11-06).** The two
  review re-screens (after a human edit, and the explicit rescreen) started their screening
  session without the Scope's exemplar corpus, so they replaced the stored findings with a
  set that could never contain this warning, for any exemplar. Both now load the same
  corpus the first screening uses — the complete `EXEMPLARS.md` (every status) and the
  mechanic profile — through `AuthoringContextService`, from the candidate's job mechanic,
  World and Scope. Findings are recomputed, never copied: the warning stays while a
  candidate still resembles an exemplar, disappears after a real rewrite, and appears when
  an edit newly resembles one. A Scope with no `EXEMPLARS.md` re-screens normally; a corpus
  that cannot be resolved fails the re-screen with a 503 (as the jobs controller does) and
  writes nothing. Re-screens use the current canonical corpus, not the one at generation.
- **Validation.** Real review-service tests (temporary authoring root, real screen and
  resolver): 20 pass with the fix; 13 of them fail against the previous review service. The
  content-engine integration suite (81 tests, booted module, scratch test database) passes.
- **Remaining limits.** Words of two characters or fewer are ignored; a recorded question
  needs at least four longer words to be screened at all; the screen is engine-only (no
  Python twin).
- Status: implemented and verified locally, committed on `fix/rejected-exemplar-screening`
  and published for pull-request review. ⬜ Not merged, ⬜ not deployed.

---
