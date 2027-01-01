# Scope Knowledge Profile: inventions

## Identity / Boundaries
«اختراعات». أشياء تستخدمها كل يوم وما تدري وش قصتها. الأشياء اليومية والاختراعات الكبيرة: شكلها، وفايدتها، وقصتها، وتاريخ تسجيلها.

## Strong Content Territories
- تفصيلة في شي بيدك وما سألت عنها.
- شي صار لغير اللي انصنع له.
- لقطة قريبة تحتاج ثانية.

## Weak / Boring Territories
- مين المخترع؟ لأن أغلبها عليها خلاف.
- اختراع ما تعرفه العائلة.
- سؤال كتاب علوم.

## Ambiguity Traps
- سنة الاختراع عليها خلاف دايم: نسأل عن سنة تسجيل البراءة بس.
- التقديم على البراءة غير منحها: نأخذ سنة المنح من السجل، والسؤال يقول «تسجّلت».
- «مين أقدم؟» يحتاج تاريخ براءة موثق للثلاثة، والفرق بين الأقدم واللي بعده عشر سنين أو أكثر.
- قصة «اخترعوه بالصدفة» كثير منها مو صحيح: لازم مصدر أول.

## Pictures
Families that show a real picture (4): «وش هالشي من قريب؟»، «أول نسخة منه»، «وش هالشي بالأشعة؟»، «رموز حولك».
Each is `realPicture`: the engine searches for the real picture and never makes
one, looks at it before attaching it, and refuses a generated, redrawn or
look-alike one. Without such a picture the question is dropped.

## Re-check
No family here asks about a fact that changes by itself.

## Families
Approved by the owner, 2026-12-27, and in two more rounds on 2026-12-28 and
2026-12-29, which also paused the dull ones. The examples of that review are samples, not
checked facts, so none is written here as an item: every fact goes through the
engine's fact check. The drawing families («أشياء البيت»، «اختراعات كبيرة») are not here: their challenge
is not in code (see `SCOPE.md`).

| Family | Name | اقرأ خصمك | مين أقرب | القنبلة | Answer modes | Status |
|---|---|---|---|---|---|---|
| `object-up-close` | وش هالشي من قريب؟ | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | match | active |
| `first-version-photo` | أول نسخة منه | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | match | paused |
| `hidden-use` | وش فايدته؟ | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | paused |
| `before-invention` | قبل ما يخترعونه | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `which-is-older` | مين أقدم؟ | GOOD | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `patent-year` | متى تسجّل الاختراع؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | paused |
| `first-version-number` | أول نسخة بالأرقام | DO_NOT_FORCE | GOOD | DO_NOT_FORCE | closest | paused |
| `was-for-other` | كان لشي ثاني | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `by-mistake` | اختراع بالغلط | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `xray-thing` | وش هالشي بالأشعة؟ | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | match | paused |
| `symbols-around` | رموز حولك | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `measure-by-eye` | قسها بعينك | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | active |

`xray-thing` is paused since the trial of 2026-12-29: no source of real X-ray
pictures was found.

## Machine-Readable Family Catalog

```akwaan-families
{
  "version": 1,
  "scope": "kashkool.inventions",
  "families": [
    {
      "familyKey": "object-up-close",
      "name": "وش هالشي من قريب؟",
      "description": "صورة حقيقية مقرّبة لجزء من شي في كل بيت. الجزء واضح، ويدل على شي واحد بس. ممنوع أي كتابة أو ماركة. imageKind «object».",
      "playerSolve": "تعرفه، بس تحتاج ثانية، والقنبلة ما تنتظر.",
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
          "key": "house",
          "name": "من البيت",
          "brief": "A real macro photo of one part of a household object that everyone owns.",
          "prompt": "وش هالشي؟"
        },
        {
          "key": "desk-pocket",
          "name": "من المكتب والجيب",
          "brief": "A real macro photo of one part of a small object from a desk, a bag or a pocket.",
          "prompt": "وش هالشي؟"
        }
      ],
      "capacity": 100
    },
    {
      "familyKey": "first-version-photo",
      "name": "أول نسخة منه",
      "description": "صورة متحف حقيقية لأول نسخة، أو لنسخة قديمة جداً، من شي نستخدمه. الجواب اسم الشي اليوم بكلمة وحدة. imageKind «object». إذا على الصورة اسم مكتوب ينمسح الاسم بس، والشي نفسه ما يتغير.",
      "playerSolve": "شكله غريب، وفجأة تعرفه.",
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
      "pausedReason": "أوقفها المالك 2026-12-28: مدرسية أو صعبة. مكانها «وش هالشي بالأشعة؟».",
      "variants": [
        {
          "key": "museum",
          "name": "من المتحف",
          "brief": "A real museum photo of the first or a very early version of an everyday invention.",
          "prompt": "وش هالاختراع؟"
        }
      ],
      "capacity": 50
    },
    {
      "familyKey": "hidden-use",
      "name": "وش فايدته؟",
      "description": "تفصيلة صغيرة في شي يومي ووش فايدتها. الفايدة موثقة من اللي صنعه أو من مصدر موثوق، مو من مقطع منتشر.",
      "playerSolve": "شي في يدك كل يوم، والحين تفكر فيه.",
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
      "pausedReason": "أوقفها المالك 2026-12-28: مدرسية أو صعبة. مكانها «كان لشي ثاني».",
      "variants": [
        {
          "key": "why-there",
          "name": "ليش موجود؟",
          "brief": "«ليش في {شي} {تفصيلة}؟»"
        },
        {
          "key": "was-for",
          "name": "كان لوش؟",
          "brief": "«وش كان ينحط في {مكان}؟»"
        }
      ],
      "capacity": 60
    },
    {
      "familyKey": "before-invention",
      "name": "قبل ما يخترعونه",
      "description": "وش كان الناس يستخدمون قبل اختراع، أو وش كان الشي قبل يصير اللي نعرفه.",
      "playerSolve": "الجواب غريب، فالكل يشك في الثاني.",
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
          "key": "used-before",
          "name": "البديل القديم",
          "brief": "«قبل {اختراع}، وش كانوا يستخدمون؟»"
        },
        {
          "key": "was-something",
          "name": "كان شي ثاني",
          "brief": "«{شي} كان لوش قبل؟»",
          "status": "paused",
          "pausedReason": "مكانه عائلة «كان لشي ثاني» (2026-12-29)."
        },
        {
          "key": "idea-from",
          "name": "الفكرة من وين؟",
          "brief": "«فكرة {اختراع} جاية من وش؟»"
        }
      ],
      "capacity": 60
    },
    {
      "familyKey": "which-is-older",
      "name": "مين أقدم؟",
      "description": "ثلاثة أشياء معروفة، ومين منهم تسجّلت براءته أول. ثلاثة خيارات دايم، وتاريخ براءة موثق لكل واحد، والفرق بين الأقدم واللي بعده عشر سنين أو أكثر. المنطق يخدع.",
      "playerSolve": "المنطق يقول شي، والتاريخ يقول شي.",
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
          "key": "three-things",
          "name": "ثلاثة أشياء",
          "brief": "«مين أقدم: {أول} ولا {ثاني} ولا {ثالث}؟»"
        }
      ],
      "capacity": 50
    },
    {
      "familyKey": "patent-year",
      "name": "متى تسجّل الاختراع؟",
      "description": "سنة تسجيل براءة اختراع معروف، من سجل البراءات نفسه. ممنوع سنة الاختراع أو أول بيع، والسؤال يقول «تسجّلت». الجواب سنة ميلادية وحدة على مؤشر `calendar-year` بدون وحدة. لازم لها مصدر رسمي، وإذا اختلفت المصادر على السنة ينترك السؤال.",
      "playerSolve": "تقيسها على الزمن اللي تتخيله فيه.",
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
      "pausedReason": "أوقفها المالك 2026-12-28: مدرسية أو صعبة. مكانها «قسها بعينك».",
      "variants": [
        {
          "key": "home-patent",
          "name": "شي يومي",
          "brief": "«متى تسجّلت براءة {شي}؟»"
        },
        {
          "key": "big-patent",
          "name": "اختراع كبير",
          "brief": "«متى تسجّلت براءة {اختراع}؟»"
        }
      ],
      "capacity": 100
    },
    {
      "familyKey": "first-version-number",
      "name": "أول نسخة بالأرقام",
      "description": "رقم موثق عن أول نسخة من اختراع، وتقدر تقارنه بنسخة اليوم.",
      "playerSolve": "تقارنها بالحين وتنصدم.",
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
      "status": "paused",
      "pausedReason": "أوقفها المالك 2026-12-28: مدرسية أو صعبة. مكانها «قسها بعينك».",
      "variants": [
        {
          "key": "time",
          "name": "وقت",
          "brief": "«كم ساعة كان ياخذ شحن أول {جهاز}؟»"
        },
        {
          "key": "size-price",
          "name": "وزن أو سعر",
          "brief": "«كم كيلو كان وزن أول {جهاز}؟»"
        }
      ],
      "capacity": 35
    },
    {
      "familyKey": "was-for-other",
      "name": "كان لشي ثاني",
      "description": "شي نستخدمه كل يوم وانصنع أول لغرض ثاني. الغرض القديم نفسه لازم يفاجئ أو يضحّك. قصة الفقاعات البلاستيكية (كانت ورق جدران) قال عنها المالك ممل، فلا تنكتب مرة ثانية. الخيارات الغلط أغراض تنصدق من نفس الزمن. لكل قصة مصدرين مستقلين. القصة اللي يكذّبها المصدر الأول ممنوعة. ولا كلمة من الجواب تنكتب في السؤال.",
      "playerSolve": "تستخدمه كل يوم وما تدري إنه كان شي ثاني.",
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
          "key": "first-for",
          "name": "كان لوش؟",
          "brief": "«{شي} كان أول شي لوش؟»"
        },
        {
          "key": "made-for",
          "name": "انصنع لمين؟",
          "brief": "«{شي} انصنع أول لمين؟»"
        },
        {
          "key": "used-as",
          "name": "وش كانوا يسوون فيه؟",
          "brief": "«وش كانوا يسوون بـ{شي} أول؟»"
        }
      ],
      "capacity": 35
    },
    {
      "familyKey": "by-mistake",
      "name": "اختراع بالغلط",
      "description": "شي مشهور طلع بالغلط وهم يدورون شي ثاني. الخيارات الغلط أشياء كانوا يقدرون يدورونها. لكل قصة مصدرين مستقلين. القصص المشكوك فيها ممنوعة. ولا كلمة من الجواب تنكتب في السؤال.",
      "playerSolve": "غلطة وحدة وصارت ثروة.",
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
          "key": "wanted",
          "name": "وش كانوا يبون؟",
          "brief": "«وش كانوا يبون يخترعون يوم طلع {شي}؟»"
        },
        {
          "key": "was-first",
          "name": "وش كان بالأصل؟",
          "brief": "«{شي} وش كان بالأصل؟»"
        },
        {
          "key": "what-happened",
          "name": "وش الغلطة؟",
          "brief": "«وش الغلطة اللي طلّعت {شي}؟»"
        }
      ],
      "capacity": 30
    },
    {
      "familyKey": "xray-thing",
      "name": "وش هالشي بالأشعة؟",
      "description": "صورة أشعة حقيقية لشي في كل بيت، شكله يدل على شي واحد. ممنوع أشعة إنسان أو سلاح، وممنوع صورة ملوّنة بالكمبيوتر كأنها أشعة. imageKind «object».",
      "playerSolve": "شي ببيتك كل يوم، بس شكله غريب ثانيتين.",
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
      "pausedReason": "أوقفها المالك 2026-12-29: ما فيه مصدر لصور أشعة حقيقية، وتجربة التوليد جابت صور إعلانات ولعب.",
      "variants": [
        {
          "key": "home",
          "name": "من البيت",
          "brief": "A real X-ray image of one household appliance or tool everyone owns.",
          "prompt": "وش هالشي بالأشعة؟"
        },
        {
          "key": "small",
          "name": "من شنطتك أو ألعابك",
          "brief": "A real X-ray image of one small everyday object or toy.",
          "prompt": "وش هالشي بالأشعة؟"
        }
      ],
      "capacity": 40
    },
    {
      "familyKey": "symbols-around",
      "name": "رموز حولك",
      "description": "رمز دولي رسمي نشوفه كل يوم على الملابس والعلب والكراتين، من ملفه المعياري وبدون كلام. رمز واحد بس في الصورة، مو صف رموز. الجواب والخيارات بكلام الناس وقصيرة، من كلمتين إلى أربع، زي «لا يجيه موية» و«يتحمل المطر»، والخيارات الغلط معاني رموز ثانية من نفس المكان. رموز أزرار الأجهزة مكانها نطاق تقنية. imageKind «other». ولا كلمة من الجواب تنكتب في السؤال.",
      "playerSolve": "على ثوبك الحين، ومحد يعرف وش يقول.",
      "modality": "image",
      "evidenceType": "image",
      "imageAcquisition": "retrieve",
      "realPicture": true,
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
          "key": "laundry",
          "name": "على الملابس",
          "brief": "The official standard laundry-care symbol: exactly one symbol in the picture, alone and without text. «وش يعني هالرمز على ثوبك؟»"
        },
        {
          "key": "package",
          "name": "على العلب",
          "brief": "The official standard symbol printed on food or plastic packaging: exactly one symbol in the picture, alone and without text. «وش يعني هالرمز على العلبة؟»"
        },
        {
          "key": "carton",
          "name": "على الكراتين",
          "brief": "The official standard handling symbol printed on shipping cartons: exactly one symbol in the picture, alone and without text. «وش يعني هالرمز على الكرتون؟»"
        }
      ],
      "capacity": 40
    },
    {
      "familyKey": "measure-by-eye",
      "name": "قسها بعينك",
      "description": "مقاس قياسي رسمي لشي نشوفه أو نلعب فيه، من الجهة اللي تحدد المقاس. رقم واحد بس معتمد، والوحدة في السؤال. إذا القانون يسمح من رقم لرقم، زي وزن كرة القدم، اتركه ولا تاخذ النص. ممنوع شي مقاساته تختلف من مكان لمكان. المؤشر: الجواب لازم ينوصل له من الحد الأدنى بخطوات كاملة. الرقم اللي مو مدوّر خطوته 1، والرقم بفاصلة خطوته 0.1، ولا يتغير الجواب عشان الخطوة.",
      "playerSolve": "تقيسها بيدك قدامهم وأنت تفكر.",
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
          "key": "hand-size",
          "name": "شي بيدك",
          "brief": "«كم سنتي طول {شي}؟»"
        },
        {
          "key": "sport",
          "name": "ملعب أو لعبة",
          "brief": "«كم متر {طول أو ارتفاع} {ملعب}؟»"
        },
        {
          "key": "weight",
          "name": "وزنه",
          "brief": "«كم جرام وزن {شي}؟» لشي وزنه رقم واحد محدد، زي العملة المعدنية."
        }
      ],
      "capacity": 40
    }
  ]
}
```
