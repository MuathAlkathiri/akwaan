# Scope Knowledge Profile: football-legends

## Identity / Boundaries
Defines exactly what belongs in football-legends and what crosses into other scopes.

## Experience-Native Knowledge
What fans of football-legends know from playing/watching, not from reading wikis.

## Strong Content Territories
Strong: Signature moves, historic rivalries, legendary World Cup goals.

## Weak / Boring Territories
Weak: Friendly match caps, mid-career transfer rumors.

## Evidence Opportunities
Where to find the best IMAGE / AUDIO / TEXT for football-legends.

## Terminology / Aliases
Canonical names and acceptable variants for football-legends.

## Ambiguity Traps
Common pitfalls (e.g., remakes, reboots, localized names) specific to football-legends.

## Scope-Specific Taste
Questions must feel like a satisfying football-legends moment.

### Legacy Taxonomy Data:
# Football Legends Knowledge Base (قاعدة معرفة أساطير كرة القدم)

## Scope Summary
A global celebration of the greatest figures in football history across eras, emphasizing universally recognized legends, career milestones, and iconic historical feats.

## Key Territories & Recognizable Entities
- **The Pantheon of Legends:** Pelé (O Rei / 3 World Cups), Diego Maradona (Hand of God / 1986 hero), Johan Cruyff (Total Football / Ajax / Barcelona), Zinedine Zidane (1998 World Cup / 2002 volley), Ronaldo Nazário (El Fenomeno / 2002 World Cup), Ronaldinho (Joga Bonito / Ballon d'Or 2005), Franz Beckenbauer (Der Kaiser / captain & manager World Cup winner), Lev Yashin (The Black Spider / only GK Ballon d'Or), Ferenc Puskás (Mighty Magyars / Real Madrid / Puskás Award), Eusébio (Black Panther / Benfica / 1966), Michel Platini (3 consecutive Ballons d'Or 1983-85), Marco van Basten, George Best, Bobby Charlton, Garrincha, Zico, Romário, Roberto Baggio, Thierry Henry.
- **Legendary Managers:** Sir Alex Ferguson (Manchester United 26-year dynasty / 13 Premier Leagues), Rinus Michels (Father of Total Football), Johan Cruyff (Dream Team), Arrigo Sacchi (Milan pressing revolution), Bill Shankly & Bob Paisley (Liverpool dynasty), Brian Clough (Nottingham Forest back-to-back European Cups), Helenio Herrera (Catenaccio mastermind), Pep Guardiola, Carlo Ancelotti, José Mourinho.
- **Historic Accolades & Milestones:** Ballon d'Or records, Golden Foot, FIFA World Cup Golden Balls, 1000+ career goals milestones (Pelé, Romário, Bican), iconic shirt numbers (#10, #7, #9, #14).

## Ambiguity Traps & Exclusions
- Ensure questions test recognizable legend milestones rather than minute statistics.
- Avoid obscure journeymen; maintain an undeniable "Legend" threshold.

---

## Mechanic Compatibility Matrix

| # | Family Slug | Arabic Name | أفضل 5 | RYO | Bomb | Closest | Primary Media | Typical Phone Interaction |
|---|---|---|:---:|:---:|:---:|:---:|---|---|
| 1 | `career-path` | مسار اللاعب | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Multiple Choice (4 players) |
| 2 | `player-nickname` | كنية اللاعب | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Multiple Choice (4 players) |
| 3 | `position-recall` | المركز | DO_NOT_FORCE | **GOOD** | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Multiple Choice (4 positions) |
| 4 | `national-team` | المنتخب | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Multiple Choice (4 teams) |
| 5 | `ballon-dor` | الكرة الذهبية | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Multiple Choice (4 players) |
| 6 | `iconic-moment` | مين في اللحظة المشهورة؟ | DO_NOT_FORCE | **EXCELLENT** | **EXCELLENT** | DO_NOT_FORCE | Image | Multiple Choice (4 options) · Bomb: Match (typed or spoken) |
| 7 | `name-fragment` | جزء من الاسم | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Multiple Choice (4 names) |
| 8 | `odd-player-out` | اللاعب الشاذ | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Multiple Choice (4 players) |
| 9 | `before-after` | أيهما قبل | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Multiple Choice (4 options) |
| 10 | `manager-after` | من اللعب للتدريب | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Multiple Choice (4 options) |
| 11 | `shirt-number` | الرقم | DO_NOT_FORCE | **GOOD** | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Multiple Choice (4 numbers) |
| 12 | `title-count-choice` | كم لقبًا | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | **EXCELLENT** | Text Layout | Multiple Choice (4 numbers) |
| 13 | `season-goals-choice` | كم هدف في موسم | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | **EXCELLENT** | Text Layout | Multiple Choice (4 numbers) |
| 14 | `event-year` | سنة الحدث | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Text only | 1D Numeric Slider |
| 15 | `age-at-moment` | العمر في اللحظة | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Text only | 1D Numeric Slider |
| 16 | `career-total` | إجمالي المسيرة | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Text only | 1D Numeric Slider |
| 17 | `years-between` | الفارق بين حدثين | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Text only | 1D Numeric Slider |
| 18 | `caps-count` | المباريات الدولية | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Text only | 1D Numeric Slider |
| 19 | `goal-minute` | دقيقة الهدف | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Text only | 1D Numeric Slider |
| 20 | `top5-scorers` | أفضل 5 هدافين | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Ranked list (5) |
| 21 | `top5-ballon-dor` | أكثر 5 بالكرة الذهبية | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Ranked list (5) |
| 22 | `top5-appearances` | أكثر 5 مشاركة | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Ranked list (5) |
| 23 | `top5-transfer-fees` | أغلى 5 صفقات | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Ranked list (5) |
| 24 | `top5-trophies` | أكثر 5 تتويجًا | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Ranked list (5) |
| 25 | `player-photo` | مين هذا اللاعب؟ | DO_NOT_FORCE | **EXCELLENT** | **EXCELLENT** | DO_NOT_FORCE | Image | Multiple Choice (4 names) · Bomb: Match (typed or spoken) |
| 26 | `coach-photo` | مين هذا المدرب؟ | DO_NOT_FORCE | **EXCELLENT** | **EXCELLENT** | DO_NOT_FORCE | Image | Multiple Choice (4 names) · Bomb: Match (typed or spoken) |
| 27 | `trophy-photo` | أي بطولة هذا كأسها؟ | DO_NOT_FORCE | **EXCELLENT** | **EXCELLENT** | DO_NOT_FORCE | Image | Multiple Choice (4 titles) · Bomb: Match (typed or spoken) |
| 28 | `ballon-dor-club` | نادي صاحب الكرة الذهبية | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Multiple Choice (4 options) |
| 29 | `order-position` | موضعه في التسلسل | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Text only | 1D Slider (Between Anchors) |
| 30 | `character-colour-recall` | تذكّر اللون | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Image | 1D Colour Slider |
| 31 | `voice-mimic` | تقليد الصوت | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Audio | Voice Recording (AI Similarity 0–100%) |

---

## Machine-Readable Family Catalog

الكتلة أدناه هي الصورة المهيكلة لعوائل هذا السكوب. أعمدتها الأربعة هي لوح العالم كما يحدده §3.1 من الرودماب: توقيع كرة القدم «أفضل 5» مع النواة المشتركة — اقرأ خصمك ومين أقرب والقنبلة. كل عائلة قنبلة هنا صورة واحدة وجواب واحد قصير، كما يفرض عقد القنبلة، لا سلسلة تسميات.

```akwaan-families
{
  "version": 1,
  "scope": "football.football-legends",
  "families": [
    {
      "familyKey": "career-path",
      "name": "مسار اللاعب",
      "description": "سلسلة أندية مرّ عليها لاعب بالترتيب.",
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
          "key": "two-countries",
          "name": "دولتان",
          "brief": "مسار بين دوريين"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "player-nickname",
      "name": "كنية اللاعب",
      "description": "لقب ارتبط بلاعب بين الجماهير.",
      "playerSolve": "الكنية تصف صفة فيه: سرعة، قامة، بلد.",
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
          "key": "speed",
          "name": "السرعة",
          "brief": "كنى ارتبطت بالسرعة"
        },
        {
          "key": "country",
          "name": "البلد",
          "brief": "كنى من الجنسية"
        },
        {
          "key": "style",
          "name": "الأسلوب",
          "brief": "كنى من طريقة اللعب"
        },
        {
          "key": "era",
          "name": "الحقبة",
          "brief": "كنى حقبة معينة"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "position-recall",
      "name": "المركز",
      "description": "مركز لعب فيه لاعب معروف.",
      "playerSolve": "فكّر في موقعه على الملعب لا في أهدافه.",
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
          "key": "defender",
          "name": "مدافع",
          "brief": "لاعبو الخط الخلفي"
        },
        {
          "key": "midfield",
          "name": "وسط",
          "brief": "صنّاع اللعب"
        },
        {
          "key": "winger",
          "name": "جناح",
          "brief": "لاعبو الأطراف"
        },
        {
          "key": "keeper",
          "name": "حارس",
          "brief": "حراس المرمى"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "national-team",
      "name": "المنتخب",
      "description": "منتخب لعب له لاعب معروف.",
      "playerSolve": "ابدأ من الاسم وجنسيته الظاهرة ثم تحقق.",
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
          "key": "europe",
          "name": "أوروبا",
          "brief": "لاعبو منتخبات أوروبية"
        },
        {
          "key": "south-america",
          "name": "أمريكا الجنوبية",
          "brief": "لاعبو الجنوب"
        },
        {
          "key": "africa",
          "name": "أفريقيا",
          "brief": "لاعبو أفريقيا"
        },
        {
          "key": "arab",
          "name": "عربي",
          "brief": "لاعبو منتخبات عربية"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "ballon-dor",
      "name": "الكرة الذهبية",
      "description": "جائزة فردية ومن نالها.",
      "playerSolve": "الفائزون قليلون؛ ثبّت الحقبة أولًا.",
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
          "key": "winner",
          "name": "الفائز",
          "brief": "من نال الجائزة"
        },
        {
          "key": "year",
          "name": "السنة",
          "brief": "سنة التتويج"
        },
        {
          "key": "runner-up",
          "name": "الوصيف",
          "brief": "من حلّ ثانيًا"
        },
        {
          "key": "first-from",
          "name": "أول من بلده",
          "brief": "أول فائز من دولته"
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
      "familyKey": "name-fragment",
      "name": "جزء من الاسم",
      "description": "جزء من اسم لاعب، واللاعب يكمّله.",
      "playerSolve": "الاسم الشهير بين الجماهير هو المطلوب غالبًا.",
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
          "brief": "اللقب معطى"
        },
        {
          "key": "surname",
          "name": "اللقب",
          "brief": "الاسم معطى"
        },
        {
          "key": "full-name",
          "name": "الاسم الكامل",
          "brief": "الاسم الرسمي"
        },
        {
          "key": "initials",
          "name": "الحروف الأولى",
          "brief": "حروف الاسم"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "odd-player-out",
      "name": "اللاعب الشاذ",
      "description": "أربعة لاعبين تجمعهم صفة إلا واحدًا.",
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
          "key": "no-world-cup",
          "name": "بلا مونديال",
          "brief": "من لم يتوّج بكأس العالم"
        },
        {
          "key": "position",
          "name": "مركز مختلف",
          "brief": "لاعب من مركز آخر"
        },
        {
          "key": "country",
          "name": "دولة مختلفة",
          "brief": "لاعب من دولة أخرى"
        },
        {
          "key": "era",
          "name": "حقبة مختلفة",
          "brief": "لاعب من حقبة أخرى"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "before-after",
      "name": "أيهما قبل",
      "description": "حدثان في مسيرتي لاعبين، واللاعب يرتّبهما.",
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
          "key": "two-debuts",
          "name": "أول ظهور",
          "brief": "أي لاعب ظهر أولًا"
        },
        {
          "key": "two-retirements",
          "name": "اعتزالان",
          "brief": "أي اعتزال سبق"
        },
        {
          "key": "two-transfers",
          "name": "انتقالان",
          "brief": "أي انتقال سبق"
        },
        {
          "key": "two-awards",
          "name": "جائزتان",
          "brief": "أي تتويج فردي سبق"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "manager-after",
      "name": "من اللعب للتدريب",
      "description": "لاعب صار مدربًا، واللاعب يربطه بناديه.",
      "playerSolve": "لاعب كبير لا يعني مدربًا كبيرًا؛ تذكّر الوجوه.",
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
          "brief": "النادي الذي درّبه"
        },
        {
          "key": "national",
          "name": "منتخب",
          "brief": "منتخب درّبه"
        },
        {
          "key": "same-club",
          "name": "نفس ناديه",
          "brief": "درّب ناديه السابق"
        },
        {
          "key": "never",
          "name": "لم يدرّب",
          "brief": "من لم يتجه للتدريب"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "shirt-number",
      "name": "الرقم",
      "description": "رقم قميص ارتبط بلاعب.",
      "playerSolve": "الرقم الذي صار يُذكر باسمه هو المقصود.",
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
          "key": "career-number",
          "name": "رقم المسيرة",
          "brief": "الرقم الذي لازمه"
        },
        {
          "key": "retired",
          "name": "رقم معلّق",
          "brief": "رقم اعتزل معه"
        },
        {
          "key": "changed",
          "name": "رقم تغيّر",
          "brief": "رقم اختلف بين ناديين"
        },
        {
          "key": "national",
          "name": "رقم المنتخب",
          "brief": "رقمه مع منتخبه"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "title-count-choice",
      "name": "كم لقبًا",
      "description": "عدد ألقاب لاعب، بأربعة خيارات.",
      "playerSolve": "قرّب العدد من لاعب تعرف رصيده ثم عدّل.",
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
          "key": "individual",
          "name": "فردية",
          "brief": "الجوائز الفردية"
        },
        {
          "key": "league",
          "name": "الدوري",
          "brief": "ألقاب الدوري"
        },
        {
          "key": "europe",
          "name": "أوروبا",
          "brief": "الألقاب القارية"
        },
        {
          "key": "all",
          "name": "المجموع",
          "brief": "كل الألقاب"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "season-goals-choice",
      "status": "paused",
      "pausedReason": "تحتاج مواسم مسجّلة بعدد أهداف الهداف، وهذا السكوب ما عنده سجل مواسم. موقوفة حتى تصل بياناته — لا لعيب في الميكانيكا.",
      "name": "كم هدف في موسم",
      "description": "حصيلة لاعب في موسم محدد، بأربعة خيارات.",
      "playerSolve": "اربطها بموسم تتذكره: هل كان موسمه الكبير؟",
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
          "key": "best-season",
          "name": "أفضل موسم",
          "brief": "موسمه الأعلى تسجيلًا"
        },
        {
          "key": "record",
          "name": "رقم قياسي",
          "brief": "موسم قياسي"
        },
        {
          "key": "debut",
          "name": "موسم أول",
          "brief": "أول موسم"
        },
        {
          "key": "last",
          "name": "موسم أخير",
          "brief": "آخر موسم"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "event-year",
      "name": "سنة الحدث",
      "description": "سنة وقوع حدث في مسيرة لاعب.",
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
          "key": "debut",
          "name": "أول ظهور",
          "brief": "سنة أول مباراة"
        },
        {
          "key": "retirement",
          "name": "الاعتزال",
          "brief": "سنة الاعتزال"
        },
        {
          "key": "big-transfer",
          "name": "صفقة كبيرة",
          "brief": "سنة انتقال كبير"
        },
        {
          "key": "award",
          "name": "جائزة",
          "brief": "سنة تتويج فردي"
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
          "key": "last-goal",
          "name": "آخر هدف",
          "brief": "العمر عند آخر هدف"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "career-total",
      "name": "إجمالي المسيرة",
      "description": "حصيلة لاعب عبر مسيرته كاملة.",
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
          "brief": "عدد المباريات"
        },
        {
          "key": "assists",
          "name": "الصناعات",
          "brief": "صناعات المسيرة"
        },
        {
          "key": "trophies",
          "name": "الألقاب",
          "brief": "مجموع الألقاب"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "years-between",
      "name": "الفارق بين حدثين",
      "description": "عدد السنوات بين حدثين في مسيرة لاعب.",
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
          "key": "career-length",
          "name": "طول المسيرة",
          "brief": "من أول مباراة لآخرها"
        },
        {
          "key": "between-titles",
          "name": "بين لقبين",
          "brief": "سنوات بين تتويجين"
        },
        {
          "key": "at-one-club",
          "name": "في نادٍ واحد",
          "brief": "سنوات البقاء في نادٍ"
        },
        {
          "key": "comeback",
          "name": "بين غياب وعودة",
          "brief": "سنوات الابتعاد"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "caps-count",
      "name": "المباريات الدولية",
      "description": "عدد مباريات لاعب مع منتخبه.",
      "playerSolve": "اضرب متوسط المباريات في السنة في سنوات اللعب الدولي.",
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
          "key": "caps",
          "name": "المباريات",
          "brief": "عدد المباريات الدولية"
        },
        {
          "key": "goals",
          "name": "الأهداف الدولية",
          "brief": "أهدافه مع المنتخب"
        },
        {
          "key": "tournaments",
          "name": "البطولات",
          "brief": "عدد البطولات الكبرى"
        },
        {
          "key": "captain",
          "name": "بالشارة",
          "brief": "مباريات حملها الشارة"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "goal-minute",
      "name": "دقيقة الهدف",
      "description": "دقيقة هدف مشهور للاعب.",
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
          "key": "famous-goal",
          "name": "هدف مشهور",
          "brief": "دقيقة هدف يعرفه الجميع"
        },
        {
          "key": "last-minute",
          "name": "هدف قاتل",
          "brief": "هدف في الدقائق الأخيرة"
        },
        {
          "key": "final",
          "name": "في نهائي",
          "brief": "هدف في مباراة نهائية"
        },
        {
          "key": "debut-goal",
          "name": "أول هدف",
          "brief": "دقيقة أول هدف"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "top5-scorers",
      "name": "أفضل 5 هدافين",
      "description": "قائمة أكثر خمسة لاعبين تسجيلًا.",
      "playerSolve": "ابدأ بالمعاصرين ثم ارجع للتاريخ.",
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
          "brief": "هدافو اللعبة"
        },
        {
          "key": "national",
          "name": "مع المنتخبات",
          "brief": "أكثر الهدافين الدوليين"
        },
        {
          "key": "one-club",
          "name": "في نادٍ واحد",
          "brief": "هدافو نادٍ"
        },
        {
          "key": "era",
          "name": "حقبة",
          "brief": "هدافو حقبة"
        }
      ],
      "capacity": 200,
      "status": "paused",
      "pausedReason": "توب ٥ يحتاج خمسة مرتَّبة بحدٍّ حاسم بين الخامس والسادس، ومصدرًا وتاريخ قراءة (التعادل داخل الخمسة مسموح بقرار المالك 2026-11-30). المحرك يركّبها من جدول كميات مقيسة يملكه (`ranked-tables.ts`) ولا يدع النموذج يخترع ترتيبًا ولا مصدرًا. وهذا السكوب ما عنده الجدول بعد: يحتاج جدول هدافي هذا السكوب التاريخيين بأرقام مرتبة وحدٍّ حاسم بين الخامس والسادس. موقوفة بقرار المالك 2026-11-30 حتى تصل بياناته — لا لعيب في الميكانيكا."
    },
    {
      "familyKey": "top5-ballon-dor",
      "name": "أكثر 5 بالكرة الذهبية",
      "description": "قائمة أكثر خمسة لاعبين نيلًا للجائزة.",
      "playerSolve": "الفائزون أكثر من مرة قليلون جدًا.",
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
          "key": "wins",
          "name": "عدد المرات",
          "brief": "بعدد التتويجات"
        },
        {
          "key": "country",
          "name": "بالدولة",
          "brief": "الأكثر من دولة"
        },
        {
          "key": "position",
          "name": "بالمركز",
          "brief": "الأكثر من مركز"
        },
        {
          "key": "era",
          "name": "بالحقبة",
          "brief": "الأكثر في حقبة"
        }
      ],
      "capacity": 200,
      "status": "paused",
      "pausedReason": "توب ٥ يحتاج خمسة مرتَّبة بحدٍّ حاسم بين الخامس والسادس، ومصدرًا وتاريخ قراءة (التعادل داخل الخمسة مسموح بقرار المالك 2026-11-30). المحرك يركّبها من جدول كميات مقيسة يملكه (`ranked-tables.ts`) ولا يدع النموذج يخترع ترتيبًا ولا مصدرًا. وهذا السكوب ما عنده الجدول بعد: يحتاج جدول الجوائز. والتعادل عند المركز الثالث لم يعد مانعًا؛ المانع أن يتعادل الخامس مع السادس. موقوفة بقرار المالك 2026-11-30 حتى تصل بياناته — لا لعيب في الميكانيكا."
    },
    {
      "familyKey": "top5-appearances",
      "name": "أكثر 5 مشاركة",
      "description": "قائمة أكثر خمسة لاعبين خوضًا للمباريات.",
      "playerSolve": "طول المسيرة أهم من المستوى هنا.",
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
          "key": "career",
          "name": "المسيرة",
          "brief": "أكثر المباريات"
        },
        {
          "key": "national",
          "name": "مع المنتخب",
          "brief": "أكثر المباريات الدولية"
        },
        {
          "key": "one-club",
          "name": "في نادٍ واحد",
          "brief": "الأكثر مع نادٍ"
        },
        {
          "key": "keepers",
          "name": "الحراس",
          "brief": "أكثر الحراس مشاركة"
        }
      ],
      "capacity": 200,
      "status": "paused",
      "pausedReason": "توب ٥ يحتاج خمسة مرتَّبة بحدٍّ حاسم بين الخامس والسادس، ومصدرًا وتاريخ قراءة (التعادل داخل الخمسة مسموح بقرار المالك 2026-11-30). المحرك يركّبها من جدول كميات مقيسة يملكه (`ranked-tables.ts`) ولا يدع النموذج يخترع ترتيبًا ولا مصدرًا. وهذا السكوب ما عنده الجدول بعد: يحتاج جدول أكثر اللاعبين مباريات في هذا السكوب. موقوفة بقرار المالك 2026-11-30 حتى تصل بياناته — لا لعيب في الميكانيكا."
    },
    {
      "familyKey": "top5-transfer-fees",
      "name": "أغلى 5 صفقات",
      "description": "قائمة أغلى خمس صفقات ارتبطت بلاعبين كبار.",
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
          "key": "position",
          "name": "بالمركز",
          "brief": "أغلى صفقات مركز"
        },
        {
          "key": "era",
          "name": "بالحقبة",
          "brief": "أغلى صفقات حقبة"
        },
        {
          "key": "young",
          "name": "الصغار",
          "brief": "أغلى صفقات اللاعبين الصغار"
        }
      ],
      "capacity": 200,
      "status": "paused",
      "pausedReason": "توب ٥ يحتاج خمسة مرتَّبة بحدٍّ حاسم بين الخامس والسادس، ومصدرًا وتاريخ قراءة (التعادل داخل الخمسة مسموح بقرار المالك 2026-11-30). المحرك يركّبها من جدول كميات مقيسة يملكه (`ranked-tables.ts`) ولا يدع النموذج يخترع ترتيبًا ولا مصدرًا. وهذا السكوب ما عنده الجدول بعد: يحتاج جدول أغلى صفقات هذا السكوب. موقوفة بقرار المالك 2026-11-30 حتى تصل بياناته — لا لعيب في الميكانيكا."
    },
    {
      "familyKey": "top5-trophies",
      "name": "أكثر 5 تتويجًا",
      "description": "قائمة أكثر خمسة لاعبين حصدًا للألقاب.",
      "playerSolve": "من لعب لأندية كبيرة طويلًا يتصدر.",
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
          "key": "all",
          "name": "كل الألقاب",
          "brief": "مجموع الألقاب"
        },
        {
          "key": "europe",
          "name": "أوروبا",
          "brief": "الألقاب القارية"
        },
        {
          "key": "league",
          "name": "الدوري",
          "brief": "ألقاب الدوري"
        },
        {
          "key": "national",
          "name": "مع المنتخب",
          "brief": "ألقاب المنتخبات"
        }
      ],
      "capacity": 200,
      "status": "paused",
      "pausedReason": "توب ٥ يحتاج خمسة مرتَّبة بحدٍّ حاسم بين الخامس والسادس، ومصدرًا وتاريخ قراءة (التعادل داخل الخمسة مسموح بقرار المالك 2026-11-30). المحرك يركّبها من جدول كميات مقيسة يملكه (`ranked-tables.ts`) ولا يدع النموذج يخترع ترتيبًا ولا مصدرًا. وهذا السكوب ما عنده الجدول بعد: يحتاج جدول ألقاب اللاعبين مجموعةً. موقوفة بقرار المالك 2026-11-30 حتى تصل بياناته — لا لعيب في الميكانيكا."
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
      "familyKey": "trophy-photo",
      "name": "أي بطولة هذا كأسها؟",
      "description": "صورة كأس أو ميدالية، واللاعب يسمّي البطولة.",
      "playerSolve": "شكل الكأس وحده يميّز كل بطولة.",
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
          "key": "league",
          "name": "كأس الدوري",
          "brief": "كأس بطولة محلية"
        },
        {
          "key": "cup",
          "name": "كأس محلية",
          "brief": "كأس مسابقة الكأس"
        },
        {
          "key": "continental",
          "name": "قاري",
          "brief": "كأس بطولة قارية"
        },
        {
          "key": "medal",
          "name": "ميدالية",
          "brief": "ميدالية أو درع"
        }
      ],
      "capacity": 200,
      "status": "paused",
      "pausedReason": "كل كأس يشبه كل كأس في الصورة، فاللاعب يخمّن لا يعرف. قرار معاذ 2026-11-30: تبقى موقوفة لا مُلغاة — تُستأنف مستقبلًا إن احتجنا توسيع العائلات، وحينها تحتاج زاوية تميّز الكأس عن غيره لا صورة مجردة له."
    },
    {
      "familyKey": "ballon-dor-club",
      "name": "نادي صاحب الكرة الذهبية",
      "description": "فائز بالكرة الذهبية في سنة محددة، واللاعب يحدد ناديه حينها.",
      "playerSolve": "كثير منهم بدّلوا أنديتهم؛ السؤال عن سنة الجائزة لا عن المسيرة.",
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
          "brief": "فائزو التسعينات"
        },
        {
          "key": "two-thousands",
          "name": "الألفينات",
          "brief": "فائزو العقد الأول"
        },
        {
          "key": "recent",
          "name": "سنوات حديثة",
          "brief": "فائزو العقد الأخير"
        },
        {
          "key": "after-move",
          "name": "بعد انتقاله",
          "brief": "فائز نالها مع نادٍ انتقل له حديثًا"
        }
      ],
      "capacity": 35
    },
    {
      "familyKey": "order-position",
      "name": "موضعه في التسلسل",
      "description": "موضع شي من أساطير الكرة على خط زمني بين مرساتين معروفتين، بدون أي أرقام أو سنوات في السؤال. الحدث: بطولة أو انتقال أو مباراة مشهورة، وين تقع بين حدثين معروفين. ممنوع القوائم الصغيرة (أقل من 8 عناصر بين المرساتين) وممنوع صياغة «قبل/بعد مباشرة» (D-134).",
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
      "status": "active",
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
      "description": "تُعرض لقطة أصلية من أساطير الكرة فيها الشخصية أو العنصر المطلوب بالألوان 3 ثوانٍ ثم تتحول أبيض وأسود، ويختار اللاعبون درجة لون قطعة واضحة ومشبّعة على دائرة الألوان 0..360°. القطعة لون قميص نادي أو منتخب الأسطورة الأساسي أو لون مميز في شعاره. ممنوع الأسود والأبيض والرمادي والبني الباهت، وممنوع ذكر اسم اللون في السؤال. الصورة يجيبها المحرك، لا رسمة ولا جسم عام (بالون أو هدية أو مظلة)، والسؤال يسمّي القطعة في الصورة مثل «تذكّر لون بدلة هذا البطل». المحرك يقيس درجة اللون من الصورة المجلوبة (D-134، مثل الأنمي).",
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
          "brief": "اللون الأساسي لقميص نادي أو منتخب الأسطورة (ممنوع الأبيض والأسود)",
          "closestSliderMode": "colour-hue"
        },
        {
          "key": "crest",
          "name": "لون الشعار",
          "brief": "لون مميز في شعار نادي أو منتخب الأسطورة",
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