# «فانتازيا وسحر» (`movies/fantasy`): researched text banks

Read 2026-12-20. **74 questions: 25 مين أقرب, 49 اقرأ خصمك.** Every row is in its family's `bank` in `ai/.opencode/skills/worlds/movies/scopes/fantasy/KNOWLEDGE.md`, word for word, and the engine adds nothing to it.

## What is here

| File (= family) | Challenge | Template | Rows | Slider | Batch cap |
|---|---|---|---|---|---|
| `fan-why.json` «ليش سواها؟» | اقرأ خصمك | `motive` «ليش سواها؟» | 11 |  |  |
| `fan-why.json` «ليش سواها؟» | اقرأ خصمك | `plan` «كيف سواها؟» | 5 |  |  |
| `fan-moments.json` «وش صار بعدها؟» | اقرأ خصمك | `next-move` «وش صار بعدها؟» | 8 |  |  |
| `fan-moments.json` «وش صار بعدها؟» | اقرأ خصمك | `odd-detail` «التفصيلة الغريبة» | 12 |  |  |
| `fan-rules.json` «قانون الفيلم» | اقرأ خصمك | `world-rule` «وش القانون؟» | 9 |  |  |
| `fan-rules.json` «قانون الفيلم» | اقرأ خصمك | `object-secret` «وش سر الغرض؟» | 5 |  |  |
| `fan-numbers.json` «أرقام من الشاشة» | مين أقرب | `how-old-long` «كم سنة؟» | 11 | 0 to 150, step 1 |  |
| `fan-numbers.json` «أرقام من الشاشة» | مين أقرب | `how-many` «كم واحد؟» | 6 | 0 to 40, step 1 |  |
| `fan-numbers.json` «أرقام من الشاشة» | مين أقرب | `how-days-hours` «كم يوم؟» | 2 | 0 to 14, step 1 |  |
| `fan-numbers.json` «أرقام من الشاشة» | مين أقرب | `how-far-much` «الرقم الكبير» | 6 | 0 to 11000, step 2 |  |

## Rules the rows follow

- Two independent sites per fact, each with the page's own sentence in `sources[].quote`, checked by script against the page as it was fetched. Copies and pages that rest on one reference count as one.
- The film decides: where a book, a comic or a deleted scene differs, the film's version is the answer. Numbers match exactly and the question says whose count it is and when.
- No spoilers: no ending, twist, identity reveal or late death in a question, an option or an answer.
- All of Fandom counts as one site, all of Wikipedia as one. Wikiquote is read as a third because it transcribes the film's own lines.
- اقرأ خصمك: `options[0]` is right; `wrongOptions` says why each other option is wrong, with a source where one was needed and reasoning otherwise.
- مين أقرب: one slider per template, so the range says nothing about the answer.
- `subject[0]` is the film. It decides how a batch is spread, so it keeps the spelling of the earlier banks.
- **Film names (owner, 2026-12-22):** the Arabic series name with the film's number in release order, then the English subtitle: `«هاري بوتر 2» (Chamber of Secrets)`. Narnia is numbered by film, not by book. Jumanji has no numbers: the 1995 film is «جومانجي» الأول, the others `«جومانجي» (Welcome to the Jungle)` and `«جومانجي» (The Next Level)`. The first Fantastic Beasts is `«وحوش مذهلة» (Fantastic Beasts)`.
- `difficulty` and `reasons` are judgements, not sourced facts.
- **Pausing:** a dull template stops alone with `"status": "paused"` on that variant in `KNOWLEDGE.md`; a family stops the same way.

## Held: 9 questions with one origin

`held-single-origin.json` keeps questions whose two pages both rest on one origin, or that have one good page only. Under the rule above that is one source, so **none of them is in a bank**. They passed the same quote check; `origin` names what they rest on (the reviewer's note, partly from memory). The owner can accept them as single-source questions, or a later pass can look for a second origin.

## What the independent review changed

- 73 drafted: 55 kept as written, 17 reworded, 1 dropped (`hp3-howl` gives away an identity).
- `legolas-kills`: the two sources are two transcriptions of one line of the film.

## Withheld

| Fact | Why |
|---|---|
| عدد السنين اللي ضاعها أليكس داخل جومانجي | صفحة تقول 20 سنة وصفحة تقول 21 |
| عدد الأرواح اللي باقي على جاك يجمعها لديفي جونز | مصدر يقول 100 ومصدر يقول 99 بعد احتساب ويل |
| رسالة التنين المكتوبة بالنار في رحلة جوّاب الفجر | تكشف هوية التنين |
| ليش أكلة البشر بيشوون جاك | السبب عقيدة دينية عندهم وما يناسب جمهور العائلة |
| إليزابيث تحرق مخزون الجزيرة عشان الدخان | الجواب عن مخزون خمر |
| مين بقى داخل جومانجي في المرحلة التالية | يحرق النهاية |
| في «هاري بوتر وسجين أزكابان»، كيف أبعدت هيرميون المستذئب عن هاري بالغابة؟ | انحذف في المراجعة: Spoiler: that the howl was Hermione is revealed only in the late time-travel climax. The fact itself is true. |

## Changed 2027-01-02 (owner's review of every family)

| File (= family) | Challenge | Rows |
|---|---|---|
| `who-said.json` «مين قالها؟» | اقرأ خصمك | 16 |
| `quote-to-movie.json` «من أي فيلم؟» | اقرأ خصمك | 9 |
| `who-did.json` «مين سوّاها؟» | اقرأ خصمك | 14 |
| `not-there.json` «مين ما كان موجود؟» | اقرأ خصمك | 14 |

- `ai/scripts/build_family_banks.py` writes these four into the catalog. Edit the file, never the bank.
- «مين قالها؟» names the film, and its four options are characters of that film. One page is enough for a line's speaker, because the page is a transcript or the character's own.
- «من أي فيلم؟» moved from القنبلة to اقرأ خصمك. Its English lines are in two pages each.
- «مين سوّاها؟» and «مين ما كان موجود؟» are new, with two sites for each answer. In the second, the pages name the three who were there. That the fourth was absent is often read from a full list of names, not from a sentence that says so.
- «أرقام من الشاشة» got new rows: numbers inside the story only. «كم مدته؟», «الفيلم بالرسمات» and «مين الممثل أو الصوت؟» stopped. «الفيلم الدخيل» stopped too.
