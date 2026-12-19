# World Cup — sourced data

170 questions, researched on 2026-12-19: 129 for اقرأ خصمك and 41 for مين أقرب. Each row is the `bank` of its family in `KNOWLEDGE.md`, word for word, so the engine copies it and writes nothing.

| File | Family | Challenge | Rows | Templates |
|---|---|---|---|---|
| `cup-moments.json` | لحظات المونديال | اقرأ خصمك | 72 | `who-was-it` 43, `what-happened` 18, `against-whom` 11 |
| `cup-arab.json` | العرب في المونديال | اقرأ خصمك | 20 | `arab-who` 12, `arab-what` 8 |
| `cup-symbols.json` | تمائم وأغاني | اقرأ خصمك | 18 | `mascot` 11, `ball-and-song` 7 |
| `cup-2026.json` | مونديال 2026 | اقرأ خصمك | 19 | `wc26-who` 7, `wc26-what` 7, `wc26-against` 5 |
| `cup-numbers.json` | أرقام المونديال | مين أقرب | 41 | `shirt` 16, `minute` 8, `count` 10, `age` 7 |

## How a row is proved

- **Two independent sites**, each with its own sentence saved in `sources`. Copies, editions of one outlet and sites resting on one text count as one.
- **Wikipedia is one of the two at most.** It is never the only source.
- **Table lines** (squads, line-ups) are the cells of one row joined by « | ».
- **Wrong options.** `basis: evidence` carries a page that places the option elsewhere. Otherwise both sources name the right answer and neither names that option. The short notes shown to players were read by a reviewer, not sourced one by one.
- `difficulty` is a judgement.

## Notes

- **2026 rows are from a finished tournament.** Nothing in them can change; every prompt names 2026.
- **Records are pinned.** Salenko's five goals and Messi's matches say «until the end of» a named edition (D-005).
- **FOX Sports is wrong once.** It calls Lamine Yamal Spain's youngest World Cup scorer, but Gavi scored younger in 2022. The question asks only who the opponent was.
- **Shirt numbers.** Planet World Cup's squad list and the Wikipedia squads page. Both print the birth date, so the age of Maradona rests on the same kind of row and the date of the final.
- **Two broken letters were repaired** in Planet World Cup's lines (Götze, Müller): the page serves «ö» and «ü» in a broken encoding.
- **Overlap with families that generate today** (no `bank` was added to them): `goal-minute` and `age-at-moment` can ask a minute or an age that is in `cup-numbers`; `iconic-moment` shows pictures of some moments in `cup-moments`; `knockout-opponent` can ask for an opponent in `cup-moments` or `cup-2026`.

## Withheld

- **Goycochea urinating on the pitch before shoot-outs** (`cup-moments`): One retold story, and not one for a family game.
- **North Korea 1966: who scored against Italy** (`cup-moments`): Sources spell the scorer two ways (Pak Doo-ik, Pak Sung-jin).
- **Suárez 2014 bite: length of the ban** (`cup-moments`): Sources word it as nine matches, four months, or both.
- **A date for Baggio's refused penalty at Juventus** (`cup-moments`): Sources date it differently; the legends question gives no date.
- **The Rolls-Royce given to Saeed Al-Owairan** (`cup-arab`): Sources differ on who gave it.
- **The Rolls-Royce promised to Khalid Ismail (UAE 1990)** (`cup-arab`): Reports say he got one; The National says it never arrived.
- **Fahad Al-Muwallad's missed penalty against Egypt (2018)** (`cup-arab`): Same match and same save as the Essam El-Hadary question.
- **Mohamed Al-Deayea's total caps** (`cup-arab`): The totals differ by source.
- **Juanito (1970), Tip and Tap (1974), Gauchito (1978)** (`cup-symbols`): No guessable shape to ask about (judgement).
- **The Ato, Kaz and Nik creatures (2002)** (`cup-symbols`): No fair option set was found (judgement).
- **The 2022 mascot La'eeb** (`cup-symbols`): Its shape has no plain one-word name, so fair options were not found (judgement).
- **Yamal as Spain's youngest World Cup scorer** (`cup-2026`): FOX Sports says so, but Gavi scored younger in 2022. The question asks only for the opponent of his first goal.
- **Most saves in one match (Eloy Room)** (`cup-2026`): 15 or 16, by source.
- **Tim Howard's saves against Belgium (2014)** (`cup-numbers`): 15 or 16, by source.
- **Passes before Cambiasso's goal (2006)** (`cup-numbers`): 24 or 25, by source.
- **Shirts of Fillol, Grosso, Baggio 1990, Kahn, Barthez and Rossi** (`cup-numbers`): Proved, but left out: shirt numbers few fans remember, and the angle was too large.
- **The minute of Salem Al-Dawsari's goal against Argentina (2022)** (`cup-numbers`): No second readable page gives 53.
- **Yellow cards in Netherlands v Argentina (2022)** (`cup-numbers`): The count changes with who is included (players, bench, after the match).
- **Attendances, winners by year, top scorers by year** (`cup-numbers`): Archive numbers, or already asked by older families.

## Sliders

One fixed range per template, every answer strictly inside: `shirt` 1–26, `minute` 1–120, `count` 1–30, `age` 15–50.
