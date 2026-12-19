# «الطيور» (`animals/birds`): researched text banks

Read 2026-12-19 for the owner's text-only widening (D-142 in `docs/content/OWNER_CONTENT_DECISIONS.md`). **53 questions: 16 مين أقرب, 37 اقرأ خصمك.** Every row is in its family's `bank` in `ai/.opencode/skills/worlds/animals/scopes/birds/KNOWLEDGE.md`, word for word, and the engine adds nothing to it. The earlier banks (`myth-or-fact`, `animal-stat-estimate`) are unchanged; their notes stay in `docs/content/scopes/animals/birds/DATA.md`.

## What is here

| File (= family) | Challenge | Template | Rows | Slider | Batch cap |
|---|---|---|---|---|---|
| `birds-numbers-close.json` «أرقام الطيور» | مين أقرب | `birds-small-counts` «عدّها عالطاير» | 7 | 0 to 60, step 1 |  |
| `birds-numbers-close.json` «أرقام الطيور» | مين أقرب | `birds-up-to-140` «كم تتوقع؟» | 5 | 0 to 140, step 1 |  |
| `birds-numbers-close.json` «أرقام الطيور» | مين أقرب | `birds-hundreds` «مئات ولا آلاف؟» | 4 | 0 to 3000, step 10 |  |
| `birds-tricks.json` «حِيَل الطيور» | اقرأ خصمك | `birds-how-they-do-it` «حيلة يسويها» | 10 |  |  |
| `birds-tricks.json` «حِيَل الطيور» | اقرأ خصمك | `birds-body-wonders` «جسمه العجيب» | 8 |  |  |
| `birds-tricks.json` «حِيَل الطيور» | اقرأ خصمك | `birds-which-one` «مين فيهم؟» | 8 |  |  |
| `birds-stories.json` «سوالف الطيور» | اقرأ خصمك | `birds-strange-stories` «سالفة غريبة» | 3 |  |  |
| `birds-stories.json` «سوالف الطيور» | اقرأ خصمك | `birds-everyone-thinks` «كلنا نحسبها كذا» | 8 |  |  |

## Rules the rows follow

- Two independent sites per fact, each with the page's own sentence in `sources[].quote`, checked by script against the page as it was fetched. Copies and pages that rest on one reference count as one.
- Counts match exactly. Measured values differ by 5% at most between sources and are asked with «تقريبًا». A figure that changes by species, sex or year is pinned in the question or withheld.
- اقرأ خصمك: `options[0]` is right; `wrongOptions` says why each other option is wrong, with a source where one was needed and reasoning otherwise.
- مين أقرب: one slider per template, so the range says nothing about the answer.
- `subject[0]` is the animal. It decides how a batch is spread, so it keeps the spelling of the earlier banks.
- `difficulty` and `reasons` are judgements, not sourced facts.
- **Pausing:** a dull template stops alone with `"status": "paused"` on that variant in `KNOWLEDGE.md`; a family stops the same way.

## Held: 38 questions with one origin

`held-single-origin.json` keeps questions whose two pages both report the same study, record-keeper or count. Under the rule above that is one source, so **none of them is in a bank**. They passed the same quote check; `origin` names what they rest on (the reviewer's note, partly from memory). The owner can accept them as «in this study / in this record» questions, or a later pass can look for a second origin.

## What the independent review changed

- Removed because sources conflict or the figure could not be traced: crane altitude, woodpecker pecks per second. Removed because the answer sat at the end of the shared slider: ostrich stride.
- Wrong options replaced because they could be defended: hoopoe chicks do peck, and Lorenz did call to goslings.
- Two familiar zoo birds replaced the owl and the eagle beside the penguin general.
- Kept although it is one public ceremony, reported separately: the penguin with a Norwegian rank.

## Withheld

| Fact | Why |
|---|---|
| أذن الديك تنسد وهو يصيح | دراسة وحدة بس |
| الديك الأقوى يصيح أول | صفحة وحدة صالحة، والثانية رفضت الفتح |
| فضلات الطيور البيضا حمض يوريك | دراسة 2019 تخالفها |
| الطيور ما تحس بالفلفل الحار | مختلف عليها |
| نقّار الخشب 12,000 نقرة باليوم | الأرقام تختلف بين المصادر |
| الدجاجة تميّز 100 وجه | ما فيه مصدرين مستقلين |
| ضغينة الغربان 17 سنة | موقع واحد |
| أطول طيران دجاجة 13 ثانية | مصدر أصلي واحد |
| كم بيضة تبيض الدجاجة بالسنة | مدى يختلف حسب السلالة |
| مدّة تكوّن البيضة كاملة | مدى 24 إلى 26 ساعة |
| الوقواق يبيض بـ10 ثواني | دراسة ثانية تقول 4 إلى 50 ثانية |
| النورس يتأخر 21 ثانية إذا طالعته | الرقم من جامعة إكستر بس |
| نسبة بيضة الكيوي من وزن الأم | 15% مقابل 20% |
| صيام أب بطريق الإمبراطور | 115 و120 يوم و4 أشهر |
| عدد عيون ذيل الطاووس | يختلف من طاووس لطاووس |
| شكل فضلات الديك الرومي حسب الجنس | المصادر متعاكسة |
| عدد كلمات الببغاء أليكس | 100 مقابل 500 |
| سؤال أليكس عن لونه | ويكيبيديا بس |
| أكبر عصفور دوري برّي عمرًا | 12 سنة مقابل 19 |
| الغربان تستخدم السيارات لكسر الجوز | مختلف عليها |
| مربّين يلبسون زي كركي | موقع واحد |
| الغربان تنادي الذئاب | موقع واحد |
| مسافة فضلات البطريق | رقم محسوب مو مقاس |
| سرعة حمام السباق | 177 مقابل 160 كم/س |
| الإوز الكندي 2,400 كم بيوم | مصدر واحد بس |
| البط البرّي على ارتفاع 6,400 متر | مصدر واحد مقروء |
| الإوز العراقي على ارتفاع 8,200 متر | المصادر تختلف على الرقم |
| حمام يفرّق صور الأشعة | قريب من الكلام الطبي |
| ذكر الإيمو يحضن لحاله (اختيارات) | جوابه ينكشف من سؤال الـ56 يوم |
| السمامة والفرقاطة وخطّاف البحر القطبي | أسماؤها مو معروفة عندنا |
| نتوء خشم الشاهين يبطّئ الهوا | كلام منتشر بدون دراسة تثبته |
| كوكاتو سيدني وصل 44 حي | صحيح بس تخمينه حظ |
| حمامة نيو كيم بـ1.6 مليون يورو | ما يركب طبيعي على شريط الأرقام |
| فقرات رقبة الإوز العراقي | 26 مقابل 25 |
| الكاكابو 17,000 نداء بليلة | مصدر واحد |
| أكبر عش نسر أصلع | الأبعاد والوزن يختلفون بين غينيس وويكيبيديا |
| كم طائر بعش الحبّاك الاجتماعي | 400 مقابل 500 |
| كم جار يتابع الزرزور بالسرب | الدراسة الأصلية تقول 6 إلى 7 مو 7 |
| اللقلق كليبيتان كم كيلو يقطع | 13,000 مقابل 14,500 |
| حرارة الطنّان وهو نايم | 18 مقابل 9 مقابل 3 حسب النوع |
| لحسات الطنّان بالثانية | من 13 إلى 23 حسب المصدر |
| مجال نظر الطيور بالدرجات | ما فيه مصدرين مستقلين لرقم واحد |
| دفا وكثافة تجمّع بطريق الإمبراطور | 24 مقابل 37 درجة، و10 مقابل 21 بالمتر |
| كم نقرة يضرب نقّار الخشب بالثانية | 20 أو 25 أو 30 حسب المصدر والنوع (المراجعة) |
| طول خطوة النعامة (5 متر) | صحيح، بس جوابه في طرف المؤشر الموحّد (المراجعة) |
| علو الكركي 10,000 متر فوق الهملايا | رقم مكرر بدون قياس وراه (المراجعة) |
