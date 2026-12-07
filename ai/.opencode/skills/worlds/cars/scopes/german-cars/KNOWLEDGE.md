# Scope Knowledge Profile: german-cars

## Identity / Boundaries
Defines exactly what belongs in german-cars and what crosses into other scopes.

## Experience-Native Knowledge
What fans of german-cars know from playing/watching, not from reading wikis.

## Strong Content Territories
Strong: Distinct engine sounds, specific visual design language (grilles, lights).

## Weak / Boring Territories
Weak: Exact horsepower numbers and trim level minutiae.

## Evidence Opportunities
Where to find the best IMAGE / AUDIO / TEXT for german-cars.

## Terminology / Aliases
Canonical names and acceptable variants for german-cars.

## Ambiguity Traps
Common pitfalls (e.g., remakes, reboots, localized names) specific to german-cars.

## Scope-Specific Taste
Questions must feel like a satisfying german-cars moment.

### Legacy Taxonomy Data:
# Scope: German Cars

- `scopeId`: `cars.german-cars`
- `worldId`: `cars`
- Boundary: German car brands, models, performance divisions, generations,
  naming, and automotive icons.
- Included: Mercedes-Benz, BMW, Porsche, Audi, Volkswagen; performance divisions
  (AMG, BMW M, Audi RS); Porsche model families; famous sedans, sports cars,
  SUVs, generations.
- Excluded: excessive trim-code memorization, M-package vs M confusion,
  AMG-line vs AMG confusion, Audi S vs RS confusion.
- `excludedChallengeTypeIds`: []
- Pattern exclusions: none.
- Safety: verify exact model/generation/variant/model-year before authoring;
  do not confuse M package with real BMW M cars, AMG-line with Mercedes-AMG,
  Audi S with RS, or Porsche generation designations.

# German Cars Knowledge

## Identity and Vocabulary

Durable sets include German manufacturers, performance divisions, iconic model
families, and precise model naming.

## Safe Entity Sets

- Manufacturers: Mercedes-Benz, BMW, Porsche, Audi, Volkswagen.
- Performance divisions: Mercedes-AMG, BMW M, Audi RS/S.
- Iconic models: 911 (Porsche), 911 Turbo, GT3, Boxster/Cayman; BMW 3 Series,
  M3, M5; Mercedes C-Class, S-Class, AMG GT; Audi A4, RS6, R8; VW Golf, Golf GTI,
  Golf R, Beetle.
- Generations: Porsche 911 (991, 992), BMW E30/E36/E46 M3, Golf GTI (Mk1-Mk8).

## Stable Classifications

Model-to-manufacturer, model-to-division, and generation-to-era associations
are deterministic and safe.

## Ambiguity and Sources

M package vs M car, AMG-line vs AMG model, Audi S vs RS, and Porsche generation
designations are high risk. Use exact names. Prefer stable identity facts over
volatile specs. Arabic terms must match established usage.


---

## Machine-Readable Family Catalog

الكتلة أدناه هي الصورة المهيكلة لعوائل سكوب **السيارات الألمانية (`cars.german-cars`)**. أعمدتها الأربعة هي لوح عالم السيارات (§3.1): توقيع العالم «القطعة الدخيلة» (`odd-piece`) مع النواة المشتركة — اقرأ خصمك ومين أقرب والقنبلة. في القنبلة يُمنع السؤال المبهم «وش هالسيارة؟» ويجب تحديد المطلوب صراحةً؛ ولا توجد هنا عائلة «وش البلد المصنّع؟» لأن كل سيارات السكوب من بلد واحد. والسؤال في كل عائلة قنبلة هو `prompt` الـ variant حرفيًا.

```akwaan-families
{
  "version": 1,
  "scope": "cars.german-cars",
  "families": [
    {
      "familyKey": "odd-piece-exterior-swap",
      "name": "القطعة الدخيلة — خارجي",
      "description": "صورة حقيقية لسيارة ألمانية (BMW، مرسيدس، بورش، أودي، فولكس واجن) من الخارج، تم استبدال قطعة فريدة واحدة فيها بقطعة من سيارة أخرى (الشبك الأمامي، طقم الشمعات، الإسطبات الخلفية، أو الدفيوزر). سيارة المتبرّع بالقطعة من نفس السكوب، والقطعة بدون شعار الشركة (ODD_PIECE_ANSWER_LEAK).",
      "playerSolve": "افحص لغة التصميم الألمانية وحدّد القطعة الخارجية الدخيلة.",
      "modality": "image",
      "evidenceType": "image",
      "scalability": "HIGH",
      "mechanicFit": {
        "odd-piece": "EXCELLENT",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": ["odd_piece"],
      "status": "active",
      "variants": [
        { "key": "front-grille", "name": "الشبك الأمامي", "brief": "استبدال شبك BMW/مرسيدس/أودي بقطعة من سيارة أخرى — بدون شعار الشركة على الشبك" },
        { "key": "headlights-pair", "name": "طقم الشمعات الأمامية", "brief": "استبدال الشمعات الأمامية كزوج متطابق" },
        { "key": "taillights-pair", "name": "الإسطبات الخلفية", "brief": "استبدال الإسطبات الخلفية كزوج متطابق" },
        { "key": "wheel-rim", "name": "الجنط", "brief": "استبدال الجنوط بجنوط سيارة أخرى من نفس السكوب، وكل الجنوط الظاهرة مستبدلة" }
      ],
      "capacity": 80
    },
    {
      "familyKey": "odd-piece-interior-swap",
      "name": "القطعة الدخيلة — داخلي",
      "description": "صورة حقيقية لمقصورة سيارة ألمانية من الداخل، تم استبدال قطعة فريدة واحدة فيها بقطعة من مقصورة سيارة أخرى (الدركسون، الشاشة الوسطية، عصا القير، أو لوحة العدادات). سيارة المتبرّع بالقطعة من نفس السكوب، والقطعة بدون شعار الشركة (ODD_PIECE_ANSWER_LEAK).",
      "playerSolve": "قارن تصميم المقصورة الألمانية وحدّد القطعة الدخيلة داخل الكابينة.",
      "modality": "image",
      "evidenceType": "image",
      "scalability": "HIGH",
      "mechanicFit": {
        "odd-piece": "EXCELLENT",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": ["odd_piece"],
      "status": "paused", "pausedReason": "تبديل قطع المقصورة (الشاشة ثم الدركسون) طلع ضعيف في ثلاث دفعات على الستيجنق: نموذج التعديل يشيل الشعار ويخلي الشكل نفسه. القطعة الدخيلة خارجية فقط لين يتحسن التعديل.",
      "variants": [
        { "key": "steering-wheel", "name": "الدركسون", "brief": "استبدال عجلة القيادة، وشعار وسط الدركسون مغطى أو خارج اللقطة" },
        { "key": "infotainment-screen", "name": "الشاشة الوسطية", "brief": "استبدال الشاشة الوسطية بنظام من سيارة أخرى", "status": "paused", "pausedReason": "تبديل الشاشة ما يبان في الصورة: دفعتين على الستيجنق (كورفيت وتاهو) طلع التعديل محتوى شاشة فقط. الداخلي يقتصر على الدركسون." },
        { "key": "gear-selector", "name": "عصا القير", "brief": "استبدال ناقل الحركة الوسطي", "status": "paused", "pausedReason": "ناقل الحركة صغير في الصورة ومخفي غالبًا خلف المقاعد؛ الداخلي يقتصر على الدركسون." }
      ],
      "capacity": 60
    },
    {
      "familyKey": "automotive-timeline",
      "name": "الأقدم أم الأحدث",
      "description": "مقارنة زمنية بين أربع سيارات أو أجيال ألمانية أيقونية (911، G-Class، Golf GTI، M3، R8): أيها صدر أولاً أو جاء بعد الآخر.",
      "playerSolve": "رتّب الأيقونات الألمانية ذهنياً حسب حقبتها الزمنية.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "HIGH",
      "mechanicFit": {
        "odd-piece": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": ["multiple_choice"],
      "status": "active",
      "variants": [
        { "key": "first-debut", "name": "أول ظهور", "brief": "أي أيقونة ألمانية ظهرت أولاً" },
        { "key": "generation-order", "name": "ترتيب الأجيال", "brief": "ترتيب أجيال مشهورة بأسمائها المتداولة، بدون أكواد شاسيه (E30/E46 أو 991/992)" }
      ],
      "capacity": 100
    },
    {
      "familyKey": "engineering-odd-one",
      "name": "وش اللي ما يركب مع البقية؟",
      "description": "أربع سيارات ألمانية تشترك ثلاث منها في قسم أداء أو نظام دفع أو مكان محرك أو مجموعة مالكة، وتختلف واحدة فقط.",
      "playerSolve": "حدد القاسم الهندسي أو التنظيمي المشترك بين ثلاث سيارات ألمانية واستبعد الرابعة.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "HIGH",
      "mechanicFit": {
        "odd-piece": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": ["multiple_choice"],
      "status": "active",
      "variants": [
        { "key": "drivetrain-layout", "name": "الدفع وموقع المحرك", "brief": "ثلاث تشترك في الدفع أو موقع المحرك وواحدة تختلف" },
        { "key": "division-group", "name": "المجموعة أو القسم", "brief": "التمييز بين مجموعة VW ومنافساتها أو بين أقسام M/AMG/RS" }
      ],
      "capacity": 100
    },
    {
      "familyKey": "moniker-and-heritage",
      "name": "الألقاب والهوية التاريخية",
      "description": "ربط لقب أو رمز ألماني شهير بالسيارة أو الشركة الصحيحة (مثل كواترو، النوربورغرينغ، الخنفساء، الجي كلاس). اللقب أو الشارة لازم تكون لموديل واحد بس؛ لقب يحمله أكثر من موديل (AMG وM وRS على موديلات كثيرة) ما يُسأل عنه إلا إذا الخيارات فيها واحد بس من أصحابه.",
      "playerSolve": "اربط الإرث أو اللقب الألماني بالسيارة التي اشتهر بها.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "HIGH",
      "mechanicFit": {
        "odd-piece": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": ["multiple_choice"],
      "status": "active",
      "variants": [
        { "key": "german-icon", "name": "هوية تاريخية", "brief": "حقيقة تاريخية أو لقب راسخ في السيارات الألمانية" }
      ],
      "capacity": 80
    },
    {
      "familyKey": "rival-showdown",
      "name": "صدام الغريمات",
      "description": "مقارنة مباشرة بين غريمات ألمانية في نفس الفئة (M3 ضد C63 ضد RS4، أو S-Class ضد الفئة السابعة ضد A8).",
      "playerSolve": "قارن بين الغريمات الألمانيات وحدّد السيارة التي تنفرد بالصفة المطلوبة.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "HIGH",
      "mechanicFit": {
        "odd-piece": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": ["multiple_choice"],
      "status": "active",
      "variants": [
        { "key": "performance-trio", "name": "ثلاثي الأداء", "brief": "مقارنة بين M و AMG و RS" },
        { "key": "flagship-rivals", "name": "السيارات الرائدة", "brief": "مقارنة بين الفئات العليا الألمانية" }
      ],
      "capacity": 100
    },
    {
      "familyKey": "bomb-car-brand",
      "name": "وش شركة السيارة؟",
      "description": "صورة واحدة لسيارة ألمانية أو تفصيلة واضحة (شبك، إسطب، مقصورة بدون شعار مقروء)، وصيغة السؤال صريحة دائماً: «وش شركة السيارة؟». الجواب اسم الشركة فقط (بي إم دبليو، مرسيدس، بورش، أودي، فولكس واجن). ممنوع يظهر في الصورة شعار الشركة أو اسمها أو اسم الموديل مقروءًا: الجواب يصير مطبوعًا داخل الصورة وترفضه المراجعة البصرية (نفس درس شعار النادي في دوري الأبطال).",
      "playerSolve": "ميّز لغة تصميم الشركة الألمانية واكتب اسم الشركة فقط.",
      "modality": "image",
      "evidenceType": "image",
      "scalability": "HIGH",
      "mechanicFit": {
        "odd-piece": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "EXCELLENT",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": ["match"],
      "status": "active",
      "variants": [
        { "key": "full-exterior", "name": "السيارة الكاملة", "brief": "صورة خارجية من زاوية جانبية أو خلفية، ما يظهر فيها شعار الشركة ولا اسمها ولا اسم الموديل", "prompt": "وش شركة السيارة؟" },
        { "key": "detail-crop", "name": "بصمة الشبك أو الإضاءة", "brief": "لقطة مقصوصة لإسطب أو شمعة أو خط تصميم مميز، والشعار خارج اللقطة", "prompt": "وش شركة السيارة؟" },
        { "key": "cockpit", "name": "من داخل المقصورة", "brief": "مقصورة بدون شعار — السؤال: وش شركة السيارة؟", "prompt": "وش شركة السيارة؟", "status": "paused", "pausedReason": "صور المقصورة المجلوبة يظهر فيها غالبًا شعار الدركسون في المنتصف؛ تُفتح بعد مراجعة أول دفعة أو برفع صورة يدويًا." }
      ],
      "capacity": 120
    },
    {
      "familyKey": "bomb-badge-division",
      "name": "الشعار أو قسم الأداء",
      "description": "صورة لشعار شركة سيارات بدون أي نص مكتوب، والسؤال من الـ prompt حرفيًا. الشعار اللي مكتوب فيه اسم الشركة أو القسم ما يصلح، لأن الجواب يصير مطبوعًا في الصورة.",
      "playerSolve": "تعرّف على الشعار أو القسم الرياضي واكتب الاسم المختصر.",
      "modality": "image",
      "evidenceType": "image",
      "scalability": "HIGH",
      "mechanicFit": {
        "odd-piece": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "EXCELLENT",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": ["match"],
      "status": "active",
      "variants": [
        { "key": "marque-emblem", "name": "شعار الشركة", "brief": "شعار الشركة بدون أي نص مكتوب — الشعار اللي فيه اسم الشركة مكتوب ما يصلح", "prompt": "هالشعار لأي شركة؟" },
        { "key": "performance-badge", "name": "قسم الأداء", "brief": "شعار قسم رياضي ألماني — السؤال: وش اسم القسم الرياضي؟", "prompt": "وش اسم القسم الرياضي؟", "status": "paused", "pausedReason": "شعارات الأقسام الرياضية في هذا السكوب مكتوب فيها اسم القسم نفسه (مثل AMG وM وRS وNISMO وSTI وType R وN)، فالجواب مطبوع داخل الصورة." }
      ],
      "capacity": 60
    },
    {
      "familyKey": "bomb-iconic-model",
      "name": "وش موديل السيارة؟",
      "description": "تُستخدم بجرعة محدودة وفقط للموديلات الألمانية الأيقونية الواضحة بالاسم الواحد (باناميرا، كايين، تايكان، قولف، بيتل...) وبصيغة صريحة «وش موديل السيارة؟» مع منع الفئات الرقمية المربكة. شارة الموديل أو اسمه المكتوب على السيارة مقصوصة أو غير مقروءة.",
      "playerSolve": "تعرّف على الموديل الألماني الأيقوني ذي الاسم الواحد الواضح.",
      "modality": "image",
      "evidenceType": "image",
      "scalability": "MEDIUM",
      "mechanicFit": {
        "odd-piece": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "GOOD",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": ["match"],
      "status": "active",
      "variants": [
        { "key": "single-word-icon", "name": "موديل أيقوني واضح", "brief": "صورة موديل ألماني باسم واحد — السؤال: وش موديل السيارة؟", "prompt": "وش موديل السيارة؟" }
      ],
      "capacity": 40
    },
    {
      "familyKey": "numeric-car-estimate",
      "name": "الأقرب رقمياً",
      "description": "تقدير رقم أيقوني ثابت في تاريخ السيارات الألمانية (سنة إطلاق أول بورش 911 أو قولف GTI أو أول M3، أو رقم أداء أيقوني موثّق).",
      "playerSolve": "قدّر السنة أو الرقم الأيقوني الأقرب.",
      "modality": "numeric-estimation",
      "evidenceType": "none",
      "closestSliderMode": "numeric-range",
      "scalability": "HIGH",
      "mechanicFit": {
        "odd-piece": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": ["closest"],
      "status": "active",
      "variants": [
        { "key": "debut-year", "name": "سنة الإطلاق", "brief": "سنة إطلاق أيقونة ألمانية معروفة", "closestSliderMode": "numeric-range" },
        { "key": "iconic-performance", "name": "رقم أداء أيقوني", "brief": "رقم ثابت وموثّق لسيارة ألمانية أيقونية", "closestSliderMode": "numeric-range", "status": "paused", "pausedReason": "أرقام القوة والأداء من الـ Weak territories في هذا السكوب (horsepower by model year)." }
      ],
      "capacity": 80
    },
    {
      "familyKey": "order-position",
      "name": "بين مرجعين",
      "description": "موضع سيارة ألمانية أو حدث في تاريخها بين مرساتين معروفتين بدون أرقام في السؤال.",
      "playerSolve": "ثبّت المرساتين على طرفي الخط ثم قدّر الموضع الصحيح بينهما.",
      "modality": "position-estimation",
      "evidenceType": "none",
      "closestSliderMode": "between-anchors",
      "scalability": "HIGH",
      "mechanicFit": {
        "odd-piece": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": ["closest"],
      "status": "active",
      "variants": [
        { "key": "timeline-anchors", "name": "خط زمني بين سيارتين", "brief": "موضع إطلاق موديل ألماني بين مرساتين زمنيتين — حدث غير سنة إطلاق الموديل الأول (جيل جديد، فوز سباق، استحواذ، رقم قياسي)، حتى لا يكرر «سنة الإطلاق» في الأقرب عدديًا", "closestSliderMode": "between-anchors" }
      ],
      "capacity": 80
    },
    {
      "familyKey": "character-colour-recall",
      "name": "تذكّر اللون",
      "description": "تُعرض صورة حقيقية لسيارة ألمانية بلون طلاء مشبّع (مثل أخضر بورش Lizard Green أو أزرق BMW Laguna Seca أو أصفر Audi Imola) لمدة 3 ثوانٍ ثم تتحول أبيض وأسود، ويختار اللاعبون درجة اللون 0..360°.",
      "playerSolve": "ثبّت درجة لون هيكل السيارة خلال 3 ثوانٍ ثم اختر أقرب درجة على دائرة الألوان.",
      "modality": "image",
      "evidenceType": "image",
      "closestSliderMode": "colour-hue",
      "scalability": "HIGH",
      "mechanicFit": {
        "odd-piece": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": ["closest"],
      "status": "active",
      "variants": [
        { "key": "iconic-paint", "name": "لون الهيكل الأيقوني", "brief": "لون طلاء مشبّع لسيارة ألمانية معروفة (ممنوع الأبيض/الأسود/الرمادي)", "closestSliderMode": "colour-hue" }
      ],
      "capacity": 60
    }
  ]
}
```
