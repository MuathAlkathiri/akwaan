# Scope Knowledge Profile: trends

## Identity / Boundaries
«ترندات». ترندات صارت ذكرى، ومعها الجديد أول بأول. ترند كبر وعرفه الكل عندنا: لعبة أو تحدي أو ميم أو أغنية أو جملة.

## Strong Content Territories
- ترند انتشر وانتهى، وصار ذكرى.
- شي تشوفه بعينك: لعبة أو حركة أو ميم.
- جملة حافظها الكل.

## Weak / Boring Territories
- ترند أسبوع في تطبيق واحد.
- شي ما وصل عندنا.
- ترند ما يفهمه إلا المراهقين.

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
| `trend-year` | متى صار الترند؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | active |
| `trend-voice-mimic` | أصوات الترندات | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | paused |
| `catchphrase-mimic` | لزمات صارت ميمز | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | paused |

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
        }
      ],
      "capacity": 60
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
      "status": "active",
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
