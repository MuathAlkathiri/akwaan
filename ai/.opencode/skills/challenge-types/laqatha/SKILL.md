---
name: challenge-type-laqatha
description: Signature Movies World mechanic «القطها» — five clues, each a scene of one film, shown hardest first; the first team to name the film takes the clue's points.
---

# ChallengeType: القطها (laqatha)

Exclusive Signature of «عالم الأفلام» (roadmap §16.5). The name is **القطها**, never
«لقطها» or «لقّطها». The authority is the code:
- shape: `validateLaqathaPayload` in
  `backend/src/modules/world-content/domain/content-item-compatibility.policy.ts`;
- times and points: `LAQATHA_*` in
  `backend/src/modules/world-content/domain/world-content.constants.ts`;
- films, accepted answers and clue rules:
  `backend/src/modules/content-engine/domain/laqatha-films.ts`;
- what the model and the two checks are asked:
  `backend/src/modules/content-engine/domain/laqatha-writing.ts`.

> **Engine status (2027-01-02):** the Content Engine generates this mechanic in the
> four Movies Scopes. It draws a film from the Scope's checked list
> (`content-sources/movies/<scope>/films.json`); a model only words five of its
> listed scenes. Two cheap checks read the clues before a person does.

## Experience Goal
A film everybody knows comes back scene by scene, and the room shouts it. The
tension is claiming early for more points or waiting for a surer clue.

## Interaction Pattern
Three films a play, the same film for both teams at once. Five clues in order,
worth 5, 4, 3, 2, 1. Any player presses «جاوب», which stops the clues while that
team types or says the title. A wrong answer locks the team out of that film.

## The question (owner, 2027-01-02)
- One well-known film. Each clue is a scene or a thing that happens **in** it, in 8
  words or fewer of simple Saudi Arabic.
- Film and character names in English letters: Andy, Joker, Gotham.
- Hard to easy. Clue 1 is true and specific and starts an argument, never vague.
  Most people have the film at clue 3 or 4. Clue 5 nearly gives it away, and after
  it only one film is possible.
- Never in a clue: the title or a word that gives it away, in any language; the
  series or the number of the part; an actor or director; a year, an award, box
  office; how the film ends. A character whose name is the title is never named.
- Every clue has a source. Text only: no picture, no sound.
- Nothing that mentions Israel, in any language.

Approved examples, and the measure for any other:

| | Toy Story | The Dark Knight |
|---|---|---|
| 5 | عيد ميلاد يخوّفهم كلهم | سرقة بنك، وكل لص يقتل الثاني |
| 4 | جنود صغار يتجسسون على الهدايا | قلم رصاص يختفي |
| 3 | جارهم ولد يخرّب كل شي عنده | سفينتين، وكل وحدة معها زر تفجير الثانية |
| 2 | واحد فيهم مقتنع إنه رائد فضاء | مدعي عام يحترق نص وجهه |
| 1 | ألعاب تتحرك إذا طلع Andy من الغرفة | Joker يلخبط مدينة Gotham |

## Input and Resolution
`match`: a typed or spoken title, compared exactly after the usual folding (case,
punctuation, hamza, ة/ه, ى/ي, a leading «the» or «ال»). There is no fuzzy match, so
`acceptedAnswers` must hold what people really write:
- the English title first (it is what the TV shows), the Arabic title, the English
  said in Arabic letters in its common spellings, and the short forms people use;
- for a part of a series: its own name («Infinity War»), and the series with its
  number, as a digit, a word and «الجزء الثالث». The engine adds those itself;
- **never the series alone.** «Harry Potter» is right for none of the eight films,
  and «Toy Story» only for the first, whose title it is.

## Payload
```json
{
  "prompt": { "ar": "خمّن الفيلم من الأدلة الخمسة" },
  "answerPayload": { "mode": "match", "acceptedAnswers": ["Toy Story", "حكاية لعبة", "توي ستوري"] },
  "mechanicPayload": {
    "variant": "laqatha",
    "clues": [
      { "order": 1, "value": 5, "text": { "ar": "عيد ميلاد يخوّفهم كلهم" } },
      { "order": 2, "value": 4, "text": { "ar": "جنود صغار يتجسسون على الهدايا" } },
      { "order": 3, "value": 3, "text": { "ar": "جارهم ولد يخرّب كل شي عنده" } },
      { "order": 4, "value": 2, "text": { "ar": "واحد فيهم مقتنع إنه رائد فضاء" } },
      { "order": 5, "value": 1, "text": { "ar": "ألعاب تتحرك إذا طلع Andy من الغرفة" } }
    ]
  }
}
```

## Repeats
A film is asked once, in its own Scope, and never where the Scope's Bomb already
asks its name: both are drawn into one match.

## Adding a film
Add it to its Scope's `films.json` and to the Scope's `akwaan-films` list. It needs
8 to 10 scenes, at least one of every level from 1 (hardest) to 5, each with its page
and that page's own words. Choose the moments people talk about, not trivia. A scene
from the ending is a spoiler. `laqatha-films-lists.spec.ts` checks the file.

## Reject When
- a clue could describe almost any film, or needs the film to be understood;
- an early clue gives more away than a later one;
- two clues say the same moment;
- all five also fit another film, or another part of the series;
- it is trivia about the film instead of something seen in it.
