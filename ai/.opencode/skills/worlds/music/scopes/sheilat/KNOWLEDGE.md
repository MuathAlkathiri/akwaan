# Scope Knowledge Profile: sheilat

## Identity / Boundaries
Saudi and Gulf sheilat as players know them: «شيلات». See SCOPE.md for the
boundary. Orchestrated Saudi and Gulf pop songs belong to `saudi-music` and
`gulf-music`; this Scope covers vocal-led sheilat and their well-known
munshids.

## Strong Content Territories
Strong: massively recognizable sheila hooks, choruses, munshid voices,
titles, and famous duets across Saudi and the Gulf.

## Weak / Boring Territories
Weak: YouTube view counts, subscriber counts, obscure regional releases,
contested lyricist credits.

# Sheilat Knowledge

## Safe Entity Sets

- Major munshids: غريب آل مخلص, عبدالله آل مخلص, فهد بن فصلا, بدر العزي,
  نادر الشراري, محمد بن غرمان, شبل الدواسر, مهنا العتيبي, عبدالكريم الحربي,
  ماجد الرسلاني, عايض المسردي, بندر بن عوير, فلاح المسردي, سلطان البريكي,
  منصور الوايلي.
- Signature sheilat widely recognizable across Saudi and Gulf audiences and
  stably attributed to one munshid (or one clearly credited duet).

## Stable Classifications

Sheila-to-munshid, duet-partner, title completion, and stable release year
associations are deterministic and safe for flagship material.

## Ambiguity and Sources

- Avoid sheilat with tribal boast controversies or contested ownership.
- Avoid confusing brothers/duo partners (غريب آل مخلص and عبدالله آل مخلص)
  on solo tracks — verify exact solo vs duet credit before authoring.
- Streaming and view counts are banned.
- Arabic spellings must match established usage.


---

## Machine-Readable Family Catalog

الكتلة أدناه هي الصورة المهيكلة لعوائل سكوب **الشيلات (`music.sheilat`)**. أعمدتها الأربعة هي لوح عالم الأغاني (§3.1): توقيع العالم «من أول نغمة» (`first-note`، يدوي — المحرك ما يولّده) مع النواة المشتركة — اقرأ خصمك ومين أقرب والقنبلة. القنبلة صورة حقيقية فقط والصوت ممنوع فيها (§25.4)، والسؤال في كل عائلة قنبلة هو `prompt` الـ variant حرفيًا. مقاطع «تقليد الصوت» يجيبها المحرك من معاينة الشيلة الرسمية في iTunes (`audioSource: song-preview`)، وحقوقها استرشادية وليست مُخلاة (D-012).

```akwaan-families
{
  "version": 1,
  "scope": "music.sheilat",
  "audioSource": "song-preview",
  "families": [
    {
      "familyKey": "song-artist",
      "name": "صاحب الشيلة",
      "description": "شيلة مشهورة من السكوب، واللاعب يختار مين أدّاها من 4 منشدين (مثل «الله لا يوفقهم» لنادر الشراري أو «اشكر جمالك» لغريب آل مخلص). الشيلة لازم تكون منسوبة لمنشد واحد بلا خلاف (أو دويتو موثّق في نمط الدويتو). المنشدون في السكوب: غريب آل مخلص، عبدالله آل مخلص، فهد بن فصلا، بدر العزي، نادر الشراري، محمد بن غرمان، شبل الدواسر، مهنا العتيبي، عبدالكريم الحربي، ماجد الرسلاني، بندر بن عوير، فلاح المسردي.",
      "playerSolve": "تذكّر صوت المنشد وأسلوبه في الأداء، أو استبعد اللي ما يشبه طريقته.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "HIGH",
      "mechanicFit": {
        "first-note": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "status": "active",
      "variants": [
        {
          "key": "song-to-artist",
          "name": "مين أدّاها؟",
          "brief": "اسم الشيلة في السؤال والخيارات أربعة منشدين"
        },
        {
          "key": "artist-to-song",
          "name": "أي شيلة له؟",
          "brief": "اسم المنشد في السؤال والخيارات أربع شيلات، ثلاث منها لمنشدين آخرين من نفس السكوب"
        },
        {
          "key": "duet-partner",
          "name": "مع مين أدّاها؟",
          "brief": "دويتو مشهور: الشيلة وأحد المنشدين في السؤال، والخيارات أربعة منشدين"
        }
      ],
      "capacity": 160
    },
    {
      "familyKey": "title-completion",
      "name": "كمّل اسم الشيلة",
      "description": "بداية عنوان شيلة مشهورة، واللاعب يختار الكلمة أو الكلمتين اللي تكمّله من 4 خيارات. عنوان الشيلة فقط وليس كلماتها، والجزء الظاهر أقصاه 4 كلمات (لا مقاطع من كلمات الشيلات). الخيارات الغلط كلمات معقولة تنفع لعنوان شيلة.",
      "playerSolve": "اسمع العنوان في راسك وكمّله، أو استبعد اللي ما يركب على وزنه.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "HIGH",
      "mechanicFit": {
        "first-note": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "status": "active",
      "variants": [
        {
          "key": "complete-last-word",
          "name": "الكلمة الأخيرة",
          "brief": "العنوان ناقص كلمته الأخيرة"
        },
        {
          "key": "complete-first-word",
          "name": "الكلمة الأولى",
          "brief": "العنوان ناقص كلمته الأولى"
        }
      ],
      "capacity": 130
    },
    {
      "familyKey": "odd-song-out",
      "name": "الشيلة الدخيلة",
      "description": "أربع شيلات مشهورة، ثلاث منها لنفس المنشد وواحدة لمنشد آخر من السكوب، واللاعب يطلع الشيلة الدخيلة.",
      "playerSolve": "اجمع الشيلات اللي لنفس المنشد وبتبان الدخيلة فوراً.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "HIGH",
      "mechanicFit": {
        "first-note": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "status": "active",
      "variants": [
        {
          "key": "not-by-munshid",
          "name": "مو لهالمنشد",
          "brief": "اسم المنشد في السؤال والخيارات أربع شيلات، واحدة منها ليست له"
        }
      ],
      "capacity": 100
    },
    {
      "familyKey": "which-came-first",
      "name": "أيّهم نزل أول؟",
      "description": "أربع شيلات مشهورة من سنوات مختلفة، واللاعب يختار الأقدم (أو الأحدث) نزولاً. لازم يكون فيه فارق زمني واضح وموثّق بين الخيارات بدون تعادل في نفس السنة.",
      "playerSolve": "تذكّر متى انتشرت كل شيلة ورتّبهم زمنياً.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "MEDIUM",
      "mechanicFit": {
        "first-note": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "status": "active",
      "variants": [
        {
          "key": "oldest-song",
          "name": "أقدم شيلة",
          "brief": "أربع شيلات مشهورة، والمطلوب الأقدم نزولاً"
        },
        {
          "key": "newest-song",
          "name": "أحدث شيلة",
          "brief": "أربع شيلات مشهورة، والمطلوب الأحدث نزولاً"
        }
      ],
      "capacity": 80
    },
    {
      "familyKey": "release-year",
      "name": "سنة نزول الشيلة",
      "description": "سنة نزول شيلة مشهورة من السكوب، على مسطرة سنوات. السنة لازم تكون ثابتة وموثّقة (أول إصدار رسمي، مو ريمكس أو مسرّع).",
      "playerSolve": "تذكّر متى كانت الشيلة ترند وضيّق على السنة.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "HIGH",
      "mechanicFit": {
        "first-note": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "status": "active",
      "variants": [
        {
          "key": "song-year",
          "name": "سنة الشيلة",
          "brief": "سنة نزول شيلة مشهورة"
        }
      ],
      "capacity": 140
    },
    {
      "familyKey": "years-apart",
      "name": "كم سنة بينهم؟",
      "description": "الفرق بالسنين بين نزول شيلتين مشهورتين من السكوب، على المسطرة. الرقم ثابت للأبد ولا يتغير مع الوقت.",
      "playerSolve": "قدّر سنة كل شيلة واطرحهم من بعض.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "MEDIUM",
      "mechanicFit": {
        "first-note": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "status": "active",
      "variants": [
        {
          "key": "between-two-songs",
          "name": "بين شيلتين",
          "brief": "كم سنة بين نزول شيلتين مشهورتين"
        }
      ],
      "capacity": 50
    },
    {
      "familyKey": "voice-mimic",
      "name": "تقليد الصوت",
      "description": "مقطع شهير من شيلة معروفة (لازمة أو مطلع حماس أو طرب مشهور لغريب آل مخلص أو نادر الشراري أو بدر العزي أو فهد بن فصلا)، مدته 3–8 ثوانٍ، ويقلّد اللاعبون نفس البارت بالتسجيل ويحكم الذكاء الاصطناعي الأقرب للحن والنبرة والكلمات (0–100%). البارت لازم يكون أيقوني ومعروف عند الكل (غالبًا الكورس، لأن معاينة الشيلة 30 ثانية من وسطها)، ومو مقطع طويل من الكلمات. المحرك يجيب المقطع بنفسه: يدوّر الشيلة في iTunes، ويسمع المعاينة ويحدد مكان البارت، ويقصّه.",
      "playerSolve": "اسمع البارت المشهور وأدّه بنفس اللحن والنبرة.",
      "modality": "audio",
      "evidenceType": "audio",
      "closestSliderMode": "voice-mimic",
      "scalability": "HIGH",
      "mechanicFit": {
        "first-note": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "status": "active",
      "variants": [
        {
          "key": "iconic-hook",
          "name": "البارت المشهور",
          "brief": "اللازمة أو المقطع اللي يعرفه الكل من الشيلة، بنوع speech ومدة 3–8 ثوانٍ",
          "closestSliderMode": "voice-mimic"
        },
        {
          "key": "song-intro",
          "name": "مطلع الشيلة",
          "brief": "أول جملة مغنّاة في شيلة مشهورة، بنوع speech ومدة 3–8 ثوانٍ",
          "closestSliderMode": "voice-mimic"
        },
        {
          "key": "vocal-signature",
          "name": "جرّة صوت أو صرخة مميزة",
          "brief": "جرّة صوت أو مطلع قصير يميّز المنشد، بنوع sound-effect ومدة 3–7 ثوانٍ",
          "closestSliderMode": "voice-mimic"
        }
      ],
      "capacity": 70
    },
    {
      "familyKey": "artist-photo",
      "name": "مين هذا المنشد؟",
      "description": "صورة حقيقية لمنشد شيلات مشهور ومعروف وجهه عند الجمهور، واللاعب يقول اسمه. الصورة بدون أي كتابة تذكر اسمه. المنشدون في السكوب: غريب آل مخلص، عبدالله آل مخلص، فهد بن فصلا، بدر العزي، نادر الشراري، محمد بن غرمان، شبل الدواسر، مهنا العتيبي، عبدالكريم الحربي، ماجد الرسلاني، بندر بن عوير، فلاح المسردي.",
      "playerSolve": "الوجه يكفي؛ قل اسم المنشد المشهور.",
      "modality": "image",
      "evidenceType": "image",
      "scalability": "MEDIUM",
      "mechanicFit": {
        "first-note": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "EXCELLENT",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "match"
      ],
      "status": "active",
      "variants": [
        {
          "key": "munshid-portrait",
          "name": "صورة المنشد",
          "brief": "صورة واضحة لمنشد مشهور من السكوب بدون أي نص",
          "prompt": "مين هذا المنشد؟"
        },
        {
          "key": "on-stage",
          "name": "على المسرح",
          "brief": "صورة المنشد في حفلة أو مهرجان بدون لافتة فيها اسمه",
          "prompt": "مين هذا المنشد؟"
        }
      ],
      "capacity": 80
    },
    {
      "familyKey": "song-opening",
      "name": "من أول نغمة",
      "description": "شيلة من 2015 وطالع يعرفها المتابع من أول ثواني منها (أمثلة لفنانين حاليين: غريب آل مخلص، فهد بن فصلا، بدر العزي، نادر الشراري، شبل الدواسر، عبدالكريم الحربي). المحرك يجيب المقطع من أول المعاينة الرسمية للأغنية (أقصاه 15 ثانية)، والمزاد يحدد كم ثانية تنسمع. قبل المزاد يظهر تلميح واحد بس (الفنان أو سنة الإصدار أو الألبوم أو الحقبة) وما يكشف اسم الأغنية. الأغاني ثلاث شرائح: ترند (من 2024)، ضربات مشهورة، وأغاني شهرتها متوسطة؛ ولا أغنية قبل 2015. التسجيل الأصلي فقط؛ لا ريمكس ولا كوفر ولا لايف.",
      "playerSolve": "اسمع أقل عدد ثواني تقدر تعرف منها الأغنية، وزايد على قد ثقتك.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "HIGH",
      "mechanicFit": {
        "first-note": "EXCELLENT",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "match"
      ],
      "status": "active",
      "variants": [
        {
          "key": "trend",
          "name": "ترند",
          "brief": "TREND: أغنية من 2024 وطالع منتشرة الحين (تيك توك، الإذاعة، الأعراس هالموسم)"
        },
        {
          "key": "big-hit",
          "name": "ضربة مشهورة",
          "brief": "BIG HIT: أغنية من 2015 وطالع يعرفها تقريبًا كل متابع للسكوب"
        },
        {
          "key": "mid-fame",
          "name": "شهرة متوسطة",
          "brief": "MID FAME: أغنية من 2015 وطالع يعرفها المتابعون زين لكنها ما كانت أكبر أغنية في سنتها"
        }
      ],
      "capacity": 100
    },
    {
      "familyKey": "song-length",
      "name": "كم مدة الأغنية؟",
      "description": "أغنية مشهورة من أغاني السكوب، والفريق يخمّن مدتها على المسطرة. المحرك يختار التسجيل من قائمة أغاني السكوب في المتجر (نفس قائمة من أول نغمة: التسجيل الأصلي في الألبوم، لا لايف ولا ريمكس ولا نسخة ممدودة) والجواب مدة هذا التسجيل نفسه، والسؤال يكتبه المحرك ويذكر الوحدة: بالثواني للأغنية العادية (مسطرة 60–480 ثانية)، وبالدقائق لتسجيلات الطرب الطويلة فوق 7 دقائق (مسطرة 0–90 دقيقة). النموذج ما يكتب رقم ولا سؤال.",
      "playerSolve": "غنّها في راسك: كم كوبليه وكم مرة يرجع المذهب، وبعدها حوّل للوحدة اللي في السؤال.",
      "modality": "text",
      "evidenceType": "none",
      "closestSliderMode": "numeric-range",
      "scalability": "HIGH",
      "mechanicFit": {
        "first-note": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "status": "active",
      "variants": [
        {
          "key": "track-length",
          "name": "طول الأغنية",
          "brief": "مدة تسجيل أغنية واحدة يختاره المحرك من المتجر؛ المحرك يكتب السؤال والجواب",
          "closestSliderMode": "numeric-range"
        }
      ],
      "capacity": 100
    }
  ]
}
```
