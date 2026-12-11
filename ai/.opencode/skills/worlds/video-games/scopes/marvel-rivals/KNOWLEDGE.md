# Scope Knowledge Profile: marvel-rivals

## Identity / Boundaries
تُستخدم حدود السكوب المحددة في `SCOPE.md`.

## Source and Version Discipline
الأسئلة من اللعبة المنشورة فقط؛ تُثبّت النسخة أو التحديث عند تغير الحقيقة، وتُراجع الوسائط وحقوقها قبل التوليد.


## Machine-Readable Family Catalog

هذه العوائل والزوايا من تصميم عوائل فيديو قيمز المعتمد بتاريخ 2026-12-02. كل عائلة هنا ملك لهذا السكوب؛ المشتركة مكررة في سكوباتها المقصودة. `status: paused` يعني أن زاوية الوسائط معتمدة تصميميًا وتنتظر أصلًا مرخّصًا ومسار عرض صالحًا، ولا تُعرض للمولد حاليًا. عوائل الأرقام غير المعلّقة مؤهلة لمين أقرب بعد تثبيت الجزء/الإصدار والتوثيق. لا توجد عوائل اقرأ خصمك معتمدة في هذا التصميم.

```akwaan-families
{
  "version": 1,
  "scope": "video-games.marvel-rivals",
  "pictureSubject": {
    "realm": "in-game",
    "title": "Marvel Rivals",
    "titleAr": "مارفل رايفلز",
    "fandomWiki": "marvelrivals"
  },
  "families": [
    {
      "familyKey": "place-and-map",
      "name": "اعرف المكان والخريطة",
      "description": "صورة موقع داخل خريطة؛ تحديد الخريطة أو الموقع المعروف",
      "playerSolve": "صورة موقع داخل خريطة؛ تحديد الخريطة أو الموقع المعروف",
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
        "marhala",
        "read-your-opponent"
      ]
    },
    {
      "familyKey": "recognize-sound",
      "name": "اعرف الصوت",
      "description": "صوت ألتمت مميز من ثانية أو ثانيتين، والسؤال «الألتمت هذا لأي بطل؟». الإجابة اسم البطل، لا اسم القدرة (D-131، مثل أوفرواتش D-130).",
      "playerSolve": "صرخة الألتمت اللي يسمعها الكل لما البطل يفعّل الألتمت (مثل ألتمت Groot أو Hela أو Star-Lord)، والسؤال «الألتمت هذا لأي بطل؟». الإجابة اسم البطل بالإنجليزي كما يعرفه اللاعبون (D-124)، والخيارات الثلاثة الباقية أبطال من نفس الدور (Vanguard أو Duelist أو Strategist). الصوت ما ينطق اسم البطل ولا اسم القدرة. ابدأ بألتمتات الأبطال المعروفين اللي صوتها واضح. الصوت أصلي من اللعبة: المحرك يدوّر عليه في ويكي مارفل رايفلز ويعرضه على المراجع. اكتب audioSubject بالضبط بصيغة اسم ملف الويكي: «<Hero> - Ultimate Self and Enemy» مثل «Hela - Ultimate Self and Enemy» أو «Groot - Ultimate Self and Enemy». أسماء الويكي لبعض الأبطال مختلفة: «Hulk Hero» لهلك، و«CD Cloak» و«CD Dagger» لـCloak & Dagger (D-131).",
      "modality": "audio",
      "mechanicFit": {
        "marhala": "EXCELLENT",
        "read-your-opponent": "GOOD",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "match"
      ],
      "status": "active",
      "pausedFor": [
        "read-your-opponent"
      ],
      "evidenceType": "audio"
    },
    {
      "familyKey": "who-said-it",
      "name": "من القائل؟",
      "description": "جملة صوتية (voice line) لبطل مكتوبة بالنص كما يقولها في اللعبة، والسؤال «من القائل؟». الإجابة اسم البطل (D-131، مثل أوفرواتش D-130).",
      "playerSolve": "جملة البطل لما يختارونه أو أول ما يبدأ الماتش (hero-select / spawn line)، مكتوبة بالنص بلغتها الأصلية كما ينطقها البطل في اللعبة، والسؤال «من القائل؟». البداية بجمل اختيار البطل وبداية الماتش لأنها الأشهر وما تكون صعبة جدًا. الجملة ما تحتوي اسم البطل ولا لقبه ولا شي يكشفه مباشرة. الإجابة اسم البطل بالإنجليزي (D-124)، والخيارات الثلاثة الباقية أبطال يقدر واحد يتخيّلهم يقولونها (نفس الدور أو نفس الطابع). الجملة لازم تكون حرفية من اللعبة، ما تُخترع ولا تُعاد صياغتها (D-131).",
      "modality": "text",
      "mechanicFit": {
        "marhala": "EXCELLENT",
        "read-your-opponent": "LIMITED",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "match"
      ],
      "status": "active",
      "evidenceType": "none",
      "pausedFor": [
        "read-your-opponent"
      ]
    },
    {
      "familyKey": "visual-recognition",
      "name": "التعرف البصري على الشخصية والقدرة والعنصر",
      "description": "أيقونة قدرة، سلاح، صورة بطل أو لقطة تنفيذ ألتمت؛ تحديد الاسم",
      "playerSolve": "أيقونة قدرة، سلاح، صورة بطل أو لقطة تنفيذ ألتمت؛ تحديد الاسم",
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
        "marhala",
        "read-your-opponent"
      ]
    },
    {
      "familyKey": "gameplay-numbers",
      "name": "أرقام اللعب وخصائصه",
      "description": "مدى وقدرة ومدة تبريد وضرر وصحة بقيم مثبتة للنسخة",
      "playerSolve": "مدى وقدرة ومدة تبريد وضرر وصحة بقيم مثبتة للنسخة",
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
      "closestSliderMode": "numeric-range",
      "status": "paused",
      "pausedReason": "إقفال السكوب 2026-12-05: لا dataset موثّق تحت content-sources/video-games/marvel-rivals/ ولا سطر في sourced-numbers.ts، فالصحة والتبريد والضرر ستأتي من ذاكرة الموديل، وMarvel Rivals تغيّرها كل Season. تعود بعد dataset موثّق مثبّت على Season محدد (مصدران لكل قيمة) وسطر في sourced-numbers.ts.",
      "variants": [
        {
          "key": "hero-health",
          "name": "صحة البطل",
          "brief": "قدّر صحة بطل محدد في إصدار مثبت؛ اذكر حالة البطل وأي مكافآت أو استثناءات مؤثرة."
        },
        {
          "key": "ability-timing",
          "name": "زمن القدرة",
          "brief": "قدّر مدة أو تبريد قدرة محددة لبطل محدد في إصدار مثبت، بالثواني."
        },
        {
          "key": "ability-range-or-damage",
          "name": "مدى أو ضرر القدرة",
          "brief": "قدّر مدى أو ضرر قدرة واحدة في إصدار مثبت؛ عرّف الهدف والوحدة والحالة التي تنطبق عليها القيمة."
        }
      ],
      "pausedFor": [
        "read-your-opponent"
      ]
    },
    {
      "familyKey": "team-up",
      "name": "Team-Up",
      "description": "تحديد البطل أو الشريك من أيقونة/صورة قدرة Team-Up مميزة",
      "playerSolve": "تحديد البطل أو الشريك من أيقونة/صورة قدرة Team-Up مميزة",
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
      "status": "paused",
      "pausedReason": "دفعة staging 6b133d53 (2026-12-05): خانات team-up الثماني رجعت كلها صورة بطل عادية وسؤال «من هذه الشخصية؟» (Groot، Rocket، Magneto، Storm، Star-Lord، Black Widow، Thor، Loki)، بلا أيقونة أو لقطة قدرة Team-Up ولا شريك. يعني نسخة من visual-recognition. تعود بعد قائمة موثّقة بأزواج Team-Up الحقيقية لكل Season مع أيقوناتها (Data).",
      "evidenceType": "image",
      "imageAcquisition": "retrieve",
      "pausedFor": [
        "marhala",
        "read-your-opponent"
      ]
    },
    {
      "familyKey": "hero-from-two-clues",
      "name": "البطل من دليلين",
      "description": "صورتا قدرتين أو سلاح وقدرة لبطل واحد؛ تحديد البطل دون ذكر اسمه",
      "playerSolve": "صورتا قدرتين أو سلاح وقدرة لبطل واحد؛ تحديد البطل دون ذكر اسمه",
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
      "pausedReason": "تحتاج وسيطًا أصليًا ومسار حقوق ومراجعة للعرض قبل توليدها. اعتماد التصميم لا يوفّر الوسيط. تحتاج هذه الزاوية تركيب صورة واحدة قبل دعمها في القنبلة.",
      "evidenceType": "image",
      "imageAcquisition": "upload",
      "imagePartCount": 2,
      "pausedFor": [
        "marhala",
        "bomb"
      ]
    },
    {
      "familyKey": "battle-balance",
      "name": "ميزان المعركة",
      "description": "تقدير قيمة قدرة أو بطل بين قيمتين مرجعيتين من اللعبة نفسها؛ صحة/ضرر/مدى/تبريد تعرض في مين أقرب كموضع بين مرجعين من الإصدار نفسه، بمقياس رقمي بين مرجعين.",
      "playerSolve": "تقدير قيمة قدرة أو بطل بين قيمتين مرجعيتين من اللعبة نفسها؛ صحة/ضرر/مدى/تبريد",
      "modality": "numeric-comparison",
      "closestSliderMode": "numeric-references",
      "mechanicFit": {
        "marhala": "DO_NOT_FORCE",
        "read-your-opponent": "GOOD",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "status": "paused",
      "pausedReason": "تحتاج حقائق مرجعية موثقة لقيم الحدين والهدف ضمن الإصدار نفسه قبل توليدها ومراجعتها.",
      "pausedFor": [
        "read-your-opponent"
      ]
    },
    {
      "familyKey": "wrong-role",
      "name": "الدور الغلط",
      "description": "أربعة أبطال، ثلاثة منهم من نفس الدور (Vanguard أو Duelist أو Strategist) وواحد من دور ثاني؛ تحديد الدخيل أو صاحب الدور المطلوب.",
      "playerSolve": "أربعة أبطال من مارفل رايفلز، والسؤال عن دورهم في اللعبة (Vanguard / Duelist / Strategist) كما يظهر في شاشة اختيار البطل. الخيارات أسماء الأبطال بالإنجليزي كما في اللعبة (D-124). كل سؤال فيه بطل واحد على الأقل أقل لعبًا، عشان ما ينحسم من أول نظرة (اختبار اليقين في اقرأ خصمك). الدور يُتحقق من ويكي اللعبة لكل بطل في الخيارات، ولا يُكتب دور من الذاكرة (D-006).",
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
          "key": "odd-one-out",
          "name": "مين مو من الدور",
          "brief": "ثلاثة أبطال من دور واحد وواحد من دور ثاني؛ السؤال «مين فيهم مو <الدور>؟» والإجابة البطل الدخيل."
        },
        {
          "key": "pick-the-role",
          "name": "مين من الدور",
          "brief": "ثلاثة أبطال من دور واحد وواحد من دور ثاني؛ السؤال «مين فيهم <الدور الثاني>؟» والإجابة البطل الوحيد من هالدور."
        }
      ],
      "status": "active",
      "evidenceType": "none",
      "capacity": 20
    },
    {
      "familyKey": "ultimate-owner",
      "name": "الألتمت لمين؟",
      "description": "اسم ألتمت أو قدرة مكتوب كما هو في اللعبة، أو وصف قصير لما تسويه؛ تحديد البطل صاحبها.",
      "playerSolve": "اسم القدرة يُكتب بالإنجليزي حرفيًا كما في اللعبة (D-124)، والسؤال «هالألتمت لمين؟» أو «هالقدرة لمين؟». الخيارات الأربعة أبطال من نفس الدور. ممنوع اسم قدرة فيه اسم البطل أو لقبه (مثل «It's Jeff!»). الاسم والوصف يُتحققان من ويكي اللعبة (marvelrivals.fandom.com) ويُثبّت التحديث إذا تغيّر الاسم (D-005، D-006). يختلف عن «التعرف البصري» (أيقونة) و«اعرف الصوت» (صرخة): هنا اللاعب يقرأ اسم القدرة أو وصفها.",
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
          "key": "ultimate-name",
          "name": "اسم الألتمت",
          "brief": "اسم ألتمت بطل كما يظهر في اللعبة؛ السؤال «هالألتمت لمين؟» والإجابة اسم البطل."
        },
        {
          "key": "ultimate-description",
          "name": "وصف الألتمت",
          "brief": "وصف قصير بالعربي لما يسويه ألتمت بطل، بدون اسمه ولا اسم البطل؛ السؤال «مين البطل اللي ألتمته كذا؟»."
        },
        {
          "key": "odd-ability",
          "name": "القدرة الدخيلة",
          "brief": "أربع قدرات بأسمائها في اللعبة، ثلاث لبطل واحد وواحدة لبطل ثاني؛ السؤال «أي قدرة مو حق <البطل>؟» والإجابة القدرة الدخيلة."
        }
      ],
      "status": "active",
      "evidenceType": "none",
      "capacity": 30
    },
    {
      "familyKey": "voice-mimic",
      "name": "تقليد الصوت",
      "description": "مقطع صوتي قصير (3–8 ثوانٍ) من مارفل رايفلز، ويقلّده اللاعبون بالتسجيل ويحكم الذكاء الاصطناعي الأقرب للنبرة والأداء (0–100%). صرخات الألتمت ممتعة للتقليد (مثل ألتمت Groot أو Hela أو Star-Lord). (D-129، D-134).",
      "playerSolve": "اسمع نبرة المقطع الأصلي وإيقاعه وقلّده بأقرب إحساس. الصوت أصلي من اللعبة: المحرك يدوّر عليه في ويكي اللعبة ويعرضه على المراجع. اكتب audioSubject بالضبط بصيغة اسم ملف الويكي: «<Hero> - Ultimate Self and Enemy» مثل «Hela - Ultimate Self and Enemy». أسماء الويكي لبعض الأبطال مختلفة: «Hulk Hero» لهلك، و«CD Cloak» و«CD Dagger» لـCloak & Dagger (D-131).",
      "modality": "audio",
      "evidenceType": "audio",
      "closestSliderMode": "voice-mimic",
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
          "key": "ultimate-line",
          "name": "صرخة الألتمت",
          "brief": "صرخة الألتمت لبطل معروف، نوع speech",
          "closestSliderMode": "voice-mimic"
        }
      ],
      "capacity": 40
    },
    {
      "familyKey": "character-colour-recall",
      "name": "تذكّر اللون",
      "description": "تُعرض لقطة أصلية من مارفل رايفلز فيها الشخصية أو العنصر المطلوب بالألوان 3 ثوانٍ ثم تتحول أبيض وأسود، ويختار اللاعبون درجة لون قطعة واضحة ومشبّعة على دائرة الألوان 0..360°. القطعة لون مميز لبطل في سكنه الأساسي (مثل بدلة Spider-Man الحمراء، أو جلد Hulk الأخضر، أو رداء Loki الأخضر، أو طاقة Scarlet Witch الحمراء). ممنوع الأسود والأبيض والرمادي والبني الباهت، وممنوع ذكر اسم اللون في السؤال. الصورة يجيبها المحرك، لا رسمة ولا جسم عام (بالون أو هدية أو مظلة)، والسؤال يسمّي القطعة في الصورة مثل «تذكّر لون بدلة هذا البطل». المحرك يقيس درجة اللون من الصورة المجلوبة (D-134، مثل الأنمي).",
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
          "key": "hero-signature",
          "name": "لون البطل",
          "brief": "اللون المميز لزي أو قدرة بطل في سكنه الأساسي",
          "closestSliderMode": "colour-hue"
        }
      ],
      "capacity": 60,
      "imageAcquisition": "retrieve"
    }
  ]
}
```
