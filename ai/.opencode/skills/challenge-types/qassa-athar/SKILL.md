---
name: challenge-type-qassa-athar
description: Signature Animals World mechanic «خمّن المخفي» — a hidden animal and a table of guesses; the engine authors the animal list, one Content Item per animal.
---

# ChallengeType: خمّن المخفي (qassa-athar)

The Animals World's exclusive Signature (D-136; display name «خمّن المخفي» since
2026-12-11, the key did not change). Since D-138 (2026-12-12) every animal is
**one Content Item in its Scope**: proposed by the Content Engine, fact-checked
value by value, approved in review and published per Scope. Adding an animal is
a content change, never a release.

The runtime is the authority:
- columns and their closed vocabularies: `backend/src/modules/live-game-sessions/domain/qassa-athar-columns.ts` (`QASSA_ATHAR_COLUMNS`);
- item shape and checks: `backend/src/modules/live-game-sessions/domain/qassa-athar-content.ts`;
- engine prompt, schema, claims and screen: `backend/src/modules/content-engine/domain/qassa-athar-authoring.ts`.

## Experience Goal
A table deduces a hidden animal from what each guess shares with it — "it is a
mammal, it eats meat, it is heavier than the lion" — and names it in as few
guesses as it can.

## Interaction Pattern
A hidden animal is drawn from the match's chosen Scopes. Teams guess animals by
name from the whole World's published list. Each guess fills one row: one cell
per column, ✓ where the guessed animal agrees with the hidden one, and for a
number whether the hidden one is higher or lower. Eight guesses at most.

## What the engine authors
Not a question: **an animal record**. One candidate is one animal.

- `prompt.ar` — the Arabic name the table writes (with ال).
- `answerPayload` — `{ mode: 'match', acceptedAnswers: [name, ...aliases] }`: the
  name first, then the other names a correct player would type.
- `mechanicPayload` — `{ variant: 'qassa-athar-animal', animalId, values, sources }`:
  a stable lowercase slug id, exactly one value per column, and the https source
  each value was read from.

## Authoring rules
1. **Well-known animals only.** An animal a Saudi or Gulf family names on sight —
   zoo, documentaries, cartoons, the desert or the sea around them. No obscure
   species, breeds or subspecies.
2. **New animals only.** Never one already in the World, by its name or any of
   its names, in any Scope: a guess may name any animal of the World.
3. **The job's Scope only.** An animal that belongs better to another Scope of
   the World is left out.
4. **Exactly one clear value per column.** An animal that cannot be given one
   clear value somewhere (two habitats equally, a disputed diet) is left out,
   never special-cased.
5. **No continent column**, and no other column than the contract's. Values come
   from the closed lists in `QASSA_ATHAR_COLUMNS`; the prompt and the response
   schema are generated from that constant.
6. **Weight** is a typical adult in kilograms, from one named source, rounded
   (a whole kilogram above 10 kg, one decimal below). Never a record or a
   maximum. Weight matches only when exactly equal.
7. **Legs** are the legs the adult walks on (bird 2, snake or fish 0, insect 6,
   spider 8).
8. **Aliases** are names a player would type: a dialect name («ذيب»), a common
   short form, the English name. Never another animal's name, never a broader
   group. Variants that differ only in أ/إ/آ, ة/ه, ى/ي, diacritics or a leading
   ال are folded by grading and are not listed.
9. **A source per value**: an https page that states that value for this animal.
10. **No twins**: two animals may not read the same in every column, and two
    numbers may not print alike.

## Checks before review
- Fact check: the engine writes one claim per column value («وزن الأسد (Lion)
  البالغ النموذجي حوالي 190 كجم», class, diet, habitat, legs) and verifies each
  through the fact verification stage. Any contradicted value blocks the animal.
- Deterministic screen (all blocking): the payload contract
  (`qassaAtharPayloadProblems`), a source per value, the job's Scope, and
  `qassaAtharConflicts` against the World's published animals, the Scope's
  stored ones and the rest of the batch — a shared name, a twin, a repeated id
  or a number printed alike.
- Publish: `publishReady` checks the animal against the World again.

## Not for
Questions about an animal (those are القنبلة, اقرأ خصمك and مين أقرب families),
and any animal without a home Scope.
