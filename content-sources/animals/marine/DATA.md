# «البحر» (`animals/marine`): researched text banks

Read 2026-12-19 for the owner's text-only widening (D-142 in `docs/content/OWNER_CONTENT_DECISIONS.md`). **78 questions: 34 مين أقرب, 44 اقرأ خصمك.** Every row is in its family's `bank` in `ai/.opencode/skills/worlds/animals/scopes/marine/KNOWLEDGE.md`, word for word, and the engine adds nothing to it. The earlier banks (`myth-or-fact`, `animal-stat-estimate`) are unchanged; their notes stay in `docs/content/scopes/animals/marine/DATA.md`.

## What is here

| File (= family) | Challenge | Template | Rows | Slider | Batch cap |
|---|---|---|---|---|---|
| `sea-body-numbers.json` «أرقام من حياته» | مين أقرب | `how-long` «كم طوله؟» | 12 | 0 to 10, step 0.1 | 34% |
| `sea-body-numbers.json` «أرقام من حياته» | مين أقرب | `how-many` «كم عددها؟» | 7 | 0 to 60, step 1 | 20% |
| `sea-body-numbers.json` «أرقام من حياته» | مين أقرب | `how-percent` «كم بالمية؟» | 5 | 0 to 100, step 1 | 25% |
| `sea-limits.json` «لين وين يوصل؟» | مين أقرب | `top-speed` «كم سرعته؟» | 2 | 0 to 100, step 1 | 20% |
| `sea-limits.json` «لين وين يوصل؟» | مين أقرب | `max-age` «كم سنة يعيش؟» | 5 | 0 to 250, step 1 | 20% |
| `sea-limits.json` «لين وين يوصل؟» | مين أقرب | `how-deep` «كم متر ينزل؟» | 3 | 0 to 3500, step 10 | 20% |
| `sea-tricks.json` «حيل البحر» | اقرأ خصمك | `scared-move` «وش يسوي لو خاف؟» | 5 |  | 20% |
| `sea-tricks.json` «حيل البحر» | اقرأ خصمك | `body-use` «وش فايدته؟» | 11 |  | 30% |
| `sea-tricks.json` «حيل البحر» | اقرأ خصمك | `odd-life` «كيف عايش؟» | 8 |  | 34% |
| `sea-surprises.json` «ما توقعتها» | اقرأ خصمك | `inside-out` «وين مكانه؟ وش حقيقته؟» | 12 |  | 34% |
| `sea-surprises.json` «ما توقعتها» | اقرأ خصمك | `who-of-four` «مين فيهم؟» | 8 |  | 25% |

## Rules the rows follow

- Two independent sites per fact, each with the page's own sentence in `sources[].quote`, checked by script against the page as it was fetched. Copies and pages that rest on one reference count as one.
- Counts match exactly. Measured values differ by 5% at most between sources and are asked with «تقريبًا». A figure that changes by species, sex or year is pinned in the question or withheld.
- اقرأ خصمك: `options[0]` is right; `wrongOptions` says why each other option is wrong, with a source where one was needed and reasoning otherwise.
- مين أقرب: one slider per template, so the range says nothing about the answer.
- `subject[0]` is the animal. It decides how a batch is spread, so it keeps the spelling of the earlier banks.
- `difficulty` and `reasons` are judgements, not sourced facts.
- **Pausing:** a dull template stops alone with `"status": "paused"` on that variant in `KNOWLEDGE.md`; a family stops the same way.

## Held: 18 questions with one origin

`held-single-origin.json` keeps questions whose two pages both report the same study, record-keeper or count. Under the rule above that is one source, so **none of them is in a bank**. They passed the same quote check; `origin` names what they rest on (the reviewer's note, partly from memory). The owner can accept them as «in this study / in this record» questions, or a later pass can look for a second origin.

## What the independent review changed

- Removed because sources conflict or the figure could not be traced: leatherback age, humpback speed, bluefin speed, sunfish height, giant octopus depth, dolphin age. Removed as too obvious: biggest fish, orca family. Removed as weakly sourced: shrimp heart.
- Reworded to say what the sources say: leatherback length (usual top size, not the record), walrus, orca, bowhead and lobster age, bluefin depth, loudest animal (by recorded decibels).
- Wrong options replaced because they could be defended: the octopus «skull» (it has a cartilage capsule) and the starfish that swallows prey whole (true of some species, as the 2026-12-12 data note already said).
- The box-jellyfish question no longer says it has no brain, which answered a live question.
- The clownfish that turns female is left for the owner: true and well sourced, but maybe not for a family table.
- Dropped at the recheck: whale shark mouth width (sources conflict).

## Withheld

| Fact | Why |
|---|---|
| طول الحوت الأزرق ونبض قلبه | أرقام المصادر مختلفة (قرار سابق في DATA.md) |
| حمل حوت العنبر والأوركا والأطوم | المصادر تختلف: الأوركا 14 أو 17 أو 15–18 شهر، والأطوم 12 مقابل 13–15 |
| طول القرش الأبيض وسرعته وعدد بيض السلاحف | مدى واسع بلا رقم متفق عليه |
| عمر القرش الأبيض | NOAA وOceana: أكثر من 70 سنة، وADW وAquarium of the Pacific: حوالي 30 |
| كتم النفس عند حوت العنبر | 45 أو 60 أو 90 أو 117 دقيقة أو ساعتين |
| سرعة أبو سيف والسمكة الشراعية والماكو | أرقام مشهورة متنازع عليها (الشراعية 110 مقابل 48، الماكو 70 مقابل 32) |
| سرعة الدلفين وقفزته | 35 كم/س مقابل 29 مقاسة؛ والقفزة 4.9 أو 6 أو 7.9 متر |
| سرعة السلحفاة الجلدية | 35 كم/س في غينيس القديم مقابل 10 في القياسات |
| سرعة سلطعون الشبح | 16 كم/س مشهورة مقابل 14.4 في غينيس وأقل في المختبر |
| سرعة الأخطبوط 40 كم/س | ما لقينا لها قياس علمي |
| غوص أسد البحر | 274 مقابل 536 متر |
| عمق الاستاكوزا الأمريكية | 700 متر في NOAA وOceana مقابل 480 في ويكيبيديا |
| غوص قرش الحوت 1928 متر | موقع واحد فقط |
| عيون سلطعون حدوة الحصان (10) | موقع واحد مستقل فقط، ومصدر يقول 9 |
| عمر السلطعون الياباني 100 سنة | ما لقينا تأكيد ثاني صريح |
| عرض المانتا | 7 أو 7.9 أو 8.8 أو 9 أمتار |
| ضربات زعنفة حصان البحر | 35 مقابل 70 في الثانية |
| رمل سمكة الببغاء بالكيلو | أرقام متباعدة جدًا |
| ثعالب البحر تمسك أيدي بعض وهي نايمة | مصدر يقول نادر في الطبيعة |
| عدد مستشعرات أو أعصاب الأخطبوط في أذرعه | ثلثين في مصادر وثلاثة أخماس في بحث |
| هروب المحار المروحي بالتصفيق | موقع واحد فقط يذكره صراحة |
| نسبة دهون الحوت الأبيض (بيلوغا) | 40% تقدير، والقياس من 33 إلى 48 حسب الموسم |
| دسم حليب الفقمة المقنّعة ورضاعتها | 60% مقابل 60–70%، و4 أيام مقابل 5–12 |
| رضاعة فقمة الفيل | 28 يوم مقابل 24 |
| تصفية المحار للماي | 190 لتر رقم مختبر، والطبيعة أقل بكثير |
| قرش يمشي برا الماي | ساعة مقابل ساعتين |
| غوصة ثعلب البحر | 4 أو 5 أو 6 دقايق |
| مدة أغنية الأحدب | من 4 إلى 33 دقيقة |
| حراسة الأخطبوط العملاق لبيضه | 5 أو 6 أو 7 شهور |
| ارتفاع سمكة الشمس 4.3 متر | أكبر وحدة مقاسة 3.59 متر (المراجعة) |
| سرعة التونة 70 كم/س | رقم مشهور ما لقينا له قياس (المراجعة) |
| سرعة الحوت الأحدب | 27 مقابل 18.5 كم/س (المراجعة) |
| أكبر عمر للدلفين | 60 قديم؛ برنامج ساراسوتا سجّل 67، وهو المصدر الوحيد للرقم |
| عمق الأخطبوط العملاق | 1500 مقابل 1000 و180 متر (المراجعة) |
| عمر السلحفاة الجلدية | 50 أو أكثر، و40–45، و90 حسب المصدر (المراجعة) |
| سمكة المهرج الذكر يتحوّل لأنثى | صحيح ومصدره قوي، بس موضوعه حساس لجلسة عائلية؛ القرار للمالك (المراجعة) |
| مكان قلب الروبيان | المصدرين ضعاف، وخيار «الظهر» ينجدل عليه (المراجعة) |
| الأوركا من عائلة الدلافين | سؤال مدرسي وجوابه واضح (المراجعة) |
| أكبر سمكة في العالم | سؤال مدرسي (المراجعة) |
| عرض فم قرش الحوت | 1.5 مقابل حوالي 1.2 متر (Georgia Aquarium) |
