# Scope Knowledge Profile: valorant

## Identity / Boundaries
تُستخدم حدود السكوب المحددة في `SCOPE.md`.

## Source and Version Discipline
الأسئلة من اللعبة المنشورة فقط؛ تُثبّت النسخة أو التحديث عند تغير الحقيقة، وتُراجع الوسائط وحقوقها قبل التوليد.


## Machine-Readable Family Catalog

هذه العوائل والزوايا من تصميم عوائل فيديو قيمز المعتمد بتاريخ 2026-12-02. كل عائلة هنا ملك لهذا السكوب؛ المشتركة مكررة في سكوباتها المقصودة. `status: paused` يعني أن زاوية الوسائط معتمدة تصميميًا وتنتظر أصلًا مرخّصًا ومسار عرض صالحًا، ولا تُعرض للمولد حاليًا. عوائل الأرقام غير المعلّقة مؤهلة لمين أقرب بعد تثبيت الجزء/الإصدار والتوثيق. لا توجد عوائل اقرأ خصمك معتمدة في هذا التصميم.

```akwaan-families
{
  "version": 1,
  "scope": "video-games.valorant",
  "pictureSubject": {
    "realm": "in-game",
    "title": "Valorant",
    "titleAr": "فالورانت",
    "fandomWiki": "valorant"
  },
  "families": [
    {
      "familyKey": "place-and-map",
      "name": "اعرف المكان والخريطة",
      "description": "لقطة من ممر أو موقع أو Callout؛ تحديد اسم الموقع/الخريطة",
      "playerSolve": "لقطة من ممر أو موقع أو Callout؛ تحديد اسم الموقع/الخريطة",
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
      "pausedReason": "دفعة staging 6b133d60 (2026-12-05): سؤال صالح واحد من 10. نصف الأسئلة بلا صورة، والصور: لقطة معدّلة من فكرة rework (Hookah)، وminimap يكتب الجواب (A Bath = Showers)، ولقطة علوية للماب كله (Garden)، وصور ترويجية أو كولاج لا تُظهر الـcallout، وصحن يكشف Dish. تعود مع صور callouts مرفوعة يدويًا أو من مكتبة الصور، أو بزاوية «اسم الماب» بدل الـcallout.",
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
      "description": "جملة الألتمت اللي يسمعها الخصم لما العميل يفعّل الألتمت، والسؤال «الألتمت هذا لأي عميل؟». الإجابة اسم العميل، لا اسم القدرة (D-133، مثل أوفرواتش D-130).",
      "playerSolve": "جملة الألتمت اللي يسمعها فريق الخصم لما العميل يفعّل الألتمت (مثل ألتمت Jett أو Phoenix أو Sova)، والسؤال «الألتمت هذا لأي عميل؟». الإجابة اسم العميل بالإنجليزي كما يعرفه اللاعبون (D-124)، والخيارات الثلاثة الباقية عملاء من نفس الدور (Duelist أو Initiator أو Controller أو Sentinel). الصوت ما ينطق اسم العميل ولا اسم القدرة. ابدأ بالعملاء المعروفين. الصوت أصلي من اللعبة: المحرك يدوّر عليه في ويكي فالورانت ويعرضه على المراجع. اكتب audioSubject بالضبط بصيغة اسم ملف الويكي: «<Agent>UltEnemyCast» ملزوقة بدون مسافات، مثل «JettUltEnemyCast» أو «SageUltEnemyCast»، واسم KAY/O فيها «KAYOUltEnemyCast» (D-133).",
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
      "familyKey": "visual-recognition",
      "name": "التعرف البصري على الشخصية والقدرة والعنصر",
      "description": "أيقونة قدرة أو صورة عميل أو سلاح؛ السؤال على الشيء الظاهر",
      "playerSolve": "أيقونة قدرة أو صورة عميل أو سلاح؛ السؤال على الشيء الظاهر",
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
      "description": "ضرر أسلحة وقدرات، مدى، مدة، تكلفة وأرقام موثقة للباتش",
      "playerSolve": "ضرر أسلحة وقدرات، مدى، مدة، تكلفة وأرقام موثقة للباتش",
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
      "pausedReason": "لا dataset موثّق تحت content-sources/video-games/valorant/ ولا سطر Valorant في sourced-numbers.ts؛ ممنوع التوليد من ذاكرة الموديل. تعود بعد dataset (أسعار الاقتصاد، ضرر الأسلحة، مدد القدرات) مثبّت على باتش محدد.",
      "variants": [
        {
          "key": "economy-cost",
          "name": "تكلفة من الاقتصاد",
          "brief": "قدّر تكلفة سلاح أو درع أو قدرة في باتش مثبت؛ اذكر الشيء والعملة داخل اللعبة."
        },
        {
          "key": "weapon-damage",
          "name": "ضرر السلاح",
          "brief": "قدّر ضرر سلاح محدد في باتش مثبت؛ اذكر مسافة الإصابة وموضعها وحالة الدرع إذا أثرت في الرقم."
        },
        {
          "key": "ability-duration",
          "name": "مدة القدرة",
          "brief": "قدّر مدة قدرة محددة في باتش مثبت، بالثواني، مع تعريف بداية المؤقت ونهايته."
        }
      ],
      "pausedFor": [
        "read-your-opponent"
      ]
    },
    {
      "familyKey": "economy-balance",
      "name": "ميزان الإيكو",
      "description": "تكلفة سلاح/درع/قدرة بين سعرين مرجعيين من اقتصاد فالورانت تعرض في مين أقرب كموضع بين مرجعين من الإصدار نفسه، بمقياس رقمي بين مرجعين.",
      "playerSolve": "تكلفة سلاح/درع/قدرة بين سعرين مرجعيين من اقتصاد فالورانت",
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
      "familyKey": "round-clock",
      "name": "ساعة الروند",
      "description": "أزمنة وقدرات وSpike ونوافذ اللعب بين مرجعين زمنيين تعرض في مين أقرب كموضع بين مرجعين من الإصدار نفسه، بمقياس رقمي بين مرجعين.",
      "playerSolve": "أزمنة وقدرات وSpike ونوافذ اللعب بين مرجعين زمنيين",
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
      "familyKey": "between-weapons",
      "name": "بين سلاحين",
      "description": "قيمة ضرر/سعر/معدل إطلاق لسلاح ثالث بين مرجعي سلاحين تعرض في مين أقرب كموضع بين مرجعين من الإصدار نفسه، بمقياس رقمي بين مرجعين.",
      "playerSolve": "قيمة ضرر/سعر/معدل إطلاق لسلاح ثالث بين مرجعي سلاحين",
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
      "familyKey": "voice-mimic",
      "name": "تقليد الصوت",
      "description": "مقطع صوتي قصير (3–8 ثوانٍ) من فالورانت، ويقلّده اللاعبون بالتسجيل ويحكم الذكاء الاصطناعي الأقرب للنبرة والأداء (0–100%). جمل الألتمت ممتعة للتقليد (مثل ألتمت Jett أو Phoenix أو Sova). (D-129، D-134).",
      "playerSolve": "اسمع نبرة المقطع الأصلي وإيقاعه وقلّده بأقرب إحساس. الصوت أصلي من اللعبة: المحرك يدوّر عليه في ويكي اللعبة ويعرضه على المراجع. اكتب audioSubject بالضبط بصيغة اسم ملف الويكي: «<Agent>UltEnemyCast» ملزوقة بدون مسافات، مثل «JettUltEnemyCast»، واسم KAY/O «KAYOUltEnemyCast» (D-133).",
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
          "name": "جملة الألتمت",
          "brief": "جملة الألتمت اللي يسمعها الخصم لعميل معروف، نوع speech",
          "closestSliderMode": "voice-mimic"
        }
      ],
      "capacity": 30
    },
    {
      "familyKey": "character-colour-recall",
      "name": "تذكّر اللون",
      "description": "تُعرض لقطة أصلية من فالورانت فيها الشخصية أو العنصر المطلوب بالألوان 3 ثوانٍ ثم تتحول أبيض وأسود، ويختار اللاعبون درجة لون قطعة واضحة ومشبّعة على دائرة الألوان 0..360°. القطعة لون مميز لعميل أو قدرته (مثل سموم Viper الخضراء، أو نار Phoenix البرتقالية، أو كهرباء Neon الزرقاء، أو جدار Sage). ممنوع الأسود والأبيض والرمادي والبني الباهت، وممنوع ذكر اسم اللون في السؤال. الصورة يجيبها المحرك، لا رسمة ولا جسم عام (بالون أو هدية أو مظلة)، والسؤال يسمّي القطعة في الصورة مثل «تذكّر لون بدلة هذا البطل». المحرك يقيس درجة اللون من الصورة المجلوبة (D-134، مثل الأنمي).",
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
          "key": "agent-signature",
          "name": "لون العميل",
          "brief": "اللون المميز لزي عميل أو قدرة من قدراته",
          "closestSliderMode": "colour-hue"
        }
      ],
      "capacity": 50,
      "imageAcquisition": "retrieve"
    },
    {
      "familyKey": "wrong-role",
      "name": "الدور الغلط",
      "description": "أربعة عملاء من فالورانت، ثلاثة منهم من دور واحد (Duelist أو Initiator أو Controller أو Sentinel) وواحد من دور ثاني؛ تحديد الدخيل أو صاحب الدور المطلوب.",
      "playerSolve": "أربعة عملاء والسؤال عن دورهم كما يظهر في شاشة اختيار العميل. الخيارات أسماء العملاء بالإنجليزي كما في اللعبة (D-124). كل سؤال فيه عميل واحد على الأقل دوره يلخبط (Clove تنلعب كأنها Duelist وهي Controller، Deadlock وVyse من الجدد، Gekko وTejo). الأدوار من بنك موثّق من بيانات اللعبة (قائمة العملاء الرسمية) مثبّت على Patch، ولا يُكتب دور من الذاكرة (D-006). يختلف عن «القدرة لمين؟» (أسماء قدرات) وعن «اعرف الصوت» (صوت ألتمت في المرحلة).",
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
          "brief": "ثلاثة عملاء من دور واحد وواحد من دور ثاني؛ السؤال «مين فيهم مو <الدور>؟» والإجابة العميل الدخيل."
        },
        {
          "key": "pick-the-role",
          "name": "مين من الدور",
          "brief": "ثلاثة عملاء من دور واحد وواحد من دور ثاني؛ السؤال «مين فيهم <الدور الثاني>؟» والإجابة العميل الوحيد من هالدور."
        }
      ],
      "status": "paused",
      "pausedReason": "مقترح 2026-12-12 (docs/content/scopes/video-games/LOCKED_CHALLENGES_DESIGN.md): بانتظار موافقة المالك. تحتاج بنك أدوار موثّق من قائمة العملاء الرسمية مثبّت على Patch.",
      "evidenceType": "none",
      "capacity": 20
    },
    {
      "familyKey": "ability-owner",
      "name": "القدرة لمين؟",
      "description": "اسم قدرة عادية أو مميزة (Signature) لعميل كما هو في اللعبة؛ تحديد العميل صاحبها، أو القدرة الدخيلة بين أربع قدرات. الألتمت مستبعد هنا لأنه مكان «اعرف الصوت» في المرحلة (D-133).",
      "playerSolve": "اسم القدرة يُكتب بالإنجليزي حرفيًا كما في اللعبة (D-124)، والسؤال «هالقدرة لأي عميل؟». الخيارات الأربعة عملاء من نفس الدور. ممنوع اسم قدرة فيه اسم العميل، وممنوع القدرات اللي يعرفها كل أحد (Tailwind لـJett، Updraft). الأسماء من بنك موثّق مثبّت على Patch، لأن Riot تغيّر القدرات: Patch 11.10 بدّل Cascade حق Harbor بـStorm Surge. لا يُكتب اسم قدرة من الذاكرة (D-006).",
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
          "key": "ability-name",
          "name": "اسم القدرة",
          "brief": "اسم قدرة عادية أو مميزة؛ السؤال «هالقدرة لأي عميل؟» والإجابة اسم العميل."
        },
        {
          "key": "odd-ability",
          "name": "القدرة الدخيلة",
          "brief": "أربع قدرات بأسمائها، ثلاث لعميل واحد وواحدة لعميل ثاني من نفس الدور؛ السؤال «أي قدرة مو حق <العميل>؟» والإجابة القدرة الدخيلة."
        }
      ],
      "status": "paused",
      "pausedReason": "مقترح 2026-12-12 (docs/content/scopes/video-games/LOCKED_CHALLENGES_DESIGN.md): بانتظار موافقة المالك. تحتاج بنك قدرات موثّق من بيانات اللعبة مثبّت على Patch.",
      "evidenceType": "none",
      "capacity": 50
    }
  ]
}
```
