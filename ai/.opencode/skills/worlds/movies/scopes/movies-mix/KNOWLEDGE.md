# Scope Knowledge Profile: movies-mix

## Identity / Boundaries
Defines exactly what belongs in movies-mix and what crosses into other scopes.

## Experience-Native Knowledge
What fans of movies-mix know from playing/watching, not from reading wikis.

## Strong Content Territories
Strong: Iconic quotes, signature props, visual cinematography.

## Weak / Boring Territories
Weak: Box office numbers and exact release years.

## Evidence Opportunities
Where to find the best IMAGE / AUDIO / TEXT for movies-mix.

## Terminology / Aliases
Canonical names and acceptable variants for movies-mix.

## Ambiguity Traps
Common pitfalls (e.g., remakes, reboots, localized names) specific to movies-mix.

## Scope-Specific Taste
Questions must feel like a satisfying movies-mix moment.

### Legacy Taxonomy Data:
# Movies Mix Knowledge

## Identity and Vocabulary

Mixed film pool: each item must be answerable from one flagship fact about the
named film — the film itself is part of the answer space.

## Safe Entity Sets

- Action/adventure: Indiana Jones (Indiana Jones, the whip, the Ark), James
  Bond (Bond, the Aston Martin, M), Terminator (the T-800, "I'll be back").
- Sci-fi: Star Wars (Luke, Vader, the Death Star, lightsabers), The Matrix
  (Neo, the red pill, Zion), Avatar (Pandora, the Na'vi, the Tree of Souls),
  Back to the Future (Marty, Doc, the DeLorean, 88 mph), Inception (the totem,
  dream levels).
- Thriller/horror: Jaws (the shark, Amity), The Silence of the Lambs
  (Hannibal Lecter, Clarice), Alien (the xenomorph, Ripley, the Nostromo).
- Drama/classic: The Godfather (Don Vito Corleone, the horse's head, the
  wedding), Titanic (the ship, the iceberg, Jack and Rose), Forrest Gump.
- Comedy: Home Alone (Kevin, the McCallisters, the traps), Ghostbusters (the
  ghosts, the proton packs, "Who you gonna call?").
- Epic fantasy: The Lord of the Rings (the One Ring, Frodo, Gandalf, Mordor),
  Pirates of the Caribbean (Jack Sparrow, the Black Pearl, Davy Jones).

## Stable Classifications

Character-to-film, prop-to-film, and quote-to-film associations are
deterministic and safe when the film is named or clearly implied.

## Ambiguity and Sources

Cross-franchise confusion, spoilers, and quote attribution are high risk.
Keep franchise diversity broad; do not let one franchise dominate a pool.
Prefer official film material. Record a spoiler endpoint with every unstable
claim.

## Films in this Scope

كل فيلم هنا يُسأل في سكوب **أفلام عالمية** بس، وما ينسأل في أي سكوب ثاني من عالم الأفلام.

```akwaan-films
{
  "scope": "movies.movies-mix",
  "films": [
    "Inception",
    "Interstellar",
    "The Prestige",
    "Oppenheimer",
    "Pulp Fiction",
    "Kill Bill",
    "Django Unchained",
    "Inglourious Basterds",
    "The Wolf of Wall Street",
    "Goodfellas",
    "The Departed",
    "Taxi Driver",
    "Jaws",
    "E.T. the Extra-Terrestrial",
    "Saving Private Ryan",
    "Schindler's List",
    "Jurassic Park",
    "The Matrix",
    "Titanic",
    "The Godfather",
    "Avatar",
    "Gladiator",
    "The Fast and the Furious",
    "John Wick",
    "Mission: Impossible",
    "Fight Club",
    "Forrest Gump",
    "The Shawshank Redemption",
    "Parasite",
    "Dune",
    "Star Wars",
    "Top Gun",
    "Top Gun: Maverick",
    "Home Alone"
  ]
}
```

## Machine-Readable Family Catalog

عوائل سكوب **أفلام عالمية (`movies.movies-mix`)** على لوح عالم الأفلام: القطها (التوقيع) واقرأ خصمك ومين أقرب والقنبلة. اختيارات المالك 2026-12-14: القنبلة خمس عوائل (صورة «وش اسم الفيلم؟» من قرار 2026-12-11، والوجه، والغرض، وبطاقتين نصيتين)، واقرأ خصمك خمس عوائل. البطاقتين النصيتين موقوفتين لين يجي بنكهم المتحقق. مقاطع تقليد الصوت من يوتيوب (`audioSource: game-youtube`): المراجع يختار المقطع وثانية البداية.

```akwaan-families
{
  "version": 1,
  "scope": "movies.movies-mix",
  "audioSource": "game-youtube",
  "families": [
    {
      "familyKey": "five-clue-movie-ladder",
      "name": "خمسة أدلة على الفيلم",
      "description": "فيلم من الأفلام العالمية الكبيرة اللي يعرفها الكل خارج السكوبات الثلاثة الثانية بخمسة أدلة متدرجة (5→1 نقاط): الأول تفصيلة يعرفها المتابع بس، والأخير وصف واضح. كل دليل 8 كلمات أو أقل، ولا كلمة من اسم الفيلم في الأدلة 1–4، وصورة وحدة على الأكثر (الأفضل في الدليل 4). الجواب اسم الفيلم: العنوان العربي اللي يعرفه اللاعبون أول، ثم الإنجليزي، ثم كل كتابة معقولة. بدون حرق: لا موت متأخر ولا كشف هوية ولا نهاية فيلم. المحرك ما يولّد القطها للحين؛ عناصرها تنضاف يدويًا.",
      "playerSolve": "التقط الفيلم من أصعب دليل تقدر عليه قبل خصمك.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "HIGH",
      "mechanicFit": {
        "laqatha": "EXCELLENT",
        "read-your-opponent": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE"
      },
      "answerModes": [
        "laqatha"
      ],
      "status": "active",
      "variants": [
        {
          "key": "movie-ladder",
          "name": "سلّم الأدلة",
          "brief": "خمسة أدلة عن فيلم واحد من الأصعب للأسهل"
        }
      ],
      "capacity": 120
    },
    {
      "familyKey": "iconic-scene-decision",
      "name": "وش صار في المشهد؟",
      "description": "مشهد حقيقي معروف من الأفلام العالمية الكبيرة اللي يعرفها الكل خارج السكوبات الثلاثة الثانية، والسؤال عن اللي صار فيه أو القرار اللي أخذته الشخصية. أربع خيارات، ثلاث منها معقولة لكنها غلط. بدون حرق: لا موت متأخر ولا كشف هوية ولا نهاية فيلم.",
      "playerSolve": "تذكّر المشهد وش صار فيه بالضبط.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "HIGH",
      "mechanicFit": {
        "laqatha": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "closest": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "status": "active",
      "variants": [
        {
          "key": "what-happened",
          "name": "وش صار؟",
          "brief": "حدث مشهور في مشهد معروف"
        },
        {
          "key": "character-choice",
          "name": "وش سوّت الشخصية؟",
          "brief": "قرار أو تصرف شخصية في مشهد مشهور"
        }
      ],
      "capacity": 100
    },
    {
      "familyKey": "prop-power-rule",
      "name": "الأداة والقوة والقاعدة",
      "description": "أداة أو سلاح أو قوة أو قاعدة من قواعد عالم الفيلم في الأفلام العالمية الكبيرة اللي يعرفها الكل خارج السكوبات الثلاثة الثانية (مثل أحجار اللانهاية، أو تعويذة، أو قاعدة من قواعد اللعبة). الجواب ثابت على الشاشة ومو تأويل.",
      "playerSolve": "اربط الأداة أو القوة بصاحبها أو بقاعدتها.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "HIGH",
      "mechanicFit": {
        "laqatha": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "closest": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "status": "active",
      "variants": [
        {
          "key": "whose-item",
          "name": "حق مين؟",
          "brief": "الأداة أو السلاح أو القوة وصاحبها"
        },
        {
          "key": "world-rule",
          "name": "قاعدة العالم",
          "brief": "قاعدة ثابتة من قواعد عالم الفيلم"
        }
      ],
      "capacity": 100
    },
    {
      "familyKey": "actor-or-voice",
      "name": "مين الممثل أو الصوت؟",
      "description": "شخصية أيقونية من الأفلام العالمية الكبيرة اللي يعرفها الكل خارج السكوبات الثلاثة الثانية ومين مثّلها. ثنائيات الممثل والدور المعروفة عند الكل، والخيارات ممثلين من نفس النوع والجيل.",
      "playerSolve": "تذكّر وجه أو صوت الشخصية.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "HIGH",
      "mechanicFit": {
        "laqatha": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "closest": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "status": "active",
      "variants": [
        {
          "key": "who-plays",
          "name": "مين الممثل؟",
          "brief": "الشخصية ومين مثّلها"
        }
      ],
      "capacity": 100
    },
    {
      "familyKey": "secret-identity-alias",
      "name": "الهوية الحقيقية واللقب",
      "description": "لقب أو اسم حركي أو هوية سرية لشخصية من الأفلام العالمية الكبيرة اللي يعرفها الكل خارج السكوبات الثلاثة الثانية واسمها الحقيقي، أو العكس. الهوية معروفة من أول الفيلم، ومو كشف متأخر. بدون حرق: لا موت متأخر ولا كشف هوية ولا نهاية فيلم.",
      "playerSolve": "اربط اللقب بالاسم الحقيقي.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "HIGH",
      "mechanicFit": {
        "laqatha": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "closest": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "status": "active",
      "variants": [
        {
          "key": "alias-to-name",
          "name": "وش اسمه الحقيقي؟",
          "brief": "اللقب في السؤال والاسم الحقيقي في الخيارات"
        },
        {
          "key": "name-to-alias",
          "name": "وش لقبه؟",
          "brief": "الاسم الحقيقي في السؤال واللقب في الخيارات"
        }
      ],
      "capacity": 80
    },
    {
      "familyKey": "odd-movie-out",
      "name": "الفيلم الدخيل",
      "description": "أربعة أفلام من الأفلام العالمية الكبيرة اللي يعرفها الكل خارج السكوبات الثلاثة الثانية، ثلاثة يشتركون في مخرج أو ممثل أو سلسلة أو استوديو، وواحد دخيل. الصفة ثابتة ومتفق عليها.",
      "playerSolve": "دوّر الصفة اللي تجمع الثلاثة.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "HIGH",
      "mechanicFit": {
        "laqatha": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "closest": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "status": "active",
      "variants": [
        {
          "key": "odd-one-out",
          "name": "الدخيل",
          "brief": "ثلاثة يشتركون في صفة وواحد لا"
        }
      ],
      "capacity": 80
    },
    {
      "familyKey": "character-colour-recall",
      "name": "تذكّر اللون",
      "description": "تُعرض لقطة أصلية من الفيلم فيها القطعة المطلوبة بالألوان 3 ثوانٍ ثم تتحول أبيض وأسود، ويختار اللاعبون درجة لونها على دائرة الألوان 0..360°. القطعة: قطعة مشبّعة اللون (سيف ضوئي، حبة الماتريكس الحمراء أو الزرقاء، سيارة، زي). ممنوع الأسود والأبيض والرمادي والبني الباهت، وممنوع ذكر اسم اللون في السؤال، وما يكون في السكوب أكثر من سؤال أحمر واحد. الصورة يجيبها المحرك، لا رسمة ولا جسم عام، والسؤال يسمّي القطعة في الصورة. المحرك يقيس درجة اللون من الصورة المجلوبة (D-134).",
      "playerSolve": "ثبّت لون القطعة خلال 3 ثوانٍ ثم اختر أقرب درجة لها.",
      "modality": "image",
      "evidenceType": "image",
      "closestSliderMode": "colour-hue",
      "scalability": "HIGH",
      "mechanicFit": {
        "laqatha": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "closest": "EXCELLENT",
        "bomb": "DO_NOT_FORCE"
      },
      "answerModes": [
        "closest"
      ],
      "status": "active",
      "variants": [
        {
          "key": "signature-colour",
          "name": "اللون المميز",
          "brief": "لون قطعة مشبّعة مميزة في لقطة أصلية",
          "closestSliderMode": "colour-hue"
        }
      ],
      "capacity": 60,
      "imageAcquisition": "retrieve"
    },
    {
      "familyKey": "movie-timeline",
      "name": "وين يقع على الخط؟",
      "description": "موضع فيلم من الأفلام العالمية الكبيرة اللي يعرفها الكل خارج السكوبات الثلاثة الثانية على خط زمني بين فيلمين أيقونيين من السكوب (مثل «The Godfather» و«Dune»)، بدون أي سنة أو رقم في السؤال: «وين يقع فيلم [X] بين [فيلم قديم] و[فيلم حديث]؟». سنة صدور الفيلم ثابتة ومتفق عليها، ويقع بين المرساتين بوضوح وبعيد عن منتصف الخط. ممنوع صياغة «قبل/بعد مباشرة» (D-134).",
      "playerSolve": "ثبّت الفيلمين على طرفي الخط، وتذكّر متى نزل المطلوب، وحط العلامة.",
      "modality": "text",
      "evidenceType": "none",
      "closestSliderMode": "between-anchors",
      "scalability": "HIGH",
      "mechanicFit": {
        "laqatha": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "closest": "EXCELLENT",
        "bomb": "DO_NOT_FORCE"
      },
      "answerModes": [
        "closest"
      ],
      "status": "active",
      "variants": [
        {
          "key": "between-movies",
          "name": "بين فيلمين",
          "brief": "موضع فيلم بين فيلمين أيقونيين من السكوب",
          "closestSliderMode": "between-anchors"
        }
      ],
      "capacity": 100
    },
    {
      "familyKey": "voice-mimic",
      "name": "تقليد الصوت",
      "description": "جملة أو صرخة أيقونية من الأفلام العالمية الكبيرة اللي يعرفها الكل خارج السكوبات الثلاثة الثانية مدتها 3–4 ثوانٍ، ويقلّدها اللاعبون بالتسجيل ويحكم الذكاء الاصطناعي الأقرب للنبرة والكلمات (0–100%). جملة يعرفها الكل، مو حوار عادي. المقطع من مصدر مسجّل.",
      "playerSolve": "اسمع الجملة وقلّدها بنفس النبرة.",
      "modality": "audio",
      "evidenceType": "audio",
      "closestSliderMode": "voice-mimic",
      "scalability": "HIGH",
      "mechanicFit": {
        "laqatha": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "closest": "EXCELLENT",
        "bomb": "DO_NOT_FORCE"
      },
      "answerModes": [
        "closest"
      ],
      "status": "active",
      "variants": [
        {
          "key": "iconic-line",
          "name": "الجملة المشهورة",
          "brief": "جملة أو صرخة أيقونية قصيرة من فيلم",
          "closestSliderMode": "voice-mimic"
        }
      ],
      "capacity": 40
    },
    {
      "familyKey": "oscar-count",
      "name": "كم أوسكار؟",
      "description": "كم جائزة أوسكار فاز فيها فيلم مشهور، على مسطرة طرفاها فيلمين مسمّيين بعدد جوائزهم (مثل فيلم بدون أوسكار ↔ «Titanic» 11). العدد من سجل الأكاديمية الرسمي، والفيلم المطلوب يقع بين المرجعين.",
      "playerSolve": "قارن الفيلم بالمرجعين وقدّر عدد جوائزه.",
      "modality": "text",
      "evidenceType": "none",
      "closestSliderMode": "numeric-references",
      "scalability": "HIGH",
      "mechanicFit": {
        "laqatha": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "closest": "EXCELLENT",
        "bomb": "DO_NOT_FORCE"
      },
      "answerModes": [
        "closest"
      ],
      "status": "active",
      "variants": [
        {
          "key": "oscar-wins",
          "name": "عدد الجوائز",
          "brief": "عدد جوائز الأوسكار لفيلم بين مرجعين",
          "closestSliderMode": "numeric-references"
        }
      ],
      "capacity": 40
    },
    {
      "familyKey": "movie-from-image",
      "name": "وش اسم الفيلم؟",
      "description": "صورة من الفيلم والجواب اسمه (قرار المالك 2026-12-11): بوستر الفيلم إذا ما عليه اسم الفيلم ولا شعار ولا جملة تكشفه، وإلا لقطة أيقونية من الفيلم. اسم الملف ما فيه اسم الفيلم، وكل صورة لها مصدر مسجّل.",
      "playerSolve": "اعرف الفيلم من البوستر أو اللقطة.",
      "modality": "image",
      "evidenceType": "image",
      "scalability": "HIGH",
      "mechanicFit": {
        "laqatha": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE",
        "bomb": "EXCELLENT"
      },
      "answerModes": [
        "match"
      ],
      "status": "active",
      "variants": [
        {
          "key": "poster-or-still",
          "name": "بوستر أو لقطة",
          "brief": "بوستر بدون اسم الفيلم، أو لقطة أيقونية منه",
          "prompt": "وش اسم الفيلم؟"
        }
      ],
      "capacity": 120,
      "imageAcquisition": "retrieve"
    },
    {
      "familyKey": "character-face",
      "name": "مين هذي الشخصية؟",
      "description": "صورة وجه بطل أو شرير أيقوني من الأفلام العالمية الكبيرة اللي يعرفها الكل خارج السكوبات الثلاثة الثانية، والجواب اسم الشخصية. الصورة بدون أي كتابة تذكر الاسم.",
      "playerSolve": "الوجه يكفي؛ قل اسم الشخصية.",
      "modality": "image",
      "evidenceType": "image",
      "scalability": "HIGH",
      "mechanicFit": {
        "laqatha": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE",
        "bomb": "EXCELLENT"
      },
      "answerModes": [
        "match"
      ],
      "status": "active",
      "variants": [
        {
          "key": "hero",
          "name": "بطل",
          "brief": "وجه بطل أيقوني",
          "prompt": "مين هذا البطل؟"
        },
        {
          "key": "villain",
          "name": "شرير",
          "brief": "وجه شرير أيقوني",
          "prompt": "مين هذا الشرير؟"
        },
        {
          "key": "character",
          "name": "شخصية",
          "brief": "وجه شخصية معروفة",
          "prompt": "مين هذي الشخصية؟"
        }
      ],
      "capacity": 120,
      "imageAcquisition": "retrieve"
    },
    {
      "familyKey": "iconic-prop",
      "name": "وش اسم هالغرض؟",
      "description": "صورة سلاح أو مركبة أو أداة أيقونية من الأفلام العالمية الكبيرة اللي يعرفها الكل خارج السكوبات الثلاثة الثانية: سلاح أو مركبة أو غرض أيقوني (السيف الضوئي، الديلوريان، علبة الشوكولاتة في فورست غامب، قلادة تايتانك). الجواب اسم الغرض، والصورة بدون كتابة تكشفه.",
      "playerSolve": "اعرف الغرض من شكله.",
      "modality": "image",
      "evidenceType": "image",
      "scalability": "HIGH",
      "mechanicFit": {
        "laqatha": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE",
        "bomb": "EXCELLENT"
      },
      "answerModes": [
        "match"
      ],
      "status": "active",
      "variants": [
        {
          "key": "weapon",
          "name": "سلاح",
          "brief": "سلاح أيقوني",
          "prompt": "وش اسم هالسلاح؟"
        },
        {
          "key": "vehicle",
          "name": "مركبة",
          "brief": "مركبة أو سيارة أيقونية",
          "prompt": "وش اسم هالمركبة؟"
        },
        {
          "key": "artifact",
          "name": "أداة",
          "brief": "أداة أو قطعة أثرية أيقونية",
          "prompt": "وش اسم هالأداة؟"
        }
      ],
      "capacity": 80,
      "imageAcquisition": "retrieve"
    },
    {
      "familyKey": "quote-missing-word",
      "name": "الكلمة الناقصة",
      "description": "بطاقة نصية يرسمها المحرك (D-140): جملة مشهورة من فيلم وكلمة وحدة منها مخفية، واللاعب يكتبها. جمل الأفلام الأصلية بالإنجليزي كما يعرفها الجمهور. السؤال «وش الكلمة الناقصة؟» والجملة في `cardText` والكلمة المخفية مكتوبة ____ مرة وحدة. الحد (D-141): 6 كلمات أو أقل مع الفراغ. الكلمة المخفية ما لها بديل يركب على المعنى، وما تكون من اسم الفيلم.",
      "playerSolve": "اسمع الجملة في راسك، والكلمة تطلع لحالها.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "HIGH",
      "mechanicFit": {
        "laqatha": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE",
        "bomb": "EXCELLENT"
      },
      "answerModes": [
        "match"
      ],
      "status": "paused",
      "pausedReason": "موقوفة لين يجي بنكها المتحقق: نص البطاقة من البنك بس، حرفيًا ومن مصدرين، وممنوع سطر من الذاكرة (D-140).",
      "variants": [
        {
          "key": "missing-word",
          "name": "الكلمة الناقصة",
          "brief": "جملة فيلم مشهورة وكلمة وحدة مخفية",
          "prompt": "وش الكلمة الناقصة؟"
        }
      ],
      "capacity": 80
    },
    {
      "familyKey": "quote-to-movie",
      "name": "من أي فيلم؟",
      "description": "بطاقة نصية يرسمها المحرك (D-140): 4 كلمات أو أقل من جملة مشهورة، واللاعب يكتب اسم الفيلم. جمل الأفلام الأصلية بالإنجليزي كما يعرفها الجمهور. السؤال «من أي فيلم هالمقولة؟» والجملة في `cardText`، والجملة ما فيها اسم الفيلم ولا اسم شخصية يكشفه (D-141).",
      "playerSolve": "اعرف الفيلم من جملته.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "HIGH",
      "mechanicFit": {
        "laqatha": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE",
        "bomb": "EXCELLENT"
      },
      "answerModes": [
        "match"
      ],
      "status": "paused",
      "pausedReason": "موقوفة لين يجي بنكها المتحقق: نص البطاقة من البنك بس، حرفيًا ومن مصدرين، وممنوع سطر من الذاكرة (D-140).",
      "variants": [
        {
          "key": "name-the-movie",
          "name": "اسم الفيلم",
          "brief": "جملة مشهورة والجواب اسم فيلمها",
          "prompt": "من أي فيلم هالمقولة؟"
        }
      ],
      "capacity": 80
    }
  ]
}
```
