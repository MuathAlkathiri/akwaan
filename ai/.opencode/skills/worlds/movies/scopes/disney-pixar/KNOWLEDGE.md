# Scope Knowledge Profile: disney-pixar

## Identity / Boundaries
Defines exactly what belongs in disney-pixar and what crosses into other scopes.

## Experience-Native Knowledge
What fans of disney-pixar know from playing/watching, not from reading wikis.

## Strong Content Territories
Strong: Iconic quotes, signature props, visual cinematography.

## Weak / Boring Territories
Weak: Box office numbers and exact release years.

## Evidence Opportunities
Where to find the best IMAGE / AUDIO / TEXT for disney-pixar.

## Terminology / Aliases
Canonical names and acceptable variants for disney-pixar.

## Ambiguity Traps
Common pitfalls (e.g., remakes, reboots, localized names) specific to disney-pixar.

## Scope-Specific Taste
Questions must feel like a satisfying disney-pixar moment.

### Legacy Taxonomy Data:
# Disney & Pixar Knowledge

## Identity and Vocabulary

Durable sets include flagship films and franchises, their heroes and villains,
iconic locations, signature objects, and famous moments.

## Safe Entity Sets

- Heroes and protagonists (Simba, Elsa and Anna, Woody and Buzz, Nemo and
  Marlin, Aladdin, Moana, Mr. Incredible, Miguel, Lightning McQueen).
- Villains (Scar, Ursula, Jafar, Maleficent, Syndrome, Gaston, Mother
  Gothel, Sid).
- Films and franchises (The Lion King, Frozen, Toy Story, Finding Nemo,
  The Little Mermaid, Aladdin, The Incredibles, Moana, Coco, Up, Monsters
  Inc.).
- Locations and objects (Pride Lands, Arendelle, Andy's Room, the Nautilus
  free swim, the Magic Carpet, the Genie's lamp, Radiator Springs, the red
  balloon).
- Songs as context (Circle of Life, Let It Go, Under the Sea, A Whole New
  World, Hakuna Matata).

## Stable Classifications

Character-to-film, villain-to-film, and object-to-film associations are
deterministic and safe.

## Ambiguity and Sources

Franchise cross-overs and song-lyric details are high risk. Keep answer
families spread across franchises so no single film dominates a pool. Prefer
the animated features as primary. Arabic fandom spellings must match
established usage.

## Films in this Scope

كل فيلم هنا يُسأل في سكوب **ديزني وبيكسار** بس، وما ينسأل في أي سكوب ثاني من عالم الأفلام.

```akwaan-films
{
  "scope": "movies.disney-pixar",
  "films": [
    "The Lion King",
    "Aladdin",
    "Beauty and the Beast",
    "Mulan",
    "Tarzan",
    "Frozen",
    "Tangled",
    "Moana",
    "Zootopia",
    "Toy Story",
    "Monsters, Inc.",
    "Finding Nemo",
    "The Incredibles",
    "Cars",
    "Ratatouille",
    "Up",
    "Inside Out",
    "Coco"
  ]
}
```

## Machine-Readable Family Catalog

عوائل سكوب **ديزني وبيكسار (`movies.disney-pixar`)** على لوح عالم الأفلام: القطها (التوقيع) واقرأ خصمك ومين أقرب والقنبلة. اختيارات المالك 2026-12-14: القنبلة خمس عوائل (صورة «وش اسم الفيلم؟» من قرار 2026-12-11، والوجه، والغرض، وبطاقتين نصيتين)، واقرأ خصمك خمس عوائل. البطاقتين النصيتين موقوفتين لين يجي بنكهم المتحقق. مقاطع تقليد الصوت من يوتيوب (`audioSource: game-youtube`): المراجع يختار المقطع وثانية البداية.

```akwaan-families
{
  "version": 1,
  "scope": "movies.disney-pixar",
  "audioSource": "game-youtube",
  "families": [
    {
      "familyKey": "five-clue-movie-ladder",
      "name": "خمسة أدلة على الفيلم",
      "description": "فيلم من أفلام الأنيميشن من ديزني وبيكسار بخمسة أدلة متدرجة (5→1 نقاط): الأول تفصيلة يعرفها المتابع بس، والأخير وصف واضح. كل دليل 8 كلمات أو أقل، ولا كلمة من اسم الفيلم في الأدلة 1–4، وصورة وحدة على الأكثر (الأفضل في الدليل 4). الجواب اسم الفيلم: العنوان العربي اللي يعرفه اللاعبون أول، ثم الإنجليزي، ثم كل كتابة معقولة. بدون حرق: لا موت متأخر ولا كشف هوية ولا نهاية فيلم. المحرك ما يولّد القطها للحين؛ عناصرها تنضاف يدويًا.",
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
      "description": "مشهد حقيقي معروف من أفلام الأنيميشن من ديزني وبيكسار، والسؤال عن اللي صار فيه أو القرار اللي أخذته الشخصية. أربع خيارات، ثلاث منها معقولة لكنها غلط. بدون حرق: لا موت متأخر ولا كشف هوية ولا نهاية فيلم.",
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
      "description": "أداة أو سلاح أو قوة أو قاعدة من قواعد عالم الفيلم في أفلام الأنيميشن من ديزني وبيكسار (مثل أحجار اللانهاية، أو تعويذة، أو قاعدة من قواعد اللعبة). الجواب ثابت على الشاشة ومو تأويل.",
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
      "description": "الشخصية ومين أدّى صوتها: صوت الدبلجة المصرية اللي يعرفه الجمهور، أو الصوت الإنجليزي الأصلي. الأسماء بالصيغة المعروفة.",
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
          "key": "arabic-dub-voice",
          "name": "صوت الدبلجة",
          "brief": "مين أدّى صوت الشخصية في الدبلجة المصرية"
        },
        {
          "key": "original-voice",
          "name": "الصوت الأصلي",
          "brief": "مين أدّى صوت الشخصية بالإنجليزي"
        }
      ],
      "capacity": 100
    },
    {
      "familyKey": "odd-movie-out",
      "name": "الفيلم الدخيل",
      "description": "أربعة أفلام، ثلاثة منها من نفس الاستوديو (ديزني أو بيكسار) أو يشتركون في صفة واضحة، وواحد دخيل. الصفة ثابتة ومتفق عليها.",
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
      "description": "تُعرض لقطة أصلية من الفيلم فيها القطعة المطلوبة بالألوان 3 ثوانٍ ثم تتحول أبيض وأسود، ويختار اللاعبون درجة لونها على دائرة الألوان 0..360°. القطعة: لون مميز لشخصية أو غرض (فستان، شعر، فرو، سيارة، مثل فستان إلسا أو سيارة ماكوين). ممنوع الأسود والأبيض والرمادي والبني الباهت، وممنوع ذكر اسم اللون في السؤال، وما يكون في السكوب أكثر من سؤال أحمر واحد. الصورة يجيبها المحرك، لا رسمة ولا جسم عام، والسؤال يسمّي القطعة في الصورة. المحرك يقيس درجة اللون من الصورة المجلوبة (D-134).",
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
      "description": "موضع فيلم من أفلام الأنيميشن من ديزني وبيكسار على خط زمني بين فيلمين أيقونيين من السكوب (مثل «The Lion King» و«Coco»)، بدون أي سنة أو رقم في السؤال: «وين يقع فيلم [X] بين [فيلم قديم] و[فيلم حديث]؟». سنة صدور الفيلم ثابتة ومتفق عليها، ويقع بين المرساتين بوضوح وبعيد عن منتصف الخط. ممنوع صياغة «قبل/بعد مباشرة» (D-134).",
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
          "key": "mt-dp-toy-story-1995",
          "variant": "between-movies",
          "prompt": "وين يقع فيلم «حكاية لعبة» (Toy Story الأول) بين «الأسد الملك» (الأنيميشن) و«Inside Out 2»؟",
          "brief": "صدر فيلم Toy Story عام 1995 بين الأسد الملك (1994) وInside Out 2 (2024).",
          "subject": [
            "حكاية لعبة",
            "Toy Story"
          ],
          "correctValue": 1995,
          "slider": {
            "mode": "between-anchors",
            "min": 1994,
            "max": 2024,
            "step": 1,
            "leftAnchor": "الأسد الملك (الأصلي)",
            "rightAnchor": "Inside Out 2"
          },
          "readings": [
            {
              "source": "en.wikipedia.org",
              "quote": "The Lion King was released in June 1994."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "Inside Out 2 was released in June 2024."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "Toy Story was released in November 1995."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "mt-dp-monsters-inc-2001",
          "variant": "between-movies",
          "prompt": "وين يقع فيلم «شركة المرعبين المحدودة» (Monsters, Inc.) بين «الأسد الملك» (الأصلي) و«Inside Out 2»؟",
          "brief": "صدر فيلم Monsters, Inc. عام 2001 بين الأسد الملك (1994) وInside Out 2 (2024).",
          "subject": [
            "شركة المرعبين المحدودة",
            "Monsters, Inc."
          ],
          "correctValue": 2001,
          "slider": {
            "mode": "between-anchors",
            "min": 1994,
            "max": 2024,
            "step": 1,
            "leftAnchor": "الأسد الملك (الأصلي)",
            "rightAnchor": "Inside Out 2"
          },
          "readings": [
            {
              "source": "en.wikipedia.org",
              "quote": "The Lion King was released in June 1994."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "Inside Out 2 was released in June 2024."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "Monsters, Inc. was released in November 2001."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "mt-dp-finding-nemo-2003",
          "variant": "between-movies",
          "prompt": "وين يقع فيلم «البحث عن نيمو» (Finding Nemo) بين «الأسد الملك» (الأصلي) و«Inside Out 2»؟",
          "brief": "صدر فيلم Finding Nemo عام 2003 بين الأسد الملك (1994) وInside Out 2 (2024).",
          "subject": [
            "البحث عن نيمو",
            "Finding Nemo"
          ],
          "correctValue": 2003,
          "slider": {
            "mode": "between-anchors",
            "min": 1994,
            "max": 2024,
            "step": 1,
            "leftAnchor": "الأسد الملك (الأصلي)",
            "rightAnchor": "Inside Out 2"
          },
          "readings": [
            {
              "source": "en.wikipedia.org",
              "quote": "The Lion King was released in June 1994."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "Inside Out 2 was released in June 2024."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "Finding Nemo was released in May 2003."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "mt-dp-frozen-2013",
          "variant": "between-movies",
          "prompt": "وين يقع فيلم «فروزن» (Frozen الأول) بين «الأسد الملك» (الأصلي) و«Inside Out 2»؟",
          "brief": "صدر فيلم Frozen عام 2013 بين الأسد الملك (1994) وInside Out 2 (2024).",
          "subject": [
            "فروزن",
            "Frozen"
          ],
          "correctValue": 2013,
          "slider": {
            "mode": "between-anchors",
            "min": 1994,
            "max": 2024,
            "step": 1,
            "leftAnchor": "الأسد الملك (الأصلي)",
            "rightAnchor": "Inside Out 2"
          },
          "readings": [
            {
              "source": "en.wikipedia.org",
              "quote": "The Lion King was released in June 1994."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "Inside Out 2 was released in June 2024."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "Frozen was released in November 2013."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "mt-dp-coco-2017",
          "variant": "between-movies",
          "prompt": "وين يقع فيلم «كوكو» (Coco) بين «الأسد الملك» (الأصلي) و«Inside Out 2»؟",
          "brief": "صدر فيلم Coco عام 2017 بين الأسد الملك (1994) وInside Out 2 (2024).",
          "subject": [
            "كوكو",
            "Coco"
          ],
          "correctValue": 2017,
          "slider": {
            "mode": "between-anchors",
            "min": 1994,
            "max": 2024,
            "step": 1,
            "leftAnchor": "الأسد الملك (الأصلي)",
            "rightAnchor": "Inside Out 2"
          },
          "readings": [
            {
              "source": "en.wikipedia.org",
              "quote": "The Lion King was released in June 1994."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "Inside Out 2 was released in June 2024."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "Coco was released in November 2017."
            }
          ],
          "difficulty": "easy"
        }
      ]
    },
    {
      "familyKey": "voice-mimic",
      "name": "تقليد الصوت",
      "description": "جملة أو صرخة أيقونية من أفلام الأنيميشن من ديزني وبيكسار مدتها 3–4 ثوانٍ، ويقلّدها اللاعبون بالتسجيل ويحكم الذكاء الاصطناعي الأقرب للنبرة والكلمات (0–100%). جملة يعرفها الكل، مو حوار عادي. المقطع من مصدر مسجّل.",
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
      "description": "صورة وجه بطل أو شرير أيقوني من أفلام الأنيميشن من ديزني وبيكسار، والجواب اسم الشخصية. الصورة بدون أي كتابة تذكر الاسم.",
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
      "description": "صورة سلاح أو مركبة أو أداة أيقونية من أفلام الأنيميشن من ديزني وبيكسار: غرض أو أداة أو مركبة أيقونية (مصباح علاء الدين، سيارة ماكوين، بيت «Up» بالبالونات، قبعة وودي). الجواب اسم الغرض، والصورة بدون كتابة تكشفه.",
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
      "description": "بطاقة نصية يرسمها المحرك (D-140): جملة مشهورة من فيلم وكلمة وحدة منها مخفية، واللاعب يكتبها. جمل الدبلجة المصرية اللي تربّى عليها الجمهور، أو الأصل الإنجليزي للأفلام اللي ما انعرفت بالدبلجة. السؤال «وش الكلمة الناقصة؟» والجملة في `cardText` والكلمة المخفية مكتوبة ____ مرة وحدة. الحد (D-141): 6 كلمات أو أقل مع الفراغ. الكلمة المخفية ما لها بديل يركب على المعنى، وما تكون من اسم الفيلم.",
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
          "key": "bq-dp-toystory-infinity",
          "variant": "missing-word",
          "cardText": "إلى اللانهائية وما ____",
          "brief": "«حكاية لعبة» (باز يطير). نص البطاقة (cardText) حرفيًا: «إلى اللانهائية وما ____». والجواب «بعدها». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "حكاية لعبة",
            "باز يطير"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "quote": "مقولة باز يطير الشهيرة: إلى اللانهائية وما بعدها!"
            },
            {
              "source": "imdb.com",
              "quote": "Buzz Lightyear: To infinity and beyond! — Toy Story."
            }
          ],
          "accepted": [
            "بعدها"
          ],
          "difficulty": "easy"
        },
        {
          "key": "bq-dp-lionking-hakuna",
          "variant": "missing-word",
          "cardText": "هاكونا ____ حكمة نغمها لذيذ",
          "brief": "«الأسد الملك» (تيمون وبومبا). نص البطاقة (cardText) حرفيًا: «هاكونا ____ حكمة نغمها لذيذ». والجواب «ماتاتا». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "الأسد الملك",
            "تيمون وبومبا"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "quote": "هاكونا ماتاتا حكمة نغمها لذيذ — الأسد الملك."
            },
            {
              "source": "youtube.com",
              "quote": "هاكونا ماتاتا حكمة نغمها لذيذ — ديزني بالعربي."
            }
          ],
          "accepted": [
            "ماتاتا"
          ],
          "difficulty": "easy"
        },
        {
          "key": "bq-dp-cars-speed",
          "variant": "missing-word",
          "cardText": "أنا ____",
          "brief": "«سيارات» (برق بنزين / لايتنينغ ماكوين). نص البطاقة (cardText) حرفيًا: «أنا ____». والجواب «السرعة». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "سيارات",
            "برق بنزين"
          ],
          "readings": [
            {
              "source": "imdb.com",
              "quote": "Lightning McQueen: Speed. I am speed. — Cars (2006)."
            },
            {
              "source": "youtube.com",
              "quote": "برق بنزين: أنا السرعة — فيلم سيارات ديزني بالعربي."
            }
          ],
          "accepted": [
            "السرعة",
            "speed"
          ],
          "difficulty": "easy"
        },
        {
          "key": "bq-dp-frozen-let-it-go",
          "variant": "missing-word",
          "cardText": "أطلقي ____",
          "brief": "«فروزن» (إلسا). نص البطاقة (cardText) حرفيًا: «أطلقي ____». والجواب «سرك». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "فروزن",
            "إلسا"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "quote": "أغنية إلسا بالعربية: أطلقي سرك — ملكة الثلج (Frozen)."
            },
            {
              "source": "youtube.com",
              "quote": "أطلقي سرك لن أعود — ديزني بالعربي."
            }
          ],
          "accepted": [
            "سرك"
          ],
          "difficulty": "easy"
        },
        {
          "key": "bq-dp-nemo-just-keep",
          "variant": "missing-word",
          "cardText": "Just keep ____",
          "brief": "«البحث عن نيمو» (دوري). نص البطاقة (cardText) حرفيًا: «Just keep ____». والجواب «swimming». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "البحث عن نيمو",
            "دوري"
          ],
          "readings": [
            {
              "source": "imdb.com",
              "quote": "Dory: Just keep swimming — Finding Nemo (2003)."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "Dory's catchphrase in Finding Nemo is 'Just keep swimming'."
            }
          ],
          "accepted": [
            "swimming"
          ],
          "difficulty": "easy"
        }
      ]
    },
    {
      "familyKey": "quote-to-movie",
      "name": "من أي فيلم؟",
      "description": "بطاقة نصية يرسمها المحرك (D-140): 4 كلمات أو أقل من جملة مشهورة، واللاعب يكتب اسم الفيلم. جمل الدبلجة المصرية اللي تربّى عليها الجمهور، أو الأصل الإنجليزي للأفلام اللي ما انعرفت بالدبلجة. السؤال «من أي فيلم هالمقولة؟» والجملة في `cardText`، والجملة ما فيها اسم الفيلم ولا اسم شخصية يكشفه (D-141).",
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
          "key": "bq-dp-monsters-shalabi",
          "variant": "name-the-movie",
          "cardText": "شلبي سوليفان",
          "brief": "«شركة المرعبين المحدودة». نص البطاقة (cardText) حرفيًا: «شلبي سوليفان». والجواب «شركة المرعبين المحدودة». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "شركة المرعبين المحدودة",
            "مارد وشوشني"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "quote": "شلبي سوليفان ومارد وشوشني في فيلم شركة المرعبين المحدودة."
            },
            {
              "source": "youtube.com",
              "quote": "شلبي سوليفان — شركة المرعبين المحدودة ديزني بالعربي."
            }
          ],
          "accepted": [
            "شركة المرعبين المحدودة",
            "شركة المرعبين",
            "Monsters Inc"
          ],
          "difficulty": "easy"
        },
        {
          "key": "bq-dp-ratatouille-cook",
          "variant": "name-the-movie",
          "cardText": "الكل يقدر يطبخ",
          "brief": "«الفأر الطباخ» (راتاتوي). نص البطاقة (cardText) حرفيًا: «الكل يقدر يطبخ». والجواب «الفأر الطباخ». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "الفأر الطباخ",
            "راتاتوي"
          ],
          "readings": [
            {
              "source": "imdb.com",
              "quote": "Chef Gusteau: Anyone can cook — Ratatouille (2007)."
            },
            {
              "source": "youtube.com",
              "quote": "الكل يقدر يطبخ — الفأر الطباخ ديزني بالعربي."
            }
          ],
          "accepted": [
            "الفأر الطباخ",
            "راتاتوي",
            "Ratatouille"
          ],
          "difficulty": "easy"
        },
        {
          "key": "bq-dp-lionking-scar",
          "variant": "name-the-movie",
          "cardText": "عاش الملك",
          "brief": "«الأسد الملك». نص البطاقة (cardText) حرفيًا: «عاش الملك». والجواب «الأسد الملك». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "الأسد الملك",
            "سكار"
          ],
          "readings": [
            {
              "source": "imdb.com",
              "quote": "Scar: Long live the king — The Lion King (1994)."
            },
            {
              "source": "youtube.com",
              "quote": "سكار: عاش الملك — الأسد الملك ديزني بالعربي."
            }
          ],
          "accepted": [
            "الأسد الملك",
            "The Lion King",
            "لايون كينج"
          ],
          "difficulty": "easy"
        },
        {
          "key": "bq-dp-aladdin-genie",
          "variant": "name-the-movie",
          "cardText": "شبيك لبيك",
          "brief": "«علاء الدين». نص البطاقة (cardText) حرفيًا: «شبيك لبيك». والجواب «علاء الدين». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "علاء الدين",
            "الجني"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "quote": "الجني في فيلم علاء الدين لديزني."
            },
            {
              "source": "youtube.com",
              "quote": "شبيك لبيك — الجني في علاء الدين ديزني بالعربي."
            }
          ],
          "accepted": [
            "علاء الدين",
            "Aladdin"
          ],
          "difficulty": "easy"
        },
        {
          "key": "bq-dp-toystory-snake",
          "variant": "name-the-movie",
          "cardText": "في تعبان في جزمتي",
          "brief": "«حكاية لعبة». نص البطاقة (cardText) حرفيًا: «في تعبان في جزمتي». والجواب «حكاية لعبة». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "حكاية لعبة",
            "وودي"
          ],
          "readings": [
            {
              "source": "imdb.com",
              "quote": "Woody: There's a snake in my boot! — Toy Story (1995)."
            },
            {
              "source": "youtube.com",
              "quote": "وودي: في تعبان في جزمتي — حكاية لعبة ديزني بالعربي."
            }
          ],
          "accepted": [
            "حكاية لعبة",
            "Toy Story",
            "توي ستوري"
          ],
          "difficulty": "easy"
        }
      ]
    }
  ]
}
```
