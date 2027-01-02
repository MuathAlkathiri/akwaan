# «أفلام عالمية» (`movies/movies-mix`): researched text banks

Read 2026-12-20. **72 questions: 23 مين أقرب, 49 اقرأ خصمك.** Every row is in its family's `bank` in `ai/.opencode/skills/worlds/movies/scopes/movies-mix/KNOWLEDGE.md`, word for word, and the engine adds nothing to it.

## What is here

| File (= family) | Challenge | Template | Rows | Slider | Batch cap |
|---|---|---|---|---|---|
| `mix-why.json` «ليش سواها؟» | اقرأ خصمك | `motive` «ليش سواها؟» | 11 |  |  |
| `mix-why.json` «ليش سواها؟» | اقرأ خصمك | `plan` «كيف سواها؟» | 16 |  |  |
| `mix-moments.json` «وش صار بعدها؟» | اقرأ خصمك | `next-move` «وش صار بعدها؟» | 5 |  |  |
| `mix-moments.json` «وش صار بعدها؟» | اقرأ خصمك | `odd-detail` «التفصيلة الغريبة» | 7 |  |  |
| `mix-rules.json` «قانون الفيلم» | اقرأ خصمك | `world-rule` «وش القانون؟» | 7 |  |  |
| `mix-rules.json` «قانون الفيلم» | اقرأ خصمك | `object-secret` «وش سر الغرض؟» | 4 |  |  |
| `mix-numbers.json` «أرقام من الشاشة» | مين أقرب | `how-many` «كم العدد؟» | 5 | 0 to 40, step 1 |  |
| `mix-numbers.json` «أرقام من الشاشة» | مين أقرب | `how-old-long` «كم سنة؟» | 7 | 0 to 90, step 1 |  |
| `mix-numbers.json` «أرقام من الشاشة» | مين أقرب | `how-days-hours` «كم الوقت؟» | 3 | 0 to 160, step 1 |  |
| `mix-numbers.json` «أرقام من الشاشة» | مين أقرب | `how-far-much` «كم بالضبط؟» | 8 | 0 to 100, step 1 |  |

## Rules the rows follow

- Two independent sites per fact, each with the page's own sentence in `sources[].quote`, checked by script against the page as it was fetched. Copies and pages that rest on one reference count as one.
- The film decides: where a book, a comic or a deleted scene differs, the film's version is the answer. Numbers match exactly and the question says whose count it is and when.
- No spoilers: no ending, twist, identity reveal or late death in a question, an option or an answer.
- All of Fandom counts as one site, all of Wikipedia as one. Wikiquote is read as a third because it transcribes the film's own lines.
- اقرأ خصمك: `options[0]` is right; `wrongOptions` says why each other option is wrong, with a source where one was needed and reasoning otherwise.
- مين أقرب: one slider per template, so the range says nothing about the answer.
- `subject[0]` is the film. It decides how a batch is spread, so it keeps the spelling of the earlier banks.
- **Film names (owner, 2026-12-22):** English only. `E.T.` is followed by an invisible left-to-right mark (U+200E), or its last full stop jumps sides in Arabic text.
- `difficulty` and `reasons` are judgements, not sourced facts.
- **Pausing:** a dull template stops alone with `"status": "paused"` on that variant in `KNOWLEDGE.md`; a family stops the same way.

## Held: 6 questions with one origin

`held-single-origin.json` keeps questions whose two pages both rest on one origin, or that have one good page only. Under the rule above that is one source, so **none of them is in a bank**. They passed the same quote check; `origin` names what they rest on (the reviewer's note, partly from memory). The owner can accept them as single-source questions, or a later pass can look for a second origin.

## What the independent review changed

- 72 drafted: 50 kept as written, 20 reworded, 2 dropped (`mix-catchme-exam` gives away a late reveal, `mix-dune-harkonnen` is dull). `mix-wick-dinner` was then moved to held.
- The reviewer searched the web again for two numbers only; the other rows were re-read against the saved pages.
- Weaker sources: spoilertown.com (16 rows) and whatsafterthemovie.com may be partly written by a model. Their independence from Wikipedia is not proven.

## Withheld

| Fact | Why |
|---|---|
| Home Alone: how many pizzas the family ordered | Sources conflict: BroBible counts 10, Filmsite says 12. |
| Jurassic Park: how many raptors there were before the big one killed the others | Sources conflict on the event: Fandom says the big raptor killed all but two of eight, SpoilerTown says Hammond had three of eight killed. |
| Catch Me If You Can: why Frank peels labels off bottles | The film never says it outright; the pages give two different explanations. |
| Bruce Almighty (whole film) | Its premise is religious, so it fails the family and religion rule. |
| Ocean's Eleven (whole film) | Built on casino gambling winnings. |
| The Shawshank Redemption: the poster, the hammer and the escape | Spoils the ending. |
| The Prestige: the secret of the Transported Man | Spoils the twist. |
| Men in Black: where the galaxy is hidden | Late reveal that the plot turns on. |
| في «Dune»، كم سنة كان الهاركونن ماسكين كوكب الصحراء قبل ما ياخذه الدوق؟ | انحذف في المراجعة: True (80), but a background number from one line; nobody who saw the film would remember or argue it. |
| في «Catch Me If You Can»، كم يوم ذاكر فرانك لاختبار المحاماة ونجح فيه؟ | انحذف في المراجعة: SPOILER: how he passed the bar exam is the running mystery answered in the closing scene; the prompt gives it away. |

## Changed 2027-01-02 (owner's review of every family)

| File (= family) | Challenge | Rows |
|---|---|---|
| `who-said.json` «مين قالها؟» | اقرأ خصمك | 15 |
| `quote-to-movie.json` «من أي فيلم؟» | اقرأ خصمك | 12 |
| `who-did.json` «مين سوّاها؟» | اقرأ خصمك | 15 |
| `not-there.json` «مين ما كان موجود؟» | اقرأ خصمك | 12 |

- `ai/scripts/build_family_banks.py` writes these four into the catalog. Edit the file, never the bank.
- «مين قالها؟» names the film, and its four options are characters of that film. One page is enough for a line's speaker, because the page is a transcript or the character's own.
- «من أي فيلم؟» moved from القنبلة to اقرأ خصمك. Its English lines are in two pages each.
- «مين سوّاها؟» and «مين ما كان موجود؟» are new, with two sites for each answer. In the second, the pages name the three who were there. That the fourth was absent is often read from a full list of names, not from a sentence that says so.
- «أرقام من الشاشة» got new rows: numbers inside the story only. «كم مدته؟», «الفيلم بالرسمات» and «مين الممثل أو الصوت؟» stopped. «الفيلم الدخيل» stopped too.
