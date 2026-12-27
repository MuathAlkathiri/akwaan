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
Families that show a picture (2): «وش هالشي من قريب؟»، «أول نسخة منه».
Each is `realPicture`: the engine searches for the real picture and never makes
one, looks at it before attaching it, and refuses a generated, redrawn or
look-alike one. Without such a picture the question is dropped.

## Re-check
No family here asks about a fact that changes by itself.

## Families
Approved by the owner, 2026-12-27. The examples of that review are samples, not
checked facts, so none is written here as an item: every fact goes through the
engine's fact check. The drawing families («أشياء البيت»، «اختراعات كبيرة») are not here: their challenge
is not in code (see `SCOPE.md`).

| Family | Name | اقرأ خصمك | مين أقرب | القنبلة | Answer modes | Status |
|---|---|---|---|---|---|---|
| `object-up-close` | وش هالشي من قريب؟ | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | match | active |
| `first-version-photo` | أول نسخة منه | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | match | active |
| `hidden-use` | وش فايدته؟ | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `before-invention` | قبل ما يخترعونه | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `which-is-older` | مين أقدم؟ | GOOD | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `patent-year` | متى تسجّل الاختراع؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | active |
| `first-version-number` | أول نسخة بالأرقام | DO_NOT_FORCE | GOOD | DO_NOT_FORCE | closest | active |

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
      "status": "active",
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
      "status": "active",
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
          "brief": "«{شي} كان لوش قبل؟»"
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
      "status": "active",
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
      "status": "active",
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
    }
  ]
}
```
