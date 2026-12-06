# Scope Knowledge Profile: supercars

## Identity / Boundaries
Defines exactly what belongs in supercars and what crosses into other scopes.

## Experience-Native Knowledge
What fans of supercars know from playing/watching, not from reading wikis.

## Strong Content Territories
Strong: Engine sounds, distinct taillight signatures, iconic hypercar silhouettes.

## Weak / Boring Territories
Weak: Exact 0-60 fractions of a second, generic trim levels.

## Evidence Opportunities
Where to find the best IMAGE / AUDIO / TEXT for supercars.

## Terminology / Aliases
Canonical names and acceptable variants for supercars.

## Ambiguity Traps
Common pitfalls (e.g., remakes, reboots, localized names) specific to supercars.

## Scope-Specific Taste
Questions must feel like a satisfying supercars moment.

### Legacy Taxonomy Data:
# Scope: Supercars

- `scopeId`: `cars.supercars`
- `worldId`: `cars`
- Boundary: Supercars and hypercars — iconic models, engines, top speeds,
  power, design identity, doors, technologies, limited production, flagships.
- Included: Ferrari, Lamborghini, McLaren, Bugatti, Pagani, Koenigsegg, and
  additional major supercar/hypercar makers where appropriate.
- Excluded: volatile resale/auction/market prices, unofficial top-speed claims,
  speculative performance figures, disputed measurements.
- `excludedChallengeTypeIds`: []
- Pattern exclusions: none.
- Safety: when sources disagree materially, avoid the item. Define exact model
  and variant for all specs. Use historically fixed production counts only.

# Supercars Knowledge

## Identity and Vocabulary

Durable sets include supercar makers, iconic models, engines, and design
identity.

## Safe Entity Sets

- Manufacturers: Ferrari, Lamborghini, McLaren, Bugatti, Pagani, Koenigsegg.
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

الكتلة أدناه هي الصورة المهيكلة لعوائل سكوب **السوبركارز (`cars.supercars`)**. أعمدتها الأربعة هي لوح عالم السيارات (§3.1): توقيع العالم «القطعة الدخيلة» (`odd-piece`) مع النواة المشتركة — اقرأ خصمك ومين أقرب والقنبلة. في القنبلة يُمنع السؤال المبهم «وش هالسيارة؟» ويجب تحديد المطلوب صراحةً (الشركة / البلد المصنّع / الموديل).

```akwaan-families
{
  "version": 1,
  "scope": "cars.supercars",
  "families": [
    {
      "familyKey": "odd-piece-exterior-swap",
      "name": "القطعة الدخيلة — خارجي",
      "description": "صورة حقيقية لسيارة سوبركار أو هايبركار (فيراري، لامبورغيني، ماكلارين، بوقاتي، باغاني، كوينيجسيج) من الخارج، تم استبدال قطعة فريدة واحدة فيها بقطعة من سيارة أخرى (الشبك، طقم الشمعات، الإسطبات الخلفية، الدفيوزر أو الجناح).",
      "playerSolve": "افحص الخطوط التصميمية للسوبركار وحدّد القطعة الخارجية الدخيلة.",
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
        { "key": "front-grille", "name": "الشبك أو الصدام الأمامي", "brief": "استبدال فتحة التهوية أو الشبك الأمامي بقطعة من سوبركار أخرى" },
        { "key": "taillights-pair", "name": "الإسطبات الخلفية", "brief": "استبدال الإسطبات الخلفية الأيقونية كزوج" },
        { "key": "rear-diffuser", "name": "الدفيوزر أو العادم", "brief": "استبدال العادم الوسطي أو الدفيوزر الخلفي" }
      ],
      "capacity": 80
    },
    {
      "familyKey": "odd-piece-interior-swap",
      "name": "القطعة الدخيلة — داخلي",
      "description": "صورة حقيقية لمقصورة سوبركار من الداخل، تم استبدال قطعة فريدة واحدة فيها بقطعة من مقصورة سيارة أخرى (الدركسون، الشاشة الوسطية، أو عصا/أزرار القير).",
      "playerSolve": "قارن تصميم كابينة السوبركار وحدّد القطعة الدخيلة.",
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
        { "key": "center-console", "name": "الكونسول الوسطي", "brief": "استبدال وحدة التحكم الوسطية أو أزرار القير" }
      ],
      "capacity": 60
    },
    {
      "familyKey": "automotive-timeline",
      "name": "الأقدم أم الأحدث",
      "description": "مقارنة زمنية بين أربع سوبركارز أو هايبركارز أيقونية (F40، ميورا، ماكلارين F1، فايرون، لافيراري، أفنتادور): أيها صدر أولاً أو جاء بعد الآخر.",
      "playerSolve": "رتّب أساطير السوبركارز ذهنياً حسب حقبتها الزمنية.",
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
        { "key": "first-debut", "name": "أول ظهور", "brief": "أي سوبركار ظهرت أولاً" },
        { "key": "hypercar-trinity", "name": "حقب الهايبركار", "brief": "التمييز الزمني بين أجيال الهايبركارز" }
      ],
      "capacity": 100
    },
    {
      "familyKey": "engineering-odd-one",
      "name": "الدخيل المنطقي",
      "description": "أربع سوبركارز تشترك ثلاث منها في بلد المنشأ أو نوع المحرك (V12 تنفس طبيعي، W16، هايبرد) أو أسلوب فتح الأبواب، وتختلف واحدة فقط.",
      "playerSolve": "حدد القاسم الهندسي أو الجغرافي المشترك بين ثلاث سوبركارز واستبعد الرابعة.",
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
        { "key": "country-origin", "name": "بلد المنشأ", "brief": "ثلاث سوبركارز من نفس البلد وواحدة من بلد آخر" },
        { "key": "engine-doors", "name": "المحرك أو الأبواب", "brief": "ثلاث تشترك في نوع المحرك أو أسلوب الأبواب وواحدة تختلف" }
      ],
      "capacity": 100
    },
    {
      "familyKey": "moniker-and-heritage",
      "name": "الألقاب والهوية التاريخية",
      "description": "ربط إنجاز تاريخي موثّق أو أصل تسمية شهيرة بالسوبركار الصحيحة (مثل تسميات ثيران لامبورغيني، أول سيارة كسرت حاجز 400 كم/س، المقعد الوسطي في ماكلارين F1).",
      "playerSolve": "اربط الحقيقة التاريخية أو أصل التسمية بالسوبركار الصحيحة.",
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
        { "key": "naming-heritage", "name": "أصل التسمية والإرث", "brief": "حقيقة راسخة وموثّقة عن سوبركار أسطورية" }
      ],
      "capacity": 80
    },
    {
      "familyKey": "rival-showdown",
      "name": "صدام الغريمات",
      "description": "مقارنة مباشرة بين غريمات السوبركارز والهايبركارز (فيراري ضد لامبورغيني ضد ماكلارين، أو بوقاتي ضد كوينيجسيج).",
      "playerSolve": "قارن بين الغريمات وحدّد السوبركار التي تنفرد بالصفة المطلوبة.",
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
      "description": "صورة واحدة لسوبركار أو تفصيلة واضحة (شبك، إسطب، عادم، مقصورة بدون شعار مقروء)، وصيغة السؤال صريحة دائماً: «وش شركة السيارة؟». الجواب اسم الشركة فقط (فيراري، لامبورغيني، ماكلارين، بوقاتي، باغاني، كوينيجسيج).",
      "playerSolve": "ميّز لغة تصميم السوبركار واكتب اسم الشركة فقط.",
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
        { "key": "full-exterior", "name": "السيارة الكاملة", "brief": "صورة خارجية — السؤال: وش شركة السيارة؟" },
        { "key": "detail-crop", "name": "بصمة الإسطب أو العادم", "brief": "لقطة مقصوصة للإسطب أو العادم — السؤال: وش شركة السيارة؟" },
        { "key": "cockpit", "name": "من داخل المقصورة", "brief": "مقصورة بدون شعار — السؤال: وش شركة السيارة؟" }
      ],
      "capacity": 120
    },
    {
      "familyKey": "bomb-badge-division",
      "name": "الشعار بدون نص",
      "description": "صورة لشعار شركة سوبركار بدون نص مكتوب، بصيغة سؤال صريحة: «هالشعار لأي شركة؟».",
      "playerSolve": "ميّز شعار شركة السوبركار واكتب اسمها بسرعة.",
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
        { "key": "marque-emblem", "name": "شعار الشركة", "brief": "شعار شركة سوبركار بدون نص — السؤال: هالشعار لأي شركة؟" }
      ],
      "capacity": 40
    },
    {
      "familyKey": "bomb-country-of-origin",
      "name": "وش البلد المصنّع؟",
      "description": "صورة سوبركار أو شعار، بصيغة سؤال صريحة: «وش البلد المصنّع لهالسيارة؟». الجواب اسم الدولة فقط (إيطاليا، بريطانيا، فرنسا، السويد، ألمانيا، أمريكا).",
      "playerSolve": "اربط السوبركار ببلدها الأصلي واكتب اسم الدولة.",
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
        { "key": "car-country", "name": "بلد السوبركار", "brief": "صورة سوبركار — السؤال: وش البلد المصنّع لهالسيارة؟" }
      ],
      "capacity": 80
    },
    {
      "familyKey": "bomb-iconic-model",
      "name": "وش موديل السيارة؟",
      "description": "تُستخدم بجرعة محدودة وفقط لموديلات السوبركارز ذات الاسم الواحد الواضح (شيرون، فايرون، أفنتادور، هوراكان، أوروس، زوندا، جيسكو...) وبصيغة صريحة «وش موديل السيارة؟» وممنوع الأكواد الرقمية المربكة.",
      "playerSolve": "تعرّف على موديل السوبركار الأيقوني ذي الاسم الواحد الواضح.",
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
        { "key": "single-word-icon", "name": "موديل أيقوني واضح", "brief": "صورة سوبركار باسم واحد — السؤال: وش موديل السيارة؟" }
      ],
      "capacity": 40
    },
    {
      "familyKey": "numeric-car-estimate",
      "name": "الأقرب رقمياً",
      "description": "تقدير رقم تاريخي ثابت وموثّق في عالم السوبركارز (سنة إطلاق F40 أو فايرون، عدد الوحدات المحدودة الموثّق تاريخياً، أو سرعة رسمية مسجّلة وموثّقة).",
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
        { "key": "debut-year", "name": "سنة الإطلاق", "brief": "سنة إطلاق سوبركار أيقونية", "closestSliderMode": "numeric-range" },
        { "key": "production-count", "name": "عدد الإنتاج المحدود", "brief": "عدد نسخ إصدار محدود موثّق تاريخياً", "closestSliderMode": "numeric-range" }
      ],
      "capacity": 80
    },
    {
      "familyKey": "order-position",
      "name": "بين مرجعين",
      "description": "موضع سوبركار أو رقم قياسي تاريخي بين مرساتين معروفتين بدون أرقام في السؤال.",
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
        { "key": "timeline-anchors", "name": "خط زمني بين سوبركارز", "brief": "موضع إطلاق سوبركار بين مرساتين زمنيتين", "closestSliderMode": "between-anchors" },
        { "key": "scale-anchors", "name": "مقارنة بين مرجعين", "brief": "موضع سرعة أو قوة سوبركار بين مرجعين معروفين", "closestSliderMode": "between-anchors" }
      ],
      "capacity": 80
    },
    {
      "familyKey": "car-colour-recall",
      "name": "تذكّر اللون",
      "description": "تُعرض صورة حقيقية لسوبركار بلونها الأيقوني المشبّع (أحمر فيراري Rosso Corsa، أصفر/أخضر لامبورغيني، برتقالي ماكلارين Papaya، أزرق بوقاتي) لمدة 3 ثوانٍ ثم تتحول أبيض وأسود، ويختار اللاعبون درجة اللون 0..360°.",
      "playerSolve": "ثبّت درجة لون هيكل السوبركار خلال 3 ثوانٍ ثم اختر أقرب درجة على دائرة الألوان.",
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
        { "key": "iconic-paint", "name": "لون الهيكل الأيقوني", "brief": "لون طلاء سوبركار أيقوني مشبّع (ممنوع الأبيض/الأسود/الرمادي)", "closestSliderMode": "colour-hue" }
      ],
      "capacity": 80
    }
  ]
}
```
