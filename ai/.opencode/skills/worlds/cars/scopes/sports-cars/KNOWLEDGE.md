# Scope Knowledge Profile: sports-cars

## Identity / Boundaries
Defines exactly what belongs in sports-cars and what crosses into other scopes.

## Experience-Native Knowledge
What fans of sports-cars know from playing/watching, not from reading wikis.

## Strong Content Territories
Strong: Engine sounds, distinct taillight signatures, iconic sports-car and hypercar silhouettes, door styles.

## Weak / Boring Territories
Weak: Exact 0-60 fractions of a second, generic trim levels.

## Evidence Opportunities
Where to find the best IMAGE / AUDIO / TEXT for sports-cars.

## Terminology / Aliases
Canonical names and acceptable variants for sports-cars.

## Ambiguity Traps
Common pitfalls (e.g., remakes, reboots, localized names) specific to sports-cars.

## Scope-Specific Taste
Questions must feel like a satisfying sports-cars moment.

# Sports Cars Knowledge

## Identity and Vocabulary

Durable sets include sports-car, supercar and hypercar makers, iconic models,
engines, and design identity. Arabic display name: «سيارات رياضية».

## Safe Entity Sets

- Manufacturers: Ferrari, Lamborghini, McLaren, Bugatti, Pagani, Koenigsegg,
  Aston Martin, Lotus.
- Sports flagships of mainstream makers (as sports cars only): Porsche 911,
  Nissan GT-R, Chevrolet Corvette, Ford GT, Honda NSX, Toyota Supra.
- Iconic models: Ferrari F40, LaFerrari, 488, F8, SF90; Lamborghini Aventador,
  Huracán, Countach, Miura; McLaren P1, F1, 720S; Bugatti Veyron, Chiron;
  Pagani Zonda, Huayra; Koenigsegg Agera, Jesko, CCX.
- Famous tech: gullwing/scissor doors, active aero, hybrid hypercar systems.
- Production: limited-run figures where reliably established.

## Stable Classifications

Model-to-manufacturer, model-to-engine, and model-to-era associations are
deterministic and safe.

## Ambiguity and Sources

Top-speed claims, unofficial performance figures, and volatile prices are high
risk — avoid unless historically fixed and precisely contextualized. Define
exact variant for power/displacement. Arabic terms must match established usage.


---

## Machine-Readable Family Catalog

الكتلة أدناه هي الصورة المهيكلة لعوائل سكوب **السيارات الرياضية (`cars.sports-cars`)**. أعمدتها الأربعة هي لوح عالم السيارات (§3.1): توقيع العالم «القطعة الدخيلة» (`odd-piece`) مع النواة المشتركة — اقرأ خصمك ومين أقرب والقنبلة. في القنبلة يُمنع السؤال المبهم «وش هالسيارة؟» ويجب تحديد المطلوب صراحةً (الشركة / البلد المصنّع / الموديل)، والسؤال في كل عائلة قنبلة هو `prompt` الـ variant حرفيًا.

```akwaan-families
{
  "version": 1,
  "scope": "cars.sports-cars",
  "families": [
    {
      "familyKey": "odd-piece-exterior-swap",
      "name": "القطعة الدخيلة — خارجي",
      "description": "صورة حقيقية لسيارة رياضية أو سوبركار أو هايبركار (فيراري، لامبورغيني، بورش، ماكلارين، بوقاتي، أستون مارتن، باغاني، كوينيجسيج) من الخارج، تم استبدال قطعة فريدة واحدة فيها بقطعة من سيارة أخرى. سيارة المتبرّع بالقطعة من نفس السكوب، والقطعة بدون شعار الشركة (ODD_PIECE_ANSWER_LEAK).",
      "playerSolve": "افحص الخطوط التصميمية للسيارة الرياضية وحدّد القطعة الخارجية الدخيلة.",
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
        { "key": "front-grille", "name": "الشبك أو الصدام الأمامي", "brief": "استبدال فتحة التهوية أو الشبك الأمامي بقطعة من سيارة رياضية أخرى — بدون شعار الشركة على الشبك" },
        { "key": "taillights-pair", "name": "الإسطبات الخلفية", "brief": "استبدال الإسطبات الخلفية الأيقونية كزوج" },
        { "key": "rear-diffuser", "name": "الدفيوزر أو العادم", "brief": "استبدال العادم الوسطي أو الدفيوزر الخلفي" },
        { "key": "wheel-rim", "name": "الجنط", "brief": "استبدال الجنوط بجنوط سيارة أخرى من نفس السكوب، وكل الجنوط الظاهرة مستبدلة" },
        { "key": "exhaust-tips", "name": "مخارج العادم", "brief": "استبدال مخارج العادم بتصميم سيارة أخرى من نفس السكوب" },
        { "key": "side-mirror", "name": "المراية الجانبية", "brief": "استبدال المراية الجانبية بمراية سيارة أخرى من نفس السكوب" }
      ],
      "capacity": 80
    },
    {
      "familyKey": "odd-piece-interior-swap",
      "name": "القطعة الدخيلة — داخلي",
      "description": "صورة حقيقية لمقصورة سيارة رياضية أو سوبركار من الداخل، تم استبدال قطعة فريدة واحدة فيها بقطعة من مقصورة سيارة أخرى (الدركسون، الشاشة الوسطية، أو الكونسول). سيارة المتبرّع بالقطعة من نفس السكوب، والقطعة بدون شعار الشركة (ODD_PIECE_ANSWER_LEAK).",
      "playerSolve": "قارن تصميم المقصورة الرياضية وحدّد القطعة الدخيلة.",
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
        { "key": "steering-wheel", "name": "الدركسون", "brief": "استبدال عجلة القيادة، وشعار وسط الدركسون مغطى أو خارج اللقطة" },
        { "key": "center-console", "name": "الكونسول الوسطي", "brief": "استبدال وحدة التحكم الوسطية أو أزرار القير" }
      ],
      "capacity": 60
    },
    {
      "familyKey": "automotive-timeline",
      "name": "الأقدم أم الأحدث",
      "description": "مقارنة زمنية بين أربع سيارات رياضية أو سوبركارز أيقونية (F40، ميورا، ماكلارين F1، فايرون، لافيراري، أفنتادور، 911 GT3): أيها صدر أولاً أو جاء بعد الآخر.",
      "playerSolve": "رتّب أساطير السيارات الرياضية ذهنياً حسب حقبتها الزمنية.",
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
        { "key": "first-debut", "name": "أول ظهور", "brief": "أي سيارة رياضية أيقونية ظهرت أولاً" },
        { "key": "hypercar-trinity", "name": "حقب الهايبركار", "brief": "التمييز الزمني بين أجيال السوبركارز والهايبركارز" }
      ],
      "capacity": 100
    },
    {
      "familyKey": "engineering-odd-one",
      "name": "وش اللي ما يركب مع البقية؟",
      "description": "أربع سيارات رياضية تشترك ثلاث منها في بلد المنشأ أو نوع المحرك (V12 تنفس طبيعي، W16، هايبرد) أو أسلوب فتح الأبواب، وتختلف واحدة فقط.",
      "playerSolve": "حدد القاسم الهندسي أو الجغرافي المشترك بين ثلاث سيارات رياضية واستبعد الرابعة.",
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
        { "key": "country-origin", "name": "بلد المنشأ", "brief": "ثلاث سيارات رياضية من نفس البلد وواحدة من بلد آخر" },
        { "key": "engine-doors", "name": "المحرك أو الأبواب", "brief": "ثلاث تشترك في نوع المحرك أو أسلوب الأبواب وواحدة تختلف" }
      ],
      "capacity": 100
    },
    {
      "familyKey": "moniker-and-heritage",
      "name": "الألقاب والهوية التاريخية",
      "description": "ربط إنجاز تاريخي موثّق أو أصل تسمية شهيرة بالسيارة الرياضية الصحيحة (تسميات ثيران لامبورغيني، أول سيارة كسرت 400 كم/س، المقعد الوسطي في ماكلارين F1). اللقب أو الشارة لازم تكون لموديل واحد بس؛ لقب يحمله أكثر من موديل (GT3 وSV وCompetizione على أكثر من موديل) ما يُسأل عنه إلا إذا الخيارات فيها واحد بس من أصحابه.",
      "playerSolve": "اربط الحقيقة التاريخية أو أصل التسمية بالسيارة الصحيحة.",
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
        { "key": "naming-heritage", "name": "أصل التسمية والإرث", "brief": "حقيقة راسخة وموثّقة عن سيارة رياضية أسطورية" }
      ],
      "capacity": 80
    },
    {
      "familyKey": "rival-showdown",
      "name": "صدام الغريمات",
      "description": "مقارنة مباشرة بين غريمات السيارات الرياضية والهايبركارز (فيراري ضد لامبورغيني ضد ماكلارين، بوقاتي ضد كوينيجسيج).",
      "playerSolve": "قارن بين الغريمات وحدّد السيارة التي تنفرد بالصفة المطلوبة.",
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
        { "key": "italian-rivals", "name": "غريمات إيطاليا", "brief": "مقارنة بين فيراري ولامبورغيني وباغاني" },
        { "key": "hypercar-clash", "name": "صدام الهايبركارز", "brief": "مقارنة بين بوقاتي وكوينيجسيج وماكلارين" }
      ],
      "capacity": 100
    },
    {
      "familyKey": "bomb-car-brand",
      "name": "وش شركة السيارة؟",
      "description": "صورة واحدة لسيارة رياضية أو تفصيلة واضحة (شبك، إسطب، عادم، مقصورة بدون شعار مقروء)، وصيغة السؤال صريحة دائماً: «وش شركة السيارة؟». الجواب اسم الشركة فقط (فيراري، لامبورغيني، ماكلارين، بوقاتي، باغاني، كوينيجسيج، أستون مارتن، بورش). ممنوع يظهر في الصورة شعار الشركة أو اسمها أو اسم الموديل مقروءًا: الجواب يصير مطبوعًا داخل الصورة وترفضه المراجعة البصرية (نفس درس شعار النادي في دوري الأبطال).",
      "playerSolve": "ميّز لغة تصميم السيارة الرياضية واكتب اسم الشركة فقط.",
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
        { "key": "detail-crop", "name": "بصمة الإسطب أو العادم", "brief": "لقطة مقصوصة لإسطب أو شمعة أو خط تصميم مميز، والشعار خارج اللقطة", "prompt": "وش شركة السيارة؟" },
        { "key": "cockpit", "name": "من داخل المقصورة", "brief": "مقصورة بدون شعار — السؤال: وش شركة السيارة؟", "prompt": "وش شركة السيارة؟", "status": "paused", "pausedReason": "صور المقصورة المجلوبة يظهر فيها غالبًا شعار الدركسون في المنتصف؛ تُفتح بعد مراجعة أول دفعة أو برفع صورة يدويًا." }
      ],
      "capacity": 120
    },
    {
      "familyKey": "bomb-badge-division",
      "name": "هالشعار لأي شركة؟",
      "description": "صورة لشعار شركة سيارات بدون أي نص مكتوب، والسؤال من الـ prompt حرفيًا. الشعار اللي مكتوب فيه اسم الشركة أو القسم ما يصلح، لأن الجواب يصير مطبوعًا في الصورة.",
      "playerSolve": "ميّز شعار الشركة الرياضية واكتب اسمها بسرعة.",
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
        { "key": "marque-emblem", "name": "شعار الشركة", "brief": "شعار شركة رياضية بدون نص — السؤال: هالشعار لأي شركة؟", "prompt": "هالشعار لأي شركة؟" }
      ],
      "capacity": 45
    },
    {
      "familyKey": "bomb-country-of-origin",
      "name": "وش البلد المصنّع؟",
      "description": "صورة سيارة رياضية أو شعارها، والسؤال عن بلد منشأ الشركة نفسها لا بلد مالكها الحالي (لامبورغيني إيطالية وإن كانت تحت فولكس واجن، لوتس بريطانية وإن كانت تحت جيلي، بوقاتي فرنسية). الجواب اسم الدولة فقط.",
      "playerSolve": "اربط السيارة الرياضية ببلدها الأصلي واكتب اسم الدولة.",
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
        { "key": "car-country", "name": "بلد السيارة الرياضية", "brief": "صورة سيارة رياضية — السؤال عن بلد منشأ الشركة", "prompt": "من أي بلد هذي الشركة؟" }
      ],
      "capacity": 25
    },
    {
      "familyKey": "bomb-iconic-model",
      "name": "وش موديل السيارة؟",
      "description": "تُستخدم بجرعة محدودة وفقط لموديلات السيارات الرياضية ذات الاسم الواحد الواضح (شيرون، فايرون، أفنتادور، هوراكان، أوروس، زوندا، جيسكو...) وبصيغة صريحة «وش موديل السيارة؟» وممنوع الأكواد الرقمية المربكة. شارة الموديل أو اسمه المكتوب على السيارة مقصوصة أو غير مقروءة.",
      "playerSolve": "تعرّف على موديل السيارة الرياضية الأيقوني ذي الاسم الواحد الواضح.",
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
        { "key": "single-word-icon", "name": "موديل أيقوني واضح", "brief": "صورة سيارة رياضية باسم واحد — السؤال: وش موديل السيارة؟", "prompt": "وش موديل السيارة؟" }
      ],
      "capacity": 40
    },
    {
      "familyKey": "numeric-car-estimate",
      "name": "الأقرب رقمياً",
      "description": "تقدير رقم تاريخي ثابت وموثّق في عالم السيارات الرياضية (سنة إطلاق F40 أو فايرون، عدد الوحدات المحدودة الموثّق تاريخياً، أو سرعة رسمية مسجّلة وموثّقة).",
      "playerSolve": "قدّر الرقم التاريخي أو الأدائي الأقرب.",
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
        { "key": "debut-year", "name": "سنة الإطلاق", "brief": "سنة إطلاق سيارة رياضية أيقونية", "closestSliderMode": "numeric-range" },
        { "key": "production-count", "name": "عدد الإنتاج المحدود", "brief": "عدد نسخ إصدار محدود موثّق تاريخياً", "closestSliderMode": "numeric-range" }
      ],
      "capacity": 80
    },
    {
      "familyKey": "order-position",
      "name": "بين مرجعين",
      "description": "موضع سيارة رياضية أو رقم قياسي تاريخي بين مرساتين معروفتين بدون أرقام في السؤال.",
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
        { "key": "timeline-anchors", "name": "خط زمني بين سيارات رياضية", "brief": "موضع إطلاق سيارة رياضية بين مرساتين زمنيتين — حدث غير سنة إطلاق الموديل الأول (جيل جديد، فوز سباق، استحواذ، رقم قياسي)، حتى لا يكرر «سنة الإطلاق» في الأقرب عدديًا", "closestSliderMode": "between-anchors" }
      ],
      "capacity": 80
    },
    {
      "familyKey": "character-colour-recall",
      "name": "تذكّر اللون",
      "description": "تُعرض صورة حقيقية لسيارة رياضية بلونها الأيقوني المشبّع (أحمر فيراري Rosso Corsa، أصفر/أخضر لامبورغيني، برتقالي ماكلارين Papaya، أخضر أستون مارتن، أزرق بوقاتي) لمدة 3 ثوانٍ ثم تتحول أبيض وأسود، ويختار اللاعبون درجة اللون 0..360°.",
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
        { "key": "iconic-paint", "name": "لون الهيكل الأيقوني", "brief": "لون طلاء رياضي أيقوني مشبّع (ممنوع الأبيض/الأسود/الرمادي)", "closestSliderMode": "colour-hue" }
      ],
      "capacity": 80
    }
  ]
}
```
