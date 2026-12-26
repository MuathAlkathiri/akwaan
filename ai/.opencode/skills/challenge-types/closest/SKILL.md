# Mechanic Profile: Closest (مين أقرب)

## Identity & Player Experience
Estimation and numerical deduction. A team that knows the exact figure should win;
a team that reasons well from what it does know should come close. The slider is
the reasoning space — it tells the player what kind of quantity this is and how
big the world of plausible answers is.

## Two valid content directions

Closest supports **both** of these, and neither is a lesser form of the other.

**A — Knowledge-anchored estimation.** The answer is a real quantity a player
may or may not know exactly. A team that knows it wins; a team that reasons from
familiar reference points should land close. *How many goals were scored in a
given World Cup? How tall is a landmark? In what year did a recognizable event
happen — when players can reason toward it (see *Year questions* below)?*

**B — Reasoning-derived estimation.** The prompt supplies what the player needs,
and the answer is reached by visualising, counting, comparing or approximating.
*How many layers after folding a page ten times? How many tiles cover this
floor?*

The distinction that matters is **not** whether the answer is a fact. It is
whether the player has an **anchor**:

> Does a team that does not know the exact answer still have somewhere to stand?

In direction A the anchor is familiarity — a sense of the right order of
magnitude from ordinary life. In direction B the anchor is in the prompt. A
question offering neither is a lottery, and that is the thing this mechanic
cannot carry. "Has a knowable answer" is not the defect; **"has no way in" is.**

### Which direction a World permits

Subject matter is owned by the World and Scope profiles, not by this file. Where
they disagree with anything here, they win.

Most Worlds permit both directions. **`puzzles` permits direction B only** — its
identity rules `PUZZLES_WORLD_NO_TRIVIA` and `PUZZLE_ITSELF_IS_THE_CHALLENGE`
(roadmap §23.11) make recall-dependent solving invalid in every Puzzles Scope,
and a slider does not exempt it. That is a World boundary, not a mechanic one:
the same knowledge-anchored question that is excellent in `football` or
`general-knowledge` is invalid in `puzzles`.

Read the target Scope before authoring. Where a Scope supplies `EXEMPLARS.md`,
those items govern.

### Year questions

Year recall is meta-trivia and rejected by default (`QUESTION-CRAFT.md`, rule 5).
Closest is the narrow exception: a year is allowed as a **direction-A estimate**
in a World that permits direction A, and only when every one of these holds:

1. The event is recognizable and native to the World and Scope.
2. A team that does not know the year can reason toward it from familiar
   reference points (eras, sequences, before/after relations, a career or a
   technology it knows), so a near miss rewards real estimation.
3. Exactly one year is objectively defensible: no disputed date, no ambiguous
   event definition (announced vs released, founded vs first held).
4. The prompt supports reasoning without disclosing the year, and no clue
   narrows it to a give-away.

**Recognizable is not inferable.** Sort every year idea into one of three kinds:

- **Inferable estimate — allowed.** A team that does not know the year can
  build toward it from what ordinary players hold or what the prompt shows,
  for example its place relative to another date they know, a sequence they can
  count, or an era they can place. A near miss reflects better reasoning, and
  the table has something to argue about.
- **Recognizable but memorized — not enough on its own.** A famous date that
  players either simply know or blind-guess. One player answers and the rest
  watch, so it fails *Uncertainty* and *Discussion*. It needs a real reasoning
  path, not just a famous subject.
- **Arbitrary or obscure date trivia — rejected.** Nothing to estimate from;
  a lookup or a lottery.

A cosmetic hint stapled onto a date that remains unguessable does not move it
up a kind. Weigh every year item on the rubric below, Guessability, Uncertainty
and Discussion first, and treat an `exact-midpoint` target (see *Midpoint*) as
a strong warning for years: a team that leaves the slider untouched should not
win. The answer stays an ordinary `numeric-range` value with an authored
`displayFormat: 'calendar-year'`; scoring and payload are unchanged.

## The quality rubric

Apply to every Closest item, in either direction. The first four are what make
the round fun; the rest are what make it fair.

| | Ask | Fails when |
|---|---|---|
| **Uncertainty** | Is the answer genuinely in doubt for most teams? | Everyone knows it, or nobody could place it |
| **Guessability** | Does a team without the answer have an anchor? | No familiarity (A) and nothing supplied (B) |
| **Discussion** | Is there something for a table to argue about? | One player knows and the rest watch |
| **Accessibility** | Would an ordinary player recognise the subject? | Specialist knowledge, niche fandom, obscure record |
| **Defensibility** | Is the number verifiable and unambiguous? | Undefined set, contested measure, "average of major cities" |
| **Stability** | Will it still be right next year? | Career totals, current records, growing counts — unless pinned to a stated date |
| **Calibration** | Is the span domain-first, with the target away from the ends? | Answer-shaped range, target at an endpoint, too few positions |
| **Mechanic fit** | Does the slider add something a multiple choice would not? | Four positions; a yes/no in disguise |
| **Distinctness** | Is this different from existing content and from the exemplars? | A worked example with the numbers changed |

A known exact answer never invalidates an item on its own. Weigh it on the
rubric.

### Examples illustrate quality, never templates

Every worked example in this file and in any Scope's `EXEMPLARS.md` is a
**retired subject**. Its job is to show which property makes an item work. Do not
reuse its subject, its wording, its numbers or its slider, and do not produce it
with one value changed — that is the most common failure in review, and it is
rejected on **Distinctness** every time.

### What separates an anchored fact from a lottery

Both of these are knowledge questions about football. One is strong Closest
content and one is unusable, and the difference is not how factual they are.

**Works** — *total goals scored across a named World Cup tournament.* A team
that does not know reasons its way in: roughly sixty-odd matches, a couple of
goals a match, so somewhere around 150. The anchor is ordinary familiarity with
how football scores. The tournament is finished, so the number is fixed forever.
Every team has something to say, and the team that knows is rewarded.

**Fails** — *goals scored by one player across his career so far.* Nothing
anchors it: a team either carries the figure or picks a number. It is also
unstable, since it changes while he plays. Pinning it — «حتى نهاية موسم ٢٠٢٤» —
fixes the stability half and leaves the anchor problem untouched.

The test is the same in direction B, only the anchor moves into the prompt.

## Payload Contract
`answerPayload.mode: 'closest'` with numeric `correctValue`, plus an explicit
interaction on `mechanicPayload.closestSlider`.

## Interaction Modes — new content MUST choose one

| Mode | Shape |
|---|---|
| `numeric-range` | `{ mode, min, max, step, unit?, displayFormat? }` |
| `between-anchors` | `{ mode, min, max, leftAnchor, rightAnchor, step? }` |
| `colour-hue` | `{ mode, min: 0, max: 360, step?, revealSeconds? }` |
| `voice-mimic` | `{ mode, min: 0, max: 100, step?, clipKind, maxRecordSeconds?, targetTranscript? }` |

**Never author:** `legacy`, an unset mode, or a fabricated default continuum.
`legacy` — a Closest item carrying no `closestSlider` — exists only as backward
compatibility for content written before the slider. The runtime still plays it
by falling back to a bare number input. New content joining that set is how the
catalog quietly refills with items the slider can never reach, so the authoring
guard refuses it (`CLOSEST_SLIDER_MODE_REQUIRED`).

## THE RULE: bounds are domain-first

**The range comes from the question's natural quantitative or historical domain,
never from `correctValue`.**

Author a numeric range in two passes, in this order.

### Pass A — domain first
Decide, without looking at the answer:
- the **domain type** (what kind of quantity this is)
- `min`, `max`, `step`
- optional `unit`
- optional `displayFormat`

Ask only: *what is the plausible span for this kind of question?* A career goal
tally in a top league lives somewhere in the low hundreds whether the answer is
250 or 474. That span is the continuum.

### Pass B — target validation
**Only now** look at `correctValue`, and check two things:
1. the target lies inside `[min, max]`
2. the target is exactly reachable — `(correctValue - min)` is a whole multiple of `step`

If an honestly authored range excludes the target.**do not stretch an endpoint
just far enough to admit it.** That is target-shaping wearing a disguise. Flag:

```
needs-human-authoring
```

## Forbidden authoring patterns

- `target ± N`
- answer-centred ranges of any kind
- moving one endpoint after seeing the answer
- giving every item a bespoke range when a shared domain continuum exists
- a fake universal `0–100`
- deriving `min`/`max` from `acceptedTolerance`
- **altering `correctValue` to fit the slider** — the answer is the fact; the slider is the presentation
- choosing bounds purely to avoid midpoint proximity

## Shared domain continua

Pilot 02 established this as the strongest single protection against target
shaping: a range that has to serve several questions cannot be bent around any
one answer.

1. Identify comparable questions **before** authoring any bounds.
2. Group them by natural domain.
3. Prefer **one shared continuum** wherever the same reasoning space applies.

Groups verified in Pilot 02 (Football) — *examples of grouping, not a global
taxonomy and not approved subject matter for other Worlds*:
World Cup career goals · Premier League club title count · World Cup national
title count · World Cup finals field size · Premier League career goals ·
Premier League single-season goals.

### Domain families
Guidance, not a closed enum. Classify to the family that describes the
*reasoning*, not the subject matter:

title / win counts · career totals · season totals · tournament totals ·
participant counts · historical years · age · duration · distance · capacity ·
ranking positions · population · percentages · scores · prices or amounts where
appropriate · any other defensible numerical domain.

If a question does not sit cleanly in one, flag `needs-domain-review` rather
than forcing it.

## Display semantics

### Ordinary number (default)
Locale numeric formatting, grouping allowed, optional authored `unit`.

### Calendar year
```
displayFormat: 'calendar-year'
```
Localized digits, **no thousands separator**, **no `سنة` unit**.

**Never inferred from magnitude.** A four-digit number is not a year because it
is large: 1930 as a year renders `١٩٣٠`, and 1930 as a goal tally renders
`١٬٩٣٠ هدف`. The distinction is authored or it is wrong.

No other display formats exist. If a recurring semantic cannot be expressed with
what is here, **report it as a product requirement** — do not invent a format.

## between-anchors

Still supported, and still the exception. Use it only when:
- the question genuinely lives on a meaningful semantic continuum
- **both endpoints themselves help define the reasoning space**
- the target's mapping onto that continuum is natural and defensible

Do **not** use it for visual variety, to dress up an ordinary numeric question,
to expose a meaningless normalized `0–100` scale, or where the anchor labels
leak the answer.

## colour-hue — «تذكّر اللون»

The answer is a colour. The shared screen shows the picture in colour for
`revealSeconds` (1–10, default 4), then in grey; each team slides along the
colour wheel to the colour it remembers, and the nearer colour wins.

- `correctValue` is the hue in degrees, `0 ≤ hue < 360`. `min` is `0` and `max`
  is `360`, always: the wheel is the range, and the runtime measures distance
  **around** it, so red at either end of the slider is the same answer.
- The item **must** carry the picture as image media. The prompt names the part
  being asked about: «وش لون القميص؟».
- Only the hue is chosen. Players cannot pick how light or dark a colour is, so
  the target must be a **vivid, saturated** colour. White, black, grey, brown,
  beige and pastel targets are not answerable and must not be authored.
- Exactly **one** region of the picture has the target colour, and nothing else
  in the frame is close to it — two blue things make the question ambiguous.
- No known cartoon or brand characters. Use Akwaan's own characters or drawings
  of everyday things.
- The colour must not be guessable without looking: a banana asked "what
  colour" is knowledge, not memory. Pick objects whose colour is arbitrary — a
  shirt, a car, a cup, a balloon.

Blockers: `CLOSEST_COLOUR_RANGE_INVALID`, `CLOSEST_COLOUR_TARGET_INVALID`,
`CLOSEST_COLOUR_REVEAL_INVALID`, `CLOSEST_COLOUR_IMAGE_REQUIRED`.

## voice-mimic — «تقليد الصوت»

Simultaneous voice mimicry across all Worlds (D-129 — an explicit exception to
the slider-only rule D-050 alongside `colour-hue`). A short reference audio clip
plays on the shared screen, and each team's assigned player (Captain / assigned
turn answerer) records their mimicry at the same time; the closer similarity
score to `100` wins the item.

- **Timing & attempts:** **40 seconds** a team (`CLOSEST_VOICE_MIMIC_TIMER_SECONDS`),
  up to **2 takes** (`CLOSEST_VOICE_MIMIC_MAX_ATTEMPTS`) per team. Each take is
  capped at `maxRecordSeconds` (whole seconds `3..10`, default `8`).
- **Per-challenge cap:** **at most 1 `voice-mimic` item out of the 3 items** in
  a `closest` challenge (`CLOSEST_VOICE_MIMIC_MAX_PER_CHALLENGE = 1`), enforced
  during Match content selection (`maxMatchingItems`).
- **Fixed range & target:** `min: 0`, `max: 100`, `correctValue: 100` (and
  `step: 1` at runtime).
- **`clipKind` scoring weights:**
  - `'speech'`: **60%** tone/delivery + **40%** words/transcript accuracy
    (optional `targetTranscript` may be authored for speech grading).
  - `'sound-effect'`: **100%** tone, energy, and rhythm similarity.
- **Reference audio required:** `media.type` must be `'audio'` with at least one
  asset carrying a non-empty `url`.
- **Listening before recording:** the room hears the reference clip first.
  The server opens recording `ceil(clipSeconds) + 1` seconds after the item
  starts (8 s assumed when `clipSeconds` is absent), then the 40 s window runs.
  `clipSeconds` is measured automatically when the clip is uploaded in Admin.
- **One team at a time:** teams record in turn so two voices never overlap in
  the room (first team alternates by item index). When the first team's take
  is scored, it skips, or its time runs out, the clip plays again and the
  second team gets its own listening window plus 40 s. Equal voice scores are
  a tie (arrival order is not a tie-break when teams take turns).
- **Clock stops on send:** the moment a take reaches the server its team's
  clock stops while it is judged (bounded by a 60 s safety hold). If the judge
  cannot score it, the team gets its remaining time back and can resend.
- **Ephemeral recordings & scoring pipeline:** player voice recordings are
  ephemeral (never persisted to long-term storage). The phone sends the take
  as 16 kHz WAV; the server measures its real voice first and scores silence,
  noise or under 0.5 s of voice 0 without a model. Otherwise an audio model
  (OpenRouter `google/gemini-3.8-flash`, then fallbacks; `GEMINI_API_KEY`
  direct last) transcribes the take on its own and separately rates voice,
  delivery and rhythm against the reference. The score is computed in code;
  wrong words cap a speech take at 30. When no model answers, nothing is
  scored and the player is asked to send again — a take is never scored
  without being heard.

Blockers: `CLOSEST_VOICE_RANGE_INVALID`, `CLOSEST_VOICE_TARGET_INVALID`,
`CLOSEST_VOICE_CLIP_SECONDS_INVALID`,
`CLOSEST_VOICE_CLIP_KIND_INVALID`, `CLOSEST_VOICE_RECORD_SECONDS_INVALID`,
`CLOSEST_VOICE_AUDIO_REQUIRED`.

## Midpoint — a QA signal, never a rejection

Classify every authored item **after** the continuum exists:
`exact-midpoint` · `near-midpoint` · `clear`.

Pilot 01 failed because six of seventeen ranges seeded the thumb exactly on the
answer, so a team that touched nothing and pressed Confirm won outright. That is
what this signal is for.

It is a **signal only**. A shared, independently defensible continuum may put one
answer at its midpoint honestly, and neither the backend nor authoring may reject
an item for that alone.

## Anti-Patterns
- **A question with no way in.** Not "the answer is a fact" — that is fine and
  often excellent. The defect is an answer no team can place: an obscure record,
  a specialist statistic, a quantity with no familiar reference point and nothing
  supplied in the prompt. See the **Guessability** and **Accessibility** rows.
- **An answer that moves.** A career total, a current record, a count that grows
  with each new discovery decays after authoring and can no longer be graded.
  Pin it to a stated date — «حتى نهاية موسم ٢٠٢٤» — or choose another quantity.
  The quantity is not the problem; the open-ended "so far" is.
- **An undefined set.** "The average population of major cities" has no answer
  until *major* and *which cities* are stated.
- **A worked example with the numbers changed.** See Distinctness.
- A range so broad the slider is noise, or so narrow it is a coin flip.
- A step too fine to hit on a phone.

## QA Gates
- `CLOSEST_SLIDER_MODE_REQUIRED`
- `CLOSEST_SLIDER_DISPLAY_FORMAT_INVALID`
- `CLOSEST_SLIDER_YEAR_UNIT_FORBIDDEN`
- `CLOSEST_TARGET_UNREACHABLE`
- `CLOSEST_DOMAIN_UNJUSTIFIED`

## Batch 01 & 02 Workflow Learnings — Canonicalization

The following rules govern the integrity of Closest slider domains:

- **Shared unit != shared domain**: Do not blindly group items just because they share a unit. A player's career goals and a team's season goals both use `هدف`, but they are entirely different domains with vastly different ceilings.
- **Deliberate headroom must be explicit**: If you intend to leave room above the highest known answer (e.g. 60 trophies for a manager when the highest is 49), you must state it explicitly.
- **Underlying ceiling/tier requires independent evidence**: A domain's maximum must be backed by an external reality (e.g., "The UCL has been contested ~70 times"), not the answer itself.
- **That evidence may not be the item's own correctValue**: A rationale may never derive its ceiling from the item's own target.
- **Editorial endpoints must be labelled honestly**: If a range is purely editorial and subjective, it must be acknowledged as such.
- **Truthful-but-weak Slider questions become Content Holds**: Do not invent dishonest wider ranges for items that naturally have tiny, unplayable domains. They must be moved to `holdForContentReview` instead.
- **Held content must be excluded from application**: Held items are preserved untouched and excluded from local migration and runtime gameplay until revised.
