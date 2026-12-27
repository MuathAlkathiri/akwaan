# Scope Knowledge Profile: overwatch

## Identity / Boundaries
Defines exactly what belongs in overwatch and what crosses into other scopes.

## Experience-Native Knowledge
What fans of overwatch know from playing/watching, not from reading wikis.

## Strong Content Territories
Strong: High-stakes ability audio cues, character-specific voice lines that indicate immediate gameplay threats.

## Weak / Boring Territories
Weak: Patch note cooldown adjustments, exact health numbers.

## Evidence Opportunities
Where to find the best IMAGE / AUDIO / TEXT for overwatch.

## Terminology / Aliases
Canonical names and acceptable variants for overwatch.

## Ambiguity Traps
Common pitfalls (e.g., remakes, reboots, localized names) specific to overwatch.

## Scope-Specific Taste
Questions must feel like a satisfying overwatch moment.

### Legacy Taxonomy Data:
# Overwatch Knowledge

## Identity and Vocabulary

Key sets include playable heroes (e.g. Reinhardt, Tracer, Mercy, Genji, Zarya),
the three roles (tank, damage, support), abilities, ultimates, maps, gameplay
modes, esports leagues, and lore factions (Overwatch, Talon, Shimada Clan,
Null Sector). Series context: Overwatch (2016) and Overwatch 2 (2022).

## Stable Classifications

Hero-to-role assignment (tank/damage/support), hero origin country, map game
mode, and the ability/ultimate-to-hero mapping are deterministic across
versions and can be treated as stable. Roster counts are only stable when a
release or season date is attached.

## Recognition Saturation

Reinhardt, Tracer, Mercy, Genji, and other launch-era icons are instantly
recognized by many casual players. Use them as context or comparison rather
than relying on bare identification.

## Media Anchors

Distinctive hero silhouettes, ability and ultimate effects, iconic map areas,
clean UI elements, and bounded gameplay clips. Avoid menus or audio that state
the intended result.

## Ambiguity and Sources

Translation differs across regions (hero and ability names are localized).
Balance-patch changelogs and seasonal roster changes (new heroes, hero pools,
role changes) require a version and date label. Prefer official Blizzard game
data and publisher material, supported by reliable gameplay evidence when
needed.

## Machine-Readable Family Catalog

هذه العوائل والزوايا من تصميم عوائل فيديو قيمز المعتمد بتاريخ 2026-12-02. كل عائلة هنا ملك لهذا السكوب؛ المشتركة مكررة في سكوباتها المقصودة. `status: paused` يعني أن زاوية الوسائط معتمدة تصميميًا وتنتظر أصلًا مرخّصًا ومسار عرض صالحًا، ولا تُعرض للمولد حاليًا. عوائل الأرقام غير المعلّقة مؤهلة لمين أقرب بعد تثبيت الجزء/الإصدار والتوثيق. اقرأ خصمك: `odd-ability` (قالب ability-names) و`wrong-role`، نصّيتين بلا صورة ومن bank فقط (قرار المالك 2026-12-12).

```akwaan-families
{
  "version": 1,
  "scope": "video-games.overwatch",
  "pictureSubject": {
    "realm": "in-game",
    "title": "Overwatch",
    "titleAr": "أوفرواتش",
    "fandomWiki": "overwatch"
  },
  "families": [
    {
      "familyKey": "place-and-map",
      "name": "اعرف المكان والخريطة",
      "description": "صورة جزء من خريطة أو نقطة هدف؛ تحديد الخريطة أو الموقع بس الأماكن اللي تنعرف من نظرة، والمعلم نفسه يملأ الصورة.",
      "playerSolve": "صورة جزء من خريطة أو نقطة هدف؛ تحديد الخريطة أو الموقع",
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
      "description": "صوت ألتمت مميز من ثانية أو ثانيتين، والسؤال «الألتمت هذا لأي بطل؟». الإجابة اسم البطل، لا اسم القدرة (D-130). بس الأصوات المشهورة اللي يعرفها أي لاعب، والمقطع واضح بدون موسيقى ولا كلام فوقه.",
      "playerSolve": "صوت ألتمت مميز من داخل اللعبة (مثل صوت قنبلة D.Va، أو «It's High Noon» لـCassidy، أو «Die! Die! Die!» لـReaper)، والسؤال «الألتمت هذا لأي بطل؟». الإجابة اسم البطل بالإنجليزي كما يعرفه اللاعبون (D-124)، والخيارات الثلاثة الباقية أبطال من نفس الدور. الصوت ما ينطق اسم البطل ولا اسم القدرة. ابدأ بألتمتات الأبطال المعروفة اللي صوتها واضح. الصوت أصلي من اللعبة: المحرك يدوّر عليه في ويكي أوفرواتش ويعرضه على المراجع. اكتب audioSubject بالضبط بصيغة اسم ملف الويكي: «<Hero> - <جملة الألتمت>» مثل «D.Va - Nerf this» أو «Cassidy - It's high noon»، بدون علامات تعجب (D-130).",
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
      "description": "جملة صوتية (voice line) لبطل مكتوبة بالنص كما يقولها في اللعبة، والسؤال «من القائل؟». الإجابة اسم البطل (D-130). بس الجمل اللي صارت أيقونية ويرددها اللاعبين، مثل «It's High Noon».",
      "playerSolve": "جملة البطل لما يرسبن أو يختارونه في بداية الماتش (spawn / hero-select line)، مكتوبة بالنص بلغتها الأصلية كما ينطقها البطل في اللعبة، والسؤال «من القائل؟». البداية بجمل الرسبن لأنها الأشهر وما تكون صعبة جدًا. الجملة ما تحتوي اسم البطل ولا لقبه ولا شي يكشفه مباشرة. الإجابة اسم البطل بالإنجليزي (D-124)، والخيارات الثلاثة الباقية أبطال يقدر واحد يتخيّلهم يقولونها (نفس الدور أو نفس الطابع). الجملة لازم تكون حرفية من اللعبة، ما تُخترع ولا تُعاد صياغتها (D-130).",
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
      "name": "التعرف البصري على البطل",
      "description": "صورة رسمية لبطل أو لقطة منظور من داخل اللعبة؛ تحديد البطل أو معلومة ثابتة عنه (مثل دولته). لا تسأل «وش اسم هذي القدرة/الألتمت» من صورة: الأيقونة أو اللقطة تكتب اسم القدرة غالبًا فتكشف الإجابة (D-130). صوت القدرة مكانه recognize-sound في المرحلة. كل سؤال عن نوع واحد مكتوب في السؤال: «وش هالسلاح؟» أو «مين هالشخصية؟» أو «وش هالقدرة؟». ممنوع «وش هذا؟».",
      "playerSolve": "صورة رسمية لبطل أو لقطة منظور من داخل اللعبة؛ تحديد البطل أو معلومة ثابتة عنه (مثل دولته). لا تسأل «وش اسم هذي القدرة/الألتمت» من صورة: الأيقونة أو اللقطة تكتب اسم القدرة غالبًا فتكشف الإجابة (D-130). صوت القدرة مكانه recognize-sound في المرحلة.",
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
      "description": "مدة تبريد أو مدى أو نقاط حياة وقدرات مقارنة بمرجعين تعرض في مين أقرب كموضع بين مرجعين من الإصدار نفسه، بمقياس رقمي بين مرجعين. بس الأرقام اللي عاشها اللاعب وهو يلعب. ممنوع عدد التروفيات والغربان والمقتنيات والإنجازات.",
      "playerSolve": "مدة تبريد أو مدى أو نقاط حياة وقدرات مقارنة بمرجعين",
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
      "familyKey": "hero-perks",
      "name": "Perks الأبطال",
      "description": "أيقونة Perk ظاهرة؛ تحديد صاحبها أو اسمها",
      "playerSolve": "أيقونة Perk ظاهرة؛ تحديد صاحبها أو اسمها",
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
      "evidenceType": "image",
      "imageAcquisition": "retrieve",
      "pausedFor": [
        "marhala",
        "read-your-opponent"
      ],
      "pausedReason": "دفعة staging 6b132440 (2026-12-04): الـPerks اللي طلعت (Charge Boost لـReinhardt، Rapid Recovery لـMercy) ما ثبّتها التحقق، وما انوجدت لها أيقونة. تعود بعد قائمة موثّقة بأسماء الـPerks الحقيقية لكل بطل مع أيقوناتها (Data)."
    },
    {
      "familyKey": "stadium-mode",
      "name": "Stadium",
      "description": "صورة عنصر أو قوة أو اختيار من طور Stadium؛ تحديد الاسم",
      "playerSolve": "صورة عنصر أو قوة أو اختيار من طور Stadium؛ تحديد الاسم",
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
      "evidenceType": "image",
      "imageAcquisition": "retrieve",
      "pausedFor": [
        "marhala",
        "read-your-opponent"
      ],
      "pausedReason": "دفعة staging 6b132440 (2026-12-04): الموديل اخترع أسماء عامة لعناصر Stadium وقواه (Ultimate Charge، Health Surge، Bulwark، Hero Swap…)، فما ثبّت التحقق ولا وحدة، وما انوجدت ولا صورة. تعود بعد قائمة موثّقة بعناصر Stadium وقواه الحقيقية مع أيقوناتها (Data)."
    },
    {
      "familyKey": "odd-ability",
      "name": "القدرة الدخيلة",
      "description": "أربع قدرات بأسمائها: ثلاث لبطل واحد وواحدة دخيلة من بطل ثاني؛ تحديد الدخيلة. اقرأ خصمك تسحبها نصّية من bank (قالب ability-names)؛ قالب الأيقونات موقوف.",
      "playerSolve": "«أي قدرة مو حق <البطل>؟» وأربع قدرات بأسمائها الإنجليزية كما في اللعبة (D-124): ثلاث للبطل وواحدة لبطل ثاني. الدخيلة تشبه قدرات البطل بالاسم أو بالفكرة (Swift Strike لـGenji بين قدرات Kiriko). السؤال وخياراته من bank فقط (content-sources/video-games/overwatch/hero-abilities.json، صفحات الأبطال الرسمية مثبّتة على Season 6: Chasing Shadows (patch 2026-12-08))، ولا يُكتب اسم قدرة من الذاكرة (D-006). ممنوع اسم قدرة فيه اسم البطل، وممنوع اسم يشترك فيه بطلين (Call Mech، Eject!، Take Aim، Wall Climb).",
      "modality": "text",
      "mechanicFit": {
        "marhala": "EXCELLENT",
        "read-your-opponent": "EXCELLENT",
        "bomb": "EXCELLENT",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "status": "active",
      "evidenceType": "none",
      "pausedFor": [
        "bomb",
        "marhala"
      ],
      "variants": [
        {
          "key": "ability-icons",
          "name": "أيقونات القدرات",
          "brief": "أربع أيقونات قدرات في صورة واحدة مركّبة، واحدة لا تخص البطل؛ تحديد الدخيل",
          "evidenceType": "image",
          "imageAcquisition": "upload",
          "status": "paused",
          "pausedReason": "تحتاج تركيب صورة واحدة من أربع أيقونات، والمحرك ما يركّبها. لو رجعت، تحتاج answerModes يرجع لها match.",
          "imagePartCount": 4
        },
        {
          "key": "ability-names",
          "name": "أسماء القدرات",
          "brief": "أربع قدرات مكتوبة بأسمائها الإنجليزية كما في اللعبة (D-124)، ثلاث لبطل واحد وواحدة لبطل ثاني؛ السؤال «أي قدرة مو حق <البطل>؟» والإجابة القدرة الدخيلة. الدخيلة تشبه قدرات البطل بالاسم أو بالفكرة (Swift Strike لـGenji بين قدرات Kiriko). ممنوع اسم قدرة فيه اسم البطل. الأسماء من بنك موثّق مثبّت على Season، لا من الذاكرة (D-006).",
          "evidenceType": "none"
        }
      ],
      "capacity": 30,
      "bank": [
        {
          "key": "kiriko-genji",
          "variant": "ability-names",
          "brief": "أوفرواتش (Season 6: Chasing Shadows (patch 2026-12-08)): Swift Strike قدرة Genji، وSwift Step، Protection Suzu، Kitsune Rush من قدرات Kiriko (صفحات الأبطال الرسمية وويكي أوفرواتش)",
          "subject": [
            "Kiriko",
            "Swift Strike",
            "Genji"
          ],
          "readings": [
            {
              "source": "Overwatch official hero page (Genji)",
              "url": "https://overwatch.blizzard.com/en-us/heroes/genji/",
              "quote": "Swift Strike: Rapidly dash forward and inflict damage on enemies. Eliminations reset the cooldown."
            },
            {
              "source": "Overwatch official hero page (Kiriko), ability list",
              "url": "https://overwatch.blizzard.com/en-us/heroes/kiriko/",
              "quote": "Healing Ofuda · Kunai · Swift Step · Protection Suzu · Kitsune Rush"
            }
          ],
          "prompt": "أي قدرة مو حق Kiriko؟",
          "options": [
            "Swift Strike",
            "Swift Step",
            "Protection Suzu",
            "Kitsune Rush"
          ],
          "reasons": [
            "Swift Step اسمه يشبه Swift Strike، فاللي ما يتذكر بالضبط يحسبه الدخيل.",
            "Protection Suzu اسم ياباني غريب على اللي ما يلعب Kiriko.",
            "Kitsune Rush ألتمت، واللي يتوقع السؤال عن القدرات العادية يشك فيه."
          ]
        },
        {
          "key": "moira-ana",
          "variant": "ability-names",
          "brief": "أوفرواتش (Season 6: Chasing Shadows (patch 2026-12-08)): Biotic Grenade قدرة Ana، وBiotic Grasp، Fade، Coalescence من قدرات Moira (صفحات الأبطال الرسمية وويكي أوفرواتش)",
          "subject": [
            "Moira",
            "Biotic Grenade",
            "Ana"
          ],
          "readings": [
            {
              "source": "Overwatch official hero page (Ana)",
              "url": "https://overwatch.blizzard.com/en-us/heroes/ana/",
              "quote": "Biotic Grenade: Throws a grenade that heals and increases healing on allies, while damaging and preventing healing on enemies."
            },
            {
              "source": "Overwatch official hero page (Moira), ability list",
              "url": "https://overwatch.blizzard.com/en-us/heroes/moira/",
              "quote": "Biotic Grasp · Biotic Orb · Fade · Coalescence"
            }
          ],
          "prompt": "أي قدرة مو حق Moira؟",
          "options": [
            "Biotic Grenade",
            "Biotic Grasp",
            "Fade",
            "Coalescence"
          ],
          "reasons": [
            "Biotic Grasp وBiotic Grenade نفس الكلمة، فاللاعب يحتار أيهم لـMoira.",
            "Fade اختفاء سريع، ويشبه Wraith Form حق Reaper.",
            "Coalescence اسم علمي غريب، واللي ما يلعب Moira يحسبه الدخيل."
          ]
        },
        {
          "key": "ana-soldier-76",
          "variant": "ability-names",
          "brief": "أوفرواتش (Season 6: Chasing Shadows (patch 2026-12-08)): Biotic Field قدرة Soldier: 76، وSleep Dart، Biotic Rifle، Nano Boost من قدرات Ana (صفحات الأبطال الرسمية وويكي أوفرواتش)",
          "subject": [
            "Ana",
            "Biotic Field",
            "Soldier: 76"
          ],
          "readings": [
            {
              "source": "Overwatch official hero page (Soldier: 76)",
              "url": "https://overwatch.blizzard.com/en-us/heroes/soldier-76/",
              "quote": "Biotic Field: Deploy a field that heals you and your allies."
            },
            {
              "source": "Overwatch official hero page (Ana), ability list",
              "url": "https://overwatch.blizzard.com/en-us/heroes/ana/",
              "quote": "Biotic Rifle · Sleep Dart · Biotic Grenade · Nano Boost"
            }
          ],
          "prompt": "أي قدرة مو حق Ana؟",
          "options": [
            "Biotic Field",
            "Sleep Dart",
            "Biotic Rifle",
            "Nano Boost"
          ],
          "reasons": [
            "Sleep Dart تنويم، شي ما يتوقعه اللي ما يلعب Ana.",
            "Biotic Rifle وBiotic Field نفس البداية، فيحتار.",
            "Nano Boost اسمه تقني، يناسب Soldier: 76 أو Baptiste."
          ]
        },
        {
          "key": "soldier-76-pharah",
          "variant": "ability-names",
          "brief": "أوفرواتش (Season 6: Chasing Shadows (patch 2026-12-08)): Barrage قدرة Pharah، وSprint، Helix Rockets، Tactical Visor من قدرات Soldier: 76 (صفحات الأبطال الرسمية وويكي أوفرواتش)",
          "subject": [
            "Soldier: 76",
            "Barrage",
            "Pharah"
          ],
          "readings": [
            {
              "source": "Overwatch official hero page (Pharah)",
              "url": "https://overwatch.blizzard.com/en-us/heroes/pharah/",
              "quote": "Barrage: Launch a continuous volley of mini-rockets."
            },
            {
              "source": "Overwatch official hero page (Soldier: 76), ability list",
              "url": "https://overwatch.blizzard.com/en-us/heroes/soldier-76/",
              "quote": "Heavy Pulse Rifle · Sprint · Biotic Field · Helix Rockets · Tactical Visor"
            }
          ],
          "prompt": "أي قدرة مو حق Soldier: 76؟",
          "options": [
            "Barrage",
            "Sprint",
            "Helix Rockets",
            "Tactical Visor"
          ],
          "reasons": [
            "Sprint اسم عام، أي بطل يركض.",
            "Helix Rockets صواريخ، وBarrage صواريخ، فيحتار أيهم الدخيل.",
            "Tactical Visor ألتمت، واللي يدوّر على قدرة عادية يشك فيه."
          ]
        },
        {
          "key": "reinhardt-brigitte",
          "variant": "ability-names",
          "brief": "أوفرواتش (Season 6: Chasing Shadows (patch 2026-12-08)): Shield Bash قدرة Brigitte، وCharge، Fire Strike، Earthshatter من قدرات Reinhardt (صفحات الأبطال الرسمية وويكي أوفرواتش)",
          "subject": [
            "Reinhardt",
            "Shield Bash",
            "Brigitte"
          ],
          "readings": [
            {
              "source": "Overwatch official hero page (Brigitte)",
              "url": "https://overwatch.blizzard.com/en-us/heroes/brigitte/",
              "quote": "Shield Bash: Available when Barrier Shield is deployed. Dash forward to knock back an enemy."
            },
            {
              "source": "Overwatch official hero page (Reinhardt), ability list",
              "url": "https://overwatch.blizzard.com/en-us/heroes/reinhardt/",
              "quote": "Rocket Hammer · Charge · Fire Strike · Barrier Field · Earthshatter"
            }
          ],
          "prompt": "أي قدرة مو حق Reinhardt؟",
          "options": [
            "Shield Bash",
            "Charge",
            "Fire Strike",
            "Earthshatter"
          ],
          "reasons": [
            "Charge هجوم بالجسم مثل Shield Bash.",
            "Fire Strike اسم يناسب أكثر من بطل.",
            "Earthshatter ضربة أرض، واللي يخلطها مع Seismic Slam يشك."
          ]
        },
        {
          "key": "brigitte-reinhardt",
          "variant": "ability-names",
          "brief": "أوفرواتش (Season 6: Chasing Shadows (patch 2026-12-08)): Barrier Field قدرة Reinhardt، وRocket Flail، Repair Pack، Inspire من قدرات Brigitte (صفحات الأبطال الرسمية وويكي أوفرواتش)",
          "subject": [
            "Brigitte",
            "Barrier Field",
            "Reinhardt"
          ],
          "readings": [
            {
              "source": "Overwatch official hero page (Reinhardt)",
              "url": "https://overwatch.blizzard.com/en-us/heroes/reinhardt/",
              "quote": "Barrier Field: Hold to deploy a frontal energy barrier."
            },
            {
              "source": "Overwatch official hero page (Brigitte), ability list",
              "url": "https://overwatch.blizzard.com/en-us/heroes/brigitte/",
              "quote": "Rocket Flail · Repair Pack · Whip Shot · Barrier Shield · Shield Bash · Rally · Inspire"
            }
          ],
          "prompt": "أي قدرة مو حق Brigitte؟",
          "options": [
            "Barrier Field",
            "Rocket Flail",
            "Repair Pack",
            "Inspire"
          ],
          "reasons": [
            "Rocket Flail سلاح ثقيل يوحي بـReinhardt.",
            "Repair Pack تصليح، يوحي بـTorbjörn.",
            "Inspire اسم ما يعرفه إلا اللي يلعب Brigitte."
          ]
        },
        {
          "key": "genji-hanzo",
          "variant": "ability-names",
          "brief": "أوفرواتش (Season 6: Chasing Shadows (patch 2026-12-08)): Dragonstrike قدرة Hanzo، وDeflect، Dragonblade، Cyber-Agility من قدرات Genji (صفحات الأبطال الرسمية وويكي أوفرواتش)",
          "subject": [
            "Genji",
            "Dragonstrike",
            "Hanzo"
          ],
          "readings": [
            {
              "source": "Overwatch official hero page (Hanzo)",
              "url": "https://overwatch.blizzard.com/en-us/heroes/hanzo/",
              "quote": "Dragonstrike: Launch a deadly Dragon Spirit that devastates enemies it passes through."
            },
            {
              "source": "Overwatch official hero page (Genji), ability list",
              "url": "https://overwatch.blizzard.com/en-us/heroes/genji/",
              "quote": "Shuriken · Deflect · Swift Strike · Dragonblade · Cyber-Agility"
            }
          ],
          "prompt": "أي قدرة مو حق Genji؟",
          "options": [
            "Dragonstrike",
            "Deflect",
            "Dragonblade",
            "Cyber-Agility"
          ],
          "reasons": [
            "Dragonblade وDragonstrike كلهم تنين، فيحتار.",
            "Deflect اسم عام.",
            "Cyber-Agility اسم ما يعرفه إلا اللي يقرأ القدرات."
          ]
        },
        {
          "key": "hanzo-freja",
          "variant": "ability-names",
          "brief": "أوفرواتش (Season 6: Chasing Shadows (patch 2026-12-08)): Bola Shot قدرة Freja، وStorm Bow، Storm Arrows، Lunge من قدرات Hanzo (صفحات الأبطال الرسمية وويكي أوفرواتش)",
          "subject": [
            "Hanzo",
            "Bola Shot",
            "Freja"
          ],
          "readings": [
            {
              "source": "Overwatch official hero page (Freja)",
              "url": "https://overwatch.blizzard.com/en-us/heroes/freja/",
              "quote": "Bola Shot: Fire an explosive bola. Hitting an enemy wraps them up and pulls in other nearby enemies."
            },
            {
              "source": "Overwatch official hero page (Hanzo), ability list",
              "url": "https://overwatch.blizzard.com/en-us/heroes/hanzo/",
              "quote": "Storm Bow · Storm Arrows · Sonic Arrow · Lunge · Dragonstrike · Wall Climb"
            }
          ],
          "prompt": "أي قدرة مو حق Hanzo؟",
          "options": [
            "Bola Shot",
            "Storm Bow",
            "Storm Arrows",
            "Lunge"
          ],
          "reasons": [
            "Storm Bow وStorm Arrows نفس الكلمة، فاللي يدوّر على الدخيل يشك في وحدة منهم.",
            "Lunge اسم جديد على اللي لعب Hanzo قديم.",
            "Storm Arrows رمي من بعيد، وBola Shot رمي من بعيد، فاللي ما يعرف Freja يحسبها لـHanzo."
          ]
        },
        {
          "key": "tracer-echo",
          "variant": "ability-names",
          "brief": "أوفرواتش (Season 6: Chasing Shadows (patch 2026-12-08)): Sticky Bombs قدرة Echo، وBlink، Recall، Pulse Bomb من قدرات Tracer (صفحات الأبطال الرسمية وويكي أوفرواتش)",
          "subject": [
            "Tracer",
            "Sticky Bombs",
            "Echo"
          ],
          "readings": [
            {
              "source": "Overwatch official hero page (Echo)",
              "url": "https://overwatch.blizzard.com/en-us/heroes/echo/",
              "quote": "Sticky Bombs: Fire a volley of sticky bombs that detonate after a delay."
            },
            {
              "source": "Overwatch official hero page (Tracer), ability list",
              "url": "https://overwatch.blizzard.com/en-us/heroes/tracer/",
              "quote": "Pulse Pistols · Blink · Recall · Pulse Bomb"
            }
          ],
          "prompt": "أي قدرة مو حق Tracer؟",
          "options": [
            "Sticky Bombs",
            "Blink",
            "Recall",
            "Pulse Bomb"
          ],
          "reasons": [
            "Pulse Bomb قنبلة لاصقة مثل Sticky Bombs بالضبط.",
            "Blink اسم عام لأي انتقال.",
            "Recall اسم يناسب أكثر من بطل."
          ]
        },
        {
          "key": "echo-juno",
          "variant": "ability-names",
          "brief": "أوفرواتش (Season 6: Chasing Shadows (patch 2026-12-08)): Glide Boost قدرة Juno، وTri-Shot، Focusing Beam، Duplicate من قدرات Echo (صفحات الأبطال الرسمية وويكي أوفرواتش)",
          "subject": [
            "Echo",
            "Glide Boost",
            "Juno"
          ],
          "readings": [
            {
              "source": "Overwatch official hero page (Juno)",
              "url": "https://overwatch.blizzard.com/en-us/heroes/juno/",
              "quote": "Glide Boost: Glide horizontally with increased movement speed."
            },
            {
              "source": "Overwatch official hero page (Echo), ability list",
              "url": "https://overwatch.blizzard.com/en-us/heroes/echo/",
              "quote": "Tri-Shot · Sticky Bombs · Flight · Focusing Beam · Duplicate · Glide"
            }
          ],
          "prompt": "أي قدرة مو حق Echo؟",
          "options": [
            "Glide Boost",
            "Tri-Shot",
            "Focusing Beam",
            "Duplicate"
          ],
          "reasons": [
            "Tri-Shot اسم بسيط يناسب أي بطل.",
            "Focusing Beam شعاع، يشبه شعاع Zarya.",
            "Duplicate نسخ، شي غريب على اللي ما يعرف Echo."
          ]
        },
        {
          "key": "mercy-baptiste",
          "variant": "ability-names",
          "brief": "أوفرواتش (Season 6: Chasing Shadows (patch 2026-12-08)): Immortality Field قدرة Baptiste، وGuardian Angel، Resurrect، Valkyrie من قدرات Mercy (صفحات الأبطال الرسمية وويكي أوفرواتش)",
          "subject": [
            "Mercy",
            "Immortality Field",
            "Baptiste"
          ],
          "readings": [
            {
              "source": "Overwatch official hero page (Baptiste)",
              "url": "https://overwatch.blizzard.com/en-us/heroes/baptiste/",
              "quote": "Immortality Field: Toss a device that prevents allies from dying. The device can be destroyed."
            },
            {
              "source": "Overwatch official hero page (Mercy), ability list",
              "url": "https://overwatch.blizzard.com/en-us/heroes/mercy/",
              "quote": "Caduceus Staff · Caduceus Blaster · Guardian Angel · Resurrect · Angelic Descent · Valkyrie"
            }
          ],
          "prompt": "أي قدرة مو حق Mercy؟",
          "options": [
            "Immortality Field",
            "Guardian Angel",
            "Resurrect",
            "Valkyrie"
          ],
          "reasons": [
            "Guardian Angel وImmortality Field كلهم حماية من الموت.",
            "Resurrect إحياء، قريب من فكرة Immortality.",
            "Valkyrie اسم أسطوري يناسب أبطال ثانين."
          ]
        },
        {
          "key": "zenyatta-moira",
          "variant": "ability-names",
          "brief": "أوفرواتش (Season 6: Chasing Shadows (patch 2026-12-08)): Biotic Orb قدرة Moira، وOrb of Discord، Orb of Harmony، Transcendence من قدرات Zenyatta (صفحات الأبطال الرسمية وويكي أوفرواتش)",
          "subject": [
            "Zenyatta",
            "Biotic Orb",
            "Moira"
          ],
          "readings": [
            {
              "source": "Overwatch official hero page (Moira)",
              "url": "https://overwatch.blizzard.com/en-us/heroes/moira/",
              "quote": "Biotic Orb: Launch a bouncing sphere that either heals nearby allies or damages nearby enemies."
            },
            {
              "source": "Overwatch official hero page (Zenyatta), ability list",
              "url": "https://overwatch.blizzard.com/en-us/heroes/zenyatta/",
              "quote": "Orb of Destruction · Orb of Discord · Orb of Harmony · Transcendence · Snap Kick"
            }
          ],
          "prompt": "أي قدرة مو حق Zenyatta؟",
          "options": [
            "Biotic Orb",
            "Orb of Discord",
            "Orb of Harmony",
            "Transcendence"
          ],
          "reasons": [
            "ثلاث كرات Orb، فاللاعب يحتار أي كرة لـZenyatta.",
            "Orb of Harmony علاج، مثل Biotic Orb.",
            "Transcendence ألتمت، واللي يتوقع السؤال عن الكرات يشك فيه."
          ]
        },
        {
          "key": "lucio-hanzo",
          "variant": "ability-names",
          "brief": "أوفرواتش (Season 6: Chasing Shadows (patch 2026-12-08)): Sonic Arrow قدرة Hanzo، وCrossfade، Amp It Up، Sound Barrier من قدرات Lúcio (صفحات الأبطال الرسمية وويكي أوفرواتش)",
          "subject": [
            "Lúcio",
            "Sonic Arrow",
            "Hanzo"
          ],
          "readings": [
            {
              "source": "Overwatch official hero page (Hanzo)",
              "url": "https://overwatch.blizzard.com/en-us/heroes/hanzo/",
              "quote": "Sonic Arrow: Reveals enemies for a short time upon impact."
            },
            {
              "source": "Overwatch official hero page (Lúcio), ability list",
              "url": "https://overwatch.blizzard.com/en-us/heroes/lucio/",
              "quote": "Sonic Amplifier · Crossfade · Amp It Up · Soundwave · Sound Barrier · Wall Ride"
            }
          ],
          "prompt": "أي قدرة مو حق Lúcio؟",
          "options": [
            "Sonic Arrow",
            "Crossfade",
            "Amp It Up",
            "Sound Barrier"
          ],
          "reasons": [
            "Crossfade مصطلح DJ، بس ما يعرفه إلا اللي يلعب.",
            "Amp It Up صوت مثل Sonic Arrow.",
            "Sound Barrier وSonic Arrow كلهم صوت."
          ]
        },
        {
          "key": "dva-sigma",
          "variant": "ability-names",
          "brief": "أوفرواتش (Season 6: Chasing Shadows (patch 2026-12-08)): Kinetic Grasp قدرة Sigma، وBoosters، Micro Missiles، Self-Destruct من قدرات D.Va (صفحات الأبطال الرسمية وويكي أوفرواتش)",
          "subject": [
            "D.Va",
            "Kinetic Grasp",
            "Sigma"
          ],
          "readings": [
            {
              "source": "Overwatch official hero page (Sigma)",
              "url": "https://overwatch.blizzard.com/en-us/heroes/sigma/",
              "quote": "Kinetic Grasp: Absorb projectiles in front of you and convert them into extra health."
            },
            {
              "source": "Overwatch official hero page (D.Va), ability list",
              "url": "https://overwatch.blizzard.com/en-us/heroes/dva/",
              "quote": "Fusion Cannons · Light Gun · Boosters · Defense Matrix · Micro Missiles · Self-Destruct · Call Mech · Eject!"
            }
          ],
          "prompt": "أي قدرة مو حق D.Va؟",
          "options": [
            "Kinetic Grasp",
            "Boosters",
            "Micro Missiles",
            "Self-Destruct"
          ],
          "reasons": [
            "Boosters دفع وطيران، يشبه Jump Pack حق Winston.",
            "Micro Missiles صواريخ، توحي بـPharah.",
            "Self-Destruct تفجير، يوحي بـJunkrat."
          ]
        },
        {
          "key": "sigma-zarya",
          "variant": "ability-names",
          "brief": "أوفرواتش (Season 6: Chasing Shadows (patch 2026-12-08)): Graviton Surge قدرة Zarya، وAccretion، Experimental Barrier، Gravitic Flux من قدرات Sigma (صفحات الأبطال الرسمية وويكي أوفرواتش)",
          "subject": [
            "Sigma",
            "Graviton Surge",
            "Zarya"
          ],
          "readings": [
            {
              "source": "Overwatch official hero page (Zarya)",
              "url": "https://overwatch.blizzard.com/en-us/heroes/zarya/",
              "quote": "Graviton Surge: Launch a gravity well that pulls enemies to it."
            },
            {
              "source": "Overwatch official hero page (Sigma), ability list",
              "url": "https://overwatch.blizzard.com/en-us/heroes/sigma/",
              "quote": "Hyperspheres · Kinetic Grasp · Accretion · Experimental Barrier · Gravitic Flux"
            }
          ],
          "prompt": "أي قدرة مو حق Sigma؟",
          "options": [
            "Graviton Surge",
            "Accretion",
            "Experimental Barrier",
            "Gravitic Flux"
          ],
          "reasons": [
            "Gravitic Flux وGraviton Surge كلهم جاذبية، فيحتار.",
            "Accretion اسم علمي غريب.",
            "Experimental Barrier درع، وZarya عندها دروع."
          ]
        },
        {
          "key": "zarya-winston",
          "variant": "ability-names",
          "brief": "أوفرواتش (Season 6: Chasing Shadows (patch 2026-12-08)): Barrier Projector قدرة Winston، وParticle Barrier، Projected Barrier، Particle Cannon من قدرات Zarya (صفحات الأبطال الرسمية وويكي أوفرواتش)",
          "subject": [
            "Zarya",
            "Barrier Projector",
            "Winston"
          ],
          "readings": [
            {
              "source": "Overwatch official hero page (Winston)",
              "url": "https://overwatch.blizzard.com/en-us/heroes/winston/",
              "quote": "Barrier Projector: Deploy a protective energy dome."
            },
            {
              "source": "Overwatch official hero page (Zarya), ability list",
              "url": "https://overwatch.blizzard.com/en-us/heroes/zarya/",
              "quote": "Particle Cannon · Particle Barrier · Projected Barrier · Graviton Surge · Energy"
            }
          ],
          "prompt": "أي قدرة مو حق Zarya؟",
          "options": [
            "Barrier Projector",
            "Particle Barrier",
            "Projected Barrier",
            "Particle Cannon"
          ],
          "reasons": [
            "Projected Barrier وBarrier Projector نفس الكلمات بترتيب ثاني.",
            "Particle Barrier درع ثالث في نفس الخيارات.",
            "Particle Cannon سلاح، واللي يدوّر على الدروع يشك فيه."
          ]
        },
        {
          "key": "winston-pharah",
          "variant": "ability-names",
          "brief": "أوفرواتش (Season 6: Chasing Shadows (patch 2026-12-08)): Jump Jet قدرة Pharah، وJump Pack، Primal Rage، Tesla Cannon من قدرات Winston (صفحات الأبطال الرسمية وويكي أوفرواتش)",
          "subject": [
            "Winston",
            "Jump Jet",
            "Pharah"
          ],
          "readings": [
            {
              "source": "Overwatch official hero page (Pharah)",
              "url": "https://overwatch.blizzard.com/en-us/heroes/pharah/",
              "quote": "Jump Jet: Fly rapidly upwards. Grants some fuel."
            },
            {
              "source": "Overwatch official hero page (Winston), ability list",
              "url": "https://overwatch.blizzard.com/en-us/heroes/winston/",
              "quote": "Tesla Cannon · Jump Pack · Barrier Projector · Primal Rage"
            }
          ],
          "prompt": "أي قدرة مو حق Winston؟",
          "options": [
            "Jump Jet",
            "Jump Pack",
            "Primal Rage",
            "Tesla Cannon"
          ],
          "reasons": [
            "Jump Pack وJump Jet نفس البداية، فيحتار.",
            "Primal Rage الألتمت، واسمه يناسب أي وحش.",
            "Tesla Cannon شعاع كهرباء، يوحي بسلاح Zarya."
          ]
        },
        {
          "key": "pharah-junkrat",
          "variant": "ability-names",
          "brief": "أوفرواتش (Season 6: Chasing Shadows (patch 2026-12-08)): Concussion Mine قدرة Junkrat، وConcussive Blast، Rocket Launcher، Hover Jets من قدرات Pharah (صفحات الأبطال الرسمية وويكي أوفرواتش)",
          "subject": [
            "Pharah",
            "Concussion Mine",
            "Junkrat"
          ],
          "readings": [
            {
              "source": "Overwatch official hero page (Junkrat)",
              "url": "https://overwatch.blizzard.com/en-us/heroes/junkrat/",
              "quote": "Concussion Mine: Throw a knockback mine with LSHIFT then detonate it with ABILITY 1."
            },
            {
              "source": "Overwatch official hero page (Pharah), ability list",
              "url": "https://overwatch.blizzard.com/en-us/heroes/pharah/",
              "quote": "Rocket Launcher · Jet Dash · Jump Jet · Concussive Blast · Barrage · Hover Jets"
            }
          ],
          "prompt": "أي قدرة مو حق Pharah؟",
          "options": [
            "Concussion Mine",
            "Concussive Blast",
            "Rocket Launcher",
            "Hover Jets"
          ],
          "reasons": [
            "Concussive Blast وConcussion Mine نفس الكلمة تقريبًا.",
            "Rocket Launcher اسم عام، وأكثر من بطل يرمي صواريخ.",
            "Hover Jets طيران، يشبه Jump Pack حق Winston."
          ]
        },
        {
          "key": "junkrat-ashe",
          "variant": "ability-names",
          "brief": "أوفرواتش (Season 6: Chasing Shadows (patch 2026-12-08)): Dynamite قدرة Ashe، وSteel Trap، RIP-Tire، Frag Launcher من قدرات Junkrat (صفحات الأبطال الرسمية وويكي أوفرواتش)",
          "subject": [
            "Junkrat",
            "Dynamite",
            "Ashe"
          ],
          "readings": [
            {
              "source": "Overwatch official hero page (Ashe)",
              "url": "https://overwatch.blizzard.com/en-us/heroes/ashe/",
              "quote": "Dynamite: Throw an explosive that detonates after a short delay or immediately when shot."
            },
            {
              "source": "Overwatch official hero page (Junkrat), ability list",
              "url": "https://overwatch.blizzard.com/en-us/heroes/junkrat/",
              "quote": "Frag Launcher · Concussion Mine · Steel Trap · RIP-Tire · Total Mayhem"
            }
          ],
          "prompt": "أي قدرة مو حق Junkrat؟",
          "options": [
            "Dynamite",
            "Steel Trap",
            "RIP-Tire",
            "Frag Launcher"
          ],
          "reasons": [
            "Steel Trap فخ، يوحي بـWidowmaker.",
            "RIP-Tire اسم غريب على اللي ما يلعب.",
            "Frag Launcher متفجرات، وDynamite متفجرات."
          ]
        },
        {
          "key": "ashe-cassidy",
          "variant": "ability-names",
          "brief": "أوفرواتش (Season 6: Chasing Shadows (patch 2026-12-08)): Peacekeeper قدرة Cassidy، وCoach Gun، The Viper، B.O.B. من قدرات Ashe (صفحات الأبطال الرسمية وويكي أوفرواتش)",
          "subject": [
            "Ashe",
            "Peacekeeper",
            "Cassidy"
          ],
          "readings": [
            {
              "source": "Overwatch official hero page (Cassidy)",
              "url": "https://overwatch.blizzard.com/en-us/heroes/cassidy/",
              "quote": "Peacekeeper: Accurate, powerful revolver. Wildly fire remaining rounds."
            },
            {
              "source": "Overwatch official hero page (Ashe), ability list",
              "url": "https://overwatch.blizzard.com/en-us/heroes/ashe/",
              "quote": "The Viper · Coach Gun · Dynamite · B.O.B."
            }
          ],
          "prompt": "أي قدرة مو حق Ashe؟",
          "options": [
            "Peacekeeper",
            "Coach Gun",
            "The Viper",
            "B.O.B."
          ],
          "reasons": [
            "Coach Gun سلاح كاوبوي مثل Peacekeeper.",
            "The Viper بندقية، وPeacekeeper مسدس، فالاثنين أسماء أسلحة كاوبوي.",
            "B.O.B. اسم شخصية، واللي ما يعرفه يحسبه دخيل."
          ]
        },
        {
          "key": "mei-hazard",
          "variant": "ability-names",
          "brief": "أوفرواتش (Season 6: Chasing Shadows (patch 2026-12-08)): Jagged Wall قدرة Hazard، وIce Wall، Cryo-Freeze، Blizzard من قدرات Mei (صفحات الأبطال الرسمية وويكي أوفرواتش)",
          "subject": [
            "Mei",
            "Jagged Wall",
            "Hazard"
          ],
          "readings": [
            {
              "source": "Overwatch official hero page (Hazard)",
              "url": "https://overwatch.blizzard.com/en-us/heroes/hazard/",
              "quote": "Jagged Wall: Launch a spiked wall that damages and knocks back nearby enemies."
            },
            {
              "source": "Overwatch official hero page (Mei), ability list",
              "url": "https://overwatch.blizzard.com/en-us/heroes/mei/",
              "quote": "Endothermic Blaster · Cryo-Freeze · Ice Wall · Blizzard"
            }
          ],
          "prompt": "أي قدرة مو حق Mei؟",
          "options": [
            "Jagged Wall",
            "Ice Wall",
            "Cryo-Freeze",
            "Blizzard"
          ],
          "reasons": [
            "Ice Wall وJagged Wall كلهم جدار، فيحتار.",
            "Cryo-Freeze اسم علمي.",
            "Blizzard الألتمت، واسمه اسم الشركة."
          ]
        },
        {
          "key": "reaper-sombra",
          "variant": "ability-names",
          "brief": "أوفرواتش (Season 6: Chasing Shadows (patch 2026-12-08)): Translocator قدرة Sombra، وShadow Step، Wraith Form، Death Blossom من قدرات Reaper (صفحات الأبطال الرسمية وويكي أوفرواتش)",
          "subject": [
            "Reaper",
            "Translocator",
            "Sombra"
          ],
          "readings": [
            {
              "source": "Overwatch official hero page (Sombra)",
              "url": "https://overwatch.blizzard.com/en-us/heroes/sombra/",
              "quote": "Translocator: Throw a beacon and teleport to it. Become stealthed for a short duration after teleporting."
            },
            {
              "source": "Overwatch official hero page (Reaper), ability list",
              "url": "https://overwatch.blizzard.com/en-us/heroes/reaper/",
              "quote": "Hellfire Shotguns · Shadow Step · Wraith Form · Death Blossom · The Reaping"
            }
          ],
          "prompt": "أي قدرة مو حق Reaper؟",
          "options": [
            "Translocator",
            "Shadow Step",
            "Wraith Form",
            "Death Blossom"
          ],
          "reasons": [
            "Wraith Form يختفي ويصير شبح، واللي يدوّر على الاختفاء يشك فيه.",
            "Shadow Step انتقال لمكان ثاني مثل Translocator بالضبط.",
            "Death Blossom اسم شاعري يناسب أبطال ثانين."
          ]
        },
        {
          "key": "widowmaker-wrecking-ball",
          "variant": "ability-names",
          "brief": "أوفرواتش (Season 6: Chasing Shadows (patch 2026-12-08)): Grappling Claw قدرة Wrecking Ball، وGrappling Hook، Venom Mine، Infra-Sight من قدرات Widowmaker (صفحات الأبطال الرسمية وويكي أوفرواتش)",
          "subject": [
            "Widowmaker",
            "Grappling Claw",
            "Wrecking Ball"
          ],
          "readings": [
            {
              "source": "Overwatch official hero page (Wrecking Ball)",
              "url": "https://overwatch.blizzard.com/en-us/heroes/wrecking-ball/",
              "quote": "Grappling Claw: Launch a grappling claw to rapidly swing around the area. Enables high speed collisions to damage and knockback enemies."
            },
            {
              "source": "Overwatch official hero page (Widowmaker), ability list",
              "url": "https://overwatch.blizzard.com/en-us/heroes/widowmaker/",
              "quote": "Widow's Kiss · Grappling Hook · Venom Mine · Infra-Sight"
            }
          ],
          "prompt": "أي قدرة مو حق Widowmaker؟",
          "options": [
            "Grappling Claw",
            "Grappling Hook",
            "Venom Mine",
            "Infra-Sight"
          ],
          "reasons": [
            "Grappling Hook وGrappling Claw نفس الكلمة الأولى.",
            "Venom Mine لغم، يوحي بـJunkrat.",
            "Infra-Sight رؤية من ورا الجدار، يناسب أبطال ثانين."
          ]
        },
        {
          "key": "roadhog-brigitte",
          "variant": "ability-names",
          "brief": "أوفرواتش (Season 6: Chasing Shadows (patch 2026-12-08)): Whip Shot قدرة Brigitte، وChain Hook، Take a Breather، Scrap Gun من قدرات Roadhog (صفحات الأبطال الرسمية وويكي أوفرواتش)",
          "subject": [
            "Roadhog",
            "Whip Shot",
            "Brigitte"
          ],
          "readings": [
            {
              "source": "Overwatch official hero page (Brigitte)",
              "url": "https://overwatch.blizzard.com/en-us/heroes/brigitte/",
              "quote": "Whip Shot: Launch your flail forward to knock an enemy away from you."
            },
            {
              "source": "Overwatch official hero page (Roadhog), ability list",
              "url": "https://overwatch.blizzard.com/en-us/heroes/roadhog/",
              "quote": "Scrap Gun · Trash Compactor · Chain Hook · Take a Breather · Whole Hog"
            }
          ],
          "prompt": "أي قدرة مو حق Roadhog؟",
          "options": [
            "Whip Shot",
            "Chain Hook",
            "Take a Breather",
            "Scrap Gun"
          ],
          "reasons": [
            "Chain Hook سحب بالسلسلة، وWhip Shot ضربة بالسلسلة.",
            "Take a Breather اسم عام.",
            "Scrap Gun سلاح خردة، يوحي بـJunkrat."
          ]
        },
        {
          "key": "junker-queen-brigitte",
          "variant": "ability-names",
          "brief": "أوفرواتش (Season 6: Chasing Shadows (patch 2026-12-08)): Rally قدرة Brigitte، وCommanding Shout، Carnage، Rampage من قدرات Junker Queen (صفحات الأبطال الرسمية وويكي أوفرواتش)",
          "subject": [
            "Junker Queen",
            "Rally",
            "Brigitte"
          ],
          "readings": [
            {
              "source": "Overwatch official hero page (Brigitte)",
              "url": "https://overwatch.blizzard.com/en-us/heroes/brigitte/",
              "quote": "Rally: Gain armor, empower Barrier Shield, and provide extra health to nearby allies."
            },
            {
              "source": "Overwatch official hero page (Junker Queen), ability list",
              "url": "https://overwatch.blizzard.com/en-us/heroes/junker-queen/",
              "quote": "Scattergun · Commanding Shout · Carnage · Rampage · Adrenaline Rush"
            }
          ],
          "prompt": "أي قدرة مو حق Junker Queen؟",
          "options": [
            "Rally",
            "Commanding Shout",
            "Carnage",
            "Rampage"
          ],
          "reasons": [
            "Commanding Shout يعطي الفريق صحة زيادة مثل Rally بالضبط.",
            "Carnage اسم عنيف يناسب أبطال ثانين.",
            "Rampage الألتمت، واسمه يناسب Roadhog."
          ]
        },
        {
          "key": "baptiste-dva",
          "variant": "ability-names",
          "brief": "أوفرواتش (Season 6: Chasing Shadows (patch 2026-12-08)): Defense Matrix قدرة D.Va، وRegenerative Burst، Exo Boots، Amplification Matrix من قدرات Baptiste (صفحات الأبطال الرسمية وويكي أوفرواتش)",
          "subject": [
            "Baptiste",
            "Defense Matrix",
            "D.Va"
          ],
          "readings": [
            {
              "source": "Overwatch official hero page (D.Va)",
              "url": "https://overwatch.blizzard.com/en-us/heroes/dva/",
              "quote": "Defense Matrix: Block projectiles in an area in front of you."
            },
            {
              "source": "Overwatch official hero page (Baptiste), ability list",
              "url": "https://overwatch.blizzard.com/en-us/heroes/baptiste/",
              "quote": "Biotic Launcher · Regenerative Burst · Immortality Field · Amplification Matrix · Exo Boots"
            }
          ],
          "prompt": "أي قدرة مو حق Baptiste؟",
          "options": [
            "Defense Matrix",
            "Regenerative Burst",
            "Exo Boots",
            "Amplification Matrix"
          ],
          "reasons": [
            "Amplification Matrix وDefense Matrix نفس الكلمة الأخيرة.",
            "Regenerative Burst اسم علاج عام.",
            "Exo Boots قفزة عالية، توحي بأبطال الحركة."
          ]
        },
        {
          "key": "torbjorn-symmetra",
          "variant": "ability-names",
          "brief": "أوفرواتش (Season 6: Chasing Shadows (patch 2026-12-08)): Sentry Turret قدرة Symmetra، وDeploy Turret، Overload، Molten Core من قدرات Torbjörn (صفحات الأبطال الرسمية وويكي أوفرواتش)",
          "subject": [
            "Torbjörn",
            "Sentry Turret",
            "Symmetra"
          ],
          "readings": [
            {
              "source": "Overwatch official hero page (Symmetra)",
              "url": "https://overwatch.blizzard.com/en-us/heroes/symmetra/",
              "quote": "Sentry Turret: Deploy a small turret that damages and slows enemies."
            },
            {
              "source": "Overwatch official hero page (Torbjörn), ability list",
              "url": "https://overwatch.blizzard.com/en-us/heroes/torbjorn/",
              "quote": "Rivet Gun · Forge Hammer · Deploy Turret · Overload · Molten Core"
            }
          ],
          "prompt": "أي قدرة مو حق Torbjörn؟",
          "options": [
            "Sentry Turret",
            "Deploy Turret",
            "Overload",
            "Molten Core"
          ],
          "reasons": [
            "Deploy Turret وSentry Turret كلهم برج.",
            "Overload اسم عام.",
            "Molten Core الألتمت، واسمه يناسب أبطال النار."
          ]
        },
        {
          "key": "lifeweaver-illari",
          "variant": "ability-names",
          "brief": "أوفرواتش (Season 6: Chasing Shadows (patch 2026-12-08)): Healing Pylon قدرة Illari، وPetal Platform، Life Grip، Tree of Life من قدرات Lifeweaver (صفحات الأبطال الرسمية وويكي أوفرواتش)",
          "subject": [
            "Lifeweaver",
            "Healing Pylon",
            "Illari"
          ],
          "readings": [
            {
              "source": "Overwatch official hero page (Illari)",
              "url": "https://overwatch.blizzard.com/en-us/heroes/illari/",
              "quote": "Healing Pylon: Deploy a pylon that heals allies."
            },
            {
              "source": "Overwatch official hero page (Lifeweaver), ability list",
              "url": "https://overwatch.blizzard.com/en-us/heroes/lifeweaver/",
              "quote": "Healing Blossom · Thorn Volley · Petal Platform · Rejuvenating Dash · Life Grip · Tree of Life"
            }
          ],
          "prompt": "أي قدرة مو حق Lifeweaver؟",
          "options": [
            "Healing Pylon",
            "Petal Platform",
            "Life Grip",
            "Tree of Life"
          ],
          "reasons": [
            "Petal Platform اسم غريب على اللي ما يلعب.",
            "Life Grip سحب حليف، يشبه شغل Mercy.",
            "Tree of Life علاج كبير، مثل Healing Pylon."
          ]
        },
        {
          "key": "venture-orisa",
          "variant": "ability-names",
          "brief": "أوفرواتش (Season 6: Chasing Shadows (patch 2026-12-08)): Terra Surge قدرة Orisa، وDrill Dash، Burrow، Tectonic Shock من قدرات Venture (صفحات الأبطال الرسمية وويكي أوفرواتش)",
          "subject": [
            "Venture",
            "Terra Surge",
            "Orisa"
          ],
          "readings": [
            {
              "source": "Overwatch official hero page (Orisa)",
              "url": "https://overwatch.blizzard.com/en-us/heroes/orisa/",
              "quote": "Terra Surge: Sweep in enemies and anchor down, gaining the effects of Fortify and charging up a surge of damage. Use Q to unleash the surge early."
            },
            {
              "source": "Overwatch official hero page (Venture), ability list",
              "url": "https://overwatch.blizzard.com/en-us/heroes/venture/",
              "quote": "SMART Excavator · Drill Dash · Burrow · Tectonic Shock"
            }
          ],
          "prompt": "أي قدرة مو حق Venture؟",
          "options": [
            "Terra Surge",
            "Drill Dash",
            "Burrow",
            "Tectonic Shock"
          ],
          "reasons": [
            "Tectonic Shock وTerra Surge كلهم أرض.",
            "Drill Dash اسم يناسب أكثر من بطل.",
            "Burrow حفر، واللي ما يعرف Venture يشك فيه."
          ]
        },
        {
          "key": "wrecking-ball-doomfist",
          "variant": "ability-names",
          "brief": "أوفرواتش (Season 6: Chasing Shadows (patch 2026-12-08)): Seismic Slam قدرة Doomfist، وRoll، Piledriver، Minefield من قدرات Wrecking Ball (صفحات الأبطال الرسمية وويكي أوفرواتش)",
          "subject": [
            "Wrecking Ball",
            "Seismic Slam",
            "Doomfist"
          ],
          "readings": [
            {
              "source": "Overwatch official hero page (Doomfist)",
              "url": "https://overwatch.blizzard.com/en-us/heroes/doomfist/",
              "quote": "Seismic Slam: Leap and smash the ground."
            },
            {
              "source": "Overwatch official hero page (Wrecking Ball), ability list",
              "url": "https://overwatch.blizzard.com/en-us/heroes/wrecking-ball/",
              "quote": "Quad Cannons · Grappling Claw · Roll · Piledriver · Adaptive Shield · Minefield"
            }
          ],
          "prompt": "أي قدرة مو حق Wrecking Ball؟",
          "options": [
            "Seismic Slam",
            "Roll",
            "Piledriver",
            "Minefield"
          ],
          "reasons": [
            "Piledriver ضربة أرض مثل Seismic Slam.",
            "Roll اسم بسيط.",
            "Minefield ألغام، توحي بـJunkrat."
          ]
        }
      ]
    },
    {
      "familyKey": "voice-mimic",
      "name": "تقليد الصوت",
      "description": "مقطع صوتي قصير (3–8 ثوانٍ) من أوفرواتش، ويقلّده اللاعبون بالتسجيل ويحكم الذكاء الاصطناعي الأقرب للنبرة والأداء (0–100%). صرخات الألتمت والجمل الأيقونية ممتعة للتقليد في المجلس (مثل «It's High Noon» لـCassidy، أو «Die! Die! Die!» لـReaper، أو «Nerf this!» لـD.Va). (D-129، D-134). بس الأصوات الواضحة: صوت الشخصية لحاله بدون موسيقى ولا طلقات.",
      "playerSolve": "اسمع نبرة المقطع الأصلي وإيقاعه وقلّده بأقرب إحساس. الصوت أصلي من اللعبة: المحرك يدوّر عليه في ويكي اللعبة ويعرضه على المراجع. اكتب audioSubject بالضبط بصيغة اسم ملف الويكي: «<Hero> - <الجملة>» مثل «Cassidy - It's high noon» أو «D.Va - Nerf this»، بدون علامات تعجب (D-130).",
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
          "brief": "جملة الألتمت الشهيرة لبطل معروف، نوع speech",
          "closestSliderMode": "voice-mimic"
        },
        {
          "key": "iconic-line",
          "name": "جملة شهيرة",
          "brief": "جملة قصيرة مشهورة بنبرة مميزة لبطل (مثل «Cheers love, the cavalry's here!» لـTracer)، نوع speech",
          "closestSliderMode": "voice-mimic"
        }
      ],
      "capacity": 40
    },
    {
      "familyKey": "character-colour-recall",
      "name": "تذكّر اللون",
      "description": "تُعرض لقطة أصلية من أوفرواتش فيها الشخصية أو العنصر المطلوب بالألوان 3 ثوانٍ ثم تتحول أبيض وأسود، ويختار اللاعبون درجة لون قطعة واضحة ومشبّعة على دائرة الألوان 0..360°. القطعة لون مميز لبطل معروف (مثل درع D.Va الوردي، أو أجنحة Mercy الذهبية، أو قناع Genji الأخضر، أو سترة Tracer البرتقالية). ممنوع الأسود والأبيض والرمادي والبني الباهت، وممنوع ذكر اسم اللون في السؤال. الصورة يجيبها المحرك، لا رسمة ولا جسم عام (بالون أو هدية أو مظلة)، والسؤال يسمّي القطعة في الصورة مثل «تذكّر لون بدلة هذا البطل». المحرك يقيس درجة اللون من الصورة المجلوبة (D-134، مثل الأنمي). اختر صورة رسمية إضاءتها واضحة، والقطعة المطلوبة كبيرة ولونها واحد.",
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
          "brief": "اللون المميز لزي أو سلاح أو قناع بطل في سكنه الأساسي",
          "closestSliderMode": "colour-hue"
        }
      ],
      "capacity": 60,
      "imageAcquisition": "retrieve"
    },
    {
      "familyKey": "wrong-role",
      "name": "الدور الغلط",
      "description": "أربعة أبطال من أوفرواتش، ثلاثة منهم من دور واحد (Tank أو Damage أو Support) وواحد من دور ثاني؛ تحديد الدخيل أو صاحب الدور المطلوب. الأدوار الثلاثة الرئيسية فقط؛ الأدوار الفرعية (Sub-Roles) مستبعدة لأنها تغيّرت أكثر من مرة خلال 2026.",
      "playerSolve": "أربعة أبطال والسؤال عن دورهم كما يظهر في شاشة اختيار البطل (Tank أو Damage أو Support). الخيارات أسماء الأبطال بالإنجليزي كما في اللعبة (D-124). السؤال وخياراته من bank فقط (content-sources/video-games/overwatch/hero-roles.json، مثبّت على Season 6: Chasing Shadows (patch 2026-12-08))، ولا يُكتب دور من الذاكرة (D-006). كل سؤال فيه بطل واحد على الأقل شكله أو أسلوبه يوحي بدور ثاني (Bastion روبوت ضخم وهو Damage، Illari معها بندقية وهي Support). مستبعد من البنك: Doomfist وSymmetra وSombra (تغيّر دورهم) وHudson (نزل 2026-12-08 وأُعلن عنه أول مرة كـSupport): الشك يصير بين اللاعب والسؤال، مو بين اللاعبين (D-040). يختلف عن «القدرة الدخيلة» (أسماء قدرات) وعن «التعرف البصري» (صورة).",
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
      "capacity": 20,
      "bank": [
        {
          "key": "odd-one-out-bastion",
          "variant": "odd-one-out",
          "brief": "أوفرواتش (Season 6: Chasing Shadows (patch 2026-12-08)): Bastion دوره Damage، وMauga، Junker Queen، Ramattra كلهم Tank (صفحة الأبطال الرسمية وويكي أوفرواتش)",
          "subject": [
            "Bastion",
            "Mauga",
            "Junker Queen",
            "Ramattra"
          ],
          "readings": [
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Bastion",
              "quote": "Bastion is a Specialist Damage hero in Overwatch."
            },
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Mauga",
              "quote": "Mauga is a Bruiser Tank hero in Overwatch."
            },
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Junker_Queen",
              "quote": "Junker Queen is a Stalwart Tank hero in Overwatch."
            },
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Ramattra",
              "quote": "Ramattra is a Stalwart Tank hero in Overwatch."
            }
          ],
          "prompt": "مين فيهم مو Tank؟",
          "options": [
            "Bastion",
            "Mauga",
            "Junker Queen",
            "Ramattra"
          ],
          "reasons": [
            "Mauga يرمي برشاشين، فشكله Damage.",
            "Junker Queen تقاتل قريب بالسكين والفأس، أسلوب Damage.",
            "Ramattra يتحوّل ويضرب بقبضاته، واللي ما يلعبه يشك فيه."
          ]
        },
        {
          "key": "odd-one-out-torbjorn",
          "variant": "odd-one-out",
          "brief": "أوفرواتش (Season 6: Chasing Shadows (patch 2026-12-08)): Torbjörn دوره Damage، وLúcio، Zenyatta، Brigitte كلهم Support (صفحة الأبطال الرسمية وويكي أوفرواتش)",
          "subject": [
            "Torbjörn",
            "Lúcio",
            "Zenyatta",
            "Brigitte"
          ],
          "readings": [
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Torbj%C3%B6rn",
              "quote": "Torbjörn is a Specialist Damage hero in Overwatch."
            },
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/L%C3%BAcio",
              "quote": "Lúcio is a Tactician Support hero in Overwatch."
            },
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Zenyatta",
              "quote": "Zenyatta is a Tactician Support hero in Overwatch."
            },
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Brigitte",
              "quote": "Brigitte is a Survivor Support hero in Overwatch."
            }
          ],
          "prompt": "مين فيهم مو Support؟",
          "options": [
            "Torbjörn",
            "Lúcio",
            "Zenyatta",
            "Brigitte"
          ],
          "reasons": [
            "Lúcio يتزلّج على الجدران ويضرب، فيبان أقرب للـDamage.",
            "Zenyatta يرمي كرات تدمير، وضربه قوي.",
            "Brigitte معها درع وسلاح ثقيل، شكلها Tank."
          ]
        },
        {
          "key": "odd-one-out-juno",
          "variant": "odd-one-out",
          "brief": "أوفرواتش (Season 6: Chasing Shadows (patch 2026-12-08)): Juno دوره Support، وPharah، Echo، Freja كلهم Damage (صفحة الأبطال الرسمية وويكي أوفرواتش)",
          "subject": [
            "Juno",
            "Pharah",
            "Echo",
            "Freja"
          ],
          "readings": [
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Juno",
              "quote": "Juno is a Survivor Support hero in Overwatch."
            },
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Pharah",
              "quote": "Pharah is a Recon Damage hero in Overwatch."
            },
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Echo",
              "quote": "Echo is a Recon Damage hero in Overwatch."
            },
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Freja",
              "quote": "Freja is a Recon Damage hero in Overwatch."
            }
          ],
          "prompt": "مين فيهم مو Damage؟",
          "options": [
            "Juno",
            "Pharah",
            "Echo",
            "Freja"
          ],
          "reasons": [
            "Pharah تطير مثل Juno، فالطيران يلخبط.",
            "Echo تطير وتنسخ الأبطال، فيبان دورها غريب.",
            "Freja من الجدد، وأغلب الناس ما يعرف دورها."
          ]
        },
        {
          "key": "odd-one-out-brigitte",
          "variant": "odd-one-out",
          "brief": "أوفرواتش (Season 6: Chasing Shadows (patch 2026-12-08)): Brigitte دوره Support، وWinston، Wrecking Ball، Reinhardt كلهم Tank (صفحة الأبطال الرسمية وويكي أوفرواتش)",
          "subject": [
            "Brigitte",
            "Winston",
            "Wrecking Ball",
            "Reinhardt"
          ],
          "readings": [
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Brigitte",
              "quote": "Brigitte is a Survivor Support hero in Overwatch."
            },
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Winston",
              "quote": "Winston is an Initiator Tank hero in Overwatch."
            },
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Wrecking_Ball",
              "quote": "Wrecking Ball is an Initiator Tank hero in Overwatch."
            },
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Reinhardt",
              "quote": "Reinhardt is a Stalwart Tank hero in Overwatch."
            }
          ],
          "prompt": "مين فيهم مو Tank؟",
          "options": [
            "Brigitte",
            "Winston",
            "Wrecking Ball",
            "Reinhardt"
          ],
          "reasons": [
            "Winston يقفز على الخط الخلفي، أسلوب Damage.",
            "Wrecking Ball همستر في كرة، ما يبان Tank.",
            "Reinhardt معه درع وسلاح ثقيل مثل Brigitte بالضبط."
          ]
        },
        {
          "key": "odd-one-out-soldier-76",
          "variant": "odd-one-out",
          "brief": "أوفرواتش (Season 6: Chasing Shadows (patch 2026-12-08)): Soldier: 76 دوره Damage، وMoira، Baptiste، Kiriko كلهم Support (صفحة الأبطال الرسمية وويكي أوفرواتش)",
          "subject": [
            "Soldier: 76",
            "Moira",
            "Baptiste",
            "Kiriko"
          ],
          "readings": [
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Soldier:_76",
              "quote": "Soldier: 76 is a Specialist Damage hero in Overwatch."
            },
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Moira",
              "quote": "Moira is a Medic Support hero in Overwatch."
            },
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Baptiste",
              "quote": "Baptiste is a Tactician Support hero in Overwatch."
            },
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Kiriko",
              "quote": "Kiriko is a Medic Support hero in Overwatch."
            }
          ],
          "prompt": "مين فيهم مو Support؟",
          "options": [
            "Soldier: 76",
            "Moira",
            "Baptiste",
            "Kiriko"
          ],
          "reasons": [
            "Moira تضرب بشعاع يمتص، فتبان Damage.",
            "Baptiste جندي معه رشاش مثل Soldier: 76.",
            "Kiriko ترمي كوناي وتقتل بالهيدشوت."
          ]
        },
        {
          "key": "odd-one-out-roadhog",
          "variant": "odd-one-out",
          "brief": "أوفرواتش (Season 6: Chasing Shadows (patch 2026-12-08)): Roadhog دوره Tank، وJunkrat، Reaper، Mei كلهم Damage (صفحة الأبطال الرسمية وويكي أوفرواتش)",
          "subject": [
            "Roadhog",
            "Junkrat",
            "Reaper",
            "Mei"
          ],
          "readings": [
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Roadhog",
              "quote": "Roadhog is a Bruiser Tank hero in Overwatch."
            },
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Junkrat",
              "quote": "Junkrat is a Specialist Damage hero in Overwatch."
            },
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Reaper",
              "quote": "Reaper is a Flanker Damage hero in Overwatch."
            },
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Mei",
              "quote": "Mei is a Specialist Damage hero in Overwatch."
            }
          ],
          "prompt": "مين فيهم مو Damage؟",
          "options": [
            "Roadhog",
            "Junkrat",
            "Reaper",
            "Mei"
          ],
          "reasons": [
            "Junkrat شريك Roadhog، فاللي يربطهم يحسبهم نفس الدور.",
            "Reaper يشرب أرواح ويرجّع صحته مثل Roadhog.",
            "Mei تسوي جدار ثلج وتحمي، شغل Tank."
          ]
        },
        {
          "key": "odd-one-out-mei",
          "variant": "odd-one-out",
          "brief": "أوفرواتش (Season 6: Chasing Shadows (patch 2026-12-08)): Mei دوره Damage، وSigma، Zarya، Orisa كلهم Tank (صفحة الأبطال الرسمية وويكي أوفرواتش)",
          "subject": [
            "Mei",
            "Sigma",
            "Zarya",
            "Orisa"
          ],
          "readings": [
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Mei",
              "quote": "Mei is a Specialist Damage hero in Overwatch."
            },
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Sigma",
              "quote": "Sigma is a Stalwart Tank hero in Overwatch."
            },
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Zarya",
              "quote": "Zarya is a Bruiser Tank hero in Overwatch."
            },
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Orisa",
              "quote": "Orisa is a Bruiser Tank hero in Overwatch."
            }
          ],
          "prompt": "مين فيهم مو Tank؟",
          "options": [
            "Mei",
            "Sigma",
            "Zarya",
            "Orisa"
          ],
          "reasons": [
            "Sigma عالم يطفو، ما يبان Tank.",
            "Zarya بحجم إنسان عادي وتضرب بشعاع.",
            "Orisa روبوت يرمي رماح، أسلوبها هجومي."
          ]
        },
        {
          "key": "odd-one-out-ana",
          "variant": "odd-one-out",
          "brief": "أوفرواتش (Season 6: Chasing Shadows (patch 2026-12-08)): Ana دوره Support، وHanzo، Cassidy، Ashe كلهم Damage (صفحة الأبطال الرسمية وويكي أوفرواتش)",
          "subject": [
            "Ana",
            "Hanzo",
            "Cassidy",
            "Ashe"
          ],
          "readings": [
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Ana",
              "quote": "Ana is a Tactician Support hero in Overwatch."
            },
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Hanzo",
              "quote": "Hanzo is a Sharpshooter Damage hero in Overwatch."
            },
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Cassidy",
              "quote": "Cassidy, originally named McCree until 2021, is a Sharpshooter Damage hero in Overwatch."
            },
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Ashe",
              "quote": "Ashe is a Sharpshooter Damage hero in Overwatch."
            }
          ],
          "prompt": "مين فيهم مو Damage؟",
          "options": [
            "Ana",
            "Hanzo",
            "Cassidy",
            "Ashe"
          ],
          "reasons": [
            "Hanzo يقنص بالقوس، مثل Ana بالبندقية.",
            "Cassidy كاوبوي يرمي من بعيد مثل Ana.",
            "Ashe معها بندقية بمنظار مثل Ana."
          ]
        },
        {
          "key": "odd-one-out-sojourn",
          "variant": "odd-one-out",
          "brief": "أوفرواتش (Season 6: Chasing Shadows (patch 2026-12-08)): Sojourn دوره Damage، وBaptiste، Illari، Ana كلهم Support (صفحة الأبطال الرسمية وويكي أوفرواتش)",
          "subject": [
            "Sojourn",
            "Baptiste",
            "Illari",
            "Ana"
          ],
          "readings": [
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Sojourn",
              "quote": "Sojourn is a Sharpshooter Damage hero in Overwatch."
            },
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Baptiste",
              "quote": "Baptiste is a Tactician Support hero in Overwatch."
            },
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Illari",
              "quote": "Illari is a Survivor Support hero in Overwatch."
            },
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Ana",
              "quote": "Ana is a Tactician Support hero in Overwatch."
            }
          ],
          "prompt": "مين فيهم مو Support؟",
          "options": [
            "Sojourn",
            "Baptiste",
            "Illari",
            "Ana"
          ],
          "reasons": [
            "Baptiste جندي ببندقية، شكله Damage.",
            "Illari تقنص ببندقية شمسية.",
            "Ana قنّاصة، فتبان Damage."
          ]
        },
        {
          "key": "odd-one-out-venture",
          "variant": "odd-one-out",
          "brief": "أوفرواتش (Season 6: Chasing Shadows (patch 2026-12-08)): Venture دوره Damage، وD.Va، Hazard، Winston كلهم Tank (صفحة الأبطال الرسمية وويكي أوفرواتش)",
          "subject": [
            "Venture",
            "D.Va",
            "Hazard",
            "Winston"
          ],
          "readings": [
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Venture",
              "quote": "Venture is a Flanker Damage hero in Overwatch."
            },
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/D.Va",
              "quote": "D.Va is an Initiator Tank hero in Overwatch."
            },
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Hazard",
              "quote": "Hazard is an Initiator Tank hero in Overwatch."
            },
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Winston",
              "quote": "Winston is an Initiator Tank hero in Overwatch."
            }
          ],
          "prompt": "مين فيهم مو Tank؟",
          "options": [
            "Venture",
            "D.Va",
            "Hazard",
            "Winston"
          ],
          "reasons": [
            "D.Va لاعبة صغيرة، وما يبان Tank إلا الميك.",
            "Hazard من الجدد ويقاتل قريب بالشوك.",
            "Winston يقفز ويهاجم الخط الخلفي مثل Venture."
          ]
        },
        {
          "key": "pick-the-role-illari",
          "variant": "pick-the-role",
          "brief": "أوفرواتش (Season 6: Chasing Shadows (patch 2026-12-08)): Illari الوحيد Support بين الأربعة، وSojourn، Ashe، Widowmaker كلهم Damage (صفحة الأبطال الرسمية وويكي أوفرواتش)",
          "subject": [
            "Illari",
            "Sojourn",
            "Ashe",
            "Widowmaker"
          ],
          "readings": [
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Illari",
              "quote": "Illari is a Survivor Support hero in Overwatch."
            },
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Sojourn",
              "quote": "Sojourn is a Sharpshooter Damage hero in Overwatch."
            },
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Ashe",
              "quote": "Ashe is a Sharpshooter Damage hero in Overwatch."
            },
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Widowmaker",
              "quote": "Widowmaker is a Sharpshooter Damage hero in Overwatch."
            }
          ],
          "prompt": "مين فيهم Support؟",
          "options": [
            "Illari",
            "Sojourn",
            "Ashe",
            "Widowmaker"
          ],
          "reasons": [
            "Sojourn معها بندقية مثل Illari، واللي ما يعرف الاثنتين يحتار مين الداعم.",
            "Ashe معها B.O.B. يساعد الفريق، فتبان دعم.",
            "Widowmaker قنّاصة مثل Illari بالشكل."
          ]
        },
        {
          "key": "pick-the-role-ramattra",
          "variant": "pick-the-role",
          "brief": "أوفرواتش (Season 6: Chasing Shadows (patch 2026-12-08)): Ramattra الوحيد Tank بين الأربعة، وGenji، Echo، Bastion كلهم Damage (صفحة الأبطال الرسمية وويكي أوفرواتش)",
          "subject": [
            "Ramattra",
            "Genji",
            "Echo",
            "Bastion"
          ],
          "readings": [
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Ramattra",
              "quote": "Ramattra is a Stalwart Tank hero in Overwatch."
            },
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Genji",
              "quote": "Genji is a Flanker Damage hero in Overwatch."
            },
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Echo",
              "quote": "Echo is a Recon Damage hero in Overwatch."
            },
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Bastion",
              "quote": "Bastion is a Specialist Damage hero in Overwatch."
            }
          ],
          "prompt": "مين فيهم Tank؟",
          "options": [
            "Ramattra",
            "Genji",
            "Echo",
            "Bastion"
          ],
          "reasons": [
            "Genji نصفه آلة ويقاتل قريب بالسيف.",
            "Echo روبوت يتحوّل لأي بطل، حتى التانكات.",
            "Bastion روبوت حربي ضخم، شكله Tank."
          ]
        },
        {
          "key": "pick-the-role-shion",
          "variant": "pick-the-role",
          "brief": "أوفرواتش (Season 6: Chasing Shadows (patch 2026-12-08)): Shion الوحيد Damage بين الأربعة، وKiriko، Zenyatta، Mizuki كلهم Support (صفحة الأبطال الرسمية وويكي أوفرواتش)",
          "subject": [
            "Shion",
            "Kiriko",
            "Zenyatta",
            "Mizuki"
          ],
          "readings": [
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Shion",
              "quote": "Shion is a Flanker Damage hero in Overwatch."
            },
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Kiriko",
              "quote": "Kiriko is a Medic Support hero in Overwatch."
            },
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Zenyatta",
              "quote": "Zenyatta is a Tactician Support hero in Overwatch."
            },
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Mizuki",
              "quote": "Mizuki is a Survivor Support hero in Overwatch."
            }
          ],
          "prompt": "مين فيهم Damage؟",
          "options": [
            "Shion",
            "Kiriko",
            "Zenyatta",
            "Mizuki"
          ],
          "reasons": [
            "Kiriko نينجا ترمي كوناي، أسلوبها هجومي.",
            "Zenyatta يرمي كرات تدمير وضربه قوي، فيبان Damage.",
            "Mizuki من الجدد ومعها سلاح يرتد."
          ]
        },
        {
          "key": "pick-the-role-lucio",
          "variant": "pick-the-role",
          "brief": "أوفرواتش (Season 6: Chasing Shadows (patch 2026-12-08)): Lúcio الوحيد Support بين الأربعة، وTracer، Genji، Venture كلهم Damage (صفحة الأبطال الرسمية وويكي أوفرواتش)",
          "subject": [
            "Lúcio",
            "Tracer",
            "Genji",
            "Venture"
          ],
          "readings": [
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/L%C3%BAcio",
              "quote": "Lúcio is a Tactician Support hero in Overwatch."
            },
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Tracer",
              "quote": "Tracer is a Flanker Damage hero in Overwatch."
            },
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Genji",
              "quote": "Genji is a Flanker Damage hero in Overwatch."
            },
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Venture",
              "quote": "Venture is a Flanker Damage hero in Overwatch."
            }
          ],
          "prompt": "مين فيهم Support؟",
          "options": [
            "Lúcio",
            "Tracer",
            "Genji",
            "Venture"
          ],
          "reasons": [
            "Tracer سريعة مثل Lúcio، فالسرعة تلخبط.",
            "Genji يتسلّق الجدران مثل Lúcio.",
            "Venture تتحرك تحت الأرض وتطلع فجأة، ودورها مو معروف عند الكل."
          ]
        },
        {
          "key": "pick-the-role-mauga",
          "variant": "pick-the-role",
          "brief": "أوفرواتش (Season 6: Chasing Shadows (patch 2026-12-08)): Mauga الوحيد Tank بين الأربعة، وCassidy، Mei، Soldier: 76 كلهم Damage (صفحة الأبطال الرسمية وويكي أوفرواتش)",
          "subject": [
            "Mauga",
            "Cassidy",
            "Mei",
            "Soldier: 76"
          ],
          "readings": [
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Mauga",
              "quote": "Mauga is a Bruiser Tank hero in Overwatch."
            },
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Cassidy",
              "quote": "Cassidy, originally named McCree until 2021, is a Sharpshooter Damage hero in Overwatch."
            },
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Mei",
              "quote": "Mei is a Specialist Damage hero in Overwatch."
            },
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Soldier:_76",
              "quote": "Soldier: 76 is a Specialist Damage hero in Overwatch."
            }
          ],
          "prompt": "مين فيهم Tank؟",
          "options": [
            "Mauga",
            "Cassidy",
            "Mei",
            "Soldier: 76"
          ],
          "reasons": [
            "Cassidy يرمي برصاص مثل Mauga، فالسلاح ما يفرّق بينهم.",
            "Mei تسوي جدار ثلج وتتجمد وتصمد، شغل Tank.",
            "Soldier: 76 جندي ثقيل وصامد، واللي ما يعرف Mauga يحسب التانك هو."
          ]
        },
        {
          "key": "pick-the-role-moira",
          "variant": "pick-the-role",
          "brief": "أوفرواتش (Season 6: Chasing Shadows (patch 2026-12-08)): Moira الوحيد Support بين الأربعة، وReaper، Widowmaker، Ashe كلهم Damage (صفحة الأبطال الرسمية وويكي أوفرواتش)",
          "subject": [
            "Moira",
            "Reaper",
            "Widowmaker",
            "Ashe"
          ],
          "readings": [
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Moira",
              "quote": "Moira is a Medic Support hero in Overwatch."
            },
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Reaper",
              "quote": "Reaper is a Flanker Damage hero in Overwatch."
            },
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Widowmaker",
              "quote": "Widowmaker is a Sharpshooter Damage hero in Overwatch."
            },
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Ashe",
              "quote": "Ashe is a Sharpshooter Damage hero in Overwatch."
            }
          ],
          "prompt": "مين فيهم Support؟",
          "options": [
            "Moira",
            "Reaper",
            "Widowmaker",
            "Ashe"
          ],
          "reasons": [
            "Reaper من Talon مثل Moira، ويمتص الصحة.",
            "Widowmaker من Talon مثل Moira.",
            "Ashe معها B.O.B. يساعد الفريق."
          ]
        },
        {
          "key": "pick-the-role-pharah",
          "variant": "pick-the-role",
          "brief": "أوفرواتش (Season 6: Chasing Shadows (patch 2026-12-08)): Pharah الوحيد Damage بين الأربعة، وMercy، Juno، Jetpack Cat كلهم Support (صفحة الأبطال الرسمية وويكي أوفرواتش)",
          "subject": [
            "Pharah",
            "Mercy",
            "Juno",
            "Jetpack Cat"
          ],
          "readings": [
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Pharah",
              "quote": "Pharah is a Recon Damage hero in Overwatch."
            },
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Mercy",
              "quote": "Mercy is a Medic Support hero in Overwatch."
            },
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Juno",
              "quote": "Juno is a Survivor Support hero in Overwatch."
            },
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Jetpack_Cat",
              "quote": "Jetpack Cat is a Tactician Support hero in Overwatch."
            }
          ],
          "prompt": "مين فيهم Damage؟",
          "options": [
            "Pharah",
            "Mercy",
            "Juno",
            "Jetpack Cat"
          ],
          "reasons": [
            "Mercy تطير مثل Pharah، وثنائيهم مشهور.",
            "Juno تطير وترمي صواريخ.",
            "Jetpack Cat تطير، ومن الجدد."
          ]
        },
        {
          "key": "pick-the-role-orisa",
          "variant": "pick-the-role",
          "brief": "أوفرواتش (Season 6: Chasing Shadows (patch 2026-12-08)): Orisa الوحيد Tank بين الأربعة، وBastion، Torbjörn، Echo كلهم Damage (صفحة الأبطال الرسمية وويكي أوفرواتش)",
          "subject": [
            "Orisa",
            "Bastion",
            "Torbjörn",
            "Echo"
          ],
          "readings": [
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Orisa",
              "quote": "Orisa is a Bruiser Tank hero in Overwatch."
            },
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Bastion",
              "quote": "Bastion is a Specialist Damage hero in Overwatch."
            },
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Torbj%C3%B6rn",
              "quote": "Torbjörn is a Specialist Damage hero in Overwatch."
            },
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Echo",
              "quote": "Echo is a Recon Damage hero in Overwatch."
            }
          ],
          "prompt": "مين فيهم Tank؟",
          "options": [
            "Orisa",
            "Bastion",
            "Torbjörn",
            "Echo"
          ],
          "reasons": [
            "Bastion روبوت ضخم مثل Orisa.",
            "Torbjörn يبني برج دفاع، شغل حماية.",
            "Echo تنسخ أي بطل بالألتمت، حتى التانكات، فيبان دورها مو واضح."
          ]
        },
        {
          "key": "pick-the-role-baptiste",
          "variant": "pick-the-role",
          "brief": "أوفرواتش (Season 6: Chasing Shadows (patch 2026-12-08)): Baptiste الوحيد Support بين الأربعة، وSoldier: 76، Cassidy، Sojourn كلهم Damage (صفحة الأبطال الرسمية وويكي أوفرواتش)",
          "subject": [
            "Baptiste",
            "Soldier: 76",
            "Cassidy",
            "Sojourn"
          ],
          "readings": [
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Baptiste",
              "quote": "Baptiste is a Tactician Support hero in Overwatch."
            },
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Soldier:_76",
              "quote": "Soldier: 76 is a Specialist Damage hero in Overwatch."
            },
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Cassidy",
              "quote": "Cassidy, originally named McCree until 2021, is a Sharpshooter Damage hero in Overwatch."
            },
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Sojourn",
              "quote": "Sojourn is a Sharpshooter Damage hero in Overwatch."
            }
          ],
          "prompt": "مين فيهم Support؟",
          "options": [
            "Baptiste",
            "Soldier: 76",
            "Cassidy",
            "Sojourn"
          ],
          "reasons": [
            "Soldier: 76 يحط حقل علاج مثل Baptiste.",
            "Cassidy معه فلاش يوقّف الخصم، فيبان مساعد.",
            "Sojourn جندية ببندقية مثل Baptiste."
          ]
        },
        {
          "key": "pick-the-role-freja",
          "variant": "pick-the-role",
          "brief": "أوفرواتش (Season 6: Chasing Shadows (patch 2026-12-08)): Freja الوحيد Damage بين الأربعة، وAna، Illari، Juno كلهم Support (صفحة الأبطال الرسمية وويكي أوفرواتش)",
          "subject": [
            "Freja",
            "Ana",
            "Illari",
            "Juno"
          ],
          "readings": [
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Freja",
              "quote": "Freja is a Recon Damage hero in Overwatch."
            },
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Ana",
              "quote": "Ana is a Tactician Support hero in Overwatch."
            },
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Illari",
              "quote": "Illari is a Survivor Support hero in Overwatch."
            },
            {
              "source": "Overwatch Wiki (Fandom)",
              "url": "https://overwatch.fandom.com/wiki/Juno",
              "quote": "Juno is a Survivor Support hero in Overwatch."
            }
          ],
          "prompt": "مين فيهم Damage؟",
          "options": [
            "Freja",
            "Ana",
            "Illari",
            "Juno"
          ],
          "reasons": [
            "Ana تقنص من بعيد مثل Freja.",
            "Illari معها بندقية وتضرب قوي.",
            "Juno تطير وترمي صواريخ."
          ]
        }
      ]
    },
    {
      "familyKey": "vg-clue-card-open",
      "name": "عرفه من تلميح",
      "description": "بطاقة تلميح نصية سريعة بدون صورة (D-140) في القنبلة عن بطل أو خريطة أو منظمة أو ألتميت شهير في Overwatch. التلميح جملة واحدة واضحة بلهجة سعودية بدون ذكر الاسم أو جزء منه، واللاعب يكتب الاسم الصحيح. مفتوحة بلا سقف ويتحقق المحرك من المعلومة عبر `fact-verify`.",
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
          "brief": "تلميح سريع عن ميزة أو قدرة أو علامة فارقة لـ بطل أو خريطة أو منظمة أو ألتميت شهير في Overwatch."
        },
        {
          "key": "iconic-role-or-title",
          "name": "لقبه أو دوره المشهور",
          "brief": "لقب أو دور معروف بين اللاعبين يدل على عنصر واحد فقط في أوفرواتش."
        }
      ]
    },
    {
      "familyKey": "vg-gameplay-mechanics-open",
      "name": "أسرار وميكانيكيات اللعب",
      "description": "سؤال «اقرأ خصمك» من 4 خيارات عن قدرات الأبطال، الألتميت، الأدوار (Tank، Damage، Support)، أنماط اللعب (Payload، Control، Push)، والتفاعلات بين القدرات. يركّز على تفصيل لعب حقيقي يختبر خبرة اللاعب ويفتح نقاشًا على الطاولة (يقين 40–80%)، مع 3 خيارات غلط قريبة ومؤكدة. مفتوحة بلا سقف ويتحقق المحرك عبر `fact-verify`.",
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
          "brief": "تفصيل لعب حقيقي حول قدرات الأبطال، الألتميت، الأدوار (Tank، Damage، Support)، أنماط اللعب (Payload، Control، Push)، والتفاعلات بين القدرات."
        },
        {
          "key": "in-match-scenario",
          "name": "موقف داخل القيم",
          "brief": "سيناريو لعب محدد في أوفرواتش والنتيجة المؤكدة التي تحصل فيه."
        }
      ]
    },
    {
      "familyKey": "vg-story-and-lore-open",
      "name": "القصة والشخصيات",
      "description": "سؤال «اقرأ خصمك» من 4 خيارات عن تاريخ منظمة Overwatch وTalon وBlackwatch، علاقات الأبطال (غينجي وهانزو، آنا وفرح، ريبير وسولجر 76)، وخلفيات الخرائط. أسئلة ممتعة ومفاجئة يعرفها محبّو اللعبة (ممنوع حرق ألعاب حديثة جدًا أو معلومات ويكيبيديا جافة). مفتوحة بلا سقف ويتحقق المحرك عبر `fact-verify`.",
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
          "brief": "حقيقة قصصية أو علاقة معروفة بين شخصيات في أوفرواتش."
        },
        {
          "key": "iconic-moment",
          "name": "موقف ما يُنسى",
          "brief": "حدث أو تفصيل شهير في قصة أو تاريخ أوفرواتش."
        }
      ]
    },
    {
      "familyKey": "vg-which-one-open",
      "name": "مين فيهم؟",
      "description": "سؤال «اقرأ خصمك» يعرض 4 أبطال أو خرائط أو أدوار أو منظمات داخل عالم Overwatch، وواحد فقط منها تنطبق عليه المعلومة أو السبق أو الاستثناء المذكور في السؤال. الخيارات متقاربة ومقنعة، ويتحقق المحرك عبر `fact-verify`. السؤال جملة وحدة مباشرة من 9 كلمات بالكثير، بدون قصة ولا مقدمة. السؤال عن لحظة لعب عاشها اللاعب، مو تاريخ إصدار ولا كواليس.",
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
          "brief": "4 خيارات من أوفرواتش وواحد فقط تنطبق عليه الصفة أو السبق المذكور."
        },
        {
          "key": "odd-one-out",
          "name": "المختلف بينهم",
          "brief": "4 عناصر من أوفرواتش ثلاثة منها تشترك في قاعدة واضحة وواحد فقط يختلف."
        }
      ]
    },
    {
      "familyKey": "vg-myth-or-fact-open",
      "name": "خرافة وإلا حقيقة",
      "description": "سؤال «اقرأ خصمك» من 4 خيارات يصحّح معلومة شائعة أو يكشف حقيقة غير متوقعة بين لاعبي أوفرواتش (كواليس تطوير، قاعدة لعب، أو تفصيل مخفي)، ويتحقق المحرك عبر `fact-verify`. السؤال جملة وحدة مباشرة من 9 كلمات بالكثير، بدون قصة ولا مقدمة. السؤال عن لحظة لعب عاشها اللاعب، مو كواليس التطوير.",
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
          "brief": "حقيقة مفاجئة أو تصحيح اعتقاد شائع في أوفرواتش."
        }
      ]
    },
    {
      "familyKey": "vg-world-numbers-open",
      "name": "أرقام من عالم اللعبة",
      "description": "سؤال «مين أقرب» مفتوح بمؤشّر رقمي عن عدد الأبطال عند الإطلاق، عدد لاعبي الفريق، سنوات إصدار أبطال/خرائط، أو أرقام قدرات ثابتة مع ذكر الإصدار. يُثبَّت الجزء أو الإصدار داخل السؤال لتجنّب تغيّر الأرقام مع التحديثات، ويتحقق المحرك عبر `fact-verify`.",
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
          "brief": "عدد ثابت وموثّق في جزء محدد من أوفرواتش (شخصيات، خرائط، مهام، زعماء، أو عناصر)."
        },
        {
          "key": "release-or-milestone",
          "name": "سنة أو محطة تاريخية",
          "brief": "سنة إصدار أو مدة تاريخية ثابتة في سلسلة أوفرواتش."
        }
      ]
    },
    {
      "familyKey": "vg-record-stats-open",
      "name": "أرقام ومواصفات اللعب",
      "description": "سؤال «مين أقرب» مفتوح بمؤشّر رقمي عن أرقام لعب ثابتة ومشهورة في أوفرواتش (مثل نقاط أو تكلفة أو وقت أو مستوى أو سعة في جزء/طور محدد بوضوح). يتحقق المحرك عبر `fact-verify`.",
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
          "brief": "قيمة لعب ثابتة ومعلومة في جزء وإصدار محددين من أوفرواتش."
        }
      ]
    }
  ]
}
```
