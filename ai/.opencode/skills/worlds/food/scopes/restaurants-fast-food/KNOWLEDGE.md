# Scope Knowledge Profile: restaurants-fast-food

> Family catalog: Food redesign (owner, 2026-12-18), `docs/content/scopes/food/REDESIGN-2026-12-18.md`. It supersedes the Gate 1 lists (2026-12-10) where they differ. Families the redesign removes or leaves out stay below as `paused`, each with its reason; do not propose them again.

## Identity / Boundaries
«مطاعمنا». سلاسل المطاعم اللي تعمل في السعودية ووجباتها المميزة: البيك، هرفي، كودو، الطازج، شاورمر، ماما نورة، ماكدونالدز، هارديز، دانكن… See SCOPE.md for the boundary.

## Strong Content Territories
- القنبلة على نوعين واضحين: (1) «وش هالمطعم؟» أو «وش هالمحل؟» بصورة مميزة للمكان أو أكلته أو منتجه بدون اسم مكتوب، و(2) «وش هالوجبة؟» بصورة أشهر طبق مميز له اسم معروف (بيق ماك، بروستد البيك، زنجر، ماك فلوري). الكافيهات تنسأل في حلا وقهوة (المالك، 2026-12-21).
- أول فرع وين؟ للسلاسل المحلية والعالمية (المؤكد بس).
- أسئلة مطاعم سهلة ويومية لـ«اقرأ خصمك»: الوجبة المشهورة لأي مطعم، تخصص السلسلة، لون الشعار أو العلبة، وفروقات يومية بسيطة بين المطاعم.
- كم عمر السلسلة أو الوجبة، بين مرساتين.
- سعر البيق ماك في دولة مقابل سعرنا.
- سعرات وجبات المطاعم المشهورة (بيق ماك، زنجر، دونات كرسبي كريم، بطاطس وسط).
- لون علبة أو كوب سلسلة معروفة.

## Weak / Boring Territories
- الأطباق العامة اللي مو لسلسلة وحدة (برقر عادي، بطاطس): انحذفت.
- شخصيات المطاعم (المسكوت): انحذفت.
- خط زمني بين مطعمين: انحذف.
- أسعار المنيو اليوم، عدد الفروع، العروض المؤقتة.
- أي سياق مقاطعة أو سياسة أو حوادث.

## Board gaps
ما فيه عائلة شغّالة لـ: لا تحرقها. هالتحدي يطلع «غير متاح» في هالسكوب على اللوحة (roadmap §3.1). لا تخترع عائلة تسدّه؛ الاقتراحات تروح للمالك.

## Items (اختبار الوضوح)

القائمة المعتمدة للسكوب من بنك البيانات (`content-sources/food/restaurants-fast-food/items.json`، 2026-12-18). العنصر اللي مو فيها ما يدخل سؤال إلا بعد مراجعة المالك. الاختبار: لو شافه 10 سعوديين من 18 إلى 35 سنة ثلاث ثواني، يعرفه 7 على الأقل.

- `chain-saudi`: البيك، هرفي، كودو، الطازج، شاورمر، ماما نورة، الرومانسية، مايسترو بيتزا، برقرايززر، بارنز، هاف مليون، د. كيف
- `chain-intl`: ماكدونالدز، كنتاكي، برجر كنج، هارديز، بيتزا هت، دومينوز، بابا جونز، ليتل سيزرز، صب واي، بوبايز، تكساس تشيكن، شيك شاك، فايف قايز، دانكن، كرسبي كريم، ستاربكس، تيم هورتنز، باسكن روبنز، سينابون، أبلبيز، تشيليز
- `item`: بروستد البيك، ثومية البيك، جمبري البيك، بيق ماك، ماك فلوري، هابي ميل، وبر، زنجر، تويستر، دونات كرسبي كريم الأصلية، شاورما صاروخ، دجاج الطازج المشوي، تيمبتس، كريزي بريد، سينابون كلاسيك

## Verified Data (المؤكد بس)

سجلات `confidence: verified` من بنك البيانات. السؤال ما يستخدم غيرها؛ `single` و`disputed` و`unverified` ما تدخل.

### أول فرع وين؟ (chain-history)

المؤكد (`facts-chains.json`).

- البيك: جدة
- هرفي: الرياض
- الطازج: مكة المكرمة
- برقرايززر: الرياض
- ماكدونالدز: سان برناردينو، كاليفورنيا
- هارديز: غرينفيل، نورث كارولاينا
- بيتزا هت: ويتشيتا، كانساس
- دومينوز: إبسيلانتي، ميشيغان
- بابا جونز: جيفرسونفيل، إنديانا
- ليتل سيزرز: غاردن سيتي، ميشيغان
- صب واي: بريدجبورت، كونيتيكت
- تكساس تشيكن: سان أنطونيو، تكساس
- شيك شاك: نيويورك (ماديسون سكوير بارك)
- فايف قايز: أرلينغتون، فرجينيا
- دانكن: كوينسي، ماساتشوستس
- كرسبي كريم: وينستون-سالم، نورث كارولاينا
- ستاربكس: سياتل (بايك بليس ماركت)
- تيم هورتنز: هاملتون، أونتاريو
- باسكن روبنز: غلينديل، كاليفورنيا
- سينابون: سي-تاك مول، فيدرال واي (قرب سياتل)، واشنطن
- أبلبيز: ديكاتور (مقاطعة ديكالب)، جورجيا
- تشيليز: دالاس، تكساس
- برجر كنج: أول فرع في السعودية الرياض 1992
- صب واي: أول فرع في السعودية الرياض 1993
- شيك شاك: أول فرع في السعودية جدة 2013

### كم عمره؟ (how-old)

السنوات المؤكدة (`facts-chains.json`): افتتاح أول فرع، أو نزول وجبة.

- البيك 1974
- هرفي 1981
- كودو 1988
- الطازج 1989
- شاورمر 1999
- برقرايززر 2009
- ماكدونالدز 1940
- هارديز 1960
- بيتزا هت 1958
- دومينوز 1960
- بابا جونز 1984
- ليتل سيزرز 1959
- صب واي 1965
- بوبايز 1972
- تكساس تشيكن 1952
- فايف قايز 1986
- دانكن 1950
- كرسبي كريم 1937
- ستاربكس 1971
- تيم هورتنز 1964
- باسكن روبنز 1945
- سينابون 1985
- أبلبيز 1980
- تشيليز 1975
- بيق ماك 1967
- ماك فلوري 1995
- هابي ميل 1979
- وبر 1957


## Family Table

Human-readable copy of the catalog below; the engine checks both agree (keys, ratings, answer modes).

| Family | Name | لا تحرقها | اقرأ خصمك | مين أقرب | القنبلة | Answer modes | Status |
|---|---|---|---|---|---|---|---|
| `dish-ingredients` | لا تحرقها: مكوّنات الطبق | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | la_tahriqha | paused |
| `food-photo` | وش هالمطعم أو الوجبة؟ | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | match | active |
| `chain-history` | أول فرع وين؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `restaurant-signature-item-open` | الوجبة من أي مطعم؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `restaurant-specialty-open` | وش تخصص المطعم؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `restaurant-brand-look-open` | لون الشعار والعلبة | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `restaurant-everyday-pick-open` | مين فيهم؟ (فروقات سهلة) | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `big-mac-index` | مؤشر البيق ماك | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | active |
| `order-position` | بين مرجعين | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | paused |
| `how-old` | كم عمره؟ | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | active |
| `restaurant-calories-open` | كم سعرة في وجبة المطعم؟ | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | active |
| `character-colour-recall` | لون الغلاف / الكوب | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | active |

## Machine-Readable Family Catalog

```akwaan-families
{
  "version": 1,
  "scope": "food.restaurants-fast-food",
  "families": [
    {
      "familyKey": "dish-ingredients",
      "name": "لا تحرقها: مكوّنات الطبق",
      "description": "وجبات المطاعم الثابتة في المنيو من سنين (بيق ماك، بيق تيستي، كوارتر باوندر…). ثماني بطاقات: خمس من المكوّنات اللي يعرف الناس الطبق فيها (معرفة عامة، مو وصفة بالمقادير)، وثلاث من طبق جار وغلط بوضوح. الإضافة اللي «تجي أحيانًا» ما تطلع بطاقة أبدًا. المحرك يركّب الطبق من سجل اعتمده المالك، والموديل ما يكتب شي. الزوايا: ساندويتش مشهور.",
      "playerSolve": "اختر من ثلاث إلى خمس بطاقات تعرف إنها في الطبق. بطاقة غلط وحدة تحرق الطبق كله.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "MEDIUM",
      "mechanicFit": {
        "la-tahriqha": "EXCELLENT",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "la_tahriqha"
      ],
      "status": "paused",
      "capacity": 25,
      "pausedReason": "«لا تحرقها» في سفرة البيت وأطباق عالمية بس (المالك، 2026-12-18): الحلا وسندويشات المطاعم ومنتجات البقالة مكوّناتها مو واضحة ولا متفق عليها. سجلات content-sources/food/restaurants-fast-food/dishes.json تبقى بدون استخدام."
    },
    {
      "familyKey": "food-photo",
      "name": "وش هالمطعم أو الوجبة؟",
      "description": "القنبلة في مطاعمنا تنقسم لثلاث قوالب حسب الصورة: (1) «وش هالمطعم؟» `which-place`: أكلة المطعم المميزة زي ما يقدّمها أو داخل المطعم، والجواب اسم السلسلة؛ (2) «وش هالمحل؟» `shop`: محلات الدونات والآيس كريم والسينامون (دانكن، كرسبي كريم، باسكن روبنز، سينابون) بمنتجها المميز زي ما تبيعه أو شكل المحل من داخل؛ (3) «وش هالوجبة؟» `signature-dish`: أشهر طبق مميز له اسم معروف (بيق ماك، بروستد البيك، مسحب البيك، زنجر، تويستر، وبر، ماك فلوري، شاورما صاروخ، كريزي بريد)، والجواب اسم الوجبة. ممنوع «وش هالوجبة» على آيس كريم أو دونات، وممنوع سكوب آيس كريم عادي أو برقر عادي ما له اسم مميز. الكافيهات (ستاربكس، تيم هورتنز، بارنز، هاف مليون، د. كيف) مو هنا: تنسأل في حلا وقهوة (المالك، 2026-12-21). بحياد: لا مقاطعة ولا سياسة. صورة فوتوغرافية احترافية عالية الدقة وواضحة جداً وشهية بدون أي اسم أو شعار أو منيو مكتوب (D-013)، تحمل مصدرها وادعاء مكتوب بما تعرضه (D-116). الإجابات المقبولة بالعربي وكتابته الشائعة وبالإنجليزي إذا كان معروف به (D-124). اختبار الوضوح: لو شافها 10 سعوديين من 18 إلى 35 سنة ثلاث ثواني، يعرفها 7 على الأقل؛ وإلا ما تدخل. ما فيه صور مختارة بيد المالك لهالعائلة (المالك، 2026-12-21: «ماابغى الصور تنضاف للمحرك ، ابغى المحرك يبحث عن الصوره المناسبه»): المحرك يوزّع العناصر من القائمة (content-sources/food/restaurants-fast-food/bomb-pictures.json، كل عنصر له نوعه `variant` وسؤاله وأسماؤه) على الأسئلة، ويبحث بنفسه عن صورة احترافية لكل عنصر من اسمه ونوع الصورة، ويشوف كل صورة قبل ما يركّبها: تنرفض إذا فيها الاسم أو الشعار مكتوب، أو إذا ما فيها شي مميز للمكان أو الطبق (سكوب آيس كريم عادي، دونات عادية، شعار لحاله، لافتة باسم المحل). إذا خلصت القائمة يكمل بالبحث، بس الجواب لازم يكون من القائمة ويُقبل بأسمائه كلها، والصورة اللي مبحوث عنها باسم عنصر ثاني من القائمة تنرفض. السينامون رول والدونات العادية (مو كسلسلة) في حلا وقهوة.",
      "playerSolve": "تعرّف على المطعم أو المحل أو الوجبة المشهورة في الصورة خلال ثانيتين وقل اسمها.",
      "modality": "image",
      "evidenceType": "image",
      "scalability": "HIGH",
      "mechanicFit": {
        "la-tahriqha": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "EXCELLENT",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "match"
      ],
      "status": "active",
      "variants": [
        {
          "key": "which-place",
          "name": "وش هالمطعم؟",
          "brief": "صورة مميزة لمطعم معروف في السعودية بدون اسم مكتوب: أكلته المميزة زي ما يقدّمها، أو داخل المطعم. الجواب اسم السلسلة (مثل: البيك، هرفي، كودو، الطازج، ماكدونالدز، كنتاكي، برجر كنج، بيتزا هت). ممنوع الشعار لحاله أو اللافتة.",
          "prompt": "وش هالمطعم؟"
        },
        {
          "key": "shop",
          "name": "وش هالمحل؟",
          "brief": "محل دونات أو آيس كريم أو سينامون معروف (دانكن، كرسبي كريم، باسكن روبنز، سينابون): منتجه المميز زي ما يبيعه أو شكل المحل من داخل، بدون اسم مكتوب. ممنوع دونات عادية أو سكوب عادي ما يبين منه المحل. الجواب اسم المحل.",
          "prompt": "وش هالمحل؟"
        },
        {
          "key": "signature-dish",
          "name": "وش هالوجبة؟",
          "brief": "صورة فوتوغرافية احترافية لأشهر طبق أو صنف مميز له اسم خاص يعرفه الكل في السعودية (بيق ماك، ماك فلوري، وبر، زنجر، تويستر، بروستد البيك، مسحب البيك، شاورما صاروخ، كريزي بريد)، بدون علبة أو شعار مكتوب. ممنوع سكوب آيس كريم عادي أو كوب قهوة عادي أو سينامون رول (هذا في حلا وقهوة). الجواب هو اسم الوجبة/الصنف نفسه.",
          "prompt": "وش هالوجبة؟"
        }
      ]
    },
    {
      "familyKey": "chain-history",
      "name": "أول فرع وين؟",
      "description": "المدينة اللي فتح فيها أول فرع لسلسلة تعمل في السعودية (البيك ← جدة، هرفي ← الرياض، الطازج ← مكة المكرمة، ماكدونالدز ← سان برناردينو)، أو أول فرع لها في السعودية. من سجلات Data المؤكدة بس (facts-chains.json)؛ أول فرع للبيك في الرياض عليه خلاف فما يدخل. الخيارات مدن من نفس البلد. بحياد: لا مقاطعة ولا سياسة ولا حوادث.",
      "playerSolve": "اللي عاش افتتاح الفرع يتذكر، والباقي يتصنّع.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "MEDIUM",
      "mechanicFit": {
        "la-tahriqha": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "status": "active",
      "variants": [
        {
          "key": "first-branch",
          "name": "أول فرع",
          "brief": "«{مطعم} أول فرع له كان في أي مدينة؟»"
        },
        {
          "key": "first-saudi-branch",
          "name": "أول فرع عندنا",
          "brief": "«{مطعم} أول فرع له في السعودية كان في أي مدينة؟»"
        }
      ],
      "capacity": 25
    },
    {
      "familyKey": "restaurant-signature-item-open",
      "name": "الوجبة من أي مطعم؟",
      "description": "سؤال سهل ومباشر يربط وجبة أو صنف مشهور جداً بسلسلة المطاعم اللي تشتهر به في السعودية (مثل: الوبر ← برجر كنج، البيق ماك أو ماك فلوري ← ماكدونالدز، زنجر أو تويستر ← كنتاكي، تيمبتس ← تيم هورتنز، كريزي بريد ← ليتل سيزرز، ثومية وبروستد ← البيك). ممنوع العروض المؤقتة أو الأسعار أو السياق السياسي والمقاطعة. الخيارات الأربعة سلاسل معروفة وإجابة واحدة صحيحة بلا خلاف.",
      "playerSolve": "اربط الوجبة المشهورة بالمطعم اللي تشتهر فيه.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "HIGH",
      "mechanicFit": {
        "la-tahriqha": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "status": "active",
      "variants": [
        {
          "key": "item-to-chain",
          "name": "الوجبة ← المطعم",
          "brief": "«وجبة {وجبة مشهورة} تشتهر في أي مطعم؟» (الوبر ← برجر كنج، زنجر ← كنتاكي)"
        },
        {
          "key": "chain-to-item",
          "name": "المطعم ← الوجبة",
          "brief": "«أي وجبة من هذولا من منيو {مطعم} المشهور؟»"
        }
      ]
    },
    {
      "familyKey": "restaurant-specialty-open",
      "name": "وش تخصص المطعم؟",
      "description": "سؤال سهل وبسيط عن التخصص الأساسي أو الشيء اللي تشتهر فيه سلسلة مطاعم أو قهوة معروفة في السعودية (مثل: سينابون ← لفائف القرفة، باسكن روبنز ← آيس كريم، الرومانسية ← أكلات شعبية وكبسة، كرسبي كريم ← دونات، صب واي ← ساندويتشات تختار مكوناتها قدامك). بحياد تام بدون سياسة أو مقاطعة أو أسعار.",
      "playerSolve": "تذكّر وش يقدّم هالمطعم بشكل أساسي واختر الإجابة الصح.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "HIGH",
      "mechanicFit": {
        "la-tahriqha": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "status": "active",
      "variants": [
        {
          "key": "core-specialty",
          "name": "تخصص السلسلة",
          "brief": "«سلسلة {مطعم} تشتهر أساساً بأي نوع أكل أو مشروب؟»"
        }
      ]
    },
    {
      "familyKey": "restaurant-brand-look-open",
      "name": "لون الشعار والعلبة",
      "description": "سؤال سهل وبصري من الذاكرة اليومية عن لون شعار أو علامة مميّزة واضحة لسلسلة مطاعم معروفة في السعودية (مثل: التاج في شعار برجر كنج، حرف M الذهبي في ماكدونالدز، الرقم 31 في شعار باسكن روبنز، ألوان شعار دانكن البرتقالي والوردي). ممنوع أسئلة شخصيات المطاعم (المسكوت) لأنها محذوفة من التصميم، وبحياد تام بدون مقاطعة أو سياسة.",
      "playerSolve": "تخيّل لوحة المطعم أو علبته واختر التفاصيل الصح.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "HIGH",
      "mechanicFit": {
        "la-tahriqha": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "status": "active",
      "variants": [
        {
          "key": "logo-and-colors",
          "name": "الشعار والألوان",
          "brief": "«وش اللون أو الرمز المشهور في شعار {مطعم}؟» (التاج ← برجر كنج، الرقم 31 ← باسكن روبنز)"
        }
      ]
    },
    {
      "familyKey": "restaurant-everyday-pick-open",
      "name": "مين فيهم؟ (فروقات سهلة)",
      "description": "مقارنة سهلة وممتعة بين 4 سلاسل مطاعم أو قهوة تعمل في السعودية، وواحدة بس ينطبق عليها الوصف اليومي البسيط (مثل: أي مطعم من هذولا سعودي الأصل؟ ← البيك أو هرفي أو كودو أو الطازج؛ أي سلسلة قهوة كندية الأصل؟ ← تيم هورتنز؛ أي مطعم مشهور بإنك تختار خبزك وإضافاتك بنفسك؟ ← صب واي). ممنوع عدد الفروع أو الأسعار المتغيرة أو أي سياق مقاطعة أو سياسة.",
      "playerSolve": "فرّق بين السلاسل المعروفة واختر المطعم الوحيد اللي ينطبق عليه الوصف.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "HIGH",
      "mechanicFit": {
        "la-tahriqha": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "status": "active",
      "variants": [
        {
          "key": "which-chain",
          "name": "أي مطعم فيهم؟",
          "brief": "«أي مطعم من هذولا ينطبق عليه {وصف بسيط ومشهور}؟»"
        }
      ]
    },
    {
      "familyKey": "big-mac-index",
      "name": "مؤشر البيق ماك",
      "description": "سعر البيق ماك في دولة بالريال، مثبّت بتاريخ المؤشر (The Economist big-mac-data، ترخيص MIT). سعرنا مرساة في السؤال. السعر والتاريخ في السؤال دائمًا (D-005). آخر إصدار لكل دولة، ودول معروفة فقط (المحرك يحددها)، والدولة اللي سعرها نفس سعرنا ما تدخل لأن المرساة تكشف الجواب. مصدر واحد معتبر (The Economist) يكفي في الأكل.",
      "playerSolve": "ابدأ من سعرنا («أغلى منا أكيد، بكم؟») وقدّر.",
      "modality": "numeric-estimation",
      "evidenceType": "none",
      "closestSliderMode": "numeric-range",
      "scalability": "MEDIUM",
      "mechanicFit": {
        "la-tahriqha": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "status": "active",
      "variants": [
        {
          "key": "price-in-country",
          "name": "سعره في دولة",
          "brief": "«البيق ماك عندنا بـ{سعر} ريال. كم سعره في {دولة} بالريال؟ ({شهر سنة})»",
          "closestSliderMode": "numeric-range"
        }
      ],
      "capacity": 30
    },
    {
      "familyKey": "order-position",
      "name": "بين مرجعين",
      "description": "موضع افتتاح أول فرع لسلسلة، أو نزول وجبة، بين حدثين معروفين. بدون أرقام في السؤال؛ السنة والمرساتان من مصدرين يسجلها Data.",
      "playerSolve": "ثبّت المرساتين على طرفي الخط ثم قدّر الموضع الصحيح بينهما.",
      "modality": "position-estimation",
      "evidenceType": "none",
      "closestSliderMode": "between-anchors",
      "scalability": "MEDIUM",
      "mechanicFit": {
        "la-tahriqha": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "status": "paused",
      "variants": [
        {
          "key": "timeline-anchors",
          "name": "خط زمني بين مرساتين",
          "brief": "«وين يجي أول فرع هرفي، بين “البيك يبدأ في جدة” و“أول فرع شاورمر”؟»",
          "closestSliderMode": "between-anchors"
        }
      ],
      "capacity": 40,
      "pausedReason": "حذفها المالك في تصميم الطعام 2026-12-18 («خط زمني بين مطعمين» في قائمة المحذوف، docs/content/scopes/food/REDESIGN-2026-12-18.md). لا تُقترح من جديد باسم ثاني. يحل محلها «كم عمره؟» (how-old) بمرساتين من خارج المطاعم."
    },
    {
      "familyKey": "how-old",
      "name": "كم عمره؟",
      "description": "سنة افتتاح أو نزول سلسلة مطاعم تعمل في السعودية أو وجبتها المميزة يحطها اللاعبون على خط بين مرساتين. الجواب سنة من سجلات Data المؤكدة (verified) بس، واللي عليه خلاف أو من مصدر واحد ما يدخل. المرساتان حدثان أو منتجان يعرف الكل سنتهم بلا خلاف، وما يكونون مطعمين (الخط الزمني بين مطعمين محذوف). بدون أرقام في السؤال. بحياد: لا مقاطعة ولا سياسة ولا حوادث.",
      "playerSolve": "ثبّت المرساتين على طرفي الخط ثم قدّر وين تجي السنة بينهما.",
      "modality": "position-estimation",
      "evidenceType": "none",
      "closestSliderMode": "between-anchors",
      "scalability": "MEDIUM",
      "mechanicFit": {
        "la-tahriqha": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "closest": "EXCELLENT",
        "bomb": "DO_NOT_FORCE"
      },
      "answerModes": [
        "closest"
      ],
      "status": "active",
      "variants": [
        {
          "key": "year-between-anchors",
          "name": "السنة بين مرساتين",
          "brief": "«وين يجي افتتاح أول هرفي؟» بين مرساتين معروفتين ما هم مطاعم، والجواب 1981",
          "closestSliderMode": "between-anchors"
        }
      ],
      "capacity": 25
    },
    {
      "familyKey": "restaurant-calories-open",
      "name": "كم سعرة في وجبة المطعم؟",
      "description": "تخمين عدد السعرات الحرارية التقريبي في وجبة أو ساندويتش أو صنف مشهور جداً من سلاسل المطاعم العاملة في السعودية (مثل: ساندويتش بيق ماك، ساندويتش وبر، ساندويتش زنجر، دونات كرسبي كريم الأصلية، بطاطس وسط من ماكدونالدز، سينابون كلاسيك). الصنف والحجم لازم يكونوا محددين بوضوح في السؤال والأرقام من الجداول الغذائية الرسمية للسلاسل. بحياد تام بدون مقاطعة أو سياسة أو أسعار.",
      "playerSolve": "قدّر السعرات الحرارية في الوجبة المشهورة واختر أقرب رقم.",
      "modality": "numeric-estimation",
      "evidenceType": "none",
      "closestSliderMode": "numeric-range",
      "scalability": "HIGH",
      "mechanicFit": {
        "la-tahriqha": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "status": "active",
      "variants": [
        {
          "key": "menu-item-calories",
          "name": "سعرات صنف من المنيو",
          "brief": "«كم سعرة حرارية تقريباً في {صنف مشهور وحجمه} من {مطعم}؟» (بيق ماك، دونات كرسبي كريم الأصلية)",
          "closestSliderMode": "numeric-range"
        }
      ]
    },
    {
      "familyKey": "character-colour-recall",
      "name": "لون الغلاف / الكوب",
      "description": "تُعرض صورة حقيقية يجيبها المحرك فيها علبة أو كيس أو كوب سلسلة مطاعم تعمل في السعودية، ثم تتحول أبيض وأسود، ويختار اللاعبون درجة لونها الغالب على دائرة الألوان 0..360°. السؤال يسمّي الشي بالضبط («تذكّر لون كوب ستاربكس»، «تذكّر لون علبة وجبة البيك»)، والصورة فيها هذا الشي وحده، ولونه الغالب واحد ومشبّع ويملأه. ممنوع الأسود والأبيض والرمادي والبني والبيج والفضي (المحرك يرفضها)، وممنوع ذكر اسم اللون في السؤال. الدرجة الصحيحة يقيسها المحرك من الصورة المجلوبة نفسها، مو من ذاكرة الموديل ولا من ملف ألوان (D-134): إذا ما قدر يقيسها، السؤال يسقط. العلبة أو الكوب بشكله الحالي الثابت من سنين. بحياد: لا مقاطعة ولا سياسة.",
      "playerSolve": "ثبّت لون القطعة المسمّاة في الصورة قبل ما تتحول أبيض وأسود، ثم اختر أقرب درجة لها على دائرة الألوان.",
      "modality": "image",
      "evidenceType": "image",
      "closestSliderMode": "colour-hue",
      "scalability": "HIGH",
      "mechanicFit": {
        "la-tahriqha": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "status": "active",
      "variants": [
        {
          "key": "brand-packaging",
          "name": "لون العلبة أو الكوب",
          "brief": "علبة أو كيس أو كوب سلسلة معروفة، والقطعة هي لونه الغالب",
          "closestSliderMode": "colour-hue"
        }
      ]
    }
  ]
}
```
