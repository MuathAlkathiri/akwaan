# Opening a World

How a World is stood up, what it inherits, and the one decision that sets its
cost. Written from what opening football, anime and puzzles actually cost, not
from a plan.

---

## 0. What you inherit

A new World rebuilds none of this. It is the engine, not the content:

- The pipeline: generate → screen → fact-verify → quality judge → media plan →
  human review → ContentItem draft.
- The deterministic screen, which is written per *mechanic*, not per World. A
  new World gets every rule already in it.
- The mechanics themselves, their payload shapes and their answer modes.
- The planner: slot allocation, diversity caps, family capacity, the family
  picker, the coverage-gaps panel, the budget and the cost estimate.
- The media library: discovery from licensed providers, suggestion, adoption
  with the licence recorded, and the `data:` inlining that rasterising needs.
- The composed kit: the Akwaan card (navy outline, hard shadow), the pitch, the
  table, the country flags on disk.
- The catalogue↔composer tests in §4, which fail the build rather than a paid
  batch.

What a World decides for itself is **its Scope list and each Scope's family
catalogue**. That is all. Everything above is already paid for.

---

## 1. The decision that sets the cost

Every family is authored or composed, and the mix decides how long the World
takes to open.

| | Authored | Composed |
|---|---|---|
| Who writes the item | the model | the engine, from a record we own |
| Needs data from us | no | **yes, verified** |
| Marginal cost | a model call | zero |
| Factual risk | screened, judged, reviewed | correct by construction |
| Ready | same day | after the data lands |

Measured, 2026-12:

- **anime** — 182 families across 7 Scopes, **0 composed**. Opened in one
  catalogue-writing pass.
- **puzzles** — 150 families, 41 composed. The composed ones invent their own
  item from a seed, so they needed no sourcing.
- **football** — 292 families, **98 composed** — lineups, finals, groups,
  ranked tables, faces. Weeks, and nearly all of it sourcing and verifying.

Composed is not better. It is *cheaper per question and dearer per family*.
Choose it where the facts are finite, ownable and worth owning — a World's
canon, a competition's record. Choose authored everywhere else.

A family that needs a picture is a third case: authored, but blocked on media
and on a rights decision that no amount of engineering shortens. Do not let it
sit in the critical path of opening the World.

---

## 2. The order

1. **Confirm the World and its Scopes exist** — in
   `ai/.opencode/authoring-manifest.json` and as folders under
   `ai/.opencode/skills/worlds/<world>/scopes/<scope>/` with `SCOPE.md` and
   `KNOWLEDGE.md`. A Scope with no profile offers nothing, silently.
2. **Write the family catalogue per Scope.** Authored families first. Twenty to
   thirty per Scope is the shape anime and football both settled on.
3. **Declare `mechanicFit` honestly**, and read §4.2 before claiming a mechanic.
4. **Generate a small batch per Scope and review it.** Five is enough to find a
   wrong catalogue. The batch is the test of the writing.
5. **Then** consider composed families, and only where the data is ownable.
6. **Media last**, and never as a precondition for opening.

A World is open when its catalogue is written, not when its data is complete.

---

## 3. Writing the catalogue

Each family declares a `familyKey`, a `name` the planner shows, a
`description`, the `mechanicFit` per mechanic, `answerModes`, optional
`variants`, and an optional `capacity`.

Execution metadata is independent of the family's cognitive `modality`:
`evidenceType` (`none`, `image`, `audio`) says what the player must receive,
and a variant may override it. A family or variant may set `closestSliderMode`
(`numeric-range`, `numeric-references` or `between-anchors`) and may be `paused` or `pausedFor` a
mechanic without pausing its siblings. The allocator ignores paused variants
and skips audio variants outside Marhala until those mechanics can author an
exact upload intent.
For old catalogues, `modality: image` retains its existing image requirement.
For an image family whose authentic asset must come from a reviewer, declare
`imageAcquisition: upload` on the family or variant. The media plan then asks
for one required upload and discovery does not search for a substitute photo.
Absent means the established photograph retrieval route. An upload-only
candidate remains blocked until its actual image and media review are present;
this field does not supply an asset or clear its rights.
Declare an evidence type only when the finished item can satisfy its media
contract; a playable runtime presentation alone does not make the authoring
pipeline capable of acquiring that evidence.
The review pipeline accepts a verified MP3 upload into an audio slot, with the
same rights and human review gate as images. Marhala can now author an exact
audio clip intent (identity, audible cue and game context) and show it at the
upload control. Other mechanics remain gated until they have the same authoring
contract. Video Games audio families stay paused until their original clips
and rights can be reviewed; a description alone supplies no sound.

For numeric comparisons between two named factual examples, set
`closestSliderMode: numeric-references` on the family or variant. This authors
a numeric-range slider whose endpoints show the reference names and measured
values. The two anchors and the target must use the same measurement context
(including edition or patch where relevant) and have reviewable factual
claims. The older `between-anchors` mode remains a numberless position line
for fixed orders such as dates. Keep a comparison family paused until its
reference data and question quality are reviewed; a renderable slider alone
does not validate the facts.

For a fixed multi-source picture, set `imagePartCount` (2–9) on the family or
variant together with `imageAcquisition: upload`. The generator names that many
authentic source pictures in display order and gives one assembly instruction.
The reviewer checks the sources, assembles and uploads one final image, and
reviews its visual truth and rights. The candidate screen blocks a missing
part or instruction. This is an authoring and review contract, not automatic
source acquisition or a claim that the composite has already been made. A
variable-source or specialized mask remains paused until it has a specific
composition contract and approved originals.

- **`name` and a variant's `prompt` are contracts.** A variant that fixes a
  prompt means the item must ask exactly that. Change it in one place only and
  every card is auto-rejected.
- **`capacity`** caps how many approved items the family can carry. Set it to
  what the data can actually carry; absent, it is derived from the variant
  count, which over-promises for a family drawn from a small pool.
- **`variants` are templates the composer must have.** Declaring six when the
  engine draws one makes the planner rotate templates that do not exist and
  label slots with them.

---

## 4. The four traps, and what now catches them

Every one of these was found by a failed batch before it was found by a test.
They are the same mistake on four axes: **the catalogue promising what the
composer cannot do.**

**4.1 A family offered must be one the engine can draw.** A composed family
whose Scope has no record declines on every seed, and the planner keeps drawing
it. Caught by `composed-families-can-draw.spec.ts`.

**4.2 A family offered to a mechanic must answer in a mode that mechanic
resolves.** «اقرأ خصمك» resolves `ryo`, `multiple_choice` and `closest`. A
family that answers in `match` is read as a الكومبو item, asked for a stage
number no composer writes, and rejected every time. Caught by the same spec —
by composing the item and reading its mode, not by trusting a judgement about
it.

**4.3 A fixed prompt must equal what the composer writes.** Caught by
`composed-family-catalog-parity.spec.ts`, which also holds declared variants to
the templates the engine has.

**4.4 A composed slot's model output must not be parsed strictly.** The model
is asked for every slot so the reply lines up with the plan, but what it writes
for a slot the engine draws is discarded — holding it to its mechanic's
contract throws away the rest of a paid batch.

If a family cannot be delivered yet, **pause it, do not delete it**:
`status: "paused"` with a `pausedReason`, or `pausedFor: ["<mechanic>"]` for a
single mechanic. Both are reversed by deleting one line, and the reason is what
a future session reads instead of rediscovering.

---

## 5. Data tasks

The pattern that works, and the only one that scales to another agent:

1. A brief naming the file, the contract, and what is forbidden.
2. **An invariant test as the acceptance criterion.** Not prose: a test the
   worker runs until it is green. "No `(team, round)` pair in a single edition"
   is checkable; "make sure the data is good" is not.
3. A report naming what was skipped and why.

Two rules that cost us when they were implicit:

- **A display name is a key.** The Arabic name a card draws is what its picture
  is found by. Two spellings are two subjects. Copy an existing spelling
  letter for letter.
- **Nothing is written from memory.** A record carries the source that was
  opened. A family whose data cannot be sourced is paused, not filled.

---

## 6. What never gets faster

- **Licensed media.** Every image family waits on a rights decision.
- **Verification.** Picture search returns the wrong subject often enough that
  a name alone cannot be trusted: «Piazza» returns Italian town squares,
  «Félix» a Portuguese forward and a photographer who died in 1910. Something
  with eyes must choose. Make that cheap — propose and approve in bulk — rather
  than trying to remove it.
