# Scope Knowledge Profile: valorant

## Identity / Boundaries
تُستخدم حدود السكوب المحددة في `SCOPE.md`.

## Source and Version Discipline
الأسئلة من اللعبة المنشورة فقط؛ تُثبّت النسخة أو التحديث عند تغير الحقيقة، وتُراجع الوسائط وحقوقها قبل التوليد.


## Machine-Readable Family Catalog

هذه العوائل والزوايا من تصميم عوائل فيديو قيمز المعتمد بتاريخ 2026-12-02. كل عائلة هنا ملك لهذا السكوب؛ المشتركة مكررة في سكوباتها المقصودة. `status: paused` يعني أن زاوية الوسائط معتمدة تصميميًا وتنتظر أصلًا مرخّصًا ومسار عرض صالحًا، ولا تُعرض للمولد حاليًا. عوائل الأرقام غير المعلّقة مؤهلة لمين أقرب بعد تثبيت الجزء/الإصدار والتوثيق. اقرأ خصمك: `wrong-role` و`ability-owner`، نصّيتان بلا صورة، وكل سؤال من bank موثّق من صفحات العملاء الرسمية وملفات اللعبة (release-13.11، content-sources/video-games/valorant/agents.json؛ قرار المالك 2026-12-12).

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
      "description": "لقطة من ممر أو موقع أو Callout؛ تحديد اسم الموقع/الخريطة بس الأماكن اللي تنعرف من نظرة، والمعلم نفسه يملأ الصورة.",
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
      "description": "جملة الألتمت اللي يسمعها الخصم لما العميل يفعّل الألتمت، والسؤال «الألتمت هذا لأي عميل؟». الإجابة اسم العميل، لا اسم القدرة (D-133، مثل أوفرواتش D-130). بس الأصوات المشهورة اللي يعرفها أي لاعب، والمقطع واضح بدون موسيقى ولا كلام فوقه.",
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
      "description": "أيقونة قدرة أو صورة عميل أو سلاح؛ السؤال على الشيء الظاهر كل سؤال عن نوع واحد مكتوب في السؤال: «وش هالسلاح؟» أو «مين هالشخصية؟» أو «وش هالقدرة؟». ممنوع «وش هذا؟».",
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
      "description": "ضرر أسلحة وقدرات، مدى، مدة، تكلفة وأرقام موثقة للباتش بس الأرقام اللي عاشها اللاعب وهو يلعب. ممنوع عدد التروفيات والغربان والمقتنيات والإنجازات.",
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
      "description": "مقطع صوتي قصير (3–8 ثوانٍ) من فالورانت، ويقلّده اللاعبون بالتسجيل ويحكم الذكاء الاصطناعي الأقرب للنبرة والأداء (0–100%). جمل الألتمت ممتعة للتقليد (مثل ألتمت Jett أو Phoenix أو Sova). (D-129، D-134). بس الأصوات الواضحة: صوت الشخصية لحاله بدون موسيقى ولا طلقات.",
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
      "description": "تُعرض لقطة أصلية من فالورانت فيها الشخصية أو العنصر المطلوب بالألوان 3 ثوانٍ ثم تتحول أبيض وأسود، ويختار اللاعبون درجة لون قطعة واضحة ومشبّعة على دائرة الألوان 0..360°. القطعة لون مميز لعميل أو قدرته (مثل سموم Viper الخضراء، أو نار Phoenix البرتقالية، أو كهرباء Neon الزرقاء، أو جدار Sage). ممنوع الأسود والأبيض والرمادي والبني الباهت، وممنوع ذكر اسم اللون في السؤال. الصورة يجيبها المحرك، لا رسمة ولا جسم عام (بالون أو هدية أو مظلة)، والسؤال يسمّي القطعة في الصورة مثل «تذكّر لون بدلة هذا البطل». المحرك يقيس درجة اللون من الصورة المجلوبة (D-134، مثل الأنمي). اختر صورة رسمية إضاءتها واضحة، والقطعة المطلوبة كبيرة ولونها واحد.",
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
      "playerSolve": "أربعة عملاء والسؤال عن دورهم كما يظهر في شاشة اختيار العميل. الخيارات أسماء العملاء بالإنجليزي كما في اللعبة (D-124). كل سؤال فيه عميل واحد على الأقل دوره يلخبط (Clove تنلعب كأنها Duelist وهي Controller، Deadlock وVyse من الجدد، Gekko وTejo). السؤال والخيارات من bank بالحرف: الأدوار موثّقة من صفحات العملاء الرسمية وملفات اللعبة (release-13.11)، ولا يُكتب دور من الذاكرة (D-006)، وممنوع أي مجموعة عملاء مو في البنك. يختلف عن «القدرة لمين؟» (أسماء قدرات) وعن «اعرف الصوت» (صوت ألتمت في المرحلة).",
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
      "status": "active",
      "evidenceType": "none",
      "capacity": 20,
      "bank": [
        {
          "key": "odd-one-out-clove-iso-neon-yoru",
          "variant": "odd-one-out",
          "brief": "Clove Controller، وIso، Neon وYoru Duelists (صفحات العملاء الرسمية، release-13.11)",
          "subject": [
            "Clove",
            "Iso",
            "Neon",
            "Yoru"
          ],
          "readings": [
            {
              "source": "VALORANT official agent page: Clove",
              "url": "https://playvalorant.com/en-us/agents/clove/",
              "quote": "ROLE Controller"
            },
            {
              "source": "VALORANT official agent page: Iso",
              "url": "https://playvalorant.com/en-us/agents/iso/",
              "quote": "ROLE Duelist"
            },
            {
              "source": "VALORANT official agent page: Neon",
              "url": "https://playvalorant.com/en-us/agents/neon/",
              "quote": "ROLE Duelist"
            },
            {
              "source": "VALORANT official agent page: Yoru",
              "url": "https://playvalorant.com/en-us/agents/yoru/",
              "quote": "ROLE Duelist"
            }
          ],
          "prompt": "مين فيهم مو Duelist؟",
          "options": [
            "Clove",
            "Iso",
            "Neon",
            "Yoru"
          ],
          "reasons": [
            "Iso يرمي جدار Contingency ويتدرّع بـDouble Tap، فيبان دور ثاني",
            "Neon ترمي جدارين Fast Lane يحجبون الرؤية مثل دخان الـController",
            "Yoru يخدع بـFakeout ويكشف، فيبان Initiator"
          ]
        },
        {
          "key": "odd-one-out-viper-killjoy-deadlock-veto",
          "variant": "odd-one-out",
          "brief": "Viper Controller، وKilljoy، Deadlock وVeto Sentinels (صفحات العملاء الرسمية، release-13.11)",
          "subject": [
            "Viper",
            "Killjoy",
            "Deadlock",
            "Veto"
          ],
          "readings": [
            {
              "source": "VALORANT official agent page: Viper",
              "url": "https://playvalorant.com/en-us/agents/viper/",
              "quote": "ROLE Controller"
            },
            {
              "source": "VALORANT official agent page: Killjoy",
              "url": "https://playvalorant.com/en-us/agents/killjoy/",
              "quote": "ROLE Sentinel"
            },
            {
              "source": "VALORANT official agent page: Deadlock",
              "url": "https://playvalorant.com/en-us/agents/deadlock/",
              "quote": "ROLE Sentinel"
            },
            {
              "source": "VALORANT official agent page: Veto",
              "url": "https://playvalorant.com/en-us/agents/veto/",
              "quote": "ROLE Sentinel"
            }
          ],
          "prompt": "مين فيهم مو Sentinel؟",
          "options": [
            "Viper",
            "Killjoy",
            "Deadlock",
            "Veto"
          ],
          "reasons": [
            "Killjoy تقتل بـTurret وNanoswarm، فتبان هجومية",
            "Deadlock تسكّر الممر بـBarrier Mesh، والجدار يذكّر بأدوات الـController",
            "Veto يدمّر أدوات الخصم بـInterceptor، فيبان Initiator"
          ]
        },
        {
          "key": "odd-one-out-cypher-skye-breach-kay-o",
          "variant": "odd-one-out",
          "brief": "Cypher Sentinel، وSkye، Breach وKAY/O Initiators (صفحات العملاء الرسمية، release-13.11)",
          "subject": [
            "Cypher",
            "Skye",
            "Breach",
            "KAY/O"
          ],
          "readings": [
            {
              "source": "VALORANT official agent page: Cypher",
              "url": "https://playvalorant.com/en-us/agents/cypher/",
              "quote": "ROLE Sentinel"
            },
            {
              "source": "VALORANT official agent page: Skye",
              "url": "https://playvalorant.com/en-us/agents/skye/",
              "quote": "ROLE Initiator"
            },
            {
              "source": "VALORANT official agent page: Breach",
              "url": "https://playvalorant.com/en-us/agents/breach/",
              "quote": "ROLE Initiator"
            },
            {
              "source": "VALORANT official agent page: KAY/O",
              "url": "https://playvalorant.com/en-us/agents/kay-o/",
              "quote": "ROLE Initiator"
            }
          ],
          "prompt": "مين فيهم مو Initiator؟",
          "options": [
            "Cypher",
            "Skye",
            "Breach",
            "KAY/O"
          ],
          "reasons": [
            "Skye قدراتها مخلوقات وعلاج، شكلها ما يشبه بقية الـInitiators",
            "Breach يفتح الموقع بالهزات ويقتل بـAftershock، فيبان Duelist",
            "KAY/O يرمي FRAG/ment يقتل، فيبان Duelist"
          ]
        },
        {
          "key": "odd-one-out-sova-brimstone-harbor-miks",
          "variant": "odd-one-out",
          "brief": "Sova Initiator، وBrimstone، Harbor وMiks Controllers (صفحات العملاء الرسمية، release-13.11)",
          "subject": [
            "Sova",
            "Brimstone",
            "Harbor",
            "Miks"
          ],
          "readings": [
            {
              "source": "VALORANT official agent page: Sova",
              "url": "https://playvalorant.com/en-us/agents/sova/",
              "quote": "ROLE Initiator"
            },
            {
              "source": "VALORANT official agent page: Brimstone",
              "url": "https://playvalorant.com/en-us/agents/brimstone/",
              "quote": "ROLE Controller"
            },
            {
              "source": "VALORANT official agent page: Harbor",
              "url": "https://playvalorant.com/en-us/agents/harbor/",
              "quote": "ROLE Controller"
            },
            {
              "source": "VALORANT official agent page: Miks",
              "url": "https://playvalorant.com/en-us/agents/miks/",
              "quote": "ROLE Controller"
            }
          ],
          "prompt": "مين فيهم مو Controller؟",
          "options": [
            "Sova",
            "Brimstone",
            "Harbor",
            "Miks"
          ],
          "reasons": [
            "Brimstone يضرب من الخريطة مثل Initiator",
            "Harbor يرمي جدران موية أكثر من دخان، فيبان دور ثاني",
            "Miks يعالج بـM-pulse ويسرّع زميله بـHarmonize، فيبان دعم مو Controller"
          ]
        },
        {
          "key": "odd-one-out-skye-sage-killjoy-vyse",
          "variant": "odd-one-out",
          "brief": "Skye Initiator، وSage، Killjoy وVyse Sentinels (صفحات العملاء الرسمية، release-13.11)",
          "subject": [
            "Skye",
            "Sage",
            "Killjoy",
            "Vyse"
          ],
          "readings": [
            {
              "source": "VALORANT official agent page: Skye",
              "url": "https://playvalorant.com/en-us/agents/skye/",
              "quote": "ROLE Initiator"
            },
            {
              "source": "VALORANT official agent page: Sage",
              "url": "https://playvalorant.com/en-us/agents/sage/",
              "quote": "ROLE Sentinel"
            },
            {
              "source": "VALORANT official agent page: Killjoy",
              "url": "https://playvalorant.com/en-us/agents/killjoy/",
              "quote": "ROLE Sentinel"
            },
            {
              "source": "VALORANT official agent page: Vyse",
              "url": "https://playvalorant.com/en-us/agents/vyse/",
              "quote": "ROLE Sentinel"
            }
          ],
          "prompt": "مين فيهم مو Sentinel؟",
          "options": [
            "Skye",
            "Sage",
            "Killjoy",
            "Vyse"
          ],
          "reasons": [
            "Sage تعالج مثل Skye، فاللي يخلط بينهم يحسب Sage هي الدخيلة",
            "Killjoy تكشف الأعداء بـAlarmbot وTurret، فتبان Initiator",
            "Vyse تفلّش بـArc Rose، والفلاش شغل الـInitiator عادةً"
          ]
        },
        {
          "key": "odd-one-out-chamber-jett-reyna-waylay",
          "variant": "odd-one-out",
          "brief": "Chamber Sentinel، وJett، Reyna وWaylay Duelists (صفحات العملاء الرسمية، release-13.11)",
          "subject": [
            "Chamber",
            "Jett",
            "Reyna",
            "Waylay"
          ],
          "readings": [
            {
              "source": "VALORANT official agent page: Chamber",
              "url": "https://playvalorant.com/en-us/agents/chamber/",
              "quote": "ROLE Sentinel"
            },
            {
              "source": "VALORANT official agent page: Jett",
              "url": "https://playvalorant.com/en-us/agents/jett/",
              "quote": "ROLE Duelist"
            },
            {
              "source": "VALORANT official agent page: Reyna",
              "url": "https://playvalorant.com/en-us/agents/reyna/",
              "quote": "ROLE Duelist"
            },
            {
              "source": "VALORANT official agent page: Waylay",
              "url": "https://playvalorant.com/en-us/agents/waylay/",
              "quote": "ROLE Duelist"
            }
          ],
          "prompt": "مين فيهم مو Duelist؟",
          "options": [
            "Chamber",
            "Jett",
            "Reyna",
            "Waylay"
          ],
          "reasons": [
            "Jett تلعب الأوبريتر مثل Chamber، فيحسبونها هي اللي من دور ثاني",
            "Reyna ترجع صحتها بـDevour، فتبان دور ثاني",
            "Waylay تحط علامة Refract وترجع لها، فتبان تلعب دفاع"
          ]
        },
        {
          "key": "odd-one-out-hush-fade-gekko-breach",
          "variant": "odd-one-out",
          "brief": "Hush Duelist، وFade، Gekko وBreach Initiators (صفحات العملاء الرسمية، release-13.11)",
          "subject": [
            "Hush",
            "Fade",
            "Gekko",
            "Breach"
          ],
          "readings": [
            {
              "source": "VALORANT official agent page: Hush",
              "url": "https://playvalorant.com/en-us/agents/hush/",
              "quote": "ROLE Duelist"
            },
            {
              "source": "VALORANT official agent page: Fade",
              "url": "https://playvalorant.com/en-us/agents/fade/",
              "quote": "ROLE Initiator"
            },
            {
              "source": "VALORANT official agent page: Gekko",
              "url": "https://playvalorant.com/en-us/agents/gekko/",
              "quote": "ROLE Initiator"
            },
            {
              "source": "VALORANT official agent page: Breach",
              "url": "https://playvalorant.com/en-us/agents/breach/",
              "quote": "ROLE Initiator"
            }
          ],
          "prompt": "مين فيهم مو Initiator؟",
          "options": [
            "Hush",
            "Fade",
            "Gekko",
            "Breach"
          ],
          "reasons": [
            "Fade تمسك الأعداء بـSeize مثل GravNet حق Deadlock، فتبان Sentinel",
            "Gekko مخلوقاته تزرع السبايك وتفكّه، فيبان دور ثاني",
            "Breach يفلّش بـFlashpoint مثل Flashbulb حق Hush، فيبان Duelist"
          ]
        },
        {
          "key": "odd-one-out-sage-astra-omen-brimstone",
          "variant": "odd-one-out",
          "brief": "Sage Sentinel، وAstra، Omen وBrimstone Controllers (صفحات العملاء الرسمية، release-13.11)",
          "subject": [
            "Sage",
            "Astra",
            "Omen",
            "Brimstone"
          ],
          "readings": [
            {
              "source": "VALORANT official agent page: Sage",
              "url": "https://playvalorant.com/en-us/agents/sage/",
              "quote": "ROLE Sentinel"
            },
            {
              "source": "VALORANT official agent page: Astra",
              "url": "https://playvalorant.com/en-us/agents/astra/",
              "quote": "ROLE Controller"
            },
            {
              "source": "VALORANT official agent page: Omen",
              "url": "https://playvalorant.com/en-us/agents/omen/",
              "quote": "ROLE Controller"
            },
            {
              "source": "VALORANT official agent page: Brimstone",
              "url": "https://playvalorant.com/en-us/agents/brimstone/",
              "quote": "ROLE Controller"
            }
          ],
          "prompt": "مين فيهم مو Controller؟",
          "options": [
            "Sage",
            "Astra",
            "Omen",
            "Brimstone"
          ],
          "reasons": [
            "Astra تشتغل من Astral Form على الخريطة كلها، فتبان غير",
            "Omen ينتقل بـShrouded Step ويهاجم، فيبان Duelist",
            "Brimstone يرمي Stim Beacon يسرّع الفريق، فيبان دعم"
          ]
        },
        {
          "key": "odd-one-out-kay-o-cypher-deadlock-veto",
          "variant": "odd-one-out",
          "brief": "KAY/O Initiator، وCypher، Deadlock وVeto Sentinels (صفحات العملاء الرسمية، release-13.11)",
          "subject": [
            "KAY/O",
            "Cypher",
            "Deadlock",
            "Veto"
          ],
          "readings": [
            {
              "source": "VALORANT official agent page: KAY/O",
              "url": "https://playvalorant.com/en-us/agents/kay-o/",
              "quote": "ROLE Initiator"
            },
            {
              "source": "VALORANT official agent page: Cypher",
              "url": "https://playvalorant.com/en-us/agents/cypher/",
              "quote": "ROLE Sentinel"
            },
            {
              "source": "VALORANT official agent page: Deadlock",
              "url": "https://playvalorant.com/en-us/agents/deadlock/",
              "quote": "ROLE Sentinel"
            },
            {
              "source": "VALORANT official agent page: Veto",
              "url": "https://playvalorant.com/en-us/agents/veto/",
              "quote": "ROLE Sentinel"
            }
          ],
          "prompt": "مين فيهم مو Sentinel؟",
          "options": [
            "KAY/O",
            "Cypher",
            "Deadlock",
            "Veto"
          ],
          "reasons": [
            "Cypher يجمع معلومات بـSpycam مثل الـInitiator",
            "Deadlock توقف الهجوم بالجدار والشبكة، والجدد يحسبونها Controller",
            "Veto يدمّر أدوات الخصم مثل ما KAY/O يعطّلها"
          ]
        },
        {
          "key": "odd-one-out-iso-clove-miks-brimstone",
          "variant": "odd-one-out",
          "brief": "Iso Duelist، وClove، Miks وBrimstone Controllers (صفحات العملاء الرسمية، release-13.11)",
          "subject": [
            "Iso",
            "Clove",
            "Miks",
            "Brimstone"
          ],
          "readings": [
            {
              "source": "VALORANT official agent page: Iso",
              "url": "https://playvalorant.com/en-us/agents/iso/",
              "quote": "ROLE Duelist"
            },
            {
              "source": "VALORANT official agent page: Clove",
              "url": "https://playvalorant.com/en-us/agents/clove/",
              "quote": "ROLE Controller"
            },
            {
              "source": "VALORANT official agent page: Miks",
              "url": "https://playvalorant.com/en-us/agents/miks/",
              "quote": "ROLE Controller"
            },
            {
              "source": "VALORANT official agent page: Brimstone",
              "url": "https://playvalorant.com/en-us/agents/brimstone/",
              "quote": "ROLE Controller"
            }
          ],
          "prompt": "مين فيهم مو Controller؟",
          "options": [
            "Iso",
            "Clove",
            "Miks",
            "Brimstone"
          ],
          "reasons": [
            "Clove تقوم من الموت بـNot Dead Yet، شي ما يسويه أي Controller ثاني",
            "Miks يعالج بـM-pulse ويسرّع زميله بـHarmonize، فيبان دعم",
            "Brimstone يرمي Incendiary ويضرب Orbital Strike، شكله هجوم"
          ]
        },
        {
          "key": "pick-the-role-deadlock-kay-o-fade-skye",
          "variant": "pick-the-role",
          "brief": "Deadlock Sentinel، وKAY/O، Fade وSkye Initiators (صفحات العملاء الرسمية، release-13.11)",
          "subject": [
            "Deadlock",
            "KAY/O",
            "Fade",
            "Skye"
          ],
          "readings": [
            {
              "source": "VALORANT official agent page: Deadlock",
              "url": "https://playvalorant.com/en-us/agents/deadlock/",
              "quote": "ROLE Sentinel"
            },
            {
              "source": "VALORANT official agent page: KAY/O",
              "url": "https://playvalorant.com/en-us/agents/kay-o/",
              "quote": "ROLE Initiator"
            },
            {
              "source": "VALORANT official agent page: Fade",
              "url": "https://playvalorant.com/en-us/agents/fade/",
              "quote": "ROLE Initiator"
            },
            {
              "source": "VALORANT official agent page: Skye",
              "url": "https://playvalorant.com/en-us/agents/skye/",
              "quote": "ROLE Initiator"
            }
          ],
          "prompt": "مين فيهم Sentinel؟",
          "options": [
            "Deadlock",
            "KAY/O",
            "Fade",
            "Skye"
          ],
          "reasons": [
            "KAY/O روبوت يعطّل القدرات، فيبان Sentinel",
            "Fade تكشف وتراقب بـHaunt مثل كاميرا Cypher",
            "Skye تعالج، فيحسبونها Sentinel مثل Sage"
          ]
        },
        {
          "key": "pick-the-role-clove-iso-waylay-hush",
          "variant": "pick-the-role",
          "brief": "Clove Controller، وIso، Waylay وHush Duelists (صفحات العملاء الرسمية، release-13.11)",
          "subject": [
            "Clove",
            "Iso",
            "Waylay",
            "Hush"
          ],
          "readings": [
            {
              "source": "VALORANT official agent page: Clove",
              "url": "https://playvalorant.com/en-us/agents/clove/",
              "quote": "ROLE Controller"
            },
            {
              "source": "VALORANT official agent page: Iso",
              "url": "https://playvalorant.com/en-us/agents/iso/",
              "quote": "ROLE Duelist"
            },
            {
              "source": "VALORANT official agent page: Waylay",
              "url": "https://playvalorant.com/en-us/agents/waylay/",
              "quote": "ROLE Duelist"
            },
            {
              "source": "VALORANT official agent page: Hush",
              "url": "https://playvalorant.com/en-us/agents/hush/",
              "quote": "ROLE Duelist"
            }
          ],
          "prompt": "مين فيهم Controller؟",
          "options": [
            "Clove",
            "Iso",
            "Waylay",
            "Hush"
          ],
          "reasons": [
            "Iso يرمي جدار Contingency يحجب الرؤية مثل الدخان",
            "Waylay ترمي Saturate تعيق اللاعبين مثل أدوات الـController",
            "Hush تسحب الأعداء بـDisplacement وتتحكم بالمكان"
          ]
        },
        {
          "key": "pick-the-role-fade-deadlock-killjoy-cypher",
          "variant": "pick-the-role",
          "brief": "Fade Initiator، وDeadlock، Killjoy وCypher Sentinels (صفحات العملاء الرسمية، release-13.11)",
          "subject": [
            "Fade",
            "Deadlock",
            "Killjoy",
            "Cypher"
          ],
          "readings": [
            {
              "source": "VALORANT official agent page: Fade",
              "url": "https://playvalorant.com/en-us/agents/fade/",
              "quote": "ROLE Initiator"
            },
            {
              "source": "VALORANT official agent page: Deadlock",
              "url": "https://playvalorant.com/en-us/agents/deadlock/",
              "quote": "ROLE Sentinel"
            },
            {
              "source": "VALORANT official agent page: Killjoy",
              "url": "https://playvalorant.com/en-us/agents/killjoy/",
              "quote": "ROLE Sentinel"
            },
            {
              "source": "VALORANT official agent page: Cypher",
              "url": "https://playvalorant.com/en-us/agents/cypher/",
              "quote": "ROLE Sentinel"
            }
          ],
          "prompt": "مين فيهم Initiator؟",
          "options": [
            "Fade",
            "Deadlock",
            "Killjoy",
            "Cypher"
          ],
          "reasons": [
            "Deadlock تكشف بالصوت بـSonic Sensor وتدوّخ، شغل Initiator",
            "أدوات Killjoy تكشف الأعداء مثل شغل الـInitiator",
            "Cypher يجمع معلومات بالكاميرا مثل الـInitiator"
          ]
        },
        {
          "key": "pick-the-role-iso-chamber-killjoy-vyse",
          "variant": "pick-the-role",
          "brief": "Iso Duelist، وChamber، Killjoy وVyse Sentinels (صفحات العملاء الرسمية، release-13.11)",
          "subject": [
            "Iso",
            "Chamber",
            "Killjoy",
            "Vyse"
          ],
          "readings": [
            {
              "source": "VALORANT official agent page: Iso",
              "url": "https://playvalorant.com/en-us/agents/iso/",
              "quote": "ROLE Duelist"
            },
            {
              "source": "VALORANT official agent page: Chamber",
              "url": "https://playvalorant.com/en-us/agents/chamber/",
              "quote": "ROLE Sentinel"
            },
            {
              "source": "VALORANT official agent page: Killjoy",
              "url": "https://playvalorant.com/en-us/agents/killjoy/",
              "quote": "ROLE Sentinel"
            },
            {
              "source": "VALORANT official agent page: Vyse",
              "url": "https://playvalorant.com/en-us/agents/vyse/",
              "quote": "ROLE Sentinel"
            }
          ],
          "prompt": "مين فيهم Duelist؟",
          "options": [
            "Iso",
            "Chamber",
            "Killjoy",
            "Vyse"
          ],
          "reasons": [
            "Chamber يلعب دور Duelist بالأوبريتر، بس هو Sentinel",
            "Killjoy تقتل بـNanoswarm والـTurret، فتبان هجومية",
            "Vyse تفلّش بـArc Rose مثل الـDuelists"
          ]
        },
        {
          "key": "pick-the-role-vyse-iso-waylay-raze",
          "variant": "pick-the-role",
          "brief": "Vyse Sentinel، وIso، Waylay وRaze Duelists (صفحات العملاء الرسمية، release-13.11)",
          "subject": [
            "Vyse",
            "Iso",
            "Waylay",
            "Raze"
          ],
          "readings": [
            {
              "source": "VALORANT official agent page: Vyse",
              "url": "https://playvalorant.com/en-us/agents/vyse/",
              "quote": "ROLE Sentinel"
            },
            {
              "source": "VALORANT official agent page: Iso",
              "url": "https://playvalorant.com/en-us/agents/iso/",
              "quote": "ROLE Duelist"
            },
            {
              "source": "VALORANT official agent page: Waylay",
              "url": "https://playvalorant.com/en-us/agents/waylay/",
              "quote": "ROLE Duelist"
            },
            {
              "source": "VALORANT official agent page: Raze",
              "url": "https://playvalorant.com/en-us/agents/raze/",
              "quote": "ROLE Duelist"
            }
          ],
          "prompt": "مين فيهم Sentinel؟",
          "options": [
            "Vyse",
            "Iso",
            "Waylay",
            "Raze"
          ],
          "reasons": [
            "Iso يتدرّع بـDouble Tap ويرمي جدار، شغل دفاعي",
            "Waylay تحط علامة Refract وترجع لها، فتبان تحمي مكان",
            "Raze تحط Boom Bot يدوّر على الأعداء، يشبه أدوات الـSentinel"
          ]
        },
        {
          "key": "pick-the-role-viper-cypher-killjoy-sage",
          "variant": "pick-the-role",
          "brief": "Viper Controller، وCypher، Killjoy وSage Sentinels (صفحات العملاء الرسمية، release-13.11)",
          "subject": [
            "Viper",
            "Cypher",
            "Killjoy",
            "Sage"
          ],
          "readings": [
            {
              "source": "VALORANT official agent page: Viper",
              "url": "https://playvalorant.com/en-us/agents/viper/",
              "quote": "ROLE Controller"
            },
            {
              "source": "VALORANT official agent page: Cypher",
              "url": "https://playvalorant.com/en-us/agents/cypher/",
              "quote": "ROLE Sentinel"
            },
            {
              "source": "VALORANT official agent page: Killjoy",
              "url": "https://playvalorant.com/en-us/agents/killjoy/",
              "quote": "ROLE Sentinel"
            },
            {
              "source": "VALORANT official agent page: Sage",
              "url": "https://playvalorant.com/en-us/agents/sage/",
              "quote": "ROLE Sentinel"
            }
          ],
          "prompt": "مين فيهم Controller؟",
          "options": [
            "Viper",
            "Cypher",
            "Killjoy",
            "Sage"
          ],
          "reasons": [
            "Cypher يسدّ الممر بـCyber Cage، والقفص يحجب الرؤية مثل الدخان",
            "Killjoy تقفل الموقع بأدواتها مثل Viper في الدفاع",
            "Sage تسدّ الطريق بجدار Barrier Orb"
          ]
        },
        {
          "key": "pick-the-role-tejo-brimstone-astra-omen",
          "variant": "pick-the-role",
          "brief": "Tejo Initiator، وBrimstone، Astra وOmen Controllers (صفحات العملاء الرسمية، release-13.11)",
          "subject": [
            "Tejo",
            "Brimstone",
            "Astra",
            "Omen"
          ],
          "readings": [
            {
              "source": "VALORANT official agent page: Tejo",
              "url": "https://playvalorant.com/en-us/agents/tejo/",
              "quote": "ROLE Initiator"
            },
            {
              "source": "VALORANT official agent page: Brimstone",
              "url": "https://playvalorant.com/en-us/agents/brimstone/",
              "quote": "ROLE Controller"
            },
            {
              "source": "VALORANT official agent page: Astra",
              "url": "https://playvalorant.com/en-us/agents/astra/",
              "quote": "ROLE Controller"
            },
            {
              "source": "VALORANT official agent page: Omen",
              "url": "https://playvalorant.com/en-us/agents/omen/",
              "quote": "ROLE Controller"
            }
          ],
          "prompt": "مين فيهم Initiator؟",
          "options": [
            "Tejo",
            "Brimstone",
            "Astra",
            "Omen"
          ],
          "reasons": [
            "Brimstone يضرب من الخريطة مثل صواريخ Tejo",
            "Astra تحط نجومها من خريطة كبيرة مثل Guided Salvo",
            "Omen يعمي بـParanoia مثل فلاش الـInitiator"
          ]
        },
        {
          "key": "pick-the-role-waylay-gekko-fade-breach",
          "variant": "pick-the-role",
          "brief": "Waylay Duelist، وGekko، Fade وBreach Initiators (صفحات العملاء الرسمية، release-13.11)",
          "subject": [
            "Waylay",
            "Gekko",
            "Fade",
            "Breach"
          ],
          "readings": [
            {
              "source": "VALORANT official agent page: Waylay",
              "url": "https://playvalorant.com/en-us/agents/waylay/",
              "quote": "ROLE Duelist"
            },
            {
              "source": "VALORANT official agent page: Gekko",
              "url": "https://playvalorant.com/en-us/agents/gekko/",
              "quote": "ROLE Initiator"
            },
            {
              "source": "VALORANT official agent page: Fade",
              "url": "https://playvalorant.com/en-us/agents/fade/",
              "quote": "ROLE Initiator"
            },
            {
              "source": "VALORANT official agent page: Breach",
              "url": "https://playvalorant.com/en-us/agents/breach/",
              "quote": "ROLE Initiator"
            }
          ],
          "prompt": "مين فيهم Duelist؟",
          "options": [
            "Waylay",
            "Gekko",
            "Fade",
            "Breach"
          ],
          "reasons": [
            "Gekko يهجم مع مخلوقاته في الصف الأول",
            "Fade تطارد الأعداء بـProwler",
            "Breach يدخل الموقع ويضرب بالهزات"
          ]
        },
        {
          "key": "pick-the-role-veto-hush-phoenix-yoru",
          "variant": "pick-the-role",
          "brief": "Veto Sentinel، وHush، Phoenix وYoru Duelists (صفحات العملاء الرسمية، release-13.11)",
          "subject": [
            "Veto",
            "Hush",
            "Phoenix",
            "Yoru"
          ],
          "readings": [
            {
              "source": "VALORANT official agent page: Veto",
              "url": "https://playvalorant.com/en-us/agents/veto/",
              "quote": "ROLE Sentinel"
            },
            {
              "source": "VALORANT official agent page: Hush",
              "url": "https://playvalorant.com/en-us/agents/hush/",
              "quote": "ROLE Duelist"
            },
            {
              "source": "VALORANT official agent page: Phoenix",
              "url": "https://playvalorant.com/en-us/agents/phoenix/",
              "quote": "ROLE Duelist"
            },
            {
              "source": "VALORANT official agent page: Yoru",
              "url": "https://playvalorant.com/en-us/agents/yoru/",
              "quote": "ROLE Duelist"
            }
          ],
          "prompt": "مين فيهم Sentinel؟",
          "options": [
            "Veto",
            "Hush",
            "Phoenix",
            "Yoru"
          ],
          "reasons": [
            "Hush من الأحدث وتسحب الأعداء بـDisplacement، فيحسبونها Sentinel",
            "Phoenix يعالج نفسه ويحط جدار نار بـBlaze",
            "Yoru ينتقل بـGatecrash مثل Crosscut حق Veto"
          ]
        },
        {
          "key": "pick-the-role-miks-fade-tejo-gekko",
          "variant": "pick-the-role",
          "brief": "Miks Controller، وFade، Tejo وGekko Initiators (صفحات العملاء الرسمية، release-13.11)",
          "subject": [
            "Miks",
            "Fade",
            "Tejo",
            "Gekko"
          ],
          "readings": [
            {
              "source": "VALORANT official agent page: Miks",
              "url": "https://playvalorant.com/en-us/agents/miks/",
              "quote": "ROLE Controller"
            },
            {
              "source": "VALORANT official agent page: Fade",
              "url": "https://playvalorant.com/en-us/agents/fade/",
              "quote": "ROLE Initiator"
            },
            {
              "source": "VALORANT official agent page: Tejo",
              "url": "https://playvalorant.com/en-us/agents/tejo/",
              "quote": "ROLE Initiator"
            },
            {
              "source": "VALORANT official agent page: Gekko",
              "url": "https://playvalorant.com/en-us/agents/gekko/",
              "quote": "ROLE Initiator"
            }
          ],
          "prompt": "مين فيهم Controller؟",
          "options": [
            "Miks",
            "Fade",
            "Tejo",
            "Gekko"
          ],
          "reasons": [
            "Fade تحط Seize على منطقة وتقفلها",
            "Tejo يطلق صواريخ Guided Salvo من خريطة تكتيكية مثل الـController",
            "Gekko يرمي Mosh Pit ويقفل المكان، يشبه شغل الـController"
          ]
        }
      ]
    },
    {
      "familyKey": "ability-owner",
      "name": "القدرة لمين؟",
      "description": "اسم قدرة عادية أو مميزة (Signature) لعميل كما هو في اللعبة؛ تحديد العميل صاحبها، أو القدرة الدخيلة بين أربع قدرات. الألتمت مستبعد هنا لأنه مكان «اعرف الصوت» في المرحلة (D-133).",
      "playerSolve": "اسم القدرة يُكتب بالإنجليزي حرفيًا كما في اللعبة (D-124)، والسؤال «هالقدرة لأي عميل؟». الخيارات الأربعة عملاء من نفس الدور. ممنوع اسم قدرة فيه اسم العميل، وممنوع القدرات اللي يعرفها كل أحد (Tailwind لـJett، Updraft). السؤال والخيارات من bank بالحرف، موثّق من صفحات العملاء الرسمية وملفات اللعبة ومثبّت على release-13.11، لأن Riot تغيّر القدرات: Patch 11.10 بدّل Cascade حق Harbor بـStorm Surge. لا يُكتب اسم قدرة من الذاكرة (D-006)، وممنوع أي قدرة مو في البنك. مستبعد من البنك أيضًا: سموم Viper وHealing Orb وأسماء KAY/O بالشرطة (الاسم يكشف العميل).",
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
      "status": "active",
      "evidenceType": "none",
      "capacity": 38,
      "bank": [
        {
          "key": "name-curveball",
          "variant": "ability-name",
          "brief": "Curveball قدرة Phoenix (Duelist، الزر E)، والخيارات كلها Duelists (release-13.11)",
          "subject": [
            "Phoenix",
            "Curveball"
          ],
          "readings": [
            {
              "source": "VALORANT official agent page: Phoenix",
              "url": "https://playvalorant.com/en-us/agents/phoenix/",
              "quote": "CURVEBALL: EQUIP a flare orb that takes a curving path and detonates shortly after throwing."
            },
            {
              "source": "VALORANT game files (release-13.11, via valorant-api.com)",
              "url": "https://valorant-api.com/v1/agents?isPlayableCharacter=true",
              "quote": "Phoenix: \"displayName\": \"Curveball\""
            }
          ],
          "prompt": "Curveball لأي عميل؟",
          "options": [
            "Phoenix",
            "Yoru",
            "Reyna",
            "Hush"
          ],
          "reasons": [
            "Yoru عنده فلاش Blindside",
            "Reyna تعمي بـLeer",
            "Hush ترمي Flashbulb وتوجّهه بعد الرمي، يعني «ينعطف» مثل الاسم"
          ]
        },
        {
          "key": "name-paint-shells",
          "variant": "ability-name",
          "brief": "Paint Shells قدرة Raze (Duelist، الزر E)، والخيارات كلها Duelists (release-13.11)",
          "subject": [
            "Raze",
            "Paint Shells"
          ],
          "readings": [
            {
              "source": "VALORANT official agent page: Raze",
              "url": "https://playvalorant.com/en-us/agents/raze/",
              "quote": "PAINT SHELLS: EQUIP a cluster grenade."
            },
            {
              "source": "VALORANT game files (release-13.11, via valorant-api.com)",
              "url": "https://valorant-api.com/v1/agents?isPlayableCharacter=true",
              "quote": "Raze: \"displayName\": \"Paint Shells\""
            }
          ],
          "prompt": "Paint Shells لأي عميل؟",
          "options": [
            "Raze",
            "Neon",
            "Phoenix",
            "Hush"
          ],
          "reasons": [
            "Neon ترمي Relay Bolt يتفجّر بعد ما ينطّ",
            "Phoenix يرمي Hot Hands اللي تنفجر نار على الأرض",
            "Hush ترمي Displacement تتفجّر وتسحب اللاعبين"
          ]
        },
        {
          "key": "name-leer",
          "variant": "ability-name",
          "brief": "Leer قدرة Reyna (Duelist، الزر C)، والخيارات كلها Duelists (release-13.11)",
          "subject": [
            "Reyna",
            "Leer"
          ],
          "readings": [
            {
              "source": "VALORANT official agent page: Reyna",
              "url": "https://playvalorant.com/en-us/agents/reyna/",
              "quote": "LEER: EQUIP an ethereal destructible eye."
            },
            {
              "source": "VALORANT game files (release-13.11, via valorant-api.com)",
              "url": "https://valorant-api.com/v1/agents?isPlayableCharacter=true",
              "quote": "Reyna: \"displayName\": \"Leer\""
            }
          ],
          "prompt": "Leer لأي عميل؟",
          "options": [
            "Reyna",
            "Yoru",
            "Phoenix",
            "Hush"
          ],
          "reasons": [
            "Yoru يعمي بـBlindside",
            "Phoenix يعمي بـCurveball",
            "Hush تعمي بـFlashbulb"
          ]
        },
        {
          "key": "name-fast-lane",
          "variant": "ability-name",
          "brief": "Fast Lane قدرة Neon (Duelist، الزر C)، والخيارات كلها Duelists (release-13.11)",
          "subject": [
            "Neon",
            "Fast Lane"
          ],
          "readings": [
            {
              "source": "VALORANT official agent page: Neon",
              "url": "https://playvalorant.com/en-us/agents/neon/",
              "quote": "FAST LANE: FIRE two energy lines forward on the ground that extend a short distance or until they hit a surface."
            },
            {
              "source": "VALORANT game files (release-13.11, via valorant-api.com)",
              "url": "https://valorant-api.com/v1/agents?isPlayableCharacter=true",
              "quote": "Neon: \"displayName\": \"Fast Lane\""
            }
          ],
          "prompt": "Fast Lane لأي عميل؟",
          "options": [
            "Neon",
            "Iso",
            "Phoenix",
            "Waylay"
          ],
          "reasons": [
            "Iso يرمي جدار Contingency",
            "Phoenix يحط جدار نار بـBlaze",
            "Waylay تركض بسرعة الضوء بـLightspeed، والاسم يوحي بالسرعة"
          ]
        },
        {
          "key": "name-undercut",
          "variant": "ability-name",
          "brief": "Undercut قدرة Iso (Duelist، الزر Q)، والخيارات كلها Duelists (release-13.11)",
          "subject": [
            "Iso",
            "Undercut"
          ],
          "readings": [
            {
              "source": "VALORANT official agent page: Iso",
              "url": "https://playvalorant.com/en-us/agents/iso/",
              "quote": "UNDERCUT: EQUIP a molecular bolt."
            },
            {
              "source": "VALORANT game files (release-13.11, via valorant-api.com)",
              "url": "https://valorant-api.com/v1/agents?isPlayableCharacter=true",
              "quote": "Iso: \"displayName\": \"Undercut\""
            }
          ],
          "prompt": "Undercut لأي عميل؟",
          "options": [
            "Iso",
            "Neon",
            "Raze",
            "Waylay"
          ],
          "reasons": [
            "Neon تنزلق بـHigh Gear، والاسم يوحي بحركة من تحت",
            "Raze ترمي Blast Pack تحت الخصم وتفجّره",
            "Waylay ترمي Saturate تبطّئ اللاعبين"
          ]
        },
        {
          "key": "name-gatecrash",
          "variant": "ability-name",
          "brief": "Gatecrash قدرة Yoru (Duelist، الزر E)، والخيارات كلها Duelists (release-13.11)",
          "subject": [
            "Yoru",
            "Gatecrash"
          ],
          "readings": [
            {
              "source": "VALORANT official agent page: Yoru",
              "url": "https://playvalorant.com/en-us/agents/yoru/",
              "quote": "GATECRASH: EQUIP a rift tether FIRE to send the tether forward."
            },
            {
              "source": "VALORANT game files (release-13.11, via valorant-api.com)",
              "url": "https://valorant-api.com/v1/agents?isPlayableCharacter=true",
              "quote": "Yoru: \"displayName\": \"GATECRASH\""
            }
          ],
          "prompt": "Gatecrash لأي عميل؟",
          "options": [
            "Yoru",
            "Waylay",
            "Jett",
            "Neon"
          ],
          "reasons": [
            "Waylay ترجع لعلامتها بـRefract، انتقال مثل Gatecrash",
            "Jett تندفع بـTailwind، انتقال سريع مثل Gatecrash",
            "Neon تقتحم بسرعة High Gear"
          ]
        },
        {
          "key": "name-refract",
          "variant": "ability-name",
          "brief": "Refract قدرة Waylay (Duelist، الزر E)، والخيارات كلها Duelists (release-13.11)",
          "subject": [
            "Waylay",
            "Refract"
          ],
          "readings": [
            {
              "source": "VALORANT official agent page: Waylay",
              "url": "https://playvalorant.com/en-us/agents/waylay/",
              "quote": "Refract: INSTANTLY create a beacon of light on the floor."
            },
            {
              "source": "VALORANT game files (release-13.11, via valorant-api.com)",
              "url": "https://valorant-api.com/v1/agents?isPlayableCharacter=true",
              "quote": "Waylay: \"displayName\": \"Refract\""
            }
          ],
          "prompt": "Refract لأي عميل؟",
          "options": [
            "Waylay",
            "Yoru",
            "Jett",
            "Neon"
          ],
          "reasons": [
            "Yoru ينتقل لمكان حطّه قبل بـGatecrash، نفس الفكرة",
            "Jett تنط وتنسحب بسرعة",
            "Neon قدراتها كهرباء وسرعة، قريبة من فكرة الضوء"
          ]
        },
        {
          "key": "name-displacement",
          "variant": "ability-name",
          "brief": "Displacement قدرة Hush (Duelist، الزر E)، والخيارات كلها Duelists (release-13.11)",
          "subject": [
            "Hush",
            "Displacement"
          ],
          "readings": [
            {
              "source": "VALORANT official agent page: Hush",
              "url": "https://playvalorant.com/en-us/agents/hush/",
              "quote": "DISPLACEMENT: EQUIP Displacement."
            },
            {
              "source": "VALORANT game files (release-13.11, via valorant-api.com)",
              "url": "https://valorant-api.com/v1/agents?isPlayableCharacter=true",
              "quote": "Hush: \"displayName\": \"Displacement\""
            }
          ],
          "prompt": "Displacement لأي عميل؟",
          "options": [
            "Hush",
            "Waylay",
            "Yoru",
            "Iso"
          ],
          "reasons": [
            "Waylay تنتقل بـRefract، والاسم يوحي بالانتقال",
            "Yoru ينتقل بـGatecrash",
            "Iso يسحب الخصم لمبارزة بألتمته Kill Contract"
          ]
        },
        {
          "key": "name-flashpoint",
          "variant": "ability-name",
          "brief": "Flashpoint قدرة Breach (Initiator، الزر Q)، والخيارات كلها Initiators (release-13.11)",
          "subject": [
            "Breach",
            "Flashpoint"
          ],
          "readings": [
            {
              "source": "VALORANT official agent page: Breach",
              "url": "https://playvalorant.com/en-us/agents/breach/",
              "quote": "FLASHPOINT: EQUIP a blinding charge."
            },
            {
              "source": "VALORANT game files (release-13.11, via valorant-api.com)",
              "url": "https://valorant-api.com/v1/agents?isPlayableCharacter=true",
              "quote": "Breach: \"displayName\": \"Flashpoint\""
            }
          ],
          "prompt": "Flashpoint لأي عميل؟",
          "options": [
            "Breach",
            "Skye",
            "KAY/O",
            "Gekko"
          ],
          "reasons": [
            "Skye تعمي بـGuiding Light",
            "KAY/O يعمي بـFLASH/drive",
            "Gekko يعمي بـDizzy"
          ]
        },
        {
          "key": "name-prowler",
          "variant": "ability-name",
          "brief": "Prowler قدرة Fade (Initiator، الزر C)، والخيارات كلها Initiators (release-13.11)",
          "subject": [
            "Fade",
            "Prowler"
          ],
          "readings": [
            {
              "source": "VALORANT official agent page: Fade",
              "url": "https://playvalorant.com/en-us/agents/fade/",
              "quote": "PROWLER: EQUIP a Prowler."
            },
            {
              "source": "VALORANT game files (release-13.11, via valorant-api.com)",
              "url": "https://valorant-api.com/v1/agents?isPlayableCharacter=true",
              "quote": "Fade: \"displayName\": \"Prowler\""
            }
          ],
          "prompt": "Prowler لأي عميل؟",
          "options": [
            "Fade",
            "Gekko",
            "Skye",
            "Sova"
          ],
          "reasons": [
            "Gekko كل قدراته مخلوقات تطارد الأعداء",
            "Skye ترسل Trailblazer، مخلوق يطارد",
            "Sova يرسل Owl Drone يدوّر على الأعداء"
          ]
        },
        {
          "key": "name-wingman",
          "variant": "ability-name",
          "brief": "Wingman قدرة Gekko (Initiator، الزر Q)، والخيارات كلها Initiators (release-13.11)",
          "subject": [
            "Gekko",
            "Wingman"
          ],
          "readings": [
            {
              "source": "VALORANT official agent page: Gekko",
              "url": "https://playvalorant.com/en-us/agents/gekko/",
              "quote": "WINGMAN: EQUIP Wingman FIRE to send Wingman forward seeking enemies."
            },
            {
              "source": "VALORANT game files (release-13.11, via valorant-api.com)",
              "url": "https://valorant-api.com/v1/agents?isPlayableCharacter=true",
              "quote": "Gekko: \"displayName\": \"Wingman\""
            }
          ],
          "prompt": "Wingman لأي عميل؟",
          "options": [
            "Gekko",
            "Fade",
            "Skye",
            "Tejo"
          ],
          "reasons": [
            "Fade ترسل Prowler يطارد الأعداء",
            "Skye ترسل Trailblazer وGuiding Light، مخلوقات مثل Wingman",
            "Tejo يرسل Stealth Drone يكشف الأعداء"
          ]
        },
        {
          "key": "name-guiding-light",
          "variant": "ability-name",
          "brief": "Guiding Light قدرة Skye (Initiator، الزر E)، والخيارات كلها Initiators (release-13.11)",
          "subject": [
            "Skye",
            "Guiding Light"
          ],
          "readings": [
            {
              "source": "VALORANT official agent page: Skye",
              "url": "https://playvalorant.com/en-us/agents/skye/",
              "quote": "Guiding Light: EQUIP a hawk trinket."
            },
            {
              "source": "VALORANT game files (release-13.11, via valorant-api.com)",
              "url": "https://valorant-api.com/v1/agents?isPlayableCharacter=true",
              "quote": "Skye: \"displayName\": \"Guiding Light\""
            }
          ],
          "prompt": "Guiding Light لأي عميل؟",
          "options": [
            "Skye",
            "KAY/O",
            "Breach",
            "Gekko"
          ],
          "reasons": [
            "KAY/O يعمي بـFLASH/drive",
            "Breach يعمي من ورا الجدار بـFlashpoint",
            "Gekko يعمي بـDizzy"
          ]
        },
        {
          "key": "name-owl-drone",
          "variant": "ability-name",
          "brief": "Owl Drone قدرة Sova (Initiator، الزر C)، والخيارات كلها Initiators (release-13.11)",
          "subject": [
            "Sova",
            "Owl Drone"
          ],
          "readings": [
            {
              "source": "VALORANT official agent page: Sova",
              "url": "https://playvalorant.com/en-us/agents/sova/",
              "quote": "OWL DRONE: EQUIP an owl drone."
            },
            {
              "source": "VALORANT game files (release-13.11, via valorant-api.com)",
              "url": "https://valorant-api.com/v1/agents?isPlayableCharacter=true",
              "quote": "Sova: \"displayName\": \"Owl Drone\""
            }
          ],
          "prompt": "Owl Drone لأي عميل؟",
          "options": [
            "Sova",
            "Tejo",
            "Gekko",
            "Skye"
          ],
          "reasons": [
            "Tejo عنده درون اسمه Stealth Drone",
            "Gekko يرسل مخلوقات يتحكم فيها",
            "Skye تتحكم بـTrailblazer مثل الدرون"
          ]
        },
        {
          "key": "name-stealth-drone",
          "variant": "ability-name",
          "brief": "Stealth Drone قدرة Tejo (Initiator، الزر C)، والخيارات كلها Initiators (release-13.11)",
          "subject": [
            "Tejo",
            "Stealth Drone"
          ],
          "readings": [
            {
              "source": "VALORANT official agent page: Tejo",
              "url": "https://playvalorant.com/en-us/agents/tejo/",
              "quote": "Stealth Drone: EQUIP a stealth drone."
            },
            {
              "source": "VALORANT game files (release-13.11, via valorant-api.com)",
              "url": "https://valorant-api.com/v1/agents?isPlayableCharacter=true",
              "quote": "Tejo: \"displayName\": \"Stealth Drone\""
            }
          ],
          "prompt": "Stealth Drone لأي عميل؟",
          "options": [
            "Tejo",
            "Sova",
            "Fade",
            "Skye"
          ],
          "reasons": [
            "Sova عنده درون اسمه Owl Drone",
            "Fade تكشف الأعداء بـHaunt",
            "Skye تتحكم بـTrailblazer مثل الدرون"
          ]
        },
        {
          "key": "name-mosh-pit",
          "variant": "ability-name",
          "brief": "Mosh Pit قدرة Gekko (Initiator، الزر C)، والخيارات كلها Initiators (release-13.11)",
          "subject": [
            "Gekko",
            "Mosh Pit"
          ],
          "readings": [
            {
              "source": "VALORANT official agent page: Gekko",
              "url": "https://playvalorant.com/en-us/agents/gekko/",
              "quote": "MOSH PIT: EQUIP Mosh FIRE to throw Mosh like a grenade ALT FIRE to throw underhand."
            },
            {
              "source": "VALORANT game files (release-13.11, via valorant-api.com)",
              "url": "https://valorant-api.com/v1/agents?isPlayableCharacter=true",
              "quote": "Gekko: \"displayName\": \"Mosh Pit\""
            }
          ],
          "prompt": "Mosh Pit لأي عميل؟",
          "options": [
            "Gekko",
            "Tejo",
            "Breach",
            "Sova"
          ],
          "reasons": [
            "Tejo يضرب منطقة بـGuided Salvo",
            "Breach يضرب منطقة بـAftershock",
            "Sova يضرب منطقة بـShock Bolt"
          ]
        },
        {
          "key": "name-haunt",
          "variant": "ability-name",
          "brief": "Haunt قدرة Fade (Initiator، الزر E)، والخيارات كلها Initiators (release-13.11)",
          "subject": [
            "Fade",
            "Haunt"
          ],
          "readings": [
            {
              "source": "VALORANT official agent page: Fade",
              "url": "https://playvalorant.com/en-us/agents/fade/",
              "quote": "HAUNT: Equip a nightmarish entity."
            },
            {
              "source": "VALORANT game files (release-13.11, via valorant-api.com)",
              "url": "https://valorant-api.com/v1/agents?isPlayableCharacter=true",
              "quote": "Fade: \"displayName\": \"Haunt\""
            }
          ],
          "prompt": "Haunt لأي عميل؟",
          "options": [
            "Fade",
            "Sova",
            "Skye",
            "KAY/O"
          ],
          "reasons": [
            "Sova يكشف الأعداء بـRecon Bolt",
            "Skye تعرف مين انعمى من Guiding Light، فتكشف مكانهم",
            "KAY/O قدراته تكشف اللي تصيبه"
          ]
        },
        {
          "key": "name-gravity-well",
          "variant": "ability-name",
          "brief": "Gravity Well قدرة Astra (Controller، الزر C)، والخيارات كلها Controllers (release-13.11)",
          "subject": [
            "Astra",
            "Gravity Well"
          ],
          "readings": [
            {
              "source": "VALORANT official agent page: Astra",
              "url": "https://playvalorant.com/en-us/agents/astra/",
              "quote": "GRAVITY WELL: Place Stars in Astral Form (X) ACTIVATE a Star to form a Gravity Well."
            },
            {
              "source": "VALORANT game files (release-13.11, via valorant-api.com)",
              "url": "https://valorant-api.com/v1/agents?isPlayableCharacter=true",
              "quote": "Astra: \"displayName\": \"Gravity Well\""
            }
          ],
          "prompt": "Gravity Well لأي عميل؟",
          "options": [
            "Astra",
            "Omen",
            "Viper",
            "Clove"
          ],
          "reasons": [
            "Omen عنده قدرات ظلام وانتقال تشبه الفضاء",
            "Viper تحط شي على الأرض يأثّر على اللي حوله",
            "Clove قدراتها فيها سحب وضعف للأعداء"
          ]
        },
        {
          "key": "name-nova-pulse",
          "variant": "ability-name",
          "brief": "Nova Pulse قدرة Astra (Controller، الزر Q)، والخيارات كلها Controllers (release-13.11)",
          "subject": [
            "Astra",
            "Nova Pulse"
          ],
          "readings": [
            {
              "source": "VALORANT official agent page: Astra",
              "url": "https://playvalorant.com/en-us/agents/astra/",
              "quote": "NOVA PULSE: Place Stars in Astral Form."
            },
            {
              "source": "VALORANT game files (release-13.11, via valorant-api.com)",
              "url": "https://valorant-api.com/v1/agents?isPlayableCharacter=true",
              "quote": "Astra: \"displayName\": \"Nova Pulse\""
            }
          ],
          "prompt": "Nova Pulse لأي عميل؟",
          "options": [
            "Astra",
            "Miks",
            "Harbor",
            "Brimstone"
          ],
          "reasons": [
            "Miks يرمي M-pulse، نفس كلمة pulse",
            "Harbor يرمي Storm Surge تتفجّر على الأرض",
            "Brimstone يرمي Stim Beacon على الأرض يأثّر على اللي حوله"
          ]
        },
        {
          "key": "name-stim-beacon",
          "variant": "ability-name",
          "brief": "Stim Beacon قدرة Brimstone (Controller، الزر C)، والخيارات كلها Controllers (release-13.11)",
          "subject": [
            "Brimstone",
            "Stim Beacon"
          ],
          "readings": [
            {
              "source": "VALORANT official agent page: Brimstone",
              "url": "https://playvalorant.com/en-us/agents/brimstone/",
              "quote": "STIM BEACON: EQUIP a stim beacon."
            },
            {
              "source": "VALORANT game files (release-13.11, via valorant-api.com)",
              "url": "https://valorant-api.com/v1/agents?isPlayableCharacter=true",
              "quote": "Brimstone: \"displayName\": \"Stim Beacon\""
            }
          ],
          "prompt": "Stim Beacon لأي عميل؟",
          "options": [
            "Brimstone",
            "Miks",
            "Clove",
            "Astra"
          ],
          "reasons": [
            "Miks يعطي زميله combat stim بـHarmonize",
            "Clove تاخذ haste بـPick-Me-Up",
            "Astra تحط نجومها على الأرض مثل البيكن"
          ]
        },
        {
          "key": "name-ruse",
          "variant": "ability-name",
          "brief": "Ruse قدرة Clove (Controller، الزر E)، والخيارات كلها Controllers (release-13.11)",
          "subject": [
            "Clove",
            "Ruse"
          ],
          "readings": [
            {
              "source": "VALORANT official agent page: Clove",
              "url": "https://playvalorant.com/en-us/agents/clove/",
              "quote": "Ruse: EQUIP to view the battlefield."
            },
            {
              "source": "VALORANT game files (release-13.11, via valorant-api.com)",
              "url": "https://valorant-api.com/v1/agents?isPlayableCharacter=true",
              "quote": "Clove: \"displayName\": \"Ruse\""
            }
          ],
          "prompt": "Ruse لأي عميل؟",
          "options": [
            "Clove",
            "Miks",
            "Omen",
            "Brimstone"
          ],
          "reasons": [
            "Miks يحط دخانه من خريطة تكتيكية بـWaveform، نفس طريقة Ruse",
            "Omen دخانه Dark Cover",
            "Brimstone يحط دخانه من الخريطة بـSky Smoke"
          ]
        },
        {
          "key": "name-storm-surge",
          "variant": "ability-name",
          "brief": "Storm Surge قدرة Harbor (Controller، الزر C)، والخيارات كلها Controllers (release-13.11)",
          "subject": [
            "Harbor",
            "Storm Surge"
          ],
          "readings": [
            {
              "source": "VALORANT official agent page: Harbor",
              "url": "https://playvalorant.com/en-us/agents/harbor/",
              "quote": "STORM SURGE: EQUIP Storm Surge."
            },
            {
              "source": "VALORANT game files (release-13.11, via valorant-api.com)",
              "url": "https://valorant-api.com/v1/agents?isPlayableCharacter=true",
              "quote": "Harbor: \"displayName\": \"Storm Surge\""
            }
          ],
          "prompt": "Storm Surge لأي عميل؟",
          "options": [
            "Harbor",
            "Astra",
            "Viper",
            "Miks"
          ],
          "reasons": [
            "Astra قدراتها فضاء وعواصف كونية",
            "Viper تضعف اللي يدخل دخانها",
            "Miks يرمي M-pulse ينفجر على الأرض ويدوّخ"
          ]
        },
        {
          "key": "name-paranoia",
          "variant": "ability-name",
          "brief": "Paranoia قدرة Omen (Controller، الزر Q)، والخيارات كلها Controllers (release-13.11)",
          "subject": [
            "Omen",
            "Paranoia"
          ],
          "readings": [
            {
              "source": "VALORANT official agent page: Omen",
              "url": "https://playvalorant.com/en-us/agents/omen/",
              "quote": "PARANOIA: INSTANTLY fire a shadow projectile forward, briefly reducing the vision range of all players it touches."
            },
            {
              "source": "VALORANT game files (release-13.11, via valorant-api.com)",
              "url": "https://valorant-api.com/v1/agents?isPlayableCharacter=true",
              "quote": "Omen: \"displayName\": \"Paranoia\""
            }
          ],
          "prompt": "Paranoia لأي عميل؟",
          "options": [
            "Omen",
            "Clove",
            "Astra",
            "Harbor"
          ],
          "reasons": [
            "Clove تضعف الأعداء بـMeddle",
            "Astra تفجّر نجومها وتأثّر على الخصم",
            "Harbor يعمي ويبطّئ بـStorm Surge"
          ]
        },
        {
          "key": "name-waveform",
          "variant": "ability-name",
          "brief": "Waveform قدرة Miks (Controller، الزر E)، والخيارات كلها Controllers (release-13.11)",
          "subject": [
            "Miks",
            "Waveform"
          ],
          "readings": [
            {
              "source": "VALORANT official agent page: Miks",
              "url": "https://playvalorant.com/en-us/agents/miks/",
              "quote": "WAVEFORM: EQUIP a Map Targeter."
            },
            {
              "source": "VALORANT game files (release-13.11, via valorant-api.com)",
              "url": "https://valorant-api.com/v1/agents?isPlayableCharacter=true",
              "quote": "Miks: \"displayName\": \"Waveform\""
            }
          ],
          "prompt": "Waveform لأي عميل؟",
          "options": [
            "Miks",
            "Clove",
            "Brimstone",
            "Harbor"
          ],
          "reasons": [
            "Clove تحط دخانها من خريطة تكتيكية بـRuse، نفس الطريقة",
            "Brimstone يحط دخانه من الخريطة بـSky Smoke",
            "Harbor قدراته موج وموية"
          ]
        },
        {
          "key": "name-trademark",
          "variant": "ability-name",
          "brief": "Trademark قدرة Chamber (Sentinel، الزر C)، والخيارات كلها Sentinels (release-13.11)",
          "subject": [
            "Chamber",
            "Trademark"
          ],
          "readings": [
            {
              "source": "VALORANT official agent page: Chamber",
              "url": "https://playvalorant.com/en-us/agents/chamber/",
              "quote": "TRADEMARK: EQUIP a trap that scans for enemies."
            },
            {
              "source": "VALORANT game files (release-13.11, via valorant-api.com)",
              "url": "https://valorant-api.com/v1/agents?isPlayableCharacter=true",
              "quote": "Chamber: \"displayName\": \"Trademark\""
            }
          ],
          "prompt": "Trademark لأي عميل؟",
          "options": [
            "Chamber",
            "Cypher",
            "Killjoy",
            "Deadlock"
          ],
          "reasons": [
            "Cypher يحط Trapwire فخ يمسك اللي يمر",
            "Killjoy تحط Alarmbot يمسك اللي يقرّب",
            "Deadlock تحط Sonic Sensor يحس بالصوت"
          ]
        },
        {
          "key": "name-rendezvous",
          "variant": "ability-name",
          "brief": "Rendezvous قدرة Chamber (Sentinel، الزر E)، والخيارات كلها Sentinels (release-13.11)",
          "subject": [
            "Chamber",
            "Rendezvous"
          ],
          "readings": [
            {
              "source": "VALORANT official agent page: Chamber",
              "url": "https://playvalorant.com/en-us/agents/chamber/",
              "quote": "RENDEZVOUS: EQUIP a teleport anchor."
            },
            {
              "source": "VALORANT game files (release-13.11, via valorant-api.com)",
              "url": "https://valorant-api.com/v1/agents?isPlayableCharacter=true",
              "quote": "Chamber: \"displayName\": \"Rendezvous\""
            }
          ],
          "prompt": "Rendezvous لأي عميل؟",
          "options": [
            "Chamber",
            "Veto",
            "Cypher",
            "Vyse"
          ],
          "reasons": [
            "Veto ينتقل لـCrosscut، نفس فكرة Rendezvous",
            "Cypher يربط Trapwire بين جدارين، والاسم يوحي بمكان لقاء",
            "Vyse تقدر ترجع Shear وتحطه بمكان ثاني"
          ]
        },
        {
          "key": "name-barrier-mesh",
          "variant": "ability-name",
          "brief": "Barrier Mesh قدرة Deadlock (Sentinel، الزر C)، والخيارات كلها Sentinels (release-13.11)",
          "subject": [
            "Deadlock",
            "Barrier Mesh"
          ],
          "readings": [
            {
              "source": "VALORANT official agent page: Deadlock",
              "url": "https://playvalorant.com/en-us/agents/deadlock/",
              "quote": "BARRIER MESH: EQUIP a Barrier Mesh disc."
            },
            {
              "source": "VALORANT game files (release-13.11, via valorant-api.com)",
              "url": "https://valorant-api.com/v1/agents?isPlayableCharacter=true",
              "quote": "Deadlock: \"displayName\": \"Barrier Mesh\""
            }
          ],
          "prompt": "Barrier Mesh لأي عميل؟",
          "options": [
            "Deadlock",
            "Sage",
            "Vyse",
            "Killjoy"
          ],
          "reasons": [
            "Sage تحط جدار Barrier Orb، نفس كلمة Barrier",
            "Vyse يطلع لها جدار من Shear",
            "Killjoy تقفل الموقع بأدواتها"
          ]
        },
        {
          "key": "name-gravnet",
          "variant": "ability-name",
          "brief": "GravNet قدرة Deadlock (Sentinel، الزر E)، والخيارات كلها Sentinels (release-13.11)",
          "subject": [
            "Deadlock",
            "GravNet"
          ],
          "readings": [
            {
              "source": "VALORANT official agent page: Deadlock",
              "url": "https://playvalorant.com/en-us/agents/deadlock/",
              "quote": "GRAVNET: EQUIP a GravNet grenade."
            },
            {
              "source": "VALORANT game files (release-13.11, via valorant-api.com)",
              "url": "https://valorant-api.com/v1/agents?isPlayableCharacter=true",
              "quote": "Deadlock: \"displayName\": \"GravNet\""
            }
          ],
          "prompt": "GravNet لأي عميل؟",
          "options": [
            "Deadlock",
            "Sage",
            "Vyse",
            "Veto"
          ],
          "reasons": [
            "Sage تبطّئ الأعداء بـSlow Orb",
            "Vyse تبطّئ بـRazorvine",
            "Veto يمسك الأعداء بـChokehold"
          ]
        },
        {
          "key": "name-arc-rose",
          "variant": "ability-name",
          "brief": "Arc Rose قدرة Vyse (Sentinel، الزر E)، والخيارات كلها Sentinels (release-13.11)",
          "subject": [
            "Vyse",
            "Arc Rose"
          ],
          "readings": [
            {
              "source": "VALORANT official agent page: Vyse",
              "url": "https://playvalorant.com/en-us/agents/vyse/",
              "quote": "Arc Rose: EQUIP an Arc Rose."
            },
            {
              "source": "VALORANT game files (release-13.11, via valorant-api.com)",
              "url": "https://valorant-api.com/v1/agents?isPlayableCharacter=true",
              "quote": "Vyse: \"displayName\": \"Arc Rose\""
            }
          ],
          "prompt": "Arc Rose لأي عميل؟",
          "options": [
            "Vyse",
            "Killjoy",
            "Veto",
            "Cypher"
          ],
          "reasons": [
            "Killjoy تحط أدوات تقنية صغيرة تتفعّل لحالها",
            "Veto يحط Interceptor ويفعّله وقت يبي",
            "Cypher يحط أدواته مخفية على الجدران"
          ]
        },
        {
          "key": "name-crosscut",
          "variant": "ability-name",
          "brief": "Crosscut قدرة Veto (Sentinel، الزر C)، والخيارات كلها Sentinels (release-13.11)",
          "subject": [
            "Veto",
            "Crosscut"
          ],
          "readings": [
            {
              "source": "VALORANT official agent page: Veto",
              "url": "https://playvalorant.com/en-us/agents/veto/",
              "quote": "CROSSCUT: EQUIP a vortex."
            },
            {
              "source": "VALORANT game files (release-13.11, via valorant-api.com)",
              "url": "https://valorant-api.com/v1/agents?isPlayableCharacter=true",
              "quote": "Veto: \"displayName\": \"Crosscut\""
            }
          ],
          "prompt": "Crosscut لأي عميل؟",
          "options": [
            "Veto",
            "Chamber",
            "Vyse",
            "Deadlock"
          ],
          "reasons": [
            "Chamber ينتقل لـRendezvous، نفس فكرة Crosscut",
            "Vyse تقطع الممر بجدار Shear، والاسم يوحي بالقطع",
            "Deadlock تقطع الطريق بـBarrier Mesh"
          ]
        },
        {
          "key": "odd-clove-dark-cover",
          "variant": "odd-ability",
          "brief": "قدرات Clove (Controller) غير الألتمت: Pick-Me-Up، Meddle، Ruse؛ وDark Cover حق Omen، Controller مثله (release-13.11)",
          "subject": [
            "Clove",
            "Omen"
          ],
          "readings": [
            {
              "source": "VALORANT official agent page: Clove",
              "url": "https://playvalorant.com/en-us/agents/clove/",
              "quote": "Pick-Me-Up: INSTANTLY absorb the life force of a fallen enemy that Clove damaged or killed, gaining haste and temporary health."
            },
            {
              "source": "VALORANT official agent page: Clove",
              "url": "https://playvalorant.com/en-us/agents/clove/",
              "quote": "Meddle: EQUIP a fragment of immortality essence."
            },
            {
              "source": "VALORANT official agent page: Clove",
              "url": "https://playvalorant.com/en-us/agents/clove/",
              "quote": "Ruse: EQUIP to view the battlefield."
            },
            {
              "source": "VALORANT official agent page: Omen",
              "url": "https://playvalorant.com/en-us/agents/omen/",
              "quote": "DARK COVER: EQUIP a shadow orb, entering a phased world to place and target the orbs."
            }
          ],
          "prompt": "أي قدرة مو حق Clove؟",
          "options": [
            "Dark Cover",
            "Pick-Me-Up",
            "Meddle",
            "Ruse"
          ],
          "reasons": [
            "Pick-Me-Up يبان اسم قدرة Duelist",
            "Meddle تضعف اللاعبين مثل Seize حق Fade، فتبان مو حق Controller",
            "Ruse دخان مثل Dark Cover، فاللاعب ما يدري أي دخان لمين"
          ]
        },
        {
          "key": "odd-omen-nebula",
          "variant": "odd-ability",
          "brief": "قدرات Omen (Controller) غير الألتمت: Shrouded Step، Paranoia، Dark Cover؛ وNebula حق Astra، Controller مثله (release-13.11)",
          "subject": [
            "Omen",
            "Astra"
          ],
          "readings": [
            {
              "source": "VALORANT official agent page: Omen",
              "url": "https://playvalorant.com/en-us/agents/omen/",
              "quote": "SHROUDED STEP: EQUIP a shadow walk ability and see its range indicator."
            },
            {
              "source": "VALORANT official agent page: Omen",
              "url": "https://playvalorant.com/en-us/agents/omen/",
              "quote": "PARANOIA: INSTANTLY fire a shadow projectile forward, briefly reducing the vision range of all players it touches."
            },
            {
              "source": "VALORANT official agent page: Omen",
              "url": "https://playvalorant.com/en-us/agents/omen/",
              "quote": "DARK COVER: EQUIP a shadow orb, entering a phased world to place and target the orbs."
            },
            {
              "source": "VALORANT official agent page: Astra",
              "url": "https://playvalorant.com/en-us/agents/astra/",
              "quote": "NEBULA: Place Stars in Astral Form."
            }
          ],
          "prompt": "أي قدرة مو حق Omen؟",
          "options": [
            "Nebula",
            "Shrouded Step",
            "Paranoia",
            "Dark Cover"
          ],
          "reasons": [
            "Shrouded Step انتقال، والناس تربطه بـYoru",
            "Paranoia اسمها يبان اسم قدرة Fade (كوابيس)",
            "Dark Cover دخان مثل Nebula، فيلتبس"
          ]
        },
        {
          "key": "odd-breach-special-delivery",
          "variant": "odd-ability",
          "brief": "قدرات Breach (Initiator) غير الألتمت: Aftershock، Flashpoint، Fault Line؛ وSpecial Delivery حق Tejo، Initiator مثله (release-13.11)",
          "subject": [
            "Breach",
            "Tejo"
          ],
          "readings": [
            {
              "source": "VALORANT official agent page: Breach",
              "url": "https://playvalorant.com/en-us/agents/breach/",
              "quote": "AFTERSHOCK: EQUIP a fusion charge."
            },
            {
              "source": "VALORANT official agent page: Breach",
              "url": "https://playvalorant.com/en-us/agents/breach/",
              "quote": "FLASHPOINT: EQUIP a blinding charge."
            },
            {
              "source": "VALORANT official agent page: Breach",
              "url": "https://playvalorant.com/en-us/agents/breach/",
              "quote": "FAULT LINE: EQUIP a seismic blast."
            },
            {
              "source": "VALORANT official agent page: Tejo",
              "url": "https://playvalorant.com/en-us/agents/tejo/",
              "quote": "Special Delivery: EQUIP a sticky grenade."
            }
          ],
          "prompt": "أي قدرة مو حق Breach؟",
          "options": [
            "Special Delivery",
            "Aftershock",
            "Flashpoint",
            "Fault Line"
          ],
          "reasons": [
            "Aftershock متفجّر يضرب منطقة مثل صواريخ Tejo",
            "Flashpoint فلاش، والفلاش موجود عند Initiators كثير",
            "Fault Line هزّة تدوّخ مثل Special Delivery"
          ]
        },
        {
          "key": "odd-fade-trailblazer",
          "variant": "odd-ability",
          "brief": "قدرات Fade (Initiator) غير الألتمت: Prowler، Seize، Haunt؛ وTrailblazer حق Skye، Initiator مثله (release-13.11)",
          "subject": [
            "Fade",
            "Skye"
          ],
          "readings": [
            {
              "source": "VALORANT official agent page: Fade",
              "url": "https://playvalorant.com/en-us/agents/fade/",
              "quote": "PROWLER: EQUIP a Prowler."
            },
            {
              "source": "VALORANT official agent page: Fade",
              "url": "https://playvalorant.com/en-us/agents/fade/",
              "quote": "SEIZE: Equip an orb of nightmare ink."
            },
            {
              "source": "VALORANT official agent page: Fade",
              "url": "https://playvalorant.com/en-us/agents/fade/",
              "quote": "HAUNT: Equip a nightmarish entity."
            },
            {
              "source": "VALORANT official agent page: Skye",
              "url": "https://playvalorant.com/en-us/agents/skye/",
              "quote": "Trailblazer: EQUIP a Tasmanian tiger trinket."
            }
          ],
          "prompt": "أي قدرة مو حق Fade؟",
          "options": [
            "Trailblazer",
            "Prowler",
            "Seize",
            "Haunt"
          ],
          "reasons": [
            "Prowler مخلوق يطارد مثل Trailblazer بالضبط",
            "Seize تمسك الأعداء، والناس تحسبها لـDeadlock",
            "Haunt تكشف الأعداء مثل Recon Bolt حق Sova"
          ]
        },
        {
          "key": "odd-cypher-sonic-sensor",
          "variant": "odd-ability",
          "brief": "قدرات Cypher (Sentinel) غير الألتمت: Trapwire، Cyber Cage، Spycam؛ وSonic Sensor حق Deadlock، Sentinel مثله (release-13.11)",
          "subject": [
            "Cypher",
            "Deadlock"
          ],
          "readings": [
            {
              "source": "VALORANT official agent page: Cypher",
              "url": "https://playvalorant.com/en-us/agents/cypher/",
              "quote": "TRAPWIRE: EQUIP a trapwire."
            },
            {
              "source": "VALORANT official agent page: Cypher",
              "url": "https://playvalorant.com/en-us/agents/cypher/",
              "quote": "CYBER CAGE: INSTANTLY toss the cyber cage in front of Cypher."
            },
            {
              "source": "VALORANT official agent page: Cypher",
              "url": "https://playvalorant.com/en-us/agents/cypher/",
              "quote": "SPYCAM: EQUIP a spycam."
            },
            {
              "source": "VALORANT official agent page: Deadlock",
              "url": "https://playvalorant.com/en-us/agents/deadlock/",
              "quote": "SONIC SENSOR: EQUIP a Sonic Sensor."
            }
          ],
          "prompt": "أي قدرة مو حق Cypher؟",
          "options": [
            "Sonic Sensor",
            "Trapwire",
            "Cyber Cage",
            "Spycam"
          ],
          "reasons": [
            "Trapwire فخ يحس بالمارّ مثل Sonic Sensor",
            "Cyber Cage يحجب الرؤية مثل دخان الـController",
            "Spycam كاميرا، والناس تخلطها بأدوات Killjoy"
          ]
        },
        {
          "key": "odd-killjoy-shear",
          "variant": "odd-ability",
          "brief": "قدرات Killjoy (Sentinel) غير الألتمت: Nanoswarm، Alarmbot، Turret؛ وShear حق Vyse، Sentinel مثله (release-13.11)",
          "subject": [
            "Killjoy",
            "Vyse"
          ],
          "readings": [
            {
              "source": "VALORANT official agent page: Killjoy",
              "url": "https://playvalorant.com/en-us/agents/killjoy/",
              "quote": "NANOSWARM: EQUIP a Nanoswarm grenade."
            },
            {
              "source": "VALORANT official agent page: Killjoy",
              "url": "https://playvalorant.com/en-us/agents/killjoy/",
              "quote": "ALARMBOT: EQUIP a covert Alarmbot."
            },
            {
              "source": "VALORANT official agent page: Killjoy",
              "url": "https://playvalorant.com/en-us/agents/killjoy/",
              "quote": "TURRET: EQUIP a Turret."
            },
            {
              "source": "VALORANT official agent page: Vyse",
              "url": "https://playvalorant.com/en-us/agents/vyse/",
              "quote": "Shear: EQUIP filaments of liquid metal."
            }
          ],
          "prompt": "أي قدرة مو حق Killjoy؟",
          "options": [
            "Shear",
            "Nanoswarm",
            "Alarmbot",
            "Turret"
          ],
          "reasons": [
            "Nanoswarm قنبلة مخفية تتفعّل، مثل Shear المخفي",
            "Alarmbot يمسك اللي يقرّب مثل فخاخ Cypher",
            "Turret اسم عام يبان لأي Sentinel"
          ]
        },
        {
          "key": "odd-reyna-blindside",
          "variant": "odd-ability",
          "brief": "قدرات Reyna (Duelist) غير الألتمت: Leer، Devour، Dismiss؛ وBlindside حق Yoru، Duelist مثله (release-13.11)",
          "subject": [
            "Reyna",
            "Yoru"
          ],
          "readings": [
            {
              "source": "VALORANT official agent page: Reyna",
              "url": "https://playvalorant.com/en-us/agents/reyna/",
              "quote": "LEER: EQUIP an ethereal destructible eye."
            },
            {
              "source": "VALORANT official agent page: Reyna",
              "url": "https://playvalorant.com/en-us/agents/reyna/",
              "quote": "DEVOUR: Enemies killed by Reyna leave behind Soul Orbs that last 3 seconds."
            },
            {
              "source": "VALORANT official agent page: Reyna",
              "url": "https://playvalorant.com/en-us/agents/reyna/",
              "quote": "DISMISS: INSTANTLY consume a nearby soul orb, becoming intangible for a short duration."
            },
            {
              "source": "VALORANT official agent page: Yoru",
              "url": "https://playvalorant.com/en-us/agents/yoru/",
              "quote": "BLINDSIDE: EQUIP to rip an unstable dimensional fragment from reality."
            }
          ],
          "prompt": "أي قدرة مو حق Reyna؟",
          "options": [
            "Blindside",
            "Leer",
            "Devour",
            "Dismiss"
          ],
          "reasons": [
            "Leer فلاش مثل Blindside",
            "Devour يبان اسم قدرة Clove (تاخذ من القتلى)",
            "Dismiss تختفي وتنسحب، والناس تربط الاختفاء بـYoru"
          ]
        },
        {
          "key": "odd-raze-relay-bolt",
          "variant": "odd-ability",
          "brief": "قدرات Raze (Duelist) غير الألتمت: Boom Bot، Blast Pack، Paint Shells؛ وRelay Bolt حق Neon، Duelist مثله (release-13.11)",
          "subject": [
            "Raze",
            "Neon"
          ],
          "readings": [
            {
              "source": "VALORANT official agent page: Raze",
              "url": "https://playvalorant.com/en-us/agents/raze/",
              "quote": "BOOM BOT: EQUIP a Boom Bot."
            },
            {
              "source": "VALORANT official agent page: Raze",
              "url": "https://playvalorant.com/en-us/agents/raze/",
              "quote": "BLAST PACK: INSTANTLY throw a Blast Pack that will stick to surfaces."
            },
            {
              "source": "VALORANT official agent page: Raze",
              "url": "https://playvalorant.com/en-us/agents/raze/",
              "quote": "PAINT SHELLS: EQUIP a cluster grenade."
            },
            {
              "source": "VALORANT official agent page: Neon",
              "url": "https://playvalorant.com/en-us/agents/neon/",
              "quote": "RELAY BOLT: INSTANTLY throw an energy bolt that bounces once."
            }
          ],
          "prompt": "أي قدرة مو حق Raze؟",
          "options": [
            "Relay Bolt",
            "Boom Bot",
            "Blast Pack",
            "Paint Shells"
          ],
          "reasons": [
            "Boom Bot روبوت، والناس تربط الروبوتات بـKAY/O وKilljoy",
            "Blast Pack يتفجّر ويطيّر مثل Relay Bolt",
            "Paint Shells قنبلة تتفجّر وتنشر قنابل صغيرة، شكلها مثل Relay Bolt"
          ]
        },
        {
          "key": "odd-sova-haunt",
          "variant": "odd-ability",
          "brief": "قدرات Sova (Initiator) غير الألتمت: Owl Drone، Shock Bolt، Recon Bolt؛ وHaunt حق Fade، Initiator مثله (release-13.11)",
          "subject": [
            "Sova",
            "Fade"
          ],
          "readings": [
            {
              "source": "VALORANT official agent page: Sova",
              "url": "https://playvalorant.com/en-us/agents/sova/",
              "quote": "OWL DRONE: EQUIP an owl drone."
            },
            {
              "source": "VALORANT official agent page: Sova",
              "url": "https://playvalorant.com/en-us/agents/sova/",
              "quote": "SHOCK BOLT: EQUIP a bow with a shock bolt."
            },
            {
              "source": "VALORANT official agent page: Sova",
              "url": "https://playvalorant.com/en-us/agents/sova/",
              "quote": "RECON BOLT: EQUIP a bow with recon bolt."
            },
            {
              "source": "VALORANT official agent page: Fade",
              "url": "https://playvalorant.com/en-us/agents/fade/",
              "quote": "HAUNT: Equip a nightmarish entity."
            }
          ],
          "prompt": "أي قدرة مو حق Sova؟",
          "options": [
            "Haunt",
            "Owl Drone",
            "Shock Bolt",
            "Recon Bolt"
          ],
          "reasons": [
            "Owl Drone يطير ويعلّم الأعداء، شكله مثل Prowler حق Fade",
            "Shock Bolt يبان اسم قدرة Neon (كهرباء)",
            "Recon Bolt يكشف الأعداء مثل Haunt"
          ]
        }
      ]
    },
    {
      "familyKey": "vg-clue-card-open",
      "name": "عرفه من تلميح",
      "description": "بطاقة تلميح نصية سريعة بدون صورة (D-140) في القنبلة عن عميل (Agent) أو سلاح أو خريطة أو قدرة شهيرة في Valorant. التلميح جملة واحدة واضحة بلهجة سعودية بدون ذكر الاسم أو جزء منه، واللاعب يكتب الاسم الصحيح. مفتوحة بلا سقف ويتحقق المحرك من المعلومة عبر `fact-verify`.",
      "playerSolve": "اقرأ التلميح السريع واربطه بالاسم الصحيح فورًا.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "HIGH",
      "mechanicFit": {
        "marhala": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "EXCELLENT",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "match"
      ],
      "status": "active",
      "variants": [
        {
          "key": "signature-clue",
          "name": "صفة ما تخطئها",
          "brief": "تلميح سريع عن ميزة أو قدرة أو علامة فارقة لـ عميل (Agent) أو سلاح أو خريطة أو قدرة شهيرة في Valorant."
        },
        {
          "key": "iconic-role-or-title",
          "name": "لقبه أو دوره المشهور",
          "brief": "لقب أو دور معروف بين اللاعبين يدل على عنصر واحد فقط في فالورانت."
        }
      ]
    },
    {
      "familyKey": "vg-gameplay-mechanics-open",
      "name": "أسرار وميكانيكيات اللعب",
      "description": "سؤال «اقرأ خصمك» من 4 خيارات عن قدرات الـAgents، الأدوار (Duelist، Initiator، Controller، Sentinel)، الـSpike، اقتصاد الشراء، وخصائص الأسلحة والخرائط. يركّز على تفصيل لعب حقيقي يختبر خبرة اللاعب ويفتح نقاشًا على الطاولة (يقين 40–80%)، مع 3 خيارات غلط قريبة ومؤكدة. مفتوحة بلا سقف ويتحقق المحرك عبر `fact-verify`.",
      "playerSolve": "اعتمد على خبرتك داخل اللعب وحدّد الميكانيكية الصحيحة بين 4 خيارات قريبة.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "HIGH",
      "mechanicFit": {
        "marhala": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "status": "active",
      "variants": [
        {
          "key": "how-it-works",
          "name": "كيف تشتغل؟",
          "brief": "تفصيل لعب حقيقي حول قدرات الـAgents، الأدوار (Duelist، Initiator، Controller، Sentinel)، الـSpike، اقتصاد الشراء، وخصائص الأسلحة والخرائط."
        },
        {
          "key": "in-match-scenario",
          "name": "موقف داخل القيم",
          "brief": "سيناريو لعب محدد في فالورانت والنتيجة المؤكدة التي تحصل فيه."
        }
      ]
    },
    {
      "familyKey": "vg-story-and-lore-open",
      "name": "القصة والشخصيات",
      "description": "سؤال «اقرأ خصمك» من 4 خيارات عن أرض Alpha وOmega، منظمة Kingdom، بروتوكول Valorant، جنسيات وخلفيات الـAgents وعلاقاتهم. أسئلة ممتعة ومفاجئة يعرفها محبّو اللعبة (ممنوع حرق ألعاب حديثة جدًا أو معلومات ويكيبيديا جافة). مفتوحة بلا سقف ويتحقق المحرك عبر `fact-verify`.",
      "playerSolve": "تذكّر القصة والعلاقات بين الشخصيات واختر الجواب الصحيح.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "HIGH",
      "mechanicFit": {
        "marhala": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "status": "active",
      "variants": [
        {
          "key": "character-origin",
          "name": "قصة وعلاقة شخصية",
          "brief": "حقيقة قصصية أو علاقة معروفة بين شخصيات في فالورانت."
        },
        {
          "key": "iconic-moment",
          "name": "موقف ما يُنسى",
          "brief": "حدث أو تفصيل شهير في قصة أو تاريخ فالورانت."
        }
      ]
    },
    {
      "familyKey": "vg-which-one-open",
      "name": "مين فيهم؟",
      "description": "سؤال «اقرأ خصمك» يعرض 4 عملاء (Agents) أو أسلحة أو خرائط أو أدوار في Valorant، وواحد فقط منها تنطبق عليه المعلومة أو السبق أو الاستثناء المذكور في السؤال. الخيارات متقاربة ومقنعة، ويتحقق المحرك عبر `fact-verify`. السؤال جملة وحدة مباشرة من 9 كلمات بالكثير، بدون قصة ولا مقدمة. السؤال عن لحظة لعب عاشها اللاعب، مو تاريخ إصدار ولا كواليس.",
      "playerSolve": "قارن بين الخيارات الأربعة المتقاربة واصطد الوحيد الذي تنطبق عليه المعلومة.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "HIGH",
      "mechanicFit": {
        "marhala": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "status": "active",
      "variants": [
        {
          "key": "unique-match",
          "name": "الوحيد اللي فيه هالميزة",
          "brief": "4 خيارات من فالورانت وواحد فقط تنطبق عليه الصفة أو السبق المذكور."
        },
        {
          "key": "odd-one-out",
          "name": "المختلف بينهم",
          "brief": "4 عناصر من فالورانت ثلاثة منها تشترك في قاعدة واضحة وواحد فقط يختلف."
        }
      ]
    },
    {
      "familyKey": "vg-myth-or-fact-open",
      "name": "خرافة وإلا حقيقة",
      "description": "سؤال «اقرأ خصمك» من 4 خيارات يصحّح معلومة شائعة أو يكشف حقيقة غير متوقعة بين لاعبي فالورانت (كواليس تطوير، قاعدة لعب، أو تفصيل مخفي)، ويتحقق المحرك عبر `fact-verify`. السؤال جملة وحدة مباشرة من 9 كلمات بالكثير، بدون قصة ولا مقدمة. السؤال عن لحظة لعب عاشها اللاعب، مو كواليس التطوير.",
      "playerSolve": "لا تنخدع بالمتداول بين اللاعبين واختر الحقيقة المؤكدة.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "HIGH",
      "mechanicFit": {
        "marhala": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "status": "active",
      "variants": [
        {
          "key": "surprising-truth",
          "name": "معلومة تصدم اللاعبين",
          "brief": "حقيقة مفاجئة أو تصحيح اعتقاد شائع في فالورانت."
        }
      ]
    },
    {
      "familyKey": "vg-world-numbers-open",
      "name": "أرقام من عالم اللعبة",
      "description": "سؤال «مين أقرب» مفتوح بمؤشّر رقمي عن عدد الجولات للفوز، وقت انفجار/إبطال الـSpike، عدد النقاط المطلوبة للألتميت أو أسعار أسلحة معروفة، أو عدد مواقع الزرع في خريطة. يُثبَّت الجزء أو الإصدار داخل السؤال لتجنّب تغيّر الأرقام مع التحديثات، ويتحقق المحرك عبر `fact-verify`.",
      "playerSolve": "قدّر الرقم الأقرب على المؤشّر من خبرتك باللعبة.",
      "modality": "text",
      "evidenceType": "none",
      "closestSliderMode": "numeric-range",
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
          "key": "count-and-scale",
          "name": "كم عددها؟",
          "brief": "عدد ثابت وموثّق في جزء محدد من فالورانت (شخصيات، خرائط، مهام، زعماء، أو عناصر)."
        },
        {
          "key": "release-or-milestone",
          "name": "سنة أو محطة تاريخية",
          "brief": "سنة إصدار أو مدة تاريخية ثابتة في سلسلة فالورانت."
        }
      ]
    },
    {
      "familyKey": "vg-record-stats-open",
      "name": "أرقام ومواصفات اللعب",
      "description": "سؤال «مين أقرب» مفتوح بمؤشّر رقمي عن أرقام لعب ثابتة ومشهورة في فالورانت (مثل نقاط أو تكلفة أو وقت أو مستوى أو سعة في جزء/طور محدد بوضوح). يتحقق المحرك عبر `fact-verify`.",
      "playerSolve": "احسبها من تجربتك داخل القيم وحط المؤشّر على أقرب رقم.",
      "modality": "text",
      "evidenceType": "none",
      "closestSliderMode": "numeric-range",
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
          "key": "in-game-value",
          "name": "رقم داخل القيم",
          "brief": "قيمة لعب ثابتة ومعلومة في جزء وإصدار محددين من فالورانت."
        }
      ]
    }
  ]
}
```
