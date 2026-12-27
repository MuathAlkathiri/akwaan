# Switching «لا تحرقها» from cards to typing

Written 2026-12-27. **Nothing here has been run on staging or production.** Every
step marked «owner» needs the owner's yes.

## Where things stand

- 47 dishes are ready to type: 23 in `saudi-gulf-dishes`, 24 in `world-dishes`.
  Ten are left out (`content-sources/food/typed-evidence.json`, `excluded`).
- Production, read on 2026-12-27: the Food World has no answer-library rows, so
  the 345 pantry rows fit (ceiling 2000) and none clashes. It has 23 ready card
  dishes: 17 in `saudi-gulf-dishes`, 6 in `world-dishes`. No typed dish exists.

## Steps, in order

| # | Step | Who | Cost |
|---|---|---|---|
| 1 | Owner returns the review page. Apply the choices to `dishes.json`: a rejected dish loses its typed fields; an added or removed ingredient changes `typedKeys` and `coreCheck.keys` together. | owner, then a PR | free |
| 2 | Merge the PR to `staging`, then release `staging` to `main`. The dish and pantry files ship inside the backend image, so generation needs this deploy. Both switches stay off: players see no change. | owner | free, except the usual build minutes; restarts live rooms |
| 3 | Import the pantry into the Food World (`6b198c5c140d017a3fa4806a`). See `SKILL.md`, «Before switching on», for the exact call. Check: `GET …/answer-aliases/<id>?kind=ingredient` lists 345. | owner | free |
| 4 | Set `ENGINE_LA_TAHRIQHA_TYPED_ENABLED=true` on the production backend. | owner | free; one restart |
| 5 | Generate from Admin. A batch holds 10 at most, so six batches: 10 + 10 + 3 for `saudi-gulf-dishes`, 10 + 10 + 4 for `world-dishes`. | owner | **0 SAR**: no model is called (below) |
| 6 | Accept and publish them in Admin. They are not played yet. | owner | free |
| 7 | Set `LA_TAHRIQHA_TYPED_PLAY_ENABLED=true`. From the next challenge on, dishes are typed. | owner | free; one restart |
| 8 | Play one challenge on real phones and a real TV. | owner | free |

Do 4 and 7 when no room is playing: changing a variable restarts the backend.
Never do 7 before 3 and 6: without the pantry a launch is refused
(`LA_TAHRIQHA_PANTRY_UNAVAILABLE`), and without typed dishes the board has
nothing to draw.

### Why generation is free

`backend/test/integration/la-tahriqha-typed.integration-spec.ts` imports the real
pantry, runs two real batches of ten, publishes them and plays three dishes with
a fake provider that counts its calls. The count is zero: the dish is composed
from its record, checked against that record, and never sent to a writer, a judge
or a search.

## What happens to

- **The 23 card dishes.** Nothing is deleted. They stay published, and the typed
  launcher leaves them out. Switching back brings them back at once.
- **A challenge in progress.** Its dishes, their mode and the pantry are stored
  with it when it launches, so it finishes the way it began, in both directions.
  A match in progress uses the new mode from its next «لا تحرقها».

## Going back

Set `LA_TAHRIQHA_TYPED_PLAY_ENABLED=false`. The next challenge draws cards again.
The pantry and the typed dishes can stay: neither shows while the switch is off.

## How many dishes

A challenge uses three, and an account never sees a dish twice until it has seen
them all. With all 47 published, that is 15 challenges with both Scopes picked,
seven or eight with only one of them. Publish at least 30 (ten challenges) before
step 7, and all 47 if the owner has no objection to them. An account that has
typed them all finds the challenge used up, as with any other.

## Conflicts with written rules

- `GAME_NEW_SYSTEM_ROADMAP.md` §16.10 describes only the eight-card game of 30
  seconds. Typing is 60 seconds with no cards. The roadmap needs the owner's
  update when the switch goes on.
- The design spec (2026-12-18) says 45 seconds; the code has 60.
