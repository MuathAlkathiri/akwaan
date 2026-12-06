# Scope Knowledge Profile: cars-mix

## Identity / Boundaries
Defines exactly what belongs in cars-mix and what crosses into other scopes.

## Experience-Native Knowledge
What fans of cars-mix know from playing/watching, not from reading wikis.

## Strong Content Territories
Strong: Distinct engine sounds, specific visual design language (grilles, lights).

## Weak / Boring Territories
Weak: Exact horsepower numbers and trim level minutiae.

## Evidence Opportunities
Where to find the best IMAGE / AUDIO / TEXT for cars-mix.

## Terminology / Aliases
Canonical names and acceptable variants for cars-mix.

## Ambiguity Traps
Common pitfalls (e.g., remakes, reboots, localized names) specific to cars-mix.

## Scope-Specific Taste
Questions must feel like a satisfying cars-mix moment.

### Legacy Taxonomy Data:
# Scope: Cars Mix

- `scopeId`: `cars.cars-mix`
- `worldId`: `cars`
- Boundary: Broad automotive coverage beyond the three dedicated categories —
  American muscle, classic cars, British cars, off-road vehicles, pickup
  trucks, electric cars, famous global models, automotive icons, mainstream
  recognizable cars.
- Included: Ford, Chevrolet, Dodge, Tesla, Land Rover, Jeep, Aston Martin,
  Bentley, Rolls-Royce, and other recognizable brands; iconic models (Mustang,
  Camaro, Charger, Model S, Defender, Wrangler, DB5, Continental GT, Phantom).
- Excluded: duplicating material better suited to Japanese/German/Supercar
  scopes; dumping-ground trivia; obscure marque minutiae.
- `excludedChallengeTypeIds`: []
- Pattern exclusions: none.
- Safety: maintain intentional diversity across automotive cultures; define
  exact model/variant for specs.

# Cars Mix Knowledge

## Identity and Vocabulary

Durable sets include recognizable global models and automotive icons across
cultures.

## Safe Entity Sets

- American: Ford Mustang, Mustang GT, Chevrolet Camaro, Corvette, Dodge
  Challenger/Charger, Hellcat.
- British: Aston Martin DB5, DB11, Bentley Continental GT, Rolls-Royce Phantom,
  Mini Cooper, Range Rover.
- Off-road/pickup: Jeep Wrangler, Land Rover Defender, Ford F-150, Toyota Hilux
  (as icon), RAM.
- Electric: Tesla Model S, Model 3, Roadster, Rivian.
- Icons: VW Beetle (already German — avoid overlap), Mini, Land Rover Series.

## Stable Classifications

Model-to-manufacturer and model-to-country-of-origin associations are
deterministic and safe.

## Ambiguity and Sources

Cross-scope overlap and exact-variant specs are high risk. Prefer stable
identity facts. Arabic terms must match established usage.


---

## Machine-Readable Family Catalog

الكتلة أدناه هي الصورة المهيكلة لعوائل سكوب **ميكس سيارات (`cars.cars-mix`)**. أعمدتها الأربعة هي لوح عالم السيارات (§3.1): توقيع العالم «القطعة الدخيلة» (`odd-piece`) مع النواة المشتركة — اقرأ خصمك ومين أقرب والقنبلة. في القنبلة يُمنع السؤال المبهم «وش هالسيارة؟» ويجب تحديد المطلوب صراحةً (الشركة / البلد المصنّع / القسم الرياضي / الموديل).

```akwaan-families
{
  "version": 1,
  "scope": "cars.cars-mix",
  "families": [
    {
      "familyKey": "odd-piece-exterior-swap",
      "name": "القطعة الدخيلة — خارجي",
      "description": "صورة حقيقية لسيارة أمريكية أو بريطانية أو كهربائية أو أيقونية عالمية من الخارج، تم استبدال قطعة فريدة واحدة فيها بقطعة من سيارة أخرى (الشبك الأمامي، طقم الشمعات، الإسطبات الخلفية، الدفيوزر أو الجناح).",
      "playerSolve": "افحص لغة تصميم السيارة من الخارج وحدّد القطعة التي لا تنتمي لهوية السيارة.",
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
        { "key": "front-grille", "name": "الشبك الأمامي", "brief": "استبدال الشبك الأمامي بقطعة من سيارة منافسة" },
        { "key": "headlights-pair", "name": "طقم الشمعات الأمامية", "brief": "استبدال الشمعات الأمامية كزوج متطابق" },
        { "key": "taillights-pair", "name": "الإسطبات الخلفية", "brief": "استبدال الإسطبات الخلفية كزوج متطابق" },
        { "key": "rear-diffuser", "name": "الدفيوزر أو العادم", "brief": "استبدال الجزء السفلي الخلفي أو العادم" }
      ],
      "capacity": 80
    },
    {
      "familyKey": "odd-piece-interior-swap",
      "name": "القطعة الدخيلة — داخلي",
      "description": "صورة حقيقية لمقصورة سيارة من الداخل، تم استبدال قطعة فريدة واحدة فيها بقطعة من مقصورة سيارة أخرى (الدركسون، الشاشة الوسطية، عصا القير، أو لوحة العدادات).",
      "playerSolve": "قارن خامات وتصميم المقصورة وحدّد القطعة الدخيلة داخل الكابينة.",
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
        { "key": "steering-wheel", "name": "الدركسون", "brief": "استبدال عجلة القيادة بدون شعار فاضح" },
        { "key": "infotainment-screen", "name": "الشاشة الوسطية", "brief": "استبدال الشاشة الوسطية بنظام من سيارة أخرى" },
        { "key": "gear-selector", "name": "عصا القير", "brief": "استبدال ناقل الحركة الوسطي" }
      ],
      "capacity": 60
    },
    {
      "familyKey": "automotive-timeline",
      "name": "الأقدم أم الأحدث",
      "description": "مقارنة زمنية بين أربع سيارات أو أيقونات عالمية (أمريكية/بريطانية/كهربائية/دفع رباعي): أيها صدر أولاً أو جاء بعد الآخر.",
      "playerSolve": "رتّب الأيقونات ذهنياً حسب حقبتها الزمنية واختر الأقدم أو الأحدث.",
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
        { "key": "first-debut", "name": "أول ظهور", "brief": "أي أيقونة صدرت للسوق قبل البقية" },
        { "key": "era-order", "name": "ترتيب الحقبة", "brief": "التمييز بين سيارات ظهرت في عقود متقاربة" }
      ],
      "capacity": 120
    },
    {
      "familyKey": "engineering-odd-one",
      "name": "الدخيل المنطقي",
      "description": "أربع سيارات تشترك ثلاث منها في أصل أو بلد أو نظام دفع أو مجموعة مالكة حقيقية، وتختلف واحدة فقط.",
      "playerSolve": "ابحث عن الرابط الهندسي أو بلد المنشأ المشترك بين ثلاث سيارات واستبعد الرابعة.",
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
        { "key": "country-origin", "name": "بلد المنشأ", "brief": "ثلاث سيارات من نفس البلد وواحدة من بلد آخر" },
        { "key": "powertrain", "name": "المحرك أو الدفع", "brief": "ثلاث تشترك في نوع المحرك أو الدفع وواحدة تختلف" },
        { "key": "parent-group", "name": "المجموعة المالكة", "brief": "ثلاث شركات تحت نفس المجموعة وواحدة خارجها" }
      ],
      "capacity": 120
    },
    {
      "familyKey": "moniker-and-heritage",
      "name": "الألقاب والهوية التاريخية",
      "description": "ربط لقب شهير أو حقيقة تاريخية راسخة بالسيارة أو الشركة الصحيحة (مثل هيلكات، سيارة جيمس بوند الأشهر، أيقونات الدفع الرباعي).",
      "playerSolve": "اربط اللقب أو الإرث الشهير بالموديل الذي اشتهر به.",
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
        { "key": "nickname", "name": "لقب شهير", "brief": "ربط كنية أو لقب مشهور بالسيارة الصحيحة" },
        { "key": "cultural-icon", "name": "أيقونة ثقافية", "brief": "سيارة ارتبطت بسينما أو تاريخ عالمي معروف" }
      ],
      "capacity": 100
    },
    {
      "familyKey": "rival-showdown",
      "name": "صدام الغريمات",
      "description": "مقارنة مباشرة بين أربع سيارات متنافسة في نفس الفئة من حيث الهوية الميكانيكية أو السبق التاريخي بدون جداول أرقام مملة.",
      "playerSolve": "قارن بين المتنافسات المعروفات وحدّد السيارة التي تنفرد بالصفة المطلوبة.",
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
        { "key": "offroad-rivals", "name": "غريمات البر", "brief": "مقارنة بين رانجلر وديفندر وبرونكو وهايلكس" }
      ],
      "capacity": 100
    },
    {
      "familyKey": "bomb-car-brand",
      "name": "وش شركة السيارة؟",
      "description": "صورة واحدة لسيارة أو تفصيلة واضحة (شبك، إسطب، مقصورة بدون شعار مقروء)، وصيغة السؤال صريحة دائماً: «وش شركة السيارة؟». الجواب اسم الشركة المصنّعة فقط.",
      "playerSolve": "تعرّف على لغة تصميم الشركة واكتب اسم الشركة المصنّعة بسرعة.",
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
        { "key": "full-exterior", "name": "السيارة الكاملة", "brief": "صورة خارجية واضحة — السؤال: وش شركة السيارة؟" },
        { "key": "detail-crop", "name": "بصمة الشبك أو الإضاءة", "brief": "لقطة مقصوصة للشبك أو الإسطب — السؤال: وش شركة السيارة؟" },
        { "key": "cockpit", "name": "من داخل المقصورة", "brief": "مقصورة بدون شعار مقروء — السؤال: وش شركة السيارة؟" }
      ],
      "capacity": 150
    },
    {
      "familyKey": "bomb-badge-division",
      "name": "الشعار أو قسم الأداء",
      "description": "صورة لشعار شركة بدون نص أو شعار قسم رياضي معروف، بصيغة سؤال صريحة: «هالشعار لأي شركة؟» أو «وش اسم القسم الرياضي؟».",
      "playerSolve": "ميّز الشعار أو علامة القسم الرياضي واكتب الاسم المختصر.",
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
        { "key": "marque-emblem", "name": "شعار الشركة", "brief": "شعار شركة بدون اسم مكتوب — السؤال: هالشعار لأي شركة؟" },
        { "key": "performance-badge", "name": "قسم الأداء", "brief": "شعار قسم رياضي مثل Shelby أو SRT أو SVR" }
      ],
      "capacity": 80
    },
    {
      "familyKey": "bomb-country-of-origin",
      "name": "وش البلد المصنّع؟",
      "description": "صورة سيارة أو شعار، بصيغة سؤال صريحة: «وش البلد المصنّع لهالسيارة؟». الجواب اسم الدولة فقط (أمريكا، بريطانيا، إيطاليا، ألمانيا، اليابان، كوريا، السويد...).",
      "playerSolve": "اربط السيارة أو الشركة ببلدها الأصلي واكتب اسم الدولة.",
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
        { "key": "car-country", "name": "بلد السيارة", "brief": "صورة سيارة — السؤال: وش البلد المصنّع لهالسيارة؟" }
      ],
      "capacity": 100
    },
    {
      "familyKey": "bomb-iconic-model",
      "name": "وش موديل السيارة؟",
      "description": "تُستخدم بجرعة محدودة وفقط للموديلات الأيقونية ذات الاسم الواحد الواضح (موستنق، كورفيت، رانجلر، ديفندر، هايلكس...). يجب أن يذكر السؤال «وش موديل السيارة؟» صراحةً (ويُفضّل ذكر الشركة مثل: وش موديل هالـ فورد؟) وممنوع الفئات الرقمية المربكة.",
      "playerSolve": "تعرّف على الموديل الأيقوني ذي الاسم الواحد واكتبه بسرعة.",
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
        { "key": "single-word-icon", "name": "موديل أيقوني واضح", "brief": "صورة موديل باسم واحد معروف — السؤال: وش موديل هالسيارة؟" }
      ],
      "capacity": 50
    },
    {
      "familyKey": "numeric-car-estimate",
      "name": "الأقرب رقمياً",
      "description": "تقدير رقم أيقوني راسخ في ثقافة السيارات (سنة إطلاق أول جيل لسيارة أسطورية، سرعة قصوى أيقونية، أو رقم تاريخي ثابت) — ممنوع أرقام التجهيزات الدقيقة أو الأسعار المتغيرة.",
      "playerSolve": "قدّر الرقم الأقرب من ذاكرتك لتاريخ السيارات أو أرقامها الأيقونية.",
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
        { "key": "debut-year", "name": "سنة الإطلاق", "brief": "سنة إطلاق أول جيل من سيارة أيقونية", "closestSliderMode": "numeric-range" },
        { "key": "iconic-performance", "name": "رقم أداء أيقوني", "brief": "رقم ثابت وموثّق لسرعة أو سعة محرك أيقوني", "closestSliderMode": "numeric-range" }
      ],
      "capacity": 100
    },
    {
      "familyKey": "order-position",
      "name": "بين مرجعين",
      "description": "موضع سيارة أو حدث سيارات على خط بين مرساتين معروفتين بدون أرقام في السؤال (مثل موقع سنة ظهور سيارة بين أول موستنق وتسلا سايبرتراك، أو موقع قوة/حجم سيارة بين مرجعين واضحين).",
      "playerSolve": "ثبّت المرساتين على طرفي الخط ثم قدّر موضع السيارة المطلوبة بينهما.",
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
        { "key": "timeline-anchors", "name": "خط زمني بين سيارتين", "brief": "موضع إطلاق سيارة بين مرساتين زمنيتين متباعدتين", "closestSliderMode": "between-anchors" },
        { "key": "scale-anchors", "name": "مقارنة بين مرجعين", "brief": "موضع سرعة أو قوة سيارة بين مرجعين معروفين بدون أرقام", "closestSliderMode": "between-anchors" }
      ],
      "capacity": 100
    },
    {
      "familyKey": "car-colour-recall",
      "name": "تذكّر اللون",
      "description": "تُعرض صورة حقيقية لسيارة بلونها الأيقوني المشبّع لمدة 3 ثوانٍ ثم تتحول أبيض وأسود، ويختار اللاعبون أقرب درجة للون الهيكل على دائرة الألوان 0..360°. ممنوع الأبيض والأسود والرمادي والفضي، وممنوع ذكر اسم اللون في السؤال.",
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
        { "key": "iconic-paint", "name": "لون الهيكل الأيقوني", "brief": "لون طلاء مميز ومشبّع لسيارة معروفة (مثل أخضر أستون مارتن أو أصفر كامارو)", "closestSliderMode": "colour-hue" }
      ],
      "capacity": 80
    }
  ]
}
```
