# Scope Knowledge Profile: restaurants-fast-food

> Family catalog: the Gate 1 families (owner, 2026-12-10) plus colour recall
> for مين أقرب (owner, 2026-12-10, after Gate 1). «لا تحرقها» (`dish-ingredients`)
> draws only from owner-approved records in `content-sources/food/restaurants-fast-food/dishes.json`.

## Identity / Boundaries
Restaurants & Fast Food as players in the region know them: «مطاعم ووجبات سريعة». See SCOPE.md for the boundary.

## Strong Content Territories
Awaiting the Families text.

## Weak / Boring Territories
Awaiting the Families text.

## Machine-Readable Family Catalog

The Food Signature «لا تحرقها» (roadmap §16.10), composed by the engine from the Scope's owner-approved dish records, then the Gate 1 families for اقرأ خصمك، مين أقرب and القنبلة, and `character-colour-recall` (مين أقرب `colour-hue`, D-134).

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
      "pausedReason": "لا تحرقها يتركّب من سجل أطباق يكتبه دور Data (content-sources/food/restaurants-fast-food/dishes.json) ويعتمده المالك: المحرك ما يكتب المكوّنات من ذاكرة الموديل (D-006). المكوّنات هي المعروفة عند الناس، مو وصفة بمصادر (المالك، 2026-12-10)، ومراجعة المالك لقائمة الأطباق هي الاعتماد: الطبق يُسحب لما يكون status \"approved\"، و\"pending\" ما يُسحب. تنفتح العائلة بقرار المالك بعد ما يعتمد قائمة أطباق هذا السكوب.",
      "capacity": 25
    },
    {
      "familyKey": "food-photo",
      "name": "وش هذا؟ (صورة أكل)",
      "description": "وجبات السلاسل المشهورة وشخصياتها، معروضة بحياد. صورة واحدة حقيقية بدون اسم الطبق أو المنتج أو المطعم مكتوب (لا منيو ولا علبة ولا غلاف ولا لافتة، D-013). كل صورة تحمل مصدرها وادعاء مكتوب بما تعرضه (D-116). الإجابات المقبولة بالعربي وكتابته الشائعة وبالإنجليزي إذا كان معروف به (D-124).",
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
      "pausedReason": "تنتظر دور Data: البيانات اللي تقوم عليها (قائمة العناصر وأسماؤها المقبولة) ما انعلّمت `ready` في docs/content/scopes/food/restaurants-fast-food/DATA.md بعد، والمحرك ما يولّد زاوية بياناتها ناقصة (خط الإنتاج، الخطوة 1).",
      "variants": [
        {
          "key": "which-chain",
          "name": "الوجبة من أي مطعم؟",
          "brief": "صورة وجبة ثابتة من سنين وشكلها يعرّفها (الخبزة الثلاثية في البيق ماك، دجاج البيك)، بدون علبة ولا شعار. البرقر العادي ما يدخل",
          "prompt": "هالوجبة من أي مطعم؟"
        },
        {
          "key": "mascot",
          "name": "الشخصية لأي مطعم؟",
          "brief": "المسكوت بدون كتابة (Ronald ← ماكدونالدز). مكمّلة، سعتها صغيرة",
          "prompt": "هالشخصية لأي مطعم؟"
        }
      ],
      "capacity": 40
    },
    {
      "familyKey": "chain-history",
      "name": "قصة المطعم",
      "description": "أول فرع، أول مدينة، أول دولة لسلسلة تعمل في السعودية (البيك، هرفي، كودو، شاورمر، ماكدونالدز…). خيارات السنوات متباعدة. بحياد: لا مقاطعة ولا سياسة ولا حوادث.",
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
      "pausedReason": "تنتظر دور Data: البيانات اللي تقوم عليها (تواريخ ومدن الفروع الأولى من مصدرين) ما انعلّمت `ready` في docs/content/scopes/food/restaurants-fast-food/DATA.md بعد، والمحرك ما يولّد زاوية بياناتها ناقصة (خط الإنتاج، الخطوة 1).",
      "variants": [
        {
          "key": "first-branch",
          "name": "أول فرع",
          "brief": "«{مطعم} أول فرع له كان في أي مدينة؟»"
        },
        {
          "key": "first-before",
          "name": "مين فتح قبل",
          "brief": "«أي مطعم من هذي فتح قبل الباقين؟»"
        }
      ],
      "capacity": 25
    },
    {
      "familyKey": "big-mac-index",
      "name": "مؤشر البيق ماك",
      "description": "سعر البيق ماك في دولة بالريال، مثبّت بتاريخ المؤشر (The Economist big-mac-data، ترخيص MIT). سعرنا مرساة في السؤال. السعر والتاريخ في السؤال دائمًا (D-005).",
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
      "pausedReason": "يتركّب من سجل أرقام (content-sources/food/restaurants-fast-food/big-mac-index.json) عن طريق sourced-numbers.ts. ينقصه: السجل من Data، ومدخل SourcedNumberFamily بمقياس local_price_sar في المحرك. الملف موجود من Data بشكل rows، وsourced-numbers.ts يقرأ records بشكل GTA، فيلزم توحيد الشكل. يُضاف المدخل لما يعلّم Data البيانات ready.",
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
      "pausedReason": "تنتظر دور Data: البيانات اللي تقوم عليها (سنوات الافتتاح من مصدرين) ما انعلّمت `ready` في docs/content/scopes/food/restaurants-fast-food/DATA.md بعد، والمحرك ما يولّد زاوية بياناتها ناقصة (خط الإنتاج، الخطوة 1).",
      "variants": [
        {
          "key": "timeline-anchors",
          "name": "خط زمني بين مرساتين",
          "brief": "«وين يجي أول فرع هرفي، بين “البيك يبدأ في جدة” و“أول فرع شاورمر”؟»",
          "closestSliderMode": "between-anchors"
        }
      ],
      "capacity": 40
    },
    {
      "familyKey": "character-colour-recall",
      "name": "تذكّر اللون",
      "description": "تُعرض صورة حقيقية يجيبها المحرك فيها علبة أو كيس أو كوب أو شعار سلسلة مطاعم معروفة، أو قطعة ملوّنة من وجبتها بالألوان، ثم تتحول أبيض وأسود، ويختار اللاعبون درجة لون قطعة واحدة مسمّاة على دائرة الألوان 0..360°. السؤال يسمّي الشي والقطعة بالضبط («تذكّر لون علبة وجبة البيك»، «تذكّر لون شعار ستاربكس على الكوب»)، والصورة فيها هذا الشي وحده، والقطعة كبيرة وواضحة وبلون واحد مشبّع يملأها. ممنوع الأسود والأبيض والرمادي والبني والبيج والفضي (المحرك يرفضها)، وممنوع ذكر اسم اللون في السؤال أو مكتوب على القطعة. الدرجة الصحيحة يقيسها المحرك من الصورة المجلوبة نفسها، مو من ذاكرة الموديل (D-134، نفس مسار الأنمي والسيارات وكرة القدم): إذا ما قدر يقيس لون القطعة المسمّاة في الصورة، السؤال يسقط. العلبة أو الشعار بشكله الحالي الثابت من سنين؛ شعار تغيّر لونه يُثبّت بالسنة في السؤال. البرقر نفسه والخبز واللحم بنيّة فما تدخل؛ من الوجبة تدخل بس قطعة مشبّعة (الجبن الشيدر الذايب، الطماطم، الخس) والسؤال يقول «في هذي الصورة». بحياد: لا مقاطعة ولا سياسة.",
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
        },
        {
          "key": "brand-logo",
          "name": "لون الشعار",
          "brief": "شعار سلسلة معروفة على واجهة أو علبة، والقطعة هي لون الشعار الغالب (مو لون الخلفية)",
          "closestSliderMode": "colour-hue"
        },
        {
          "key": "meal-part",
          "name": "لون قطعة من الوجبة",
          "brief": "قطعة مشبّعة من وجبة سلسلة معروفة (جبن شيدر، طماطم، خس)، والسؤال يقول «في هذي الصورة». البني ما يدخل",
          "closestSliderMode": "colour-hue"
        }
      ],
      "capacity": 40
    }
  ]
}
```
