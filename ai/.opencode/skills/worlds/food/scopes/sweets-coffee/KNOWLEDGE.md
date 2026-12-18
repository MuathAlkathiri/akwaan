# Scope Knowledge Profile: sweets-coffee

> Family catalog: Food redesign (owner, 2026-12-18), `docs/content/scopes/food/REDESIGN-2026-12-18.md`. It supersedes the Gate 1 lists (2026-12-10) where they differ. Families the redesign removes or leaves out stay below as `paused`, each with its reason; do not propose them again.

## Identity / Boundaries
«حلا وقهوة». الحلا ومشروبات الكافيه المعروفة في السعودية: كنافة، لقيمات، كيكة زعفران، سان سباستيان، سبانش لاتيه، V60، قهوة سعودية. See SCOPE.md for the boundary.

## Strong Content Territories
- صورة حلا أو مشروب أو أداة قهوة يعرفها الكل من نظرة.

## Weak / Boring Territories
- معنى الاسم وقصته: انحذف.
- فرق المشروبات في المكوّنات (coffee-build): مو في التصميم.
- مكوّنات الحلا لـ«لا تحرقها»: مو واضحة ولا متفق عليها.
- مشروبات متشابهة في الكوب بدون اللي يفرّقها.

## Board gaps
ما فيه عائلة شغّالة لـ: لا تحرقها، اقرأ خصمك، مين أقرب. هالتحدي يطلع «غير متاح» في هالسكوب على اللوحة (roadmap §3.1). لا تخترع عائلة تسدّه؛ الاقتراحات تروح للمالك.

## Items (اختبار الوضوح)

القائمة المعتمدة للسكوب من بنك البيانات (`content-sources/food/sweets-coffee/items.json`، 2026-12-18). العنصر اللي مو فيها ما يدخل سؤال إلا بعد مراجعة المالك. الاختبار: لو شافه 10 سعوديين من 18 إلى 35 سنة ثلاث ثواني، يعرفه 7 على الأقل.

- `arab`: كنافة، بسبوسة، أم علي، بقلاوة، قطايف، معمول، مهلبية، رز بحليب
- `saudi`: لقيمات، كيكة زعفران
- `western`: سان سباستيان، تشيز كيك، تيراميسو، كيكة الحليب، كيكة العسل، ريد فيلفت، كريم كراميل، براونيز، كوكيز، دونات، كرواسون، بان كيك، وافل، سينامون رول
- `coffee`: قهوة سعودية، سبانش لاتيه، V60، شاي كرك، كابتشينو، لاتيه، فلات وايت، إسبريسو، موكا، ماتشا لاتيه، هوت شوكلت، دلة، نسكافيه

## Family Table

Human-readable copy of the catalog below; the engine checks both agree (keys, ratings, answer modes).

| Family | Name | لا تحرقها | اقرأ خصمك | مين أقرب | القنبلة | Answer modes | Status |
|---|---|---|---|---|---|---|---|
| `dish-ingredients` | لا تحرقها: مكوّنات الطبق | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | la_tahriqha | paused |
| `food-photo` | وش هالأكلة؟ | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | match | active |
| `date-photo` | وش هالتمر؟ | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | match | active |
| `name-story` | الاسم وش قصته؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | paused |
| `coffee-build` | وش في الكوب؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | paused |
| `order-position` | بين مرجعين | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | paused |
| `how-old` | كم عمره؟ | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | paused |
| `character-colour-recall` | تذكّر اللون | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | paused |

## Machine-Readable Family Catalog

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
      "capacity": 25,
      "pausedReason": "«لا تحرقها» في سفرة البيت وأطباق عالمية بس (المالك، 2026-12-18): الحلا وسندويشات المطاعم ومنتجات البقالة مكوّناتها مو واضحة ولا متفق عليها. سجلات content-sources/food/sweets-coffee/dishes.json تبقى بدون استخدام."
    },
    {
      "familyKey": "food-photo",
      "name": "وش هالأكلة؟",
      "description": "الحلا ومشروبات الكافيه المعروفة في السعودية (كنافة، لقيمات، كيكة زعفران، سان سباستيان، سبانش لاتيه، V60، قهوة سعودية). صورة واحدة حقيقية بدون اسم مكتوب (لا منيو ولا علبة ولا غلاف ولا لافتة، D-013)، تحمل مصدرها وادعاء مكتوب بما تعرضه (D-116). الإجابات المقبولة بالعربي وكتابته الشائعة وبالإنجليزي إذا كان معروف به (D-124). اختبار الوضوح: لو شافها 10 سعوديين من 18 إلى 35 سنة ثلاث ثواني، يعرفها 7 على الأقل؛ وإلا ما تدخل. العناصر من قائمة السكوب تحت (items.json)، والعنصر الجديد يحتاج صورة مثبّتة قبل ما يدخل. المشروبات المتشابهة في الكوب (لاتيه/فلات وايت/كابتشينو) ما تدخل إلا إذا الصورة يبين فيها اللي يفرّقها.",
      "playerSolve": "تعرّف على اللي في الصورة في ثانيتين وقل اسمه.",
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
          "key": "sweet",
          "name": "حلا",
          "brief": "صورة حلا معروف عندنا (كنافة، لقيمات، سان سباستيان، كيكة زعفران)",
          "prompt": "وش اسم هالحلا؟"
        },
        {
          "key": "coffee",
          "name": "قهوة ومشروب",
          "brief": "صورة مشروب أو أداة قهوة معروفة (قهوة سعودية بالدلة، V60، شاي كرك، ماتشا لاتيه)",
          "prompt": "وش هذا؟"
        }
      ],
      "capacity": 50
    },
    {
      "familyKey": "date-photo",
      "name": "وش هالتمر؟",
      "description": "أصناف التمر المعروفة في السعودية (سكري، خلاص، عجوة، مجدول، صقعي، برحي، صفاوي، مبروم، نبتة علي، خضري). القنبلة تبي نظرة وحدة واسم واحد قصير مثل منتجات البقالة: لكل عنصر اسم مقبول واحد، ومعه كم كتابة شائعة بس (D-124)، وما يدخل عنصر أسماؤه تختلف من منطقة لمنطقة. صورة واحدة حقيقية بدون اسم مكتوب (لا علبة ولا ملصق ولا لافتة، D-013)، تحمل مصدرها وادعاء مكتوب بما تعرضه (D-116). اختبار الوضوح: لو شافها 10 سعوديين من 18 إلى 35 سنة ثلاث ثواني، يعرفها 7 على الأقل؛ وإلا ما تدخل. الجواب اسم الصنف (سكري، مو «سكري القصيم»). يدخل بس الصنف اللي يبين من شكله ولونه: الأصناف المتشابهة في الصورة (خلاص/خضري، عجوة/صفاوي) ما تدخل إلا إذا الصورة يبين فيها اللي يفرّقها، وإلا يدخل واحد منها بس. العنصر الجديد يحتاج صورة مثبّتة قبل ما يدخل.",
      "playerSolve": "تعرّف على صنف التمر في ثانيتين وقل اسمه.",
      "modality": "image",
      "evidenceType": "image",
      "scalability": "LOW",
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
          "key": "date",
          "name": "وش هالتمر؟",
          "brief": "صورة قريبة لصنف تمر واحد: سكري، عجوة، مجدول، صقعي، برحي، مبروم",
          "prompt": "وش نوع هالتمر؟"
        }
      ],
      "capacity": 14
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
      "capacity": 25,
      "pausedReason": "حذفها المالك في تصميم الطعام 2026-12-18 («معنى الاسم» في قائمة المحذوف، docs/content/scopes/food/REDESIGN-2026-12-18.md). لا تُقترح من جديد باسم ثاني."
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
      "capacity": 25,
      "pausedReason": "مو من عائلات تصميم الطعام المعتمد (المالك، 2026-12-18، docs/content/scopes/food/REDESIGN-2026-12-18.md)، فما تنولّد. لا تُقترح من جديد بدون المالك."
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
      "variants": [
        {
          "key": "timeline-anchors",
          "name": "خط زمني بين مرساتين",
          "brief": "«وين يجي تأسيس ستاربكس، بين “نسكافيه تنزل” و“القهوة العربية تدخل اليونسكو”؟»",
          "closestSliderMode": "between-anchors"
        }
      ],
      "capacity": 40,
      "pausedReason": "حذفها المالك في تصميم الطعام 2026-12-18 («خط زمني» في قائمة المحذوف، docs/content/scopes/food/REDESIGN-2026-12-18.md). لا تُقترح من جديد باسم ثاني. يحل محلها «كم عمره؟» (how-old)."
    },
    {
      "familyKey": "how-old",
      "name": "كم عمره؟",
      "description": "سنة افتتاح أو نزول حلا أو قهوة أو أداة قهوة معروفة يحطها اللاعبون على خط بين مرساتين. الجواب سنة من سجلات Data المؤكدة (verified) بس، واللي عليه خلاف أو من مصدر واحد ما يدخل. المرساتان حدثان أو منتجان يعرف الكل سنتهم بلا خلاف، وما يكونون مطعمين (الخط الزمني بين مطعمين محذوف). بدون أرقام في السؤال. بحياد: لا مقاطعة ولا سياسة ولا حوادث.",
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
      "pausedReason": "البيانات ما تكفي لعبة وحدة متنوعة: 5 سنوات مؤكدة بس في content-sources/food/sweets-coffee/facts-dates.json، منها نسكافيه 1938 وكوكيز 1938 (نفس السنة)، وV60 2005، وسينابون 1985 (سلسلة، مكانها مطاعمنا)، وإدراج القهوة السعودية في اليونسكو 2015 (مو سنة نزول). ترجع لما يجمع Data سنوات مؤكدة أكثر.",
      "variants": [
        {
          "key": "year-between-anchors",
          "name": "السنة بين مرساتين",
          "brief": "«وين تجي سنة نزول V60؟» بين مرساتين معروفتين، والجواب 2005",
          "closestSliderMode": "between-anchors"
        }
      ],
      "capacity": 5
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
      "status": "paused",
      "variants": [
        {
          "key": "sweet-part",
          "name": "لون جزء من الحلا",
          "brief": "جزء واحد مسمّى من حلا معروف، بلون مشبّع في الصورة، «في هذي الصورة»",
          "closestSliderMode": "colour-hue"
        }
      ],
      "capacity": 30,
      "pausedReason": "مو من عائلات تصميم الطعام المعتمد (المالك، 2026-12-18، docs/content/scopes/food/REDESIGN-2026-12-18.md)، فما تنولّد. لا تُقترح من جديد بدون المالك."
    }
  ]
}
```
