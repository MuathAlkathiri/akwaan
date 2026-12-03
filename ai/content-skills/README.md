# Akwaan content skills

Four installable skills that sit **around** the Content Engine — they never replace it.

| Skill | Job | Never |
|---|---|---|
| `akwaan-content-critic` | Recommends `RECOMMEND_APPROVAL` / `NEEDS_REVISION` / `RECOMMEND_REJECTION` per item, in the owner's taste, with reason codes and levels. | approve; redo the engine's structural screen |
| `akwaan-family-designer` | Coverage audits, family/angle proposals, catalog patches after approval. | write batches; mark EXCELLENT without approval |
| `akwaan-fact-research` | Claim checks and sourced datasets in the repo's data shapes. | guess; invent URLs; decide what's fun |
| `akwaan-question-writer` | A handful of hand-written items: exemplars, explainer examples, off-engine mechanics. | become a bulk generator; skip the critic |

The orchestrator was dropped on purpose (2026-12-02): the engine and the owner orchestrate; each skill names
its hand-offs.

## Layout

```
ai/content-skills/
  _shared/scripts/      akwaan_env.py · decisions.py · repo.py   (copied into every skill at build)
  _shared/references/   core.md · glossary.md · mechanics-cheatsheet.md
  <skill>/SKILL.md, references/, scripts/, evals/
  build.py              → dist/<skill>/ and dist/<skill>.zip
docs/content/OWNER_CONTENT_DECISIONS.md   the decisions ledger (single source)
```

## Build

```
python3 ai/content-skills/build.py --check
```

Each package gets the shared scripts and references, a ledger snapshot, `repo-snapshot.json`
(manifest, engine-generatable map, family-catalog summaries, catalog enums) and `SNAPSHOT.json`
(date + commit). `dist/` is git-ignored. Rebuild after any change to the ledger, catalogs, mechanic
contracts or the skills, and reinstall the ZIPs.

## Modes

- **Full** — the repo is found (`AKWAAN_REPO`, the working directory or its parents, `~/akwaan`, or the
  skill living inside the repo). Repo files win over the snapshot.
- **Degraded** — no repo. Scripts answer from the bundled snapshot and print its date; every skill tells the
  user it's working from the snapshot. Commands that need prose files (mechanic sections, data files) stop and
  say so.

## Evaluations

Open follow-ups are in `FOLLOW_UPS.md`. See `EVALUATION.md`. Held-out cases live in each skill's `evals/` and are **not** packaged; calibration
(dev) examples live in `akwaan-content-critic/references/calibration.md` and **are** packaged.

## Relationship to older skills

`.agents/skills/akwaan-content`, `akwaan-content-qa` and `akwaan-media` (used by Codex/Gemini) are left
untouched until these are validated with those agents. `akwaan-content-qa` has a malformed frontmatter;
retiring it needs the owner's separate approval.
