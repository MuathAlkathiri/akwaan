# Scope Knowledge Profile: world-dishes

> Family catalog: Food redesign (owner, 2026-12-18), `docs/content/scopes/food/REDESIGN-2026-12-18.md`. It supersedes the Gate 1 lists (2026-12-10) where they differ. Families the redesign removes or leaves out stay below as `paused`, each with its reason; do not propose them again.

## Identity / Boundaries
«أطباق عالمية». الأطباق العالمية اللي يطلبها السعوديون فعلًا من المطاعم والتوصيل: سوشي، رامن، برياني، دجاج بالزبدة، تاكو، لازانيا، بيتزا. See SCOPE.md for the boundary.

## Strong Content Territories
- صورة طبق عالمي معروف عندنا من نظرة.
- مكوّنات طبق رئيسي عالمي بنسخة وحدة معروفة (بيتزا مارغريتا، باد تاي، تشكن ألفريدو)، لـ«لا تحرقها». أطباق رئيسية بس: السلطات والصوصات والغموسات والشوربات ما فيها لحظة «طبق» (المالك، 2026-12-19).

## Weak / Boring Territories
- الأطباق الغريبة عن السفرة السعودية (سيفيتشي، غازباتشو، راتاتوي): انحذفت.
- أصل الطبق ومعنى اسمه، و«الدخيلة» و«مو من البلد»: انحذفت في التصميم.
- طبق ما يقوم بدون لحم خنزير أو كحول.

## Board gaps
ما فيه عائلة شغّالة لـ: اقرأ خصمك، مين أقرب. هالتحدي يطلع «غير متاح» في هالسكوب على اللوحة (roadmap §3.1). لا تخترع عائلة تسدّه؛ الاقتراحات تروح للمالك.

## Items (اختبار الوضوح)

القائمة المعتمدة للسكوب من بنك البيانات (`content-sources/food/world-dishes/items.json`، 2026-12-18). العنصر اللي مو فيها ما يدخل سؤال إلا بعد مراجعة المالك. الاختبار: لو شافه 10 سعوديين من 18 إلى 35 سنة ثلاث ثواني، يعرفه 7 على الأقل.

- `japanese`: سوشي، رول كاليفورنيا، رامن، تمبورا، كاتسو كاري، ربيان ديناميت
- `indian`: برياني دجاج، دجاج بالزبدة، دجاج تكا ماسالا، دجاج تندوري
- `chinese`: رز مقلي، نودلز (تشاو مين)، سبرينق رول
- `italian`: بيتزا مارغريتا، لازانيا، فيتوتشيني ألفريدو، سباغيتي بولونيز، ريزوتو
- `mexican`: تاكو، بوريتو، فاهيتا دجاج، ناتشوز، كاساديا
- `american`: سلطة سيزر، ماك آند تشيز، هوت دوق، ستيك
- `european`: سلطة يونانية، فيش آند تشيبس، ستروغانوف

## Family Table

Human-readable copy of the catalog below; the engine checks both agree (keys, ratings, answer modes).

| Family | Name | لا تحرقها | اقرأ خصمك | مين أقرب | القنبلة | Answer modes | Status |
|---|---|---|---|---|---|---|---|
| `dish-ingredients` | لا تحرقها: مكوّنات الطبق | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | la_tahriqha | active |
| `food-photo` | وش هالأكلة؟ | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | match | active |
| `dish-roots` | أصل الأكلة | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | paused |
| `odd-dish-out` | الدخيلة | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | paused |
| `food-per-capita` | نصيب الفرد | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | paused |
| `character-colour-recall` | تذكّر اللون | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | paused |

## Machine-Readable Family Catalog

```akwaan-families
{
  "version": 1,
  "scope": "food.world-dishes",
  "families": [
    {
      "familyKey": "dish-ingredients",
      "name": "لا تحرقها: مكوّنات الطبق",
      "description": "الأطباق الرئيسية العالمية اللي يطلبها السعوديون فعلًا (بيتزا مارغريتا، ستروغانوف، باد تاي…)، بالنسخة المسماة؛ لا سلطات ولا صوصات ولا غموسات ولا شوربات (المالك، 2026-12-19). طريقتين لنفس التوقيع: **البطاقات** (الافتراضية): ثماني بطاقات، خمس صحيحة من المكوّنات اللي يعرف الناس الطبق فيها وثلاث من طبق جار وغلط بوضوح، والإضافة اللي «تجي أحيانًا» ما تطلع بطاقة أبدًا. **الكتابة** (مواصفة 2026-12-18، §10.2، خلف مفتاحين مقفلين ENGINE_LA_TAHRIQHA_TYPED_ENABLED وLA_TAHRIQHA_TYPED_PLAY_ENABLED، ما تشتغل قبل ما يفتحها المالك): اللاعب يشوف اسم الطبق بس ويكتب المكوّنات من مخزن المكوّنات؛ كل مكوّن أساسي حقيقي يُحسب (المكوّنات الأساسية هي كل مكوّن في مصدرين على الأقل، خمسة أو أكثر بدون حد أعلى، ومعها أنواع البروتين إذا البروتين مو في الاسم)، وأي خمسة صحيحة = طبق كامل، وأي مكوّن مو من مكوّنات الطبق يحرقه. الأساسيات (ملح، ماء، زيت، سمن، زبدة، سكر، فلفل أسود، بهارات مشكلة، بصل، ثوم) والمكوّن المذكور في اسم الطبق يُرفضون برسالة وما يحرقون. الطبق يدخل بالكتابة إذا له وصفة وحدة معروفة (الفرق في البروتين بس ما يمنعه). في الطريقتين المحرك يركّب الطبق من سجل اعتمده المالك (status: approved)، والموديل ما يكتب شي.",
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
      "capacity": 25
    },
    {
      "familyKey": "food-photo",
      "name": "وش هالأكلة؟",
      "description": "الأطباق العالمية اللي يطلبها السعوديون فعلًا (سوشي، رامن، برياني، دجاج بالزبدة، تاكو، لازانيا، بيتزا). صورة واحدة حقيقية بدون اسم مكتوب (لا منيو ولا علبة ولا غلاف ولا لافتة، D-013)، تحمل مصدرها وادعاء مكتوب بما تعرضه (D-116). الإجابات المقبولة بالعربي وكتابته الشائعة وبالإنجليزي إذا كان معروف به (D-124). اختبار الوضوح: لو شافها 10 سعوديين من 18 إلى 35 سنة ثلاث ثواني، يعرفها 7 على الأقل؛ وإلا ما تدخل. العناصر من قائمة السكوب تحت (items.json)، والعنصر الجديد يحتاج صورة مثبّتة قبل ما يدخل.",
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
          "key": "dish",
          "name": "اسم الأكلة",
          "brief": "صورة طبق عالمي من قائمة السكوب (رامن، تاكو، دجاج بالزبدة)",
          "prompt": "وش اسم هالأكلة؟"
        }
      ],
      "capacity": 60
    },
    {
      "familyKey": "dish-roots",
      "name": "أصل الأكلة",
      "description": "أصل أو قصة اسم طبق عالمي، للأصول اللي ما عليها خلاف فقط (الرامن ← مقتبس من الصين، سلطة السيزر ← المكسيك). الجواب «المتوقع» غلط في كثير منها.",
      "playerSolve": "اللي يعرف يتصنّع الشك، واللي ما يعرف يتصنّع الثقة.",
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
          "key": "adapted-from",
          "name": "مقتبس من",
          "brief": "«{أكلة} أصلها مقتبس من مطبخ أي بلد؟»"
        },
        {
          "key": "name-meaning",
          "name": "معنى الاسم",
          "brief": "«اسم “{أكلة}” وش معناه؟»"
        }
      ],
      "capacity": 30,
      "pausedReason": "حذفها المالك في تصميم الطعام 2026-12-18 («معنى الاسم» في قائمة المحذوف، docs/content/scopes/food/REDESIGN-2026-12-18.md). لا تُقترح من جديد باسم ثاني."
    },
    {
      "familyKey": "odd-dish-out",
      "name": "الدخيلة",
      "description": "ثلاث أكلات من بلد ووحدة لا (ريزوتو، لازانيا، نيوكي، بايلا ← البايلا). بلد كل أكلة بدون خلاف.",
      "playerSolve": "حدد المشترك بين ثلاث وطلّع الرابعة.",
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
          "key": "not-from-country",
          "name": "مو من البلد",
          "brief": "«أي وحدة من هذي الأكلات مو {جنسية}؟»"
        }
      ],
      "capacity": 30,
      "pausedReason": "حذفها المالك في تصميم الطعام 2026-12-18 («الدخيلة» و«مو من البلد» في قائمة المحذوف، docs/content/scopes/food/REDESIGN-2026-12-18.md). لا تُقترح من جديد باسم ثاني."
    },
    {
      "familyKey": "food-per-capita",
      "name": "نصيب الفرد",
      "description": "كم كيلو من صنف نصيب الفرد في دولة من العالم بالسنة، وسعرنا مرساة أحيانًا. الرقم من FAOSTAT «food available for consumption» (اللحوم والسمك مؤكدة من Our World in Data أيضًا؛ الباقي من FAOSTAT وحده، ومصدر واحد معتبر يكفي في الأكل)، والسنة مكتوبة في السؤال دائمًا (D-005)، وآخر سنة في الملف فقط، والأصناف اللي أقل من 5 كيلو ما تدخل، والصياغة «نصيب الفرد» مو «كم ياكل». المؤشر يبنيه المحرك حول الرقم بخطوة 1 (كيلو)، والرقم ما يجي في النص. لا سؤال عن لحم الخنزير. ما يجتمع سؤالان منها في دفعة وحدة من خمسة.",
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
          "brief": "«كم كيلو سمك ومأكولات بحرية نصيب الفرد في اليابان بالسنة؟ (2024)» ← 42",
          "closestSliderMode": "numeric-range"
        }
      ],
      "capacity": 40,
      "pausedReason": "مو من عائلات تصميم الطعام المعتمد (المالك، 2026-12-18، docs/content/scopes/food/REDESIGN-2026-12-18.md)، فما تنولّد. لا تُقترح من جديد بدون المالك. (نصيب الفرد بقي في سفرة البيت بس.)"
    },
    {
      "familyKey": "character-colour-recall",
      "name": "تذكّر اللون",
      "description": "تُعرض صورة حقيقية يجيبها المحرك فيها طبق عالمي معروف بالألوان، ثم تتحول أبيض وأسود، ويختار اللاعبون درجة لون قطعة واحدة مسمّاة على دائرة الألوان 0..360°. السؤال يسمّي الشي والقطعة بالضبط («تذكّر لون صلصة الطماطم في هذي البيتزا»، «تذكّر لون السلمون في هذا السوشي»)، والصورة فيها هذا الشي وحده، والقطعة كبيرة وواضحة وبلون واحد مشبّع يملأها. ممنوع الأسود والأبيض والرمادي والبني والبيج والفضي (المحرك يرفضها)، وممنوع ذكر اسم اللون في السؤال أو مكتوب على القطعة. الدرجة الصحيحة يقيسها المحرك من الصورة المجلوبة نفسها، مو من ذاكرة الموديل (D-134، نفس مسار الأنمي والسيارات وكرة القدم): إذا ما قدر يقيس لون القطعة المسمّاة في الصورة، السؤال يسقط. السؤال دائمًا يقول «في هذي الصورة» لأن لون الطبق يختلف من صورة لصورة. القطعة جزء واحد من الطبق بلون مشبّع (صلصة، خضار، سمك، كاري)؛ الخبز والعجين واللحم البني ما تدخل.",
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
          "name": "لون جزء من الطبق",
          "brief": "جزء واحد مسمّى من طبق عالمي معروف، بلون مشبّع في الصورة، «في هذي الصورة»",
          "closestSliderMode": "colour-hue"
        }
      ],
      "capacity": 30,
      "pausedReason": "مو من عائلات تصميم الطعام المعتمد (المالك، 2026-12-18، docs/content/scopes/food/REDESIGN-2026-12-18.md)، فما تنولّد. لا تُقترح من جديد بدون المالك."
    }
  ]
}
```
