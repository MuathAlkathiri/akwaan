# Scope Knowledge Profile: aviation

## Identity / Boundaries
«طيران». طيارات وخطوط ومطارات وطاقم. اللي يشوفه المسافر العادي: الخطوط والطيارات المشهورة والمطار وكلام الكابتن.

## Strong Content Territories
- ذيل طيارة تعرفه من المطار.
- سؤال سألته نفسك وأنت راكب.
- رقم تقيسه على رحلة ركبتها.

## Weak / Boring Territories
- موديل ما يفرقه إلا المتخصص.
- مواصفات محركات.
- طيارات حربية وأسلحة.

## Ambiguity Traps
- الشركة تغيّر ألوانها: نأخذ الذيل الحالي أو الأشهر.
- رمز المطار غير رمز المدينة، ولندن وباريس فيها أكثر من مطار: السؤال عن المدينة.
- عدد الركاب الأقصى غير العادي: السؤال يقول «أقصى شي».
- الخرافات كثيرة هنا: لازم مصدر طيران رسمي.
- ممنوع أي خطوط أو مطار أو مدينة من إسرائيل.

## Pictures
Families that show a real picture (6): «وش هالخطوط؟»، «وش هالطيارة؟»، «وش هالشي في المطار؟»، «وش هالمطار؟»، «من شباك الطيارة»، «زي أي خطوط؟».
Each is `realPicture`: the engine searches for the real picture and never makes
one, looks at it before attaching it, and refuses a generated, redrawn or
look-alike one. Without such a picture the question is dropped.

## Re-check
No family here asks about a fact that changes by itself.

## Families
Approved by the owner, 2026-12-27, and in two more rounds on 2026-12-28 and
2026-12-29, which also paused the dull ones. The examples of that review are samples, not
checked facts, so none is written here as an item: every fact goes through the
engine's fact check. The drawing families («ارسمها وهي تطير»، «في المطار») are not here: their challenge
is not in code (see `SCOPE.md`).

| Family | Name | اقرأ خصمك | مين أقرب | القنبلة | Answer modes | Status |
|---|---|---|---|---|---|---|
| `airline-tail` | وش هالخطوط؟ | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | match | active |
| `aircraft-name` | وش هالطيارة؟ | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | match | active |
| `airport-object` | وش هالشي في المطار؟ | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | match | paused |
| `plane-secrets` | أسرار الطيارة | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `pilot-words` | كلام الطيارين | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `airport-code-city` | من وين لوين؟ | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | paused |
| `flight-firsts` | أول مرة في السما | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `aircraft-number` | أرقام الطيارات | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | active |
| `aviation-year` | متى صارت؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | paused |
| `airport-distance` | كم كيلو بينهم؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | paused |
| `airport-look` | وش هالمطار؟ | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | match | active |
| `from-the-window` | من شباك الطيارة | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | match | active |
| `what-if-flight` | وش يصير لو؟ | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `happened-in-air` | صار في الجو | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `crew-uniform` | زي أي خطوط؟ | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | match | paused |
| `airport-call` | نداء المطار | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | paused |

`airport-distance` and `airport-code-city` («من وين لوين؟») are fed by the
engine's fact store: each `factRecipe` names a dataset and the code writes every
number and option. They open by themselves once the store is on and an admin has
started their collection job, which searches nothing and costs nothing.

## Machine-Readable Family Catalog

```akwaan-families
{
  "version": 1,
  "scope": "kashkool.aviation",
  "families": [
    {
      "familyKey": "airline-tail",
      "name": "وش هالخطوط؟",
      "description": "صورة حقيقية لذيل طيارة ركاب عليه رمز شركتها. الرمز يكفي بدون الاسم. imageKind «vehicle». إذا على الصورة اسم مكتوب ينمسح الاسم بس، والشي نفسه ما يتغير.",
      "playerSolve": "الذيل لحاله يكفي.",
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
          "key": "gulf-arab",
          "name": "خليجية وعربية",
          "brief": "A real photo of the tail of a Gulf or Arab airline, its symbol clear.",
          "prompt": "وش هالخطوط؟"
        },
        {
          "key": "world",
          "name": "عالمية",
          "brief": "A real photo of the tail of a world airline whose symbol is famous.",
          "prompt": "وش هالخطوط؟"
        }
      ],
      "capacity": 60
    },
    {
      "familyKey": "aircraft-name",
      "name": "وش هالطيارة؟",
      "description": "صورة حقيقية لطيارة أو نوع طيران يعرفه الكل من شكله. المشهور بس. imageKind «vehicle». إذا على الصورة اسم مكتوب ينمسح الاسم بس، والشي نفسه ما يتغير.",
      "playerSolve": "شكلها ما ينغلط فيه.",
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
          "key": "famous-plane",
          "name": "طيارة مشهورة",
          "brief": "A real photo of a world-famous aircraft known by its shape.",
          "prompt": "وش هالطيارة؟"
        },
        {
          "key": "flying-kind",
          "name": "نوع يطير",
          "brief": "A real photo of a kind of aircraft everyone can name.",
          "prompt": "وش اسم هالنوع؟"
        }
      ],
      "capacity": 40
    },
    {
      "familyKey": "airport-object",
      "name": "وش هالشي في المطار؟",
      "description": "صورة حقيقية لشي في المطار أو في الطيارة، له اسم واحد معروف. imageKind «object». إذا على الصورة اسم مكتوب ينمسح الاسم بس، والشي نفسه ما يتغير.",
      "playerSolve": "تشوفه كل سفرة، بس وش اسمه؟",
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
      "status": "paused",
      "pausedReason": "أوقفها المالك 2026-12-28: مدرسية أو صعبة. مكانها «من شباك الطيارة».",
      "variants": [
        {
          "key": "ground",
          "name": "في الساحة",
          "brief": "A real photo of one thing on the airfield or outside the terminal.",
          "prompt": "وش هالشي؟"
        },
        {
          "key": "inside",
          "name": "جوّا المطار والطيارة",
          "brief": "A real photo of one thing inside the terminal or the cabin.",
          "prompt": "وش هالشي؟"
        }
      ],
      "capacity": 40
    },
    {
      "familyKey": "plane-secrets",
      "name": "أسرار الطيارة",
      "description": "ليش يسوون كذا في الطيارة، من مصدر طيران رسمي.",
      "playerSolve": "سألت نفسك وأنت راكب.",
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
          "key": "why",
          "name": "ليش؟",
          "brief": "«ليش {شي يصير في الطيارة}؟»"
        },
        {
          "key": "what",
          "name": "وش هو؟",
          "brief": "«وش {صفة} {شي في الطيارة}؟»"
        }
      ],
      "capacity": 45
    },
    {
      "familyKey": "pilot-words",
      "name": "كلام الطيارين",
      "description": "كلمات الراديو وحروف الطيارين من القائمة الدولية الثابتة، وأصل كلمة مشهورة.",
      "playerSolve": "سمعتها في الأفلام.",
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
          "key": "letter",
          "name": "كلمة الحرف",
          "brief": "«وش كلمة حرف {حرف} عند الطيارين؟»"
        },
        {
          "key": "phrase",
          "name": "معنى أو أصل",
          "brief": "«{كلمة} عند الطيارين وش معناها؟»"
        }
      ],
      "capacity": 40
    },
    {
      "familyKey": "airport-code-city",
      "name": "من وين لوين؟",
      "description": "رمزين مطار زي ما تنكتب على التذكرة، والجواب الرحلة. الكود يكتب السؤال والخيارات من قائمة مطارات مفتوحة: مدينتين انطلاق في مدينتين وصول، فلازم تقرأ الرمزين. دخلت فيها عائلة «رمز أي مدينة؟» (المالك 2026-12-28).",
      "playerSolve": "تعرف نصها، وتستنتج الباقي من الحروف.",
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
      "pausedReason": "تنفتح لحالها إذا اشتغل مخزن الحقائق وصار لها حقائق مؤكدة (2026-12-29).",
      "variants": [
        {
          "key": "ticket",
          "name": "على التذكرة",
          "brief": "«التذكرة مكتوب عليها {رمز} ثم {رمز}، وين الرحلة؟»"
        },
        {
          "key": "trip",
          "name": "رحلة",
          "brief": "«رحلة {رمز} ثم {رمز}، من وين لوين؟»"
        },
        {
          "key": "arab-code",
          "name": "مدينة عربية",
          "brief": "«{رمز} رمز مطار أي مدينة؟» لمدينة عربية، مثل ELQ وEAM وHBE.",
          "status": "paused",
          "pausedReason": "دخلت في «من وين لوين؟» (المالك 2026-12-28)."
        },
        {
          "key": "world-code",
          "name": "مدينة عالمية",
          "brief": "«{رمز} رمز مطار أي مدينة؟» لوجهة مشهورة، مثل YYZ وORD وMCO.",
          "status": "paused",
          "pausedReason": "دخلت في «من وين لوين؟» (المالك 2026-12-28)."
        }
      ],
      "factRecipe": {
        "kind": "computed",
        "opensWithFacts": true,
        "dataset": "airport-routes",
        "asks": [
          {
            "variant": "ticket",
            "value": "text",
            "prompt": "التذكرة مكتوب عليها {name}، وين الرحلة؟"
          },
          {
            "variant": "trip",
            "value": "text",
            "prompt": "رحلة {name}، من وين لوين؟"
          }
        ]
      }
    },
    {
      "familyKey": "flight-firsts",
      "name": "أول مرة في السما",
      "description": "أول مرة صار فيها شي في الطيران، بقصة تضحّك. لازم المصدر يقول إنه الأول.",
      "playerSolve": "قصة ما تصدقها.",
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
          "key": "first-who",
          "name": "مين أول؟",
          "brief": "«وش أول {كائن} ركب {وسيلة}؟»"
        }
      ],
      "capacity": 25
    },
    {
      "familyKey": "aircraft-number",
      "name": "أرقام الطيارات",
      "description": "رقم رسمي عن طيارة مشهورة أو رحلة مشهورة، والوحدة في السؤال.",
      "playerSolve": "تقيسه على طيارة ركبتها.",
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
          "key": "size",
          "name": "حجم وركاب",
          "brief": "«كم متر طول {طيارة}؟»"
        },
        {
          "key": "flight",
          "name": "رحلة",
          "brief": "«كم ثانية دامت {رحلة}؟»"
        }
      ],
      "capacity": 60
    },
    {
      "familyKey": "aviation-year",
      "name": "متى صارت؟",
      "description": "سنة حدث مشهور في الطيران، غير الحوادث. الجواب سنة ميلادية وحدة على مؤشر `calendar-year` بدون وحدة. لازم لها مصدر رسمي، وإذا اختلفت المصادر على السنة ينترك السؤال.",
      "playerSolve": "حدث تعرفه، والسنة هي التحدي.",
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
      "pausedReason": "أوقفها المالك 2026-12-28: مدرسية أو صعبة. مكانها «كم كيلو بينهم؟».",
      "variants": [
        {
          "key": "airline",
          "name": "شركة",
          "brief": "«متى تأسست {خطوط}؟»"
        },
        {
          "key": "event",
          "name": "حدث",
          "brief": "«متى طارت أول {طيارة}؟»"
        }
      ],
      "capacity": 50
    },
    {
      "familyKey": "airport-distance",
      "name": "كم كيلو بينهم؟",
      "description": "المسافة بخط مستقيم بين مدينتين معروفتين، من إحداثيات المطارات. الكود يحسب الرقم، والسؤال يقول «بخط مستقيم».",
      "playerSolve": "سافرتها أو تعرف كم ساعة تاخذ، فتقيس عليها.",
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
      "pausedReason": "تنفتح لحالها إذا اشتغل مخزن الحقائق وصار لها حقائق مؤكدة (2026-12-28).",
      "variants": [
        {
          "key": "straight-line",
          "name": "خط مستقيم",
          "brief": "«كم كيلو بين {مدينة} و{مدينة} بخط مستقيم؟»"
        }
      ],
      "factRecipe": {
        "kind": "computed",
        "opensWithFacts": true,
        "dataset": "airport-distances",
        "asks": [
          {
            "variant": "straight-line",
            "value": "number",
            "unit": "كيلو",
            "prompt": "كم كيلو بين {from} و{to} بخط مستقيم؟"
          }
        ]
      }
    },
    {
      "familyKey": "airport-look",
      "name": "وش هالمطار؟",
      "description": "صورة حقيقية لمطار فيه شي يميزه وما هو في غيره: شلال أو مجسم أو سقف. الجواب المدينة أو اسم المطار. بس المطارات اللي يسافر لها السعوديين كثير، زي دبي والدوحة وإسطنبول ولندن. مطار أمريكي داخلي زي دنفر ما ينفع. imageKind «place». لازم صورة ما عليها الاسم من الأساس. وممنوع أي كتابة تقول المدينة أو الدولة أو خطوطها، حتى لوحة محل صغيرة: الصورة تنرفض وما تنمسح.",
      "playerSolve": "مريت عليه، أو شفته بسناب أحد.",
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
          "key": "inside",
          "name": "من جوا",
          "brief": "A real photo of the inside of a famous airport showing the one thing it is known for, with no airport, city, country or national airline name readable, small shop signs included.",
          "prompt": "وش هالمطار؟"
        },
        {
          "key": "outside",
          "name": "من برا",
          "brief": "A real photo of the outside or roof of a famous airport known by its shape, with no airport, city, country or national airline name readable.",
          "prompt": "مطار أي مدينة؟"
        }
      ],
      "capacity": 30
    },
    {
      "familyKey": "from-the-window",
      "name": "من شباك الطيارة",
      "description": "صورة جوية حقيقية لمدينة يعرفها الكل من فوق، فيها معلم واحد واضح. الجواب المدينة. المدينة زي ما هي اليوم: ممنوع مبنى راح، وممنوع أي شي يذكّر بهجوم أو سقوط طيارة أو حرب أو كارثة. الصورة صافية والمعلم واضح، بدون غبار ولا ضباب. ما فيها كتابة ولا خريطة. imageKind «place».",
      "playerSolve": "نظرة وحدة وتعرف وين أنت.",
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
          "key": "landmark",
          "name": "معلم من فوق",
          "brief": "A real aerial photo of a world-famous city as it stands today, showing its one unmistakable landmark from above, sharp and in clear air, no haze or dust.",
          "prompt": "وش هالمدينة من فوق؟"
        },
        {
          "key": "shape",
          "name": "شكل المدينة",
          "brief": "A real aerial photo of a famous city or island as it stands today, known by its shape from above, sharp and in clear air, no haze or dust.",
          "prompt": "وش هالمكان من الشباك؟"
        }
      ],
      "capacity": 40
    },
    {
      "familyKey": "what-if-flight",
      "name": "وش يصير لو؟",
      "description": "شي كلنا فكرنا فيه في الطيارة، والجواب من جهة طيران رسمية أو شركة تصنع الطيارات. جواب يطمّن مو يخوّف. الجواب الهادي ما يكون لحاله بين كوارث: خيارين غلط على الأقل هاديين زيه، وكارثة وحدة بالكثير. ولا كلمة من الجواب تنكتب في السؤال.",
      "playerSolve": "كلنا فكرنا فيها عند الشباك.",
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
          "key": "cabin",
          "name": "في المقصورة",
          "brief": "«وش يصير لو {راكب سوّى شي}؟»"
        },
        {
          "key": "plane",
          "name": "للطيارة",
          "brief": "«وش يصير لو {صار شي للطيارة}؟»"
        }
      ],
      "capacity": 35
    },
    {
      "familyKey": "happened-in-air",
      "name": "صار في الجو",
      "description": "قصة حقيقية صارت في رحلة وانتهت بخير. ممنوع أي حادث مات فيه أحد، وممنوع الخطف والحرب، وممنوع سؤال يذكّر بهجوم أو سقوط طيارة. لكل قصة مصدرين مستقلين. ولا كلمة من الجواب تنكتب في السؤال.",
      "playerSolve": "قصة كأنها فلم، بس صدق وانتهت بخير.",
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
          "key": "why",
          "name": "ليش؟",
          "brief": "«ليش {صار شي} في رحلة {وصف}؟»"
        },
        {
          "key": "where-landed",
          "name": "وين نزلت؟",
          "brief": "«{كابتن أو رحلة} وين نزّل الطيارة؟»"
        },
        {
          "key": "what-found",
          "name": "وش لقوا؟",
          "brief": "«وش {لقوا أو نسوا} في الطيارة؟»"
        }
      ],
      "capacity": 35
    },
    {
      "familyKey": "crew-uniform",
      "name": "زي أي خطوط؟",
      "description": "صورة رسمية من شركة الطيران نفسها لزي طاقمها. الزي هو السؤال، مو الشخص. imageKind «person».",
      "playerSolve": "تشوف الزي وتعرف الشركة قبل الشعار.",
      "modality": "image",
      "evidenceType": "image",
      "imageAcquisition": "retrieve",
      "realPicture": true,
      "scalability": "MEDIUM",
      "mechanicFit": {
        "read-your-opponent": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE",
        "bomb": "EXCELLENT"
      },
      "answerModes": [
        "match"
      ],
      "status": "paused",
      "pausedReason": "تنتظر صور رسمية يختارها المالك: البحث ما يضمن إن الصورة من الشركة نفسها، وفيها وجوه ناس (2026-12-29).",
      "variants": [
        {
          "key": "uniform",
          "name": "زي الطاقم",
          "brief": "The airline's own official picture of its cabin crew uniform, no name or logo readable.",
          "prompt": "زي أي خطوط؟"
        }
      ],
      "capacity": 15
    },
    {
      "familyKey": "airport-call",
      "name": "نداء المطار",
      "description": "نداء يعرفه كل مسافر، يقوله إنسان، من 2 إلى 4 ثواني.",
      "playerSolve": "كل واحد فينا يقلدها أصلًا.",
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
      "pausedReason": "تنتظر مقاطع حقيقية يسمعها المالك ويعتمدها (2026-12-29).",
      "variants": [
        {
          "key": "call",
          "name": "نداء",
          "brief": "نداء مطار أو كلام طاقم، من تسجيل حقيقي",
          "closestSliderMode": "voice-mimic"
        }
      ],
      "capacity": 12
    }
  ]
}
```
