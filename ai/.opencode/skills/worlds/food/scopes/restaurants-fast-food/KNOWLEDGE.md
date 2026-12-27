# Scope Knowledge Profile: restaurants-fast-food

> Family catalog: Food redesign (owner, 2026-12-18), `docs/content/scopes/food/REDESIGN-2026-12-18.md`. It supersedes the Gate 1 lists (2026-12-10) where they differ. Families the redesign removes or leaves out stay below as `paused`, each with its reason; do not propose them again.

## Identity / Boundaries
«مطاعمنا». سلاسل المطاعم اللي تعمل في السعودية ووجباتها المميزة: البيك، هرفي، كودو، الطازج، شاورمر، ماما نورة، ماكدونالدز، هارديز، دانكن… See SCOPE.md for the boundary.

## Strong Content Territories
- القنبلة على نوعين واضحين: (1) «وش هالمطعم؟» أو «وش هالمحل؟» بصورة مميزة للمكان أو أكلته أو منتجه بدون اسم مكتوب، و(2) «وش هالوجبة؟» بصورة أشهر طبق مميز له اسم معروف (بيق ماك، بروستد البيك، زنجر، ماك فلوري). الكافيهات تنسأل في حلا وقهوة (المالك، 2026-12-21).
- أول فرع وين؟ للسلاسل المحلية والعالمية (المؤكد بس).
- أسئلة مطاعم سهلة ويومية لـ«اقرأ خصمك»: الوجبة المشهورة لأي مطعم، تخصص السلسلة، لون الشعار أو العلبة، وفروقات يومية بسيطة بين المطاعم.
- «من المنيو» (المالك، 2026-12-22): شي طلبه الناس أو شافوه وترددوا فيه: كم قطعة، وش اللي مو فيه، وش جواته أو وش هو. اسم السلسلة في السؤال. البنوك في `menu-inside.json` و`menu-count.json`.
- كم عمر السلسلة أو الوجبة، بين مرساتين.
- سعر البيق ماك في دولة مقابل سعرنا.
- سعرات وجبات المطاعم المشهورة (بيق ماك، زنجر، دونات كرسبي كريم، بطاطس وسط).
- لون علبة أو كوب سلسلة معروفة.

## Weak / Boring Territories
- الأطباق العامة اللي مو لسلسلة وحدة (برقر عادي، بطاطس): انحذفت.
- شخصيات المطاعم (المسكوت): انحذفت.
- خط زمني بين مطعمين: انحذف.
- أسعار المنيو اليوم، عدد الفروع، العروض المؤقتة والأصناف الموسمية.
- أصل الأكلة ومقاديرها و«وش يصير لو؟»: رفضها المالك (2026-12-22)، «الأكل صار تغليف».
- «من أي منيو؟» لاسم عام (ميكاتو، سبانش لاتيه): له أكثر من جواب.
- أي سياق مقاطعة أو سياسة أو حوادث.

## Board gaps
ما فيه عائلة شغّالة لـ: لا تحرقها. هالتحدي يطلع «غير متاح» في هالسكوب على اللوحة (roadmap §3.1). لا تخترع عائلة تسدّه؛ الاقتراحات تروح للمالك.

## Items (اختبار الوضوح)

القائمة المعتمدة للسكوب من بنك البيانات (`content-sources/food/restaurants-fast-food/items.json`، 2026-12-18). العنصر اللي مو فيها ما يدخل سؤال إلا بعد مراجعة المالك. الاختبار: لو شافه 10 سعوديين من 18 إلى 35 سنة ثلاث ثواني، يعرفه 7 على الأقل.

- `chain-saudi`: البيك، هرفي، كودو، الطازج، شاورمر، ماما نورة، الرومانسية، مايسترو بيتزا، برقرايززر، بارنز، هاف مليون، د. كيف
- `chain-intl`: ماكدونالدز، كنتاكي، برجر كنج، هارديز، بيتزا هت، دومينوز، بابا جونز، ليتل سيزرز، صب واي، بوبايز، تكساس تشيكن، شيك شاك، فايف قايز، دانكن، كرسبي كريم، ستاربكس، تيم هورتنز، باسكن روبنز، سينابون، أبلبيز، تشيليز
- `item`: بروستد البيك، ثومية البيك، جمبري البيك، بيق ماك، ماك فلوري، هابي ميل، وبر، زنجر، تويستر، دونات كرسبي كريم الأصلية، شاورما صاروخ، دجاج الطازج المشوي، تيمبتس، كريزي بريد، سينابون كلاسيك
- «من المنيو» (المالك، 2026-12-22): الصنف في `menu-inside` و`menu-count` يكون من منيو السلسلة الرسمي في السعودية وموجود في بنكه، حتى لو مو في قائمة العناصر هذي.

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
| `chain-history` | أول فرع وين؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | paused |
| `restaurant-signature-item-open` | الوجبة من أي مطعم؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `restaurant-specialty-open` | وش تخصص المطعم؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `restaurant-brand-look-open` | لون الشعار والعلبة | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `restaurant-everyday-pick-open` | مين فيهم؟ (فروقات سهلة) | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `big-mac-index` | مؤشر البيق ماك | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | paused |
| `order-position` | بين مرجعين | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | paused |
| `how-old` | كم عمره؟ | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | paused |
| `restaurant-calories-open` | كم سعرة في وجبة المطعم؟ | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | paused |
| `character-colour-recall` | لون الغلاف / الكوب | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | active |
| `menu-inside` | من المنيو: وش فيه؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `menu-count` | من المنيو: كم فيه؟ | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | active |
| `how-many-in-it` | كم وحدة فيها؟ | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | active |
| `goes-with` | وش يجي معها؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `restaurant-logo` | شعار مين؟ | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | match | active |
| `food-call-mimic` | نداءات الأكل | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | paused |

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
      "status": "paused",
      "pausedReason": "Owner review 2026-12-26: كتبت «ممل»، ومدينة أول فرع ما تهم أحد.",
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
      "description": "سؤال سهل وبصري من الذاكرة اليومية عن لون شعار أو علامة مميّزة واضحة لسلسلة مطاعم معروفة في السعودية (مثل: التاج في شعار برجر كنج، حرف M الذهبي في ماكدونالدز، الرقم 31 في شعار باسكن روبنز، ألوان شعار دانكن البرتقالي والوردي). ممنوع أسئلة شخصيات المطاعم (المسكوت) لأنها محذوفة من التصميم، وبحياد تام بدون مقاطعة أو سياسة. ارفع الصعوبة شوي: ممنوع لون شعار يعرفه كل طفل مثل ماكدونالدز. اسأل عن تفصيلة نشوفها كثير وما ننتبه لها، مثل اللون الثاني في الشعار أو شكله.",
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
      "description": "مقارنة سهلة وممتعة بين 4 سلاسل مطاعم أو قهوة تعمل في السعودية، وواحدة بس ينطبق عليها الوصف اليومي البسيط (مثل: أي مطعم من هذولا سعودي الأصل؟ ← البيك أو هرفي أو كودو أو الطازج؛ أي سلسلة قهوة كندية الأصل؟ ← تيم هورتنز؛ أي مطعم مشهور بإنك تختار خبزك وإضافاتك بنفسك؟ ← صب واي). ممنوع عدد الفروع أو الأسعار المتغيرة أو أي سياق مقاطعة أو سياسة. السؤال جملة وحدة مباشرة من 9 كلمات بالكثير، بدون قصة ولا مقدمة. الشكل: «مين فيهم…؟».",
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
      "status": "paused",
      "pausedReason": "Owner review 2026-12-26: تخمين أسعار بس.",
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
      "status": "paused",
      "pausedReason": "Owner review 2026-12-26: خط زمني، وكنت حاذفه من تصميم الأكل.",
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
      "status": "paused",
      "pausedReason": "Owner review 2026-12-26: سعرات وأرقام تغذية. تحسها درس مو لعبة.",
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
    },
    {
      "familyKey": "menu-inside",
      "name": "من المنيو: وش فيه؟",
      "description": "شي طلبته أو شفته بنفسك في منيو سلسلة معروفة وتتردد فيه: وش اللي مو في الصنف، وش جواته، أو وش بيجيك لو طلبته. اسم المطعم مكتوب في السؤال، فما نسأل «من أي منيو؟»؛ ربط الصنف بالسلسلة مكانه العائلات الثانية. ممنوع الأسعار والسعرات والعروض والأصناف الموسمية. السؤال وجوابه من bank بالحرف (content-sources/food/restaurants-fast-food/menu-inside.json).",
      "playerSolve": "تتذكر آخر مرة طلبت الصنف وتقرر وش كان فيه",
      "modality": "text",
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
      "evidenceType": "none",
      "variants": [
        {
          "key": "not-in-it",
          "name": "وش اللي مو فيه؟",
          "brief": "صنف أو منيو سلسلة مسمّاة، ووحدة من الأربع مو موجودة فيه؛ السؤال والخيارات من bank بالحرف.",
          "evidenceType": "none",
          "capacity": 7
        },
        {
          "key": "whats-inside",
          "name": "وش جواته؟",
          "brief": "المكوّن أو الصوص أو الخبز اللي يجي في صنف مسمّى؛ السؤال والخيارات من bank بالحرف.",
          "evidenceType": "none",
          "capacity": 7
        },
        {
          "key": "what-is-it",
          "name": "وش هو / وش عندهم؟",
          "brief": "وش بيجيك لو طلبت الصنف، أو أي صنف تلقاه فعلًا عند السلسلة؛ السؤال والخيارات من bank بالحرف.",
          "evidenceType": "none",
          "capacity": 5
        }
      ],
      "bank": [
        {
          "key": "mcd-big-mac-not",
          "variant": "not-in-it",
          "difficulty": "medium",
          "brief": "McDonald's Big Mac in Saudi Arabia has lettuce, onions and pickles but no tomato. (sources in content-sources/food/restaurants-fast-food/menu-inside.json). Text question, no picture.",
          "subject": [
            "McDonald's",
            "Big Mac"
          ],
          "readings": [
            {
              "source": "McDonald's Saudi Arabia",
              "url": "https://www.mcdonalds.com/sa/en-sa/riyadh/product/big-mac.html",
              "quote": "American cheese, shredded lettuce, onions and pickles top it off"
            }
          ],
          "prompt": "أي إضافة من هذي مو موجودة في البيج ماك؟",
          "options": [
            "طماطم",
            "بصل",
            "مخلل",
            "خس"
          ],
          "reasons": [
            "البصل من مكوناته",
            "المخلل من مكوناته",
            "الخس من مكوناته"
          ]
        },
        {
          "key": "baik-ice-cream-not",
          "variant": "not-in-it",
          "difficulty": "medium",
          "brief": "ALBAIK sells strawberry, chocolate and vanilla ice cream, and no mango. (sources in content-sources/food/restaurants-fast-food/menu-inside.json). Text question, no picture.",
          "subject": [
            "ALBAIK",
            "ice cream"
          ],
          "readings": [
            {
              "source": "ALBAIK",
              "url": "https://www.albaik.com/menu",
              "quote": "Chocolate Ice Cream | Strawberry Ice Cream | Vanilla Ice Cream"
            }
          ],
          "prompt": "أي نكهة آيس كريم ما تلقاها في البيك؟",
          "options": [
            "مانجو",
            "فراولة",
            "فانيلا",
            "شوكولاتة"
          ],
          "reasons": [
            "الفراولة في منيو البيك",
            "الفانيلا في منيو البيك",
            "الشوكولاتة في منيو البيك"
          ]
        },
        {
          "key": "baik-soda-not",
          "variant": "not-in-it",
          "difficulty": "medium",
          "brief": "ALBAIK serves Pepsi, Seven Up, Mirinda and Shani, not Coca-Cola. (sources in content-sources/food/restaurants-fast-food/menu-inside.json). Text question, no picture.",
          "subject": [
            "ALBAIK",
            "soft drinks"
          ],
          "readings": [
            {
              "source": "ALBAIK",
              "url": "https://www.albaik.com/menu",
              "quote": "Pepsi | Pepsi - Diet | Seven Up | Mirinda | Mirinda-Citrus | … | Shani | Seven Up Diet"
            }
          ],
          "prompt": "أي مشروب غازي ما تلقاه في البيك؟",
          "options": [
            "كوكاكولا",
            "سفن أب",
            "ميرندا",
            "شاني"
          ],
          "reasons": [
            "السفن أب في منيو البيك",
            "الميرندا في منيو البيك",
            "الشاني في منيو البيك"
          ]
        },
        {
          "key": "baik-sauce-not",
          "variant": "not-in-it",
          "difficulty": "medium",
          "brief": "ALBAIK lists garlic, cocktail, tahina and nugget sauces, and no ranch. (sources in content-sources/food/restaurants-fast-food/menu-inside.json). Text question, no picture.",
          "subject": [
            "ALBAIK",
            "sauces"
          ],
          "readings": [
            {
              "source": "ALBAIK",
              "url": "https://www.albaik.com/menu",
              "quote": "Tahina Sauce | Cocktail Sauce | Nugget Sauce | Garlic Sauce"
            }
          ],
          "prompt": "أي صوص من هذي مو في منيو البيك؟",
          "options": [
            "رانش",
            "كوكتيل",
            "طحينة",
            "ثوم"
          ],
          "reasons": [
            "صوص الكوكتيل في منيو البيك",
            "صوص الطحينة في منيو البيك",
            "صوص الثوم في منيو البيك"
          ]
        },
        {
          "key": "pj-garden-not",
          "variant": "not-in-it",
          "difficulty": "medium",
          "brief": "Papa Johns' Garden Special vegetable pizza has tomatoes, mushrooms, olives, peppers and onions, and no corn. (sources in content-sources/food/restaurants-fast-food/menu-inside.json). Text question, no picture.",
          "subject": [
            "Papa Johns",
            "Garden Special"
          ],
          "readings": [
            {
              "source": "Papa Johns Saudi Arabia",
              "url": "https://www.papajohns.sa/ar/menu",
              "quote": "الحديقة الخاصة | طماطم طازجة, فطر طازج, زيتون اسود, فلفل اخضر مع بصل و صوص بيتزا"
            },
            {
              "source": "Papa Johns Saudi Arabia",
              "url": "https://www.papajohns.sa/menu",
              "quote": "Garden Special | loaded with tomatoes, mushrooms, black olives, green peppers and onions"
            }
          ],
          "prompt": "بيتزا الخضار «الحديقة الخاصة» (جاردن سبيشل) من بابا جونز، وش اللي مو فيها؟",
          "options": [
            "ذرة",
            "فطر",
            "زيتون",
            "فلفل أخضر"
          ],
          "reasons": [
            "الفطر من مكوناتها",
            "الزيتون الأسود من مكوناتها",
            "الفلفل الأخضر من مكوناتها"
          ]
        },
        {
          "key": "noura-juice-not",
          "variant": "not-in-it",
          "difficulty": "medium",
          "brief": "Mama Noura's juice list has melon, carrot and kiwi, and no watermelon. (sources in content-sources/food/restaurants-fast-food/menu-inside.json). Text question, no picture.",
          "subject": [
            "Mama Noura",
            "juices"
          ],
          "readings": [
            {
              "source": "Mama Noura",
              "url": "https://mamanoura.com/menu",
              "quote": "عصير الكيوي | عصير الأناناس | عصير الجريب فروت | عصير الشمام | عصير الجزر | عصير الموز بالحليب | عصير الأفوكادو"
            }
          ],
          "prompt": "أي عصير ما تلقاه في منيو ماما نورة؟",
          "options": [
            "بطيخ",
            "جزر",
            "كيوي",
            "شمام"
          ],
          "reasons": [
            "عصير الجزر في المنيو",
            "عصير الكيوي في المنيو",
            "عصير الشمام في المنيو"
          ]
        },
        {
          "key": "shawarmer-saji-not",
          "variant": "not-in-it",
          "difficulty": "medium",
          "brief": "Shawarmer's Saji has fries, pickles and mutawam sauce, and no lettuce. (sources in content-sources/food/restaurants-fast-food/menu-inside.json). Text question, no picture.",
          "subject": [
            "Shawarmer",
            "Saji"
          ],
          "readings": [
            {
              "source": "Shawarmer",
              "url": "https://shawarmer.com/en",
              "quote": "Saji | Chicken shawarma in saji bread with fries, pickles, and mutawam sauce"
            }
          ],
          "prompt": "«صاجي» من شاورمر، وش اللي مو موجود جوا اللفة؟",
          "options": [
            "خس",
            "بطاطس",
            "مخلل",
            "صوص ثوم"
          ],
          "reasons": [
            "البطاطس داخل اللفة",
            "المخلل داخل اللفة",
            "صوص المتوم داخل اللفة"
          ]
        },
        {
          "key": "mcd-arabia-sauce",
          "variant": "whats-inside",
          "difficulty": "easy",
          "brief": "McDonald's Chicken McArabia comes with garlic sauce. (sources in content-sources/food/restaurants-fast-food/menu-inside.json). Text question, no picture.",
          "subject": [
            "McDonald's",
            "Chicken McArabia"
          ],
          "readings": [
            {
              "source": "McDonald's Saudi Arabia",
              "url": "https://www.mcdonalds.com/sa/en-sa/jeddah/product/mcarabia-chicken.html",
              "quote": "Two Halal grilled chicken patties with lettuce, tomatoes, onions and flavorful garlic sauce held together by Arabic bread"
            }
          ],
          "prompt": "وش الصوص اللي يجي في «ماك أرابيا تشيكن»؟",
          "options": [
            "صوص ثوم",
            "طحينة",
            "باربكيو",
            "هني ماسترد"
          ],
          "reasons": [
            "يجي مع الشاورما، مو مع الماك أرابيا",
            "صوص تغميس، مو صوص الماك أرابيا",
            "صوص تغميس، مو صوص الماك أرابيا"
          ]
        },
        {
          "key": "mcd-filet-cheese",
          "variant": "whats-inside",
          "difficulty": "medium",
          "brief": "McDonald's Filet-O-Fish has cheddar cheese with the fish and tartar sauce. (sources in content-sources/food/restaurants-fast-food/menu-inside.json). Text question, no picture.",
          "subject": [
            "McDonald's",
            "Filet-O-Fish"
          ],
          "readings": [
            {
              "source": "McDonald's Saudi Arabia",
              "url": "https://www.mcdonalds.com/sa/en-sa/riyadh/product/filet-o-fish.html",
              "quote": "topped with processed cheddar cheese and tangy tartar sauce on a fresh bun"
            }
          ],
          "prompt": "فتحت ساندوتش «فيليه أو فيش» من ماكدونالدز. وش بتلقى مع السمك والصوص؟",
          "options": [
            "شريحة جبن",
            "خس",
            "طماطم",
            "كول سلو"
          ],
          "reasons": [
            "ما فيه خس",
            "ما فيه طماطم",
            "ما فيه كول سلو"
          ]
        },
        {
          "key": "cinnabon-frosting",
          "variant": "whats-inside",
          "difficulty": "medium",
          "brief": "Cinnabon's white frosting is cream cheese frosting. (sources in content-sources/food/restaurants-fast-food/menu-inside.json). Text question, no picture.",
          "subject": [
            "Cinnabon",
            "MiniBon"
          ],
          "readings": [
            {
              "source": "Cinnabon Saudi Arabia",
              "url": "https://cinnabon-ksa.com/bakery-menu/",
              "quote": "oven-fresh with Cinnabon Makara® Cinnamon and signature cream cheese frosting"
            }
          ],
          "prompt": "الكريمة البيضا اللي فوق رول سينابون، وش أساسها؟",
          "options": [
            "جبن كريمي",
            "مارشميلو",
            "شوكولاتة بيضا",
            "حليب مكثف"
          ],
          "reasons": [
            "قوامها يشبهه، بس مو منه",
            "لونها يشبهها، بس مو منها",
            "حلاوتها تشبهه، بس مو منه"
          ]
        },
        {
          "key": "pj-hawaiian-meat",
          "variant": "whats-inside",
          "difficulty": "medium",
          "brief": "Papa Johns' Hawaiian pizza in Saudi Arabia is pineapple with smoked turkey. (sources in content-sources/food/restaurants-fast-food/menu-inside.json). Text question, no picture.",
          "subject": [
            "Papa Johns",
            "Hawaiian"
          ],
          "readings": [
            {
              "source": "Papa Johns Saudi Arabia",
              "url": "https://www.papajohns.sa/ar/menu",
              "quote": "هاوايان | تركي مدخن مع الاناناس"
            },
            {
              "source": "Papa Johns Saudi Arabia",
              "url": "https://www.papajohns.sa/menu",
              "quote": "Hawaiian | Get a taste of the tropics with sweet, juicy pineapple and smoked turkey"
            }
          ],
          "prompt": "بيتزا «هاوايان» من بابا جونز، وش يجي مع الأناناس؟",
          "options": [
            "ديك رومي مدخن",
            "دجاج مشوي",
            "لحم مفروم",
            "روبيان"
          ],
          "reasons": [
            "يجي في البيتزا المكسيكية عندهم",
            "يجي في بيتزا الهوت آند سبايسي عندهم",
            "إضافة عندهم، بس مو في الهاوايان"
          ]
        },
        {
          "key": "herfy-crunchy-chips",
          "variant": "whats-inside",
          "difficulty": "medium",
          "brief": "Herfy's Crunchy Tortilla sandwich has crunchy chips inside. (sources in content-sources/food/restaurants-fast-food/menu-inside.json). Text question, no picture.",
          "subject": [
            "Herfy",
            "Crunchy Tortilla"
          ],
          "readings": [
            {
              "source": "Herfy sandwich menu, July 2026",
              "url": "https://herfy.com/wp-content/uploads/2026/07/SandwichesAr_page_1.jpg",
              "quote": "تورتيلا كرانشي | شرائح دجاج حارة في خبز تورتيلا دافئ مع خس طازج، رقائق مقرمشة ومايونيز حار مميز"
            },
            {
              "source": "Herfy sandwich menu",
              "url": "https://herfy.com/wp-content/uploads/2025/02/Herfy-Sandwiches_compressed.pdf",
              "quote": "Crunchy Tortilla Sandwich | Spicy chicken strips in a tortilla with fresh lettuce, crunchy chips, and our signature spicy Mayo"
            }
          ],
          "prompt": "ساندوتش «تورتيلا كرانشي» من هرفي، وش حاطين مع الدجاج عشان يقرمش؟",
          "options": [
            "شيبس",
            "بصل مقلي",
            "خبز محمص",
            "مكسرات"
          ],
          "reasons": [
            "مو من مكوناته",
            "مو من مكوناته",
            "مو من مكوناته"
          ]
        },
        {
          "key": "bizz-meltizzr-bread",
          "variant": "whats-inside",
          "difficulty": "medium",
          "brief": "Burgerizzr's Meltizzr comes in potato bread. (sources in content-sources/food/restaurants-fast-food/menu-inside.json). Text question, no picture.",
          "subject": [
            "Burgerizzr",
            "Meltizzr"
          ],
          "readings": [
            {
              "source": "Burgerizzr",
              "url": "https://www.burgerizzr.com/menu",
              "quote": "Meltizzr Beef Burger | Fresh grilled beef burger with delicious and light potato bread"
            }
          ],
          "prompt": "برجر «ميلتايززر» من برقرايززر، وش نوع خبزه؟",
          "options": [
            "خبز بطاطس",
            "بريوش",
            "تورتيلا",
            "خبز عربي"
          ],
          "reasons": [
            "هذا خبز الكلاسيك عندهم",
            "هذا خبز ساندوتش التورتيلا عندهم",
            "مو خبز الميلتايززر"
          ]
        },
        {
          "key": "bizz-keto-wrap",
          "variant": "whats-inside",
          "difficulty": "easy",
          "brief": "Burgerizzr's keto burger is wrapped in lettuce instead of bread. (sources in content-sources/food/restaurants-fast-food/menu-inside.json). Text question, no picture.",
          "subject": [
            "Burgerizzr",
            "Keto Burger"
          ],
          "readings": [
            {
              "source": "Burgerizzr",
              "url": "https://www.burgerizzr.com/menu",
              "quote": "Classic Beef Keto Burger | Classic Keto burger with fresh and delicious meat wrapped with lettuce"
            }
          ],
          "prompt": "برجر «كيتو» من برقرايززر ما فيه خبز. وش حاطين بداله؟",
          "options": [
            "خس",
            "شرايح جبن",
            "بيض",
            "باذنجان"
          ],
          "reasons": [
            "مو اللي بدال الخبز عندهم",
            "مو اللي بدال الخبز عندهم",
            "مو اللي بدال الخبز عندهم"
          ]
        },
        {
          "key": "baik-falafel",
          "variant": "what-is-it",
          "difficulty": "medium",
          "brief": "ALBAIK sells falafel meals, snacks and sandwiches. (sources in content-sources/food/restaurants-fast-food/menu-inside.json). Text question, no picture.",
          "subject": [
            "ALBAIK",
            "falafel"
          ],
          "readings": [
            {
              "source": "ALBAIK",
              "url": "https://www.albaik.com/menu",
              "quote": "Falafel Meal | Falafel Nuggets | Falafel Snacks | Falafel Sandwich"
            }
          ],
          "prompt": "أي وحدة من هذي تقدر تطلبها من البيك؟",
          "options": [
            "فلافل",
            "بيتزا",
            "كبدة",
            "مكرونة"
          ],
          "reasons": [
            "مو في منيو البيك",
            "مو في منيو البيك",
            "مو في منيو البيك"
          ]
        },
        {
          "key": "baik-maamoul",
          "variant": "what-is-it",
          "difficulty": "medium",
          "brief": "ALBAIK sells its own maamoul. (sources in content-sources/food/restaurants-fast-food/menu-inside.json). Text question, no picture.",
          "subject": [
            "ALBAIK",
            "maamoul"
          ],
          "readings": [
            {
              "source": "ALBAIK",
              "url": "https://www.albaik.com/menu",
              "quote": "Vanilla Ice Cream | ALBAIK Maamoul | Pepsi"
            }
          ],
          "prompt": "أي حلا من هذي تلقاه في منيو البيك؟",
          "options": [
            "معمول",
            "بسبوسة",
            "كنافة",
            "لقيمات"
          ],
          "reasons": [
            "مو في منيو البيك",
            "مو في منيو البيك",
            "مو في منيو البيك"
          ]
        },
        {
          "key": "dunkin-munchkins",
          "variant": "what-is-it",
          "difficulty": "easy",
          "brief": "Dunkin's Munchkins are doughnut holes, small round doughnut balls. (sources in content-sources/food/restaurants-fast-food/menu-inside.json). Text question, no picture.",
          "subject": [
            "Dunkin'",
            "Munchkins"
          ],
          "readings": [
            {
              "source": "Dunkin' Saudi Arabia",
              "url": "https://www.dunkinksa.com/",
              "quote": "25pcs Assorted Munchkins | Glazed Cake Munchkins"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Dunkin%27_Donuts",
              "quote": "doughnut holes branded as Munchkins"
            },
            {
              "source": "Tasting Table",
              "url": "https://www.tastingtable.com/1768306/look-back-50-years-dunkin-donuts-munchkins/",
              "quote": "Munchkins: the company's signature version of donut holes"
            }
          ],
          "prompt": "طلبت علبة «مانشكنز» من دانكن. وش بتلقى فيها؟",
          "options": [
            "كور دونات صغيرة",
            "كوكيز ميني",
            "براونيز مقطّع",
            "كرواسون ميني"
          ],
          "reasons": [
            "مو هذي المانشكنز",
            "مو هذي المانشكنز",
            "مو هذي المانشكنز"
          ]
        },
        {
          "key": "pj-calamari",
          "variant": "what-is-it",
          "difficulty": "hard",
          "brief": "Papa Johns Saudi Arabia lists calamari among its pizza toppings. (sources in content-sources/food/restaurants-fast-food/menu-inside.json). Text question, no picture.",
          "subject": [
            "Papa Johns",
            "toppings"
          ],
          "readings": [
            {
              "source": "Papa Johns Saudi Arabia",
              "url": "https://www.papajohns.sa/ingredients",
              "quote": "Fish And Seafood | Anchovy filets | Shrimp | Calamari"
            }
          ],
          "prompt": "أي وحدة من هذي إضافة حقيقية للبيتزا عند بابا جونز السعودية؟",
          "options": [
            "كاليماري",
            "كبدة",
            "بيض",
            "بطاطس"
          ],
          "reasons": [
            "مو في قائمة إضافاتهم",
            "مو في قائمة إضافاتهم",
            "تجي طبق جانبي، مو إضافة"
          ]
        },
        {
          "key": "dunkin-date-muffin",
          "variant": "what-is-it",
          "difficulty": "medium",
          "brief": "Dunkin' in Saudi Arabia sells a dates muffin. (sources in content-sources/food/restaurants-fast-food/menu-inside.json). Text question, no picture.",
          "subject": [
            "Dunkin'",
            "muffins"
          ],
          "readings": [
            {
              "source": "Dunkin' Saudi Arabia",
              "url": "https://www.dunkinksa.com/",
              "quote": "Apple Muffin | Blueberry Muffin | Chocolate Muffin | Dates Muffin | Vanilla Muffin"
            }
          ],
          "prompt": "أي مافن من هذي تلقاه في دانكن السعودية؟",
          "options": [
            "مافن تمر",
            "مافن هيل",
            "مافن زعفران",
            "مافن طحينة"
          ],
          "reasons": [
            "مو في منيو دانكن",
            "مو في منيو دانكن",
            "مو في منيو دانكن"
          ]
        }
      ]
    },
    {
      "familyKey": "menu-count",
      "name": "من المنيو: كم فيه؟",
      "description": "عدد ثابت في طلب معروف من سلسلة مسمّاة: كم قطعة أو حبة أو حجم. رقم شافه اللاعب قدامه على الطاولة وما عدّه. ممنوع الأسعار والسعرات والعروض والأصناف الموسمية. السؤال والرقم من bank بالحرف (content-sources/food/restaurants-fast-food/menu-count.json).",
      "playerSolve": "تتخيل العلبة أو الصحن قدامك وتقدّر العدد",
      "modality": "numeric-estimation",
      "mechanicFit": {
        "la-tahriqha": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "closestSliderMode": "numeric-range",
      "status": "active",
      "evidenceType": "none",
      "variants": [
        {
          "key": "how-many",
          "name": "كم العدد؟",
          "brief": "عدد ثابت في صنف مسمّى من سلسلة مسمّاة؛ السؤال والرقم من bank بالحرف.",
          "closestSliderMode": "numeric-range",
          "evidenceType": "none",
          "capacity": 13
        }
      ],
      "bank": [
        {
          "key": "baik-nuggets-small",
          "variant": "how-many",
          "difficulty": "easy",
          "brief": "ALBAIK's small nuggets meal has 7 pieces. (sources in content-sources/food/restaurants-fast-food/menu-count.json). Text question, no picture.",
          "subject": [
            "ALBAIK",
            "nuggets meal"
          ],
          "readings": [
            {
              "source": "ALBAIK",
              "url": "https://www.albaik.com/menu",
              "quote": "7 Piece Chicken Nuggets Meal | 10 Piece Chicken Nuggets Meal"
            }
          ],
          "prompt": "وجبة المسحب الصغيرة من البيك، كم قطعة فيها؟",
          "correctValue": 7,
          "slider": {
            "min": 1,
            "max": 40,
            "step": 1,
            "unit": "قطعة"
          }
        },
        {
          "key": "baik-chicken-big",
          "variant": "how-many",
          "difficulty": "medium",
          "brief": "ALBAIK's bigger bone-in chicken meal has 8 pieces. (sources in content-sources/food/restaurants-fast-food/menu-count.json). Text question, no picture.",
          "subject": [
            "ALBAIK",
            "bone-in chicken meal"
          ],
          "readings": [
            {
              "source": "ALBAIK",
              "url": "https://www.albaik.com/menu",
              "quote": "ALBAIK 8 Piece Chicken Meal | ALBAIK 4 Piece Chicken Meal"
            }
          ],
          "prompt": "وجبة البروستد الكبيرة من البيك، كم قطعة دجاج فيها؟",
          "correctValue": 8,
          "slider": {
            "min": 1,
            "max": 40,
            "step": 1,
            "unit": "قطعة"
          }
        },
        {
          "key": "shawarmer-azeima",
          "variant": "how-many",
          "difficulty": "medium",
          "brief": "Shawarmer's Al Azeima has 30 pieces of shawarma. (sources in content-sources/food/restaurants-fast-food/menu-count.json). Text question, no picture.",
          "subject": [
            "Shawarmer",
            "Al Azeima"
          ],
          "readings": [
            {
              "source": "Shawarmer",
              "url": "https://shawarmer.com/en",
              "quote": "Al Azeima | 30 Pieces of chicken shawarma with 6 dipping sauces"
            }
          ],
          "prompt": "صحن «العزيمة» من شاورمر، كم قطعة شاورما فيه؟",
          "correctValue": 30,
          "slider": {
            "min": 1,
            "max": 40,
            "step": 1,
            "unit": "قطعة"
          }
        },
        {
          "key": "shawarmer-sabbosa",
          "variant": "how-many",
          "difficulty": "medium",
          "brief": "Shawarmer's Sabbosa comes in 10 pieces. (sources in content-sources/food/restaurants-fast-food/menu-count.json). Text question, no picture.",
          "subject": [
            "Shawarmer",
            "Sabbosa"
          ],
          "readings": [
            {
              "source": "Shawarmer",
              "url": "https://shawarmer.com/en",
              "quote": "Sabbosa | 10 Pieces of Sabbosa Stuffed with chicken, potato and Mozzarella cheese"
            }
          ],
          "prompt": "طلبت «سببوسة» من شاورمر. كم حبة بتجيك؟",
          "correctValue": 10,
          "slider": {
            "min": 1,
            "max": 40,
            "step": 1,
            "unit": "حبة"
          }
        },
        {
          "key": "dunkin-munchkins-25",
          "variant": "how-many",
          "difficulty": "medium",
          "brief": "Dunkin's assorted Munchkins box in Saudi Arabia has 25 pieces. (sources in content-sources/food/restaurants-fast-food/menu-count.json). Text question, no picture.",
          "subject": [
            "Dunkin'",
            "Munchkins box"
          ],
          "readings": [
            {
              "source": "Dunkin' Saudi Arabia",
              "url": "https://www.dunkinksa.com/",
              "quote": "25pcs Assorted Munchkins"
            }
          ],
          "prompt": "علبة المانشكنز المشكلة من دانكن السعودية، كم حبة فيها؟",
          "correctValue": 25,
          "slider": {
            "min": 1,
            "max": 40,
            "step": 1,
            "unit": "حبة"
          }
        },
        {
          "key": "baskin-family-pack",
          "variant": "how-many",
          "difficulty": "hard",
          "brief": "Baskin-Robbins' Family Pack holds about 30 scoops. (sources in content-sources/food/restaurants-fast-food/menu-count.json). Text question, no picture.",
          "subject": [
            "Baskin-Robbins",
            "Family Pack"
          ],
          "readings": [
            {
              "source": "Baskin Robbins Middle East",
              "url": "https://www.baskinrobbinsmea.com/en/take-me-home/",
              "quote": "Family Pack – Approx. 30 scoops"
            }
          ],
          "prompt": "العلبة العائلية من باسكن روبنز، كم سكوب تقريبًا تطلع منها؟",
          "correctValue": 30,
          "slider": {
            "min": 1,
            "max": 40,
            "step": 1,
            "unit": "سكوب"
          }
        },
        {
          "key": "cinnabon-minibon-box",
          "variant": "how-many",
          "difficulty": "medium",
          "brief": "Cinnabon's bigger MiniBon box in Saudi Arabia has 15 rolls. (sources in content-sources/food/restaurants-fast-food/menu-count.json). Text question, no picture.",
          "subject": [
            "Cinnabon",
            "MiniBon box"
          ],
          "readings": [
            {
              "source": "Cinnabon Saudi Arabia",
              "url": "https://cinnabon-ksa.com/bakery-menu/",
              "quote": "4-count and 6-count of Cinnabon Classic Rolls or 9-count and 15-count of Minibon rolls"
            }
          ],
          "prompt": "أكبر علبة ميني بون من سينابون السعودية، كم رول فيها؟",
          "correctValue": 15,
          "slider": {
            "min": 1,
            "max": 40,
            "step": 1,
            "unit": "رول"
          }
        },
        {
          "key": "noura-falafel",
          "variant": "how-many",
          "difficulty": "easy",
          "brief": "Mama Noura's falafel order is 6 pieces. (sources in content-sources/food/restaurants-fast-food/menu-count.json). Text question, no picture.",
          "subject": [
            "Mama Noura",
            "falafel"
          ],
          "readings": [
            {
              "source": "Mama Noura",
              "url": "https://mamanoura.com/menu",
              "quote": "فلافل حب 6 حبات"
            }
          ],
          "prompt": "طلبت «فلافل حب» من ماما نورة. كم حبة بتجيك؟",
          "correctValue": 6,
          "slider": {
            "min": 1,
            "max": 40,
            "step": 1,
            "unit": "حبة"
          }
        },
        {
          "key": "bizz-classic-box",
          "variant": "how-many",
          "difficulty": "medium",
          "brief": "Burgerizzr's Classic Box has 6 burgers. (sources in content-sources/food/restaurants-fast-food/menu-count.json). Text question, no picture.",
          "subject": [
            "Burgerizzr",
            "Classic Box"
          ],
          "readings": [
            {
              "source": "Burgerizzr",
              "url": "https://www.burgerizzr.com/menu",
              "quote": "Burgerizzr Classic Box | A special box containing 6 classic burgers"
            }
          ],
          "prompt": "«بوكس كلاسيك» من برقرايززر، كم برجر فيه؟",
          "correctValue": 6,
          "slider": {
            "min": 1,
            "max": 40,
            "step": 1,
            "unit": "برجر"
          }
        },
        {
          "key": "mcd-nuggets-small",
          "variant": "how-many",
          "difficulty": "easy",
          "brief": "The smallest McNuggets order at McDonald's Saudi Arabia has 4 pieces. (sources in content-sources/food/restaurants-fast-food/menu-count.json). Text question, no picture.",
          "subject": [
            "McDonald's",
            "McNuggets"
          ],
          "readings": [
            {
              "source": "McDonald's Saudi Arabia",
              "url": "https://www.mcdonalds.com/sa/en-sa/riyadh/product/chicken-mcnuggets-4-pieces.html",
              "quote": "Chicken McNuggets 4 pieces"
            }
          ],
          "prompt": "أصغر طلب ماك ناجتس في ماكدونالدز السعودية، كم حبة فيه؟",
          "correctValue": 4,
          "slider": {
            "min": 1,
            "max": 40,
            "step": 1,
            "unit": "حبة"
          }
        },
        {
          "key": "herfy-mozzarella",
          "variant": "how-many",
          "difficulty": "medium",
          "brief": "Herfy's Mozzarella Sticks order has 3 pieces. (sources in content-sources/food/restaurants-fast-food/menu-count.json). Text question, no picture.",
          "subject": [
            "Herfy",
            "Mozzarella Sticks"
          ],
          "readings": [
            {
              "source": "Herfy side orders menu, July 2026",
              "url": "https://herfy.com/wp-content/uploads/2026/07/Side-Orders-1-scaled.jpg",
              "quote": "Mozzarella Sticks 3 pcs | The famous mozzarella cheese sticks with the unique Herfy flavour"
            }
          ],
          "prompt": "طلبت أصابع الموزاريلا من هرفي. كم حبة بتجيك؟",
          "correctValue": 3,
          "slider": {
            "min": 1,
            "max": 40,
            "step": 1,
            "unit": "حبة"
          }
        },
        {
          "key": "mcd-big-tasty-cheese",
          "variant": "how-many",
          "difficulty": "medium",
          "brief": "McDonald's Big Tasty has 3 slices of emmental cheese. (sources in content-sources/food/restaurants-fast-food/menu-count.json). Text question, no picture.",
          "subject": [
            "McDonald's",
            "Big Tasty"
          ],
          "readings": [
            {
              "source": "McDonald's Saudi Arabia",
              "url": "https://www.mcdonalds.com/sa/en-sa/riyadh/product/big-tasty.html",
              "quote": "smothered in our one of a kind Big Tasty Sauce and 3 slices of emmental cheese"
            }
          ],
          "prompt": "كم شريحة جبن في البيج تيستي من ماكدونالدز؟",
          "correctValue": 3,
          "slider": {
            "min": 1,
            "max": 40,
            "step": 1,
            "unit": "شريحة"
          }
        },
        {
          "key": "pj-large-inch",
          "variant": "how-many",
          "difficulty": "hard",
          "brief": "A large Papa Johns pizza in Saudi Arabia is 13 inches. (sources in content-sources/food/restaurants-fast-food/menu-count.json). Text question, no picture.",
          "subject": [
            "Papa Johns",
            "large pizza"
          ],
          "readings": [
            {
              "source": "Papa Johns Saudi Arabia",
              "url": "https://www.papajohns.sa/menu",
              "quote": "Small 8\" / Medium 10\" / Large 13\""
            }
          ],
          "prompt": "البيتزا اللارج من بابا جونز السعودية، كم إنش؟",
          "correctValue": 13,
          "slider": {
            "min": 1,
            "max": 40,
            "step": 1,
            "unit": "إنش"
          }
        }
      ]
    },
    {
      "familyKey": "how-many-in-it",
      "name": "كم وحدة فيها؟",
      "description": "كم حبة في العلبة أو كم مكوّن في الأكلة. رقم صغير يتخيله اللاعب، مو سعرات ولا سنوات. السؤال وجوابه من bank بالحرف (content-sources/food/restaurants-fast-food/how-many-in-it.json).",
      "playerSolve": "تخيّل العلبة مفتوحة قدامك وعدّ.",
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
          "key": "in-the-pack",
          "name": "في العلبة",
          "brief": "How many pieces come in a pack everybody has opened.",
          "closestSliderMode": "numeric-range",
          "evidenceType": "none",
          "capacity": 1
        },
        {
          "key": "in-the-dish",
          "name": "في الأكلة",
          "brief": "How many of something a well-known dish or drink holds.",
          "closestSliderMode": "numeric-range",
          "evidenceType": "none",
          "capacity": 4
        }
      ],
      "capacity": 5,
      "bank": [
        {
          "key": "rff-many-kfc-spices",
          "variant": "in-the-dish",
          "difficulty": "medium",
          "brief": "خلطة كنتاكي السرية فيها 11 نوع من الأعشاب والبهارات.",
          "subject": [
            "كنتاكي",
            "KFC"
          ],
          "prompt": "كم نوع بهار وعشب في خلطة كنتاكي السرية؟",
          "correctValue": 11,
          "slider": {
            "mode": "numeric-range",
            "min": 0,
            "max": 40,
            "step": 1,
            "unit": "نوع"
          },
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/KFC",
              "quote": "seasoned with Colonel Harland Sanders' \"Original Recipe\" of 11 herbs and spices"
            }
          ]
        },
        {
          "key": "rff-many-nugget-shapes",
          "variant": "in-the-dish",
          "difficulty": "hard",
          "brief": "ماك ناجتس له 4 أشكال ثابتة: الجرس والكورة والجزمة والفيونكة.",
          "subject": [
            "ماك ناجتس",
            "Chicken McNuggets"
          ],
          "prompt": "كم شكل مختلف لحبات ماك ناجتس؟",
          "correctValue": 4,
          "slider": {
            "mode": "numeric-range",
            "min": 0,
            "max": 40,
            "step": 1,
            "unit": "شكل"
          },
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Chicken_McNuggets",
              "quote": "the nuggets come in four shapes: the bell, the bone (or the bow-tie), the ball and the boot"
            }
          ]
        },
        {
          "key": "rff-many-big-mac-bun",
          "variant": "in-the-dish",
          "difficulty": "easy",
          "brief": "البيج ماك فيه 3 قطع خبز.",
          "subject": [
            "بيج ماك",
            "Big Mac"
          ],
          "prompt": "كم قطعة خبز في البيج ماك؟",
          "correctValue": 3,
          "slider": {
            "mode": "numeric-range",
            "min": 0,
            "max": 40,
            "step": 1,
            "unit": "قطعة"
          },
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Big_Mac",
              "quote": "The Big Mac features a three-slice sesame-seed bun containing two beef patties"
            }
          ]
        },
        {
          "key": "rff-many-crazy-bread",
          "variant": "in-the-pack",
          "difficulty": "medium",
          "brief": "طلب كريزي بريد من ليتل سيزرز فيه 8 أصابع خبز.",
          "subject": [
            "كريزي بريد",
            "Crazy Bread",
            "Little Caesars"
          ],
          "prompt": "كم صباع في طلب كريزي بريد من ليتل سيزرز؟",
          "correctValue": 8,
          "slider": {
            "mode": "numeric-range",
            "min": 0,
            "max": 40,
            "step": 1,
            "unit": "صباع"
          },
          "readings": [
            {
              "source": "mashed.com",
              "url": "https://www.mashed.com/741663/little-caesars-crazy-bread-what-to-know-before-ordering",
              "quote": "an order of Crazy Bread, which includes eight breadsticks"
            }
          ]
        },
        {
          "key": "rff-many-five-guys-toppings",
          "variant": "in-the-dish",
          "difficulty": "hard",
          "brief": "فايف قايز يخليك تختار من 15 إضافة مجانية للبرجر.",
          "subject": [
            "فايف قايز",
            "Five Guys"
          ],
          "prompt": "كم إضافة مجانية تختار منها في فايف قايز؟",
          "correctValue": 15,
          "slider": {
            "mode": "numeric-range",
            "min": 0,
            "max": 40,
            "step": 1,
            "unit": "إضافة"
          },
          "readings": [
            {
              "source": "fiveguys.com",
              "url": "https://www.fiveguys.com/support-hub/faqs/",
              "quote": "Choose from 15 free toppings"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Five_Guys",
              "quote": "Customers may select from 15 toppings at no charge."
            }
          ]
        }
      ]
    },
    {
      "familyKey": "goes-with",
      "name": "وش يجي معها؟",
      "description": "وش ينحط مع الأكلة أو جواها أو فوقها. الأكلة مشهورة والاختيارات كلها تنأكل. السؤال وجوابه من bank بالحرف (content-sources/food/restaurants-fast-food/goes-with.json).",
      "playerSolve": "تذكّر آخر مرة أكلتها وش كان معها.",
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
          "key": "sauce-or-side",
          "name": "معها",
          "brief": "The sauce or the side a dish is served with.",
          "evidenceType": "none",
          "capacity": 4
        },
        {
          "key": "filling",
          "name": "جواها",
          "brief": "What a stuffed or rolled dish holds inside.",
          "evidenceType": "none",
          "capacity": 5
        },
        {
          "key": "on-top",
          "name": "فوقها",
          "brief": "What is put on top of a dish.",
          "evidenceType": "none",
          "capacity": 5
        }
      ],
      "capacity": 14,
      "bank": [
        {
          "key": "rff-with-albaik-garlic",
          "variant": "sauce-or-side",
          "difficulty": "easy",
          "brief": "الصوص المشهور مع وجبة البيك هو الثوم.",
          "subject": [
            "البيك",
            "Albaik"
          ],
          "prompt": "وش الصوص المشهور مع وجبة البيك؟",
          "options": [
            "ثوم",
            "رانش",
            "باربكيو",
            "هني ماسترد"
          ],
          "reasons": [
            "صوص دجاج معروف في مطاعم ثانية",
            "يجي مع الناجتس في مطاعم ثانية",
            "صوص دجاج منتشر"
          ],
          "readings": [
            {
              "source": "albaik.com",
              "url": "https://www.albaik.com/menu",
              "quote": "Fries with Garlic Sauce"
            },
            {
              "source": "Wikipedia",
              "url": "https://ar.wikipedia.org/wiki/%D8%A7%D9%84%D8%A8%D9%8A%D9%83",
              "quote": "صلصة ثوم البيك"
            }
          ]
        },
        {
          "key": "rff-with-filet-o-fish-tartar",
          "variant": "filling",
          "difficulty": "medium",
          "brief": "الصوص داخل فيليه أو فيش من ماكدونالدز هو التارتار.",
          "subject": [
            "فيليه أو فيش",
            "Filet-O-Fish"
          ],
          "prompt": "وش الصوص اللي داخل برجر «فيليه أو فيش»؟",
          "options": [
            "تارتار",
            "باربكيو",
            "هني ماسترد",
            "ثوم"
          ],
          "reasons": [
            "من صوصات ماكدونالدز المعروفة",
            "صوص ساندوتشات معروف",
            "موجود في ماك أرابيا"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Filet-O-Fish",
              "quote": "a fried breaded fish fillet, a steamed bun, tartar sauce, and pasteurized American cheese"
            }
          ]
        },
        {
          "key": "rff-with-kfc-coleslaw",
          "variant": "sauce-or-side",
          "difficulty": "easy",
          "brief": "السلطة المشهورة جنب دجاج كنتاكي هي الكول سلو.",
          "subject": [
            "كنتاكي",
            "KFC"
          ],
          "prompt": "وش السلطة المشهورة جنب دجاج كنتاكي؟",
          "options": [
            "كول سلو",
            "تبولة",
            "فتوش",
            "سلطة يونانية"
          ],
          "reasons": [
            "سلطة مفرومة بعد",
            "سلطة معروفة على سفرتنا",
            "سلطة مطاعم معروفة"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/KFC",
              "quote": "Side dishes often include French fries, coleslaw, barbecue baked beans, corn on the cob"
            }
          ]
        },
        {
          "key": "rff-with-papa-johns-garlic",
          "variant": "sauce-or-side",
          "difficulty": "easy",
          "brief": "بابا جونز مشهور بصوص الثوم اللي تغمس فيه أطراف البيتزا.",
          "subject": [
            "بابا جونز",
            "Papa Johns"
          ],
          "prompt": "وش صوص التغميس المشهور مع بيتزا بابا جونز؟",
          "options": [
            "ثوم",
            "طحينة",
            "تارتار",
            "ترياكي"
          ],
          "reasons": [
            "صوص أبيض معروف عندنا",
            "صوص أبيض للتغميس",
            "صوص مطاعم معروف"
          ],
          "readings": [
            {
              "source": "papajohns.sa",
              "url": "https://www.papajohns.sa/ingredients",
              "quote": "perfect for dipping into our delicious Special Garlic Sauce"
            }
          ]
        },
        {
          "key": "rff-with-whopper-mayo",
          "variant": "filling",
          "difficulty": "medium",
          "brief": "الصوص الأبيض في وبر برجر كنج هو المايونيز.",
          "subject": [
            "وبر",
            "Whopper"
          ],
          "prompt": "وش الصوص الأبيض اللي داخل برجر «وبر»؟",
          "options": [
            "مايونيز",
            "رانش",
            "تارتار",
            "طحينة"
          ],
          "reasons": [
            "أبيض ومعروف في البرجر",
            "أبيض بس للسمك",
            "أبيض بس للشاورما والفلافل"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Whopper",
              "quote": "sesame seed bun, mayonnaise, lettuce, tomato, pickles, ketchup, and sliced onion"
            }
          ]
        },
        {
          "key": "rff-with-big-mac-sesame",
          "variant": "on-top",
          "difficulty": "easy",
          "brief": "خبز البيج ماك فوقه سمسم.",
          "subject": [
            "بيج ماك",
            "Big Mac"
          ],
          "prompt": "وش الحبوب اللي فوق خبز البيج ماك؟",
          "options": [
            "سمسم",
            "حبة البركة",
            "شوفان",
            "بذور الشيا"
          ],
          "reasons": [
            "تنرش على الفطاير والخبز",
            "ينرش على خبز البر",
            "بذور صغيرة معروفة"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Big_Mac",
              "quote": "The Big Mac features a three-slice sesame-seed bun"
            }
          ]
        },
        {
          "key": "rff-with-popeyes-pickles",
          "variant": "filling",
          "difficulty": "medium",
          "brief": "ساندوتش الدجاج المشهور من بوبايز فيه مخلل مع المايونيز.",
          "subject": [
            "بوبايز",
            "Popeyes"
          ],
          "prompt": "وش يحطون مع الدجاج في ساندوتش بوبايز المشهور؟",
          "options": [
            "مخلل خيار",
            "حلقات أناناس",
            "زيتون أسود",
            "ذرة"
          ],
          "reasons": [
            "إضافة برجر معروفة",
            "إضافة ساندوتشات معروفة",
            "جنب الدجاج مو داخله"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Popeyes",
              "quote": "made of buttermilk-battered white meat on a brioche bun along with pickles and mayonnaise"
            }
          ]
        },
        {
          "key": "rff-with-mcflurry-oreo",
          "variant": "on-top",
          "difficulty": "easy",
          "brief": "أشهر بسكويت مع ماك فلوري هو أوريو، وهو أول نكهة نزلت.",
          "subject": [
            "ماك فلوري",
            "McFlurry"
          ],
          "prompt": "وش البسكويت المشهور مع ماك فلوري؟",
          "options": [
            "أوريو",
            "دايجستف",
            "بسكويت الشاي",
            "أبو ولد"
          ],
          "reasons": [
            "بسكويت حلا معروف",
            "بسكويت كل بيت",
            "بسكويت بقالة مشهور"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/McFlurry",
              "quote": "The first McFlurry, which was Oreo-flavored, was sold on June 7, 1995."
            }
          ]
        },
        {
          "key": "rff-with-meat-shawarma-tahini",
          "variant": "sauce-or-side",
          "difficulty": "easy",
          "brief": "شاورما اللحم يجي معها صوص الطحينة.",
          "subject": [
            "شاورما اللحم",
            "Beef shawarma"
          ],
          "prompt": "وش الصوص المشهور مع شاورما اللحم؟",
          "options": [
            "طحينة",
            "رانش",
            "باربكيو",
            "هني ماسترد"
          ],
          "reasons": [
            "صوص أبيض بعد",
            "صوص لحم معروف",
            "صوص ساندوتشات معروف"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Shawarma",
              "quote": "Tarator sauce is made from garlic, tahini sauce, lemon, and water, and is served with beef shawarma"
            }
          ]
        },
        {
          "key": "rff-with-crazy-bread-parmesan",
          "variant": "on-top",
          "difficulty": "medium",
          "brief": "كريزي بريد من ليتل سيزرز ينرش فوقه جبن بارميزان.",
          "subject": [
            "كريزي بريد",
            "Crazy Bread"
          ],
          "prompt": "وش الجبن اللي ينرش فوق كريزي بريد؟",
          "options": [
            "بارميزان",
            "فيتا",
            "حلوم",
            "شيدر"
          ],
          "reasons": [
            "جبن يتفتت فوق الأكل",
            "جبن معروف مع الخبز",
            "أشهر جبن مبشور"
          ],
          "readings": [
            {
              "source": "mashed.com",
              "url": "https://www.mashed.com/741663/little-caesars-crazy-bread-what-to-know-before-ordering",
              "quote": "covered in garlic butter and Parmesan cheese, and served with sauce for dipping"
            }
          ]
        },
        {
          "key": "rff-with-texas-biscuit-honey",
          "variant": "on-top",
          "difficulty": "medium",
          "brief": "بسكويت تكساس تشيكن مشهور بزبدة العسل.",
          "subject": [
            "تكساس تشيكن",
            "Texas Chicken"
          ],
          "prompt": "وش الطعم الحلو المشهور في بسكويت تكساس تشيكن؟",
          "options": [
            "عسل",
            "كراميل",
            "شوكولاتة",
            "فراولة"
          ],
          "reasons": [
            "طعم حلا معروف",
            "أشهر طعم للبسكويت",
            "طعم مربى معروف"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Texas_Chicken",
              "quote": "most known for its fried chicken, honey-butter biscuits and jalapenos"
            }
          ]
        },
        {
          "key": "rff-with-boston-kreme-custard",
          "variant": "filling",
          "difficulty": "medium",
          "brief": "دونات بوسطن كريم من دانكن محشية كاسترد وفوقها شوكولاتة.",
          "subject": [
            "بوسطن كريم",
            "Boston Kreme"
          ],
          "prompt": "وش حشوة دونات «بوسطن كريم» من دانكن؟",
          "options": [
            "كاسترد",
            "مربى فراولة",
            "كراميل",
            "زبدة فول سوداني"
          ],
          "reasons": [
            "حشوة دونات معروفة",
            "حشوة حلا معروفة",
            "حشوة أمريكية معروفة"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Boston_cream_doughnut",
              "quote": "is a doughnut filled with vanilla custard or crème pâtissière and topped with icing made from chocolate"
            }
          ]
        },
        {
          "key": "rff-with-pizza-hut-crust",
          "variant": "filling",
          "difficulty": "easy",
          "brief": "ستفد كرست من بيتزا هت أطرافها ملفوفة على جبن موزاريلا.",
          "subject": [
            "بيتزا هت",
            "Pizza Hut",
            "Stuffed crust"
          ],
          "prompt": "وش حشوة أطراف بيتزا هت «ستفد كرست»؟",
          "options": [
            "جبن موزاريلا",
            "بطاطس مهروسة",
            "زيتون أخضر",
            "صوص ثوم"
          ],
          "reasons": [
            "حشوة عجين معروفة",
            "من إضافات البيتزا",
            "مشهور مع أطراف البيتزا"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Pizza_Hut",
              "quote": "Stuffed crust pizza, with the outermost edge wrapped around a cylinder of mozzarella cheese"
            }
          ]
        },
        {
          "key": "rff-with-caramel-pecanbon",
          "variant": "on-top",
          "difficulty": "hard",
          "brief": "رول الكراميل من سينابون فوقه مكسرات بيكان.",
          "subject": [
            "رول الكراميل من سينابون",
            "Caramel PecanBon"
          ],
          "prompt": "وش المكسرات فوق رول الكراميل من سينابون؟",
          "options": [
            "بيكان",
            "فستق",
            "كاجو",
            "لوز"
          ],
          "reasons": [
            "مشهور فوق الحلا عندنا",
            "مكسرات معروفة مع الكراميل",
            "ينرش على الحلا كثير"
          ],
          "readings": [
            {
              "source": "cinnabon-ksa.com",
              "url": "https://cinnabon-ksa.com/bakery-menu/",
              "quote": "Sprinkled with a splash of pecans"
            }
          ]
        }
      ]
    },
    {
      "familyKey": "restaurant-logo",
      "name": "شعار مين؟",
      "description": "شعار مطعم من السكوب لحاله، بدون الاسم وبدون أي حرف منه مكتوب كامل. المسموح بس القائمة في answers. ممنوع شخصيات المنتجات، وممنوع أي مطعم برا السكوب؛ الكوفيات تنسأل في حلا وقهوة. imageKind «club-or-brand-mark».",
      "playerSolve": "الشعار يذكّرك باللوحة اللي على الشارع.",
      "modality": "image",
      "evidenceType": "image",
      "imageAcquisition": "retrieve",
      "scalability": "MEDIUM",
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
          "key": "mark",
          "name": "الشعار بدون الاسم",
          "brief": "The chain mark alone, with its name nowhere in the picture.",
          "capacity": 9,
          "prompt": "شعار أي مطعم؟"
        }
      ],
      "capacity": 9,
      "answers": [
        {
          "answer": "ماكدونالدز",
          "accepted": [
            "ماك",
            "ماكدونالد",
            "McDonald's",
            "McDonalds"
          ],
          "search": "McDonald's golden arches logo without text"
        },
        {
          "answer": "كنتاكي",
          "accepted": [
            "كي اف سي",
            "KFC",
            "Kentucky"
          ],
          "search": "KFC Colonel Sanders face logo without text"
        },
        {
          "answer": "بيتزا هت",
          "accepted": [
            "بيتزاهت",
            "Pizza Hut"
          ],
          "search": "Pizza Hut red roof logo without text"
        },
        {
          "answer": "دومينوز",
          "accepted": [
            "دومينوز بيتزا",
            "Domino's",
            "Dominos"
          ],
          "search": "Domino's domino tile logo without text"
        },
        {
          "answer": "تشيليز",
          "accepted": [
            "شيليز",
            "Chili's",
            "Chilis"
          ],
          "search": "Chili's red pepper logo without text"
        },
        {
          "answer": "هارديز",
          "accepted": [
            "Hardee's",
            "Hardees"
          ],
          "search": "Hardee's yellow star logo without text"
        },
        {
          "answer": "شيك شاك",
          "accepted": [
            "Shake Shack"
          ],
          "search": "Shake Shack green burger outline logo without text"
        },
        {
          "answer": "صب واي",
          "accepted": [
            "سبواي",
            "صبواي",
            "Subway"
          ],
          "search": "Subway yellow green S arrow logo"
        },
        {
          "answer": "باسكن روبنز",
          "accepted": [
            "باسكن",
            "Baskin Robbins"
          ],
          "search": "Baskin Robbins BR 31 logo"
        }
      ]
    },
    {
      "familyKey": "food-call-mimic",
      "name": "نداءات الأكل",
      "description": "مقطع قصير من ثانيتين إلى 4 ثواني لنداء أكل حقيقي، والفريقين يقلّدونه بالتسجيل.",
      "playerSolve": "اسمع النداء وقلّد لحنه.",
      "modality": "audio",
      "evidenceType": "audio",
      "closestSliderMode": "voice-mimic",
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
          "key": "call",
          "name": "النداء",
          "brief": "راعي الشاورما «عربي ولا عادي؟»، طلب السيارة",
          "capacity": 10,
          "closestSliderMode": "voice-mimic"
        }
      ],
      "capacity": 10,
      "pausedReason": "تنتظر مقاطع صوت حقيقية يختارها المالك (2026-12-26). المصادر المقترحة في PR العائلات المرسومة والمصوّرة."
    }
  ]
}
```
