# Scope Knowledge Profile: call-of-duty

## Identity / Boundaries
Defines exactly what belongs in call-of-duty and what crosses into other scopes.

## Experience-Native Knowledge
What fans of call-of-duty know from playing/watching, not from reading wikis.

## Strong Content Territories
Strong: Mode-specific survival weapons with distinct visual silhouettes, recognizable jingles from progression systems.

## Weak / Boring Territories
Weak: Base weapon damage stats, exact release dates.

## Evidence Opportunities
Where to find the best IMAGE / AUDIO / TEXT for call-of-duty.

## Terminology / Aliases
Canonical names and acceptable variants for call-of-duty.

## Ambiguity Traps
Common pitfalls (e.g., remakes, reboots, localized names) specific to call-of-duty.

## Scope-Specific Taste
Questions must feel like a satisfying call-of-duty moment.

### Legacy Taxonomy Data:
# Call of Duty Knowledge

## Identity and Vocabulary

Key sets include titles, eras, multiplayer maps, modes, objectives, weapons,
attachments, equipment, perks, scorestreaks, killstreaks, operators, factions,
campaign missions, Zombies locations, machines, and sound cues.

## Stable Classifications

Weapon class, engagement range, map environment, game mode, equipment function,
title of origin, and playable status can be deterministic when edition and patch
are explicit. Live balance values are unstable and require dated sources.

## Recognition Saturation

Rust, Nuketown, Shipment, Terminal, and other iconic elements are instantly
recognized by many casual players. Use them as context or comparison rather
than relying on bare identification.

## Media Anchors

Distinctive map areas, weapon silhouettes, clean UI elements, equipment,
announcer-free sound effects, and bounded gameplay clips. Avoid menus or audio
that state the intended result.

## Ambiguity and Sources

Remakes, reused names, mode variants, seasonal changes, and platform differences
require title, edition, mode, and date labels. Prefer official game data and
publisher material, supported by reliable gameplay evidence when needed.

## Machine-Readable Family Catalog

هذه العوائل والزوايا من تصميم عوائل فيديو قيمز المعتمد بتاريخ 2026-12-02. كل عائلة هنا ملك لهذا السكوب؛ المشتركة مكررة في سكوباتها المقصودة. `status: paused` يعني أن زاوية الوسائط معتمدة تصميميًا وتنتظر أصلًا مرخّصًا ومسار عرض صالحًا، ولا تُعرض للمولد حاليًا. عوائل الأرقام غير المعلّقة مؤهلة لمين أقرب بعد تثبيت الجزء/الإصدار والتوثيق. لا توجد عوائل اقرأ خصمك معتمدة في هذا التصميم.

```akwaan-families
{
  "version": 1,
  "scope": "video-games.call-of-duty",
  "pictureSubject": {
    "realm": "in-game",
    "title": "Call of Duty",
    "titleAr": "كول أوف ديوتي",
    "example": "Nuketown, Call of Duty: Black Ops",
    "unpicturable": [
      {
        "kind": "perk",
        "terms": ["perk", "perks", "perk-a-cola", "بيرك", "بيركات"],
        "reason": "a Zombies Perk-a-Cola is only ever seen as a machine or can with its name across it, and a multiplayer perk icon exists only as a thumbnail too small to show, so no picture of a perk works.",
        "instead": "a weapon, a wonder weapon, a Zombies power-up (Max Ammo, Insta-Kill, Nuke, Carpenter), a killstreak in action, a piece of equipment in the world, or a map."
      }
    ]
  },
  "families": [
    {
      "familyKey": "place-and-map",
      "name": "اعرف المكان والخريطة",
      "description": "لقطة واضحة من خريطة Multiplayer أو Warzone؛ تحديد اسم الخريطة/المنطقة",
      "playerSolve": "لقطة واضحة من خريطة Multiplayer أو Warzone؛ تحديد اسم الخريطة/المنطقة",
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
        "read-your-opponent"
      ],
      "mechanicAngles": {
        "marhala": "لقطة من خريطة معروفة؛ اللاعب يكتب اسم الخريطة أو المنطقة، والصعوبة بشهرة الخريطة",
        "bomb": "لقطة خريطة واضحة؛ الجواب اسم الخريطة بنظرة"
      }
    },
    {
      "familyKey": "recognize-sound",
      "name": "اعرف الصوت",
      "description": "صوت سلاح أو شخصية أو Killstreak معروف من مقطع قصير",
      "playerSolve": "صوت سلاح أو شخصية أو Killstreak معروف من مقطع قصير",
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
      "status": "paused",
      "pausedReason": "فحص ويكي كول أوف ديوتي (2026-12-06، وأُعيد 2026-12-12 بتصنيفات ملفات الصوت): مقاطع الـMultiplayer الصوتية لثلاثة أجزاء بس: MW2 (19، منها 6 نفس جملة «Enemy AC-130 above» بأصوات الفصائل)، MW3 (25، منها 10 جمل Littlebird)، BO2 (12، كلها صوت FBI واحد). CoD4 فيه 3، وAW ما فيه إلا موسيقى الفصائل (تصحيح لفحص 2026-12-06). الإجابات تدور على ثلاثة أجزاء فتنحفظ بسرعة. تنتظر مصدر صوت أوسع. القنبلة تمنع الصوت؛ زوايا الصوت للمرحلة فقط (D-122).",
      "variants": [
        {
          "key": "announcer",
          "name": "صوت المعلق",
          "brief": "مقطع قصير من معلق الـMultiplayer (بداية مباراة أو إعلان Killstreak) من ملف الويكي؛ السؤال «من أي جزء؟» والجواب اسم الجزء لا اسم الـKillstreak (D-122). جملة تسمّي Killstreak خاص بجزء واحد (مثل Pave Low) تُعدّ سهلة."
        }
      ],
      "pausedFor": [
        "read-your-opponent"
      ],
      "evidenceType": "audio"
    },
    {
      "familyKey": "visual-recognition",
      "name": "التعرف البصري على الشخصية والقدرة والعنصر",
      "description": "أيقونات معدات أو Perks أو عناصر معروفة؛ تعرف فوري",
      "playerSolve": "أيقونات معدات أو Perks أو عناصر معروفة؛ تعرف فوري",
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
        "read-your-opponent"
      ],
      "mechanicAngles": {
        "marhala": "أيقونة أو عنصر معروف (بلا Perks)؛ اللاعب يكتب اسمه، والصعوبة بشهرته",
        "bomb": "أيقونة أو عنصر واضح؛ الجواب اسمه بنظرة"
      }
    },
    {
      "familyKey": "gameplay-numbers",
      "name": "أرقام اللعب وخصائصه",
      "description": "ضرر ومدى وسعة مخزن وأرقام Warzone/Zombies؛ يشمل مراجع `between-two-anchors`",
      "playerSolve": "ضرر ومدى وسعة مخزن وأرقام Warzone/Zombies؛ يشمل مراجع `between-two-anchors`",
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
          "key": "ordinary-number",
          "name": "ضرر السلاح",
          "brief": "قدّر ضرر سلاح واحد في جزء وإصدار وطور لعب محددين؛ عرّف مسافة الإصابة وموضعها إن أثّرا في القيمة.",
          "closestSliderMode": "numeric-range"
        },
        {
          "key": "weapon-range",
          "name": "مدى السلاح",
          "brief": "قدّر مدى سلاح واحد في جزء وإصدار وطور لعب محددين؛ عرّف وحدة القياس وحدّ المدى الذي تسأل عنه.",
          "closestSliderMode": "numeric-range"
        },
        {
          "key": "magazine-capacity",
          "name": "سعة المخزن",
          "brief": "قدّر سعة مخزن سلاح واحد في جزء وإصدار وطور لعب محددين؛ عرّف الملحقات والحالة الافتراضية قبل الرقم.",
          "closestSliderMode": "numeric-range"
        },
        {
          "key": "reference-comparison",
          "name": "بين مرجعين",
          "brief": "تقدير قيمة بين مرجعين معلومين من الإصدار نفسه.",
          "closestSliderMode": "numeric-references",
          "status": "paused",
          "pausedReason": "تحتاج ثلاث قيم موثقة للمرجعين والهدف من الإصدار نفسه قبل توليدها."
        }
      ],
      "pausedFor": [
        "read-your-opponent"
      ]
    },
    {
      "familyKey": "weapon-from-image",
      "name": "اعرف السلاح من الصورة",
      "description": "صورة حقيقية لسلاح داخل اللعبة، دون اسمه؛ تحديد اسم السلاح",
      "playerSolve": "صورة حقيقية لسلاح داخل اللعبة، دون اسمه؛ تحديد اسم السلاح",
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
        "read-your-opponent"
      ],
      "mechanicAngles": {
        "marhala": "صورة سلاح من الجزء المسمّى؛ اللاعب يكتب اسم السلاح، والصعوبة بشهرته",
        "bomb": "صورة سلاح واضحة؛ الجواب اسم السلاح بنظرة"
      }
    },
    {
      "familyKey": "killstreak-recognition",
      "name": "Killstreaks",
      "description": "صورة أو أيقونة أو لقطة تشغيل Killstreak؛ تحديد اسمه",
      "playerSolve": "صورة أو أيقونة أو لقطة تشغيل Killstreak؛ تحديد اسمه",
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
      "familyKey": "warzone-buy-station",
      "name": "متجر Warzone",
      "description": "صورة عنصر من Buy Station؛ تحديد العنصر أو سعره بحسب النسخة",
      "playerSolve": "صورة عنصر من Buy Station؛ تحديد العنصر أو سعره بحسب النسخة",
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
      "familyKey": "zombies-lab",
      "name": "مختبر الزومبي",
      "description": "صورة Perk أو Power-Up أو أداة/آلة معروفة في Zombies؛ تحديد الاسم",
      "playerSolve": "صورة Perk أو Power-Up أو أداة/آلة معروفة في Zombies؛ تحديد الاسم",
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
      "familyKey": "order-position",
      "name": "موضعه في التسلسل",
      "description": "موضع شي من كول أوف ديوتي على خط زمني بين مرساتين معروفتين، بدون أي أرقام أو سنوات في السؤال. الجزء أو الطور: وين يقع بين جزأين معروفين على خط إصدارات السلسلة (مثل بين Call of Duty 2 وBlack Ops 6)، أو أول ظهور لطور معروف (Zombies، Warzone، Gunfight). ممنوع القوائم الصغيرة (أقل من 8 عناصر بين المرساتين) وممنوع صياغة «قبل/بعد مباشرة» (D-134).",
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
          "key": "game",
          "name": "بين جزأين",
          "brief": "موضع جزء من السلسلة الأساسية بين جزأين متباعدين",
          "closestSliderMode": "between-anchors"
        },
        {
          "key": "mode-debut",
          "name": "أول ظهور لطور",
          "brief": "أول جزء ظهر فيه طور أو ميزة معروفة، بين جزأين متباعدين",
          "closestSliderMode": "between-anchors"
        }
      ],
      "capacity": 60
    }
  ]
}
```
