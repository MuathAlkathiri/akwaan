# Per-question reveal — design

Status: 🚧 IN PROGRESS — implemented locally, not device-tested (owner approved 2026-12-04, including 6c Top 5 and 6d ركّبها as written). Builder's confirmation for 6b (2026-12-05): Bomb questions can come back (`questionIndex` wraps as `(index + 1) % list.length`), so a skip and a timeout never show the answer, and a correct answer shows it because the team just said it aloud. ركّبها was cancelled by the owner on 2026-12-05 and switched off, so it has no reveal.
Date: 2026-12-04. Source: the owner's real playtest with friends.

## Why

In the playtest the room hit two problems after each question:

1. **Clarity.** The room didn't know whether the answer was right, or what the right answer was.
2. **Excitement.** Nothing happened. The moment passed flat, with no sound and no movement.

The owner's rule: **every question ends in a reveal, right or wrong, with sound and animation.**

## Goals

- Every question ends in the same reveal moment, whatever the challenge. It shows:
  - a big **صح ✓ / غلط ✗** (or **ما أحد جاوب** when no team answered),
  - **the correct answer, always**,
  - which team answered and the points it got.
- The moment has weight:
  - right: a celebration animation and a rising "correct" sound,
  - wrong: a shake and a falling "wrong" sound.
- The big screen plays the sound by default.
- Phones show the same verdict, with a short vibration and no sound.
- One component and one sound/animation hook. A challenge only supplies the data. Changing the look later means editing one place.

## Non-goals

- No new server phase and no change to scoring, deadlines or turn order. That was approach C, which was rejected.
- No change to the end-of-challenge recaps. They stay as they are.

## Anti-goals (a failure even if it "works")

- **Leaking an answer that is still in play.** No reveal may show an answer a team can still use, for example a bomb question that could come back, or a Top 5 card before the ownership reveal.
- **Breaking the bomb's continuous clock**, or making ركّبها's two teams wait on each other.
- **Five phones chiming at once**, or a reveal replaying with sound after a reconnect or a refresh.
- **Ten different reveal looks again**, one per challenge.

## Approaches considered

- **A: one shared reveal moment, fed by each challenge.** ✅ Chosen by the owner, 2026-12-04. It gives one look and one sound, and new challenges get it for free. The cost: every challenge needs a small adapter, and two challenges need a small server addition.
- **B: polish each challenge's own reveal in place.** Rejected. It is faster at first, but it rebuilds the inconsistency that caused the problem and leaves about 14 places to maintain.
- **C: a generic server "reveal" phase with a fixed duration.** Rejected. It syncs every device best, but it is the biggest change, touches every backend plugin, and changes how the game is paced.

## How it works today (recon)

- **The reveal beat already exists.** `match/resolution-pacing.ts` sets a 3000 ms per-item beat; `bomb` and `rakkibha` are set to 0 by an older product decision.
- **The beat is clock-based.** `match/use-resolution-reveal.ts` decides from the server's `resolvedAt` against the session clock, so it survives a reconnect honestly. Only Combo uses it.
- **The sounds are synthesized on the stage only.** `match/components/countdown-sound.ts` builds tones on the shared screen only, opt-in through the «تشغيل أصوات المؤقت» switch (localStorage `on`).
- **The right/wrong sound already exists.** `answer-cue.ts` (`useAnswerCue`) plays it; only RYO uses it.
- **Most challenges already publish what was resolved** once an item is done:

| Challenge | Server field after an item | Verdict | Correct answer | Points / team |
|---|---|---|---|---|
| Combo | `lastQuestionRevealJson` | ✅ `correct` | ✅ `correctAnswer` | ✅ `earned`, `teamId` |
| المرحلة | `lastTurnJson` | ✅ `correct` | ✅ `correctAnswer` | movement (not points) |
| One Clue | `revealedResultJson` | ✅ `statuses` per team | ✅ `correctAnswer` | ✅ `points` |
| Closest | `revealedResultJson` | derived (closest team wins) | ✅ `correctValue` | distances per team |
| First Note | `revealJson` | `winnerTeamId` / null | ✅ `title` (song) | ✅ `points`, `stolen` |
| لقطها | `revealJson` | `winnerTeamId` / null | ✅ `answers` / `title` | ✅ `points`, `solvedAtClue` |
| اكشفني | `revealJson` | `winnerTeamId`, `attempts[].correct` | ✅ `identity` | ✅ `points`, `value` |
| Odd Piece | `revealJson` + `resultsJson` | `winnerTeamId` | ✅ intruder part / vehicle labels | — |
| لا تحرقها | `revealJson` (dish result) | per-team grade | ✅ `correctIngredientIds` | ✅ per-team grade |
| RYO | `resultsJson` | ✅ | ✅ `correctAnswerText` | ✅ |
| **Moving XO** | **nothing** (`correctOptionId` / `acceptedAnswers` are never projected) | only implied by the phase | ❌ | — |
| **Bomb** | only the private `outcomeHistoryJson`, public at the end | the submitting phone only (`bomb-answer-incorrect`) | ❌ during play | — |
| Top 5 | ownership is revealed only at the end (`revealOrder`) | — | — | — |
| ركّبها | `correct` per team at the terminal recap | ❌ during play | ❌ during play | — |

## The design

### 1. One shape: `RevealMoment`

This is a frontend type. Every challenge maps its own state onto it with a small pure adapter, kept in its `match/<challenge>.presentation.ts`.

```ts
type RevealMoment = {
  key: string;              // unique per item: `${modeKey}:${itemIndex}:${resolvedAt}`
  resolvedAt: string;       // the server's instant: drives the beat and the sound
  verdict: "correct" | "wrong" | "nobody";
  correctAnswer: string;    // always shown; media (image/colour) optional below
  correctMedia?: { kind: "image" | "colour"; value: string };
  teamId?: string | null;   // who answered / won the item
  submittedAnswer?: string | null;  // what the team said, when known
  points?: number;          // what it earned, when the challenge has points
  detail?: string;          // one short challenge-specific line, e.g. «سُرقت!», «من الدليل ٢»
};
```

- **The verdict is from the room's point of view.** `correct` means some team got it right, `wrong` means the acting team answered and missed, and `nobody` means time ran out with no correct answer.
- **Two teams answering at once.** For One Clue and Closest, the adapter picks the item's winner for the headline and puts the other team's result in `detail`.

### 2. One component: `<QuestionReveal moment={…} />`

- **Where it renders.** It sits in the shared match shell (stage) and in the mobile gameplay shell (phone), so challenges don't place it themselves.
- **When it shows.** It shows while `useResolutionReveal({resolvedAt, modeKey})` is true. That is the existing 3 s beat, clock-based, so a reconnect sees the rest of the beat or none of it.
- **What it looks like.** An overlay card over the challenge, in the brand navy/gold:
  - the big verdict word and icon,
  - «الإجابة الصحيحة: …» in the largest type after the verdict,
  - the team name with its points.
- **Animation.**
  - Right: the card pops in, then a burst of confetti/sparks.
  - Wrong: the card shakes horizontally with a red flash on the edge.
  - Nobody: a neutral fade.
  - All motion is CSS-only. It respects `prefers-reduced-motion`, which falls back to a fade.
- **Stage and phone.** The stage gets the large version. A phone gets a compact version at the top of its screen, covering the controls area, which are locked during the beat anyway because the item is resolved.

### 3. One cue hook: `useRevealCue(moment)`

- **It replaces `useAnswerCue`.** RYO moves onto it too.
- **It fires once per `moment.key`,** and only if the moment is fresh (resolved less than about 1.5 s ago by the session clock). A reconnect or refresh in the middle of a reveal shows the card silently.
- **Stage.** Plays `answer-correct` / `answer-wrong` through the same synthesized engine. A `nobody` verdict plays a soft neutral tone. The existing tones get a slightly fuller "celebration" variant for `correct`.
- **Phone.** `navigator.vibrate` gives one short pulse for correct and two for wrong. Where vibration is unsupported (iOS Safari), nothing happens, and no sound plays.

### 4. Sound is on by default on the stage

- **What changes.** The «تشغيل أصوات المؤقت» switch becomes «الأصوات» and defaults to **on**. The stored key keeps working: an explicit `off` stays off.
- **The autoplay rule.** Browsers only allow audio after a user gesture. The stage already receives one (the host starting the match), and that gesture unlocks the existing audio context. If audio is still locked, a small «🔈 اضغط لتشغيل الأصوات» chip appears on the stage. The builder must verify this on iOS Safari and on desktop Chrome.

### 5. Per-challenge wiring

| Challenge | Adapter source | Notes |
|---|---|---|
| Combo | `lastQuestionRevealJson` | Swap its own reveal block for the shared one. |
| المرحلة | `lastTurnJson` | `detail` = the movement («تقدّم ٣ خانات»). |
| One Clue | `revealedResultJson` | |
| Closest | `revealedResultJson` | `correctAnswer` = the value. A colour question shows a colour swatch (`correctMedia`). |
| First Note | `revealJson` | `detail` = «سُرقت!» when `stolen`. |
| لقطها | `revealJson` | `detail` = «من الدليل N». |
| اكشفني | `revealJson` | |
| Odd Piece | `revealJson` | The answer is the intruder part's label; the original image stays as it is shown now. |
| لا تحرقها | `revealJson` | The answer is the five correct ingredients; the verdict is per team, and the headline is the better team. |
| RYO | `resultsJson` (latest) | Move its existing reveal and cue onto the shared component and hook. |
| **Moving XO** | **new server field** | See 6a. |
| **Bomb** | **new server field** | A flash, not a pause. See 6b. |
| **Top 5** | — | See 6c. |
| **ركّبها** | — | See 6d. |

### 6. The four exceptions

**a. Moving XO: a small server addition.** After an answer resolves, the runtime projects `lastAnswerRevealJson`:

```
{ teamId, submittedAnswer, correct, correctAnswer, resolvedAt }
```

- `correctAnswer` is the correct option's label, or `acceptedAnswers[0]`.
- It is safe to show: once a question is answered, it is spent.
- **The builder must confirm a question can never be served again in the same match.** If it can, we stop and come back to the owner.
- `correctOptionId` itself stays unprojected while the question is open, as today.

**b. Bomb: a flash, not a pause.**

- **Why not a pause.** The older decision (a single continuous team clock) stands: `MECHANIC_REVEAL_MS.bomb` stays 0, the clock never stops, and the next question shows at once.
- **The server addition.** The runtime projects the latest outcome publicly as `lastOutcomeJson`:

  ```
  { itemIndex, teamId, outcome, correctAnswer, resolvedAt }
  ```

  It covers `correct` and `timeout` outcomes. For `skipped`, the answer is shown **only if a skipped question can never return to either team**, and the builder confirms that in the plugin. If a skip can return, a skip shows «تخطّي» without the answer.
- **What the room sees.** A 1.2 s banner flash (✓ + the answer, or ⏱ + the answer) over the top of the bomb screen, with the cue, while the new question is already live underneath.
- **Wrong attempts.** These keep today's phone-only «غلط! جرّب إجابة ثانية.» and gain the wrong cue on the stage. There is no answer to reveal there, because the question is still live.

**c. Top 5: the existing end reveal gets the treatment, not a per-card reveal.**
- A card's truth (real entry or trap) is the whole suspense of keep-or-give. Revealing it per card would break the game.
- Each card's ownership reveal at the end gets the shared verdict animation and cue, one card at a time along `revealOrder`.
- My call. The owner should confirm it (see "Open for the owner").

**d. ركّبها: a per-team flash, no pause.**
- It is a race, and the two teams meet the puzzles in different orders, so the room cannot see one team's answer while the other team may still face that puzzle.
- When a team locks a puzzle, its own phones get the verdict flash, with no answer shown. The stage gets a cue and «فريق X ✓» with no answer.
- The answers appear in the terminal recap, as now.
- The server needs a per-team `lastResultJson { teamId, puzzleIndex, correct, resolvedAt }` in each team's own projection.
- My call, for the same reason as 6c.

### 6e. A constraint on every challenge: the beat must not cost the next question its time

- **The risk.** If a challenge's server opens the next item, and starts its deadline, the moment the last one resolves, then a 3 s overlay eats 3 s of the next question.
- **What the builder checks.** For each challenge, whether the next deadline already starts after the reveal beat. Combo does this today through `useResolutionReveal`.
- **If it doesn't.** That challenge needs its next deadline offset by `resolutionRevealMs`, set on the server through the same pacing seam. It is a timing fix and changes no rule.
- **If a challenge would need more than that,** stop and come back to the owner.

### 7. Teammates (WatchOnly)

The reveal sits outside the `WatchOnly` lock. A watching teammate sees and feels the same reveal as the captain.

## Testing

- **Unit:** every adapter is tested with a resolved state built from the real backend shape. That means right, wrong and nobody, plus the team-race variants.
- **Component:**
  - the overlay shows for the beat and hides after it,
  - a mount far into the beat shows silently,
  - a mount after the beat shows nothing,
  - `prefers-reduced-motion` gives the fade.
- **Hook:**
  - fires once per key,
  - silent on a stale moment,
  - stage plays sound and phone vibrates,
  - an explicit stored `off` stays off.
- **Backend:**
  - Moving XO projects `lastAnswerRevealJson` only after resolution and never while the question is open.
  - Bomb's `lastOutcomeJson` follows the skip rule.
  - ركّبها's per-team result reaches only that team.
- **Guard test (like `question-media-url.test.ts`):** every challenge in the match router either has a reveal adapter or is on an explicit, commented exception list.
- **Real devices before release:** an iPhone (Safari, vibration absent, audio unlock) and an Android phone with a laptop stage, using a real 2-team session.

## Left to the builder

- The exact animation curves, the confetti implementation (CSS or a tiny canvas, with no new heavy dependency) and the final sound tones, within the brand look.
- The placement of the compact reveal on each phone layout.
- The order of rollout. Suggested:
  1. the shared component and hook, with RYO and Combo moved onto them,
  2. the adapters that need no server change,
  3. Moving XO,
  4. Bomb,
  5. ركّبها and Top 5.

## Open for the owner

1. **Top 5:** keep the per-card truth for the end ownership reveal (as in 6c)?
2. **ركّبها:** per-team flash with no answer shown during the race (as in 6d)?
3. **The roadmap:** sounds on by default, and bomb/ركّبها gaining a flash, change recorded product decisions. Should the roadmap (§ resolution pacing) be updated once this is approved?
