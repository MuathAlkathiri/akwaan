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

هذه العوائل والزوايا من تصميم عوائل فيديو قيمز المعتمد بتاريخ 2026-12-02. كل عائلة هنا ملك لهذا السكوب؛ المشتركة مكررة في سكوباتها المقصودة. `status: paused` يعني أن زاوية الوسائط معتمدة تصميميًا وتنتظر أصلًا مرخّصًا ومسار عرض صالحًا، ولا تُعرض للمولد حاليًا. عوائل الأرقام غير المعلّقة مؤهلة لمين أقرب بعد تثبيت الجزء/الإصدار والتوثيق. لا توجد عوائل اقرأ خصمك معتمدة في هذا التصميم.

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
      "description": "صورة جزء من خريطة أو نقطة هدف؛ تحديد الخريطة أو الموقع",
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
      "description": "صوت ألتمت مميز من ثانية أو ثانيتين، والسؤال «الألتمت هذا لأي بطل؟». الإجابة اسم البطل، لا اسم القدرة (D-130).",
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
      "description": "جملة صوتية (voice line) لبطل مكتوبة بالنص كما يقولها في اللعبة، والسؤال «من القائل؟». الإجابة اسم البطل (D-130).",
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
      "description": "صورة رسمية لبطل أو لقطة منظور من داخل اللعبة؛ تحديد البطل أو معلومة ثابتة عنه (مثل دولته). لا تسأل «وش اسم هذي القدرة/الألتمت» من صورة: الأيقونة أو اللقطة تكتب اسم القدرة غالبًا فتكشف الإجابة (D-130). صوت القدرة مكانه recognize-sound في المرحلة.",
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
      "description": "مدة تبريد أو مدى أو نقاط حياة وقدرات مقارنة بمرجعين تعرض في مين أقرب كموضع بين مرجعين من الإصدار نفسه، بمقياس رقمي بين مرجعين.",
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
      "description": "أربع أيقونات قدرات: واحدة لا تخص البطل/المجموعة؛ تحديد الدخيل",
      "playerSolve": "أربع أيقونات قدرات: واحدة لا تخص البطل/المجموعة؛ تحديد الدخيل",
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
      "imagePartCount": 4,
      "pausedFor": [
        "marhala",
        "bomb"
      ],
      "variants": [
        {
          "key": "ability-icons",
          "name": "أيقونات القدرات",
          "brief": "أربع أيقونات قدرات في صورة واحدة مركّبة، واحدة لا تخص البطل؛ تحديد الدخيل",
          "evidenceType": "image",
          "imageAcquisition": "upload",
          "status": "paused",
          "pausedReason": "تحتاج تركيب صورة واحدة من أربع أيقونات، والمحرك ما يركّبها."
        },
        {
          "key": "ability-names",
          "name": "أسماء القدرات",
          "brief": "أربع قدرات مكتوبة بأسمائها الإنجليزية كما في اللعبة (D-124)، ثلاث لبطل واحد وواحدة لبطل ثاني؛ السؤال «أي قدرة مو حق <البطل>؟» والإجابة القدرة الدخيلة. الدخيلة تشبه قدرات البطل بالاسم أو بالفكرة (Swift Strike لـGenji بين قدرات Kiriko). ممنوع اسم قدرة فيه اسم البطل. الأسماء من بنك موثّق مثبّت على Season، لا من الذاكرة (D-006).",
          "evidenceType": "none",
          "status": "paused",
          "pausedReason": "مقترح 2026-12-12 (docs/content/scopes/video-games/LOCKED_CHALLENGES_DESIGN.md): بانتظار موافقة المالك. النسخة النصية تُغني عن تركيب الأيقونات؛ تحتاج بنك قدرات موثّق من صفحات الأبطال الرسمية مثبّت على Season."
        }
      ]
    },
    {
      "familyKey": "voice-mimic",
      "name": "تقليد الصوت",
      "description": "مقطع صوتي قصير (3–8 ثوانٍ) من أوفرواتش، ويقلّده اللاعبون بالتسجيل ويحكم الذكاء الاصطناعي الأقرب للنبرة والأداء (0–100%). صرخات الألتمت والجمل الأيقونية ممتعة للتقليد في المجلس (مثل «It's High Noon» لـCassidy، أو «Die! Die! Die!» لـReaper، أو «Nerf this!» لـD.Va). (D-129، D-134).",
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
      "description": "تُعرض لقطة أصلية من أوفرواتش فيها الشخصية أو العنصر المطلوب بالألوان 3 ثوانٍ ثم تتحول أبيض وأسود، ويختار اللاعبون درجة لون قطعة واضحة ومشبّعة على دائرة الألوان 0..360°. القطعة لون مميز لبطل معروف (مثل درع D.Va الوردي، أو أجنحة Mercy الذهبية، أو قناع Genji الأخضر، أو سترة Tracer البرتقالية). ممنوع الأسود والأبيض والرمادي والبني الباهت، وممنوع ذكر اسم اللون في السؤال. الصورة يجيبها المحرك، لا رسمة ولا جسم عام (بالون أو هدية أو مظلة)، والسؤال يسمّي القطعة في الصورة مثل «تذكّر لون بدلة هذا البطل». المحرك يقيس درجة اللون من الصورة المجلوبة (D-134، مثل الأنمي).",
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
      "playerSolve": "أربعة أبطال والسؤال عن دورهم كما يظهر في شاشة اختيار البطل. الخيارات أسماء الأبطال بالإنجليزي كما في اللعبة (D-124). كل سؤال فيه بطل واحد على الأقل شكله أو أسلوبه يوحي بدور ثاني (Bastion روبوت ضخم وهو Damage، Illari معها بندقية وهي Support)، عشان الدخيل ما ينكشف من أول نظرة. ممنوع سؤال قائم على بطل تغيّر دوره في الماضي (Doomfist، Symmetra): الشك يصير بين اللاعب والسؤال، مو بين اللاعبين (D-040). الأدوار تُسحب من بنك موثّق من صفحة الأبطال الرسمية مثبّت على Season، ولا يُكتب دور من الذاكرة (D-006). يختلف عن «القدرة الدخيلة» (أسماء قدرات) وعن «التعرف البصري» (صورة).",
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
      "status": "paused",
      "pausedReason": "مقترح 2026-12-12 (docs/content/scopes/video-games/LOCKED_CHALLENGES_DESIGN.md): بانتظار موافقة المالك. تحتاج بنك أدوار موثّق (صفحة الأبطال الرسمية) مثبّت على Season.",
      "evidenceType": "none",
      "capacity": 25
    }
  ]
}
```
