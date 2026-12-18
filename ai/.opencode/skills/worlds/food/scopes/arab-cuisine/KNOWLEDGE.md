# Scope Knowledge Profile: arab-cuisine

> Family catalog: Food redesign (owner, 2026-12-18), `docs/content/scopes/food/REDESIGN-2026-12-18.md`. It supersedes the Gate 1 lists (2026-12-10) where they differ. Families the redesign removes or leaves out stay below as `paused`, each with its reason; do not propose them again.

## Identity / Boundaries
«مطبخ عربي (متقاعد)». **متقاعد (المالك، 2026-12-18).** أطباقه الواضحة انتقلت إلى سفرة البيت (`saudi-gulf-dishes`). كل عائلاته موقوفة، وما ينولّد فيه شي. المجلد باقي لأن السكوب ما زال موجود في الإدارة وقاعدة البيانات لين يقرر المالك. See SCOPE.md for the boundary.

## Strong Content Territories
- لا شي: المحتوى صار في سفرة البيت.

## Weak / Boring Territories
- كل شي هنا: لا تولّد في هذا السكوب.

## Family Table

Human-readable copy of the catalog below; the engine checks both agree (keys, ratings, answer modes).

| Family | Name | لا تحرقها | اقرأ خصمك | مين أقرب | القنبلة | Answer modes | Status |
|---|---|---|---|---|---|---|---|
| `dish-ingredients` | لا تحرقها: مكوّنات الطبق | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | la_tahriqha | paused |
| `food-photo` | وش هذا؟ (صورة أكل) | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | GOOD | match | paused |
| `national-dish` | الطبق الوطني | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | paused |
| `dish-alias` | اسمها عندهم | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | paused |
| `food-per-capita` | نصيب الفرد | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | paused |
| `character-colour-recall` | تذكّر اللون | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | paused |

## Machine-Readable Family Catalog

```akwaan-families
{
  "version": 1,
  "scope": "food.arab-cuisine",
  "families": [
    {
      "familyKey": "dish-ingredients",
      "name": "لا تحرقها: مكوّنات الطبق",
      "description": "طبق شامي أو مصري أو مغاربي معروف (كشري، حمص، تبولة…)، باسم نسخته إذا تعددت. ثماني بطاقات: خمس من المكوّنات اللي يعرف الناس الطبق فيها (معرفة عامة، مو وصفة بالمقادير)، وثلاث من طبق جار وغلط بوضوح. الإضافة اللي «تجي أحيانًا» ما تطلع بطاقة أبدًا. المحرك يركّب الطبق من سجل اعتمده المالك، والموديل ما يكتب شي. الزوايا: طبق عربي معروف.",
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
      "pausedReason": "السكوب متقاعد (المالك، 2026-12-18): أطباقه الواضحة انتقلت إلى سفرة البيت (saudi-gulf-dishes). ما ينولّد فيه شي. حذف السكوب أو إخفاؤه من الإدارة وقاعدة البيانات قرار المالك. سجلات content-sources/food/arab-cuisine/dishes.json تبقى بدون استخدام."
    },
    {
      "familyKey": "food-photo",
      "name": "وش هذا؟ (صورة أكل)",
      "description": "الأطباق الشامية والمصرية والعراقية والمغاربية والسودانية واليمنية. صورة واحدة حقيقية بدون اسم الطبق أو المنتج أو المطعم مكتوب (لا منيو ولا علبة ولا غلاف ولا لافتة، D-013). كل صورة تحمل مصدرها وادعاء مكتوب بما تعرضه (D-116). الإجابات المقبولة بالعربي وكتابته الشائعة وبالإنجليزي إذا كان معروف به (D-124).",
      "playerSolve": "تعرّف على اللي في الصورة في ثانيتين وقل اسمه.",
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
      "status": "paused",
      "variants": [
        {
          "key": "dish",
          "name": "اسم الأكلة",
          "brief": "صورة طبق عربي معروف (ملوخية، منسف). التوائم البصرية (حمص ومتبل بعيد، فتوش وتبولة بصورة سيئة) ما تدخل",
          "prompt": "وش اسم هالأكلة؟"
        }
      ],
      "capacity": 50,
      "pausedReason": "السكوب متقاعد (المالك، 2026-12-18): أطباقه الواضحة انتقلت إلى سفرة البيت (saudi-gulf-dishes). ما ينولّد فيه شي. حذف السكوب أو إخفاؤه من الإدارة وقاعدة البيانات قرار المالك."
    },
    {
      "familyKey": "national-dish",
      "name": "الطبق الوطني",
      "description": "الطبق الوطني لبلد عربي، فقط حيث يقول مرجع موسوعي «national dish» بوضوح (المنسف ← الأردن). ما فيه خيار دولة تتنازع الطبق. الكشري بالصيغة العكسية فقط.",
      "playerSolve": "اللي يعرف يتصنّع الشك، والخصم يقرأ.",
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
      "variants": [
        {
          "key": "dish-to-country",
          "name": "الطبق ← البلد",
          "brief": "«{طبق} يعتبر الطبق الوطني لأي بلد؟»"
        },
        {
          "key": "country-to-dish",
          "name": "البلد ← الطبق",
          "brief": "«أي طبق من هذي هو الطبق الوطني لـ{بلد}؟»"
        }
      ],
      "capacity": 15,
      "pausedReason": "السكوب متقاعد (المالك، 2026-12-18): أطباقه الواضحة انتقلت إلى سفرة البيت (saudi-gulf-dishes). ما ينولّد فيه شي. حذف السكوب أو إخفاؤه من الإدارة وقاعدة البيانات قرار المالك. (و«البلد ← الطبق» محذوفة في التصميم.)"
    },
    {
      "familyKey": "dish-alias",
      "name": "اسمها عندهم",
      "description": "اسم الأكلة نفسها في بلد ثاني (الفتة في مصر ← الثريد في الحجاز والخليج). السؤال يحدد النسخة («الفتة في مصر») عشان ما تختلط بالفتة الشامية.",
      "playerSolve": "اللي يعرف المطبخين يعرف، والخصم يقرأ.",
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
      "variants": [
        {
          "key": "alias-by-country",
          "name": "اسمها في بلد",
          "brief": "«{أكلة} في {بلد}، وش يسمونها في {بلد}؟»"
        }
      ],
      "capacity": 20,
      "pausedReason": "السكوب متقاعد (المالك، 2026-12-18): أطباقه الواضحة انتقلت إلى سفرة البيت (saudi-gulf-dishes). ما ينولّد فيه شي. حذف السكوب أو إخفاؤه من الإدارة وقاعدة البيانات قرار المالك."
    },
    {
      "familyKey": "food-per-capita",
      "name": "نصيب الفرد",
      "description": "كم كيلو من صنف نصيب الفرد في دولة عربية بالسنة. الرقم من FAOSTAT «food available for consumption» (اللحوم والسمك مؤكدة من Our World in Data أيضًا؛ الباقي من FAOSTAT وحده، ومصدر واحد معتبر يكفي في الأكل)، والسنة مكتوبة في السؤال دائمًا (D-005)، وآخر سنة في الملف فقط، والأصناف اللي أقل من 5 كيلو ما تدخل، والصياغة «نصيب الفرد» مو «كم ياكل». المؤشر يبنيه المحرك حول الرقم بخطوة 1 (كيلو)، والرقم ما يجي في النص. لا سؤال عن لحم الخنزير. ما يجتمع سؤالان منها في دفعة وحدة من خمسة.",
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
          "brief": "«كم كيلو سمك نصيب الفرد في مصر بالسنة؟ (2024)» ← 20",
          "closestSliderMode": "numeric-range"
        }
      ],
      "capacity": 40,
      "pausedReason": "السكوب متقاعد (المالك، 2026-12-18): أطباقه الواضحة انتقلت إلى سفرة البيت (saudi-gulf-dishes). ما ينولّد فيه شي. حذف السكوب أو إخفاؤه من الإدارة وقاعدة البيانات قرار المالك."
    },
    {
      "familyKey": "character-colour-recall",
      "name": "تذكّر اللون",
      "description": "تُعرض صورة حقيقية يجيبها المحرك فيها طبق عربي معروف (شامي أو مصري أو مغاربي أو يمني) بالألوان، ثم تتحول أبيض وأسود، ويختار اللاعبون درجة لون قطعة واحدة مسمّاة على دائرة الألوان 0..360°. السؤال يسمّي الشي والقطعة بالضبط («تذكّر لون المحمّرة في هذي الصورة»، «تذكّر لون الملوخية في هذي الصورة»)، والصورة فيها هذا الشي وحده، والقطعة كبيرة وواضحة وبلون واحد مشبّع يملأها. ممنوع الأسود والأبيض والرمادي والبني والبيج والفضي (المحرك يرفضها)، وممنوع ذكر اسم اللون في السؤال أو مكتوب على القطعة. الدرجة الصحيحة يقيسها المحرك من الصورة المجلوبة نفسها، مو من ذاكرة الموديل (D-134، نفس مسار الأنمي والسيارات وكرة القدم): إذا ما قدر يقيس لون القطعة المسمّاة في الصورة، السؤال يسقط. السؤال دائمًا يقول «في هذي الصورة». القطعة جزء واحد بلون مشبّع (المحمّرة، الملوخية، التبولة، صلصة الشكشوكة)؛ الحمص والفول والخبز بيج أو بني فما تدخل.",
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
      "status": "paused",
      "variants": [
        {
          "key": "dish-part",
          "name": "لون الطبق أو جزء منه",
          "brief": "طبق عربي معروف أو جزء مسمّى منه، بلون مشبّع في الصورة، «في هذي الصورة»",
          "closestSliderMode": "colour-hue"
        }
      ],
      "capacity": 30,
      "pausedReason": "السكوب متقاعد (المالك، 2026-12-18): أطباقه الواضحة انتقلت إلى سفرة البيت (saudi-gulf-dishes). ما ينولّد فيه شي. حذف السكوب أو إخفاؤه من الإدارة وقاعدة البيانات قرار المالك."
    }
  ]
}
```
