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
Families that show a real picture (11): «وش هالتطبيق؟»، «وش هالجهاز؟»، «وش هالرمز؟»، «تذكّر لون التطبيق»، «شاشة تعرفها»، «أيقونة زمان»، «شاحن وش؟»،
«شعار أي لغة برمجة؟»، «أي آيفون هذا؟»، «ظهر أي جوال؟»، «شاشة أي تطبيق؟».
Each is `realPicture`: the engine searches for the real picture and never makes
one, looks at it before attaching it, and refuses a generated, redrawn or
look-alike one. Without such a picture the question is dropped.

## Re-check
Facts that change: «تابع لأي شركة؟». Read again from a current source on the day of a batch, and every three months for what is live.

## Families
Approved by the owner, 2026-12-27, and in two more rounds on 2026-12-28 and
2026-12-29, which also paused the dull ones. The last six rows were approved on
2026-12-30. The examples of that review are samples, not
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
| `screen-memory` | شاشة تعرفها | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | match | active |
| `old-icon` | أيقونة زمان | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | match | active |
| `charger-shape` | شاحن وش؟ | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | match | active |
| `tech-moments` | مواقف التقنية | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `who-calls` | مين يتصل؟ | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | paused |
| `letters-mean` | وش معنى الحروف؟ | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | paused |
| `hit-the-limit` | كم الحد؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | active |
| `tech-rebus` | تحدي الصور: تقنية | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | match | paused |
| `tune-by-mouth` | قلّد النغمة بفمك | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | paused |
| `language-logo` | شعار أي لغة برمجة؟ | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `which-iphone` | أي آيفون هذا؟ | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `first-iphone-with` | أول آيفون | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `launched-first` | أي واحد نزل أول؟ | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `phone-back` | ظهر أي جوال؟ | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | match | active |
| `which-app-screen` | شاشة أي تطبيق؟ | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | match | active |

`who-calls` is written by the code from the ITU list, free, once its collection
job has run.

`letters-mean` is paused since the trial of 2026-12-30: even after tuning it wrote
school questions (what URL and SIM stand for).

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
      "description": "رقم رسمي عن جهاز أو تطبيق تقدر تقارنه باللي في يدك. السعر سعر الإطلاق الرسمي وعملته في السؤال. المؤشر: الجواب لازم ينوصل له من الحد الأدنى بخطوات كاملة. الرقم اللي مو مدوّر خطوته 1، والرقم بفاصلة خطوته 0.1، ولا يتغير الجواب عشان الخطوة.",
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
    },
    {
      "familyKey": "screen-memory",
      "name": "شاشة تعرفها",
      "description": "لقطة شاشة حقيقية عشناها كلنا: خلفية أو شاشة تشغيل أو رسالة عطل أو لعبة مخفية. الشاشة كاملة وما يغطيها شي، وتنعرف من شكلها. النظام أو البرنامج المشهور بس. imageKind «work-or-scene». لازم صورة ما عليها الاسم من الأساس. إذا الاسم صغير ينمسح لحاله، وإذا ما ينفع بدون إعادة رسم اختر شي ثاني.",
      "playerSolve": "عشناها كلنا، ومحد نساها.",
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
          "key": "system-screen",
          "name": "شاشة نظام",
          "brief": "A real screenshot of a famous computer or phone system screen (wallpaper, start screen, crash screen): the full screen, nothing covering any of it, any words in English or Arabic, with its name not readable.",
          "prompt": "وش هالشاشة؟"
        },
        {
          "key": "app-screen",
          "name": "شاشة برنامج أو موقع",
          "brief": "A real screenshot of a famous old programme, website or hidden browser game: the full screen, nothing covering any of it, with its name not readable.",
          "prompt": "من وين هالشاشة؟"
        }
      ],
      "capacity": 30
    },
    {
      "familyKey": "old-icon",
      "name": "أيقونة زمان",
      "description": "الأيقونة القديمة الرسمية لتطبيق أو برنامج تغيّر شكله أو وقف، بدون أي اسم عليها. شكلها غير الحالية بوضوح. المعلومة اللي تنكتب عن الاسم بس: هذي أيقونة أي برنامج. لا تكتب سنة ولا متى وقف. imageKind «club-or-brand-mark». لازم صورة ما عليها الاسم من الأساس. إذا الاسم صغير ينمسح لحاله، وإذا ما ينفع بدون إعادة رسم اختر شي ثاني.",
      "playerSolve": "تشوف الأيقونة وترجع عشر سنين.",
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
          "key": "changed",
          "name": "تغيّرت",
          "brief": "The official OLD icon of an app people still use, clearly unlike today's icon, no name.",
          "prompt": "وش هالتطبيق؟"
        },
        {
          "key": "gone",
          "name": "وقف",
          "brief": "The official icon of a famous programme or app that is no longer offered, no name.",
          "prompt": "وش هالبرنامج؟"
        }
      ],
      "capacity": 35
    },
    {
      "familyKey": "charger-shape",
      "name": "شاحن وش؟",
      "description": "صورة حقيقية لراس شاحن أو طريقة شحن كانت في كل بيت، والجواب الجهاز أو الاسم اللي يقوله الناس. الصورة راس الشاحن لحاله على خلفية نظيفة: بدون الجهاز نفسه، وبدون سلك مقطوع أو ورق حوله. راس واحد واضح يخص جهاز واحد. imageKind «object». لازم صورة ما عليها الاسم من الأساس. إذا الاسم صغير ينمسح لحاله، وإذا ما ينفع بدون إعادة رسم اختر شي ثاني.",
      "playerSolve": "كان عندك واحد منها بالدرج.",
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
      "status": "active",
      "variants": [
        {
          "key": "phone",
          "name": "جوال",
          "brief": "A real close photo of one phone charger's connector alone on a clean plain background, whole and sharp, of a kind that belongs to one famous phone or maker. The phone itself is not in the picture.",
          "prompt": "شاحن وش؟"
        },
        {
          "key": "device",
          "name": "جهاز ثاني",
          "brief": "A real close photo of one charger's connector or dock alone on a clean plain background, whole and sharp, that belongs to one famous device (watch, player, console, laptop). The device itself is not in the picture.",
          "prompt": "هذا يشحن وش؟"
        }
      ],
      "capacity": 15
    },
    {
      "familyKey": "tech-moments",
      "name": "مواقف التقنية",
      "description": "موقف مضحك أو غريب صار لشركة أو جهاز أو موقع يعرفه الكل. الخيارات الغلط مواقف تنصدق. لكل قصة مصدرين مستقلين. ولا كلمة من الجواب تنكتب في السؤال.",
      "playerSolve": "مواقف تقولها بالمجلس، مو معلومات تحفظها.",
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
          "key": "sold-first",
          "name": "أول شي",
          "brief": "«وش أول شي انباع في {موقع}؟» لازم المصدر يقول إنه الأول."
        },
        {
          "key": "laughed-at",
          "name": "ليش ضحكوا؟",
          "brief": "«ليش ضحكوا على {جهاز}؟»"
        },
        {
          "key": "went-wrong",
          "name": "وش صار؟",
          "brief": "«وش صار يوم {شركة} عرضت {جهاز}؟»"
        }
      ],
      "capacity": 40
    },
    {
      "familyKey": "who-calls",
      "name": "مين يتصل؟",
      "description": "مفتاح دولي على شاشة جوالك، والجواب دولته. القائمة من الاتحاد الدولي للاتصالات والكود يكتب السؤال والخيارات. المفتاح المشترك بين دولتين ما يدخل.",
      "playerSolve": "نفس إحساسك لما يدق رقم غريب.",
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
          "key": "who-calls",
          "name": "مين يتصل؟",
          "brief": "«اتصل عليك رقم يبدأ بـ {مفتاح}، من أي دولة؟»"
        },
        {
          "key": "which-code",
          "name": "وش مفتاحها؟",
          "brief": "«وش مفتاح {دولة} الدولي؟»"
        }
      ],
      "factRecipe": {
        "kind": "computed",
        "opensWithFacts": true,
        "dataset": "calling-codes",
        "asks": [
          {
            "variant": "who-calls",
            "value": "text",
            "prompt": "اتصل عليك رقم يبدأ بـ {name}، من أي دولة؟"
          },
          {
            "variant": "which-code",
            "value": "text",
            "prompt": "وش مفتاح {name} الدولي؟"
          }
        ]
      }
    },
    {
      "familyKey": "letters-mean",
      "name": "وش معنى الحروف؟",
      "description": "حروف نقولها كل يوم ووش معناها، من الجهة اللي سوّتها أو من المعيار الرسمي. بس الحروف اللي معناها يفاجئ، مو ترجمة رسمية زي سؤال المدرسة. الجواب والخيارات بكلام الناس العادي، وكلها معاني تركب على نفس الحروف. ممنوع حروف معناها عليه خلاف. ولا كلمة من الجواب تنكتب في السؤال.",
      "playerSolve": "تقولها كل يوم وما تدري وش معناها.",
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
      "pausedReason": "أوقفها المالك 2026-12-30: حتى بعد التعديل تطلع أسئلة مدرسية، زي وش اختصار URL و SIM.",
      "variants": [
        {
          "key": "phone-word",
          "name": "في جوالك",
          "brief": "«حروف {اختصار} وش معناها؟» لشي في الجوال أو الشريحة."
        },
        {
          "key": "file-net",
          "name": "ملفات ونت",
          "brief": "«حروف {اختصار} اختصار لوش؟» لملف أو شبكة أو موقع."
        }
      ],
      "capacity": 40
    },
    {
      "familyKey": "hit-the-limit",
      "name": "كم الحد؟",
      "description": "حد ثابت ما يتغير، أو حد قديم أول ما طلع التطبيق أو الجهاز: عدد أو حروف أو ثواني. الرقم من الجهة اللي حطته. الحد القديم السؤال يقول إنه أول ما طلع. ممنوع حد التطبيق الحين، لأنه يتغير. الحد اللي يختلف بين الدول أو الاشتراكات ممنوع. المؤشر: الجواب لازم ينوصل له من الحد الأدنى بخطوات كاملة. الرقم اللي مو مدوّر خطوته 1، والرقم بفاصلة خطوته 0.1، ولا يتغير الجواب عشان الخطوة.",
      "playerSolve": "جربتها بنفسك ووصلت للحد مرة.",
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
          "key": "fixed",
          "name": "ما يتغير",
          "brief": "«كم أقصى {شي} في {شي حده ثابت من يوم طلع}؟»"
        },
        {
          "key": "at-launch",
          "name": "أول ما طلع",
          "brief": "«{تطبيق} أول ما طلع، كم حد {شي}؟»"
        }
      ],
      "capacity": 25
    },
    {
      "familyKey": "tech-rebus",
      "name": "تحدي الصور: تقنية",
      "description": "صور أشياء عادية وحروف، تنقال ورا بعض ويطلع التطبيق أو الجهاز. الحرف اللي ينشال يطلع بعلامة ✕ حمرا وجنبه الحرف. القائمة يعتمدها المالك، والمحرك ما يألف منها شي.",
      "playerSolve": "تقول الصور ورا بعض، وتطلع لك الكلمة.",
      "modality": "image",
      "evidenceType": "image",
      "imageAcquisition": "upload",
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
      "pausedReason": "تنتظر شيئين: اعتماد المالك لقائمة الكلمات، وأداة تركّب الصور والحروف (2026-12-29).",
      "variants": [
        {
          "key": "rebus",
          "name": "صور وحروف",
          "brief": "A picture composed from the approved word list only.",
          "prompt": "وش الكلمة؟"
        }
      ],
      "capacity": 25
    },
    {
      "familyKey": "tune-by-mouth",
      "name": "قلّد النغمة بفمك",
      "description": "نغمة جهاز يعرفها الكل، تنسمع وتنقلد بالفم.",
      "playerSolve": "مستحيل أحد يسويها بدون ما يضحك.",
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
      "pausedReason": "تنتظر مقاطع حقيقية يسمعها المالك ويعتمدها، وتجربة الحكم على النغمات لأنه متعود على الكلام (2026-12-29).",
      "variants": [
        {
          "key": "tune",
          "name": "نغمة",
          "brief": "نغمة قصيرة من 2 إلى 4 ثواني من الجهاز نفسه",
          "closestSliderMode": "voice-mimic"
        }
      ],
      "capacity": 20
    },
    {
      "familyKey": "language-logo",
      "name": "شعار أي لغة برمجة؟",
      "description": "الشعار الرسمي للغة برمجة مشهورة، والخيارات أربع لغات مشهورة. بس الشعارات اللي رسمة ما فيها ولا حرف: الشعار اللي هو اسم اللغة أو حروفها ممنوع، زي JS و PHP. لغة ما يعرفها إلا المبرمجين ممنوعة. السؤال يقول «هالشعار». imageKind «club-or-brand-mark». لازم صورة ما عليها الاسم من الأساس، وإذا ما تلقاها اختر شي ثاني.",
      "playerSolve": "شفته ألف مرة، بس لأي لغة؟",
      "modality": "image",
      "evidenceType": "image",
      "imageAcquisition": "retrieve",
      "realPicture": true,
      "scalability": "LOW",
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
          "key": "logo",
          "name": "الشعار",
          "brief": "The real official logo of one well-known programming language: a drawn shape with no name, letter or initials anywhere in it, alone on a plain background. «هالشعار لأي لغة برمجة؟»"
        }
      ],
      "capacity": 8
    },
    {
      "familyKey": "which-iphone",
      "name": "أي آيفون هذا؟",
      "description": "صورة حقيقية لآيفون من ظهره أو من وجهه، والخيارات أربعة موديلات. خيار واحد بس يركب على اللي يبان في الصورة: لا تحط مع الجواب موديل يشبهه من نفس الجهة، زي 13 و14، و7 و8، و4 و4S. اختر موديل ينعرف من شكله: عدد الكاميرات وترتيبها، أو الزر، أو النوتش. إذا اللي يبان ما يفرق بينه وبين موديل ثاني، قل في الشرح وش اللي يفرقه عن الخيارات. imageKind «object». لازم صورة ما عليها الاسم من الأساس، وإذا ما تلقاها اختر شي ثاني.",
      "playerSolve": "يمكن كان بيدك، ومع ذلك تتردد.",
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
          "key": "back",
          "name": "من ظهره",
          "brief": "A real photo of the back of one iPhone, whole and sharp, no case, its cameras clearly visible. No model name, caption or other phone in the picture. «أي آيفون هذا؟»"
        },
        {
          "key": "front",
          "name": "من وجهه",
          "brief": "A real photo of the front of one iPhone, whole and sharp, no case, with the button, notch or island that tells it apart clearly visible. No model name, caption or other phone in the picture. «أي آيفون هذا؟»"
        }
      ],
      "capacity": 12
    },
    {
      "familyKey": "first-iphone-with",
      "name": "أول آيفون",
      "description": "أول آيفون نزل فيه شي أو راح منه شي، والشي تشوفه أو تستخدمه بيدك. الخيارات أربعة موديلات آيفون. ممنوع المعالج والأرقام والمواصفات. جواب واحد بس يندافع عنه: إذا جا الشي في موديلات انعلنت بنفس اليوم، السؤال يحدد واحد منها بوضوح، أو الجواب اسم السلسلة كلها وما ينحط موديل منها في الخيارات، وإلا ينترك. إذا رجع الشي بعد ما راح، السؤال يقول أول مرة. لازم المصدر يقول إنه الأول.",
      "playerSolve": "كل واحد يتذكر الجوال اللي كان معه.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "LOW",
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
          "key": "first-with",
          "name": "أول واحد فيه",
          "brief": "«وش أول آيفون نزل فيه {شي}؟»"
        },
        {
          "key": "first-without",
          "name": "أول واحد بدونه",
          "brief": "«وش أول آيفون نزل بدون {شي}؟»"
        }
      ],
      "capacity": 14
    },
    {
      "familyKey": "launched-first",
      "name": "أي واحد نزل أول؟",
      "description": "أربعة أشياء معروفة من نفس النوع، تطبيقات أو مواقع أو أجهزة، ومين منها نزل للناس أول. سنة نزول الأربعة كلها من مصادر، والأول قبل اللي بعده بسنة كاملة أو أكثر. التاريخ تاريخ نزوله لكل الناس، مو الإعلان ولا التجربة. إذا اختلفت المصادر على سنة واحد منها، بدّله. كل سؤال الأول فيه شي ثاني، ما يتكرر. ممنوع تنكتب أي سنة في السؤال أو الخيارات.",
      "playerSolve": "تحسب عمرك وقتها، وتغلط بعد.",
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
          "key": "apps-sites",
          "name": "تطبيقات ومواقع",
          "brief": "«أي واحد نزل أول؟» والخيارات أربعة تطبيقات أو مواقع يعرفها الكل."
        },
        {
          "key": "devices",
          "name": "أجهزة",
          "brief": "«أي جهاز نزل أول؟» والخيارات أربعة أجهزة يعرفها الكل، وكل خيار اسمه يحدد جهاز واحد."
        }
      ],
      "capacity": 30
    },
    {
      "familyKey": "phone-back",
      "name": "ظهر أي جوال؟",
      "description": "صورة حقيقية لظهر جوال ينعرف من كاميراته وترتيبها. الجواب اسم الشركة أو السلسلة اللي يقوله الناس، زي جالكسي وبكسل وهواوي، مو رقم الموديل، وينقبل اسم الشركة واسم السلسلة. لا اسم ولا شعار ينقرا على الجوال. إذا ما يعرفه إلا الشعار ينترك. الآيفون ممنوع هنا، له عائلة لحاله. الجوالات القديمة مكانها «وش هالجهاز؟». imageKind «object». لازم صورة ما عليها الاسم من الأساس، وإذا ما تلقاها اختر شي ثاني.",
      "playerSolve": "تعرفه من كاميراته قبل ما يلفّه.",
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
      "status": "active",
      "variants": [
        {
          "key": "back",
          "name": "ظهر الجوال",
          "brief": "A real photo of the back of one smartphone that is not an iPhone, whole and sharp, no case, known by the shape and layout of its cameras. No maker name, logo or model name readable anywhere.",
          "prompt": "هذا ظهر أي جوال؟"
        }
      ],
      "capacity": 12
    },
    {
      "familyKey": "which-app-screen",
      "name": "شاشة أي تطبيق؟",
      "description": "شاشة حقيقية من تطبيق جوال مشهور يستخدمه الناس اليوم، تنعرف من ترتيبها وأزرارها وألوانها. اسم التطبيق ما ينقرا. ممنوع يبان اسم إنسان حقيقي أو وجهه أو رقمه أو محادثته: الشاشة فاضية أو بيانات تجريبية من الشركة نفسها. شاشات الأنظمة والتشغيل والأعطال والبرامج القديمة مكانها «شاشة تعرفها». imageKind «work-or-scene». لازم صورة ما عليها الاسم من الأساس، وإذا ما تلقاها اختر شي ثاني.",
      "playerSolve": "تفتحه كل يوم، وتعرفه بدون اسمه.",
      "modality": "image",
      "evidenceType": "image",
      "imageAcquisition": "retrieve",
      "realPicture": true,
      "scalability": "LOW",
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
          "key": "layout",
          "name": "شاشة التطبيق",
          "brief": "A real screenshot of one famous phone app people use today, the full screen, known by its layout, buttons and colours, with its name not readable. No real person's name, face, photo, number or chat visible anywhere: an empty screen or the maker's own sample data only. Not a system, start or error screen.",
          "prompt": "هذي شاشة أي تطبيق؟"
        }
      ],
      "capacity": 20
    }
  ]
}
```
