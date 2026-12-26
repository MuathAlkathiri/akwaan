# Scope Knowledge Profile: arab-countries

## Identity / Boundaries
«الدول العربية». الأماكن اللي زارها السعوديون أو يشوفونها كل يوم: دبي، القاهرة، صلالة، مراكش، العلا.
See SCOPE.md for the countries.

## Strong Content Territories
- دولة كاملة تعرفها عائلة سعودية من السفر أو الأكل أو الكورة أو المسلسلات، وفيها معلم واضح للصورة.
- الدول المشهورة جداً تُسأل بمعلم واحد محدد فيها: السعودية، الإمارات، مصر.
- صورة فيها أشياء تنوصف: شكل غريب، ألوان، ناس يسوون شي، أكل، جو.

## Weak / Boring Territories
- مكان ما يعرفه إلا محب جغرافيا.
- منطقة واسعة داخل دولة (صحراء، ساحل، سلسلة جبال): الجواب يا الدولة كلها يا نقطة وحدة.
- صورة عامة (شارع، غابة، شاطئ) ما تفرق عن غيرها.

## Ambiguity Traps
- Palestine is one whole Arab country on the map (spec §10). It is not asked until the owner decides.
- The three holy mosques are left out until the owner decides: a traveller writes jokes about the photo and the TV shows them at the reveal.
- Two Gulf cities are easily one pin: Dubai/Abu Dhabi, Doha/Manama, Riyadh/Diriyah, Jeddah/Makkah.
- Two landmarks closer than 200 km are one pin; the checker refuses the pair.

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
| `ride` | يتنقلون بإيش؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `what-year` | متى صارت؟ | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | active |
| `country-currency` | عملة الدولة | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | match | active |
| `country-flag` | علم الدولة | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | match | active |
| `accent-mimic` | قلّد لهجتهم | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | paused |

## Machine-Readable Family Catalog

```akwaan-families
{
  "version": 1,
  "scope": "world.arab-countries",
  "families": [
    {
      "familyKey": "traveller-place",
      "name": "مكان المسافر",
      "description": "مكان واحد من قائمة السكوب (content-sources/world/arab-countries/places.json): دولة كاملة، أو معلم في دولة مشهورة جداً. المحرك يختار المكان. السجل الجاهز (فيه clues) كلامه مكتوب ومصدره معه، وما يُسأل عنه أي موديل. وغيره يكتب له الموديل ثلاث تلميحات من مقالة المكان والكلمات الممنوعة، ولا يختار مكان ولا نقطة. الصورة حقيقية ورخصتها مكتوبة. الزوايا: مكان تعرفه العائلة من السفر أو الأفلام أو المقاطع.",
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
      "capacity": 29
    },
    {
      "familyKey": "country-capital",
      "name": "وش العاصمة؟",
      "description": "سؤال مباشر عن عاصمة دولة معروفة. الخيارات الغلط مدن أشهر من العاصمة أو عواصم قريبة منها، ولكل واحد سبب يغري. صياغة السؤال تتنوّع من سكوب لسكوب. كل سؤال من القائمة بالحرف (content-sources/world/arab-countries/capitals.json)، وممنوع أي سؤال من برا القائمة.",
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
          "capacity": 3
        },
        {
          "key": "which-country",
          "name": "عاصمة أي دولة؟",
          "brief": "العاصمة في السؤال، والجواب دولتها.",
          "capacity": 4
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
          "key": "cap-ma-rabat",
          "variant": "capital-of",
          "difficulty": "easy",
          "brief": "الرباط عاصمة المغرب، مو الدار البيضاء.",
          "subject": [
            "المغرب",
            "Morocco"
          ],
          "prompt": "وش عاصمة المغرب؟",
          "options": [
            "الرباط",
            "الدار البيضاء",
            "مراكش",
            "طنجة"
          ],
          "reasons": [
            "أكبر مدينة وأشهرها",
            "أشهر مدينة سياحية",
            "مدينة معروفة على المضيق"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Morocco, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/africa/mo.json",
              "quote": "Rabat"
            }
          ],
          "tags": [
            "pair:cap-ma-rabat+lan-hassan-ii-mosque"
          ]
        },
        {
          "key": "cap-ae-abu-dhabi",
          "variant": "capital-of",
          "difficulty": "easy",
          "brief": "أبوظبي عاصمة الإمارات، مو دبي.",
          "subject": [
            "الإمارات",
            "United Arab Emirates"
          ],
          "prompt": "وش عاصمة الإمارات؟",
          "options": [
            "أبوظبي",
            "دبي",
            "الشارقة",
            "العين"
          ],
          "reasons": [
            "أشهر مدينة عند السياح",
            "إمارة كبيرة جنب دبي",
            "مدينة كبيرة على حدود عُمان"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: United Arab Emirates, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/middle-east/ae.json",
              "quote": "Abu Dhabi"
            }
          ],
          "tags": [
            "pair:cap-ae-abu-dhabi+lan-sheikh-zayed-mosque"
          ]
        },
        {
          "key": "cap-om-muscat",
          "variant": "capital-of",
          "difficulty": "easy",
          "brief": "مسقط عاصمة عُمان، وصلالة مدينة الخريف.",
          "subject": [
            "عُمان",
            "Oman"
          ],
          "prompt": "وش عاصمة عُمان؟",
          "options": [
            "مسقط",
            "صلالة",
            "نزوى",
            "صحار"
          ],
          "reasons": [
            "أشهر وجهة صيف",
            "مدينة تاريخية معروفة",
            "مدينة وميناء كبير"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Oman, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/middle-east/mu.json",
              "quote": "Muscat"
            }
          ]
        },
        {
          "key": "cap-so-mogadishu",
          "variant": "which-country",
          "difficulty": "easy",
          "brief": "مقديشو عاصمة الصومال.",
          "subject": [
            "مقديشو",
            "Mogadishu"
          ],
          "prompt": "مقديشو عاصمة أي دولة؟",
          "options": [
            "الصومال",
            "جيبوتي",
            "إريتريا",
            "السودان"
          ],
          "reasons": [
            "جارة الصومال",
            "من دول القرن الأفريقي",
            "دولة عربية في أفريقيا"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Somalia, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/africa/so.json",
              "quote": "Mogadishu"
            }
          ]
        },
        {
          "key": "cap-ly-tripoli",
          "variant": "which-country",
          "difficulty": "medium",
          "brief": "طرابلس عاصمة ليبيا، ولبنان فيه مدينة بنفس الاسم وعاصمته بيروت.",
          "subject": [
            "طرابلس",
            "Tripoli"
          ],
          "prompt": "طرابلس عاصمة أي دولة؟",
          "options": [
            "ليبيا",
            "لبنان",
            "تونس",
            "سوريا"
          ],
          "reasons": [
            "فيه مدينة اسمها طرابلس، بس عاصمته بيروت",
            "جارة ليبيا على البحر",
            "قريبة من طرابلس لبنان"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Libya, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/africa/ly.json",
              "quote": "Tripoli (Tarabulus)"
            },
            {
              "source": "CIA World Factbook archive: Lebanon, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/middle-east/le.json",
              "quote": "Beirut"
            }
          ]
        },
        {
          "key": "cap-mr-nouakchott",
          "variant": "which-country",
          "difficulty": "medium",
          "brief": "نواكشوط عاصمة موريتانيا.",
          "subject": [
            "نواكشوط",
            "Nouakchott"
          ],
          "prompt": "نواكشوط عاصمة أي دولة؟",
          "options": [
            "موريتانيا",
            "السنغال",
            "جيبوتي",
            "مالي"
          ],
          "reasons": [
            "جارتها على نفس المحيط، وعاصمتها داكار",
            "دولة عربية ثانية في أفريقيا",
            "جارتها، وعاصمتها باماكو"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Mauritania, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/africa/mr.json",
              "quote": "Nouakchott"
            },
            {
              "source": "CIA World Factbook archive: Senegal, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/africa/sg.json",
              "quote": "Dakar"
            },
            {
              "source": "CIA World Factbook archive: Djibouti, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/africa/dj.json",
              "quote": "Djibouti"
            },
            {
              "source": "CIA World Factbook archive: Mali, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/africa/ml.json",
              "quote": "Bamako"
            }
          ],
          "tags": [
            "pair:cap-mr-nouakchott+cap-ma-marrakesh-not"
          ]
        },
        {
          "key": "cap-ma-marrakesh-not",
          "variant": "not-capital",
          "difficulty": "medium",
          "brief": "مراكش مدينة مشهورة في المغرب، والعاصمة الرباط.",
          "subject": [
            "مراكش",
            "Marrakesh"
          ],
          "prompt": "مين تطلع من قائمة العواصم؟",
          "options": [
            "مراكش",
            "عمّان",
            "نواكشوط",
            "مقديشو"
          ],
          "reasons": [
            "عاصمة الأردن",
            "عاصمة موريتانيا",
            "عاصمة الصومال"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Morocco, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/africa/mo.json",
              "quote": "Rabat"
            },
            {
              "source": "CIA World Factbook archive: Jordan, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/middle-east/jo.json",
              "quote": "Amman"
            },
            {
              "source": "CIA World Factbook archive: Mauritania, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/africa/mr.json",
              "quote": "Nouakchott"
            },
            {
              "source": "CIA World Factbook archive: Somalia, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/africa/so.json",
              "quote": "Mogadishu"
            }
          ],
          "tags": [
            "pair:cap-mr-nouakchott+cap-ma-marrakesh-not"
          ]
        },
        {
          "key": "cap-km-moroni",
          "variant": "which-country",
          "difficulty": "hard",
          "brief": "موروني عاصمة جزر القمر.",
          "subject": [
            "موروني",
            "Moroni"
          ],
          "prompt": "موروني عاصمة أي دولة؟",
          "options": [
            "جزر القمر",
            "جيبوتي",
            "موريتانيا",
            "الصومال"
          ],
          "reasons": [
            "دولة عربية صغيرة في أفريقيا",
            "الاسم يبدأ بنفس الحروف",
            "جارة قريبة على نفس المحيط"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Comoros, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/africa/cn.json",
              "quote": "Moroni"
            }
          ]
        }
      ]
    },
    {
      "familyKey": "country-borders",
      "name": "وش حدودها؟",
      "description": "سؤال مباشر عن مكان الدولة: مين جارتها، وعلى أي بحر، وهل هي جزيرة. بدون صورة ولا خريطة. كل سؤال من القائمة بالحرف (content-sources/world/arab-countries/borders.json)، وممنوع أي سؤال من برا القائمة.",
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
          "capacity": 3
        },
        {
          "key": "no-border",
          "name": "مين مو جارتها؟",
          "brief": "دولة وحدة من الأربع ما لها حدود مع الدولة اللي في السؤال.",
          "capacity": 2
        },
        {
          "key": "only-border",
          "name": "حدودها مع مين بس؟",
          "brief": "دولة جيرانها دولة أو دولتين بس.",
          "capacity": 1
        },
        {
          "key": "islands",
          "name": "جزيرة",
          "brief": "دولة وحدة من الأربع جزيرة أو كلها جزر.",
          "capacity": 1
        },
        {
          "key": "not-on-sea",
          "name": "مو على البحر",
          "brief": "دولة وحدة من الأربع مو على البحر اللي في السؤال.",
          "capacity": 2
        }
      ],
      "capacity": 9,
      "bank": [
        {
          "key": "bor-sa-not-syria",
          "variant": "no-border",
          "difficulty": "easy",
          "brief": "سوريا ما لها حدود مع السعودية، بينهم الأردن والعراق.",
          "subject": [
            "السعودية",
            "سوريا"
          ],
          "prompt": "أي دولة من هذي ما لها حدود مع السعودية؟",
          "options": [
            "سوريا",
            "العراق",
            "الأردن",
            "عُمان"
          ],
          "reasons": [
            "حدوده مع السعودية 811 كيلو",
            "حدوده مع السعودية 731 كيلو",
            "حدودها مع السعودية 658 كيلو"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Saudi Arabia, Border countries",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/middle-east/sa.json",
              "quote": "Iraq 811 km; Jordan 731 km; Kuwait 221 km; Oman 658 km; Qatar 87 km; UAE 457 km; Yemen 1,307 km"
            }
          ],
          "tags": [
            "pair:num-sa-neighbours+bor-sa-not-syria"
          ]
        },
        {
          "key": "bor-qa-only-saudi",
          "variant": "only-border",
          "difficulty": "medium",
          "brief": "قطر حدودها البرية مع السعودية فقط.",
          "subject": [
            "قطر",
            "Qatar"
          ],
          "prompt": "أي دولة خليجية حدودها البرية مع السعودية بس؟",
          "options": [
            "قطر",
            "الكويت",
            "الإمارات",
            "عُمان"
          ],
          "reasons": [
            "لها حدود مع العراق بعد",
            "لها حدود مع عُمان بعد",
            "لها حدود مع الإمارات واليمن بعد"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Qatar, Border countries",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/middle-east/qa.json",
              "quote": "Saudi Arabia 87 km"
            },
            {
              "source": "CIA World Factbook archive: Kuwait, Border countries",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/middle-east/ku.json",
              "quote": "Iraq 254 km; Saudi Arabia 221 km"
            },
            {
              "source": "CIA World Factbook archive: United Arab Emirates, Border countries",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/middle-east/ae.json",
              "quote": "Oman 609 km; Saudi Arabia 457 km"
            },
            {
              "source": "CIA World Factbook archive: Oman, Border countries",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/middle-east/mu.json",
              "quote": "Saudi Arabia 658 km; UAE 609 km; Yemen 294 km"
            }
          ],
          "tags": [
            "pair:num-sa-neighbours+bor-qa-only-saudi"
          ]
        },
        {
          "key": "bor-bh-islands",
          "variant": "islands",
          "difficulty": "easy",
          "brief": "البحرين كلها جزر في الخليج العربي.",
          "subject": [
            "البحرين",
            "Bahrain"
          ],
          "prompt": "أي دولة من هذي كلها جزر؟",
          "options": [
            "البحرين",
            "قطر",
            "الكويت",
            "جيبوتي"
          ],
          "reasons": [
            "شبه جزيرة، ولها حدود برية",
            "عندها جزر، بس أغلبها بر",
            "دولة صغيرة على البحر"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Bahrain, Location",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/middle-east/ba.json",
              "quote": "archipelago in the Persian Gulf, east of Saudi Arabia"
            },
            {
              "source": "CIA World Factbook archive: Qatar, Location",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/middle-east/qa.json",
              "quote": "Middle East, peninsula bordering the Persian Gulf and Saudi Arabia"
            },
            {
              "source": "CIA World Factbook archive: Kuwait, Border countries",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/middle-east/ku.json",
              "quote": "Iraq 254 km; Saudi Arabia 221 km"
            },
            {
              "source": "CIA World Factbook archive: Djibouti, Border countries",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/africa/dj.json",
              "quote": "Eritrea 125 km; Ethiopia 342 km; Somalia 61 km"
            }
          ]
        },
        {
          "key": "bor-sy-turkey",
          "variant": "has-border",
          "difficulty": "easy",
          "brief": "سوريا لها حدود طويلة مع تركيا، 899 كيلو.",
          "subject": [
            "سوريا",
            "تركيا"
          ],
          "prompt": "أي دولة من هذي جارة تركيا؟",
          "options": [
            "سوريا",
            "لبنان",
            "الأردن",
            "مصر"
          ],
          "reasons": [
            "قريب من تركيا على نفس البحر",
            "جنوب سوريا على طول",
            "قبالها على البحر المتوسط"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Turkey, Border countries",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/middle-east/tu.json",
              "quote": "Armenia 311 km; Azerbaijan 17 km; Bulgaria 223 km; Georgia 273 km; Greece 192 km; Iran 534 km; Iraq 367 km; Syria 899 km"
            }
          ],
          "tags": [
            "pair:num-tr-neighbours+bor-sy-turkey"
          ]
        },
        {
          "key": "bor-iq-iran",
          "variant": "has-border",
          "difficulty": "easy",
          "brief": "العراق هو الدولة العربية اللي لها حدود برية مع إيران.",
          "subject": [
            "العراق",
            "إيران"
          ],
          "prompt": "أي دولة عربية لها حدود برية مع إيران؟",
          "options": [
            "العراق",
            "الكويت",
            "قطر",
            "البحرين"
          ],
          "reasons": [
            "قبالها على الخليج، وبينهم بحر",
            "قبالها على الخليج",
            "قبالها على الخليج"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Iran, Border countries",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/middle-east/ir.json",
              "quote": "Afghanistan 921 km; Armenia 44 km; Azerbaijan 689 km; Iraq 1,599 km; Pakistan 959 km; Turkey 534 km; Turkmenistan 1,148 km"
            },
            {
              "source": "CIA World Factbook archive: Kuwait, Border countries",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/middle-east/ku.json",
              "quote": "Iraq 254 km; Saudi Arabia 221 km"
            },
            {
              "source": "CIA World Factbook archive: Qatar, Border countries",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/middle-east/qa.json",
              "quote": "Saudi Arabia 87 km"
            }
          ]
        },
        {
          "key": "bor-ly-not-morocco",
          "variant": "no-border",
          "difficulty": "medium",
          "brief": "المغرب ما له حدود مع ليبيا، بينهم الجزائر.",
          "subject": [
            "المغرب",
            "ليبيا"
          ],
          "prompt": "أي دولة من هذي ما لها حدود مع ليبيا؟",
          "options": [
            "المغرب",
            "مصر",
            "تونس",
            "الجزائر"
          ],
          "reasons": [
            "جارة ليبيا من الشرق",
            "جارة ليبيا من الغرب",
            "جارة ليبيا من الغرب"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Libya, Border countries",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/africa/ly.json",
              "quote": "Algeria 989 km; Chad 1,050 km; Egypt 1,115 km; Niger 342 km; Sudan 382 km; Tunisia 461 km"
            }
          ]
        },
        {
          "key": "bor-mr-not-mediterranean",
          "variant": "not-on-sea",
          "difficulty": "medium",
          "brief": "موريتانيا على المحيط الأطلسي، مو على البحر المتوسط.",
          "subject": [
            "موريتانيا",
            "Mauritania"
          ],
          "prompt": "أي دولة من هذي مو على البحر المتوسط؟",
          "options": [
            "موريتانيا",
            "ليبيا",
            "تونس",
            "الجزائر"
          ],
          "reasons": [
            "على المتوسط بين مصر وتونس",
            "على المتوسط بين الجزائر وليبيا",
            "على المتوسط بين المغرب وتونس"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Mauritania, Location",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/africa/mr.json",
              "quote": "bordering the North Atlantic Ocean"
            },
            {
              "source": "CIA World Factbook archive: Libya, Location",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/africa/ly.json",
              "quote": "Northern Africa, bordering the Mediterranean Sea, between Egypt, Tunisia, and Algeria"
            },
            {
              "source": "CIA World Factbook archive: Tunisia, Location",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/africa/ts.json",
              "quote": "Northern Africa, bordering the Mediterranean Sea, between Algeria and Libya"
            },
            {
              "source": "CIA World Factbook archive: Algeria, Location",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/africa/ag.json",
              "quote": "Northern Africa, bordering the Mediterranean Sea, between Morocco and Tunisia"
            }
          ]
        },
        {
          "key": "bor-om-yemen",
          "variant": "has-border",
          "difficulty": "medium",
          "brief": "عُمان لها حدود مع اليمن، 294 كيلو.",
          "subject": [
            "عُمان",
            "اليمن"
          ],
          "prompt": "أي دولة من هذي لها حدود مع اليمن؟",
          "options": [
            "عُمان",
            "الإمارات",
            "قطر",
            "البحرين"
          ],
          "reasons": [
            "قريبة، وبينهم عُمان والسعودية",
            "في الخليج، بعيدة عن اليمن",
            "جزر في الخليج"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Yemen, Border countries",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/middle-east/ym.json",
              "quote": "Oman 294 km; Saudi Arabia 1,307 km"
            }
          ]
        },
        {
          "key": "bor-om-not-red-sea",
          "variant": "not-on-sea",
          "difficulty": "medium",
          "brief": "عُمان على بحر العرب، مو على البحر الأحمر.",
          "subject": [
            "عُمان",
            "Oman"
          ],
          "prompt": "أي دولة من هذي مو على البحر الأحمر؟",
          "options": [
            "عُمان",
            "اليمن",
            "السودان",
            "جيبوتي"
          ],
          "reasons": [
            "على البحر الأحمر وبحر العرب",
            "قبال جدة على البحر الأحمر",
            "عند مدخل البحر الأحمر"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Oman, Location",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/middle-east/mu.json",
              "quote": "Middle East, bordering the Arabian Sea, Gulf of Oman, and Persian Gulf, between Yemen and the UAE"
            },
            {
              "source": "CIA World Factbook archive: Yemen, Location",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/middle-east/ym.json",
              "quote": "Middle East, bordering the Arabian Sea, Gulf of Aden, and Red Sea, between Oman and Saudi Arabia"
            },
            {
              "source": "CIA World Factbook archive: Sudan, Location",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/africa/su.json",
              "quote": "north-eastern Africa, bordering the Red Sea, between Egypt and Eritrea"
            },
            {
              "source": "CIA World Factbook archive: Djibouti, Location",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/africa/dj.json",
              "quote": "Eastern Africa, bordering the Gulf of Aden and the Red Sea, between Eritrea and Somalia"
            }
          ]
        }
      ]
    },
    {
      "familyKey": "country-phrase",
      "name": "جملة من عندهم",
      "description": "كلمة أو جملة مشهورة عن بلد واحد من الخيارات، والسؤال وين يقولونها. بدون سخرية من لهجة ولا من أحد. كل سؤال من القائمة بالحرف (content-sources/world/arab-countries/phrases.json)، وممنوع أي سؤال من برا القائمة.",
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
          "capacity": 6
        },
        {
          "key": "chant",
          "name": "هتاف الجمهور",
          "brief": "الهتاف في السؤال، والجواب منتخب البلد اللي يهتف به.",
          "capacity": 1
        }
      ],
      "capacity": 7,
      "bank": [
        {
          "key": "phr-lb-hi-kifak",
          "variant": "who-says",
          "difficulty": "easy",
          "brief": "«هاي، كيفك، سافا» تحية لبنانية بثلاث لغات.",
          "subject": [
            "هاي، كيفك، سافا",
            "لبنان"
          ],
          "prompt": "وين يقولون «هاي، كيفك، سافا»؟",
          "options": [
            "لبنان",
            "سوريا",
            "الأردن",
            "مصر"
          ],
          "reasons": [
            "لهجتهم قريبة",
            "يقولون «كيفك» بعد",
            "يدخلون كلام أجنبي"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Languages_of_Lebanon",
              "quote": "the typical greeting \"hi, كيفك؟, ça va?\", which combines English, Levantine and French"
            }
          ]
        },
        {
          "key": "phr-tn-barsha",
          "variant": "who-says",
          "difficulty": "medium",
          "brief": "«برشا» كلمة تونسية معناها كثير.",
          "subject": [
            "برشا",
            "تونس"
          ],
          "prompt": "وين يقولون «برشا» يعني «كثير»؟",
          "options": [
            "تونس",
            "المغرب",
            "ليبيا",
            "مصر"
          ],
          "reasons": [
            "لهجة قريبة، ويقولون «بزاف»",
            "جارة تونس، ويقولون «هلبا»",
            "يقولون «أوي»"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D8%A8%D8%B1%D8%B4%D8%A7",
              "quote": "a lot of; much; many"
            },
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D8%A8%D8%B1%D8%B4%D8%A7",
              "quote": "Tunisian Arabic"
            }
          ]
        },
        {
          "key": "phr-dz-one-two-three",
          "variant": "chant",
          "difficulty": "easy",
          "brief": "«وان، تو، ثري، فيفا لالجيري» هتاف جمهور منتخب الجزائر.",
          "subject": [
            "وان، تو، ثري",
            "الجزائر"
          ],
          "prompt": "جمهور أي منتخب يهتف «وان، تو، ثري»؟",
          "options": [
            "الجزائر",
            "المغرب",
            "تونس",
            "مصر"
          ],
          "reasons": [
            "جمهور مغاربي معروف بهتافاته",
            "جمهور مغاربي بعد",
            "جمهور كبير وحماسي"
          ],
          "readings": [
            {
              "source": "Wikipédia",
              "url": "https://fr.wikipedia.org/wiki/One,_two,_three,_viva_l'Alg%C3%A9rie_!",
              "quote": "est un slogan scandé par les supporters de l'équipe d'Algérie de football"
            }
          ]
        },
        {
          "key": "phr-sd-ya-zol",
          "variant": "who-says",
          "difficulty": "easy",
          "brief": "«يا زول» نداء سوداني معناه يا رجل.",
          "subject": [
            "يا زول",
            "السودان"
          ],
          "prompt": "وين يقولون «يا زول»؟",
          "options": [
            "السودان",
            "مصر",
            "الصومال",
            "ليبيا"
          ],
          "reasons": [
            "جارة السودان",
            "بلد عربي في أفريقيا",
            "جارة ثانية للسودان"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D8%B2%D9%88%D9%84",
              "quote": "man (human being)"
            },
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D8%B2%D9%88%D9%84",
              "quote": "Sudanese Arabic"
            }
          ]
        },
        {
          "key": "phr-iq-shaku-maku",
          "variant": "who-says",
          "difficulty": "easy",
          "brief": "«شكو ماكو» سؤال عراقي معناه وش الأخبار.",
          "subject": [
            "شكو ماكو",
            "العراق"
          ],
          "prompt": "وين يقولون «شكو ماكو»؟",
          "options": [
            "العراق",
            "الأردن",
            "لبنان",
            "اليمن"
          ],
          "reasons": [
            "جار العراق",
            "لهجة شامية يخلطون فيها",
            "لهجة ما يعرفها الكل"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D8%A7%D9%83%D9%88",
              "quote": "شكو ماكو (šaku mākū, “what's up”)"
            },
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D8%A7%D9%83%D9%88",
              "quote": "Iraqi Arabic"
            }
          ]
        },
        {
          "key": "phr-ma-daba",
          "variant": "who-says",
          "difficulty": "medium",
          "brief": "«دابا» كلمة مغربية معناها الحين.",
          "subject": [
            "دابا",
            "المغرب"
          ],
          "prompt": "وين يقولون «دابا» يعني «الحين»؟",
          "options": [
            "المغرب",
            "تونس",
            "ليبيا",
            "مصر"
          ],
          "reasons": [
            "لهجة مغاربية بعد",
            "لهجة قريبة من التونسي",
            "يقولون «دلوقتي»"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D8%AF%D8%A7%D8%A8%D8%A7",
              "quote": "now; right now; at present"
            },
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D8%AF%D8%A7%D8%A8%D8%A7",
              "quote": "Moroccan Arabic"
            }
          ]
        },
        {
          "key": "phr-ly-halba",
          "variant": "who-says",
          "difficulty": "medium",
          "brief": "«هلبا» كلمة ليبية معناها كثير.",
          "subject": [
            "هلبا",
            "ليبيا"
          ],
          "prompt": "وين يقولون «هلبا» يعني «كثير»؟",
          "options": [
            "ليبيا",
            "الجزائر",
            "المغرب",
            "موريتانيا"
          ],
          "reasons": [
            "يقولون «بزاف»",
            "يقولون «بزاف» بعد",
            "لهجة قليل نسمعها"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D9%87%D9%84%D8%A8%D8%A7",
              "quote": "Libyan Arabic"
            },
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D9%87%D9%84%D8%A8%D8%A7",
              "quote": "much"
            }
          ]
        }
      ]
    },
    {
      "familyKey": "landmark-place",
      "name": "وين يقع؟",
      "description": "صورة حقيقية لمعلم مشهور، والسؤال عن دولته أو مدينته. المحرك يجيب الصورة ويتأكد إنها المعلم نفسه وما فيها شي يكشف الجواب. اكتب في `imageSubject` اسم المعلم الإنجليزي المعروف، بدون اسم الدولة ولا المدينة إلا إذا كان جزء منه. كل سؤال من القائمة بالحرف (content-sources/world/arab-countries/landmarks.json)، وممنوع أي سؤال من برا القائمة.",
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
          "capacity": 8
        },
        {
          "key": "city",
          "name": "في أي مدينة؟",
          "brief": "المعلم في الصورة، والجواب مدينته.",
          "capacity": 7
        },
        {
          "key": "region",
          "name": "في أي منطقة؟",
          "brief": "المعلم في الصورة، والجواب منطقته.",
          "capacity": 1
        }
      ],
      "capacity": 16,
      "bank": [
        {
          "key": "lan-hassan-ii-mosque",
          "variant": "city",
          "difficulty": "medium",
          "brief": "مسجد الحسن الثاني في الدار البيضاء، على البحر. لازم يبان في الصورة: the mosque and its tall square minaret beside the sea؛ وما يبان: a sign, caption or flag that names the city, state or region",
          "subject": [
            "مسجد الحسن الثاني",
            "Hassan II Mosque"
          ],
          "prompt": "مسجد الحسن الثاني في أي مدينة؟",
          "options": [
            "الدار البيضاء",
            "الرباط",
            "طنجة",
            "أغادير"
          ],
          "reasons": [
            "العاصمة",
            "مدينة على البحر",
            "مدينة شواطئ"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Hassan_II_Mosque",
              "quote": "is a mosque in Casablanca, Morocco."
            }
          ],
          "pictureShows": "the mosque and its tall square minaret beside the sea",
          "pictureHides": [
            "a sign, caption or flag that names the city, state or region",
            "the flag of Saudi Arabia"
          ],
          "tags": [
            "pair:cap-ma-rabat+lan-hassan-ii-mosque"
          ]
        },
        {
          "key": "lan-petra",
          "variant": "country",
          "difficulty": "easy",
          "brief": "البتراء مدينة منحوتة في الصخر في الأردن. لازم يبان في الصورة: the carved rose rock front of the Treasury؛ وما يبان: a sign, caption or flag that names the country",
          "subject": [
            "البتراء",
            "Petra"
          ],
          "prompt": "البتراء في أي دولة؟",
          "options": [
            "الأردن",
            "سوريا",
            "السعودية",
            "مصر"
          ],
          "reasons": [
            "بلد آثار جنبها",
            "عندنا مدائن صالح وتشبهها",
            "بلد الآثار المشهور"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Petra",
              "quote": "Petra is an ancient city and archaeological site in southern Jordan."
            }
          ],
          "pictureShows": "the carved rose rock front of the Treasury",
          "pictureHides": [
            "a sign, caption or flag that names the country",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "lan-souq-waqif",
          "variant": "city",
          "difficulty": "easy",
          "brief": "سوق واقف سوق شعبي في الدوحة في قطر. لازم يبان في الصورة: the mud-coloured old market buildings؛ وما يبان: a sign, caption or flag that names the city, state or region",
          "subject": [
            "سوق واقف",
            "Souq Waqif"
          ],
          "prompt": "سوق واقف في أي مدينة؟",
          "options": [
            "الدوحة",
            "المنامة",
            "مسقط",
            "الشارقة"
          ],
          "reasons": [
            "مدينة خليجية فيها سوق قديم",
            "عندهم سوق مطرح",
            "عندهم أسواق تراثية"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Souq_Waqif",
              "quote": "is a marketplace (souq) in Doha, the capital of Qatar."
            }
          ],
          "pictureShows": "the mud-coloured old market buildings",
          "pictureHides": [
            "a sign, caption or flag that names the city, state or region",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "lan-raouche",
          "variant": "city",
          "difficulty": "easy",
          "brief": "صخرة الروشة قدام ساحل بيروت في لبنان. لازم يبان في الصورة: the two tall rocks with an arch in the sea؛ وما يبان: a sign, caption or flag that names the city, state or region",
          "subject": [
            "صخرة الروشة",
            "Raouché"
          ],
          "prompt": "صخرة الروشة في أي مدينة؟",
          "options": [
            "بيروت",
            "اللاذقية",
            "الإسكندرية",
            "صيدا"
          ],
          "reasons": [
            "مدينة سورية على نفس البحر",
            "أشهر مدينة على المتوسط",
            "مدينة لبنانية على البحر"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Raouch%C3%A9",
              "quote": "Raouché (Arabic: الروشة, romanized: ar-Rawše) is a residential and commercial neighborhood in Beirut, Lebanon"
            }
          ],
          "pictureShows": "the two tall rocks with an arch in the sea",
          "pictureHides": [
            "a sign, caption or flag that names the city, state or region",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "lan-sidi-bou-said",
          "variant": "country",
          "difficulty": "medium",
          "brief": "سيدي بوسعيد بلدة بيضاء وزرقاء على البحر في تونس. لازم يبان في الصورة: white houses with blue doors and windows؛ وما يبان: a sign, caption or flag that names the country",
          "subject": [
            "سيدي بوسعيد",
            "Sidi Bou Said"
          ],
          "prompt": "سيدي بوسعيد في أي دولة؟",
          "options": [
            "تونس",
            "المغرب",
            "اليونان",
            "الجزائر"
          ],
          "reasons": [
            "عندهم شفشاون الزرقاء",
            "بيوتها بيضاء وزرقاء مثل سانتوريني",
            "جارة تونس"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Sidi_Bou_Said",
              "quote": "is a town in northern Tunisia, located about 20 km northeast of the capital, Tunis."
            }
          ],
          "pictureShows": "white houses with blue doors and windows",
          "pictureHides": [
            "a sign, caption or flag that names the country",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "lan-jemaa-el-fnaa",
          "variant": "city",
          "difficulty": "medium",
          "brief": "ساحة جامع الفنا أشهر ساحة في مراكش. لازم يبان في الصورة: the wide square with food stalls and crowds؛ وما يبان: a sign, caption or flag that names the city, state or region",
          "subject": [
            "ساحة جامع الفنا",
            "Jemaa el-Fnaa"
          ],
          "prompt": "ساحة جامع الفنا في أي مدينة؟",
          "options": [
            "مراكش",
            "فاس",
            "الدار البيضاء",
            "طنجة"
          ],
          "reasons": [
            "مدينة أسواق قديمة",
            "أكبر مدن المغرب",
            "مدينة سياحية"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Jemaa_el-Fnaa",
              "quote": "is a square and market place in the medina quarter (old city) of Marrakesh, Morocco."
            }
          ],
          "pictureShows": "the wide square with food stalls and crowds",
          "pictureHides": [
            "a sign, caption or flag that names the city, state or region",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "lan-qaitbay",
          "variant": "city",
          "difficulty": "medium",
          "brief": "قلعة قايتباي على البحر في الإسكندرية. لازم يبان في الصورة: the pale stone fort beside the sea؛ وما يبان: a sign, caption or flag that names the city, state or region",
          "subject": [
            "قلعة قايتباي",
            "Citadel of Qaitbay"
          ],
          "prompt": "قلعة قايتباي في أي مدينة؟",
          "options": [
            "الإسكندرية",
            "القاهرة",
            "بورسعيد",
            "الأقصر"
          ],
          "reasons": [
            "فيها قلعة صلاح الدين",
            "مدينة على نفس البحر",
            "مدينة الآثار"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Citadel_of_Qaitbay",
              "quote": "is a 15th-century defensive fortress located on the Mediterranean sea coast, on Pharos Island in Alexandria, Egypt."
            }
          ],
          "pictureShows": "the pale stone fort beside the sea",
          "pictureHides": [
            "a sign, caption or flag that names the city, state or region",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "lan-hegra",
          "variant": "city",
          "difficulty": "easy",
          "brief": "مدائن صالح في محافظة العلا. لازم يبان في الصورة: the single carved sandstone tomb in the desert؛ وما يبان: a sign, caption or flag that names the city, state or region",
          "subject": [
            "مدائن صالح",
            "Hegra"
          ],
          "prompt": "مدائن صالح في أي محافظة؟",
          "options": [
            "العلا",
            "تيماء",
            "ضباء",
            "الوجه"
          ],
          "reasons": [
            "محافظة آثار قريبة",
            "شمال غرب المملكة بعد",
            "على نفس الجهة"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Hegra",
              "quote": "'Cities of Salih'), is an archaeological site located in the area of Al-'Ula within Medina Province in the Hejaz region, Saudi Arabia."
            }
          ],
          "pictureShows": "the single carved sandstone tomb in the desert",
          "pictureHides": [
            "a sign, caption or flag that names the city, state or region",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "lan-wadi-rum",
          "variant": "country",
          "difficulty": "easy",
          "brief": "وادي رم صحراء وجبال حمراء في جنوب الأردن. لازم يبان في الصورة: red sand and high rock mountains؛ وما يبان: a sign, caption or flag that names the country",
          "subject": [
            "وادي رم",
            "Wadi Rum"
          ],
          "prompt": "وادي رم في أي دولة؟",
          "options": [
            "الأردن",
            "السعودية",
            "مصر",
            "عُمان"
          ],
          "reasons": [
            "جباله تشبه العلا وتبوك",
            "سيناء قريبة منه",
            "بلد وديان مشهورة"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Wadi_Rum",
              "quote": "is a valley cut into the sandstone and granite rock in southern Jordan"
            }
          ],
          "pictureShows": "red sand and high rock mountains",
          "pictureHides": [
            "a sign, caption or flag that names the country",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "lan-chefchaouen",
          "variant": "country",
          "difficulty": "medium",
          "brief": "شفشاون المدينة الزرقاء في شمال المغرب. لازم يبان في الصورة: a narrow street with blue walls؛ وما يبان: a sign, caption or flag that names the country",
          "subject": [
            "شفشاون",
            "Chefchaouen"
          ],
          "prompt": "شفشاون في أي دولة؟",
          "options": [
            "المغرب",
            "تونس",
            "الجزائر",
            "إسبانيا"
          ],
          "reasons": [
            "عندهم سيدي بوسعيد الزرقاء",
            "جارة المغرب",
            "بلد قريب وفيه قرى ملونة"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Chefchaouen",
              "quote": "Chefchaouen is a city in northwest Morocco."
            }
          ],
          "pictureShows": "a narrow street with blue walls",
          "pictureHides": [
            "a sign, caption or flag that names the country",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "lan-wadi-darbat",
          "variant": "country",
          "difficulty": "medium",
          "brief": "وادي دربات في صلالة في عُمان. لازم يبان في الصورة: green hills with water and waterfalls؛ وما يبان: a sign, caption or flag that names the country",
          "subject": [
            "وادي دربات",
            "Wadi Darbat"
          ],
          "prompt": "وادي دربات في أي دولة؟",
          "options": [
            "عُمان",
            "اليمن",
            "السعودية",
            "الإمارات"
          ],
          "reasons": [
            "جبال خضراء قريبة",
            "عندنا عسير والباحة",
            "جارة عُمان"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Khor_Rori",
              "quote": "a bar-built estuary at the mouth of Wādī Darbāt in the Dhofar Governorate, Oman, near Taqah"
            }
          ],
          "pictureShows": "green hills with water and waterfalls",
          "pictureHides": [
            "a sign, caption or flag that names the country",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "lan-samarra",
          "variant": "country",
          "difficulty": "medium",
          "brief": "ملوية سامراء منارة حلزونية في العراق. لازم يبان في الصورة: the tall spiral minaret؛ وما يبان: a sign, caption or flag that names the country",
          "subject": [
            "ملوية سامراء",
            "Great Mosque of Samarra"
          ],
          "prompt": "ملوية سامراء في أي دولة؟",
          "options": [
            "العراق",
            "سوريا",
            "مصر",
            "إيران"
          ],
          "reasons": [
            "جارة وفيها آثار",
            "عندهم جامع ابن طولون ويشبهها",
            "بلد منارات قديمة"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Great_Mosque_of_Samarra",
              "quote": "'Mosque of the Spiral one'.) is a former congregational mosque, now in partial ruins, in Samarra, in the Saladin Governorate of Iraq."
            }
          ],
          "pictureShows": "the tall spiral minaret",
          "pictureHides": [
            "a sign, caption or flag that names the country",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "lan-baalbek",
          "variant": "country",
          "difficulty": "medium",
          "brief": "قلعة بعلبك آثار رومانية في لبنان. لازم يبان في الصورة: the huge Roman columns؛ وما يبان: a sign, caption or flag that names the country",
          "subject": [
            "قلعة بعلبك",
            "Baalbek"
          ],
          "prompt": "قلعة بعلبك في أي دولة؟",
          "options": [
            "لبنان",
            "سوريا",
            "الأردن",
            "العراق"
          ],
          "reasons": [
            "عندهم تدمر",
            "عندهم جرش الرومانية",
            "بلد آثار قديمة"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Baalbek",
              "quote": "is a city located east of the Litani River in Lebanon's Beqaa Valley"
            }
          ],
          "pictureShows": "the huge Roman columns",
          "pictureHides": [
            "a sign, caption or flag that names the country",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "lan-sheikh-zayed-mosque",
          "variant": "city",
          "difficulty": "easy",
          "brief": "جامع الشيخ زايد الكبير في أبوظبي. لازم يبان في الصورة: the whole white mosque in Abu Dhabi: many white marble domes and four tall white minarets, by day؛ وما يبان: a sign with the mosque or city name, a UAE flag, a Dubai or Abu Dhabi skyline, another mosque named after Sheikh Zayed",
          "subject": [
            "جامع الشيخ زايد",
            "Sheikh Zayed Grand Mosque"
          ],
          "prompt": "هالجامع في أي مدينة؟",
          "options": [
            "أبوظبي",
            "دبي",
            "الشارقة",
            "العين"
          ],
          "reasons": [
            "أشهر مدينة في الإمارات",
            "مدينة مساجد كثيرة",
            "مدينة الشيخ زايد"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Sheikh_Zayed_Grand_Mosque",
              "quote": "is a mosque located in Abu Dhabi, the capital city of the United Arab Emirates."
            }
          ],
          "pictureShows": "the whole white mosque in Abu Dhabi: many white marble domes and four tall white minarets, by day",
          "pictureHides": [
            "a sign with the mosque or city name, a UAE flag, a Dubai or Abu Dhabi skyline, another mosque named after Sheikh Zayed",
            "the flag of Saudi Arabia"
          ],
          "tags": [
            "pair:cap-ae-abu-dhabi+lan-sheikh-zayed-mosque"
          ]
        },
        {
          "key": "lan-rijal-almaa",
          "variant": "region",
          "difficulty": "medium",
          "brief": "قرية رجال ألمع التراثية في منطقة عسير. لازم يبان في الصورة: the tall stone houses with white and coloured windows؛ وما يبان: a sign, caption or flag that names the city, state or region",
          "subject": [
            "رجال ألمع",
            "Rijal Almaa"
          ],
          "prompt": "قرية رجال ألمع في أي منطقة؟",
          "options": [
            "عسير",
            "جازان",
            "الباحة",
            "نجران"
          ],
          "reasons": [
            "منطقة لاصقة فيها",
            "عندهم قرية ذي عين",
            "بيوتها قديمة وعالية بعد"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Rijal_Almaa",
              "quote": "is a village located in the Asir province, Saudi Arabia."
            }
          ],
          "pictureShows": "the tall stone houses with white and coloured windows",
          "pictureHides": [
            "a sign, caption or flag that names the city, state or region",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "lan-sidi-msid",
          "variant": "country",
          "difficulty": "medium",
          "brief": "قسنطينة مدينة الجسور المعلقة في شرق الجزائر. لازم يبان في الصورة: a suspension bridge high over the deep gorge, with the city on the cliffs؛ وما يبان: a sign with the city or bridge name, an Algerian flag",
          "subject": [
            "قسنطينة",
            "Constantine"
          ],
          "prompt": "مدينة قسنطينة في أي دولة؟",
          "options": [
            "الجزائر",
            "تونس",
            "المغرب",
            "ليبيا"
          ],
          "reasons": [
            "قريبة من حدودها، واسمها يشبه أسماء مدنهم",
            "بلد مدن قديمة وجبال",
            "جارة الجزائر"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Constantine,_Algeria",
              "quote": "is a city and capital of Constantine Province in northeastern Algeria."
            }
          ],
          "pictureShows": "a suspension bridge high over the deep gorge, with the city on the cliffs",
          "pictureHides": [
            "a sign with the city or bridge name, an Algerian flag",
            "the flag of Saudi Arabia"
          ]
        }
      ]
    },
    {
      "familyKey": "country-numbers",
      "name": "أرقام الدولة",
      "description": "رقم مشهور عن دولة أو شي فيها، يقدر اللاعب يقرّب له بدون ما يحفظه. المؤشر ووحدته من القائمة. كل سؤال من القائمة بالحرف (content-sources/world/arab-countries/numbers.json)، وممنوع أي سؤال من برا القائمة.",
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
          "capacity": 5
        },
        {
          "key": "landmark",
          "name": "كم في المعلم؟",
          "brief": "طول معلم مشهور، أو عدد شي فيه.",
          "capacity": 5
        }
      ],
      "capacity": 10,
      "bank": [
        {
          "key": "num-sa-regions",
          "variant": "count",
          "difficulty": "easy",
          "brief": "في السعودية 13 منطقة إدارية.",
          "subject": [
            "السعودية",
            "Saudi Arabia"
          ],
          "prompt": "كم منطقة في السعودية؟",
          "correctValue": 13,
          "slider": {
            "mode": "numeric-range",
            "min": 0,
            "max": 50,
            "step": 1,
            "unit": "منطقة",
            "unitPlural": "مناطق"
          },
          "readings": [
            {
              "source": "CIA World Factbook archive: Saudi Arabia",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/middle-east/sa.json",
              "quote": "13 regions"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Provinces_of_Saudi_Arabia",
              "quote": "the division of the kingdom into 13 provinces"
            }
          ]
        },
        {
          "key": "num-ae-burj-khalifa",
          "variant": "landmark",
          "difficulty": "easy",
          "brief": "طول برج خليفة 828 متر، ومع طرف الهوائي 829.8.",
          "subject": [
            "برج خليفة",
            "Burj Khalifa"
          ],
          "prompt": "كم متر طول برج خليفة؟",
          "correctValue": 828,
          "slider": {
            "mode": "numeric-range",
            "min": 300,
            "max": 1100,
            "step": 4,
            "unit": "متر"
          },
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Burj_Khalifa",
              "quote": "Architectural828 m (2,717 ft)"
            },
            {
              "source": "The Skyscraper Center",
              "url": "https://www.skyscrapercenter.com/building/burj-khalifa/3",
              "quote": "828 m / 2,717 ft"
            }
          ],
          "tags": [
            "unit:متر"
          ]
        },
        {
          "key": "num-sa-king-fahd-causeway",
          "variant": "landmark",
          "difficulty": "easy",
          "brief": "طول جسر الملك فهد بين السعودية والبحرين 25 كيلو.",
          "subject": [
            "جسر الملك فهد",
            "King Fahd Causeway"
          ],
          "prompt": "كم كيلو طول جسر الملك فهد؟",
          "correctValue": 25,
          "slider": {
            "mode": "numeric-range",
            "min": 5,
            "max": 85,
            "step": 1,
            "unit": "كيلو",
            "unitPlural": "كيلو"
          },
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/King_Fahd_Causeway",
              "quote": "The four-lane road is 25 km (16 mi) long"
            },
            {
              "source": "Wikipedia (ar)",
              "url": "https://ar.wikipedia.org/wiki/%D8%AC%D8%B3%D8%B1_%D8%A7%D9%84%D9%85%D9%84%D9%83_%D9%81%D9%87%D8%AF",
              "quote": "25 كم"
            }
          ]
        },
        {
          "key": "num-sa-kingdom-centre",
          "variant": "landmark",
          "difficulty": "medium",
          "brief": "طول برج المملكة في الرياض 302 متر.",
          "subject": [
            "برج المملكة",
            "Kingdom Centre"
          ],
          "prompt": "كم متر طول برج المملكة في الرياض؟",
          "correctValue": 302,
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
              "url": "https://en.wikipedia.org/wiki/Kingdom_Centre",
              "quote": "Standing 302.3 metres (992 ft) tall"
            },
            {
              "source": "Wikipedia (de)",
              "url": "https://de.wikipedia.org/wiki/Kingdom_Centre",
              "quote": "Es ist 302 m hoch"
            }
          ],
          "tags": [
            "unit:متر"
          ]
        },
        {
          "key": "num-eg-suez-canal",
          "variant": "landmark",
          "difficulty": "medium",
          "brief": "طول قناة السويس 193 كيلو.",
          "subject": [
            "قناة السويس",
            "Suez Canal"
          ],
          "prompt": "كم كيلو طول قناة السويس؟",
          "correctValue": 193,
          "slider": {
            "mode": "numeric-range",
            "min": 140,
            "max": 340,
            "step": 1,
            "unit": "كيلو"
          },
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Suez_Canal",
              "quote": "193.3-kilometre (120.1-mile) canal"
            },
            {
              "source": "Wikipedia (de)",
              "url": "https://de.wikipedia.org/wiki/Sueskanal",
              "quote": "insgesamt 193,3 km lang"
            }
          ],
          "tags": [
            "place:قناة السويس"
          ]
        },
        {
          "key": "num-arab-league",
          "variant": "count",
          "difficulty": "easy",
          "brief": "في جامعة الدول العربية 22 دولة.",
          "subject": [
            "جامعة الدول العربية",
            "Arab League"
          ],
          "prompt": "كم دولة في جامعة الدول العربية؟",
          "correctValue": 22,
          "slider": {
            "mode": "numeric-range",
            "min": 10,
            "max": 50,
            "step": 1,
            "unit": "دولة",
            "unitPlural": "دول"
          },
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Arab_League",
              "quote": "the League has 22 members"
            },
            {
              "source": "Wikipedia (de)",
              "url": "https://de.wikipedia.org/wiki/Arabische_Liga",
              "quote": "Sie besteht aus 22 Mitgliedern"
            }
          ]
        },
        {
          "key": "num-qa-flag-points",
          "variant": "count",
          "difficulty": "medium",
          "brief": "في علم قطر 9 أسنان بيضاء.",
          "subject": [
            "علم قطر",
            "Flag of Qatar"
          ],
          "prompt": "كم سن أبيض في علم قطر؟",
          "correctValue": 9,
          "slider": {
            "mode": "numeric-range",
            "min": 0,
            "max": 40,
            "step": 1,
            "unit": "سن",
            "unitPlural": "أسنان"
          },
          "readings": [
            {
              "source": "CIA World Factbook archive: Qatar",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/middle-east/qa.json",
              "quote": "a white serrated band with nine white points"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Flag_of_Qatar",
              "quote": "a broad white serrated band of nine points at the hoist"
            }
          ]
        },
        {
          "key": "num-sa-jeddah-flagpole",
          "variant": "landmark",
          "difficulty": "medium",
          "brief": "طول سارية العلم في جدة 171 متر.",
          "subject": [
            "سارية العلم",
            "Jeddah Flagpole"
          ],
          "prompt": "كم متر طول سارية العلم في جدة؟",
          "correctValue": 171,
          "slider": {
            "mode": "numeric-range",
            "min": 140,
            "max": 280,
            "step": 1,
            "unit": "متر"
          },
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Jeddah_Flagpole",
              "quote": "Standing 171 metres (561 ft) high"
            },
            {
              "source": "Wikipedia (ar)",
              "url": "https://ar.wikipedia.org/wiki/%D8%B3%D8%A7%D8%B1%D9%8A%D8%A9_%D8%AC%D8%AF%D8%A9",
              "quote": "يبلغ طول السارية 171 متر"
            }
          ],
          "tags": [
            "unit:متر"
          ]
        },
        {
          "key": "num-ae-emirates",
          "variant": "count",
          "difficulty": "easy",
          "brief": "في الإمارات 7 إمارات: أبوظبي ودبي والشارقة وعجمان وأم القيوين ورأس الخيمة والفجيرة.",
          "subject": [
            "الإمارات",
            "United Arab Emirates"
          ],
          "prompt": "كم إمارة في الإمارات؟",
          "correctValue": 7,
          "slider": {
            "mode": "numeric-range",
            "min": 0,
            "max": 40,
            "step": 1,
            "unit": "إمارة",
            "unitPlural": "إمارات"
          },
          "readings": [
            {
              "source": "CIA World Factbook archive: United Arab Emirates",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/middle-east/ae.json",
              "quote": "7 emirates"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/United_Arab_Emirates",
              "quote": "made up of seven emirates"
            }
          ]
        },
        {
          "key": "num-sa-neighbours",
          "variant": "count",
          "difficulty": "easy",
          "brief": "7 دول لها حدود برية مع السعودية: الأردن والعراق والكويت وقطر والإمارات وعُمان واليمن. البحرين بيننا وبينها جسر.",
          "subject": [
            "السعودية",
            "Saudi Arabia"
          ],
          "prompt": "كم دولة لها حدود برية مع السعودية؟",
          "correctValue": 7,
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
              "source": "CIA World Factbook archive: Saudi Arabia",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/middle-east/sa.json",
              "quote": "Iraq 811 km; Jordan 731 km; Kuwait 221 km; Oman 658 km; Qatar 87 km; UAE 457 km; Yemen 1,307 km"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Saudi_Arabia",
              "quote": "On land, it borders Jordan, Iraq, and Kuwait to the north, Qatar and the United Arab Emirates to"
            }
          ],
          "tags": [
            "pair:num-sa-neighbours+bor-sa-not-syria",
            "pair:num-sa-neighbours+bor-qa-only-saudi"
          ]
        }
      ]
    },
    {
      "familyKey": "country-line",
      "name": "على الخط",
      "description": "شي بين طرفين يعرفهم الكل: دولة بين دولتين بالمساحة، أو معلم بين معلمين بالعمر، أو مكان بين مكانين بالطريق أو بالارتفاع. ما يبان على الخط أي رقم، والكشف يقول الجواب بالكلام. كل سؤال من القائمة بالحرف (content-sources/world/arab-countries/line.json)، وممنوع أي سؤال من برا القائمة.",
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
          "capacity": 4
        },
        {
          "key": "age",
          "name": "بالعمر",
          "brief": "معلم بين معلمين بالعمر.",
          "capacity": 2
        },
        {
          "key": "road",
          "name": "على الطريق",
          "brief": "مدينة على الطريق بين مدينتين.",
          "capacity": 2
        },
        {
          "key": "height",
          "name": "بالارتفاع",
          "brief": "مدينة أو جبل بين مكانين بالارتفاع.",
          "capacity": 2
        }
      ],
      "capacity": 10,
      "bank": [
        {
          "key": "lin-ly-area",
          "variant": "area",
          "difficulty": "medium",
          "brief": "ليبيا مساحتها 1.76 مليون كيلو مربع. (1,759,540 - 760) / (2,149,690 - 760) = 82%",
          "subject": [
            "ليبيا",
            "Libya"
          ],
          "prompt": "وين تجي ليبيا بالمساحة بين البحرين والسعودية؟",
          "correctValue": 82,
          "slider": {
            "mode": "between-anchors",
            "min": 0,
            "max": 100,
            "step": 1,
            "leftAnchor": "البحرين",
            "rightAnchor": "السعودية"
          },
          "answerLabel": "مساحة ليبيا 82% من مساحة السعودية",
          "readings": [
            {
              "source": "CIA World Factbook archive: Libya, Area",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/africa/ly.json",
              "quote": "1,759,540 sq km"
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
          "key": "lin-iq-area",
          "variant": "area",
          "difficulty": "medium",
          "brief": "العراق مساحته 438 ألف كيلو مربع. (438,317 - 760) / (2,149,690 - 760) = 20%",
          "subject": [
            "العراق",
            "Iraq"
          ],
          "prompt": "وين يجي العراق بالمساحة بين البحرين والسعودية؟",
          "correctValue": 20,
          "slider": {
            "mode": "between-anchors",
            "min": 0,
            "max": 100,
            "step": 1,
            "leftAnchor": "البحرين",
            "rightAnchor": "السعودية"
          },
          "answerLabel": "العراق خُمس مساحة السعودية تقريبًا",
          "readings": [
            {
              "source": "CIA World Factbook archive: Iraq, Area",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/middle-east/iz.json",
              "quote": "438,317 sq km"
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
            "ends:البحرين|السعودية",
            "pair:lin-iq-area+lin-so-area",
            "pair:lin-iq-area+lin-af-area",
            "pair:lin-iq-area+lin-mr-area"
          ]
        },
        {
          "key": "lin-mr-area",
          "variant": "area",
          "difficulty": "medium",
          "brief": "موريتانيا مساحتها مليون و30 ألف كيلو مربع. (1,030,700 - 438,317) / (2,149,690 - 438,317) = 35%",
          "subject": [
            "موريتانيا",
            "Mauritania"
          ],
          "prompt": "وين تجي موريتانيا بالمساحة بين العراق والسعودية؟",
          "correctValue": 35,
          "slider": {
            "mode": "between-anchors",
            "min": 0,
            "max": 100,
            "step": 1,
            "leftAnchor": "العراق",
            "rightAnchor": "السعودية"
          },
          "answerLabel": "موريتانيا أكبر من مصر",
          "readings": [
            {
              "source": "CIA World Factbook archive: Mauritania, Area",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/africa/mr.json",
              "quote": "1,030,700 sq km"
            },
            {
              "source": "CIA World Factbook archive: Iraq, Area",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/middle-east/iz.json",
              "quote": "438,317 sq km"
            },
            {
              "source": "CIA World Factbook archive: Saudi Arabia, Area",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/middle-east/sa.json",
              "quote": "2,149,690 sq km"
            }
          ],
          "tags": [
            "ends:العراق|السعودية",
            "pair:lin-iq-area+lin-mr-area",
            "pair:lin-so-area+lin-mr-area",
            "pair:lin-af-area+lin-mr-area"
          ]
        },
        {
          "key": "lin-so-area",
          "variant": "area",
          "difficulty": "medium",
          "brief": "الصومال مساحته 638 ألف كيلو مربع. (637,657 - 17,818) / (1,001,450 - 17,818) = 63%",
          "subject": [
            "الصومال",
            "Somalia"
          ],
          "prompt": "وين يجي الصومال بالمساحة بين الكويت ومصر؟",
          "correctValue": 63,
          "slider": {
            "mode": "between-anchors",
            "min": 0,
            "max": 100,
            "step": 1,
            "leftAnchor": "الكويت",
            "rightAnchor": "مصر"
          },
          "answerLabel": "الصومال أكبر من العراق",
          "readings": [
            {
              "source": "CIA World Factbook archive: Somalia, Area",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/africa/so.json",
              "quote": "637,657 sq km"
            },
            {
              "source": "CIA World Factbook archive: Kuwait, Area",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/middle-east/ku.json",
              "quote": "17,818 sq km"
            },
            {
              "source": "CIA World Factbook archive: Egypt, Area",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/africa/eg.json",
              "quote": "1,001,450 sq km"
            }
          ],
          "tags": [
            "ends:الكويت|مصر",
            "pair:lin-iq-area+lin-so-area",
            "pair:lin-so-area+lin-af-area",
            "pair:lin-so-area+lin-mr-area"
          ]
        },
        {
          "key": "lin-eg-suez-age",
          "variant": "age",
          "difficulty": "medium",
          "brief": "قناة السويس افتتحت سنة 1869. (1869 - 1792) / (2010 - 1792) = 35%",
          "subject": [
            "قناة السويس",
            "Suez Canal"
          ],
          "prompt": "وين تجي قناة السويس بالعمر؟",
          "correctValue": 35,
          "slider": {
            "mode": "between-anchors",
            "min": 0,
            "max": 100,
            "step": 1,
            "leftAnchor": "البيت الأبيض",
            "rightAnchor": "برج خليفة"
          },
          "answerLabel": "افتتحت سنة 1869، قبل برج إيفل بعشرين سنة",
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Suez_Canal",
              "quote": "Inauguration (17 November 1869)"
            },
            {
              "source": "Wikipedia (de)",
              "url": "https://de.wikipedia.org/wiki/Sueskanal",
              "quote": "Am 17. November 1869 wurde der Suezkanal mit einer Länge von 164 km eröffnet"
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
            "place:قناة السويس",
            "pair:lin-eg-suez-age+lin-gb-underground-age",
            "pair:lin-eg-suez-age+lin-us-white-house-age"
          ]
        },
        {
          "key": "lin-sy-umayyad-age",
          "variant": "age",
          "difficulty": "medium",
          "brief": "الجامع الأموي في دمشق اكتمل سنة 715. (715 + 2600) / (2010 + 2600) = 72%",
          "subject": [
            "الجامع الأموي",
            "Umayyad Mosque"
          ],
          "prompt": "وين يجي الجامع الأموي بالعمر بين الأهرامات وبرج خليفة؟",
          "correctValue": 72,
          "slider": {
            "mode": "between-anchors",
            "min": 0,
            "max": 100,
            "step": 1,
            "leftAnchor": "الأهرامات",
            "rightAnchor": "برج خليفة"
          },
          "answerLabel": "اكتمل بناؤه سنة 715",
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Umayyad_Mosque",
              "quote": "Completed715 CE"
            },
            {
              "source": "Wikipedia (de)",
              "url": "https://de.wikipedia.org/wiki/Umayyaden-Moschee",
              "quote": "zwischen den Jahren 708 und 715 in die heutige Moschee umgewandelt"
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
            "pair:lin-it-colosseum-age+lin-sy-umayyad-age"
          ]
        },
        {
          "key": "lin-sa-taif-road",
          "variant": "road",
          "difficulty": "easy",
          "brief": "الطائف على طريق الرياض جدة. المسافتين 171 و786 كيلو. 171 / 957 = 18%",
          "subject": [
            "الطائف",
            "Taif"
          ],
          "prompt": "وين تجي الطائف على طريق الرياض جدة؟",
          "correctValue": 18,
          "slider": {
            "mode": "between-anchors",
            "min": 0,
            "max": 100,
            "step": 1,
            "leftAnchor": "جدة",
            "rightAnchor": "الرياض"
          },
          "answerLabel": "الطائف تبعد 790 كيلو عن الرياض",
          "readings": [
            {
              "source": "OpenStreetMap routing (OSRM), left end to the place",
              "url": "https://router.project-osrm.org/route/v1/driving/39.19,21.54;40.42,21.27;46.70,24.68?overview=false",
              "quote": "\"distance\":171281.4"
            },
            {
              "source": "OpenStreetMap routing (OSRM), the place to the right end",
              "url": "https://router.project-osrm.org/route/v1/driving/39.19,21.54;40.42,21.27;46.70,24.68?overview=false",
              "quote": "\"distance\":785733.7"
            },
            {
              "source": "OpenStreetMap routing (OSRM), whole road",
              "url": "https://router.project-osrm.org/route/v1/driving/39.19,21.54;40.42,21.27;46.70,24.68?overview=false",
              "quote": "\"distance\":957015.1"
            }
          ],
          "tags": [
            "ends:جدة|الرياض",
            "pair:lin-sa-taif-road+lin-sa-riyadh-road"
          ]
        },
        {
          "key": "lin-sa-riyadh-road",
          "variant": "road",
          "difficulty": "easy",
          "brief": "الرياض على طريق جدة الدمام. المسافتين 948 و410 كيلو. 948 / 1358 = 70%",
          "subject": [
            "الرياض",
            "Riyadh"
          ],
          "prompt": "وين تجي الرياض على طريق جدة الدمام؟",
          "correctValue": 70,
          "slider": {
            "mode": "between-anchors",
            "min": 0,
            "max": 100,
            "step": 1,
            "leftAnchor": "جدة",
            "rightAnchor": "الدمام"
          },
          "answerLabel": "من جدة للرياض أكثر من ضعف الرياض للدمام",
          "readings": [
            {
              "source": "OpenStreetMap routing (OSRM), left end to the place",
              "url": "https://router.project-osrm.org/route/v1/driving/39.19,21.54;46.70,24.68;50.10,26.42?overview=false",
              "quote": "\"distance\":948017.2"
            },
            {
              "source": "OpenStreetMap routing (OSRM), the place to the right end",
              "url": "https://router.project-osrm.org/route/v1/driving/39.19,21.54;46.70,24.68;50.10,26.42?overview=false",
              "quote": "\"distance\":409502.5"
            },
            {
              "source": "OpenStreetMap routing (OSRM), whole road",
              "url": "https://router.project-osrm.org/route/v1/driving/39.19,21.54;46.70,24.68;50.10,26.42?overview=false",
              "quote": "\"distance\":1357519.7"
            }
          ],
          "tags": [
            "ends:جدة|الدمام",
            "pair:lin-sa-taif-road+lin-sa-riyadh-road"
          ]
        },
        {
          "key": "lin-sa-riyadh-height",
          "variant": "height",
          "difficulty": "medium",
          "brief": "الرياض ارتفاعها 612 متر. (612 - 12) / (2270 - 12) = 27%",
          "subject": [
            "الرياض",
            "Riyadh"
          ],
          "prompt": "وين تجي الرياض بالارتفاع بين جدة وأبها؟",
          "correctValue": 27,
          "slider": {
            "mode": "between-anchors",
            "min": 0,
            "max": 100,
            "step": 1,
            "leftAnchor": "جدة",
            "rightAnchor": "أبها"
          },
          "answerLabel": "الرياض أعلى من البحر بـ612 متر",
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Riyadh",
              "quote": "612 m (2,008 ft)"
            },
            {
              "source": "Wikipedia (de)",
              "url": "https://de.wikipedia.org/wiki/Riad",
              "quote": "Höhe 612 m"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Jeddah",
              "quote": "Elevation12 m (39 ft)"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Abha",
              "quote": "It is situated 2,270 metres (7,450 feet) above sea level"
            }
          ],
          "tags": [
            "ends:جدة|أبها",
            "pair:lin-sa-riyadh-height+lin-np-kathmandu-height",
            "pair:lin-sa-riyadh-height+lin-mx-mexico-city-height"
          ]
        },
        {
          "key": "lin-sa-soudah-height",
          "variant": "height",
          "difficulty": "medium",
          "brief": "السودة ارتفاعها حول 3000 متر، والمصادر بين 2985 و3207. (3000 - 12) / (8849 - 12) = 34%",
          "subject": [
            "السودة",
            "Jabal Sawda"
          ],
          "prompt": "وين تجي السودة بالارتفاع بين جدة وإفرست؟",
          "correctValue": 34,
          "slider": {
            "mode": "between-anchors",
            "min": 0,
            "max": 100,
            "step": 1,
            "leftAnchor": "جدة",
            "rightAnchor": "إفرست"
          },
          "answerLabel": "السودة ارتفاعها حول 3000 متر، ثلث إفرست",
          "readings": [
            {
              "source": "CIA World Factbook archive: Saudi Arabia, Elevation",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/middle-east/sa.json",
              "quote": "As Sarawat range, 3,000 m"
            },
            {
              "source": "Wikipedia (de)",
              "url": "https://de.wikipedia.org/wiki/Dschabal_Sauda",
              "quote": "Höhe 2998,7 m"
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
            "pair:lin-jp-fuji-height+lin-sa-soudah-height",
            "pair:lin-mont-blanc-height+lin-sa-soudah-height"
          ]
        }
      ]
    },
    {
      "familyKey": "country-colour-recall",
      "name": "تذكّر اللون",
      "description": "صورة حقيقية لشي لونه مشهور في البلد. تنعرض بالألوان 3 ثواني ثم تصير أبيض وأسود، واللاعب يختار درجة اللون. المحرك يجيب الصورة ويقيس اللون منها. الجزء اللي ينقاس مكتوب في آخر سطر السؤال: انسخه مثل ما هو في `colourTargetPart`. وممنوع اسم اللون في السؤال وفي وصف الصورة. بس الأماكن والأشياء اللي يعرفها الكل، ولون القطعة المطلوبة واحد وواضح. كل سؤال من القائمة بالحرف (content-sources/world/arab-countries/colour.json)، وممنوع أي سؤال من برا القائمة.",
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
          "key": "col-ma-chefchaouen",
          "variant": "building",
          "difficulty": "easy",
          "brief": "بيوت شفشاون في المغرب مدهونة أزرق. الجزء اللي ينقاس لونه (colourTargetPart): the painted walls of the houses — جدران البيوت",
          "subject": [
            "شفشاون",
            "Chefchaouen"
          ],
          "prompt": "تذكّر لون بيوت شفشاون",
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Chefchaouen",
              "quote": "noted for its buildings in shades of blue"
            }
          ],
          "colourTargetPart": "the painted walls of the houses — جدران البيوت",
          "pictureShows": "a street where painted walls fill most of the picture, by day",
          "pictureHides": [
            "carpets or pots for sale filling the wall, people close up",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "col-tn-sidi-bou-said-doors",
          "variant": "building",
          "difficulty": "easy",
          "brief": "أبواب سيدي بوسعيد في تونس زرقا والجدران بيضا. الجزء اللي ينقاس لونه (colourTargetPart): the painted wooden door — الباب",
          "subject": [
            "سيدي بوسعيد",
            "Sidi Bou Said"
          ],
          "prompt": "تذكّر لون أبواب سيدي بوسعيد",
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Sidi_Bou_Said",
              "quote": "celebrated for its distinctive blue-and-white architecture"
            }
          ],
          "colourTargetPart": "the painted wooden door — الباب",
          "pictureShows": "one big studded door in a white wall, front view",
          "pictureHides": [
            "a yellow or green door, people in front of the door",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "col-ma-casablanca-taxi",
          "variant": "ride",
          "difficulty": "medium",
          "brief": "التاكسي الصغير في كازابلانكا في المغرب أحمر. الجزء اللي ينقاس لونه (colourTargetPart): the painted body of the small taxi — هيكل التاكسي",
          "subject": [
            "كازابلانكا",
            "Casablanca"
          ],
          "prompt": "تذكّر لون تاكسي كازابلانكا",
          "readings": [
            {
              "source": "Wikivoyage",
              "url": "https://en.wikivoyage.org/wiki/Casablanca",
              "quote": "All taxis red in colour"
            }
          ],
          "colourTargetPart": "the painted body of the small taxi — هيكل التاكسي",
          "pictureShows": "one small city taxi, whole, in daylight",
          "pictureHides": [
            "the large white shared taxis, taxis of other Moroccan cities, readable plates or faces",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "col-ma-fez-hat",
          "variant": "dress",
          "difficulty": "easy",
          "brief": "الطربوش المغربي أحمر وله شرابة سودا. الجزء اللي ينقاس لونه (colourTargetPart): the felt of the hat, not the tassel — قماش الطربوش",
          "subject": [
            "الطربوش",
            "Fez"
          ],
          "prompt": "تذكّر لون الطربوش المغربي",
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Fez_(hat)",
              "quote": "usually red, typically with a black tassel attached to the top"
            }
          ],
          "colourTargetPart": "the felt of the hat, not the tassel — قماش الطربوش",
          "pictureShows": "one or more hats close up, with the black tassel",
          "pictureHides": [
            "a face as the subject, hats of other colours",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "col-jo-wadi-rum-sand",
          "variant": "nature",
          "difficulty": "easy",
          "brief": "رمل وادي رم في الأردن برتقالي مايل للأحمر. الجزء اللي ينقاس لونه (colourTargetPart): the sand on the ground — الرمل",
          "subject": [
            "وادي رم",
            "Wadi Rum"
          ],
          "prompt": "تذكّر لون رمل وادي رم",
          "readings": [
            {
              "source": "Wikivoyage",
              "url": "https://en.wikivoyage.org/wiki/Wadi_Rum",
              "quote": "The distinctive reddish-orange sands"
            }
          ],
          "colourTargetPart": "the sand on the ground — الرمل",
          "pictureShows": "sand filling at least half of the picture, by day",
          "pictureHides": [
            "sunset light, a filtered photo, cars or tents close up",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "col-om-bimmah-water",
          "variant": "nature",
          "difficulty": "medium",
          "brief": "موية هوية نجم في عُمان فيروزية. الجزء اللي ينقاس لونه (colourTargetPart): the water in the sinkhole — الموية",
          "subject": [
            "هوية نجم",
            "Bimmah Sinkhole"
          ],
          "prompt": "تذكّر لون الموية في هوية نجم",
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Bimmah_Sinkhole",
              "quote": "A lake of turquoise waters"
            }
          ],
          "colourTargetPart": "the water in the sinkhole — الموية",
          "pictureShows": "the round rock hole with the water filling much of the picture",
          "pictureHides": [
            "swimmers close up, the open sea, a drained or shaded pool",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "col-sa-riyadh-taxi",
          "variant": "ride",
          "difficulty": "easy",
          "brief": "تاكسي الرياض الجديد لونه أخضر. الجزء اللي ينقاس لونه (colourTargetPart): the painted body of the taxi — هيكل التاكسي",
          "subject": [
            "تاكسي الرياض",
            "Riyadh taxi"
          ],
          "prompt": "تذكّر لون تاكسي الرياض",
          "readings": [
            {
              "source": "الوطن",
              "url": "https://www.alwatan.com.sa/article/1034569",
              "quote": "بهوية واحدة تتخذ من درجة محددة من اللون الأخضر بصمة تميزها"
            },
            {
              "source": "Wikimedia Commons",
              "url": "https://commons.wikimedia.org/wiki/File:Green_Taxi_Riyadh_2024.jpg",
              "quote": "Green Taxi in Riyadh, 2024"
            }
          ],
          "colourTargetPart": "the painted body of the taxi — هيكل التاكسي",
          "pictureShows": "one city taxi of the new green kind, whole, in daylight",
          "pictureHides": [
            "the old white taxis, readable plates or faces",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "col-sa-ceremony-carpet",
          "variant": "thing",
          "difficulty": "medium",
          "brief": "سجاد المراسم السعودي صار بلون الخزامى. الجزء اللي ينقاس لونه (colourTargetPart): the long ceremonial carpet, not its border — السجاد",
          "subject": [
            "سجاد المراسم",
            "ceremonial carpet"
          ],
          "prompt": "تذكّر لون سجاد المراسم السعودي",
          "readings": [
            {
              "source": "الشرق الأوسط، 6 مايو 2021",
              "url": "https://aawsat.com/node/2959116",
              "quote": "اعتمدت السعودية اللون البنفسجي لسجاد استقبال ضيوف الدولة الرسميين"
            },
            {
              "source": "عين الرياض، 6 مايو 2021",
              "url": "https://www.eyeofriyadh.com/ar/news/details/saudi-arabia-introduces-ceremonial-carpets-that-symbolize-its-heritage-and-identity",
              "quote": "اختارت المملكة العربية السعودية اللون البنفسجي لوناً معتمداً لسجاد مراسم استقبال ضيوف الدولة الرسميين"
            }
          ],
          "colourTargetPart": "the long ceremonial carpet, not its border — السجاد",
          "pictureShows": "the long carpet on the ground filling much of the picture",
          "pictureHides": [
            "a face as the subject, readable signs, the old red carpet",
            "the flag of Saudi Arabia"
          ]
        }
      ]
    },
    {
      "familyKey": "word-meaning",
      "name": "عندهم وش معناها؟",
      "description": "كلمة نعرفها، ومعناها عندهم غير. الخيارات الغلط منها معناها عندنا، ولكل واحد سبب يغري. كل سؤال من القائمة بالحرف (content-sources/world/arab-countries/meanings.json)، وممنوع أي سؤال من برا القائمة.",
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
          "key": "arab-word",
          "name": "كلمة عربية",
          "brief": "كلمة عربية معناها في الدولة غير معناها عندنا.",
          "capacity": 24
        }
      ],
      "capacity": 24,
      "bank": [
        {
          "key": "mean-ma-afia",
          "variant": "arab-word",
          "difficulty": "easy",
          "brief": "«العافية» في المغرب معناها «النار».",
          "subject": [
            "العافية",
            "ʿafya"
          ],
          "prompt": "في المغرب، وش معنى «العافية»؟",
          "options": [
            "النار",
            "الصحة",
            "الراحة",
            "القوة"
          ],
          "reasons": [
            "هذا معناها عندنا",
            "قريبة من معناها عندنا",
            "تجي مع الصحة"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D8%B9%D8%A7%D9%81%D9%8A%D8%A9",
              "quote": "عافية • (ʕāfya) f (plural عوافي (ʕwāfi)) fire Synonym: نار"
            },
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D8%B9%D8%A7%D9%81%D9%8A%D8%A9",
              "quote": "Moroccan Arabic"
            }
          ]
        },
        {
          "key": "mean-ma-zanqa",
          "variant": "arab-word",
          "difficulty": "medium",
          "brief": "«الزنقة» في المغرب معناها «الشارع».",
          "subject": [
            "الزنقة",
            "zanqa"
          ],
          "prompt": "في المغرب، وش معنى «الزنقة»؟",
          "options": [
            "الشارع",
            "الورطة",
            "الزحمة",
            "الغرفة"
          ],
          "reasons": [
            "الزنقة عندنا ورطة",
            "تشبه الضيق",
            "مكان ضيق"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D8%B2%D9%86%D9%82%D8%A9",
              "quote": "زَنقة or زُنقة • (zanqa or zunqa) f (plural زناقي (znāqi) or زَنقات (zanqāt) or زُنقات (zunqāt)) street, alley"
            },
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D8%B2%D9%86%D9%82%D8%A9",
              "quote": "Moroccan Arabic"
            }
          ]
        },
        {
          "key": "mean-ma-magana",
          "variant": "arab-word",
          "difficulty": "medium",
          "brief": "«المكانة» في المغرب معناها «الساعة».",
          "subject": [
            "المكانة",
            "magana"
          ],
          "prompt": "في المغرب، وش معنى «المكانة»؟",
          "options": [
            "الساعة",
            "المنصب",
            "المنزل",
            "السيارة"
          ],
          "reasons": [
            "المكانة عندنا قدر ومنصب",
            "فيها كلمة «مكان»",
            "تشبه «مكينة»"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D9%85%D9%83%D8%A7%D9%86%D8%A9",
              "quote": "مكانة • (magāna) f (plural ماكن (māgin) or مواكن (mwāgin)) clock, watch"
            },
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D9%85%D9%83%D8%A7%D9%86%D8%A9",
              "quote": "Moroccan Arabic"
            }
          ]
        },
        {
          "key": "mean-ma-limun",
          "variant": "arab-word",
          "difficulty": "medium",
          "brief": "«الليمون» في المغرب معناها «البرتقال».",
          "subject": [
            "الليمون",
            "limun"
          ],
          "prompt": "في المغرب، وش معنى «الليمون»؟",
          "options": [
            "البرتقال",
            "النعناع",
            "التفاح",
            "المانجو"
          ],
          "reasons": [
            "ينحط مع الليمون والشاهي",
            "فاكهة بعد",
            "فاكهة صفراء"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D9%84%D9%8A%D9%85%D9%88%D9%86",
              "quote": "(collective, singulative لَيْمونة f (laymūna) or لِيمونة f (līmūna), paucal لَيْمونات (laymūnāt) or لِيمونات (līmūnāt)) oranges"
            },
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D9%84%D9%8A%D9%85%D9%88%D9%86",
              "quote": "Moroccan Arabic"
            }
          ]
        },
        {
          "key": "mean-ma-hut",
          "variant": "arab-word",
          "difficulty": "easy",
          "brief": "«الحوت» في المغرب معناها «السمك».",
          "subject": [
            "الحوت",
            "hut"
          ],
          "prompt": "في المغرب، وش معنى «الحوت»؟",
          "options": [
            "السمك",
            "الجمبري",
            "السلحفاة",
            "الدلفين"
          ],
          "reasons": [
            "أكل بحري بعد",
            "تعيش في البحر",
            "ناس تحسبه قريب الحوت"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D8%AD%D9%88%D8%AA",
              "quote": "حوت • (ḥūt) m (collective, singulative حوتة f (ḥūta), paucal حوتات (ḥūtāt)) fish"
            },
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D8%AD%D9%88%D8%AA",
              "quote": "Moroccan Arabic"
            }
          ]
        },
        {
          "key": "mean-ma-mashi",
          "variant": "arab-word",
          "difficulty": "hard",
          "brief": "«ماشي» في المغرب معناها «مو».",
          "subject": [
            "ماشي",
            "mashi"
          ],
          "prompt": "في المغرب، وش معنى «ماشي»؟",
          "options": [
            "مو",
            "تمام",
            "بسرعة",
            "بعدين"
          ],
          "reasons": [
            "ماشي عندنا موافقة",
            "من المشي",
            "رد ينقال كثير"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D9%85%D8%A7%D8%B4%D9%8A",
              "quote": "ماشي • (māši) not هو ماشي مغربي."
            },
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D9%85%D8%A7%D8%B4%D9%8A",
              "quote": "Moroccan Arabic"
            }
          ]
        },
        {
          "key": "mean-tn-bahi",
          "variant": "arab-word",
          "difficulty": "medium",
          "brief": "«باهي» في تونس معناها «زين».",
          "subject": [
            "باهي",
            "bahi"
          ],
          "prompt": "في تونس، وش معنى «باهي»؟",
          "options": [
            "زين",
            "غالي",
            "مغرور",
            "بعيد"
          ],
          "reasons": [
            "الباهي عندنا فخم",
            "من التباهي",
            "كلمة وصف بعد"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D8%A8%D8%A7%D9%87%D9%8A",
              "quote": "باهي (bēhi) m good"
            },
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D8%A8%D8%A7%D9%87%D9%8A",
              "quote": "Tunisian Arabic"
            }
          ]
        },
        {
          "key": "mean-tn-kar",
          "variant": "arab-word",
          "difficulty": "medium",
          "brief": "«الكار» في تونس معناها «الباص».",
          "subject": [
            "الكار",
            "kar"
          ],
          "prompt": "في تونس، وش معنى «الكار»؟",
          "options": [
            "الباص",
            "القطار",
            "المطار",
            "الكرت"
          ],
          "reasons": [
            "شي تركبه بعد",
            "نفس نغمة الكلمة",
            "يشبه «كارت»"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D9%83%D8%A7%D8%B1",
              "quote": "كار (kār) f (plural كِيرَان (kīrān)) bus"
            },
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D9%83%D8%A7%D8%B1",
              "quote": "Tunisian Arabic"
            }
          ]
        },
        {
          "key": "mean-tn-yasser",
          "variant": "arab-word",
          "difficulty": "hard",
          "brief": "«ياسر» في تونس معناها «كثير».",
          "subject": [
            "ياسر",
            "yesser"
          ],
          "prompt": "في تونس، وش معنى «ياسر»؟",
          "options": [
            "كثير",
            "سهل",
            "رخيص",
            "قريب"
          ],
          "reasons": [
            "من اليسر",
            "اليسير رخيص",
            "كلمة وصف بعد"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D9%8A%D8%A7%D8%B3%D8%B1",
              "quote": "ياسر (yēser) too much Synonym: بَرشَا"
            },
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D9%8A%D8%A7%D8%B3%D8%B1",
              "quote": "Tunisian Arabic"
            }
          ]
        },
        {
          "key": "mean-ly-marbua",
          "variant": "arab-word",
          "difficulty": "hard",
          "brief": "«المربوعة» في ليبيا معناها «المجلس».",
          "subject": [
            "المربوعة",
            "marbuʿa"
          ],
          "prompt": "في ليبيا، وش معنى «المربوعة»؟",
          "options": [
            "المجلس",
            "السجادة",
            "السفرة",
            "الوصلة"
          ],
          "reasons": [
            "شكلها مربع",
            "تجمع الناس بعد",
            "على وزن المربوطة"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D9%85%D8%B1%D8%A8%D9%88%D8%B9%D8%A9",
              "quote": "a room in a house for receiving male guests"
            },
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D9%85%D8%B1%D8%A8%D9%88%D8%B9%D8%A9",
              "quote": "Libyan Arabic"
            }
          ]
        },
        {
          "key": "mean-eg-eish",
          "variant": "arab-word",
          "difficulty": "easy",
          "brief": "«العيش» في مصر معناها «الخبز».",
          "subject": [
            "العيش",
            "eish"
          ],
          "prompt": "في مصر، وش معنى «العيش»؟",
          "options": [
            "الخبز",
            "الرز",
            "العدس",
            "المعكرونة"
          ],
          "reasons": [
            "العيش في الخليج رز",
            "أكلة مصرية مشهورة",
            "تنحط في الكشري"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D8%B9%D9%8A%D8%B4",
              "quote": "عيش • (ʕēš) m bread الفرّان بيخبز العيش في الفرن"
            },
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D8%B9%D9%8A%D8%B4",
              "quote": "Egyptian Arabic"
            },
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D8%B9%D9%8A%D8%B4",
              "quote": "plural عْيوش (ʕyūš)) rice"
            }
          ]
        },
        {
          "key": "mean-eg-laban",
          "variant": "arab-word",
          "difficulty": "easy",
          "brief": "«اللبن» في مصر معناها «الحليب».",
          "subject": [
            "اللبن",
            "laban"
          ],
          "prompt": "في مصر، وش معنى «اللبن»؟",
          "options": [
            "الحليب",
            "الزبادي",
            "الجبن",
            "القشطة"
          ],
          "reasons": [
            "قريب من لبننا",
            "من الألبان بعد",
            "من الألبان بعد"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D9%84%D8%A8%D9%86",
              "quote": "لبن • (laban) m (plural ألبان (ʔalbān)) milk Synonym: حليب"
            },
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D9%84%D8%A8%D9%86",
              "quote": "Egyptian Arabic"
            }
          ]
        },
        {
          "key": "mean-eg-arabeya",
          "variant": "arab-word",
          "difficulty": "easy",
          "brief": "«عربية» في مصر معناها «سيارة».",
          "subject": [
            "عربية",
            "ʿarabiyya"
          ],
          "prompt": "في مصر، وش معنى «عربية»؟",
          "options": [
            "سيارة",
            "دراجة",
            "طيارة",
            "سفينة"
          ],
          "reasons": [
            "تمشي في الشارع بعد",
            "شي تركبه بعد",
            "شي تركبه بعد"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D8%B9%D8%B1%D8%A8%D9%8A%D8%A9",
              "quote": "araba, coach automobile, car"
            },
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D8%B9%D8%B1%D8%A8%D9%8A%D8%A9",
              "quote": "Egyptian Arabic"
            }
          ]
        },
        {
          "key": "mean-eg-agala",
          "variant": "arab-word",
          "difficulty": "medium",
          "brief": "«العجلة» في مصر معناها «الدراجة».",
          "subject": [
            "العجلة",
            "ʿagala"
          ],
          "prompt": "في مصر، وش معنى «العجلة»؟",
          "options": [
            "الدراجة",
            "السرعة",
            "الشنطة",
            "الثلاجة"
          ],
          "reasons": [
            "العجلة عندنا استعجال",
            "تنجر على كفرات",
            "على نفس الوزن"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D8%B9%D8%AC%D9%84%D8%A9",
              "quote": "عجلة • (ʕagala) m (plural عجلات (ʕagalāt)) bicycle"
            },
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D8%B9%D8%AC%D9%84%D8%A9",
              "quote": "Egyptian Arabic"
            }
          ]
        },
        {
          "key": "mean-sd-habboba",
          "variant": "arab-word",
          "difficulty": "medium",
          "brief": "«الحبوبة» في السودان معناها «الجدة».",
          "subject": [
            "الحبوبة",
            "habboba"
          ],
          "prompt": "في السودان، وش معنى «الحبوبة»؟",
          "options": [
            "الجدة",
            "العروس",
            "البنت",
            "الجارة"
          ],
          "reasons": [
            "محبوبة الكل يوم عرسها",
            "ندلّعها بهالكلمة",
            "تكون حبوبة بعد"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D8%AD%D8%A8%D9%88%D8%A8%D8%A9",
              "quote": "حبوبة • (ḥabbōba) f grandmother"
            },
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D8%AD%D8%A8%D9%88%D8%A8%D8%A9",
              "quote": "Sudanese Arabic"
            }
          ]
        },
        {
          "key": "mean-iq-hwaya",
          "variant": "arab-word",
          "difficulty": "medium",
          "brief": "«هواية» في العراق معناها «كثير».",
          "subject": [
            "هواية",
            "hwaya"
          ],
          "prompt": "في العراق، وش معنى «هواية»؟",
          "options": [
            "كثير",
            "تسلية",
            "فاضي",
            "بارد"
          ],
          "reasons": [
            "الهواية عندنا تسلية",
            "الهواية لوقت الفراغ",
            "من الهوا"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D9%87%D9%88%D8%A7%D9%8A%D8%A9",
              "quote": "هواية (hwāya, huwāya) much; many; a lot"
            },
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D9%87%D9%88%D8%A7%D9%8A%D8%A9",
              "quote": "Iraqi Arabic"
            }
          ]
        },
        {
          "key": "mean-iq-shakar",
          "variant": "arab-word",
          "difficulty": "medium",
          "brief": "«الشكر» في العراق معناها «السكر».",
          "subject": [
            "الشكر",
            "shakar"
          ],
          "prompt": "في العراق، وش معنى «الشكر»؟",
          "options": [
            "السكر",
            "الملح",
            "العسل",
            "الفلفل"
          ],
          "reasons": [
            "بياضه مثل السكر",
            "حلو بعد",
            "ينباع عند العطار"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D8%B4%D9%83%D8%B1",
              "quote": "شَكَر (šakar) m sugar"
            },
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D8%B4%D9%83%D8%B1",
              "quote": "Iraqi Arabic"
            }
          ]
        },
        {
          "key": "mean-iq-toba",
          "variant": "arab-word",
          "difficulty": "medium",
          "brief": "«الطوبة» في العراق معناها «الكورة».",
          "subject": [
            "الطوبة",
            "toba"
          ],
          "prompt": "في العراق، وش معنى «الطوبة»؟",
          "options": [
            "الكورة",
            "الحجرة",
            "الشنطة",
            "الجزمة"
          ],
          "reasons": [
            "الطوبة عندنا من الطوب",
            "تنشال باليد",
            "شي للرجول بعد"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D8%B7%D9%88%D8%A8%D8%A9",
              "quote": "طوبة (ṭōba or ṭūba) f (plural طوبات (ṭōbāt) or طوبات (ṭūbāt) or طوب (ṭuwab)) ball"
            },
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D8%B7%D9%88%D8%A8%D8%A9",
              "quote": "Iraqi Arabic"
            }
          ]
        },
        {
          "key": "mean-iq-timman",
          "variant": "arab-word",
          "difficulty": "medium",
          "brief": "«التمن» في العراق معناها «الرز».",
          "subject": [
            "التمن",
            "timman"
          ],
          "prompt": "في العراق، وش معنى «التمن»؟",
          "options": [
            "الرز",
            "السعر",
            "التمر",
            "اللحم"
          ],
          "reasons": [
            "يشبه «الثمن»",
            "يشبه الكلمة ومشهور هناك",
            "يجي مع الرز"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D8%AA%D9%85%D9%86",
              "quote": "تمن (timman) m rice"
            },
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D8%AA%D9%85%D9%86",
              "quote": "Iraqi Arabic"
            }
          ]
        },
        {
          "key": "mean-lb-barrad",
          "variant": "arab-word",
          "difficulty": "medium",
          "brief": "«البراد» في لبنان معناها «الثلاجة».",
          "subject": [
            "البراد",
            "barrad"
          ],
          "prompt": "في لبنان، وش معنى «البراد»؟",
          "options": [
            "الثلاجة",
            "الإبريق",
            "المكيف",
            "الفرن"
          ],
          "reasons": [
            "البراد عندنا للشاهي",
            "يبرّد بعد",
            "جهاز في المطبخ بعد"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D8%A8%D8%B1%D8%A7%D8%AF",
              "quote": "براد • (barrād) m (plural برادات (barrādāt)) refrigerator, fridge"
            },
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D8%A8%D8%B1%D8%A7%D8%AF",
              "quote": "North Levantine Arabic"
            }
          ]
        },
        {
          "key": "mean-lb-khityar",
          "variant": "arab-word",
          "difficulty": "medium",
          "brief": "«الختيار» في لبنان معناها «الشايب».",
          "subject": [
            "الختيار",
            "khityar"
          ],
          "prompt": "في لبنان، وش معنى «الختيار»؟",
          "options": [
            "الشايب",
            "القرار",
            "المدير",
            "العريس"
          ],
          "reasons": [
            "يشبه «الاختيار»",
            "ينختار للمنصب",
            "وقع عليه الاختيار"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D8%AE%D8%AA%D9%8A%D8%A7%D8%B1",
              "quote": "ختيار • (ḵityār) m (plural ختياريّة (ḵityāriyye) or ختايرة (ḵatāyra), feminine خِتْيَارَة (ḵityāra)) old man"
            },
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D8%AE%D8%AA%D9%8A%D8%A7%D8%B1",
              "quote": "North Levantine Arabic"
            }
          ]
        },
        {
          "key": "mean-jo-zaki",
          "variant": "arab-word",
          "difficulty": "easy",
          "brief": "«زاكي» في الأردن معناها «لذيذ».",
          "subject": [
            "زاكي",
            "zaki"
          ],
          "prompt": "في الأردن، وش معنى «زاكي»؟",
          "options": [
            "لذيذ",
            "ذكي",
            "نظيف",
            "غالي"
          ],
          "reasons": [
            "تنسمع مثلها",
            "الزكي طاهر ونظيف",
            "وصف ينقال كثير"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D8%B2%D8%A7%D9%83%D9%8A",
              "quote": "زاكي • (zāki) (feminine زاكية (zākye), elative أزكى (ʔazka)) tasty, delicious"
            },
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D8%B2%D8%A7%D9%83%D9%8A",
              "quote": "South Levantine Arabic"
            }
          ]
        },
        {
          "key": "mean-jo-shob",
          "variant": "arab-word",
          "difficulty": "easy",
          "brief": "«الشوب» في الأردن معناها «الحر».",
          "subject": [
            "الشوب",
            "shob"
          ],
          "prompt": "في الأردن، وش معنى «الشوب»؟",
          "options": [
            "الحر",
            "العطش",
            "السوق",
            "المشروب"
          ],
          "reasons": [
            "يجي مع الحر",
            "مثل «شوب» الإنجليزية",
            "من الشرب"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D8%B4%D9%88%D8%A8",
              "quote": "شوب • (šōb) m heat (of the weather) الدنيا شوب"
            },
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D8%B4%D9%88%D8%A8",
              "quote": "South Levantine Arabic"
            }
          ]
        },
        {
          "key": "mean-jo-khalawi",
          "variant": "arab-word",
          "difficulty": "medium",
          "brief": "«الخلوي» في الأردن معناها «الجوال».",
          "subject": [
            "الخلوي",
            "khalawi"
          ],
          "prompt": "في الأردن، وش معنى «الخلوي»؟",
          "options": [
            "الجوال",
            "المخيم",
            "البستان",
            "الفندق"
          ],
          "reasons": [
            "من الخلا",
            "من الخلا بعد",
            "مكان للخلوة"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D8%AE%D9%84%D9%88%D9%8A",
              "quote": "خلوي • (ḵalawi) m cellphone, mobile phone"
            },
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D8%AE%D9%84%D9%88%D9%8A",
              "quote": "South Levantine Arabic"
            }
          ]
        }
      ]
    },
    {
      "familyKey": "ride",
      "name": "يتنقلون بإيش؟",
      "description": "وسيلة نقل مشهورة في بلد: وين هي، أو وش اسمها عندهم. كل سؤال من القائمة بالحرف (content-sources/world/arab-countries/rides.json)، وممنوع أي سؤال من برا القائمة.",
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
          "capacity": 1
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
          "capacity": 2
        }
      ],
      "capacity": 5,
      "bank": [
        {
          "key": "ride-abra",
          "variant": "which-city",
          "difficulty": "easy",
          "brief": "العبرة قارب خشب ينقل الناس في خور دبي.",
          "subject": [
            "العبرة",
            "Abra"
          ],
          "prompt": "قارب «العبرة» مشهور في أي مدينة؟",
          "options": [
            "دبي",
            "جدة",
            "الدوحة",
            "المنامة"
          ],
          "reasons": [
            "على البحر بعد",
            "على البحر بعد",
            "على البحر بعد"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Abra_(boat)",
              "quote": "Abras are used to ferry people across the Dubai Creek in Dubai"
            }
          ]
        },
        {
          "key": "ride-al-boraq",
          "variant": "which-country",
          "difficulty": "medium",
          "brief": "البراق قطار سريع في المغرب بين طنجة والدار البيضاء.",
          "subject": [
            "البراق",
            "Al Boraq"
          ],
          "prompt": "قطار «البراق» السريع في أي دولة؟",
          "options": [
            "المغرب",
            "السعودية",
            "مصر",
            "الإمارات"
          ],
          "reasons": [
            "عندها قطار الحرمين السريع",
            "القطارات فيها مشهورة",
            "عندها قطارات جديدة"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Al-Boraq",
              "quote": "Native name البُراق Owner Morocco Locale Morocco"
            }
          ]
        },
        {
          "key": "ride-louage",
          "variant": "ride-name",
          "difficulty": "hard",
          "brief": "التاكسي المشترك في تونس اسمه لواج.",
          "subject": [
            "لواج",
            "Louage"
          ],
          "prompt": "وش يسمّون التاكسي المشترك في تونس؟",
          "options": [
            "لواج",
            "سرفيس",
            "ركشة",
            "عبرة"
          ],
          "reasons": [
            "اسمه في الشام",
            "اسم التوك توك في السودان",
            "قارب في دبي"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Louage",
              "quote": "Share taxis in Tunisia are called louages"
            }
          ]
        },
        {
          "key": "ride-petit-taxi",
          "variant": "which-country",
          "difficulty": "medium",
          "brief": "البيتي تاكسي هو تاكسي المدينة الصغير في المغرب.",
          "subject": [
            "البيتي تاكسي",
            "Petit taxi"
          ],
          "prompt": "«البيتي تاكسي» مشهور في أي دولة؟",
          "options": [
            "المغرب",
            "لبنان",
            "مصر",
            "موريتانيا"
          ],
          "reasons": [
            "يستخدمون كلمات فرنسية",
            "التاكسي فيها مشهور",
            "يستخدمون كلمات فرنسية"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Taxis_of_Morocco",
              "quote": "Two main types of taxis can be found in Morocco: petits taxis and grands taxis"
            }
          ]
        },
        {
          "key": "ride-raksha",
          "variant": "ride-name",
          "difficulty": "medium",
          "brief": "التوك توك في السودان اسمه ركشة.",
          "subject": [
            "ركشة",
            "Raksha"
          ],
          "prompt": "وش يسمّون التوك توك في السودان؟",
          "options": [
            "ركشة",
            "لواج",
            "حنطور",
            "دباب"
          ],
          "reasons": [
            "اسم التاكسي المشترك في تونس",
            "عربة حصان في مصر",
            "اسمه يطلع على الدراجة النارية"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Auto_rickshaw",
              "quote": "Rickshaws, known as \"Raksha\" in Sudan, are the most common means of transportation"
            }
          ]
        }
      ]
    },
    {
      "familyKey": "what-year",
      "name": "متى صارت؟",
      "description": "سنة افتتاح معلم أو حدث مشهور في البلد يتذكره الناس، بدون حروب ولا سياسة. كل سؤال من القائمة بالحرف (content-sources/world/arab-countries/years.json)، وممنوع أي سؤال من برا القائمة.",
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
          "capacity": 7
        },
        {
          "key": "happened",
          "name": "متى صار؟",
          "brief": "سنة حدث مشهور.",
          "capacity": 4
        }
      ],
      "capacity": 11,
      "bank": [
        {
          "key": "year-burj-khalifa",
          "variant": "opened",
          "difficulty": "easy",
          "brief": "برج خليفة افتتح في يناير 2010.",
          "subject": [
            "برج خليفة",
            "Burj Khalifa"
          ],
          "prompt": "أي سنة افتتحوا برج خليفة؟",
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
              "url": "https://en.wikipedia.org/wiki/Burj_Khalifa",
              "quote": "The building officially opened on 4 January 2010"
            }
          ]
        },
        {
          "key": "year-dubai-metro",
          "variant": "opened",
          "difficulty": "medium",
          "brief": "مترو دبي اشتغل يوم 9 سبتمبر 2009.",
          "subject": [
            "مترو دبي",
            "Dubai Metro"
          ],
          "prompt": "أي سنة افتتحوا مترو دبي؟",
          "correctValue": 2009,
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
              "url": "https://en.wikipedia.org/wiki/Dubai_Metro",
              "quote": "Began operation 9 September 2009"
            }
          ]
        },
        {
          "key": "year-burj-al-arab",
          "variant": "opened",
          "difficulty": "medium",
          "brief": "برج العرب افتتح في ديسمبر 1999.",
          "subject": [
            "برج العرب",
            "Burj Al Arab"
          ],
          "prompt": "أي سنة افتتحوا برج العرب في دبي؟",
          "correctValue": 1999,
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
              "url": "https://en.wikipedia.org/wiki/Burj_Al_Arab",
              "quote": "The building opened on 1 December 1999"
            }
          ]
        },
        {
          "key": "year-king-fahd-causeway",
          "variant": "opened",
          "difficulty": "medium",
          "brief": "جسر الملك فهد افتتح في نوفمبر 1986.",
          "subject": [
            "جسر الملك فهد",
            "King Fahd Causeway"
          ],
          "prompt": "أي سنة افتتحوا جسر الملك فهد؟",
          "correctValue": 1986,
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
              "url": "https://en.wikipedia.org/wiki/King_Fahd_Causeway",
              "quote": "On 26 November 1986, the causeway was officially inaugurated"
            }
          ]
        },
        {
          "key": "year-riyadh-metro",
          "variant": "opened",
          "difficulty": "easy",
          "brief": "مترو الرياض بدأ في ديسمبر 2024.",
          "subject": [
            "مترو الرياض",
            "Riyadh Metro"
          ],
          "prompt": "أي سنة افتتحوا مترو الرياض؟",
          "correctValue": 2024,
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
              "url": "https://en.wikipedia.org/wiki/Riyadh_Metro",
              "quote": "featuring Lines 1, 4, and 6 – took place on 1 December 2024"
            }
          ]
        },
        {
          "key": "year-haramain-train",
          "variant": "opened",
          "difficulty": "medium",
          "brief": "قطار الحرمين افتتح سنة 2018.",
          "subject": [
            "قطار الحرمين",
            "Haramain High Speed Railway"
          ],
          "prompt": "أي سنة افتتحوا قطار الحرمين؟",
          "correctValue": 2018,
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
              "url": "https://en.wikipedia.org/wiki/Haramain_High_Speed_Railway",
              "quote": "officially inaugurated on 25 September 2018, opening to the public on 11 October 2018"
            }
          ]
        },
        {
          "key": "year-louvre-abu-dhabi",
          "variant": "opened",
          "difficulty": "medium",
          "brief": "اللوفر أبوظبي افتتح في نوفمبر 2017.",
          "subject": [
            "اللوفر أبوظبي",
            "Louvre Abu Dhabi"
          ],
          "prompt": "أي سنة افتتحوا متحف اللوفر أبوظبي؟",
          "correctValue": 2017,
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
              "url": "https://en.wikipedia.org/wiki/Louvre_Abu_Dhabi",
              "quote": "The museum was eventually inaugurated on 8 November 2017"
            }
          ]
        },
        {
          "key": "year-riyadh-season",
          "variant": "happened",
          "difficulty": "easy",
          "brief": "أول نسخة من موسم الرياض كانت في أكتوبر 2019.",
          "subject": [
            "موسم الرياض",
            "Riyadh Season"
          ],
          "prompt": "أي سنة كان أول موسم رياض؟",
          "correctValue": 2019,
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
              "url": "https://en.wikipedia.org/wiki/Riyadh_Season",
              "quote": "Country Saudi Arabia Founded October 11, 2019"
            }
          ]
        },
        {
          "key": "year-iraq-asian-cup",
          "variant": "happened",
          "difficulty": "medium",
          "brief": "العراق فاز بكأس آسيا سنة 2007.",
          "subject": [
            "العراق",
            "كأس آسيا 2007"
          ],
          "prompt": "أي سنة فاز العراق بكأس آسيا؟",
          "correctValue": 2007,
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
              "url": "https://en.wikipedia.org/wiki/2007_AFC_Asian_Cup",
              "quote": "Iraq won the continental title for the first time after defeating three-time champion Saudi Arabia"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/2007_AFC_Asian_Cup",
              "quote": "alkeeper Noor Sabri Fair play award Japan ← 2004 2011 → The 2007 AFC Asian Cup was the 14th edition of the men's AFC Asian Cup"
            }
          ]
        },
        {
          "key": "year-saudi-first-world-cup",
          "variant": "happened",
          "difficulty": "easy",
          "brief": "أول كأس عالم لعبته السعودية كان سنة 1994.",
          "subject": [
            "السعودية",
            "المنتخب السعودي"
          ],
          "prompt": "أي سنة لعبت السعودية أول كأس عالم؟",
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
              "url": "https://en.wikipedia.org/wiki/Saudi_Arabia_national_football_team",
              "quote": "World Cup Appearances 7 (first in 1994)"
            }
          ]
        },
        {
          "key": "year-saudi-oil",
          "variant": "happened",
          "difficulty": "medium",
          "brief": "النفط اكتشف في بئر الدمام رقم 7 سنة 1938.",
          "subject": [
            "بئر الدمام رقم 7",
            "Dammam No. 7"
          ],
          "prompt": "أي سنة اكتشفوا النفط في السعودية؟",
          "correctValue": 1938,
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
              "url": "https://en.wikipedia.org/wiki/Dammam_No._7",
              "quote": "commercial quantities of oil were first discovered in the country on March 3, 1938"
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
          "capacity": 5
        }
      ],
      "capacity": 21,
      "bank": [
        {
          "key": "cur-ae",
          "variant": "currency-of-country",
          "difficulty": "easy",
          "brief": "عملة الإمارات: درهم إماراتي.",
          "subject": [
            "الإمارات"
          ],
          "cardText": "الإمارات",
          "accepted": [
            "درهم",
            "درهم إماراتي",
            "dirham",
            "AED"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "UNITED ARAB EMIRATES (THE) · UAE Dirham · AED"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "درهم إماراتي"
            }
          ],
          "tags": [
            "currency:درهم",
            "country:ae"
          ]
        },
        {
          "key": "cur-kw",
          "variant": "currency-of-country",
          "difficulty": "easy",
          "brief": "عملة الكويت: دينار كويتي.",
          "subject": [
            "الكويت"
          ],
          "cardText": "الكويت",
          "accepted": [
            "دينار",
            "دينار كويتي",
            "dinar",
            "KWD"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "KUWAIT · Kuwaiti Dinar · KWD"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "دينار كويتي"
            }
          ],
          "tags": [
            "currency:دينار",
            "country:kw"
          ]
        },
        {
          "key": "cur-qa",
          "variant": "currency-of-country",
          "difficulty": "easy",
          "brief": "عملة قطر: ريال قطري.",
          "subject": [
            "قطر"
          ],
          "cardText": "قطر",
          "accepted": [
            "ريال",
            "ريال قطري",
            "riyal",
            "rial",
            "QAR"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "QATAR · Qatari Rial · QAR"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "ريال قطري"
            }
          ],
          "tags": [
            "currency:ريال",
            "country:qa"
          ]
        },
        {
          "key": "cur-bh",
          "variant": "currency-of-country",
          "difficulty": "easy",
          "brief": "عملة البحرين: دينار بحريني.",
          "subject": [
            "البحرين"
          ],
          "cardText": "البحرين",
          "accepted": [
            "دينار",
            "دينار بحريني",
            "dinar",
            "BHD"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "BAHRAIN · Bahraini Dinar · BHD"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "دينار بحريني"
            }
          ],
          "tags": [
            "currency:دينار",
            "country:bh"
          ]
        },
        {
          "key": "cur-om",
          "variant": "currency-of-country",
          "difficulty": "easy",
          "brief": "عملة عُمان: ريال عماني.",
          "subject": [
            "عُمان"
          ],
          "cardText": "عُمان",
          "accepted": [
            "ريال",
            "ريال عماني",
            "riyal",
            "rial",
            "OMR"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "OMAN · Rial Omani · OMR"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "ريال عماني"
            }
          ],
          "tags": [
            "currency:ريال",
            "country:om"
          ]
        },
        {
          "key": "cur-ye",
          "variant": "currency-of-country",
          "difficulty": "easy",
          "brief": "عملة اليمن: ريال يمني.",
          "subject": [
            "اليمن"
          ],
          "cardText": "اليمن",
          "accepted": [
            "ريال",
            "ريال يمني",
            "riyal",
            "rial",
            "YER"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "YEMEN · Yemeni Rial · YER"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "ريال يمني"
            }
          ],
          "tags": [
            "currency:ريال",
            "country:ye"
          ]
        },
        {
          "key": "cur-iq",
          "variant": "currency-of-country",
          "difficulty": "easy",
          "brief": "عملة العراق: دينار عراقي.",
          "subject": [
            "العراق"
          ],
          "cardText": "العراق",
          "accepted": [
            "دينار",
            "دينار عراقي",
            "dinar",
            "IQD"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "IRAQ · Iraqi Dinar · IQD"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "دينار عراقي"
            }
          ],
          "tags": [
            "currency:دينار",
            "country:iq"
          ]
        },
        {
          "key": "cur-jo",
          "variant": "currency-of-country",
          "difficulty": "easy",
          "brief": "عملة الأردن: دينار أردني.",
          "subject": [
            "الأردن"
          ],
          "cardText": "الأردن",
          "accepted": [
            "دينار",
            "دينار أردني",
            "dinar",
            "JOD"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "JORDAN · Jordanian Dinar · JOD"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "دينار أردني"
            }
          ],
          "tags": [
            "currency:دينار",
            "country:jo"
          ]
        },
        {
          "key": "cur-sy",
          "variant": "currency-of-country",
          "difficulty": "easy",
          "brief": "عملة سوريا: ليرة سورية.",
          "subject": [
            "سوريا"
          ],
          "cardText": "سوريا",
          "accepted": [
            "ليرة",
            "ليرة سورية",
            "lira",
            "SYP"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "SYRIAN ARAB REPUBLIC · Syrian Pound · SYP"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "ليرة سورية"
            }
          ],
          "tags": [
            "currency:ليرة",
            "country:sy"
          ]
        },
        {
          "key": "cur-lb",
          "variant": "currency-of-country",
          "difficulty": "easy",
          "brief": "عملة لبنان: ليرة لبنانية.",
          "subject": [
            "لبنان"
          ],
          "cardText": "لبنان",
          "accepted": [
            "ليرة",
            "ليرة لبنانية",
            "lira",
            "LBP"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "LEBANON · Lebanese Pound · LBP"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "ليرة لبنانية"
            }
          ],
          "tags": [
            "currency:ليرة",
            "country:lb"
          ]
        },
        {
          "key": "cur-eg",
          "variant": "currency-of-country",
          "difficulty": "easy",
          "brief": "عملة مصر: جنيه مصري.",
          "subject": [
            "مصر"
          ],
          "cardText": "مصر",
          "accepted": [
            "جنيه",
            "جنيه مصري",
            "pound",
            "EGP",
            "باوند"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "EGYPT · Egyptian Pound · EGP"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "جنيه مصري"
            }
          ],
          "tags": [
            "currency:جنيه",
            "country:eg"
          ]
        },
        {
          "key": "cur-ma",
          "variant": "currency-of-country",
          "difficulty": "medium",
          "brief": "عملة المغرب: درهم مغربي.",
          "subject": [
            "المغرب"
          ],
          "cardText": "المغرب",
          "accepted": [
            "درهم",
            "درهم مغربي",
            "dirham",
            "MAD"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "MOROCCO · Moroccan Dirham · MAD"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "درهم مغربي"
            }
          ],
          "tags": [
            "currency:درهم",
            "country:ma"
          ]
        },
        {
          "key": "cur-sd",
          "variant": "currency-of-country",
          "difficulty": "medium",
          "brief": "عملة السودان: جنيه سوداني.",
          "subject": [
            "السودان"
          ],
          "cardText": "السودان",
          "accepted": [
            "جنيه",
            "جنيه سوداني",
            "pound",
            "SDG",
            "باوند"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "SUDAN (THE) · Sudanese Pound · SDG"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "جنيه سوداني"
            }
          ],
          "tags": [
            "currency:جنيه",
            "country:sd"
          ]
        },
        {
          "key": "cur-tn",
          "variant": "currency-of-country",
          "difficulty": "medium",
          "brief": "عملة تونس: دينار تونسي.",
          "subject": [
            "تونس"
          ],
          "cardText": "تونس",
          "accepted": [
            "دينار",
            "دينار تونسي",
            "dinar",
            "TND"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "TUNISIA · Tunisian Dinar · TND"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "دينار تونسي"
            }
          ],
          "tags": [
            "currency:دينار",
            "country:tn"
          ]
        },
        {
          "key": "cur-dz",
          "variant": "currency-of-country",
          "difficulty": "medium",
          "brief": "عملة الجزائر: دينار جزائري.",
          "subject": [
            "الجزائر"
          ],
          "cardText": "الجزائر",
          "accepted": [
            "دينار",
            "دينار جزائري",
            "dinar",
            "DZD"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "ALGERIA · Algerian Dinar · DZD"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "دينار جزائري"
            }
          ],
          "tags": [
            "currency:دينار",
            "country:dz"
          ]
        },
        {
          "key": "cur-ly",
          "variant": "currency-of-country",
          "difficulty": "medium",
          "brief": "عملة ليبيا: دينار ليبي.",
          "subject": [
            "ليبيا"
          ],
          "cardText": "ليبيا",
          "accepted": [
            "دينار",
            "دينار ليبي",
            "dinar",
            "LYD"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "LIBYA · Libyan Dinar · LYD"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "دينار ليبي"
            }
          ],
          "tags": [
            "currency:دينار",
            "country:ly"
          ]
        },
        {
          "key": "single-dirham",
          "variant": "country-of-currency",
          "difficulty": "easy",
          "brief": "دولة عملتها «درهم».",
          "subject": [
            "درهم"
          ],
          "cardText": "درهم",
          "accepted": [
            "الإمارات",
            "المغرب",
            "الإمارات العربية المتحدة",
            "دولة الإمارات",
            "المملكة المغربية",
            "UAE",
            "Emirates",
            "Morocco"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "UNITED ARAB EMIRATES (THE) · UAE Dirham · AED"
            },
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "MOROCCO · Moroccan Dirham · MAD"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "درهم إماراتي"
            }
          ],
          "tags": [
            "currency:درهم"
          ]
        },
        {
          "key": "except-riyal",
          "variant": "country-of-currency",
          "difficulty": "easy",
          "brief": "دولة عملتها «ريال، غير السعودية».",
          "subject": [
            "ريال، غير السعودية"
          ],
          "cardText": "ريال، غير السعودية",
          "accepted": [
            "قطر",
            "عُمان",
            "اليمن",
            "إيران",
            "البرازيل",
            "سلطنة عُمان",
            "Qatar",
            "Oman",
            "Yemen",
            "Iran",
            "Brazil"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "QATAR · Qatari Rial · QAR"
            },
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "OMAN · Rial Omani · OMR"
            },
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "YEMEN · Yemeni Rial · YER"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "ريال قطري"
            }
          ],
          "tags": [
            "currency:ريال"
          ]
        },
        {
          "key": "except-dinar",
          "variant": "country-of-currency",
          "difficulty": "easy",
          "brief": "دولة عملتها «دينار، غير الكويت».",
          "subject": [
            "دينار، غير الكويت"
          ],
          "cardText": "دينار، غير الكويت",
          "accepted": [
            "البحرين",
            "العراق",
            "الأردن",
            "تونس",
            "الجزائر",
            "ليبيا",
            "صربيا",
            "مقدونيا الشمالية",
            "مملكة البحرين",
            "مقدونيا",
            "شمال مقدونيا",
            "Bahrain",
            "Iraq",
            "Jordan",
            "Tunisia",
            "Algeria",
            "Libya",
            "Serbia",
            "North Macedonia"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "BAHRAIN · Bahraini Dinar · BHD"
            },
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "IRAQ · Iraqi Dinar · IQD"
            },
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "JORDAN · Jordanian Dinar · JOD"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "دينار بحريني"
            }
          ],
          "tags": [
            "currency:دينار"
          ]
        },
        {
          "key": "except-dirham",
          "variant": "country-of-currency",
          "difficulty": "medium",
          "brief": "دولة عملتها «درهم، غير الإمارات».",
          "subject": [
            "درهم، غير الإمارات"
          ],
          "cardText": "درهم، غير الإمارات",
          "accepted": [
            "المغرب",
            "المملكة المغربية",
            "Morocco"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "MOROCCO · Moroccan Dirham · MAD"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "درهم إماراتي"
            }
          ],
          "tags": [
            "currency:درهم"
          ]
        },
        {
          "key": "except-pound",
          "variant": "country-of-currency",
          "difficulty": "easy",
          "brief": "دولة عملتها «جنيه، غير مصر».",
          "subject": [
            "جنيه، غير مصر"
          ],
          "cardText": "جنيه، غير مصر",
          "accepted": [
            "السودان",
            "بريطانيا",
            "جنوب السودان",
            "المملكة المتحدة",
            "انجلترا",
            "انكلترا",
            "يو كي",
            "السودان الجنوبي",
            "Sudan",
            "UK",
            "Britain",
            "England",
            "South Sudan"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "SUDAN (THE) · Sudanese Pound · SDG"
            },
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "UNITED KINGDOM OF GREAT BRITAIN AND NORTHERN IRELAND (THE) · Pound Sterling · GBP"
            },
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "SOUTH SUDAN · South Sudanese Pound · SSP"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "جنيه سوداني"
            }
          ],
          "tags": [
            "currency:جنيه"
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
          "capacity": 17
        }
      ],
      "capacity": 17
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
          "brief": "المصري «إيه ده يا عم»، المغربي «بزاف»، اللبناني «شو هيدا»",
          "capacity": 10,
          "closestSliderMode": "voice-mimic"
        }
      ],
      "capacity": 10,
      "pausedReason": "تنتظر مقاطع صوت حقيقية يختارها المالك (2026-12-26). المصادر المقترحة في PR العائلات المرسومة والمصوّرة."
    }
  ]
}
```
