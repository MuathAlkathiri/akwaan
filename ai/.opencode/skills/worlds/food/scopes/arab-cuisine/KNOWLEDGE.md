# Scope Knowledge Profile: arab-cuisine

> Family catalog: the Gate 1 families (owner, 2026-12-10) plus colour recall
> for مين أقرب (owner, 2026-12-10, after Gate 1). «لا تحرقها» (`dish-ingredients`)
> draws only from owner-approved records in `content-sources/food/arab-cuisine/dishes.json`.

## Identity / Boundaries
Arab Cuisine as players in the region know them: «مطبخ عربي». See SCOPE.md for the boundary.

## Strong Content Territories
Awaiting the Families text.

## Weak / Boring Territories
Awaiting the Families text.

## Machine-Readable Family Catalog

The Food Signature «لا تحرقها» (roadmap §16.10), composed by the engine from the Scope's owner-approved dish records, then the Gate 1 families for اقرأ خصمك، مين أقرب and القنبلة, and `character-colour-recall` (مين أقرب `colour-hue`, D-134).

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
      "pausedReason": "لا تحرقها يتركّب من سجل أطباق يكتبه دور Data (content-sources/food/arab-cuisine/dishes.json) ويعتمده المالك: المحرك ما يكتب المكوّنات من ذاكرة الموديل (D-006). المكوّنات هي المعروفة عند الناس، مو وصفة بمصادر (المالك، 2026-12-10)، ومراجعة المالك لقائمة الأطباق هي الاعتماد: الطبق يُسحب لما يكون status \"approved\"، و\"pending\" ما يُسحب. تنفتح العائلة بقرار المالك بعد ما يعتمد قائمة أطباق هذا السكوب.",
      "capacity": 25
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
      "pausedReason": "تنتظر دور Data: البيانات اللي تقوم عليها (قائمة العناصر وأسماؤها المقبولة) ما انعلّمت `ready` في docs/content/scopes/food/arab-cuisine/DATA.md بعد، والمحرك ما يولّد زاوية بياناتها ناقصة (خط الإنتاج، الخطوة 1).",
      "variants": [
        {
          "key": "dish",
          "name": "اسم الأكلة",
          "brief": "صورة طبق عربي معروف (ملوخية، منسف). التوائم البصرية (حمص ومتبل بعيد، فتوش وتبولة بصورة سيئة) ما تدخل",
          "prompt": "وش اسم هالأكلة؟"
        }
      ],
      "capacity": 50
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
      "pausedReason": "تنتظر دور Data: البيانات اللي تقوم عليها (جملة national dish من مصدرين) ما انعلّمت `ready` في docs/content/scopes/food/arab-cuisine/DATA.md بعد، والمحرك ما يولّد زاوية بياناتها ناقصة (خط الإنتاج، الخطوة 1).",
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
      "capacity": 15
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
      "pausedReason": "تنتظر دور Data: البيانات اللي تقوم عليها (الأسماء البديلة من مصدرين) ما انعلّمت `ready` في docs/content/scopes/food/arab-cuisine/DATA.md بعد، والمحرك ما يولّد زاوية بياناتها ناقصة (خط الإنتاج، الخطوة 1).",
      "variants": [
        {
          "key": "alias-by-country",
          "name": "اسمها في بلد",
          "brief": "«{أكلة} في {بلد}، وش يسمونها في {بلد}؟»"
        }
      ],
      "capacity": 20
    },
    {
      "familyKey": "food-per-capita",
      "name": "نصيب الفرد",
      "description": "كم كيلو من صنف نصيب الفرد في دولة عربية بالسنة. الرقم من FAOSTAT «food available for consumption» (عن طريق Our World in Data)، والسنة مكتوبة في السؤال دائمًا (D-005)، والصياغة «نصيب الفرد» مو «كم ياكل». المؤشر مشترك للعائلة: من 0 إلى 100 كيلو بخطوة 1. لا سؤال عن لحم الخنزير. ما يجتمع سؤالان منها في دفعة وحدة من خمسة.",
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
      "pausedReason": "يتركّب من سجل أرقام (content-sources/food/arab-cuisine/numbers-per-capita.json) عن طريق sourced-numbers.ts، مثل أرقام GTA وماينكرافت. ينقصه: السجل من Data (موثّق، بسنته وتقريبه)، ومدخل SourcedNumberFamily للسكوب بمقياس per_capita_kg في المحرك. الملف موجود من Data بشكل rows، وsourced-numbers.ts يقرأ records بشكل GTA (metric/value/sources/confidence لكل سجل)، فيلزم توحيد الشكل. يُضاف المدخل لما يعلّم Data البيانات ready.",
      "variants": [
        {
          "key": "per-capita-kg",
          "name": "كيلو للفرد بالسنة",
          "brief": "«كم كيلو سمك نصيب الفرد في مصر بالسنة؟ (2024)» ← 20",
          "closestSliderMode": "numeric-range"
        }
      ],
      "capacity": 40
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
      "status": "active",
      "variants": [
        {
          "key": "dish-part",
          "name": "لون الطبق أو جزء منه",
          "brief": "طبق عربي معروف أو جزء مسمّى منه، بلون مشبّع في الصورة، «في هذي الصورة»",
          "closestSliderMode": "colour-hue"
        }
      ],
      "capacity": 30
    }
  ]
}
```
