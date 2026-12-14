# Scope Knowledge Profile: superheroes

## Identity / Boundaries
Defines exactly what belongs in superheroes and what crosses into other scopes.

## Experience-Native Knowledge
What fans of superheroes know from playing/watching, not from reading wikis.

## Strong Content Territories
Strong: Infinity stone colors, post-credit scenes, signature weapons.

## Weak / Boring Territories
Weak: Phase numbers, exact box office gross.

## Evidence Opportunities
Where to find the best IMAGE / AUDIO / TEXT for superheroes.

## Terminology / Aliases
Canonical names and acceptable variants for superheroes.

## Ambiguity Traps
Common pitfalls (e.g., remakes, reboots, localized names) specific to superheroes.

## Scope-Specific Taste
Questions must feel like a satisfying superheroes moment.

### Legacy Taxonomy Data:
# Marvel Knowledge

## Identity and Vocabulary

Durable sets include the core Avengers, their powers and weapons, major
villains and organizations, the Infinity Saga, and signature locations.

## Safe Entity Sets

- Heroes (Iron Man, Captain America, Thor, Hulk, Black Widow, Hawkeye,
  Spider-Man, Black Panther, Doctor Strange, Captain Marvel, the Guardians)
  and their stable powers.
- Villains and organizations (Thanos, Loki, Ultron, Killmonger, the Red Skull,
  HYDRA, S.H.I.E.L.D., the Ten Rings).
- Powers and weapons (Mjølnir, Stormbreaker, the Iron Man suits, Captain
  America's shield, the Infinity Stones and the Infinity Gauntlet).
- Locations (Asgard, Wakanda, Titan, the Sanctum, the Avengers compound, the
  Quantum Realm).
- Major events (the Snap, the Battle of New York, the Battle of Wakanda, the
  Endgame time-heist, the blip).

## Stable Classifications

Hero-to-power, villain-to-organization, and stone-to-event associations are
deterministic and safe when tied to the MCU.

## Ambiguity and Sources

Comics/MCU divergence, character power scaling, and late-Saga reveals are high
risk. Prefer MCU films as primary; record a spoiler endpoint with every
unstable claim. Arabic fandom spellings must match established usage.

## Films in this Scope

كل فيلم هنا يُسأل في سكوب **أبطال خارقين** بس، وما ينسأل في أي سكوب ثاني من عالم الأفلام.

```akwaan-films
{
  "scope": "movies.superheroes",
  "films": [
    "Iron Man",
    "The Avengers",
    "Avengers: Infinity War",
    "Avengers: Endgame",
    "Captain America: The Winter Soldier",
    "Thor: Ragnarok",
    "Black Panther",
    "Guardians of the Galaxy",
    "Doctor Strange",
    "Spider-Man",
    "Spider-Man: No Way Home",
    "Spider-Man: Into the Spider-Verse",
    "Batman Begins",
    "The Dark Knight",
    "The Dark Knight Rises",
    "The Batman",
    "Joker",
    "Man of Steel",
    "Superman",
    "Wonder Woman",
    "Justice League",
    "X-Men",
    "Logan",
    "Deadpool",
    "Deadpool & Wolverine"
  ]
}
```

## Machine-Readable Family Catalog

عوائل سكوب **أبطال خارقين (`movies.superheroes`)** على لوح عالم الأفلام: القطها (التوقيع) واقرأ خصمك ومين أقرب والقنبلة. اختيارات المالك 2026-12-14: القنبلة خمس عوائل (صورة «وش اسم الفيلم؟» من قرار 2026-12-11، والوجه، والغرض، وبطاقتين نصيتين)، واقرأ خصمك خمس عوائل. البطاقتين النصيتين موقوفتين لين يجي بنكهم المتحقق. مقاطع تقليد الصوت من يوتيوب (`audioSource: game-youtube`): المراجع يختار المقطع وثانية البداية.

```akwaan-families
{
  "version": 1,
  "scope": "movies.superheroes",
  "audioSource": "game-youtube",
  "families": [
    {
      "familyKey": "five-clue-movie-ladder",
      "name": "خمسة أدلة على الفيلم",
      "description": "فيلم من أفلام الأبطال الخارقين (مارفل، دي سي، سبايدرمان، إكس-من، ديدبول) بخمسة أدلة متدرجة (5→1 نقاط): الأول تفصيلة يعرفها المتابع بس، والأخير وصف واضح. كل دليل 8 كلمات أو أقل، ولا كلمة من اسم الفيلم في الأدلة 1–4، وصورة وحدة على الأكثر (الأفضل في الدليل 4). الجواب اسم الفيلم: العنوان العربي اللي يعرفه اللاعبون أول، ثم الإنجليزي، ثم كل كتابة معقولة. بدون حرق: لا موت متأخر ولا كشف هوية ولا نهاية فيلم. المحرك ما يولّد القطها للحين؛ عناصرها تنضاف يدويًا.",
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
      "description": "مشهد حقيقي معروف من أفلام الأبطال الخارقين (مارفل، دي سي، سبايدرمان، إكس-من، ديدبول)، والسؤال عن اللي صار فيه أو القرار اللي أخذته الشخصية. أربع خيارات، ثلاث منها معقولة لكنها غلط. بدون حرق: لا موت متأخر ولا كشف هوية ولا نهاية فيلم.",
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
      "description": "أداة أو سلاح أو قوة أو قاعدة من قواعد عالم الفيلم في أفلام الأبطال الخارقين (مارفل، دي سي، سبايدرمان، إكس-من، ديدبول) (مثل أحجار اللانهاية، أو تعويذة، أو قاعدة من قواعد اللعبة). الجواب ثابت على الشاشة ومو تأويل.",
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
      "description": "شخصية أيقونية من أفلام الأبطال الخارقين (مارفل، دي سي، سبايدرمان، إكس-من، ديدبول) ومين مثّلها. ثنائيات الممثل والدور المعروفة عند الكل، والخيارات ممثلين من نفس النوع والجيل.",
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
      "description": "لقب أو اسم حركي أو هوية سرية لشخصية من أفلام الأبطال الخارقين (مارفل، دي سي، سبايدرمان، إكس-من، ديدبول) واسمها الحقيقي، أو العكس. الهوية معروفة من أول الفيلم، ومو كشف متأخر. بدون حرق: لا موت متأخر ولا كشف هوية ولا نهاية فيلم.",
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
      "description": "أربعة أفلام من أفلام الأبطال الخارقين (مارفل، دي سي، سبايدرمان، إكس-من، ديدبول)، ثلاثة يشتركون في مخرج أو ممثل أو سلسلة أو استوديو، وواحد دخيل. الصفة ثابتة ومتفق عليها.",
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
      "description": "تُعرض لقطة أصلية من الفيلم فيها القطعة المطلوبة بالألوان 3 ثوانٍ ثم تتحول أبيض وأسود، ويختار اللاعبون درجة لونها على دائرة الألوان 0..360°. القطعة: بدلة بطل أو حجر من أحجار اللانهاية أو درع (مثل بدلة سبايدرمان، أو حجر الزمن، أو درع كابتن أمريكا). ممنوع الأسود والأبيض والرمادي والبني الباهت، وممنوع ذكر اسم اللون في السؤال، وما يكون في السكوب أكثر من سؤال أحمر واحد. الصورة يجيبها المحرك، لا رسمة ولا جسم عام، والسؤال يسمّي القطعة في الصورة. المحرك يقيس درجة اللون من الصورة المجلوبة (D-134).",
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
      "description": "موضع فيلم من أفلام الأبطال الخارقين (مارفل، دي سي، سبايدرمان، إكس-من، ديدبول) على خط زمني بين فيلمين أيقونيين من السكوب (مثل «Iron Man» و«Avengers: Endgame»)، بدون أي سنة أو رقم في السؤال: «وين يقع فيلم [X] بين [فيلم قديم] و[فيلم حديث]؟». سنة صدور الفيلم ثابتة ومتفق عليها، ويقع بين المرساتين بوضوح وبعيد عن منتصف الخط. ممنوع صياغة «قبل/بعد مباشرة» (D-134).",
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
          "key": "mt-sh-avengers-2012",
          "variant": "between-movies",
          "prompt": "وين يقع فيلم «The Avengers» (المنتقمون الأول) على الخط الزمني بين «Iron Man» و«Deadpool & Wolverine»؟",
          "brief": "صدر فيلم The Avengers عام 2012 بين Iron Man (2008) وDeadpool & Wolverine (2024).",
          "subject": [
            "The Avengers",
            "المنتقمون"
          ],
          "correctValue": 2012,
          "slider": {
            "mode": "between-anchors",
            "min": 2008,
            "max": 2024,
            "step": 1,
            "leftAnchor": "Iron Man (الأول)",
            "rightAnchor": "Deadpool & Wolverine"
          },
          "readings": [
            {
              "source": "en.wikipedia.org",
              "quote": "Iron Man was released in May 2008."
            },
            {
              "source": "marvel.com",
              "quote": "Deadpool & Wolverine was released in July 2024."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "The Avengers was released in May 2012."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "mt-sh-black-panther-2018",
          "variant": "between-movies",
          "prompt": "وين يقع فيلم «Black Panther» (الأول) على الخط الزمني بين «Iron Man» و«Deadpool & Wolverine»؟",
          "brief": "صدر فيلم Black Panther عام 2018 بين Iron Man (2008) وDeadpool & Wolverine (2024).",
          "subject": [
            "Black Panther",
            "النمر الأسود"
          ],
          "correctValue": 2018,
          "slider": {
            "mode": "between-anchors",
            "min": 2008,
            "max": 2024,
            "step": 1,
            "leftAnchor": "Iron Man (الأول)",
            "rightAnchor": "Deadpool & Wolverine"
          },
          "readings": [
            {
              "source": "en.wikipedia.org",
              "quote": "Iron Man was released in May 2008."
            },
            {
              "source": "marvel.com",
              "quote": "Deadpool & Wolverine was released in July 2024."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "Black Panther was released in February 2018."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "mt-sh-endgame-2019",
          "variant": "between-movies",
          "prompt": "وين يقع فيلم «Avengers: Endgame» على الخط الزمني بين «Iron Man» و«Deadpool & Wolverine»؟",
          "brief": "صدر فيلم Avengers: Endgame عام 2019 بين Iron Man (2008) وDeadpool & Wolverine (2024).",
          "subject": [
            "Avengers: Endgame"
          ],
          "correctValue": 2019,
          "slider": {
            "mode": "between-anchors",
            "min": 2008,
            "max": 2024,
            "step": 1,
            "leftAnchor": "Iron Man (الأول)",
            "rightAnchor": "Deadpool & Wolverine"
          },
          "readings": [
            {
              "source": "en.wikipedia.org",
              "quote": "Iron Man was released in May 2008."
            },
            {
              "source": "marvel.com",
              "quote": "Deadpool & Wolverine was released in July 2024."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "Avengers: Endgame was released in April 2019."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "mt-sh-joker-2019",
          "variant": "between-movies",
          "prompt": "وين يقع فيلم «Joker» (خواكين فينيكس) على الخط الزمني بين «Iron Man» و«Deadpool & Wolverine»؟",
          "brief": "صدر فيلم Joker عام 2019 بين Iron Man (2008) وDeadpool & Wolverine (2024).",
          "subject": [
            "Joker",
            "الجوكر"
          ],
          "correctValue": 2019,
          "slider": {
            "mode": "between-anchors",
            "min": 2008,
            "max": 2024,
            "step": 1,
            "leftAnchor": "Iron Man (الأول)",
            "rightAnchor": "Deadpool & Wolverine"
          },
          "readings": [
            {
              "source": "en.wikipedia.org",
              "quote": "Iron Man was released in May 2008."
            },
            {
              "source": "marvel.com",
              "quote": "Deadpool & Wolverine was released in July 2024."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "Joker starring Joaquin Phoenix was released in October 2019."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "mt-sh-no-way-home-2021",
          "variant": "between-movies",
          "prompt": "وين يقع فيلم «Spider-Man: No Way Home» على الخط الزمني بين «Iron Man» و«Deadpool & Wolverine»؟",
          "brief": "صدر فيلم Spider-Man: No Way Home عام 2021 بين Iron Man (2008) وDeadpool & Wolverine (2024).",
          "subject": [
            "Spider-Man: No Way Home"
          ],
          "correctValue": 2021,
          "slider": {
            "mode": "between-anchors",
            "min": 2008,
            "max": 2024,
            "step": 1,
            "leftAnchor": "Iron Man (الأول)",
            "rightAnchor": "Deadpool & Wolverine"
          },
          "readings": [
            {
              "source": "en.wikipedia.org",
              "quote": "Iron Man was released in May 2008."
            },
            {
              "source": "marvel.com",
              "quote": "Deadpool & Wolverine was released in July 2024."
            },
            {
              "source": "marvel.com",
              "quote": "Spider-Man: No Way Home was released in December 2021."
            }
          ],
          "difficulty": "easy"
        }
      ]
    },
    {
      "familyKey": "voice-mimic",
      "name": "تقليد الصوت",
      "description": "جملة أو صرخة أيقونية من أفلام الأبطال الخارقين (مارفل، دي سي، سبايدرمان، إكس-من، ديدبول) مدتها 3–4 ثوانٍ، ويقلّدها اللاعبون بالتسجيل ويحكم الذكاء الاصطناعي الأقرب للنبرة والكلمات (0–100%). جملة يعرفها الكل، مو حوار عادي. المقطع من مصدر مسجّل.",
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
      "description": "صورة وجه بطل أو شرير أيقوني من أفلام الأبطال الخارقين (مارفل، دي سي، سبايدرمان، إكس-من، ديدبول)، والجواب اسم الشخصية. الصورة بدون أي كتابة تذكر الاسم.",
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
      "description": "صورة سلاح أو مركبة أو أداة أيقونية من أفلام الأبطال الخارقين (مارفل، دي سي، سبايدرمان، إكس-من، ديدبول): سلاح أو أداة أو مركبة بطل أو شرير (مطرقة ثور، درع كابتن أمريكا، قفاز اللانهاية، باتموبيل). الجواب اسم الغرض، والصورة بدون كتابة تكشفه.",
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
          "key": "bq-sh-spidey-responsibility",
          "variant": "missing-word",
          "cardText": "With great power comes great ____",
          "brief": "«Spider-Man» (2002). نص البطاقة (cardText) حرفيًا: «With great power comes great ____». والجواب «responsibility». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "Spider-Man",
            "سبايدرمان"
          ],
          "readings": [
            {
              "source": "imdb.com",
              "quote": "Uncle Ben: With great power comes great responsibility."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "With great power comes great responsibility — Spider-Man (2002)."
            }
          ],
          "accepted": [
            "responsibility",
            "المسؤولية"
          ],
          "difficulty": "easy"
        },
        {
          "key": "bq-sh-cap-all-day",
          "variant": "missing-word",
          "cardText": "I can do this all ____",
          "brief": "«Captain America». نص البطاقة (cardText) حرفيًا: «I can do this all ____». والجواب «day». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "Captain America",
            "كابتن أمريكا"
          ],
          "readings": [
            {
              "source": "imdb.com",
              "quote": "Steve Rogers: I can do this all day."
            },
            {
              "source": "marvel.com",
              "quote": "I can do this all day — Captain America signature line."
            }
          ],
          "accepted": [
            "day",
            "اليوم"
          ],
          "difficulty": "easy"
        },
        {
          "key": "bq-sh-thanos-inevitable",
          "variant": "missing-word",
          "cardText": "I am ____",
          "brief": "«Avengers: Endgame» (ثانوس). نص البطاقة (cardText) حرفيًا: «I am ____». والجواب «inevitable». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "Avengers: Endgame",
            "ثانوس"
          ],
          "readings": [
            {
              "source": "imdb.com",
              "quote": "Thanos: I am inevitable."
            },
            {
              "source": "marvel.com",
              "quote": "Thanos says I am inevitable in Avengers: Endgame."
            }
          ],
          "accepted": [
            "inevitable",
            "حتمي"
          ],
          "difficulty": "easy"
        },
        {
          "key": "bq-sh-tony-3000",
          "variant": "missing-word",
          "cardText": "I love you ____",
          "brief": "«Avengers: Endgame» (توني ستارك). نص البطاقة (cardText) حرفيًا: «I love you ____». والجواب «3000». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "Avengers: Endgame",
            "توني ستارك"
          ],
          "readings": [
            {
              "source": "imdb.com",
              "quote": "Morgan & Tony Stark: I love you 3000."
            },
            {
              "source": "marvel.com",
              "quote": "I love you 3000 — Avengers: Endgame."
            }
          ],
          "accepted": [
            "3000",
            "three thousand",
            "ثلاثة آلاف",
            "ثلاث الاف"
          ],
          "difficulty": "easy"
        },
        {
          "key": "bq-sh-wakanda-forever",
          "variant": "missing-word",
          "cardText": "Wakanda ____",
          "brief": "«Black Panther». نص البطاقة (cardText) حرفيًا: «Wakanda ____». والجواب «Forever». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "Black Panther",
            "واكاندا"
          ],
          "readings": [
            {
              "source": "imdb.com",
              "quote": "T'Challa: Wakanda Forever!"
            },
            {
              "source": "marvel.com",
              "quote": "Wakanda Forever — Black Panther (2018)."
            }
          ],
          "accepted": [
            "Forever",
            "للأبد"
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
          "key": "bq-sh-joker-serious",
          "variant": "name-the-movie",
          "cardText": "Why so serious?",
          "brief": "«The Dark Knight». نص البطاقة (cardText) حرفيًا: «Why so serious?». والجواب «The Dark Knight». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "The Dark Knight",
            "فارس الظلام"
          ],
          "readings": [
            {
              "source": "imdb.com",
              "quote": "Joker: Why so serious? — The Dark Knight (2008)."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "Why so serious? is the Joker's iconic line in The Dark Knight."
            }
          ],
          "accepted": [
            "The Dark Knight",
            "فارس الظلام",
            "دارك نايت"
          ],
          "difficulty": "easy"
        },
        {
          "key": "bq-sh-strange-bargain",
          "variant": "name-the-movie",
          "cardText": "Come to bargain",
          "brief": "«Doctor Strange». نص البطاقة (cardText) حرفيًا: «Come to bargain». والجواب «Doctor Strange». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "Doctor Strange",
            "دكتور سترينج"
          ],
          "readings": [
            {
              "source": "imdb.com",
              "quote": "Dormammu, I've come to bargain — Doctor Strange (2016)."
            },
            {
              "source": "marvel.com",
              "quote": "Doctor Strange traps Dormammu with 'Dormammu, I've come to bargain'."
            }
          ],
          "accepted": [
            "Doctor Strange",
            "دكتور سترينج"
          ],
          "difficulty": "easy"
        },
        {
          "key": "bq-sh-endgame-on-your-left",
          "variant": "name-the-movie",
          "cardText": "On your left",
          "brief": "«Avengers: Endgame». نص البطاقة (cardText) حرفيًا: «On your left». والجواب «Avengers: Endgame». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "Avengers: Endgame",
            "إند قيم"
          ],
          "readings": [
            {
              "source": "imdb.com",
              "quote": "Sam Wilson: On your left — Avengers: Endgame (2019)."
            },
            {
              "source": "marvel.com",
              "quote": "On your left marks the portals scene in Avengers: Endgame."
            }
          ],
          "accepted": [
            "Avengers: Endgame",
            "Endgame",
            "إند قيم",
            "أفنجرز إند قيم"
          ],
          "difficulty": "easy"
        },
        {
          "key": "bq-sh-infinity-mr-stark",
          "variant": "name-the-movie",
          "cardText": "I don't feel good",
          "brief": "«Avengers: Infinity War». نص البطاقة (cardText) حرفيًا: «I don't feel good». والجواب «Avengers: Infinity War». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "Avengers: Infinity War",
            "حرب اللانهاية"
          ],
          "readings": [
            {
              "source": "imdb.com",
              "quote": "Peter Parker: Mr. Stark, I don't feel so good — Avengers: Infinity War (2018)."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "I don't feel so good became an iconic line from Avengers: Infinity War."
            }
          ],
          "accepted": [
            "Avengers: Infinity War",
            "Infinity War",
            "حرب اللانهاية",
            "إنفينيتي وور"
          ],
          "difficulty": "easy"
        },
        {
          "key": "bq-sh-guardians-groot",
          "variant": "name-the-movie",
          "cardText": "We are Groot",
          "brief": "«Guardians of the Galaxy». نص البطاقة (cardText) حرفيًا: «We are Groot». والجواب «Guardians of the Galaxy». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "Guardians of the Galaxy",
            "حراس المجرة"
          ],
          "readings": [
            {
              "source": "imdb.com",
              "quote": "Groot: We are Groot — Guardians of the Galaxy (2014)."
            },
            {
              "source": "marvel.com",
              "quote": "We are Groot — Guardians of the Galaxy."
            }
          ],
          "accepted": [
            "Guardians of the Galaxy",
            "حراس المجرة"
          ],
          "difficulty": "easy"
        }
      ]
    }
  ]
}
```
