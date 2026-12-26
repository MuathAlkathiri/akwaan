# Scope Knowledge Profile: north-america

## Identity / Boundaries
«أمريكا الشمالية». تمثال الحرية، هوليوود، شلالات نياجارا، البيت الأبيض، ديزني.
See SCOPE.md for the countries.

## Strong Content Territories
- دولة كاملة تعرفها عائلة سعودية من السفر أو الأكل أو الكورة أو المسلسلات، وفيها معلم واضح للصورة.
- الدول المشهورة جداً تُسأل بمعلم واحد محدد فيها: أمريكا، كندا.
- صورة فيها أشياء تنوصف: شكل غريب، ألوان، ناس يسوون شي، أكل، جو.

## Weak / Boring Territories
- مكان ما يعرفه إلا محب جغرافيا.
- منطقة واسعة داخل دولة (صحراء، ساحل، سلسلة جبال): الجواب يا الدولة كلها يا نقطة وحدة.
- صورة عامة (شارع، غابة، شاطئ) ما تفرق عن غيرها.

## Ambiguity Traps
- Hawaii is outside the frame.
- Niagara sits on a border: use the Canadian or the American viewpoint by name.
- A sign that is itself the landmark (Hollywood, Las Vegas) names the place, so its photo fails.
- Two landmarks closer than 300 km are one pin; the checker refuses the pair.

## Families
`traveller-place` draws from the Scope's places list, and `accent-mimic` waits for clips.
The others are the lists in
`content-sources/world/`, written here by `ai/scripts/build_country_families.py`: a question is
changed in its list, then the script is run again.

| Family | Name | رسالة من المسافر | اقرأ خصمك | مين أقرب | القنبلة | Answer modes | Status |
|---|---|---|---|---|---|---|---|
| `traveller-place` | مكان المسافر | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | travel_call | active |
| `country-capital` | وش العاصمة؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `country-borders` | وش حدودها؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `country-phrase` | جملة من عندهم | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `landmark-place` | وين يقع؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `country-numbers` | أرقام الدولة | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | active |
| `country-line` | على الخط | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | active |
| `country-colour-recall` | تذكّر اللون | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | active |
| `country-currency` | عملة الدولة | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | match | active |
| `country-flag` | علم الدولة | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | match | active |
| `accent-mimic` | قلّد لهجتهم | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | paused |

## Machine-Readable Family Catalog

```akwaan-families
{
  "version": 1,
  "scope": "world.north-america",
  "families": [
    {
      "familyKey": "traveller-place",
      "name": "مكان المسافر",
      "description": "مكان واحد من قائمة السكوب (content-sources/world/north-america/places.json): دولة كاملة، أو معلم في دولة مشهورة جداً. المحرك يختار المكان. السجل الجاهز (فيه clues) كلامه مكتوب ومصدره معه، وما يُسأل عنه أي موديل. وغيره يكتب له الموديل ثلاث تلميحات من مقالة المكان والكلمات الممنوعة، ولا يختار مكان ولا نقطة. الصورة حقيقية ورخصتها مكتوبة. الزوايا: مكان تعرفه العائلة من السفر أو الأفلام أو المقاطع.",
      "playerSolve": "واحد يشوف الصورة ويوصفها بدون الكلمات الممنوعة، والفريق يحط الدبوس على الخريطة.",
      "modality": "image",
      "evidenceType": "image",
      "scalability": "MEDIUM",
      "mechanicFit": {
        "travel-call": "EXCELLENT",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "travel_call"
      ],
      "status": "active",
      "capacity": 19
    },
    {
      "familyKey": "country-capital",
      "name": "وش العاصمة؟",
      "description": "سؤال مباشر عن عاصمة دولة معروفة. الخيارات الغلط مدن أشهر من العاصمة أو عواصم قريبة منها، ولكل واحد سبب يغري. صياغة السؤال تتنوّع من سكوب لسكوب. كل سؤال من القائمة بالحرف (content-sources/world/north-america/capitals.json)، وممنوع أي سؤال من برا القائمة.",
      "playerSolve": "يختار العاصمة بين أربع مدن يعرفها، والخصم يقرأ تردده.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "LOW",
      "mechanicFit": {
        "travel-call": "DO_NOT_FORCE",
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
          "key": "capital-of",
          "name": "عاصمة الدولة",
          "brief": "الدولة في السؤال، والجواب عاصمتها.",
          "capacity": 2
        },
        {
          "key": "which-country",
          "name": "عاصمة أي دولة؟",
          "brief": "العاصمة في السؤال، والجواب دولتها.",
          "capacity": 4
        },
        {
          "key": "is-capital",
          "name": "مين العاصمة فيهم؟",
          "brief": "أربع مدن معروفة، ووحدة بس منها عاصمة.",
          "capacity": 1
        },
        {
          "key": "not-capital",
          "name": "مين مو عاصمة؟",
          "brief": "أربع مدن معروفة، ووحدة بس منها مو عاصمة.",
          "capacity": 1
        }
      ],
      "capacity": 8,
      "bank": [
        {
          "key": "cap-ca-ottawa",
          "variant": "capital-of",
          "difficulty": "easy",
          "brief": "أوتاوا عاصمة كندا، مو تورنتو.",
          "subject": [
            "كندا",
            "Canada"
          ],
          "prompt": "وش عاصمة كندا؟",
          "options": [
            "أوتاوا",
            "تورنتو",
            "مونتريال",
            "فانكوفر"
          ],
          "reasons": [
            "أكبر مدينة وأشهرها",
            "أشهر مدينة تتكلم فرنسي",
            "مدينة سياحية معروفة"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Canada, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/north-america/ca.json",
              "quote": "Ottawa"
            }
          ]
        },
        {
          "key": "cap-us-washington",
          "variant": "capital-of",
          "difficulty": "easy",
          "brief": "واشنطن عاصمة أمريكا، مو نيويورك.",
          "subject": [
            "أمريكا",
            "United States"
          ],
          "prompt": "وش عاصمة أمريكا؟",
          "options": [
            "واشنطن",
            "نيويورك",
            "لوس أنجلوس",
            "شيكاغو"
          ],
          "reasons": [
            "أشهر مدينة في العالم",
            "مدينة هوليوود",
            "من أكبر المدن"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: United States, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/north-america/us.json",
              "quote": "Washington, D.C."
            }
          ]
        },
        {
          "key": "cap-mx-mexico-city",
          "variant": "is-capital",
          "difficulty": "easy",
          "brief": "مكسيكو سيتي عاصمة المكسيك.",
          "subject": [
            "مكسيكو سيتي",
            "Mexico City"
          ],
          "prompt": "وين العاصمة بين هالمدن؟",
          "options": [
            "مكسيكو سيتي",
            "ميامي",
            "تورنتو",
            "ساو باولو"
          ],
          "reasons": [
            "مدينة أمريكية مشهورة",
            "أكبر مدينة في كندا",
            "أكبر مدينة في البرازيل"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Mexico, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/north-america/mx.json",
              "quote": "Mexico City (Ciudad de Mexico)"
            },
            {
              "source": "CIA World Factbook archive: United States, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/north-america/us.json",
              "quote": "Washington, D.C."
            },
            {
              "source": "CIA World Factbook archive: Canada, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/north-america/ca.json",
              "quote": "Ottawa"
            },
            {
              "source": "CIA World Factbook archive: Brazil, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/south-america/br.json",
              "quote": "Bras&iacute;lia"
            }
          ]
        },
        {
          "key": "cap-cu-havana",
          "variant": "which-country",
          "difficulty": "easy",
          "brief": "هافانا عاصمة كوبا.",
          "subject": [
            "هافانا",
            "Havana"
          ],
          "prompt": "هافانا عاصمة أي دولة؟",
          "options": [
            "كوبا",
            "المكسيك",
            "جامايكا",
            "بنما"
          ],
          "reasons": [
            "بلد كبير بنفس اللغة",
            "جزيرة جنبها، وعاصمتها كينغستون",
            "بلد قريب بنفس اللغة"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Cuba, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/central-america-n-caribbean/cu.json",
              "quote": "Havana"
            },
            {
              "source": "CIA World Factbook archive: Mexico, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/north-america/mx.json",
              "quote": "Mexico City (Ciudad de Mexico)"
            },
            {
              "source": "CIA World Factbook archive: Jamaica, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/central-america-n-caribbean/jm.json",
              "quote": "Kingston"
            },
            {
              "source": "CIA World Factbook archive: Panama, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/central-america-n-caribbean/pm.json",
              "quote": "Panama City"
            }
          ]
        },
        {
          "key": "cap-mx-cancun-not",
          "variant": "not-capital",
          "difficulty": "medium",
          "brief": "كانكون مدينة سياحية في المكسيك، والعاصمة مكسيكو سيتي.",
          "subject": [
            "كانكون",
            "Cancun"
          ],
          "prompt": "أي وحدة فيهم مدينة عادية؟",
          "options": [
            "كانكون",
            "كينغستون",
            "أوتاوا",
            "سانتو دومينغو"
          ],
          "reasons": [
            "عاصمة جامايكا",
            "عاصمة كندا",
            "عاصمة الدومينيكان"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Mexico, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/north-america/mx.json",
              "quote": "Mexico City (Ciudad de Mexico)"
            },
            {
              "source": "CIA World Factbook archive: Jamaica, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/central-america-n-caribbean/jm.json",
              "quote": "Kingston"
            },
            {
              "source": "CIA World Factbook archive: Canada, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/north-america/ca.json",
              "quote": "Ottawa"
            },
            {
              "source": "CIA World Factbook archive: The Dominican, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/central-america-n-caribbean/dr.json",
              "quote": "Santo Domingo"
            }
          ],
          "tags": [
            "pair:cap-mx-cancun-not+lan-cancun",
            "pair:cap-mx-cancun-not+cap-jm-kingston"
          ]
        },
        {
          "key": "cap-jm-kingston",
          "variant": "which-country",
          "difficulty": "medium",
          "brief": "كينغستون عاصمة جامايكا.",
          "subject": [
            "كينغستون",
            "Kingston"
          ],
          "prompt": "كينغستون عاصمة أي دولة؟",
          "options": [
            "جامايكا",
            "كوبا",
            "كندا",
            "جزر البهاما"
          ],
          "reasons": [
            "جزيرة جنبها، وعاصمتها هافانا",
            "فيها مدينة بنفس الاسم",
            "جزر قريبة، وعاصمتها ناساو"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Jamaica, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/central-america-n-caribbean/jm.json",
              "quote": "Kingston"
            },
            {
              "source": "CIA World Factbook archive: Cuba, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/central-america-n-caribbean/cu.json",
              "quote": "Havana"
            },
            {
              "source": "CIA World Factbook archive: Canada, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/north-america/ca.json",
              "quote": "Ottawa"
            },
            {
              "source": "CIA World Factbook archive: The Bahamas, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/central-america-n-caribbean/bf.json",
              "quote": "Nassau"
            }
          ],
          "tags": [
            "pair:cap-mx-cancun-not+cap-jm-kingston"
          ]
        },
        {
          "key": "cap-cr-san-jose",
          "variant": "which-country",
          "difficulty": "medium",
          "brief": "سان خوسيه عاصمة كوستاريكا.",
          "subject": [
            "سان خوسيه",
            "San José"
          ],
          "prompt": "سان خوسيه عاصمة أي دولة؟",
          "options": [
            "كوستاريكا",
            "المكسيك",
            "كولومبيا",
            "بنما"
          ],
          "reasons": [
            "أكبر بلد يتكلم إسباني",
            "بلد يتكلم إسباني، وعاصمته بوغوتا",
            "جارتها، وعاصمتها بنما سيتي"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Costa Rica, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/central-america-n-caribbean/cs.json",
              "quote": "San Jos&eacute;"
            },
            {
              "source": "CIA World Factbook archive: Mexico, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/north-america/mx.json",
              "quote": "Mexico City (Ciudad de Mexico)"
            },
            {
              "source": "CIA World Factbook archive: Colombia, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/south-america/co.json",
              "quote": "Bogot&aacute;"
            },
            {
              "source": "CIA World Factbook archive: Panama, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/central-america-n-caribbean/pm.json",
              "quote": "Panama City"
            }
          ]
        },
        {
          "key": "cap-bs-nassau",
          "variant": "which-country",
          "difficulty": "hard",
          "brief": "ناساو عاصمة جزر البهاما.",
          "subject": [
            "ناساو",
            "Nassau"
          ],
          "prompt": "ناساو عاصمة أي دولة؟",
          "options": [
            "جزر البهاما",
            "جامايكا",
            "كوبا",
            "كوستاريكا"
          ],
          "reasons": [
            "جزيرة قريبة، وعاصمتها كينغستون",
            "جزيرة قريبة، وعاصمتها هافانا",
            "بلد في نفس المنطقة"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: The Bahamas, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/central-america-n-caribbean/bf.json",
              "quote": "Nassau"
            },
            {
              "source": "CIA World Factbook archive: Jamaica, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/central-america-n-caribbean/jm.json",
              "quote": "Kingston"
            },
            {
              "source": "CIA World Factbook archive: Cuba, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/central-america-n-caribbean/cu.json",
              "quote": "Havana"
            }
          ]
        }
      ]
    },
    {
      "familyKey": "country-borders",
      "name": "وش حدودها؟",
      "description": "سؤال مباشر عن مكان الدولة: مين جارتها، وعلى أي بحر، وهل هي جزيرة. بدون صورة ولا خريطة. كل سؤال من القائمة بالحرف (content-sources/world/north-america/borders.json)، وممنوع أي سؤال من برا القائمة.",
      "playerSolve": "يتخيل الخريطة ويختار الدولة الصح بين أربع.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "LOW",
      "mechanicFit": {
        "travel-call": "DO_NOT_FORCE",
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
          "key": "has-border",
          "name": "مين جارتها؟",
          "brief": "دولة وحدة من الأربع لها حدود مع الدولة اللي في السؤال.",
          "capacity": 2
        },
        {
          "key": "border-count",
          "name": "كم جارة؟",
          "brief": "كم دولة لها حدود برية مع الدولة اللي في السؤال.",
          "capacity": 1
        },
        {
          "key": "longest",
          "name": "أطول حدود",
          "brief": "أطول حدود لدولة، أو بين دولتين.",
          "capacity": 1
        },
        {
          "key": "islands",
          "name": "جزيرة",
          "brief": "دولة وحدة من الأربع جزيرة أو كلها جزر.",
          "capacity": 1
        },
        {
          "key": "same-island",
          "name": "نفس الجزيرة",
          "brief": "دولتين على جزيرة وحدة.",
          "capacity": 1
        },
        {
          "key": "links",
          "name": "تربط بينهم",
          "brief": "دولة تربط بين قارتين.",
          "capacity": 1
        }
      ],
      "capacity": 7,
      "bank": [
        {
          "key": "bor-mx-usa",
          "variant": "border-count",
          "difficulty": "easy",
          "brief": "أمريكا لها حدود برية مع دولتين: كندا والمكسيك.",
          "subject": [
            "أمريكا",
            "United States"
          ],
          "prompt": "أمريكا لها حدود برية مع كم دولة؟",
          "options": [
            "2",
            "1",
            "3",
            "4"
          ],
          "reasons": [
            "ينسى كندا أو المكسيك",
            "يزيد كوبا، وهي جزيرة",
            "يحسب دول أمريكا الوسطى"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: United States, Border countries",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/north-america/us.json",
              "quote": "Canada 8,891 km (including 2,475 km with Alaska); Mexico 3,111 km"
            }
          ],
          "tags": [
            "pair:bor-mx-usa+bor-us-ca-longest",
            "pair:bor-mx-usa+bor-ca-alaska",
            "pair:bor-mx-usa+lan-niagara"
          ]
        },
        {
          "key": "bor-jm-island",
          "variant": "islands",
          "difficulty": "easy",
          "brief": "جامايكا جزيرة في البحر الكاريبي.",
          "subject": [
            "جامايكا",
            "Jamaica"
          ],
          "prompt": "أي دولة من هذي جزيرة؟",
          "options": [
            "جامايكا",
            "كوستاريكا",
            "بنما",
            "المكسيك"
          ],
          "reasons": [
            "مشهورة بالشواطئ، بس مو جزيرة",
            "بين بحرين، بس مو جزيرة",
            "شواطئها كثيرة، بس مو جزيرة"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Jamaica, Location",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/central-america-n-caribbean/jm.json",
              "quote": "Caribbean, island in the Caribbean Sea, south of Cuba"
            },
            {
              "source": "CIA World Factbook archive: Costa Rica, Border countries",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/central-america-n-caribbean/cs.json",
              "quote": "Nicaragua 313 km; Panama 348 km"
            },
            {
              "source": "CIA World Factbook archive: Panama, Border countries",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/central-america-n-caribbean/pm.json",
              "quote": "Colombia 339 km; Costa Rica 348 km"
            },
            {
              "source": "CIA World Factbook archive: Mexico, Border countries",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/north-america/mx.json",
              "quote": "Belize 276 km; Guatemala 958 km; US 3,155 km"
            }
          ]
        },
        {
          "key": "bor-ca-alaska",
          "variant": "has-border",
          "difficulty": "easy",
          "brief": "ألاسكا ولاية أمريكية، وحدودها البرية مع كندا.",
          "subject": [
            "ألاسكا",
            "Alaska"
          ],
          "prompt": "ألاسكا لها حدود برية مع أي دولة؟",
          "options": [
            "كندا",
            "روسيا",
            "النرويج",
            "آيسلندا"
          ],
          "reasons": [
            "قبال ألاسكا، وبينهم مضيق",
            "بلد ثلج، بس في أوروبا",
            "بلد ثلج، بس جزيرة بعيدة"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Canada, Border countries",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/north-america/ca.json",
              "quote": "US 8,891 km (includes 2,475 km with Alaska)"
            }
          ],
          "tags": [
            "pair:bor-mx-usa+bor-ca-alaska",
            "pair:bor-us-ca-longest+bor-ca-alaska",
            "pair:bor-ca-alaska+lan-niagara"
          ]
        },
        {
          "key": "bor-us-ca-longest",
          "variant": "longest",
          "difficulty": "medium",
          "brief": "أطول حدود بين دولتين في العالم بين أمريكا وكندا.",
          "subject": [
            "أمريكا",
            "كندا"
          ],
          "prompt": "وش أطول حدود بين دولتين في العالم؟",
          "options": [
            "أمريكا وكندا",
            "روسيا وكازاخستان",
            "الصين وروسيا",
            "الهند والصين"
          ],
          "reasons": [
            "ثاني أطول حدود بين دولتين",
            "دولتين كبار جنب بعض",
            "دولتين كبار جنب بعض"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Canada%E2%80%93United_States_border",
              "quote": "It is the longest international border in the world by total length"
            }
          ],
          "tags": [
            "pair:bor-mx-usa+bor-us-ca-longest",
            "pair:bor-us-ca-longest+bor-ca-alaska",
            "pair:bor-us-ca-longest+lan-niagara"
          ]
        },
        {
          "key": "bor-gt-mexico",
          "variant": "has-border",
          "difficulty": "medium",
          "brief": "غواتيمالا جارة المكسيك من الجنوب.",
          "subject": [
            "غواتيمالا",
            "المكسيك"
          ],
          "prompt": "أي دولة من هذي لها حدود مع المكسيك؟",
          "options": [
            "غواتيمالا",
            "كوبا",
            "بنما",
            "كولومبيا"
          ],
          "reasons": [
            "قريبة، وبينهم بحر",
            "في نفس الجهة، بس أبعد",
            "في القارة الثانية"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Mexico, Border countries",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/north-america/mx.json",
              "quote": "Belize 276 km; Guatemala 958 km; US 3,155 km"
            }
          ]
        },
        {
          "key": "bor-do-haiti",
          "variant": "same-island",
          "difficulty": "hard",
          "brief": "الدومينيكان وهايتي في جزيرة وحدة.",
          "subject": [
            "الدومينيكان",
            "هايتي"
          ],
          "prompt": "أي دولة تشارك هايتي نفس الجزيرة؟",
          "options": [
            "الدومينيكان",
            "كوبا",
            "جامايكا",
            "جزر البهاما"
          ],
          "reasons": [
            "جزيرة لحالها، قريبة من هايتي",
            "جزيرة لحالها، قريبة من هايتي",
            "جزر لحالها شمال كوبا"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: The Dominican, Location",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/central-america-n-caribbean/dr.json",
              "quote": "Caribbean, eastern two-thirds of the island of Hispaniola, between the Caribbean Sea and the North Atlantic Ocean, east of Haiti"
            },
            {
              "source": "CIA World Factbook archive: Haiti, Location",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/central-america-n-caribbean/ha.json",
              "quote": "Caribbean, western one-third of the island of Hispaniola, between the Caribbean Sea and the North Atlantic Ocean, west of the Dominican Republic"
            }
          ]
        },
        {
          "key": "bor-pa-costa-rica-colombia",
          "variant": "links",
          "difficulty": "medium",
          "brief": "بنما تربط أمريكا الشمالية بالجنوبية.",
          "subject": [
            "بنما",
            "Panama"
          ],
          "prompt": "أي دولة تربط أمريكا الشمالية بالجنوبية؟",
          "options": [
            "بنما",
            "المكسيك",
            "كوستاريكا",
            "كولومبيا"
          ],
          "reasons": [
            "جارة أمريكا، بس بعيدة عن القارة الثانية",
            "جارة بنما من جهة الشمال",
            "جارة بنما، وهي أول القارة الجنوبية"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Isthmus_of_Panama",
              "quote": "linking North and South America. The country of Panama is located on the isthmus"
            },
            {
              "source": "CIA World Factbook archive: Panama, Location",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/central-america-n-caribbean/pm.json",
              "quote": "Central America, bordering both the Caribbean Sea and the North Pacific Ocean, between Colombia and Costa Rica"
            }
          ]
        }
      ]
    },
    {
      "familyKey": "country-phrase",
      "name": "جملة من عندهم",
      "description": "كلمة أو جملة مشهورة عن بلد واحد من الخيارات، والسؤال وين يقولونها. بدون سخرية من لهجة ولا من أحد. كل سؤال من القائمة بالحرف (content-sources/world/north-america/phrases.json)، وممنوع أي سؤال من برا القائمة.",
      "playerSolve": "يتذكر وين سمع الجملة، ويختار البلد.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "LOW",
      "mechanicFit": {
        "travel-call": "DO_NOT_FORCE",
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
          "key": "who-says",
          "name": "وين يقولونها؟",
          "brief": "الجملة في السؤال، والجواب البلد اللي يقولها.",
          "capacity": 1
        },
        {
          "key": "which-state",
          "name": "أي ولاية؟",
          "brief": "الكلمة في السؤال، والجواب الولاية المشهورة فيها.",
          "capacity": 2
        }
      ],
      "capacity": 3,
      "bank": [
        {
          "key": "phr-us-tx-howdy",
          "variant": "which-state",
          "difficulty": "easy",
          "brief": "«هاودي» ترحيب مشهور في تكساس.",
          "subject": [
            "هاودي",
            "تكساس"
          ],
          "prompt": "أي ولاية مشهورة بكلمة «هاودي»؟",
          "options": [
            "تكساس",
            "نيويورك",
            "فلوريدا",
            "واشنطن"
          ],
          "reasons": [
            "أشهر مدينة وولاية",
            "ولاية جنوبية بعد",
            "اسم يعرفه الكل من العاصمة"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Howdy",
              "quote": "commonly associated in popular culture specifically with the state of Texas"
            }
          ]
        },
        {
          "key": "phr-us-hi-aloha",
          "variant": "which-state",
          "difficulty": "easy",
          "brief": "«ألوها» تحية هاواي.",
          "subject": [
            "ألوها",
            "هاواي"
          ],
          "prompt": "أي ولاية أمريكية يقولون فيها «ألوها»؟",
          "options": [
            "هاواي",
            "كاليفورنيا",
            "فلوريدا",
            "ألاسكا"
          ],
          "reasons": [
            "ولاية شواطئ",
            "ولاية شواطئ بعد",
            "أهلها الأصليين لهم لغات"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/aloha",
              "quote": "Borrowed from Hawaiian aloha"
            },
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/aloha",
              "quote": "(chiefly Hawaii) Expressing good wishes when greeting or parting from someone; hello; goodbye."
            }
          ]
        },
        {
          "key": "phr-mx-andale",
          "variant": "who-says",
          "difficulty": "medium",
          "brief": "«أندالي» كلمة مكسيكية معناها يلا.",
          "subject": [
            "أندالي",
            "المكسيك"
          ],
          "prompt": "وين يقولون «أندالي» يعني «يلا»؟",
          "options": [
            "المكسيك",
            "إسبانيا",
            "كوبا",
            "الأرجنتين"
          ],
          "reasons": [
            "نفس اللغة، ويقولون «فاموس»",
            "نفس اللغة",
            "نفس اللغة، ويقولون «دالي»"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%C3%A1ndale",
              "quote": "(Mexico, Guatemala) hurry up! come on! let's go!"
            }
          ]
        }
      ]
    },
    {
      "familyKey": "landmark-place",
      "name": "وين يقع؟",
      "description": "صورة حقيقية لمعلم مشهور، والسؤال عن دولته أو مدينته. المحرك يجيب الصورة ويتأكد إنها المعلم نفسه وما فيها شي يكشف الجواب. اكتب في `imageSubject` اسم المعلم الإنجليزي المعروف، بدون اسم الدولة ولا المدينة إلا إذا كان جزء منه. كل سؤال من القائمة بالحرف (content-sources/world/north-america/landmarks.json)، وممنوع أي سؤال من برا القائمة.",
      "playerSolve": "يشوف الصورة ويختار وين المكان.",
      "modality": "image",
      "evidenceType": "image",
      "imageAcquisition": "retrieve",
      "photographOnly": true,
      "scalability": "LOW",
      "mechanicFit": {
        "travel-call": "DO_NOT_FORCE",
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
          "key": "country",
          "name": "في أي دولة؟",
          "brief": "المعلم في الصورة، والجواب دولته.",
          "capacity": 6
        },
        {
          "key": "city",
          "name": "في أي مدينة؟",
          "brief": "المعلم في الصورة، والجواب مدينته.",
          "capacity": 5
        },
        {
          "key": "state",
          "name": "في أي ولاية؟",
          "brief": "المعلم في الصورة، والجواب ولايته.",
          "capacity": 2
        },
        {
          "key": "between",
          "name": "بين أي دولتين؟",
          "brief": "المعلم في الصورة، وهو على حدود دولتين.",
          "capacity": 1
        }
      ],
      "capacity": 14,
      "bank": [
        {
          "key": "lan-golden-gate",
          "variant": "city",
          "difficulty": "easy",
          "brief": "جسر البوابة الذهبية في سان فرانسيسكو. لازم يبان في الصورة: the red suspension bridge؛ وما يبان: a sign, caption or flag that names the city, state or region",
          "subject": [
            "جسر البوابة الذهبية",
            "Golden Gate Bridge"
          ],
          "prompt": "جسر البوابة الذهبية في أي مدينة؟",
          "options": [
            "سان فرانسيسكو",
            "نيويورك",
            "لوس أنجلوس",
            "ميامي"
          ],
          "reasons": [
            "عندهم جسر بروكلين",
            "نفس الولاية",
            "مدينة على البحر"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Golden_Gate_Bridge",
              "quote": "The San Francisco Golden Gate Bridge is a suspension bridge"
            }
          ],
          "pictureShows": "the red suspension bridge",
          "pictureHides": [
            "a sign, caption or flag that names the city, state or region",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "lan-chateau-frontenac",
          "variant": "country",
          "difficulty": "medium",
          "brief": "فندق شاتو فرونتناك في مدينة كيبيك في كندا. لازم يبان في الصورة: the whole castle-like hotel with its tall central tower and green copper roofs؛ وما يبان: the hotel name or logo, a Canadian or Quebec flag, also not one on the roof, street signs",
          "subject": [
            "شاتو فرونتناك",
            "Château Frontenac"
          ],
          "prompt": "هالفندق في أي دولة؟",
          "options": [
            "كندا",
            "فرنسا",
            "بلجيكا",
            "سويسرا"
          ],
          "reasons": [
            "شكله قصر فرنسي",
            "بلد مباني قديمة بنفس الشكل",
            "بلد فنادق تشبه القلاع"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Ch%C3%A2teau_Frontenac",
              "quote": "The Fairmont Le Château Frontenac, commonly referred to as the Château Frontenac (French pronunciation: [ʃɑto fʁɔ̃tnak]), is a historic hotel in Quebec City, Quebec, Canada."
            }
          ],
          "pictureShows": "the whole castle-like hotel with its tall central tower and green copper roofs",
          "pictureHides": [
            "the hotel name or logo, a Canadian or Quebec flag, also not one on the roof, street signs",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "lan-moraine-lake",
          "variant": "country",
          "difficulty": "medium",
          "brief": "بحيرة مورين الزرقاء في كندا. لازم يبان في الصورة: the bright blue lake under rocky peaks؛ وما يبان: a sign, caption or flag that names the country",
          "subject": [
            "بحيرة مورين",
            "Moraine Lake"
          ],
          "prompt": "بحيرة مورين في أي دولة؟",
          "options": [
            "كندا",
            "سويسرا",
            "أمريكا",
            "النرويج"
          ],
          "reasons": [
            "بلد البحيرات والجبال",
            "جارة ونفس الجبال",
            "بلد بحيرات بين جبال"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Moraine_Lake",
              "quote": "Moraine Lake is a snow and glacially fed alpine lake in Banff National Park, 14 kilometres (8.7 mi) outside the village of Lake Louise, Alberta, Canada."
            }
          ],
          "pictureShows": "the bright blue lake under rocky peaks",
          "pictureHides": [
            "a sign, caption or flag that names the country",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "lan-niagara",
          "variant": "between",
          "difficulty": "easy",
          "brief": "شلالات نياجارا على الحدود بين أمريكا وكندا. لازم يبان في الصورة: the wide curved waterfall with mist؛ وما يبان: a sign, caption or flag that names the country",
          "subject": [
            "شلالات نياجارا",
            "Niagara Falls"
          ],
          "prompt": "شلالات نياجارا بين أي دولتين؟",
          "options": [
            "أمريكا وكندا",
            "أمريكا والمكسيك",
            "البرازيل والأرجنتين",
            "المكسيك وغواتيمالا"
          ],
          "reasons": [
            "الحدود الثانية لأمريكا",
            "بينهم شلالات إجوازو",
            "دولتين جنب بعض"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Niagara_Falls",
              "quote": "Niagara Falls is a group of three waterfalls at the southern end of Niagara Gorge, spanning the border between the Canadian province of Ontario and the U.S. state of New York"
            }
          ],
          "pictureShows": "the wide curved waterfall with mist",
          "pictureHides": [
            "a sign, caption or flag that names the country",
            "the flag of Saudi Arabia"
          ],
          "tags": [
            "pair:bor-mx-usa+lan-niagara",
            "pair:bor-us-ca-longest+lan-niagara",
            "pair:bor-ca-alaska+lan-niagara"
          ]
        },
        {
          "key": "lan-chichen-itza",
          "variant": "country",
          "difficulty": "medium",
          "brief": "هرم تشيتشن إيتزا من آثار المايا في المكسيك. لازم يبان في الصورة: the whole stepped stone pyramid with a stairway in the middle and a square room on top؛ وما يبان: a sign or ticket board with the name, a Mexican flag, souvenir stalls with writing",
          "subject": [
            "تشيتشن إيتزا",
            "Chichen Itza"
          ],
          "prompt": "هالهرم في أي دولة؟",
          "options": [
            "المكسيك",
            "بيرو",
            "غواتيمالا",
            "مصر"
          ],
          "reasons": [
            "عندهم ماتشو بيتشو",
            "عندهم أهرامات المايا بعد",
            "بلد الأهرامات"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Chichen_Itza",
              "quote": "The archeological site is located in Tinúm Municipality, Yucatán, Mexico, between the cities of Valladolid and Mérida."
            }
          ],
          "pictureShows": "the whole stepped stone pyramid with a stairway in the middle and a square room on top",
          "pictureHides": [
            "a sign or ticket board with the name, a Mexican flag, souvenir stalls with writing",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "lan-grand-canyon",
          "variant": "state",
          "difficulty": "medium",
          "brief": "قراند كانيون وادي ضخم في ولاية أريزونا. لازم يبان في الصورة: the deep red layered canyon؛ وما يبان: a sign, caption or flag that names the city, state or region",
          "subject": [
            "قراند كانيون",
            "Grand Canyon"
          ],
          "prompt": "قراند كانيون في أي ولاية؟",
          "options": [
            "أريزونا",
            "كاليفورنيا",
            "نيفادا",
            "تكساس"
          ],
          "reasons": [
            "أشهر ولاية في الغرب",
            "جارة وأغلب الرحلات تطلع منها",
            "ولاية الصحراء والكاوبوي"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Grand_Canyon",
              "quote": "The Grand Canyon is a steep-sided canyon carved by the Colorado River in Arizona, United States."
            }
          ],
          "pictureShows": "the deep red layered canyon",
          "pictureHides": [
            "a sign, caption or flag that names the city, state or region",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "lan-space-needle",
          "variant": "city",
          "difficulty": "medium",
          "brief": "برج سبيس نيدل في سياتل. لازم يبان في الصورة: the tower with a flying-saucer top؛ وما يبان: a sign, caption or flag that names the city, state or region",
          "subject": [
            "سبيس نيدل",
            "Space Needle"
          ],
          "prompt": "برج سبيس نيدل في أي مدينة؟",
          "options": [
            "سياتل",
            "تورنتو",
            "شيكاغو",
            "نيويورك"
          ],
          "reasons": [
            "عندهم برج يشبهه",
            "مدينة الأبراج",
            "أشهر مدينة أبراج"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Space_Needle",
              "quote": "The Space Needle is an observation tower in Seattle, Washington, United States."
            }
          ],
          "pictureShows": "the tower with a flying-saucer top",
          "pictureHides": [
            "a sign, caption or flag that names the city, state or region",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "lan-hollywood-sign",
          "variant": "city",
          "difficulty": "easy",
          "brief": "لوحة هوليوود فوق تل في لوس أنجلوس. لازم يبان في الصورة: the white letters on the hill؛ وما يبان: any writing other than the sign itself",
          "subject": [
            "لوحة هوليوود",
            "Hollywood Sign"
          ],
          "prompt": "لوحة هوليوود في أي مدينة؟",
          "options": [
            "لوس أنجلوس",
            "نيويورك",
            "لاس فيغاس",
            "سان فرانسيسكو"
          ],
          "reasons": [
            "أشهر مدينة أمريكية",
            "مدينة الأضواء",
            "نفس الولاية"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Hollywood_Sign",
              "quote": "The Hollywood Sign is an American landmark and cultural icon overlooking Hollywood, Los Angeles."
            }
          ],
          "pictureShows": "the white letters on the hill",
          "pictureHides": [
            "any writing other than the sign itself",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "lan-times-square",
          "variant": "city",
          "difficulty": "easy",
          "brief": "تايمز سكوير ساحة اللوحات المضيئة في نيويورك. لازم يبان في الصورة: the bright billboards and crowd؛ وما يبان: a sign, caption or flag that names the city, state or region",
          "subject": [
            "تايمز سكوير",
            "Times Square"
          ],
          "prompt": "تايمز سكوير في أي مدينة؟",
          "options": [
            "نيويورك",
            "لندن",
            "شيكاغو",
            "لاس فيغاس"
          ],
          "reasons": [
            "عندهم ساحة بيكاديللي ولوحاتها",
            "مدينة أبراج كبيرة",
            "مدينة الأضواء"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Times_Square",
              "quote": "It is formed by the junction of Broadway, Seventh Avenue, and 42nd Street in Midtown Manhattan, New York City, United States."
            }
          ],
          "pictureShows": "the bright billboards and crowd",
          "pictureHides": [
            "a sign, caption or flag that names the city, state or region",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "lan-cn-tower",
          "variant": "city",
          "difficulty": "medium",
          "brief": "برج سي إن أعلى برج في تورنتو. لازم يبان في الصورة: the very tall thin tower above the city؛ وما يبان: a sign, caption or flag that names the city, state or region",
          "subject": [
            "برج سي إن",
            "CN Tower"
          ],
          "prompt": "برج سي إن في أي مدينة؟",
          "options": [
            "تورنتو",
            "فانكوفر",
            "مونتريال",
            "سياتل"
          ],
          "reasons": [
            "أشهر مدينة كندية ثانية",
            "مدينة كندية كبيرة",
            "عندهم سبيس نيدل"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/CN_Tower",
              "quote": "is a 553.3-metre-high (1,815.3 ft) communications and observation tower in Toronto, Ontario, Canada."
            }
          ],
          "pictureShows": "the very tall thin tower above the city",
          "pictureHides": [
            "a sign, caption or flag that names the city, state or region",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "lan-yellowstone",
          "variant": "country",
          "difficulty": "easy",
          "brief": "حديقة يلوستون فيها ينابيع حارة ملونة في أمريكا. لازم يبان في الصورة: the rainbow-coloured hot spring from above؛ وما يبان: a sign, caption or flag that names the country",
          "subject": [
            "يلوستون",
            "Yellowstone National Park"
          ],
          "prompt": "حديقة يلوستون في أي دولة؟",
          "options": [
            "أمريكا",
            "كندا",
            "أستراليا",
            "نيوزيلندا"
          ],
          "reasons": [
            "جارة وفيها حدائق ودببة",
            "بلد طبيعة واسعة",
            "بلد ينابيع حارة"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Yellowstone_National_Park",
              "quote": "Yellowstone National Park is a national park of the United States located mainly in the northwest corner of the state of Wyoming, with small portions extending into Montana and Idaho."
            }
          ],
          "pictureShows": "the rainbow-coloured hot spring from above",
          "pictureHides": [
            "a sign, caption or flag that names the country",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "lan-cancun",
          "variant": "country",
          "difficulty": "medium",
          "brief": "كانكون مدينة شواطئ في المكسيك. لازم يبان في الصورة: the turquoise sea and white beach with hotels؛ وما يبان: a sign, caption or flag that names the country",
          "subject": [
            "كانكون",
            "Cancún"
          ],
          "prompt": "شواطئ كانكون في أي دولة؟",
          "options": [
            "المكسيك",
            "أمريكا",
            "كوبا",
            "البرازيل"
          ],
          "reasons": [
            "سياحها أمريكان كثير",
            "قريبة ونفس البحر",
            "بلد الشواطئ المشهورة"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Canc%C3%BAn",
              "quote": "Cancún is the most populous city in the state of Quintana Roo, located in southeast Mexico, on the northeast coast of the Yucatán Peninsula."
            }
          ],
          "pictureShows": "the turquoise sea and white beach with hotels",
          "pictureHides": [
            "a sign, caption or flag that names the country",
            "the flag of Saudi Arabia"
          ],
          "tags": [
            "pair:cap-mx-cancun-not+lan-cancun"
          ]
        },
        {
          "key": "lan-panama-canal",
          "variant": "country",
          "difficulty": "medium",
          "brief": "الصورة لقناة بنما في بنما. لازم يبان في الصورة: a big ship inside the narrow canal locks, with the lock gates or side locomotives visible؛ وما يبان: the words Panama or Miraflores on a building, ship or sign, a Panamanian flag",
          "subject": [
            "قناة بنما",
            "Panama Canal"
          ],
          "prompt": "هالقناة في أي دولة؟",
          "options": [
            "بنما",
            "مصر",
            "هولندا",
            "تركيا"
          ],
          "reasons": [
            "عندهم قناة السويس",
            "بلد القنوات",
            "عندهم مضيق إسطنبول"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Panama_Canal",
              "quote": "is an artificial 82-kilometer (51-mile) waterway in Panama that connects the Caribbean Sea in the Atlantic Ocean with the Pacific Ocean."
            }
          ],
          "pictureShows": "a big ship inside the narrow canal locks, with the lock gates or side locomotives visible",
          "pictureHides": [
            "the words Panama or Miraflores on a building, ship or sign, a Panamanian flag",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "lan-disney-world",
          "variant": "state",
          "difficulty": "medium",
          "brief": "ديزني وورلد في ولاية فلوريدا، وديزني لاند في كاليفورنيا. لازم يبان في الصورة: the blue and white fairy castle؛ وما يبان: a sign, caption or flag that names the city, state or region",
          "subject": [
            "ديزني وورلد",
            "Walt Disney World"
          ],
          "prompt": "ديزني وورلد في أي ولاية؟",
          "options": [
            "فلوريدا",
            "كاليفورنيا",
            "تكساس",
            "نيويورك"
          ],
          "reasons": [
            "فيها ديزني لاند",
            "ولاية كبيرة وفيها ملاهي",
            "أشهر ولاية للسياح"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Walt_Disney_World",
              "quote": "is an entertainment and vacation resort complex located about 20 miles (32 km) southwest of Orlando, Florida, United States."
            }
          ],
          "pictureShows": "the blue and white fairy castle",
          "pictureHides": [
            "a sign, caption or flag that names the city, state or region",
            "the flag of Saudi Arabia"
          ]
        }
      ]
    },
    {
      "familyKey": "country-numbers",
      "name": "أرقام الدولة",
      "description": "رقم مشهور عن دولة أو شي فيها، يقدر اللاعب يقرّب له بدون ما يحفظه. المؤشر ووحدته من القائمة. كل سؤال من القائمة بالحرف (content-sources/world/north-america/numbers.json)، وممنوع أي سؤال من برا القائمة.",
      "playerSolve": "يقدّر الرقم على المؤشر، والأقرب يفوز.",
      "modality": "numeric-estimation",
      "evidenceType": "none",
      "closestSliderMode": "numeric-range",
      "scalability": "LOW",
      "mechanicFit": {
        "travel-call": "DO_NOT_FORCE",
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
          "key": "count",
          "name": "كم عددها؟",
          "brief": "عدد شي معروف في الدولة.",
          "capacity": 3
        },
        {
          "key": "landmark",
          "name": "كم في المعلم؟",
          "brief": "طول معلم مشهور، أو عدد شي فيه.",
          "capacity": 5
        }
      ],
      "capacity": 8,
      "bank": [
        {
          "key": "num-us-states",
          "variant": "count",
          "difficulty": "easy",
          "brief": "في أمريكا 50 ولاية.",
          "subject": [
            "أمريكا",
            "United States"
          ],
          "prompt": "كم ولاية في أمريكا؟",
          "correctValue": 50,
          "slider": {
            "mode": "numeric-range",
            "min": 10,
            "max": 70,
            "step": 1,
            "unit": "ولاية",
            "unitPlural": "ولايات"
          },
          "readings": [
            {
              "source": "CIA World Factbook archive: United States",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/north-america/us.json",
              "quote": "50 states and 1 district"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/U.S._state",
              "quote": "each of the 50 states"
            }
          ]
        },
        {
          "key": "num-us-statue-of-liberty",
          "variant": "landmark",
          "difficulty": "medium",
          "brief": "طول تمثال الحرية مع القاعدة 93 متر، والتمثال لحاله 46.",
          "subject": [
            "تمثال الحرية",
            "Statue of Liberty"
          ],
          "prompt": "كم متر طول تمثال الحرية مع القاعدة؟",
          "correctValue": 93,
          "slider": {
            "mode": "numeric-range",
            "min": 20,
            "max": 120,
            "step": 1,
            "unit": "متر"
          },
          "readings": [
            {
              "source": "US National Park Service",
              "url": "https://www.nps.gov/stli/learn/historyculture/statue-statistics.htm",
              "quote": "Ground to tip of torch 305'1\" 92.99m"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Statue_of_Liberty",
              "quote": "From ground level to torch: 305 feet 1 inch (93 meters)"
            }
          ],
          "tags": [
            "unit:متر"
          ]
        },
        {
          "key": "num-us-white-house-rooms",
          "variant": "landmark",
          "difficulty": "medium",
          "brief": "في البيت الأبيض 132 غرفة.",
          "subject": [
            "البيت الأبيض",
            "White House"
          ],
          "prompt": "كم غرفة في البيت الأبيض؟",
          "correctValue": 132,
          "slider": {
            "mode": "numeric-range",
            "min": 80,
            "max": 280,
            "step": 1,
            "unit": "غرفة"
          },
          "readings": [
            {
              "source": "The White House",
              "url": "https://www.whitehouse.gov/about-the-white-house/the-white-house/",
              "quote": "There are 132 rooms, 35 bathrooms, and 6 levels in the Residence"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/White_House",
              "quote": "It has 132 rooms, 35 bathrooms"
            }
          ],
          "tags": [
            "place:البيت الأبيض"
          ]
        },
        {
          "key": "num-us-empire-state-floors",
          "variant": "landmark",
          "difficulty": "easy",
          "brief": "في مبنى إمباير ستيت في نيويورك 102 دور.",
          "subject": [
            "إمباير ستيت",
            "Empire State Building"
          ],
          "prompt": "كم دور في مبنى إمباير ستيت؟",
          "correctValue": 102,
          "slider": {
            "mode": "numeric-range",
            "min": 60,
            "max": 210,
            "step": 1,
            "unit": "دور"
          },
          "readings": [
            {
              "source": "Empire State Building",
              "url": "https://www.esbnyc.com/about/facts-figures",
              "quote": "a 102-floor Art Deco masterpiece"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Empire_State_Building",
              "quote": "80th, 86th, and 102nd (top) floors"
            }
          ],
          "tags": [
            "place:إمباير ستيت"
          ]
        },
        {
          "key": "num-ca-cn-tower",
          "variant": "landmark",
          "difficulty": "medium",
          "brief": "طول برج تورنتو «سي إن» في كندا 553 متر.",
          "subject": [
            "برج تورنتو",
            "CN Tower"
          ],
          "prompt": "كم متر طول برج تورنتو في كندا؟",
          "correctValue": 553,
          "slider": {
            "mode": "numeric-range",
            "min": 400,
            "max": 600,
            "step": 1,
            "unit": "متر"
          },
          "readings": [
            {
              "source": "CN Tower",
              "url": "https://www.cntower.ca/history",
              "quote": "At 553 metres (1,815 feet)"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/CN_Tower",
              "quote": "is a 553.3-metre-high (1,815.3 ft)"
            }
          ],
          "tags": [
            "unit:متر"
          ]
        },
        {
          "key": "num-us-flag-stripes",
          "variant": "count",
          "difficulty": "easy",
          "brief": "في علم أمريكا 13 خط، أحمر وأبيض.",
          "subject": [
            "علم أمريكا",
            "Flag of the United States"
          ],
          "prompt": "كم خط في علم أمريكا؟",
          "correctValue": 13,
          "slider": {
            "mode": "numeric-range",
            "min": 0,
            "max": 50,
            "step": 1,
            "unit": "خط",
            "unitPlural": "خطوط"
          },
          "readings": [
            {
              "source": "CIA World Factbook archive: United States",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/north-america/us.json",
              "quote": "13 equal horizontal stripes of red"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Flag_of_the_United_States",
              "quote": "Thirteen horizontal"
            }
          ],
          "tags": [
            "pair:num-my-flag-stripes+num-us-flag-stripes"
          ]
        },
        {
          "key": "num-ca-maple-leaf-points",
          "variant": "count",
          "difficulty": "medium",
          "brief": "ورقة القيقب في علم كندا لها 11 طرف.",
          "subject": [
            "علم كندا",
            "Flag of Canada"
          ],
          "prompt": "كم طرف في ورقة علم كندا؟",
          "correctValue": 11,
          "slider": {
            "mode": "numeric-range",
            "min": 0,
            "max": 40,
            "step": 1,
            "unit": "طرف",
            "unitPlural": "أطراف"
          },
          "readings": [
            {
              "source": "CIA World Factbook archive: Canada",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/north-america/ca.json",
              "quote": "a large 11-pointed red maple leaf"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Flag_of_Canada",
              "quote": "one stylized red 11-point maple leaf"
            }
          ]
        },
        {
          "key": "num-mx-chichen-itza-steps",
          "variant": "landmark",
          "difficulty": "medium",
          "brief": "هرم تشيتشن إيتزا في المكسيك فيه 365 درجة بعدد أيام السنة، مع المنصة اللي فوق.",
          "subject": [
            "تشيتشن إيتزا",
            "Chichen Itza"
          ],
          "prompt": "كم درجة في هرم تشيتشن إيتزا بالمكسيك؟",
          "correctValue": 365,
          "slider": {
            "mode": "numeric-range",
            "min": 100,
            "max": 450,
            "step": 5,
            "unit": "درجة"
          },
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/El_Castillo,_Chichen_Itza",
              "quote": "may produce a total of 365 steps"
            },
            {
              "source": "Wikipedia (es)",
              "url": "https://es.wikipedia.org/wiki/Templo_de_Kukulk%C3%A1n",
              "quote": "suman 364 y considerando la plataforma superior del templo tenemos un total 365 unidades"
            }
          ]
        }
      ]
    },
    {
      "familyKey": "country-line",
      "name": "على الخط",
      "description": "شي بين طرفين يعرفهم الكل: دولة بين دولتين بالمساحة، أو معلم بين معلمين بالعمر، أو مكان بين مكانين بالطريق أو بالارتفاع. ما يبان على الخط أي رقم، والكشف يقول الجواب بالكلام. كل سؤال من القائمة بالحرف (content-sources/world/north-america/line.json)، وممنوع أي سؤال من برا القائمة.",
      "playerSolve": "يحط علامته وين يحس إنها تجي بين الطرفين، والأقرب يفوز.",
      "modality": "position-estimation",
      "evidenceType": "none",
      "closestSliderMode": "between-anchors",
      "scalability": "LOW",
      "mechanicFit": {
        "travel-call": "DO_NOT_FORCE",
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
          "key": "area",
          "name": "بالمساحة",
          "brief": "دولة أو ولاية بين دولتين بالمساحة.",
          "capacity": 2
        },
        {
          "key": "age",
          "name": "بالعمر",
          "brief": "معلم بين معلمين بالعمر.",
          "capacity": 3
        },
        {
          "key": "road",
          "name": "على الطريق",
          "brief": "مدينة على الطريق بين مدينتين.",
          "capacity": 1
        },
        {
          "key": "height",
          "name": "بالارتفاع",
          "brief": "مدينة أو جبل بين مكانين بالارتفاع.",
          "capacity": 1
        }
      ],
      "capacity": 7,
      "bank": [
        {
          "key": "lin-us-empire-state-age",
          "variant": "age",
          "difficulty": "medium",
          "brief": "مبنى إمباير ستيت افتتح سنة 1931. (1931 - 1889) / (2010 - 1889) = 35%",
          "subject": [
            "إمباير ستيت",
            "Empire State Building"
          ],
          "prompt": "وين يجي مبنى إمباير ستيت بالعمر؟",
          "correctValue": 35,
          "slider": {
            "mode": "between-anchors",
            "min": 0,
            "max": 100,
            "step": 1,
            "leftAnchor": "برج إيفل",
            "rightAnchor": "برج خليفة"
          },
          "answerLabel": "افتتح سنة 1931",
          "readings": [
            {
              "source": "Empire State Building",
              "url": "https://www.esbnyc.com/about/facts-figures",
              "quote": "Opened in 1931 as the world's tallest building"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Empire_State_Building",
              "quote": "May 1, 1931"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Eiffel_Tower",
              "quote": "15 May 1889"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Burj_Khalifa",
              "quote": "Opened4 January 2010"
            }
          ],
          "tags": [
            "ends:برج إيفل|برج خليفة",
            "place:إمباير ستيت",
            "pair:lin-us-empire-state-age+lin-us-subway-age",
            "pair:lin-us-empire-state-age+lin-jp-shinkansen-age"
          ]
        },
        {
          "key": "lin-us-subway-age",
          "variant": "age",
          "difficulty": "medium",
          "brief": "مترو نيويورك افتتح سنة 1904. (1904 - 1889) / (2010 - 1889) = 12%",
          "subject": [
            "مترو نيويورك",
            "New York City Subway"
          ],
          "prompt": "وين يجي مترو نيويورك بالعمر؟",
          "correctValue": 12,
          "slider": {
            "mode": "between-anchors",
            "min": 0,
            "max": 100,
            "step": 1,
            "leftAnchor": "برج إيفل",
            "rightAnchor": "برج خليفة"
          },
          "answerLabel": "أول خط تحت الأرض افتتح سنة 1904",
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/New_York_City_Subway",
              "quote": "Began operation October 27, 1904"
            },
            {
              "source": "Wikipedia (de)",
              "url": "https://de.wikipedia.org/wiki/New_York_City_Subway",
              "quote": "wurde am 27. Oktober 1904 eröffnet"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Eiffel_Tower",
              "quote": "15 May 1889"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Burj_Khalifa",
              "quote": "Opened4 January 2010"
            }
          ],
          "tags": [
            "ends:برج إيفل|برج خليفة",
            "pair:lin-us-empire-state-age+lin-us-subway-age",
            "pair:lin-us-subway-age+lin-jp-shinkansen-age"
          ]
        },
        {
          "key": "lin-us-white-house-age",
          "variant": "age",
          "difficulty": "medium",
          "brief": "البيت الأبيض بدأ بناؤه سنة 1792. (1792 - 1173) / (2010 - 1173) = 74%",
          "subject": [
            "البيت الأبيض",
            "White House"
          ],
          "prompt": "وين يجي البيت الأبيض بالعمر؟",
          "correctValue": 74,
          "slider": {
            "mode": "between-anchors",
            "min": 0,
            "max": 100,
            "step": 1,
            "leftAnchor": "برج بيزا",
            "rightAnchor": "برج خليفة"
          },
          "answerLabel": "بدأ بناؤه سنة 1792",
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/White_House",
              "quote": "Construction startedOctober 13, 1792"
            },
            {
              "source": "Wikipedia (de)",
              "url": "https://de.wikipedia.org/wiki/Wei%C3%9Fes_Haus",
              "quote": "Die Grundsteinlegung fand am 13. Oktober 1792 statt"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Leaning_Tower_of_Pisa",
              "quote": "On 9 August 1173, the foundations of the tower were laid."
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Burj_Khalifa",
              "quote": "Opened4 January 2010"
            }
          ],
          "tags": [
            "ends:برج بيزا|برج خليفة",
            "place:البيت الأبيض",
            "pair:lin-eg-suez-age+lin-us-white-house-age",
            "pair:lin-gb-underground-age+lin-us-white-house-age",
            "pair:lin-it-pisa-age+lin-us-white-house-age"
          ]
        },
        {
          "key": "lin-mx-area",
          "variant": "area",
          "difficulty": "medium",
          "brief": "المكسيك مساحتها 1.96 مليون كيلو مربع. (1,964,375 - 760) / (2,381,740 - 760) = 82%",
          "subject": [
            "المكسيك",
            "Mexico"
          ],
          "prompt": "وين تجي المكسيك بالمساحة بين البحرين والجزائر؟",
          "correctValue": 82,
          "slider": {
            "mode": "between-anchors",
            "min": 0,
            "max": 100,
            "step": 1,
            "leftAnchor": "البحرين",
            "rightAnchor": "الجزائر"
          },
          "answerLabel": "المكسيك أصغر من السعودية بشوي",
          "readings": [
            {
              "source": "CIA World Factbook archive: Mexico, Area",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/north-america/mx.json",
              "quote": "1,964,375 sq km"
            },
            {
              "source": "CIA World Factbook archive: Bahrain, Area",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/middle-east/ba.json",
              "quote": "760 sq km"
            },
            {
              "source": "CIA World Factbook archive: Algeria, Area",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/africa/ag.json",
              "quote": "2,381,740 sq km"
            }
          ],
          "tags": [
            "ends:البحرين|الجزائر"
          ]
        },
        {
          "key": "lin-us-alaska-area",
          "variant": "area",
          "difficulty": "medium",
          "brief": "ألاسكا مساحتها 1.72 مليون كيلو مربع. (1,717,856 - 760) / (2,149,690 - 760) = 80%",
          "subject": [
            "ألاسكا",
            "Alaska"
          ],
          "prompt": "وين تجي ألاسكا بالمساحة بين البحرين والسعودية؟",
          "correctValue": 80,
          "slider": {
            "mode": "between-anchors",
            "min": 0,
            "max": 100,
            "step": 1,
            "leftAnchor": "البحرين",
            "rightAnchor": "السعودية"
          },
          "answerLabel": "ولاية وحدة، و80% من مساحة السعودية",
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Alaska",
              "quote": "At 663,268 square miles (1,717,856 km2) in total area"
            },
            {
              "source": "Wikipedia (de)",
              "url": "https://de.wikipedia.org/wiki/Alaska",
              "quote": "Fläche: 1.717.854 km²"
            },
            {
              "source": "CIA World Factbook archive: Bahrain, Area",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/middle-east/ba.json",
              "quote": "760 sq km"
            },
            {
              "source": "CIA World Factbook archive: Saudi Arabia, Area",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/middle-east/sa.json",
              "quote": "2,149,690 sq km"
            }
          ],
          "tags": [
            "ends:البحرين|السعودية"
          ]
        },
        {
          "key": "lin-mx-mexico-city-height",
          "variant": "height",
          "difficulty": "medium",
          "brief": "مكسيكو سيتي ارتفاعها 2240 متر. (2240 - 12) / (8849 - 12) = 25%",
          "subject": [
            "مكسيكو سيتي",
            "Mexico City"
          ],
          "prompt": "وين تجي مكسيكو سيتي بالارتفاع بين جدة وإفرست؟",
          "correctValue": 25,
          "slider": {
            "mode": "between-anchors",
            "min": 0,
            "max": 100,
            "step": 1,
            "leftAnchor": "جدة",
            "rightAnchor": "إفرست"
          },
          "answerLabel": "2240 متر، قريبة من ارتفاع أبها",
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Mexico_City",
              "quote": "the city sits at an altitude of 2,240 meters (7,350 feet)"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Jeddah",
              "quote": "Elevation12 m (39 ft)"
            },
            {
              "source": "CIA World Factbook archive: Nepal, Elevation",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/south-asia/np.json",
              "quote": "8,849 m"
            }
          ],
          "tags": [
            "ends:جدة|إفرست",
            "pair:lin-sa-riyadh-height+lin-mx-mexico-city-height",
            "pair:lin-np-kathmandu-height+lin-mx-mexico-city-height"
          ]
        },
        {
          "key": "lin-us-washington-road",
          "variant": "road",
          "difficulty": "medium",
          "brief": "واشنطن على طريق نيويورك ميامي. المسافتين 366 و1695 كيلو. 366 / 2061 = 18%",
          "subject": [
            "واشنطن",
            "Washington"
          ],
          "prompt": "وين تجي واشنطن على طريق نيويورك ميامي؟",
          "correctValue": 18,
          "slider": {
            "mode": "between-anchors",
            "min": 0,
            "max": 100,
            "step": 1,
            "leftAnchor": "نيويورك",
            "rightAnchor": "ميامي"
          },
          "answerLabel": "واشنطن تبعد 366 كيلو بس عن نيويورك",
          "readings": [
            {
              "source": "OpenStreetMap routing (OSRM), left end to the place",
              "url": "https://router.project-osrm.org/route/v1/driving/-74.00,40.71;-77.04,38.90;-80.19,25.77?overview=false",
              "quote": "\"distance\":365576.7"
            },
            {
              "source": "OpenStreetMap routing (OSRM), the place to the right end",
              "url": "https://router.project-osrm.org/route/v1/driving/-74.00,40.71;-77.04,38.90;-80.19,25.77?overview=false",
              "quote": "\"distance\":1695436.1"
            },
            {
              "source": "OpenStreetMap routing (OSRM), whole road",
              "url": "https://router.project-osrm.org/route/v1/driving/-74.00,40.71;-77.04,38.90;-80.19,25.77?overview=false",
              "quote": "\"distance\":2061012.8"
            }
          ],
          "tags": [
            "ends:نيويورك|ميامي"
          ]
        }
      ]
    },
    {
      "familyKey": "country-colour-recall",
      "name": "تذكّر اللون",
      "description": "صورة حقيقية لشي لونه مشهور في البلد. تنعرض بالألوان 3 ثواني ثم تصير أبيض وأسود، واللاعب يختار درجة اللون. المحرك يجيب الصورة ويقيس اللون منها. الجزء اللي ينقاس مكتوب في آخر سطر السؤال: انسخه مثل ما هو في `colourTargetPart`. وممنوع اسم اللون في السؤال وفي وصف الصورة. بس الأماكن والأشياء اللي يعرفها الكل، ولون القطعة المطلوبة واحد وواضح. كل سؤال من القائمة بالحرف (content-sources/world/north-america/colour.json)، وممنوع أي سؤال من برا القائمة.",
      "playerSolve": "يثبّت اللون في باله 3 ثواني، ثم يختار أقرب درجة له على الدائرة.",
      "modality": "image",
      "evidenceType": "image",
      "imageAcquisition": "retrieve",
      "photographOnly": true,
      "closestSliderMode": "colour-hue",
      "scalability": "LOW",
      "mechanicFit": {
        "travel-call": "DO_NOT_FORCE",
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
          "key": "building",
          "name": "لون مبنى",
          "brief": "لون بيوت أو مبنى مشهور.",
          "capacity": 2
        },
        {
          "key": "ride",
          "name": "لون تاكسي أو باص",
          "brief": "لون سيارة أو باص أو قطار أو ترام مشهور في البلد.",
          "capacity": 2
        },
        {
          "key": "dress",
          "name": "لون لبس",
          "brief": "لون لبس مشهور في البلد.",
          "capacity": 1
        },
        {
          "key": "nature",
          "name": "لون من الطبيعة",
          "brief": "لون موية أو رمل أو زهور مشهورة في البلد.",
          "capacity": 2
        },
        {
          "key": "thing",
          "name": "لون شي مشهور",
          "brief": "لون شي مشهور في شوارع البلد أو مناسباته.",
          "capacity": 1
        }
      ],
      "capacity": 8,
      "bank": [
        {
          "key": "col-us-golden-gate",
          "variant": "building",
          "difficulty": "easy",
          "brief": "جسر سان فرانسيسكو أحمر مايل للبرتقالي. الجزء اللي ينقاس لونه (colourTargetPart): the painted steel of the bridge — حديد الجسر",
          "subject": [
            "سان فرانسيسكو",
            "Golden Gate Bridge"
          ],
          "prompt": "تذكّر لون جسر سان فرانسيسكو",
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Golden_Gate_Bridge",
              "quote": "The color of the bridge is officially an orange vermilion called international orange."
            }
          ],
          "colourTargetPart": "the painted steel of the bridge — حديد الجسر",
          "pictureShows": "the bridge tower and cables by day, close enough to fill much of the picture",
          "pictureHides": [
            "fog over the towers, night, sunset light",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "col-us-new-york-taxi",
          "variant": "ride",
          "difficulty": "easy",
          "brief": "تاكسي نيويورك أصفر. الجزء اللي ينقاس لونه (colourTargetPart): the painted body of the taxi — هيكل التاكسي",
          "subject": [
            "نيويورك",
            "New York"
          ],
          "prompt": "تذكّر لون تاكسي نيويورك",
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Taxis_of_New_York_City",
              "quote": "Taxis painted yellow (medallion taxis) are able to pick up passengers anywhere in the five boroughs."
            }
          ],
          "colourTargetPart": "the painted body of the taxi — هيكل التاكسي",
          "pictureShows": "one taxi, whole, in daylight",
          "pictureHides": [
            "a green taxi, readable plates or faces",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "col-us-school-bus",
          "variant": "ride",
          "difficulty": "easy",
          "brief": "باص المدرسة الأمريكي أصفر من سنة 1939. الجزء اللي ينقاس لونه (colourTargetPart): the painted body of the bus — هيكل الباص",
          "subject": [
            "باص المدرسة",
            "school bus"
          ],
          "prompt": "تذكّر لون باص المدرسة الأمريكي",
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/School_bus_yellow",
              "quote": "a color that was specifically formulated for use on school buses in North America in 1939"
            }
          ],
          "colourTargetPart": "the painted body of the bus — هيكل الباص",
          "pictureShows": "one school bus, whole, by day",
          "pictureHides": [
            "a repainted bus, children close up, readable plates",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "col-us-mail-box",
          "variant": "thing",
          "difficulty": "medium",
          "brief": "صندوق البريد في شوارع أمريكا أزرق. الجزء اللي ينقاس لونه (colourTargetPart): the painted body of the street mail box — هيكل الصندوق",
          "subject": [
            "صندوق البريد الأمريكي",
            "USPS mailbox"
          ],
          "prompt": "تذكّر لون صندوق البريد الأمريكي",
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Post_box",
              "quote": "changed mail collection boxes to the current USPS Dark Blue"
            }
          ],
          "colourTargetPart": "the painted body of the street mail box — هيكل الصندوق",
          "pictureShows": "one street collection box, whole, by day",
          "pictureHides": [
            "a private house mailbox, a box covered in stickers",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "col-ca-mounted-police",
          "variant": "dress",
          "difficulty": "medium",
          "brief": "جاكيت شرطة الخيالة الكندية أحمر. الجزء اللي ينقاس لونه (colourTargetPart): the tunic — الجاكيت",
          "subject": [
            "الخيالة الكندية",
            "Royal Canadian Mounted Police"
          ],
          "prompt": "تذكّر لون جاكيت شرطة الخيالة الكندية",
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Red_Serge",
              "quote": "It consists of a military pattern scarlet tunic tailored from serge fabric"
            }
          ],
          "colourTargetPart": "the tunic — الجاكيت",
          "pictureShows": "one or more riders in the ceremonial tunic, by day, faces small",
          "pictureHides": [
            "a face as the subject, the everyday grey uniform, a flag",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "col-ca-lake-louise",
          "variant": "nature",
          "difficulty": "easy",
          "brief": "بحيرة لويز في كندا فيروزية بالصيف. الجزء اللي ينقاس لونه (colourTargetPart): the water of the lake — موية البحيرة",
          "subject": [
            "بحيرة لويز",
            "Lake Louise"
          ],
          "prompt": "تذكّر لون بحيرة لويز في كندا",
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Lake_Louise_(Alberta)",
              "quote": "The turquoise colour of the water comes from rock flour"
            }
          ],
          "colourTargetPart": "the water of the lake — موية البحيرة",
          "pictureShows": "the lake in summer, water filling at least a third of the picture",
          "pictureHides": [
            "the frozen lake, sunset, red canoes filling the front",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "col-mx-frida-house",
          "variant": "building",
          "difficulty": "hard",
          "brief": "بيت الرسامة فريدا في المكسيك أزرق. الجزء اللي ينقاس لونه (colourTargetPart): the painted walls of the house — جدران البيت",
          "subject": [
            "فريدا",
            "Frida Kahlo"
          ],
          "prompt": "تذكّر لون بيت الرسامة فريدا في المكسيك",
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Frida_Kahlo_Museum",
              "quote": "it stands out for its cobalt-blue walls"
            }
          ],
          "colourTargetPart": "the painted walls of the house — جدران البيت",
          "pictureShows": "the outside or courtyard walls filling much of the picture, by day",
          "pictureHides": [
            "a portrait of the painter, readable signs",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "col-mx-coloradas-lake",
          "variant": "nature",
          "difficulty": "medium",
          "brief": "بحيرات لاس كولوراداس المالحة في المكسيك وردية. الجزء اللي ينقاس لونه (colourTargetPart): the water of the salt ponds — موية البحيرة",
          "subject": [
            "كولوراداس",
            "Las Coloradas"
          ],
          "prompt": "تذكّر لون بحيرات لاس كولوراداس في المكسيك",
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Las_Coloradas,_Yucat%C3%A1n",
              "quote": "The pink lagoons have become a tourist attraction"
            }
          ],
          "colourTargetPart": "the water of the salt ponds — موية البحيرة",
          "pictureShows": "the salt pond water filling at least half of the picture, by day",
          "pictureHides": [
            "a dry or brown pond, sunset light, a strongly edited photo",
            "the flag of Saudi Arabia"
          ]
        }
      ]
    },
    {
      "familyKey": "country-currency",
      "name": "عملة الدولة",
      "description": "بطاقة يرسمها المحرك وفيها اسم بس: اسم دولة والجواب عملتها، أو اسم عملة والجواب أي دولة تستخدمها. الدولة المكتوبة بعد «غير» ما تنحسب. كل سؤال من القائمة بالحرف (content-sources/world/currencies.json وcontent-sources/world/currency-cards.json)، وممنوع أي سؤال من برا القائمة.",
      "playerSolve": "يقرأ البطاقة ويقول الجواب قبل ما تنفجر.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "LOW",
      "mechanicFit": {
        "travel-call": "DO_NOT_FORCE",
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
          "key": "currency-of-country",
          "name": "وش عملتهم؟",
          "brief": "اسم الدولة على البطاقة، والجواب عملتها.",
          "prompt": "وش عملتهم؟",
          "capacity": 4
        },
        {
          "key": "country-of-currency",
          "name": "عملة أي دولة؟",
          "brief": "اسم العملة على البطاقة، والجواب أي دولة تستخدمها.",
          "prompt": "عملة أي دولة؟",
          "capacity": 2
        }
      ],
      "capacity": 6,
      "bank": [
        {
          "key": "cur-us",
          "variant": "currency-of-country",
          "difficulty": "easy",
          "brief": "عملة أمريكا: دولار أمريكي.",
          "subject": [
            "أمريكا"
          ],
          "cardText": "أمريكا",
          "accepted": [
            "دولار",
            "دولار أمريكي",
            "dollar",
            "USD"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "UNITED STATES OF AMERICA (THE) · US Dollar · USD"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "دولار أمريكي"
            }
          ],
          "tags": [
            "currency:دولار",
            "country:us"
          ]
        },
        {
          "key": "cur-ca",
          "variant": "currency-of-country",
          "difficulty": "easy",
          "brief": "عملة كندا: دولار كندي.",
          "subject": [
            "كندا"
          ],
          "cardText": "كندا",
          "accepted": [
            "دولار",
            "دولار كندي",
            "dollar",
            "CAD"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "CANADA · Canadian Dollar · CAD"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "دولار كندي"
            }
          ],
          "tags": [
            "currency:دولار",
            "country:ca"
          ]
        },
        {
          "key": "cur-mx",
          "variant": "currency-of-country",
          "difficulty": "medium",
          "brief": "عملة المكسيك: بيزو مكسيكي.",
          "subject": [
            "المكسيك"
          ],
          "cardText": "المكسيك",
          "accepted": [
            "بيزو",
            "بيزو مكسيكي",
            "بيسو",
            "peso",
            "MXN"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "MEXICO · Mexican Peso · MXN"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "بيزو مكسيكي"
            }
          ],
          "tags": [
            "currency:بيزو",
            "country:mx"
          ]
        },
        {
          "key": "cur-jm",
          "variant": "currency-of-country",
          "difficulty": "medium",
          "brief": "عملة جامايكا: دولار جامايكي.",
          "subject": [
            "جامايكا"
          ],
          "cardText": "جامايكا",
          "accepted": [
            "دولار",
            "دولار جامايكي",
            "dollar",
            "JMD"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "JAMAICA · Jamaican Dollar · JMD"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "دولار جامايكي"
            }
          ],
          "tags": [
            "currency:دولار",
            "country:jm"
          ]
        },
        {
          "key": "except-dollar",
          "variant": "country-of-currency",
          "difficulty": "easy",
          "brief": "دولة عملتها «دولار، غير أمريكا».",
          "subject": [
            "دولار، غير أمريكا"
          ],
          "cardText": "دولار، غير أمريكا",
          "accepted": [
            "سنغافورة",
            "بروناي",
            "تيمور الشرقية",
            "كندا",
            "جامايكا",
            "جزر البهاما",
            "بليز",
            "السلفادور",
            "بنما",
            "هايتي",
            "ترينيداد وتوباغو",
            "بربادوس",
            "سانت لوسيا",
            "سانت فنسنت",
            "غرينادا",
            "دومينيكا",
            "أنتيغوا وباربودا",
            "سانت كيتس ونيفيس",
            "ناميبيا",
            "ليبيريا",
            "زيمبابوي",
            "الإكوادور",
            "غيانا",
            "سورينام",
            "أستراليا",
            "نيوزيلندا",
            "تيمور",
            "تيمور ليشتي",
            "جاميكا",
            "البهاما",
            "الباهاما",
            "جزر الباهاما",
            "هاييتي",
            "ترينيداد",
            "ترينيداد وتوباجو",
            "باربادوس",
            "سانت فنسنت وجزر غرينادين",
            "جرينادا",
            "قرينادا",
            "أنتيغوا",
            "سانت كيتس",
            "زمبابوي",
            "جويانا",
            "نيوزلندا",
            "Singapore",
            "Brunei",
            "Timor-Leste",
            "Canada",
            "Jamaica",
            "Bahamas",
            "Belize",
            "El Salvador",
            "Panama",
            "Haiti",
            "Trinidad & Tobago",
            "Barbados",
            "St. Lucia",
            "St. Vincent & Grenadines",
            "Grenada",
            "Dominica",
            "Antigua & Barbuda",
            "St. Kitts & Nevis",
            "Namibia",
            "Liberia",
            "Zimbabwe",
            "Ecuador",
            "Guyana",
            "Suriname",
            "Australia",
            "New Zealand"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "SINGAPORE · Singapore Dollar · SGD"
            },
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "BRUNEI DARUSSALAM · Brunei Dollar · BND"
            },
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "TIMOR-LESTE · US Dollar · USD"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "دولار سنغافوري"
            }
          ],
          "tags": [
            "currency:دولار"
          ]
        },
        {
          "key": "except-peso",
          "variant": "country-of-currency",
          "difficulty": "medium",
          "brief": "دولة عملتها «بيزو، غير المكسيك».",
          "subject": [
            "بيزو، غير المكسيك"
          ],
          "cardText": "بيزو، غير المكسيك",
          "accepted": [
            "الفلبين",
            "كوبا",
            "الدومينيكان",
            "الأرجنتين",
            "تشيلي",
            "كولومبيا",
            "الأوروغواي",
            "جمهورية الدومينيكان",
            "شيلي",
            "الأوروجواي",
            "أورجواي",
            "Philippines",
            "Cuba",
            "Dominican Republic",
            "Argentina",
            "Chile",
            "Colombia",
            "Uruguay"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "PHILIPPINES (THE) · Philippine Peso · PHP"
            },
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "CUBA · Cuban Peso · CUP"
            },
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "DOMINICAN REPUBLIC (THE) · Dominican Peso · DOP"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "بيزو فلبيني"
            }
          ],
          "tags": [
            "currency:بيزو"
          ]
        }
      ]
    },
    {
      "familyKey": "country-flag",
      "name": "علم الدولة",
      "description": "علم دولة كامل يرسمه المحرك من ملفه (backend/assets/flags/4x3)، وكل علم ينسأل مرة وحدة. ما فيه أي كلام على الصورة، ودول ما ينعرض علمها أبداً مو في القائمة. كل سؤال من القائمة بالحرف (content-sources/world/flags.json)، وممنوع أي سؤال من برا القائمة.",
      "playerSolve": "يعرف الدولة من علمها ويقول اسمها قبل ما تنفجر.",
      "modality": "composed-visual",
      "scalability": "LOW",
      "mechanicFit": {
        "travel-call": "DO_NOT_FORCE",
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
          "key": "whole-flag",
          "name": "العلم كامل",
          "brief": "علم واحد كامل، والجواب دولته.",
          "prompt": "علم أي دولة؟",
          "capacity": 6
        }
      ],
      "capacity": 6
    },
    {
      "familyKey": "accent-mimic",
      "name": "قلّد لهجتهم",
      "description": "مقطع قصير من ثانيتين إلى 4 ثواني لشخص حقيقي يقول كلمة أو جملة بلهجته، والفريقين يقلّدونه بالتسجيل. الجملة خفيفة وتضحك مع أهلها، وما تستهزئ بأحد.",
      "playerSolve": "اسمع اللحن والكلمة وقلّدها.",
      "modality": "audio",
      "evidenceType": "audio",
      "closestSliderMode": "voice-mimic",
      "scalability": "MEDIUM",
      "mechanicFit": {
        "travel-call": "DO_NOT_FORCE",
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
          "key": "accent",
          "name": "جملة بلهجتهم",
          "brief": "الأمريكي الجنوبي والمكسيكي في جملة يومية",
          "capacity": 6,
          "closestSliderMode": "voice-mimic"
        }
      ],
      "capacity": 6,
      "pausedReason": "تنتظر مقاطع صوت حقيقية يختارها المالك (2026-12-26). المصادر المقترحة في PR العائلات المرسومة والمصوّرة."
    }
  ]
}
```
