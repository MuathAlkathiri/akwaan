# Writing an akwaan-families catalog change

The authority is the engine: `backend/src/modules/content-engine/domain/canonical-family.types.ts` (shape)
and `canonical-families.ts` (parser, slug rule, parity check). This page tells you how to read them, not what
they say — they change.

## Before writing

1. Look at one existing family **in the same World**: `repo.py family <world>/<scope> <familyKey>`. Copy its
   shape, field order and tone. Puzzles and football catalogs differ in style; match the World.
2. Check the enums currently allowed: `python3 scripts/catalog_check.py --show-rules` reads them from the
   engine's type file (full mode) or the snapshot (degraded mode).

## Rules that hold today (verify with `--show-rules`)

- `familyKey` and variant `key`: kebab-case slug, unique within the Scope.
- `mechanicFit` values from the enum (EXCELLENT, GOOD, LIMITED, DO_NOT_FORCE at the snapshot). **Only
  EXCELLENT is generated** — mark EXCELLENT only for challenges the owner approved for this family.
- `answerModes` must fit the mechanic contracts (`repo.py mechanic <m>` shows the engine answer mode).
- `status`: active or paused; `pausedFor`: list of mechanics.
- A variant may carry a fixed `prompt` — use it for pictured-person Bomb families (the template owns the
  sentence; `FIXED_PROMPT_NOT_USED` otherwise).
- `capacity`: an honest integer estimate.
- **Parity:** if the Scope's KNOWLEDGE.md has a human-readable family table, every family must appear there
  with the same key, mechanics and answer modes (`assertFamilyCatalogParity` fails closed). Patch both.

## Hand-off

Deliver a patch (unified diff or before/after blocks) plus the result of `catalog_check.py`. Say plainly that
the developer should run the engine's own tests on the branch (`npx jest canonical-families authoring-context`)
before merging. Don't edit the repo yourself unless the owner asked you to.
