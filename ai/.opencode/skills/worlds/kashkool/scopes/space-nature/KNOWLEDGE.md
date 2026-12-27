# Scope Knowledge Profile: space-nature

## Identity / Boundaries
«الكون والطبيعة». كواكب ورواد فضاء وبراكين وأحجار كريمة. الكواكب والفضا ورواده، وظواهر الأرض والسما، والأحجار الكريمة.

## Strong Content Territories
- صورة تملا الشاشة.
- معلومة عكس اللي تتوقعه.
- حياة رواد الفضا اليومية.

## Weak / Boring Territories
- سؤال كتاب علوم.
- مسافات بالسنين الضوئية ما تقدر تتخيلها.
- نجم أو قمر ما يعرفه أحد.

## Ambiguity Traps
- عدد أقمار الكواكب يتغير كل سنة: ما نسأل عنه.
- المريخ ينقال له الأحمر، ويوم المشتري غير سنته: السؤال يحدد.
- «ياقوت» ينقال للأحمر والأزرق: الصورة للأحمر، وينقبل «روبي».
- «إعصار» ينقال للقمعي وللكبير: الصورة للقمعي، وينقبل «تورنيدو».
- «أكبر صحراء» جوابها القطب الجنوبي لأن الصحراء قلة مطر: الشرح يقولها.

## Pictures
Families that show a picture (3): «وش هالكوكب؟»، «وش هالظاهرة؟»، «وش هالحجر؟».
Each is `realPicture`: the engine searches for the real picture and never makes
one, looks at it before attaching it, and refuses a generated, redrawn or
look-alike one. Without such a picture the question is dropped.

## Re-check
No family here asks about a fact that changes by itself.

## Families
Approved by the owner, 2026-12-27. The examples of that review are samples, not
checked facts, so none is written here as an item: every fact goes through the
engine's fact check. The drawing families («في الفضا»، «غضب الطبيعة») are not here: their challenge
is not in code (see `SCOPE.md`).

| Family | Name | اقرأ خصمك | مين أقرب | القنبلة | Answer modes | Status |
|---|---|---|---|---|---|---|
| `planet-name` | وش هالكوكب؟ | DO_NOT_FORCE | DO_NOT_FORCE | GOOD | match | active |
| `sky-earth-phenomenon` | وش هالظاهرة؟ | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | match | active |
| `gem-name` | وش هالحجر؟ | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | match | active |
| `strange-planets` | كواكب غريبة | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `astronaut-life` | حياة رواد الفضا | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `earth-records` | الأول على الأرض | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `planet-number` | أرقام الكواكب | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | active |
| `space-nature-year` | متى صارت؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | active |
| `space-line-mimic` | جمل من الفضا | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | paused |

## Machine-Readable Family Catalog

```akwaan-families
{
  "version": 1,
  "scope": "kashkool.space-nature",
  "families": [
    {
      "familyKey": "planet-name",
      "name": "وش هالكوكب؟",
      "description": "صورة حقيقية من وكالة فضاء لكوكب يعرفه الكل. الكواكب ثمانية، ومعها القمر والشمس وبلوتو، وكل واحد له أكثر من صورة. imageKind «object».",
      "playerSolve": "سريعة، وصورتها حلوة.",
      "modality": "image",
      "evidenceType": "image",
      "imageAcquisition": "retrieve",
      "realPicture": true,
      "scalability": "HIGH",
      "mechanicFit": {
        "read-your-opponent": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE",
        "bomb": "GOOD"
      },
      "answerModes": [
        "match"
      ],
      "status": "active",
      "variants": [
        {
          "key": "whole",
          "name": "الكوكب كامل",
          "brief": "A real space-agency image of one whole planet, the Moon, the Sun or Pluto.",
          "prompt": "وش هالكوكب؟"
        },
        {
          "key": "surface",
          "name": "لقطة قريبة",
          "brief": "A real space-agency image of a famous feature that belongs to one planet only.",
          "prompt": "أي كوكب هذا؟"
        }
      ],
      "capacity": 25
    },
    {
      "familyKey": "sky-earth-phenomenon",
      "name": "وش هالظاهرة؟",
      "description": "صورة حقيقية لظاهرة في السما أو الأرض لها اسم واحد معروف. بدون ناس متضررين. imageKind «object».",
      "playerSolve": "صورة تملا الشاشة، واسمها على لسانك.",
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
          "key": "sky",
          "name": "في السما",
          "brief": "A real photo of one sky or weather phenomenon.",
          "prompt": "وش هالظاهرة؟"
        },
        {
          "key": "earth",
          "name": "على الأرض",
          "brief": "A real photo of one phenomenon of land or sea.",
          "prompt": "وش هالظاهرة؟"
        }
      ],
      "capacity": 60
    },
    {
      "familyKey": "gem-name",
      "name": "وش هالحجر؟",
      "description": "صورة حقيقية لحجر كريم أو معدن مشهور ينعرف من لونه وشكله. imageKind «object».",
      "playerSolve": "تعرفه من لونه.",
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
          "key": "cut",
          "name": "مصقول",
          "brief": "A real photo of one cut and polished famous gem.",
          "prompt": "وش هالحجر؟"
        },
        {
          "key": "raw",
          "name": "من الطبيعة",
          "brief": "A real photo of one famous gem or mineral as found in nature.",
          "prompt": "وش هالحجر؟"
        }
      ],
      "capacity": 30
    },
    {
      "familyKey": "strange-planets",
      "name": "كواكب غريبة",
      "description": "معلومة ثابتة عن كوكب عكس اللي تتوقعه، من وكالة فضاء.",
      "playerSolve": "الجواب عكس اللي في بالك.",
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
          "key": "which-planet",
          "name": "أي كوكب؟",
          "brief": "«أي كوكب {صفة غريبة}؟»"
        },
        {
          "key": "what-there",
          "name": "وش فيه؟",
          "brief": "«وش {شي} على {كوكب}؟»"
        }
      ],
      "capacity": 45
    },
    {
      "familyKey": "astronaut-life",
      "name": "حياة رواد الفضا",
      "description": "كيف ياكلون وينامون ويعيشون في المحطة، من مصدر وكالة فضاء.",
      "playerSolve": "أشياء يومية، بس بدون جاذبية.",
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
          "key": "daily",
          "name": "يومهم",
          "brief": "«بوش {شي يومي} في الفضا؟»"
        },
        {
          "key": "why-not",
          "name": "ليش؟",
          "brief": "«ليش ما {شي عادي} في الفضا؟»"
        }
      ],
      "capacity": 40
    },
    {
      "familyKey": "earth-records",
      "name": "الأول على الأرض",
      "description": "الأكبر والأعلى والأعمق على الأرض، واللي فيه فخ مشهور. الرقم القياسي ثابت.",
      "playerSolve": "اللي واثق يطيح.",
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
          "key": "record-what",
          "name": "وش الأكبر؟",
          "brief": "«وش أكبر {شي} في العالم؟»"
        },
        {
          "key": "record-where",
          "name": "وينه؟",
          "brief": "«أعلى {شي} في أي دولة؟»"
        }
      ],
      "capacity": 50
    },
    {
      "familyKey": "planet-number",
      "name": "أرقام الكواكب",
      "description": "رقم عن كوكب أو الشمس من وكالة فضاء، بوحدة نعيشها: ساعات، أيام، دقايق، درجات. ممنوع الملايين وعدد الأقمار.",
      "playerSolve": "تقيسه على يومك.",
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
          "key": "time",
          "name": "وقت",
          "brief": "«كم ساعة اليوم على {كوكب}؟»"
        },
        {
          "key": "measure",
          "name": "قياس",
          "brief": "«كم درجة الحرارة على {كوكب}؟»"
        }
      ],
      "capacity": 50
    },
    {
      "familyKey": "space-nature-year",
      "name": "متى صارت؟",
      "description": "سنة لحظة مشهورة في الفضا أو الطبيعة. الجواب سنة ميلادية وحدة على مؤشر `calendar-year` بدون وحدة. لازم لها مصدر رسمي، وإذا اختلفت المصادر على السنة ينترك السؤال.",
      "playerSolve": "لحظة يعرفها الكل، والسنة هي التحدي.",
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
          "key": "space",
          "name": "في الفضا",
          "brief": "«متى {حدث في الفضا}؟»"
        },
        {
          "key": "earth-event",
          "name": "على الأرض",
          "brief": "«متى {حدث طبيعي مشهور}؟»"
        }
      ],
      "capacity": 40
    },
    {
      "familyKey": "space-line-mimic",
      "name": "جمل من الفضا",
      "description": "جملة مشهورة قالها إنسان في رحلة فضاء، من 2 إلى 4 ثواني، من تسجيل الوكالة نفسها. الجمل بالإنجليزي.",
      "playerSolve": "صوت لاسلكي قديم، وتقليده تحدي.",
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
      "pausedReason": "تنتظر مقاطع يسمعها المالك ويختارها. الروابط في content-sources/kashkool/space-nature/voice-candidates.json مرشحة بالعنوان بس، وما سمعها أحد (2026-12-27).",
      "variants": [
        {
          "key": "radio-line",
          "name": "جملة من اللاسلكي",
          "brief": "جملة من تسجيل رحلة فضاء",
          "closestSliderMode": "voice-mimic"
        }
      ],
      "capacity": 15
    }
  ]
}
```
