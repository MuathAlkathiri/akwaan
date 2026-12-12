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

هذه العوائل والزوايا من تصميم عوائل فيديو قيمز المعتمد بتاريخ 2026-12-02. كل عائلة هنا ملك لهذا السكوب؛ المشتركة مكررة في سكوباتها المقصودة. `status: paused` يعني أن زاوية الوسائط معتمدة تصميميًا وتنتظر أصلًا مرخّصًا ومسار عرض صالحًا، ولا تُعرض للمولد حاليًا. عوائل الأرقام غير المعلّقة مؤهلة لمين أقرب بعد تثبيت الجزء/الإصدار والتوثيق. لا توجد عوائل اقرأ خصمك معتمدة في هذا التصميم.

```akwaan-families
{
  "version": 1,
  "scope": "video-games.gta",
  "pictureSubject": {
    "realm": "in-game",
    "title": "Grand Theft Auto",
    "titleAr": "جراند ثفت أوتو",
    "example": "Vinewood Sign, Grand Theft Auto V",
    "realWorldExample": "Hollywood Sign"
  },
  "families": [
    {
      "familyKey": "place-and-map",
      "name": "اعرف المكان والخريطة",
      "description": "لقطة من معلم أو شارع أو حي؛ تحديد المكان والجزء المقصود",
      "playerSolve": "لقطة من معلم أو شارع أو حي؛ تحديد المكان والجزء المقصود",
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
      "description": "جملة قصيرة لشخصية أو صوت عنصر مميز من جزء محدد",
      "playerSolve": "جملة قصيرة لشخصية أو صوت عنصر مميز من جزء محدد",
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
      "pausedReason": "فحص ويكي GTA (2026-12-06): فيه مقطع أو مقطعين لكل شخصية («<Name>-<Game>-Quote»)، لكن الموديل ما يعرف وش تقول الشخصية في المقطع، وفحص الصوت يرفض المقطع إذا ما طابق الجملة المطلوبة. تنتظر طريقة نعرف فيها نص المقطع. القنبلة تمنع الصوت؛ زوايا الصوت للمرحلة فقط.",
      "pausedFor": [
        "read-your-opponent"
      ],
      "evidenceType": "audio"
    },
    {
      "familyKey": "visual-recognition",
      "name": "التعرف البصري على الشخصية والقدرة والعنصر",
      "description": "صورة شخصية أو مركبة أو سلاح أو عنصر معروف؛ تحديد الاسم",
      "playerSolve": "صورة شخصية أو مركبة أو سلاح أو عنصر معروف؛ تحديد الاسم",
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
      "description": "أسعار وسرعات وقياسات وإحصاءات داخل جزء محدد",
      "playerSolve": "أسعار وسرعات وقياسات وإحصاءات داخل جزء محدد",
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
      "variants": [
        {
          "key": "vehicle-price",
          "name": "سعر مركبة",
          "brief": "المحرك يختار المركبة وسعرها الأساسي في متجر GTA Online من البيانات الموثقة؛ صِغ السؤال فقط: اذكر المركبة واللعبة (GTA Online لا قصة GTA V) والمتجر والسعر الأساسي."
        },
        {
          "key": "vehicle-performance",
          "name": "أداء مركبة",
          "brief": "قدّر سرعة أو قياس أداء لمركبة محددة في جزء محدد، مع وحدة القياس وطريقة القياس الموثقة.",
          "status": "paused",
          "pausedReason": "لا سجل verified في content-sources/video-games/gta/gameplay-numbers.json: السرعات القصوى من مصدر واحد (single). تعود حين يتحقق Data من مصدر ثانٍ."
        },
        {
          "key": "world-measure",
          "name": "قياس من عالم اللعبة",
          "brief": "قدّر مسافة أو قيمة لعب ثابتة في جزء محدد؛ عرّف وحدة القياس وحدود الحالة بدل رقم يتغير بين الأجزاء.",
          "status": "paused",
          "pausedReason": "خمسة سجلات verified فقط (أقصى نجوم المطلوب لـIII/VC/IV/V وعدد أبطال V) وأجوبتها 6 و6 و6 و5 و3: مدى صغير يُخمَّن ويتكرر وينفد في دفعة واحدة. تعود حين يجمع Data قياسات أكثر تنوعًا."
        }
      ],
      "pausedFor": [
        "read-your-opponent"
      ]
    },
    {
      "familyKey": "mission-memory",
      "name": "ذاكرة المهمات",
      "description": "لقطة مهمة أو هدف بارز؛ تحديد اسم المهمة أو الشخصية المرتبطة بها",
      "playerSolve": "لقطة مهمة أو هدف بارز؛ تحديد اسم المهمة أو الشخصية المرتبطة بها",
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
      "familyKey": "gangs-and-neighborhoods",
      "name": "العصابات والأحياء",
      "description": "شعار أو لون أو منطقة نفوذ؛ تحديد العصابة بحسب جزء اللعبة",
      "playerSolve": "شعار أو لون أو منطقة نفوذ؛ تحديد العصابة بحسب جزء اللعبة",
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
      "familyKey": "heists",
      "name": "السرقات",
      "description": "صورة تجهيز أو موقع Heist؛ تحديد اسم السرقة أو أحد أطرافها",
      "playerSolve": "صورة تجهيز أو موقع Heist؛ تحديد اسم السرقة أو أحد أطرافها",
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
      "familyKey": "city-stores",
      "name": "متاجر المدينة",
      "description": "واجهة/شعار منشأة من عالم GTA؛ تحديد اسم المنشأة",
      "playerSolve": "واجهة/شعار منشأة من عالم GTA؛ تحديد اسم المنشأة",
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
      "familyKey": "niko-phone",
      "name": "هاتف نيكو",
      "description": "لقطة اتصال/جهة اتصال مميزة من GTA IV؛ تحديد صاحبها",
      "playerSolve": "لقطة اتصال/جهة اتصال مميزة من GTA IV؛ تحديد صاحبها",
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
      "familyKey": "vehicle-balance",
      "name": "ميزان السيارات",
      "description": "قيمة سعر أو سرعة أو وزن مركبة ثالثة بين مركبتين مرجعيتين من الإصدار نفسه تعرض في مين أقرب كموضع بين مرجعين من الإصدار نفسه، بمقياس رقمي بين مرجعين.",
      "playerSolve": "قيمة سعر أو سرعة أو وزن مركبة ثالثة بين مركبتين مرجعيتين من الإصدار نفسه",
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
      "familyKey": "cheat-codes",
      "name": "شفرات الغش",
      "description": "إكمال/تمييز شفرة مشهورة من جزء محدد؛ عدد أسئلة محدود",
      "playerSolve": "إكمال/تمييز شفرة مشهورة من جزء محدد؛ عدد أسئلة محدود",
      "modality": "image",
      "mechanicFit": {
        "marhala": "EXCELLENT",
        "read-your-opponent": "DO_NOT_FORCE",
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
        "bomb"
      ]
    },
    {
      "familyKey": "order-position",
      "name": "موضعه في التسلسل",
      "description": "موضع شي من GTA على خط زمني بين مرساتين معروفتين، بدون أي أرقام أو سنوات في السؤال. الجزء: وين يقع بين جزأين على خط إصدارات السلسلة، أو على خط زمن القصة (السنة اللي تدور فيها أحداث الجزء). ممنوع القوائم الصغيرة (أقل من 8 عناصر بين المرساتين) وممنوع صياغة «قبل/بعد مباشرة» (D-134).",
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
          "brief": "موضع جزء أو إضافة (مثل Vice City Stories، The Lost and Damned) بين جزأين متباعدين في الإصدار",
          "closestSliderMode": "between-anchors"
        },
        {
          "key": "story-year",
          "name": "بين قصتين",
          "brief": "وين تدور أحداث جزء على خط زمن العالم، بين جزأين متباعدين (مثل GTA III وGTA V)",
          "closestSliderMode": "between-anchors"
        }
      ],
      "capacity": 50
    },
    {
      "familyKey": "character-colour-recall",
      "name": "تذكّر اللون",
      "description": "تُعرض لقطة أصلية من GTA فيها الشخصية أو العنصر المطلوب بالألوان 3 ثوانٍ ثم تتحول أبيض وأسود، ويختار اللاعبون درجة لون قطعة واضحة ومشبّعة على دائرة الألوان 0..360°. القطعة لون ثابت ومعروف في اللعبة (مثل لون عصابة Grove Street الأخضر، أو Ballas البنفسجي، أو Vagos الأصفر). ممنوع الأسود والأبيض والرمادي والبني الباهت، وممنوع ذكر اسم اللون في السؤال. الصورة يجيبها المحرك، لا رسمة ولا جسم عام (بالون أو هدية أو مظلة)، والسؤال يسمّي القطعة في الصورة مثل «تذكّر لون بدلة هذا البطل». المحرك يقيس درجة اللون من الصورة المجلوبة (D-134، مثل الأنمي).",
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
          "key": "gang-colour",
          "name": "لون العصابة",
          "brief": "اللون الرسمي لعصابة معروفة في الصورة",
          "closestSliderMode": "colour-hue"
        }
      ],
      "capacity": 30,
      "imageAcquisition": "retrieve"
    },
    {
      "familyKey": "which-entry",
      "name": "أي جزء هذا؟",
      "description": "لقطة من داخل GTA تبيّن واجهة اللعب (HUD) أو شاشة الخسارة كما ترسمها اللعبة؛ تحديد الجزء. الجواب والخيارات من بنك أجزاء السلسلة، والمشتتات أجزاء حقيقية ثانية. الأجزاء اللي شاشتها تميّزها فقط: III، Vice City، San Andreas، IV، V (يتحقق Data إن III وVice City يتفرقون). مستبعد: Liberty City Stories وVice City Stories وEpisodes from Liberty City (نفس واجهة أجزاء ثانية)، وGTA Online.",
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
      "capacity": 10
    }
  ]
}
```
