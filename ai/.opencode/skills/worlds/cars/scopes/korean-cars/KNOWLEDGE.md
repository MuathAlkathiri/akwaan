# Scope Knowledge Profile: korean-cars

## Identity / Boundaries
Korean Cars as players in the region know them: «سيارات كورية». See SCOPE.md for
the boundary.

## Strong Content Territories
Strong: Kia's tiger-nose grille, Genesis's crest grille, Ioniq's pixel lights, models every family has owned.

## Weak / Boring Territories
Weak: Warranty terms, sales rankings, trim levels.

# Korean Cars Knowledge

## Safe Entity Sets

- Manufacturers: Hyundai, Kia, Genesis (Hyundai's luxury brand since 2015).
- Hyundai: Accent, Elantra, Sonata, Azera, Tucson, Santa Fe, Palisade,
  Ioniq 5, Ioniq 6.
- Kia: Picanto, Rio, Cerato, Optima/K5, Sportage, Sorento, Telluride,
  Stinger, EV6.
- Genesis: G70, G80, G90, GV80.

## Stable Classifications

Model-to-manufacturer and brand-to-parent-group associations are deterministic
and safe. Logos and grille identity are the strongest visual anchors.

## Ambiguity and Sources

Genesis was a Hyundai model before it became a brand — state which.
Market names differ (K5/Optima, Cerato/Forte); use the Gulf name.
Arabic terms must match established usage.


---

## Machine-Readable Family Catalog

الكتلة أدناه هي الصورة المهيكلة لعوائل سكوب **السيارات الكورية (`cars.korean-cars`)**. أعمدتها الأربعة هي لوح عالم السيارات (§3.1): توقيع العالم «القطعة الدخيلة» (`odd-piece`) مع النواة المشتركة — اقرأ خصمك ومين أقرب والقنبلة. في القنبلة يُمنع السؤال المبهم «وش هالسيارة؟» ويجب تحديد المطلوب صراحةً؛ ولا توجد هنا عائلة «وش البلد المصنّع؟» لأن كل سيارات السكوب من بلد واحد. والسؤال في كل عائلة قنبلة هو `prompt` الـ variant حرفيًا.

```akwaan-families
{
  "version": 1,
  "scope": "cars.korean-cars",
  "families": [
    {
      "familyKey": "odd-piece-exterior-swap",
      "name": "القطعة الدخيلة — خارجي",
      "description": "صورة حقيقية لسيارة كورية (هيونداي، كيا، جينيسيس) من الخارج، تم استبدال قطعة فريدة واحدة فيها بقطعة من سيارة أخرى (الشبك الأمامي، طقم الشمعات، الإسطبات الخلفية، الدفيوزر أو الجناح). سيارة المتبرّع بالقطعة من نفس السكوب، والقطعة بدون شعار الشركة (ODD_PIECE_ANSWER_LEAK).",
      "playerSolve": "افحص لغة التصميم الكورية وحدّد القطعة الخارجية الدخيلة.",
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
        { "key": "front-grille", "name": "الشبك الأمامي", "brief": "استبدال شبك كيا/هيونداي/جينيسيس بقطعة من سيارة أخرى — بدون شعار الشركة على الشبك" },
        { "key": "headlights-pair", "name": "طقم الشمعات الأمامية", "brief": "استبدال الشمعات الأمامية كزوج متطابق" },
        { "key": "taillights-pair", "name": "الإسطبات الخلفية", "brief": "استبدال الإسطبات الخلفية كزوج متطابق" },
        { "key": "wheel-rim", "name": "الجنط", "brief": "استبدال الجنوط بجنوط سيارة أخرى من نفس السكوب، وكل الجنوط الظاهرة مستبدلة" }
      ],
      "capacity": 60
    },
    {
      "familyKey": "odd-piece-interior-swap",
      "name": "القطعة الدخيلة — داخلي",
      "description": "صورة حقيقية لمقصورة سيارة كورية من الداخل، تم استبدال قطعة فريدة واحدة فيها بقطعة من مقصورة سيارة أخرى (الدركسون، الشاشة الوسطية، أو عصا القير). سيارة المتبرّع بالقطعة من نفس السكوب، والقطعة بدون شعار الشركة (ODD_PIECE_ANSWER_LEAK).",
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
        { "key": "infotainment-screen", "name": "الشاشة الوسطية", "brief": "استبدال الشاشة الوسطية بنظام من سيارة أخرى", "status": "paused", "pausedReason": "تبديل الشاشة ما يبان في الصورة: دفعتين على الستيجنق (كورفيت وتاهو) طلع التعديل محتوى شاشة فقط. الداخلي يقتصر على الدركسون." }
      ],
      "capacity": 50
    },
    {
      "familyKey": "automotive-timeline",
      "name": "الأقدم أم الأحدث",
      "description": "مقارنة زمنية بين موديلات أو محطات كورية شهيرة (سوناتا، إلنترا، أوبتيما/K5، ستينجر، استقلال جينيسيس، أيونيك 5): أيها صدر أولاً أو جاء بعد الآخر.",
      "playerSolve": "رتّب الموديلات والمحطات الكورية ذهنياً حسب تاريخها.",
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
        { "key": "first-debut", "name": "أول ظهور", "brief": "أي موديل أو علامة كورية ظهرت أولاً" }
      ],
      "capacity": 80
    },
    {
      "familyKey": "engineering-odd-one",
      "name": "وش اللي ما يركب مع البقية؟",
      "description": "أربع سيارات كورية تشترك ثلاث منها في العلامة (هيونداي / كيا / جينيسيس) أو نوع الدفع/المنصة (كهربائية E-GMP / دفع خلفي)، وتختلف واحدة فقط.",
      "playerSolve": "حدد القاسم المشترك بين ثلاث سيارات كورية واستبعد الرابعة.",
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
        { "key": "brand-platform", "name": "العلامة أو المنصة", "brief": "ثلاث سيارات من نفس العلامة أو المنصة الكهربائية وواحدة تختلف" }
      ],
      "capacity": 80
    },
    {
      "familyKey": "moniker-and-heritage",
      "name": "الهوية وأقسام الأداء الكورية",
      "description": "ربط هوية أو قسم أداء كوري شهير بالعلامة الصحيحة (مثل قسم N في هيونداي، شبك Tiger Nose في كيا، خطوط جينيسيس المزدوجة، ستينجر). اللقب أو الشارة لازم تكون لموديل واحد بس؛ لقب يحمله أكثر من موديل ما يُسأل عنه إلا إذا الخيارات فيها واحد بس من أصحابه.",
      "playerSolve": "اربط البصمة التصميمية أو قسم الأداء بالعلامة الكورية الصحيحة.",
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
        { "key": "korean-heritage", "name": "هوية كورية", "brief": "بصمة تصميم أو قسم أداء مرتبط بهيونداي أو كيا أو جينيسيس" }
      ],
      "capacity": 70
    },
    {
      "familyKey": "rival-showdown",
      "name": "صدام الغريمات",
      "description": "مقارنة مباشرة بين شقيقات كورية متقاربة (سوناتا ضد K5، سانتافي ضد سورينتو، باليسيد ضد تيلورايد، إلنترا N ضد EV6 GT).",
      "playerSolve": "قارن بين الشقيقات الكوريات وحدّد السيارة التي تنفرد بالصفة المطلوبة.",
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
        { "key": "sibling-rivals", "name": "صدام الشقيقات", "brief": "مقارنة بين طرازات هيونداي وكيا وجينيسيس المتقابلة" }
      ],
      "capacity": 80
    },
    {
      "familyKey": "bomb-car-brand",
      "name": "وش شركة السيارة؟",
      "description": "صورة واحدة لسيارة كورية أو تفصيلة واضحة (شبك، إسطب، مقصورة بدون شعار مقروء)، وصيغة السؤال صريحة دائماً: «وش شركة السيارة؟». الجواب اسم الشركة فقط (هيونداي، كيا، جينيسيس). ممنوع يظهر في الصورة شعار الشركة أو اسمها أو اسم الموديل مقروءًا: الجواب يصير مطبوعًا داخل الصورة وترفضه المراجعة البصرية (نفس درس شعار النادي في دوري الأبطال).",
      "playerSolve": "ميّز تصميم الشركة الكورية واكتب اسم الشركة فقط.",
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
        { "key": "detail-crop", "name": "بصمة الشبك أو الإضاءة", "brief": "لقطة مقصوصة لإسطب أو شمعة أو خط تصميم مميز، والشعار خارج اللقطة", "prompt": "وش شركة السيارة؟" }
      ],
      "capacity": 20
    },
    {
      "familyKey": "bomb-badge-division",
      "name": "الشعار أو قسم الأداء",
      "description": "صورة لشعار شركة سيارات بدون أي نص مكتوب، والسؤال من الـ prompt حرفيًا. الشعار اللي مكتوب فيه اسم الشركة أو القسم ما يصلح، لأن الجواب يصير مطبوعًا في الصورة.",
      "playerSolve": "تعرّف على الشعار أو القسم الرياضي واكتب الاسم المختصر.",
      "modality": "image",
      "evidenceType": "image",
      "scalability": "MEDIUM",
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
        { "key": "performance-badge", "name": "الشعار أو القسم", "brief": "شعار هيونداي/كيا/جينيسيس أو قسم N", "prompt": "وش اسم القسم الرياضي؟", "status": "paused", "pausedReason": "شعارات الأقسام الرياضية في هذا السكوب مكتوب فيها اسم القسم نفسه (مثل AMG وM وRS وNISMO وSTI وType R وN)، فالجواب مطبوع داخل الصورة." }
      ],
      "capacity": 40
    },
    {
      "familyKey": "bomb-iconic-model",
      "name": "وش موديل السيارة؟",
      "description": "تُستخدم بجرعة محدودة وفقط للموديلات الكورية الشهيرة ذات الاسم الواحد الواضح (سوناتا، إلنترا، أزيرا، توسان، سبورتاج، ستينجر، تيلورايد...) وبصيغة صريحة «وش موديل السيارة؟». شارة الموديل أو اسمه المكتوب على السيارة مقصوصة أو غير مقروءة.",
      "playerSolve": "تعرّف على الموديل الكوري الواضح واكتبه بسرعة.",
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
        { "key": "single-word-icon", "name": "موديل شهير", "brief": "صورة موديل كوري باسم واحد — السؤال: وش موديل السيارة؟", "prompt": "وش موديل السيارة؟" }
      ],
      "capacity": 45
    },
    {
      "familyKey": "numeric-car-estimate",
      "name": "الأقرب رقمياً",
      "description": "تقدير رقم ثابت وموثّق في تاريخ السيارات الكورية (سنة تأسيس هيونداي أو كيا، سنة إطلاق جينيسيس كعلامة مستقلة، أو سنة أول جيل سوناتا).",
      "playerSolve": "قدّر السنة أو الرقم التاريخي الأقرب.",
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
      "status": "paused",
      "variants": [
        { "key": "debut-year", "name": "سنة التأسيس أو الإطلاق", "brief": "سنة محطة تاريخية كورية معروفة", "closestSliderMode": "numeric-range" }
      ],
      "capacity": 60,
      "pausedReason": "سنوات تأسيس الشركات والأرقام في هذا السكوب ما يعرفها اللاعب؛ مين أقرب هنا لون وبين مرساتين."
    },
    {
      "familyKey": "order-position",
      "name": "بين مرجعين",
      "description": "موضع موديل أو محطة في تاريخ السيارات الكورية بين مرساتين معروفتين بدون أرقام في السؤال.",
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
        { "key": "timeline-anchors", "name": "خط زمني", "brief": "موضع إطلاق موديل كوري بين مرساتين زمنيتين — حدث غير سنة إطلاق الموديل الأول (جيل جديد، فوز سباق، استحواذ، رقم قياسي)، حتى لا يكرر «سنة الإطلاق» في الأقرب عدديًا", "closestSliderMode": "between-anchors" }
      ],
      "capacity": 60
    },
    {
      "familyKey": "character-colour-recall",
      "name": "تذكّر اللون",
      "description": "تُعرض صورة حقيقية لسيارة كورية بلون طلاء مشبّع (مثل أزرق هيونداي Performance Blue الشهير لفئة N، أو أحمر كيا ستينجر، أو أخضر جينيسيس) لمدة 3 ثوانٍ ثم تتحول أبيض وأسود، ويختار اللاعبون درجة اللون 0..360°.",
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
        { "key": "iconic-paint", "name": "لون الهيكل المميز", "brief": "لون طلاء كوري مشبّع (ممنوع الأبيض/الأسود/الرمادي)", "closestSliderMode": "colour-hue" }
      ],
      "capacity": 50
    }
  ]
}
```
