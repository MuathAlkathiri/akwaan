# Scope Knowledge Profile: levantine-music

## Identity / Boundaries
Levantine music as players in the region know it: «أغاني شامية» — covering
Lebanon, Syria, Jordan, and Palestine. See SCOPE.md for the boundary. Egyptian,
Saudi, Gulf, Iraqi, and Maghreb artists belong to their own Scopes.

## Strong Content Territories
Strong: iconic Levantine voices and hits across generations — فيروز and جورج
وسوف, the Lebanese/Syrian pop golden wave (إليسا, نانسي عجرم, وائل كفوري,
أصالة, ناصيف زيتون), and current viral Levantine stars (الشامي, الأخرس,
سانت ليفانت).

## Weak / Boring Territories
Weak: chart positions, view counts, label and producer credits, exact
recording dates.

# Levantine Music Knowledge

## Safe Entity Sets

- Golden era / طرب: فيروز, وديع الصافي, صباح, ماجدة الرومي, جورج وسوف,
  صباح فخري, مارسيل خليفة.
- Modern pop classics: وائل كفوري, إليسا, نانسي عجرم, أصالة نصري, راغب علامة,
  عاصي الحلاني, مروان خوري, نوال الزغبي, ملحم زين, كارول سماحة, نجوى كرم,
  ناصيف زيتون, أدهم نابلسي.
- Current & indie (2024–2026): الشامي, الأخرس, سانت ليفانت, بيسان إسماعيل,
  سيلاوي, عزيز مرقة, فرقة جدل, أوتوستراد.
- Signature songs and albums widely recognizable and stably attributed.

## Stable Classifications

Artist-to-song, artist-to-album, artist-to-country (Lebanon / Syria / Jordan /
Palestine), artist-to-nickname, and artist-to-era associations are
deterministic and safe for flagship material.

## Ambiguity and Sources

- أصالة نصري is Syrian-born with a wide pan-Arab career; always state her
  Syrian origin clearly and avoid ambiguous nationality traps if dual
  citizenship is in play.
- فريد الأطرش and أسمهان built their careers in Egypt and belong to
  `egyptian-music`; do not duplicate them here.
- Streaming and chart statistics are banned unless date-bound.
- Arabic spellings must match established usage.


---

## Machine-Readable Family Catalog

الكتلة أدناه هي الصورة المهيكلة لعوائل سكوب **الأغاني الشامية (`music.levantine-music`)**. أعمدتها الأربعة هي لوح عالم الأغاني (§3.1): توقيع العالم «من أول نغمة» (`first-note`، يدوي — المحرك ما يولّده) مع النواة المشتركة — اقرأ خصمك ومين أقرب والقنبلة. القنبلة صورة حقيقية فقط والصوت ممنوع فيها (§25.4)، والسؤال في كل عائلة قنبلة هو `prompt` الـ variant حرفيًا. مقاطع «تقليد الصوت» يجيبها المحرك من معاينة الأغنية الرسمية في iTunes (`audioSource: song-preview`)، وحقوقها استرشادية وليست مُخلاة (D-012).

```akwaan-families
{
  "version": 1,
  "scope": "music.levantine-music",
  "audioSource": "song-preview",
  "families": [
    {
      "familyKey": "artist-nickname",
      "name": "لقب الفنان",
      "description": "لقب مشهور لـفنان شامي (لبناني، سوري، أردني، فلسطيني) من السكوب، واللاعب يختار صاحبه من 4 فنانين («جارة القمر» → فيروز، «سلطان الطرب» → جورج وسوف، «شمس الأغنية اللبنانية» → نجوى كرم، «ملكة الإحساس» → إليسا). اللقب لازم يكون لفنان واحد بس؛ لقب يتشاركه أكثر من فنان ما ينسأل إلا إذا الخيارات فيها واحد بس من أصحابه.",
      "playerSolve": "اربط اللقب بصاحبه، أو استبعد اللي ما ينطبق عليهم.",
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
          "key": "nickname-to-artist",
          "name": "من اللقب للفنان",
          "brief": "اللقب في السؤال والخيارات أربعة فنانين من السكوب"
        },
        {
          "key": "artist-to-nickname",
          "name": "من الفنان للقب",
          "brief": "اسم الفنان في السؤال والخيارات أربعة ألقاب، ثلاثة منها لفنانين آخرين من السكوب"
        }
      ],
      "capacity": 30
    },
    {
      "familyKey": "song-artist",
      "name": "صاحب الأغنية",
      "description": "أغنية مشهورة من الأغاني الشامية، واللاعب يختار مين غنّاها من 4 فنانين (مثل «صبراً» للشامي أو «بكتب اسمك يا حبيبي» لفيروز). الأغنية لازم تكون منسوبة لفنان واحد بلا خلاف؛ الأغاني المعادة أو اللي غنّاها أكثر من فنان ما تنسأل. الفنانون في السكوب: فيروز، جورج وسوف، وائل كفوري، إليسا، نانسي عجرم، أصالة، ناصيف زيتون، الشامي، الأخرس، سيلاوي، سانت ليفانت.",
      "playerSolve": "تذكّر صوت الأغنية ومين يغنيها، أو استبعد الفنانين اللي ما يشبه أسلوبهم.",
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
          "name": "مين غنّاها؟",
          "brief": "اسم الأغنية في السؤال والخيارات أربعة فنانين"
        },
        {
          "key": "artist-to-song",
          "name": "أي أغنية له؟",
          "brief": "اسم الفنان في السؤال والخيارات أربع أغاني، ثلاث منها لفنانين آخرين من نفس السكوب"
        },
        {
          "key": "duet-partner",
          "name": "مع مين غنّاها؟",
          "brief": "دويتو مشهور: الأغنية وأحد الفنانين في السؤال، والخيارات أربعة فنانين"
        }
      ],
      "capacity": 150
    },
    {
      "familyKey": "title-completion",
      "name": "كمّل اسم الأغنية",
      "description": "بداية عنوان أغنية شامية مشهورة، واللاعب يختار الكلمة أو الكلمتين اللي تكمّله من 4 خيارات. عنوان الأغنية فقط وليس كلماتها، والجزء الظاهر أقصاه 4 كلمات (لا مقاطع من كلمات الأغاني). الخيارات الغلط كلمات معقولة تنفع لعنوان أغنية.",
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
      "capacity": 120
    },
    {
      "familyKey": "artist-origin",
      "name": "جنسية الفنان",
      "description": "فنان شامي مشهور واللاعب يختار دولته من دول الشام الأربع (لبنان، سوريا، الأردن، فلسطين). يُسأل فقط عن فنانين جنسيتهم الأصلية واضحة ومعروفة بلا لبس.",
      "playerSolve": "تذكّر لهجة الفنان في أغانيه أو مدينته.",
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
          "key": "artist-to-country",
          "name": "من أي دولة؟",
          "brief": "اسم الفنان في السؤال والخيارات أربع دول شامية"
        },
        {
          "key": "country-to-artist",
          "name": "أي فنان من هالدولة؟",
          "brief": "الدولة في السؤال والخيارات أربعة فنانين، واحد منهم فقط من هذه الدولة"
        }
      ],
      "capacity": 60
    },
    {
      "familyKey": "which-came-first",
      "name": "أيّهم نزل أول؟",
      "description": "أربع أغاني أو ألبومات شامية مشهورة من حقب مختلفة، واللاعب يختار الأقدم (أو الأحدث) إصداراً. لازم يكون فيه فارق زمني واضح وموثّق بين الخيارات بدون تعادل في نفس السنة.",
      "playerSolve": "رتّب الأغاني في راسك حسب حقبتها وجيلها.",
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
          "key": "oldest-song",
          "name": "أقدم أغنية",
          "brief": "أربع أغاني شامية مشهورة، والمطلوب الأقدم نزولاً"
        },
        {
          "key": "newest-song",
          "name": "أحدث أغنية",
          "brief": "أربع أغاني شامية مشهورة، والمطلوب الأحدث نزولاً"
        }
      ],
      "capacity": 80
    },
    {
      "familyKey": "release-year",
      "name": "سنة نزول الأغنية",
      "description": "سنة نزول أغنية أو ألبوم مشهور من الأغاني الشامية، على مسطرة سنوات. السنة لازم تكون ثابتة ومتفق عليها (أول إصدار، مو إعادة توزيع).",
      "playerSolve": "ثبّت الحقبة من صوت الأغنية وأسلوبها، وبعدها ضيّق.",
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
          "name": "سنة الأغنية",
          "brief": "سنة نزول أغنية مشهورة"
        },
        {
          "key": "album-year",
          "name": "سنة الألبوم",
          "brief": "سنة نزول ألبوم مشهور"
        },
        {
          "key": "debut-year",
          "name": "بداية الفنان",
          "brief": "سنة أول أغنية أو أول ألبوم لفنان مشهور"
        }
      ],
      "capacity": 150
    },
    {
      "familyKey": "artist-age-career",
      "name": "عمر الفنان ومسيرته",
      "description": "رقم من حياة فنان شامي مشهور يتخمّن على المسطرة (عمر فيروز لما نزلت أغنية مشهورة، أو طول مسيرة وديع الصافي بالسنين). الرقم ثابت وموثّق، ومو عدد مشاهدات أو مبيعات أو متابعين.",
      "playerSolve": "تذكّر حقبة الفنان وقدّر العمر أو المدة.",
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
          "key": "age-at-hit",
          "name": "عمره وقت أشهر أغنية",
          "brief": "عمر الفنان لما نزلت أغنية مشهورة له"
        },
        {
          "key": "age-at-death",
          "name": "عمره لما توفى",
          "brief": "لفنان متوفى فقط، وبأسلوب محترم"
        },
        {
          "key": "career-length",
          "name": "طول المسيرة",
          "brief": "كم سنة بين أول وآخر إصدار، أو بين بداية الفنان وسنة محددة تُذكر في السؤال"
        }
      ],
      "capacity": 60
    },
    {
      "familyKey": "years-apart",
      "name": "كم سنة بينهم؟",
      "description": "الفرق بالسنين بين نزول أغنيتين أو ألبومين شاميين مشهورين، على المسطرة. الرقم ثابت للأبد ولا يتغير مع الوقت.",
      "playerSolve": "قدّر سنة كل أغنية واطرحهم من بعض.",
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
          "name": "بين أغنيتين",
          "brief": "كم سنة بين نزول أغنيتين شاميتين مشهورتين"
        }
      ],
      "capacity": 60
    },
    {
      "familyKey": "voice-mimic",
      "name": "تقليد الصوت",
      "description": "مقطع شهير من أغنية شامية معروفة (مطلع «صبراً» أو «الهوى سلطان» أو كورس فيروز أو ناصيف زيتون)، مدته 3–8 ثوانٍ، ويقلّد اللاعبون نفس البارت بالتسجيل ويحكم الذكاء الاصطناعي الأقرب للحن والنبرة والكلمات (0–100%). البارت لازم يكون أيقوني ومعروف عند الكل (غالبًا الكورس، لأن معاينة الأغنية 30 ثانية من وسطها)، ومو مقطع طويل من الكلمات. المحرك يجيب المقطع بنفسه: يدوّر الأغنية في iTunes، ويسمع المعاينة ويحدد مكان البارت، ويقصّه.",
      "playerSolve": "اسمع البارت المشهور وغنّه بنفس اللحن والنبرة.",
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
          "brief": "اللازمة أو المقطع اللي يعرفه الكل من الأغنية، بنوع speech ومدة 3–8 ثوانٍ",
          "closestSliderMode": "voice-mimic"
        },
        {
          "key": "song-intro",
          "name": "مطلع الأغنية",
          "brief": "أول جملة مغنّاة في أغنية مشهورة، بنوع speech ومدة 3–8 ثوانٍ",
          "closestSliderMode": "voice-mimic"
        },
        {
          "key": "vocal-signature",
          "name": "آهة أو موّال مميز",
          "brief": "آهة طرب أو موّال قصير يميّز الفنان، بنوع sound-effect ومدة 3–7 ثوانٍ",
          "closestSliderMode": "voice-mimic"
        }
      ],
      "capacity": 60
    },
    {
      "familyKey": "artist-photo",
      "name": "مين هذا الفنان؟",
      "description": "صورة حقيقية لـفنان شامي مشهور، واللاعب يقول اسمه. الصورة بدون أي كتابة تذكر اسمه (لا غلاف ألبوم ولا لافتة حفلة فيها الاسم). الفنانون في السكوب: فيروز، جورج وسوف، وائل كفوري، إليسا، نانسي عجرم، أصالة، راغب علامة، ناصيف زيتون، الشامي، الأخرس، سانت ليفانت.",
      "playerSolve": "الوجه يكفي؛ قل الاسم المشهور.",
      "modality": "image",
      "evidenceType": "image",
      "scalability": "HIGH",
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
          "key": "male-artist",
          "name": "فنان",
          "brief": "صورة فنان من السكوب",
          "prompt": "مين هذا الفنان؟"
        },
        {
          "key": "female-artist",
          "name": "فنانة",
          "brief": "صورة فنانة من السكوب",
          "prompt": "مين هذي الفنانة؟"
        },
        {
          "key": "young-artist",
          "name": "الفنان في بدايته",
          "brief": "صورة قديمة لفنان مشهور في أول مسيرته",
          "prompt": "مين هذا الفنان؟"
        },
        {
          "key": "on-stage",
          "name": "على المسرح",
          "brief": "صورة الفنان وهو يغني في حفلة، بدون لافتة فيها اسمه",
          "prompt": "مين هذا الفنان؟"
        }
      ],
      "capacity": 120
    },
    {
      "familyKey": "artist-country-photo",
      "name": "من أي دولة هذا الفنان؟",
      "description": "صورة حقيقية لـفنان شامي مشهور بدون أي نص، واللاعب يقول دولته الأصلية (لبنان، سوريا، الأردن، فلسطين). يُستخدم فقط لفنانين معروفة جنسيتهم بلا خلاف.",
      "playerSolve": "اعرف الفنان من وجهه وتذكّر دولته فوراً.",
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
          "key": "male-artist-country",
          "name": "دولة الفنان",
          "brief": "صورة فنان شامي مشهور بدون نص، والمطلوب دولته",
          "prompt": "من أي دولة هذا الفنان؟"
        },
        {
          "key": "female-artist-country",
          "name": "دولة الفنانة",
          "brief": "صورة فنانة شامية مشهورة بدون نص، والمطلوب دولتها",
          "prompt": "من أي دولة هذي الفنانة؟"
        }
      ],
      "capacity": 60
    },
    {
      "familyKey": "song-opening",
      "name": "من أول نغمة",
      "description": "أغنية شامية من 2015 وطالع يعرفها المتابع من أول ثواني منها (أمثلة لفنانين حاليين: الشامي، ناصيف زيتون، وائل كفوري، إليسا، نانسي عجرم، أدهم نابلسي، سانت ليفانت، بيسان إسماعيل). المحرك يجيب المقطع من أول المعاينة الرسمية للأغنية (أقصاه 15 ثانية)، والمزاد يحدد كم ثانية تنسمع. قبل المزاد يظهر تلميح واحد بس (الفنان أو سنة الإصدار أو الألبوم أو الحقبة) وما يكشف اسم الأغنية. الأغاني ثلاث شرائح: ترند (من 2024)، ضربات مشهورة، وأغاني شهرتها متوسطة؛ ولا أغنية قبل 2015. التسجيل الأصلي فقط؛ لا ريمكس ولا كوفر ولا لايف.",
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
      "capacity": 120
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
