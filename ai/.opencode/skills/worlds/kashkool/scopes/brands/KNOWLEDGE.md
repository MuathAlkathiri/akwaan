# Scope Knowledge Profile: brands

## Identity / Boundaries
«ماركات». الشعارات والعطور هي قلب النطاق. ماركات الملابس والشنط والساعات والعطور والأثاث والألعاب والبنوك والاتصالات، ومعها السعودية المشهورة.

## Strong Content Territories
- شعار له شكل تعرفه بدون الاسم.
- عطر تعرفه من قارورته.
- قصة ماركة تقلب اللي في بالك.

## Weak / Boring Territories
- ماركة ما لها محل ولا إعلان في السعودية.
- أرقام أرباح وأسهم وترتيب شركات.
- شعار كله حروف، لأن مسح الاسم يمسح السؤال.

## Ambiguity Traps
- «أول محل» و«التأسيس» و«أول منتج» ثلاث سنوات مختلفة: السؤال يسمي وحدة بس.
- الشعار تغيّر أكثر من مرة: نأخذ الحالي أو الأشهر، ولا نخلط.
- المالك المباشر غير المجموعة الأم: السؤال يحدد.
- اسم العطر ينكتب بالعربي بأكثر من شكل، فينقبل كله ومعه الإنجليزي.

## Pictures
Families that show a picture (4): «شعار مين؟»، «وش هالعطر؟»، «المنتج من أي ماركة؟»، «تذكّر لون الشعار».
Each is `realPicture`: the engine searches for the real picture and never makes
one, looks at it before attaching it, and refuses a generated, redrawn or
look-alike one. Without such a picture the question is dropped.

## Re-check
Facts that change: «مين يملكها؟». Read again from a current source on the day of a batch, and every three months for what is live.

## Families
Approved by the owner, 2026-12-27. The examples of that review are samples, not
checked facts, so none is written here as an item: every fact goes through the
engine's fact check. The drawing families («ارسم الشعار»، «ارسم المنتج») are not here: their challenge
is not in code (see `SCOPE.md`).

| Family | Name | اقرأ خصمك | مين أقرب | القنبلة | Answer modes | Status |
|---|---|---|---|---|---|---|
| `brand-logo-mark` | شعار مين؟ | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | match | active |
| `perfume-bottle` | وش هالعطر؟ | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | match | active |
| `product-maker` | المنتج من أي ماركة؟ | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | match | active |
| `brand-first-product` | وش كانت تبيع أول؟ | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `perfume-maker` | العطر من أي ماركة؟ | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `brand-owner` | مين يملكها؟ | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `brand-name-story` | وش قصة الاسم؟ | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `brand-country` | من أي دولة؟ | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | paused |
| `brand-start-year` | متى بدأت؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | active |
| `brand-story-number` | أرقام من القصة | DO_NOT_FORCE | GOOD | DO_NOT_FORCE | closest | active |
| `logo-colour-recall` | تذكّر لون الشعار | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | active |
| `ad-line-mimic` | قلّد الإعلان | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | paused |

`brand-country` (2026-12-28) is fed by the engine's fact store: its `factRecipe`
says how a brand is found and proved. It opens by itself once the store is on
and holds enough facts.

## Machine-Readable Family Catalog

```akwaan-families
{
  "version": 1,
  "scope": "kashkool.brands",
  "families": [
    {
      "familyKey": "brand-logo-mark",
      "name": "شعار مين؟",
      "description": "شعار ماركة معروفة في السعودية لحاله. الشعار الرسمي الحقيقي، والشكل هو السؤال. ممنوع شعار كله حروف، وممنوع المطاعم والبقالة والسيارات والتطبيقات. imageKind «club-or-brand-mark». إذا على الصورة اسم مكتوب ينمسح الاسم بس، والشي نفسه ما يتغير.",
      "playerSolve": "نظرة وحدة على الشكل وتقول الماركة.",
      "modality": "image",
      "evidenceType": "image",
      "imageAcquisition": "retrieve",
      "realPicture": true,
      "scalability": "HIGH",
      "mechanicFit": {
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
          "key": "world-mark",
          "name": "ماركة عالمية",
          "brief": "The official mark of a worldwide fashion, sport, watch, toy or energy brand, without its written name.",
          "prompt": "شعار مين؟"
        },
        {
          "key": "saudi-mark",
          "name": "ماركة سعودية",
          "brief": "The official mark of a well-known Saudi brand (bank, telecom, retail, oil), without its written name. Only a mark with a shape of its own.",
          "prompt": "شعار مين؟"
        }
      ],
      "capacity": 150
    },
    {
      "familyKey": "perfume-bottle",
      "name": "وش هالعطر؟",
      "description": "صورة حقيقية لقارورة عطر معروف عندنا، شكلها أو لونها يميّزه. الجواب اسم العطر، مو اسم الماركة. imageKind «object». إذا على الصورة اسم مكتوب ينمسح الاسم بس، والشي نفسه ما يتغير.",
      "playerSolve": "تعرف القارورة من شكلها.",
      "modality": "image",
      "evidenceType": "image",
      "imageAcquisition": "retrieve",
      "realPicture": true,
      "scalability": "HIGH",
      "mechanicFit": {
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
          "key": "bottle-shape",
          "name": "قارورة لها شكل",
          "brief": "A real product photo of a famous perfume whose bottle has a shape of its own.",
          "prompt": "وش هالعطر؟"
        },
        {
          "key": "bottle-colour",
          "name": "قارورة لها لون",
          "brief": "A real product photo of a famous perfume known by its bottle colour and cap.",
          "prompt": "وش هالعطر؟"
        }
      ],
      "capacity": 60
    },
    {
      "familyKey": "product-maker",
      "name": "المنتج من أي ماركة؟",
      "description": "صورة حقيقية لمنتج تصميمه يكشف ماركته بدون شعار ولا اسم. منتج أصلي، مو تقليد. imageKind «object». إذا على الصورة اسم مكتوب ينمسح الاسم بس، والشي نفسه ما يتغير.",
      "playerSolve": "التصميم نفسه يقول لك الماركة.",
      "modality": "image",
      "evidenceType": "image",
      "imageAcquisition": "retrieve",
      "realPicture": true,
      "scalability": "HIGH",
      "mechanicFit": {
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
          "key": "wear",
          "name": "لبس وجزم",
          "brief": "A real photo of shoes, clothes or a cap whose design belongs to one brand.",
          "prompt": "المنتج من أي ماركة؟"
        },
        {
          "key": "carry",
          "name": "شنط وإكسسوارات",
          "brief": "A real photo of a bag, watch, glasses or jewellery whose design belongs to one brand.",
          "prompt": "المنتج من أي ماركة؟"
        },
        {
          "key": "home",
          "name": "بيت وألعاب",
          "brief": "A real photo of a toy or a home product whose design belongs to one brand.",
          "prompt": "المنتج من أي ماركة؟"
        }
      ],
      "capacity": 70
    },
    {
      "familyKey": "brand-first-product",
      "name": "وش كانت تبيع أول؟",
      "description": "أول شي باعته ماركة معروفة قبل اللي نعرفها فيه. الخيارات الغلط أشياء تنصدق من نفس الزمن.",
      "playerSolve": "تخمّن بداية ما تتوقعها، والخصم يقرأ ترددك.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "HIGH",
      "mechanicFit": {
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
          "key": "first-goods",
          "name": "أول بضاعة",
          "brief": "«وش كانت تبيع {ماركة} أول ما فتحت؟»"
        },
        {
          "key": "first-famous",
          "name": "أول شهرة",
          "brief": "«وش أول شي اشتهرت فيه {ماركة}؟»"
        }
      ],
      "capacity": 60
    },
    {
      "familyKey": "perfume-maker",
      "name": "العطر من أي ماركة؟",
      "description": "اسم عطر مشهور والجواب ماركته. الخيارات الغلط ماركات لها عطور قريبة منه.",
      "playerSolve": "اللي يحب العطور واثق، والباقي يخمّن.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "HIGH",
      "mechanicFit": {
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
          "key": "men",
          "name": "رجالي",
          "brief": "«{عطر} من أي ماركة؟» لعطر رجالي معروف."
        },
        {
          "key": "women",
          "name": "نسائي",
          "brief": "«{عطر} من أي ماركة؟» لعطر نسائي معروف."
        },
        {
          "key": "oud-local",
          "name": "عربي وعود",
          "brief": "«{عطر} من أي ماركة؟» لعطر من ماركة سعودية أو خليجية."
        }
      ],
      "capacity": 80
    },
    {
      "familyKey": "brand-owner",
      "name": "مين يملكها؟",
      "description": "ماركة معروفة ومين يملكها اليوم. الحقيقة هنا تتغير: تنراجع من مصدر حديث يوم التوليد، ومرة ثانية كل ثلاث شهور.",
      "playerSolve": "تربط بين اسمين ما توقعت بينهم علاقة.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "HIGH",
      "mechanicFit": {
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
          "key": "owned-by",
          "name": "تملكها مين؟",
          "brief": "«{ماركة} تملكها أي شركة؟»"
        },
        {
          "key": "bought-by",
          "name": "اشتراها مين؟",
          "brief": "«{ماركة} اشترتها أي مجموعة؟» لصفقة تمت وانتهت."
        }
      ],
      "capacity": 45
    },
    {
      "familyKey": "brand-name-story",
      "name": "وش قصة الاسم؟",
      "description": "أصل اسم ماركة أو معناه، والمصدر الماركة نفسها. القصص اللي تكذّبها الماركة ممنوعة إلا كخيار غلط.",
      "playerSolve": "اسم تقوله كل يوم، والحين تفكر فيه.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "HIGH",
      "mechanicFit": {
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
          "key": "meaning",
          "name": "معنى الاسم",
          "brief": "«وش معنى اسم {ماركة}؟»"
        },
        {
          "key": "named-after",
          "name": "على اسم مين؟",
          "brief": "«{ماركة} جاي من اسم مين؟»"
        },
        {
          "key": "letters",
          "name": "حروف الاسم",
          "brief": "«أول حرفين في {ماركة} وش يعنون؟»"
        }
      ],
      "capacity": 50
    },
    {
      "familyKey": "brand-country",
      "name": "من أي دولة؟",
      "description": "بلد ماركة معروفة عندنا، البلد اللي بدأت فيه. مصدرين مستقلين على الأقل، ودليل إنها معروفة في السعودية. ممنوع ماركة بلدها مكتوب في اسمها.",
      "playerSolve": "تشتري منها من سنين، وتحسبها من بلد ثاني.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "HIGH",
      "mechanicFit": {
        "read-your-opponent": "EXCELLENT",
        "closest": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "status": "paused",
      "pausedReason": "تنفتح لحالها إذا اشتغل مخزن الحقائق وصار لها حقائق مؤكدة (2026-12-28).",
      "variants": [
        {
          "key": "origin",
          "name": "بلدها",
          "brief": "«ماركة {ماركة} من أي دولة؟»"
        }
      ],
      "factRecipe": {
        "kind": "fixed",
        "opensWithFacts": true,
        "subject": "a consumer brand with shops or adverts in Saudi Arabia: clothes, shoes, bags, watches, perfume, furniture or toys. Not food, drinks, restaurants, cars, phones, apps or airlines",
        "search": {
          "discover": [
            {
              "q": "أشهر ماركات الملابس في السعودية",
              "country": "sa",
              "language": "ar"
            },
            {
              "q": "ماركات عطور مشهورة في السعودية",
              "country": "sa",
              "language": "ar"
            },
            {
              "q": "ماركات شنط وساعات مشهورة في السعودية",
              "country": "sa",
              "language": "ar"
            },
            {
              "q": "ماركات أثاث وألعاب في مولات السعودية",
              "country": "sa",
              "language": "ar"
            },
            {
              "q": "ماركات أحذية رياضية مشهورة في السعودية",
              "country": "sa",
              "language": "ar"
            },
            {
              "q": "ماركات محلات الرياض بارك",
              "country": "sa",
              "language": "ar"
            },
            {
              "q": "ماركات محلات مول العرب جدة",
              "country": "sa",
              "language": "ar"
            }
          ],
          "confirm": [
            {
              "q": "{english} brand founded in which country",
              "country": "us",
              "language": "en"
            },
            {
              "q": "ماركة {name} من أي دولة",
              "country": "sa",
              "language": "ar"
            }
          ],
          "known": [
            {
              "q": "{name} السعودية فروع",
              "country": "sa",
              "language": "ar"
            }
          ]
        },
        "sources": {
          "first": [
            "wikipedia.org",
            "britannica.com"
          ],
          "refuse": [
            "tiktok.com",
            "instagram.com",
            "facebook.com",
            "x.com",
            "twitter.com",
            "youtube.com",
            "pinterest.com",
            "snapchat.com",
            "reddit.com",
            "quora.com"
          ]
        },
        "asks": [
          {
            "variant": "origin",
            "value": "country",
            "find": "the country the brand comes from: where it was founded, or the country a page says it is of. The value is the name of the country or its people (Sweden, Swedish), never a city or a state alone. Report also a different country a page gives as its home today. Not where its products are made or who owns it",
            "prompt": "ماركة {name} من أي دولة؟",
            "reason": "{value} بلد {name}، ماركة معروفة عندنا بعد.",
            "near": [
              ["أمريكا", "ألمانيا", "إيطاليا", "فرنسا", "بريطانيا", "إسبانيا", "اليابان", "السويد", "سويسرا", "هولندا", "الدنمارك"],
              ["السعودية", "الإمارات", "الكويت", "قطر", "البحرين", "لبنان"],
              ["الصين", "كوريا الجنوبية", "تايوان", "سنغافورة", "تايلند", "إندونيسيا", "ماليزيا"]
            ],
            "nearReason": "{value} لها ماركات معروفة، بس هذي مو منها."
          }
        ],
        "accept": {
          "sources": 2
        },
        "known": {
          "kinds": [
            "saudi-news",
            "saudi-official",
            "arabic-pages"
          ],
          "atLeast": 1
        }
      }
    },
    {
      "familyKey": "brand-start-year",
      "name": "متى بدأت؟",
      "description": "سنة تأسيس ماركة أو سنة أول محل لها. السؤال يحدد وحدة منهم بالكلمة. الجواب سنة ميلادية وحدة على مؤشر `calendar-year` بدون وحدة. لازم لها مصدر رسمي، وإذا اختلفت المصادر على السنة ينترك السؤال.",
      "playerSolve": "تقدّرها من عمرك ومتى سمعت فيها.",
      "modality": "numeric-estimation",
      "evidenceType": "none",
      "closestSliderMode": "numeric-range",
      "scalability": "HIGH",
      "mechanicFit": {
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
          "key": "founded",
          "name": "سنة التأسيس",
          "brief": "«متى تأسست {ماركة}؟»"
        },
        {
          "key": "first-shop",
          "name": "أول محل",
          "brief": "«متى فتح أول محل {ماركة}؟»"
        }
      ],
      "capacity": 90
    },
    {
      "familyKey": "brand-story-number",
      "name": "أرقام من القصة",
      "description": "رقم واحد مشهور من قصة ماركة، موثق، وله شي تقيسه عليه. ممنوع التقديرات والأرباح.",
      "playerSolve": "تقيس الرقم على اللي تعرفه اليوم.",
      "modality": "numeric-estimation",
      "evidenceType": "none",
      "closestSliderMode": "numeric-range",
      "scalability": "HIGH",
      "mechanicFit": {
        "read-your-opponent": "DO_NOT_FORCE",
        "closest": "GOOD",
        "bomb": "DO_NOT_FORCE"
      },
      "answerModes": [
        "closest"
      ],
      "status": "active",
      "variants": [
        {
          "key": "price",
          "name": "سعر أو مبلغ",
          "brief": "«بكم دولار اشترت {ماركة} شعارها؟»"
        },
        {
          "key": "age-count",
          "name": "عمر أو عدد",
          "brief": "«كم كان عمر مؤسس {ماركة} يوم أسسها؟»"
        }
      ],
      "capacity": 30
    },
    {
      "familyKey": "logo-colour-recall",
      "name": "تذكّر لون الشعار",
      "description": "الشعار الرسمي بالألوان 3 ثواني ثم يصير أبيض وأسود، واللاعب يختار درجة لونه. لون واحد قوي يملأ الشعار. ممنوع الأسود والأبيض والرمادي والذهبي والبني. السؤال ما يقول اسم اللون. اسم الماركة عادي يظهر لأنه مو الجواب. المحرك يقيس الدرجة من الصورة نفسها.",
      "playerSolve": "تثبّت اللون في بالك ثم تختار أقرب درجة.",
      "modality": "image",
      "evidenceType": "image",
      "imageAcquisition": "retrieve",
      "realPicture": true,
      "closestSliderMode": "colour-hue",
      "scalability": "HIGH",
      "mechanicFit": {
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
          "key": "one-colour",
          "name": "شعار بلون واحد",
          "brief": "«وش درجة لون شعار {ماركة}؟» والقطعة هي الشعار كله.",
          "closestSliderMode": "colour-hue"
        },
        {
          "key": "part-colour",
          "name": "جزء من الشعار",
          "brief": "«وش درجة لون {جزء} في شعار {ماركة}؟» والقطعة جزء واحد واضح.",
          "closestSliderMode": "colour-hue"
        }
      ],
      "capacity": 40
    },
    {
      "familyKey": "ad-line-mimic",
      "name": "قلّد الإعلان",
      "description": "جملة إعلان مشهورة يقولها إنسان، من 2 إلى 4 ثواني، من الإعلان الأصلي. كلام مو موسيقى. إعلانات المشروبات مسموحة في هالعائلة بس.",
      "playerSolve": "تسمع الجملة وتقلدها بنفس النبرة.",
      "modality": "audio",
      "evidenceType": "audio",
      "closestSliderMode": "voice-mimic",
      "scalability": "MEDIUM",
      "mechanicFit": {
        "read-your-opponent": "DO_NOT_FORCE",
        "closest": "EXCELLENT",
        "bomb": "DO_NOT_FORCE"
      },
      "answerModes": [
        "closest"
      ],
      "status": "paused",
      "pausedReason": "تنتظر مقاطع يسمعها المالك ويختارها. الروابط في content-sources/kashkool/brands/voice-candidates.json مرشحة بالعنوان بس، وما سمعها أحد (2026-12-27).",
      "variants": [
        {
          "key": "ad-line",
          "name": "جملة إعلان",
          "brief": "جملة وحدة علقت في راس الناس",
          "closestSliderMode": "voice-mimic"
        }
      ],
      "capacity": 50
    }
  ]
}
```
