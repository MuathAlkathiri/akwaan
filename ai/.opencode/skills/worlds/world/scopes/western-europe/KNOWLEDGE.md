# Scope Knowledge Profile: western-europe

## Identity / Boundaries
«غرب أوروبا». وجهات الصيف المعروفة عندنا (لندن، جنيف، زيلامسي، تيتيزي) ومعالم يعرفها الكل من الأفلام والكورة.
See SCOPE.md for the countries.

## Strong Content Territories
- دولة كاملة تعرفها عائلة سعودية من السفر أو الأكل أو الكورة أو المسلسلات، وفيها معلم واضح للصورة.
- الدول المشهورة جداً تُسأل بمعلم واحد محدد فيها: بريطانيا، فرنسا، إيطاليا، إسبانيا، ألمانيا.
- صورة فيها أشياء تنوصف: شكل غريب، ألوان، ناس يسوون شي، أكل، جو.

## Weak / Boring Territories
- مكان ما يعرفه إلا محب جغرافيا.
- منطقة واسعة داخل دولة (صحراء، ساحل، سلسلة جبال): الجواب يا الدولة كلها يا نقطة وحدة.
- صورة عامة (شارع، غابة، شاطئ) ما تفرق عن غيرها.

## Ambiguity Traps
- «برج إيفل» is the explainer's own place: nothing with its name, or within 1 km of it, enters the list.
- The Alps are crowded: Interlaken/Geneva, Hallstatt/Zell am See and Innsbruck/Neuschwanstein are one pin.
- Some landmarks' own design is still in copyright (the Atomium, the Little Mermaid): the rights review decides, so prefer older buildings and nature.
- Two landmarks closer than 150 km are one pin; the checker refuses the pair.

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
| `word-meaning` | عندهم وش معناها؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `own-name` | اسم الدولة عند أهلها | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `ride` | يتنقلون بإيش؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `what-year` | متى صارت؟ | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | active |
| `country-currency` | عملة الدولة | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | match | active |
| `country-flag` | علم الدولة | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | match | active |
| `accent-mimic` | قلّد لهجتهم | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | paused |

## Machine-Readable Family Catalog

```akwaan-families
{
  "version": 1,
  "scope": "world.western-europe",
  "families": [
    {
      "familyKey": "traveller-place",
      "name": "مكان المسافر",
      "description": "مكان واحد من قائمة السكوب (content-sources/world/western-europe/places.json): دولة كاملة، أو معلم في دولة مشهورة جداً. المحرك يختار المكان. السجل الجاهز (فيه clues) كلامه مكتوب ومصدره معه، وما يُسأل عنه أي موديل. وغيره يكتب له الموديل ثلاث تلميحات من مقالة المكان والكلمات الممنوعة، ولا يختار مكان ولا نقطة. الصورة حقيقية ورخصتها مكتوبة. الزوايا: مكان تعرفه العائلة من السفر أو الأفلام أو المقاطع.",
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
      "capacity": 26
    },
    {
      "familyKey": "country-capital",
      "name": "وش العاصمة؟",
      "description": "سؤال مباشر عن عاصمة دولة معروفة. الخيارات الغلط مدن أشهر من العاصمة أو عواصم قريبة منها، ولكل واحد سبب يغري. صياغة السؤال تتنوّع من سكوب لسكوب. كل سؤال من القائمة بالحرف (content-sources/world/western-europe/capitals.json)، وممنوع أي سؤال من برا القائمة.",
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
          "capacity": 4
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
      "capacity": 10,
      "bank": [
        {
          "key": "cap-es-madrid",
          "variant": "capital-of",
          "difficulty": "easy",
          "brief": "مدريد عاصمة إسبانيا.",
          "subject": [
            "إسبانيا",
            "Spain"
          ],
          "prompt": "وش عاصمة إسبانيا؟",
          "options": [
            "مدريد",
            "برشلونة",
            "إشبيلية",
            "فالنسيا"
          ],
          "reasons": [
            "أشهر مدينة عند السياح والكورة",
            "مدينة تاريخية كبيرة",
            "مدينة كبيرة لها نادي مشهور"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Spain, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/europe/sp.json",
              "quote": "Madrid"
            }
          ]
        },
        {
          "key": "cap-nl-amsterdam",
          "variant": "capital-of",
          "difficulty": "easy",
          "brief": "أمستردام عاصمة هولندا، ولاهاي فيها مقر الحكومة.",
          "subject": [
            "هولندا",
            "Netherlands"
          ],
          "prompt": "وش عاصمة هولندا؟",
          "options": [
            "أمستردام",
            "لاهاي",
            "روتردام",
            "آيندهوفن"
          ],
          "reasons": [
            "فيها الحكومة والسفارات",
            "أكبر ميناء",
            "مدينة لها نادي مشهور"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Amsterdam",
              "quote": "Although Amsterdam is the capital of the Netherlands, it is not the seat of government."
            }
          ]
        },
        {
          "key": "cap-at-vienna",
          "variant": "is-capital",
          "difficulty": "easy",
          "brief": "فيينا عاصمة النمسا.",
          "subject": [
            "فيينا",
            "Vienna"
          ],
          "prompt": "مين العاصمة فيهم؟",
          "options": [
            "فيينا",
            "ميلانو",
            "برشلونة",
            "جنيف"
          ],
          "reasons": [
            "أشهر من روما عند ناس كثير",
            "مدينة أشهر من عواصم",
            "مشهورة بالمنظمات الدولية"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Austria, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/europe/au.json",
              "quote": "Vienna"
            },
            {
              "source": "CIA World Factbook archive: Italy, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/europe/it.json",
              "quote": "Rome"
            },
            {
              "source": "CIA World Factbook archive: Spain, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/europe/sp.json",
              "quote": "Madrid"
            },
            {
              "source": "CIA World Factbook archive: Switzerland, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/europe/sz.json",
              "quote": "Bern"
            }
          ]
        },
        {
          "key": "cap-de-munich-not",
          "variant": "not-capital",
          "difficulty": "easy",
          "brief": "ميونخ مدينة كبيرة في ألمانيا، والعاصمة برلين.",
          "subject": [
            "ميونخ",
            "Munich"
          ],
          "prompt": "مين فيهم مو عاصمة؟",
          "options": [
            "ميونخ",
            "بروكسل",
            "لشبونة",
            "كوبنهاغن"
          ],
          "reasons": [
            "عاصمة بلجيكا",
            "عاصمة البرتغال",
            "عاصمة الدنمارك"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Germany, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/europe/gm.json",
              "quote": "Berlin"
            },
            {
              "source": "CIA World Factbook archive: Belgium, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/europe/be.json",
              "quote": "Brussels"
            },
            {
              "source": "CIA World Factbook archive: Portugal, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/europe/po.json",
              "quote": "Lisbon"
            },
            {
              "source": "CIA World Factbook archive: Denmark, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/europe/da.json",
              "quote": "Copenhagen"
            }
          ]
        },
        {
          "key": "cap-ch-bern",
          "variant": "capital-of",
          "difficulty": "medium",
          "brief": "برن عاصمة سويسرا، مو زيورخ ولا جنيف.",
          "subject": [
            "سويسرا",
            "Switzerland"
          ],
          "prompt": "وش عاصمة سويسرا؟",
          "options": [
            "برن",
            "زيورخ",
            "جنيف",
            "لوزان"
          ],
          "reasons": [
            "أكبر مدينة وأشهرها",
            "مشهورة بالبحيرة والمنظمات",
            "مدينة سياحية على نفس البحيرة"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Switzerland, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/europe/sz.json",
              "quote": "Bern"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Bern",
              "quote": "is the de facto capital of Switzerland"
            }
          ]
        },
        {
          "key": "cap-fi-helsinki",
          "variant": "which-country",
          "difficulty": "medium",
          "brief": "هلسنكي عاصمة فنلندا.",
          "subject": [
            "هلسنكي",
            "Helsinki"
          ],
          "prompt": "هلسنكي عاصمة أي دولة؟",
          "options": [
            "فنلندا",
            "السويد",
            "النرويج",
            "الدنمارك"
          ],
          "reasons": [
            "جارتها، وعاصمتها ستوكهولم",
            "جارتها، وعاصمتها أوسلو",
            "من دول الشمال، وعاصمتها كوبنهاغن"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Finland, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/europe/fi.json",
              "quote": "Helsinki"
            },
            {
              "source": "CIA World Factbook archive: Sweden, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/europe/sw.json",
              "quote": "Stockholm"
            },
            {
              "source": "CIA World Factbook archive: Norway, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/europe/no.json",
              "quote": "Oslo"
            },
            {
              "source": "CIA World Factbook archive: Denmark, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/europe/da.json",
              "quote": "Copenhagen"
            }
          ]
        },
        {
          "key": "cap-no-oslo",
          "variant": "capital-of",
          "difficulty": "medium",
          "brief": "أوسلو عاصمة النرويج.",
          "subject": [
            "النرويج",
            "Norway"
          ],
          "prompt": "وش عاصمة النرويج؟",
          "options": [
            "أوسلو",
            "بيرغن",
            "ستوكهولم",
            "كوبنهاغن"
          ],
          "reasons": [
            "أشهر مدينة عند السياح",
            "عاصمة السويد جنبها",
            "عاصمة الدنمارك"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Norway, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/europe/no.json",
              "quote": "Oslo"
            },
            {
              "source": "CIA World Factbook archive: Sweden, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/europe/sw.json",
              "quote": "Stockholm"
            },
            {
              "source": "CIA World Factbook archive: Denmark, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/europe/da.json",
              "quote": "Copenhagen"
            }
          ]
        },
        {
          "key": "cap-ie-dublin",
          "variant": "which-country",
          "difficulty": "medium",
          "brief": "دبلن عاصمة أيرلندا.",
          "subject": [
            "دبلن",
            "Dublin"
          ],
          "prompt": "دبلن عاصمة أي دولة؟",
          "options": [
            "أيرلندا",
            "بريطانيا",
            "هولندا",
            "الدنمارك"
          ],
          "reasons": [
            "جزيرة جنبها، ونفس اللغة",
            "دولة قريبة على بحر الشمال",
            "دولة قريبة على بحر الشمال"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Ireland, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/europe/ei.json",
              "quote": "Dublin"
            },
            {
              "source": "CIA World Factbook archive: United Kingdom, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/europe/uk.json",
              "quote": "London"
            }
          ]
        },
        {
          "key": "cap-is-reykjavik",
          "variant": "which-country",
          "difficulty": "medium",
          "brief": "ريكيافيك عاصمة آيسلندا.",
          "subject": [
            "ريكيافيك",
            "Reykjavik"
          ],
          "prompt": "ريكيافيك عاصمة أي دولة؟",
          "options": [
            "آيسلندا",
            "النرويج",
            "فنلندا",
            "الدنمارك"
          ],
          "reasons": [
            "من دول الشمال الباردة",
            "من دول الشمال الباردة",
            "من دول الشمال الباردة"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Iceland, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/europe/ic.json",
              "quote": "Reykjavik"
            }
          ]
        },
        {
          "key": "cap-mt-valletta",
          "variant": "which-country",
          "difficulty": "hard",
          "brief": "فاليتا عاصمة مالطا.",
          "subject": [
            "فاليتا",
            "Valletta"
          ],
          "prompt": "فاليتا عاصمة أي دولة؟",
          "options": [
            "مالطا",
            "إيطاليا",
            "قبرص",
            "البرتغال"
          ],
          "reasons": [
            "الاسم يشبه الإيطالي",
            "جزيرة ثانية في المتوسط",
            "الاسم يشبه البرتغالي"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Malta, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/europe/mt.json",
              "quote": "Valletta"
            }
          ]
        }
      ]
    },
    {
      "familyKey": "country-borders",
      "name": "وش حدودها؟",
      "description": "سؤال مباشر عن مكان الدولة: مين جارتها، وعلى أي بحر، وهل هي جزيرة. بدون صورة ولا خريطة. كل سؤال من القائمة بالحرف (content-sources/world/western-europe/borders.json)، وممنوع أي سؤال من برا القائمة.",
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
          "key": "no-border",
          "name": "مين مو جارتها؟",
          "brief": "دولة وحدة من الأربع ما لها حدود مع الدولة اللي في السؤال.",
          "capacity": 1
        },
        {
          "key": "only-border",
          "name": "حدودها مع مين بس؟",
          "brief": "دولة جيرانها دولة أو دولتين بس.",
          "capacity": 1
        },
        {
          "key": "nearest",
          "name": "أقرب دولة",
          "brief": "أقرب دولة للدولة اللي في السؤال.",
          "capacity": 1
        },
        {
          "key": "between",
          "name": "بين دولتين",
          "brief": "دولة تقع بين الدولتين اللي في السؤال.",
          "capacity": 1
        },
        {
          "key": "inside",
          "name": "داخل غيرها",
          "brief": "دولة كاملة داخل مدينة أو داخل دولة ثانية.",
          "capacity": 2
        },
        {
          "key": "not-on-sea",
          "name": "مو على البحر",
          "brief": "دولة وحدة من الأربع مو على البحر اللي في السؤال.",
          "capacity": 1
        },
        {
          "key": "landlocked",
          "name": "ما لها بحر",
          "brief": "دولة وحدة من الأربع ما لها بحر.",
          "capacity": 1
        }
      ],
      "capacity": 10,
      "bank": [
        {
          "key": "bor-es-nearest-morocco",
          "variant": "nearest",
          "difficulty": "easy",
          "brief": "إسبانيا أقرب دولة أوروبية للمغرب، بينهم مضيق جبل طارق.",
          "subject": [
            "إسبانيا",
            "المغرب"
          ],
          "prompt": "وش أقرب دولة أوروبية للمغرب؟",
          "options": [
            "إسبانيا",
            "البرتغال",
            "فرنسا",
            "إيطاليا"
          ],
          "reasons": [
            "جنب إسبانيا وعلى نفس المحيط",
            "أول دولة تجي مع المغرب في البال",
            "قبال تونس، مو المغرب"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Strait_of_Gibraltar",
              "quote": "The two continents are separated by 7.7 nautical miles (14.3 km; 8.9 mi) at its narrowest point."
            },
            {
              "source": "CIA World Factbook archive: Morocco, Border countries",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/africa/mo.json",
              "quote": "Spain (Ceuta) 8 km and Spain (Melilla) 10.5 km"
            }
          ]
        },
        {
          "key": "bor-pt-only-spain",
          "variant": "only-border",
          "difficulty": "easy",
          "brief": "البرتغال حدودها البرية مع إسبانيا فقط.",
          "subject": [
            "البرتغال",
            "Portugal"
          ],
          "prompt": "البرتغال حدودها مع أي دولة؟",
          "options": [
            "إسبانيا",
            "فرنسا",
            "إيطاليا",
            "بريطانيا"
          ],
          "reasons": [
            "قريبة، وبينهم إسبانيا",
            "بلد قريب في الثقافة واللغة",
            "قبالها على المحيط"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Portugal, Border countries",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/europe/po.json",
              "quote": "Spain 1,224 km"
            }
          ]
        },
        {
          "key": "bor-va-inside-rome",
          "variant": "inside",
          "difficulty": "easy",
          "brief": "الفاتيكان دولة داخل مدينة روما.",
          "subject": [
            "الفاتيكان",
            "Vatican City"
          ],
          "prompt": "أي دولة من هذي داخل مدينة روما؟",
          "options": [
            "الفاتيكان",
            "سان مارينو",
            "موناكو",
            "مالطا"
          ],
          "reasons": [
            "داخل إيطاليا، بس مو في روما",
            "دولة صغيرة على ساحل فرنسا",
            "جزر جنوب إيطاليا"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Holy See (Vatican City), Location",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/europe/vt.json",
              "quote": "Southern Europe, an enclave of Rome (Italy)"
            },
            {
              "source": "CIA World Factbook archive: San Marino, Location",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/europe/sm.json",
              "quote": "Southern Europe, an enclave in central Italy"
            },
            {
              "source": "CIA World Factbook archive: Monaco, Location",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/europe/mn.json",
              "quote": "Western Europe, bordering the Mediterranean Sea on the southern coast of France, near the border with Italy"
            },
            {
              "source": "CIA World Factbook archive: Malta, Location",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/europe/mt.json",
              "quote": "Southern Europe, islands in the Mediterranean Sea, south of Sicily (Italy)"
            }
          ]
        },
        {
          "key": "bor-at-landlocked",
          "variant": "landlocked",
          "difficulty": "medium",
          "brief": "النمسا ما لها بحر.",
          "subject": [
            "النمسا",
            "Austria"
          ],
          "prompt": "أي دولة من هذي ما لها بحر؟",
          "options": [
            "النمسا",
            "بلجيكا",
            "هولندا",
            "الدنمارك"
          ],
          "reasons": [
            "ساحلها قصير وقليل يدري عنه",
            "على بحر الشمال",
            "حولها بحر من كل جهة تقريبًا"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Austria, Coastline",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/europe/au.json",
              "quote": "0 km (landlocked)"
            },
            {
              "source": "CIA World Factbook archive: Belgium, Coastline",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/europe/be.json",
              "quote": "66.5 km"
            },
            {
              "source": "CIA World Factbook archive: Netherlands, Coastline",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/europe/nl.json",
              "quote": "451 km"
            },
            {
              "source": "CIA World Factbook archive: Denmark, Coastline",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/europe/da.json",
              "quote": "7,314 km"
            }
          ]
        },
        {
          "key": "bor-sm-inside-italy",
          "variant": "inside",
          "difficulty": "medium",
          "brief": "سان مارينو دولة صغيرة داخل إيطاليا من كل الجهات.",
          "subject": [
            "سان مارينو",
            "San Marino"
          ],
          "prompt": "أي دولة من هذي داخل إيطاليا؟",
          "options": [
            "سان مارينو",
            "موناكو",
            "مالطا",
            "أندورا"
          ],
          "reasons": [
            "دولة صغيرة قريبة من حدود إيطاليا",
            "جزر جنوب إيطاليا",
            "دولة صغيرة بين فرنسا وإسبانيا"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/San_Marino",
              "quote": "completely surrounded by Italy"
            },
            {
              "source": "CIA World Factbook archive: Monaco, Location",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/europe/mn.json",
              "quote": "Western Europe, bordering the Mediterranean Sea on the southern coast of France, near the border with Italy"
            },
            {
              "source": "CIA World Factbook archive: Malta, Location",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/europe/mt.json",
              "quote": "Southern Europe, islands in the Mediterranean Sea, south of Sicily (Italy)"
            },
            {
              "source": "CIA World Factbook archive: Andorra, Location",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/europe/an.json",
              "quote": "Southwestern Europe, Pyrenees mountains, on the border between France and Spain"
            }
          ]
        },
        {
          "key": "bor-ad-france-spain",
          "variant": "between",
          "difficulty": "medium",
          "brief": "أندورا دولة صغيرة في الجبال بين فرنسا وإسبانيا.",
          "subject": [
            "أندورا",
            "Andorra"
          ],
          "prompt": "أي دولة من هذي بين فرنسا وإسبانيا؟",
          "options": [
            "أندورا",
            "موناكو",
            "سان مارينو",
            "لوكسمبورغ"
          ],
          "reasons": [
            "دولة صغيرة على ساحل فرنسا",
            "دولة صغيرة داخل إيطاليا",
            "دولة صغيرة بين فرنسا وألمانيا"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Andorra, Location",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/europe/an.json",
              "quote": "Southwestern Europe, Pyrenees mountains, on the border between France and Spain"
            }
          ]
        },
        {
          "key": "bor-pt-not-mediterranean",
          "variant": "not-on-sea",
          "difficulty": "medium",
          "brief": "البرتغال على المحيط الأطلسي، مو على البحر المتوسط.",
          "subject": [
            "البرتغال",
            "Portugal"
          ],
          "prompt": "أي دولة من هذي مو على البحر المتوسط؟",
          "options": [
            "البرتغال",
            "إسبانيا",
            "فرنسا",
            "اليونان"
          ],
          "reasons": [
            "على المتوسط والأطلسي مع بعض",
            "ساحلها الجنوبي على المتوسط",
            "من أشهر دول المتوسط"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Portugal, Location",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/europe/po.json",
              "quote": "Southwestern Europe, bordering the North Atlantic Ocean, west of Spain"
            },
            {
              "source": "CIA World Factbook archive: Spain, Location",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/europe/sp.json",
              "quote": "Southwestern Europe, bordering the Mediterranean Sea, North Atlantic Ocean, Bay of Biscay, and Pyrenees Mountains; southwest of France"
            },
            {
              "source": "CIA World Factbook archive: Greece, Location",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/europe/gr.json",
              "quote": "Southern Europe, bordering the Aegean Sea, Ionian Sea, and the Mediterranean Sea, between Albania and Turkey"
            },
            {
              "source": "CIA World Factbook archive: Monaco, Location",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/europe/mn.json",
              "quote": "Western Europe, bordering the Mediterranean Sea on the southern coast of France, near the border with Italy"
            }
          ]
        },
        {
          "key": "bor-ie-uk",
          "variant": "has-border",
          "difficulty": "medium",
          "brief": "أيرلندا لها حدود برية مع بريطانيا، عند أيرلندا الشمالية.",
          "subject": [
            "أيرلندا",
            "بريطانيا"
          ],
          "prompt": "أي دولة من هذي لها حدود برية مع بريطانيا؟",
          "options": [
            "أيرلندا",
            "فرنسا",
            "بلجيكا",
            "هولندا"
          ],
          "reasons": [
            "بينهم بحر ونفق",
            "قريبة، وبينهم بحر",
            "قريبة، وبينهم بحر"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: United Kingdom, Border countries",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/europe/uk.json",
              "quote": "Ireland 499 km"
            }
          ]
        },
        {
          "key": "bor-it-not-germany",
          "variant": "no-border",
          "difficulty": "medium",
          "brief": "إيطاليا ما لها حدود مع ألمانيا، بينهم النمسا وسويسرا.",
          "subject": [
            "إيطاليا",
            "ألمانيا"
          ],
          "prompt": "أي دولة من هذي ما لها حدود مع ألمانيا؟",
          "options": [
            "إيطاليا",
            "الدنمارك",
            "بولندا",
            "هولندا"
          ],
          "reasons": [
            "جارة ألمانيا من الشمال",
            "جارة ألمانيا من الشرق",
            "جارة ألمانيا من الغرب"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Germany, Border countries",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/europe/gm.json",
              "quote": "Austria 801 km; Belgium 133 km; Czechia 704 km; Denmark 140 km; France 418 km; Luxembourg 128 km; Netherlands 575 km; Poland 447 km; Switzerland 348 km"
            }
          ],
          "tags": [
            "pair:num-de-neighbours+bor-it-not-germany"
          ]
        },
        {
          "key": "bor-no-russia",
          "variant": "has-border",
          "difficulty": "hard",
          "brief": "النرويج لها حدود مع روسيا في أقصى الشمال، 191 كيلو.",
          "subject": [
            "النرويج",
            "روسيا"
          ],
          "prompt": "أي دولة من هذي لها حدود مع روسيا؟",
          "options": [
            "النرويج",
            "السويد",
            "الدنمارك",
            "ألمانيا"
          ],
          "reasons": [
            "قريبة، وبينهم فنلندا",
            "من دول الشمال",
            "كبيرة ومن جهة الشرق"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Norway, Border countries",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/europe/no.json",
              "quote": "Finland 709 km; Sweden 1,666 km; Russia 191 km"
            },
            {
              "source": "CIA World Factbook archive: Sweden, Border countries",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/europe/sw.json",
              "quote": "Finland 545 km; Norway 1,666 km"
            },
            {
              "source": "CIA World Factbook archive: Denmark, Border countries",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/europe/da.json",
              "quote": "Germany 140 km; Canada 1.3 km"
            },
            {
              "source": "CIA World Factbook archive: Germany, Border countries",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/europe/gm.json",
              "quote": "Austria 801 km; Belgium 133 km; Czechia 704 km; Denmark 140 km; France 418 km; Luxembourg 128 km; Netherlands 575 km; Poland 447 km; Switzerland 348 km"
            }
          ]
        }
      ]
    },
    {
      "familyKey": "country-phrase",
      "name": "جملة من عندهم",
      "description": "كلمة أو جملة مشهورة عن بلد واحد من الخيارات، والسؤال وين يقولونها. بدون سخرية من لهجة ولا من أحد. كل سؤال من القائمة بالحرف (content-sources/world/western-europe/phrases.json)، وممنوع أي سؤال من برا القائمة.",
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
          "capacity": 7
        }
      ],
      "capacity": 7,
      "bank": [
        {
          "key": "phr-it-mamma-mia",
          "variant": "who-says",
          "difficulty": "easy",
          "brief": "«ماما ميا» كلمة تعجب إيطالية.",
          "subject": [
            "ماما ميا",
            "إيطاليا"
          ],
          "prompt": "وين يقولون «ماما ميا»؟",
          "options": [
            "إيطاليا",
            "إسبانيا",
            "اليونان",
            "فرنسا"
          ],
          "reasons": [
            "لغتهم قريبة",
            "بلد قريب ونفس الحماس",
            "جارة إيطاليا"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/mamma_mia",
              "quote": "A mild expression of surprise, supposedly used by Italians."
            }
          ]
        },
        {
          "key": "phr-pt-obrigado",
          "variant": "who-says",
          "difficulty": "medium",
          "brief": "«أوبريقادو» شكرًا بالبرتغالي.",
          "subject": [
            "أوبريقادو",
            "البرتغال"
          ],
          "prompt": "وين يقولون «أوبريقادو» يعني «شكرًا»؟",
          "options": [
            "البرتغال",
            "إسبانيا",
            "إيطاليا",
            "اليونان"
          ],
          "reasons": [
            "جارة ولغتها قريبة",
            "لغتها قريبة بعد",
            "بلد سياحي على البحر"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/obrigado",
              "quote": "thanks; thank you"
            },
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/obrigado",
              "quote": "Obrigado por tudo. ― Thank you for everything."
            }
          ],
          "tags": [
            "phrase:thanks-or-hello"
          ]
        },
        {
          "key": "phr-de-danke",
          "variant": "who-says",
          "difficulty": "easy",
          "brief": "«دانكي» شكرًا بالألماني.",
          "subject": [
            "دانكي",
            "ألمانيا"
          ],
          "prompt": "وين يقولون «دانكي» يعني «شكرًا»؟",
          "options": [
            "ألمانيا",
            "السويد",
            "فرنسا",
            "الدنمارك"
          ],
          "reasons": [
            "كلمتهم «تاك»",
            "جارة ألمانيا",
            "جارة وكلمتهم «تاك»"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/danke",
              "quote": "thanks, thank you"
            }
          ],
          "tags": [
            "phrase:thanks-or-hello"
          ]
        },
        {
          "key": "phr-fr-cest-la-vie",
          "variant": "who-says",
          "difficulty": "easy",
          "brief": "«سي لا في» جملة فرنسية معناها هذي الحياة.",
          "subject": [
            "سي لا في",
            "فرنسا"
          ],
          "prompt": "وين يقولون «سي لا في» يعني «هذي الحياة»؟",
          "options": [
            "فرنسا",
            "إيطاليا",
            "إسبانيا",
            "البرتغال"
          ],
          "reasons": [
            "لغتهم قريبة",
            "عندهم «لا فيدا»",
            "لغتهم قريبة من الإسباني"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/c'est_la_vie",
              "quote": "An unadapted borrowing from French c'est la vie."
            },
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/c'est_la_vie",
              "quote": "that's life, such is life"
            }
          ]
        },
        {
          "key": "phr-gr-kalimera",
          "variant": "who-says",
          "difficulty": "medium",
          "brief": "«كاليميرا» صباح الخير باليوناني.",
          "subject": [
            "كاليميرا",
            "اليونان"
          ],
          "prompt": "وين يقولون «كاليميرا» يعني «صباح الخير»؟",
          "options": [
            "اليونان",
            "إيطاليا",
            "البرتغال",
            "إسبانيا"
          ],
          "reasons": [
            "رنّتها إيطالية",
            "تحسبها برتغالي",
            "رنّتها إسبانية"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%CE%BA%CE%B1%CE%BB%CE%B7%CE%BC%CE%AD%CF%81%CE%B1",
              "quote": "good morning, hello, good day"
            }
          ]
        },
        {
          "key": "phr-es-vamos",
          "variant": "who-says",
          "difficulty": "easy",
          "brief": "«فاموس» كلمة إسبانية معناها يلا.",
          "subject": [
            "فاموس",
            "إسبانيا"
          ],
          "prompt": "وين يقولون «فاموس» يعني «يلا»؟",
          "options": [
            "إسبانيا",
            "إيطاليا",
            "فرنسا",
            "اليونان"
          ],
          "reasons": [
            "يقولون «أنديامو»",
            "يقولون «أليه»",
            "بلد على نفس البحر"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/vamos",
              "quote": "come on! (not in the disbelief sense)"
            }
          ]
        },
        {
          "key": "phr-fr-oh-la-la",
          "variant": "who-says",
          "difficulty": "easy",
          "brief": "«أوه لا لا» كلمة تعجب فرنسية.",
          "subject": [
            "أوه لا لا",
            "فرنسا"
          ],
          "prompt": "وين يقولون «أوه لا لا»؟",
          "options": [
            "فرنسا",
            "إيطاليا",
            "إسبانيا",
            "اليونان"
          ],
          "reasons": [
            "يقولون «ماما ميا»",
            "بلد كلامه حماسي",
            "بلد قريب ونفس الحماس"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/oh_l%C3%A0_l%C3%A0",
              "quote": "Expression of surprise."
            },
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/ooh_la_la",
              "quote": "From French oh là là / ouh là là, an exclamation of surprise, concern, or dismay."
            }
          ]
        }
      ]
    },
    {
      "familyKey": "landmark-place",
      "name": "وين يقع؟",
      "description": "صورة حقيقية لمعلم مشهور، والسؤال عن دولته أو مدينته. المحرك يجيب الصورة ويتأكد إنها المعلم نفسه وما فيها شي يكشف الجواب. اكتب في `imageSubject` اسم المعلم الإنجليزي المعروف، بدون اسم الدولة ولا المدينة إلا إذا كان جزء منه. كل سؤال من القائمة بالحرف (content-sources/world/western-europe/landmarks.json)، وممنوع أي سؤال من برا القائمة.",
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
          "capacity": 12
        },
        {
          "key": "city",
          "name": "في أي مدينة؟",
          "brief": "المعلم في الصورة، والجواب مدينته.",
          "capacity": 4
        }
      ],
      "capacity": 16,
      "bank": [
        {
          "key": "lan-pisa-tower",
          "variant": "country",
          "difficulty": "easy",
          "brief": "برج بيزا المايل في مدينة بيزا في إيطاليا. لازم يبان في الصورة: the leaning white tower؛ وما يبان: a sign, caption or flag that names the country",
          "subject": [
            "برج بيزا",
            "Leaning Tower of Pisa"
          ],
          "prompt": "برج بيزا في أي دولة؟",
          "options": [
            "إيطاليا",
            "إسبانيا",
            "فرنسا",
            "اليونان"
          ],
          "reasons": [
            "بلد جنبها على البحر",
            "بلد برج مشهور ثاني",
            "بلد آثار قديمة"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Leaning_Tower_of_Pisa",
              "quote": "one of the most visited tourist attractions in the world as well as an architectural icon of Italy"
            }
          ],
          "pictureShows": "the leaning white tower",
          "pictureHides": [
            "a sign, caption or flag that names the country",
            "the flag of Saudi Arabia"
          ],
          "tags": [
            "place:برج بيزا"
          ]
        },
        {
          "key": "lan-alhambra",
          "variant": "city",
          "difficulty": "medium",
          "brief": "قصر الحمراء في غرناطة، مو في قرطبة. لازم يبان في الصورة: the red palace walls and towers on the hill؛ وما يبان: a sign, caption or flag that names the city, state or region",
          "subject": [
            "قصر الحمراء",
            "Alhambra"
          ],
          "prompt": "قصر الحمراء في أي مدينة؟",
          "options": [
            "غرناطة",
            "قرطبة",
            "إشبيلية",
            "طليطلة"
          ],
          "reasons": [
            "أشهر مدن الأندلس",
            "مدينة أندلسية وفيها قصر",
            "مدينة أندلسية قديمة"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Alhambra",
              "quote": "is a palace and fortress complex located in Granada, Spain."
            }
          ],
          "pictureShows": "the red palace walls and towers on the hill",
          "pictureHides": [
            "a sign, caption or flag that names the city, state or region",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "lan-hallstatt",
          "variant": "country",
          "difficulty": "easy",
          "brief": "هالشتات قرية على بحيرة في النمسا. لازم يبان في الصورة: the wooden houses and the church tower on the lake؛ وما يبان: a sign, caption or flag that names the country",
          "subject": [
            "هالشتات",
            "Hallstatt"
          ],
          "prompt": "قرية هالشتات في أي دولة؟",
          "options": [
            "النمسا",
            "سويسرا",
            "ألمانيا",
            "النرويج"
          ],
          "reasons": [
            "بلد البحيرات والجبال",
            "جارة وتتكلم نفس اللغة",
            "بلد بيوت خشب على الماء"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Hallstatt",
              "quote": "is a small town in the Gmunden District of the Austrian state of Upper Austria."
            }
          ],
          "pictureShows": "the wooden houses and the church tower on the lake",
          "pictureHides": [
            "a sign, caption or flag that names the country",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "lan-lake-como",
          "variant": "country",
          "difficulty": "medium",
          "brief": "بحيرة كومو في شمال إيطاليا. لازم يبان في الصورة: a lake town with coloured houses under mountains؛ وما يبان: a sign, caption or flag that names the country",
          "subject": [
            "بحيرة كومو",
            "Lake Como"
          ],
          "prompt": "بحيرة كومو في أي دولة؟",
          "options": [
            "إيطاليا",
            "سويسرا",
            "فرنسا",
            "النمسا"
          ],
          "reasons": [
            "حدودها قريبة من البحيرة",
            "بلد بحيرات وجبال الألب",
            "بلد البحيرات"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Lake_Como",
              "quote": "Lake Como, also known as Lario, is a lake of glacial origin in Lombardy, Italy."
            }
          ],
          "pictureShows": "a lake town with coloured houses under mountains",
          "pictureHides": [
            "a sign, caption or flag that names the country",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "lan-versailles",
          "variant": "country",
          "difficulty": "easy",
          "brief": "قصر فرساي قريب من باريس في فرنسا. لازم يبان في الصورة: the wide palace front or its gardens؛ وما يبان: a sign, caption or flag that names the country",
          "subject": [
            "قصر فرساي",
            "Palace of Versailles"
          ],
          "prompt": "قصر فرساي في أي دولة؟",
          "options": [
            "فرنسا",
            "النمسا",
            "بريطانيا",
            "إسبانيا"
          ],
          "reasons": [
            "عندهم قصر شونبرون",
            "بلد القصور",
            "عندهم قصور كبيرة"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Palace_of_Versailles",
              "quote": "is a château and historic monument in Versailles in the Yvelines department of France, southwest of Paris."
            }
          ],
          "pictureShows": "the wide palace front or its gardens",
          "pictureHides": [
            "a sign, caption or flag that names the country",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "lan-titisee",
          "variant": "country",
          "difficulty": "medium",
          "brief": "بحيرة تيتيزي في الغابة السوداء في ألمانيا. لازم يبان في الصورة: the lake with forest hills around it؛ وما يبان: a sign, caption or flag that names the country",
          "subject": [
            "بحيرة تيتيزي",
            "Titisee"
          ],
          "prompt": "بحيرة تيتيزي في أي دولة؟",
          "options": [
            "ألمانيا",
            "سويسرا",
            "النمسا",
            "هولندا"
          ],
          "reasons": [
            "بلد البحيرات",
            "عندهم زيلامسي",
            "بلد قريب وفيه ماء كثير"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Titisee",
              "quote": "is a lake in the southern Black Forest in Baden-Württemberg."
            }
          ],
          "pictureShows": "the lake with forest hills around it",
          "pictureHides": [
            "a sign, caption or flag that names the country",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "lan-zell-am-see",
          "variant": "country",
          "difficulty": "easy",
          "brief": "زيلامسي مدينة على بحيرة في النمسا. لازم يبان في الصورة: the town beside the lake under snowy mountains؛ وما يبان: a sign, caption or flag that names the country",
          "subject": [
            "زيلامسي",
            "Zell am See"
          ],
          "prompt": "زيلامسي في أي دولة؟",
          "options": [
            "النمسا",
            "سويسرا",
            "ألمانيا",
            "إيطاليا"
          ],
          "reasons": [
            "أشهر بلد للبحيرات والثلج",
            "اسمها ألماني",
            "فيها جبال الألب بعد"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Zell_am_See",
              "quote": "Zell am See  is the administrative capital of the Zell am See District in the Austrian state of Salzburg."
            }
          ],
          "pictureShows": "the town beside the lake under snowy mountains",
          "pictureHides": [
            "a sign, caption or flag that names the country",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "lan-neuschwanstein",
          "variant": "country",
          "difficulty": "medium",
          "brief": "قلعة نويشفانشتاين فوق تل في ألمانيا. لازم يبان في الصورة: the whole white castle with pointed blue-grey towers on its hill, forest and mountains around it؛ وما يبان: a sign or caption with the castle name, a German or Bavarian flag, the smaller yellow Hohenschwangau castle as the main subject",
          "subject": [
            "قلعة نويشفانشتاين",
            "Neuschwanstein Castle"
          ],
          "prompt": "هالقلعة في أي دولة؟",
          "options": [
            "ألمانيا",
            "النمسا",
            "سويسرا",
            "فرنسا"
          ],
          "reasons": [
            "الحدود قريبة من القلعة",
            "بلد جبال وقلاع",
            "بلد القصور"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Neuschwanstein_Castle",
              "quote": "is a 19th-century historicist palace on a rugged hill of the foothills of the Alps in the south of Germany, near the border with Austria."
            }
          ],
          "pictureShows": "the whole white castle with pointed blue-grey towers on its hill, forest and mountains around it",
          "pictureHides": [
            "a sign or caption with the castle name, a German or Bavarian flag, the smaller yellow Hohenschwangau castle as the main subject",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "lan-interlaken",
          "variant": "country",
          "difficulty": "easy",
          "brief": "إنترلاكن بين بحيرتين في سويسرا. لازم يبان في الصورة: the town in a valley between two lakes؛ وما يبان: a sign, caption or flag that names the country",
          "subject": [
            "إنترلاكن",
            "Interlaken"
          ],
          "prompt": "إنترلاكن في أي دولة؟",
          "options": [
            "سويسرا",
            "النمسا",
            "ألمانيا",
            "إيطاليا"
          ],
          "reasons": [
            "عندهم زيلامسي وهالشتات",
            "اسمها ألماني",
            "عندهم بحيرات الشمال"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Interlaken",
              "quote": "is a Swiss town and municipality in the Interlaken-Oberhasli administrative district in the canton of Bern."
            }
          ],
          "pictureShows": "the town in a valley between two lakes",
          "pictureHides": [
            "a sign, caption or flag that names the country",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "lan-santorini",
          "variant": "country",
          "difficulty": "easy",
          "brief": "سانتوريني جزيرة في اليونان. لازم يبان في الصورة: white houses with blue domes above the sea؛ وما يبان: a sign, caption or flag that names the country",
          "subject": [
            "سانتوريني",
            "Santorini"
          ],
          "prompt": "جزيرة سانتوريني في أي دولة؟",
          "options": [
            "اليونان",
            "إيطاليا",
            "إسبانيا",
            "تركيا"
          ],
          "reasons": [
            "اسمها يشبه الإيطالي",
            "بلد جزر سياحية",
            "قريبة من نفس البحر"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Santorini",
              "quote": "Santorini, officially Thira or Thera, is a Greek island in the southern Aegean Sea, about 200 km (120 mi) southeast from the mainland."
            }
          ],
          "pictureShows": "white houses with blue domes above the sea",
          "pictureHides": [
            "a sign, caption or flag that names the country",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "lan-keukenhof",
          "variant": "country",
          "difficulty": "medium",
          "brief": "حدائق كوكينهوف حدائق الزنبق في هولندا. لازم يبان في الصورة: rows of coloured tulips؛ وما يبان: a sign, caption or flag that names the country",
          "subject": [
            "حدائق كوكينهوف",
            "Keukenhof"
          ],
          "prompt": "حدائق كوكينهوف في أي دولة؟",
          "options": [
            "هولندا",
            "بلجيكا",
            "ألمانيا",
            "الدنمارك"
          ],
          "reasons": [
            "جارة هولندا ولغتها قريبة",
            "اسمها قريب من الألماني",
            "بلد حدائق"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Keukenhof",
              "quote": "'Kitchen garden'), also known as the Garden of Europe, is one of the world's largest flower gardens, situated in the municipality of Lisse, in the Netherlands."
            }
          ],
          "pictureShows": "rows of coloured tulips",
          "pictureHides": [
            "a sign, caption or flag that names the country",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "lan-colosseum",
          "variant": "city",
          "difficulty": "easy",
          "brief": "الكولوسيوم ملعب قديم في روما. لازم يبان في الصورة: the round ancient arena؛ وما يبان: a sign, caption or flag that names the city, state or region",
          "subject": [
            "الكولوسيوم",
            "Colosseum"
          ],
          "prompt": "الكولوسيوم في أي مدينة؟",
          "options": [
            "روما",
            "أثينا",
            "ميلانو",
            "نابولي"
          ],
          "reasons": [
            "مدينة الآثار اليونانية",
            "أشهر مدينة إيطالية بعد روما",
            "مدينة إيطالية قديمة"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Colosseum",
              "quote": "is an elliptical amphitheatre in the centre of the city of Rome, Italy, just east of the Roman Forum."
            }
          ],
          "pictureShows": "the round ancient arena",
          "pictureHides": [
            "a sign, caption or flag that names the city, state or region",
            "the flag of Saudi Arabia"
          ],
          "tags": [
            "place:الكولوسيوم"
          ]
        },
        {
          "key": "lan-stonehenge",
          "variant": "country",
          "difficulty": "medium",
          "brief": "ستونهنج حجارة واقفة من قبل آلاف السنين في بريطانيا. لازم يبان في الصورة: the circle of standing stones؛ وما يبان: a sign, caption or flag that names the country",
          "subject": [
            "ستونهنج",
            "Stonehenge"
          ],
          "prompt": "حجارة ستونهنج في أي دولة؟",
          "options": [
            "بريطانيا",
            "أيرلندا",
            "فرنسا",
            "النرويج"
          ],
          "reasons": [
            "بلد مروج خضراء جنبها",
            "عندهم حجارة قديمة بعد",
            "بلد أساطير قديمة"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Stonehenge",
              "quote": "Stonehenge is a prehistoric megalithic structure on Salisbury Plain in Wiltshire, England, two miles (3 km) west of Amesbury."
            }
          ],
          "pictureShows": "the circle of standing stones",
          "pictureHides": [
            "a sign, caption or flag that names the country",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "lan-la-rambla",
          "variant": "city",
          "difficulty": "medium",
          "brief": "لا رامبلا أشهر شارع مشاة في برشلونة. لازم يبان في الصورة: the wide tree-lined walking street؛ وما يبان: a sign, caption or flag that names the city, state or region",
          "subject": [
            "لا رامبلا",
            "La Rambla, Barcelona"
          ],
          "prompt": "شارع لا رامبلا في أي مدينة؟",
          "options": [
            "برشلونة",
            "مدريد",
            "فالنسيا",
            "لشبونة"
          ],
          "reasons": [
            "العاصمة",
            "مدينة إسبانية على البحر",
            "مدينة قريبة وفيها شوارع مشاة"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/La_Rambla,_Barcelona",
              "quote": "La Rambla (Catalan pronunciation: [lə ˈramblə]) is considered the most well known street in central Barcelona."
            }
          ],
          "pictureShows": "the wide tree-lined walking street",
          "pictureHides": [
            "a sign, caption or flag that names the city, state or region",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "lan-rialto",
          "variant": "city",
          "difficulty": "medium",
          "brief": "جسر ريالتو فوق القناة الكبرى في البندقية. لازم يبان في الصورة: the white stone arch bridge over the canal؛ وما يبان: a sign, caption or flag that names the city, state or region",
          "subject": [
            "جسر ريالتو",
            "Rialto Bridge"
          ],
          "prompt": "جسر ريالتو في أي مدينة؟",
          "options": [
            "البندقية",
            "فلورنسا",
            "روما",
            "فيرونا"
          ],
          "reasons": [
            "عندهم جسر قديم مشهور",
            "مدينة جسور على نهر",
            "مدينة إيطالية قديمة"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Rialto_Bridge",
              "quote": "is the oldest of the four bridges spanning the Grand Canal in Venice, Italy."
            }
          ],
          "pictureShows": "the white stone arch bridge over the canal",
          "pictureHides": [
            "a sign, caption or flag that names the city, state or region",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "lan-blue-lagoon",
          "variant": "country",
          "difficulty": "medium",
          "brief": "بلو لاقون بركة ماء حار في آيسلندا. لازم يبان في الصورة: milky blue hot water among black rocks؛ وما يبان: a sign, caption or flag that names the country",
          "subject": [
            "بلو لاقون",
            "Blue Lagoon"
          ],
          "prompt": "حمّامات بلو لاقون في أي دولة؟",
          "options": [
            "آيسلندا",
            "النرويج",
            "فنلندا",
            "سويسرا"
          ],
          "reasons": [
            "بلد برد وطبيعة",
            "بلد الساونا",
            "بلد ينابيع حارة"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Blue_Lagoon_(geothermal_spa)",
              "quote": "is a geothermal spa in southwestern Iceland."
            }
          ],
          "pictureShows": "milky blue hot water among black rocks",
          "pictureHides": [
            "a sign, caption or flag that names the country",
            "the flag of Saudi Arabia"
          ]
        }
      ]
    },
    {
      "familyKey": "country-numbers",
      "name": "أرقام الدولة",
      "description": "رقم مشهور عن دولة أو شي فيها، يقدر اللاعب يقرّب له بدون ما يحفظه. المؤشر ووحدته من القائمة. كل سؤال من القائمة بالحرف (content-sources/world/western-europe/numbers.json)، وممنوع أي سؤال من برا القائمة.",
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
          "key": "num-it-pisa-tilt",
          "variant": "landmark",
          "difficulty": "medium",
          "brief": "برج بيزا مايل 4 درجات تقريبًا، بالضبط 3.97.",
          "subject": [
            "برج بيزا",
            "Leaning Tower of Pisa"
          ],
          "prompt": "كم درجة يميل برج بيزا؟",
          "correctValue": 4,
          "slider": {
            "mode": "numeric-range",
            "min": 0,
            "max": 20,
            "step": 0.5,
            "unit": "درجة",
            "unitPlural": "درجات"
          },
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Leaning_Tower_of_Pisa",
              "quote": "which reduced the tilt to 3.97 degrees"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Leaning_Tower_of_Pisa",
              "quote": "Guinness World Records measured the Pisa and Suurhusen towers, finding Pisa's tilt to be 3.97 degrees"
            }
          ],
          "tags": [
            "place:برج بيزا"
          ]
        },
        {
          "key": "num-fr-eiffel",
          "variant": "landmark",
          "difficulty": "easy",
          "brief": "طول برج إيفل 330 متر مع الهوائي.",
          "subject": [
            "برج إيفل",
            "Eiffel Tower"
          ],
          "prompt": "كم متر طول برج إيفل؟",
          "correctValue": 330,
          "slider": {
            "mode": "numeric-range",
            "min": 100,
            "max": 400,
            "step": 2,
            "unit": "متر"
          },
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Eiffel_Tower",
              "quote": "The tower is 330 metres (1,083 ft) tall"
            },
            {
              "source": "Wikipedia (fr)",
              "url": "https://fr.wikipedia.org/wiki/Tour_Eiffel",
              "quote": "Hauteur 330 m en 2022"
            }
          ],
          "tags": [
            "unit:متر"
          ]
        },
        {
          "key": "num-gb-london-eye",
          "variant": "landmark",
          "difficulty": "medium",
          "brief": "في عين لندن 32 كبينة.",
          "subject": [
            "عين لندن",
            "London Eye"
          ],
          "prompt": "كم كبينة في عين لندن؟",
          "correctValue": 32,
          "slider": {
            "mode": "numeric-range",
            "min": 10,
            "max": 90,
            "step": 1,
            "unit": "كبينة",
            "unitPlural": "كباين"
          },
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/London_Eye",
              "quote": "Each of the 32 ovoidal capsules"
            },
            {
              "source": "Wikipedia (de)",
              "url": "https://de.wikipedia.org/wiki/London_Eye",
              "quote": "Das London Eye besitzt 32 bodentief verglaste und klimatisierte Gondeln"
            }
          ]
        },
        {
          "key": "num-de-states",
          "variant": "count",
          "difficulty": "easy",
          "brief": "في ألمانيا 16 ولاية.",
          "subject": [
            "ألمانيا",
            "Germany"
          ],
          "prompt": "كم ولاية في ألمانيا؟",
          "correctValue": 16,
          "slider": {
            "mode": "numeric-range",
            "min": 5,
            "max": 50,
            "step": 1,
            "unit": "ولاية",
            "unitPlural": "ولايات"
          },
          "readings": [
            {
              "source": "CIA World Factbook archive: Germany",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/europe/gm.json",
              "quote": "16 states"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/States_of_Germany",
              "quote": "a federation consisting of sixteen states"
            }
          ]
        },
        {
          "key": "num-gb-fr-channel-tunnel",
          "variant": "landmark",
          "difficulty": "easy",
          "brief": "طول نفق المانش بين بريطانيا وفرنسا 50 كيلو.",
          "subject": [
            "نفق المانش",
            "Channel Tunnel"
          ],
          "prompt": "كم كيلو طول نفق المانش؟",
          "correctValue": 50,
          "slider": {
            "mode": "numeric-range",
            "min": 10,
            "max": 70,
            "step": 1,
            "unit": "كيلو",
            "unitPlural": "كيلو"
          },
          "readings": [
            {
              "source": "Getlink (Eurotunnel)",
              "url": "https://www.getlinkgroup.com/en/our-group/eurotunnel/channel-tunnel/",
              "quote": "each 50km long"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Channel_Tunnel",
              "quote": "50.46"
            }
          ]
        },
        {
          "key": "num-eu-flag-stars",
          "variant": "count",
          "difficulty": "easy",
          "brief": "في علم الاتحاد الأوروبي 12 نجمة، وما لها علاقة بعدد الدول.",
          "subject": [
            "الاتحاد الأوروبي",
            "European Union"
          ],
          "prompt": "كم نجمة في علم الاتحاد الأوروبي؟",
          "correctValue": 12,
          "slider": {
            "mode": "numeric-range",
            "min": 0,
            "max": 50,
            "step": 1,
            "unit": "نجمة",
            "unitPlural": "نجوم"
          },
          "readings": [
            {
              "source": "European Union",
              "url": "https://european-union.europa.eu/principles-countries-history/symbols/european-flag_en",
              "quote": "It features a circle of 12 gold stars on a blue background"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Flag_of_Europe",
              "quote": "A circle of twelve five-pointed yellow stars on a blue field"
            }
          ]
        },
        {
          "key": "num-gb-buckingham-rooms",
          "variant": "landmark",
          "difficulty": "easy",
          "brief": "في قصر باكنغهام 775 غرفة.",
          "subject": [
            "قصر باكنغهام",
            "Buckingham Palace"
          ],
          "prompt": "كم غرفة في قصر باكنغهام؟",
          "correctValue": 775,
          "slider": {
            "mode": "numeric-range",
            "min": 100,
            "max": 1000,
            "step": 5,
            "unit": "غرفة"
          },
          "readings": [
            {
              "source": "The Royal Family",
              "url": "https://www.royal.uk/royal-residences-buckingham-palace",
              "quote": "Buckingham Palace has 775 rooms"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Buckingham_Palace",
              "quote": "The palace has 775 rooms"
            }
          ]
        },
        {
          "key": "num-de-neighbours",
          "variant": "count",
          "difficulty": "medium",
          "brief": "9 دول لها حدود مع ألمانيا: الدنمارك وبولندا والتشيك والنمسا وسويسرا وفرنسا ولوكسمبورغ وبلجيكا وهولندا.",
          "subject": [
            "ألمانيا",
            "Germany"
          ],
          "prompt": "كم دولة لها حدود مع ألمانيا؟",
          "correctValue": 9,
          "slider": {
            "mode": "numeric-range",
            "min": 0,
            "max": 40,
            "step": 1,
            "unit": "دولة",
            "unitPlural": "دول"
          },
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Geography_of_Germany",
              "quote": "It shares borders with nine countries"
            },
            {
              "source": "CIA World Factbook archive: Germany",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/europe/gm.json",
              "quote": "Austria 801 km; Belgium 133 km; Czechia 704 km; Denmark 140 km; France 418 km; Luxembourg 128 km; Netherlands 575 km; Poland 447 km; Switzerland 348 km"
            }
          ],
          "tags": [
            "pair:num-de-neighbours+bor-it-not-germany"
          ]
        }
      ]
    },
    {
      "familyKey": "country-line",
      "name": "على الخط",
      "description": "شي بين طرفين يعرفهم الكل: دولة بين دولتين بالمساحة، أو معلم بين معلمين بالعمر، أو مكان بين مكانين بالطريق أو بالارتفاع. ما يبان على الخط أي رقم، والكشف يقول الجواب بالكلام. كل سؤال من القائمة بالحرف (content-sources/world/western-europe/line.json)، وممنوع أي سؤال من برا القائمة.",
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
          "key": "lin-it-pisa-age",
          "variant": "age",
          "difficulty": "medium",
          "brief": "برج بيزا بدأ بناؤه سنة 1173. (1173 + 2600) / (2010 + 2600) = 82%",
          "subject": [
            "برج بيزا",
            "Leaning Tower of Pisa"
          ],
          "prompt": "وين يجي برج بيزا بالعمر بين الأهرامات وبرج خليفة؟",
          "correctValue": 82,
          "slider": {
            "mode": "between-anchors",
            "min": 0,
            "max": 100,
            "step": 1,
            "leftAnchor": "الأهرامات",
            "rightAnchor": "برج خليفة"
          },
          "answerLabel": "بدأ بناؤه سنة 1173",
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Leaning_Tower_of_Pisa",
              "quote": "On 9 August 1173, the foundations of the tower were laid."
            },
            {
              "source": "Wikipedia (de)",
              "url": "https://de.wikipedia.org/wiki/Schiefer_Turm_von_Pisa",
              "quote": "Grundsteinlegung am 9. August 1173"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Great_Pyramid_of_Giza",
              "quote": "Constructedc. 2600 BC"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Burj_Khalifa",
              "quote": "Opened4 January 2010"
            }
          ],
          "tags": [
            "ends:الأهرامات|برج خليفة",
            "place:برج بيزا",
            "pair:lin-it-pisa-age+lin-it-colosseum-age",
            "pair:lin-it-pisa-age+lin-in-taj-age",
            "pair:lin-it-pisa-age+lin-us-white-house-age"
          ]
        },
        {
          "key": "lin-it-colosseum-age",
          "variant": "age",
          "difficulty": "medium",
          "brief": "الكولوسيوم في روما بدأ بناؤه سنة 72. (72 + 2600) / (1173 + 2600) = 71%",
          "subject": [
            "الكولوسيوم",
            "Colosseum"
          ],
          "prompt": "وين يجي الكولوسيوم بالعمر بين الأهرامات وبرج بيزا؟",
          "correctValue": 71,
          "slider": {
            "mode": "between-anchors",
            "min": 0,
            "max": 100,
            "step": 1,
            "leftAnchor": "الأهرامات",
            "rightAnchor": "برج بيزا"
          },
          "answerLabel": "بعد الأهرامات بأكثر من 2600 سنة",
          "readings": [
            {
              "source": "Wikipedia (de)",
              "url": "https://de.wikipedia.org/wiki/Kolosseum",
              "quote": "Zwischen 72 und 80 n. Chr. errichtet"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Colosseum",
              "quote": "and was completed in AD 80 under his successor"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Great_Pyramid_of_Giza",
              "quote": "Constructedc. 2600 BC"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Leaning_Tower_of_Pisa",
              "quote": "On 9 August 1173, the foundations of the tower were laid."
            }
          ],
          "tags": [
            "ends:الأهرامات|برج بيزا",
            "place:الكولوسيوم",
            "pair:lin-it-pisa-age+lin-it-colosseum-age",
            "pair:lin-it-colosseum-age+lin-sy-umayyad-age",
            "pair:lin-it-colosseum-age+lin-cn-forbidden-city-age",
            "pair:lin-it-colosseum-age+lin-tr-hagia-sophia-age"
          ]
        },
        {
          "key": "lin-gb-underground-age",
          "variant": "age",
          "difficulty": "medium",
          "brief": "مترو لندن افتتح سنة 1863. (1863 - 1792) / (2010 - 1792) = 33%",
          "subject": [
            "مترو لندن",
            "London Underground"
          ],
          "prompt": "وين يجي مترو لندن بالعمر؟",
          "correctValue": 33,
          "slider": {
            "mode": "between-anchors",
            "min": 0,
            "max": 100,
            "step": 1,
            "leftAnchor": "البيت الأبيض",
            "rightAnchor": "برج خليفة"
          },
          "answerLabel": "افتتح سنة 1863، أقدم من برج إيفل",
          "readings": [
            {
              "source": "Wikipedia (de)",
              "url": "https://de.wikipedia.org/wiki/London_Underground",
              "quote": "Eröffnung10. Januar 1863"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/London_Underground",
              "quote": "(1863–pres.)"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/White_House",
              "quote": "Construction startedOctober 13, 1792"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Burj_Khalifa",
              "quote": "Opened4 January 2010"
            }
          ],
          "tags": [
            "ends:البيت الأبيض|برج خليفة",
            "pair:lin-eg-suez-age+lin-gb-underground-age",
            "pair:lin-gb-underground-age+lin-us-white-house-age"
          ]
        },
        {
          "key": "lin-gb-area",
          "variant": "area",
          "difficulty": "medium",
          "brief": "بريطانيا مساحتها 244 ألف كيلو مربع. (243,610 - 760) / (2,149,690 - 760) = 11%",
          "subject": [
            "بريطانيا",
            "United Kingdom"
          ],
          "prompt": "وين تجي بريطانيا بالمساحة بين البحرين والسعودية؟",
          "correctValue": 11,
          "slider": {
            "mode": "between-anchors",
            "min": 0,
            "max": 100,
            "step": 1,
            "leftAnchor": "البحرين",
            "rightAnchor": "السعودية"
          },
          "answerLabel": "السعودية قد بريطانيا 9 مرات تقريبًا",
          "readings": [
            {
              "source": "CIA World Factbook archive: United Kingdom, Area",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/europe/uk.json",
              "quote": "243,610 sq km"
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
          "key": "lin-de-area",
          "variant": "area",
          "difficulty": "medium",
          "brief": "ألمانيا مساحتها 357 ألف كيلو مربع. (357,022 - 760) / (1,001,450 - 760) = 36%",
          "subject": [
            "ألمانيا",
            "Germany"
          ],
          "prompt": "وين تجي ألمانيا بالمساحة بين البحرين ومصر؟",
          "correctValue": 36,
          "slider": {
            "mode": "between-anchors",
            "min": 0,
            "max": 100,
            "step": 1,
            "leftAnchor": "البحرين",
            "rightAnchor": "مصر"
          },
          "answerLabel": "ألمانيا ثلث مساحة مصر تقريبًا",
          "readings": [
            {
              "source": "CIA World Factbook archive: Germany, Area",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/europe/gm.json",
              "quote": "357,022 sq km"
            },
            {
              "source": "CIA World Factbook archive: Bahrain, Area",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/middle-east/ba.json",
              "quote": "760 sq km"
            },
            {
              "source": "CIA World Factbook archive: Egypt, Area",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/africa/eg.json",
              "quote": "1,001,450 sq km"
            }
          ],
          "tags": [
            "ends:البحرين|مصر"
          ]
        },
        {
          "key": "lin-mont-blanc-height",
          "variant": "height",
          "difficulty": "medium",
          "brief": "مون بلان ارتفاعه 4806 متر. (4806 - 3000) / (8849 - 3000) = 31%",
          "subject": [
            "مون بلان",
            "Mont Blanc"
          ],
          "prompt": "وين يجي مون بلان بالارتفاع بين السودة وإفرست؟",
          "correctValue": 31,
          "slider": {
            "mode": "between-anchors",
            "min": 0,
            "max": 100,
            "step": 1,
            "leftAnchor": "السودة",
            "rightAnchor": "إفرست"
          },
          "answerLabel": "مون بلان 4806 متر، أعلى جبال الألب",
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Mont_Blanc",
              "quote": "rising 4,805.59 metres (15,766.4 ft) above sea level"
            },
            {
              "source": "Wikipedia (de)",
              "url": "https://de.wikipedia.org/wiki/Mont_Blanc",
              "quote": "Höhe 4805,59 m"
            },
            {
              "source": "CIA World Factbook archive: Saudi Arabia, Elevation",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/middle-east/sa.json",
              "quote": "As Sarawat range, 3,000 m"
            },
            {
              "source": "CIA World Factbook archive: Nepal, Elevation",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/south-asia/np.json",
              "quote": "8,849 m"
            }
          ],
          "tags": [
            "ends:السودة|إفرست",
            "pair:lin-jp-fuji-height+lin-mont-blanc-height",
            "pair:lin-mont-blanc-height+lin-sa-soudah-height"
          ]
        },
        {
          "key": "lin-at-salzburg-road",
          "variant": "road",
          "difficulty": "medium",
          "brief": "سالزبورغ على خط القطار بين ميونخ وفيينا. ميونخ إلى سالزبورغ 153.5 كيلو (64.9 + 88.6)، وسالزبورغ إلى فيينا 312.2. 153.5 / 465.7 = 33%",
          "subject": [
            "سالزبورغ",
            "Salzburg"
          ],
          "prompt": "وين تجي سالزبورغ على خط قطار ميونخ فيينا؟",
          "correctValue": 33,
          "slider": {
            "mode": "between-anchors",
            "min": 0,
            "max": 100,
            "step": 1,
            "leftAnchor": "ميونخ",
            "rightAnchor": "فيينا"
          },
          "answerLabel": "سالزبورغ تبعد 150 كيلو بس عن ميونخ",
          "readings": [
            {
              "source": "Wikipedia: Munich–Rosenheim railway",
              "url": "https://en.wikipedia.org/wiki/Munich%E2%80%93Rosenheim_railway",
              "quote": "linelength_km=64.9"
            },
            {
              "source": "Wikipedia: Rosenheim–Salzburg railway",
              "url": "https://en.wikipedia.org/wiki/Rosenheim%E2%80%93Salzburg_railway",
              "quote": "linelength_km = 88.6"
            },
            {
              "source": "Wikipedia: Western Railway (Austria), Vienna to Salzburg",
              "url": "https://en.wikipedia.org/wiki/Western_Railway_(Austria)",
              "quote": "linelength_km =  312.2"
            }
          ],
          "tags": [
            "ends:ميونخ|فيينا"
          ]
        }
      ]
    },
    {
      "familyKey": "country-colour-recall",
      "name": "تذكّر اللون",
      "description": "صورة حقيقية لشي لونه مشهور في البلد. تنعرض بالألوان 3 ثواني ثم تصير أبيض وأسود، واللاعب يختار درجة اللون. المحرك يجيب الصورة ويقيس اللون منها. الجزء اللي ينقاس مكتوب في آخر سطر السؤال: انسخه مثل ما هو في `colourTargetPart`. وممنوع اسم اللون في السؤال وفي وصف الصورة. بس الأماكن والأشياء اللي يعرفها الكل، ولون القطعة المطلوبة واحد وواضح. كل سؤال من القائمة بالحرف (content-sources/world/western-europe/colour.json)، وممنوع أي سؤال من برا القائمة.",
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
          "key": "ride",
          "name": "لون تاكسي أو باص",
          "brief": "لون سيارة أو باص أو قطار أو ترام مشهور في البلد.",
          "capacity": 4
        },
        {
          "key": "nature",
          "name": "لون من الطبيعة",
          "brief": "لون موية أو رمل أو زهور مشهورة في البلد.",
          "capacity": 3
        },
        {
          "key": "thing",
          "name": "لون شي مشهور",
          "brief": "لون شي مشهور في شوارع البلد أو مناسباته.",
          "capacity": 2
        }
      ],
      "capacity": 9,
      "bank": [
        {
          "key": "col-gb-london-bus",
          "variant": "ride",
          "difficulty": "easy",
          "brief": "باص لندن أبو دورين أحمر. الجزء اللي ينقاس لونه (colourTargetPart): the painted body of the bus — هيكل الباص",
          "subject": [
            "باص لندن",
            "London bus"
          ],
          "prompt": "تذكّر لون باص لندن",
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Double-decker_bus",
              "quote": "the best-known example being the red London bus"
            }
          ],
          "colourTargetPart": "the painted body of the bus — هيكل الباص",
          "pictureShows": "one double-decker bus, whole, in daylight",
          "pictureHides": [
            "a bus wrapped in advertising, readable plates",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "col-gb-phone-box",
          "variant": "thing",
          "difficulty": "easy",
          "brief": "كشك التلفون في لندن أحمر. الجزء اللي ينقاس لونه (colourTargetPart): the painted frame of the box — هيكل الكشك",
          "subject": [
            "كشك التلفون",
            "telephone box"
          ],
          "prompt": "تذكّر لون كشك التلفون في لندن",
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Red_telephone_box",
              "quote": "the traditional British red telephone kiosk"
            }
          ],
          "colourTargetPart": "the painted frame of the box — هيكل الكشك",
          "pictureShows": "one telephone box, whole, by day",
          "pictureHides": [
            "a repainted box of another colour, people posing in front",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "col-ch-mountain-train",
          "variant": "ride",
          "difficulty": "medium",
          "brief": "قطار جبال الألب السويسري لونه أحمر. الجزء اللي ينقاس لونه (colourTargetPart): the painted body of the train — هيكل القطار",
          "subject": [
            "قطار جبال الألب",
            "Rhaetian Railway"
          ],
          "prompt": "تذكّر لون قطار جبال الألب السويسري",
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Rhaetian_Railway_Ge_4/4_II",
              "quote": "the still contemporary Rhaetian Railway standard red"
            }
          ],
          "colourTargetPart": "the painted body of the train — هيكل القطار",
          "pictureShows": "the train on a bridge or mountain line, close enough to fill a good part of the picture",
          "pictureHides": [
            "a train wrapped in advertising, a blue or yellow train",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "col-pt-lisbon-tram",
          "variant": "ride",
          "difficulty": "easy",
          "brief": "ترام لشبونة القديم أصفر. الجزء اللي ينقاس لونه (colourTargetPart): the painted side of the tram, below the windows — هيكل الترام",
          "subject": [
            "لشبونة",
            "Lisbon"
          ],
          "prompt": "تذكّر لون ترام لشبونة",
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Lisbon",
              "quote": "These distinctive yellow trams are one of the tourist icons of modern Lisbon"
            }
          ],
          "colourTargetPart": "the painted side of the tram, below the windows — هيكل الترام",
          "pictureShows": "one old small tram, whole, in a street by day",
          "pictureHides": [
            "a red or green tourist tram, a tram covered in advertising",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "col-ch-post-bus",
          "variant": "ride",
          "difficulty": "medium",
          "brief": "باص البريد السويسري أصفر، ويمشي في الجبال. الجزء اللي ينقاس لونه (colourTargetPart): the painted body of the bus — هيكل الباص",
          "subject": [
            "باص البريد السويسري",
            "PostBus"
          ],
          "prompt": "تذكّر لون باص البريد السويسري",
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/PostBus_Switzerland",
              "quote": "with a distinctive yellow livery and three-tone horn"
            }
          ],
          "colourTargetPart": "the painted body of the bus — هيكل الباص",
          "pictureShows": "one bus, whole, by day",
          "pictureHides": [
            "a bus covered in advertising, readable plates",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "col-it-capri-cave",
          "variant": "nature",
          "difficulty": "medium",
          "brief": "موية مغارة كابري في إيطاليا تضوي أزرق. الجزء اللي ينقاس لونه (colourTargetPart): the glowing water inside the cave — الموية",
          "subject": [
            "مغارة كابري",
            "Blue Grotto"
          ],
          "prompt": "تذكّر لون الموية في مغارة كابري",
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Blue_Grotto_(Capri)",
              "quote": "giving the water a blue glow that illuminates the cavern"
            }
          ],
          "colourTargetPart": "the glowing water inside the cave — الموية",
          "pictureShows": "the lit water inside the dark cave filling much of the picture",
          "pictureHides": [
            "the cave entrance from outside, faces close up",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "col-ch-brienz-lake",
          "variant": "nature",
          "difficulty": "easy",
          "brief": "بحيرة برينز جنب إنترلاكن في سويسرا لونها فيروزي. الجزء اللي ينقاس لونه (colourTargetPart): the water of the lake — موية البحيرة",
          "subject": [
            "بحيرة برينز",
            "Brienz"
          ],
          "prompt": "تذكّر لون بحيرة برينز في سويسرا",
          "readings": [
            {
              "source": "Wikivoyage",
              "url": "https://en.wikivoyage.org/wiki/Interlaken",
              "quote": "The water in the Brienzersee is a beautiful shade of turquoise."
            }
          ],
          "colourTargetPart": "the water of the lake — موية البحيرة",
          "pictureShows": "the lake water filling at least a third of the picture, in sunlight",
          "pictureHides": [
            "sunset, fog, a view where the sky is larger than the water",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "col-fr-provence-fields",
          "variant": "nature",
          "difficulty": "medium",
          "brief": "حقول الخزامى في بروفانس بنفسجية بالصيف. الجزء اللي ينقاس لونه (colourTargetPart): the flowering lavender rows — صفوف الزهور",
          "subject": [
            "بروفانس",
            "Provence"
          ],
          "prompt": "تذكّر لون حقول بروفانس في فرنسا",
          "readings": [
            {
              "source": "Wikivoyage",
              "url": "https://en.wikivoyage.org/wiki/Provence-Alpes-C%C3%B4te_d%27Azur",
              "quote": "lavender fields bloom from June to August"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Lavandula_angustifolia",
              "quote": "The flowers are typically purple (lavender-coloured)"
            }
          ],
          "colourTargetPart": "the flowering lavender rows — صفوف الزهور",
          "pictureShows": "rows of lavender in bloom filling at least half of the picture, by day",
          "pictureHides": [
            "harvested or green fields, sunset light, people posing",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "col-ie-post-box",
          "variant": "thing",
          "difficulty": "medium",
          "brief": "صندوق البريد في أيرلندا أخضر، وفي بريطانيا أحمر. الجزء اللي ينقاس لونه (colourTargetPart): the painted body of the post box — هيكل الصندوق",
          "subject": [
            "أيرلندا",
            "Ireland"
          ],
          "prompt": "تذكّر لون صندوق البريد في أيرلندا",
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/General_Post_Office",
              "quote": "the repainting of all post boxes in the new Free State in green instead of red"
            }
          ],
          "colourTargetPart": "the painted body of the post box — هيكل الصندوق",
          "pictureShows": "one post box, whole, by day",
          "pictureHides": [
            "a red British post box, a readable street name",
            "the flag of Saudi Arabia"
          ]
        }
      ]
    },
    {
      "familyKey": "word-meaning",
      "name": "عندهم وش معناها؟",
      "description": "كلمة نعرفها، ومعناها عندهم غير. الخيارات الغلط منها معناها عندنا، ولكل واحد سبب يغري. كل سؤال من القائمة بالحرف (content-sources/world/western-europe/meanings.json)، وممنوع أي سؤال من برا القائمة.",
      "playerSolve": "يكتشف إن الكلمة اللي يعرفها معناها عندهم شي ثاني.",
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
          "key": "foreign-word",
          "name": "كلمة من لغتهم",
          "brief": "كلمة من لغتهم تشبه كلمة عندنا، ومعناها ثاني.",
          "capacity": 8
        }
      ],
      "capacity": 8,
      "bank": [
        {
          "key": "mean-it-nonno",
          "variant": "foreign-word",
          "difficulty": "medium",
          "brief": "«نونو» في إيطاليا معناها «الجد».",
          "subject": [
            "نونو",
            "nonno"
          ],
          "prompt": "في إيطاليا، وش معنى «نونو»؟",
          "options": [
            "الجد",
            "البيبي",
            "القطو",
            "الخال"
          ],
          "reasons": [
            "النونو عندنا بيبي",
            "شي صغير مثل النونو",
            "من العائلة بعد"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/nonno",
              "quote": "nonno m (plural nonni, feminine nonna, diminutive nonnétto or nonnìno, pejorative nonnàccio, endearing nonnùccio) grandfather"
            },
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/nonno",
              "quote": "Italian"
            }
          ]
        },
        {
          "key": "mean-it-caldo",
          "variant": "foreign-word",
          "difficulty": "easy",
          "brief": "«كالدو» في إيطاليا معناها «حار».",
          "subject": [
            "كالدو",
            "caldo"
          ],
          "prompt": "في إيطاليا، وش معنى «كالدو»؟",
          "options": [
            "حار",
            "بارد",
            "حلو",
            "مالح"
          ],
          "reasons": [
            "تشبه «كولد» بالإنجليزي",
            "وصف أكل بعد",
            "وصف أكل بعد"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/caldo",
              "quote": "pejorative caldàccio) warm, hot"
            },
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/caldo",
              "quote": "Italian"
            }
          ]
        },
        {
          "key": "mean-it-casa",
          "variant": "foreign-word",
          "difficulty": "medium",
          "brief": "«كازا» في إيطاليا معناها «بيت».",
          "subject": [
            "كازا",
            "casa"
          ],
          "prompt": "في إيطاليا، وش معنى «كازا»؟",
          "options": [
            "بيت",
            "كوب",
            "مطعم",
            "سيارة"
          ],
          "reasons": [
            "تشبه «كاسة»",
            "اسم مطاعم كثيرة",
            "تشبه «كار»"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/casa",
              "quote": "endearing-derogatory casùccia) house"
            },
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/casa",
              "quote": "Italian"
            }
          ]
        },
        {
          "key": "mean-de-gift",
          "variant": "foreign-word",
          "difficulty": "medium",
          "brief": "«قِفت» في ألمانيا معناها «سم».",
          "subject": [
            "قِفت",
            "Gift"
          ],
          "prompt": "في ألمانيا، وش معنى «قِفت»؟",
          "options": [
            "سم",
            "هدية",
            "عطر",
            "ورد"
          ],
          "reasons": [
            "القفت هدية بالإنجليزي",
            "ينهدى كثير",
            "ينهدى كثير"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/Gift",
              "quote": "plural Gifte) poison; toxin; venom"
            },
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/Gift",
              "quote": "German"
            }
          ]
        },
        {
          "key": "mean-de-handy",
          "variant": "foreign-word",
          "difficulty": "medium",
          "brief": "«هاندي» في ألمانيا معناها «جوال».",
          "subject": [
            "هاندي",
            "Handy"
          ],
          "prompt": "في ألمانيا، وش معنى «هاندي»؟",
          "options": [
            "جوال",
            "شنطة",
            "يد",
            "كرسي"
          ],
          "reasons": [
            "تمسكها باليد",
            "«هاند» يد بالإنجليزي",
            "شي في البيت"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/Handy",
              "quote": "(mobile telephony) mobile phone, mobile, cell phone"
            },
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/Handy",
              "quote": "German"
            }
          ]
        },
        {
          "key": "mean-fr-chaud",
          "variant": "foreign-word",
          "difficulty": "medium",
          "brief": "«شو» في فرنسا معناها «حار».",
          "subject": [
            "شو",
            "chaud"
          ],
          "prompt": "في فرنسا، وش معنى «شو»؟",
          "options": [
            "حار",
            "عرض",
            "جزمة",
            "إيش"
          ],
          "reasons": [
            "الشو عرض بالإنجليزي",
            "تشبه «شوز»",
            "شو بالشامي إيش"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/chaud",
              "quote": "feminine plural chaudes) warm, hot"
            },
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/chaud",
              "quote": "French"
            }
          ]
        },
        {
          "key": "mean-gr-nai",
          "variant": "foreign-word",
          "difficulty": "hard",
          "brief": "«ني» في اليونان معناها «نعم».",
          "subject": [
            "ني",
            "nai ναι"
          ],
          "prompt": "في اليونان، وش معنى «ني»؟",
          "options": [
            "نعم",
            "لا",
            "شكرًا",
            "آسف"
          ],
          "reasons": [
            "تشبه «نو»",
            "كلمة تنقال كثير",
            "كلمة تنقال كثير"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%CE%BD%CE%B1%CE%B9",
              "quote": "ναι • (nai) yes"
            },
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%CE%BD%CE%B1%CE%B9",
              "quote": "Greek"
            }
          ]
        },
        {
          "key": "mean-es-ojala",
          "variant": "foreign-word",
          "difficulty": "hard",
          "brief": "«أوخالا» في إسبانيا معناها «يا ليت».",
          "subject": [
            "أوخالا",
            "ojalá"
          ],
          "prompt": "في إسبانيا، وش معنى «أوخالا»؟",
          "options": [
            "يا ليت",
            "يا خالة",
            "يا سلام",
            "يا هلا"
          ],
          "reasons": [
            "تنسمع مثلها",
            "على نفس الشكل",
            "على نفس الشكل"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/ojal%C3%A1",
              "quote": "ojalá I wish, I hope Synonyms: amalaya"
            },
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/ojal%C3%A1",
              "quote": "Spanish"
            }
          ]
        }
      ]
    },
    {
      "familyKey": "own-name",
      "name": "اسم الدولة عند أهلها",
      "description": "الاسم اللي أهل الدولة يسمّون فيه بلدهم، واللاعب يختار الدولة. كل سؤال من القائمة بالحرف (content-sources/world/western-europe/own-names.json)، وممنوع أي سؤال من برا القائمة.",
      "playerSolve": "يربط اسم غريب عليه بدولة يعرفها، ويتفاجأ.",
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
          "key": "own-name",
          "name": "مين يسمّون بلدهم؟",
          "brief": "اسم الدولة بلغة أهلها، والجواب الدولة.",
          "capacity": 7
        }
      ],
      "capacity": 7,
      "bank": [
        {
          "key": "own-deutschland",
          "variant": "own-name",
          "difficulty": "easy",
          "brief": "أهل ألمانيا يسمّون بلدهم «دويتشلاند».",
          "subject": [
            "دويتشلاند",
            "ألمانيا",
            "Deutschland"
          ],
          "prompt": "مين يسمّون بلدهم «دويتشلاند»؟",
          "options": [
            "ألمانيا",
            "الدنمارك",
            "السويد",
            "آيسلندا"
          ],
          "reasons": [
            "جارتها وتبدأ بالدال",
            "اسم أوروبي شمالي",
            "آخرها «لاند» بعد"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Germany",
              "quote": "\"Deutschland\" redirects here"
            }
          ]
        },
        {
          "key": "own-suomi",
          "variant": "own-name",
          "difficulty": "medium",
          "brief": "أهل فنلندا يسمّون بلدهم «سومي».",
          "subject": [
            "سومي",
            "فنلندا",
            "Suomi"
          ],
          "prompt": "مين يسمّون بلدهم «سومي»؟",
          "options": [
            "فنلندا",
            "السويد",
            "النرويج",
            "مالطا"
          ],
          "reasons": [
            "تبدأ بالسين بعد",
            "جارتها",
            "اسم قصير مثلها"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Finland",
              "quote": "Finland is known by two unrelated names: Suomi (Finnish for 'Finland'), used in Finnish"
            },
            {
              "source": "ويكيبيديا",
              "url": "https://ar.wikipedia.org/wiki/%D9%81%D9%86%D9%84%D9%86%D8%AF%D8%A7",
              "quote": "أصل التسمية سومي (بالفنلندية تعني فنلندا)"
            }
          ]
        },
        {
          "key": "own-ellada",
          "variant": "own-name",
          "difficulty": "hard",
          "brief": "أهل اليونان يسمّون بلدهم «إلادا».",
          "subject": [
            "إلادا",
            "اليونان",
            "Ellada"
          ],
          "prompt": "مين يسمّون بلدهم «إلادا»؟",
          "options": [
            "اليونان",
            "إيطاليا",
            "البرتغال",
            "قبرص"
          ],
          "reasons": [
            "على المتوسط بعد",
            "اسم أوروبي جنوبي",
            "جزيرة قريبة منها"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Greece",
              "quote": "Greek: Ελλάδα, romanised: Helláda, IPA: [eˈlaða]; also Ελλάς (Hellás)"
            },
            {
              "source": "ويكيبيديا",
              "url": "https://ar.wikipedia.org/wiki/%D8%A7%D9%84%D9%8A%D9%88%D9%86%D8%A7%D9%86",
              "quote": "أطلقوا على البلاد هيلاس أو إلادا"
            }
          ]
        },
        {
          "key": "own-osterreich",
          "variant": "own-name",
          "difficulty": "medium",
          "brief": "أهل النمسا يسمّون بلدهم «أوستررايخ».",
          "subject": [
            "أوستررايخ",
            "النمسا",
            "Österreich"
          ],
          "prompt": "مين يسمّون بلدهم «أوستررايخ»؟",
          "options": [
            "النمسا",
            "سويسرا",
            "بلجيكا",
            "لوكسمبورغ"
          ],
          "reasons": [
            "ناس فيها يتكلمون ألماني",
            "جارة ألمانيا بعد",
            "جارة ألمانيا بعد"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Austria",
              "quote": "Republic of Austria Republik Österreich (German)"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Austria",
              "quote": "\"Österreich\" redirects here. For history of the name of the country, see Name of Austria"
            }
          ]
        },
        {
          "key": "own-sverige",
          "variant": "own-name",
          "difficulty": "hard",
          "brief": "أهل السويد يسمّون بلدهم «سفيريه».",
          "subject": [
            "سفيريه",
            "السويد",
            "Sverige"
          ],
          "prompt": "مين يسمّون بلدهم «سفيريه»؟",
          "options": [
            "السويد",
            "سويسرا",
            "النرويج",
            "الدنمارك"
          ],
          "reasons": [
            "تبدأ بالسين بعد",
            "جارتها ولغتها قريبة",
            "جارتها ولغتها قريبة"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Name_of_Sweden",
              "quote": "the name of Sweden (Swedish: Sverige"
            }
          ]
        },
        {
          "key": "own-eire",
          "variant": "own-name",
          "difficulty": "medium",
          "brief": "أهل أيرلندا يسمّون بلدهم «إيره».",
          "subject": [
            "إيره",
            "أيرلندا",
            "Éire"
          ],
          "prompt": "مين يسمّون بلدهم «إيره»؟",
          "options": [
            "أيرلندا",
            "آيسلندا",
            "مالطا",
            "النرويج"
          ],
          "reasons": [
            "تبدأ بنفس الصوت",
            "جزيرة بعد",
            "اسم من شمال أوروبا"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Republic_of_Ireland",
              "quote": "For other uses, see Ireland (disambiguation). Ireland Éire Flag"
            }
          ]
        },
        {
          "key": "own-nederland",
          "variant": "own-name",
          "difficulty": "easy",
          "brief": "أهل هولندا يسمّون بلدهم «نيدرلاند».",
          "subject": [
            "نيدرلاند",
            "هولندا",
            "Nederland"
          ],
          "prompt": "مين يسمّون بلدهم «نيدرلاند»؟",
          "options": [
            "هولندا",
            "بلجيكا",
            "النرويج",
            "فنلندا"
          ],
          "reasons": [
            "جارتها وفيها ناس لغتهم مثلها",
            "تبدأ بالنون",
            "آخرها «لند» بعد"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Netherlands",
              "quote": "\"Nederland\" redirects here. For other uses, see Nederland"
            }
          ]
        }
      ]
    },
    {
      "familyKey": "ride",
      "name": "يتنقلون بإيش؟",
      "description": "وسيلة نقل مشهورة في بلد: وين هي، أو وش اسمها عندهم. كل سؤال من القائمة بالحرف (content-sources/world/western-europe/rides.json)، وممنوع أي سؤال من برا القائمة.",
      "playerSolve": "يتذكر صورة من سفره أو من الأفلام.",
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
          "key": "which-city",
          "name": "في أي مدينة؟",
          "brief": "وسيلة نقل مشهورة، والجواب مدينتها.",
          "capacity": 3
        },
        {
          "key": "which-country",
          "name": "في أي دولة؟",
          "brief": "وسيلة نقل مشهورة، والجواب دولتها.",
          "capacity": 2
        },
        {
          "key": "ride-name",
          "name": "وش يسمّونها؟",
          "brief": "وسيلة نقل، والجواب اسمها عندهم.",
          "capacity": 1
        }
      ],
      "capacity": 6,
      "bank": [
        {
          "key": "ride-gondola",
          "variant": "which-city",
          "difficulty": "easy",
          "brief": "القندول قارب البندقية المشهور.",
          "subject": [
            "القندول",
            "Gondola"
          ],
          "prompt": "القندول مشهور في أي مدينة؟",
          "options": [
            "البندقية",
            "روما",
            "أمستردام",
            "باريس"
          ],
          "reasons": [
            "مدينة إيطالية بعد",
            "فيها قنوات موية",
            "فيها قوارب في النهر"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Gondola",
              "quote": "the gondola was a major means of transportation and the most common watercraft within Venice"
            }
          ]
        },
        {
          "key": "ride-tram-28",
          "variant": "which-city",
          "difficulty": "medium",
          "brief": "ترام 28 يمر في أحياء لشبونة القديمة.",
          "subject": [
            "ترام 28",
            "Tram 28"
          ],
          "prompt": "ترام 28 القديم مشهور في أي مدينة؟",
          "options": [
            "لشبونة",
            "ميلان",
            "أمستردام",
            "فيينا"
          ],
          "reasons": [
            "الترام فيها قديم بعد",
            "الترام فيها كثير",
            "الترام فيها كثير"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Trams_in_Lisbon",
              "quote": "28 - Praça Martim Moniz ↔ Graça ↔ Estrela ↔ Campo de Ourique"
            }
          ]
        },
        {
          "key": "ride-tube",
          "variant": "ride-name",
          "difficulty": "easy",
          "brief": "مترو لندن اسمه عند أهلها التيوب.",
          "subject": [
            "التيوب",
            "The Tube"
          ],
          "prompt": "وش يسمّون المترو في لندن؟",
          "options": [
            "التيوب",
            "السبواي",
            "الترام",
            "الكيبل"
          ],
          "reasons": [
            "اسمه في نيويورك",
            "يمشي على سكة بعد",
            "اسم مواصلات بعد"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/London_Underground",
              "quote": "The name \"Tube\" comes from the circular tube-like tunnels"
            }
          ]
        },
        {
          "key": "ride-glacier-express",
          "variant": "which-country",
          "difficulty": "medium",
          "brief": "قليشر إكسبرس قطار سياحي بين جبال سويسرا.",
          "subject": [
            "Glacier Express",
            "قليشر إكسبرس"
          ],
          "prompt": "قطار Glacier Express في أي دولة؟",
          "options": [
            "سويسرا",
            "النمسا",
            "النرويج",
            "إيطاليا"
          ],
          "reasons": [
            "في جبال الألب بعد",
            "مشهورة بالثلج",
            "في جبال الألب بعد"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Glacier_Express",
              "quote": "The Glacier Express is a named train in Switzerland, running as a Panorama Express"
            }
          ]
        },
        {
          "key": "ride-tgv",
          "variant": "which-country",
          "difficulty": "medium",
          "brief": "قطار TGV السريع في فرنسا.",
          "subject": [
            "TGV",
            "تي جي في"
          ],
          "prompt": "قطار TGV السريع حق أي دولة؟",
          "options": [
            "فرنسا",
            "ألمانيا",
            "إسبانيا",
            "إيطاليا"
          ],
          "reasons": [
            "قطارها السريع اسمه ICE",
            "قطارها السريع اسمه AVE",
            "عندها قطارات سريعة"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/TGV",
              "quote": "the generic name of the trainsets used for the intercity high-speed rail service run by France's national"
            }
          ]
        },
        {
          "key": "ride-bateau-mouche",
          "variant": "which-city",
          "difficulty": "medium",
          "brief": "باتو موش قوارب سياحية في نهر السين في باريس.",
          "subject": [
            "باتو موش",
            "Bateaux Mouches"
          ],
          "prompt": "قارب «باتو موش» السياحي في أي مدينة؟",
          "options": [
            "باريس",
            "البندقية",
            "لندن",
            "بروكسل"
          ],
          "reasons": [
            "مشهورة بالقوارب",
            "فيها جولات نهرية",
            "لغتهم فرنسية بعد"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Bateaux_Mouches",
              "quote": "Open excursion boats operating on the river Seine in Paris, France"
            }
          ]
        }
      ]
    },
    {
      "familyKey": "what-year",
      "name": "متى صارت؟",
      "description": "سنة افتتاح معلم أو حدث مشهور في البلد يتذكره الناس، بدون حروب ولا سياسة. كل سؤال من القائمة بالحرف (content-sources/world/western-europe/years.json)، وممنوع أي سؤال من برا القائمة.",
      "playerSolve": "يقدّر السنة من ذكرياته، والأقرب يفوز.",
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
          "key": "opened",
          "name": "متى افتتحوه؟",
          "brief": "سنة افتتاح مكان مشهور.",
          "capacity": 3
        },
        {
          "key": "happened",
          "name": "متى صار؟",
          "brief": "سنة حدث مشهور.",
          "capacity": 7
        }
      ],
      "capacity": 10,
      "bank": [
        {
          "key": "year-berlin-wall",
          "variant": "happened",
          "difficulty": "medium",
          "brief": "جدار برلين طاح يوم 9 نوفمبر 1989.",
          "subject": [
            "جدار برلين",
            "Berlin Wall"
          ],
          "prompt": "أي سنة طاح جدار برلين؟",
          "correctValue": 1989,
          "slider": {
            "mode": "numeric-range",
            "min": 1960,
            "max": 2026,
            "step": 1,
            "displayFormat": "calendar-year"
          },
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Berlin_Wall",
              "quote": "announced on 9 November 1989 that all GDR citizens could visit the FRG and West Berlin"
            }
          ]
        },
        {
          "key": "year-channel-tunnel",
          "variant": "opened",
          "difficulty": "medium",
          "brief": "نفق المانش بين بريطانيا وفرنسا افتتح سنة 1994.",
          "subject": [
            "نفق المانش",
            "Channel Tunnel"
          ],
          "prompt": "أي سنة افتتحوا نفق المانش؟",
          "correctValue": 1994,
          "slider": {
            "mode": "numeric-range",
            "min": 1960,
            "max": 2026,
            "step": 1,
            "displayFormat": "calendar-year"
          },
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Channel_Tunnel",
              "quote": "by the French president François Mitterrand and Queen Elizabeth II, at a ceremony in Calais on 6 May 1994"
            }
          ]
        },
        {
          "key": "year-disneyland-paris",
          "variant": "opened",
          "difficulty": "medium",
          "brief": "ديزني لاند باريس افتتحت سنة 1992.",
          "subject": [
            "ديزني لاند باريس",
            "Disneyland Paris"
          ],
          "prompt": "أي سنة افتتحوا ديزني لاند باريس؟",
          "correctValue": 1992,
          "slider": {
            "mode": "numeric-range",
            "min": 1960,
            "max": 2026,
            "step": 1,
            "displayFormat": "calendar-year"
          },
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Disneyland_Paris",
              "quote": "Opened on 12 April 1992, the resort is operated by Disney"
            }
          ]
        },
        {
          "key": "year-france-first-world-cup",
          "variant": "happened",
          "difficulty": "easy",
          "brief": "فرنسا فازت بأول كأس عالم سنة 1998.",
          "subject": [
            "فرنسا",
            "كأس العالم 1998"
          ],
          "prompt": "أي سنة فازت فرنسا بأول كأس عالم؟",
          "correctValue": 1998,
          "slider": {
            "mode": "numeric-range",
            "min": 1960,
            "max": 2026,
            "step": 1,
            "displayFormat": "calendar-year"
          },
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/1998_FIFA_World_Cup",
              "quote": "won by host country France, who beat defending champions Brazil 3–0 in the final to win their first title"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/1998_FIFA_World_Cup",
              "quote": "The final was held on 12 July 1998 at the Stade de France"
            }
          ]
        },
        {
          "key": "year-spain-world-cup",
          "variant": "happened",
          "difficulty": "easy",
          "brief": "إسبانيا فازت بأول كأس عالم سنة 2010.",
          "subject": [
            "إسبانيا",
            "كأس العالم 2010"
          ],
          "prompt": "أي سنة فازت إسبانيا بأول كأس عالم؟",
          "correctValue": 2010,
          "slider": {
            "mode": "numeric-range",
            "min": 1960,
            "max": 2026,
            "step": 1,
            "displayFormat": "calendar-year"
          },
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/2010_FIFA_World_Cup",
              "quote": "beat third-time losing finalists the Netherlands 1–0 after extra time to win their first world title"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/2010_FIFA_World_Cup",
              "quote": "The 2010 FIFA World Cup was the 19th FIFA World Cup"
            }
          ]
        },
        {
          "key": "year-greece-euro",
          "variant": "happened",
          "difficulty": "hard",
          "brief": "اليونان فازت بكأس أوروبا سنة 2004.",
          "subject": [
            "اليونان",
            "يورو 2004"
          ],
          "prompt": "أي سنة فازت اليونان بكأس أوروبا؟",
          "correctValue": 2004,
          "slider": {
            "mode": "numeric-range",
            "min": 1960,
            "max": 2026,
            "step": 1,
            "displayFormat": "calendar-year"
          },
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/UEFA_Euro_2004",
              "quote": "Greece won the match 1–0 and were crowned European champions"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/UEFA_Euro_2004",
              "quote": "hosted for the first time in Portugal, from 12 June to 4 July 2004"
            }
          ]
        },
        {
          "key": "year-euro-notes",
          "variant": "happened",
          "difficulty": "medium",
          "brief": "أوراق اليورو صارت في يد الناس سنة 2002.",
          "subject": [
            "اليورو",
            "Euro banknotes"
          ],
          "prompt": "أي سنة نزلت أوراق اليورو للناس؟",
          "correctValue": 2002,
          "slider": {
            "mode": "numeric-range",
            "min": 1960,
            "max": 2026,
            "step": 1,
            "displayFormat": "calendar-year"
          },
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Euro_banknotes",
              "quote": "have been in circulation since the first series (also called ES1) was issued in 2002"
            }
          ]
        },
        {
          "key": "year-eiffel",
          "variant": "opened",
          "difficulty": "medium",
          "brief": "برج إيفل افتتح سنة 1889.",
          "subject": [
            "برج إيفل",
            "Eiffel Tower"
          ],
          "prompt": "أي سنة افتتحوا برج إيفل؟",
          "correctValue": 1889,
          "slider": {
            "mode": "numeric-range",
            "min": 1800,
            "max": 2026,
            "step": 1,
            "displayFormat": "calendar-year"
          },
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Eiffel_Tower",
              "quote": "Opening 15 May 1889; 137 years ago"
            }
          ]
        },
        {
          "key": "year-mona-lisa-theft",
          "variant": "happened",
          "difficulty": "hard",
          "brief": "الموناليزا انسرقت من اللوفر سنة 1911.",
          "subject": [
            "الموناليزا",
            "Mona Lisa"
          ],
          "prompt": "أي سنة انسرقت لوحة الموناليزا؟",
          "correctValue": 1911,
          "slider": {
            "mode": "numeric-range",
            "min": 1800,
            "max": 2026,
            "step": 1,
            "displayFormat": "calendar-year"
          },
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Mona_Lisa",
              "quote": "On 21 August 1911, the painting was stolen from the Louvre"
            }
          ]
        },
        {
          "key": "year-first-olympics",
          "variant": "happened",
          "difficulty": "hard",
          "brief": "أول أولمبياد حديث كان في أثينا سنة 1896.",
          "subject": [
            "أولمبياد أثينا",
            "1896 Summer Olympics"
          ],
          "prompt": "أي سنة كان أول أولمبياد حديث؟",
          "correctValue": 1896,
          "slider": {
            "mode": "numeric-range",
            "min": 1800,
            "max": 2026,
            "step": 1,
            "displayFormat": "calendar-year"
          },
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/1896_Summer_Olympics",
              "quote": "were the first international Olympic Games held in modern history"
            }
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
          "capacity": 16
        },
        {
          "key": "country-of-currency",
          "name": "عملة أي دولة؟",
          "brief": "اسم العملة على البطاقة، والجواب أي دولة تستخدمها.",
          "prompt": "عملة أي دولة؟",
          "capacity": 2
        }
      ],
      "capacity": 18,
      "bank": [
        {
          "key": "cur-gb",
          "variant": "currency-of-country",
          "difficulty": "easy",
          "brief": "عملة بريطانيا: جنيه إسترليني.",
          "subject": [
            "بريطانيا"
          ],
          "cardText": "بريطانيا",
          "accepted": [
            "جنيه",
            "استرليني",
            "جنيه استرليني",
            "sterling",
            "pound",
            "GBP",
            "باوند"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "UNITED KINGDOM OF GREAT BRITAIN AND NORTHERN IRELAND (THE) · Pound Sterling · GBP"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "جنيه إسترليني"
            }
          ],
          "tags": [
            "currency:جنيه",
            "country:gb"
          ]
        },
        {
          "key": "cur-ch",
          "variant": "currency-of-country",
          "difficulty": "easy",
          "brief": "عملة سويسرا: فرنك سويسري.",
          "subject": [
            "سويسرا"
          ],
          "cardText": "سويسرا",
          "accepted": [
            "فرنك",
            "فرنك سويسري",
            "franc",
            "CHF"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "SWITZERLAND · Swiss Franc · CHF"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "فرنك سويسري"
            }
          ],
          "tags": [
            "currency:فرنك",
            "country:ch"
          ]
        },
        {
          "key": "cur-fr",
          "variant": "currency-of-country",
          "difficulty": "easy",
          "brief": "عملة فرنسا: يورو.",
          "subject": [
            "فرنسا"
          ],
          "cardText": "فرنسا",
          "accepted": [
            "يورو",
            "euro",
            "EUR"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "FRANCE · Euro · EUR"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "يورو"
            }
          ],
          "tags": [
            "currency:يورو",
            "country:fr"
          ]
        },
        {
          "key": "cur-de",
          "variant": "currency-of-country",
          "difficulty": "easy",
          "brief": "عملة ألمانيا: يورو.",
          "subject": [
            "ألمانيا"
          ],
          "cardText": "ألمانيا",
          "accepted": [
            "يورو",
            "euro",
            "EUR"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "GERMANY · Euro · EUR"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "يورو"
            }
          ],
          "tags": [
            "currency:يورو",
            "country:de"
          ]
        },
        {
          "key": "cur-it",
          "variant": "currency-of-country",
          "difficulty": "easy",
          "brief": "عملة إيطاليا: يورو.",
          "subject": [
            "إيطاليا"
          ],
          "cardText": "إيطاليا",
          "accepted": [
            "يورو",
            "euro",
            "EUR"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "ITALY · Euro · EUR"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "يورو"
            }
          ],
          "tags": [
            "currency:يورو",
            "country:it"
          ]
        },
        {
          "key": "cur-es",
          "variant": "currency-of-country",
          "difficulty": "easy",
          "brief": "عملة إسبانيا: يورو.",
          "subject": [
            "إسبانيا"
          ],
          "cardText": "إسبانيا",
          "accepted": [
            "يورو",
            "euro",
            "EUR"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "SPAIN · Euro · EUR"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "يورو"
            }
          ],
          "tags": [
            "currency:يورو",
            "country:es"
          ]
        },
        {
          "key": "cur-nl",
          "variant": "currency-of-country",
          "difficulty": "easy",
          "brief": "عملة هولندا: يورو.",
          "subject": [
            "هولندا"
          ],
          "cardText": "هولندا",
          "accepted": [
            "يورو",
            "euro",
            "EUR"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "NETHERLANDS (THE) · Euro · EUR"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "يورو"
            }
          ],
          "tags": [
            "currency:يورو",
            "country:nl"
          ]
        },
        {
          "key": "cur-at",
          "variant": "currency-of-country",
          "difficulty": "easy",
          "brief": "عملة النمسا: يورو.",
          "subject": [
            "النمسا"
          ],
          "cardText": "النمسا",
          "accepted": [
            "يورو",
            "euro",
            "EUR"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "AUSTRIA · Euro · EUR"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "يورو"
            }
          ],
          "tags": [
            "currency:يورو",
            "country:at"
          ]
        },
        {
          "key": "cur-gr",
          "variant": "currency-of-country",
          "difficulty": "easy",
          "brief": "عملة اليونان: يورو.",
          "subject": [
            "اليونان"
          ],
          "cardText": "اليونان",
          "accepted": [
            "يورو",
            "euro",
            "EUR"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "GREECE · Euro · EUR"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "يورو"
            }
          ],
          "tags": [
            "currency:يورو",
            "country:gr"
          ]
        },
        {
          "key": "cur-pt",
          "variant": "currency-of-country",
          "difficulty": "medium",
          "brief": "عملة البرتغال: يورو.",
          "subject": [
            "البرتغال"
          ],
          "cardText": "البرتغال",
          "accepted": [
            "يورو",
            "euro",
            "EUR"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "PORTUGAL · Euro · EUR"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "يورو"
            }
          ],
          "tags": [
            "currency:يورو",
            "country:pt"
          ]
        },
        {
          "key": "cur-be",
          "variant": "currency-of-country",
          "difficulty": "medium",
          "brief": "عملة بلجيكا: يورو.",
          "subject": [
            "بلجيكا"
          ],
          "cardText": "بلجيكا",
          "accepted": [
            "يورو",
            "euro",
            "EUR"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "BELGIUM · Euro · EUR"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "يورو"
            }
          ],
          "tags": [
            "currency:يورو",
            "country:be"
          ]
        },
        {
          "key": "cur-ie",
          "variant": "currency-of-country",
          "difficulty": "medium",
          "brief": "عملة أيرلندا: يورو.",
          "subject": [
            "أيرلندا"
          ],
          "cardText": "أيرلندا",
          "accepted": [
            "يورو",
            "euro",
            "EUR"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "IRELAND · Euro · EUR"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "يورو"
            }
          ],
          "tags": [
            "currency:يورو",
            "country:ie"
          ]
        },
        {
          "key": "cur-fi",
          "variant": "currency-of-country",
          "difficulty": "medium",
          "brief": "عملة فنلندا: يورو.",
          "subject": [
            "فنلندا"
          ],
          "cardText": "فنلندا",
          "accepted": [
            "يورو",
            "euro",
            "EUR"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "FINLAND · Euro · EUR"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "يورو"
            }
          ],
          "tags": [
            "currency:يورو",
            "country:fi"
          ]
        },
        {
          "key": "cur-se",
          "variant": "currency-of-country",
          "difficulty": "medium",
          "brief": "عملة السويد: كرونة سويدية.",
          "subject": [
            "السويد"
          ],
          "cardText": "السويد",
          "accepted": [
            "كرونة",
            "كرونة سويدية",
            "كورونا",
            "krone",
            "krona",
            "SEK"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "SWEDEN · Swedish Krona · SEK"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "كرونة سويدية"
            }
          ],
          "tags": [
            "currency:كرونة",
            "country:se"
          ]
        },
        {
          "key": "cur-no",
          "variant": "currency-of-country",
          "difficulty": "medium",
          "brief": "عملة النرويج: كرونة نرويجية.",
          "subject": [
            "النرويج"
          ],
          "cardText": "النرويج",
          "accepted": [
            "كرونة",
            "كرونة نرويجية",
            "كورونا",
            "krone",
            "krona",
            "NOK"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "NORWAY · Norwegian Krone · NOK"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "كرونة نرويجية"
            }
          ],
          "tags": [
            "currency:كرونة",
            "country:no"
          ]
        },
        {
          "key": "cur-dk",
          "variant": "currency-of-country",
          "difficulty": "medium",
          "brief": "عملة الدنمارك: كرونة دنماركية.",
          "subject": [
            "الدنمارك"
          ],
          "cardText": "الدنمارك",
          "accepted": [
            "كرونة",
            "كرونة دنماركية",
            "كورونا",
            "krone",
            "krona",
            "DKK"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "DENMARK · Danish Krone · DKK"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "كرونة دنماركية"
            }
          ],
          "tags": [
            "currency:كرونة",
            "country:dk"
          ]
        },
        {
          "key": "except-euro",
          "variant": "country-of-currency",
          "difficulty": "easy",
          "brief": "دولة عملتها «يورو، غير فرنسا».",
          "subject": [
            "يورو، غير فرنسا"
          ],
          "cardText": "يورو، غير فرنسا",
          "accepted": [
            "ألمانيا",
            "إيطاليا",
            "إسبانيا",
            "هولندا",
            "النمسا",
            "اليونان",
            "البرتغال",
            "بلجيكا",
            "أيرلندا",
            "فنلندا",
            "لوكسمبورغ",
            "موناكو",
            "مالطا",
            "قبرص",
            "أندورا",
            "سان مارينو",
            "الفاتيكان",
            "بلغاريا",
            "كرواتيا",
            "سلوفاكيا",
            "سلوفينيا",
            "إستونيا",
            "لاتفيا",
            "ليتوانيا",
            "الجبل الأسود",
            "هولاندا",
            "نذرلاند",
            "لوكسمبورج",
            "لكسمبورغ",
            "لتوانيا",
            "مونتينيغرو",
            "مونتنيجرو",
            "Germany",
            "Italy",
            "Spain",
            "Netherlands",
            "Holland",
            "Austria",
            "Greece",
            "Portugal",
            "Belgium",
            "Ireland",
            "Finland",
            "Luxembourg",
            "Monaco",
            "Malta",
            "Cyprus",
            "Andorra",
            "San Marino",
            "Vatican City",
            "Bulgaria",
            "Croatia",
            "Slovakia",
            "Slovenia",
            "Estonia",
            "Latvia",
            "Lithuania",
            "Montenegro"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "GERMANY · Euro · EUR"
            },
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "ITALY · Euro · EUR"
            },
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "SPAIN · Euro · EUR"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "يورو"
            }
          ],
          "tags": [
            "currency:يورو"
          ]
        },
        {
          "key": "except-krona",
          "variant": "country-of-currency",
          "difficulty": "medium",
          "brief": "دولة عملتها «كرونة، غير السويد».",
          "subject": [
            "كرونة، غير السويد"
          ],
          "cardText": "كرونة، غير السويد",
          "accepted": [
            "النرويج",
            "الدنمارك",
            "آيسلندا",
            "التشيك",
            "الدانمارك",
            "جمهورية التشيك",
            "Norway",
            "Denmark",
            "Iceland",
            "Czechia"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "NORWAY · Norwegian Krone · NOK"
            },
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "DENMARK · Danish Krone · DKK"
            },
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "ICELAND · Iceland Krona · ISK"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "كرونة نرويجية"
            }
          ],
          "tags": [
            "currency:كرونة"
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
          "capacity": 18
        }
      ],
      "capacity": 18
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
          "brief": "الإيطالي «ماما ميا»، الفرنسي «أو لا لا»، البريطاني",
          "capacity": 8,
          "closestSliderMode": "voice-mimic"
        }
      ],
      "capacity": 8,
      "pausedReason": "تنتظر مقاطع صوت حقيقية يختارها المالك (2026-12-26). المصادر المقترحة في PR العائلات المرسومة والمصوّرة."
    }
  ]
}
```
