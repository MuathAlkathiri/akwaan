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

هذه العوائل والزوايا من تصميم عوائل فيديو قيمز المعتمد بتاريخ 2026-12-02. كل عائلة هنا ملك لهذا السكوب؛ المشتركة مكررة في سكوباتها المقصودة. `status: paused` يعني أن زاوية الوسائط معتمدة تصميميًا وتنتظر أصلًا مرخّصًا ومسار عرض صالحًا، ولا تُعرض للمولد حاليًا. عوائل الأرقام غير المعلّقة مؤهلة لمين أقرب بعد تثبيت الجزء/الإصدار والتوثيق. اقرأ خصمك: `killstreak-recognition` بقالب نصّي ثانٍ `kill-cost` «كم قتلة؟» بلا صورة، من `bank` موثّق (قرار المالك 2026-12-12، D-114)؛ قالب الصورة باقٍ للقنبلة كما هو.

```akwaan-families
{
  "version": 1,
  "scope": "video-games.call-of-duty",
  "audioSource": "game-youtube",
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
      "status": "active",
      "variants": [
        {
          "key": "announcer",
          "name": "صوت المعلق",
          "brief": "مقطع قصير من معلق الـMultiplayer (بداية مباراة أو إعلان Killstreak) من يوتيوب (audioCue مثل \"Pave Low inbound announcer Modern Warfare 2\")؛ السؤال «من أي جزء؟» والجواب اسم الجزء لا اسم الـKillstreak (D-122). جملة تسمّي Killstreak خاص بجزء واحد (مثل Pave Low) تُعدّ سهلة."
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
      "description": "صورة أو أيقونة أو لقطة تشغيل Killstreak؛ تحديد اسمه. وفي اقرأ خصمك (بيت ثانٍ، D-114): الجزء وعدد القتلات مكتوبين، والجواب الـKillstreak اللي يحتاجه، من bank فقط.",
      "playerSolve": "صورة أو أيقونة أو لقطة تشغيل Killstreak؛ تحديد اسمه",
      "modality": "image",
      "mechanicFit": {
        "marhala": "EXCELLENT",
        "read-your-opponent": "EXCELLENT",
        "bomb": "EXCELLENT",
        "closest": "DO_NOT_FORCE"
      },
      "mechanicAngles": {
        "bomb": "تعرّف بصري: صورة الـKillstreak، والجواب اسمه",
        "read-your-opponent": "سلّم المكافآت: العدد مكتوب، والجواب الـKillstreak اللي يحتاجه"
      },
      "answerModes": [
        "match",
        "multiple_choice"
      ],
      "status": "active",
      "evidenceType": "image",
      "imageAcquisition": "retrieve",
      "pausedFor": [
        "marhala"
      ],
      "variants": [
        {
          "key": "streak-picture",
          "name": "صورة الـKillstreak",
          "brief": "صورة أو أيقونة أو لقطة تشغيل Killstreak؛ تحديد اسمه",
          "pausedFor": [
            "read-your-opponent"
          ]
        },
        {
          "key": "kill-cost",
          "name": "كم قتلة؟",
          "brief": "سؤال مكتوب بلا صورة: الجزء وعدد القتلات مكتوبين، و«بدون Hardline»؛ «أي Killstreak يحتاج <العدد> قتلة متتالية؟» والخيارات أسماء Killstreaks من نفس الجزء، ولا خيار ثانٍ بنفس العدد. السؤال والخيارات من bank بالحرف (content-sources/video-games/call-of-duty/killstreak-costs.json).",
          "evidenceType": "none",
          "pausedFor": [
            "bomb"
          ]
        }
      ],
      "mechanicCapacity": {
        "read-your-opponent": 29
      },
      "bank": [
        {
          "key": "mw2-uav-3",
          "variant": "kill-cost",
          "brief": "Modern Warfare 2 (2009): الـKillstreak «UAV» يحتاج 3 قتلة متتالية بدون Hardline (Call of Duty Wiki ومصدر ثانٍ).",
          "subject": [
            "Modern Warfare 2 (2009)",
            "UAV"
          ],
          "readings": [
            {
              "source": "Call of Duty Wiki (Fandom)",
              "url": "https://callofduty.fandom.com/wiki/Killstreak",
              "quote": "Kills Required: 3 | Killstreak Reward: UAV | Deploys a UAV to scan the map and reveal enemy locations."
            },
            {
              "source": "Call of Duty Wiki (Fandom)",
              "url": "https://callofduty.fandom.com/wiki/UAV_Recon",
              "quote": "can be used when the player obtains three kills (two with Hardline)"
            },
            {
              "source": "hXcHector (Call of Duty: Modern Warfare 2 Guide, page 6)",
              "url": "https://www.hxchector.com/call-of-duty-modern-warfare-2-guide/6",
              "quote": "UAV / 3 Kills to Activate"
            }
          ],
          "prompt": "في Modern Warfare 2 (2009)، بدون Hardline: أي Killstreak يحتاج 3 قتلة متتالية؟",
          "options": [
            "UAV",
            "Care Package",
            "Predator Missile",
            "Precision Airstrike"
          ],
          "reasons": [
            "الصندوق يبي 4 قتلات، درجة وحدة فوقه",
            "صاروخ يتحكم فيه، يبي 5 قتلات",
            "ضربة جوية تبي 6 قتلات"
          ]
        },
        {
          "key": "mw2-care-package-4",
          "variant": "kill-cost",
          "brief": "Modern Warfare 2 (2009): الـKillstreak «Care Package» يحتاج 4 قتلة متتالية بدون Hardline (Call of Duty Wiki ومصدر ثانٍ).",
          "subject": [
            "Modern Warfare 2 (2009)",
            "Care Package"
          ],
          "readings": [
            {
              "source": "Call of Duty Wiki (Fandom)",
              "url": "https://callofduty.fandom.com/wiki/Killstreak",
              "quote": "Kills Required: 4 | Killstreak Reward: Care Package | Player must throw a red smoke grenade to mark the location of an air drop package containing a random killstreak or ammo."
            },
            {
              "source": "hXcHector (Call of Duty: Modern Warfare 2 Guide, page 6)",
              "url": "https://www.hxchector.com/call-of-duty-modern-warfare-2-guide/6",
              "quote": "Care Package / 4 Kills to Activate"
            }
          ],
          "prompt": "في Modern Warfare 2 (2009)، بدون Hardline: أي Killstreak يحتاج 4 قتلة متتالية؟",
          "options": [
            "Care Package",
            "UAV",
            "Sentry Gun",
            "Emergency Airdrop"
          ],
          "reasons": [
            "الأسهل، يبي 3 قتلات بس",
            "صندوق مثله بس يبي 5 قتلات",
            "إسقاط جوي بأربع صناديق، يبي 8 قتلات"
          ]
        },
        {
          "key": "mw2-counter-uav-4",
          "variant": "kill-cost",
          "brief": "Modern Warfare 2 (2009): الـKillstreak «Counter-UAV» يحتاج 4 قتلة متتالية بدون Hardline (Call of Duty Wiki ومصدر ثانٍ).",
          "subject": [
            "Modern Warfare 2 (2009)",
            "Counter-UAV"
          ],
          "readings": [
            {
              "source": "Call of Duty Wiki (Fandom)",
              "url": "https://callofduty.fandom.com/wiki/Killstreak",
              "quote": "Kills Required: 4 | Killstreak Reward: Counter-UAV | Deploys a UAV that disables the enemies' radar and renders hostile UAVs useless."
            },
            {
              "source": "hXcHector (Call of Duty: Modern Warfare 2 Guide, page 6)",
              "url": "https://www.hxchector.com/call-of-duty-modern-warfare-2-guide/6",
              "quote": "Counter-UAV / 4 Kills to Activate"
            }
          ],
          "prompt": "في Modern Warfare 2 (2009)، بدون Hardline: أي Killstreak يحتاج 4 قتلة متتالية؟",
          "options": [
            "Counter-UAV",
            "Sentry Gun",
            "Predator Missile",
            "EMP"
          ],
          "reasons": [
            "السنتري يبي 5 قتلات، قريب من الرقم",
            "صاروخ موجه يبي 5 قتلات",
            "يعطّل الإلكترونيات، بس يبي 15 قتلة"
          ]
        },
        {
          "key": "mw2-sentry-gun-5",
          "variant": "kill-cost",
          "brief": "Modern Warfare 2 (2009): الـKillstreak «Sentry Gun» يحتاج 5 قتلة متتالية بدون Hardline (Call of Duty Wiki ومصدر ثانٍ).",
          "subject": [
            "Modern Warfare 2 (2009)",
            "Sentry Gun"
          ],
          "readings": [
            {
              "source": "Call of Duty Wiki (Fandom)",
              "url": "https://callofduty.fandom.com/wiki/Killstreak",
              "quote": "Kills Required: 5 | Killstreak Reward: Sentry Gun | Player must throw a red smoke grenade to mark the location of an air drop package containing an M134 Minigun configured as an automatic M5 sentry gun."
            },
            {
              "source": "hXcHector (Call of Duty: Modern Warfare 2 Guide, page 6)",
              "url": "https://www.hxchector.com/call-of-duty-modern-warfare-2-guide/6",
              "quote": "Sentry Gun / 5 Kills to Activate"
            }
          ],
          "prompt": "في Modern Warfare 2 (2009)، بدون Hardline: أي Killstreak يحتاج 5 قتلة متتالية؟",
          "options": [
            "Sentry Gun",
            "Care Package",
            "Precision Airstrike",
            "Emergency Airdrop"
          ],
          "reasons": [
            "صندوق عادي يبي 4 قتلات",
            "ضربة جوية تبي 6 قتلات",
            "أربع صناديق دفعة، يبي 8 قتلات"
          ]
        },
        {
          "key": "mw2-predator-missile-5",
          "variant": "kill-cost",
          "brief": "Modern Warfare 2 (2009): الـKillstreak «Predator Missile» يحتاج 5 قتلة متتالية بدون Hardline (Call of Duty Wiki ومصدر ثانٍ).",
          "subject": [
            "Modern Warfare 2 (2009)",
            "Predator Missile"
          ],
          "readings": [
            {
              "source": "Call of Duty Wiki (Fandom)",
              "url": "https://callofduty.fandom.com/wiki/Killstreak",
              "quote": "Kills Required: 5 | Killstreak Reward: Predator Missile | Fires a single controllable AGM Hellfire from a Predator Drone."
            },
            {
              "source": "Call of Duty Wiki (Fandom)",
              "url": "https://callofduty.fandom.com/wiki/Predator_Missile",
              "quote": "The Predator Missile is acquired after a five killstreak (or four with Hardline)."
            },
            {
              "source": "hXcHector (Call of Duty: Modern Warfare 2 Guide, page 6)",
              "url": "https://www.hxchector.com/call-of-duty-modern-warfare-2-guide/6",
              "quote": "Predator Missile / 5 Kills to Activate"
            }
          ],
          "prompt": "في Modern Warfare 2 (2009)، بدون Hardline: أي Killstreak يحتاج 5 قتلة متتالية؟",
          "options": [
            "Predator Missile",
            "Counter-UAV",
            "Precision Airstrike",
            "Harrier Strike"
          ],
          "reasons": [
            "يشوّش الرادار، يبي 4 قتلات",
            "ضربة جوية تبي 6 قتلات",
            "طيارة الهارير تبي 7 قتلات"
          ]
        },
        {
          "key": "mw2-precision-airstrike-6",
          "variant": "kill-cost",
          "brief": "Modern Warfare 2 (2009): الـKillstreak «Precision Airstrike» يحتاج 6 قتلة متتالية بدون Hardline (Call of Duty Wiki ومصدر ثانٍ).",
          "subject": [
            "Modern Warfare 2 (2009)",
            "Precision Airstrike"
          ],
          "readings": [
            {
              "source": "Call of Duty Wiki (Fandom)",
              "url": "https://callofduty.fandom.com/wiki/Killstreak",
              "quote": "Kills Required: 6 | Killstreak Reward: Precision Airstrike | Initiates an airstrike on a targeted area much like the Airstrike in Call of Duty 4."
            },
            {
              "source": "hXcHector (Call of Duty: Modern Warfare 2 Guide, page 6)",
              "url": "https://www.hxchector.com/call-of-duty-modern-warfare-2-guide/6",
              "quote": "Precision Airstrike / 6 Kills to Activate"
            }
          ],
          "prompt": "في Modern Warfare 2 (2009)، بدون Hardline: أي Killstreak يحتاج 6 قتلة متتالية؟",
          "options": [
            "Precision Airstrike",
            "Predator Missile",
            "Harrier Strike",
            "Stealth Bomber"
          ],
          "reasons": [
            "صاروخ بس يبي 5 قتلات",
            "هارير تبي 7 قتلات",
            "قاذفة شبح تبي 9 قتلات"
          ]
        },
        {
          "key": "mw2-harrier-strike-7",
          "variant": "kill-cost",
          "brief": "Modern Warfare 2 (2009): الـKillstreak «Harrier Strike» يحتاج 7 قتلة متتالية بدون Hardline (Call of Duty Wiki ومصدر ثانٍ).",
          "subject": [
            "Modern Warfare 2 (2009)",
            "Harrier Strike"
          ],
          "readings": [
            {
              "source": "Call of Duty Wiki (Fandom)",
              "url": "https://callofduty.fandom.com/wiki/Killstreak",
              "quote": "Kills Required: 7 | Killstreak Reward: Harrier Strike | Deploys a small airstrike from two AV-8B Harrier IIs followed by one that will hover over the designated area and attack enemies with its under-mounted turret."
            },
            {
              "source": "Call of Duty Wiki (Fandom)",
              "url": "https://callofduty.fandom.com/wiki/Harrier_Strike",
              "quote": "The Harrier Strike is available after seven kills in a row are attained (six, with Hardline)."
            },
            {
              "source": "hXcHector (Call of Duty: Modern Warfare 2 Guide, page 6)",
              "url": "https://www.hxchector.com/call-of-duty-modern-warfare-2-guide/6",
              "quote": "Harrier Strike / 7 Kills to Activate"
            }
          ],
          "prompt": "في Modern Warfare 2 (2009)، بدون Hardline: أي Killstreak يحتاج 7 قتلة متتالية؟",
          "options": [
            "Harrier Strike",
            "Precision Airstrike",
            "Emergency Airdrop",
            "Stealth Bomber"
          ],
          "reasons": [
            "الضربة الدقيقة تبي 6 قتلات",
            "إسقاط الطوارئ يبي 8 قتلات",
            "قاذفة شبح تبي 9 قتلات"
          ]
        },
        {
          "key": "mw2-attack-helicopter-7",
          "variant": "kill-cost",
          "brief": "Modern Warfare 2 (2009): الـKillstreak «Attack Helicopter» يحتاج 7 قتلة متتالية بدون Hardline (Call of Duty Wiki ومصدر ثانٍ).",
          "subject": [
            "Modern Warfare 2 (2009)",
            "Attack Helicopter"
          ],
          "readings": [
            {
              "source": "Call of Duty Wiki (Fandom)",
              "url": "https://callofduty.fandom.com/wiki/Killstreak",
              "quote": "Kills Required: 7 | Killstreak Reward: Attack Helicopter | Deploys an Mi-24 Hind or AH-1 Cobra attack helicopter armed with a single machine gun that flies around the map and attacks enemy players."
            },
            {
              "source": "Call of Duty Wiki (Fandom)",
              "url": "https://callofduty.fandom.com/wiki/Attack_Helicopter",
              "quote": "appears in Call of Duty: Modern Warfare 2 as a seven killstreak reward (six with Hardline)"
            },
            {
              "source": "hXcHector (Call of Duty: Modern Warfare 2 Guide, page 6)",
              "url": "https://www.hxchector.com/call-of-duty-modern-warfare-2-guide/6",
              "quote": "Attack Helicopter / 7 Kills to Activate"
            }
          ],
          "prompt": "في Modern Warfare 2 (2009)، بدون Hardline: أي Killstreak يحتاج 7 قتلة متتالية؟",
          "options": [
            "Attack Helicopter",
            "Emergency Airdrop",
            "Pave Low",
            "Chopper Gunner"
          ],
          "reasons": [
            "إسقاط الطوارئ يبي 8 قتلات",
            "هيلكوبتر أقوى، يبي 9 قتلات",
            "تتحكم فيها بنفسك، تبي 11 قتلة"
          ]
        },
        {
          "key": "mw2-emergency-airdrop-8",
          "variant": "kill-cost",
          "brief": "Modern Warfare 2 (2009): الـKillstreak «Emergency Airdrop» يحتاج 8 قتلة متتالية بدون Hardline (Call of Duty Wiki ومصدر ثانٍ).",
          "subject": [
            "Modern Warfare 2 (2009)",
            "Emergency Airdrop"
          ],
          "readings": [
            {
              "source": "Call of Duty Wiki (Fandom)",
              "url": "https://callofduty.fandom.com/wiki/Killstreak",
              "quote": "Kills Required: 8 | Killstreak Reward: Emergency Airdrop | Deploys a C-130 cargo plane that drops four Care Packages."
            },
            {
              "source": "Call of Duty Wiki (Fandom)",
              "url": "https://callofduty.fandom.com/wiki/Emergency_Airdrop",
              "quote": "requires a killstreak of eight (seven if Hardline is used) instead of four."
            },
            {
              "source": "hXcHector (Call of Duty: Modern Warfare 2 Guide, page 6)",
              "url": "https://www.hxchector.com/call-of-duty-modern-warfare-2-guide/6",
              "quote": "Emergency Airdrop / 8 Kills to Activate"
            }
          ],
          "prompt": "في Modern Warfare 2 (2009)، بدون Hardline: أي Killstreak يحتاج 8 قتلة متتالية؟",
          "options": [
            "Emergency Airdrop",
            "Care Package",
            "Harrier Strike",
            "Pave Low"
          ],
          "reasons": [
            "الصندوق الواحد يبي 4 قتلات",
            "هارير تبي 7 قتلات",
            "باف لو تبي 9 قتلات"
          ]
        },
        {
          "key": "mw2-pave-low-9",
          "variant": "kill-cost",
          "brief": "Modern Warfare 2 (2009): الـKillstreak «Pave Low» يحتاج 9 قتلة متتالية بدون Hardline (Call of Duty Wiki ومصدر ثانٍ).",
          "subject": [
            "Modern Warfare 2 (2009)",
            "Pave Low"
          ],
          "readings": [
            {
              "source": "Call of Duty Wiki (Fandom)",
              "url": "https://callofduty.fandom.com/wiki/Killstreak",
              "quote": "Kills Required: 9 | Killstreak Reward: Pave Low | Deploys a Pave Low armed with two Miniguns."
            },
            {
              "source": "Call of Duty Wiki (Fandom)",
              "url": "https://callofduty.fandom.com/wiki/Pave_Low",
              "quote": "It is almost identical to the Pave Low kill streak in Call of Duty: Modern Warfare 2 in terms of function, except for the fact that its kill requirement has been raised by 3. [page states MW3 cost as 12-point; 12-3 = 9]"
            },
            {
              "source": "hXcHector (Call of Duty: Modern Warfare 2 Guide, page 6)",
              "url": "https://www.hxchector.com/call-of-duty-modern-warfare-2-guide/6",
              "quote": "Pave Low / 9 Kills to Activate"
            }
          ],
          "prompt": "في Modern Warfare 2 (2009)، بدون Hardline: أي Killstreak يحتاج 9 قتلة متتالية؟",
          "options": [
            "Pave Low",
            "Attack Helicopter",
            "Emergency Airdrop",
            "Chopper Gunner"
          ],
          "reasons": [
            "الهيلكوبتر الصغيرة تبي 7 قتلات",
            "إسقاط الطوارئ يبي 8 قتلات",
            "تشانر قنر تبي 11 قتلة"
          ]
        },
        {
          "key": "mw2-stealth-bomber-9",
          "variant": "kill-cost",
          "brief": "Modern Warfare 2 (2009): الـKillstreak «Stealth Bomber» يحتاج 9 قتلة متتالية بدون Hardline (Call of Duty Wiki ومصدر ثانٍ).",
          "subject": [
            "Modern Warfare 2 (2009)",
            "Stealth Bomber"
          ],
          "readings": [
            {
              "source": "Call of Duty Wiki (Fandom)",
              "url": "https://callofduty.fandom.com/wiki/Killstreak",
              "quote": "Kills Required: 9 | Killstreak Reward: Stealth Bomber | Deploys a B2 Spirit that is invisible to the enemy's radar."
            },
            {
              "source": "hXcHector (Call of Duty: Modern Warfare 2 Guide, page 6)",
              "url": "https://www.hxchector.com/call-of-duty-modern-warfare-2-guide/6",
              "quote": "Stealth Bomber / 9 Kills to Activate"
            }
          ],
          "prompt": "في Modern Warfare 2 (2009)، بدون Hardline: أي Killstreak يحتاج 9 قتلة متتالية؟",
          "options": [
            "Stealth Bomber",
            "Precision Airstrike",
            "Harrier Strike",
            "AC130"
          ],
          "reasons": [
            "ضربة جوية بس تبي 6 قتلات",
            "هارير تبي 7 قتلات",
            "غنشب الـ AC130 يبي 11 قتلة"
          ]
        },
        {
          "key": "mw2-chopper-gunner-11",
          "variant": "kill-cost",
          "brief": "Modern Warfare 2 (2009): الـKillstreak «Chopper Gunner» يحتاج 11 قتلة متتالية بدون Hardline (Call of Duty Wiki ومصدر ثانٍ).",
          "subject": [
            "Modern Warfare 2 (2009)",
            "Chopper Gunner"
          ],
          "readings": [
            {
              "source": "Call of Duty Wiki (Fandom)",
              "url": "https://callofduty.fandom.com/wiki/Killstreak",
              "quote": "Kills Required: 11 | Killstreak Reward: Chopper Gunner | Deploys an AH-64 Apache or Mi-28 Havoc attack helicopter, armed with a 25mm cannon, controlled by the player on the ground."
            },
            {
              "source": "hXcHector (Call of Duty: Modern Warfare 2 Guide, page 6)",
              "url": "https://www.hxchector.com/call-of-duty-modern-warfare-2-guide/6",
              "quote": "Chopper Gunner / 11 Kills to Activate"
            }
          ],
          "prompt": "في Modern Warfare 2 (2009)، بدون Hardline: أي Killstreak يحتاج 11 قتلة متتالية؟",
          "options": [
            "Chopper Gunner",
            "Attack Helicopter",
            "Pave Low",
            "EMP"
          ],
          "reasons": [
            "الهيلكوبتر العادية تبي 7 قتلات",
            "باف لو تبي 9 قتلات",
            "الإي إم بي يبي 15 قتلة"
          ]
        },
        {
          "key": "mw2-ac130-11",
          "variant": "kill-cost",
          "brief": "Modern Warfare 2 (2009): الـKillstreak «AC130» يحتاج 11 قتلة متتالية بدون Hardline (Call of Duty Wiki ومصدر ثانٍ).",
          "subject": [
            "Modern Warfare 2 (2009)",
            "AC130"
          ],
          "readings": [
            {
              "source": "Call of Duty Wiki (Fandom)",
              "url": "https://callofduty.fandom.com/wiki/Killstreak",
              "quote": "Kills Required: 11 | Killstreak Reward: AC130 | Deploys a Lockheed AC130 gunship controlled by the player on the ground."
            },
            {
              "source": "Call of Duty Wiki (Fandom)",
              "url": "https://callofduty.fandom.com/wiki/AC-130_(killstreak)",
              "quote": "It takes 11 kills to obtain or 10 with Hardline."
            },
            {
              "source": "hXcHector (Call of Duty: Modern Warfare 2 Guide, page 6)",
              "url": "https://www.hxchector.com/call-of-duty-modern-warfare-2-guide/6",
              "quote": "AC-130 / 11 Kills to Activate"
            }
          ],
          "prompt": "في Modern Warfare 2 (2009)، بدون Hardline: أي Killstreak يحتاج 11 قتلة متتالية؟",
          "options": [
            "AC130",
            "Harrier Strike",
            "Stealth Bomber",
            "EMP"
          ],
          "reasons": [
            "هارير تبي 7 قتلات",
            "قاذفة الشبح تبي 9 قتلات",
            "الإي إم بي يبي 15 قتلة"
          ]
        },
        {
          "key": "mw2-emp-15",
          "variant": "kill-cost",
          "brief": "Modern Warfare 2 (2009): الـKillstreak «EMP» يحتاج 15 قتلة متتالية بدون Hardline (Call of Duty Wiki ومصدر ثانٍ).",
          "subject": [
            "Modern Warfare 2 (2009)",
            "EMP"
          ],
          "readings": [
            {
              "source": "Call of Duty Wiki (Fandom)",
              "url": "https://callofduty.fandom.com/wiki/Killstreak",
              "quote": "Kills Required: 15 | Killstreak Reward: EMP | Deploys an electromagnetic pulse that destroys enemy killstreaks and disables enemies' HUDs, mini-map and electronic attachments, such as Holographic Sight."
            },
            {
              "source": "hXcHector (Call of Duty: Modern Warfare 2 Guide, page 6)",
              "url": "https://www.hxchector.com/call-of-duty-modern-warfare-2-guide/6",
              "quote": "EMP / 15 Kills to Activate"
            }
          ],
          "prompt": "في Modern Warfare 2 (2009)، بدون Hardline: أي Killstreak يحتاج 15 قتلة متتالية؟",
          "options": [
            "EMP",
            "Counter-UAV",
            "Chopper Gunner",
            "AC130"
          ],
          "reasons": [
            "يعمي الرادار، بس يبي 4 قتلات",
            "تشانر قنر يبي 11 قتلة",
            "الـ AC130 يبي 11 قتلة"
          ]
        },
        {
          "key": "bo-spy-plane-3",
          "variant": "kill-cost",
          "brief": "Black Ops (2010): الـKillstreak «Spy Plane» يحتاج 3 قتلة متتالية بدون Hardline (Call of Duty Wiki ومصدر ثانٍ).",
          "subject": [
            "Black Ops (2010)",
            "Spy Plane"
          ],
          "readings": [
            {
              "source": "Call of Duty Wiki (Fandom)",
              "url": "https://callofduty.fandom.com/wiki/Killstreak",
              "quote": "Kills Required: 3 | Killstreak Reward: Spy Plane | Displays enemy positions on mini-map, updating every 3–4 seconds for 45 seconds."
            },
            {
              "source": "SegmentNext - Call of Duty: Black Ops Killstreaks Guide (published 2019-11-04)",
              "url": "https://segmentnext.com/call-of-duty-black-ops-killstreaks-walkthrough",
              "quote": "Spy Plane - Kills required: 3"
            },
            {
              "source": "Engadget (pre-release preview, in-progress build, 2010-09-02) - supporting only",
              "url": "https://www.engadget.com/2010/09/02/call-of-duty-black-ops-killstreak-bonuses/",
              "quote": "3 Kills - Spy Plane"
            }
          ],
          "prompt": "في Black Ops (2010)، بدون Hardline: أي Killstreak يحتاج 3 قتلة متتالية؟",
          "options": [
            "Spy Plane",
            "SAM Turret",
            "Care Package",
            "Blackbird"
          ],
          "reasons": [
            "الـSAM يبي 4 قتلات، درجة وحدة فوقه",
            "الصندوق يبي 5 قتلات",
            "النسخة المطوّرة تبي 8 قتلات"
          ]
        },
        {
          "key": "bo-rc-xd-3",
          "variant": "kill-cost",
          "brief": "Black Ops (2010): الـKillstreak «RC-XD» يحتاج 3 قتلة متتالية بدون Hardline (Call of Duty Wiki ومصدر ثانٍ).",
          "subject": [
            "Black Ops (2010)",
            "RC-XD"
          ],
          "readings": [
            {
              "source": "Call of Duty Wiki (Fandom)",
              "url": "https://callofduty.fandom.com/wiki/Killstreak",
              "quote": "Kills Required: 3 | Killstreak Reward: RC-XD | A remote-controlled car strapped with explosives."
            },
            {
              "source": "SegmentNext - Call of Duty: Black Ops Killstreaks Guide (published 2019-11-04)",
              "url": "https://segmentnext.com/call-of-duty-black-ops-killstreaks-walkthrough",
              "quote": "RC-XD - Kills required: 3"
            },
            {
              "source": "Engadget (pre-release preview, in-progress build, 2010-09-02) - supporting only",
              "url": "https://www.engadget.com/2010/09/02/call-of-duty-black-ops-killstreak-bonuses/",
              "quote": "3 Kills - RC-XD"
            }
          ],
          "prompt": "في Black Ops (2010)، بدون Hardline: أي Killstreak يحتاج 3 قتلة متتالية؟",
          "options": [
            "RC-XD",
            "SAM Turret",
            "Mortar Team",
            "Valkyrie Rockets"
          ],
          "reasons": [
            "مضاد الطيران يبي 4 قتلات",
            "المورتر يبي 6 قتلات",
            "صواريخ فالكيري تبي 7 قتلات"
          ]
        },
        {
          "key": "bo-counter-spy-plane-4",
          "variant": "kill-cost",
          "brief": "Black Ops (2010): الـKillstreak «Counter-Spy Plane» يحتاج 4 قتلة متتالية بدون Hardline (Call of Duty Wiki ومصدر ثانٍ).",
          "subject": [
            "Black Ops (2010)",
            "Counter-Spy Plane"
          ],
          "readings": [
            {
              "source": "Call of Duty Wiki (Fandom)",
              "url": "https://callofduty.fandom.com/wiki/Killstreak",
              "quote": "Kills Required: 4 | Killstreak Reward: Counter-Spy Plane | Jams enemy radar when used."
            },
            {
              "source": "Call of Duty Wiki (Fandom)",
              "url": "https://callofduty.fandom.com/wiki/Counter-Spy_Plane",
              "quote": "appears in Call of Duty: Black Ops as a 4 killstreak."
            },
            {
              "source": "SegmentNext - Call of Duty: Black Ops Killstreaks Guide (published 2019-11-04)",
              "url": "https://segmentnext.com/call-of-duty-black-ops-killstreaks-walkthrough",
              "quote": "Counter-Spy Plane - Kills required: 4"
            },
            {
              "source": "Engadget (pre-release preview, in-progress build, 2010-09-02) - supporting only",
              "url": "https://www.engadget.com/2010/09/02/call-of-duty-black-ops-killstreak-bonuses/",
              "quote": "4 Kills - Counter-Spy Plane"
            }
          ],
          "prompt": "في Black Ops (2010)، بدون Hardline: أي Killstreak يحتاج 4 قتلة متتالية؟",
          "options": [
            "Counter-Spy Plane",
            "RC-XD",
            "Care Package",
            "Blackbird"
          ],
          "reasons": [
            "الـRC-XD يبي 3 قتلات، أول درجة في السلّم",
            "الصندوق يبي 5 قتلات",
            "بلاك بيرد يبي 8 قتلات"
          ]
        },
        {
          "key": "bo-sam-turret-4",
          "variant": "kill-cost",
          "brief": "Black Ops (2010): الـKillstreak «SAM Turret» يحتاج 4 قتلة متتالية بدون Hardline (Call of Duty Wiki ومصدر ثانٍ).",
          "subject": [
            "Black Ops (2010)",
            "SAM Turret"
          ],
          "readings": [
            {
              "source": "Call of Duty Wiki (Fandom)",
              "url": "https://callofduty.fandom.com/wiki/Killstreak",
              "quote": "Kills Required: 4 | Killstreak Reward: SAM Turret | Airdrop a SAM (Surface-to-Air Missile) Turret."
            },
            {
              "source": "SegmentNext - Call of Duty: Black Ops Killstreaks Guide (published 2019-11-04)",
              "url": "https://segmentnext.com/call-of-duty-black-ops-killstreaks-walkthrough",
              "quote": "SAM Turret - Kills required: 4"
            },
            {
              "source": "Engadget (pre-release preview, in-progress build, 2010-09-02) - supporting only",
              "url": "https://www.engadget.com/2010/09/02/call-of-duty-black-ops-killstreak-bonuses/",
              "quote": "4 Kills - SAM Turret"
            }
          ],
          "prompt": "في Black Ops (2010)، بدون Hardline: أي Killstreak يحتاج 4 قتلة متتالية؟",
          "options": [
            "SAM Turret",
            "RC-XD",
            "Sentry Gun",
            "Valkyrie Rockets"
          ],
          "reasons": [
            "السيارة تبي 3 قتلات",
            "السنتري تبي 6 قتلات",
            "فالكيري تبي 7 قتلات"
          ]
        },
        {
          "key": "bo-care-package-5",
          "variant": "kill-cost",
          "brief": "Black Ops (2010): الـKillstreak «Care Package» يحتاج 5 قتلة متتالية بدون Hardline (Call of Duty Wiki ومصدر ثانٍ).",
          "subject": [
            "Black Ops (2010)",
            "Care Package"
          ],
          "readings": [
            {
              "source": "Call of Duty Wiki (Fandom)",
              "url": "https://callofduty.fandom.com/wiki/Killstreak",
              "quote": "Kills Required: 5 | Killstreak Reward: Care Package | Airdrop a random killstreak reward, ammunition, a Death Machine or a Grim Reaper."
            },
            {
              "source": "Call of Duty Wiki (Fandom)",
              "url": "https://callofduty.fandom.com/wiki/Care_Package",
              "quote": "It now requires a five killstreak (four with Hardline) to obtain"
            },
            {
              "source": "SegmentNext - Call of Duty: Black Ops Killstreaks Guide (published 2019-11-04)",
              "url": "https://segmentnext.com/call-of-duty-black-ops-killstreaks-walkthrough",
              "quote": "Care Package - Kills required: 5"
            },
            {
              "source": "Engadget (pre-release preview, in-progress build, 2010-09-02) - supporting only",
              "url": "https://www.engadget.com/2010/09/02/call-of-duty-black-ops-killstreak-bonuses/",
              "quote": "5 Kills - Care Package"
            }
          ],
          "prompt": "في Black Ops (2010)، بدون Hardline: أي Killstreak يحتاج 5 قتلة متتالية؟",
          "options": [
            "Care Package",
            "SAM Turret",
            "Sentry Gun",
            "Rolling Thunder"
          ],
          "reasons": [
            "ترس مضاد الطيران يبي 4 قتلات",
            "السنتري يبي 6 قتلات",
            "رولينق ثندر يبي 8 قتلات"
          ]
        },
        {
          "key": "bo-napalm-strike-5",
          "variant": "kill-cost",
          "brief": "Black Ops (2010): الـKillstreak «Napalm Strike» يحتاج 5 قتلة متتالية بدون Hardline (Call of Duty Wiki ومصدر ثانٍ).",
          "subject": [
            "Black Ops (2010)",
            "Napalm Strike"
          ],
          "readings": [
            {
              "source": "Call of Duty Wiki (Fandom)",
              "url": "https://callofduty.fandom.com/wiki/Killstreak",
              "quote": "Kills Required: 5 | Killstreak Reward: Napalm Strike | Drops napalm on a designated area of the map."
            },
            {
              "source": "Call of Duty Wiki (Fandom)",
              "url": "https://callofduty.fandom.com/wiki/Napalm_Strike",
              "quote": "The Napalm Strike is a 5-killstreak (4 with Hardline) air-strike type reward"
            },
            {
              "source": "SegmentNext - Call of Duty: Black Ops Killstreaks Guide (published 2019-11-04)",
              "url": "https://segmentnext.com/call-of-duty-black-ops-killstreaks-walkthrough",
              "quote": "Napalm Strike - Kills required: 5"
            },
            {
              "source": "Engadget (pre-release preview, in-progress build, 2010-09-02) - supporting only",
              "url": "https://www.engadget.com/2010/09/02/call-of-duty-black-ops-killstreak-bonuses/",
              "quote": "5 Kills - Napalm Strike"
            }
          ],
          "prompt": "في Black Ops (2010)، بدون Hardline: أي Killstreak يحتاج 5 قتلة متتالية؟",
          "options": [
            "Napalm Strike",
            "Counter-Spy Plane",
            "Mortar Team",
            "Rolling Thunder"
          ],
          "reasons": [
            "تشويش الرادار يبي 4 قتلات",
            "المورتر يبي 6 قتلات",
            "القاذفة تبي 8 قتلات"
          ]
        },
        {
          "key": "bo-sentry-gun-6",
          "variant": "kill-cost",
          "brief": "Black Ops (2010): الـKillstreak «Sentry Gun» يحتاج 6 قتلة متتالية بدون Hardline (Call of Duty Wiki ومصدر ثانٍ).",
          "subject": [
            "Black Ops (2010)",
            "Sentry Gun"
          ],
          "readings": [
            {
              "source": "Call of Duty Wiki (Fandom)",
              "url": "https://callofduty.fandom.com/wiki/Killstreak",
              "quote": "Kills Required: 6 | Killstreak Reward: Sentry Gun | Airdrop a placeable Sentry Gun that shoots at enemies when it detects them."
            },
            {
              "source": "Call of Duty Wiki (Fandom)",
              "url": "https://callofduty.fandom.com/wiki/Sentry_Gun",
              "quote": "It requires 6 Kills, unlike 5 in Call of Duty: Modern Warfare 2."
            },
            {
              "source": "SegmentNext - Call of Duty: Black Ops Killstreaks Guide (published 2019-11-04)",
              "url": "https://segmentnext.com/call-of-duty-black-ops-killstreaks-walkthrough",
              "quote": "Sentry Gun - Kills required: 6"
            },
            {
              "source": "Engadget (pre-release preview, in-progress build, 2010-09-02) - supporting only",
              "url": "https://www.engadget.com/2010/09/02/call-of-duty-black-ops-killstreak-bonuses/",
              "quote": "6 Kills - Sentry Gun"
            }
          ],
          "prompt": "في Black Ops (2010)، بدون Hardline: أي Killstreak يحتاج 6 قتلة متتالية؟",
          "options": [
            "Sentry Gun",
            "SAM Turret",
            "Care Package",
            "Attack Helicopter"
          ],
          "reasons": [
            "الصاروخ الأرضي يبي 4 قتلات",
            "الصندوق يبي 5 قتلات",
            "هيلكوبتر كوبرا تبي 7 قتلات"
          ]
        },
        {
          "key": "bo-mortar-team-6",
          "variant": "kill-cost",
          "brief": "Black Ops (2010): الـKillstreak «Mortar Team» يحتاج 6 قتلة متتالية بدون Hardline (Call of Duty Wiki ومصدر ثانٍ).",
          "subject": [
            "Black Ops (2010)",
            "Mortar Team"
          ],
          "readings": [
            {
              "source": "Call of Duty Wiki (Fandom)",
              "url": "https://callofduty.fandom.com/wiki/Killstreak",
              "quote": "Kills Required: 6 | Killstreak Reward: Mortar Team | Targets three locations to bombard with Mortar Strikes."
            },
            {
              "source": "SegmentNext - Call of Duty: Black Ops Killstreaks Guide (published 2019-11-04)",
              "url": "https://segmentnext.com/call-of-duty-black-ops-killstreaks-walkthrough",
              "quote": "Mortar Team - Kills required: 6"
            },
            {
              "source": "Engadget (pre-release preview, in-progress build, 2010-09-02) - supporting only",
              "url": "https://www.engadget.com/2010/09/02/call-of-duty-black-ops-killstreak-bonuses/",
              "quote": "6 Kills - Mortar Team"
            }
          ],
          "prompt": "في Black Ops (2010)، بدون Hardline: أي Killstreak يحتاج 6 قتلة متتالية؟",
          "options": [
            "Mortar Team",
            "Napalm Strike",
            "Valkyrie Rockets",
            "Rolling Thunder"
          ],
          "reasons": [
            "نابالم يبي 5 قتلات",
            "فالكيري تبي 7 قتلات",
            "رولينق ثندر يبي 8 قتلات"
          ]
        },
        {
          "key": "bo-attack-helicopter-7",
          "variant": "kill-cost",
          "brief": "Black Ops (2010): الـKillstreak «Attack Helicopter» يحتاج 7 قتلة متتالية بدون Hardline (Call of Duty Wiki ومصدر ثانٍ).",
          "subject": [
            "Black Ops (2010)",
            "Attack Helicopter"
          ],
          "readings": [
            {
              "source": "Call of Duty Wiki (Fandom)",
              "url": "https://callofduty.fandom.com/wiki/Killstreak",
              "quote": "Kills Required: 7 | Killstreak Reward: Attack Helicopter | Call in a AH-1 Cobra attack helicopter that can be destroyed; however, it possesses a set of flares."
            },
            {
              "source": "SegmentNext - Call of Duty: Black Ops Killstreaks Guide (published 2019-11-04)",
              "url": "https://segmentnext.com/call-of-duty-black-ops-killstreaks-walkthrough",
              "quote": "Attack Helicopter - Kills required: 7"
            },
            {
              "source": "Engadget (pre-release preview, in-progress build, 2010-09-02) - supporting only",
              "url": "https://www.engadget.com/2010/09/02/call-of-duty-black-ops-killstreak-bonuses/",
              "quote": "7 Kills - Attack Helicopter"
            }
          ],
          "prompt": "في Black Ops (2010)، بدون Hardline: أي Killstreak يحتاج 7 قتلة متتالية؟",
          "options": [
            "Attack Helicopter",
            "Mortar Team",
            "Chopper Gunner",
            "Gunship"
          ],
          "reasons": [
            "المورتر يبي 6 قتلات",
            "تشانر قنر يبي 9 قتلات",
            "الغنشب يبي 11 قتلة"
          ]
        },
        {
          "key": "bo-valkyrie-rockets-7",
          "variant": "kill-cost",
          "brief": "Black Ops (2010): الـKillstreak «Valkyrie Rockets» يحتاج 7 قتلة متتالية بدون Hardline (Call of Duty Wiki ومصدر ثانٍ).",
          "subject": [
            "Black Ops (2010)",
            "Valkyrie Rockets"
          ],
          "readings": [
            {
              "source": "Call of Duty Wiki (Fandom)",
              "url": "https://callofduty.fandom.com/wiki/Killstreak",
              "quote": "Kills Required: 7 | Killstreak Reward: Valkyrie Rockets | A surface-to-air missile launcher with two controllable missiles."
            },
            {
              "source": "Call of Duty Wiki (Fandom)",
              "url": "https://callofduty.fandom.com/wiki/Valkyrie_Rockets",
              "quote": "is a seven-killstreak (six with Hardline) reward in Call of Duty: Black Ops."
            },
            {
              "source": "SegmentNext - Call of Duty: Black Ops Killstreaks Guide (published 2019-11-04)",
              "url": "https://segmentnext.com/call-of-duty-black-ops-killstreaks-walkthrough",
              "quote": "Valkyrie Rockets - Kills required: 7"
            },
            {
              "source": "Engadget (pre-release preview, in-progress build, 2010-09-02) - supporting only",
              "url": "https://www.engadget.com/2010/09/02/call-of-duty-black-ops-killstreak-bonuses/",
              "quote": "7 Kills - Valkyrie Rockets"
            }
          ],
          "prompt": "في Black Ops (2010)، بدون Hardline: أي Killstreak يحتاج 7 قتلة متتالية؟",
          "options": [
            "Valkyrie Rockets",
            "Mortar Team",
            "Rolling Thunder",
            "Chopper Gunner"
          ],
          "reasons": [
            "المورتر يبي 6 قتلات",
            "القاذفة تبي 8 قتلات",
            "تشانر قنر يبي 9 قتلات"
          ]
        },
        {
          "key": "bo-blackbird-8",
          "variant": "kill-cost",
          "brief": "Black Ops (2010): الـKillstreak «Blackbird» يحتاج 8 قتلة متتالية بدون Hardline (Call of Duty Wiki ومصدر ثانٍ).",
          "subject": [
            "Black Ops (2010)",
            "Blackbird"
          ],
          "readings": [
            {
              "source": "Call of Duty Wiki (Fandom)",
              "url": "https://callofduty.fandom.com/wiki/Killstreak",
              "quote": "Kills Required: 8 | Killstreak Reward: Blackbird | Call in an SR-71 Blackbird which shows enemies and the directions in which they are facing."
            },
            {
              "source": "SegmentNext - Call of Duty: Black Ops Killstreaks Guide (published 2019-11-04)",
              "url": "https://segmentnext.com/call-of-duty-black-ops-killstreaks-walkthrough",
              "quote": "Blackbird - Kills required: 8"
            },
            {
              "source": "Engadget (pre-release preview, in-progress build, 2010-09-02) - supporting only",
              "url": "https://www.engadget.com/2010/09/02/call-of-duty-black-ops-killstreak-bonuses/",
              "quote": "8 Kills - Blackbird"
            }
          ],
          "prompt": "في Black Ops (2010)، بدون Hardline: أي Killstreak يحتاج 8 قتلة متتالية؟",
          "options": [
            "Blackbird",
            "Spy Plane",
            "Attack Helicopter",
            "Chopper Gunner"
          ],
          "reasons": [
            "الطيارة العادية تبي 3 قتلات",
            "الكوبرا تبي 7 قتلات",
            "تشانر قنر يبي 9 قتلات"
          ]
        },
        {
          "key": "bo-rolling-thunder-8",
          "variant": "kill-cost",
          "brief": "Black Ops (2010): الـKillstreak «Rolling Thunder» يحتاج 8 قتلة متتالية بدون Hardline (Call of Duty Wiki ومصدر ثانٍ).",
          "subject": [
            "Black Ops (2010)",
            "Rolling Thunder"
          ],
          "readings": [
            {
              "source": "Call of Duty Wiki (Fandom)",
              "url": "https://callofduty.fandom.com/wiki/Killstreak",
              "quote": "Kills Required: 8 | Killstreak Reward: Rolling Thunder | Call in a B-52 Carpet Bomber which bombards an ordered area."
            },
            {
              "source": "Call of Duty Wiki (Fandom)",
              "url": "https://callofduty.fandom.com/wiki/Rolling_Thunder",
              "quote": "Rolling Thunder is an 8-killstreak (7 with Hardline) air-strike type reward"
            },
            {
              "source": "SegmentNext - Call of Duty: Black Ops Killstreaks Guide (published 2019-11-04)",
              "url": "https://segmentnext.com/call-of-duty-black-ops-killstreaks-walkthrough",
              "quote": "Rolling Thunder - Kills required: 8"
            },
            {
              "source": "Engadget (pre-release preview, in-progress build, 2010-09-02) - supporting only",
              "url": "https://www.engadget.com/2010/09/02/call-of-duty-black-ops-killstreak-bonuses/",
              "quote": "8 Kills - \"Rolling Thunder\""
            }
          ],
          "prompt": "في Black Ops (2010)، بدون Hardline: أي Killstreak يحتاج 8 قتلة متتالية؟",
          "options": [
            "Rolling Thunder",
            "Napalm Strike",
            "Mortar Team",
            "Gunship"
          ],
          "reasons": [
            "نابالم يبي 5 قتلات",
            "المورتر يبي 6 قتلات",
            "الغنشب يبي 11 قتلة"
          ]
        },
        {
          "key": "bo-chopper-gunner-9",
          "variant": "kill-cost",
          "brief": "Black Ops (2010): الـKillstreak «Chopper Gunner» يحتاج 9 قتلة متتالية بدون Hardline (Call of Duty Wiki ومصدر ثانٍ).",
          "subject": [
            "Black Ops (2010)",
            "Chopper Gunner"
          ],
          "readings": [
            {
              "source": "Call of Duty Wiki (Fandom)",
              "url": "https://callofduty.fandom.com/wiki/Killstreak",
              "quote": "Kills Required: 9 | Killstreak Reward: Chopper Gunner | Be the door gunner of a Huey as it makes circles around the map."
            },
            {
              "source": "Call of Duty Wiki (Fandom)",
              "url": "https://callofduty.fandom.com/wiki/Chopper_Gunner",
              "quote": "it only requires a killstreak of 9 (8 with the Hardline perk)."
            },
            {
              "source": "SegmentNext - Call of Duty: Black Ops Killstreaks Guide (published 2019-11-04)",
              "url": "https://segmentnext.com/call-of-duty-black-ops-killstreaks-walkthrough",
              "quote": "Chopper Gun - Kills required: 9"
            },
            {
              "source": "Engadget (pre-release preview, in-progress build, 2010-09-02) - supporting only",
              "url": "https://www.engadget.com/2010/09/02/call-of-duty-black-ops-killstreak-bonuses/",
              "quote": "9 Kills - Chopper Gunner"
            }
          ],
          "prompt": "في Black Ops (2010)، بدون Hardline: أي Killstreak يحتاج 9 قتلة متتالية؟",
          "options": [
            "Chopper Gunner",
            "Attack Helicopter",
            "Rolling Thunder",
            "Gunship"
          ],
          "reasons": [
            "الكوبرا تبي 7 قتلات",
            "القاذفة تبي 8 قتلات",
            "الغنشب يبي 11 قتلة"
          ]
        },
        {
          "key": "bo-attack-dogs-11",
          "variant": "kill-cost",
          "brief": "Black Ops (2010): الـKillstreak «Attack Dogs» يحتاج 11 قتلة متتالية بدون Hardline (Call of Duty Wiki ومصدر ثانٍ).",
          "subject": [
            "Black Ops (2010)",
            "Attack Dogs"
          ],
          "readings": [
            {
              "source": "Call of Duty Wiki (Fandom)",
              "url": "https://callofduty.fandom.com/wiki/Killstreak",
              "quote": "Kills Required: 11 | Killstreak Reward: Attack Dogs | Call in a pack of vicious attack dogs that hunt down enemy players and kill them in one hit."
            },
            {
              "source": "Call of Duty Wiki (Fandom)",
              "url": "https://callofduty.fandom.com/wiki/Attack_Dogs",
              "quote": "Attack Dogs make a return in Call of Duty: Black Ops, and have been upgraded to an 11-killstreak reward in multiplayer."
            },
            {
              "source": "SegmentNext - Call of Duty: Black Ops Killstreaks Guide (published 2019-11-04)",
              "url": "https://segmentnext.com/call-of-duty-black-ops-killstreaks-walkthrough",
              "quote": "Attack Dogs - Kills required: 11"
            },
            {
              "source": "Engadget (pre-release preview, in-progress build, 2010-09-02) - supporting only",
              "url": "https://www.engadget.com/2010/09/02/call-of-duty-black-ops-killstreak-bonuses/",
              "quote": "11 Kills - Attack Dogs"
            }
          ],
          "prompt": "في Black Ops (2010)، بدون Hardline: أي Killstreak يحتاج 11 قتلة متتالية؟",
          "options": [
            "Attack Dogs",
            "Attack Helicopter",
            "Rolling Thunder",
            "Chopper Gunner"
          ],
          "reasons": [
            "الكوبرا تبي 7 قتلات",
            "القاذفة تبي 8 قتلات",
            "تشانر قنر يبي 9 قتلات"
          ]
        },
        {
          "key": "bo-gunship-11",
          "variant": "kill-cost",
          "brief": "Black Ops (2010): الـKillstreak «Gunship» يحتاج 11 قتلة متتالية بدون Hardline (Call of Duty Wiki ومصدر ثانٍ).",
          "subject": [
            "Black Ops (2010)",
            "Gunship"
          ],
          "readings": [
            {
              "source": "Call of Duty Wiki (Fandom)",
              "url": "https://callofduty.fandom.com/wiki/Killstreak",
              "quote": "Kills Required: 11 | Killstreak Reward: Gunship | }."
            },
            {
              "source": "Call of Duty Wiki (Fandom)",
              "url": "https://callofduty.fandom.com/wiki/Gunship_(Black_Ops)",
              "quote": "is awarded upon achieving an 11 killstreak, or a 10 killstreak while using Hardline."
            },
            {
              "source": "SegmentNext - Call of Duty: Black Ops Killstreaks Guide (published 2019-11-04)",
              "url": "https://segmentnext.com/call-of-duty-black-ops-killstreaks-walkthrough",
              "quote": "Gunship - Kills required: 11"
            },
            {
              "source": "Engadget (pre-release preview, in-progress build, 2010-09-02) - supporting only",
              "url": "https://www.engadget.com/2010/09/02/call-of-duty-black-ops-killstreak-bonuses/",
              "quote": "11 Kills - Gunship"
            }
          ],
          "prompt": "في Black Ops (2010)، بدون Hardline: أي Killstreak يحتاج 11 قتلة متتالية؟",
          "options": [
            "Gunship",
            "Attack Helicopter",
            "Blackbird",
            "Chopper Gunner"
          ],
          "reasons": [
            "الكوبرا تبي 7 قتلات",
            "بلاك بيرد يبي 8 قتلات",
            "تشانر قنر يبي 9 قتلات"
          ]
        }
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
