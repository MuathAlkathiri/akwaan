# Scope Knowledge Profile: ramadan

## Identity / Boundaries
«رمضان». عادات وأجواء ومسلسلات بس. عادات رمضان وأجواؤه وزينته ومسلسلاته في السعودية والخليج والعالم العربي.

## Strong Content Territories
- شي في كل بيت أو شارع في رمضان.
- مسلسل اجتمعت عليه العائلة بعد الفطور.
- اسم يختلف من بلد لبلد.

## Weak / Boring Territories
- سؤال يحتاج علم شرعي.
- مسلسل ما عرفه إلا جمهوره.
- إحصائية عن الأكل أو الإنفاق.

## Ambiguity Traps
- الاسم يختلف داخل البلد الواحد: لازم مصدر من أهل البلد.
- المسلسل له أجزاء: السؤال يقول «أول جزء».
- السنة ميلادية، ورمضان يتحرك: نأخذ سنة العرض الأول.
- كلام المسحراتي بعده ذكر: المقطع يوقف عند «اصحى يا نايم».

## Pictures
Families that show a picture (2): «وش هالشي؟»، «وش هالمسلسل؟».
Each is `realPicture`: the engine searches for the real picture and never makes
one, looks at it before attaching it, and refuses a generated, redrawn or
look-alike one. Without such a picture the question is dropped.

## Re-check
No family here asks about a fact that changes by itself.

## Families
Approved by the owner, 2026-12-27. The examples of that review are samples, not
checked facts, so none is written here as an item: every fact goes through the
engine's fact check. The drawing families («أجواء رمضان»، «مواقف رمضان») are not here: their challenge
is not in code (see `SCOPE.md`).

| Family | Name | اقرأ خصمك | مين أقرب | القنبلة | Answer modes | Status |
|---|---|---|---|---|---|---|
| `ramadan-object` | وش هالشي؟ | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | match | active |
| `ramadan-series-still` | وش هالمسلسل؟ | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | match | active |
| `ramadan-local-name` | وش يسمونه عندهم؟ | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `ramadan-thing-story` | قصة أشياء رمضان | GOOD | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `ramadan-series-fact` | مسلسلات رمضان | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `ramadan-year` | متى بدأ؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | active |
| `musaharati-mimic` | قلّد المسحراتي | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | paused |

## Machine-Readable Family Catalog

```akwaan-families
{
  "version": 1,
  "scope": "kashkool.ramadan",
  "families": [
    {
      "familyKey": "ramadan-object",
      "name": "وش هالشي؟",
      "description": "صورة حقيقية لشي من أجواء رمضان وزينته وعاداته. مو أكلة، ومو عبادة. imageKind «object». إذا على الصورة اسم مكتوب ينمسح الاسم بس، والشي نفسه ما يتغير.",
      "playerSolve": "شي تشوفه كل سنة.",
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
          "key": "decor",
          "name": "زينة وأجواء",
          "brief": "A real photo of one Ramadan decoration or street object.",
          "prompt": "وش هالشي؟"
        },
        {
          "key": "custom",
          "name": "عادة",
          "brief": "A real photo of one object that belongs to a Ramadan or Gulf custom; no faces of children.",
          "prompt": "وش هالشي؟"
        }
      ],
      "capacity": 40
    },
    {
      "familyKey": "ramadan-series-still",
      "name": "وش هالمسلسل؟",
      "description": "لقطة حقيقية من مسلسل رمضاني مشهور، بدون أي كتابة ولا شعار قناة. imageKind «work-or-scene».",
      "playerSolve": "لقطة وحدة ترجّع لك السنة كلها.",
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
          "key": "gulf-still",
          "name": "خليجي وسعودي",
          "brief": "A real frame from a famous Saudi or Gulf Ramadan series, no writing.",
          "prompt": "وش هالمسلسل؟"
        },
        {
          "key": "arab-still",
          "name": "عربي",
          "brief": "A real frame from a famous Syrian or Egyptian Ramadan series, no writing.",
          "prompt": "وش هالمسلسل؟"
        }
      ],
      "capacity": 60
    },
    {
      "familyKey": "ramadan-local-name",
      "name": "وش يسمونه عندهم؟",
      "description": "عادة رمضانية واسمها في بلد ثاني، من أهل البلد. الخيارات الغلط أسماء نفس العادة في بلدان ثانية.",
      "playerSolve": "كل واحد متأكد من اسم بلده.",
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
          "key": "gargee",
          "name": "ليلة الحلا",
          "brief": "«وش يسمون القرقيعان في {بلد}؟»"
        },
        {
          "key": "other-custom",
          "name": "عادة ثانية",
          "brief": "«وش يسمون {عادة} في {بلد}؟»"
        }
      ],
      "capacity": 35
    },
    {
      "familyKey": "ramadan-thing-story",
      "name": "قصة أشياء رمضان",
      "description": "من وين جات عادة أو شي نشوفه في رمضان. قصة موثقة وبدون أي جانب ديني.",
      "playerSolve": "قدامك كل يوم وما تدري عن قصته.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "HIGH",
      "mechanicFit": {
        "read-your-opponent": "GOOD",
        "closest": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "status": "active",
      "variants": [
        {
          "key": "origin",
          "name": "من وين؟",
          "brief": "«{شي} بدأ في أي بلد؟»"
        },
        {
          "key": "who-what",
          "name": "وش اسمه؟",
          "brief": "«وش اسم اللي {عمل رمضاني}؟»"
        }
      ],
      "capacity": 35
    },
    {
      "familyKey": "ramadan-series-fact",
      "name": "مسلسلات رمضان",
      "description": "ممثل أو شخصية أو مكان من مسلسل رمضاني مشهور. ثابت من شارة العمل.",
      "playerSolve": "نقاش العائلة بعد الفطور.",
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
          "key": "starring",
          "name": "بطولة مين؟",
          "brief": "«{مسلسل} كان بطولة مين؟»"
        },
        {
          "key": "character",
          "name": "مين الشخصية؟",
          "brief": "«مين مثّل {شخصية} في {مسلسل}؟»"
        },
        {
          "key": "which-series",
          "name": "أي مسلسل؟",
          "brief": "«{شخصية} من أي مسلسل؟»"
        }
      ],
      "capacity": 70
    },
    {
      "familyKey": "ramadan-year",
      "name": "متى بدأ؟",
      "description": "سنة عرض أول جزء من مسلسل رمضاني، أو سنة بداية شي نشوفه في رمضان. الجواب سنة ميلادية وحدة على مؤشر `calendar-year` بدون وحدة. لازم لها مصدر رسمي، وإذا اختلفت المصادر على السنة ينترك السؤال.",
      "playerSolve": "تقدّرها من عمرك يومها.",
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
          "key": "series-year",
          "name": "مسلسل",
          "brief": "«متى نزل أول جزء من {مسلسل}؟»"
        },
        {
          "key": "thing-year",
          "name": "شي رمضاني",
          "brief": "«متى بدأ {شي}؟»"
        }
      ],
      "capacity": 45
    },
    {
      "familyKey": "musaharati-mimic",
      "name": "قلّد المسحراتي",
      "description": "نداء مسحراتي حقيقي في الشارع، من 2 إلى 4 ثواني. النداء «اصحى يا نايم» بس، ويوقف المقطع عنده. بدون ذكر ولا آية ولا دعاء.",
      "playerSolve": "تقلد النداء بنفس اللحن.",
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
      "pausedReason": "تنتظر مقاطع يسمعها المالك ويختارها. الروابط في content-sources/kashkool/ramadan/voice-candidates.json مرشحة بالعنوان بس، وما سمعها أحد (2026-12-27).",
      "variants": [
        {
          "key": "street-call",
          "name": "نداء الشارع",
          "brief": "نداء قصير بصوت المسحراتي",
          "closestSliderMode": "voice-mimic"
        }
      ],
      "capacity": 15
    }
  ]
}
```
