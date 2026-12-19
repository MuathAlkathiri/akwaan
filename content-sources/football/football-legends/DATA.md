# Football Legends — sourced data

108 questions, researched on 2026-12-19: 76 for اقرأ خصمك and 32 for مين أقرب. Each row is the `bank` of its family in `KNOWLEDGE.md`, word for word, so the engine copies it and writes nothing.

| File | Family | Challenge | Rows | Templates |
|---|---|---|---|---|
| `legend-moments.json` | حكايات الأساطير | اقرأ خصمك | 59 | `who-was-it` 29, `what-happened` 17, `against-whom` 13 |
| `legend-nicknames.json` | ألقاب النجوم | اقرأ خصمك | 9 | `who-nicknamed` 9 |
| `legend-gulf.json` | نجوم في الخليج | اقرأ خصمك | 8 | `gulf-club` 8 |
| `legend-numbers.json` | أرقام الأساطير | مين أقرب | 32 | `shirt` 14, `small-count` 7, `big-count` 4, `career-end` 7 |

## How a row is proved

- **Two independent sites**, each with its own sentence saved in `sources`. Copies, editions of one outlet and sites resting on one text count as one.
- **Wikipedia is one of the two at most.** It is never the only source.
- **Table lines** (squads, line-ups) are the cells of one row joined by « | ».
- **Wrong options.** `basis: evidence` carries a page that places the option elsewhere. Otherwise both sources name the right answer and neither names that option. The short notes shown to players were read by a reviewer, not sourced one by one.
- `difficulty` is a judgement.

## Notes

- **World Cup events are not here.** They are in `../world-cup/`. No question is in both.
- **One agency text counts once.** Sports Village Square, Flashscore and Soccerway carry the same article about stars in the Gulf; Sports Illustrated and 90min belong to one publisher; ESPN's editions are one.
- **Active players.** Every number is tied to a past club, season or year (D-005).
- **«Reported» facts.** Mourinho's laundry basket is asked as what he said.
- **Overlap with families that generate today** (no `bank` was added to them): `player-nickname` can ask a nickname in `legend-nicknames`; `shirt-number` can ask a shirt in `legend-numbers` (for اقرأ خصمك, not مين أقرب); `age-at-moment` can ask an age in `legend-numbers`; `iconic-moment` shows pictures of some moments in `legend-moments`.

## Withheld

- **Goals Ronaldinho scored in the prison match** (`legend-moments`): Sources differ on the goals and on the pig's weight; the question asks only for the prize.
- **Suárez's «no biting» clause at Barcelona** (`legend-moments`): The reports conflict.
- **Who paid for Ibrahimović's Los Angeles advert** (`legend-moments`): Sources differ (the player, the club); the question does not say.
- **Nesta hurting his hand at PlayStation** (`legend-moments`): Sources differ on thumb or wrist, and UEFA's 2005 report puts the tendon damage in an Italy match.
- **The two nights out a week in Ronaldinho's Flamengo contract** (`legend-moments`): Only lists of odd clauses repeat it; no club or player confirmation was found.
- **Aguero 2012 and Rooney 2011: who were the goals against** (`legend-moments`): Existing questions of the game already say both opponents.
- **John Terry's bus seat** (`legend-moments`): The wrong options sound just as likely, so it is a pure guess.
- **Gravesen's fortune** (`legend-moments`): The figures are unproved.
- **Roy Keane's extra fine after the Haaland tackle** (`legend-moments`): Sources differ.
- **Philipp Lahm, the Magic Dwarf** (`legend-nicknames`): Only English lists of nicknames give it; no German source was found.
- **Bergkamp, the Non-Flying Dutchman** (`legend-nicknames`): Same fact as the question about what he refused to do at Arsenal.
- **Players still active in the Saudi League** (`legend-gulf`): Can change (D-005).
- **Cantona's ban after the kick** (`legend-numbers`): Eight or nine months, by source.
- **Cristiano Ronaldo's Real Madrid goals** (`legend-numbers`): 450 or 451, by source.
- **Seconds Messi played on his Argentina debut** (`legend-numbers`): Between 30 and 92, by source.
- **Maldini's age when he stopped** (`legend-numbers`): 40 or 41, by source.
- **Shirt 39 of Anelka** (`legend-numbers`): One good source.
- **Length of Suárez's ban for biting Ivanović** (`legend-numbers`): True (10), but the bite already has its own question and two other Suárez bans are here.
- **Transfer fees** (`legend-numbers`): Sources differ by currency, bonuses and year.
- **Career goal totals of active players** (`legend-numbers`): Can change (D-005).
- **Maradona's and Rio Ferdinand's bans** (`legend-numbers`): Drug-test cases, left out of a family game.

## Sliders

One fixed range per template, every answer strictly inside: `shirt` 1–99, `small-count` 1–30, `big-count` 1–150, `career-end` 15–60.
