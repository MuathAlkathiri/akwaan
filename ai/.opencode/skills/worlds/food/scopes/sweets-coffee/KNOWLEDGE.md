# Scope Knowledge Profile: sweets-coffee

> Family catalog: the Gate 1 families (owner, 2026-12-10) plus colour recall
> for مين أقرب (owner, 2026-12-10, after Gate 1). «لا تحرقها» (`dish-ingredients`)
> draws only from owner-approved records in `content-sources/food/sweets-coffee/dishes.json`.

## Identity / Boundaries
Sweets & Coffee as players in the region know them: «حلويات وقهوة». See SCOPE.md for the boundary.

## Strong Content Territories
Awaiting the Families text.

## Weak / Boring Territories
Awaiting the Families text.

## Machine-Readable Family Catalog

The Food Signature «لا تحرقها» (roadmap §16.10), composed by the engine from the Scope's owner-approved dish records, then the Gate 1 families for اقرأ خصمك، مين أقرب and القنبلة, and `character-colour-recall` (مين أقرب `colour-hue`, D-134).

```akwaan-families
{
  "version": 1,
  "scope": "food.sweets-coffee",
  "families": [
    {
      "familyKey": "dish-ingredients",
      "name": "لا تحرقها: مكوّنات الطبق",
      "description": "الحلا المشهور في كافيهات الخليج (تيراميسو، تريس ليتشيز، تشيز كيك…). القهوة ما تدخل: مكوّناتها أقل من خمس. ثماني بطاقات: خمس من المكوّنات اللي يعرف الناس الطبق فيها (معرفة عامة، مو وصفة بالمقادير)، وثلاث من طبق جار وغلط بوضوح. الإضافة اللي «تجي أحيانًا» ما تطلع بطاقة أبدًا. المحرك يركّب الطبق من سجل اعتمده المالك، والموديل ما يكتب شي. الزوايا: الحلا المشهور.",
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
      "pausedReason": "لا تحرقها يتركّب من سجل أطباق يكتبه دور Data (content-sources/food/sweets-coffee/dishes.json) ويعتمده المالك: المحرك ما يكتب المكوّنات من ذاكرة الموديل (D-006). المكوّنات هي المعروفة عند الناس، مو وصفة بمصادر (المالك، 2026-12-10)، ومراجعة المالك لقائمة الأطباق هي الاعتماد: الطبق يُسحب لما يكون status \"approved\"، و\"pending\" ما يُسحب. تنفتح العائلة بقرار المالك بعد ما يعتمد قائمة أطباق هذا السكوب.",
      "capacity": 25
    },
    {
      "familyKey": "food-photo",
      "name": "وش هذا؟ (صورة أكل)",
      "description": "الحلويات (غير حلا البيت الخليجي) وأدوات القهوة. صورة واحدة حقيقية بدون اسم الطبق أو المنتج أو المطعم مكتوب (لا منيو ولا علبة ولا غلاف ولا لافتة، D-013). كل صورة تحمل مصدرها وادعاء مكتوب بما تعرضه (D-116). الإجابات المقبولة بالعربي وكتابته الشائعة وبالإنجليزي إذا كان معروف به (D-124).",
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
      "pausedReason": "تنتظر دور Data: البيانات اللي تقوم عليها (قائمة العناصر وأسماؤها المقبولة) ما انعلّمت `ready` في docs/content/scopes/food/sweets-coffee/DATA.md بعد، والمحرك ما يولّد زاوية بياناتها ناقصة (خط الإنتاج، الخطوة 1).",
      "variants": [
        {
          "key": "sweet",
          "name": "اسم الحلا",
          "brief": "صورة حلا معروف (كنافة، تيراميسو). التوائم البصرية (بسبوسة وهريسة، بانا كوتا ومهلبية) ما تدخل إلا بصورة تفرّق",
          "prompt": "وش اسم هالحلا؟"
        },
        {
          "key": "tool",
          "name": "اسم الأداة",
          "brief": "أداة قهوة باسمها اللي يقوله الناس (V60، AeroPress)، بصورة بدون اسم الشركة",
          "prompt": "وش اسم هالأداة؟"
        }
      ],
      "capacity": 50
    },
    {
      "familyKey": "name-story",
      "name": "الاسم وش قصته؟",
      "description": "قصة اسم حلا أو مشروب من مصدر موسوعي (موكا ← المخا في اليمن، تيراميسو ← «ارفعني»، كابتشينو ← رهبان الكبوشيين). اللي معناه فيه خلاف ما يدخل.",
      "playerSolve": "اللي يعرف القصة يتصنّع، والخصم يقرأ.",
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
      "pausedReason": "تنتظر دور Data: البيانات اللي تقوم عليها (معنى الاسم من مصدرين) ما انعلّمت `ready` في docs/content/scopes/food/sweets-coffee/DATA.md بعد، والمحرك ما يولّد زاوية بياناتها ناقصة (خط الإنتاج، الخطوة 1).",
      "variants": [
        {
          "key": "name-origin",
          "name": "الاسم جاي من",
          "brief": "«اسم “{حلا/مشروب}” جاي من؟»"
        },
        {
          "key": "literal-meaning",
          "name": "المعنى الحرفي",
          "brief": "«“{اسم}” معناها الحرفي؟»"
        }
      ],
      "capacity": 25
    },
    {
      "familyKey": "coffee-build",
      "name": "وش في الكوب؟",
      "description": "تركيب مشروبات القهوة والفرق بينها (الفلات وايت ما فوقه طبقة رغوة ثقيلة مثل الكابتشينو). القهوة برا «لا تحرقها». الخيار الصحيح الوحيد هو اللي يقوله المرجع بالحرف.",
      "playerSolve": "اللي يشرب قهوة مختصة يعرف، والباقي يخمّن بثقة.",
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
      "pausedReason": "تنتظر دور Data: البيانات اللي تقوم عليها (تركيب المشروبات من مصدرين) ما انعلّمت `ready` في docs/content/scopes/food/sweets-coffee/DATA.md بعد، والمحرك ما يولّد زاوية بياناتها ناقصة (خط الإنتاج، الخطوة 1).",
      "variants": [
        {
          "key": "drink-difference",
          "name": "الفرق بين مشروبين",
          "brief": "«وش اللي يفرّق {مشروب أ} عن {مشروب ب}؟»"
        },
        {
          "key": "which-has",
          "name": "أي مشروب فيه",
          "brief": "«أي مشروب فيه {مكوّن مميز}؟»"
        }
      ],
      "capacity": 25
    },
    {
      "familyKey": "order-position",
      "name": "بين مرجعين",
      "description": "موضع تأسيس سلسلة قهوة، أو ظهور حلا أو مشروب، بين حدثين معروفين. بدون أرقام في السؤال؛ السنة والمرساتان من مصدرين يسجلها Data.",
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
      "pausedReason": "تنتظر دور Data: البيانات اللي تقوم عليها (التواريخ من مصدرين) ما انعلّمت `ready` في docs/content/scopes/food/sweets-coffee/DATA.md بعد، والمحرك ما يولّد زاوية بياناتها ناقصة (خط الإنتاج، الخطوة 1).",
      "variants": [
        {
          "key": "timeline-anchors",
          "name": "خط زمني بين مرساتين",
          "brief": "«وين يجي تأسيس ستاربكس، بين “نسكافيه تنزل” و“القهوة العربية تدخل اليونسكو”؟»",
          "closestSliderMode": "between-anchors"
        }
      ],
      "capacity": 40
    },
    {
      "familyKey": "character-colour-recall",
      "name": "تذكّر اللون",
      "description": "تُعرض صورة حقيقية يجيبها المحرك فيها حلا معروف بالألوان، ثم تتحول أبيض وأسود، ويختار اللاعبون درجة لون قطعة واحدة مسمّاة على دائرة الألوان 0..360°. السؤال يسمّي الشي والقطعة بالضبط («تذكّر لون عجينة الكنافة في هذي الصورة»، «تذكّر لون الفستق على البقلاوة في هذي الصورة»)، والصورة فيها هذا الشي وحده، والقطعة كبيرة وواضحة وبلون واحد مشبّع يملأها. ممنوع الأسود والأبيض والرمادي والبني والبيج والفضي (المحرك يرفضها)، وممنوع ذكر اسم اللون في السؤال أو مكتوب على القطعة. الدرجة الصحيحة يقيسها المحرك من الصورة المجلوبة نفسها، مو من ذاكرة الموديل (D-134، نفس مسار الأنمي والسيارات وكرة القدم): إذا ما قدر يقيس لون القطعة المسمّاة في الصورة، السؤال يسقط. السؤال دائمًا يقول «في هذي الصورة». القطعة جزء واحد بلون مشبّع (كنافة برتقالية، فستق أخضر، توت، ماكرون)؛ القهوة والشوكولاتة والكراميل بنيّة فما تدخل.",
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
          "key": "sweet-part",
          "name": "لون جزء من الحلا",
          "brief": "جزء واحد مسمّى من حلا معروف، بلون مشبّع في الصورة، «في هذي الصورة»",
          "closestSliderMode": "colour-hue"
        }
      ],
      "capacity": 30
    }
  ]
}
```
