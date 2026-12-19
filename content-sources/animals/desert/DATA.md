# «البادية» (`animals/desert`): researched text banks

Read 2026-12-19 for the owner's text-only widening (D-142 in `docs/content/OWNER_CONTENT_DECISIONS.md`). **57 questions: 22 مين أقرب, 35 اقرأ خصمك.** Every row is in its family's `bank` in `ai/.opencode/skills/worlds/animals/scopes/desert/KNOWLEDGE.md`, word for word, and the engine adds nothing to it. The earlier banks (`myth-or-fact`, `animal-stat-estimate`) are unchanged; their notes stay in `docs/content/scopes/animals/desert/DATA.md`.

## What is here

| File (= family) | Challenge | Template | Rows | Slider | Batch cap |
|---|---|---|---|---|---|
| `desert-numbers.json` «أرقام أهل البادية» | مين أقرب | `body-count` «كم عنده؟» | 8 | 0 to 50, step 1 | 25% |
| `desert-numbers.json` «أرقام أهل البادية» | مين أقرب | `top-speed` «كم سرعته؟» | 3 | 0 to 100, step 1 | 20% |
| `desert-limits.json` «حدود وأرقام قياسية» | مين أقرب | `how-long` «كم ياخذ وقت؟» | 4 | 0 to 70, step 1 | 25% |
| `desert-limits.json` «حدود وأرقام قياسية» | مين أقرب | `how-far` «كم سنتي؟» | 3 | 0 to 350, step 5 | 25% |
| `desert-numbers.json` «أرقام أهل البادية» | مين أقرب | `big-count` «عدد يفاجئ» | 4 | 0 to 1000, step 1 | 12% |
| `desert-tricks.json` «حركات أهل البادية» | اقرأ خصمك | `cornered` «وش يسوي لو…؟» | 11 |  | 34% |
| `desert-tricks.json` «حركات أهل البادية» | اقرأ خصمك | `what-for` «وش السر؟» | 11 |  | 30% |
| `desert-truth.json` «تظن إنك تعرفه؟» | اقرأ خصمك | `really` «وش الصدق؟» | 5 |  | 34% |
| `desert-truth.json` «تظن إنك تعرفه؟» | اقرأ خصمك | `body-truth` «وش حقيقته؟» | 8 |  | 34% |

## Rules the rows follow

- Two independent sites per fact, each with the page's own sentence in `sources[].quote`, checked by script against the page as it was fetched. Copies and pages that rest on one reference count as one.
- Counts match exactly. Measured values differ by 5% at most between sources and are asked with «تقريبًا». A figure that changes by species, sex or year is pinned in the question or withheld.
- اقرأ خصمك: `options[0]` is right; `wrongOptions` says why each other option is wrong, with a source where one was needed and reasoning otherwise.
- مين أقرب: one slider per template, so the range says nothing about the answer.
- `subject[0]` is the animal. It decides how a batch is spread, so it keeps the spelling of the earlier banks.
- `difficulty` and `reasons` are judgements, not sourced facts.
- **Pausing:** a dull template stops alone with `"status": "paused"` on that variant in `KNOWLEDGE.md`; a family stops the same way.

## Held: 19 questions with one origin

`held-single-origin.json` keeps questions whose two pages both report the same study, record-keeper or count. Under the rule above that is one source, so **none of them is in a bank**. They passed the same quote check; `origin` names what they rest on (the reviewer's note, partly from memory). The owner can accept them as «in this study / in this record» questions, or a later pass can look for a second origin.

## What the independent review changed

- Removed because sources conflict or the figure could not be traced: camel spider speed (the Burke Museum says the measured speeds are under 1 mph), Nubian ibex horn length, scorpion fasting. Removed as too obvious or weak: dabb tail, drone sting, camel nostrils in a sandstorm, bee wings, camel teats, Chewbacca.
- Wrong option replaced because it was true: light does change a chameleon’s colour.
- The scorpion litter question no longer says she carries the young on her back, which answered a live question.
- Dropped at the recheck: honey-bee wingbeats (200, 230 and 240 in different sources).
- Kept although each is one public event or sale, reported separately and named in the question: the sheep called Shrek, and the 2020 sheep sale.

## Withheld

| Fact | Why |
|---|---|
| Camel and oryx gestation | Sources disagree (already in DATA.md); nothing cleaner found. |
| Litres a camel drinks in one go | 100, 113, 121, 145 and 200 litres are all published. Only the matched pair "113 litres in 13 minutes" is used. ADW gives 100 L in 10 minutes, so the question fixes the 113 litres. |
| How many days a camel lasts without water; camel lifespan; hump fat in kg | Ranges or one source only. |
| Share of body weight a camel can lose as water | 25%, 30% and 40% in different good sources. |
| When a newborn camel walks | Half an hour (San Diego Zoo) against the end of the first day (ADW). |
| Empty hump flops over | A San Diego Zoo fact sheet says the one-humped camel hump shrinks and does not flop; other pages say it leans. |
| Camel has no gall bladder | Only Wikipedia was readable. |
| Scorpion dies by its own sting in a ring of fire | One readable source only. |
| Scorpion survives two days under water | Only weak pages. |
| Desert hedgehog bites the sting off a scorpion first | San Diego Zoo only; the ADW page says it eats scorpions but not how. |
| Ant queen 28 or 29 years | Wikipedia reports a miscalculation. |
| Queen bee eggs per day | Up to 1,000, 2,000 and 2,500 in different sources. |
| Bees in a hive | 50,000, 60,000 and 80,000 as maximum. |
| Silver ant heat limit 53.6 C | The number is only on Wikipedia; the Nature page that was readable does not state it. |
| Dung beetle pulls 1,141 times its weight | One readable page; San Diego Zoo says 50 times. |
| Jerboa lives 6 years in the wild | ADW gives 4 years as the oldest wild one and 6 only in captivity. |
| Sand cat barks like a small dog | ADW says so; the only other support was a listicle, and Wikipedia calls the sound rasping. |
| Arabian oryx looks like a unicorn from the side | One clear page (National Geographic); a zoo says it of another oryx. |
| Longest goat horn spread 146 cm; oldest goat 22 years | Only Guinness and pages that copy it. |
| Goats in trees spit out the seeds | One study from 2017 in every outlet. |
| Dabb burrow length | 3 to 4 m in one Saudi paper: a range and one source. |
| Camel red cells swell to 240% | Other pages say twice the size. |
| Horse maximum heart rate 240 | 210 to 280 in different sources. |
| 1 square km of locusts eats as much as 35,000 people | Every page found quotes FAO, so it is one source. |
| Horse ear muscles | 10 against 16. |
| Horse field of view; horse breathes only through the nose | 350 or almost 360 degrees; the nose claim had no second page with a clear sentence. |
| Fastest horse ever 88 km/h | A breed association claim; the row uses only the Guinness racehorse record and says so. |
| Oldest donkey 54 years | Guinness only; ADW gives 47. |
| Fennec jump height | 60 cm against 1 m. |
| Locust swarm distance in a day; hare top speed; hedgehog spine count and heart rate | Wide ranges between sources. |
| Saharan ant running on four legs | Only Wikipedia could be read. |
| Tortoise shell is part of the skeleton | Already asked in the marine Scope for the sea turtle. |
| Oryx detects rain from far away | The only two pages (ADW and Wikipedia) share almost the same sentence, so it is one source. |
| Spider blood is blue | Only San Diego Zoo states the colour for spiders. |
| Honey badger burrow length | The same San Diego Zoo page gives 9 feet and 3 metres, which are about 9% apart. |
| Some Arabian horses have 17 pairs of ribs | True and sourced, but obscure, and the horse share was too high. |
| Fewest legs of a centipede (30) | True, but the same source sentence already feeds the row on the most legs. |
| Camel beauty contest and cosmetic injections | Touches cruelty and human heritage. |
| عدد أجنحة النحلة | معلومة مدرسية وواضحة |
| سرعة أبو شبث 16 كم/س | متحف Burke يقول إن القياسات الفعلية أقل من 1.6 كم/س (المراجعة) |
| كم شهر يصبر العقرب بدون أكل | 12 شهر مقابل 13 في دراسة مختبر |
| طول قرن الوعل النوبي | 120 مقابل 129 و138 سنتي مسجّلة (المراجعة) |
| عدد حلمات ضرع الناقة | ممل وجوابه متوقع (المراجعة) |
| الجمل يسكّر خشمه في العاصفة | معروف لكل الناس (المراجعة) |
| سلاح الضب ذيله | معروف لكل الناس، ومصدر من الاثنين ضعيف (المراجعة) |
| صوت الجمل في تشوباكا | التغطيات تقول أغلبه دببة والجمل احتمال (المراجعة) |
| ذكر النحل بدون إبرة | الجواب واضح من السؤال (المراجعة) |
| كم مرة يضرب جناح النحلة بالثانية | 200 و230 و240 حسب المصدر |
