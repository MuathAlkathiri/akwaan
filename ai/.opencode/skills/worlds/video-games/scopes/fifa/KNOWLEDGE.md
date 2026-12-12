# Scope Knowledge Profile: fifa

## Identity / Boundaries
Defines exactly what belongs in fifa and what crosses into other scopes.

## Experience-Native Knowledge
What fans of fifa know from playing/watching, not from reading wikis.

## Strong Content Territories
Strong: Instantly recognizable gameplay feedback states, distinctive mode-native audiovisual cues, and mechanics whose meaning players learn naturally through play.

## Weak / Boring Territories
Weak: Shallow FUT consumables (Draft Tokens), patch note stat tweaks.

## Evidence Opportunities
Where to find the best IMAGE / AUDIO / TEXT for fifa.

## Terminology / Aliases
Canonical names and acceptable variants for fifa.

## Ambiguity Traps
Common pitfalls (e.g., remakes, reboots, localized names) specific to fifa.

## Scope-Specific Taste
Questions must feel like a satisfying fifa moment.

### Legacy Taxonomy Data:
# FIFA Knowledge

## Identity and Vocabulary

Key sets include titles in the FIFA series (FIFA International Soccer 1993
through FIFA 23, renamed EA Sports FC from 2023), editions, gameplay modes
(Ultimate Team, Career Mode, VOLTA Football, Kick-Off, online modes), cover
athletes, licensed leagues, clubs, stadiums, and the football rules embodied
in the game.

## Stable Classifications

Edition names, the 1993 first-release year, cover athletes per edition,
gameplay-mode names, and core football rules (90-minute standard match, 22
players, offside) are deterministic and can be treated as stable. Live player
ratings, FUT market values, and chemistry are unstable and require dated
sources.

## Recognition Saturation

Ultimate Team, Career Mode, and iconic cover athletes (Kylian Mbappé, Lionel
Messi, Cristiano Ronaldo) are instantly recognized by many players. Use them as
context or comparison rather than relying on bare identification.

## Media Anchors

Cover art, kit and crest designs, stadiums, player-card art, clean UI
elements, and bounded gameplay clips. Avoid menus or audio that state the
intended result.

## Ambiguity and Sources

Ultimate Team content and live-data values (player ratings, prices, chemistry,
live transfers) change frequently and require a version and date label.
Translation and regional cover variants differ; prefer official EA material and
reliable gameplay evidence when needed.

## Machine-Readable Family Catalog

العوائل والزوايا اعتمدها معاذ في البوابة 1 (2026-12-04)؛ التفصيل في `docs/content/scopes/video-games/fifa/ANGLES.md`. كل عائلة لتحدٍّ واحد (D-114): `masked-player-card` للمرحلة، `card-secrets` لاقرأ خصمك، `card-ratings` لمين أقرب. والمشاركة الوحيدة زاوية القنبلة «طلع لك في البكج» في `masked-player-card` بسطر `angle`، مفتوحة بعد إضافة ذهبيات FC27 (D-119).

البطاقات FC27 وحدها (D-117، ومعها ذهبيات D-119 بلا حراس)، ذهبية نادرة وأيقونة فقط يركّبها المحرك (D-112)، والخانة المخفية تبقى فاضية (D-113). المحرك يختار البطاقة والخانة والجواب من `fc_cards`، والموديل يكتب السؤال، والمحرك يركّب الصورة (`fc-card-angles.ts`). الحقوق مسؤولية معاذ ولا توقف أي عائلة. `same-player-two-cards` و`igs-total` لم تُعتمدا وتبقيان `paused` بلا توليد.

```akwaan-families
{
  "version": 1,
  "pictureSubject": {
    "realm": "in-game",
    "title": "EA Sports FC",
    "titleAr": "إي إيه سبورتس إف سي"
  },
  "scope": "video-games.fifa",
  "families": [
    {
      "familyKey": "masked-player-card",
      "name": "مين اللاعب؟",
      "description": "بطاقة FC27 ذهبية أو أيقونة يركّبها المحرك وتُترك خاناتها المخفية فاضية (D-113)؛ الفريق يكتب اسم اللاعب. في المرحلة: الوجه والاسم والنادي والدوري مشالة وتبقى الأرقام، والعلم يحدد الدرجة. في القنبلة: لحظة الـwalkout، شارات الهوية بلا أرقام.",
      "playerSolve": "استنتاج اللاعب من بطاقة FC27 مقنّعة، وكتابة اسمه",
      "modality": "image",
      "capacity": 300,
      "mechanicFit": {
        "marhala": "EXCELLENT",
        "bomb": "EXCELLENT",
        "read-your-opponent": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "match"
      ],
      "variants": [
        {
          "key": "card-profile",
          "name": "بروفايل البطاقة",
          "brief": "بطاقة بلا وجه ولا اسم ولا نادي ولا دوري، وتبقى أرقامها وحبوبها والـPlayStyle+؛ العلم ظاهر في السهل ومشال في المتوسط. الجواب اسم اللاعب كتابة.",
          "pausedFor": [
            "bomb"
          ]
        },
        {
          "key": "walkout",
          "name": "طلع لك في البكج",
          "brief": "بطاقة FC27 ذهبية نادرة معروفة (D-119) تبيّن العلم والنادي والدوري والمركز والتقييم فقط، وتركيبتها (علم، نادي، مركز، تقييم) لا تخص غير لاعب واحد؛ الاسم بنظرة.",
          "pausedFor": [
            "marhala"
          ],
          "prompt": "مين هذا اللاعب؟"
        }
      ],
      "evidenceType": "image",
      "mechanicAngles": {
        "marhala": "استنتاج من أرقام اللعب بلا نادي ولا دوري؛ العلم يحدد الدرجة",
        "bomb": "بطاقة walkout: شارات الهوية بلا أرقام، والجواب الاسم بنظرة"
      }
    },
    {
      "familyKey": "card-secrets",
      "name": "أسرار البطاقة",
      "description": "بطاقة FC27 كاملة بوجهها واسمها، وخانة واحدة من أسرارها فاضية: الـPlayStyle+، أو نجوم المهارات والقدم الضعيفة، أو المركز الأساسي. أربع خيارات يبنيها المحرك من البطاقة.",
      "playerSolve": "قراءة البطاقة وتحديد السر المخفي منها",
      "modality": "image",
      "capacity": 340,
      "mechanicFit": {
        "read-your-opponent": "EXCELLENT",
        "marhala": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "variants": [
        {
          "key": "hidden-playstyle",
          "name": "البلاي ستايل+ المخفي",
          "brief": "خانة الـPlayStyle+ أسفل اليسار فاضية؛ أربع أسماء PlayStyle+ والمشتّتات لا تكون بلاي ستايل يملكه اللاعب."
        },
        {
          "key": "hidden-stars",
          "name": "كم نجمة؟",
          "brief": "حبّة المهارات والقدم الضعيفة فاضية والقدم ظاهرة؛ السؤال عن Skill Moves أو Weak Foot، والخيارات 2/3/4/5."
        },
        {
          "key": "hidden-position",
          "name": "مركزه الأساسي",
          "brief": "المركز تحت التقييم وحبوب المراكز البديلة فاضية؛ المشتّتات لا تكون من المراكز البديلة للبطاقة."
        }
      ],
      "evidenceType": "image"
    },
    {
      "familyKey": "card-ratings",
      "name": "أرقام البطاقة",
      "description": "بطاقة FC27 كاملة وعمود واحد من الطاقات الست فاضي (الرقم وعنوانه)؛ الفريق يقدّر الرقم على المؤشر من باقي البطاقة.",
      "playerSolve": "تقدير طاقة مخفية من التقييم والمركز والطاقات الخمس الباقية",
      "modality": "numeric",
      "capacity": 370,
      "mechanicFit": {
        "closest": "EXCELLENT",
        "marhala": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE"
      },
      "answerModes": [
        "closest"
      ],
      "closestSliderMode": "numeric-range",
      "variants": [
        {
          "key": "hidden-stat",
          "name": "الخانة الفاضية",
          "brief": "طاقة واحدة مخفية؛ مؤشر رقمي من 20 إلى 99 بخطوة 1 لكل الطاقات.",
          "closestSliderMode": "numeric-range"
        },
        {
          "key": "between-cards",
          "name": "بين بطاقتين",
          "brief": "نفس السؤال، وطرفا المؤشر بطاقتان FC27 معروفتان برقمهما في نفس الطاقة؛ المرجعان ثابتان لكل طاقة.",
          "closestSliderMode": "numeric-references"
        }
      ],
      "evidenceType": "image"
    },
    {
      "familyKey": "same-player-two-cards",
      "name": "نسختين للاعب واحد",
      "description": "بطاقتان للاعب نفسه؛ أيهما أعلى في طاقة داخلية معينة؟",
      "playerSolve": "بطاقتان للاعب نفسه؛ أيهما أعلى في طاقة داخلية معينة؟",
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
      "pausedReason": "لم تُعتمد في البوابة 1 (معاذ، 2026-12-04): لا لاعب له بطاقتان في FC27 وتعارض D-112/D-117. باقية في الكتالوج بلا توليد حتى يقرر معاذ حذفها.",
      "evidenceType": "image",
      "imageAcquisition": "upload",
      "imagePartCount": 2,
      "pausedFor": [
        "marhala",
        "bomb"
      ]
    },
    {
      "familyKey": "igs-total",
      "name": "مجموع الطاقات الداخلية (IGS)",
      "description": "بطاقة واحدة؛ تقدير مجموع طاقاتها الداخلية؛ بطاقة وسطى مجهولة المجموع وبطاقتان مرجعيتان لهما IGS معلوم الزاوية الثانية تستخدم مقياسًا رقميًا بين مرجعين؛ الأولى نطاق رقمي عادي.",
      "playerSolve": "بطاقة واحدة؛ تقدير مجموع طاقاتها الداخلية",
      "modality": "numeric",
      "mechanicFit": {
        "marhala": "DO_NOT_FORCE",
        "read-your-opponent": "GOOD",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "variants": [
        {
          "key": "numeric-total",
          "name": "مجموع رقمي",
          "brief": "بطاقة واحدة؛ تقدير مجموع طاقاتها الداخلية",
          "evidenceType": "image",
          "closestSliderMode": "numeric-range",
          "imageAcquisition": "upload"
        },
        {
          "key": "between-cards",
          "name": "بين بطاقتين",
          "brief": "بطاقة وسطى مجهولة المجموع وبطاقتان مرجعيتان لهما IGS معلوم",
          "evidenceType": "image",
          "closestSliderMode": "numeric-references",
          "imageAcquisition": "upload",
          "imagePartCount": 3
        }
      ],
      "status": "paused",
      "pausedReason": "لم تُعتمد في البوابة 1 (معاذ، 2026-12-04): IGS ليس على البطاقة. فكرة «بين بطاقتين» انتقلت إلى card-ratings. باقية في الكتالوج بلا توليد.",
      "evidenceType": "image",
      "imageAcquisition": "upload",
      "pausedFor": [
        "read-your-opponent"
      ]
    },
    {
      "familyKey": "order-position",
      "name": "موضعه في التسلسل",
      "description": "موضع شي من فيفا وإي إيه سبورتس إف سي على خط زمني بين مرساتين معروفتين، بدون أي أرقام أو سنوات في السؤال. الإصدار: أول إصدار ظهرت فيه ميزة معروفة (Ultimate Team، The Journey، Volta، Career Mode)، أو موضع إصدار بين إصدارين متباعدين. ممنوع القوائم الصغيرة (أقل من 8 عناصر بين المرساتين) وممنوع صياغة «قبل/بعد مباشرة» (D-134).",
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
          "key": "feature-debut",
          "name": "أول ظهور لميزة",
          "brief": "أول إصدار ظهرت فيه ميزة أو طور معروف، بين إصدارين متباعدين",
          "closestSliderMode": "between-anchors"
        }
      ],
      "capacity": 30
    },
    {
      "familyKey": "character-colour-recall",
      "name": "تذكّر اللون",
      "description": "تُعرض لقطة أصلية من إي إيه سبورتس إف سي فيها الشخصية أو العنصر المطلوب بالألوان 3 ثوانٍ ثم تتحول أبيض وأسود، ويختار اللاعبون درجة لون قطعة واضحة ومشبّعة على دائرة الألوان 0..360°. القطعة لون نوع كرت معروف في Ultimate Team (مثل كرت TOTY الأزرق، أو Future Stars، أو كرت الـIcon). ممنوع الأسود والأبيض والرمادي والبني الباهت، وممنوع ذكر اسم اللون في السؤال. الصورة يجيبها المحرك، لا رسمة ولا جسم عام (بالون أو هدية أو مظلة)، والسؤال يسمّي القطعة في الصورة مثل «تذكّر لون بدلة هذا البطل». المحرك يقيس درجة اللون من الصورة المجلوبة (D-134، مثل الأنمي).",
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
          "key": "card-type",
          "name": "لون نوع الكرت",
          "brief": "اللون المميز لنوع كرت خاص (ممنوع الذهبي العادي والأسود)",
          "closestSliderMode": "colour-hue"
        }
      ],
      "capacity": 30,
      "imageAcquisition": "retrieve"
    },
    {
      "familyKey": "which-entry",
      "name": "أي جزء هذا؟",
      "description": "القائمة الرئيسية لإصدار من فيفا أو EA SPORTS FC، مقصوصة؛ تحديد الإصدار. البنك ممثّل واحد لكل حقبة قوائم، وإصداران من نفس الحقبة ما يجتمعون في سؤال.",
      "playerSolve": "اللاعب يتذكر شكل القائمة اللي يفتحها كل يوم: التخطيط والألوان وبلاطات الأطوار (طور ظهر أول مرة في إصدار، مثل The Journey، معرفة جمهور عادلة؛ بشرط ما يكون في الخيارات إصدار ثاني فيه نفس البلاطة). القوائم تتشابه داخل الحقبة، فالمشتتات من حقب ثانية، ودرجة المرحلة تحدد بُعدها: السهل حقب بعيدة، والصعب حقب متجاورة. قاعدة الاختيار: اللي يحسم الجواب لازم يكون الشاشة نفسها، بلا شعار ولا عنوان ولا سنة ولا اسم نجم الغلاف ولا نص يسمّي الجزء أو طورًا خاصًا به. كل صف يحمل ادّعاءً مكتوبًا بما تعرضه الصورة ويُراجع قبل الاعتماد (D-116).",
      "modality": "image",
      "mechanicFit": {
        "marhala": "EXCELLENT",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "variants": [
        {
          "key": "main-menu",
          "name": "القائمة الرئيسية",
          "brief": "القائمة الرئيسية مقصوصة من الشعار والسنة وعلامة FC وأي صورة لاعب أو نجم غلاف."
        }
      ],
      "status": "paused",
      "pausedReason": "مقترح المالك 2026-12-12 (docs/content/scopes/video-games/LOCKED_CHALLENGES_DESIGN.md، القسم 8): بانتظار موافقة المالك. تحتاج بنك ممثّلي الحقب بصورة مختارة لكل صف، وحقل صورة على صف البنك (تعديل محرك صغير، غير مبني).",
      "evidenceType": "image",
      "imageAcquisition": "upload",
      "capacity": 6
    }
  ]
}
```
