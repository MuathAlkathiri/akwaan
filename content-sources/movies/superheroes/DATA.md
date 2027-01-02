# «أبطال خارقين» (`movies/superheroes`): researched text banks

Read 2026-12-20. **76 questions: 27 مين أقرب, 49 اقرأ خصمك.** Every row is in its family's `bank` in `ai/.opencode/skills/worlds/movies/scopes/superheroes/KNOWLEDGE.md`, word for word, and the engine adds nothing to it.

## What is here

| File (= family) | Challenge | Template | Rows | Slider | Batch cap |
|---|---|---|---|---|---|
| `hero-why.json` «ليش سواها؟» | اقرأ خصمك | `motive` «ليش سواها؟» | 10 |  |  |
| `hero-why.json` «ليش سواها؟» | اقرأ خصمك | `plan` «كيف سواها؟» | 8 |  |  |
| `hero-moments.json` «وش صار بعدها؟» | اقرأ خصمك | `next-move` «وش صار بعدها؟» | 8 |  |  |
| `hero-moments.json` «وش صار بعدها؟» | اقرأ خصمك | `odd-detail` «التفصيلة الغريبة» | 10 |  |  |
| `hero-rules.json` «قانون الفيلم» | اقرأ خصمك | `world-rule` «وش القانون؟» | 5 |  |  |
| `hero-rules.json` «قانون الفيلم» | اقرأ خصمك | `object-secret` «وش سر الغرض؟» | 9 |  |  |
| `hero-numbers.json` «أرقام من الشاشة» | مين أقرب | `hours` «كم ساعة؟» | 4 | 0 to 90, step 1 |  |
| `hero-numbers.json` «أرقام من الشاشة» | مين أقرب | `years` «كم سنة؟» | 7 | 0 to 40, step 1 |  |
| `hero-numbers.json` «أرقام من الشاشة» | مين أقرب | `small-count` «رقم صغير» | 11 | 0 to 70, step 1 |  |
| `hero-numbers.json` «أرقام من الشاشة» | مين أقرب | `big-count` «رقم كبير» | 5 | 0 to 700, step 1 |  |

## Rules the rows follow

- Two independent sites per fact, each with the page's own sentence in `sources[].quote`, checked by script against the page as it was fetched. Copies and pages that rest on one reference count as one.
- The film decides: where a book, a comic or a deleted scene differs, the film's version is the answer. Numbers match exactly and the question says whose count it is and when.
- No spoilers: no ending, twist, identity reveal or late death in a question, an option or an answer.
- All of Fandom counts as one site, all of Wikipedia as one. Wikiquote is read as a third because it transcribes the film's own lines.
- اقرأ خصمك: `options[0]` is right; `wrongOptions` says why each other option is wrong, with a source where one was needed and reasoning otherwise.
- مين أقرب: one slider per template, so the range says nothing about the answer.
- `subject[0]` is the film. It decides how a batch is spread, so it keeps the spelling of the earlier banks.
- **Film names (owner, 2026-12-22):** English only.
- `difficulty` and `reasons` are judgements, not sourced facts.
- **Pausing:** a dull template stops alone with `"status": "paused"` on that variant in `KNOWLEDGE.md`; a family stops the same way.

## Held: 6 questions with one origin

`held-single-origin.json` keeps questions whose two pages both rest on one origin, or that have one good page only. Under the rule above that is one source, so **none of them is in a bank**. They passed the same quote check; `origin` names what they rest on (the reviewer's note, partly from memory). The owner can accept them as single-source questions, or a later pass can look for a second origin.

## What the independent review changed

- 71 drafted: all 71 were edited. 47 only got the film title added or fixed, 24 had wording, options or reasons changed.
- Weaker rows: `steve-rescued-soldiers` (no line in the film says it; the question says "about"), `web-shooter-combinations` (the second source is the trailer), `paradox-deadline-hours` (explainer sites).

## Withheld

| Fact | Why |
|---|---|
| كم يوم ظل توني تايه في الفضاء أول «إندقيم» | مصدر يقول 22 ومصدر يقول 23 |
| عمر بيلي في «شازام» | مصدر يقول 14 ومصدر يقول 15 |
| كم بدلة عند توني في «آيرون مان 3» | الأرقام تختلف: 34 و35 و42 |
| من وش قالت أم ديانا إنها خلقتها | موضوع ديني حساس |
| كيف فقد فيوري عينه في «كابتن مارفل» | مفاجأة الفيلم، حرق |
| صاحب الكلب كريبتو الحقيقي | مشهد النهاية، حرق |
| وش صار لماقنيتو والرئيس كينيدي | سياسة وكشف متأخر |
| كم سنة قفزت القصة في «إندقيم» | حرق لبداية الفيلم ونهاية اللي قبله |
| كم دولار طلب ريس من فوكس في «ذا دارك نايت» | 10 ملايين، لقيناها في مصدر واحد |

## Changed 2027-01-02 (owner's review of every family)

| File (= family) | Challenge | Rows |
|---|---|---|
| `who-said.json` «مين قالها؟» | اقرأ خصمك | 17 |
| `quote-to-movie.json` «من أي فيلم؟» | اقرأ خصمك | 11 |
| `who-did.json` «مين سوّاها؟» | اقرأ خصمك | 13 |
| `not-there.json` «مين ما كان موجود؟» | اقرأ خصمك | 14 |

- `ai/scripts/build_family_banks.py` writes these four into the catalog. Edit the file, never the bank.
- «مين قالها؟» names the film, and its four options are characters of that film. One page is enough for a line's speaker, because the page is a transcript or the character's own.
- «من أي فيلم؟» moved from القنبلة to اقرأ خصمك. Its English lines are in two pages each.
- «مين سوّاها؟» and «مين ما كان موجود؟» are new, with two sites for each answer. In the second, the pages name the three who were there. That the fourth was absent is often read from a full list of names, not from a sentence that says so.
- «أرقام من الشاشة» got new rows: numbers inside the story only. «كم مدته؟», «الفيلم بالرسمات» and «مين الممثل أو الصوت؟» stopped. «الفيلم الدخيل» stopped too.
