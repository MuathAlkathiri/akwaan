# Scope Knowledge Profile: central-south-asia

## Identity / Boundaries
«وسط وجنوب آسيا». إسطنبول وطرابزون، جورجيا، المالديف، تاج محل، إفرست.
See SCOPE.md for the countries.

## Strong Content Territories
- دولة كاملة تعرفها عائلة سعودية من السفر أو الأكل أو الكورة أو المسلسلات، وفيها معلم واضح للصورة.
- الدول المشهورة جداً تُسأل بمعلم واحد محدد فيها: تركيا، الهند.
- صورة فيها أشياء تنوصف: شكل غريب، ألوان، ناس يسوون شي، أكل، جو.

## Weak / Boring Territories
- مكان ما يعرفه إلا محب جغرافيا.
- منطقة واسعة داخل دولة (صحراء، ساحل، سلسلة جبال): الجواب يا الدولة كلها يا نقطة وحدة.
- صورة عامة (شارع، غابة، شاطئ) ما تفرق عن غيرها.

## Ambiguity Traps
- Kashmir is drawn whole with no line through it (spec §10); no place is taken from it, and a pin there is inside both India and Pakistan.
- Iran is on the map and is not asked until the owner decides.
- Trabzon, Uzungöl and Rize are one pin.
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
  "scope": "world.central-south-asia",
  "families": [
    {
      "familyKey": "traveller-place",
      "name": "مكان المسافر",
      "description": "مكان واحد من قائمة السكوب (content-sources/world/central-south-asia/places.json): دولة كاملة، أو معلم في دولة مشهورة جداً. المحرك يختار المكان. السجل الجاهز (فيه clues) كلامه مكتوب ومصدره معه، وما يُسأل عنه أي موديل. وغيره يكتب له الموديل ثلاث تلميحات من مقالة المكان والكلمات الممنوعة، ولا يختار مكان ولا نقطة. الصورة حقيقية ورخصتها مكتوبة. الزوايا: مكان تعرفه العائلة من السفر أو الأفلام أو المقاطع.",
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
      "capacity": 18
    },
    {
      "familyKey": "country-capital",
      "name": "وش العاصمة؟",
      "description": "سؤال مباشر عن عاصمة دولة معروفة. الخيارات الغلط مدن أشهر من العاصمة أو عواصم قريبة منها، ولكل واحد سبب يغري. صياغة السؤال تتنوّع من سكوب لسكوب. كل سؤال من القائمة بالحرف (content-sources/world/central-south-asia/capitals.json)، وممنوع أي سؤال من برا القائمة.",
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
          "capacity": 5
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
          "key": "cap-tr-ankara",
          "variant": "capital-of",
          "difficulty": "easy",
          "brief": "أنقرة عاصمة تركيا، مو إسطنبول.",
          "subject": [
            "تركيا",
            "Turkey"
          ],
          "prompt": "وش عاصمة تركيا؟",
          "options": [
            "أنقرة",
            "إسطنبول",
            "إزمير",
            "أنطاليا"
          ],
          "reasons": [
            "أشهر مدينة وأكبرها",
            "مدينة كبيرة على البحر",
            "أشهر مدينة سياحية على البحر"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Turkey, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/middle-east/tu.json",
              "quote": "Ankara"
            }
          ]
        },
        {
          "key": "cap-pk-islamabad",
          "variant": "capital-of",
          "difficulty": "easy",
          "brief": "إسلام آباد عاصمة باكستان، مو كراتشي.",
          "subject": [
            "باكستان",
            "Pakistan"
          ],
          "prompt": "وش عاصمة باكستان؟",
          "options": [
            "إسلام آباد",
            "كراتشي",
            "لاهور",
            "بيشاور"
          ],
          "reasons": [
            "أكبر مدينة وأشهرها",
            "ثاني أكبر مدينة",
            "مدينة قديمة معروفة"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Pakistan, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/south-asia/pk.json",
              "quote": "Islamabad"
            }
          ]
        },
        {
          "key": "cap-in-new-delhi",
          "variant": "capital-of",
          "difficulty": "easy",
          "brief": "نيودلهي عاصمة الهند، مو مومباي.",
          "subject": [
            "الهند",
            "India"
          ],
          "prompt": "وش عاصمة الهند؟",
          "options": [
            "نيودلهي",
            "مومباي",
            "كولكاتا",
            "بنغالور"
          ],
          "reasons": [
            "أشهر مدينة وبلد الأفلام",
            "مدينة كبيرة وقديمة",
            "مدينة التقنية"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: India, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/south-asia/in.json",
              "quote": "New Delhi"
            }
          ]
        },
        {
          "key": "cap-az-baku",
          "variant": "which-country",
          "difficulty": "easy",
          "brief": "باكو عاصمة أذربيجان.",
          "subject": [
            "باكو",
            "Baku"
          ],
          "prompt": "باكو عاصمة أي دولة؟",
          "options": [
            "أذربيجان",
            "جورجيا",
            "أرمينيا",
            "أوزبكستان"
          ],
          "reasons": [
            "جارتها، وعاصمتها تبليسي",
            "جارتها، وعاصمتها يريفان",
            "عاصمتها طشقند"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Azerbaijan, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/central-asia/aj.json",
              "quote": "Baku (Baki, Baky)"
            },
            {
              "source": "CIA World Factbook archive: Georgia, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/central-asia/gg.json",
              "quote": "Tbilisi"
            },
            {
              "source": "CIA World Factbook archive: Armenia, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/central-asia/am.json",
              "quote": "Yerevan"
            },
            {
              "source": "CIA World Factbook archive: Uzbekistan, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/central-asia/uz.json",
              "quote": "Tashkent (Toshkent)"
            }
          ],
          "tags": [
            "pair:cap-ge-batumi-not+cap-az-baku",
            "pair:cap-az-baku+lan-flame-towers"
          ]
        },
        {
          "key": "cap-ge-batumi-not",
          "variant": "not-capital",
          "difficulty": "medium",
          "brief": "باتومي مدينة سياحية في جورجيا، والعاصمة تبليسي.",
          "subject": [
            "باتومي",
            "Batumi"
          ],
          "prompt": "وحدة بس مو عاصمة. مين هي؟",
          "options": [
            "باتومي",
            "تبليسي",
            "باكو",
            "سراييفو"
          ],
          "reasons": [
            "عاصمة جورجيا",
            "عاصمة أذربيجان",
            "عاصمة البوسنة"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Batumi",
              "quote": "is the second-largest city of Georgia"
            },
            {
              "source": "CIA World Factbook archive: Georgia, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/central-asia/gg.json",
              "quote": "Tbilisi"
            },
            {
              "source": "CIA World Factbook archive: Azerbaijan, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/central-asia/aj.json",
              "quote": "Baku (Baki, Baky)"
            },
            {
              "source": "CIA World Factbook archive: Bosnia and Herzegovina, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/europe/bk.json",
              "quote": "Sarajevo"
            }
          ],
          "tags": [
            "pair:cap-ge-batumi-not+cap-az-baku",
            "pair:cap-ge-batumi-not+lan-flame-towers"
          ]
        },
        {
          "key": "cap-mv-male",
          "variant": "which-country",
          "difficulty": "medium",
          "brief": "ماليه عاصمة المالديف.",
          "subject": [
            "ماليه",
            "Male"
          ],
          "prompt": "ماليه عاصمة أي دولة؟",
          "options": [
            "المالديف",
            "مالي",
            "ماليزيا",
            "موريشيوس"
          ],
          "reasons": [
            "الاسم نفسه تقريبًا",
            "الاسم يبدأ بنفس الحروف",
            "جزر ثانية في نفس المحيط"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Maldives, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/south-asia/mv.json",
              "quote": "Mal&eacute;"
            },
            {
              "source": "CIA World Factbook archive: Mali, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/africa/ml.json",
              "quote": "Bamako"
            },
            {
              "source": "CIA World Factbook archive: Malaysia, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/east-n-southeast-asia/my.json",
              "quote": "Kuala Lumpur"
            },
            {
              "source": "CIA World Factbook archive: Mauritius, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/africa/mp.json",
              "quote": "Port Louis"
            }
          ]
        },
        {
          "key": "cap-np-kathmandu",
          "variant": "which-country",
          "difficulty": "medium",
          "brief": "كاتماندو عاصمة نيبال.",
          "subject": [
            "كاتماندو",
            "Kathmandu"
          ],
          "prompt": "كاتماندو عاصمة أي دولة؟",
          "options": [
            "نيبال",
            "بوتان",
            "الهند",
            "منغوليا"
          ],
          "reasons": [
            "دولة ثانية في نفس الجبال",
            "جارتها الكبيرة",
            "دولة جبال وبرد في آسيا"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Nepal, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/south-asia/np.json",
              "quote": "Kathmandu"
            },
            {
              "source": "CIA World Factbook archive: Bhutan, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/south-asia/bt.json",
              "quote": "Thimphu"
            },
            {
              "source": "CIA World Factbook archive: India, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/south-asia/in.json",
              "quote": "New Delhi"
            }
          ]
        },
        {
          "key": "cap-uz-tashkent",
          "variant": "capital-of",
          "difficulty": "medium",
          "brief": "طشقند عاصمة أوزبكستان، مو سمرقند.",
          "subject": [
            "أوزبكستان",
            "Uzbekistan"
          ],
          "prompt": "وش عاصمة أوزبكستان؟",
          "options": [
            "طشقند",
            "سمرقند",
            "بخارى",
            "ألماتي"
          ],
          "reasons": [
            "أشهر مدينة تاريخية",
            "مدينة الإمام البخاري",
            "أكبر مدينة في كازاخستان جنبها"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Uzbekistan, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/central-asia/uz.json",
              "quote": "Tashkent (Toshkent)"
            }
          ],
          "tags": [
            "pair:cap-uz-tashkent+lan-registan"
          ]
        },
        {
          "key": "cap-bd-dhaka",
          "variant": "which-country",
          "difficulty": "medium",
          "brief": "دكا عاصمة بنغلاديش.",
          "subject": [
            "دكا",
            "Dhaka"
          ],
          "prompt": "دكا عاصمة أي دولة؟",
          "options": [
            "بنغلاديش",
            "باكستان",
            "الهند",
            "سريلانكا"
          ],
          "reasons": [
            "بلد قريب في الاسم والتاريخ",
            "جارتها الكبيرة",
            "جزيرة جنوب الهند"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Bangladesh, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/south-asia/bg.json",
              "quote": "Dhaka"
            },
            {
              "source": "CIA World Factbook archive: Pakistan, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/south-asia/pk.json",
              "quote": "Islamabad"
            },
            {
              "source": "CIA World Factbook archive: India, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/south-asia/in.json",
              "quote": "New Delhi"
            }
          ]
        },
        {
          "key": "cap-am-yerevan",
          "variant": "which-country",
          "difficulty": "hard",
          "brief": "يريفان عاصمة أرمينيا.",
          "subject": [
            "يريفان",
            "Yerevan"
          ],
          "prompt": "يريفان عاصمة أي دولة؟",
          "options": [
            "أرمينيا",
            "جورجيا",
            "أذربيجان",
            "إيران"
          ],
          "reasons": [
            "جارتها، وعاصمتها تبليسي",
            "جارتها، وعاصمتها باكو",
            "الاسم يشبه اسمها"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Armenia, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/central-asia/am.json",
              "quote": "Yerevan"
            },
            {
              "source": "CIA World Factbook archive: Georgia, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/central-asia/gg.json",
              "quote": "Tbilisi"
            },
            {
              "source": "CIA World Factbook archive: Azerbaijan, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/central-asia/aj.json",
              "quote": "Baku (Baki, Baky)"
            },
            {
              "source": "CIA World Factbook archive: Iran, Capital",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/middle-east/ir.json",
              "quote": "Tehran"
            }
          ]
        }
      ]
    },
    {
      "familyKey": "country-borders",
      "name": "وش حدودها؟",
      "description": "سؤال مباشر عن مكان الدولة: مين جارتها، وعلى أي بحر، وهل هي جزيرة. بدون صورة ولا خريطة. كل سؤال من القائمة بالحرف (content-sources/world/central-south-asia/borders.json)، وممنوع أي سؤال من برا القائمة.",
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
          "key": "longest",
          "name": "أطول حدود",
          "brief": "أطول حدود لدولة، أو بين دولتين.",
          "capacity": 1
        },
        {
          "key": "between",
          "name": "بين دولتين",
          "brief": "دولة تقع بين الدولتين اللي في السؤال.",
          "capacity": 1
        },
        {
          "key": "on-sea",
          "name": "على البحر",
          "brief": "دولة وحدة من الأربع على البحر اللي في السؤال.",
          "capacity": 1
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
      "capacity": 9,
      "bank": [
        {
          "key": "bor-lk-not-india",
          "variant": "no-border",
          "difficulty": "easy",
          "brief": "سريلانكا جزيرة، وما لها حدود برية مع الهند.",
          "subject": [
            "سريلانكا",
            "الهند"
          ],
          "prompt": "أي دولة من هذي ما لها حدود مع الهند؟",
          "options": [
            "سريلانكا",
            "باكستان",
            "نيبال",
            "بنغلاديش"
          ],
          "reasons": [
            "جارة الهند من الغرب",
            "جارة الهند من الشمال",
            "الهند حولها من أغلب الجهات"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Sri Lanka, Location",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/south-asia/ce.json",
              "quote": "Southern Asia, island in the Indian Ocean, south of India"
            },
            {
              "source": "CIA World Factbook archive: India, Border countries",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/south-asia/in.json",
              "quote": "Bangladesh 4,142 km; Bhutan 659 km; Burma 1,468 km; China 2,659 km; Nepal 1,770 km; Pakistan 3,190 km"
            }
          ]
        },
        {
          "key": "bor-np-china-india",
          "variant": "between",
          "difficulty": "easy",
          "brief": "نيبال بين الصين والهند، وفيها أعلى جبال العالم.",
          "subject": [
            "نيبال",
            "Nepal"
          ],
          "prompt": "أي دولة من هذي بين الصين والهند؟",
          "options": [
            "نيبال",
            "بنغلاديش",
            "سريلانكا",
            "تايلند"
          ],
          "reasons": [
            "جارة الهند، مو الصين",
            "جزيرة جنوب الهند",
            "قريبة من الثنتين"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Nepal, Location",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/south-asia/np.json",
              "quote": "Southern Asia, between China and India"
            },
            {
              "source": "CIA World Factbook archive: Nepal, Border countries",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/south-asia/np.json",
              "quote": "China 1,389 km; India 1,770 km"
            }
          ],
          "tags": [
            "pair:bor-np-china-india+bor-cn-nepal"
          ]
        },
        {
          "key": "bor-tr-iraq",
          "variant": "has-border",
          "difficulty": "easy",
          "brief": "تركيا لها حدود مع العراق من الشمال.",
          "subject": [
            "تركيا",
            "العراق"
          ],
          "prompt": "أي دولة من هذي لها حدود مع العراق؟",
          "options": [
            "تركيا",
            "لبنان",
            "أذربيجان",
            "أرمينيا"
          ],
          "reasons": [
            "قريب، وبينهم سوريا",
            "جارة إيران وتركيا، مو العراق",
            "جارة إيران وتركيا، مو العراق"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Iraq, Border countries",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/middle-east/iz.json",
              "quote": "Iran 1,599 km; Jordan 179 km; Kuwait 254 km; Saudi Arabia 811 km; Syria 599 km; Turkey 367 km"
            }
          ],
          "tags": [
            "pair:num-tr-neighbours+bor-tr-iraq"
          ]
        },
        {
          "key": "bor-ge-turkey",
          "variant": "has-border",
          "difficulty": "medium",
          "brief": "جورجيا لها حدود مع تركيا، 273 كيلو.",
          "subject": [
            "جورجيا",
            "تركيا"
          ],
          "prompt": "أي دولة من هذي لها حدود مع تركيا؟",
          "options": [
            "جورجيا",
            "روسيا",
            "رومانيا",
            "لبنان"
          ],
          "reasons": [
            "قبال تركيا على البحر الأسود",
            "على البحر الأسود وفوق بلغاريا",
            "قريب، وبينهم سوريا"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Turkey, Border countries",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/middle-east/tu.json",
              "quote": "Armenia 311 km; Azerbaijan 17 km; Bulgaria 223 km; Georgia 273 km; Greece 192 km; Iran 534 km; Iraq 367 km; Syria 899 km"
            }
          ],
          "tags": [
            "pair:num-tr-neighbours+bor-ge-turkey"
          ]
        },
        {
          "key": "bor-ge-black-sea",
          "variant": "on-sea",
          "difficulty": "medium",
          "brief": "جورجيا على البحر الأسود.",
          "subject": [
            "جورجيا",
            "Georgia"
          ],
          "prompt": "أي دولة من هذي على البحر الأسود؟",
          "options": [
            "جورجيا",
            "أرمينيا",
            "أذربيجان",
            "إيران"
          ],
          "reasons": [
            "جارة جورجيا، وما لها بحر",
            "على بحر قزوين، مو الأسود",
            "على بحر قزوين والخليج"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Georgia, Location",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/central-asia/gg.json",
              "quote": "bordering the Black Sea, between Turkey and Russia"
            },
            {
              "source": "CIA World Factbook archive: Armenia, Coastline",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/central-asia/am.json",
              "quote": "0 km (landlocked)"
            },
            {
              "source": "CIA World Factbook archive: Azerbaijan, Location",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/central-asia/aj.json",
              "quote": "Southwestern Asia, bordering the Caspian Sea, between Iran and Russia, with a small European portion north of the Caucasus range"
            },
            {
              "source": "CIA World Factbook archive: Iran, Location",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/middle-east/ir.json",
              "quote": "Middle East, bordering the Gulf of Oman, the Persian Gulf, and the Caspian Sea, between Iraq and Pakistan"
            }
          ]
        },
        {
          "key": "bor-af-landlocked",
          "variant": "landlocked",
          "difficulty": "medium",
          "brief": "أفغانستان ما لها بحر.",
          "subject": [
            "أفغانستان",
            "Afghanistan"
          ],
          "prompt": "أي دولة من هذي ما لها بحر؟",
          "options": [
            "أفغانستان",
            "باكستان",
            "بنغلاديش",
            "إيران"
          ],
          "reasons": [
            "جارتها، وساحلها على بحر العرب",
            "ساحلها على خليج البنغال",
            "جارتها، ولها بحر من جهتين"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Afghanistan, Coastline",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/south-asia/af.json",
              "quote": "0 km (landlocked)"
            },
            {
              "source": "CIA World Factbook archive: Pakistan, Location",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/south-asia/pk.json",
              "quote": "bordering the Arabian Sea"
            },
            {
              "source": "CIA World Factbook archive: Bangladesh, Location",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/south-asia/bg.json",
              "quote": "Southern Asia, bordering the Bay of Bengal, between Burma and India"
            },
            {
              "source": "CIA World Factbook archive: Iran, Location",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/middle-east/ir.json",
              "quote": "Middle East, bordering the Gulf of Oman, the Persian Gulf, and the Caspian Sea, between Iraq and Pakistan"
            }
          ]
        },
        {
          "key": "bor-pk-iran",
          "variant": "has-border",
          "difficulty": "medium",
          "brief": "باكستان لها حدود مع إيران، 959 كيلو.",
          "subject": [
            "باكستان",
            "إيران"
          ],
          "prompt": "أي دولة من هذي لها حدود مع إيران؟",
          "options": [
            "باكستان",
            "الهند",
            "جورجيا",
            "كازاخستان"
          ],
          "reasons": [
            "بينهم باكستان",
            "قريبة، وبينهم أرمينيا وأذربيجان",
            "قبالها على بحر قزوين"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Iran, Border countries",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/middle-east/ir.json",
              "quote": "Afghanistan 921 km; Armenia 44 km; Azerbaijan 689 km; Iraq 1,599 km; Pakistan 959 km; Turkey 534 km; Turkmenistan 1,148 km"
            }
          ]
        },
        {
          "key": "bor-kz-russia-longest",
          "variant": "longest",
          "difficulty": "medium",
          "brief": "أطول حدود لروسيا مع كازاخستان، 7644 كيلو.",
          "subject": [
            "كازاخستان",
            "روسيا"
          ],
          "prompt": "أطول حدود لروسيا مع أي دولة؟",
          "options": [
            "كازاخستان",
            "الصين",
            "منغوليا",
            "فنلندا"
          ],
          "reasons": [
            "دولة كبيرة، وحدودها أقصر",
            "كلها جنب روسيا، وحدودها أقصر",
            "أول جارة أوروبية تجي في البال"
          ],
          "readings": [
            {
              "source": "CIA World Factbook archive: Russia, Border countries",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/central-asia/rs.json",
              "quote": "Kazakhstan 7,644 km"
            },
            {
              "source": "CIA World Factbook archive: Russia, Border countries",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/central-asia/rs.json",
              "quote": "China (southeast) 4,133 km and China (south) 46 km"
            },
            {
              "source": "CIA World Factbook archive: Russia, Border countries",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/central-asia/rs.json",
              "quote": "Mongolia 3,452 km"
            }
          ]
        },
        {
          "key": "bor-tr-not-caspian",
          "variant": "not-on-sea",
          "difficulty": "medium",
          "brief": "تركيا مو على بحر قزوين، بحورها الأسود وإيجة والمتوسط.",
          "subject": [
            "تركيا",
            "Turkey"
          ],
          "prompt": "أي دولة من هذي مو على بحر قزوين؟",
          "options": [
            "تركيا",
            "إيران",
            "روسيا",
            "أذربيجان"
          ],
          "reasons": [
            "على بحر قزوين من الجنوب، ومشهورة بالخليج",
            "على بحر قزوين من الشمال",
            "عاصمتها باكو على بحر قزوين"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Caspian_Sea",
              "quote": "It is bounded by Kazakhstan to the northeast, Russia to the northwest, Azerbaijan to the southwest, Iran to the south, and Turkmenistan to the southeast."
            },
            {
              "source": "CIA World Factbook archive: Turkey, Location",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/middle-east/tu.json",
              "quote": "Southeastern Europe and Southwestern Asia (that portion of Turkey west of the Bosporus is geographically part of Europe), bordering the Black Sea, between Bulgaria and Georgia, and bordering the Aegean Sea and the Mediterranean Sea, between Greece and Syria"
            }
          ]
        }
      ]
    },
    {
      "familyKey": "country-phrase",
      "name": "جملة من عندهم",
      "description": "كلمة أو جملة مشهورة عن بلد واحد من الخيارات، والسؤال وين يقولونها. بدون سخرية من لهجة ولا من أحد. كل سؤال من القائمة بالحرف (content-sources/world/central-south-asia/phrases.json)، وممنوع أي سؤال من برا القائمة.",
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
          "capacity": 4
        }
      ],
      "capacity": 4,
      "bank": [
        {
          "key": "phr-tr-yok",
          "variant": "who-says",
          "difficulty": "easy",
          "brief": "«يوك» كلمة تركية معناها ما فيه.",
          "subject": [
            "يوك",
            "تركيا"
          ],
          "prompt": "وين يقولون «يوك» يعني «ما فيه»؟",
          "options": [
            "تركيا",
            "جورجيا",
            "باكستان",
            "اليونان"
          ],
          "reasons": [
            "جارة تركيا",
            "كلمات كثيرة مشتركة بينهم",
            "جارة من الجهة الثانية"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/yok",
              "quote": "absent, nonexistent, not there"
            }
          ]
        },
        {
          "key": "phr-tr-tesekkur",
          "variant": "who-says",
          "difficulty": "easy",
          "brief": "«تشكر إدريم» شكرًا بالتركي.",
          "subject": [
            "تشكر إدريم",
            "تركيا"
          ],
          "prompt": "وين يقولون «تشكر إدريم» يعني «شكرًا»؟",
          "options": [
            "تركيا",
            "باكستان",
            "جورجيا",
            "الهند"
          ],
          "reasons": [
            "يقولون «شكريا»",
            "جارة تركيا",
            "يقولون «شكريا» بعد"
          ],
          "readings": [
            {
              "source": "Wikivoyage",
              "url": "https://en.wikivoyage.org/wiki/Turkish_phrasebook",
              "quote": "Teşekkür ederim. (teh shek uer eh der eem)"
            }
          ],
          "tags": [
            "phrase:thanks-or-hello"
          ]
        },
        {
          "key": "phr-ir-kheili-mamnoon",
          "variant": "who-says",
          "difficulty": "medium",
          "brief": "«خيلي ممنون» شكرًا بالفارسي.",
          "subject": [
            "خيلي ممنون",
            "إيران"
          ],
          "prompt": "وين يقولون «خيلي ممنون» يعني «شكرًا»؟",
          "options": [
            "إيران",
            "تركيا",
            "باكستان",
            "الهند"
          ],
          "reasons": [
            "عندهم «ممنون» بعد",
            "لغتهم فيها كلمات فارسية",
            "لغتهم قريبة على السمع"
          ],
          "readings": [
            {
              "source": "Wikivoyage",
              "url": "https://en.wikivoyage.org/wiki/Persian_phrasebook",
              "quote": "xeyli mamnun literally means \"many thanks\" but it's the common way of saying \"thank you\""
            }
          ],
          "tags": [
            "phrase:thanks-or-hello"
          ]
        },
        {
          "key": "phr-ge-gamarjoba",
          "variant": "who-says",
          "difficulty": "medium",
          "brief": "«قمارجوبا» مرحبا بالجورجي.",
          "subject": [
            "قمارجوبا",
            "جورجيا"
          ],
          "prompt": "وين يقولون «قمارجوبا» يعني «مرحبا»؟",
          "options": [
            "جورجيا",
            "أذربيجان",
            "أرمينيا",
            "تركيا"
          ],
          "reasons": [
            "جارة جورجيا",
            "جارة ثانية",
            "يقولون «مرحبا» مثلنا"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%E1%83%92%E1%83%90%E1%83%9B%E1%83%90%E1%83%A0%E1%83%AF%E1%83%9D%E1%83%91%E1%83%90",
              "quote": "hello, how do you do, good afternoon"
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
      "description": "صورة حقيقية لمعلم مشهور، والسؤال عن دولته أو مدينته. المحرك يجيب الصورة ويتأكد إنها المعلم نفسه وما فيها شي يكشف الجواب. اكتب في `imageSubject` اسم المعلم الإنجليزي المعروف، بدون اسم الدولة ولا المدينة إلا إذا كان جزء منه. كل سؤال من القائمة بالحرف (content-sources/world/central-south-asia/landmarks.json)، وممنوع أي سؤال من برا القائمة.",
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
          "capacity": 9
        },
        {
          "key": "city",
          "name": "في أي مدينة؟",
          "brief": "المعلم في الصورة، والجواب مدينته.",
          "capacity": 4
        }
      ],
      "capacity": 13,
      "bank": [
        {
          "key": "lan-cappadocia",
          "variant": "country",
          "difficulty": "easy",
          "brief": "كابادوكيا مشهورة بالمناطيد وصخورها في تركيا. لازم يبان في الصورة: balloons above the cone rocks؛ وما يبان: a sign, caption or flag that names the country",
          "subject": [
            "كابادوكيا",
            "Cappadocia"
          ],
          "prompt": "كابادوكيا في أي دولة؟",
          "options": [
            "تركيا",
            "اليونان",
            "جورجيا",
            "إيران"
          ],
          "reasons": [
            "اسمها قديم ويشبه اليوناني",
            "جارة وفيها جبال",
            "بلد طبيعة صخرية"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Cappadocia",
              "quote": "is a historical region in the Central Anatolia region in Turkey."
            }
          ],
          "pictureShows": "balloons above the cone rocks",
          "pictureHides": [
            "a sign, caption or flag that names the country",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "lan-uzungol",
          "variant": "country",
          "difficulty": "easy",
          "brief": "أوزنجول بحيرة وقرية قريبة من طرابزون في تركيا. لازم يبان في الصورة: the lake with a mosque and green mountains؛ وما يبان: a sign, caption or flag that names the country",
          "subject": [
            "أوزنجول",
            "Uzungöl"
          ],
          "prompt": "أوزنجول في أي دولة؟",
          "options": [
            "تركيا",
            "جورجيا",
            "أذربيجان",
            "البوسنة"
          ],
          "reasons": [
            "جارة ونفس الطبيعة",
            "لغتها قريبة من التركي",
            "بلد جبال خضراء"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Uzung%C3%B6l",
              "quote": "'Long Lake'), or in the local Romeyka language: Şeraho, is a lake situated to the south of the city of Trabzon, in the Çaykara district of Trabzon Province, Turkey."
            }
          ],
          "pictureShows": "the lake with a mosque and green mountains",
          "pictureHides": [
            "a sign, caption or flag that names the country",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "lan-galata-tower",
          "variant": "city",
          "difficulty": "easy",
          "brief": "برج غلطة برج حجر قديم في إسطنبول. لازم يبان في الصورة: the round stone tower with a cone roof؛ وما يبان: a sign, caption or flag that names the city, state or region",
          "subject": [
            "برج غلطة",
            "Galata Tower"
          ],
          "prompt": "برج غلطة في أي مدينة؟",
          "options": [
            "إسطنبول",
            "أنقرة",
            "بورصة",
            "إزمير"
          ],
          "reasons": [
            "العاصمة",
            "مدينة عثمانية قديمة",
            "مدينة على البحر"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Galata_Tower",
              "quote": "is a tower located in the Beyoğlu district of Istanbul."
            }
          ],
          "pictureShows": "the round stone tower with a cone roof",
          "pictureHides": [
            "a sign, caption or flag that names the city, state or region",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "lan-flame-towers",
          "variant": "city",
          "difficulty": "medium",
          "brief": "أبراج اللهب ثلاثة أبراج في باكو. لازم يبان في الصورة: the three flame-shaped towers؛ وما يبان: a sign, caption or flag that names the city, state or region",
          "subject": [
            "أبراج اللهب",
            "Flame Towers"
          ],
          "prompt": "أبراج اللهب في أي مدينة؟",
          "options": [
            "باكو",
            "تبليسي",
            "أستانا",
            "إسطنبول"
          ],
          "reasons": [
            "عاصمة قريبة سياحية",
            "عاصمة مباني غريبة",
            "مدينة أبراج مشهورة"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Flame_Towers",
              "quote": "The Flame Towers (Azerbaijani: Alov qüllələri) are a landmark complex of three skyscrapers located in Baku, Azerbaijan."
            }
          ],
          "pictureShows": "the three flame-shaped towers",
          "pictureHides": [
            "a sign, caption or flag that names the city, state or region",
            "the flag of Saudi Arabia"
          ],
          "tags": [
            "pair:cap-ge-batumi-not+lan-flame-towers",
            "pair:cap-az-baku+lan-flame-towers"
          ]
        },
        {
          "key": "lan-bridge-of-peace",
          "variant": "city",
          "difficulty": "medium",
          "brief": "جسر السلام جسر مشاة زجاجي في تبليسي. لازم يبان في الصورة: the curved glass and steel footbridge over the river in Tbilisi, seen whole from the side؛ وما يبان: a sign with the bridge or city name, a Georgian flag, Georgian writing, the Peace Bridge of another city",
          "subject": [
            "جسر السلام",
            "Bridge of Peace"
          ],
          "prompt": "هالجسر في أي مدينة؟",
          "options": [
            "تبليسي",
            "باكو",
            "باتومي",
            "سراييفو"
          ],
          "reasons": [
            "عاصمة جنبها",
            "مدينة جورجية سياحية",
            "مدينة جسور مشهورة"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Bridge_of_Peace",
              "quote": "is a bow-shaped pedestrian bridge, a steel and glass construction illuminated with numerous LEDs, over the Kura River, linking the Rike Park with Old town in central Tbilisi."
            }
          ],
          "pictureShows": "the curved glass and steel footbridge over the river in Tbilisi, seen whole from the side",
          "pictureHides": [
            "a sign with the bridge or city name, a Georgian flag, Georgian writing, the Peace Bridge of another city",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "lan-registan",
          "variant": "country",
          "difficulty": "medium",
          "brief": "سمرقند مدينة قديمة في أوزبكستان، وفيها ساحة ريجستان. لازم يبان في الصورة: the square with its three large tiled buildings and blue domes؛ وما يبان: a sign with the square or city name, an Uzbek flag",
          "subject": [
            "سمرقند",
            "Samarkand"
          ],
          "prompt": "مدينة سمرقند في أي دولة؟",
          "options": [
            "أوزبكستان",
            "إيران",
            "تركيا",
            "أفغانستان"
          ],
          "reasons": [
            "نفس القباب الزرقاء، وأهلها كانوا يتكلمون فارسي",
            "بلد مساجد وزخارف",
            "جارة أوزبكستان ومدنها قديمة"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Samarkand",
              "quote": "Samarkand is a major city in south-eastern Uzbekistan."
            }
          ],
          "pictureShows": "the square with its three large tiled buildings and blue domes",
          "pictureHides": [
            "a sign with the square or city name, an Uzbek flag",
            "the flag of Saudi Arabia"
          ],
          "tags": [
            "pair:cap-uz-tashkent+lan-registan"
          ]
        },
        {
          "key": "lan-gudauri",
          "variant": "country",
          "difficulty": "medium",
          "brief": "قودوري مرتفعات ثلج وتزلج في جورجيا. لازم يبان في الصورة: the snowy slopes with ski lifts؛ وما يبان: a sign, caption or flag that names the country",
          "subject": [
            "قودوري",
            "Gudauri"
          ],
          "prompt": "مرتفعات قودوري في أي دولة؟",
          "options": [
            "جورجيا",
            "أذربيجان",
            "تركيا",
            "أرمينيا"
          ],
          "reasons": [
            "عندهم شاهداغ للثلج",
            "عندهم أولوداغ للثلج",
            "جارة وفيها جبال"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Gudauri",
              "quote": "is a ski resort in Georgia, located on the south-facing plateau of the Greater Caucasus Mountain Range."
            }
          ],
          "pictureShows": "the snowy slopes with ski lifts",
          "pictureHides": [
            "a sign, caption or flag that names the country",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "lan-taj-mahal",
          "variant": "city",
          "difficulty": "medium",
          "brief": "تاج محل في أغرا، مو في دلهي. لازم يبان في الصورة: the white dome and four minarets؛ وما يبان: a sign, caption or flag that names the city, state or region",
          "subject": [
            "تاج محل",
            "Taj Mahal"
          ],
          "prompt": "تاج محل في أي مدينة؟",
          "options": [
            "أغرا",
            "دلهي",
            "مومباي",
            "جايبور"
          ],
          "reasons": [
            "العاصمة",
            "أشهر مدينة هندية",
            "مدينة القصور"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Taj_Mahal",
              "quote": "'Crown of the Palace') is an ivory-white marble mausoleum on the right bank of the river Yamuna in Agra, Uttar Pradesh, India."
            }
          ],
          "pictureShows": "the white dome and four minarets",
          "pictureHides": [
            "a sign, caption or flag that names the city, state or region",
            "the flag of Saudi Arabia"
          ],
          "tags": [
            "place:تاج محل"
          ]
        },
        {
          "key": "lan-hawa-mahal",
          "variant": "country",
          "difficulty": "medium",
          "brief": "هوا محل، قصر الرياح، في جايبور في الهند. لازم يبان في الصورة: the whole pink-red honeycomb front with hundreds of small windows, seen from the street side؛ وما يبان: a sign or shop board in Hindi or English, an Indian flag, number plates, people in the foreground",
          "subject": [
            "هوا محل",
            "Hawa Mahal"
          ],
          "prompt": "هالقصر في أي دولة؟",
          "options": [
            "الهند",
            "باكستان",
            "نيبال",
            "إيران"
          ],
          "reasons": [
            "بلد قصور قديمة ونفس الطراز",
            "بلد مباني حمراء قديمة",
            "بلد قصور وشبابيك مزخرفة"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Hawa_Mahal",
              "quote": "The Hawa Mahal is a palace in the city of Jaipur, Rajasthan, India."
            }
          ],
          "pictureShows": "the whole pink-red honeycomb front with hundreds of small windows, seen from the street side",
          "pictureHides": [
            "a sign or shop board in Hindi or English, an Indian flag, number plates, people in the foreground",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "lan-sigiriya",
          "variant": "country",
          "difficulty": "medium",
          "brief": "صخرة سيجيريا فوقها قلعة قديمة في سريلانكا. لازم يبان في الصورة: the huge flat-topped rock above the forest؛ وما يبان: a sign, caption or flag that names the country",
          "subject": [
            "صخرة سيجيريا",
            "Sigiriya"
          ],
          "prompt": "صخرة سيجيريا في أي دولة؟",
          "options": [
            "سريلانكا",
            "الهند",
            "إندونيسيا",
            "تايلند"
          ],
          "reasons": [
            "جارتها وفيها قلاع",
            "بلد غابات وآثار",
            "بلد غابات وصخور"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Sigiriya",
              "quote": "is an ancient rock fortress located in the northern Matale District near the town of Dambulla in the Central Province, Sri Lanka."
            }
          ],
          "pictureShows": "the huge flat-topped rock above the forest",
          "pictureHides": [
            "a sign, caption or flag that names the country",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "lan-faisal-mosque",
          "variant": "country",
          "difficulty": "medium",
          "brief": "مسجد الملك فيصل الكبير في إسلام آباد في باكستان. لازم يبان في الصورة: the whole white tent-shaped mosque without a dome, its four thin pointed minarets, green hills behind؛ وما يبان: a sign with the mosque or city name, a Pakistani flag, Urdu writing",
          "subject": [
            "مسجد الملك فيصل",
            "Faisal Mosque"
          ],
          "prompt": "هالمسجد في أي دولة؟",
          "options": [
            "باكستان",
            "تركيا",
            "ماليزيا",
            "إندونيسيا"
          ],
          "reasons": [
            "مناراته رفيعة مثل المنارات التركية",
            "بلد مساجد حديثة وحولها خضرة",
            "بلد مساجد كبيرة وجبال خضراء"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Faisal_Mosque",
              "quote": "The Faisal Mosque is the national mosque of Pakistan, located in Islamabad, the capital of the country."
            }
          ],
          "pictureShows": "the whole white tent-shaped mosque without a dome, its four thin pointed minarets, green hills behind",
          "pictureHides": [
            "a sign with the mosque or city name, a Pakistani flag, Urdu writing",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "lan-naqsh-e-jahan",
          "variant": "country",
          "difficulty": "medium",
          "brief": "أصفهان مدينة قديمة في إيران، وفيها ساحة نقش جهان. لازم يبان في الصورة: the long square with its pool and the mosque with a tiled dome؛ وما يبان: a sign with the square or city name, an Iranian flag, portraits or banners",
          "subject": [
            "أصفهان",
            "Isfahan"
          ],
          "prompt": "مدينة أصفهان في أي دولة؟",
          "options": [
            "إيران",
            "أوزبكستان",
            "تركيا",
            "أفغانستان"
          ],
          "reasons": [
            "بلد سمرقند وبخارى ونفس القباب",
            "بلد مدن قديمة ومساجد",
            "جارة إيران ولغتهم قريبة"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Isfahan",
              "quote": "is a city in the Central District of Isfahan County, Isfahan Province, Iran."
            }
          ],
          "pictureShows": "the long square with its pool and the mosque with a tiled dome",
          "pictureHides": [
            "a sign with the square or city name, an Iranian flag, portraits or banners",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "lan-kerala",
          "variant": "country",
          "difficulty": "easy",
          "brief": "كيرالا ولاية خضراء في جنوب الهند. لازم يبان في الصورة: a houseboat on the water between palm trees؛ وما يبان: a sign, caption or flag that names the country",
          "subject": [
            "كيرالا",
            "Kerala"
          ],
          "prompt": "كيرالا في أي دولة؟",
          "options": [
            "الهند",
            "سريلانكا",
            "بنغلاديش",
            "المالديف"
          ],
          "reasons": [
            "جزيرة خضراء جنبها",
            "بلد أنهار ومراكب",
            "قريبة منها بالبحر"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Kerala",
              "quote": "is a state on the Malabar Coast of southern India."
            }
          ],
          "pictureShows": "a houseboat on the water between palm trees",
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
      "description": "رقم مشهور عن دولة أو شي فيها، يقدر اللاعب يقرّب له بدون ما يحفظه. المؤشر ووحدته من القائمة. كل سؤال من القائمة بالحرف (content-sources/world/central-south-asia/numbers.json)، وممنوع أي سؤال من برا القائمة.",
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
          "key": "record",
          "name": "رقم قياسي",
          "brief": "رقم مشهور لأنه الأعلى أو الأكثر.",
          "capacity": 2
        }
      ],
      "capacity": 6,
      "bank": [
        {
          "key": "num-mv-islands",
          "variant": "count",
          "difficulty": "easy",
          "brief": "في المالديف 1192 جزيرة، وفيه من يكتبها 1190.",
          "subject": [
            "المالديف",
            "Maldives"
          ],
          "prompt": "كم جزيرة في المالديف؟",
          "correctValue": 1192,
          "slider": {
            "mode": "numeric-range",
            "min": 200,
            "max": 1600,
            "step": 8,
            "unit": "جزيرة"
          },
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Maldives",
              "quote": "The Maldives consists of 1,192 coral islands"
            },
            {
              "source": "CIA World Factbook archive: Maldives",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/south-asia/mv.json",
              "quote": "archipelago of 1,190 coral islands"
            }
          ],
          "tags": [
            "place:المالديف"
          ]
        },
        {
          "key": "num-np-everest",
          "variant": "record",
          "difficulty": "easy",
          "brief": "ارتفاع قمة إفرست في نيبال 8848 متر، وآخر قياس 8848.86.",
          "subject": [
            "إفرست",
            "Mount Everest"
          ],
          "prompt": "كم متر ارتفاع قمة إفرست؟",
          "correctValue": 8848,
          "slider": {
            "mode": "numeric-range",
            "min": 6000,
            "max": 10000,
            "step": 32,
            "unit": "متر"
          },
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Mount_Everest",
              "quote": "8,848.86 m (29,031 ft"
            },
            {
              "source": "CIA World Factbook archive: Nepal",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/south-asia/np.json",
              "quote": "8,849 m"
            }
          ],
          "tags": [
            "unit:متر"
          ]
        },
        {
          "key": "num-tr-provinces",
          "variant": "count",
          "difficulty": "medium",
          "brief": "في تركيا 81 محافظة.",
          "subject": [
            "تركيا",
            "Turkey"
          ],
          "prompt": "كم محافظة في تركيا؟",
          "correctValue": 81,
          "slider": {
            "mode": "numeric-range",
            "min": 60,
            "max": 160,
            "step": 1,
            "unit": "محافظة"
          },
          "readings": [
            {
              "source": "CIA World Factbook archive: Turkey",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/middle-east/tu.json",
              "quote": "81 provinces"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Provinces_of_Turkey",
              "quote": "Turkey is divided into 81 provinces"
            }
          ]
        },
        {
          "key": "num-in-rupee-languages",
          "variant": "record",
          "difficulty": "hard",
          "brief": "المبلغ مكتوب بـ17 لغة على ورقة الروبية الهندية.",
          "subject": [
            "الروبية الهندية",
            "Indian rupee"
          ],
          "prompt": "كم لغة على ورقة الروبية الهندية؟",
          "correctValue": 17,
          "slider": {
            "mode": "numeric-range",
            "min": 0,
            "max": 50,
            "step": 1,
            "unit": "لغة",
            "unitPlural": "لغات"
          },
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Mahatma_Gandhi_New_Series",
              "quote": "Each banknote has its amount written in 17 languages"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Indian_rupee",
              "quote": "Currency notes have 17 languages on the panel"
            }
          ]
        },
        {
          "key": "num-stan-countries",
          "variant": "count",
          "difficulty": "easy",
          "brief": "سبع دول آخر اسمها «ستان»: باكستان وأفغانستان وكازاخستان وأوزبكستان وتركمانستان وطاجيكستان وقيرغيزستان.",
          "subject": [
            "ستان",
            "باكستان"
          ],
          "prompt": "كم دولة آخر اسمها «ستان»؟",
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
              "source": "Wikipedia (de)",
              "url": "https://de.wikipedia.org/wiki/-stan",
              "quote": "Kasachstan Kirgisistan (auch Kirgistan) Pakistan Tadschikistan Turkmenistan Usbekistan"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Central_Asia",
              "quote": "as all have names ending with the Persian suffix \"-stan\""
            }
          ]
        },
        {
          "key": "num-tr-neighbours",
          "variant": "count",
          "difficulty": "medium",
          "brief": "8 دول لها حدود مع تركيا: اليونان وبلغاريا وجورجيا وأرمينيا وأذربيجان وإيران والعراق وسوريا.",
          "subject": [
            "تركيا",
            "Turkey"
          ],
          "prompt": "كم دولة لها حدود مع تركيا؟",
          "correctValue": 8,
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
              "source": "CIA World Factbook archive: Turkey",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/middle-east/tu.json",
              "quote": "Armenia 311 km; Azerbaijan 17 km; Bulgaria 223 km; Georgia 273 km; Greece 192 km; Iran 534 km; Iraq 367 km; Syria 899 km"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Turkey",
              "quote": "Turkey is bordered by Georgia, Armenia, Azerbaijan and Iran to the east."
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Turkey",
              "quote": "To the south, it's bordered by Syria and Iraq."
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Turkey",
              "quote": "its Thracian area is bordered by Greece and Bulgaria"
            }
          ],
          "tags": [
            "pair:num-tr-neighbours+bor-sy-turkey",
            "pair:num-tr-neighbours+bor-ge-turkey",
            "pair:num-tr-neighbours+bor-tr-iraq"
          ]
        }
      ]
    },
    {
      "familyKey": "country-line",
      "name": "على الخط",
      "description": "شي بين طرفين يعرفهم الكل: دولة بين دولتين بالمساحة، أو معلم بين معلمين بالعمر، أو مكان بين مكانين بالطريق أو بالارتفاع. ما يبان على الخط أي رقم، والكشف يقول الجواب بالكلام. كل سؤال من القائمة بالحرف (content-sources/world/central-south-asia/line.json)، وممنوع أي سؤال من برا القائمة.",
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
          "key": "height",
          "name": "بالارتفاع",
          "brief": "مدينة أو جبل بين مكانين بالارتفاع.",
          "capacity": 1
        }
      ],
      "capacity": 6,
      "bank": [
        {
          "key": "lin-np-kathmandu-height",
          "variant": "height",
          "difficulty": "medium",
          "brief": "كاتماندو ارتفاعها 1400 متر تقريبًا. (1400 - 12) / (8849 - 12) = 16%",
          "subject": [
            "كاتماندو",
            "Kathmandu"
          ],
          "prompt": "وين تجي كاتماندو بالارتفاع بين جدة وإفرست؟",
          "correctValue": 16,
          "slider": {
            "mode": "between-anchors",
            "min": 0,
            "max": 100,
            "step": 1,
            "leftAnchor": "جدة",
            "rightAnchor": "إفرست"
          },
          "answerLabel": "كاتماندو 1400 متر، أوطى من أبها",
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Kathmandu",
              "quote": "The average elevation is 1,400 metres (4,600 ft) above sea level."
            },
            {
              "source": "Wikipedia (de)",
              "url": "https://de.wikipedia.org/wiki/Kathmandu",
              "quote": "Höhe 1356 m"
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
            "pair:lin-sa-riyadh-height+lin-np-kathmandu-height",
            "pair:lin-np-kathmandu-height+lin-mx-mexico-city-height"
          ]
        },
        {
          "key": "lin-in-taj-age",
          "variant": "age",
          "difficulty": "medium",
          "brief": "تاج محل بدأ بناؤه سنة 1632. (1632 - 1173) / (1889 - 1173) = 64%",
          "subject": [
            "تاج محل",
            "Taj Mahal"
          ],
          "prompt": "وين يجي تاج محل بالعمر بين برج بيزا وإيفل؟",
          "correctValue": 64,
          "slider": {
            "mode": "between-anchors",
            "min": 0,
            "max": 100,
            "step": 1,
            "leftAnchor": "برج بيزا",
            "rightAnchor": "برج إيفل"
          },
          "answerLabel": "بعد برج بيزا بـ459 سنة",
          "readings": [
            {
              "source": "Wikipedia (de)",
              "url": "https://de.wikipedia.org/wiki/Taj_Mahal",
              "quote": "im Jahr 1632 begonnen"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Taj_Mahal",
              "quote": "It was commissioned in 1631"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Leaning_Tower_of_Pisa",
              "quote": "On 9 August 1173, the foundations of the tower were laid."
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Eiffel_Tower",
              "quote": "15 May 1889"
            }
          ],
          "tags": [
            "ends:برج بيزا|برج إيفل",
            "place:تاج محل",
            "pair:lin-it-pisa-age+lin-in-taj-age"
          ]
        },
        {
          "key": "lin-tr-hagia-sophia-age",
          "variant": "age",
          "difficulty": "medium",
          "brief": "آيا صوفيا في إسطنبول افتتح سنة 537. (537 + 2600) / (2010 + 2600) = 68%",
          "subject": [
            "آيا صوفيا",
            "Hagia Sophia"
          ],
          "prompt": "وين يجي آيا صوفيا بالعمر بين الأهرامات وبرج خليفة؟",
          "correctValue": 68,
          "slider": {
            "mode": "between-anchors",
            "min": 0,
            "max": 100,
            "step": 1,
            "leftAnchor": "الأهرامات",
            "rightAnchor": "برج خليفة"
          },
          "answerLabel": "افتتح سنة 537",
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Hagia_Sophia",
              "quote": "Completed537 (current structure)"
            },
            {
              "source": "Wikipedia (de)",
              "url": "https://de.wikipedia.org/wiki/Hagia_Sophia",
              "quote": "Eröffnung 27. Dezember 537"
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
            "pair:lin-it-colosseum-age+lin-tr-hagia-sophia-age"
          ]
        },
        {
          "key": "lin-mv-area",
          "variant": "area",
          "difficulty": "medium",
          "brief": "المالديف مساحتها 298 كيلو مربع، والفاتيكان أقل من نص كيلو. 298 / 760 = 39%",
          "subject": [
            "المالديف",
            "Maldives"
          ],
          "prompt": "وين تجي المالديف بالمساحة بين الفاتيكان والبحرين؟",
          "correctValue": 39,
          "slider": {
            "mode": "between-anchors",
            "min": 0,
            "max": 100,
            "step": 1,
            "leftAnchor": "الفاتيكان",
            "rightAnchor": "البحرين"
          },
          "answerLabel": "جزر المالديف كلها أقل من نص البحرين",
          "readings": [
            {
              "source": "CIA World Factbook archive: Maldives, Area",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/south-asia/mv.json",
              "quote": "298 sq km"
            },
            {
              "source": "CIA World Factbook archive: Bahrain, Area",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/middle-east/ba.json",
              "quote": "760 sq km"
            },
            {
              "source": "CIA World Factbook archive: Holy See (Vatican City), Area",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/europe/vt.json",
              "quote": "0 sq km"
            }
          ],
          "tags": [
            "ends:الفاتيكان|البحرين",
            "place:المالديف"
          ]
        },
        {
          "key": "lin-af-area",
          "variant": "area",
          "difficulty": "medium",
          "brief": "أفغانستان مساحتها 652 ألف كيلو مربع. (652,230 - 17,818) / (783,562 - 17,818) = 83%",
          "subject": [
            "أفغانستان",
            "Afghanistan"
          ],
          "prompt": "وين تجي أفغانستان بالمساحة بين الكويت وتركيا؟",
          "correctValue": 83,
          "slider": {
            "mode": "between-anchors",
            "min": 0,
            "max": 100,
            "step": 1,
            "leftAnchor": "الكويت",
            "rightAnchor": "تركيا"
          },
          "answerLabel": "أفغانستان قد العراق مرة ونص",
          "readings": [
            {
              "source": "CIA World Factbook archive: Afghanistan, Area",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/south-asia/af.json",
              "quote": "652,230 sq km"
            },
            {
              "source": "CIA World Factbook archive: Kuwait, Area",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/middle-east/ku.json",
              "quote": "17,818 sq km"
            },
            {
              "source": "CIA World Factbook archive: Turkey, Area",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/middle-east/tu.json",
              "quote": "783,562 sq km"
            }
          ],
          "tags": [
            "ends:الكويت|تركيا",
            "pair:lin-iq-area+lin-af-area",
            "pair:lin-so-area+lin-af-area",
            "pair:lin-af-area+lin-mr-area"
          ]
        },
        {
          "key": "lin-tr-area",
          "variant": "area",
          "difficulty": "medium",
          "brief": "تركيا مساحتها 784 ألف كيلو مربع. (783,562 - 760) / (2,149,690 - 760) = 36%",
          "subject": [
            "تركيا",
            "Turkey"
          ],
          "prompt": "وين تجي تركيا بالمساحة بين البحرين والسعودية؟",
          "correctValue": 36,
          "slider": {
            "mode": "between-anchors",
            "min": 0,
            "max": 100,
            "step": 1,
            "leftAnchor": "البحرين",
            "rightAnchor": "السعودية"
          },
          "answerLabel": "تركيا أكثر من ثلث السعودية بشوي",
          "readings": [
            {
              "source": "CIA World Factbook archive: Turkey, Area",
              "url": "https://raw.githubusercontent.com/factbook/factbook.json/master/middle-east/tu.json",
              "quote": "783,562 sq km"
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
        }
      ]
    },
    {
      "familyKey": "country-colour-recall",
      "name": "تذكّر اللون",
      "description": "صورة حقيقية لشي لونه مشهور في البلد. تنعرض بالألوان 3 ثواني ثم تصير أبيض وأسود، واللاعب يختار درجة اللون. المحرك يجيب الصورة ويقيس اللون منها. الجزء اللي ينقاس مكتوب في آخر سطر السؤال: انسخه مثل ما هو في `colourTargetPart`. وممنوع اسم اللون في السؤال وفي وصف الصورة. بس الأماكن والأشياء اللي يعرفها الكل، ولون القطعة المطلوبة واحد وواضح. كل سؤال من القائمة بالحرف (content-sources/world/central-south-asia/colour.json)، وممنوع أي سؤال من برا القائمة.",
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
          "capacity": 1
        },
        {
          "key": "nature",
          "name": "لون من الطبيعة",
          "brief": "لون موية أو رمل أو زهور مشهورة في البلد.",
          "capacity": 2
        }
      ],
      "capacity": 5,
      "bank": [
        {
          "key": "col-tr-istanbul-taxi",
          "variant": "ride",
          "difficulty": "easy",
          "brief": "تاكسي إسطنبول المشهور أصفر. الجزء اللي ينقاس لونه (colourTargetPart): the painted body of the taxi — هيكل التاكسي",
          "subject": [
            "إسطنبول",
            "Istanbul"
          ],
          "prompt": "تذكّر لون تاكسي إسطنبول",
          "readings": [
            {
              "source": "Wikivoyage",
              "url": "https://en.wikivoyage.org/wiki/Istanbul",
              "quote": "Yellow (orange) taxis are the most affordable"
            }
          ],
          "colourTargetPart": "the painted body of the taxi — هيكل التاكسي",
          "pictureShows": "one taxi, whole, in daylight",
          "pictureHides": [
            "blue or black taxis, readable plates or faces",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "col-in-jodhpur-houses",
          "variant": "building",
          "difficulty": "medium",
          "brief": "بيوت جودبور القديمة في الهند زرقا. الجزء اللي ينقاس لونه (colourTargetPart): the painted walls of the houses — جدران البيوت",
          "subject": [
            "جودبور",
            "Jodhpur"
          ],
          "prompt": "تذكّر لون بيوت جودبور في الهند",
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Jodhpur",
              "quote": "known as the 'Blue City' due to the dominant colour scheme of its buildings in the old town"
            }
          ],
          "colourTargetPart": "the painted walls of the houses — جدران البيوت",
          "pictureShows": "the old houses from above or a street of painted walls, by day",
          "pictureHides": [
            "the brown fort as the subject, people close up",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "col-mv-maldives-water",
          "variant": "nature",
          "difficulty": "easy",
          "brief": "موية المالديف قريب من الشاطئ فيروزية. الجزء اللي ينقاس لونه (colourTargetPart): the shallow water of the lagoon — الموية",
          "subject": [
            "المالديف",
            "Maldives"
          ],
          "prompt": "تذكّر لون موية المالديف",
          "readings": [
            {
              "source": "Wikivoyage",
              "url": "https://en.wikivoyage.org/wiki/Maldives",
              "quote": "impossibly clear turquoise water"
            }
          ],
          "colourTargetPart": "the shallow water of the lagoon — الموية",
          "pictureShows": "shallow lagoon water filling at least half of the picture, in sunlight",
          "pictureHides": [
            "deep blue sea only, sunset, people in swimwear",
            "the flag of Saudi Arabia"
          ],
          "tags": [
            "place:المالديف"
          ]
        },
        {
          "key": "col-uz-samarkand-domes",
          "variant": "building",
          "difficulty": "medium",
          "brief": "قبب سمرقند في أوزبكستان فيروزية. الجزء اللي ينقاس لونه (colourTargetPart): the tiles of the dome — بلاط القبة",
          "subject": [
            "سمرقند",
            "Samarkand"
          ],
          "prompt": "تذكّر لون قبب سمرقند",
          "readings": [
            {
              "source": "Wikivoyage",
              "url": "https://en.wikivoyage.org/wiki/Samarkand",
              "quote": "a rhapsody of ornate Islamic architecture with turquoise domes"
            }
          ],
          "colourTargetPart": "the tiles of the dome — بلاط القبة",
          "pictureShows": "one big ribbed dome filling much of the picture, by day",
          "pictureHides": [
            "people praying, night lighting",
            "the flag of Saudi Arabia"
          ]
        },
        {
          "key": "col-ir-saffron-flower",
          "variant": "nature",
          "difficulty": "hard",
          "brief": "زهرة الزعفران بنفسجية، وإيران أشهر بلد يزرعه. الجزء اللي ينقاس لونه (colourTargetPart): the petals, not the red threads — ورق الزهرة",
          "subject": [
            "الزعفران",
            "Saffron"
          ],
          "prompt": "تذكّر لون زهرة الزعفران",
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Saffron",
              "quote": "Being sterile, the purple flowers of C."
            }
          ],
          "colourTargetPart": "the petals, not the red threads — ورق الزهرة",
          "pictureShows": "open saffron flowers close up, petals clearly visible",
          "pictureHides": [
            "only the dried red threads, a spice bowl, white or yellow crocuses",
            "the flag of Saudi Arabia"
          ]
        }
      ]
    },
    {
      "familyKey": "word-meaning",
      "name": "عندهم وش معناها؟",
      "description": "كلمة نعرفها، ومعناها عندهم غير. الخيارات الغلط منها معناها عندنا، ولكل واحد سبب يغري. كل سؤال من القائمة بالحرف (content-sources/world/central-south-asia/meanings.json)، وممنوع أي سؤال من برا القائمة.",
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
          "capacity": 9
        }
      ],
      "capacity": 9,
      "bank": [
        {
          "key": "mean-tr-misafir",
          "variant": "foreign-word",
          "difficulty": "medium",
          "brief": "«مسافر» في تركيا معناها «ضيف».",
          "subject": [
            "مسافر",
            "misafir"
          ],
          "prompt": "في تركيا، وش معنى «مسافر»؟",
          "options": [
            "ضيف",
            "سائق",
            "جار",
            "موظف"
          ],
          "reasons": [
            "يكون معك في السفر",
            "ناس تعرفها بعد",
            "موظف المطار مثلًا"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/misafir",
              "quote": "synonym of konuk (“guest”)"
            },
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/misafir",
              "quote": "Turkish"
            }
          ]
        },
        {
          "key": "mean-tr-bir",
          "variant": "foreign-word",
          "difficulty": "medium",
          "brief": "«بير» في تركيا معناها «واحد».",
          "subject": [
            "بير",
            "bir"
          ],
          "prompt": "في تركيا، وش معنى «بير»؟",
          "options": [
            "واحد",
            "كبير",
            "بارد",
            "ماء"
          ],
          "reasons": [
            "نفس النغمة",
            "موية البير باردة",
            "البير عندنا فيه موية"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/bir",
              "quote": "bir one Synonym: yek"
            },
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/bir",
              "quote": "Turkish"
            }
          ]
        },
        {
          "key": "mean-tr-sut",
          "variant": "foreign-word",
          "difficulty": "medium",
          "brief": "«سوت» في تركيا معناها «حليب».",
          "subject": [
            "سوت",
            "süt"
          ],
          "prompt": "في تركيا، وش معنى «سوت»؟",
          "options": [
            "حليب",
            "بدلة",
            "صوت",
            "سكر"
          ],
          "reasons": [
            "السوت بدلة بالإنجليزي",
            "تنسمع مثلها",
            "ينحط مع القهوة بعد"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/s%C3%BCt",
              "quote": "süt (definite accusative sütü, plural sütler) milk"
            },
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/s%C3%BCt",
              "quote": "Turkish"
            }
          ]
        },
        {
          "key": "mean-ge-mama",
          "variant": "foreign-word",
          "difficulty": "medium",
          "brief": "«ماما» في جورجيا معناها «الأب».",
          "subject": [
            "ماما",
            "მამა"
          ],
          "prompt": "في جورجيا، وش معنى «ماما»؟",
          "options": [
            "الأب",
            "الأم",
            "الجدة",
            "الأخت"
          ],
          "reasons": [
            "ماما عندنا الأم",
            "ناس تناديها ماما",
            "من العائلة بعد"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%E1%83%9B%E1%83%90%E1%83%9B%E1%83%90",
              "quote": "მამა • (mama) (plural მამები) father"
            },
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%E1%83%9B%E1%83%90%E1%83%9B%E1%83%90",
              "quote": "Georgian"
            }
          ]
        },
        {
          "key": "mean-ir-sib",
          "variant": "foreign-word",
          "difficulty": "medium",
          "brief": "«سيب» في إيران معناها «تفاح».",
          "subject": [
            "سيب",
            "سیب"
          ],
          "prompt": "في إيران، وش معنى «سيب»؟",
          "options": [
            "تفاح",
            "اترك",
            "انتظر",
            "موز"
          ],
          "reasons": [
            "سيب بالمصري اترك",
            "كلمة أمر مثلها",
            "فاكهة بعد"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D8%B3%DB%8C%D8%A8",
              "quote": "سیب • (sēb / sib) (Tajik spelling себ) apple"
            },
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D8%B3%DB%8C%D8%A8",
              "quote": "Persian"
            }
          ]
        },
        {
          "key": "mean-ir-mahi",
          "variant": "foreign-word",
          "difficulty": "medium",
          "brief": "«ماهي» في إيران معناها «سمك».",
          "subject": [
            "ماهي",
            "ماهی"
          ],
          "prompt": "في إيران، وش معنى «ماهي»؟",
          "options": [
            "سمك",
            "موية",
            "مين",
            "دجاج"
          ],
          "reasons": [
            "تشبه «ماي» بالخليجي",
            "تشبه «ما هي؟»",
            "أكل بعد"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D9%85%D8%A7%D9%87%DB%8C",
              "quote": "ماهی • (māhī / mâhi) (plural ماهیان (māhīyān / mâhiyân), or ماهی‌ها (māhī-hā / mâhi-hâ), Tajik spelling моҳӣ) fish"
            },
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D9%85%D8%A7%D9%87%DB%8C",
              "quote": "Persian"
            }
          ]
        },
        {
          "key": "mean-ir-ruz",
          "variant": "foreign-word",
          "difficulty": "medium",
          "brief": "«روز» في إيران معناها «يوم».",
          "subject": [
            "روز",
            "روز"
          ],
          "prompt": "في إيران، وش معنى «روز»؟",
          "options": [
            "يوم",
            "وردة",
            "رز",
            "شهر"
          ],
          "reasons": [
            "الروز وردة بالإنجليزي",
            "تنسمع مثلها",
            "وقت بعد"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D8%B1%D9%88%D8%B2",
              "quote": "روز • (rōz / ruz) (plural روزها (rōz-hā / ruz-hâ), or روزان (rōzān / ruzân), Tajik spelling рӯз) day"
            },
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D8%B1%D9%88%D8%B2",
              "quote": "Persian"
            }
          ]
        },
        {
          "key": "mean-pk-gharib",
          "variant": "foreign-word",
          "difficulty": "medium",
          "brief": "«غريب» في باكستان معناها «فقير».",
          "subject": [
            "غريب",
            "غریب"
          ],
          "prompt": "في باكستان، وش معنى «غريب»؟",
          "options": [
            "فقير",
            "مجنون",
            "زعلان",
            "بخيل"
          ],
          "reasons": [
            "تصرفاته غريبة",
            "وصف ناس بعد",
            "وصف عن الفلوس بعد"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D8%BA%D8%B1%DB%8C%D8%A8",
              "quote": "Urdu"
            },
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D8%BA%D8%B1%DB%8C%D8%A8",
              "quote": "غَرِیب • (ġarīb) (indeclinable, Gurmukhi spelling ਗ਼ਰੀਬ) poor (as opposed to rich)"
            }
          ]
        },
        {
          "key": "mean-pk-shadi",
          "variant": "foreign-word",
          "difficulty": "easy",
          "brief": "«شادي» في باكستان معناها «زواج».",
          "subject": [
            "شادي",
            "شادی"
          ],
          "prompt": "في باكستان، وش معنى «شادي»؟",
          "options": [
            "زواج",
            "مطرب",
            "سفر",
            "مطعم"
          ],
          "reasons": [
            "الشادي عندنا يغني",
            "شي يفرّح بعد",
            "شي يفرّح بعد"
          ],
          "readings": [
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D8%B4%D8%A7%D8%AF%DB%8C",
              "quote": "شادی • (śādī) f (Hindi spelling शादी) wedding, marriage"
            },
            {
              "source": "Wiktionary",
              "url": "https://en.wiktionary.org/wiki/%D8%B4%D8%A7%D8%AF%DB%8C",
              "quote": "Urdu"
            }
          ]
        }
      ]
    },
    {
      "familyKey": "own-name",
      "name": "اسم الدولة عند أهلها",
      "description": "الاسم اللي أهل الدولة يسمّون فيه بلدهم، واللاعب يختار الدولة. كل سؤال من القائمة بالحرف (content-sources/world/central-south-asia/own-names.json)، وممنوع أي سؤال من برا القائمة.",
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
          "key": "own-bharat",
          "variant": "own-name",
          "difficulty": "easy",
          "brief": "أهل الهند يسمّون بلدهم «بهارات».",
          "subject": [
            "بهارات",
            "الهند",
            "Bharat"
          ],
          "prompt": "مين يسمّون بلدهم «بهارات»؟",
          "options": [
            "الهند",
            "سريلانكا",
            "باكستان",
            "بنغلاديش"
          ],
          "reasons": [
            "مشهورة بالبهارات",
            "جارتها وأكلها كله بهار",
            "جارتها وأكلها كله بهار"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Names_for_India",
              "quote": "The Republic of India is principally known by two official short names: India and Bharat"
            }
          ]
        },
        {
          "key": "own-sakartvelo",
          "variant": "own-name",
          "difficulty": "medium",
          "brief": "أهل جورجيا يسمّون بلدهم «ساكارتفيلو».",
          "subject": [
            "ساكارتفيلو",
            "جورجيا",
            "Sakartvelo"
          ],
          "prompt": "مين يسمّون بلدهم «ساكارتفيلو»؟",
          "options": [
            "جورجيا",
            "أرمينيا",
            "أذربيجان",
            "كازاخستان"
          ],
          "reasons": [
            "جارتها",
            "جارتها",
            "اسم طويل بعد"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Georgia_(country)",
              "quote": "The native name is Sakartvelo (საქართველო; 'land of Kartvelians')"
            },
            {
              "source": "ويكيبيديا",
              "url": "https://ar.wikipedia.org/wiki/%D8%AC%D9%88%D8%B1%D8%AC%D9%8A%D8%A7",
              "quote": "وتعرف محلياً باسم ساكارتفيلو"
            }
          ]
        },
        {
          "key": "own-hayastan",
          "variant": "own-name",
          "difficulty": "medium",
          "brief": "أهل أرمينيا يسمّون بلدهم «هاياستان».",
          "subject": [
            "هاياستان",
            "أرمينيا",
            "Hayastan"
          ],
          "prompt": "مين يسمّون بلدهم «هاياستان»؟",
          "options": [
            "أرمينيا",
            "أفغانستان",
            "كازاخستان",
            "تركيا"
          ],
          "reasons": [
            "آخرها «ستان»",
            "آخرها «ستان»",
            "جارتها"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Armenia",
              "quote": "\"Hayastan\" redirects here. For other uses, see Hayastan"
            },
            {
              "source": "ويكيبيديا",
              "url": "https://ar.wikipedia.org/wiki/%D8%A3%D8%B1%D9%85%D9%8A%D9%86%D9%8A%D8%A7",
              "quote": "جرى تمديد الاسم في العصور الوسطى ليصبح «هاياستان»"
            }
          ]
        },
        {
          "key": "own-dhivehi-raajje",
          "variant": "own-name",
          "difficulty": "hard",
          "brief": "أهل المالديف يسمّون بلدهم «ديفيهي راجي».",
          "subject": [
            "ديفيهي راجي",
            "المالديف",
            "Dhivehi Raajje"
          ],
          "prompt": "مين يسمّون بلدهم «ديفيهي راجي»؟",
          "options": [
            "المالديف",
            "نيبال",
            "سريلانكا",
            "بنغلاديش"
          ],
          "reasons": [
            "اسم قريب من لغاتهم",
            "جزيرة قريبة منها",
            "اسم قريب من لغاتهم"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Maldives",
              "quote": "The local name for Maldives by the Maldivian people in Dhivehi language is Dhivehi Raajje"
            }
          ]
        }
      ]
    },
    {
      "familyKey": "ride",
      "name": "يتنقلون بإيش؟",
      "description": "وسيلة نقل مشهورة في بلد: وين هي، أو وش اسمها عندهم. كل سؤال من القائمة بالحرف (content-sources/world/central-south-asia/rides.json)، وممنوع أي سؤال من برا القائمة.",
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
          "capacity": 1
        },
        {
          "key": "ride-name",
          "name": "وش يسمّونها؟",
          "brief": "وسيلة نقل، والجواب اسمها عندهم.",
          "capacity": 1
        }
      ],
      "capacity": 5,
      "bank": [
        {
          "key": "ride-dolmus",
          "variant": "ride-name",
          "difficulty": "medium",
          "brief": "الباص الصغير المشترك في تركيا اسمه دولموش.",
          "subject": [
            "دولموش",
            "Dolmuş"
          ],
          "prompt": "وش يسمّون الباص الصغير المشترك في تركيا؟",
          "options": [
            "دولموش",
            "توك توك",
            "جيبني",
            "لواج"
          ],
          "reasons": [
            "في تايلند والهند",
            "في الفلبين",
            "في تونس"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Dolmu%C5%9F",
              "quote": "In Turkey and Northern Cyprus, a dolmuş ( pronounced [doɫmuʃ]) is a share taxi that runs set routes"
            }
          ]
        },
        {
          "key": "ride-istiklal-tram",
          "variant": "which-city",
          "difficulty": "easy",
          "brief": "ترام شارع الاستقلال القديم يمشي في إسطنبول.",
          "subject": [
            "ترام الاستقلال",
            "Istiklal tram"
          ],
          "prompt": "ترام شارع الاستقلال القديم في أي مدينة؟",
          "options": [
            "إسطنبول",
            "أنقرة",
            "باكو",
            "تبليسي"
          ],
          "reasons": [
            "مدينة تركية بعد",
            "مدينة سياحية بعد",
            "مدينة سياحية بعد"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Istanbul_nostalgic_tramways",
              "quote": "the Taksim-Tünel Nostalgia Tramway, operating on İstiklal Caddesi between Taksim and Tünel"
            }
          ]
        },
        {
          "key": "ride-balloons",
          "variant": "which-city",
          "difficulty": "easy",
          "brief": "رحلات المنطاد مشهورة في كابادوكيا بتركيا.",
          "subject": [
            "كابادوكيا",
            "Cappadocia"
          ],
          "prompt": "وين تركب المنطاد فوق صخور تركيا؟",
          "options": [
            "كابادوكيا",
            "طرابزون",
            "أنطاليا",
            "بورصة"
          ],
          "reasons": [
            "جبال وسياحة بعد",
            "مشهورة عند السياح",
            "فيها تلفريك مشهور"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Cappadocia",
              "quote": "Hot-air ballooning is especially popular in Cappadocia, particularly around Göreme"
            }
          ]
        },
        {
          "key": "ride-dhaka-rickshaw",
          "variant": "which-city",
          "difficulty": "hard",
          "brief": "دكا عاصمة بنغلاديش لقبها مدينة الريكشا.",
          "subject": [
            "دكا",
            "Dhaka"
          ],
          "prompt": "أي عاصمة لقبها «مدينة الريكشا»؟",
          "options": [
            "دكا",
            "كاتماندو",
            "كولومبو",
            "كابل"
          ],
          "reasons": [
            "فيها ريكشا بعد",
            "التوك توك فيها كثير",
            "زحمتها مشهورة بعد"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Dhaka",
              "quote": "Nicknames: City of Mosques City of Rickshaws"
            }
          ]
        },
        {
          "key": "ride-truck-art",
          "variant": "which-country",
          "difficulty": "medium",
          "brief": "الشاحنات المزخرفة مشهورة في باكستان.",
          "subject": [
            "شاحنات باكستان",
            "Pakistani truck art"
          ],
          "prompt": "الشاحنات المزخرفة بالألوان مشهورة في أي دولة؟",
          "options": [
            "باكستان",
            "تركيا",
            "كازاخستان",
            "جورجيا"
          ],
          "reasons": [
            "مشهورة بالزخرفة",
            "طرقها طويلة وشاحناتها كثير",
            "طرقها جبلية"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Truck_art_in_South_Asia",
              "quote": "trucks featuring elaborate floral patterns and calligraphy. It is especially common in Pakistan and India"
            }
          ]
        }
      ]
    },
    {
      "familyKey": "what-year",
      "name": "متى صارت؟",
      "description": "سنة افتتاح معلم أو حدث مشهور في البلد يتذكره الناس، بدون حروب ولا سياسة. كل سؤال من القائمة بالحرف (content-sources/world/central-south-asia/years.json)، وممنوع أي سؤال من برا القائمة.",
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
          "capacity": 3
        }
      ],
      "capacity": 6,
      "bank": [
        {
          "key": "year-bosphorus-bridge",
          "variant": "opened",
          "difficulty": "hard",
          "brief": "جسر البوسفور الأول في إسطنبول افتتح سنة 1973.",
          "subject": [
            "جسر البوسفور",
            "Bosphorus Bridge"
          ],
          "prompt": "أي سنة افتتحوا جسر البوسفور الأول؟",
          "correctValue": 1973,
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
              "url": "https://en.wikipedia.org/wiki/Bosphorus_Bridge",
              "quote": "The bridge was completed on 30 October 1973, one day after the 50th anniversary"
            }
          ]
        },
        {
          "key": "year-istanbul-final",
          "variant": "happened",
          "difficulty": "medium",
          "brief": "نهائي إسطنبول بين ليفربول وميلان كان سنة 2005.",
          "subject": [
            "نهائي إسطنبول",
            "ليفربول وميلان"
          ],
          "prompt": "أي سنة كان نهائي ليفربول وميلان بإسطنبول؟",
          "correctValue": 2005,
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
              "url": "https://en.wikipedia.org/wiki/2005_UEFA_Champions_League_final",
              "quote": "contested between Milan of Italy and Liverpool of England at the Atatürk Olympic Stadium in Istanbul on 25 May 2005"
            }
          ]
        },
        {
          "key": "year-marmaray",
          "variant": "opened",
          "difficulty": "hard",
          "brief": "قطار مرمراي تحت البوسفور افتتح سنة 2013.",
          "subject": [
            "مرمراي",
            "Marmaray"
          ],
          "prompt": "أي سنة افتتحوا قطار مرمراي تحت البوسفور؟",
          "correctValue": 2013,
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
              "url": "https://en.wikipedia.org/wiki/Marmaray",
              "quote": "On 29 October 2013, the first stage of the Marmaray project, the underground tunnel between Europe and Asia, was inaugurated"
            }
          ]
        },
        {
          "key": "year-everest",
          "variant": "happened",
          "difficulty": "hard",
          "brief": "أول وصول لقمة إفرست كان سنة 1953.",
          "subject": [
            "قمة إفرست",
            "Mount Everest"
          ],
          "prompt": "أي سنة وصل أول إنسان قمة إفرست؟",
          "correctValue": 1953,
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
              "url": "https://en.wikipedia.org/wiki/Mount_Everest",
              "quote": "They reached the summit at 11:30 am local time on 29 May 1953"
            }
          ]
        },
        {
          "key": "year-statue-of-unity",
          "variant": "opened",
          "difficulty": "hard",
          "brief": "تمثال الوحدة في الهند، أطول تمثال في العالم، افتتح سنة 2018.",
          "subject": [
            "تمثال الوحدة",
            "Statue of Unity"
          ],
          "prompt": "أي سنة افتتحوا أطول تمثال في العالم؟",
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
              "url": "https://en.wikipedia.org/wiki/Statue_of_Unity",
              "quote": "The Statue of Unity is the world's tallest statue"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Statue_of_Unity",
              "quote": "then Prime Minister of India, on 31 October 2018"
            }
          ]
        },
        {
          "key": "year-galatasaray-uefa",
          "variant": "happened",
          "difficulty": "medium",
          "brief": "غلطة سراي فاز بكأس الاتحاد الأوروبي سنة 2000.",
          "subject": [
            "غلطة سراي",
            "Galatasaray"
          ],
          "prompt": "أي سنة فاز غلطة سراي بكأس الاتحاد الأوروبي؟",
          "correctValue": 2000,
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
              "url": "https://en.wikipedia.org/wiki/2000_UEFA_Cup_final",
              "quote": "Galatasaray won 4–1 on penalties Date 17 May 2000"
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
          "capacity": 10
        },
        {
          "key": "country-of-currency",
          "name": "عملة أي دولة؟",
          "brief": "اسم العملة على البطاقة، والجواب أي دولة تستخدمها.",
          "prompt": "عملة أي دولة؟",
          "capacity": 5
        }
      ],
      "capacity": 15,
      "bank": [
        {
          "key": "cur-tr",
          "variant": "currency-of-country",
          "difficulty": "easy",
          "brief": "عملة تركيا: ليرة تركية.",
          "subject": [
            "تركيا"
          ],
          "cardText": "تركيا",
          "accepted": [
            "ليرة",
            "ليرة تركية",
            "lira",
            "TRY"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "TÜRKİYE · Turkish Lira · TRY"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "ليرة تركية"
            }
          ],
          "tags": [
            "currency:ليرة",
            "country:tr"
          ]
        },
        {
          "key": "cur-in",
          "variant": "currency-of-country",
          "difficulty": "easy",
          "brief": "عملة الهند: روبية هندية.",
          "subject": [
            "الهند"
          ],
          "cardText": "الهند",
          "accepted": [
            "روبية",
            "روبية هندية",
            "rupee",
            "rupiah",
            "INR"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "INDIA · Indian Rupee · INR"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "روبية هندي"
            }
          ],
          "tags": [
            "currency:روبية",
            "country:in"
          ]
        },
        {
          "key": "cur-pk",
          "variant": "currency-of-country",
          "difficulty": "easy",
          "brief": "عملة باكستان: روبية باكستانية.",
          "subject": [
            "باكستان"
          ],
          "cardText": "باكستان",
          "accepted": [
            "روبية",
            "روبية باكستانية",
            "rupee",
            "rupiah",
            "PKR"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "PAKISTAN · Pakistan Rupee · PKR"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "روبية باكستاني"
            }
          ],
          "tags": [
            "currency:روبية",
            "country:pk"
          ]
        },
        {
          "key": "cur-ir",
          "variant": "currency-of-country",
          "difficulty": "medium",
          "brief": "عملة إيران: ريال إيراني.",
          "subject": [
            "إيران"
          ],
          "cardText": "إيران",
          "accepted": [
            "ريال",
            "تومان",
            "ريال إيراني",
            "riyal",
            "rial",
            "IRR"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "IRAN (ISLAMIC REPUBLIC OF) · Iranian Rial · IRR"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "ريال إيراني"
            }
          ],
          "tags": [
            "currency:ريال",
            "country:ir"
          ]
        },
        {
          "key": "cur-np",
          "variant": "currency-of-country",
          "difficulty": "medium",
          "brief": "عملة نيبال: روبية نيبالية.",
          "subject": [
            "نيبال"
          ],
          "cardText": "نيبال",
          "accepted": [
            "روبية",
            "روبية نيبالية",
            "rupee",
            "rupiah",
            "NPR"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "NEPAL · Nepalese Rupee · NPR"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "روبية نيبالي"
            }
          ],
          "tags": [
            "currency:روبية",
            "country:np"
          ]
        },
        {
          "key": "cur-lk",
          "variant": "currency-of-country",
          "difficulty": "medium",
          "brief": "عملة سريلانكا: روبية سريلانكية.",
          "subject": [
            "سريلانكا"
          ],
          "cardText": "سريلانكا",
          "accepted": [
            "روبية",
            "روبية سريلانكية",
            "rupee",
            "rupiah",
            "LKR"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "SRI LANKA · Sri Lanka Rupee · LKR"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "روبية سريلانكية"
            }
          ],
          "tags": [
            "currency:روبية",
            "country:lk"
          ]
        },
        {
          "key": "cur-bd",
          "variant": "currency-of-country",
          "difficulty": "medium",
          "brief": "عملة بنغلاديش: تاكا بنغلاديشي.",
          "subject": [
            "بنغلاديش"
          ],
          "cardText": "بنغلاديش",
          "accepted": [
            "تاكا",
            "تاكا بنغلاديشي",
            "taka",
            "BDT"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "BANGLADESH · Taka · BDT"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "تاكا بنغلاديشي"
            }
          ],
          "tags": [
            "currency:تاكا",
            "country:bd"
          ]
        },
        {
          "key": "cur-af",
          "variant": "currency-of-country",
          "difficulty": "medium",
          "brief": "عملة أفغانستان: أفغاني.",
          "subject": [
            "أفغانستان"
          ],
          "cardText": "أفغانستان",
          "accepted": [
            "أفغاني",
            "afghani",
            "AFN"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "AFGHANISTAN · Afghani · AFN"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "أفغاني"
            }
          ],
          "tags": [
            "currency:أفغاني",
            "country:af"
          ]
        },
        {
          "key": "cur-ge",
          "variant": "currency-of-country",
          "difficulty": "medium",
          "brief": "عملة جورجيا: لاري جورجي.",
          "subject": [
            "جورجيا"
          ],
          "cardText": "جورجيا",
          "accepted": [
            "لاري",
            "لاري جورجي",
            "lari",
            "GEL"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "GEORGIA · Lari · GEL"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "لارى جورجي"
            }
          ],
          "tags": [
            "currency:لاري",
            "country:ge"
          ]
        },
        {
          "key": "cur-az",
          "variant": "currency-of-country",
          "difficulty": "medium",
          "brief": "عملة أذربيجان: مانات أذربيجاني.",
          "subject": [
            "أذربيجان"
          ],
          "cardText": "أذربيجان",
          "accepted": [
            "مانات",
            "مانات أذربيجاني",
            "manat",
            "AZN"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "AZERBAIJAN · Azerbaijan Manat · AZN"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "مانات أذربيجان"
            }
          ],
          "tags": [
            "currency:مانات",
            "country:az"
          ]
        },
        {
          "key": "single-taka",
          "variant": "country-of-currency",
          "difficulty": "medium",
          "brief": "دولة عملتها «تاكا».",
          "subject": [
            "تاكا"
          ],
          "cardText": "تاكا",
          "accepted": [
            "بنغلاديش",
            "بنجلاديش",
            "بنقلاديش",
            "بنغلادش",
            "Bangladesh"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "BANGLADESH · Taka · BDT"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "تاكا بنغلاديشي"
            }
          ],
          "tags": [
            "currency:تاكا"
          ]
        },
        {
          "key": "single-lari",
          "variant": "country-of-currency",
          "difficulty": "medium",
          "brief": "دولة عملتها «لاري».",
          "subject": [
            "لاري"
          ],
          "cardText": "لاري",
          "accepted": [
            "جورجيا",
            "Georgia"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "GEORGIA · Lari · GEL"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "لارى جورجي"
            }
          ],
          "tags": [
            "currency:لاري"
          ]
        },
        {
          "key": "single-manat",
          "variant": "country-of-currency",
          "difficulty": "medium",
          "brief": "دولة عملتها «مانات».",
          "subject": [
            "مانات"
          ],
          "cardText": "مانات",
          "accepted": [
            "أذربيجان",
            "تركمانستان",
            "تركمنستان",
            "Azerbaijan",
            "Turkmenistan"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "AZERBAIJAN · Azerbaijan Manat · AZN"
            },
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "TURKMENISTAN · Turkmenistan New Manat · TMT"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "مانات أذربيجان"
            }
          ],
          "tags": [
            "currency:مانات"
          ]
        },
        {
          "key": "except-lira",
          "variant": "country-of-currency",
          "difficulty": "easy",
          "brief": "دولة عملتها «ليرة، غير تركيا».",
          "subject": [
            "ليرة، غير تركيا"
          ],
          "cardText": "ليرة، غير تركيا",
          "accepted": [
            "سوريا",
            "لبنان",
            "سوريه",
            "Syria",
            "Lebanon"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "SYRIAN ARAB REPUBLIC · Syrian Pound · SYP"
            },
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "LEBANON · Lebanese Pound · LBP"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "ليرة سورية"
            }
          ],
          "tags": [
            "currency:ليرة"
          ]
        },
        {
          "key": "except-rupee",
          "variant": "country-of-currency",
          "difficulty": "easy",
          "brief": "دولة عملتها «روبية، غير الهند».",
          "subject": [
            "روبية، غير الهند"
          ],
          "cardText": "روبية، غير الهند",
          "accepted": [
            "إندونيسيا",
            "باكستان",
            "نيبال",
            "سريلانكا",
            "بوتان",
            "موريشيوس",
            "سيشل",
            "سيلان",
            "سيرلانكا",
            "موريشس",
            "سيشيل",
            "Indonesia",
            "Pakistan",
            "Nepal",
            "Sri Lanka",
            "Bhutan",
            "Mauritius",
            "Seychelles"
          ],
          "readings": [
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "INDONESIA · Rupiah · IDR"
            },
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "PAKISTAN · Pakistan Rupee · PKR"
            },
            {
              "source": "SIX, ISO 4217 list one (2026-09-17)",
              "url": "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
              "quote": "NEPAL · Nepalese Rupee · NPR"
            },
            {
              "source": "Unicode CLDR, Arabic currency names",
              "url": "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-numbers-full/main/ar/currencies.json",
              "quote": "روبية إندونيسية"
            }
          ],
          "tags": [
            "currency:روبية"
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
          "brief": "الهندي والباكستاني والتركي في جملة يومية",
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
