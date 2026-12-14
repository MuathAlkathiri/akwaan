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
    "Home Alone",
    "Back to the Future",
    "300",
    "The Terminator",
    "Scarface",
    "Taken"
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
      "capacity": 100,
      "bank": [
        {
          "key": "mt-mx-back-to-future-1985",
          "variant": "between-movies",
          "prompt": "وين يقع فيلم «Back to the Future» (الأول) بين «The Godfather» (العرّاب) و«Oppenheimer»؟",
          "brief": "صدر فيلم Back to the Future عام 1985 بين The Godfather (1972) وOppenheimer (2023).",
          "subject": [
            "Back to the Future"
          ],
          "correctValue": 1985,
          "slider": {
            "mode": "between-anchors",
            "min": 1972,
            "max": 2023,
            "step": 1,
            "leftAnchor": "The Godfather (العرّاب)",
            "rightAnchor": "Oppenheimer"
          },
          "readings": [
            {
              "source": "en.wikipedia.org",
              "quote": "The Godfather was released in March 1972."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "Oppenheimer was released in July 2023."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "Back to the Future was released in July 1985."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "mt-mx-avatar-2009",
          "variant": "between-movies",
          "prompt": "وين يقع فيلم «Avatar» (الأول) بين «The Godfather» (العرّاب) و«Oppenheimer»؟",
          "brief": "صدر فيلم Avatar عام 2009 بين The Godfather (1972) وOppenheimer (2023).",
          "subject": [
            "Avatar",
            "أفاتار"
          ],
          "correctValue": 2009,
          "slider": {
            "mode": "between-anchors",
            "min": 1972,
            "max": 2023,
            "step": 1,
            "leftAnchor": "The Godfather (العرّاب)",
            "rightAnchor": "Oppenheimer"
          },
          "readings": [
            {
              "source": "en.wikipedia.org",
              "quote": "The Godfather was released in March 1972."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "Oppenheimer was released in July 2023."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "Avatar was released in December 2009."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "mt-mx-inception-2010",
          "variant": "between-movies",
          "prompt": "وين يقع فيلم «Inception» (استهلال) بين «The Godfather» (العرّاب) و«Oppenheimer»؟",
          "brief": "صدر فيلم Inception عام 2010 بين The Godfather (1972) وOppenheimer (2023).",
          "subject": [
            "Inception"
          ],
          "correctValue": 2010,
          "slider": {
            "mode": "between-anchors",
            "min": 1972,
            "max": 2023,
            "step": 1,
            "leftAnchor": "The Godfather (العرّاب)",
            "rightAnchor": "Oppenheimer"
          },
          "readings": [
            {
              "source": "en.wikipedia.org",
              "quote": "The Godfather was released in March 1972."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "Oppenheimer was released in July 2023."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "Inception was released in July 2010."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "mt-mx-interstellar-2014",
          "variant": "between-movies",
          "prompt": "وين يقع فيلم «Interstellar» (بين النجوم) بين «The Godfather» (العرّاب) و«Oppenheimer»؟",
          "brief": "صدر فيلم Interstellar عام 2014 بين The Godfather (1972) وOppenheimer (2023).",
          "subject": [
            "Interstellar"
          ],
          "correctValue": 2014,
          "slider": {
            "mode": "between-anchors",
            "min": 1972,
            "max": 2023,
            "step": 1,
            "leftAnchor": "The Godfather (العرّاب)",
            "rightAnchor": "Oppenheimer"
          },
          "readings": [
            {
              "source": "en.wikipedia.org",
              "quote": "The Godfather was released in March 1972."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "Oppenheimer was released in July 2023."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "Interstellar was released in November 2014."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "mt-mx-parasite-2019",
          "variant": "between-movies",
          "prompt": "وين يقع الفيلم الكوري «Parasite» (طفيلي) بين «The Godfather» (العرّاب) و«Oppenheimer»؟",
          "brief": "صدر فيلم Parasite عام 2019 بين The Godfather (1972) وOppenheimer (2023).",
          "subject": [
            "Parasite",
            "طفيلي"
          ],
          "correctValue": 2019,
          "slider": {
            "mode": "between-anchors",
            "min": 1972,
            "max": 2023,
            "step": 1,
            "leftAnchor": "The Godfather (العرّاب)",
            "rightAnchor": "Oppenheimer"
          },
          "readings": [
            {
              "source": "en.wikipedia.org",
              "quote": "The Godfather was released in March 1972."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "Oppenheimer was released in July 2023."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "Parasite was released in May 2019."
            }
          ],
          "difficulty": "easy"
        }
      ]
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
      "status": "active",
      "variants": [
        {
          "key": "missing-word",
          "name": "الكلمة الناقصة",
          "brief": "جملة فيلم مشهورة وكلمة وحدة مخفية",
          "prompt": "وش الكلمة الناقصة؟"
        }
      ],
      "capacity": 80,
      "bank": [
        {
          "key": "bq-mx-300-sparta",
          "variant": "missing-word",
          "cardText": "This is ____",
          "brief": "«300» (ليونيداس). نص البطاقة (cardText) حرفيًا: «This is ____». والجواب «Sparta». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "300",
            "سبارتا"
          ],
          "readings": [
            {
              "source": "imdb.com",
              "quote": "King Leonidas: This is Sparta! — 300 (2006)."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "This is Sparta! is the famous shout from 300."
            }
          ],
          "accepted": [
            "Sparta",
            "سبارتا",
            "اسبارطة"
          ],
          "difficulty": "easy"
        },
        {
          "key": "bq-mx-terminator-back",
          "variant": "missing-word",
          "cardText": "I'll be ____",
          "brief": "«The Terminator» (أرنولد). نص البطاقة (cardText) حرفيًا: «I'll be ____». والجواب «back». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "The Terminator",
            "تيرمينيتور"
          ],
          "readings": [
            {
              "source": "imdb.com",
              "quote": "Terminator: I'll be back — The Terminator (1984)."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "I'll be back — Arnold Schwarzenegger's iconic catchphrase."
            }
          ],
          "accepted": [
            "back",
            "باك"
          ],
          "difficulty": "easy"
        },
        {
          "key": "bq-mx-godfather-refuse",
          "variant": "missing-word",
          "cardText": "an offer he can't ____",
          "brief": "«The Godfather» (العرّاب). نص البطاقة (cardText) حرفيًا: «an offer he can't ____». والجواب «refuse». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "The Godfather",
            "العرّاب"
          ],
          "readings": [
            {
              "source": "imdb.com",
              "quote": "Don Corleone: I'm gonna make him an offer he can't refuse."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "An offer he can't refuse — The Godfather (1972)."
            }
          ],
          "accepted": [
            "refuse",
            "يرفضه"
          ],
          "difficulty": "easy"
        },
        {
          "key": "bq-mx-starwars-father",
          "variant": "missing-word",
          "cardText": "I am your ____",
          "brief": "«Star Wars» (دارث فيدر). نص البطاقة (cardText) حرفيًا: «I am your ____». والجواب «father». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "Star Wars",
            "دارث فيدر"
          ],
          "readings": [
            {
              "source": "imdb.com",
              "quote": "Darth Vader: No, I am your father — The Empire Strikes Back."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "I am your father — Darth Vader in Star Wars."
            }
          ],
          "accepted": [
            "father",
            "أبوك",
            "والدك"
          ],
          "difficulty": "easy"
        },
        {
          "key": "bq-mx-scarface-friend",
          "variant": "missing-word",
          "cardText": "Say hello to my little ____",
          "brief": "«Scarface» (توني مونتانا). نص البطاقة (cardText) حرفيًا: «Say hello to my little ____». والجواب «friend». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "Scarface",
            "سكارفيس"
          ],
          "readings": [
            {
              "source": "imdb.com",
              "quote": "Tony Montana: Say hello to my little friend! — Scarface (1983)."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "Say hello to my little friend — iconic line from Scarface."
            }
          ],
          "accepted": [
            "friend",
            "صديقي"
          ],
          "difficulty": "easy"
        }
      ]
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
      "status": "active",
      "variants": [
        {
          "key": "name-the-movie",
          "name": "اسم الفيلم",
          "brief": "جملة مشهورة والجواب اسم فيلمها",
          "prompt": "من أي فيلم هالمقولة؟"
        }
      ],
      "capacity": 80,
      "bank": [
        {
          "key": "bq-mx-titanic-king",
          "variant": "name-the-movie",
          "cardText": "king of the world!",
          "brief": "«Titanic». نص البطاقة (cardText) حرفيًا: «king of the world!». والجواب «Titanic». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "Titanic",
            "تايتانيك"
          ],
          "readings": [
            {
              "source": "imdb.com",
              "quote": "Jack: I'm the king of the world! — Titanic (1997)."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "I'm the king of the world! — Leonardo DiCaprio in Titanic."
            }
          ],
          "accepted": [
            "Titanic",
            "تايتانيك",
            "تيتانيك"
          ],
          "difficulty": "easy"
        },
        {
          "key": "bq-mx-gladiator-entertained",
          "variant": "name-the-movie",
          "cardText": "Are you not entertained?",
          "brief": "«Gladiator». نص البطاقة (cardText) حرفيًا: «Are you not entertained?». والجواب «Gladiator». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "Gladiator",
            "غلادييتر"
          ],
          "readings": [
            {
              "source": "imdb.com",
              "quote": "Maximus: Are you not entertained? — Gladiator (2000)."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "Are you not entertained? — Russell Crowe in Gladiator."
            }
          ],
          "accepted": [
            "Gladiator",
            "غلادييتر",
            "المصارع"
          ],
          "difficulty": "easy"
        },
        {
          "key": "bq-mx-forrest-chocolates",
          "variant": "name-the-movie",
          "cardText": "box of chocolates",
          "brief": "«Forrest Gump». نص البطاقة (cardText) حرفيًا: «box of chocolates». والجواب «Forrest Gump». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "Forrest Gump",
            "فورست غامب"
          ],
          "readings": [
            {
              "source": "imdb.com",
              "quote": "Life was like a box of chocolates — Forrest Gump (1994)."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "Box of chocolates — iconic quote from Forrest Gump."
            }
          ],
          "accepted": [
            "Forrest Gump",
            "فورست غامب",
            "فورست جامب"
          ],
          "difficulty": "easy"
        },
        {
          "key": "bq-mx-taken-find-you",
          "variant": "name-the-movie",
          "cardText": "I will find you",
          "brief": "«Taken». نص البطاقة (cardText) حرفيًا: «I will find you». والجواب «Taken». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "Taken",
            "تيكن"
          ],
          "readings": [
            {
              "source": "imdb.com",
              "quote": "Bryan Mills: I will look for you, I will find you, and I will kill you — Taken (2008)."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "I will find you — Liam Neeson's famous phone speech in Taken."
            }
          ],
          "accepted": [
            "Taken",
            "تيكن"
          ],
          "difficulty": "easy"
        },
        {
          "key": "bq-mx-fast-family",
          "variant": "name-the-movie",
          "cardText": "I got family",
          "brief": "«Fast & Furious». نص البطاقة (cardText) حرفيًا: «I got family». والجواب «Fast & Furious». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "Fast & Furious",
            "فاست اند فيوريوس"
          ],
          "readings": [
            {
              "source": "imdb.com",
              "quote": "Dom Toretto: I don't have friends. I got family — Furious 7."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "I got family — Dominic Toretto's signature line in Fast & Furious."
            }
          ],
          "accepted": [
            "Fast & Furious",
            "Fast and Furious",
            "فاست اند فيوريوس",
            "السرعة والغضب"
          ],
          "difficulty": "easy"
        }
      ]
    }
  ]
}
```
