# Scope Knowledge Profile: american-cars

## Identity / Boundaries
American Cars as players in the region know them: «سيارات أمريكية». See SCOPE.md for
the boundary.

## Strong Content Territories
Strong: Muscle-car V8 sounds, pony-car silhouettes, truck grilles, Jeep's seven-slot grille.

## Weak / Boring Territories
Weak: Package codes, horsepower by model year, sales figures.

# American Cars Knowledge

## Safe Entity Sets

- Manufacturers: Ford, Chevrolet, Dodge, Jeep, Cadillac, GMC, Chrysler,
  Lincoln, Tesla.
- Muscle/pony cars: Mustang, Camaro, Challenger, Charger, Corvette.
- Trucks/SUVs: F-150, Silverado, Ram, Wrangler, Tahoe, Suburban, Escalade,
  Explorer, Grand Cherokee.
- Electric: Tesla Model S, Model 3, Model X, Model Y, Cybertruck.
- Performance badges: Shelby, SRT, Hellcat, Z06, Raptor.

## Stable Classifications

Model-to-manufacturer and brand-to-parent-group associations are deterministic
and safe. Logos and grille identity are the strongest visual anchors.

## Ambiguity and Sources

Ram became its own brand from Dodge in 2010 — state the era. Badge
engineering (Chevrolet/GMC, Tahoe/Yukon) makes near-twins; never ask to tell
twins apart by name alone.
Arabic terms must match established usage.


---

## Machine-Readable Family Catalog

الكتلة أدناه هي الصورة المهيكلة لعوائل سكوب **السيارات الأمريكية (`cars.american-cars`)**. أعمدتها الأربعة هي لوح عالم السيارات (§3.1): توقيع العالم «القطعة الدخيلة» (`odd-piece`) مع النواة المشتركة — اقرأ خصمك ومين أقرب والقنبلة. في القنبلة يُمنع السؤال المبهم «وش هالسيارة؟» ويجب تحديد المطلوب صراحةً؛ ولا توجد هنا عائلة «وش البلد المصنّع؟» لأن كل سيارات السكوب من بلد واحد. والسؤال في كل عائلة قنبلة هو `prompt` الـ variant حرفيًا.

```akwaan-families
{
  "version": 1,
  "scope": "cars.american-cars",
  "families": [
    {
      "familyKey": "odd-piece-exterior-swap",
      "name": "القطعة الدخيلة — خارجي",
      "description": "صورة حقيقية لسيارة أمريكية (فورد، شيفروليه، دودج، جيب، جي إم سي، كاديلاك، تسلا، رام) من الخارج، تم استبدال قطعة فريدة واحدة فيها بقطعة من سيارة أخرى (الشبك الأمامي، طقم الشمعات، الإسطبات الخلفية، الدفيوزر أو الجناح). سيارة المتبرّع بالقطعة من نفس السكوب، والقطعة بدون شعار الشركة (ODD_PIECE_ANSWER_LEAK).",
      "playerSolve": "افحص لغة تصميم السيارة الأمريكية من الخارج وحدّد القطعة الدخيلة.",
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
        { "key": "front-grille", "name": "الشبك الأمامي", "brief": "استبدال الشبك الأمامي بقطعة من سيارة منافسة — بدون شعار الشركة على الشبك" },
        { "key": "headlights-pair", "name": "طقم الشمعات الأمامية", "brief": "استبدال الشمعات الأمامية كزوج متطابق" },
        { "key": "taillights-pair", "name": "الإسطبات الخلفية", "brief": "استبدال الإسطبات الخلفية كزوج متطابق" },
        { "key": "wheel-rim", "name": "الجنط", "brief": "استبدال الجنوط بجنوط سيارة أخرى من نفس السكوب، وكل الجنوط الظاهرة مستبدلة" }
      ],
      "capacity": 80
    },
    {
      "familyKey": "odd-piece-interior-swap",
      "name": "القطعة الدخيلة — داخلي",
      "description": "صورة حقيقية لمقصورة سيارة أمريكية من الداخل، تم استبدال قطعة فريدة واحدة فيها بقطعة من مقصورة سيارة أخرى (الدركسون، الشاشة الوسطية، أو عصا القير). سيارة المتبرّع بالقطعة من نفس السكوب، والقطعة بدون شعار الشركة (ODD_PIECE_ANSWER_LEAK).",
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
      "description": "مقارنة زمنية بين أربع سيارات أمريكية أيقونية (موستنق، كورفيت، كامارو، تشالنجر، رانجلر، تاهو، تسلا): أيها صدر أولاً أو جاء بعد الآخر.",
      "playerSolve": "رتّب الأيقونات الأمريكية ذهنياً حسب حقبتها الزمنية.",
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
        { "key": "first-debut", "name": "أول ظهور", "brief": "أي أيقونة أمريكية ظهرت للسوق أولاً" },
        { "key": "era-order", "name": "ترتيب الحقبة", "brief": "مقارنة أجيال العضلات أو البيك أب الأمريكية" }
      ],
      "capacity": 100
    },
    {
      "familyKey": "engineering-odd-one",
      "name": "وش اللي ما يركب مع البقية؟",
      "description": "أربع سيارات أمريكية تشترك ثلاث منها في المجموعة المالكة (فورد / GM / ستيلانتس) أو نوع المحرك (V8 / كهربائي) أو الفئة، وتختلف واحدة فقط.",
      "playerSolve": "حدد الرابط الهندسي أو المجموعة المالكة المشتركة بين ثلاث سيارات واستبعد الرابعة.",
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
        { "key": "parent-group", "name": "المجموعة المالكة", "brief": "ثلاث سيارات تتبع نفس المجموعة الأمريكية وواحدة خارجها" },
        { "key": "powertrain", "name": "المحرك أو الدفع", "brief": "ثلاث تشترك في نوع المحرك أو الدفع وواحدة تختلف" }
      ],
      "capacity": 100
    },
    {
      "familyKey": "moniker-and-heritage",
      "name": "الألقاب والهوية التاريخية",
      "description": "ربط لقب أمريكي شهير أو إرث تاريخي بالسيارة الصحيحة (ديمون، ستينغراي، جي تي 500). اللقب أو الشارة لازم تكون لموديل واحد بس؛ لقب يحمله أكثر من موديل (هيلكات على تشالنجر وتشارجر، رابتر على F-150 ورينجر) ما يُسأل عنه إلا إذا الخيارات فيها واحد بس من أصحابه.",
      "playerSolve": "اربط اللقب أو الإرث الأمريكي بالموديل الذي اشتهر به.",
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
        { "key": "nickname", "name": "لقب شهير", "brief": "ربط كنية أو فئة أسطورية بالسيارة الأمريكية الصحيحة" }
      ],
      "capacity": 80
    },
    {
      "familyKey": "rival-showdown",
      "name": "صدام الغريمات",
      "description": "مقارنة مباشرة بين غريمات أمريكية في نفس الفئة (موستنق ضد كامارو ضد تشالنجر، F-150 ضد سيلفرادو ضد رام، تاهو ضد إكسبديشن).",
      "playerSolve": "قارن بين الغريمات الأمريكيات وحدّد السيارة التي تنفرد بالصفة المطلوبة.",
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
        { "key": "muscle-rivals", "name": "غريمات العضلات", "brief": "مقارنة بين موستنق وكامارو وتشالنجر وكورفيت" },
        { "key": "truck-rivals", "name": "غريمات البيك أب والدفع الرباعي", "brief": "مقارنة بين F-150 وسيلفرادو ورام ورانجلر" }
      ],
      "capacity": 100
    },
    {
      "familyKey": "bomb-car-brand",
      "name": "وش شركة السيارة؟",
      "description": "صورة واحدة لسيارة أمريكية أو تفصيلة واضحة (شبك، إسطب، مقصورة بدون شعار مقروء)، وصيغة السؤال صريحة دائماً: «وش شركة السيارة؟». الجواب اسم الشركة فقط (فورد، شيفروليه، دودج، جيب، جي إم سي، كاديلاك، تسلا، لينكولن). ممنوع يظهر في الصورة شعار الشركة أو اسمها أو اسم الموديل مقروءًا: الجواب يصير مطبوعًا داخل الصورة وترفضه المراجعة البصرية (نفس درس شعار النادي في دوري الأبطال).",
      "playerSolve": "ميّز لغة تصميم الشركة الأمريكية واكتب اسم الشركة فقط.",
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
        { "key": "performance-badge", "name": "قسم الأداء", "brief": "شعار قسم أو إصدار أداء بدون نص مكتوب فقط (مثل أفعى شيلبي ورأس الهيلكات) — شعار مكتوب فيه SRT أو Z71 ما يصلح", "prompt": "وش اسم القسم الرياضي؟" }
      ],
      "capacity": 60
    },
    {
      "familyKey": "bomb-iconic-model",
      "name": "وش موديل السيارة؟",
      "description": "تُستخدم بجرعة محدودة وفقط للموديلات الأمريكية الأيقونية ذات الاسم الواحد الواضح (موستنق، كامارو، كورفيت، تشالنجر، تشارجر، رانجلر، تاهو، يوكن، إسكاليد...) وبصيغة صريحة «وش موديل السيارة؟». شارة الموديل أو اسمه المكتوب على السيارة مقصوصة أو غير مقروءة.",
      "playerSolve": "تعرّف على الموديل الأمريكي الأيقوني ذي الاسم الواحد الواضح.",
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
        { "key": "single-word-icon", "name": "موديل أيقوني واضح", "brief": "صورة موديل أمريكي باسم واحد — السؤال: وش موديل السيارة؟", "prompt": "وش موديل السيارة؟" }
      ],
      "capacity": 50
    },
    {
      "familyKey": "numeric-car-estimate",
      "name": "الأقرب رقمياً",
      "description": "تقدير رقم أيقوني ثابت في تاريخ السيارات الأمريكية (سنة إطلاق أول موستنق أو كورفيت أو رانجلر، أو رقم أداء أيقوني موثّق).",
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
        { "key": "debut-year", "name": "سنة الإطلاق", "brief": "سنة إطلاق أيقونة أمريكية معروفة", "closestSliderMode": "numeric-range" },
        { "key": "iconic-performance", "name": "رقم أداء أيقوني", "brief": "رقم ثابت وموثّق لسيارة أمريكية أيقونية", "closestSliderMode": "numeric-range", "status": "paused", "pausedReason": "أرقام القوة والأداء من الـ Weak territories في هذا السكوب (horsepower by model year)." }
      ],
      "capacity": 80
    },
    {
      "familyKey": "order-position",
      "name": "بين مرجعين",
      "description": "موضع سيارة أمريكية أو حدث في تاريخها بين مرساتين معروفتين بدون أرقام في السؤال.",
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
        { "key": "timeline-anchors", "name": "خط زمني بين سيارتين", "brief": "موضع إطلاق موديل أمريكي بين مرساتين زمنيتين — حدث غير سنة إطلاق الموديل الأول (جيل جديد، فوز سباق، استحواذ، رقم قياسي)، حتى لا يكرر «سنة الإطلاق» في الأقرب عدديًا", "closestSliderMode": "between-anchors" }
      ],
      "capacity": 80
    },
    {
      "familyKey": "character-colour-recall",
      "name": "تذكّر اللون",
      "description": "تُعرض صورة حقيقية لسيارة أمريكية بلون طلاء مشبّع (أصفر كامارو، أزرق فورد Grabber Blue، أحمر كورفيت، برتقالي دودج HEMI Orange) لمدة 3 ثوانٍ ثم تتحول أبيض وأسود، ويختار اللاعبون درجة اللون 0..360°.",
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
        { "key": "iconic-paint", "name": "لون الهيكل الأيقوني", "brief": "لون طلاء أمريكي مشبّع (ممنوع الأبيض/الأسود/الرمادي)", "closestSliderMode": "colour-hue" }
      ],
      "capacity": 60
    }
  ]
}
```
