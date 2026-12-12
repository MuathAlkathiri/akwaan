# Scope Knowledge Profile: resident-evil

## Identity / Boundaries
Defines exactly what belongs in resident-evil and what crosses into other scopes.

## Experience-Native Knowledge
What fans of resident-evil know from playing/watching, not from reading wikis.

## Strong Content Territories
Strong: Safe room themes, signature bio-weapons, iconic puzzle items.

## Weak / Boring Territories
Weak: Speedrun strats, exact ammo counts.

## Evidence Opportunities
Where to find the best IMAGE / AUDIO / TEXT for resident-evil.

## Terminology / Aliases
Canonical names and acceptable variants for resident-evil.

## Ambiguity Traps
Common pitfalls (e.g., remakes, reboots, localized names) specific to resident-evil.

## Scope-Specific Taste
Questions must feel like a satisfying resident-evil moment.

### Legacy Taxonomy Data:
# Resident Evil Knowledge Base (قاعدة معرفة Resident Evil)

## Scope Summary
Capcom's pioneering survival horror franchise. Focuses on iconic bio-weapons, memorable protagonists, terrifying stalker villains, pharmaceutical conspiracies (Umbrella), inventory management, and key outbreak incidents.

## Key Territories & Recognizable Entities
- **Iconic Protagonists:**
  - Leon S. Kennedy (Rookie RPD cop in RE2, secret agent in Spain saving President's daughter Ashley Graham in RE4).
  - Chris Redfield (S.T.A.R.S. Alpha Team marksman, BSAA founder, boulder puncher in RE5).
  - Jill Valentine (S.T.A.R.S. master of unlocking in RE1, hunted by Nemesis across Raccoon City in RE3).
  - Claire Redfield (Chris's sister searching for him in RE2 and Code: Veronica, protects Sherry Birkin).
  - Ethan Winters (Faceless everyman saving Mia in RE7 Baker plantation and daughter Rose in RE8 Village).
  - Ada Wong (Mysterious red-dress spy working for enigmatic organizations).
- **Iconic Villains, Tyrants & Bosses:**
  - Albert Wesker (S.T.A.R.S. traitor, sunglasses, injected with virus, superhuman speed & strength).
  - Nemesis (STARS-hunting bio-weapon with rocket launcher and tentacles in RE3).
  - Mr. X / Tyrant T-00 (Fedora-wearing unstoppable stalker in RPD in RE2).
  - Osmund Saddler & Ramon Salazar (Los Iluminados cult leaders in RE4).
  - Lady Alcina Dimitrescu (Giant 9-foot vampire countess in Castle Dimitrescu in RE8).
  - Jack Baker ("Welcome to the family, son!" in RE7).
  - William Birkin (G-Virus creator mutated with giant eyeball on his shoulder).
- **Viruses, Parasites & Corporations:**
  - Umbrella Corporation (شركة أمبريلا / Red and white umbrella logo, "Our business is life itself").
  - S.T.A.R.S. (Special Tactics and Rescue Service in Raccoon City).
  - Viruses: T-Virus (Tyrant virus causing zombie outbreak), G-Virus, Las Plagas (parasite in Spain), The Mold / Megamycete.
- **Iconic Items & Mechanics:**
  - Green Herb (عشبة خضراء - healing), Red Herb (combines to boost healing), Yellow Herb (boosts max health in RE4).
  - Typewriter (آلة كاتبة) and Ink Ribbons (أشرطة الحبر - saving game).
  - Merchant ("What're ya buyin', stranger?" in RE4).
  - Raccoon City destruction by nuclear missile strike (October 1, 1998).

## Ambiguity Traps & Transliteration
- Resident Evil in Arabic: ريزدنت إيفل / ريزيدنت إيفل.
- Umbrella Corporation: شركة أمبريلا / منظمة أمبريلا.
- Herbs: عشبة خضراء، عشبة حمراء.

## Machine-Readable Family Catalog

هذه العوائل والزوايا من تصميم عوائل فيديو قيمز المعتمد بتاريخ 2026-12-02. كل عائلة هنا ملك لهذا السكوب؛ المشتركة مكررة في سكوباتها المقصودة. `status: paused` يعني أن زاوية الوسائط معتمدة تصميميًا وتنتظر أصلًا مرخّصًا ومسار عرض صالحًا، ولا تُعرض للمولد حاليًا. عوائل الأرقام غير المعلّقة مؤهلة لمين أقرب بعد تثبيت الجزء/الإصدار والتوثيق. لا توجد عوائل اقرأ خصمك معتمدة في هذا التصميم.

```akwaan-families
{
  "version": 1,
  "scope": "video-games.resident-evil",
  "pictureSubject": {
    "realm": "in-game",
    "title": "Resident Evil",
    "titleAr": "ريزدنت إيفل",
    "example": "Raccoon City Police Department, Resident Evil 2"
  },
  "families": [
    {
      "familyKey": "survival-recipes",
      "name": "وصفات النجاة",
      "description": "صور المكونات؛ ما الناتج من دمجها في الجزء المحدد؟؛ الناتج ظاهر ومكوّن واحد مخفي؛ تحديد المكوّن الناقص؛ تحديد كمية الموارد المطلوبة لصناعة ذخيرة/أداة بوصفة محددة؛ ثلاث وصفات مصورة؛ واحدة صحيحة فقط بحسب الجزء/الإصدار",
      "playerSolve": "صور المكونات؛ ما الناتج من دمجها في الجزء المحدد؟",
      "modality": "image",
      "mechanicFit": {
        "marhala": "EXCELLENT",
        "read-your-opponent": "LIMITED",
        "bomb": "EXCELLENT",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "match"
      ],
      "variants": [
        {
          "key": "ingredients",
          "name": "الناتج من المكونات",
          "brief": "المحرك يرسم وصفة دمج حقيقية من الجزء المكتوب على الصورة (المكوّنات ظاهرة والناتج مخفي)؛ اللاعب يكتب اسم الناتج بالإنجليزي كما تكتبه اللعبة.",
          "prompt": "وش يطلع لك لو دمجتهم؟",
          "recipeImage": {
            "dataset": "content-sources/video-games/resident-evil/recipes.json",
            "hidden": "result"
          }
        },
        {
          "key": "missing-ingredient",
          "name": "المكون الناقص",
          "brief": "المحرك يرسم وصفة دمج حقيقية من الجزء المكتوب على الصورة (الناتج ظاهر ومكوّن واحد مخفي، ولا يناسب الخانة إلا عنصر واحد)؛ اللاعب يكتب اسم المكوّن الناقص بالإنجليزي كما تكتبه اللعبة.",
          "prompt": "كمّل الوصفة: وش الشي الناقص؟",
          "recipeImage": {
            "dataset": "content-sources/video-games/resident-evil/recipes.json",
            "hidden": "input"
          }
        },
        {
          "key": "resource-amount",
          "name": "كمية الموارد",
          "brief": "تحديد كمية الموارد المطلوبة لصناعة ذخيرة/أداة بوصفة محددة"
        },
        {
          "key": "correct-recipe",
          "name": "الوصفة الصحيحة",
          "brief": "ثلاث وصفات مصورة؛ واحدة صحيحة فقط بحسب الجزء/الإصدار",
          "imagePartCount": 3,
          "imageAcquisition": "upload"
        }
      ],
      "status": "active",
      "evidenceType": "image",
      "imageAcquisition": "retrieve",
      "pausedFor": [
        "read-your-opponent",
        "bomb"
      ]
    },
    {
      "familyKey": "umbrella-files",
      "name": "ملفات أمبريلا",
      "description": "ملف من ثلاث خانات قصيرة وصورة/اسم محجوب؛ تحديد الشخصية أو الـB.O.W.",
      "playerSolve": "ملف من ثلاث خانات قصيرة وصورة/اسم محجوب؛ تحديد الشخصية أو الـB.O.W.",
      "modality": "image",
      "mechanicFit": {
        "marhala": "EXCELLENT",
        "read-your-opponent": "LIMITED",
        "bomb": "EXCELLENT",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "match"
      ],
      "status": "active",
      "evidenceType": "image",
      "imageAcquisition": "retrieve",
      "pausedFor": [
        "read-your-opponent",
        "bomb"
      ]
    },
    {
      "familyKey": "unknown-monster",
      "name": "الوحش المجهول",
      "description": "Silhouette لوحش معروف؛ تحديد اسمه؛ قصّ بصري لتفصيل مميز في وحش؛ تحديد اسمه؛ صوت وحش مميز من ثانية أو ثانيتين؛ تحديده",
      "playerSolve": "Silhouette لوحش معروف؛ تحديد اسمه",
      "modality": "image/audio",
      "mechanicFit": {
        "marhala": "EXCELLENT",
        "read-your-opponent": "LIMITED",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "match"
      ],
      "variants": [
        {
          "key": "silhouette",
          "name": "ظل الوحش",
          "brief": "Silhouette لوحش معروف؛ تحديد اسمه",
          "evidenceType": "image",
          "imageAcquisition": "upload"
        },
        {
          "key": "detail",
          "name": "تفصيل من الوحش",
          "brief": "قصّ بصري لتفصيل مميز في وحش؛ تحديد اسمه",
          "evidenceType": "image",
          "imageAcquisition": "upload"
        },
        {
          "key": "sound",
          "name": "صوت الوحش",
          "brief": "صوت وحش مميز من ثانية أو ثانيتين؛ تحديده",
          "evidenceType": "audio"
        }
      ],
      "status": "paused",
      "pausedReason": "تحتاج وسيطًا أصليًا ومسار حقوق ومراجعة للعرض قبل توليدها. اعتماد التصميم لا يوفّر الوسيط. القنبلة الحالية تمنع الصوت؛ زوايا الصوت للمرحلة فقط.",
      "pausedFor": [
        "read-your-opponent"
      ]
    },
    {
      "familyKey": "missing-symbol",
      "name": "الرمز الناقص",
      "description": "صورة لغز رموز/أحجار؛ اختيار الشكل أو الرمز الناقص وفق علاقة بصرية واحدة",
      "playerSolve": "صورة لغز رموز/أحجار؛ اختيار الشكل أو الرمز الناقص وفق علاقة بصرية واحدة",
      "modality": "image",
      "mechanicFit": {
        "marhala": "EXCELLENT",
        "read-your-opponent": "EXCELLENT",
        "bomb": "EXCELLENT",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "match"
      ],
      "status": "paused",
      "pausedReason": "دفعة staging 6b133b1d (2026-12-05، اقرأ خصمك): الموديل اخترع 20 لغز رموز مجردًا (تناوب، تماثل، عدّ نقاط) بلا لغز حقيقي من أي جزء، والخيارات أوصاف قواعد لا رموز؛ 4/20 بصورة ولا صورة تُظهر اللغز والخانة الناقصة. تعود بقائمة موثّقة لألغاز الرموز الحقيقية لكل جزء مع لقطة لكل لغز تُخفى فيها خانة واحدة (upload).",
      "evidenceType": "image",
      "imageAcquisition": "retrieve",
      "pausedFor": [
        "marhala",
        "bomb"
      ]
    },
    {
      "familyKey": "order-position",
      "name": "موضعه في التسلسل",
      "description": "موضع شي من ريزدنت إيفل على خط زمني بين مرساتين معروفتين، بدون أي أرقام أو سنوات في السؤال. الجزء: وين يقع بين جزأين على خط الإصدار، أو على خط زمن القصة. ممنوع القوائم الصغيرة (أقل من 8 عناصر بين المرساتين) وممنوع صياغة «قبل/بعد مباشرة» (D-134).",
      "playerSolve": "ثبّت المرساتين على طرفي الخط ثم قدّر وين يقع المطلوب بينهما.",
      "modality": "position-estimation",
      "evidenceType": "none",
      "closestSliderMode": "between-anchors",
      "scalability": "HIGH",
      "mechanicFit": {
        "marhala": "DO_NOT_FORCE",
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
          "key": "release",
          "name": "بين إصدارين",
          "brief": "موضع جزء أو ريميك بين جزأين متباعدين في الإصدار",
          "closestSliderMode": "between-anchors"
        },
        {
          "key": "story",
          "name": "على خط القصة",
          "brief": "موضع أحداث جزء على خط زمن القصة بين بدايتها (Resident Evil 0) وجزء متأخر",
          "closestSliderMode": "between-anchors"
        }
      ],
      "capacity": 50
    },
    {
      "familyKey": "character-colour-recall",
      "name": "تذكّر اللون",
      "description": "تُعرض لقطة أصلية من ريزدنت إيفل فيها الشخصية أو العنصر المطلوب بالألوان 3 ثوانٍ ثم تتحول أبيض وأسود، ويختار اللاعبون درجة لون قطعة واضحة ومشبّعة على دائرة الألوان 0..360°. القطعة لون ثابت ومعروف (مثل الأعشاب الخضراء والحمراء والزرقاء، أو شعار Umbrella الأحمر). ممنوع الأسود والأبيض والرمادي والبني الباهت، وممنوع ذكر اسم اللون في السؤال. الصورة يجيبها المحرك، لا رسمة ولا جسم عام (بالون أو هدية أو مظلة)، والسؤال يسمّي القطعة في الصورة مثل «تذكّر لون بدلة هذا البطل». المحرك يقيس درجة اللون من الصورة المجلوبة (D-134، مثل الأنمي).",
      "playerSolve": "ثبّت لون القطعة المطلوبة في الصورة خلال 3 ثوانٍ ثم اختر أقرب درجة لها على دائرة الألوان.",
      "modality": "image",
      "evidenceType": "image",
      "closestSliderMode": "colour-hue",
      "scalability": "HIGH",
      "mechanicFit": {
        "marhala": "DO_NOT_FORCE",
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
          "key": "item",
          "name": "لون عنصر",
          "brief": "عنصر لونه ثابت ومعروف (عشبة، شعار، سائل، مفتاح ملون)",
          "closestSliderMode": "colour-hue"
        }
      ],
      "capacity": 30,
      "imageAcquisition": "retrieve"
    },
    {
      "familyKey": "inventory-items",
      "name": "من شنطة النجاة",
      "description": "أغراض الشنطة وأسلحتها في ريزدنت إيفل من القائمة الموثّقة لكل جزء (Evil Resource، نفس مصدر الوصفات D-137). في القنبلة: صورة الغرض أو السلاح كما في شاشة الشنطة، والجواب اسمه بنظرة. في اقرأ خصمك: اسم الغرض مكتوب، والسؤال وش يسوي في جزء محدد.",
      "playerSolve": "القنبلة: أيقونة الغرض أو render السلاح على خلفية نظيفة بلا اسم، والجواب اسمه بالإنجليزي كما تكتبه اللعبة (D-124). اقرأ خصمك: الغرض مكتوب باسمه والجزء مذكور، والخيارات الأربعة تأثيرات حقيقية لأغراض ثانية من نفس السلسلة (Blue Herb يعالج السم، First Aid Spray يرجّع الصحة كاملة). ممنوع خلطات الأعشاب في القنبلة لأن صورتها تكشف مكوّناتها (D-137)، وممنوع غرض يختلف تأثيره بين الأصل والريميك إلا إذا الجزء مكتوب. الأغراض والتأثيرات من صفحات Evil Resource لكل جزء، لا من الذاكرة (D-006).",
      "modality": "image",
      "mechanicFit": {
        "marhala": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "EXCELLENT",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "match",
        "multiple_choice"
      ],
      "variants": [
        {
          "key": "item-icon",
          "name": "وش هذا الغرض؟",
          "brief": "أيقونة غرض من شاشة الشنطة (عشبة، مفتاح، شريط حبر، صندوق ذخيرة) بلا اسم؛ الجواب اسمه.",
          "prompt": "وش اسم هذا الغرض؟",
          "pausedFor": [
            "read-your-opponent"
          ]
        },
        {
          "key": "weapon-render",
          "name": "وش هذا السلاح؟",
          "brief": "render سلاح بشكله الافتراضي بلا اسم (Red9، Matilda، W-870، Lightning Hawk)؛ الجواب اسمه كما في اللعبة.",
          "prompt": "وش اسم هذا السلاح؟",
          "pausedFor": [
            "read-your-opponent"
          ]
        },
        {
          "key": "item-effect",
          "name": "وش يسوي؟",
          "brief": "اسم غرض مكتوب والجزء مذكور؛ السؤال «وش يسوي الـ<الغرض> في <الجزء>؟» والخيارات الأربعة تأثيرات حقيقية لأغراض ثانية من نفس الجزء، ما يُخترع تأثير. سؤال عشبة واحد بالكثير في الدفعة.",
          "evidenceType": "none",
          "pausedFor": [
            "bomb"
          ]
        }
      ],
      "status": "paused",
      "pausedReason": "مقترح 2026-12-12 (docs/content/scopes/video-games/LOCKED_CHALLENGES_DESIGN.md): بانتظار موافقة المالك. تحتاج قائمة أغراض وأسلحة موثّقة لكل جزء من Evil Resource (الاسم، الأيقونة، التأثير).",
      "evidenceType": "image",
      "imageAcquisition": "retrieve",
      "mechanicAngles": {
        "bomb": "تعرّف بنظرة: صورة الغرض أو السلاح، والجواب اسمه",
        "read-your-opponent": "معرفة الاستعمال: الغرض مكتوب باسمه، والسؤال وش يسوي، والخيارات تأثيرات أغراض ثانية"
      },
      "capacity": 80
    },
    {
      "familyKey": "where-it-happens",
      "name": "وين صارت؟",
      "description": "مكان من ريزدنت إيفل مكتوب باسمه (جزيرة، مدينة، قرية، منشأة)؛ تحديد الجزء اللي تدور أحداثه فيه.",
      "playerSolve": "اسم المكان بالإنجليزي كما في اللعبة (D-124)، والسؤال «<المكان> في أي جزء؟». الخيارات أربعة أجزاء أساسية بأسمائها الإنجليزية الرسمية، وكلها من نفس الحقبة أو قريبة منها. ممنوع الأماكن اللي يعرفها كل أحد (Raccoon City، Spencer Mansion)، وممنوع مكان يتكرر في أكثر من جزء (RPD في 2 و3) إلا إذا السؤال يقول «أول ظهور». الأماكن من صفحات الأماكن في ويكي السلسلة لكل جزء، لا من الذاكرة (D-006).",
      "modality": "text",
      "mechanicFit": {
        "marhala": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "variants": [
        {
          "key": "setting",
          "name": "المكان والجزء",
          "brief": "اسم مكان؛ السؤال «<المكان> في أي جزء؟» والإجابة الجزء."
        }
      ],
      "status": "paused",
      "pausedReason": "مقترح 2026-12-12 (docs/content/scopes/video-games/LOCKED_CHALLENGES_DESIGN.md): بانتظار موافقة المالك. تحتاج قائمة أماكن موثّقة لكل جزء من ويكي السلسلة.",
      "evidenceType": "none",
      "capacity": 40
    },
    {
      "familyKey": "which-entry",
      "name": "أي جزء هذا؟",
      "description": "لقطة من داخل ريزدنت إيفل تبيّن واجهة اللعب (HUD) أو شاشة الخسارة كما ترسمها اللعبة؛ تحديد الجزء. الجواب والخيارات من بنك أجزاء السلسلة، والمشتتات أجزاء حقيقية ثانية. الأجزاء اللي شاشتها تميّزها فقط: الأجزاء اللي تشترك في المحرك والجودة (Resident Evil 4 Remake، Resident Evil 2 Remake، Resident Evil 3 Remake، Village) ومعها RE5 وRE6. مستبعد: الأصل ضد الريميك (سؤال جودة رسوم مو واجهة)، RE7 ضد Village (واجهتين شبه فاضية)، والكلاسيكية.",
      "playerSolve": "اللاعب يقرأ الشاشة (مكان الصحة والرادار والذخيرة، أو شكل شاشة الخسارة) ويعرف الجزء اللي قضى فيه ساعات. السؤال ثابت «أي جزء هذا؟»، والخيارات أسماء الأجزاء الرسمية بالإنجليزي (D-124). الصورة لقطة مختارة مثبّتة على صف البنك، لا من البحث: ممنوع شعار أو عنوان أو علامة مائية أو نص يسمّي الجزء. كل صف يحمل ادّعاءً مكتوبًا بما تعرضه الصورة ويُراجع قبل الاعتماد (D-116). جزءان بشاشة شبه متطابقة ما يجتمعان في سؤال واحد، والجزء اللي شاشته ما تتميّز ما يدخل البنك. قاعدة الاختيار: اللي يحسم الجواب لازم يكون الواجهة أو جيل الرسوم، بلا شخصية ولا زعيم ولا مكان مشهور في اللقطة (وإلا صار السؤال «مين هذي الشخصية»).",
      "modality": "image",
      "mechanicFit": {
        "marhala": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "variants": [
        {
          "key": "hud",
          "name": "الواجهة",
          "brief": "لقطة لعب عادية تظهر فيها واجهة الجزء (صحة، رادار، ذخيرة) بلا قائمة ولا نص يسمّيه."
        },
        {
          "key": "game-over",
          "name": "شاشة الخسارة",
          "brief": "شاشة الخسارة أو الموت كما ترسمها اللعبة؛ الكلمة المكتوبة عليها مسموحة إذا ما تسمّي الجزء.",
          "status": "paused",
          "pausedReason": "شاشة الخسارة متشابهة بين الأجزاء (WASTED في GTA، YOU ARE DEAD في RE Engine)، فاللي يفرّقها يصير الشخصية أو العدو في الخلفية لا الشاشة. ناقد 2026-12-12: مرفوضة."
        },
        {
          "key": "main-menu",
          "name": "القائمة الرئيسية",
          "brief": "القائمة الرئيسية بلا شعار.",
          "status": "paused",
          "pausedReason": "القوائم الرئيسية تكتب اسم اللعبة أو شعارها غالبًا، والقص يخرّب اللقطة. تُفتح فقط لجزء قائمته بلا شعار، بصف بنك مثبّت."
        }
      ],
      "status": "paused",
      "pausedReason": "مقترح المالك 2026-12-12 (docs/content/scopes/video-games/LOCKED_CHALLENGES_DESIGN.md): بانتظار موافقة المالك. تحتاج بنك أجزاء بصورة مختارة لكل صف، وحقل صورة على صف البنك (تعديل محرك صغير، غير مبني).",
      "evidenceType": "image",
      "imageAcquisition": "upload",
      "capacity": 8
    }
  ]
}
```
