# Scope Knowledge Profile: trends

## Identity / Boundaries
«ترندات». ترندات صارت ذكرى، ومعها الجديد أول بأول. ترند كبر وعرفه الكل عندنا: لعبة أو تحدي أو ميم أو أغنية أو جملة.

## Strong Content Territories
- ترند انتشر وانتهى، وصار ذكرى.
- شي تشوفه بعينك: لعبة أو حركة أو ميم.
- جملة حافظها الكل.
- ترندات البنات والمراهقات: دمى وإكسسوارات وأغاني وتحديات. أغلب اللي يختارون النطاق منهم، فما يحتاج السؤال خلفية كورة.
- كل السنوات مفتوحة، القديم والجديد.

## Weak / Boring Territories
- ترند أسبوع في تطبيق واحد.
- شي ما وصل عندنا.

## Ambiguity Traps
- بداية الترند غير سنة انتشاره: نسأل عن سنة لها حدث موثق (نزول الأغنية أو اللعبة).
- أصل الميم كثير فيه كلام غلط: لازم مصدر أول.
- النطاق متجدد: ينراجع كل ثلاث شهور، واللي نسوه الناس يوقف.

## Pictures
Families that show a picture (1): «وش هالترند؟».
Each is `realPicture`: the engine searches for the real picture and never makes
one, looks at it before attaching it, and refuses a generated, redrawn or
look-alike one. Without such a picture the question is dropped.

## Re-check
Facts that change: «وش هالترند؟»، «وش قصة الترند؟»، «أصوات الترندات». Read again from a current source on the day of a batch, and every three months for what is live.

## Families
Approved by the owner, 2026-12-27. The examples of that review are samples, not
checked facts, so none is written here as an item: every fact goes through the
engine's fact check. The drawing families («ارسم الترند») are not here: their challenge
is not in code (see `SCOPE.md`).

| Family | Name | اقرأ خصمك | مين أقرب | القنبلة | Answer modes | Status |
|---|---|---|---|---|---|---|
| `trend-picture` | وش هالترند؟ | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | match | active |
| `trend-story` | وش قصة الترند؟ | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `trend-year` | متى صار الترند؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | paused |
| `trend-voice-mimic` | أصوات الترندات | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | paused |
| `catchphrase-mimic` | لزمات صارت ميمز | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | paused |

`trend-story` carries a `factRecipe` (2026-12-28): with the engine's fact store on
it asks only trends the engine found and proved, with at least two kinds of Saudi
evidence. A trend whose form is unclear is stopped, never guessed.
Its first question is the liveliest one the pages prove: what people do in it, what
is in it, or where it started; the maker or the singer comes last. Wrong options are
the true answers of other trends asked the same question. The templates
`what-people-do` and `what-is-in-it` are paused in the file and open with stored facts.
This year and the last are searched month by month, older ones year by year.

## Machine-Readable Family Catalog

```akwaan-families
{
  "version": 1,
  "scope": "kashkool.trends",
  "families": [
    {
      "familyKey": "trend-picture",
      "name": "وش هالترند؟",
      "description": "صورة حقيقية للعبة أو ميم أو تحدي مشهور، بدون كتابة. إذا فيها إنسان لازم يكون شخصية عامة. imageKind «object» للأشياء و«person» للمشاهير. إذا على الصورة اسم مكتوب ينمسح الاسم بس، والشي نفسه ما يتغير. الحقيقة هنا تتغير: تنراجع من مصدر حديث يوم التوليد، ومرة ثانية كل ثلاث شهور.",
      "playerSolve": "تعرفه من أول نظرة إذا كنت عايش على الجوال.",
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
          "key": "toy",
          "name": "لعبة أو شي",
          "brief": "A real photo of one toy or object that became a worldwide craze.",
          "prompt": "وش هالترند؟"
        },
        {
          "key": "meme",
          "name": "ميم",
          "brief": "The original picture of one world-famous meme, without its caption; an animal, a drawing or a public figure only.",
          "prompt": "وش هالميم؟"
        },
        {
          "key": "challenge",
          "name": "تحدي",
          "brief": "A real photo of public figures doing one famous challenge.",
          "prompt": "وش هالتحدي؟"
        }
      ],
      "capacity": 60
    },
    {
      "familyKey": "trend-story",
      "name": "وش قصة الترند؟",
      "description": "من وين جا ترند معروف، أو عشان وش كان، أو مين وراه. ما يستهزئ بأحد. الحقيقة هنا تتغير: تنراجع من مصدر حديث يوم التوليد، ومرة ثانية كل ثلاث شهور.",
      "playerSolve": "شاركت فيه، بس ما تعرف قصته.",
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
          "key": "for-what",
          "name": "عشان وش؟",
          "brief": "«{تحدي} كان عشان وش؟»"
        },
        {
          "key": "who-behind",
          "name": "مين وراه؟",
          "brief": "«{ترند} لأي {مغني أو شركة}؟»"
        },
        {
          "key": "from-where",
          "name": "من وين؟",
          "brief": "«{ميم} طلع من أي {مسلسل أو لعبة}؟»"
        },
        {
          "key": "what-people-do",
          "name": "وش يسوون فيه؟",
          "brief": "«وش يسوون في {تحدي أو رقصة أو ترند}؟»",
          "status": "paused",
          "pausedReason": "ينفتح لحاله إذا صار له حقائق مخزنة."
        },
        {
          "key": "what-is-in-it",
          "name": "وش فيه؟",
          "brief": "«وش داخل {أكلة أو مشروب}؟» أو وش يميز شكل الترند.",
          "status": "paused",
          "pausedReason": "ينفتح لحاله إذا صار له حقائق مخزنة."
        }
      ],
      "capacity": 60,
      "factRecipe": {
        "kind": "changing",
        "subject": "a trend that many people joined, wore, ate, sang, filmed or bought: a toy, a product, a game, a song, a sound, a dance, a challenge, a meme, a character, a food or drink, a photo style or filter, a beauty or fashion look, a decoration theme, or something many people posted in the same way. One thing with a name of its own, not a kind of thing. Any year. What girls and teenagers love counts as much as anything else",
        "forms": [
          "toy",
          "product",
          "game",
          "song",
          "sound",
          "dance",
          "challenge",
          "meme",
          "character",
          "food or drink",
          "photo style or filter",
          "beauty or fashion look",
          "decoration theme",
          "social media trend"
        ],
        "formWords": {
          "social media trend": ["trend", "viral", "ترند", "تريند"]
        },
        "leaveOut": [
          "general style, colour or material",
          "product category",
          "song named only in a chart or playlist",
          "event or advert campaign",
          "app or website"
        ],
        "mustSpread": true,
        "ownLine": ["song"],
        "search": {
          "discover": [
            {
              "q": "أشهر ترندات {year} في السعودية",
              "country": "sa",
              "language": "ar"
            },
            {
              "q": "ترندات البنات {year} السعودية",
              "country": "sa",
              "language": "ar"
            },
            {
              "q": "ألعاب ودمى صارت ترند {year} السعودية",
              "country": "sa",
              "language": "ar"
            },
            {
              "q": "أغاني ترند تيك توك {year} السعودية",
              "country": "sa",
              "language": "ar"
            },
            {
              "q": "تحديات انتشرت {year} السعودية",
              "country": "sa",
              "language": "ar"
            },
            {
              "q": "أكثر ما بحث عنه السعوديون في قوقل {year}",
              "country": "sa",
              "language": "ar"
            },
            {
              "q": "أكلات ومشروبات ترند {year} السعودية",
              "country": "sa",
              "language": "ar"
            },
            {
              "q": "ستايلات وفلاتر وديكور ترند {year} السعودية",
              "country": "sa",
              "language": "ar"
            },
            {
              "q": "biggest viral trends of {year} toys songs memes challenges",
              "country": "us",
              "language": "en"
            }
          ],
          "discoverMonthly": [
            {
              "q": "ترندات {month} {year} السعودية",
              "country": "sa",
              "language": "ar"
            },
            {
              "q": "biggest viral trends {month} {year}",
              "country": "us",
              "language": "en"
            }
          ],
          "confirm": [
            {
              "q": "{english} trend origin explained",
              "country": "us",
              "language": "en"
            },
            {
              "q": "قصة ترند {name}",
              "country": "sa",
              "language": "ar"
            }
          ],
          "known": [
            {
              "q": "ترند {name} السعودية",
              "country": "sa",
              "language": "ar"
            },
            {
              "q": "ترند {name} الرياض جدة",
              "country": "sa",
              "language": "ar"
            }
          ]
        },
        "sources": {
          "first": [
            "wikipedia.org",
            "knowyourmeme.com",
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
        "oldestYear": 2005,
        "asks": [
          {
            "variant": "what-people-do",
            "opensWithFacts": true,
            "value": "phrase",
            "forms": [
              "social media trend"
            ],
            "find": "what people post or do in it, in a few words from an Arabic page when one says it",
            "prompt": "وش ينشرون في ترند {name}؟",
            "reason": "{value}: هذا في ترند {name}."
          },
          {
            "variant": "what-people-do",
            "opensWithFacts": true,
            "value": "phrase",
            "forms": [
              "challenge"
            ],
            "find": "what people do in it, in a few words from an Arabic page when one says it",
            "prompt": "وش يسوون في تحدي {name}؟",
            "reason": "{value}: هذا تحدي {name}."
          },
          {
            "variant": "what-people-do",
            "opensWithFacts": true,
            "value": "phrase",
            "forms": [
              "dance"
            ],
            "find": "the move people make in it, in a few words from an Arabic page when one says it",
            "prompt": "وش الحركة في رقصة {name}؟",
            "reason": "{value}: هذي حركة رقصة {name}."
          },
          {
            "variant": "what-people-do",
            "opensWithFacts": true,
            "value": "phrase",
            "forms": [
              "sound"
            ],
            "find": "what people do with it in their clips, in a few words from an Arabic page when one says it",
            "prompt": "وش يسوون مع صوت {name}؟",
            "reason": "{value}: هذا مع صوت {name}."
          },
          {
            "variant": "what-people-do",
            "opensWithFacts": true,
            "value": "phrase",
            "forms": [
              "game"
            ],
            "find": "what the player does in it, in a few words from an Arabic page when one says it",
            "prompt": "وش تسوي في لعبة {name}؟",
            "reason": "{value}: هذا في لعبة {name}."
          },
          {
            "variant": "what-people-do",
            "opensWithFacts": true,
            "value": "phrase",
            "forms": [
              "photo style or filter"
            ],
            "find": "what people do in the picture, or what it turns them into, in a few words from an Arabic page when one says it",
            "prompt": "وش يسوون في صور {name}؟",
            "reason": "{value}: هذا في صور {name}."
          },
          {
            "variant": "what-is-in-it",
            "opensWithFacts": true,
            "value": "phrase",
            "forms": [
              "food or drink"
            ],
            "find": "what is inside it or on it, in a few words from an Arabic page when one says it",
            "prompt": "وش داخل {name}؟",
            "reason": "{value}: هذا داخل {name}."
          },
          {
            "variant": "what-is-in-it",
            "opensWithFacts": true,
            "value": "phrase",
            "forms": [
              "toy"
            ],
            "find": "the animal, creature or thing it looks like, in a few words from an Arabic page when one says it",
            "prompt": "{name} على شكل وش؟",
            "reason": "{value}: هذا شكل {name}."
          },
          {
            "variant": "what-is-in-it",
            "opensWithFacts": true,
            "value": "phrase",
            "forms": [
              "beauty or fashion look"
            ],
            "find": "what people wear, put on or do to their hair for it, in a few words from an Arabic page when one says it",
            "prompt": "وش يميز ستايل {name}؟",
            "reason": "{value}: هذا يميز ستايل {name}."
          },
          {
            "variant": "what-is-in-it",
            "opensWithFacts": true,
            "value": "phrase",
            "forms": [
              "decoration theme"
            ],
            "find": "what people put in the room or on the table for it, in a few words from an Arabic page when one says it",
            "prompt": "وش يحطون في ديكور {name}؟",
            "reason": "{value}: هذا في ديكور {name}."
          },
          {
            "variant": "from-where",
            "value": "phrase",
            "forms": [
              "food or drink",
              "beauty or fashion look",
              "decoration theme"
            ],
            "find": "the country or city where it started, as an Arabic page writes it when one does",
            "prompt": "وين بدأ ترند {name}؟",
            "reason": "ترند {name} بدأ في {value}."
          },
          {
            "variant": "from-where",
            "value": "text",
            "forms": [
              "sound",
              "dance"
            ],
            "find": "the song, film, series, programme or person it first came from",
            "prompt": "من وين جا ترند {name}؟",
            "reason": "ترند {name} جا من {value}."
          },
          {
            "variant": "from-where",
            "value": "text",
            "forms": [
              "meme",
              "character"
            ],
            "find": "the film, series, game, book or programme it first came from",
            "prompt": "{name} من وين طلع؟",
            "reason": "{name} طلع من {value}، وهو ترند ثاني."
          },
          {
            "variant": "for-what",
            "value": "text",
            "forms": [
              "challenge"
            ],
            "find": "the cause or purpose the challenge was made for",
            "prompt": "تحدي {name} كان عشان وش؟",
            "reason": "{value} كان هدف تحدي {name}."
          },
          {
            "value": "text",
            "variant": "who-behind",
            "forms": [
              "toy",
              "product",
              "game"
            ],
            "find": "the company or brand that makes it",
            "prompt": "أي شركة ورا {name}؟",
            "reason": "{value} ورا {name}، وهو ترند ثاني."
          },
          {
            "value": "text",
            "variant": "who-behind",
            "forms": [
              "song"
            ],
            "find": "the singer or band whose song it is",
            "prompt": "أغنية {name} لمين؟",
            "reason": "{value} صاحب أغنية {name}، وهي ترند ثاني."
          }
        ],
        "accept": {
          "sources": 2,
          "recheckDays": 90
        },
        "known": {
          "kinds": [
            "saudi-news",
            "saudi-official",
            "saudi-year-list",
            "arabic-pages",
            "saudi-social"
          ],
          "atLeast": 2,
          "older": {
            "years": 2,
            "atLeast": 3
          }
        }
      }
    },
    {
      "familyKey": "trend-year",
      "name": "متى صار الترند؟",
      "description": "سنة نزول أغنية أو لعبة أو فيديو صار ترند. السؤال عن النزول، مو عن الانتشار. الجواب سنة ميلادية وحدة على مؤشر `calendar-year` بدون وحدة. لازم لها مصدر رسمي، وإذا اختلفت المصادر على السنة ينترك السؤال. والنطاق ينراجع كل ثلاث شهور.",
      "playerSolve": "تتذكر وين كنت، بس السنة تضيع.",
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
      "status": "paused",
      "pausedReason": "أوقفها المالك 2026-12-28: مدرسية أو صعبة. الترندات تنكتب باليد.",
      "variants": [
        {
          "key": "released",
          "name": "متى نزل؟",
          "brief": "«متى نزلت {أغنية أو لعبة}؟»"
        },
        {
          "key": "happened",
          "name": "متى صار؟",
          "brief": "«متى صار {تحدي}؟» لتحدي له حدث واحد موثق."
        }
      ],
      "capacity": 50
    },
    {
      "familyKey": "trend-voice-mimic",
      "name": "أصوات الترندات",
      "description": "جملة أو صرخة مشهورة لشخصية عامة، من 2 إلى 4 ثواني، من المقطع الأصلي. من مشاهير بس، وممنوع شخص عادي أو طفل. الحقيقة هنا تتغير: تنراجع من مصدر حديث يوم التوليد، ومرة ثانية كل ثلاث شهور.",
      "playerSolve": "تسمعها وتقلدها، والأقرب يفوز.",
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
      "pausedReason": "تنتظر مقاطع يسمعها المالك ويختارها. الروابط في content-sources/kashkool/trends/voice-candidates.json مرشحة بالعنوان بس، وما سمعها أحد (2026-12-27).",
      "variants": [
        {
          "key": "famous-shout",
          "name": "جملة مشهور",
          "brief": "جملة شخصية عامة صارت ترند",
          "closestSliderMode": "voice-mimic"
        }
      ],
      "capacity": 60
    },
    {
      "familyKey": "catchphrase-mimic",
      "name": "لزمات صارت ميمز",
      "description": "جملة من مسرحية أو مسلسل قديم صارت ميم، بصوت الممثل نفسه، من 2 إلى 4 ثواني من العمل الأصلي.",
      "playerSolve": "الكبار يعرفونها قبل الصغار.",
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
      "pausedReason": "تنتظر مقاطع يسمعها المالك ويختارها. الروابط في content-sources/kashkool/trends/voice-candidates.json مرشحة بالعنوان بس، وما سمعها أحد (2026-12-27).",
      "variants": [
        {
          "key": "stage-line",
          "name": "جملة من مسرحية أو مسلسل",
          "brief": "جملة ممثل معروف حافظها الكل",
          "closestSliderMode": "voice-mimic"
        }
      ],
      "capacity": 80
    }
  ]
}
```
