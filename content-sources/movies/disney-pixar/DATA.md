# «ديزني وبيكسار» (`movies/disney-pixar`): researched text banks

Read 2026-12-20. **65 questions: 23 مين أقرب, 42 اقرأ خصمك.** Every row is in its family's `bank` in `ai/.opencode/skills/worlds/movies/scopes/disney-pixar/KNOWLEDGE.md`, word for word, and the engine adds nothing to it.

## What is here

| File (= family) | Challenge | Template | Rows | Slider | Batch cap |
|---|---|---|---|---|---|
| `dp-why.json` «ليش سواها؟» | اقرأ خصمك | `motive` «ليش سواها؟» | 10 |  |  |
| `dp-why.json` «ليش سواها؟» | اقرأ خصمك | `plan` «كيف سواها؟» | 8 |  |  |
| `dp-moments.json` «وش صار بعدها؟» | اقرأ خصمك | `next-move` «وش صار بعدها؟» | 4 |  |  |
| `dp-moments.json` «وش صار بعدها؟» | اقرأ خصمك | `odd-detail` «التفصيلة الغريبة» | 9 |  |  |
| `dp-rules.json` «قانون الفيلم» | اقرأ خصمك | `world-rule` «وش القانون؟» | 7 |  |  |
| `dp-rules.json` «قانون الفيلم» | اقرأ خصمك | `object-secret` «وش سر الغرض؟» | 4 |  |  |
| `dp-numbers.json` «أرقام من الشاشة» | مين أقرب | `how-big` «أرقام كبيرة» | 7 | 0 to 1100, step 5 |  |
| `dp-numbers.json` «أرقام من الشاشة» | مين أقرب | `how-years` «كم سنة؟» | 6 | 0 to 90, step 1 |  |
| `dp-numbers.json` «أرقام من الشاشة» | مين أقرب | `how-many` «كم العدد؟» | 6 | 0 to 20, step 1 |  |
| `dp-numbers.json` «أرقام من الشاشة» | مين أقرب | `how-hours` «كم ساعة؟» | 4 | 0 to 72, step 1 |  |

## Rules the rows follow

- Two independent sites per fact, each with the page's own sentence in `sources[].quote`, checked by script against the page as it was fetched. Copies and pages that rest on one reference count as one.
- The film decides: where a book, a comic or a deleted scene differs, the film's version is the answer. Numbers match exactly and the question says whose count it is and when.
- No spoilers: no ending, twist, identity reveal or late death in a question, an option or an answer.
- All of Fandom counts as one site, all of Wikipedia as one. Wikiquote is read as a third because it transcribes the film's own lines.
- اقرأ خصمك: `options[0]` is right; `wrongOptions` says why each other option is wrong, with a source where one was needed and reasoning otherwise.
- مين أقرب: one slider per template, so the range says nothing about the answer.
- `subject[0]` is the film. It decides how a batch is spread, so it keeps the spelling of the earlier banks.
- **Film names (owner, 2026-12-22):** the name people say comes first. Well-known Arabic title: `«حكاية لعبة» (Toy Story)`. Otherwise English first: `Inside Out («قلباً وقالباً»)`. Same name in both languages: once. No final full stop inside the brackets (`Monsters, Inc`), it jumps sides in Arabic text; `101 Dalmatians` starts with an invisible left-to-right mark (U+200E) for the same reason.
- `difficulty` and `reasons` are judgements, not sourced facts.
- **Pausing:** a dull template stops alone with `"status": "paused"` on that variant in `KNOWLEDGE.md`; a family stops the same way.

## Held: 7 questions with one origin

`held-single-origin.json` keeps questions whose two pages both rest on one origin, or that have one good page only. Under the rule above that is one source, so **none of them is in a bank**. They passed the same quote check; `origin` names what they rest on (the reviewer's note, partly from memory). The owner can accept them as single-source questions, or a later pass can look for a second origin.

## What the independent review changed

- 67 drafted: 14 kept as written, 51 reworded, 1 held (`dp-y-carl`: the age is never said in the film), 1 dropped (`dp-up-collar`).
- 42 rows had reasons rewritten, and their `wrongOptions` notes were rewritten to match.
- `dp-h-herc` asks about a bargain made late in the film; it does not give the ending away.
- Arabic names for Gill, Perdita, Gothel and Hades follow common spelling; no Arabic dub list was checked.

## Withheld

| Fact | Why |
|---|---|
| كم مخالفة كتبت جودي بأول يوم | السيناريو يقول 200 والويكي يقول 201. |
| هيهي بلع القلب | مصدر واحد فقط (ويكي ديزني). |
| خيانة هانز وسر ميج وهوية سيندروم وسر إرنستو | حرق لأحداث الفيلم. |
| لينجويني يخدم الطاولات بزلاجات | المشهد من نهاية الفيلم. |
| كم كأس فاز فيها دوك | الجواب يكشف سر شخصيته. |
| في «فوق»، وش يسوي الطوق اللي برقبة الكلب دوغ؟ | انحذف في المراجعة: سؤال واضح لكل من شاف الفيلم |
