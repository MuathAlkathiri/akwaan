# Scope Knowledge Profile: japanese-cars

## Identity / Boundaries
Defines exactly what belongs in japanese-cars and what crosses into other scopes.

## Experience-Native Knowledge
What fans of japanese-cars know from playing/watching, not from reading wikis.

## Strong Content Territories
Strong: JDM tuner culture icons, pop-up headlight visuals, rotary engine sounds.

## Weak / Boring Territories
Weak: Minivan model years, generic chassis codes.

## Evidence Opportunities
Where to find the best IMAGE / AUDIO / TEXT for japanese-cars.

## Terminology / Aliases
Canonical names and acceptable variants for japanese-cars.

## Ambiguity Traps
Common pitfalls (e.g., remakes, reboots, localized names) specific to japanese-cars.

## Scope-Specific Taste
Questions must feel like a satisfying japanese-cars moment.

### Legacy Taxonomy Data:
# Scope: Japanese Cars

- `scopeId`: `cars.japanese-cars`
- `worldId`: `cars`
- Boundary: Japanese car brands, models, generations, iconic designs, engines,
  drivetrains, performance, and automotive culture — including JDM sports cars
  and recognizable mainstream/4x4 identity.
- Included: Toyota, Nissan, Honda, Mazda, Subaru, Mitsubishi, Lexus (where
  appropriate); iconic models (Supra, Skyline GT-R/GT-R, RX-7, NSX, Lancer
  Evolution, Impreza WRX/STI, AE86, Silvia, Civic Type R, Land Cruiser).
- Excluded: obscure JDM-only deep cuts, chassis-code memorization, meaningless
  trim/option trivia, volatile market prices.
- `excludedChallengeTypeIds`: []
- Pattern exclusions: none.
- Safety: define exact model/generation/variant for specifications; do not mix
  specs across generations; normalize hp/PS/kW carefully.

# Japanese Cars Knowledge

## Identity and Vocabulary

Durable sets include Japanese manufacturers, their iconic models and
generations, engine families, drivetrains, and cultural significance.

## Safe Entity Sets

- Manufacturers: Toyota, Nissan, Honda, Mazda, Subaru, Mitsubishi, Lexus.
- Iconic JDM/performance models: Supra, Skyline GT-R/GT-R, RX-7, NSX, Lancer
  Evolution, Impreza WRX/STI, AE86, Silvia, Civic Type R, Celica, 350Z/370Z,
  R34 GT-R, FD RX-7, S2000.
- Mainstream/4x4: Land Cruiser, Hilux, RAV4, CR-V, WRX, Forester, Pajero.
- Engine families: 2JZ, RB26DETT, 13B, B16, EJ20/25, 4G63.
- Drivetrains: AWD (Evo/STI), RWD (Supra/RX-7/Silvia), FWD (Civic Type R).

## Stable Classifications

Model-to-manufacturer, model-to-generation, and model-to-drivetrain
associations are deterministic and safe.

## Ambiguity and Sources

Cross-generation power figures, PS vs hp, and market-variant differences are
high risk — always define exact model/year/variant. Prefer stable identity
facts over volatile specs. Arabic terms must match established usage.


---

## Machine-Readable Family Catalog

الكتلة أدناه هي الصورة المهيكلة لعوائل سكوب **السيارات اليابانية (`cars.japanese-cars`)**. أعمدتها الأربعة هي لوح عالم السيارات (§3.1): توقيع العالم «القطعة الدخيلة» (`odd-piece`) مع النواة المشتركة — اقرأ خصمك ومين أقرب والقنبلة. في القنبلة يُمنع السؤال المبهم «وش هالسيارة؟» ويجب تحديد المطلوب صراحةً؛ ولا توجد هنا عائلة «وش البلد المصنّع؟» لأن كل سيارات السكوب من بلد واحد. والسؤال في كل عائلة قنبلة هو `prompt` الـ variant حرفيًا.

```akwaan-families
{
  "version": 1,
  "scope": "cars.japanese-cars",
  "families": [
    {
      "familyKey": "odd-piece-exterior-swap",
      "name": "القطعة الدخيلة — خارجي",
      "description": "صورة حقيقية لسيارة يابانية (تويوتا، نيسان، هوندا، مازدا، سوبارو، ميتسوبيشي، لكزس) من الخارج، تم استبدال قطعة فريدة واحدة فيها بقطعة من سيارة أخرى (الشبك، طقم الشمعات، الإسطبات الخلفية، أو الجناح). سيارة المتبرّع بالقطعة من نفس السكوب، والقطعة بدون شعار الشركة (ODD_PIECE_ANSWER_LEAK).",
      "playerSolve": "افحص تصميم السيارة اليابانية وحدّد القطعة الخارجية الدخيلة.",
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
        { "key": "front-grille", "name": "الشبك الأمامي", "brief": "استبدال الشبك الأمامي بقطعة من سيارة أخرى — بدون شعار الشركة على الشبك" },
        { "key": "taillights-pair", "name": "الإسطبات الخلفية", "brief": "استبدال الإسطبات الخلفية الشهيرة (مثل GT-R أو سوبرا) كزوج" },
        { "key": "rear-wing", "name": "الجناح الخلفي", "brief": "استبدال الجناح الخلفي لسيارة رياضية يابانية" },
        { "key": "wheel-rim", "name": "الجنط", "brief": "استبدال الجنوط بجنوط سيارة أخرى من نفس السكوب، وكل الجنوط الظاهرة مستبدلة" }
      ],
      "capacity": 80
    },
    {
      "familyKey": "odd-piece-interior-swap",
      "name": "القطعة الدخيلة — داخلي",
      "description": "صورة حقيقية لمقصورة سيارة يابانية من الداخل، تم استبدال قطعة فريدة واحدة فيها بقطعة من مقصورة سيارة أخرى (الدركسون، الشاشة الوسطية، أو عصا القير). سيارة المتبرّع بالقطعة من نفس السكوب، والقطعة بدون شعار الشركة (ODD_PIECE_ANSWER_LEAK).",
      "playerSolve": "قارن تصميم المقصورة وحدّد القطعة الدخيلة داخل الكابينة.",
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
      "description": "مقارنة زمنية بين أربع سيارات أو أجيال يابانية أيقونية (لاندكروزر، سوبرا، سكايلاين، NSX، RX-7، إيفو): أيها صدر أولاً أو جاء بعد الآخر.",
      "playerSolve": "رتّب الأيقونات اليابانية ذهنياً حسب حقبتها الزمنية.",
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
        { "key": "first-debut", "name": "أول ظهور", "brief": "أي أيقونة يابانية صدرت للسوق قبل البقية" },
        { "key": "jdm-era", "name": "حقبة JDM", "brief": "مقارنة أجيال التسعينات والألفينات اليابانية" }
      ],
      "capacity": 100
    },
    {
      "familyKey": "engineering-odd-one",
      "name": "وش اللي ما يركب مع البقية؟",
      "description": "أربع سيارات يابانية تشترك ثلاث منها في نوع محرك (مثل Rotary أو Boxer أو 2JZ) أو نظام دفع (AWD/RWD/FWD) أو شركة أم، وتختلف واحدة فقط.",
      "playerSolve": "حدد القاسم الميكانيكي المشترك بين ثلاث سيارات يابانية واستبعد الرابعة.",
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
        { "key": "engine-layout", "name": "هندسة المحرك", "brief": "ثلاث سيارات بنفس فئة المحرك أو التيربو وواحدة تختلف" },
        { "key": "drivetrain", "name": "نظام الدفع", "brief": "التمييز بين RWD و AWD و FWD في الأيقونات اليابانية" }
      ],
      "capacity": 100
    },
    {
      "familyKey": "moniker-and-heritage",
      "name": "الألقاب والهوية التاريخية",
      "description": "ربط لقب أو ثقافة JDM شهيرة بالسيارة اليابانية الصحيحة (قودزيلا، التويوتا 86، محرك الروتاري، الراليات). اللقب أو الشارة لازم تكون لموديل واحد بس؛ لقب يحمله أكثر من موديل (Type R على سيفيك وإنتغرا، نيسمو على أكثر من نيسان) ما يُسأل عنه إلا إذا الخيارات فيها واحد بس من أصحابه.",
      "playerSolve": "اربط اللقب أو الإرث الياباني بالسيارة التي اشتهر بها.",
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
        { "key": "jdm-moniker", "name": "لقب JDM", "brief": "ربط كنية شهيرة بالسيارة اليابانية الصحيحة" }
      ],
      "capacity": 80
    },
    {
      "familyKey": "rival-showdown",
      "name": "صدام الغريمات",
      "description": "مقارنة مباشرة بين غريمات يابانية (سوبارو STI ضد ميتسوبيشي إيفو، سوبرا ضد GT-R ضد NSX، لاندكروزر ضد باترول).",
      "playerSolve": "قارن بين الغريمات اليابانية وحدّد السيارة التي تنفرد بالصفة المطلوبة.",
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
        { "key": "rally-rivals", "name": "غريمات الرالي", "brief": "مقارنة بين إيفو و WRX STI" },
        { "key": "jdm-legends", "name": "أساطير JDM", "brief": "مقارنة بين سوبرا وسكايلاين و RX-7 و NSX" }
      ],
      "capacity": 100
    },
    {
      "familyKey": "bomb-car-brand",
      "name": "وش شركة السيارة؟",
      "description": "صورة واحدة لسيارة يابانية أو تفصيلة واضحة (شبك، إسطب، مقصورة بدون شعار مقروء)، وصيغة السؤال صريحة دائماً: «وش شركة السيارة؟». الجواب اسم الشركة فقط (تويوتا، نيسان، هوندا، مازدا، سوبارو، ميتسوبيشي، لكزس). ممنوع يظهر في الصورة شعار الشركة أو اسمها أو اسم الموديل مقروءًا: الجواب يصير مطبوعًا داخل الصورة وترفضه المراجعة البصرية (نفس درس شعار النادي في دوري الأبطال).",
      "playerSolve": "ميّز لغة تصميم الشركة اليابانية واكتب اسم الشركة فقط.",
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
        { "key": "performance-badge", "name": "قسم الأداء", "brief": "شعار قسم رياضي ياباني — السؤال: وش اسم القسم الرياضي؟", "prompt": "وش اسم القسم الرياضي؟", "status": "paused", "pausedReason": "شعارات الأقسام الرياضية في هذا السكوب مكتوب فيها اسم القسم نفسه (مثل AMG وM وRS وNISMO وSTI وType R وN)، فالجواب مطبوع داخل الصورة." }
      ],
      "capacity": 60
    },
    {
      "familyKey": "bomb-iconic-model",
      "name": "وش موديل السيارة؟",
      "description": "تُستخدم بجرعة محدودة وفقط للموديلات اليابانية الأيقونية ذات الاسم الواحد الواضح (سوبرا، لاندكروزر، باترول، هايلكس، سيفيك، سيلفيا...) وبصيغة صريحة «وش موديل السيارة؟». شارة الموديل أو اسمه المكتوب على السيارة مقصوصة أو غير مقروءة.",
      "playerSolve": "تعرّف على الموديل الياباني الأيقوني ذي الاسم الواحد الواضح.",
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
        { "key": "single-word-icon", "name": "موديل أيقوني واضح", "brief": "صورة موديل ياباني باسم واحد — السؤال: وش موديل السيارة؟", "prompt": "وش موديل السيارة؟" }
      ],
      "capacity": 40
    },
    {
      "familyKey": "numeric-car-estimate",
      "name": "الأقرب رقمياً",
      "description": "تقدير رقم أيقوني ثابت في تاريخ السيارات اليابانية (سنة إطلاق أول لاندكروزر أو سوبرا أو سكايلاين GT-R، أو رقم تاريخي ثابت).",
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
        { "key": "debut-year", "name": "سنة الإطلاق", "brief": "سنة إطلاق أيقونة يابانية معروفة", "closestSliderMode": "numeric-range" },
        { "key": "iconic-performance", "name": "رقم أداء أيقوني", "brief": "رقم ثابت وموثّق لسيارة يابانية أيقونية", "closestSliderMode": "numeric-range", "status": "paused", "pausedReason": "أرقام القوة والأداء من الـ Weak territories في هذا السكوب (horsepower by model year)." }
      ],
      "capacity": 80
    },
    {
      "familyKey": "order-position",
      "name": "بين مرجعين",
      "description": "موضع سيارة يابانية أو جيل شهير بين مرساتين معروفتين بدون أرقام في السؤال.",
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
        { "key": "timeline-anchors", "name": "خط زمني بين سيارتين", "brief": "موضع إطلاق موديل ياباني بين مرساتين زمنيتين — حدث غير سنة إطلاق الموديل الأول (جيل جديد، فوز سباق، استحواذ، رقم قياسي)، حتى لا يكرر «سنة الإطلاق» في الأقرب عدديًا", "closestSliderMode": "between-anchors" }
      ],
      "capacity": 80
    },
    {
      "familyKey": "character-colour-recall",
      "name": "تذكّر اللون",
      "description": "تُعرض صورة حقيقية لسيارة يابانية بلونها الأيقوني المشبّع (أزرق سوبارو World Rally Blue، أزرق R34 Bayside Blue، أحمر مازدا Soul Red، أصفر هوندا Phoenix Yellow) لمدة 3 ثوانٍ ثم تتحول أبيض وأسود، ويختار اللاعبون درجة اللون 0..360°.",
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
        { "key": "iconic-paint", "name": "لون الهيكل الأيقوني", "brief": "لون طلاء ياباني أيقوني مشبّع (ممنوع الأبيض/الأسود/الرمادي)", "closestSliderMode": "colour-hue" }
      ],
      "capacity": 60
    }
  ]
}
```
