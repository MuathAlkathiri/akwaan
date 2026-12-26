# Scope Knowledge Profile: world-dishes

> Family catalog: Food redesign (owner, 2026-12-18), `docs/content/scopes/food/REDESIGN-2026-12-18.md`. It supersedes the Gate 1 lists (2026-12-10) where they differ. Families the redesign removes or leaves out stay below as `paused`, each with its reason; do not propose them again.

## Identity / Boundaries
«أطباق عالمية». الأطباق العالمية اللي يطلبها السعوديون فعلًا من المطاعم والتوصيل: سوشي، رامن، برياني، دجاج بالزبدة، تاكو، لازانيا، بيتزا. See SCOPE.md for the boundary.

## Strong Content Territories
- صورة طبق عالمي معروف عندنا من نظرة.
- مكوّنات طبق رئيسي عالمي بنسخة وحدة معروفة (بيتزا مارغريتا، باد تاي، تشكن ألفريدو)، لـ«لا تحرقها». أطباق رئيسية بس: السلطات والصوصات والغموسات والشوربات ما فيها لحظة «طبق» (المالك، 2026-12-19).
- أسئلة «اقرأ خصمك» سهلة ومباشرة: أكلة أي مطبخ، المكوّن الأساسي، وفروقات سهلة بين الأطباق العالمية.
- أسئلة «مين أقرب» ممتعة: سعرات الأكلات العالمية، أرقام الطبخ والفرن، وتذكّر لون جزء مشبّع من الطبق.

## Weak / Boring Territories
- الأطباق الغريبة عن السفرة السعودية (سيفيتشي، غازباتشو، راتاتوي): انحذفت.
- أصل الطبق ومعنى اسمه، و«الدخيلة» و«مو من البلد»: انحذفت في التصميم.
- طبق ما يقوم بدون لحم خنزير أو كحول.

## Board gaps
لا توجد فجوات: كل التحديات الأربعة (لا تحرقها، القنبلة، اقرأ خصمك، مين أقرب) لها عوائل شغّالة.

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
| `world-dish-country-open` | أكلة أي مطبخ؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | paused |
| `world-dish-main-ingredient-open` | وش المكوّن الأساسي؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `world-dish-everyday-pick-open` | مين فيهم؟ (فروقات سهلة) | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `food-per-capita` | نصيب الفرد | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | paused |
| `world-dish-calories-open` | كم سعرة حرارية فيها؟ | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | paused |
| `world-dish-kitchen-numbers-open` | أرقام وطبخ الأكلات العالمية | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | paused |
| `character-colour-recall` | تذكّر اللون | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | active |
| `goes-with` | وش يجي معها؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `pasta-shape` | وش هالمكرونة؟ | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | match | active |
| `food-call-mimic` | نداءات الأكل | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | paused |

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
      "capacity": 27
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
      ]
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
      "familyKey": "world-dish-country-open",
      "name": "أكلة أي مطبخ؟",
      "description": "سؤال سهل ومباشر يربط طبقاً عالمياً معروفاً في مطاعم السعودية بالمطبخ أو البلد المشهور به بلا خلاف (مثل: سوشي أو رامن ← اليابان، تاكو أو ناتشوز ← المكسيك، لازانيا أو ريزوتو ← إيطاليا، برياني أو تندوري ← الهند، فيش آند تشيبس ← بريطانيا). ممنوع الأطباق الغريبة أو اللي فيها لحم خنزير أو كحول أو عليها خلاف.",
      "playerSolve": "اربط الأكلة العالمية بالمطبخ أو البلد المشهور فيها.",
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
      "status": "paused",
      "pausedReason": "Owner review 2026-12-26: قلت ما تبغى أسئلة «من أي بلد؟» في الأكل، وكتبت «ممل».",
      "variants": [
        {
          "key": "dish-to-cuisine",
          "name": "الأكلة ← المطبخ",
          "brief": "«أكلة {أكلة عالمية معروفة} تنتمي لأي مطبخ؟» (سوشي ← ياباني، تاكو ← مكسيكي، لازانيا ← إيطالي)"
        }
      ]
    },
    {
      "familyKey": "world-dish-main-ingredient-open",
      "name": "وش المكوّن الأساسي؟",
      "description": "سؤال سهل ومباشر عن المكوّن الأساسي المتفق عليه في طبق أو صوص عالمي معروف في السعودية (مثل: الجواكامولي ← أفوكادو، البيستو ← ريحان، الريزوتو ← رز، الماك آند تشيز ← مكرونة وجبن، السوشي ← رز وسمك، سلطة السيزر ← خس). ممنوع المقادير التفصيلية أو لحم الخنزير أو الكحول.",
      "playerSolve": "تذكّر المكوّن الرئيسي للأكلة العالمية واختر الإجابة الصح.",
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
          "key": "core-ingredient",
          "name": "المكوّن الأساسي",
          "brief": "«وش المكوّن الأساسي اللي يُصنع منه {أكلة عالمية}؟» (الجواكامولي ← أفوكادو، البيستو ← ريحان)"
        }
      ]
    },
    {
      "familyKey": "world-dish-everyday-pick-open",
      "name": "مين فيهم؟ (فروقات سهلة)",
      "description": "مقارنة سهلة ومباشرة بين 4 أكلات عالمية معروفة في السعودية، وواحدة بس ينطبق عليها الوصف البسيط (مثل: وش الفرق الأشهر بين التاكو والبوريتو؟ أي أكلة إيطالية تُصنع طبقات من شرائح مكرونة؟ ← لازانيا؛ أي أكلة من هذولا تُقدّم عادةً كشوربة نودلز؟ ← رامن). بدون أسئلة «الدخيلة» أو «مو من البلد». السؤال جملة وحدة مباشرة من 9 كلمات بالكثير، بدون قصة ولا مقدمة. الشكل: «مين فيهم…؟».",
      "playerSolve": "فرّق بين الأكلات العالمية المعروفة واختر الإجابة الواضحة.",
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
          "key": "which-world-dish",
          "name": "أي أكلة فيهم؟",
          "brief": "«أي أكلة عالمية من هذولا ينطبق عليها {وصف بسيط ومشهور}؟»"
        },
        {
          "key": "simple-pair-diff",
          "name": "الفرق السهل بين أكلتين",
          "brief": "«وش الفرق الأشهر بين {أكلة ١} و{أكلة ٢}؟» (التاكو والبوريتو، اللازانيا والسباغيتي)"
        }
      ]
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
      "familyKey": "world-dish-calories-open",
      "name": "كم سعرة حرارية فيها؟",
      "description": "تخمين عدد السعرات الحرارية التقريبي في طبق عالمي معروف في مطاعم السعودية بحصة واضحة ومحددة بدقة في السؤال (مثل: شريحة بيتزا مارغريتا وحدة، حبة سوشي رول كاليفورنيا وحدة، تاكو دجاج واحد، 100 جرام باستا مطبوخة، قطعة لازانيا متوسطة). الحصة لازم تكون واضحة وموثّقة من مصادر غذائية معتمدة (USDA)، وبدون أي أطباق فيها لحم خنزير أو كحول.",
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
          "key": "world-calories-serving",
          "name": "سعرات الحصة أو القطعة",
          "brief": "«كم سعرة حرارية تقريباً في {شريحة/حبة/قطعة} من {أكلة عالمية معروفة}؟»",
          "closestSliderMode": "numeric-range"
        }
      ]
    },
    {
      "familyKey": "world-dish-kitchen-numbers-open",
      "name": "أرقام وطبخ الأكلات العالمية",
      "description": "تخمين أرقام سهلة وممتعة عن طبخ أو حقائق الأكلات العالمية المعروفة (مثل: كم دقيقة تقريباً تنسلق مكرونة السباغيتي لتصير أل دينتي، كم شريحة عادةً في البيتزا العادية/الكبيرة، كم درجة مئوية حرارة فرن البيتزا الإيطالية التقليدية، أو رقم قياسي معروف لأكبر بيتزا). الوحدة والسياق لازم يكونوا واضحين تماماً في السؤال.",
      "playerSolve": "قدّر الرقم أو الوقت الأقرب للأكلة العالمية.",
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
          "key": "world-cooking-number",
          "name": "أرقام الطبخ والتسوية",
          "brief": "«كم {دقيقة/درجة/شريحة} تقريباً لـ{أكلة عالمية معروفة}؟»",
          "closestSliderMode": "numeric-range"
        }
      ]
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
      "status": "active",
      "variants": [
        {
          "key": "dish-part",
          "name": "لون جزء من الطبق",
          "brief": "جزء واحد مسمّى من طبق عالمي معروف، بلون مشبّع في الصورة، «في هذي الصورة»",
          "closestSliderMode": "colour-hue"
        }
      ]
    },
    {
      "familyKey": "goes-with",
      "name": "وش يجي معها؟",
      "description": "وش ينحط مع الأكلة أو جواها أو فوقها. الأكلة مشهورة والاختيارات كلها تنأكل. السؤال وجوابه من bank بالحرف (content-sources/food/world-dishes/goes-with.json).",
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
          "capacity": 3
        },
        {
          "key": "on-top",
          "name": "فوقها",
          "brief": "What is put on top of a dish.",
          "evidenceType": "none",
          "capacity": 8
        }
      ],
      "capacity": 16,
      "bank": [
        {
          "key": "wld-with-sushi-wasabi",
          "variant": "sauce-or-side",
          "difficulty": "easy",
          "brief": "المعجون الأخضر الحار مع السوشي هو الواسابي.",
          "subject": [
            "السوشي",
            "Wasabi"
          ],
          "prompt": "وش المعجون الأخضر الحار مع السوشي؟",
          "options": [
            "واسابي",
            "غواكامولي",
            "بيستو",
            "هلابينو"
          ],
          "reasons": [
            "معجون أخضر بعد",
            "أخضر ومطحون",
            "أخضر وحار"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Wasabi",
              "quote": "which is a pungent, spicy condiment eaten with foods like sushi"
            }
          ]
        },
        {
          "key": "wld-with-sushi-ginger",
          "variant": "sauce-or-side",
          "difficulty": "medium",
          "brief": "الشرائح الوردية المخللة مع السوشي زنجبيل.",
          "subject": [
            "السوشي",
            "Gari"
          ],
          "prompt": "وش المخلل الوردي اللي يجي مع السوشي؟",
          "options": [
            "زنجبيل",
            "لفت",
            "فجل",
            "ملفوف"
          ],
          "reasons": [
            "مخلل وردي عندنا",
            "وردي وياباني",
            "يتخلل بعد"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Gari_(ginger)",
              "quote": "Gari is often served and eaten after sushi, and is sometimes called sushi ginger."
            }
          ]
        },
        {
          "key": "wld-with-fish-chips-vinegar",
          "variant": "on-top",
          "difficulty": "hard",
          "brief": "البريطانيين يرشون خل وملح على الفيش آند تشيبس.",
          "subject": [
            "فيش آند تشيبس",
            "Fish and chips"
          ],
          "prompt": "وش يرش البريطانيين على الفيش آند تشيبس؟",
          "options": [
            "خل",
            "صويا",
            "دبس رمان",
            "زيت زيتون"
          ],
          "reasons": [
            "ينرش على السمك في اليابان",
            "حامض وينرش",
            "ينرش على أكلات كثيرة"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Fish_and_chips",
              "quote": "salt and vinegar are traditionally sprinkled over fish and chips at the time it is served"
            }
          ]
        },
        {
          "key": "wld-with-caesar-croutons",
          "variant": "on-top",
          "difficulty": "easy",
          "brief": "القطع المقرمشة في سلطة سيزر خبز محمص.",
          "subject": [
            "سلطة سيزر",
            "Caesar salad"
          ],
          "prompt": "وش القطع المقرمشة في سلطة سيزر؟",
          "options": [
            "خبز محمص",
            "بصل مقلي",
            "شيبس بطاطس",
            "مكسرات"
          ],
          "reasons": [
            "مقرمش وينرش",
            "مقرمش ومالح",
            "تنرش على السلطات"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Caesar_salad",
              "quote": "is a green salad of romaine lettuce and croutons"
            }
          ]
        },
        {
          "key": "wld-with-greek-feta",
          "variant": "on-top",
          "difficulty": "easy",
          "brief": "الجبن فوق السلطة اليونانية فيتا.",
          "subject": [
            "السلطة اليونانية",
            "Greek salad"
          ],
          "prompt": "وش الجبن اللي فوق السلطة اليونانية؟",
          "options": [
            "فيتا",
            "موزاريلا",
            "بارميزان",
            "شيدر"
          ],
          "reasons": [
            "أبيض ومع الطماطم",
            "ينحط على السلطات",
            "أشهر جبن"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Greek_salad",
              "quote": "made with pieces of tomatoes, cucumbers, onion, feta cheese, and olives"
            }
          ]
        },
        {
          "key": "wld-with-butter-chicken-naan",
          "variant": "sauce-or-side",
          "difficulty": "easy",
          "brief": "الدجاج بالزبدة يجي معه خبز نان.",
          "subject": [
            "الدجاج بالزبدة",
            "Butter chicken"
          ],
          "prompt": "وش الخبز المشهور مع الدجاج بالزبدة؟",
          "options": [
            "نان",
            "تورتيلا",
            "باقيت",
            "فوكاشيا"
          ],
          "reasons": [
            "خبز مسطح بعد",
            "يتغمس في الصوصات",
            "خبز مطاعم معروف"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Butter_chicken",
              "quote": "Butter chicken served with naan"
            }
          ]
        },
        {
          "key": "wld-with-biryani-raita",
          "variant": "sauce-or-side",
          "difficulty": "medium",
          "brief": "الصوص الأبيض البارد مع البرياني اسمه رايتا، زبادي بالخيار.",
          "subject": [
            "البرياني",
            "Raita"
          ],
          "prompt": "وش الصوص الأبيض البارد مع البرياني؟",
          "options": [
            "رايتا",
            "تزاتزيكي",
            "رانش",
            "تارتار"
          ],
          "reasons": [
            "زبادي بخيار بس يوناني",
            "أبيض وبارد",
            "أبيض بس للسمك"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Biryani",
              "quote": "Biryani may be served with side dishes such as raita (yoghurt with cucumber, tomato, etc)"
            }
          ]
        },
        {
          "key": "wld-with-margherita-basil",
          "variant": "on-top",
          "difficulty": "easy",
          "brief": "الورق الأخضر فوق بيتزا مارغريتا ريحان.",
          "subject": [
            "بيتزا مارغريتا",
            "Pizza Margherita"
          ],
          "prompt": "وش الورق الأخضر فوق بيتزا مارغريتا؟",
          "options": [
            "ريحان",
            "نعناع",
            "سبانخ",
            "جرجير"
          ],
          "reasons": [
            "ورقه يشبه الريحان",
            "ينحط على بيتزا ثانية",
            "ينحط على بيتزا ثانية"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Pizza_Margherita",
              "quote": "fresh basil leaves, and extra virgin olive oil"
            }
          ]
        },
        {
          "key": "wld-with-mac-cheese-cheddar",
          "variant": "on-top",
          "difficulty": "easy",
          "brief": "جبن الماك آند تشيز الأشهر هو الشيدر.",
          "subject": [
            "ماك آند تشيز",
            "Macaroni and cheese"
          ],
          "prompt": "وش الجبن المشهور في الماك آند تشيز؟",
          "options": [
            "شيدر",
            "فيتا",
            "حلوم",
            "ريكوتا"
          ],
          "reasons": [
            "جبن معروف في البيت",
            "جبن معروف في المشاوي",
            "جبن مكرونة إيطالية"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Macaroni_and_cheese",
              "quote": "macaroni covered in cheese sauce, most commonly cheddar sauce"
            }
          ]
        },
        {
          "key": "wld-with-spring-roll-chili",
          "variant": "sauce-or-side",
          "difficulty": "easy",
          "brief": "السبرينق رول يتغمس في صوص سويت تشيلي.",
          "subject": [
            "سبرينق رول",
            "Spring roll"
          ],
          "prompt": "وش الصوص الأحمر الحلو مع السبرينق رول؟",
          "options": [
            "سويت تشيلي",
            "سالسا",
            "باربكيو",
            "بافلو"
          ],
          "reasons": [
            "أحمر وللتغميس",
            "حلو وللتغميس",
            "أحمر وفيه فلفل"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Sweet_chili_sauce",
              "quote": "egg rolls, lettuce wraps, chicken wings and spring rolls"
            }
          ]
        },
        {
          "key": "wld-with-taco-lime",
          "variant": "on-top",
          "difficulty": "easy",
          "brief": "التاكو ينعصر فوقه ليمون.",
          "subject": [
            "التاكو",
            "Taco"
          ],
          "prompt": "وش يعصرون فوق التاكو؟",
          "options": [
            "ليمون",
            "برتقال",
            "رمان",
            "أناناس"
          ],
          "reasons": [
            "حمضي وينعصر",
            "ينعصر ويعطي حموضة",
            "معروف في المكسيك"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Taco",
              "quote": "served with lime on the side for seasoning according to the diner's taste"
            }
          ]
        },
        {
          "key": "wld-with-california-roll-crab",
          "variant": "filling",
          "difficulty": "medium",
          "brief": "رول كاليفورنيا حشوته كراب وأفوكادو وخيار.",
          "subject": [
            "رول كاليفورنيا",
            "California roll"
          ],
          "prompt": "وش المأكول البحري في حشوة رول كاليفورنيا؟",
          "options": [
            "كراب",
            "سلمون",
            "تونة",
            "روبيان"
          ],
          "reasons": [
            "أشهر سمك في السوشي",
            "سمك سوشي معروف",
            "ينحط في رولات ثانية"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/California_roll",
              "quote": "is a type of sushi that contains imitation crab (or, rarely, real crab), avocado, and cucumber"
            }
          ]
        },
        {
          "key": "wld-with-fajita-peppers",
          "variant": "filling",
          "difficulty": "easy",
          "brief": "الفاهيتا تنشوي مع بصل وفلفل ألوان.",
          "subject": [
            "الفاهيتا",
            "Fajita"
          ],
          "prompt": "وش الخضار المشهورة مع لحم الفاهيتا؟",
          "options": [
            "فلفل ألوان وبصل",
            "كوسا وباذنجان",
            "جزر وبطاطس",
            "بروكلي وذرة"
          ],
          "reasons": [
            "خضار مشوية معروفة",
            "خضار مع اللحم في الصالونة",
            "خضار جنب الستيك"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Fajita",
              "quote": "cooked with sauteed onions and bell peppers and served on a flour or corn tortilla"
            }
          ]
        },
        {
          "key": "wld-with-nachos-jalapeno",
          "variant": "on-top",
          "difficulty": "easy",
          "brief": "الشرائح الخضراء الحارة فوق الناتشوز هلابينو.",
          "subject": [
            "ناتشوز",
            "Nachos"
          ],
          "prompt": "وش الشرائح الخضراء الحارة فوق الناتشوز؟",
          "options": [
            "هلابينو",
            "خيار مخلل",
            "زيتون أخضر",
            "واسابي"
          ],
          "reasons": [
            "شرائح خضراء بعد",
            "شرائح خضراء تنحط فوقه",
            "أخضر وحار"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Nachos",
              "quote": "added shredded Colby cheese and sliced pickled jalapeño peppers"
            }
          ]
        },
        {
          "key": "wld-with-ramen-egg",
          "variant": "on-top",
          "difficulty": "easy",
          "brief": "الرامن ينحط فوقه بيض مسلوق.",
          "subject": [
            "الرامن",
            "Ramen"
          ],
          "prompt": "وش ينحط مسلوق ومقسوم نصين فوق الرامن؟",
          "options": [
            "بيض",
            "بطاطس",
            "طماطم",
            "جزر"
          ],
          "reasons": [
            "تنسلق وتنقسم",
            "تنقسم نصين",
            "ينسلق في الشوربات"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Ramen",
              "quote": "kamaboko ('fish cakes'), nori ('seaweed'), boiled eggs, bean sprouts or black pepper"
            }
          ]
        },
        {
          "key": "wld-with-lasagna-bechamel",
          "variant": "filling",
          "difficulty": "easy",
          "brief": "الصوص الأبيض بين طبقات اللازانيا بشاميل.",
          "subject": [
            "اللازانيا",
            "Lasagna"
          ],
          "prompt": "وش الصوص الأبيض بين طبقات اللازانيا؟",
          "options": [
            "بشاميل",
            "ألفريدو",
            "رانش",
            "طحينة"
          ],
          "reasons": [
            "أبيض وللمكرونة بعد",
            "أبيض ومعروف",
            "أبيض وتنخبز مع أكلات"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Lasagna",
              "quote": "layered with a thick ragù and béchamel and corresponding to the most common version of the dish outside Italy"
            }
          ]
        }
      ]
    },
    {
      "familyKey": "pasta-shape",
      "name": "وش هالمكرونة؟",
      "description": "نوع مكرونة واحد نيّ لحاله، وشكله واضح. المسموح بس القائمة في answers. ما في الصورة صوص يغطي الشكل ولا كيس عليه اسم. imageSubject من search، وimageKind «object».",
      "playerSolve": "الشكل وحده يكفي.",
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
          "key": "shape",
          "name": "الشكل",
          "brief": "One raw pasta shape alone on a plain surface, no packet and no sauce.",
          "capacity": 8,
          "prompt": "وش نوع هالمكرونة؟"
        }
      ],
      "capacity": 8,
      "answers": [
        {
          "answer": "سباغيتي",
          "accepted": [
            "سباقيتي",
            "اسباجيتي",
            "Spaghetti"
          ],
          "search": "raw spaghetti pasta"
        },
        {
          "answer": "بيني",
          "accepted": [
            "بينا",
            "مكرونة الأقلام",
            "Penne"
          ],
          "search": "raw penne pasta"
        },
        {
          "answer": "فوتوتشيني",
          "accepted": [
            "فيتوتشيني",
            "فتوتشيني",
            "Fettuccine"
          ],
          "search": "raw fettuccine pasta nests"
        },
        {
          "answer": "فارفالي",
          "accepted": [
            "الفراشة",
            "مكرونة الفراشة",
            "Farfalle"
          ],
          "search": "raw farfalle bow tie pasta"
        },
        {
          "answer": "لازانيا",
          "accepted": [
            "Lasagna",
            "Lasagne"
          ],
          "search": "raw lasagna sheets"
        },
        {
          "answer": "فوسيلي",
          "accepted": [
            "اللولبية",
            "مكرونة لولبية",
            "Fusilli"
          ],
          "search": "raw fusilli spiral pasta"
        },
        {
          "answer": "رافيولي",
          "accepted": [
            "رافيولي محشي",
            "Ravioli"
          ],
          "search": "raw ravioli pasta"
        },
        {
          "answer": "مكرونة الكوع",
          "accepted": [
            "الكوع",
            "كوع",
            "ماكروني",
            "Macaroni",
            "Elbow macaroni"
          ],
          "search": "raw elbow macaroni pasta"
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
          "brief": "بيّاع البيتزا الإيطالي، بيّاع الآيسكريم التركي",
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
