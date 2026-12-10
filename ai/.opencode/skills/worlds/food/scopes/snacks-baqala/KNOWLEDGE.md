# Scope Knowledge Profile: snacks-baqala

> Family catalog: the Gate 1 families (owner, 2026-12-10) plus colour recall
> for مين أقرب (owner, 2026-12-10, after Gate 1). «لا تحرقها» (`dish-ingredients`)
> draws only from owner-approved records in `content-sources/food/snacks-baqala/dishes.json`.

## Identity / Boundaries
Snacks & Childhood Baqala as players in the region know them: «سناكات البقالة». See SCOPE.md for the boundary.

## Strong Content Territories
Awaiting the Families text.

## Weak / Boring Territories
Awaiting the Families text.

## Machine-Readable Family Catalog

The Food Signature «لا تحرقها» (roadmap §16.10), composed by the engine from the Scope's owner-approved dish records, then the Gate 1 families for اقرأ خصمك، مين أقرب and القنبلة, and `character-colour-recall` (مين أقرب `colour-hue`, D-134).

```akwaan-families
{
  "version": 1,
  "scope": "food.snacks-baqala",
  "families": [
    {
      "familyKey": "dish-ingredients",
      "name": "لا تحرقها: مكوّنات الطبق",
      "description": "منتج بقالة معروف (بيكنك، ڤيمتو…)؛ منتج البقالة يقوم مقام الطبق (موافقة المالك، البوابة 1). ثماني بطاقات: خمس من المكوّنات اللي يعرف الناس الطبق فيها (معرفة عامة، مو وصفة بالمقادير)، وثلاث من طبق جار وغلط بوضوح. الإضافة اللي «تجي أحيانًا» ما تطلع بطاقة أبدًا. المحرك يركّب الطبق من سجل اعتمده المالك، والموديل ما يكتب شي. الزوايا: وش داخلها؟.",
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
      "pausedReason": "«الطبق» هنا منتج بقالة (موافقة المالك، البوابة 1). لا تحرقها يتركّب من سجل أطباق يكتبه دور Data (content-sources/food/snacks-baqala/dishes.json) ويعتمده المالك: المحرك ما يكتب المكوّنات من ذاكرة الموديل (D-006). المكوّنات هي المعروفة عند الناس، مو وصفة بمصادر (المالك، 2026-12-10)، ومراجعة المالك لقائمة الأطباق هي الاعتماد: الطبق يُسحب لما يكون status \"approved\"، و\"pending\" ما يُسحب. تنفتح العائلة بقرار المالك بعد ما يعتمد قائمة أطباق هذا السكوب.",
      "capacity": 25
    },
    {
      "familyKey": "food-photo",
      "name": "وش هذا؟ (صورة أكل)",
      "description": "منتجات البقالة المعلّبة وشخصياتها. صورة واحدة حقيقية بدون اسم الطبق أو المنتج أو المطعم مكتوب (لا منيو ولا علبة ولا غلاف ولا لافتة، D-013). كل صورة تحمل مصدرها وادعاء مكتوب بما تعرضه (D-116). الإجابات المقبولة بالعربي وكتابته الشائعة وبالإنجليزي إذا كان معروف به (D-124).",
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
      "pausedReason": "تنتظر دور Data: البيانات اللي تقوم عليها (قائمة العناصر وأسماؤها المقبولة) ما انعلّمت `ready` في docs/content/scopes/food/snacks-baqala/DATA.md بعد، والمحرك ما يولّد زاوية بياناتها ناقصة (خط الإنتاج، الخطوة 1).",
      "variants": [
        {
          "key": "unwrapped",
          "name": "بدون غلاف",
          "brief": "الشوكولاتة أو السناك مكشوف أو مقطوع، والمقطع يبين اللي يفرّقه (فول سنيكرز عن مارس)",
          "prompt": "وش اسم هالشوكولاتة؟"
        },
        {
          "key": "mascot",
          "name": "الشخصية لأي منتج؟",
          "brief": "شخصية المنتج بدون كتابة (Chester ← تشيتوس، Mr. P ← برينقلز)",
          "prompt": "هالشخصية لأي منتج؟"
        }
      ],
      "capacity": 40
    },
    {
      "familyKey": "product-origin",
      "name": "أصله من وين؟",
      "description": "بلد منشأ منتج بقالة معروف من مرجع موسوعي (ڤيمتو ← بريطانيا). المدينة للمشهور فقط.",
      "playerSolve": "الكل يظنه محلي، واللي يعرف يتصنّع.",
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
      "pausedReason": "تنتظر دور Data: البيانات اللي تقوم عليها (بلد المنشأ من مصدرين) ما انعلّمت `ready` في docs/content/scopes/food/snacks-baqala/DATA.md بعد، والمحرك ما يولّد زاوية بياناتها ناقصة (خط الإنتاج، الخطوة 1).",
      "variants": [
        {
          "key": "country-of-origin",
          "name": "بلد المنشأ",
          "brief": "«{منتج} أصله من أي دولة؟»"
        }
      ],
      "capacity": 25
    },
    {
      "familyKey": "who-makes-it",
      "name": "مين يصنعها؟",
      "description": "الشركة اللي تصنع منتج بقالة (Bounty ← Mars)، من مرجعين ومع تاريخ للمنتجات اللي تغيّر مالكها (برينقلز ما تنسأل إلا مع سنة).",
      "playerSolve": "اللي يقرأ الغلاف يعرف، والخصم يقرأ.",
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
      "pausedReason": "تنتظر دور Data: البيانات اللي تقوم عليها (الشركة الصانعة من مرجعين مع التاريخ) ما انعلّمت `ready` في docs/content/scopes/food/snacks-baqala/DATA.md بعد، والمحرك ما يولّد زاوية بياناتها ناقصة (خط الإنتاج، الخطوة 1).",
      "variants": [
        {
          "key": "maker",
          "name": "الشركة الصانعة",
          "brief": "«{منتج} تصنعها أي شركة؟»"
        },
        {
          "key": "not-from-maker",
          "name": "مو من الشركة",
          "brief": "«أي واحد من هذي مو من {شركة}؟»"
        }
      ],
      "capacity": 25
    },
    {
      "familyKey": "order-position",
      "name": "بين مرجعين",
      "description": "موضع نزول منتج بقالة بين نزولين معروفين. بدون أرقام في السؤال؛ السنة والمرساتان من مصدرين يسجلها Data.",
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
      "pausedReason": "تنتظر دور Data: البيانات اللي تقوم عليها (سنوات النزول من مصدرين) ما انعلّمت `ready` في docs/content/scopes/food/snacks-baqala/DATA.md بعد، والمحرك ما يولّد زاوية بياناتها ناقصة (خط الإنتاج، الخطوة 1).",
      "variants": [
        {
          "key": "timeline-anchors",
          "name": "خط زمني بين مرساتين",
          "brief": "«وين يجي نزول كيت كات، بين “ڤيمتو ينخلق” و“كندر سربرايز ينزل”؟»",
          "closestSliderMode": "between-anchors"
        }
      ],
      "capacity": 40
    },
    {
      "familyKey": "character-colour-recall",
      "name": "تذكّر اللون",
      "description": "تُعرض صورة حقيقية يجيبها المحرك فيها منتج بقالة معروف من غلافه أو مشروب معروف بالألوان، ثم تتحول أبيض وأسود، ويختار اللاعبون درجة لون قطعة واحدة مسمّاة على دائرة الألوان 0..360°. السؤال يسمّي الشي والقطعة بالضبط («تذكّر لون خلفية كيس شيبس عمان»، «تذكّر لون غلاف كيت كات»)، والصورة فيها هذا الشي وحده، والقطعة كبيرة وواضحة وبلون واحد مشبّع يملأها. ممنوع الأسود والأبيض والرمادي والبني والبيج والفضي (المحرك يرفضها)، وممنوع ذكر اسم اللون في السؤال أو مكتوب على القطعة. الدرجة الصحيحة يقيسها المحرك من الصورة المجلوبة نفسها، مو من ذاكرة الموديل (D-134، نفس مسار الأنمي والسيارات وكرة القدم): إذا ما قدر يقيس لون القطعة المسمّاة في الصورة، السؤال يسقط. منتج له غلاف واحد ثابت من سنين، ولون خلفيته الغالب واضح؛ الغلاف اللي فيه لونين بنفس الحجم ما يدخل. اسم المنتج على الغلاف ما يضر هنا (الجواب درجة لون، D-013)، لكن نكهة اسمها لون («Red»، «Blue») ما تدخل.",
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
          "key": "pack-colour",
          "name": "لون الغلاف",
          "brief": "منتج بقالة واحد بغلافه الأصلي المعروف، والقطعة هي لون خلفية الغلاف الغالب (مو الشعار ولا الكتابة)",
          "closestSliderMode": "colour-hue"
        },
        {
          "key": "drink-colour",
          "name": "لون المشروب",
          "brief": "مشروب بقالة معروف بلونه في كاس شفاف أو قارورة شفافة (ڤيمتو، تانج برتقال)، والسؤال يقول «في هذي الصورة»",
          "closestSliderMode": "colour-hue"
        }
      ],
      "capacity": 40
    }
  ]
}
```
