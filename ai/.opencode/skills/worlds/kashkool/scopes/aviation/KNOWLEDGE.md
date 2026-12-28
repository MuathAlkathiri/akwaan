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
Families that show a picture (3): «وش هالخطوط؟»، «وش هالطيارة؟»، «وش هالشي في المطار؟».
Each is `realPicture`: the engine searches for the real picture and never makes
one, looks at it before attaching it, and refuses a generated, redrawn or
look-alike one. Without such a picture the question is dropped.

## Re-check
No family here asks about a fact that changes by itself.

## Families
Approved by the owner, 2026-12-27. The examples of that review are samples, not
checked facts, so none is written here as an item: every fact goes through the
engine's fact check. The drawing families («ارسمها وهي تطير»، «في المطار») are not here: their challenge
is not in code (see `SCOPE.md`).

| Family | Name | اقرأ خصمك | مين أقرب | القنبلة | Answer modes | Status |
|---|---|---|---|---|---|---|
| `airline-tail` | وش هالخطوط؟ | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | match | active |
| `aircraft-name` | وش هالطيارة؟ | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | match | active |
| `airport-object` | وش هالشي في المطار؟ | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | match | active |
| `plane-secrets` | أسرار الطيارة | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `pilot-words` | كلام الطيارين | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `airport-code-city` | رمز أي مدينة؟ | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `flight-firsts` | أول مرة في السما | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `aircraft-number` | أرقام الطيارات | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | active |
| `aviation-year` | متى صارت؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | active |
| `airport-distance` | كم بينهم؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | paused |

`airport-distance` (2026-12-28) is fed by the engine's fact store: its
`factRecipe` names the dataset and the code works out every number. It opens by
itself once the store is on and holds its facts.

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
      "status": "active",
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
      "name": "رمز أي مدينة؟",
      "description": "رمز المطار الدولي المكتوب على شنطتك، والجواب المدينة. بس الرموز اللي ما تشبه اسم المدينة لا بالعربي ولا بالإنجليزي. رمز حروفه من اسم المدينة ممنوع.",
      "playerSolve": "مكتوب على شنطتك، بس هل انتبهت؟",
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
          "key": "arab-code",
          "name": "مدينة عربية",
          "brief": "«{رمز} رمز مطار أي مدينة؟» لمدينة عربية، مثل ELQ وEAM وHBE."
        },
        {
          "key": "world-code",
          "name": "مدينة عالمية",
          "brief": "«{رمز} رمز مطار أي مدينة؟» لوجهة مشهورة، مثل YYZ وORD وMCO."
        }
      ],
      "capacity": 80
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
      "status": "active",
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
      "name": "كم بينهم؟",
      "description": "المسافة بخط مستقيم بين مدينتين معروفتين، من إحداثيات المطارات. الكود يحسب الرقم، والسؤال يقول «بخط مستقيم».",
      "playerSolve": "تقيسها على رحلة ركبتها.",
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
    }
  ]
}
```
