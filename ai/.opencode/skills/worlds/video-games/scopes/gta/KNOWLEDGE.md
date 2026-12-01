# Scope Knowledge Profile: gta

## Identity / Boundaries
Defines exactly what belongs in gta and what crosses into other scopes.

## Experience-Native Knowledge
What fans of gta know from playing/watching, not from reading wikis.

## Strong Content Territories
Strong: Cultural touchstone locations deeply tied to the protagonist's identity, iconic radio/audio cues.

## Weak / Boring Territories
Weak: Weapon price tags, exact mission payouts.

## Evidence Opportunities
Where to find the best IMAGE / AUDIO / TEXT for gta.

## Terminology / Aliases
Canonical names and acceptable variants for gta.

## Ambiguity Traps
Common pitfalls (e.g., remakes, reboots, localized names) specific to gta.

## Scope-Specific Taste
Questions must feel like a satisfying gta moment.

### Legacy Taxonomy Data:
# GTA Knowledge

## Identity and Vocabulary

Key sets include mainline titles (III, Vice City, San Andreas, IV, V, VI),
protagonists, cities and states, gangs, radio stations, vehicles, missions, and
maps within the mainline continuity.

## Stable Classifications

City of origin, state, protagonist, title of origin, and feature introduction
are deterministic when the universe (3D vs. HD) and edition are explicit. Sales
and live figures are dated and require the reporting period.

## Recognition Saturation

Los Santos, Michael, Franklin, Trevor, Niko Bellic, Carl Johnson, Tommy
Vercetti, Liberty City, and Vice City are instantly recognized by many casual
players. Use them as context or comparison rather than relying on bare
identification.

## Media Anchors

Distinctive city skylines, character silhouettes, vehicle lineups, radio-branded
sound cues, and bounded gameplay clips. Avoid menus or audio that state the
intended result.

## Ambiguity and Sources

Cities and states recur across universes with different layouts, and names
carry translated-name risks (Arabic/localized spellings such as «لوس سانتوس» and
«فايس سيتي»). New releases require spoiler-safe wording and dated labels.
Prefer official Rockstar Games and Take-Two material, supported by reliable
franchise wikis when needed.

---

## Machine-Readable Family Catalog

الكتلة أدناه هي الصورة المهيكلة لعوائل هذا السكوب. لوح عالم الألعاب — توقيع
«المرحلة» مع النواة المشتركة: اقرأ خصمك، مين أقرب، القنبلة.

العوائل النشطة كلها **نصّية مؤلَّفة**: لا تحتاج سجل بيانات نملكه ولا صورة
مرخّصة، فهي تولّد اليوم. وعوائل الصور والصوت معلنة هنا **موقوفة** بسبب مكتوب،
لأن حاجزها قرار حقوق ومسار وسائط لا قدرة المحرك — وتُرفع بحذف سطر واحد يوم
تتوفر. الترتيب مقصود، و`OPENING-A-WORLD.md` §1 يشرح ثمنه.

```akwaan-families
{
  "version": 1,
  "scope": "video-games.gta",
  "families": [
    {
      "familyKey": "protagonist-to-title",
      "name": "البطل لأي جزء",
      "description": "اسم بطل من أبطال السلسلة، واللاعب يحدد الجزء الذي لعب به.",
      "playerSolve": "الأبطال قليلون ولكل جزء بطله؛ ابدأ من المدينة التي يرتبط بها الاسم.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "marhala": "EXCELLENT",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice",
        "match"
      ],
      "variants": [
        {
          "key": "main",
          "name": "بطل رئيسي",
          "brief": "بطل تلعب به القصة كاملة"
        },
        {
          "key": "trio",
          "name": "ثلاثي الخامس",
          "brief": "مايكل أو فرانكلين أو تريفور"
        },
        {
          "key": "early",
          "name": "الأجزاء الأولى",
          "brief": "بطل من الجيل الثلاثي الأبعاد"
        }
      ],
      "capacity": 120
    },
    {
      "familyKey": "city-to-title",
      "name": "المدينة لأي جزء",
      "description": "مدينة أو ولاية في السلسلة، واللاعب يحدد الجزء الذي تدور فيه.",
      "playerSolve": "المدن تتكرر بين الأكوان؛ ثبّت الجزء من تفصيلة المدينة لا من اسمها وحده.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "marhala": "EXCELLENT",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice",
        "match"
      ],
      "variants": [
        {
          "key": "city",
          "name": "مدينة",
          "brief": "لوس سانتوس أو ليبرتي سيتي أو فايس سيتي"
        },
        {
          "key": "district",
          "name": "حي",
          "brief": "حيّ داخل مدينة معروفة"
        },
        {
          "key": "state",
          "name": "ولاية",
          "brief": "سان أندرياس كولاية"
        }
      ],
      "capacity": 120
    },
    {
      "familyKey": "nickname-to-character",
      "name": "اللقب للشخصية",
      "description": "لقب أو كنية اشتهرت بها شخصية، واللاعب يسمّيها.",
      "playerSolve": "اللقب يصف المهنة أو الطبع؛ اربطه بدور الشخصية في القصة.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "marhala": "EXCELLENT",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice",
        "match"
      ],
      "variants": [
        {
          "key": "protagonist",
          "name": "بطل",
          "brief": "لقب شخصية تُلعب"
        },
        {
          "key": "ally",
          "name": "حليف",
          "brief": "لقب شخصية مساندة"
        },
        {
          "key": "rival",
          "name": "خصم",
          "brief": "لقب عدو أو منافس"
        }
      ],
      "capacity": 120
    },
    {
      "familyKey": "gang-to-territory",
      "name": "العصابة وحيّها",
      "description": "عصابة من عصابات السلسلة، واللاعب يحدد مدينتها أو حيّها أو جزأها.",
      "playerSolve": "كل عصابة مربوطة بحيّ ولون؛ ابدأ من المدينة ثم ضيّق.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "marhala": "EXCELLENT",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice",
        "match"
      ],
      "variants": [
        {
          "key": "sa",
          "name": "سان أندرياس",
          "brief": "عصابات لوس سانتوس"
        },
        {
          "key": "liberty",
          "name": "ليبرتي سيتي",
          "brief": "عصابات الجزء الثالث والرابع"
        },
        {
          "key": "vice",
          "name": "فايس سيتي",
          "brief": "عصابات الثمانينات"
        }
      ],
      "capacity": 120
    },
    {
      "familyKey": "radio-station-title",
      "name": "المحطة لأي جزء",
      "description": "محطة إذاعية في السلسلة، واللاعب يحدد الجزء الذي تُسمع فيه.",
      "playerSolve": "المحطة تحمل ذوق زمنها؛ النوع الموسيقي يدلّك على الحقبة ثم على الجزء.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "marhala": "EXCELLENT",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice",
        "match"
      ],
      "variants": [
        {
          "key": "genre",
          "name": "النوع",
          "brief": "محطة معروفة بنوعها الموسيقي"
        },
        {
          "key": "host",
          "name": "المذيع",
          "brief": "محطة يميزها صوت مذيعها"
        },
        {
          "key": "talk",
          "name": "محطة كلامية",
          "brief": "محطة حوارية لا موسيقية"
        }
      ],
      "capacity": 120
    },
    {
      "familyKey": "mission-to-title",
      "name": "المهمة لأي جزء",
      "description": "اسم مهمة مشهورة، واللاعب يحدد الجزء الذي تنتمي إليه.",
      "playerSolve": "أسماء المهمات تقتبس من أفلام وأغاني زمنها؛ النبرة تدلّ على الجزء.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "marhala": "EXCELLENT",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice",
        "match"
      ],
      "variants": [
        {
          "key": "opening",
          "name": "مهمة افتتاحية",
          "brief": "أول مهمة في الجزء"
        },
        {
          "key": "heist",
          "name": "سرقة",
          "brief": "مهمة سطو"
        },
        {
          "key": "finale",
          "name": "خاتمة",
          "brief": "مهمة نهائية"
        }
      ],
      "capacity": 120
    },
    {
      "familyKey": "quote-speaker",
      "name": "من قال هذي الجملة",
      "description": "جملة مشهورة من حوارات السلسلة، واللاعب يسمّي قائلها.",
      "playerSolve": "الجملة تحمل لهجة صاحبها ومزاجه؛ ابدأ من الطبع لا من الكلمات.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "marhala": "EXCELLENT",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice",
        "match"
      ],
      "variants": [
        {
          "key": "protagonist",
          "name": "بطل",
          "brief": "جملة لشخصية تُلعب"
        },
        {
          "key": "antagonist",
          "name": "خصم",
          "brief": "جملة لعدو"
        },
        {
          "key": "side",
          "name": "شخصية ثانوية",
          "brief": "جملة لشخصية جانبية مميزة"
        }
      ],
      "capacity": 120
    },
    {
      "familyKey": "vehicle-to-title",
      "name": "المركبة لأي جزء",
      "description": "مركبة من مركبات السلسلة، واللاعب يحدد أول جزء ظهرت فيه أو الجزء المرتبط بها.",
      "playerSolve": "أسماء المركبات محاكاة ساخرة لموديلات حقيقية؛ الطراز يدلّ على الحقبة.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "marhala": "EXCELLENT",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice",
        "match"
      ],
      "variants": [
        {
          "key": "iconic",
          "name": "مركبة أيقونية",
          "brief": "مركبة ارتبطت بجزء بعينه"
        },
        {
          "key": "class",
          "name": "فئة",
          "brief": "رياضية أو دراجة أو طائرة"
        },
        {
          "key": "story",
          "name": "مركبة قصة",
          "brief": "مركبة مرتبطة بمهمة أو شخصية"
        }
      ],
      "capacity": 120
    },
    {
      "familyKey": "antagonist-to-protagonist",
      "name": "الخصم لأي بطل",
      "description": "خصم رئيسي في السلسلة، واللاعب يحدد البطل الذي واجهه.",
      "playerSolve": "العلاقة بين الخصم والبطل هي محور القصة؛ تذكّر الخيانة لا الاسم.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "marhala": "EXCELLENT",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice",
        "match"
      ],
      "variants": [
        {
          "key": "betrayal",
          "name": "خيانة",
          "brief": "خصم كان حليفًا"
        },
        {
          "key": "crime",
          "name": "زعيم إجرامي",
          "brief": "رأس منظمة"
        },
        {
          "key": "authority",
          "name": "سلطة",
          "brief": "خصم من جهة رسمية"
        }
      ],
      "capacity": 120
    },
    {
      "familyKey": "landmark-to-city",
      "name": "المعلم ومدينته",
      "description": "معلم أو مبنى معروف في عالم السلسلة، واللاعب يحدد مدينته.",
      "playerSolve": "المعالم محاكاة لمعالم حقيقية؛ اعرف الأصل تعرف المدينة.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "marhala": "EXCELLENT",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice",
        "match"
      ],
      "variants": [
        {
          "key": "tower",
          "name": "مبنى",
          "brief": "برج أو ناطحة"
        },
        {
          "key": "beach",
          "name": "ساحل",
          "brief": "معلم ساحلي"
        },
        {
          "key": "desert",
          "name": "صحراء",
          "brief": "معلم خارج المدينة"
        }
      ],
      "capacity": 120
    },
    {
      "familyKey": "safehouse-to-city",
      "name": "البيت الآمن ومدينته",
      "description": "بيت آمن أو مخبأ في السلسلة، واللاعب يحدد مدينته أو جزأه.",
      "playerSolve": "البيوت الآمنة تتبع حيّ البطل في بداية قصته.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "marhala": "EXCELLENT",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice",
        "match"
      ],
      "variants": [
        {
          "key": "starter",
          "name": "البداية",
          "brief": "أول بيت في الجزء"
        },
        {
          "key": "luxury",
          "name": "فخم",
          "brief": "بيت يُشترى لاحقًا"
        }
      ],
      "capacity": 80
    },
    {
      "familyKey": "property-to-business",
      "name": "المنشأة ونشاطها",
      "description": "منشأة أو عقار في عالم السلسلة، واللاعب يحدد نشاطها.",
      "playerSolve": "العقار يُشترى لغرض واحد؛ ابدأ من الغرض لا من الاسم.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "marhala": "EXCELLENT",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice",
        "match"
      ],
      "variants": [
        {
          "key": "online",
          "name": "أونلاين",
          "brief": "عقار من عقارات الأونلاين"
        },
        {
          "key": "story",
          "name": "قصة",
          "brief": "منشأة في وضع القصة"
        }
      ],
      "capacity": 80
    },
    {
      "familyKey": "cheat-effect",
      "name": "أثر الشفرة",
      "description": "شفرة غش مشهورة من السلسلة، واللاعب يحدد أثرها.",
      "playerSolve": "الشفرات المشهورة قليلة وآثارها لا تُنسى؛ تذكّر النتيجة لا الحروف.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "marhala": "EXCELLENT",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice",
        "match"
      ],
      "variants": [
        {
          "key": "weather",
          "name": "طقس",
          "brief": "شفرة تغيّر الجو"
        },
        {
          "key": "vehicle",
          "name": "مركبة",
          "brief": "شفرة تستدعي مركبة"
        },
        {
          "key": "player",
          "name": "اللاعب",
          "brief": "شفرة تغيّر حالة البطل"
        }
      ],
      "capacity": 60
    },
    {
      "familyKey": "protagonist-special-skill",
      "name": "القدرة الخاصة للبطل",
      "description": "قدرة خاصة لبطل من أبطال الجزء الخامس، واللاعب يحدد صاحبها.",
      "playerSolve": "لكل بطل قدرة تناسب مهنته؛ اربط القدرة بالدور.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "marhala": "EXCELLENT",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice",
        "match"
      ],
      "variants": [
        {
          "key": "driving",
          "name": "قيادة",
          "brief": "قدرة مرتبطة بالقيادة"
        },
        {
          "key": "combat",
          "name": "قتال",
          "brief": "قدرة مرتبطة بالاشتباك"
        }
      ],
      "capacity": 40
    },
    {
      "familyKey": "first-appearance-title",
      "name": "أول ظهور",
      "description": "عنصر من عناصر السلسلة — سلاح أو ميزة أو نظام — واللاعب يحدد أول جزء ظهر فيه.",
      "playerSolve": "الميزات تتراكم عبر الأجزاء؛ اربط الميزة بقفزة الجيل التي جاءت معها.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "marhala": "EXCELLENT",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice",
        "match"
      ],
      "variants": [
        {
          "key": "feature",
          "name": "ميزة",
          "brief": "نظام لعب جديد"
        },
        {
          "key": "weapon",
          "name": "سلاح",
          "brief": "سلاح ظهر أول مرة"
        },
        {
          "key": "activity",
          "name": "نشاط",
          "brief": "نشاط جانبي جديد"
        }
      ],
      "capacity": 80
    },
    {
      "familyKey": "title-release-year",
      "name": "سنة إصدار الجزء",
      "description": "جزء من أجزاء السلسلة، واللاعب يقدّر سنة إصداره.",
      "playerSolve": "الأجيال تفصلها سنوات معروفة؛ ثبّت جزءًا تعرفه وقِس عليه.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "marhala": "GOOD",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "variants": [
        {
          "key": "third-gen",
          "name": "الجيل الثلاثي الأبعاد",
          "brief": "أجزاء مطلع الألفية"
        },
        {
          "key": "hd",
          "name": "الجيل عالي الدقة",
          "brief": "الرابع وما بعده"
        }
      ],
      "capacity": 40
    },
    {
      "familyKey": "mission-screenshot",
      "name": "ذاكرة المهمات",
      "description": "لقطة من مهمة أو هدف بارز، واللاعب يحدد اسم المهمة أو الشخصية المرتبطة بها.",
      "playerSolve": "اللقطة تحمل المكان والزمن معًا.",
      "modality": "image",
      "scalability": "HIGH",
      "mechanicFit": {
        "marhala": "EXCELLENT",
        "read-your-opponent": "GOOD",
        "bomb": "EXCELLENT",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice",
        "match"
      ],
      "variants": [
        {
          "key": "objective",
          "name": "هدف",
          "brief": "لقطة هدف المهمة"
        },
        {
          "key": "cutscene",
          "name": "مشهد",
          "brief": "لقطة من مشهد سينمائي"
        }
      ],
      "capacity": 120,
      "status": "paused",
      "pausedReason": "عائلة صورة: تحتاج لقطة من لعبة منشورة، فهي موقوفة على قرار حقوق ومسار وسائط لا على المحرك. مُعلنة هنا لتبقى قرارًا مرئيًا، وتُرفع بحذف هذا السطر يوم تتوفر الوسائط."
    },
    {
      "familyKey": "gang-emblem",
      "name": "شعار العصابة",
      "description": "شعار أو لون أو منطقة نفوذ، واللاعب يحدد العصابة.",
      "playerSolve": "اللون والرمز يسبقان الاسم في الذاكرة.",
      "modality": "image",
      "scalability": "HIGH",
      "mechanicFit": {
        "marhala": "EXCELLENT",
        "read-your-opponent": "GOOD",
        "bomb": "EXCELLENT",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice",
        "match"
      ],
      "variants": [
        {
          "key": "emblem",
          "name": "شعار",
          "brief": "رمز العصابة"
        },
        {
          "key": "colour",
          "name": "لون",
          "brief": "لون يميز العصابة"
        }
      ],
      "capacity": 120,
      "status": "paused",
      "pausedReason": "عائلة صورة: تحتاج لقطة من لعبة منشورة، فهي موقوفة على قرار حقوق ومسار وسائط لا على المحرك. مُعلنة هنا لتبقى قرارًا مرئيًا، وتُرفع بحذف هذا السطر يوم تتوفر الوسائط."
    },
    {
      "familyKey": "storefront-sign",
      "name": "متاجر المدينة",
      "description": "واجهة أو شعار منشأة من عالم السلسلة، واللاعب يحدد اسمها.",
      "playerSolve": "الواجهات محاكاة ساخرة لعلامات حقيقية.",
      "modality": "image",
      "scalability": "HIGH",
      "mechanicFit": {
        "marhala": "EXCELLENT",
        "read-your-opponent": "GOOD",
        "bomb": "EXCELLENT",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice",
        "match"
      ],
      "variants": [
        {
          "key": "shop",
          "name": "متجر",
          "brief": "واجهة محل"
        },
        {
          "key": "brand",
          "name": "علامة",
          "brief": "شعار علامة داخل اللعبة"
        }
      ],
      "capacity": 120,
      "status": "paused",
      "pausedReason": "عائلة صورة: تحتاج لقطة من لعبة منشورة، فهي موقوفة على قرار حقوق ومسار وسائط لا على المحرك. مُعلنة هنا لتبقى قرارًا مرئيًا، وتُرفع بحذف هذا السطر يوم تتوفر الوسائط."
    },
    {
      "familyKey": "city-skyline",
      "name": "اعرف المكان",
      "description": "لقطة من معلم أو شارع أو حي، واللاعب يحدد المكان والجزء المقصود.",
      "playerSolve": "الأفق والطراز المعماري يحددان المدينة قبل التفاصيل.",
      "modality": "image",
      "scalability": "HIGH",
      "mechanicFit": {
        "marhala": "EXCELLENT",
        "read-your-opponent": "GOOD",
        "bomb": "EXCELLENT",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice",
        "match"
      ],
      "variants": [
        {
          "key": "skyline",
          "name": "أفق",
          "brief": "منظر عام للمدينة"
        },
        {
          "key": "street",
          "name": "شارع",
          "brief": "زاوية شارع مميزة"
        }
      ],
      "capacity": 120,
      "status": "paused",
      "pausedReason": "عائلة صورة: تحتاج لقطة من لعبة منشورة، فهي موقوفة على قرار حقوق ومسار وسائط لا على المحرك. مُعلنة هنا لتبقى قرارًا مرئيًا، وتُرفع بحذف هذا السطر يوم تتوفر الوسائط."
    },
    {
      "familyKey": "voice-line-audio",
      "name": "اعرف الصوت",
      "description": "جملة قصيرة لشخصية أو صوت عنصر مميز، واللاعب يحدد صاحبه أو جزأه.",
      "playerSolve": "الصوت يُعرف من النبرة في ثانية.",
      "modality": "audio",
      "scalability": "HIGH",
      "mechanicFit": {
        "marhala": "EXCELLENT",
        "read-your-opponent": "GOOD",
        "bomb": "EXCELLENT",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice",
        "match"
      ],
      "variants": [
        {
          "key": "character",
          "name": "شخصية",
          "brief": "صوت شخصية"
        },
        {
          "key": "radio",
          "name": "إذاعة",
          "brief": "مقطع من محطة"
        }
      ],
      "capacity": 120,
      "status": "paused",
      "pausedReason": "عائلة صورة: تحتاج لقطة من لعبة منشورة، فهي موقوفة على قرار حقوق ومسار وسائط لا على المحرك. مُعلنة هنا لتبقى قرارًا مرئيًا، وتُرفع بحذف هذا السطر يوم تتوفر الوسائط."
    }
  ]
}
```
