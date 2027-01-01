# Scope Knowledge Profile: space-nature

## Identity / Boundaries
«الكون والطبيعة». كواكب ورواد فضاء وبراكين وأحجار كريمة. الكواكب والفضاء ورواده، وظواهر الأرض والسما، والأحجار الكريمة.

## Strong Content Territories
- صورة تملا الشاشة.
- معلومة عكس اللي تتوقعه.
- حياة رواد الفضاء اليومية.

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
Families that show a real picture (4): «وش هالكوكب؟»، «وش هالظاهرة؟»، «وش هالحجر؟»، «الأرض ولا المريخ؟».
Each is `realPicture`: the engine searches for the real picture and never makes
one, looks at it before attaching it, and refuses a generated, redrawn or
look-alike one. Without such a picture the question is dropped.

## Re-check
No family here asks about a fact that changes by itself.

## Families
Approved by the owner, 2026-12-27, and in two more rounds on 2026-12-28 and
2026-12-29, which also paused the dull ones. The examples of that review are samples, not
checked facts, so none is written here as an item: every fact goes through the
engine's fact check. The drawing families («في الفضاء»، «غضب الطبيعة») are not here: their challenge
is not in code (see `SCOPE.md`).

| Family | Name | اقرأ خصمك | مين أقرب | القنبلة | Answer modes | Status |
|---|---|---|---|---|---|---|
| `planet-name` | وش هالكوكب؟ | DO_NOT_FORCE | DO_NOT_FORCE | GOOD | match | active |
| `sky-earth-phenomenon` | وش هالظاهرة؟ | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | match | active |
| `gem-name` | وش هالحجر؟ | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | match | active |
| `strange-planets` | كواكب غريبة | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `astronaut-life` | حياة رواد الفضاء | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `earth-records` | الأول على الأرض | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | paused |
| `planet-number` | أرقام الكواكب | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | paused |
| `space-nature-year` | متى صارت؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | paused |
| `space-line-mimic` | جمل من الفضاء | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | paused |
| `you-in-space` | وش يصير لك بالفضاء؟ | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `astronaut-trouble` | ورطات رواد الفضاء | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `your-weight-there` | وزنك هناك كم؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | paused |
| `how-far-trip` | كم المشوار؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | active |
| `earth-or-mars` | الأرض ولا المريخ؟ | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |

`your-weight-there` is worked out by the code from NASA's gravity table, free,
once its collection job has run.

## Machine-Readable Family Catalog

```akwaan-families
{
  "version": 1,
  "scope": "kashkool.space-nature",
  "families": [
    {
      "familyKey": "planet-name",
      "name": "وش هالكوكب؟",
      "description": "صورة حقيقية من وكالة فضاء لواحد من الكواكب الثمانية. القمر والشمس وبلوتو مو كواكب، فما ينسأل عنها هنا. imageKind «object».",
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
          "brief": "A real space-agency image of one whole planet, one of the eight.",
          "prompt": "وش هالكوكب؟"
        },
        {
          "key": "surface",
          "name": "لقطة قريبة",
          "brief": "A real space-agency image of a famous feature that belongs to one planet only.",
          "prompt": "أي كوكب هذا؟"
        }
      ],
      "capacity": 8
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
      "name": "حياة رواد الفضاء",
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
          "brief": "«بوش {شي يومي} في الفضاء؟»"
        },
        {
          "key": "why-not",
          "name": "ليش؟",
          "brief": "«ليش ما {شي عادي} في الفضاء؟»"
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
      "status": "paused",
      "pausedReason": "أوقفها المالك 2026-12-28: مدرسية أو صعبة. مكانها «وش يصير لك بالفضاء؟».",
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
      "status": "paused",
      "pausedReason": "أوقفها المالك 2026-12-28: مدرسية أو صعبة. مكانها «وزنك هناك كم؟».",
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
      "description": "سنة لحظة مشهورة في الفضاء أو الطبيعة. الجواب سنة ميلادية وحدة على مؤشر `calendar-year` بدون وحدة. لازم لها مصدر رسمي، وإذا اختلفت المصادر على السنة ينترك السؤال.",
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
      "status": "paused",
      "pausedReason": "أوقفها المالك 2026-12-28: مدرسية أو صعبة. مكانها «كم المشوار؟».",
      "variants": [
        {
          "key": "space",
          "name": "في الفضاء",
          "brief": "«متى {حدث في الفضاء}؟»"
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
      "name": "جمل من الفضاء",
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
    },
    {
      "familyKey": "you-in-space",
      "name": "وش يصير لك بالفضاء؟",
      "description": "وش يصير لجسمك أو لشي عادي هناك، من وكالة فضاء. الخيارات الغلط أشياء تنصدق بالمنطق. الأكل والنوم اليومي مكانه «حياة رواد الفضاء». بدون أشياء تخوّف. ولا كلمة من الجواب تنكتب في السؤال.",
      "playerSolve": "تتخيل نفسك هناك، وتجاوب بمنطقك وتغلط.",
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
          "key": "body",
          "name": "جسمك",
          "brief": "«وش يصير لـ{جزء من الجسم} بالفضاء؟»"
        },
        {
          "key": "thing",
          "name": "شي عادي",
          "brief": "«وش يصير لو {سويت شي} بالفضاء؟»"
        },
        {
          "key": "looks",
          "name": "وش شكله؟",
          "brief": "«وش شكل {شي} في محطة الفضاء؟»"
        }
      ],
      "capacity": 35
    },
    {
      "familyKey": "astronaut-trouble",
      "name": "ورطات رواد الفضاء",
      "description": "موقف مضحك أو ورطة صارت لرائد فضاء ورجع سالم، من وكالة فضاء. السؤال يقول «رائد فضاء» بس، بدون اسمه ولا اسم المهمة أو المركبة. ممنوع أي حادث مات فيه أحد. الخيارات الغلط أشياء بنفس الغرابة. ولا كلمة من الجواب تنكتب في السؤال.",
      "playerSolve": "حتى رواد الفضاء يسوونها مثلنا.",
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
          "key": "sneaked",
          "name": "وش هرّب؟",
          "brief": "«رائد فضاء هرّب وش معه؟»"
        },
        {
          "key": "lost",
          "name": "وش ضيّع؟",
          "brief": "«وش {ضيّع أو نسى} رائد وهو بالفضاء؟»"
        },
        {
          "key": "did-there",
          "name": "وش سوّى؟",
          "brief": "«وش {لعب أو سوّى} رائد على {القمر أو المحطة}؟»"
        }
      ],
      "capacity": 30
    },
    {
      "familyKey": "your-weight-there",
      "name": "وزنك هناك كم؟",
      "description": "وزنك على كوكب ثاني. نسبة الجاذبية من وكالة ناسا والكود يحسب الرقم.",
      "playerSolve": "كل واحد يحسبها على نفسه ويضحك.",
      "modality": "numeric-estimation",
      "evidenceType": "none",
      "closestSliderMode": "numeric-range",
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
      "pausedReason": "تنفتح لحالها إذا اشتغل مخزن الحقائق وصار لها حقائق مؤكدة (2026-12-29).",
      "variants": [
        {
          "key": "your-weight",
          "name": "وزنك هناك",
          "brief": "«وزنك {وزن} كيلو، كم وزنك على {كوكب}؟»"
        },
        {
          "key": "you-lift",
          "name": "كم تشيل؟",
          "brief": "«تشيل {وزن} كيلو هنا، كم تشيل على {كوكب}؟»"
        }
      ],
      "factRecipe": {
        "kind": "computed",
        "opensWithFacts": true,
        "dataset": "planet-weights",
        "asks": [
          {
            "variant": "your-weight",
            "value": "number",
            "unit": "كيلو",
            "prompt": "وزنك {from} كيلو، كم وزنك على {to}؟"
          },
          {
            "variant": "you-lift",
            "value": "number",
            "unit": "كيلو",
            "prompt": "تشيل {from} كيلو هنا، كم تشيل على {to}؟"
          }
        ]
      }
    },
    {
      "familyKey": "how-far-trip",
      "name": "كم المشوار؟",
      "description": "مسافة أو مدة مشوار في الفضاء بوحدة نعيشها: كيلو، ساعات، أيام، دقايق. الرقم من وكالة فضاء وله شي تقيسه عليه. السؤال قصير، سبع كلمات بالكثير، وبدون أسماء مهمات. إذا الرقم يتغير شوي خذ المتوسط اللي تقوله الوكالة. ممنوع الملايين والسنين الضوئية. المؤشر: الجواب لازم ينوصل له من الحد الأدنى بخطوات كاملة. الرقم اللي مو مدوّر خطوته 1، والرقم بفاصلة خطوته 0.1، ولا يتغير الجواب عشان الخطوة.",
      "playerSolve": "تحسبها بعيدة وتطلع أقرب من جدة للرياض.",
      "modality": "numeric-estimation",
      "evidenceType": "none",
      "closestSliderMode": "numeric-range",
      "scalability": "MEDIUM",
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
          "key": "distance",
          "name": "كم كيلو؟",
          "brief": "«كم كيلو {يبعد أو تبعد} {شي في الفضاء} عنا؟»"
        },
        {
          "key": "time",
          "name": "كم ياخذ؟",
          "brief": "«كم {دقيقة أو يوم} ياخذ {المشوار}؟»"
        }
      ],
      "capacity": 20
    },
    {
      "familyKey": "earth-or-mars",
      "name": "الأرض ولا المريخ؟",
      "description": "صورة حقيقية من وكالة فضاء أو لمكان معروف على الأرض، والسؤال وين. الخيارات دايم أربعة بالحرف: «الأرض»، «المريخ»، «القمر»، «الزهرة»، والشرح يقول اسم المكان. ممنوع كتابة أو ناس أو مركبة في الصورة، وممنوع صورة ملوّنة تغيّر الحقيقة. اللون قريب من لون الأرض، لأن الصورة البرتقالية تكشف الجواب. نص الصور تقريبًا من الأرض نفسها. imageKind «place».",
      "playerSolve": "الكل يحلف إنه متأكد، ونصهم غلطان.",
      "modality": "image",
      "evidenceType": "image",
      "imageAcquisition": "retrieve",
      "realPicture": true,
      "scalability": "MEDIUM",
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
          "key": "on-earth",
          "name": "من الأرض",
          "brief": "A real photo of a bare place on EARTH that people would take for another world: desert, volcanic ground, a dry valley. No plants, water, people or buildings. The answer is «الأرض». Name the visible thing in the question: «{الرمل أو الصخور أو الجبل أو الوادي} هذا وين؟»"
        },
        {
          "key": "off-earth",
          "name": "من برا الأرض",
          "brief": "A real space-agency photo of ground, dunes, a mountain or a valley on Mars, the Moon or Venus, in natural colours close to Earth's, not strongly orange or red. No vehicle or writing. Name the visible thing in the question: «{الرمل أو الصخور أو الجبل أو الوادي} هذا وين؟»"
        }
      ],
      "capacity": 20
    }
  ]
}
```
