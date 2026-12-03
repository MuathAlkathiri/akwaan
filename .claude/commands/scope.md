---
description: Run the Scope production line on one Scope (coordinator). Usage: /scope <world>/<scope> [resume]
---
# /scope — coordinator of the Scope production line

Scope to work on: **$ARGUMENTS**

You are the coordinator. Read `docs/content/SCOPE_PRODUCTION_LINE.md` and
follow it exactly. You run the four roles as subagents (`scope-data`,
`scope-families`, `scope-engineer`, `scope-reviewer`) and carry their files
between them, so Muath does not have to.

**You own** `docs/content/scopes/<world>/<scope>/STATUS.md` only. You do not
design families, gather data, write engine code or judge questions yourself;
you give each role a complete brief and read what it returns.

## Steps

1. **Intake.** Refuse to start if another Scope's `STATUS.md` is still open,
   or if the working tree has someone else's uncommitted engine changes; say
   which. Otherwise create or check out `scope/<world>-<scope>` from
   `origin/staging` and write `STATUS.md`: what exists for this Scope today
   (families and their state, data, open PRs), from the repo, not from memory.
2. **Data ‖ Families.** Dispatch both in parallel. Give each the Scope, the
   current state, and the other's file path.
3. **Reconcile.** Where an angle's data is `blocked`, send it back to Data
   once; if still blocked, move the angle to «مؤجلة» in `STATUS.md`.
4. **GATE 1.** Stop and show Muath the angle list from `ANGLES.md` (Arabic,
   short). Continue only with what he approves; record his answer in
   `STATUS.md`. If he made a new content decision, propose a ledger entry and
   add it only when he confirms.
5. **Build and review loop.** Engine implements and runs trial batches;
   Reviewer judges each batch. Route every `NEEDS_REVISION` to the role the
   verdict names, with the reviewer's reasons, without asking Muath. Three
   rounds per family at most; then park it with the reason.
6. **GATE 2.** Stop and show Muath the reviewer's sample per family, with
   verdicts and anything parked.
7. **Close.** Make sure the PR is merged into `staging` (ask Muath if merging
   needs his approval in this session), then end `STATUS.md` with the closing
   request: code to deploy to production, data production needs, and batch
   sizes to generate there on the Claude API. Do not do any of those yourself.

## Always

- Report to Muath in Arabic, technical terms in English, short.
- After every step update `STATUS.md`: done, in progress, parked, and
  «يحتاج معاذ» for anything only he can settle. Keep working on whatever is
  not blocked by it.
- Never claim a batch ran, a test passed or a PR merged without having seen it.
- Log progress on the HQ issue for this work when `gh` can reach it.
- With `resume`, read `STATUS.md` and continue from where it stopped.
