# Scope Knowledge Profile: chinese-cars

## Identity / Boundaries
Chinese Cars as players in the region know them: «سيارات صينية». See SCOPE.md for
the boundary.

## Strong Content Territories
Strong: Logo and badge recognition, brand-to-parent-group, flagship models people now see on the road.

## Weak / Boring Territories
Weak: Spec sheets, prices, battery-range claims, model-year changes.

# Chinese Cars Knowledge

## Safe Entity Sets

- Brands and parents: BYD; Geely (owns Volvo Cars, Lotus stake, Lynk & Co,
  Zeekr); Chery (Jetour, Exeed, Omoda); SAIC (MG); Great Wall (Haval, Tank,
  Wey); Changan; GAC; FAW (Hongqi).
- Familiar models: BYD Han, Seal, Atto 3; Geely Coolray, Monjaro; Changan
  CS75; Haval H6, Jolion; MG ZS, MG5; Chery Tiggo; Tank 300; Hongqi H9.

## Stable Classifications

Model-to-manufacturer and brand-to-parent-group associations are deterministic
and safe. Logos and grille identity are the strongest visual anchors.

## Ambiguity and Sources

Ownership changes (Volvo under Geely since 2010, MG under SAIC).
Model names change by market; verify the regional name.
Arabic terms must match established usage.


---

## Machine-Readable Family Catalog

الكتلة أدناه هي الصورة المهيكلة لعوائل سكوب **السيارات الصينية (`cars.chinese-cars`)**. أعمدتها الأربعة هي لوح عالم السيارات (§3.1): توقيع العالم «القطعة الدخيلة» (`odd-piece`) مع النواة المشتركة — اقرأ خصمك ومين أقرب والقنبلة. في القنبلة يُمنع السؤال المبهم «وش هالسيارة؟» ويجب تحديد المطلوب صراحةً؛ ولا توجد هنا عائلة «وش البلد المصنّع؟» لأن كل سيارات السكوب من بلد واحد. والسؤال في كل عائلة قنبلة هو `prompt` الـ variant حرفيًا.

```akwaan-families
{
  "version": 1,
  "scope": "cars.chinese-cars",
  "families": [
    {
      "familyKey": "odd-piece-exterior-swap",
      "name": "القطعة الدخيلة — خارجي",
      "description": "صورة حقيقية لسيارة صينية معروفة في السوق الخليجي (شانجان، جيلي، هافال، إم جي، بي واي دي، جيتور، تانك، هونشي، شيري) من الخارج، تم استبدال قطعة فريدة واحدة فيها بقطعة من سيارة أخرى. سيارة المتبرّع بالقطعة من نفس السكوب، والقطعة بدون شعار الشركة (ODD_PIECE_ANSWER_LEAK).",
      "playerSolve": "افحص تصميم السيارة الصينية من الخارج وحدّد القطعة الدخيلة.",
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
        { "key": "front-grille", "name": "الشبك الأمامي", "brief": "استبدال الشبك الأمامي المميز لسيارة صينية بقطعة من سيارة أخرى — بدون شعار الشركة على الشبك" },
        { "key": "headlights-pair", "name": "طقم الشمعات الأمامية", "brief": "استبدال الشمعات الأمامية كزوج متطابق" },
        { "key": "taillights-pair", "name": "الإسطبات الخلفية", "brief": "استبدال الإسطبات الخلفية كزوج متطابق", "status": "paused", "pausedReason": "معرفة اللاعبين بتصميم السيارات الصينية أضعف؛ نبدأ بالشبك والشمعات ونفتح البقية بعد أول دفعة." }
      ],
      "capacity": 60
    },
    {
      "familyKey": "odd-piece-interior-swap",
      "name": "القطعة الدخيلة — داخلي",
      "description": "صورة حقيقية لمقصورة سيارة صينية من الداخل، تم استبدال قطعة فريدة واحدة فيها بقطعة من مقصورة سيارة أخرى (الدركسون، الشاشة الوسطية، أو عصا القير). سيارة المتبرّع بالقطعة من نفس السكوب، والقطعة بدون شعار الشركة (ODD_PIECE_ANSWER_LEAK).",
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
      "status": "paused",
      "variants": [
        { "key": "steering-wheel", "name": "الدركسون", "brief": "استبدال عجلة القيادة، وشعار وسط الدركسون مغطى أو خارج اللقطة" },
        { "key": "infotainment-screen", "name": "الشاشة الوسطية", "brief": "استبدال الشاشة الوسطية بنظام من سيارة أخرى", "status": "paused", "pausedReason": "تبديل الشاشة ما يبان في الصورة: دفعتين على الستيجنق (كورفيت وتاهو) طلع التعديل محتوى شاشة فقط. الداخلي يقتصر على الدركسون." }
      ],
      "capacity": 50,
      "pausedReason": "معرفة اللاعبين بمقصورات السيارات الصينية أضعف، وصور المقصورة المجلوبة نادرة؛ تُفتح بعد أول دفعة خارجية."
    },
    {
      "familyKey": "automotive-timeline",
      "name": "الأقدم أم الأحدث",
      "description": "مقارنة زمنية بين شركات أو علامات صينية معروفة (تأسيس BYD، جيلي، شيري، جريت وول، هونشي، نيو، شاومي SU7): أيها أقدم أو أحدث.",
      "playerSolve": "رتّب العلامات والإصدارات الصينية ذهنياً حسب تاريخها.",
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
        { "key": "brand-founding", "name": "تأسيس الشركة", "brief": "أي شركة سيارات صينية تأسست أولاً" },
        { "key": "ev-wave", "name": "موجة الكهرباء", "brief": "التمييز الزمني بين إطلاق سيارات صينية كهربائية شهيرة" }
      ],
      "capacity": 80
    },
    {
      "familyKey": "engineering-odd-one",
      "name": "وش اللي ما يركب مع البقية؟",
      "description": "أربع علامات أو سيارات صينية تشترك ثلاث منها في المجموعة الأم (مثل جيلي أو جريت وول أو شيري) أو نوع المنظومة (كهربائية بالكامل / دفع رباعي)، وتختلف واحدة فقط.",
      "playerSolve": "حدد الرابط المشترك بين ثلاث علامات صينية واستبعد الرابعة.",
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
        { "key": "parent-group", "name": "المجموعة المالكة", "brief": "ثلاث علامات تتبع نفس المجموعة الصينية (مثل هافال وتانك وباور تحت GWM)" },
        { "key": "powertrain", "name": "المنظومة الكهربائية", "brief": "التمييز بين علامات كهربائية خالصة وعلامات تقليدية" }
      ],
      "capacity": 80
    },
    {
      "familyKey": "moniker-and-heritage",
      "name": "الهوية والاستحواذات الشهيرة",
      "description": "ربط حقيقة راسخة ومعروفة بالعلامة الصينية الصحيحة (مثل استحواذ جيلي على فولفو، ملكية سايك لـ MG، سيارة الدولة هونشي، بطاريات BYD). اللقب أو الشارة لازم تكون لموديل واحد بس؛ لقب يحمله أكثر من موديل ما يُسأل عنه إلا إذا الخيارات فيها واحد بس من أصحابه.",
      "playerSolve": "اربط الهوية أو الاستحواذ الشهير بالعلامة الصينية الصحيحة.",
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
        { "key": "global-ownership", "name": "الاستحواذات والهوية", "brief": "علاقة معروفة بين شركة صينية وعلامة عالمية أو تقنية" }
      ],
      "capacity": 70
    },
    {
      "familyKey": "rival-showdown",
      "name": "صدام الغريمات",
      "description": "مقارنة مباشرة بين سيارات صينية متنافسة في السوق الخليجي (تانك 300 ضد جيتور T2، شانجان UNI-K ضد جيلي مونجارو).",
      "playerSolve": "قارن بين المتنافسات الصينيات وحدّد السيارة التي تنفرد بالصفة المطلوبة.",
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
        { "key": "gulf-rivals", "name": "غريمات السوق الخليجي", "brief": "مقارنة بين أشهر السيارات الصينية المنتشرة في الخليج" }
      ],
      "capacity": 80
    },
    {
      "familyKey": "bomb-car-brand",
      "name": "وش شركة السيارة؟",
      "description": "صورة واحدة لسيارة صينية أو تفصيلة واضحة (شبك، إسطب، مقصورة بدون شعار مقروء)، وصيغة السؤال صريحة دائماً: «وش شركة السيارة؟». الجواب اسم الشركة فقط (شانجان، جيلي، هافال، إم جي، بي واي دي، جيتور، تانك، هونشي، شيري). ممنوع يظهر في الصورة شعار الشركة أو اسمها أو اسم الموديل مقروءًا: الجواب يصير مطبوعًا داخل الصورة وترفضه المراجعة البصرية (نفس درس شعار النادي في دوري الأبطال).",
      "playerSolve": "ميّز تصميم الشركة الصينية واكتب اسم الشركة فقط.",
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
      "capacity": 100
    },
    {
      "familyKey": "bomb-badge-division",
      "name": "هالشعار لأي شركة؟",
      "description": "صورة لشعار شركة سيارات بدون أي نص مكتوب، والسؤال من الـ prompt حرفيًا. الشعار اللي مكتوب فيه اسم الشركة أو القسم ما يصلح، لأن الجواب يصير مطبوعًا في الصورة.",
      "playerSolve": "ميّز شعار العلامة الصينية واكتب اسمها بسرعة.",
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
        { "key": "marque-emblem", "name": "شعار الشركة", "brief": "شعار علامة صينية بدون نص — السؤال: هالشعار لأي شركة؟", "prompt": "هالشعار لأي شركة؟" }
      ],
      "capacity": 60
    },
    {
      "familyKey": "bomb-iconic-model",
      "name": "وش موديل السيارة؟",
      "description": "تُستخدم بجرعة محدودة وفقط للموديلات الصينية الشهيرة ذات الاسم الواضح في الخليج (كولراي، مونجارو، جوليون، تيقو، دولفين، سيل، هان...) — تانك وجيتور علامات تجارية لا موديلات وبصيغة صريحة «وش موديل السيارة؟». شارة الموديل أو اسمه المكتوب على السيارة مقصوصة أو غير مقروءة.",
      "playerSolve": "تعرّف على الموديل الصيني الواضح واكتبه بسرعة.",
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
        { "key": "single-word-icon", "name": "موديل معروف", "brief": "صورة موديل صيني شهير — السؤال: وش موديل السيارة؟", "prompt": "وش موديل السيارة؟" }
      ],
      "capacity": 35
    },
    {
      "familyKey": "numeric-car-estimate",
      "name": "الأقرب رقمياً",
      "description": "تقدير رقم ثابت وموثّق في عالم السيارات الصينية (سنة تأسيس شركة كبرى مثل BYD أو جيلي أو هونشي، أو مدى قياسي موثّق لسيارة كهربائية شهيرة).",
      "playerSolve": "قدّر السنة أو الرقم الموثّق الأقرب.",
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
        { "key": "founding-year", "name": "سنة التأسيس أو الإطلاق", "brief": "سنة تأسيس شركة صينية كبرى أو إطلاق موديل معروف", "closestSliderMode": "numeric-range" }
      ],
      "capacity": 60,
      "pausedReason": "سنوات تأسيس الشركات والأرقام في هذا السكوب ما يعرفها اللاعب؛ مين أقرب هنا لون وبين مرساتين."
    },
    {
      "familyKey": "order-position",
      "name": "بين مرجعين",
      "description": "موضع شركة أو حدث في صناعة السيارات الصينية بين مرساتين معروفتين بدون أرقام في السؤال.",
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
        { "key": "timeline-anchors", "name": "خط زمني", "brief": "موضع تأسيس أو إطلاق علامة صينية بين مرساتين زمنيتين — حدث غير سنة إطلاق الموديل الأول (جيل جديد، فوز سباق، استحواذ، رقم قياسي)، حتى لا يكرر «سنة الإطلاق» في الأقرب عدديًا", "closestSliderMode": "between-anchors" }
      ],
      "capacity": 60
    },
    {
      "familyKey": "character-colour-recall",
      "name": "تذكّر اللون",
      "description": "تُعرض صورة حقيقية لسيارة صينية بلون طلاء مشبّع (مثل أزرق شاومي SU7 Aqua Blue أو برتقالي تانك 300 أو أخضر جيتور T2) لمدة 3 ثوانٍ ثم تتحول أبيض وأسود، ويختار اللاعبون درجة اللون 0..360°.",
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
        { "key": "iconic-paint", "name": "لون الهيكل المميز", "brief": "لون طلاء مشبّع لسيارة صينية معروفة (ممنوع الأبيض/الأسود/الرمادي)", "closestSliderMode": "colour-hue" }
      ],
      "capacity": 50
    }
  ]
}
```
