# Critic reason codes

Use one or more per non-approved item. Always add the **level** and, where one exists, the **ledger id**.
Level tells the owner how far the reason reaches: a `family` reason says nothing about other families.

| Code | Usual level | Means | Grounding |
|---|---|---|---|
| `NO_MOMENT` | global | No recognition, bluff, guess or discovery happens — the table just reads and answers. | Content Bible; QUESTION-CRAFT "valid is not the same as engaging" |
| `NAIVE` | global | Everyone at the table knows it instantly; nothing to think about. Obvious club nicknames in any league (the family itself stays). | D-003, D-046 |
| `OBSCURE` | global | Nobody could know it and nothing helps them get close. | D-019 |
| `TOO_LONG` | global | Wording longer than the idea needs; fix by shortening. | D-003 |
| `NOT_SAUDI_DIALECT` / `ARABIC_INDIC_DIGITS` | global | Tone or digits wrong. | D-001, D-002 |
| `SAME_SHAPE` | global | Template repeated with only the numbers/answer swapped, or one angle dominates the batch. | D-004 |
| `DUPLICATE_QUESTION` | global | The same question already exists (any mechanic). Same answer is fine. | D-007 |
| `TIME_UNSTABLE_UNPINNED` | global | Answer can change and the prompt doesn't pin a date/season. | D-005 |
| `AMBIGUOUS` | global | More than one defensible answer, or the prompt can be read two ways. | Content Bible hard rejections |
| `ANSWER_INCOMPLETE` | mechanic | Typed answer's `acceptedAnswers` miss forms a correct player would type. | D-102 |
| `LEAKS_ANSWER` | global | Prompt, options or picture give the answer away (incl. written in the image). | D-013 |
| `WRONG_FACT` / `UNVERIFIED_CLAIM` / `DISPUTED_FACT` | global | Factual status blocks approval. | owner 2026-12-02 accuracy rules |
| `WRONG_CHALLENGE` | mechanic | Fine question, wrong mechanic (needs working-out in Bomb; needs a verdict in XO…). | mechanic SKILL |
| `CLUE_IN_BOMB_PROMPT` | mechanic | Prompt carries a clue that identifies the pictured subject. A year/season is **not** a clue. | D-023, D-024 |
| `BOMB_NAMING_RUN` | mechanic | «سمِّ…» — more than one answer. | D-022 |
| `BOMB_NO_PICTURE` | mechanic | Bomb item without a picture. | D-020 |
| `PICTURED_PERSON_CLUB` | mechanic | Asks a photographed person's club (badge is in the photo). | bomb SKILL |
| `RYO_NO_READ` | mechanic | Certainty near 0% or 100%; Steal/Trust becomes arithmetic. | D-040, RYO "certainty test" |
| `RYO_TRICK` | mechanic | Difficulty comes from a trick that fools the answering team, not from the opponent's read. | D-040 |
| `REUSED_OTHER_CHALLENGE` | world/scope | Same question type as another challenge in that World (stated for puzzles RYO vs XO). | D-042 |
| `EASY_WITH_CHOICES` | family | Options make it trivial (answer visible among options). | D-061, D-044 («اقراها بالعكس») |
| `COUNTING_NOT_GUESSING` | mechanic | Closest item solved by directly counting what's shown (incl. «كم مرة يظهر؟»). Estimating a real statistic is not this. | D-051, D-057 |
| `NO_ANCHOR` | mechanic | Closest item with no way to get close — a lottery. | closest SKILL |
| `BAD_BOUNDS` | mechanic | Slider endpoints leak or couldn't be justified without the answer. | closest SKILL |
| `WEAK_DISTRACTOR` | mechanic | An option nobody would pick, or of a different type/granularity. | mechanic SKILL |
| `DEFENSIBLE_DISTRACTOR` | mechanic | A "wrong" option can be argued correct. | mechanic SKILL |
| `DIFFICULTY_OFF` | mechanic / world | Outside the target (Bomb 2–3 s; puzzles one medium level; XO real reasoning within 60 s; FC difficulty from the hidden attribute, not card type; Combo stage mismatch…). | D-026, D-063, D-080, D-103, combo SKILL |
| `BANNED_FAMILY` | family | Uses a family/angle the owner rejected or paused. | e.g. D-031, D-070, D-073, D-075 (picture rebus, paused) |
| `MEDIA_WRONG_SUBJECT` / `MEDIA_DECORATIVE` | mechanic | Picture doesn't show the asked subject, or isn't needed. | media skill, D-011 |

If none fits, write a short new code in caps and label it `preference (critic)`.
