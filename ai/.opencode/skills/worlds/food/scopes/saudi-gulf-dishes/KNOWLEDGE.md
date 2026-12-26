# Scope Knowledge Profile: saudi-gulf-dishes

> Family catalog: Food redesign (owner, 2026-12-18), `docs/content/scopes/food/REDESIGN-2026-12-18.md`. It supersedes the Gate 1 lists (2026-12-10) where they differ. Families the redesign removes or leaves out stay below as `paused`, each with its reason; do not propose them again.

## Identity / Boundaries
«سفرة البيت». أكل البيت السعودي اليومي، والأطباق الشامية والمصرية اللي صارت على سفرتنا، وأكل رمضان والعيد. يجمع الأطباق الواضحة من «مطبخ عربي» المتقاعد ومن «رمضان والمناسبات» المقترح. See SCOPE.md for the boundary.

## Strong Content Territories
- صورة طبق من البيت يعرفه الكل من نظرة (مطبق، مندي، هريس، كبسة: كلها اعتُمدت في الدفعات).
- مكوّنات طبق له وصفة وحدة متفق عليها، لـ«لا تحرقها».
- الطبق المناطقي المعتمد رسميًا، والاسم الثاني للطبق في بلد ثاني (المؤكد بس).
- أسئلة سفرة بيت سهلة ويومية لـ«اقرأ خصمك»: المكوّن الأساسي للطبق، طريقة الطبخ والتقديم، وقت الأكلة ومناسبتها، وفروقات يومية بسيطة بين الأطباق والأدوات والبهارات.
- أسئلة «مين أقرب» ممتعة وقريبة من البيت: سعرات أكلات السفرة، أوقات الطبخ وحرارة الفرن، نِسب وأرقام يومية مفاجئة في أكلنا، وتذكّر لون الطبق/البهار المشبّع.

## Weak / Boring Territories
- أطباق ما يعرفها 7 من 10 سعوديين من صورتها (سلتة، بنت الصحن).
- منطقة طبق عليه خلاف أو مصدره واحد (مطازيز، عريكة، معصوب).
- أصل الكبسة أو المندي (عليه خلاف).
- التوائم في الصورة بدون اللي يفرّقها (كبسة/مندي/مضغوط).

## Items (اختبار الوضوح)

القائمة المعتمدة للسكوب من بنك البيانات (`content-sources/food/saudi-gulf-dishes/items.json`، 2026-12-18). العنصر اللي مو فيها ما يدخل سؤال إلا بعد مراجعة المالك. الاختبار: لو شافه 10 سعوديين من 18 إلى 35 سنة ثلاث ثواني، يعرفه 7 على الأقل.

- `saudi`: كبسة، مندي، مضغوط، مظبي، رز بخاري، مفطح، جريش، قرصان، مرقوق، مطازيز، هريس، سليق، معصوب، مطبق، تميس، عريكة، حنيذ، كبدة، لحم مقلقل، صالونة، بامية باللحم، كليجا، بلاليط
- `ramadan`: سمبوسة، شوربة حب، ثريد، فول، تمر، شوربة عدس
- `staple`: رز، دجاج
- `levant`: حمص، فلافل، متبل، تبولة، فتوش، ورق عنب، كبة، مقلوبة، منسف، محشي كوسا، مسخن، فتة حمص، شيش طاووق، كباب، شكشوكة، مناقيش زعتر
- `egypt`: ملوخية، كشري، مسقعة، مكرونة بشاميل

## Verified Data (المؤكد بس)

سجلات `confidence: verified` من بنك البيانات. السؤال ما يستخدم غيرها؛ `single` و`disputed` و`unverified` ما تدخل.

### أكلة أي منطقة؟ (dish-region)

المؤكد من هيئة فنون الطهي، 2024 (`facts-region.json`). غيره ما يدخل.

- مرقوق ← الرياض
- سليق ← مكة المكرمة
- كليجا ← القصيم
- حنيذ ← عسير
- جريش ← الطبق الوطني (كل المملكة)

### وش يسمونها هناك؟ (dish-alias)

المؤكد مع مكانه (`facts-names.json`).

- كبسة ← «مكبوس» في دول الخليج الأخرى (مجلس التعاون)
- فلافل ← «طعمية» في مصر
- ورق عنب ← «يبرق» في سوريا
- ورق عنب ← «محشي ورق عنب» في مصر


## Family Table

Human-readable copy of the catalog below; the engine checks both agree (keys, ratings, answer modes).

| Family | Name | لا تحرقها | اقرأ خصمك | مين أقرب | القنبلة | Answer modes | Status |
|---|---|---|---|---|---|---|---|
| `dish-ingredients` | لا تحرقها: مكوّنات الطبق | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | la_tahriqha | active |
| `food-photo` | وش هالأكلة؟ | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | GOOD | match | active |
| `home-tool-photo` | وش هالأداة؟ | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | match | active |
| `spice-photo` | وش هالبهار؟ | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | GOOD | match | active |
| `dish-region` | أكلة أي منطقة؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `dish-alias` | وش يسمونها هناك؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `home-dish-main-ingredient-open` | وش المكوّن الأساسي؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `home-dish-cooking-style-open` | كيف تنطبخ وتتقدّم؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `home-dish-occasion-and-meal-open` | متى ناكلها؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `home-dish-everyday-pick-open` | مين فيهم؟ (فروقات سفرة البيت) | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `food-per-capita` | نصيب الفرد | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | paused |
| `home-dish-calories-open` | كم سعرة حرارية فيها؟ | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | paused |
| `home-dish-kitchen-time-open` | أرقام المطبخ والطبخ | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | paused |
| `home-dish-nutrition-facts-open` | نِسب وأرقام في أكلنا | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | paused |
| `character-colour-recall` | تذكّر اللون | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | active |
| `goes-with` | وش يجي معها؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `food-call-mimic` | نداءات الأكل | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | paused |

## Machine-Readable Family Catalog

```akwaan-families
{
  "version": 1,
  "scope": "food.saudi-gulf-dishes",
  "families": [
    {
      "familyKey": "dish-ingredients",
      "name": "لا تحرقها: مكوّنات الطبق",
      "description": "أكل البيت السعودي، والأطباق الشامية والمصرية اللي على سفرتنا، وأكل رمضان والعيد (كبسة دجاج، بلاليط، تبولة، مسخن…). طريقتين لنفس التوقيع: **البطاقات** (الافتراضية): ثماني بطاقات، خمس صحيحة من المكوّنات اللي يعرف الناس الطبق فيها وثلاث من طبق جار وغلط بوضوح، والإضافة اللي «تجي أحيانًا» ما تطلع بطاقة أبدًا. **الكتابة** (مواصفة 2026-12-18، §10.2، خلف مفتاحين مقفلين ENGINE_LA_TAHRIQHA_TYPED_ENABLED وLA_TAHRIQHA_TYPED_PLAY_ENABLED، ما تشتغل قبل ما يفتحها المالك): اللاعب يشوف اسم الطبق بس ويكتب المكوّنات من مخزن المكوّنات؛ كل مكوّن أساسي حقيقي يُحسب (المكوّنات الأساسية هي كل مكوّن في مصدرين على الأقل، خمسة أو أكثر بدون حد أعلى، ومعها أنواع البروتين إذا البروتين مو في الاسم)، وأي خمسة صحيحة = طبق كامل، وأي مكوّن مو من مكوّنات الطبق يحرقه. الأساسيات (ملح، ماء، زيت، سمن، زبدة، سكر، فلفل أسود، بهارات مشكلة، بصل، ثوم) والمكوّن المذكور في اسم الطبق يُرفضون برسالة وما يحرقون. الطبق يدخل بالكتابة إذا له وصفة وحدة معروفة (الفرق في البروتين بس ما يمنعه). في الطريقتين المحرك يركّب الطبق من سجل اعتمده المالك (status: approved)، والموديل ما يكتب شي.",
      "playerSolve": "بالبطاقات: اختر من ثلاث إلى خمس بطاقات تعرف إنها في الطبق، وبطاقة غلط وحدة تحرقه. بالكتابة: اكتب خمسة مكوّنات أساسية صحيحة، ومكوّن غلط واحد يحرق الطبق.",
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
      "status": "active",
      "capacity": 30
    },
    {
      "familyKey": "food-photo",
      "name": "وش هالأكلة؟",
      "description": "أكل البيت السعودي وفطوره، والأطباق الشامية والمصرية المعروفة عندنا، وأكل رمضان والعيد، **بس الطبق اللي له اسم واحد غالب** (كبسة، جريش، مطازيز، سليق، معصوب، مرقوق، هريس، قرصان، كشري، فتوش). الطبق اللي اسمه يختلف كثير من منطقة لمنطقة ما يدخل القنبلة (يبقى في «لا تحرقها»)، لأن القنبلة تبي نظرة وحدة واسم واحد قصير (المالك، 2026-12-18). صورة واحدة حقيقية بدون اسم مكتوب (لا منيو ولا علبة ولا غلاف ولا لافتة، D-013)، تحمل مصدرها وادعاء مكتوب بما تعرضه (D-116). اختبار الوضوح: لو شافها 10 سعوديين من 18 إلى 35 سنة ثلاث ثواني، يعرفها 7 على الأقل؛ وإلا ما تدخل. الإجابات المقبولة: الاسم الغالب وكتابته الشائعة، وبالإنجليزي إذا كان معروف به (D-124). العناصر من قائمة السكوب تحت (items.json)، والعنصر الجديد يحتاج صورة مثبّتة قبل ما يدخل. التوائم في الشكل (كبسة/مندي/مضغوط، مطازيز/مرقوق، هريس/جريش) تحتاج صورة يبين فيها اللي يفرّقها، أو ما تدخل.",
      "playerSolve": "تعرّف على الطبق في ثانيتين وقل اسمه الغالب (الأطباق اللي لها أكثر من اسم مناطقي ما تطلع هنا).",
      "modality": "image",
      "evidenceType": "image",
      "scalability": "HIGH",
      "mechanicFit": {
        "la-tahriqha": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "GOOD",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "match"
      ],
      "status": "active",
      "variants": [
        {
          "key": "dish",
          "name": "طبق البيت",
          "brief": "صورة طبق من سفرة البيت له اسم واحد غالب: سعودي (كبسة، جريش، مطازيز، سليق، معصوب، مرقوق، هريس، قرصان)، أو شامي ومصري معروف عندنا بنفس الاسم (فتوش، كشري)",
          "prompt": "وش اسم هالأكلة؟"
        }
      ]
    },
    {
      "familyKey": "home-tool-photo",
      "name": "وش هالأداة؟",
      "description": "أدوات البيت والسفرة السعودية: القهوة والضيافة (دلة، فنجال، ترمس، محماس، مهباش، منقلة، مبخرة)، والطبخ (جدر، قدر ضغط، صينية، مطرقة لحم، منخل، ملّة). القنبلة تبي نظرة وحدة واسم واحد قصير مثل منتجات البقالة: لكل عنصر اسم مقبول واحد، ومعه كم كتابة شائعة بس (D-124)، وما يدخل عنصر أسماؤه تختلف من منطقة لمنطقة. صورة واحدة حقيقية بدون اسم مكتوب (لا علبة ولا ملصق ولا لافتة، D-013)، تحمل مصدرها وادعاء مكتوب بما تعرضه (D-116). اختبار الوضوح: لو شافها 10 سعوديين من 18 إلى 35 سنة ثلاث ثواني، يعرفها 7 على الأقل؛ وإلا ما تدخل. الأداة لحالها أو في استعمالها، والأدوات اللي تتشابه في الصورة (طاسة/مقلاة، إبريق/ترمس من نفس الشكل) ما تدخل إلا إذا الصورة يبين فيها اللي يفرّقها. العنصر الجديد يحتاج صورة مثبّتة قبل ما يدخل. هذي عائلة القنبلة الأولى في سفرة البيت (المالك، 2026-12-18).",
      "playerSolve": "تعرّف على الأداة في ثانيتين وقل اسمها.",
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
          "key": "home",
          "name": "وش هالأداة؟",
          "brief": "صورة أداة من بيت سعودي: دلة، فنجال، مبخرة، مهباش، محماس، صينية، جدر، قدر ضغط، ترمس، منقلة",
          "prompt": "وش اسم هالأداة؟"
        }
      ]
    },
    {
      "familyKey": "spice-photo",
      "name": "وش هالبهار؟",
      "description": "بهار أو مكوّن واحد من مطبخنا، صورة قريبة له لحاله (هيل، زعفران، لومي، قرنفل، كمون، كركم، زنجبيل، حبة سودا، يانسون، مستكة، قرفة عيدان، فلفل أسود حب). القنبلة تبي نظرة وحدة واسم واحد قصير مثل منتجات البقالة: لكل عنصر اسم مقبول واحد، ومعه كم كتابة شائعة بس (D-124)، وما يدخل عنصر أسماؤه تختلف من منطقة لمنطقة. صورة واحدة حقيقية بدون اسم مكتوب (لا علبة ولا ملصق ولا لافتة، D-013)، تحمل مصدرها وادعاء مكتوب بما تعرضه (D-116). اختبار الوضوح: لو شافها 10 سعوديين من 18 إلى 35 سنة ثلاث ثواني، يعرفها 7 على الأقل؛ وإلا ما تدخل. يدخل بس اللي شكله ما يشبه غيره: المتشابهات (كمون/شمر/كراوية، كركم مطحون/كاري، فلفل أحمر/بابريكا) ما تدخل، والمطحون يدخل بس إذا لونه وحده يكفي (زعفران خيوط، كركم). العنصر الجديد يحتاج صورة مثبّتة قبل ما يدخل.",
      "playerSolve": "تعرّف على البهار من شكله في ثانيتين وقل اسمه.",
      "modality": "image",
      "evidenceType": "image",
      "scalability": "HIGH",
      "mechanicFit": {
        "la-tahriqha": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "GOOD",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "match"
      ],
      "status": "active",
      "variants": [
        {
          "key": "spice",
          "name": "وش هالبهار؟",
          "brief": "صورة قريبة لبهار أو مكوّن واحد: هيل، زعفران، لومي، قرنفل، حبة سودا، مستكة، زنجبيل",
          "prompt": "وش هالبهار؟"
        }
      ]
    },
    {
      "familyKey": "dish-region",
      "name": "أكلة أي منطقة؟",
      "description": "الطبق المناطقي المعتمد من هيئة فنون الطهي (2024) لمنطقة من مناطق المملكة. المؤكد بس يدخل: مرقوق ← الرياض، سليق ← مكة المكرمة، كليجا ← القصيم، حنيذ ← عسير (والجريش الطبق الوطني، مو منطقة). الصياغة «الطبق المعتمد لمنطقة…» أو «يرتبط تقليديًا بـ»، ولا «مين يطبخها أحسن». ما يكون فيه خيار يحتوي الجواب (نجد مع القصيم). المطازيز والعريكة والمعصوب ما لها منطقة مؤكدة فما تدخل.",
      "playerSolve": "اللي من المنطقة يعرفها والباقي يتصنّع الثقة؛ الخصم يقرأ مين يبلّف.",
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
          "key": "dish-to-region",
          "name": "الأكلة ← المنطقة",
          "brief": "«{الأكلة} أكلة مشهورة في…؟» وأربع مناطق"
        },
        {
          "key": "region-to-dish",
          "name": "المنطقة ← الأكلة",
          "brief": "«لو رحت {المنطقة}، وش الأكلة اللي بيقدمونها لك؟» والخيارات أكلات"
        }
      ],
      "capacity": 4
    },
    {
      "familyKey": "dish-alias",
      "name": "وش يسمونها هناك؟",
      "description": "اسم ثاني للأكلة نفسها في بلد ثاني، من سجلات Data المؤكدة بس: الكبسة ← «مكبوس» في بقية الخليج، الفلافل ← «طعمية» في مصر، ورق العنب ← «يبرق» في سوريا و«محشي» في مصر. الاسم اللي مكانه مو مؤكد ما يدخل.",
      "playerSolve": "اللي سافر أو له أهل هناك يعرف، والخصم يقرأ الثقة.",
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
          "key": "alias-by-place",
          "name": "اسمها في مكان",
          "brief": "«{الأكلة} وش يسمونها في {مكان}؟» وأربعة أسماء"
        }
      ],
      "capacity": 4
    },
    {
      "familyKey": "home-dish-main-ingredient-open",
      "name": "وش المكوّن الأساسي؟",
      "description": "سؤال سهل ومباشر عن المكوّن الأساسي المتفق عليه بلا خلاف في أكلة من سفرة البيت السعودي أو الشامي أو المصري المعروف عندنا (مثل: الجريش ← قمح مجروش، المعصوب ← موز وخبز، التبولة ← بقدونس وبرغل، البلاليط ← شعيرية، الكليجا ← دبس التمر، الحمص ← حمص وطحينة). ممنوع المقادير التفصيلية أو الوصفات اللي تختلف من بيت لبيت؛ المطلوب المكوّن الرئيسي اللي يعرفه الكل.",
      "playerSolve": "تذكّر الأساس اللي تنطبخ منه الأكلة واختر المكوّن الصح.",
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
          "key": "core-base",
          "name": "الأساس الرئيسي للأكلة",
          "brief": "«وش المكوّن الأساسي اللي تُصنع منه أكلة {أكلة}؟» (الجريش ← قمح مجروش، المعصوب ← موز وخبز)"
        }
      ]
    },
    {
      "familyKey": "home-dish-cooking-style-open",
      "name": "كيف تنطبخ وتتقدّم؟",
      "description": "سؤال سهل وممتع عن طريقة طبخ أو تقديم مشهورة ومميّزة لأكلة من سفرة البيت (مثل: المندي يُطبخ تقليدياً في حفرة/تنور، المظبي يُشوى على الحجر، السليق يُطبخ الرز فيه مع الحليب، التميس يُخبز في التنور، المقلوبة تُقلب من القدر في الصحن عند التقديم). ممنوع الخلافات المناطقية حول أصل الأكلة؛ التركيز على طريقة الطبخ أو التقديم الواضحة والمؤكدة. السؤال جملة وحدة مباشرة من 9 كلمات بالكثير، بدون قصة ولا مقدمة.",
      "playerSolve": "اربط الأكلة بطريقة طبخها أو تقديمها المشهورة.",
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
          "key": "cooking-method",
          "name": "طريقة الطبخ أو التقديم",
          "brief": "«أكلة {أكلة} وش الشي اللي يميّز طريقة طبخها أو تقديمها؟» (المظبي ← على الحجر، السليق ← بالحليب)"
        }
      ]
    },
    {
      "familyKey": "home-dish-occasion-and-meal-open",
      "name": "متى ناكلها؟",
      "description": "سؤال سهل وقريب من حياتنا اليومية عن وقت أو مناسبة الأكلة المشهورة على سفرة البيت السعودي (مثل: أشهر أطباق سفرة رمضان مثل السمبوسة وشوربة الحب، أكلات الفطور الشعبي مثل الفول والتميس والشكشوكة والكبدة، أطباق الولائم والمناسبات مثل المفطح). إجابة واحدة واضحة ومميزة عن باقي الخيارات بلا لبس. بس الأكلات اللي وقتها ثابت عند الكل، مثل السمبوسة في رمضان. لو الجواب يختلف من بيت لبيت أو من منطقة لمنطقة، اترك السؤال.",
      "playerSolve": "تخيّل السفرة واختر الأكلة أو المناسبة اللي تناسبها.",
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
          "key": "meal-or-occasion",
          "name": "الوجبة أو المناسبة",
          "brief": "«أي أكلة من هذولا هي الأشهر على سفرة {مناسبة/وجبة}؟»"
        }
      ]
    },
    {
      "familyKey": "home-dish-everyday-pick-open",
      "name": "مين فيهم؟ (فروقات سفرة البيت)",
      "description": "مقارنة سهلة ومباشرة بين 4 أكلات أو بهارات أو أدوات معروفة في البيت السعودي، وواحد بس ينطبق عليه الوصف اليومي البسيط (مثل: أي أكلة من هذولا حلوة مو مالحة؟ ← المعصوب أو العريكة أو الكليجا؛ وش الفرق الأشهر بين الفتوش والتبولة؟ ← الفتوش فيه خبز محمص؛ أي أداة تُستخدم لصب القهوة السعودية؟ ← الدلة؛ أي بهار لونه أصفر قوي؟ ← الكركم). ممنوع الأسئلة الجدلية عن المنطقة أو الأصل. السؤال جملة وحدة مباشرة من 9 كلمات بالكثير، بدون قصة ولا مقدمة. الشكل: «مين فيهم…؟».",
      "playerSolve": "فرّق بين أكلات وأدوات وبهارات البيت السعودي واختر الإجابة الواضحة.",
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
          "key": "which-home-item",
          "name": "أي واحد فيهم؟",
          "brief": "«أي واحد من هذولا ينطبق عليه {وصف بسيط ومشهور من سفرة البيت}؟»"
        },
        {
          "key": "simple-dish-diff",
          "name": "الفرق السهل بين أكلتين",
          "brief": "«وش الفرق الأشهر بين {أكلة ١} و{أكلة ٢}؟» (الفتوش والتبولة، المندي والمظبي)"
        }
      ]
    },
    {
      "familyKey": "food-per-capita",
      "name": "نصيب الفرد",
      "description": "كم كيلو رز أو دجاج أو تمر نصيب الفرد في السعودية بالسنة (تصميم 2026-12-18: الأصناف الثلاثة اللي على سفرتنا). الصياغة «نصيب الفرد» مو «كم ياكل»، والسنة في السؤال دائمًا (D-005). الرقم يسحبه المحرك من ملف Data المسجّل له (content-sources/food/saudi-gulf-dishes/numbers-per-capita.json، FAOSTAT)، والموديل ما يكتب الرقم. بيانات الهيئة العامة للإحصاء (facts-per-capita.json) جاهزة لما يتحوّل السجل لها. المؤشر بخطوة كيلو، والرقم ما يجي في النص. ما يجتمع سؤالان منها في دفعة وحدة من خمسة.",
      "playerSolve": "قدّر الكيلوات بمرساة («تقريبًا كيلو في الأسبوع؟») وتجادلوا.",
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
      "variants": [
        {
          "key": "per-capita-kg",
          "name": "كيلو للفرد بالسنة",
          "brief": "«في 2024، كم كيلو دجاج نصيب الفرد في السعودية بالسنة؟»",
          "closestSliderMode": "numeric-range"
        }
      ],
      "capacity": 40,
      "pausedReason": "أوقفها المالك (2026-12-21): أسئلة جدول FAOSTAT لاستهلاك الفرد في دول الخليج جافة ومملة في اللعب، واستُبدلت بعوائل سفرة البيت اليومية (السعرات، أوقات الطبخ، النسب الغذائية، وتذكّر اللون)."
    },
    {
      "familyKey": "home-dish-calories-open",
      "name": "كم سعرة حرارية فيها؟",
      "description": "تخمين عدد السعرات الحرارية التقريبي في أكلات أو مكوّنات معروفة من سفرة البيت السعودي والعربي بحصة واضحة ومحددة بدقة في السؤال (مثل: حبة سمبوسة لحم مقلية، حبة تمر سكري، حبة فلافل مقلية، ملعقة كبيرة طحينة، كوب شوربة عدس، 100 جرام رز مطبوخ). الحصة والوزن أو العدد لازم يكون واضح في السؤال عشان يكون الرقم موثّقاً وقابلاً للتحقق (USDA / مصادر غذائية معتمدة). أسئلة تفتح نقاش وحماس على السفرة.",
      "playerSolve": "قدّر السعرات الحرارية في الحصة المحددة واختر أقرب رقم.",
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
          "key": "calories-per-serving",
          "name": "سعرات الحصة أو الحبة",
          "brief": "«كم سعرة حرارية تقريباً في {حبة/ملعقة/كوب} من {أكلة معروفة}؟» (حبة تمر سكري، حبة فلافل، ملعقة طحينة)",
          "closestSliderMode": "numeric-range"
        }
      ]
    },
    {
      "familyKey": "home-dish-kitchen-time-open",
      "name": "أرقام المطبخ والطبخ",
      "description": "تخمين أوقات الطبخ والتسوية أو درجات الحرارة القياسية المعروفة في كل بيت سعودي وعربي (مثل: كم دقيقة يحتاج البيض المسلوق عشان يستوي كامل، كم دقيقة للرز البسمتي على نار هادية، كم دقيقة للدجاج في قدر الضغط، كم درجة مئوية حرارة الفرن القياسية للكيك والمعجنات، كم ساعة يُنقع الحمص اليابس قبل الطبخ). طريقة الطبخ والوحدة (دقيقة/ساعة/درجة مئوية) تكون واضحة تماماً في السؤال، والأرقام من المعايير الطهوية المتفق عليها.",
      "playerSolve": "استحضر خبرتك في المطبخ وقدّر الوقت أو الدرجة الأقرب.",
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
      "pausedReason": "Owner review 2026-12-26: أرقام علمية عن الأكل، مو عن أكلنا له.",
      "variants": [
        {
          "key": "cooking-time",
          "name": "وقت الطبخ والتسوية",
          "brief": "«كم دقيقة تقريباً يحتاج {مكوّن/أكلة} عشان يستوي بـ{طريقة طبخ واضحة}؟»",
          "closestSliderMode": "numeric-range"
        },
        {
          "key": "cooking-temp",
          "name": "درجة حرارة الطبخ والفرن",
          "brief": "«كم درجة مئوية تقريباً حرارة {الفرن/الزيت/الماء} القياسية لـ{عملية طبخ معروفة}؟»",
          "closestSliderMode": "numeric-range"
        }
      ]
    },
    {
      "familyKey": "home-dish-nutrition-facts-open",
      "name": "نِسب وأرقام في أكلنا",
      "description": "تخمين نِسب أو أرقام حقيقية ممتعة وسهلة التخمين عن أكلات وفواكه ومكوّنات سفرتنا اليومية (مثل: كم بالمئة نسبة الماء في البطيخ أو الخيار، كم جرام بروتين في 100 جرام صدر دجاج مطبوخ أو في بيضة مسلوقة، كم جرام سكر في 100 جرام تمر، كم عدد أنواع التمور المسجّلة تقريباً في السعودية). الوحدة والمرجع (لكل 100 جرام أو لكل حبة أو نسبة مئوية) لازم تكون واضحة وموثّقة.",
      "playerSolve": "فكّر في طبيعة الأكلة وقدّر النسبة أو الرقم الأقرب.",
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
      "pausedReason": "Owner review 2026-12-26: أرقام علمية عن الأكل، مو عن أكلنا له.",
      "variants": [
        {
          "key": "water-or-nutrient-pct",
          "name": "نسبة أو جرامات في المكوّن",
          "brief": "«كم {بالمئة / جرام بروتين / جرام سكر} تقريباً في {مكوّن/فاكهة معروفة}؟»",
          "closestSliderMode": "numeric-range"
        },
        {
          "key": "food-scale-number",
          "name": "أرقام ومفاجآت أكلنا",
          "brief": "«كم {عدد/وزن/رقم قياسي} معروف عن {أكلة أو تمر أو منتج من سفرتنا}؟»",
          "closestSliderMode": "numeric-range"
        }
      ]
    },
    {
      "familyKey": "character-colour-recall",
      "name": "تذكّر اللون",
      "description": "تُعرض صورة حقيقية يجيبها المحرك فيها طبق سعودي أو خليجي معروف بالألوان، ثم تتحول أبيض وأسود، ويختار اللاعبون درجة لون قطعة واحدة مسمّاة على دائرة الألوان 0..360°. السؤال يسمّي الشي والقطعة بالضبط («تذكّر لون رز الكبسة في هذي الصورة»، «تذكّر لون الملوخية في هذي الصورة»، «تذكّر لون شعيرية البلاليط في هذي الصورة»)، والصورة فيها هذا الشي وحده، والقطعة كبيرة وواضحة وبلون واحد مشبّع يملأها. ممنوع الأسود والأبيض والرمادي والبني والبيج والفضي (المحرك يرفضها)، وممنوع ذكر اسم اللون في السؤال أو مكتوب على القطعة. الدرجة الصحيحة يقيسها المحرك من الصورة المجلوبة نفسها، مو من ذاكرة الموديل (D-134، نفس مسار الأنمي والسيارات وكرة القدم): إذا ما قدر يقيس لون القطعة المسمّاة في الصورة، السؤال يسقط. لون الطبق يختلف من قدر لقدر، فالسؤال دائمًا يقول «في هذي الصورة» والجواب لون هذي الصورة بالذات. القطعة جزء واحد من الطبق (الرز، الملوخية، التبولة، الصلصة، الشعيرية، الكركم، الزعفران)، وما تدخل إلا إذا لونها في الصورة مشبّع (أصفر الزعفران، أخضر الملوخية والتبولة، أحمر الطماطم والبهار)؛ الدجاج أو اللحم البني ما يدخل.",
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
          "key": "dish-part",
          "name": "لون جزء من الطبق",
          "brief": "جزء واحد مسمّى من طبق سعودي أو خليجي معروف، بلون مشبّع في الصورة، «في هذي الصورة»",
          "closestSliderMode": "colour-hue"
        }
      ]
    },
    {
      "familyKey": "goes-with",
      "name": "وش يجي معها؟",
      "description": "وش ينحط مع الأكلة أو جواها أو فوقها. الأكلة مشهورة والاختيارات كلها تنأكل. السؤال وجوابه من bank بالحرف (content-sources/food/saudi-gulf-dishes/goes-with.json).",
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
          "capacity": 5
        },
        {
          "key": "filling",
          "name": "جواها",
          "brief": "What a stuffed or rolled dish holds inside.",
          "evidenceType": "none",
          "capacity": 2
        },
        {
          "key": "on-top",
          "name": "فوقها",
          "brief": "What is put on top of a dish.",
          "evidenceType": "none",
          "capacity": 9
        }
      ],
      "capacity": 16,
      "bank": [
        {
          "key": "sgd-with-jareesh-kashna",
          "variant": "on-top",
          "difficulty": "easy",
          "brief": "الجريش تنحط فوقه كشنة البصل.",
          "subject": [
            "الجريش",
            "Jareesh"
          ],
          "prompt": "وش يحطون فوق الجريش عادةً؟",
          "options": [
            "كشنة البصل",
            "قشطة وعسل",
            "جبن مبشور",
            "لبن بخيار"
          ],
          "reasons": [
            "فوق المعصوب مو الجريش",
            "فوق المكرونة",
            "جنب الرز مو فوق الجريش"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://ar.wikipedia.org/wiki/%D8%AC%D8%B1%D9%8A%D8%B4",
              "quote": "بصل يحمر في الزيت حتى يحمر ويوضع على الوجه"
            }
          ]
        },
        {
          "key": "sgd-with-foul-tamees",
          "variant": "sauce-or-side",
          "difficulty": "easy",
          "brief": "الخبز المشهور مع الفول في فطورنا هو التميس.",
          "subject": [
            "الفول",
            "التميس"
          ],
          "prompt": "وش الخبز المشهور مع الفول في الفطور؟",
          "options": [
            "تميس",
            "رقاق",
            "باقيت",
            "تورتيلا"
          ],
          "reasons": [
            "خبز الثريد",
            "خبز فطور برا",
            "خبز لف معروف"
          ],
          "readings": [
            {
              "source": "saudipedia.com",
              "url": "https://saudipedia.com/%D8%A7%D9%84%D8%AA%D9%85%D9%8A%D8%B3",
              "quote": "ويأكل السعوديون التميس عادة مع طبق الفول"
            }
          ]
        },
        {
          "key": "sgd-with-kabsa-daqoos",
          "variant": "sauce-or-side",
          "difficulty": "easy",
          "brief": "الصلصة الحمراء الحارة جنب الكبسة اسمها دقوس.",
          "subject": [
            "الكبسة",
            "الدقوس"
          ],
          "prompt": "وش الصوص الأحمر الحار جنب الكبسة؟",
          "options": [
            "دقوس",
            "هريسة",
            "كاتشب",
            "سويت تشيلي"
          ],
          "reasons": [
            "صوص أحمر حار مغربي",
            "أشهر صوص أحمر",
            "أحمر وحار شوي"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Kabsa",
              "quote": "served hot with daqqūs"
            },
            {
              "source": "mawdoo3.com",
              "url": "https://mawdoo3.com/%D8%B7%D8%B1%D9%8A%D9%82%D8%A9_%D8%B9%D9%85%D9%84_%D8%A7%D9%84%D8%AF%D9%82%D9%88%D8%B3_%D9%84%D9%84%D9%83%D8%A8%D8%B3%D8%A9",
              "quote": "إضافة العديد من الصلصات المتنوعة بجانبها ولعل أهمها الدقوس"
            }
          ]
        },
        {
          "key": "sgd-with-balaleet-egg",
          "variant": "on-top",
          "difficulty": "medium",
          "brief": "البلاليط شعيرية حلوة ويحطون فوقها بيض.",
          "subject": [
            "البلاليط",
            "Balaleet"
          ],
          "prompt": "وش يحطون فوق البلاليط الحلوة؟",
          "options": [
            "بيض",
            "لحم مفروم",
            "جبن أبيض",
            "حمص"
          ],
          "reasons": [
            "مالح مع شعيرية",
            "مالح للفطور",
            "ينحط فوق أكلات كثيرة"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Balaleet",
              "quote": "served with an overlying egg omelette"
            },
            {
              "source": "Wikipedia",
              "url": "https://ar.wikipedia.org/wiki/%D8%A8%D9%84%D8%A7%D9%84%D9%8A%D8%B7",
              "quote": "ويقدّم عادةً مع البيض المقلي."
            }
          ]
        },
        {
          "key": "sgd-with-kabsa-raisins",
          "variant": "on-top",
          "difficulty": "easy",
          "brief": "الكبسة تتزين بالزبيب واللوز.",
          "subject": [
            "الكبسة",
            "Kabsa"
          ],
          "prompt": "وش الفاكهة المجففة اللي تنرش فوق الكبسة؟",
          "options": [
            "زبيب",
            "تين",
            "مشمش",
            "توت"
          ],
          "reasons": [
            "فاكهة مجففة معروفة",
            "ينحط مجفف مع أكلات ثانية",
            "فاكهة مجففة صغيرة"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://ar.wikipedia.org/wiki/%D9%83%D8%A8%D8%B3%D8%A9",
              "quote": "وتُزيّن باللوز المقشر والزبيب والصنوبر المقلي"
            }
          ]
        },
        {
          "key": "sgd-with-mutabbaq-egg",
          "variant": "filling",
          "difficulty": "medium",
          "brief": "حشوة المطبق المالح لحم مفروم مع بيض وكراث.",
          "subject": [
            "المطبق",
            "Murtabak"
          ],
          "prompt": "وش يخلطون مع لحم المطبق المالح؟",
          "options": [
            "بيض",
            "رز",
            "حمص",
            "مكرونة"
          ],
          "reasons": [
            "حشوة محاشي مع اللحم",
            "يجي مع اللحم في أكلات",
            "يجي معها لحم مفروم"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Murtabak",
              "quote": "usually stuffed with beaten eggs, chopped leeks, chives, or green onion, and minced meat"
            }
          ]
        },
        {
          "key": "sgd-with-masoub-honey",
          "variant": "on-top",
          "difficulty": "easy",
          "brief": "المعصوب ينصب فوقه عسل.",
          "subject": [
            "المعصوب",
            "Masoob"
          ],
          "prompt": "وش يصبون فوق المعصوب؟",
          "options": [
            "عسل",
            "دبس رمان",
            "طحينة",
            "دقوس"
          ],
          "reasons": [
            "لونه قريب من العسل",
            "تنصب فوق أكلات كثيرة",
            "ينصب جنب الرز"
          ],
          "readings": [
            {
              "source": "webteb.com",
              "url": "https://www.webteb.com/diet/recipes/%D8%A7%D9%84%D9%85%D8%B9%D8%B5%D9%88%D8%A8_772",
              "quote": "افرد المكونات في الطبق، ثم رش العسل عشوائيًّا."
            },
            {
              "source": "Wikipedia",
              "url": "https://ar.wikipedia.org/wiki/%D9%85%D8%B9%D8%B5%D9%88%D8%A8",
              "quote": "وطرأت عليه إضافات أخرى مع مرور الوقت كالعسل والسمن والقشطة"
            }
          ]
        },
        {
          "key": "sgd-with-falafel-tahini",
          "variant": "sauce-or-side",
          "difficulty": "easy",
          "brief": "الفلافل صوصها المعروف الطحينة.",
          "subject": [
            "الفلافل",
            "Falafel"
          ],
          "prompt": "وش الصوص المشهور مع الفلافل؟",
          "options": [
            "طحينة",
            "رانش",
            "باربكيو",
            "مايونيز"
          ],
          "reasons": [
            "صوص أبيض للمقليات",
            "صوص ساندوتشات",
            "أبيض ومنتشر في الساندوتشات"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Falafel",
              "quote": "Falafel is commonly accompanied by tahini sauce."
            }
          ]
        },
        {
          "key": "sgd-with-hummus-olive-oil",
          "variant": "on-top",
          "difficulty": "easy",
          "brief": "صحن الحمص يتزين بزيت الزيتون.",
          "subject": [
            "الحمص",
            "Hummus"
          ],
          "prompt": "وش يصبون على وجه صحن الحمص؟",
          "options": [
            "زيت زيتون",
            "زيت سمسم",
            "دبس تمر",
            "خل أبيض"
          ],
          "reasons": [
            "الطحينة أصلها سمسم",
            "ينصب على أكلات كثيرة",
            "ينصب على السلطات"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Hummus",
              "quote": "The standard garnish includes olive oil, a few whole chickpeas, parsley, and paprika."
            }
          ]
        },
        {
          "key": "sgd-with-musakhan-sumac",
          "variant": "on-top",
          "difficulty": "medium",
          "brief": "المسخن مشهور بالسماق مع البصل والدجاج.",
          "subject": [
            "المسخن",
            "Musakhan"
          ],
          "prompt": "وش البهار اللي يشتهر فيه المسخن؟",
          "options": [
            "سماق",
            "كركم",
            "كاري",
            "هيل"
          ],
          "reasons": [
            "بهار دجاج معروف",
            "بهار دجاج معروف بلونه",
            "بهار بيوتنا"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Musakhan",
              "quote": "roasted chicken baked with onions, sumac, allspice, saffron, and fried pine nuts"
            }
          ]
        },
        {
          "key": "sgd-with-shish-tawook-garlic",
          "variant": "sauce-or-side",
          "difficulty": "easy",
          "brief": "شيش طاووق يجي معه صوص الثوم.",
          "subject": [
            "شيش طاووق",
            "Shish taouk"
          ],
          "prompt": "وش الصوص المشهور مع شيش طاووق؟",
          "options": [
            "ثوم",
            "ترياكي",
            "تارتار",
            "باربكيو"
          ],
          "reasons": [
            "صوص دجاج مشوي",
            "أبيض بس للسمك",
            "صوص مشاوي معروف"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Shish_taouk",
              "quote": "usually served with toum (a garlic paste sauce), hummus and tabbouleh"
            }
          ]
        },
        {
          "key": "sgd-with-kibbeh-pine-nuts",
          "variant": "filling",
          "difficulty": "medium",
          "brief": "حشوة الكبة المقلية فيها لحم مع صنوبر.",
          "subject": [
            "الكبة",
            "Kibbeh"
          ],
          "prompt": "وش المكسرات المشهورة داخل حشوة الكبة؟",
          "options": [
            "صنوبر",
            "كاجو",
            "فول سوداني",
            "بندق"
          ],
          "reasons": [
            "مكسرات تنرش على الرز",
            "مكسرات موجودة بكل بيت",
            "مكسرات صغيرة ومدورة"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Kibbeh",
              "quote": "forming it into ovoid shapes, with toasted pine nuts and spices"
            }
          ]
        },
        {
          "key": "sgd-with-koshary-chickpeas",
          "variant": "on-top",
          "difficulty": "medium",
          "brief": "الكشري ينرش فوقه حمص وبصل مقرمش.",
          "subject": [
            "الكشري",
            "Koshary"
          ],
          "prompt": "وش البقول اللي تنحط فوق صحن الكشري؟",
          "options": [
            "حمص",
            "فاصوليا",
            "بازلاء",
            "لوبيا"
          ],
          "reasons": [
            "بقول مع الصلصة الحمراء",
            "تنحط مع الرز",
            "بقول معروفة في مصر"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Koshary",
              "quote": "topped with chickpeas, a garlicky tomato sauce, garlic vinegar, and crispy fried onions"
            }
          ]
        },
        {
          "key": "sgd-with-molokhia-garlic",
          "variant": "on-top",
          "difficulty": "easy",
          "brief": "طشة الملوخية ثوم وكزبرة ينقلون بالسمن وينضافون آخر شي.",
          "subject": [
            "الملوخية",
            "Mulukhiyah"
          ],
          "prompt": "وش أساس طشة الملوخية؟",
          "options": [
            "ثوم",
            "زنجبيل",
            "طماطم",
            "فلفل رومي"
          ],
          "reasons": [
            "نكهة قوية تنقلي",
            "تنقلي في أكلات كثيرة",
            "ينقلي في الصالونات"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Mulukhiyah",
              "quote": "Coriander and garlic are fried separately in ghee or oil to make the ta'leyya"
            }
          ]
        },
        {
          "key": "sgd-with-lentil-soup-lemon",
          "variant": "sauce-or-side",
          "difficulty": "easy",
          "brief": "شوربة العدس ينعصر عليها ليمون.",
          "subject": [
            "شوربة العدس",
            "Lentil soup"
          ],
          "prompt": "وش يعصرون على شوربة العدس؟",
          "options": [
            "ليمون",
            "برتقال",
            "رمان",
            "طماطم"
          ],
          "reasons": [
            "حمضي وينعصر بعد",
            "يعطي حموضة",
            "تعطي حموضة ولون"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Lentil_soup",
              "quote": "served with a lemon for squeezing"
            }
          ]
        },
        {
          "key": "sgd-with-harees-ghee",
          "variant": "on-top",
          "difficulty": "medium",
          "brief": "الهريس ينصب على وجهه سمن.",
          "subject": [
            "الهريس",
            "Harees"
          ],
          "prompt": "وش يصبون على وجه الهريس؟",
          "options": [
            "سمن",
            "طحينة",
            "دبس رمان",
            "دقوس"
          ],
          "reasons": [
            "تنصب فوق أكلات كثيرة",
            "ينصب على المقبلات",
            "ينصب جنب الرز"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Harees",
              "quote": "It is often garnished with ghee for added flavor."
            },
            {
              "source": "Wikipedia",
              "url": "https://ar.wikipedia.org/wiki/%D9%87%D8%B1%D9%8A%D8%B3",
              "quote": "يتم تسخين السمن ليوضع على رأس الطبق"
            }
          ]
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
          "brief": "نداء «الغدا جاهز»، بيّاع البليلة",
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
