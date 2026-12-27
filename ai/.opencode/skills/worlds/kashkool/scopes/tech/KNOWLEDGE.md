# Scope Knowledge Profile: tech

## Identity / Boundaries
«تقنية». جوالات وأجهزة وتطبيقات ومواقع. الجوالات والأجهزة والتطبيقات والمواقع والرموز اللي تستخدمها كل يوم أو استخدمتها وأنت صغير.

## Strong Content Territories
- أيقونة أو جهاز تعرفه من نظرة.
- جهاز قديم له ذكريات.
- اسم أو بداية غريبة لتطبيق مشهور.

## Weak / Boring Territories
- مواصفات معالج أو رقم إصدار.
- جهاز ما انتشر عندنا.
- خبر جديد يتغير بعد شهر.

## Ambiguity Traps
- الإعلان عن الجهاز غير نزوله للسوق: السؤال يحدد.
- تويتر صار X: ينقبل الاسمين، والصورة تكون للعصفور أو للحرف بس.
- الأيقونة تتغير: نأخذ الحالية أو الأشهر.
- الاختصار ويندوز بس، وفي الماك مفتاح ثاني.

## Pictures
Families that show a picture (4): «وش هالتطبيق؟»، «وش هالجهاز؟»، «وش هالرمز؟»، «تذكّر لون التطبيق».
Each is `realPicture`: the engine searches for the real picture and never makes
one, looks at it before attaching it, and refuses a generated, redrawn or
look-alike one. Without such a picture the question is dropped.

## Re-check
Facts that change: «تابع لأي شركة؟». Read again from a current source on the day of a batch, and every three months for what is live.

## Families
Approved by the owner, 2026-12-27. The examples of that review are samples, not
checked facts, so none is written here as an item: every fact goes through the
engine's fact check. The drawing families («ارسم التطبيق»، «ارسم الجهاز») are not here: their challenge
is not in code (see `SCOPE.md`).

| Family | Name | اقرأ خصمك | مين أقرب | القنبلة | Answer modes | Status |
|---|---|---|---|---|---|---|
| `app-icon-name` | وش هالتطبيق؟ | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | match | active |
| `gadget-name` | وش هالجهاز؟ | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | match | active |
| `device-symbol` | وش هالرمز؟ | DO_NOT_FORCE | DO_NOT_FORCE | GOOD | match | active |
| `tech-before` | وش كانت قبل؟ | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `app-owner` | تابع لأي شركة؟ | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `tech-firsts` | أول مرة | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `shortcut-does` | وش يسوي هالاختصار؟ | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `tech-launch-year` | متى نزل؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | active |
| `gadget-number` | أرقام الأجهزة | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | active |
| `app-colour-recall` | تذكّر لون التطبيق | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | active |
| `tech-voice-mimic` | أصوات التقنية | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | paused |

## Machine-Readable Family Catalog

```akwaan-families
{
  "version": 1,
  "scope": "kashkool.tech",
  "families": [
    {
      "familyKey": "app-icon-name",
      "name": "وش هالتطبيق؟",
      "description": "الأيقونة الرسمية لتطبيق معروف، بدون أي اسم عليها. imageKind «club-or-brand-mark». إذا على الصورة اسم مكتوب ينمسح الاسم بس، والشي نفسه ما يتغير.",
      "playerSolve": "تعرفها قبل ما تفكر.",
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
          "key": "social",
          "name": "تواصل ومحادثة",
          "brief": "The official icon of a social or messaging app, no name.",
          "prompt": "وش هالتطبيق؟"
        },
        {
          "key": "media-tools",
          "name": "ترفيه وأدوات",
          "brief": "The official icon of a music, video, map, shopping or tool app, no name.",
          "prompt": "وش هالتطبيق؟"
        },
        {
          "key": "saudi-app",
          "name": "تطبيق سعودي",
          "brief": "The official icon of a widely used Saudi app (government, delivery, banking), only if it has a shape without letters.",
          "prompt": "وش هالتطبيق؟"
        }
      ],
      "capacity": 70
    },
    {
      "familyKey": "gadget-name",
      "name": "وش هالجهاز؟",
      "description": "صورة حقيقية لجهاز مشهور، والجواب اسمه اللي يقوله الناس. imageKind «object». إذا على الصورة اسم مكتوب ينمسح الاسم بس، والشي نفسه ما يتغير.",
      "playerSolve": "تتذكر مين كان عنده واحد منه.",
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
          "key": "old-phone",
          "name": "جوال قديم",
          "brief": "A real photo of a famous old phone known by its shape.",
          "prompt": "وش هالجهاز؟"
        },
        {
          "key": "player-camera",
          "name": "مشغل أو كاميرا",
          "brief": "A real photo of a famous music player, camera, pager or handheld.",
          "prompt": "وش هالجهاز؟"
        },
        {
          "key": "home-device",
          "name": "جهاز في البيت",
          "brief": "A real photo of a device kept at home or in an office.",
          "prompt": "وش هالجهاز؟"
        }
      ],
      "capacity": 90
    },
    {
      "familyKey": "device-symbol",
      "name": "وش هالرمز؟",
      "description": "رمز معروف على الأجهزة، من ملفه الرسمي أو المعياري، بدون كلام. ما يرسمه المحرك. imageKind «other».",
      "playerSolve": "رمز تضغطه كل يوم، وتقول اسمه بسرعة.",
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
          "key": "connection",
          "name": "اتصال وشحن",
          "brief": "The standard official symbol of a connection or power function.",
          "prompt": "وش هالرمز؟"
        },
        {
          "key": "control",
          "name": "تشغيل وتحكم",
          "brief": "The standard official symbol of a playback or control function.",
          "prompt": "وش هالرمز؟"
        }
      ],
      "capacity": 30
    },
    {
      "familyKey": "tech-before",
      "name": "وش كانت قبل؟",
      "description": "شي كانت تسويه شركة أو اسم كان لتطبيق قبل اللي نعرفه. الاسم القديم ينكتب مثل ما هو.",
      "playerSolve": "قصة ما تصدقها، والخصم يقرأ وجهك.",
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
          "key": "old-name",
          "name": "الاسم القديم",
          "brief": "«وش كان اسم {تطبيق} أول؟»"
        },
        {
          "key": "old-business",
          "name": "الشغل القديم",
          "brief": "«{شركة} وش كانت تصنع أول؟»"
        }
      ],
      "capacity": 60
    },
    {
      "familyKey": "app-owner",
      "name": "تابع لأي شركة؟",
      "description": "تطبيق أو موقع معروف والشركة اللي تملكه اليوم. الحقيقة هنا تتغير: تنراجع من مصدر حديث يوم التوليد، ومرة ثانية كل ثلاث شهور.",
      "playerSolve": "تعرف التطبيق، بس مين وراه؟",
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
          "key": "owner",
          "name": "مين وراه؟",
          "brief": "«{تطبيق} تابع لأي شركة؟»"
        }
      ],
      "capacity": 40
    },
    {
      "familyKey": "tech-firsts",
      "name": "أول مرة",
      "description": "أول مرة صار فيها شي نستخدمه كل يوم: أول فيديو، أول ماوس، أول رسالة. لازم المصدر يقول إنه الأول.",
      "playerSolve": "كل واحد عنده تخمين يبيعه على خصمه.",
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
          "key": "first-where",
          "name": "وين وفي وش؟",
          "brief": "«أول {شي} انصوّر وين؟» أو «انتشر أول في أي تطبيق؟»"
        },
        {
          "key": "first-made-of",
          "name": "من وش؟",
          "brief": "«أول {جهاز} كان مصنوع من وش؟»"
        },
        {
          "key": "first-content",
          "name": "وش كان فيه؟",
          "brief": "«وش كان مكتوب في أول {رسالة}؟»"
        }
      ],
      "capacity": 50
    },
    {
      "familyKey": "shortcut-does",
      "name": "وش يسوي هالاختصار؟",
      "description": "اختصار ثابت في ويندوز ووش يسوي. الخيارات الغلط وظايف اختصارات قريبة منه.",
      "playerSolve": "تسويه بيدك في الهوا قبل ما تجاوب.",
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
          "key": "ctrl",
          "name": "مع Ctrl",
          "brief": "«وش يسوي Ctrl + {حرف}؟»"
        },
        {
          "key": "win-alt",
          "name": "مع ويندوز أو Alt",
          "brief": "«وش يسوي {ويندوز أو Alt} + {مفتاح}؟»"
        }
      ],
      "capacity": 35
    },
    {
      "familyKey": "tech-launch-year",
      "name": "متى نزل؟",
      "description": "سنة نزول جهاز أو تطبيق أو موقع للناس لأول مرة، من تاريخ إطلاق رسمي. الجواب سنة ميلادية وحدة على مؤشر `calendar-year` بدون وحدة. لازم لها مصدر رسمي، وإذا اختلفت المصادر على السنة ينترك السؤال.",
      "playerSolve": "تتذكر وش كان جوالك وقتها.",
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
          "key": "device",
          "name": "جهاز",
          "brief": "«متى نزل أول {جهاز}؟»"
        },
        {
          "key": "app-site",
          "name": "تطبيق أو موقع",
          "brief": "«متى نزل {تطبيق}؟»"
        }
      ],
      "capacity": 90
    },
    {
      "familyKey": "gadget-number",
      "name": "أرقام الأجهزة",
      "description": "رقم رسمي عن جهاز أو تطبيق تقدر تقارنه باللي في يدك. السعر سعر الإطلاق الرسمي وعملته في السؤال.",
      "playerSolve": "تقارنه باللي في يدك الحين.",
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
          "key": "spec",
          "name": "مواصفة",
          "brief": "«كم قيقا كان أول {جهاز}؟»"
        },
        {
          "key": "price",
          "name": "سعر أو صفقة",
          "brief": "«بكم دولار نزل أول {جهاز}؟»"
        }
      ],
      "capacity": 60
    },
    {
      "familyKey": "app-colour-recall",
      "name": "تذكّر لون التطبيق",
      "description": "الأيقونة الرسمية بالألوان 3 ثواني ثم تصير أبيض وأسود، واللاعب يختار درجة لونها. لون واحد قوي بدون تدرّج. ممنوع الأسود والأبيض والرمادي، وممنوع أيقونة ملونة بأكثر من لون. السؤال ما يقول اسم اللون. المحرك يقيس الدرجة من الصورة نفسها.",
      "playerSolve": "تفتحه كل يوم، ومع ذلك تغلط.",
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
          "key": "icon-colour",
          "name": "لون الأيقونة",
          "brief": "«وش درجة لون أيقونة {تطبيق}؟» والقطعة خلفية الأيقونة أو شكلها.",
          "closestSliderMode": "colour-hue"
        }
      ],
      "capacity": 30
    },
    {
      "familyKey": "tech-voice-mimic",
      "name": "أصوات التقنية",
      "description": "جملة مشهورة يقولها إنسان من عالم التقنية، من 2 إلى 4 ثواني، من تسجيلها الأصلي. مو نغمة ولا رنّة.",
      "playerSolve": "تقلد موظفة الاتصالات أو الإعلان القديم.",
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
      "pausedReason": "تنتظر مقاطع يسمعها المالك ويختارها. الروابط في content-sources/kashkool/tech/voice-candidates.json مرشحة بالعنوان بس، وما سمعها أحد (2026-12-27).",
      "variants": [
        {
          "key": "system-line",
          "name": "جملة نظام أو إعلان",
          "brief": "جملة مسموعة عند الكل",
          "closestSliderMode": "voice-mimic"
        }
      ],
      "capacity": 15
    }
  ]
}
```
