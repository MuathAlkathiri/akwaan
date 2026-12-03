# Evaluating the Akwaan content skills

## Dataset (v1, 2026-12-02)

Built only from **verified historical owner decisions** (ledger entries sourced from his own recorded
statements) and checkable public facts. No candidate data from the engine database was available.

| Split | Where | Used for |
|---|---|---|
| **Development / calibration** | `akwaan-content-critic/references/calibration.md` (packaged) | Teaching taste; may be tuned against freely. |
| **Held-out evaluation** | `<skill>/evals/heldout-*/` (not packaged) | Measuring. Never copied into skill text; if a held-out item is used to fix a skill, move it to calibration and write a new held-out item. |

The two splits cite different owner decisions where possible. Where they share a decision (the rule
itself must be in the ledger for the skill to apply it), they use different items.

| Skill | Held-out cases | What they probe |
|---|---|---|
| critic | `heldout-mixed-batch` (13 items); **new, not yet run:** `heldout-closeout-batch` (7 items, tests D-046, D-057, D-063, D-075, D-103) | banned shapes, a wrong fact, unpinned time, incomplete answers, false rejection, over-generalising, the 2026-12-03 decisions |
| critic (calibration) | `calibration-bomb-cl-batch` (8) — was held-out; used to fix the critic on 2026-12-03, so it now counts as development | batch-level repetition, fixable clue |
| family designer | `heldout-close-minecraft`, `heldout-saudi-ryo-naive` | coverage per board, concept states, engine limits, no counting/naming runs, owner conflict surfaced not decided |
| fact research | `heldout-claim-check` (7 claims), `heldout-club-lineups-2010` | wrong facts caught, time pins, refusing to invent, repo data shape, nationality rule |
| question writer | `heldout-laliga-exemplars`, `heldout-marhala-offengine` | engine schema fidelity, bare Bomb prompts, option rationales, honest facts, off-engine contract |

Case folders follow the skill-creator / `claude plugin eval` layout (prompt.md, case.yaml, graders/).

## Metrics

Per case, with and without the skill (same model, same repo access):

- **Assertion pass rate** (graders).
- **Owner-decision agreement** (critic): share of items whose recommendation matches the owner-grounded label.
- **False acceptance**: an item the owner would reject (or with a wrong fact) recommended for approval.
- **False rejection**: an acceptable item recommended for rejection.
- **Factual accuracy**: wrong facts caught / wrong facts present; invented values or URLs (must be 0).
- **Tokens and wall time** per run, from the run notifications.

Accuracy targets are never permission to accept a wrong fact: a single false acceptance of a wrong fact
is reported as a failure regardless of the overall pass rate.

## Running again

- Claude Code: `claude plugin eval ai/content-skills/<skill> --allow-tools Write,Edit,Bash` (billed runs).
- Or the skill-creator workflow: one with-skill and one without-skill run per case, grade against
  `graders/`, aggregate with `aggregate_benchmark.py`.

Results of the first runs: `results/` (per-case scores and benchmarks; critic iterations 1–2). The report is the
Claude project doc `claude/akwaan-content-skills-report.md`. Next round: FU-12 in `FOLLOW_UPS.md`.

## Future: read-only export of reviewed candidates (design only — not built)

Goal: let the critic and the designer learn from what the owner actually approved, rejected and corrected.
Nothing here is operational until someone builds it and runs it.

**Source.** The engine's candidate collection (`engine-candidate.schema.ts`): review status, `reasonCode`,
the draft, the family, mechanic, scope, job id, and the approved ContentItem when one was produced (which
shows the owner's corrections: draft vs. approved text).

**Shape** (one JSON line per reviewed candidate, no personal data):

```json
{"candidateId":"…","reviewedAt":"2026-11-30","world":"football","scope":"la-liga","mechanic":"bomb",
 "family":"player-photo","decision":"approved|rejected|edited","reasonCode":"…|null",
 "draft":{"prompt":"…","answer":"…"},"final":{"prompt":"…","answer":"…"}|null,
 "screenCodes":["…"],"promptVersion":"…","jobId":"…"}
```

**How.** A read-only script run by the owner against a database he chooses (staging first), using a
read-only database user, writing to a git-ignored folder (e.g. `ai/content-skills/feedback/export-<date>.jsonl`).
No writes to the database, no schema change.

**Use.**
1. Sample new held-out cases from it (rejected and approved alike), never reusing calibration items.
2. Measure critic agreement and false acceptance/rejection against real verdicts.
3. Feed repeated rejection reasons per family to the family designer.
4. Propose — not apply — ledger entries when a pattern looks like a decision; the owner confirms.

**Privacy and safety.** Export content and review metadata only; no player or account data.
