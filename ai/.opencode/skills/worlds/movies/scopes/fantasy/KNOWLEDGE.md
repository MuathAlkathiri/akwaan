# Scope Knowledge Profile: fantasy

## Identity / Boundaries
Defines exactly what belongs in fantasy and what crosses into other scopes.

## Experience-Native Knowledge
What fans of fantasy know from playing/watching, not from reading wikis.

## Strong Content Territories
Strong: Spell incantations, wand designs, distinct magical creatures.

## Weak / Boring Territories
Weak: Exact book chapter titles, background extra names.

## Evidence Opportunities
Where to find the best IMAGE / AUDIO / TEXT for fantasy.

## Terminology / Aliases
Canonical names and acceptable variants for fantasy.

## Ambiguity Traps
Common pitfalls (e.g., remakes, reboots, localized names) specific to fantasy.

## Scope-Specific Taste
Questions must feel like a satisfying fantasy moment.

### Legacy Taxonomy Data:
# Harry Potter Knowledge

## Identity and Vocabulary

Durable sets include the core trio, Hogwarts staff and houses, the wizarding
world's locations, signature spells and objects, and major saga events.

## Safe Entity Sets

- Core characters (Harry Potter, Hermione Granger, Ron Weasley, Dumbledore,
  Snape, Voldemort, Hagrid, Draco Malfoy) and their stable roles.
- Hogwarts locations (Great Hall, Gryffindor common room, the Room of
  Requirement, Platform 9¾, Diagon Alley, Hogwarts Express, the Chamber of
  Secrets, Gringotts).
- Hogwarts houses (Gryffindor, Slytherin, Ravenclaw, Hufflepuff) with their
  stable founders and traits.
- Signature spells and objects (Expelliarmus, Expecto Patronum, the
  Elder Wand, the Invisibility Cloak, the Sorting Hat, the Golden Snitch,
  the Philosopher's Stone, Horcruxes).
- Creatures (Hedwig, Buckbeak, the Basilisk, Dobby, the Thestrals).

## Stable Classifications

Character-to-house, character-to-role, and object-to-event associations are
deterministic and safe when tied to the films.

## Ambiguity and Sources

Book/film divergences, spell-effect details, and late-saga reveals are high
risk. Prefer the films as primary; record a spoiler endpoint with every
unstable claim. Arabic fandom spellings must match established usage
(e.g. "هاري بوتر" not "هاري بوتر").

## Films in this Scope

كل فيلم هنا يُسأل في سكوب **فانتازيا وسحر** بس، وما ينسأل في أي سكوب ثاني من عالم الأفلام.

```akwaan-films
{
  "scope": "movies.fantasy",
  "films": [
    "Harry Potter and the Philosopher's Stone",
    "Harry Potter and the Chamber of Secrets",
    "Harry Potter and the Prisoner of Azkaban",
    "Harry Potter and the Goblet of Fire",
    "Harry Potter and the Order of the Phoenix",
    "Harry Potter and the Half-Blood Prince",
    "Harry Potter and the Deathly Hallows – Part 1",
    "Harry Potter and the Deathly Hallows – Part 2",
    "Fantastic Beasts and Where to Find Them",
    "The Lord of the Rings: The Fellowship of the Ring",
    "The Lord of the Rings: The Two Towers",
    "The Lord of the Rings: The Return of the King",
    "The Hobbit: An Unexpected Journey",
    "Pirates of the Caribbean: The Curse of the Black Pearl",
    "Pirates of the Caribbean: Dead Man's Chest",
    "The Chronicles of Narnia: The Lion, the Witch and the Wardrobe",
    "Jumanji",
    "Jumanji: Welcome to the Jungle"
  ]
}
```

## Machine-Readable Family Catalog

عوائل سكوب **فانتازيا وسحر (`movies.fantasy`)** على لوح عالم الأفلام: القطها (التوقيع) واقرأ خصمك ومين أقرب والقنبلة. اختيارات المالك 2026-12-14: القنبلة خمس عوائل (صورة «وش اسم الفيلم؟» من قرار 2026-12-11، والوجه، والغرض، وبطاقتين نصيتين)، واقرأ خصمك خمس عوائل. البطاقتين النصيتين موقوفتين لين يجي بنكهم المتحقق. مقاطع تقليد الصوت من يوتيوب (`audioSource: game-youtube`): المراجع يختار المقطع وثانية البداية.

```akwaan-families
{
  "version": 1,
  "scope": "movies.fantasy",
  "audioSource": "game-youtube",
  "families": [
    {
      "familyKey": "five-clue-movie-ladder",
      "name": "خمسة أدلة على الفيلم",
      "description": "فيلم من أفلام الفانتازيا والسحر (هاري بوتر، سيد الخواتم والهوبيت، قراصنة الكاريبي، نارنيا، جومانجي) بخمسة أدلة متدرجة (5→1 نقاط): الأول تفصيلة يعرفها المتابع بس، والأخير وصف واضح. كل دليل 8 كلمات أو أقل، ولا كلمة من اسم الفيلم في الأدلة 1–4، وصورة وحدة على الأكثر (الأفضل في الدليل 4). الجواب اسم الفيلم: العنوان العربي اللي يعرفه اللاعبون أول، ثم الإنجليزي، ثم كل كتابة معقولة. بدون حرق: لا موت متأخر ولا كشف هوية ولا نهاية فيلم. المحرك ما يولّد القطها للحين؛ عناصرها تنضاف يدويًا.",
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
      "description": "مشهد حقيقي معروف من أفلام الفانتازيا والسحر (هاري بوتر، سيد الخواتم والهوبيت، قراصنة الكاريبي، نارنيا، جومانجي)، والسؤال عن اللي صار فيه أو القرار اللي أخذته الشخصية. أربع خيارات، ثلاث منها معقولة لكنها غلط. بدون حرق: لا موت متأخر ولا كشف هوية ولا نهاية فيلم.",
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
      "description": "أداة أو سلاح أو قوة أو قاعدة من قواعد عالم الفيلم في أفلام الفانتازيا والسحر (هاري بوتر، سيد الخواتم والهوبيت، قراصنة الكاريبي، نارنيا، جومانجي) (مثل أحجار اللانهاية، أو تعويذة، أو قاعدة من قواعد اللعبة). الجواب ثابت على الشاشة ومو تأويل.",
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
      "description": "شخصية أيقونية من أفلام الفانتازيا والسحر (هاري بوتر، سيد الخواتم والهوبيت، قراصنة الكاريبي، نارنيا، جومانجي) ومين مثّلها. ثنائيات الممثل والدور المعروفة عند الكل، والخيارات ممثلين من نفس النوع والجيل.",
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
      "description": "لقب أو اسم حركي أو هوية سرية لشخصية من أفلام الفانتازيا والسحر (هاري بوتر، سيد الخواتم والهوبيت، قراصنة الكاريبي، نارنيا، جومانجي) واسمها الحقيقي، أو العكس. الهوية معروفة من أول الفيلم، ومو كشف متأخر. بدون حرق: لا موت متأخر ولا كشف هوية ولا نهاية فيلم.",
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
      "description": "أربعة أفلام من أفلام الفانتازيا والسحر (هاري بوتر، سيد الخواتم والهوبيت، قراصنة الكاريبي، نارنيا، جومانجي)، ثلاثة يشتركون في مخرج أو ممثل أو سلسلة أو استوديو، وواحد دخيل. الصفة ثابتة ومتفق عليها.",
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
      "description": "تُعرض لقطة أصلية من الفيلم فيها القطعة المطلوبة بالألوان 3 ثوانٍ ثم تتحول أبيض وأسود، ويختار اللاعبون درجة لونها على دائرة الألوان 0..360°. القطعة: قطعة ملونة مميزة (وشاح بيت من بيوت هوغوورتس، أو حجر، أو جرعة، أو راية سفينة). ممنوع الأسود والأبيض والرمادي والبني الباهت، وممنوع ذكر اسم اللون في السؤال، وما يكون في السكوب أكثر من سؤال أحمر واحد. الصورة يجيبها المحرك، لا رسمة ولا جسم عام، والسؤال يسمّي القطعة في الصورة. المحرك يقيس درجة اللون من الصورة المجلوبة (D-134).",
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
      "description": "موضع فيلم من أفلام الفانتازيا والسحر (هاري بوتر، سيد الخواتم والهوبيت، قراصنة الكاريبي، نارنيا، جومانجي) على خط زمني بين فيلمين أيقونيين من السكوب (مثل «Harry Potter and the Philosopher's Stone» و«The Hobbit: An Unexpected Journey»)، بدون أي سنة أو رقم في السؤال: «وين يقع فيلم [X] بين [فيلم قديم] و[فيلم حديث]؟». سنة صدور الفيلم ثابتة ومتفق عليها، ويقع بين المرساتين بوضوح وبعيد عن منتصف الخط. ممنوع صياغة «قبل/بعد مباشرة» (D-134).",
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
          "key": "mt-fn-pirates-2003",
          "variant": "between-movies",
          "prompt": "وين يقع فيلم «قراصنة الكاريبي: لعنة اللؤلؤة السوداء» بين «هاري بوتر وحجر الفيلسوف» و«جومانجي: مرحباً بكم في الأدغال»؟",
          "brief": "صدر فيلم Pirates of the Caribbean: The Curse of the Black Pearl عام 2003 بين هاري بوتر الأول (2001) وجومانجي (2017).",
          "subject": [
            "قراصنة الكاريبي",
            "Pirates of the Caribbean"
          ],
          "correctValue": 2003,
          "slider": {
            "mode": "between-anchors",
            "min": 2001,
            "max": 2017,
            "step": 1,
            "leftAnchor": "هاري بوتر وحجر الفيلسوف",
            "rightAnchor": "جومانجي: مرحباً بكم في الأدغال"
          },
          "readings": [
            {
              "source": "en.wikipedia.org",
              "quote": "Harry Potter and the Philosopher's Stone was released in November 2001."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "Jumanji: Welcome to the Jungle was released in December 2017."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "Pirates of the Caribbean: The Curse of the Black Pearl was released in July 2003."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "mt-fn-narnia-2005",
          "variant": "between-movies",
          "prompt": "وين يقع فيلم «نارنيا: الأسد والساحرة وخزانة الملابس» بين «هاري بوتر وحجر الفيلسوف» و«جومانجي: مرحباً بكم في الأدغال»؟",
          "brief": "صدر فيلم نارنيا الأول عام 2005 بين هاري بوتر الأول (2001) وجومانجي (2017).",
          "subject": [
            "نارنيا",
            "Narnia"
          ],
          "correctValue": 2005,
          "slider": {
            "mode": "between-anchors",
            "min": 2001,
            "max": 2017,
            "step": 1,
            "leftAnchor": "هاري بوتر وحجر الفيلسوف",
            "rightAnchor": "جومانجي: مرحباً بكم في الأدغال"
          },
          "readings": [
            {
              "source": "en.wikipedia.org",
              "quote": "Harry Potter and the Philosopher's Stone was released in November 2001."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "Jumanji: Welcome to the Jungle was released in December 2017."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "The Chronicles of Narnia: The Lion, the Witch and the Wardrobe was released in December 2005."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "mt-fn-hp-deathly-hallows-2-2011",
          "variant": "between-movies",
          "prompt": "وين يقع الجزء الأخير «هاري بوتر ومقدسات الموت ج2» بين «هاري بوتر وحجر الفيلسوف» و«جومانجي: مرحباً بكم في الأدغال»؟",
          "brief": "صدر فيلم هاري بوتر ومقدسات الموت الجزء الثاني عام 2011 بين هاري بوتر الأول (2001) وجومانجي (2017).",
          "subject": [
            "هاري بوتر ومقدسات الموت"
          ],
          "correctValue": 2011,
          "slider": {
            "mode": "between-anchors",
            "min": 2001,
            "max": 2017,
            "step": 1,
            "leftAnchor": "هاري بوتر وحجر الفيلسوف",
            "rightAnchor": "جومانجي: مرحباً بكم في الأدغال"
          },
          "readings": [
            {
              "source": "en.wikipedia.org",
              "quote": "Harry Potter and the Philosopher's Stone was released in November 2001."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "Jumanji: Welcome to the Jungle was released in December 2017."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "Harry Potter and the Deathly Hallows – Part 2 was released in July 2011."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "mt-fn-hobbit-2012",
          "variant": "between-movies",
          "prompt": "وين يقع فيلم «الهوبيت: رحلة غير متوقعة» بين «هاري بوتر وحجر الفيلسوف» و«جومانجي: مرحباً بكم في الأدغال»؟",
          "brief": "صدر فيلم The Hobbit: An Unexpected Journey عام 2012 بين هاري بوتر الأول (2001) وجومانجي (2017).",
          "subject": [
            "الهوبيت",
            "The Hobbit"
          ],
          "correctValue": 2012,
          "slider": {
            "mode": "between-anchors",
            "min": 2001,
            "max": 2017,
            "step": 1,
            "leftAnchor": "هاري بوتر وحجر الفيلسوف",
            "rightAnchor": "جومانجي: مرحباً بكم في الأدغال"
          },
          "readings": [
            {
              "source": "en.wikipedia.org",
              "quote": "Harry Potter and the Philosopher's Stone was released in November 2001."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "Jumanji: Welcome to the Jungle was released in December 2017."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "The Hobbit: An Unexpected Journey was released in December 2012."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "mt-fn-fantastic-beasts-2016",
          "variant": "between-movies",
          "prompt": "وين يقع فيلم «الوحوش المذهلة وأين تجدها» (الأول) بين «هاري بوتر وحجر الفيلسوف» و«جومانجي: مرحباً بكم في الأدغال»؟",
          "brief": "صدر فيلم Fantastic Beasts and Where to Find Them عام 2016 بين هاري بوتر الأول (2001) وجومانجي (2017).",
          "subject": [
            "الوحوش المذهلة",
            "Fantastic Beasts"
          ],
          "correctValue": 2016,
          "slider": {
            "mode": "between-anchors",
            "min": 2001,
            "max": 2017,
            "step": 1,
            "leftAnchor": "هاري بوتر وحجر الفيلسوف",
            "rightAnchor": "جومانجي: مرحباً بكم في الأدغال"
          },
          "readings": [
            {
              "source": "en.wikipedia.org",
              "quote": "Harry Potter and the Philosopher's Stone was released in November 2001."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "Jumanji: Welcome to the Jungle was released in December 2017."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "Fantastic Beasts and Where to Find Them was released in November 2016."
            }
          ],
          "difficulty": "medium"
        }
      ]
    },
    {
      "familyKey": "voice-mimic",
      "name": "تقليد الصوت",
      "description": "جملة أو صرخة أيقونية من أفلام الفانتازيا والسحر (هاري بوتر، سيد الخواتم والهوبيت، قراصنة الكاريبي، نارنيا، جومانجي) مدتها 3–4 ثوانٍ، ويقلّدها اللاعبون بالتسجيل ويحكم الذكاء الاصطناعي الأقرب للنبرة والكلمات (0–100%). جملة يعرفها الكل، مو حوار عادي. المقطع من مصدر مسجّل.",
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
      "description": "صورة وجه بطل أو شرير أيقوني من أفلام الفانتازيا والسحر (هاري بوتر، سيد الخواتم والهوبيت، قراصنة الكاريبي، نارنيا، جومانجي)، والجواب اسم الشخصية. الصورة بدون أي كتابة تذكر الاسم.",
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
      "description": "صورة سلاح أو مركبة أو أداة أيقونية من أفلام الفانتازيا والسحر (هاري بوتر، سيد الخواتم والهوبيت، قراصنة الكاريبي، نارنيا، جومانجي): أداة سحرية أو سلاح أو قطعة أثرية (العصا الكبرى، الخاتم الواحد، بوصلة جاك سبارو، لعبة جومانجي). الجواب اسم الغرض، والصورة بدون كتابة تكشفه.",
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
          "key": "bq-fn-lotr-precious",
          "variant": "missing-word",
          "cardText": "My ____",
          "brief": "«سيد الخواتم» (غولوم). نص البطاقة (cardText) حرفيًا: «My ____». والجواب «precious». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "سيد الخواتم",
            "غولوم"
          ],
          "readings": [
            {
              "source": "imdb.com",
              "quote": "Gollum: My precious — The Lord of the Rings."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "My precious is Gollum's famous catchphrase in The Lord of the Rings."
            }
          ],
          "accepted": [
            "precious",
            "بريشس",
            "ثميني"
          ],
          "difficulty": "easy"
        },
        {
          "key": "bq-fn-lotr-not-pass",
          "variant": "missing-word",
          "cardText": "You shall not ____",
          "brief": "«سيد الخواتم: رفقة الخاتم» (غاندالف). نص البطاقة (cardText) حرفيًا: «You shall not ____». والجواب «pass». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "سيد الخواتم",
            "غاندالف"
          ],
          "readings": [
            {
              "source": "imdb.com",
              "quote": "Gandalf: You shall not pass! — The Fellowship of the Ring (2001)."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "You shall not pass — Gandalf in The Lord of the Rings."
            }
          ],
          "accepted": [
            "pass",
            "تمر"
          ],
          "difficulty": "easy"
        },
        {
          "key": "bq-fn-hp-wizard",
          "variant": "missing-word",
          "cardText": "You're a ____, Harry",
          "brief": "«هاري بوتر وحجر الفيلسوف» (هاغريد). نص البطاقة (cardText) حرفيًا: «You're a ____, Harry». والجواب «wizard». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "هاري بوتر",
            "هاغريد"
          ],
          "readings": [
            {
              "source": "imdb.com",
              "quote": "Hagrid: You're a wizard, Harry — Philosopher's Stone (2001)."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "You're a wizard, Harry — iconic line from Harry Potter."
            }
          ],
          "accepted": [
            "wizard",
            "ساحر"
          ],
          "difficulty": "easy"
        },
        {
          "key": "bq-fn-hp-after-all-this-time",
          "variant": "missing-word",
          "cardText": "After all this time? ____",
          "brief": "«هاري بوتر ومقدسات الموت ج2» (سنيب). نص البطاقة (cardText) حرفيًا: «After all this time? ____». والجواب «Always». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "هاري بوتر",
            "سنيب"
          ],
          "readings": [
            {
              "source": "imdb.com",
              "quote": "Dumbledore: After all this time? Snape: Always."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "Always — Severus Snape's famous line in Harry Potter."
            }
          ],
          "accepted": [
            "Always",
            "دائماً"
          ],
          "difficulty": "easy"
        },
        {
          "key": "bq-fn-pirates-captain",
          "variant": "missing-word",
          "cardText": "Captain Jack ____",
          "brief": "«قراصنة الكاريبي». نص البطاقة (cardText) حرفيًا: «Captain Jack ____». والجواب «Sparrow». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "قراصنة الكاريبي",
            "جاك سبارو"
          ],
          "readings": [
            {
              "source": "imdb.com",
              "quote": "Captain Jack Sparrow — Pirates of the Caribbean."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "Jack Sparrow insists on being called Captain Jack Sparrow."
            }
          ],
          "accepted": [
            "Sparrow",
            "سبارو"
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
          "key": "bq-fn-lotr-one-ring",
          "variant": "name-the-movie",
          "cardText": "One ring to rule",
          "brief": "«سيد الخواتم». نص البطاقة (cardText) حرفيًا: «One ring to rule». والجواب «سيد الخواتم». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "سيد الخواتم",
            "The Lord of the Rings"
          ],
          "readings": [
            {
              "source": "imdb.com",
              "quote": "One Ring to rule them all — The Lord of the Rings."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "One Ring to rule them all — opening verse of The Lord of the Rings."
            }
          ],
          "accepted": [
            "سيد الخواتم",
            "The Lord of the Rings",
            "لورد اوف ذا رينقز"
          ],
          "difficulty": "easy"
        },
        {
          "key": "bq-fn-hp-expecto",
          "variant": "name-the-movie",
          "cardText": "Expecto Patronum",
          "brief": "«هاري بوتر». نص البطاقة (cardText) حرفيًا: «Expecto Patronum». والجواب «هاري بوتر». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "هاري بوتر",
            "Harry Potter"
          ],
          "readings": [
            {
              "source": "imdb.com",
              "quote": "Expecto Patronum! — Harry Potter and the Prisoner of Azkaban."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "Expecto Patronum is the Patronus Charm in Harry Potter."
            }
          ],
          "accepted": [
            "هاري بوتر",
            "Harry Potter"
          ],
          "difficulty": "easy"
        },
        {
          "key": "bq-fn-pirates-jar-of-dirt",
          "variant": "name-the-movie",
          "cardText": "jar of dirt",
          "brief": "«قراصنة الكاريبي». نص البطاقة (cardText) حرفيًا: «jar of dirt». والجواب «قراصنة الكاريبي». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "قراصنة الكاريبي",
            "Pirates of the Caribbean"
          ],
          "readings": [
            {
              "source": "imdb.com",
              "quote": "I've got a jar of dirt! — Pirates of the Caribbean: Dead Man's Chest."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "Jack Sparrow's 'jar of dirt' line in Pirates of the Caribbean."
            }
          ],
          "accepted": [
            "قراصنة الكاريبي",
            "Pirates of the Caribbean"
          ],
          "difficulty": "easy"
        },
        {
          "key": "bq-fn-narnia-wardrobe",
          "variant": "name-the-movie",
          "cardText": "For Aslan!",
          "brief": "«سجلات نارنيا». نص البطاقة (cardText) حرفيًا: «For Aslan!». والجواب «نارنيا». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "نارنيا",
            "Narnia"
          ],
          "readings": [
            {
              "source": "imdb.com",
              "quote": "Peter: For Narnia, and for Aslan! — The Chronicles of Narnia."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "Aslan is the Great Lion of The Chronicles of Narnia."
            }
          ],
          "accepted": [
            "نارنيا",
            "سجلات نارنيا",
            "Narnia"
          ],
          "difficulty": "medium"
        },
        {
          "key": "bq-fn-hp-mischief",
          "variant": "name-the-movie",
          "cardText": "Mischief managed",
          "brief": "«هاري بوتر». نص البطاقة (cardText) حرفيًا: «Mischief managed». والجواب «هاري بوتر». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "هاري بوتر",
            "Harry Potter"
          ],
          "readings": [
            {
              "source": "imdb.com",
              "quote": "Mischief managed — The Marauder's Map in Harry Potter."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "Mischief managed closes the Marauder's Map in Harry Potter."
            }
          ],
          "accepted": [
            "هاري بوتر",
            "Harry Potter"
          ],
          "difficulty": "easy"
        }
      ]
    }
  ]
}
```
