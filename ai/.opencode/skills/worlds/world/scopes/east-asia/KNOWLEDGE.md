# Scope Knowledge Profile: east-asia

## Identity / Boundaries
«شرق آسيا». وجهات السفر المعروفة (بالي، بونشاك، كوالالمبور، بوكيت، جيجو) وأماكن الأنمي والأفلام (فوجي، جبال أفاتار).
See SCOPE.md for the countries.

## Strong Content Territories
- دولة كاملة تعرفها عائلة سعودية من السفر أو الأكل أو الكورة أو المسلسلات، وفيها معلم واضح للصورة.
- الدول المشهورة جداً تُسأل بمعلم واحد محدد فيها: اليابان، الصين.
- صورة فيها أشياء تنوصف: شكل غريب، ألوان، ناس يسوون شي، أكل، جو.

## Weak / Boring Territories
- مكان ما يعرفه إلا محب جغرافيا.
- منطقة واسعة داخل دولة (صحراء، ساحل، سلسلة جبال): الجواب يا الدولة كلها يا نقطة وحدة.
- صورة عامة (شارع، غابة، شاطئ) ما تفرق عن غيرها.

## Ambiguity Traps
- A long thing is not one spot: the Great Wall runs for thousands of kilometres, so it is not a place here.
- Taiwan, Hong Kong and Macau are drawn, but none is asked and no place is taken from them: naming their country is a dispute we do not need.
- Tokyo and Kyoto are both inside Mount Fuji's 3-point ring: the list keeps one of the three.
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
  "scope": "world.east-asia",
  "families": [
    {
      "familyKey": "traveller-place",
      "name": "مكان المسافر",
      "description": "مكان واحد من قائمة السكوب (content-sources/world/east-asia/places.json): دولة كاملة، أو معلم في دولة مشهورة جداً. المحرك يختار المكان. السجل الجاهز (فيه clues) كلامه مكتوب ومصدره معه، وما يُسأل عنه أي موديل. وغيره يكتب له الموديل ثلاث تلميحات من مقالة المكان والكلمات الممنوعة، ولا يختار مكان ولا نقطة. الصورة حقيقية ورخصتها مكتوبة. الزوايا: مكان تعرفه العائلة من السفر أو الأفلام أو المقاطع.",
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
      "capacity": 16
    },
    {
      "familyKey": "country-capital",
      "name": "وش العاصمة؟",
      "description": "سؤال مباشر عن عاصمة دولة معروفة. الخيارات الغلط مدن أشهر من العاصمة أو عواصم قريبة منها، ولكل واحد سبب يغري. صياغة السؤال تتنوّع من سكوب لسكوب. كل سؤال من القائمة بالحرف (content-sources/world/east-asia/capitals.json)، وممنوع أي سؤال من برا القائمة.",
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
          "capacity": 3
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
      "capacity": 7,
      "bank": [
        {
          "key": "cap-cn-beijing",
          "variant": "capital-of",
          "difficulty": "easy",
          "brief": "بكين عاصمة الصين، مو شنغهاي.",
          "subject": [
            "الصين",
            "China"
          ],
          "prompt": "وش عاصمة الصين؟",
          "options": [
            "بكين",
            "شنغهاي",
            "هونغ كونغ",
            "غوانزو"
          ],
          "reasons": [
            "أكبر مدينة وأشهر أبراج",
            "مدينة مشهورة لحالها",
            "مدينة التجار والمعارض"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: China, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/east-n-southeast-asia/ch.json",
              "quote": "Beijing"
            }
          ]
        },
        {
          "key": "cap-th-bangkok",
          "variant": "which-country",
          "difficulty": "easy",
          "brief": "بانكوك عاصمة تايلند.",
          "subject": [
            "بانكوك",
            "Bangkok"
          ],
          "prompt": "بانكوك عاصمة أي دولة؟",
          "options": [
            "تايلند",
            "ماليزيا",
            "إندونيسيا",
            "الفلبين"
          ],
          "reasons": [
            "جارتها، وعاصمتها كوالالمبور",
            "وجهة سياحية مشهورة في نفس المنطقة",
            "في نفس المنطقة، وعاصمتها مانيلا"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Thailand, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/east-n-southeast-asia/th.json",
              "quote": "Bangkok"
            },
            {
              "source": "CIA World Factbook archive: Malaysia, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/east-n-southeast-asia/my.json",
              "quote": "Kuala Lumpur"
            },
            {
              "source": "CIA World Factbook archive: Philippines, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/east-n-southeast-asia/rp.json",
              "quote": "Manila"
            }
          ]
        },
        {
          "key": "cap-ph-manila",
          "variant": "capital-of",
          "difficulty": "easy",
          "brief": "مانيلا عاصمة الفلبين.",
          "subject": [
            "الفلبين",
            "Philippines"
          ],
          "prompt": "وش عاصمة الفلبين؟",
          "options": [
            "مانيلا",
            "سيبو",
            "دافاو",
            "باغيو"
          ],
          "reasons": [
            "مدينة وجزيرة معروفة",
            "من أكبر المدن",
            "مدينة جبلية معروفة"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Philippines, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/east-n-southeast-asia/rp.json",
              "quote": "Manila"
            }
          ]
        },
        {
          "key": "cap-vn-hanoi",
          "variant": "is-capital",
          "difficulty": "medium",
          "brief": "هانوي عاصمة فيتنام.",
          "subject": [
            "هانوي",
            "Hanoi"
          ],
          "prompt": "عاصمة وحدة بس هنا. مين هي؟",
          "options": [
            "هانوي",
            "ريو دي جانيرو",
            "كراتشي",
            "شنغهاي"
          ],
          "reasons": [
            "أشهر مدينة في البرازيل",
            "أكبر مدينة في باكستان",
            "أشهر مدينة تجارية في الصين"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Vietnam, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/east-n-southeast-asia/vm.json",
              "quote": "Hanoi (Ha Noi)"
            },
            {
              "source": "CIA World Factbook archive: Brazil, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/south-america/br.json",
              "quote": "Bras&iacute;lia"
            },
            {
              "source": "CIA World Factbook archive: Pakistan, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/south-asia/pk.json",
              "quote": "Islamabad"
            },
            {
              "source": "CIA World Factbook archive: China, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/east-n-southeast-asia/ch.json",
              "quote": "Beijing"
            }
          ]
        },
        {
          "key": "cap-kh-phnom-penh",
          "variant": "which-country",
          "difficulty": "medium",
          "brief": "بنوم بنه عاصمة كمبوديا.",
          "subject": [
            "بنوم بنه",
            "Phnom Penh"
          ],
          "prompt": "بنوم بنه عاصمة أي دولة؟",
          "options": [
            "كمبوديا",
            "لاوس",
            "فيتنام",
            "تايلند"
          ],
          "reasons": [
            "جارتها، وعاصمتها أقل شهرة",
            "جارتها، وعاصمتها هانوي",
            "جارتها، وعاصمتها بانكوك"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Cambodia, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/east-n-southeast-asia/cb.json",
              "quote": "Phnom Penh"
            },
            {
              "source": "CIA World Factbook archive: Laos, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/east-n-southeast-asia/la.json",
              "quote": "Vientiane (Viangchan)"
            },
            {
              "source": "CIA World Factbook archive: Vietnam, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/east-n-southeast-asia/vm.json",
              "quote": "Hanoi (Ha Noi)"
            },
            {
              "source": "CIA World Factbook archive: Thailand, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/east-n-southeast-asia/th.json",
              "quote": "Bangkok"
            }
          ]
        },
        {
          "key": "cap-mn-ulaanbaatar",
          "variant": "which-country",
          "difficulty": "medium",
          "brief": "أولان باتور عاصمة منغوليا.",
          "subject": [
            "أولان باتور",
            "Ulaanbaatar"
          ],
          "prompt": "أولان باتور عاصمة أي دولة؟",
          "options": [
            "منغوليا",
            "كازاخستان",
            "نيبال",
            "كوريا الشمالية"
          ],
          "reasons": [
            "جارة قريبة منها",
            "جارة الصين من الجنوب",
            "جارة الصين من الشرق"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Mongolia, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/east-n-southeast-asia/mg.json",
              "quote": "Ulaanbaatar"
            }
          ]
        },
        {
          "key": "cap-jp-osaka-not",
          "variant": "not-capital",
          "difficulty": "medium",
          "brief": "أوساكا مدينة كبيرة في اليابان، والعاصمة طوكيو.",
          "subject": [
            "أوساكا",
            "Osaka"
          ],
          "prompt": "ثلاث عواصم ومدينة. وين المدينة؟",
          "options": [
            "أوساكا",
            "سيول",
            "كاتماندو",
            "مانيلا"
          ],
          "reasons": [
            "عاصمة كوريا الجنوبية",
            "عاصمة نيبال",
            "عاصمة الفلبين"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Japan, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/east-n-southeast-asia/ja.json",
              "quote": "Tokyo"
            },
            {
              "source": "CIA World Factbook archive: South Korea, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/east-n-southeast-asia/ks.json",
              "quote": "Seoul"
            },
            {
              "source": "CIA World Factbook archive: Nepal, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/south-asia/np.json",
              "quote": "Kathmandu"
            },
            {
              "source": "CIA World Factbook archive: Philippines, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/east-n-southeast-asia/rp.json",
              "quote": "Manila"
            }
          ]
        }
      ]
    },
    {
      "familyKey": "country-borders",
      "name": "وش حدودها؟",
      "description": "سؤال مباشر عن مكان الدولة: مين جارتها، وعلى أي بحر، وهل هي جزيرة. بدون صورة ولا خريطة. كل سؤال من القائمة بالحرف (content-sources/world/east-asia/borders.json)، وممنوع أي سؤال من برا القائمة.",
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
          "capacity": 1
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
        }
      ],
      "capacity": 6,
      "bank": [
        {
          "key": "bor-ph-islands",
          "variant": "islands",
          "difficulty": "easy",
          "brief": "الفلبين كلها جزر.",
          "subject": [
            "الفلبين",
            "Philippines"
          ],
          "prompt": "أي دولة من هذي كلها جزر؟",
          "options": [
            "الفلبين",
            "ماليزيا",
            "تايلند",
            "فيتنام"
          ],
          "reasons": [
            "نصها بر ونصها في جزيرة",
            "مشهورة بجزرها، بس أغلبها بر",
            "ساحلها طويل، بس أغلبها بر"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Philippines, Location",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/east-n-southeast-asia/rp.json",
              "quote": "Southeastern Asia, archipelago between the Philippine Sea and the South China Sea, east of Vietnam"
            },
            {
              "source": "CIA World Factbook archive: Malaysia, Location",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/east-n-southeast-asia/my.json",
              "quote": "Southeastern Asia, peninsula bordering Thailand and northern one-third of the island of Borneo, bordering Indonesia, Brunei, and the South China Sea, south of Vietnam"
            },
            {
              "source": "CIA World Factbook archive: Thailand, Border countries",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/east-n-southeast-asia/th.json",
              "quote": "Burma 2,416 km; Cambodia 817 km; Laos 1,845 km; Malaysia 595 km"
            },
            {
              "source": "CIA World Factbook archive: Vietnam, Border countries",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/east-n-southeast-asia/vm.json",
              "quote": "Cambodia 1,158 km; China 1,297 km; Laos 2,161 km"
            }
          ]
        },
        {
          "key": "bor-cn-russia",
          "variant": "has-border",
          "difficulty": "easy",
          "brief": "الصين لها حدود برية طويلة مع روسيا.",
          "subject": [
            "الصين",
            "روسيا"
          ],
          "prompt": "أي دولة من هذي لها حدود برية مع روسيا؟",
          "options": [
            "الصين",
            "اليابان",
            "تركيا",
            "الهند"
          ],
          "reasons": [
            "جنب روسيا، وبينهم بحر",
            "قبالها على البحر الأسود",
            "دولة كبيرة في آسيا"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: China, Border countries",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/east-n-southeast-asia/ch.json",
              "quote": "Russia (northeast) 4,133 km and Russia (northwest) 46 km"
            },
            {
              "source": "CIA World Factbook archive: Turkey, Border countries",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/middle-east/tu.json",
              "quote": "Armenia 311 km; Azerbaijan 17 km; Bulgaria 223 km; Georgia 273 km; Greece 192 km; Iran 534 km; Iraq 367 km; Syria 899 km"
            },
            {
              "source": "CIA World Factbook archive: India, Border countries",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/south-asia/in.json",
              "quote": "Bangladesh 4,142 km; Bhutan 659 km; Burma 1,468 km; China 2,659 km; Nepal 1,770 km; Pakistan 3,190 km"
            }
          ]
        },
        {
          "key": "bor-mn-russia-china",
          "variant": "only-border",
          "difficulty": "medium",
          "brief": "منغوليا حدودها مع روسيا والصين فقط.",
          "subject": [
            "منغوليا",
            "Mongolia"
          ],
          "prompt": "أي دولة حدودها مع روسيا والصين بس؟",
          "options": [
            "منغوليا",
            "كازاخستان",
            "كوريا الشمالية",
            "نيبال"
          ],
          "reasons": [
            "جارة الثنتين، وعندها غيرهم",
            "جارة الثنتين، وعندها كوريا الجنوبية",
            "جارة الصين والهند"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Mongolia, Border countries",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/east-n-southeast-asia/mg.json",
              "quote": "China 4,630 km; Russia 3,452 km"
            },
            {
              "source": "CIA World Factbook archive: Kazakhstan, Border countries",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/central-asia/kz.json",
              "quote": "China 1,765 km; Kyrgyzstan 1,212 km; Russia 7,644 km; Turkmenistan 413 km; Uzbekistan 2,330 km"
            },
            {
              "source": "CIA World Factbook archive: North Korea, Border countries",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/east-n-southeast-asia/kn.json",
              "quote": "China 1,352 km; South Korea 237 km; Russia 18 km"
            },
            {
              "source": "CIA World Factbook archive: Nepal, Border countries",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/south-asia/np.json",
              "quote": "China 1,389 km; India 1,770 km"
            }
          ]
        },
        {
          "key": "bor-th-not-china",
          "variant": "no-border",
          "difficulty": "medium",
          "brief": "تايلند ما لها حدود مع الصين، بينهم لاوس وميانمار.",
          "subject": [
            "تايلند",
            "الصين"
          ],
          "prompt": "أي دولة من هذي ما لها حدود مع الصين؟",
          "options": [
            "تايلند",
            "فيتنام",
            "نيبال",
            "روسيا"
          ],
          "reasons": [
            "جارة الصين من الجنوب",
            "جارة الصين عند جبال الهملايا",
            "جارة الصين من الشمال"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Thailand, Border countries",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/east-n-southeast-asia/th.json",
              "quote": "Burma 2,416 km; Cambodia 817 km; Laos 1,845 km; Malaysia 595 km"
            },
            {
              "source": "CIA World Factbook archive: Vietnam, Border countries",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/east-n-southeast-asia/vm.json",
              "quote": "Cambodia 1,158 km; China 1,297 km; Laos 2,161 km"
            },
            {
              "source": "CIA World Factbook archive: Nepal, Border countries",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/south-asia/np.json",
              "quote": "China 1,389 km; India 1,770 km"
            },
            {
              "source": "CIA World Factbook archive: China, Border countries",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/east-n-southeast-asia/ch.json",
              "quote": "Russia (northeast) 4,133 km"
            }
          ]
        },
        {
          "key": "bor-my-indonesia",
          "variant": "has-border",
          "difficulty": "medium",
          "brief": "ماليزيا لها حدود برية مع إندونيسيا في جزيرة بورنيو.",
          "subject": [
            "ماليزيا",
            "إندونيسيا"
          ],
          "prompt": "أي دولة من هذي لها حدود برية مع إندونيسيا؟",
          "options": [
            "ماليزيا",
            "سنغافورة",
            "الفلبين",
            "تايلند"
          ],
          "reasons": [
            "قريبة مرة، وبينهم بحر",
            "جزر جنب إندونيسيا",
            "جارة ماليزيا، مو إندونيسيا"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Indonesia, Border countries",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/east-n-southeast-asia/id.json",
              "quote": "Malaysia 1,881 km; Papua New Guinea 824 km; Timor-Leste 253 km"
            },
            {
              "source": "CIA World Factbook archive: Singapore, Location",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/east-n-southeast-asia/sn.json",
              "quote": "Southeastern Asia, islands between Malaysia and Indonesia"
            },
            {
              "source": "CIA World Factbook archive: Thailand, Border countries",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/east-n-southeast-asia/th.json",
              "quote": "Burma 2,416 km; Cambodia 817 km; Laos 1,845 km; Malaysia 595 km"
            }
          ]
        },
        {
          "key": "bor-cn-nepal",
          "variant": "has-border",
          "difficulty": "medium",
          "brief": "الصين لها حدود مع نيبال عند جبال الهملايا.",
          "subject": [
            "الصين",
            "نيبال"
          ],
          "prompt": "أي دولة من هذي لها حدود مع نيبال؟",
          "options": [
            "الصين",
            "باكستان",
            "بنغلاديش",
            "سريلانكا"
          ],
          "reasons": [
            "جارة الهند، مو نيبال",
            "قريبة مرة، وبينهم الهند",
            "جزيرة جنوب الهند"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Nepal, Border countries",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/south-asia/np.json",
              "quote": "China 1,389 km; India 1,770 km"
            }
          ],
          "tags": [
            "pair:bor-np-china-india+bor-cn-nepal"
          ]
        }
      ]
    },
    {
      "familyKey": "country-phrase",
      "name": "جملة من عندهم",
      "description": "كلمة أو جملة مشهورة عن بلد واحد من الخيارات، والسؤال وين يقولونها. بدون سخرية من لهجة ولا من أحد. كل سؤال من القائمة بالحرف (content-sources/world/east-asia/phrases.json)، وممنوع أي سؤال من برا القائمة.",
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
          "key": "phr-jp-irasshaimase",
          "variant": "who-says",
          "difficulty": "medium",
          "brief": "«إيراشاي ماسيه» ترحيب الموظفين في محلات اليابان.",
          "subject": [
            "إيراشاي ماسيه",
            "اليابان"
          ],
          "prompt": "وين يقولون «إيراشاي ماسيه» يعني «يا هلا»؟",
          "options": [
            "اليابان",
            "كوريا",
            "الصين",
            "تايلند"
          ],
          "reasons": [
            "بلد يرحب بصوت عالي بعد",
            "لغة قريبة على السمع",
            "بلد مشهور بالترحيب"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%E3%81%84%E3%82%89%E3%81%A3%E3%81%97%E3%82%83%E3%81%84%E3%81%BE%E3%81%9B",
              "quote": "Used by a store person to greet a customer"
            },
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%E3%81%84%E3%82%89%E3%81%A3%E3%81%97%E3%82%83%E3%81%84%E3%81%BE%E3%81%9B",
              "quote": "please come on in"
            }
          ]
        },
        {
          "key": "phr-jp-arigato",
          "variant": "who-says",
          "difficulty": "easy",
          "brief": "«أريقاتو» شكرًا بالياباني.",
          "subject": [
            "أريقاتو",
            "اليابان"
          ],
          "prompt": "وين يقولون «أريقاتو» يعني «شكرًا»؟",
          "options": [
            "اليابان",
            "كوريا",
            "الصين",
            "فيتنام"
          ],
          "reasons": [
            "يخلطون بين اللغتين",
            "يخلطون بين اللغتين بعد",
            "بلد من نفس الجهة"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%E3%81%82%E3%82%8A%E3%81%8C%E3%81%A8%E3%81%86",
              "quote": "an expression of thankfulness: thank you"
            }
          ],
          "tags": [
            "phrase:thanks-or-hello"
          ]
        },
        {
          "key": "phr-kr-annyeong",
          "variant": "who-says",
          "difficulty": "easy",
          "brief": "«أنيونغ هاسيو» مرحبا بالكوري.",
          "subject": [
            "أنيونغ هاسيو",
            "كوريا"
          ],
          "prompt": "وين يقولون «أنيونغ هاسيو» يعني «مرحبا»؟",
          "options": [
            "كوريا",
            "اليابان",
            "الصين",
            "فيتنام"
          ],
          "reasons": [
            "يخلطون بين اللغتين",
            "بلد جنب كوريا",
            "رنّة قريبة"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%EC%95%88%EB%85%95%ED%95%98%EC%84%B8%EC%9A%94",
              "quote": "This phrase is the polite but informal version of the"
            },
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%EC%95%88%EB%85%95%ED%95%98%EC%84%B8%EC%9A%94",
              "quote": "Hello"
            }
          ],
          "tags": [
            "phrase:thanks-or-hello"
          ]
        },
        {
          "key": "phr-kr-fighting",
          "variant": "who-says",
          "difficulty": "medium",
          "brief": "«فايتنغ» تشجيع كوري معناه شد حيلك.",
          "subject": [
            "فايتنغ",
            "كوريا"
          ],
          "prompt": "وين يقولون «فايتنغ» يعني «شد حيلك»؟",
          "options": [
            "كوريا",
            "اليابان",
            "تايلند",
            "الفلبين"
          ],
          "reasons": [
            "يشجعون بكلمات قريبة",
            "بلد مسلسلات بعد",
            "يتكلمون إنجليزي كثير"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%ED%8C%8C%EC%9D%B4%ED%8C%85",
              "quote": "The term doesn't mean \"fighting\"; it's only used for encouragement."
            }
          ]
        },
        {
          "key": "phr-cn-ni-hao",
          "variant": "who-says",
          "difficulty": "easy",
          "brief": "«ني هاو» مرحبا بالصيني.",
          "subject": [
            "ني هاو",
            "الصين"
          ],
          "prompt": "وين يقولون «ني هاو» يعني «مرحبا»؟",
          "options": [
            "الصين",
            "اليابان",
            "كوريا",
            "تايلند"
          ],
          "reasons": [
            "يقولون «كونيتشيوا»",
            "يقولون «أنيونغ»",
            "يقولون «ساواديكاب»"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%E4%BD%A0%E5%A5%BD",
              "quote": "hello; hi"
            }
          ],
          "tags": [
            "phrase:thanks-or-hello"
          ]
        },
        {
          "key": "phr-th-sawadee",
          "variant": "who-says",
          "difficulty": "medium",
          "brief": "«ساواديكاب» مرحبا بالتايلندي.",
          "subject": [
            "ساواديكاب",
            "تايلند"
          ],
          "prompt": "وين يقولون «ساواديكاب» يعني «مرحبا»؟",
          "options": [
            "تايلند",
            "الفلبين",
            "إندونيسيا",
            "فيتنام"
          ],
          "reasons": [
            "بلد سياحي قريب",
            "بلد سياحي يعرفه السعوديين",
            "بلد قريب ورنّة تشبهها"
          ],
          "readings": [
            {
              "source": "Wikivoyage",
              "url": "https://en.wikivoyage.org/wiki/Thai_phrasebook",
              "quote": "Hello. (polite, speaker is male)"
            },
            {
              "source": "Wikivoyage",
              "url": "https://en.wikivoyage.org/wiki/Thai_phrasebook",
              "quote": "สวัสดีครับ (sa-wat-dii, khráp)"
            }
          ],
          "tags": [
            "phrase:thanks-or-hello"
          ]
        },
        {
          "key": "phr-ph-salamat-po",
          "variant": "who-says",
          "difficulty": "medium",
          "brief": "«سلامات بو» شكرًا بالفلبيني.",
          "subject": [
            "سلامات بو",
            "الفلبين"
          ],
          "prompt": "وين يقولون «سلامات بو» يعني «شكرًا»؟",
          "options": [
            "الفلبين",
            "إندونيسيا",
            "ماليزيا",
            "تايلند"
          ],
          "reasons": [
            "عندهم «سلامات» بمعنى ثاني",
            "عندهم «سلامات» بعد",
            "بلد من نفس الجهة"
          ],
          "readings": [
            {
              "source": "Wikivoyage",
              "url": "https://en.wikivoyage.org/wiki/Tagalog_phrasebook",
              "quote": "Salamat po (suh-LAH-muht poh') (formal)"
            }
          ],
          "tags": [
            "phrase:thanks-or-hello"
          ]
        }
      ]
    },
    {
      "familyKey": "landmark-place",
      "name": "وين يقع؟",
      "description": "صورة حقيقية لمعلم مشهور، والسؤال عن دولته أو مدينته. المحرك يجيب الصورة ويتأكد إنها المعلم نفسه وما فيها شي يكشف الجواب. اكتب في `imageSubject` اسم المعلم الإنجليزي المعروف، بدون اسم الدولة ولا المدينة إلا إذا كان جزء منه. كل سؤال من القائمة بالحرف (content-sources/world/east-asia/landmarks.json)، وممنوع أي سؤال من برا القائمة.",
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
          "capacity": 10
        },
        {
          "key": "city",
          "name": "في أي مدينة؟",
          "brief": "المعلم في الصورة، والجواب مدينته.",
          "capacity": 5
        }
      ],
      "capacity": 15,
      "bank": [
        {
          "key": "lan-mount-fuji",
          "variant": "country",
          "difficulty": "easy",
          "brief": "جبل فوجي أعلى جبل في اليابان. لازم يبان في الصورة: the snow-topped cone mountain؛ وما يبان: a sign, caption or flag that names the country",
          "subject": [
            "جبل فوجي",
            "Mount Fuji"
          ],
          "prompt": "جبل فوجي في أي دولة؟",
          "options": [
            "اليابان",
            "الصين",
            "كوريا",
            "إندونيسيا"
          ],
          "reasons": [
            "بلد جبال مشهورة",
            "بلد جنب اليابان",
            "بلد البراكين"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Mount_Fuji",
              "quote": "is an active stratovolcano located on the Japanese island of Honshu"
            }
          ],
          "pictureShows": "the snow-topped cone mountain",
          "pictureHides": [
            "a sign, caption or flag that names the country",
            "the flag of Saudi Arabia"
          ],
          "tags": [
            "place:جبل فوجي"
          ]
        },
        {
          "key": "lan-petronas",
          "variant": "city",
          "difficulty": "easy",
          "brief": "أبراج بتروناس في كوالالمبور في ماليزيا. لازم يبان في الصورة: the twin towers joined by a bridge؛ وما يبان: a sign, caption or flag that names the city, state or region",
          "subject": [
            "أبراج بتروناس",
            "Petronas Towers"
          ],
          "prompt": "أبراج بتروناس في أي مدينة؟",
          "options": [
            "كوالالمبور",
            "جاكرتا",
            "سنغافورة",
            "بانكوك"
          ],
          "reasons": [
            "عاصمة جارة",
            "مدينة أبراج جنبها",
            "مدينة سياحية فيها أبراج"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Petronas_Towers",
              "quote": "are an interlinked pair of 88-storey supertall skyscrapers in Kuala Lumpur, Malaysia"
            }
          ],
          "pictureShows": "the twin towers joined by a bridge",
          "pictureHides": [
            "a sign, caption or flag that names the city, state or region",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "lan-gardens-by-the-bay",
          "variant": "country",
          "difficulty": "easy",
          "brief": "قاردنز باي ذا باي حدائق فيها أشجار حديد عالية في سنغافورة. لازم يبان في الصورة: the tall steel tree towers؛ وما يبان: a sign, caption or flag that names the country",
          "subject": [
            "قاردنز باي ذا باي",
            "Gardens by the Bay"
          ],
          "prompt": "قاردنز باي ذا باي في أي دولة؟",
          "options": [
            "سنغافورة",
            "ماليزيا",
            "الإمارات",
            "تايلند"
          ],
          "reasons": [
            "جارة سنغافورة",
            "بلد المشاريع الغريبة",
            "بلد سياحي قريب"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Gardens_by_the_Bay",
              "quote": "is an urban park spanning 105 hectares (260 acres) in the Central Region of Singapore, adjacent to the Marina Reservoir."
            }
          ],
          "pictureShows": "the tall steel tree towers",
          "pictureHides": [
            "a sign, caption or flag that names the country",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "lan-jeju",
          "variant": "country",
          "difficulty": "medium",
          "brief": "جزيرة جيجو أشهر جزيرة سياحية في كوريا. لازم يبان في الصورة: the green crater cliff beside the sea؛ وما يبان: a sign, caption or flag that names the country",
          "subject": [
            "جزيرة جيجو",
            "Jeju Island"
          ],
          "prompt": "جزيرة جيجو في أي دولة؟",
          "options": [
            "كوريا",
            "اليابان",
            "الصين",
            "الفلبين"
          ],
          "reasons": [
            "بلد جزر جنبها",
            "اسمها قريب من الصيني",
            "بلد الجزر"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Jeju_Island",
              "quote": "Jeju Island (Jeju and Korean: 제주도; pronounced [tɕeːdʑudo]) is South Korea's largest island, covering an area of 1,833.2 km2 (707.8 sq mi), which is 1.83% of the total area of the country."
            }
          ],
          "pictureShows": "the green crater cliff beside the sea",
          "pictureHides": [
            "a sign, caption or flag that names the country",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "lan-boracay",
          "variant": "country",
          "difficulty": "medium",
          "brief": "بوراكاي جزيرة شواطئها بيضاء في الفلبين. لازم يبان في الصورة: the white sand beach with palm trees and sail boats؛ وما يبان: a sign, caption or flag that names the country",
          "subject": [
            "بوراكاي",
            "Boracay"
          ],
          "prompt": "جزيرة بوراكاي في أي دولة؟",
          "options": [
            "الفلبين",
            "تايلند",
            "إندونيسيا",
            "ماليزيا"
          ],
          "reasons": [
            "أشهر بلد شواطئ",
            "عندهم بالي",
            "عندهم لنكاوي"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Boracay",
              "quote": "is a resort island in the Western Visayas region of the Philippines, located 0.8 kilometers (0.50 mi) off the northwest coast of Panay Island."
            }
          ],
          "pictureShows": "the white sand beach with palm trees and sail boats",
          "pictureHides": [
            "a sign, caption or flag that names the country",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "lan-phuket",
          "variant": "country",
          "difficulty": "easy",
          "brief": "بوكيت أكبر جزيرة في تايلند. لازم يبان في الصورة: a green bay with a beach and boats؛ وما يبان: a sign, caption or flag that names the country",
          "subject": [
            "بوكيت",
            "Phuket province"
          ],
          "prompt": "جزيرة بوكيت في أي دولة؟",
          "options": [
            "تايلند",
            "إندونيسيا",
            "ماليزيا",
            "الفلبين"
          ],
          "reasons": [
            "عندهم بالي",
            "عندهم لنكاوي",
            "بلد الجزر"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Phuket_province",
              "quote": "Phuket ( poo-KET; Thai: ภูเก็ต, [pʰūː.kèt] , Malay: Bukit or Tongkah) is one of the southern provinces (changwat) of Thailand."
            }
          ],
          "pictureShows": "a green bay with a beach and boats",
          "pictureHides": [
            "a sign, caption or flag that names the country",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "lan-langkawi",
          "variant": "country",
          "difficulty": "easy",
          "brief": "لنكاوي جزيرة سياحية في ماليزيا. لازم يبان في الصورة: the curved bridge high above green mountains؛ وما يبان: a sign, caption or flag that names the country",
          "subject": [
            "لنكاوي",
            "Langkawi"
          ],
          "prompt": "جزيرة لنكاوي في أي دولة؟",
          "options": [
            "ماليزيا",
            "إندونيسيا",
            "تايلند",
            "الفلبين"
          ],
          "reasons": [
            "لغتهم قريبة وجزرهم كثيرة",
            "الجزيرة قريبة من حدودها",
            "بلد الجزر"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Langkawi",
              "quote": "Langkawi, officially known as Langkawi, the Jewel of Kedah (Malay: Langkawi Permata Kedah), is a duty-free island and an archipelago of 99 islands (plus five small islands visible only at low tide in the Strait of Malacca) located some 30 kilometres (19 mi) off the coast of northwestern Malaysia and a few kilometres"
            }
          ],
          "pictureShows": "the curved bridge high above green mountains",
          "pictureHides": [
            "a sign, caption or flag that names the country",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "lan-ha-long-bay",
          "variant": "country",
          "difficulty": "medium",
          "brief": "خليج ها لونغ فيه مئات الجزر الصخرية في فيتنام. لازم يبان في الصورة: boats between tall green rock islands؛ وما يبان: a sign, caption or flag that names the country",
          "subject": [
            "خليج ها لونغ",
            "Hạ Long Bay"
          ],
          "prompt": "خليج ها لونغ في أي دولة؟",
          "options": [
            "فيتنام",
            "تايلند",
            "الصين",
            "الفلبين"
          ],
          "reasons": [
            "عندهم جزر صخرية تشبهه",
            "اسمه قريب من الصيني",
            "بلد جزر"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/H%E1%BA%A1_Long_Bay",
              "quote": "is a bay located in Northeastern Vietnam, administered by the city of Quảng Ninh."
            }
          ],
          "pictureShows": "boats between tall green rock islands",
          "pictureHides": [
            "a sign, caption or flag that names the country",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "lan-puncak",
          "variant": "country",
          "difficulty": "easy",
          "brief": "بونشاك مرتفعات خضراء قريبة من جاكرتا في إندونيسيا. لازم يبان في الصورة: green tea hills؛ وما يبان: a sign, caption or flag that names the country",
          "subject": [
            "بونشاك",
            "Puncak"
          ],
          "prompt": "بونشاك في أي دولة؟",
          "options": [
            "إندونيسيا",
            "ماليزيا",
            "تايلند",
            "الفلبين"
          ],
          "reasons": [
            "لغتهم قريبة وعندهم مرتفعات",
            "بلد سياحي قريب",
            "بلد جبال خضراء"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Puncak",
              "quote": "'top' or 'peak') is a mountain pass in Cisarua District, Bogor Regency, West Java, Indonesia."
            }
          ],
          "pictureShows": "green tea hills",
          "pictureHides": [
            "a sign, caption or flag that names the country",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "lan-bali",
          "variant": "country",
          "difficulty": "easy",
          "brief": "بالي أشهر جزيرة سياحية في إندونيسيا. لازم يبان في الصورة: the green stepped rice fields؛ وما يبان: a sign, caption or flag that names the country",
          "subject": [
            "بالي",
            "Bali"
          ],
          "prompt": "جزيرة بالي في أي دولة؟",
          "options": [
            "إندونيسيا",
            "تايلند",
            "ماليزيا",
            "الهند"
          ],
          "reasons": [
            "أشهر بلد شواطئ",
            "لغتهم قريبة",
            "عادات الجزيرة تشبهها"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Bali",
              "quote": "is an Indonesian island and province and the westernmost of the Lesser Sunda Islands."
            }
          ],
          "pictureShows": "the green stepped rice fields",
          "pictureHides": [
            "a sign, caption or flag that names the country",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "lan-forbidden-city",
          "variant": "city",
          "difficulty": "medium",
          "brief": "المدينة المحرمة قصر قديم في بكين. لازم يبان في الصورة: the red walls and golden roofs of the palace؛ وما يبان: a sign, caption or flag that names the city, state or region",
          "subject": [
            "المدينة المحرمة",
            "Forbidden City"
          ],
          "prompt": "وين المدينة المحرمة؟",
          "options": [
            "بكين",
            "شنغهاي",
            "طوكيو",
            "هونغ كونغ"
          ],
          "reasons": [
            "أشهر مدينة صينية بعد بكين",
            "فيها قصر قديم",
            "مدينة صينية مشهورة"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Forbidden_City",
              "quote": "The Forbidden City is the imperial palace complex in the center of the Imperial City in Beijing, China."
            }
          ],
          "pictureShows": "the red walls and golden roofs of the palace",
          "pictureHides": [
            "a sign, caption or flag that names the city, state or region",
            "the flag of Saudi Arabia"
          ],
          "tags": [
            "place:المدينة المحرمة"
          ]
        },
        {
          "key": "lan-oriental-pearl",
          "variant": "city",
          "difficulty": "medium",
          "brief": "برج لؤلؤة الشرق في شنغهاي. لازم يبان في الصورة: the tower with big pink balls؛ وما يبان: a sign, caption or flag that names the city, state or region",
          "subject": [
            "برج لؤلؤة الشرق",
            "Oriental Pearl Tower"
          ],
          "prompt": "برج لؤلؤة الشرق في أي مدينة؟",
          "options": [
            "شنغهاي",
            "بكين",
            "هونغ كونغ",
            "طوكيو"
          ],
          "reasons": [
            "العاصمة",
            "مدينة أبراج على الماء",
            "عندهم برج مشهور"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Oriental_Pearl_Tower",
              "quote": "The Oriental Pearl Tower is a futurist TV tower in Lujiazui, Shanghai."
            }
          ],
          "pictureShows": "the tower with big pink balls",
          "pictureHides": [
            "a sign, caption or flag that names the city, state or region",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "lan-namsan-tower",
          "variant": "city",
          "difficulty": "medium",
          "brief": "برج نامسان فوق جبل وسط سيول. لازم يبان في الصورة: the thin tower on the green hill above the city؛ وما يبان: a sign, caption or flag that names the city, state or region",
          "subject": [
            "برج نامسان",
            "N Seoul Tower"
          ],
          "prompt": "برج نامسان في أي مدينة؟",
          "options": [
            "سيول",
            "طوكيو",
            "بوسان",
            "بكين"
          ],
          "reasons": [
            "عندهم برج مشهور",
            "ثاني أكبر مدينة كورية",
            "عاصمة قريبة"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Namsan_Seoul_Tower",
              "quote": "is a communication and observation tower located on the summit of Namsan in central Seoul, South Korea"
            }
          ],
          "pictureShows": "the thin tower on the green hill above the city",
          "pictureHides": [
            "a sign, caption or flag that names the city, state or region",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "lan-shibuya",
          "variant": "city",
          "difficulty": "medium",
          "brief": "تقاطع شيبويا أزحم تقاطع مشاة في طوكيو. لازم يبان في الصورة: the crowd on the wide crossing from above؛ وما يبان: a sign, caption or flag that names the city, state or region",
          "subject": [
            "تقاطع شيبويا",
            "Shibuya Crossing"
          ],
          "prompt": "تقاطع شيبويا في أي مدينة؟",
          "options": [
            "طوكيو",
            "أوساكا",
            "سيول",
            "هونغ كونغ"
          ],
          "reasons": [
            "ثاني مدينة يابانية مشهورة",
            "مدينة زحمة ولوحات",
            "مدينة زحمة وأنوار"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Shibuya_Crossing",
              "quote": "is a scramble crossing in Shibuya, Tokyo, Japan."
            }
          ],
          "pictureShows": "the crowd on the wide crossing from above",
          "pictureHides": [
            "a sign, caption or flag that names the city, state or region",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "lan-terracotta-army",
          "variant": "country",
          "difficulty": "medium",
          "brief": "جيش التيراكوتا آلاف التماثيل من الطين في الصين. لازم يبان في الصورة: the rows of clay soldiers؛ وما يبان: a sign, caption or flag that names the country",
          "subject": [
            "جيش التيراكوتا",
            "Terracotta Army"
          ],
          "prompt": "جيش التيراكوتا في أي دولة؟",
          "options": [
            "الصين",
            "اليابان",
            "منغوليا",
            "كوريا"
          ],
          "reasons": [
            "بلد الساموراي",
            "بلد المحاربين القدامى",
            "بلد قصور قديمة"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Terracotta_Army",
              "quote": "The Terracotta Army is a collection of terracotta sculptures depicting the armies of Qin Shi Huang, the first emperor of China."
            }
          ],
          "pictureShows": "the rows of clay soldiers",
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
      "description": "رقم مشهور عن دولة أو شي فيها، يقدر اللاعب يقرّب له بدون ما يحفظه. المؤشر ووحدته من القائمة. كل سؤال من القائمة بالحرف (content-sources/world/east-asia/numbers.json)، وممنوع أي سؤال من برا القائمة.",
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
          "capacity": 4
        },
        {
          "key": "landmark",
          "name": "كم في المعلم؟",
          "brief": "طول معلم مشهور، أو عدد شي فيه.",
          "capacity": 4
        },
        {
          "key": "record",
          "name": "رقم قياسي",
          "brief": "رقم مشهور لأنه الأعلى أو الأكثر.",
          "capacity": 1
        }
      ],
      "capacity": 9,
      "bank": [
        {
          "key": "num-my-petronas",
          "variant": "landmark",
          "difficulty": "easy",
          "brief": "طول أبراج بتروناس في كوالالمبور 452 متر.",
          "subject": [
            "أبراج بتروناس",
            "Petronas Towers"
          ],
          "prompt": "كم متر طول أبراج بتروناس؟",
          "correctValue": 452,
          "slider": {
            "mode": "numeric-range",
            "min": 300,
            "max": 900,
            "step": 4,
            "unit": "متر"
          },
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Petronas_Towers",
              "quote": "Architectural451.9 m (1,483 ft)"
            },
            {
              "source": "The Skyscraper Center",
              "url": "https://www.skyscrapercenter.com/building/petronas-twin-tower-1/149",
              "quote": "451.9 m / 1,483 ft"
            }
          ],
          "tags": [
            "unit:متر"
          ]
        },
        {
          "key": "num-jp-fuji",
          "variant": "landmark",
          "difficulty": "medium",
          "brief": "ارتفاع جبل فوجي في اليابان 3776 متر.",
          "subject": [
            "جبل فوجي",
            "Mount Fuji"
          ],
          "prompt": "كم متر ارتفاع جبل فوجي؟",
          "correctValue": 3776,
          "slider": {
            "mode": "numeric-range",
            "min": 0,
            "max": 4800,
            "step": 32,
            "unit": "متر"
          },
          "readings": [
            {
              "source": "CIA World Factbook archive: Japan",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/east-n-southeast-asia/ja.json",
              "quote": "Mount Fuji 3,776 m"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Mount_Fuji",
              "quote": "with a summit elevation of 3,776.24 m"
            }
          ],
          "tags": [
            "unit:متر",
            "place:جبل فوجي",
            "pair:lin-jp-fuji-height+num-jp-fuji"
          ]
        },
        {
          "key": "num-cn-neighbours",
          "variant": "count",
          "difficulty": "medium",
          "brief": "الصين لها حدود مع 14 دولة.",
          "subject": [
            "الصين",
            "China"
          ],
          "prompt": "كم دولة لها حدود مع الصين؟",
          "correctValue": 14,
          "slider": {
            "mode": "numeric-range",
            "min": 0,
            "max": 50,
            "step": 1,
            "unit": "دولة",
            "unitPlural": "دول"
          },
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Borders_of_China",
              "quote": "shares land borders with 14 countries"
            },
            {
              "source": "CIA World Factbook archive: China",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/east-n-southeast-asia/ch.json",
              "quote": "Afghanistan 91 km; Bhutan 477 km; Burma 2,129 km; India 2,659 km; Kazakhstan 1,765 km; North Korea 1,352 km; Kyrgyzstan 1,063 km; Laos 475 km; Mongolia 4,630 km; Nepal 1,389 km; Pakistan 438 km; Russia (northeast) 4,133 km and Russia (northwest) 46 km; Tajikistan 477 km; Vietnam 1,297 km"
            }
          ]
        },
        {
          "key": "num-ph-islands",
          "variant": "count",
          "difficulty": "easy",
          "brief": "في الفلبين 7641 جزيرة، والخط يقرّبها إلى 7640.",
          "subject": [
            "الفلبين",
            "Philippines"
          ],
          "prompt": "كم جزيرة في الفلبين؟",
          "correctValue": 7640,
          "slider": {
            "mode": "numeric-range",
            "min": 5000,
            "max": 13000,
            "step": 40,
            "unit": "جزيرة"
          },
          "readings": [
            {
              "source": "CIA World Factbook archive: Philippines",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/east-n-southeast-asia/rp.json",
              "quote": "increased the number of islands to 7,641"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Philippines",
              "quote": "an archipelago of approximately 7,641 islands"
            }
          ]
        },
        {
          "key": "num-sg-rain-vortex",
          "variant": "landmark",
          "difficulty": "easy",
          "brief": "ارتفاع الشلال الداخلي في مطار سنغافورة 40 متر.",
          "subject": [
            "مطار سنغافورة",
            "Rain Vortex"
          ],
          "prompt": "كم متر ارتفاع شلال مطار سنغافورة؟",
          "correctValue": 40,
          "slider": {
            "mode": "numeric-range",
            "min": 10,
            "max": 50,
            "step": 1,
            "unit": "متر",
            "unitPlural": "أمتار"
          },
          "readings": [
            {
              "source": "Jewel Changi Airport",
              "url": "https://www.jewelchangiairport.com/en/attractions/rain-vortex.html",
              "quote": "Flowing 40 metres down to the basement"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Jewel_Changi_Airport",
              "quote": "standing at 40 metres (130 ft) high"
            }
          ],
          "tags": [
            "unit:متر"
          ]
        },
        {
          "key": "num-my-batu-steps",
          "variant": "landmark",
          "difficulty": "medium",
          "brief": "سلم كهوف باتو في ماليزيا فيه 272 درجة.",
          "subject": [
            "كهوف باتو",
            "Batu Caves"
          ],
          "prompt": "كم درجة في سلم كهوف باتو بماليزيا؟",
          "correctValue": 272,
          "slider": {
            "mode": "numeric-range",
            "min": 100,
            "max": 340,
            "step": 2,
            "unit": "درجة"
          },
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Batu_Caves",
              "quote": "272 concrete steps were constructed"
            },
            {
              "source": "Wikipedia (de)",
              "url": "https://de.wikipedia.org/wiki/Batu-H%C3%B6hlen",
              "quote": "272 steile Treppenstufen führen vom Vorplatz hinauf"
            }
          ]
        },
        {
          "key": "num-jp-shinkansen-speed",
          "variant": "record",
          "difficulty": "medium",
          "brief": "أعلى سرعة لقطار اليابان السريع «شينكانسن» 320 كيلو بالساعة.",
          "subject": [
            "قطار اليابان السريع",
            "Shinkansen"
          ],
          "prompt": "كم أعلى سرعة لقطار اليابان السريع؟",
          "correctValue": 320,
          "slider": {
            "mode": "numeric-range",
            "min": 100,
            "max": 400,
            "step": 5,
            "unit": "كيلو بالساعة"
          },
          "readings": [
            {
              "source": "Japan Guide",
              "url": "https://www.japan-guide.com/e/e2018.html",
              "quote": "Running at speeds of up to 320 km/h"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Shinkansen",
              "quote": "Shinkansen trains run regularly at speeds up to 320 km/h"
            }
          ]
        },
        {
          "key": "num-cn-flag-stars",
          "variant": "count",
          "difficulty": "easy",
          "brief": "في علم الصين 5 نجوم، وحدة كبيرة وأربع صغار.",
          "subject": [
            "علم الصين",
            "Flag of China"
          ],
          "prompt": "كم نجمة في علم الصين؟",
          "correctValue": 5,
          "slider": {
            "mode": "numeric-range",
            "min": 0,
            "max": 40,
            "step": 1,
            "unit": "نجمة",
            "unitPlural": "نجوم"
          },
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Flag_of_China",
              "quote": "a Chinese red field with five golden stars"
            },
            {
              "source": "CIA World Factbook archive: China",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/east-n-southeast-asia/ch.json",
              "quote": "red with a large five-pointed yellow star and four smaller ones"
            }
          ]
        },
        {
          "key": "num-my-flag-stripes",
          "variant": "count",
          "difficulty": "medium",
          "brief": "في علم ماليزيا 14 خط، وعلم أمريكا 13.",
          "subject": [
            "علم ماليزيا",
            "Flag of Malaysia"
          ],
          "prompt": "كم خط في علم ماليزيا؟",
          "correctValue": 14,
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
              "source": "CIA World Factbook archive: Malaysia",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/east-n-southeast-asia/my.json",
              "quote": "14 equal horizontal stripes of red alternating with white"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Flag_of_Malaysia",
              "quote": "Fourteen horizontal stripes alternating red and white"
            }
          ],
          "tags": [
            "pair:num-my-flag-stripes+num-us-flag-stripes"
          ]
        }
      ]
    },
    {
      "familyKey": "country-line",
      "name": "على الخط",
      "description": "شي بين طرفين يعرفهم الكل: دولة بين دولتين بالمساحة، أو معلم بين معلمين بالعمر، أو مكان بين مكانين بالطريق أو بالارتفاع. ما يبان على الخط أي رقم، والكشف يقول الجواب بالكلام. كل سؤال من القائمة بالحرف (content-sources/world/east-asia/line.json)، وممنوع أي سؤال من برا القائمة.",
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
          "capacity": 3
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
          "key": "lin-jp-fuji-height",
          "variant": "height",
          "difficulty": "medium",
          "brief": "جبل فوجي ارتفاعه 3776 متر. (3776 - 3000) / (8849 - 3000) = 13%",
          "subject": [
            "جبل فوجي",
            "Mount Fuji"
          ],
          "prompt": "وين يجي جبل فوجي بالارتفاع بين السودة وإفرست؟",
          "correctValue": 13,
          "slider": {
            "mode": "between-anchors",
            "min": 0,
            "max": 100,
            "step": 1,
            "leftAnchor": "السودة",
            "rightAnchor": "إفرست"
          },
          "answerLabel": "فوجي 3776 متر، والسودة حول 3000",
          "readings": [
            {
              "source": "CIA World Factbook archive: Japan, Elevation",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/east-n-southeast-asia/ja.json",
              "quote": "Mount Fuji 3,776 m"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Mount_Fuji",
              "quote": "with a summit elevation of 3,776.24 m"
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
            "place:جبل فوجي",
            "pair:lin-jp-fuji-height+lin-mont-blanc-height",
            "pair:lin-jp-fuji-height+lin-sa-soudah-height",
            "pair:lin-jp-fuji-height+num-jp-fuji"
          ]
        },
        {
          "key": "lin-id-area",
          "variant": "area",
          "difficulty": "medium",
          "brief": "إندونيسيا مساحتها 1.9 مليون كيلو مربع. (1,904,569 - 760) / (2,149,690 - 760) = 89%",
          "subject": [
            "إندونيسيا",
            "Indonesia"
          ],
          "prompt": "وين تجي إندونيسيا بالمساحة بين البحرين والسعودية؟",
          "correctValue": 89,
          "slider": {
            "mode": "between-anchors",
            "min": 0,
            "max": 100,
            "step": 1,
            "leftAnchor": "البحرين",
            "rightAnchor": "السعودية"
          },
          "answerLabel": "إندونيسيا 89% من مساحة السعودية",
          "readings": [
            {
              "source": "CIA World Factbook archive: Indonesia, Area",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/east-n-southeast-asia/id.json",
              "quote": "1,904,569 sq km"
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
          "key": "lin-mn-area",
          "variant": "area",
          "difficulty": "medium",
          "brief": "منغوليا مساحتها 1.56 مليون كيلو مربع. (1,564,116 - 760) / (2,149,690 - 760) = 73%",
          "subject": [
            "منغوليا",
            "Mongolia"
          ],
          "prompt": "وين تجي منغوليا بالمساحة بين البحرين والسعودية؟",
          "correctValue": 73,
          "slider": {
            "mode": "between-anchors",
            "min": 0,
            "max": 100,
            "step": 1,
            "leftAnchor": "البحرين",
            "rightAnchor": "السعودية"
          },
          "answerLabel": "منغوليا قد مصر مرة ونص",
          "readings": [
            {
              "source": "CIA World Factbook archive: Mongolia, Area",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/east-n-southeast-asia/mg.json",
              "quote": "1,564,116 sq km"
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
          "key": "lin-kr-area",
          "variant": "area",
          "difficulty": "medium",
          "brief": "كوريا الجنوبية مساحتها 100 ألف كيلو مربع تقريبًا. (99,720 - 17,818) / (309,500 - 17,818) = 28%",
          "subject": [
            "كوريا الجنوبية",
            "South Korea"
          ],
          "prompt": "وين تجي كوريا الجنوبية بالمساحة بين الكويت وعُمان؟",
          "correctValue": 28,
          "slider": {
            "mode": "between-anchors",
            "min": 0,
            "max": 100,
            "step": 1,
            "leftAnchor": "الكويت",
            "rightAnchor": "عُمان"
          },
          "answerLabel": "عُمان قد كوريا الجنوبية 3 مرات",
          "readings": [
            {
              "source": "CIA World Factbook archive: South Korea, Area",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/east-n-southeast-asia/ks.json",
              "quote": "99,720 sq km"
            },
            {
              "source": "CIA World Factbook archive: Kuwait, Area",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/middle-east/ku.json",
              "quote": "17,818 sq km"
            },
            {
              "source": "CIA World Factbook archive: Oman, Area",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/middle-east/mu.json",
              "quote": "309,500 sq km"
            }
          ],
          "tags": [
            "ends:الكويت|عُمان"
          ]
        },
        {
          "key": "lin-jp-shinkansen-age",
          "variant": "age",
          "difficulty": "medium",
          "brief": "قطار اليابان السريع بدأ سنة 1964. (1964 - 1889) / (2010 - 1889) = 62%",
          "subject": [
            "قطار اليابان السريع",
            "Shinkansen"
          ],
          "prompt": "وين يجي قطار اليابان السريع بالعمر؟",
          "correctValue": 62,
          "slider": {
            "mode": "between-anchors",
            "min": 0,
            "max": 100,
            "step": 1,
            "leftAnchor": "برج إيفل",
            "rightAnchor": "برج خليفة"
          },
          "answerLabel": "أول رحلة سنة 1964",
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Shinkansen",
              "quote": "The Tōkaidō Shinkansen began service on 1 October 1964"
            },
            {
              "source": "Wikipedia (de)",
              "url": "https://de.wikipedia.org/wiki/Shinkansen",
              "quote": "wurde am 1. Oktober 1964 zwischen der Hauptstadt Tokio und Osaka eröffnet"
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
            "pair:lin-us-empire-state-age+lin-jp-shinkansen-age",
            "pair:lin-us-subway-age+lin-jp-shinkansen-age"
          ]
        },
        {
          "key": "lin-cn-forbidden-city-age",
          "variant": "age",
          "difficulty": "medium",
          "brief": "المدينة المحرمة في بكين بدأ بناؤها سنة 1406. (1406 + 2600) / (2010 + 2600) = 87%",
          "subject": [
            "المدينة المحرمة",
            "Forbidden City"
          ],
          "prompt": "وين تجي المدينة المحرمة بالعمر؟",
          "correctValue": 87,
          "slider": {
            "mode": "between-anchors",
            "min": 0,
            "max": 100,
            "step": 1,
            "leftAnchor": "الأهرامات",
            "rightAnchor": "برج خليفة"
          },
          "answerLabel": "بدأ بناؤها سنة 1406، بعد برج بيزا",
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Forbidden_City",
              "quote": "Established1406–1420"
            },
            {
              "source": "Wikipedia (de)",
              "url": "https://de.wikipedia.org/wiki/Verbotene_Stadt",
              "quote": "begann 1406 mit dem Bau der Verbotenen Stadt"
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
            "place:المدينة المحرمة",
            "pair:lin-it-colosseum-age+lin-cn-forbidden-city-age"
          ]
        },
        {
          "key": "lin-my-melaka-road",
          "variant": "road",
          "difficulty": "medium",
          "brief": "ملقا على طريق كوالالمبور سنغافورة. المسافتين 143 و238 كيلو. 143 / 381 = 37%",
          "subject": [
            "ملقا",
            "Malacca"
          ],
          "prompt": "وين تجي ملقا على طريق كوالالمبور سنغافورة؟",
          "correctValue": 37,
          "slider": {
            "mode": "between-anchors",
            "min": 0,
            "max": 100,
            "step": 1,
            "leftAnchor": "كوالالمبور",
            "rightAnchor": "سنغافورة"
          },
          "answerLabel": "ملقا تبعد 143 كيلو عن كوالالمبور",
          "readings": [
            {
              "source": "OpenStreetMap routing (OSRM), left end to the place",
              "url": "https://router.project-osrm.org/route/v1/driving/101.69,3.14;102.25,2.19;103.85,1.29?overview=false",
              "quote": "\"distance\":142941"
            },
            {
              "source": "OpenStreetMap routing (OSRM), the place to the right end",
              "url": "https://router.project-osrm.org/route/v1/driving/101.69,3.14;102.25,2.19;103.85,1.29?overview=false",
              "quote": "\"distance\":238324.8"
            },
            {
              "source": "OpenStreetMap routing (OSRM), whole road",
              "url": "https://router.project-osrm.org/route/v1/driving/101.69,3.14;102.25,2.19;103.85,1.29?overview=false",
              "quote": "\"distance\":381265.8"
            }
          ],
          "tags": [
            "ends:كوالالمبور|سنغافورة"
          ]
        }
      ]
    },
    {
      "familyKey": "country-colour-recall",
      "name": "تذكّر اللون",
      "description": "صورة حقيقية لشي لونه مشهور في البلد. تنعرض بالألوان 3 ثواني ثم تصير أبيض وأسود، واللاعب يختار درجة اللون. المحرك يجيب الصورة ويقيس اللون منها. الجزء اللي ينقاس مكتوب في آخر سطر السؤال: انسخه مثل ما هو في `colourTargetPart`. وممنوع اسم اللون في السؤال وفي وصف الصورة. بس الأماكن والأشياء اللي يعرفها الكل، ولون القطعة المطلوبة واحد وواضح. كل سؤال من القائمة بالحرف (content-sources/world/east-asia/colour.json)، وممنوع أي سؤال من برا القائمة.",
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
          "key": "nature",
          "name": "لون من الطبيعة",
          "brief": "لون موية أو رمل أو زهور مشهورة في البلد.",
          "capacity": 3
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
          "key": "col-th-bangkok-taxi",
          "variant": "ride",
          "difficulty": "easy",
          "brief": "تاكسي بانكوك في تايلند مشهور باللون الوردي. الجزء اللي ينقاس لونه (colourTargetPart): the painted body of the taxi — هيكل التاكسي",
          "subject": [
            "بانكوك",
            "Bangkok"
          ],
          "prompt": "تذكّر لون تاكسي بانكوك",
          "readings": [
            {
              "source": "Wikimedia Commons",
              "url": "https://commons.wikimedia.org/wiki/File:Pink_Bangkok_taxi.jpg",
              "quote": "a pink taxi in Bangkok"
            }
          ],
          "colourTargetPart": "the painted body of the taxi — هيكل التاكسي",
          "pictureShows": "one taxi, whole, in daylight",
          "pictureHides": [
            "other coloured taxis, readable plates or faces",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "col-hk-taxi",
          "variant": "ride",
          "difficulty": "medium",
          "brief": "تاكسي هونغ كونغ في وسط المدينة أحمر. الجزء اللي ينقاس لونه (colourTargetPart): the painted body of the taxi, not the roof — هيكل التاكسي",
          "subject": [
            "هونغ كونغ",
            "Hong Kong"
          ],
          "prompt": "تذكّر لون تاكسي هونغ كونغ",
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Taxis_by_country",
              "quote": "The red taxi serves throughout Hong Kong Island and Kowloon."
            }
          ],
          "colourTargetPart": "the painted body of the taxi, not the roof — هيكل التاكسي",
          "pictureShows": "one city taxi with a white roof, whole, by day",
          "pictureHides": [
            "the green or blue taxis of the outer districts, readable plates or faces",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "col-my-malacca-square",
          "variant": "building",
          "difficulty": "medium",
          "brief": "مباني الساحة القديمة في ملقا في ماليزيا حمرا. الجزء اللي ينقاس لونه (colourTargetPart): the painted walls of the old Dutch building — جدران المبنى",
          "subject": [
            "ملقا",
            "Malacca"
          ],
          "prompt": "تذكّر لون مباني ساحة ملقا في ماليزيا",
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Stadthuys",
              "quote": "The Stadthuys is known for its red exterior and nearby red clocktower."
            }
          ],
          "colourTargetPart": "the painted walls of the old Dutch building — جدران المبنى",
          "pictureShows": "the long old town hall front, by day",
          "pictureHides": [
            "the church as the subject, decorated trishaws in front, readable signs",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "col-cn-new-year-lanterns",
          "variant": "thing",
          "difficulty": "easy",
          "brief": "فوانيس السنة الصينية حمرا. الجزء اللي ينقاس لونه (colourTargetPart): the round lanterns — الفوانيس",
          "subject": [
            "السنة الصينية",
            "Chinese New Year"
          ],
          "prompt": "تذكّر لون فوانيس السنة الصينية",
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Chinese_New_Year",
              "quote": "hung red lanterns and spring scrolls on windows and doors"
            }
          ],
          "colourTargetPart": "the round lanterns — الفوانيس",
          "pictureShows": "many round lanterns hanging, filling much of the picture",
          "pictureHides": [
            "a temple or shrine, lanterns of mixed colours, readable signs",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "col-id-ijen-lake",
          "variant": "nature",
          "difficulty": "medium",
          "brief": "بحيرة بركان إيجن في إندونيسيا لونها فيروزي. الجزء اللي ينقاس لونه (colourTargetPart): the water of the crater lake — موية البحيرة",
          "subject": [
            "إيجن",
            "Ijen"
          ],
          "prompt": "تذكّر لون بحيرة بركان إيجن في إندونيسيا",
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Ijen",
              "quote": "a one-kilometre-wide (0.62 mi) turquoise-coloured acidic crater lake"
            }
          ],
          "colourTargetPart": "the water of the crater lake — موية البحيرة",
          "pictureShows": "the crater lake from above by day, water filling a good part of the picture",
          "pictureHides": [
            "the night fire, heavy smoke over the water, workers close up",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "col-jp-tokyo-tower",
          "variant": "building",
          "difficulty": "medium",
          "brief": "برج طوكيو برتقالي وأبيض. الجزء اللي ينقاس لونه (colourTargetPart): the coloured steel of the tower, not its white parts — حديد البرج",
          "subject": [
            "برج طوكيو",
            "Tokyo Tower"
          ],
          "prompt": "تذكّر لون برج طوكيو",
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Tokyo_Tower",
              "quote": "is painted white and international orange"
            }
          ],
          "colourTargetPart": "the coloured steel of the tower, not its white parts — حديد البرج",
          "pictureShows": "the steel tower close enough to fill much of the picture, by day",
          "pictureHides": [
            "night lighting, the grey Tokyo Skytree",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "col-jp-furano-fields",
          "variant": "nature",
          "difficulty": "medium",
          "brief": "حقول الخزامى في فورانو في اليابان بنفسجية بالصيف. الجزء اللي ينقاس لونه (colourTargetPart): the flowering lavender rows — صفوف الزهور",
          "subject": [
            "فورانو",
            "Furano"
          ],
          "prompt": "تذكّر لون حقول فورانو في اليابان",
          "readings": [
            {
              "source": "Wikivoyage",
              "url": "https://en.wikivoyage.org/wiki/Furano",
              "quote": "the Furano Basin has become more and more famous for its summertime lavender fields"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Lavandula_angustifolia",
              "quote": "The flowers are typically purple (lavender-coloured)"
            }
          ],
          "colourTargetPart": "the flowering lavender rows — صفوف الزهور",
          "pictureShows": "lavender in bloom filling at least half of the picture, by day",
          "pictureHides": [
            "the striped field of many colours, people posing",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "col-jp-hitachi-hill",
          "variant": "nature",
          "difficulty": "medium",
          "brief": "زهور تلة هيتاشي في اليابان زرقا بالربيع. الجزء اللي ينقاس لونه (colourTargetPart): the flowers covering the hill — الزهور",
          "subject": [
            "هيتاشي",
            "Hitachi"
          ],
          "prompt": "تذكّر لون زهور تلة هيتاشي في اليابان",
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Hitachi_Seaside_Park",
              "quote": "the blooming of 4.5 million of the translucent-petaled blue flowers in the spring"
            }
          ],
          "colourTargetPart": "the flowers covering the hill — الزهور",
          "pictureShows": "the hill covered in flowers, flowers larger than the sky",
          "pictureHides": [
            "the red autumn bushes, tulips, crowds close up",
            "the flag of Saudi Arabia"
          ]
        }
      ]
    },
    {
      "familyKey": "word-meaning",
      "name": "عندهم وش معناها؟",
      "description": "كلمة نعرفها، ومعناها عندهم غير. الخيارات الغلط منها معناها عندنا، ولكل واحد سبب يغري. كل سؤال من القائمة بالحرف (content-sources/world/east-asia/meanings.json)، وممنوع أي سؤال من برا القائمة.",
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
          "key": "mean-my-makan",
          "variant": "foreign-word",
          "difficulty": "medium",
          "brief": "«ماكان» في ماليزيا معناها «أكل».",
          "subject": [
            "ماكان",
            "makan"
          ],
          "prompt": "في ماليزيا، وش معنى «ماكان»؟",
          "options": [
            "أكل",
            "موقع",
            "نوم",
            "سفر"
          ],
          "reasons": [
            "تنسمع مثل «مكان»",
            "كلمة تحتاجها في السفر",
            "كلمة تحتاجها في السفر"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/makan",
              "quote": "(ambitransitive, literally) to eat"
            },
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/makan",
              "quote": "Malay"
            }
          ]
        },
        {
          "key": "mean-my-ayam",
          "variant": "foreign-word",
          "difficulty": "easy",
          "brief": "«أيام» في ماليزيا معناها «دجاج».",
          "subject": [
            "أيام",
            "ayam"
          ],
          "prompt": "في ماليزيا، وش معنى «أيام»؟",
          "options": [
            "دجاج",
            "أسابيع",
            "سمك",
            "رز"
          ],
          "reasons": [
            "أيام عندنا وقت",
            "أكل بعد",
            "أكل بعد"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/ayam",
              "quote": "chicken, a domesticated subspecies of red junglefowl"
            },
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/ayam",
              "quote": "Malay"
            }
          ]
        },
        {
          "key": "mean-id-abu-abu",
          "variant": "foreign-word",
          "difficulty": "hard",
          "brief": "«أبو أبو» في إندونيسيا معناها «رمادي».",
          "subject": [
            "أبو أبو",
            "abu-abu"
          ],
          "prompt": "في إندونيسيا، وش معنى «أبو أبو»؟",
          "options": [
            "رمادي",
            "جد",
            "أصفر",
            "توأم"
          ],
          "reasons": [
            "أبو الأبو جد",
            "لون بعد",
            "الكلمة مكررة مرتين"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/abu-abu",
              "quote": "abu-abu grey (colour) Synonym: kelabu"
            },
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/abu-abu",
              "quote": "Indonesian"
            }
          ]
        },
        {
          "key": "mean-jp-hai",
          "variant": "foreign-word",
          "difficulty": "easy",
          "brief": "«هاي» في اليابان معناها «نعم».",
          "subject": [
            "هاي",
            "hai はい"
          ],
          "prompt": "في اليابان، وش معنى «هاي»؟",
          "options": [
            "نعم",
            "أهلًا",
            "لا",
            "شكرًا"
          ],
          "reasons": [
            "هاي بالإنجليزي أهلًا",
            "رد قصير بعد",
            "كلمة تنقال كثير"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%E3%81%AF%E3%81%84",
              "quote": "はい • (hai) [from 1774] yes; okay"
            },
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%E3%81%AF%E3%81%84",
              "quote": "Japanese"
            }
          ]
        },
        {
          "key": "mean-jp-hana",
          "variant": "foreign-word",
          "difficulty": "medium",
          "brief": "«هنا» في اليابان معناها «وردة».",
          "subject": [
            "هنا",
            "hana 花"
          ],
          "prompt": "في اليابان، وش معنى «هنا»؟",
          "options": [
            "وردة",
            "بيت",
            "قريب",
            "بنت"
          ],
          "reasons": [
            "مكان نشير له",
            "هنا يعني قريب",
            "هنا اسم بنت"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%E8%8A%B1",
              "quote": "花(はな) • (hana) flower"
            },
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%E8%8A%B1",
              "quote": "Japanese"
            }
          ]
        },
        {
          "key": "mean-jp-umi",
          "variant": "foreign-word",
          "difficulty": "medium",
          "brief": "«أومي» في اليابان معناها «بحر».",
          "subject": [
            "أومي",
            "umi 海"
          ],
          "prompt": "في اليابان، وش معنى «أومي»؟",
          "options": [
            "بحر",
            "والدة",
            "جبل",
            "سما"
          ],
          "reasons": [
            "تنسمع مثل «أمي»",
            "طبيعة بعد",
            "طبيعة بعد"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%E6%B5%B7",
              "quote": "海(うみ) • (umi) a sea, an ocean"
            },
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%E6%B5%B7",
              "quote": "Japanese"
            }
          ]
        },
        {
          "key": "mean-kr-bap",
          "variant": "foreign-word",
          "difficulty": "medium",
          "brief": "«باب» في كوريا الجنوبية معناها «رز».",
          "subject": [
            "باب",
            "bap 밥"
          ],
          "prompt": "في كوريا الجنوبية، وش معنى «باب»؟",
          "options": [
            "رز",
            "شباك",
            "بيت",
            "شاي"
          ],
          "reasons": [
            "قريب من الباب",
            "البيت له باب",
            "على سفرتهم بعد"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%EB%B0%A5",
              "quote": "밥 • (bap) cooked rice"
            },
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%EB%B0%A5",
              "quote": "Korean"
            }
          ]
        },
        {
          "key": "mean-kr-mul",
          "variant": "foreign-word",
          "difficulty": "medium",
          "brief": "«مول» في كوريا الجنوبية معناها «موية».",
          "subject": [
            "مول",
            "mul 물"
          ],
          "prompt": "في كوريا الجنوبية، وش معنى «مول»؟",
          "options": [
            "موية",
            "سوق",
            "فندق",
            "ملح"
          ],
          "reasons": [
            "المول عندنا سوق",
            "مكان كبير بعد",
            "على السفرة بعد"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%EB%AC%BC",
              "quote": "물 • (mul) water"
            },
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%EB%AC%BC",
              "quote": "Korean"
            }
          ]
        }
      ]
    },
    {
      "familyKey": "own-name",
      "name": "اسم الدولة عند أهلها",
      "description": "الاسم اللي أهل الدولة يسمّون فيه بلدهم، واللاعب يختار الدولة. كل سؤال من القائمة بالحرف (content-sources/world/east-asia/own-names.json)، وممنوع أي سؤال من برا القائمة.",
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
          "capacity": 4
        }
      ],
      "capacity": 4,
      "bank": [
        {
          "key": "own-nihon",
          "variant": "own-name",
          "difficulty": "easy",
          "brief": "أهل اليابان يسمّون بلدهم «نيهون».",
          "subject": [
            "نيهون",
            "اليابان",
            "Nihon"
          ],
          "prompt": "مين يسمّون بلدهم «نيهون»؟",
          "options": [
            "اليابان",
            "الصين",
            "كوريا الجنوبية",
            "فيتنام"
          ],
          "reasons": [
            "كتابتهم قريبة",
            "جارة اليابان",
            "اسم آسيوي بعد"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Names_of_Japan",
              "quote": "The Japanese names for Japan are Nihon"
            }
          ]
        },
        {
          "key": "own-zhongguo",
          "variant": "own-name",
          "difficulty": "medium",
          "brief": "أهل الصين يسمّون بلدهم «تشونغ غوو».",
          "subject": [
            "تشونغ غوو",
            "الصين",
            "Zhongguo"
          ],
          "prompt": "مين يسمّون بلدهم «تشونغ غوو»؟",
          "options": [
            "الصين",
            "سنغافورة",
            "اليابان",
            "تايلند"
          ],
          "reasons": [
            "ناس كثير فيها أصلهم صيني",
            "جارة الصين",
            "اسم آسيوي بعد"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Names_of_China",
              "quote": "East Asian country known as 中国; 中國; Zhōngguó ('Central State' or 'Middle Kingdom') in Standard Chinese"
            }
          ]
        },
        {
          "key": "own-hanguk",
          "variant": "own-name",
          "difficulty": "medium",
          "brief": "أهل كوريا الجنوبية يسمّون بلدهم «هان غوك».",
          "subject": [
            "هان غوك",
            "كوريا الجنوبية",
            "Hanguk"
          ],
          "prompt": "مين يسمّون بلدهم «هان غوك»؟",
          "options": [
            "كوريا الجنوبية",
            "الصين",
            "تايلند",
            "فيتنام"
          ],
          "reasons": [
            "قومية «الهان» صينية",
            "اسم آسيوي بعد",
            "عاصمتها هانوي"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Names_of_Korea",
              "quote": "Korea is called Chosŏn (조선; 朝鮮) in North Korea, and Hanguk (한국; 韓國) in South Korea"
            }
          ]
        },
        {
          "key": "own-choson",
          "variant": "own-name",
          "difficulty": "hard",
          "brief": "أهل كوريا الشمالية يسمّون بلدهم «تشوسون».",
          "subject": [
            "تشوسون",
            "كوريا الشمالية",
            "Choson"
          ],
          "prompt": "مين يسمّون بلدهم «تشوسون»؟",
          "options": [
            "كوريا الشمالية",
            "الصين",
            "اليابان",
            "منغوليا"
          ],
          "reasons": [
            "جارتها",
            "جارتها من البحر",
            "جارة الصين بعد"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Names_of_Korea",
              "quote": "Korea is called Chosŏn (조선; 朝鮮) in North Korea, and Hanguk (한국; 韓國) in South Korea"
            }
          ]
        }
      ]
    },
    {
      "familyKey": "ride",
      "name": "يتنقلون بإيش؟",
      "description": "وسيلة نقل مشهورة في بلد: وين هي، أو وش اسمها عندهم. كل سؤال من القائمة بالحرف (content-sources/world/east-asia/rides.json)، وممنوع أي سؤال من برا القائمة.",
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
          "capacity": 3
        },
        {
          "key": "ride-name",
          "name": "وش يسمّونها؟",
          "brief": "وسيلة نقل، والجواب اسمها عندهم.",
          "capacity": 1
        }
      ],
      "capacity": 7,
      "bank": [
        {
          "key": "ride-jeepney",
          "variant": "which-country",
          "difficulty": "medium",
          "brief": "الجيبني باص ملوّن مشهور في الفلبين.",
          "subject": [
            "الجيبني",
            "Jeepney"
          ],
          "prompt": "باص «الجيبني» الملوّن مشهور في أي دولة؟",
          "options": [
            "الفلبين",
            "تايلند",
            "إندونيسيا",
            "فيتنام"
          ],
          "reasons": [
            "التوك توك فيها ملوّن بعد",
            "دولة جزر بعد",
            "زحمتها مشهورة بعد"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Jeepney",
              "quote": "serves as the most popular means of public transportation in the Philippines"
            }
          ]
        },
        {
          "key": "ride-shinkansen",
          "variant": "which-country",
          "difficulty": "easy",
          "brief": "شينكانسن هو قطار اليابان السريع.",
          "subject": [
            "شينكانسن",
            "Shinkansen"
          ],
          "prompt": "قطار «شينكانسن» السريع في أي دولة؟",
          "options": [
            "اليابان",
            "الصين",
            "كوريا الجنوبية",
            "تايلند"
          ],
          "reasons": [
            "قطاراتها سريعة بعد",
            "قطارها السريع اسمه KTX",
            "اسم آسيوي بعد"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Shinkansen",
              "quote": "colloquially known in English as the bullet train, is a network of primarily high-speed railway lines in Japan"
            }
          ]
        },
        {
          "key": "ride-maglev",
          "variant": "which-city",
          "difficulty": "hard",
          "brief": "قطار ماقليف في شنغهاي يمشي بالمغناطيس.",
          "subject": [
            "ماقليف",
            "Shanghai maglev"
          ],
          "prompt": "قطار «ماقليف» الطاير بالمغناطيس في أي مدينة؟",
          "options": [
            "شنغهاي",
            "بانكوك",
            "سنغافورة",
            "مانيلا"
          ],
          "reasons": [
            "قطارها معلّق فوق الشارع",
            "مدينة متطورة بعد",
            "مدينة كبيرة بعد"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Shanghai_maglev_train",
              "quote": "is a magnetic levitation train (maglev) line that operates in Shanghai, China"
            }
          ]
        },
        {
          "key": "ride-star-ferry",
          "variant": "which-city",
          "difficulty": "medium",
          "brief": "عبّارة ستار فيري تمشي بين ضفتين في هونغ كونغ.",
          "subject": [
            "Star Ferry",
            "ستار فيري"
          ],
          "prompt": "عبّارة Star Ferry مشهورة في أي مدينة؟",
          "options": [
            "هونغ كونغ",
            "طوكيو",
            "سيول",
            "بكين"
          ],
          "reasons": [
            "مدينة أبراج على البحر",
            "فيها نهر وقوارب",
            "مدينة صينية بعد"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Star_Ferry",
              "quote": "is a passenger ferry service operator and tourist attraction in Hong Kong"
            }
          ]
        },
        {
          "key": "ride-bts-skytrain",
          "variant": "which-city",
          "difficulty": "medium",
          "brief": "قطار BTS المعلّق في بانكوك، ما له علاقة بالفرقة الكورية.",
          "subject": [
            "قطار BTS",
            "BTS Skytrain"
          ],
          "prompt": "قطار BTS المعلّق في أي مدينة؟",
          "options": [
            "بانكوك",
            "سيول",
            "طوكيو",
            "هانوي"
          ],
          "reasons": [
            "فرقة BTS كورية",
            "قطاراتها مشهورة",
            "جارة تايلند بعد"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/BTS_Skytrain",
              "quote": "Elevated rapid transit system in Bangkok, Thailand"
            }
          ]
        },
        {
          "key": "ride-ktx",
          "variant": "which-country",
          "difficulty": "medium",
          "brief": "قطار KTX السريع في كوريا الجنوبية.",
          "subject": [
            "KTX",
            "Korea Train Express"
          ],
          "prompt": "قطار KTX السريع في أي دولة؟",
          "options": [
            "كوريا الجنوبية",
            "اليابان",
            "الصين",
            "ماليزيا"
          ],
          "reasons": [
            "قطارها السريع أشهر",
            "قطاراتها سريعة بعد",
            "دولة آسيوية متطورة بعد"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Korea_Train_Express",
              "quote": "High-speed rail system of South Korea Not to be confused with"
            }
          ]
        },
        {
          "key": "ride-ojek",
          "variant": "ride-name",
          "difficulty": "hard",
          "brief": "تاكسي الدباب في إندونيسيا اسمه أوجيك.",
          "subject": [
            "أوجيك",
            "Ojek"
          ],
          "prompt": "وش يسمّون تاكسي الدباب في إندونيسيا؟",
          "options": [
            "أوجيك",
            "جيبني",
            "ريكشا",
            "توك توك"
          ],
          "reasons": [
            "باص في الفلبين",
            "عربة بثلاث كفرات",
            "عربة بثلاث كفرات"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Motorcycle_taxi",
              "quote": "Gojek Motorcycle taxis, a variation of Ojek, the unlicensed transport in Indonesia"
            }
          ]
        }
      ]
    },
    {
      "familyKey": "what-year",
      "name": "متى صارت؟",
      "description": "سنة افتتاح معلم أو حدث مشهور في البلد يتذكره الناس، بدون حروب ولا سياسة. كل سؤال من القائمة بالحرف (content-sources/world/east-asia/years.json)، وممنوع أي سؤال من برا القائمة.",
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
          "capacity": 4
        },
        {
          "key": "happened",
          "name": "متى صار؟",
          "brief": "سنة حدث مشهور.",
          "capacity": 4
        }
      ],
      "capacity": 8,
      "bank": [
        {
          "key": "year-korea-japan-world-cup",
          "variant": "happened",
          "difficulty": "medium",
          "brief": "كوريا الجنوبية واليابان استضافتا كأس العالم سنة 2002.",
          "subject": [
            "كوريا واليابان",
            "كأس العالم 2002"
          ],
          "prompt": "أي سنة استضافت كوريا واليابان كأس العالم؟",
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
              "url": "https://en.wikipedia.org/wiki/2002_FIFA_World_Cup",
              "quote": "held from 31 May to 30 June 2002 at sites in South Korea and Japan"
            }
          ]
        },
        {
          "key": "year-beijing-olympics",
          "variant": "happened",
          "difficulty": "medium",
          "brief": "بكين استضافت الأولمبياد الصيفي سنة 2008.",
          "subject": [
            "بكين",
            "أولمبياد 2008"
          ],
          "prompt": "أي سنة استضافت بكين الأولمبياد الصيفي؟",
          "correctValue": 2008,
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
              "url": "https://en.wikipedia.org/wiki/2008_Summer_Olympics",
              "quote": "were an international multi-sport event held from 8 to 24 August 2008, in Beijing, China"
            }
          ]
        },
        {
          "key": "year-seoul-olympics",
          "variant": "happened",
          "difficulty": "hard",
          "brief": "سيول استضافت الأولمبياد سنة 1988.",
          "subject": [
            "سيول",
            "أولمبياد 1988"
          ],
          "prompt": "أي سنة استضافت سيول الأولمبياد؟",
          "correctValue": 1988,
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
              "url": "https://en.wikipedia.org/wiki/1988_Summer_Olympics",
              "quote": "were an international multi-sport event held from 17 September to 2 October 1988 in Seoul, South Korea"
            }
          ]
        },
        {
          "key": "year-tokyo-disneyland",
          "variant": "opened",
          "difficulty": "hard",
          "brief": "ديزني لاند طوكيو افتتحت سنة 1983.",
          "subject": [
            "ديزني لاند طوكيو",
            "Tokyo Disneyland"
          ],
          "prompt": "أي سنة افتتحوا ديزني لاند طوكيو؟",
          "correctValue": 1983,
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
              "url": "https://en.wikipedia.org/wiki/Tokyo_Disneyland",
              "quote": "Status Operating Opened April 15, 1983"
            }
          ]
        },
        {
          "key": "year-universal-japan",
          "variant": "opened",
          "difficulty": "medium",
          "brief": "يونيفرسال ستوديوز اليابان افتتحت في أوساكا سنة 2001.",
          "subject": [
            "يونيفرسال أوساكا",
            "Universal Studios Japan"
          ],
          "prompt": "أي سنة افتتحوا يونيفرسال في أوساكا؟",
          "correctValue": 2001,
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
              "url": "https://en.wikipedia.org/wiki/Universal_Studios_Japan",
              "quote": "Status Operating Opened 31 March 2001"
            }
          ]
        },
        {
          "key": "year-shanghai-disneyland",
          "variant": "opened",
          "difficulty": "medium",
          "brief": "ديزني لاند شنغهاي افتتحت سنة 2016.",
          "subject": [
            "ديزني لاند شنغهاي",
            "Shanghai Disneyland"
          ],
          "prompt": "أي سنة افتتحوا ديزني لاند شنغهاي؟",
          "correctValue": 2016,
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
              "url": "https://en.wikipedia.org/wiki/Shanghai_Disneyland",
              "quote": "The park opened on June 16, 2016"
            }
          ]
        },
        {
          "key": "year-tokyo-tower",
          "variant": "opened",
          "difficulty": "hard",
          "brief": "برج طوكيو افتتح سنة 1958.",
          "subject": [
            "برج طوكيو",
            "Tokyo Tower"
          ],
          "prompt": "أي سنة افتتحوا برج طوكيو؟",
          "correctValue": 1958,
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
              "url": "https://en.wikipedia.org/wiki/Tokyo_Tower",
              "quote": "Opening 23 December 1958; 68 years ago"
            }
          ]
        },
        {
          "key": "year-gangnam-style",
          "variant": "happened",
          "difficulty": "easy",
          "brief": "أغنية Gangnam Style نزلت سنة 2012.",
          "subject": [
            "Gangnam Style",
            "PSY"
          ],
          "prompt": "أي سنة نزلت أغنية Gangnam Style الكورية؟",
          "correctValue": 2012,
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
              "url": "https://en.wikipedia.org/wiki/Gangnam_Style",
              "quote": "K-pop song by South Korean singer Psy, released on July 15, 2012"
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
          "capacity": 8
        },
        {
          "key": "country-of-currency",
          "name": "عملة أي دولة؟",
          "brief": "اسم العملة على البطاقة، والجواب أي دولة تستخدمها.",
          "prompt": "عملة أي دولة؟",
          "capacity": 5
        }
      ],
      "capacity": 13,
      "bank": [
        {
          "key": "cur-jp",
          "variant": "currency-of-country",
          "difficulty": "easy",
          "brief": "عملة اليابان: ين ياباني.",
          "subject": [
            "اليابان"
          ],
          "cardText": "اليابان",
          "accepted": [
            "ين",
            "ين ياباني",
            "yen",
            "JPY",
            "يين"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "JAPAN · Yen · JPY"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "ين ياباني"
            }
          ],
          "tags": [
            "currency:ين",
            "country:jp"
          ]
        },
        {
          "key": "cur-cn",
          "variant": "currency-of-country",
          "difficulty": "easy",
          "brief": "عملة الصين: يوان صيني.",
          "subject": [
            "الصين"
          ],
          "cardText": "الصين",
          "accepted": [
            "يوان",
            "يوان صيني",
            "yuan",
            "رنمينبي",
            "RMB",
            "CNY"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "CHINA · Yuan Renminbi · CNY"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "يوان صيني"
            }
          ],
          "tags": [
            "currency:يوان",
            "country:cn"
          ]
        },
        {
          "key": "cur-kr",
          "variant": "currency-of-country",
          "difficulty": "medium",
          "brief": "عملة كوريا الجنوبية: وون كوري.",
          "subject": [
            "كوريا الجنوبية"
          ],
          "cardText": "كوريا الجنوبية",
          "accepted": [
            "وون",
            "وون كوري",
            "won",
            "KRW"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "KOREA (THE REPUBLIC OF) · Won · KRW"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "وون كوريا الجنوبية"
            }
          ],
          "tags": [
            "currency:وون",
            "country:kr"
          ]
        },
        {
          "key": "cur-th",
          "variant": "currency-of-country",
          "difficulty": "medium",
          "brief": "عملة تايلند: بات تايلندي.",
          "subject": [
            "تايلند"
          ],
          "cardText": "تايلند",
          "accepted": [
            "بات",
            "بات تايلاندي",
            "باخت",
            "baht",
            "THB"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "THAILAND · Baht · THB"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "باخت تايلاندي"
            }
          ],
          "tags": [
            "currency:بات",
            "country:th"
          ]
        },
        {
          "key": "cur-my",
          "variant": "currency-of-country",
          "difficulty": "medium",
          "brief": "عملة ماليزيا: رينغيت ماليزي.",
          "subject": [
            "ماليزيا"
          ],
          "cardText": "ماليزيا",
          "accepted": [
            "رينغيت",
            "رينغيت ماليزي",
            "رينقت",
            "رنجت",
            "رينجت",
            "ringgit",
            "MYR"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "MALAYSIA · Malaysian Ringgit · MYR"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "رينغيت ماليزي"
            }
          ],
          "tags": [
            "currency:رينغيت",
            "country:my"
          ]
        },
        {
          "key": "cur-id",
          "variant": "currency-of-country",
          "difficulty": "medium",
          "brief": "عملة إندونيسيا: روبية إندونيسية.",
          "subject": [
            "إندونيسيا"
          ],
          "cardText": "إندونيسيا",
          "accepted": [
            "روبية",
            "روبية إندونيسية",
            "rupee",
            "rupiah",
            "IDR"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "INDONESIA · Rupiah · IDR"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "روبية إندونيسية"
            }
          ],
          "tags": [
            "currency:روبية",
            "country:id"
          ]
        },
        {
          "key": "cur-ph",
          "variant": "currency-of-country",
          "difficulty": "medium",
          "brief": "عملة الفلبين: بيزو فلبيني.",
          "subject": [
            "الفلبين"
          ],
          "cardText": "الفلبين",
          "accepted": [
            "بيزو",
            "بيزو فلبيني",
            "بيسو",
            "peso",
            "PHP"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "PHILIPPINES (THE) · Philippine Peso · PHP"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "بيزو فلبيني"
            }
          ],
          "tags": [
            "currency:بيزو",
            "country:ph"
          ]
        },
        {
          "key": "cur-sg",
          "variant": "currency-of-country",
          "difficulty": "medium",
          "brief": "عملة سنغافورة: دولار سنغافوري.",
          "subject": [
            "سنغافورة"
          ],
          "cardText": "سنغافورة",
          "accepted": [
            "دولار",
            "دولار سنغافوري",
            "dollar",
            "SGD"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "SINGAPORE · Singapore Dollar · SGD"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "دولار سنغافوري"
            }
          ],
          "tags": [
            "currency:دولار",
            "country:sg"
          ]
        },
        {
          "key": "single-yen",
          "variant": "country-of-currency",
          "difficulty": "easy",
          "brief": "دولة عملتها «ين».",
          "subject": [
            "ين"
          ],
          "cardText": "ين",
          "accepted": [
            "اليابان",
            "Japan"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "JAPAN · Yen · JPY"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "ين ياباني"
            }
          ],
          "tags": [
            "currency:ين"
          ]
        },
        {
          "key": "single-yuan",
          "variant": "country-of-currency",
          "difficulty": "easy",
          "brief": "دولة عملتها «يوان».",
          "subject": [
            "يوان"
          ],
          "cardText": "يوان",
          "accepted": [
            "الصين",
            "China"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "CHINA · Yuan Renminbi · CNY"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "يوان صيني"
            }
          ],
          "tags": [
            "currency:يوان"
          ]
        },
        {
          "key": "single-won",
          "variant": "country-of-currency",
          "difficulty": "medium",
          "brief": "دولة عملتها «وون».",
          "subject": [
            "وون"
          ],
          "cardText": "وون",
          "accepted": [
            "كوريا الجنوبية",
            "كوريا الشمالية",
            "كوريا",
            "South Korea",
            "Korea",
            "North Korea"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "KOREA (THE REPUBLIC OF) · Won · KRW"
            },
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "KOREA (THE DEMOCRATIC PEOPLE’S REPUBLIC OF) · North Korean Won · KPW"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "وون كوريا الجنوبية"
            }
          ],
          "tags": [
            "currency:وون"
          ]
        },
        {
          "key": "single-baht",
          "variant": "country-of-currency",
          "difficulty": "medium",
          "brief": "دولة عملتها «بات».",
          "subject": [
            "بات"
          ],
          "cardText": "بات",
          "accepted": [
            "تايلاند",
            "تايلند",
            "Thailand"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "THAILAND · Baht · THB"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "باخت تايلاندي"
            }
          ],
          "tags": [
            "currency:بات"
          ]
        },
        {
          "key": "single-ringgit",
          "variant": "country-of-currency",
          "difficulty": "medium",
          "brief": "دولة عملتها «رينغيت».",
          "subject": [
            "رينغيت"
          ],
          "cardText": "رينغيت",
          "accepted": [
            "ماليزيا",
            "Malaysia"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "MALAYSIA · Malaysian Ringgit · MYR"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "رينغيت ماليزي"
            }
          ],
          "tags": [
            "currency:رينغيت"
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
          "capacity": 11
        }
      ],
      "capacity": 11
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
          "brief": "الياباني والكوري والصيني في جملة ترحيب",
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
