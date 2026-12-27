# Scope Knowledge Profile: serie-a

## Identity / Boundaries
Defines exactly what belongs in serie-a and what crosses into other scopes.

## Experience-Native Knowledge
What fans of serie-a know from playing/watching, not from reading wikis.

## Strong Content Territories
Strong: Tactical eras (Catenaccio), historic club icons, signature stadiums.

## Weak / Boring Territories
Weak: Minor Coppa Italia runs, generic player stats.

## Evidence Opportunities
Where to find the best IMAGE / AUDIO / TEXT for serie-a.

## Terminology / Aliases
Canonical names and acceptable variants for serie-a.

## Ambiguity Traps
Common pitfalls (e.g., remakes, reboots, localized names) specific to serie-a.

## Scope-Specific Taste
Questions must feel like a satisfying serie-a moment.

### Legacy Taxonomy Data:
# Serie A Knowledge Base (قاعدة معرفة الدوري الإيطالي)

## Scope Summary
The premier men's football league in Italy, renowned for tactical mastery, passionate regional derbies, and the historic "Sette Sorelle" (Seven Sisters) golden era.

## Key Territories & Recognizable Entities
- **Iconic Clubs:** Juventus (The Old Lady / Bianconeri), AC Milan (Rossoneri), Inter Milan (Nerazzurri), AS Roma (Giallorossi), SS Lazio (Biancocelesti), SSC Napoli (Partenopei), ACF Fiorentina (Viola), Parma, Sampdoria, Torino, Atalanta.
- **Historic Derbies & Rivalries:** Derby della Madonnina (Milan vs Inter), Derby d'Italia (Juventus vs Inter), Derby della Capitale (Roma vs Lazio), Derby della Mole (Juventus vs Torino), Derby della Lanterna (Genoa vs Sampdoria).
- **Legendary Icons:** Paolo Maldini, Francesco Totti, Alessandro Del Piero, Javier Zanetti, Roberto Baggio, Andrea Pirlo, Gianluigi Buffon, Franco Baresi, Gabriel Batistuta, Marco van Basten, Diego Maradona (Napoli legacy), Zlatan Ibrahimović, Kaká, Andriy Shevchenko.
- **Iconic Managers:** Arrigo Sacchi, Carlo Ancelotti, Giovanni Trapattoni, Marcello Lippi, Fabio Capello, Massimiliano Allegri, Antonio Conte, Luciano Spalletti.
- **Records & Milestones:** Capocannoniere (top scorer record: Gonzalo Higuaín / Ciro Immobile with 36 goals in a season), Paolo Maldini / Gianluigi Buffon all-time appearance records (647+ matches), Scudetto badge history.
- **Historic Stadiums:** San Siro (Giuseppe Meazza), Stadio Olimpico (Rome), Stadio Diego Armando Maradona (San Paolo), Allianz Stadium (Turin), Stadio Luigi Ferraris.

## Ambiguity Traps & Exclusions
- Distinguish between AC Milan and Inter Milan home stadium naming convention: San Siro vs Stadio Giuseppe Meazza.
- Keep focus on Italian league accomplishments rather than general international tournaments.

---

## Mechanic Compatibility Matrix

| # | Family Slug | Arabic Name | أفضل 5 | RYO | Bomb | Closest | Primary Media | Typical Phone Interaction |
|---|---|---|:---:|:---:|:---:|:---:|---|---|
| 1 | `club-nickname` | ألقاب الأندية (موقوفة) | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Multiple Choice (4 clubs) |
| 2 | `career-path` | مسار اللاعب | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Multiple Choice (4 players) |
| 3 | `crest-recognition` | شعار النادي | DO_NOT_FORCE | **EXCELLENT** | **EXCELLENT** | DO_NOT_FORCE | Image | Multiple Choice (4 clubs) · Bomb: Match (typed or spoken) |
| 4 | `stadium-recognition` | الملعب من صورته | DO_NOT_FORCE | **EXCELLENT** | **EXCELLENT** | DO_NOT_FORCE | Image | Multiple Choice (4 stadiums) · Bomb: Match (typed or spoken) |
| 5 | `name-fragment` | جزء من الاسم | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Multiple Choice (4 names) |
| 6 | `manager-clubs` | المدرب وأنديته | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Multiple Choice (4 options) |
| 7 | `iconic-shirt-number` | الرقم الأيقوني | DO_NOT_FORCE | **GOOD** | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Multiple Choice (4 numbers) |
| 8 | `derby-pairing` | الديربي | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Multiple Choice (4 clubs) |
| 9 | `odd-club-out` | النادي الشاذ | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Multiple Choice (4 clubs) |
| 10 | `before-after` | أيهما قبل | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Multiple Choice (4 options) |
| 11 | `iconic-moment` | مين في اللحظة المشهورة؟ | DO_NOT_FORCE | **EXCELLENT** | **EXCELLENT** | DO_NOT_FORCE | Image | Multiple Choice (4 options) · Bomb: Match (typed or spoken) |
| 12 | `title-count-choice` | كم بطولة | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | **EXCELLENT** | Text Layout | Multiple Choice (4 numbers) |
| 13 | `season-goals-choice` | كم هدف في موسم | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | **EXCELLENT** | Text Layout | Multiple Choice (4 numbers) |
| 14 | `event-year` | سنة الحدث | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Text only | 1D Numeric Slider |
| 15 | `age-at-moment` | العمر في اللحظة | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Text only | 1D Numeric Slider |
| 16 | `goal-minute` | دقيقة الهدف | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Text only | 1D Numeric Slider |
| 17 | `stadium-capacity` | سعة الملعب (موقوفة) | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Text only | 1D Numeric Slider |
| 18 | `years-between` | الفارق بين حدثين (موقوفة) | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Text only | 1D Numeric Slider |
| 19 | `career-total` | إجمالي المسيرة | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Text only | 1D Numeric Slider |
| 20 | `top5-club-titles` | أكثر 5 تتويجًا | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Ranked list (5) |
| 21 | `top5-scorers` | أفضل 5 هدافين | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Ranked list (5) |
| 22 | `top5-appearances` | أكثر 5 مشاركة | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Ranked list (5) |
| 23 | `top5-transfer-fees` | أغلى 5 صفقات | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Ranked list (5) |
| 24 | `top5-stadium-size` | أكبر 5 ملاعب (موقوفة) | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Ranked list (5) |
| 25 | `player-photo` | مين هذا اللاعب؟ | DO_NOT_FORCE | **EXCELLENT** | **EXCELLENT** | DO_NOT_FORCE | Image | Multiple Choice (4 names) · Bomb: Match (typed or spoken) |
| 26 | `coach-photo` | مين هذا المدرب؟ | DO_NOT_FORCE | **EXCELLENT** | **EXCELLENT** | DO_NOT_FORCE | Image | Multiple Choice (4 names) · Bomb: Match (typed or spoken) |
| 27 | `lineup-flags` | خمّن النادي من جنسيات لاعبيه | DO_NOT_FORCE | **EXCELLENT** | **EXCELLENT** | DO_NOT_FORCE | Composed picture | Multiple Choice (4 teams) · Bomb: Match (typed or spoken) |
| 28 | `season-champion` | بطل الموسم | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Multiple Choice (4 options) |
| 29 | `season-top-scorer` | هداف الموسم | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Multiple Choice (4 options) |
| 30 | `top-scorer-club` | نادي الهداف | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Multiple Choice (4 options) |
| 31 | `top5-season-points` | أكثر 5 نقاطًا في موسم | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Ranked list (5) |
| 32 | `top5-season-wins` | أكثر 5 انتصارًا في موسم | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Ranked list (5) |
| 33 | `top5-season-goals-for` | أكثر 5 تسجيلًا في موسم | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Ranked list (5) |
| 34 | `top5-season-goals-against` | أقل 5 استقبالًا في موسم | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Ranked list (5) |
| 35 | `top5-season-goal-difference` | أفضل 5 فارق أهداف في موسم | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Ranked list (5) |
| 36 | `kit-season` | قميص أي موسم | DO_NOT_FORCE | **EXCELLENT** | **EXCELLENT** | **EXCELLENT** | Image | Multiple Choice (4 seasons) · 1D Numeric Slider |
| 37 | `order-position` | موضعه في التسلسل (موقوفة) | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Text only | 1D Slider (Between Anchors) |
| 38 | `character-colour-recall` | تذكّر اللون | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Image | 1D Colour Slider |
| 39 | `voice-mimic` | تقليد الصوت | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Audio | Voice Recording (AI Similarity 0–100%) |

---

## Machine-Readable Family Catalog

الكتلة أدناه هي الصورة المهيكلة لعوائل هذا السكوب. أعمدتها الأربعة هي لوح العالم كما يحدده §3.1 من الرودماب: توقيع كرة القدم «أفضل 5» مع النواة المشتركة — اقرأ خصمك ومين أقرب والقنبلة. كل عائلة قنبلة هنا صورة واحدة وجواب واحد قصير، كما يفرض عقد القنبلة، لا سلسلة تسميات.

```akwaan-families
{
  "version": 1,
  "scope": "football.serie-a",
  "families": [
    {
      "familyKey": "club-nickname",
      "name": "ألقاب الأندية",
      "description": "لقب النادي المعروف بين الجماهير، واللاعب يرجّعه لناديه.",
      "playerSolve": "اربط اللقب بالنادي من ذاكرة المدرجات لا من قائمة.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "variants": [
        {
          "key": "giants",
          "name": "أندية كبيرة",
          "brief": "ألقاب الأندية الكبيرة"
        },
        {
          "key": "milan",
          "name": "أندية ميلانو",
          "brief": "ألقاب ناديي ميلانو"
        },
        {
          "key": "rome",
          "name": "أندية روما",
          "brief": "ألقاب أندية العاصمة"
        },
        {
          "key": "north",
          "name": "أندية الشمال",
          "brief": "ألقاب أندية الشمال"
        }
      ],
      "capacity": 200,
      "status": "paused",
      "pausedReason": "Owner review 2026-12-26: رفضت طريقتها أكثر من مرة: «العميد» و«العالمي»."
    },
    {
      "familyKey": "career-path",
      "name": "مسار اللاعب",
      "description": "سلسلة أندية مرّ عليها لاعب بالترتيب، واللاعب يعرف من هو. بس لاعبين يعرفهم أي مشجع: نجوم منتخبات كبيرة أو فايزين بالكرة الذهبية أو هدافين مشهورين.",
      "playerSolve": "اقرأ السلسلة من أولها؛ النادي الأول غالبًا يحسمها.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "variants": [
        {
          "key": "three-clubs",
          "name": "ثلاثة أندية",
          "brief": "مسار من ثلاث محطات"
        },
        {
          "key": "four-clubs",
          "name": "أربعة أندية",
          "brief": "مسار أطول"
        },
        {
          "key": "one-club-man",
          "name": "ابن النادي",
          "brief": "لاعب ما غادر ناديه"
        },
        {
          "key": "late-move",
          "name": "انتقال متأخر",
          "brief": "انتقال في آخر المسيرة"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "crest-recognition",
      "name": "شعار النادي",
      "description": "شعار نادٍ أو جزء منه، واللاعب يحدد صاحبه.",
      "playerSolve": "ابحث عن العنصر المميز في الشعار: حيوان، سفينة، تاج.",
      "modality": "image",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "EXCELLENT",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice",
        "match"
      ],
      "variants": [
        {
          "key": "club-full",
          "name": "النادي (الشعار كامل)",
          "brief": "الشعار كامل وواضح",
          "prompt": "لأي نادي هذا الشعار؟"
        },
        {
          "key": "club-crop",
          "name": "النادي (جزء من الشعار)",
          "brief": "جزء مقرَّب من الشعار",
          "prompt": "لأي نادي هذا الشعار؟"
        },
        {
          "key": "club-silhouette",
          "name": "النادي (ظل الشعار)",
          "brief": "ظل الشعار بلون واحد",
          "prompt": "لأي نادي هذا الشعار؟"
        },
        {
          "key": "club-old",
          "name": "النادي (شعار قديم)",
          "brief": "شعار قديم للنادي قبل تحديثه",
          "prompt": "لأي نادي هذا الشعار؟"
        },
        {
          "key": "city",
          "name": "مدينة النادي",
          "brief": "الشعار كامل، والمطلوب مدينة النادي",
          "prompt": "من أي مدينة هذا النادي؟"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "stadium-recognition",
      "name": "الملعب من صورته",
      "description": "صورة ملعب، واللاعب يحدد صاحبه.",
      "playerSolve": "المدرج أو الواجهة أو شكل السقف يميّز كل ملعب.",
      "modality": "image",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "EXCELLENT",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice",
        "match"
      ],
      "variants": [
        {
          "key": "name-exterior",
          "name": "اسم الملعب (واجهة)",
          "brief": "واجهة الملعب من الخارج؛ لا لافتة تحمل الاسم",
          "prompt": "وش اسم هذا الملعب؟"
        },
        {
          "key": "name-aerial",
          "name": "اسم الملعب (لقطة علوية)",
          "brief": "لقطة علوية تُظهر الشكل المميّز",
          "prompt": "وش اسم هذا الملعب؟"
        },
        {
          "key": "club-stand",
          "name": "نادي الملعب (مدرج)",
          "brief": "مدرج يعرفه المشجع؛ لا شعار ولا اسم مقروء",
          "prompt": "وش النادي صاحب هذا الملعب؟"
        },
        {
          "key": "club-night",
          "name": "نادي الملعب (مباراة ليلية)",
          "brief": "الملعب تحت الأضواء؛ لا شعار ولا اسم مقروء",
          "prompt": "وش النادي صاحب هذا الملعب؟"
        },
        {
          "key": "city",
          "name": "مدينة الملعب",
          "brief": "واجهة أو لقطة علوية، والمطلوب المدينة",
          "prompt": "في أي مدينة هذا الملعب؟"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "name-fragment",
      "name": "جزء من الاسم",
      "description": "جزء من اسم لاعب أو مدرب، واللاعب يكمّله. الجزء اللي نسأل عنه يكون اسم ما ينقال كثير لنجم الكل يعرفه، مثل الاسم الكامل لبيليه. ممنوع «وش اسمه الأول؟» للاعب اسمه الأول مشهور.",
      "playerSolve": "الاسم الشهير بين الجماهير غالبًا هو المطلوب.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "variants": [
        {
          "key": "first-name",
          "name": "الاسم الأول",
          "brief": "اللقب معطى والاسم مطلوب",
          "status": "paused"
        },
        {
          "key": "surname",
          "name": "اللقب",
          "brief": "الاسم معطى واللقب مطلوب"
        },
        {
          "key": "nickname",
          "name": "الكنية",
          "brief": "كنية اللاعب بين الجماهير"
        },
        {
          "key": "initials",
          "name": "الحروف الأولى",
          "brief": "حروف الاسم",
          "status": "paused"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "manager-clubs",
      "name": "المدرب وأنديته",
      "description": "مدرب وأنديته، واللاعب يحدد الناقص.",
      "playerSolve": "المدرب يترك بصمة في كل نادٍ؛ ابدأ من أشهرها.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "variants": [
        {
          "key": "which-club",
          "name": "أي نادٍ",
          "brief": "نادٍ من مسيرة المدرب"
        },
        {
          "key": "who-managed",
          "name": "من درّب",
          "brief": "المدرب من قائمة أنديته"
        },
        {
          "key": "title-with",
          "name": "توّج مع",
          "brief": "النادي الذي توّج معه"
        },
        {
          "key": "first-job",
          "name": "أول نادٍ",
          "brief": "بداية المدرب"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "iconic-shirt-number",
      "name": "الرقم الأيقوني",
      "description": "رقم قميص ارتبط بلاعب أو بنادٍ.",
      "playerSolve": "فكّر في اللاعب الذي صار الرقم يُذكر باسمه.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "DO_NOT_FORCE",
        "read-your-opponent": "GOOD",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "variants": [
        {
          "key": "player-number",
          "name": "رقم اللاعب",
          "brief": "الرقم الذي لبسه"
        },
        {
          "key": "retired-number",
          "name": "رقم معلّق",
          "brief": "رقم اعتزل مع صاحبه"
        },
        {
          "key": "number-club",
          "name": "الرقم والنادي",
          "brief": "الرقم المرتبط بنادٍ"
        },
        {
          "key": "swap",
          "name": "تبديل الأرقام",
          "brief": "رقم تغيّر بين موسمين"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "derby-pairing",
      "name": "الديربي",
      "description": "مواجهة تاريخية بين ناديين، واللاعب يحدد الطرف الثاني. بس الديربيات اللي يعرفها أي مشجع، مثل الهلال والنصر أو ميلان وإنتر.",
      "playerSolve": "الديربي جغرافيا قبل أن يكون نتائج.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "variants": [
        {
          "key": "city-derby",
          "name": "ديربي المدينة",
          "brief": "ناديان من مدينة واحدة"
        },
        {
          "key": "regional",
          "name": "ديربي المنطقة",
          "brief": "مواجهة إقليمية"
        },
        {
          "key": "named-derby",
          "name": "ديربي له اسم",
          "brief": "مواجهة لها لقب معروف"
        },
        {
          "key": "fixture",
          "name": "قمة الموسم",
          "brief": "مواجهة تتكرر كل موسم"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "odd-club-out",
      "name": "النادي الشاذ",
      "description": "أربعة أندية تجمعها صفة إلا واحدًا. السؤال جملة وحدة مباشرة من 9 كلمات بالكثير، بدون قصة ولا مقدمة. الشكل: «أي نادي فيهم ما أخذ الدوري؟».",
      "playerSolve": "استنتج الصفة من ثلاثة ثم امشِ على الرابع.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "variants": [
        {
          "key": "no-title",
          "name": "بلا لقب",
          "brief": "النادي الذي لم يتوّج"
        },
        {
          "key": "city",
          "name": "غير المدينة",
          "brief": "نادٍ من مدينة أخرى"
        },
        {
          "key": "relegated",
          "name": "هبط",
          "brief": "النادي الذي هبط"
        },
        {
          "key": "founded",
          "name": "التأسيس",
          "brief": "نادٍ خارج الحقبة"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "before-after",
      "name": "أيهما قبل",
      "description": "حدثان، واللاعب يرتّبهما زمنيًا.",
      "playerSolve": "اربط كل حدث بحقبة تعرفها ثم قارن.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "variants": [
        {
          "key": "two-titles",
          "name": "لقبان",
          "brief": "أي لقب جاء أولًا"
        },
        {
          "key": "two-transfers",
          "name": "انتقالان",
          "brief": "أي انتقال سبق"
        },
        {
          "key": "manager-order",
          "name": "ترتيب المدربين",
          "brief": "من درّب قبل من"
        },
        {
          "key": "era",
          "name": "الحقبة",
          "brief": "حدث داخل حقبة"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "iconic-moment",
      "name": "مين في اللحظة المشهورة؟",
      "description": "صورة من لحظة يعرفها كل متابع لهذا السكوب، والسؤال عن صاحب الصورة لا عن اللحظة. اللحظة هي مصدر الصورة، وهي اللي تخلي الوجه مألوفًا.",
      "playerSolve": "الوجه أو القميص يكفي؛ اللحظة تساعدك تتذكر، بس الجواب هو الاسم أو النادي.",
      "modality": "image",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "EXCELLENT",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice",
        "match"
      ],
      "variants": [
        {
          "key": "player-final",
          "name": "مين اللاعب (لحظة نهائي)",
          "brief": "صورة من نهائي أو مباراة حاسمة",
          "prompt": "مين هذا اللاعب؟"
        },
        {
          "key": "player-comeback",
          "name": "مين اللاعب (ريمونتادا)",
          "brief": "صورة من ريمونتادا أو قلب نتيجة",
          "prompt": "مين هذا اللاعب؟"
        },
        {
          "key": "player-red-card",
          "name": "مين اللاعب (طرد مشهور)",
          "brief": "صورة من طرد غيّر مباراة",
          "prompt": "مين هذا اللاعب؟"
        },
        {
          "key": "kit-moment",
          "name": "النادي من القميص في اللحظة",
          "brief": "صورة من لحظة مشهورة، والمطلوب النادي من القميص",
          "prompt": "أي نادي هذا قميصه؟"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "title-count-choice",
      "name": "كم بطولة",
      "description": "عدد ألقاب نادٍ أو منتخب، بأربعة خيارات. السؤال جملة وحدة مباشرة من 9 كلمات بالكثير، بدون قصة ولا مقدمة. الشكل: «كم مرة أخذ ريال مدريد دوري الأبطال؟». ممنوع الشروط الإضافية.",
      "playerSolve": "قرّب العدد من نادٍ تعرف رصيده ثم عدّل.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "multiple_choice",
        "closest"
      ],
      "variants": [
        {
          "key": "titles",
          "name": "الألقاب",
          "brief": "عدد ألقاب الدوري"
        },
        {
          "key": "back-to-back",
          "name": "تتويج متتالٍ",
          "brief": "ألقاب متتالية",
          "status": "paused"
        },
        {
          "key": "era",
          "name": "حقبة",
          "brief": "ألقاب حقبة واحدة",
          "status": "paused"
        },
        {
          "key": "runner-up",
          "name": "الوصافة",
          "brief": "مرات الحلول ثانيًا",
          "status": "paused"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "season-goals-choice",
      "name": "كم هدف في موسم",
      "description": "حصيلة لاعب في موسم محدد، بأربعة خيارات.",
      "playerSolve": "اربطها بموسم تتذكره: هل كان هدّافًا أم صانعًا؟",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "multiple_choice",
        "closest"
      ],
      "variants": [
        {
          "key": "golden-boot",
          "name": "الحذاء الذهبي",
          "brief": "موسم هدّاف البطولة"
        },
        {
          "key": "record-season",
          "name": "موسم قياسي",
          "brief": "موسم استثنائي"
        },
        {
          "key": "debut",
          "name": "موسم أول",
          "brief": "أول موسم للاعب"
        },
        {
          "key": "assists",
          "name": "صناعة",
          "brief": "عدد الصناعات"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "event-year",
      "name": "سنة الحدث",
      "description": "سنة وقوع حدث معروف، على مسطرة سنوات.",
      "playerSolve": "ثبّت الحقبة أولًا ثم ضيّق داخلها.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "variants": [
        {
          "key": "first-title",
          "name": "أول لقب",
          "brief": "سنة أول تتويج"
        },
        {
          "key": "famous-match",
          "name": "مباراة مشهورة",
          "brief": "سنة مباراة"
        },
        {
          "key": "club-founded",
          "name": "تأسيس النادي",
          "brief": "سنة التأسيس"
        },
        {
          "key": "rule-change",
          "name": "تغيير قانون",
          "brief": "سنة قرار غيّر اللعبة"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "age-at-moment",
      "name": "العمر في اللحظة",
      "description": "عمر لاعب لحظة حدث معروف.",
      "playerSolve": "احسب من سنة ميلاده التقريبية إلى سنة الحدث.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "variants": [
        {
          "key": "debut",
          "name": "أول ظهور",
          "brief": "العمر في أول مباراة"
        },
        {
          "key": "first-title",
          "name": "أول لقب",
          "brief": "العمر عند أول تتويج"
        },
        {
          "key": "retirement",
          "name": "الاعتزال",
          "brief": "العمر عند الاعتزال"
        },
        {
          "key": "transfer",
          "name": "الانتقال",
          "brief": "العمر عند صفقة كبيرة"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "goal-minute",
      "name": "دقيقة الهدف",
      "description": "دقيقة هدف في مباراة يعرفها الجميع.",
      "playerSolve": "هل كان الهدف مبكرًا أم قاتلًا؟ هذا نصف الجواب.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "variants": [
        {
          "key": "last-minute",
          "name": "هدف قاتل",
          "brief": "هدف في الدقائق الأخيرة"
        },
        {
          "key": "early",
          "name": "هدف مبكر",
          "brief": "هدف في أول المباراة"
        },
        {
          "key": "extra-time",
          "name": "وقت إضافي",
          "brief": "هدف في الإضافي"
        },
        {
          "key": "equaliser",
          "name": "هدف التعادل",
          "brief": "هدف أعاد النتيجة"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "stadium-capacity",
      "name": "سعة الملعب",
      "description": "عدد المقاعد في ملعب معروف.",
      "playerSolve": "رتّب الملاعب في ذهنك من الأكبر للأصغر ثم قدّر.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "variants": [
        {
          "key": "biggest",
          "name": "الأكبر",
          "brief": "أكبر الملاعب"
        },
        {
          "key": "smallest",
          "name": "الأصغر",
          "brief": "أصغر ملاعب البطولة"
        },
        {
          "key": "new",
          "name": "ملعب جديد",
          "brief": "ملعب افتُتح حديثًا"
        },
        {
          "key": "national",
          "name": "ملعب المنتخب",
          "brief": "الملعب الوطني"
        }
      ],
      "capacity": 200,
      "status": "paused",
      "pausedReason": "Owner review 2026-12-26: رقم جاف، ومحد يتذكر سعة ملعب."
    },
    {
      "familyKey": "years-between",
      "name": "الفارق بين حدثين",
      "description": "عدد السنوات بين حدثين معروفين.",
      "playerSolve": "ثبّت أحد الحدثين ثم قِس المسافة للثاني.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "variants": [
        {
          "key": "title-drought",
          "name": "انتظار اللقب",
          "brief": "سنوات بين لقبين"
        },
        {
          "key": "two-cups",
          "name": "بطولتان",
          "brief": "الفارق بين تتويجين"
        },
        {
          "key": "player-career",
          "name": "طول المسيرة",
          "brief": "سنوات اللعب"
        },
        {
          "key": "manager-stay",
          "name": "مدة المدرب",
          "brief": "سنوات في نادٍ واحد"
        }
      ],
      "capacity": 200,
      "status": "paused",
      "pausedReason": "Owner review 2026-12-26: وقّفت مثلها في الأغاني لأنها رقم جاف."
    },
    {
      "familyKey": "career-total",
      "name": "إجمالي المسيرة",
      "description": "حصيلة لاعب عبر مسيرته كاملة. الأهداف والبطولات بس. ممنوع المباريات والتمريرات الحاسمة وعدد النسخ.",
      "playerSolve": "اضرب معدّل الموسم في عدد المواسم.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "variants": [
        {
          "key": "goals",
          "name": "الأهداف",
          "brief": "أهداف المسيرة"
        },
        {
          "key": "appearances",
          "name": "المباريات",
          "brief": "عدد المباريات",
          "status": "paused"
        },
        {
          "key": "assists",
          "name": "الصناعات",
          "brief": "صناعات المسيرة",
          "status": "paused"
        },
        {
          "key": "caps",
          "name": "المباريات الدولية",
          "brief": "مباريات المنتخب",
          "status": "paused"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "top5-club-titles",
      "name": "أكثر 5 تتويجًا",
      "description": "قائمة أكثر خمسة أندية تتويجًا بالبطولة.",
      "playerSolve": "الأسماء الكبيرة أولًا، والخامس هو موضع الخلاف.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "EXCELLENT",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "ranking"
      ],
      "variants": [
        {
          "key": "titles",
          "name": "بعدد الألقاب",
          "brief": "الأكثر تتويجًا بالدوري"
        },
        {
          "key": "recent",
          "name": "العقد الأخير",
          "brief": "ألقاب العقد الأخير"
        },
        {
          "key": "era",
          "name": "حقبة",
          "brief": "الأكثر تتويجًا في حقبة"
        },
        {
          "key": "runners-up",
          "name": "الوصافة",
          "brief": "الأكثر حلولًا ثانيًا"
        }
      ],
      "capacity": 200,
      "status": "paused",
      "pausedReason": "توب ٥ يحتاج خمسة مرتَّبة بحدٍّ حاسم بين الخامس والسادس، ومصدرًا وتاريخ قراءة (التعادل داخل الخمسة مسموح بقرار المالك 2026-11-30). المحرك يركّبها من جدول كميات مقيسة يملكه (`ranked-tables.ts`) ولا يدع النموذج يخترع ترتيبًا ولا مصدرًا. وهذا السكوب ما عنده الجدول بعد: يحتاج جدول ألقاب أندية هذا السكوب. وعدّ الألقاب صالح للميكانيكا: التعادل داخل الخمسة لم يعد مانعًا، والمانع الوحيد أن يتعادل الخامس مع السادس. موقوفة بقرار المالك 2026-11-30 حتى تصل بياناته — لا لعيب في الميكانيكا."
    },
    {
      "familyKey": "top5-scorers",
      "name": "أفضل 5 هدافين",
      "description": "قائمة أكثر خمسة لاعبين تسجيلًا. ثبّت القائمة على موسم محدد أو نسخة محددة، ومكتوب في السؤال: «أكثر 5 هدافين في موسم 2023-24». ممنوع «تاريخ الدوري». والمركز الخامس لازم يكون لحاله.",
      "playerSolve": "ابدأ بالهدافين المعاصرين ثم ارجع للتاريخ.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "EXCELLENT",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "ranking"
      ],
      "variants": [
        {
          "key": "all-time",
          "name": "عبر التاريخ",
          "brief": "هدافو البطولة",
          "status": "paused"
        },
        {
          "key": "one-club",
          "name": "في نادٍ واحد",
          "brief": "هدافو نادٍ",
          "status": "paused"
        },
        {
          "key": "season",
          "name": "موسم واحد",
          "brief": "هدافو موسم"
        },
        {
          "key": "foreign",
          "name": "الأجانب",
          "brief": "أكثر الأجانب تسجيلًا",
          "status": "paused"
        }
      ],
      "capacity": 200,
      "status": "active"
    },
    {
      "familyKey": "top5-appearances",
      "name": "أكثر 5 مشاركة",
      "description": "قائمة أكثر خمسة لاعبين خوضًا للمباريات. لازم المركز الخامس لحاله: لو تعادل الخامس والسادس، اترك القائمة.",
      "playerSolve": "طول المسيرة أهم من مستوى اللاعب هنا.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "EXCELLENT",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "ranking"
      ],
      "variants": [
        {
          "key": "all-time",
          "name": "عبر التاريخ",
          "brief": "مباريات البطولة"
        },
        {
          "key": "one-club",
          "name": "في نادٍ واحد",
          "brief": "مباريات مع نادٍ"
        },
        {
          "key": "goalkeepers",
          "name": "الحراس",
          "brief": "أكثر الحراس مشاركة"
        },
        {
          "key": "managers",
          "name": "المدربون",
          "brief": "أكثر المدربين مباريات"
        }
      ],
      "capacity": 200,
      "status": "paused",
      "pausedReason": "توب ٥ يحتاج خمسة مرتَّبة بحدٍّ حاسم بين الخامس والسادس، ومصدرًا وتاريخ قراءة (التعادل داخل الخمسة مسموح بقرار المالك 2026-11-30). المحرك يركّبها من جدول كميات مقيسة يملكه (`ranked-tables.ts`) ولا يدع النموذج يخترع ترتيبًا ولا مصدرًا. وهذا السكوب ما عنده الجدول بعد: يحتاج جدول أكثر اللاعبين مباريات في هذا السكوب. موقوفة بقرار المالك 2026-11-30 حتى تصل بياناته — لا لعيب في الميكانيكا."
    },
    {
      "familyKey": "top5-transfer-fees",
      "name": "أغلى 5 صفقات",
      "description": "قائمة أغلى خمس صفقات في البطولة. القائمة من مصدر واحد مذكور يجمع الأسعار كلها بنفس العملة، وتاريخها مكتوب. لو المصادر تختلف على ترتيب الخمسة، اترك القائمة.",
      "playerSolve": "الصفقات الحديثة تتصدر عادة.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "EXCELLENT",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "ranking"
      ],
      "variants": [
        {
          "key": "all-time",
          "name": "عبر التاريخ",
          "brief": "أغلى الصفقات"
        },
        {
          "key": "one-club",
          "name": "نادٍ واحد",
          "brief": "أغلى صفقات نادٍ"
        },
        {
          "key": "position",
          "name": "مركز واحد",
          "brief": "أغلى صفقات مركز"
        },
        {
          "key": "outgoing",
          "name": "الصادرة",
          "brief": "أغلى الصفقات الخارجة"
        }
      ],
      "capacity": 200,
      "status": "paused",
      "pausedReason": "توب ٥ يحتاج خمسة مرتَّبة بحدٍّ حاسم بين الخامس والسادس، ومصدرًا وتاريخ قراءة (التعادل داخل الخمسة مسموح بقرار المالك 2026-11-30). المحرك يركّبها من جدول كميات مقيسة يملكه (`ranked-tables.ts`) ولا يدع النموذج يخترع ترتيبًا ولا مصدرًا. وهذا السكوب ما عنده الجدول بعد: يحتاج جدول أغلى صفقات هذا السكوب. موقوفة بقرار المالك 2026-11-30 حتى تصل بياناته — لا لعيب في الميكانيكا."
    },
    {
      "familyKey": "top5-stadium-size",
      "name": "أكبر 5 ملاعب",
      "description": "قائمة أكبر خمسة ملاعب بالسعة.",
      "playerSolve": "الأندية الكبيرة ليست دائمًا أصحاب أكبر ملعب.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "EXCELLENT",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "ranking"
      ],
      "variants": [
        {
          "key": "capacity",
          "name": "بالسعة",
          "brief": "أكبر الملاعب"
        },
        {
          "key": "oldest",
          "name": "الأقدم",
          "brief": "أقدم الملاعب"
        },
        {
          "key": "newest",
          "name": "الأحدث",
          "brief": "أحدث الملاعب"
        },
        {
          "key": "attendance",
          "name": "الحضور",
          "brief": "أعلى معدل حضور"
        }
      ],
      "capacity": 200,
      "status": "paused",
      "pausedReason": "Owner review 2026-12-26: رفضت السؤالين اللي طلعوا منها. وقبلها: توب ٥ يحتاج خمسة مرتَّبة بحدٍّ حاسم بين الخامس والسادس، ومصدرًا وتاريخ قراءة (التعادل داخل الخمسة مسموح بقرار المالك 2026-11-30). المحرك يركّبها من جدول كميات مقيسة يملكه (`ranked-tables.ts`) ولا يدع النموذج يخترع ترتيبًا ولا مصدرًا. وهذا السكوب ما عنده الجدول بعد: يحتاج جدول سعات ملاعب أندية هذا السكوب. موقوفة بقرار المالك 2026-11-30 حتى تصل بياناته — لا لعيب في الميكانيكا."
    },
    {
      "familyKey": "player-photo",
      "name": "مين هذا اللاعب؟",
      "description": "صورة لاعب، واللاعب يسمّيه.",
      "playerSolve": "الوجه أو القميص يكفي؛ قل الاسم المشهور.",
      "modality": "image",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "EXCELLENT",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice",
        "match"
      ],
      "variants": [
        {
          "key": "name-current",
          "name": "مين اللاعب (لاعب اليوم)",
          "brief": "لاعب من الجيل الحالي",
          "prompt": "مين هذا اللاعب؟"
        },
        {
          "key": "name-legend",
          "name": "مين اللاعب (أسطورة)",
          "brief": "لاعب من تاريخ هذا السكوب",
          "prompt": "مين هذا اللاعب؟"
        },
        {
          "key": "name-young",
          "name": "مين اللاعب (في بدايته)",
          "brief": "صورة قديمة للاعب في أول مسيرته",
          "prompt": "مين هذا اللاعب؟"
        },
        {
          "key": "name-celebration",
          "name": "مين اللاعب (لحظة احتفال)",
          "brief": "صورة من احتفال باللقب أو بهدف",
          "prompt": "مين هذا اللاعب؟"
        },
        {
          "key": "country-current",
          "name": "بلد اللاعب (لاعب اليوم)",
          "brief": "لاعب حالي بقميص نادٍ؛ القميص لا يذكر بلده",
          "prompt": "من أي بلد هذا اللاعب؟"
        },
        {
          "key": "country-legend",
          "name": "بلد اللاعب (أسطورة)",
          "brief": "أسطورة بقميص نادٍ؛ القميص لا يذكر بلده",
          "prompt": "من أي بلد هذا اللاعب؟"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "coach-photo",
      "name": "مين هذا المدرب؟",
      "description": "صورة مدرب، واللاعب يسمّيه.",
      "playerSolve": "الوجه وبدلة الملعب؛ قل الاسم المشهور.",
      "modality": "image",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "EXCELLENT",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice",
        "match"
      ],
      "variants": [
        {
          "key": "name-current",
          "name": "مين المدرب (مدرب اليوم)",
          "brief": "مدرب من الحقبة الحالية",
          "prompt": "مين هذا المدرب؟"
        },
        {
          "key": "name-historic",
          "name": "مين المدرب (مدرب تاريخي)",
          "brief": "مدرب من حقبة سابقة",
          "prompt": "مين هذا المدرب؟"
        },
        {
          "key": "name-touchline",
          "name": "مين المدرب (على الخط)",
          "brief": "صورة من جانب الملعب",
          "prompt": "مين هذا المدرب؟"
        },
        {
          "key": "country",
          "name": "بلد المدرب",
          "brief": "مدرب أجنبي عن هذا السكوب؛ الصورة لا تذكر بلده",
          "prompt": "من أي بلد هذا المدرب؟"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "lineup-flags",
      "pausedFor": ["read-your-opponent"],
      "pausedReason": "تُخرج هذي العائلة نمط `match` — إجابة مكتوبة — و«اقرأ خصمك» تقبل `ryo` أو `multiple_choice` أو `closest` فقط، فيُرفض كل مرشّح منها آليًا مئة بالمئة قبل أن يراه أحد. وبقية العوائل المركّبة تُخرج اختيارًا من متعدد وتخدم الميكانيكا بلا مشكلة؛ هذي وحدها لا. موقوفة لهذي الميكانيكا حتى يُخرج المركّب لها أربعة خيارات — لا لعيب في العائلة.",
      "name": "خمّن النادي من جنسيات لاعبيه",
      "description": "تشكيلة نادٍ على الملعب، كل لاعب ممثَّل بعلم بلده بدل اسمه، واللاعب يحدد النادي. للأندية وحدها: تشكيلة منتخب تظهر أحد عشر علمًا متطابقًا، فالسؤال بلا جواب يُستدل عليه.",
      "playerSolve": "ابدأ من العلم النادر في التشكيلة؛ واحد منها يضيّق الاحتمالات بسرعة.",
      "modality": "composed-visual",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "EXCELLENT",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice",
        "match"
      ],
      "variants": [
        {
          "key": "by-nationalities",
          "name": "الجنسيات",
          "brief": "أحد عشر علمًا على الملعب بمراكزها، واللاعب يقرأ الأعلام ويخمّن النادي"
        }
      ],
      "capacity": 200,
      "status": "paused",
      "pausedReason": "المؤلِّف جاهز و`composeLineupFlags` يرسم الأعلام الدائرية فعلًا، والعقد في `club-lineups.ts`. الناقص بيانات هذا السكوب: تشكيلة نادٍ في **مباراة محدَّدة** بجنسيات لاعبيها بترتيب المراكز — لا تشكيلة موسم، فالموسم بلا مصدر واحد. والعائلة هي التشكيلة نفسها والجنسية مكان الاسم، فلا يُشترط تنوّعها: تسعة من جنسية واثنان من أخرى بطاقة صالحة، والمرفوض وحده أحد عشر من جنسية واحدة. تُستأنف حين تصل البيانات."
    },
    {
      "familyKey": "season-champion",
      "name": "بطل الموسم",
      "description": "موسم محدد من الدوري، واللاعب يحدد من رفع اللقب فيه.",
      "playerSolve": "اربط الموسم بحقبته: لكل عقد ناد كان يسيطر عليه.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "variants": [
        {
          "key": "nineties",
          "name": "التسعينات",
          "brief": "مواسم التسعينات"
        },
        {
          "key": "two-thousands",
          "name": "الألفينات",
          "brief": "مواسم العقد الأول"
        },
        {
          "key": "recent",
          "name": "مواسم حديثة",
          "brief": "مواسم العقد الأخير"
        },
        {
          "key": "surprise",
          "name": "لقب مفاجئ",
          "brief": "موسم فاز فيه غير المرشح"
        }
      ],
      "capacity": 35
    },
    {
      "familyKey": "season-top-scorer",
      "name": "هداف الموسم",
      "description": "موسم محدد من الدوري، واللاعب يحدد هدافه.",
      "playerSolve": "الهداف ليس دائمًا من نادي البطل؛ كثير منهم من أندية الوسط.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "variants": [
        {
          "key": "nineties",
          "name": "التسعينات",
          "brief": "هدافو التسعينات"
        },
        {
          "key": "two-thousands",
          "name": "الألفينات",
          "brief": "هدافو العقد الأول"
        },
        {
          "key": "recent",
          "name": "مواسم حديثة",
          "brief": "هدافو العقد الأخير"
        },
        {
          "key": "repeat",
          "name": "تكرر لقبه",
          "brief": "هداف فاز باللقب أكثر من مرة"
        }
      ],
      "capacity": 29
    },
    {
      "familyKey": "top-scorer-club",
      "name": "نادي الهداف",
      "description": "هداف موسم محدد، واللاعب يحدد النادي الذي كان يلعب له حينها.",
      "playerSolve": "كثير من الهدافين بدّلوا أنديتهم؛ السؤال عن الموسم لا عن المسيرة.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "variants": [
        {
          "key": "same-club",
          "name": "بقي في ناديه",
          "brief": "هداف عُرف بنادٍ واحد"
        },
        {
          "key": "moved",
          "name": "بعد انتقاله",
          "brief": "هداف سجّل لناد انتقل له حديثًا"
        },
        {
          "key": "mid-table",
          "name": "من نادٍ متوسط",
          "brief": "هداف من خارج أندية القمة"
        },
        {
          "key": "champion",
          "name": "من نادي البطل",
          "brief": "هداف كان في نادي اللقب"
        }
      ],
      "capacity": 32
    },
    {
      "familyKey": "top5-season-points",
      "name": "أكثر 5 نقاطًا في موسم",
      "description": "قائمة أكثر خمسة أندية جمعًا للنقاط في موسم واحد.",
      "playerSolve": "ابدأ بالبطل ووصيفه، ثم نازع على المركزين الأخيرين.",
      "modality": "text",
      "scalability": "MEDIUM",
      "mechanicFit": {
        "top-5": "EXCELLENT",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "ranking"
      ],
      "variants": [
        {
          "key": "one-season",
          "name": "موسم واحد",
          "brief": "جدول موسم مكتمل"
        }
      ]
    },
    {
      "familyKey": "top5-season-wins",
      "name": "أكثر 5 انتصارًا في موسم",
      "description": "قائمة أكثر خمسة أندية تحقيقًا للانتصارات في موسم واحد.",
      "playerSolve": "قريب من ترتيب النقاط لكن التعادلات تخلخله.",
      "modality": "text",
      "scalability": "MEDIUM",
      "mechanicFit": {
        "top-5": "EXCELLENT",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "ranking"
      ],
      "variants": [
        {
          "key": "one-season",
          "name": "موسم واحد",
          "brief": "جدول موسم مكتمل"
        }
      ]
    },
    {
      "familyKey": "top5-season-goals-for",
      "name": "أكثر 5 تسجيلًا في موسم",
      "description": "قائمة أكثر خمسة أندية تسجيلًا للأهداف في موسم واحد.",
      "playerSolve": "الهجوم لا يتبع الترتيب دائمًا؛ فكّر في الأندية الهجومية.",
      "modality": "text",
      "scalability": "MEDIUM",
      "mechanicFit": {
        "top-5": "EXCELLENT",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "ranking"
      ],
      "variants": [
        {
          "key": "one-season",
          "name": "موسم واحد",
          "brief": "جدول موسم مكتمل"
        }
      ]
    },
    {
      "familyKey": "top5-season-goals-against",
      "name": "أقل 5 استقبالًا في موسم",
      "description": "قائمة أقل خمسة أندية استقبالًا للأهداف في موسم واحد.",
      "playerSolve": "ادفاعًا لا هجومًا: نادٍ متوسط الترتيب قد يسبق بطلًا.",
      "modality": "text",
      "scalability": "MEDIUM",
      "mechanicFit": {
        "top-5": "EXCELLENT",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "ranking"
      ],
      "variants": [
        {
          "key": "one-season",
          "name": "موسم واحد",
          "brief": "جدول موسم مكتمل"
        }
      ]
    },
    {
      "familyKey": "top5-season-goal-difference",
      "name": "أفضل 5 فارق أهداف في موسم",
      "description": "قائمة أفضل خمسة أندية من حيث فارق الأهداف في موسم واحد. تشبه «أكثر 5 نقاط»: لا تستخدمها لموسم له قائمة نقاط، وبس لموسم فيه فارق أهداف مشهور.",
      "playerSolve": "يجمع الهجوم والدفاع، فيقارب القمة ويفترق عند الذيل.",
      "modality": "text",
      "scalability": "MEDIUM",
      "mechanicFit": {
        "top-5": "EXCELLENT",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "ranking"
      ],
      "variants": [
        {
          "key": "one-season",
          "name": "موسم واحد",
          "brief": "جدول موسم مكتمل"
        }
      ]
    },
    {
      "familyKey": "kit-season",
      "name": "قميص أي موسم",
      "description": "صورة قميص نادٍ، واللاعب يحدد الموسم الذي لُبس فيه. بس القمصان المشهورة اللي ارتبطت ببطولة أو لاعب، والخيارات مواسم بعيدة عن بعض.",
      "playerSolve": "التصميم والراعي وقصّة الياقة تتغيّر كل موسم؛ الشعار لا يفيدك هنا.",
      "modality": "image",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "EXCELLENT",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "multiple_choice",
        "closest"
      ],
      "variants": [
        {
          "key": "home",
          "name": "الأساسي",
          "brief": "القميص الأساسي"
        },
        {
          "key": "away",
          "name": "الاحتياطي",
          "brief": "القميص الاحتياطي"
        },
        {
          "key": "classic",
          "name": "قديم",
          "brief": "قميص من حقبة سابقة"
        }
      ],
      "note": "سؤال الموسم لا الهوية: الشعار على الصدر لم يعد تسريبًا لأنه لا يجيب عن السنة. ولا حدّ أدنى للفارق بين الخيارات — قرار معاذ 2026-11-30: المراجع يحكم على كل بطاقة بعينه، فالمواسم المتجاورة قد تتشابه وقد لا تتشابه، ولا قاعدة تعرف الفرق أفضل من عينه. وقميص يحمل سنة مطبوعة عليه (قميص يوبيل مثلًا) يلتقطه فحص التسريب القائم نفسه."
    },
    {
      "familyKey": "order-position",
      "name": "موضعه في التسلسل",
      "description": "موضع شي من الدوري الإيطالي على خط زمني بين مرساتين معروفتين، بدون أي أرقام أو سنوات في السؤال. الحدث: بطولة أو انتقال أو مباراة مشهورة، وين تقع بين حدثين معروفين. ممنوع القوائم الصغيرة (أقل من 8 عناصر بين المرساتين) وممنوع صياغة «قبل/بعد مباشرة» (D-134).",
      "playerSolve": "ثبّت المرساتين على طرفي الخط ثم قدّر وين يقع المطلوب بينهما.",
      "modality": "position-estimation",
      "evidenceType": "none",
      "closestSliderMode": "between-anchors",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "status": "paused",
      "pausedReason": "Owner review 2026-12-26: جملتها طويلة ولازم تنقرا مرتين.",
      "variants": [
        {
          "key": "event",
          "name": "بين حدثين",
          "brief": "موضع حدث مشهور بين حدثين متباعدين معروفين",
          "closestSliderMode": "between-anchors"
        },
        {
          "key": "player-career",
          "name": "في مسيرة لاعب",
          "brief": "موضع لحظة في مسيرة لاعب معروف بين بدايتها ونهايتها",
          "closestSliderMode": "between-anchors"
        }
      ],
      "capacity": 100
    },
    {
      "familyKey": "character-colour-recall",
      "name": "تذكّر اللون",
      "description": "تُعرض لقطة أصلية من الدوري الإيطالي فيها الشخصية أو العنصر المطلوب بالألوان 3 ثوانٍ ثم تتحول أبيض وأسود، ويختار اللاعبون درجة لون قطعة واضحة ومشبّعة على دائرة الألوان 0..360°. القطعة لون قميص نادٍ إيطالي الأساسي أو لون مميز في شعاره. ممنوع الأسود والأبيض والرمادي والبني الباهت، وممنوع ذكر اسم اللون في السؤال. الصورة يجيبها المحرك، لا رسمة ولا جسم عام (بالون أو هدية أو مظلة)، والسؤال يسمّي القطعة في الصورة مثل «تذكّر لون بدلة هذا البطل». المحرك يقيس درجة اللون من الصورة المجلوبة (D-134، مثل الأنمي). بس قميص لونه واحد وواضح في الصورة، مثل أحمر ليفربول. ممنوع القمصان المخططة والشعارات اللي فيها أكثر من لون.",
      "playerSolve": "ثبّت لون القطعة المطلوبة في الصورة خلال 3 ثوانٍ ثم اختر أقرب درجة لها على دائرة الألوان.",
      "modality": "image",
      "evidenceType": "image",
      "closestSliderMode": "colour-hue",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "DO_NOT_FORCE",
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
          "key": "home-kit",
          "name": "لون القميص",
          "brief": "اللون الأساسي لقميص نادٍ إيطالي (ممنوع الأبيض والأسود)",
          "closestSliderMode": "colour-hue"
        },
        {
          "key": "crest",
          "name": "لون الشعار",
          "brief": "لون مميز في شعار نادٍ إيطالي",
          "closestSliderMode": "colour-hue"
        }
      ],
      "capacity": 80
    },
    {
      "familyKey": "voice-mimic",
      "name": "تقليد الصوت",
      "description": "مقطع صوتي قصير (3–8 ثوانٍ) من مباريات كرة القدم، ويقلّده اللاعبون بالتسجيل ويحكم الذكاء الاصطناعي الأقرب للنبرة والأداء (0–100%). تعليق مشهور أو صرخة جمهور أيقونية (مثل صرخة هدف معلّق معروف). (D-129، D-134).",
      "playerSolve": "اسمع نبرة المقطع الأصلي وإيقاعه وقلّده بأقرب إحساس. الصوت أصلي من اللعبة: المحرك يدوّر عليه في ويكي اللعبة ويعرضه على المراجع. المقطع يرفعه المراجع من شاشة المراجعة.",
      "modality": "audio",
      "evidenceType": "audio",
      "closestSliderMode": "voice-mimic",
      "scalability": "HIGH",
      "mechanicFit": {
        "top-5": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "status": "paused",
      "variants": [
        {
          "key": "commentary",
          "name": "تعليق مشهور",
          "brief": "لحظة تعليق أيقونية بنبرة مميزة، نوع speech",
          "closestSliderMode": "voice-mimic"
        }
      ],
      "capacity": 40,
      "pausedReason": "ما فيه ويكي صوت لكرة القدم يدوّر فيه المحرك، والمقطع يحتاج رفعًا يدويًا. تنتظر مصدر صوت (D-134)."
    }
  ]
}
```