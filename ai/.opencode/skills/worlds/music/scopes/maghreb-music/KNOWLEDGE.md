# Scope Knowledge Profile: maghreb-music

## Identity / Boundaries
Maghreb music as players across the Arab world know it: «أغاني مغاربية» —
covering Morocco, Algeria, and Tunisia. See SCOPE.md for the boundary.

## Strong Content Territories
Strong: Raï icons (الشاب خالد, الشاب مامي, الشاب حسني), Arab-wide Maghreb
pop hits (سعد لمجرد, صابر الرباعي, لطيفة, زهير بهاوي, حاتم عمور, بلطي), and
modern Moroccan/Algerian hits (إل غراندي طوطو, منال بنشليخة, سولكينغ).

## Weak / Boring Territories
Weak: chart positions, view counts, label and producer credits, hyper-local
tracks unknown outside one city.

# Maghreb Music Knowledge

## Safe Entity Sets

- Morocco: سعد لمجرد, زهير بهاوي, حاتم عمور, أسماء لمنور, منال بنشليخة,
  إل غراندي طوطو, ديزي دروس, عبدالحفيظ الدوزي, جنات.
- Algeria: الشاب خالد, الشاب مامي, الشاب حسني, سولكينغ (Soolking), وردة
  الجزائرية (Algerian origin; avoid Egyptian-era career confusion), الشاب بلال.
- Tunisia: صابر الرباعي, لطيفة, بلطي (Balti), أنور براهم, يسرا محنوش.
- Signature songs and albums widely recognizable and stably attributed.

## Stable Classifications

Artist-to-song, artist-to-country (Morocco / Algeria / Tunisia),
artist-to-nickname, and artist-to-era associations are deterministic and safe
for flagship material.

## Ambiguity and Sources

- Many Maghreb artists also sing in Egyptian or Gulf dialect (صابر الرباعي,
  لطيفة, أسماء لمنور) — attribute them to `maghreb-music` by artist identity
  and do not ask ambiguous dialect traps.
- Streaming and chart statistics are banned unless date-bound.
- Arabic spellings must match established usage (with French/Latin aliases
  where players know them, e.g., Cheb Khaled, Soolking, Balti, ElGrandeToto).


---

## Machine-Readable Family Catalog

الكتلة أدناه هي الصورة المهيكلة لعوائل سكوب **الأغاني المغاربية (`music.maghreb-music`)**. أعمدتها الأربعة هي لوح عالم الأغاني (§3.1): توقيع العالم «من أول نغمة» (`first-note`، يدوي — المحرك ما يولّده) مع النواة المشتركة — اقرأ خصمك ومين أقرب والقنبلة. القنبلة صورة حقيقية فقط والصوت ممنوع فيها (§25.4)، والسؤال في كل عائلة قنبلة هو `prompt` الـ variant حرفيًا. مقاطع «تقليد الصوت» يجيبها المحرك من معاينة الأغنية الرسمية في iTunes (`audioSource: song-preview`)، وحقوقها استرشادية وليست مُخلاة (D-012).

```akwaan-families
{
  "version": 1,
  "scope": "music.maghreb-music",
  "audioSource": "song-preview",
  "families": [
    {
      "familyKey": "artist-nickname",
      "name": "لقب الفنان",
      "description": "لقب مشهور لـفنان مغاربي (مغربي، جزائري، تونسي) من السكوب، واللاعب يختار صاحبه من 4 فنانين («ملك الراي» → الشاب خالد، «أمير الطرب العربي» → صابر الرباعي، «المعلم» → سعد لمجرد، «ملك الراي العاطفي» → الشاب حسني). اللقب لازم يكون لفنان واحد بس؛ لقب يتشاركه أكثر من فنان ما ينسأل إلا إذا الخيارات فيها واحد بس من أصحابه.",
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
      "capacity": 20
    },
    {
      "familyKey": "song-artist",
      "name": "صاحب الأغنية",
      "description": "أغنية مشهورة من الأغاني المغاربية، واللاعب يختار مين غنّاها من 4 فنانين (مثل «لمعلم» لسعد لمجرد أو «ديدي» للشاب خالد أو «يا ليلي» لبلطي). الأغنية لازم تكون منسوبة لفنان واحد بلا خلاف؛ الأغاني المعادة أو اللي غنّاها أكثر من فنان ما تنسأل. الفنانون في السكوب: سعد لمجرد، الشاب خالد، الشاب مامي، صابر الرباعي، لطيفة، بلطي، زهير بهاوي، حاتم عمور، أسماء لمنور، منال بنشليخة، سولكينغ، إل غراندي طوطو.",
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
      "capacity": 140
    },
    {
      "familyKey": "title-completion",
      "name": "كمّل اسم الأغنية",
      "description": "بداية عنوان أغنية مغاربية مشهورة، واللاعب يختار الكلمة أو الكلمتين اللي تكمّله من 4 خيارات. عنوان الأغنية فقط وليس كلماتها، والجزء الظاهر أقصاه 4 كلمات (لا مقاطع من كلمات الأغاني). الخيارات الغلط كلمات معقولة تنفع لعنوان أغنية.",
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
      "capacity": 100
    },
    {
      "familyKey": "artist-origin",
      "name": "جنسية الفنان",
      "description": "فنان مغاربي مشهور واللاعب يختار دولته (المغرب، الجزائر، تونس، مع خيار رابع من المغرب العربي مثل ليبيا). يُسأل فقط عن فنانين جنسيتهم الأصلية واضحة ومعروفة بلا لبس.",
      "playerSolve": "تذكّر لهجة الفنان أو أسلوبه (راي جزائري، بوب مغربي، تونسي).",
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
          "brief": "اسم الفنان في السؤال والخيارات أربع دول مغاربية"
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
      "description": "أربع أغاني أو ألبومات مغاربية مشهورة من حقب مختلفة، واللاعب يختار الأقدم (أو الأحدث) إصداراً. لازم يكون فيه فارق زمني واضح وموثّق بين الخيارات بدون تعادل في نفس السنة.",
      "playerSolve": "رتّب الأغاني في راسك حسب حقبتها وجيلها.",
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
          "name": "أقدم أغنية",
          "brief": "أربع أغاني مغاربية مشهورة، والمطلوب الأقدم نزولاً"
        },
        {
          "key": "newest-song",
          "name": "أحدث أغنية",
          "brief": "أربع أغاني مغاربية مشهورة، والمطلوب الأحدث نزولاً"
        }
      ],
      "capacity": 80
    },
    {
      "familyKey": "release-year",
      "name": "سنة نزول الأغنية",
      "description": "سنة نزول أغنية أو ألبوم مشهور من الأغاني المغاربية، على مسطرة سنوات. السنة لازم تكون ثابتة ومتفق عليها (أول إصدار، مو إعادة توزيع).",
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
      "capacity": 130
    },
    {
      "familyKey": "artist-age-career",
      "name": "عمر الفنان ومسيرته",
      "description": "رقم من حياة فنان مغاربي مشهور يتخمّن على المسطرة (عمر الشاب خالد لما نزل «ديدي»، أو عمر الشاب حسني لما توفى، أو طول مسيرة فنان بالسنين). الرقم ثابت وموثّق، ومو عدد مشاهدات أو مبيعات أو متابعين.",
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
      "capacity": 50
    },
    {
      "familyKey": "years-apart",
      "name": "كم سنة بينهم؟",
      "description": "الفرق بالسنين بين نزول أغنيتين أو ألبومين مغاربيين مشهورين، على المسطرة. الرقم ثابت للأبد ولا يتغير مع الوقت.",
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
          "brief": "كم سنة بين نزول أغنيتين مغاربيتين مشهورتين"
        }
      ],
      "capacity": 50
    },
    {
      "familyKey": "voice-mimic",
      "name": "تقليد الصوت",
      "description": "مقطع شهير من أغنية مغاربية معروفة (مطلع «لمعلم» أو «ديدي» أو «C'est la vie» أو «يا ليلي»)، مدته 3–8 ثوانٍ، ويقلّد اللاعبون نفس البارت بالتسجيل ويحكم الذكاء الاصطناعي الأقرب للحن والنبرة والكلمات (0–100%). البارت لازم يكون أيقوني ومعروف عند الكل (غالبًا الكورس، لأن معاينة الأغنية 30 ثانية من وسطها)، ومو مقطع طويل من الكلمات. المحرك يجيب المقطع بنفسه: يدوّر الأغنية في iTunes، ويسمع المعاينة ويحدد مكان البارت، ويقصّه.",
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
          "name": "آهة أو لازمة راي مميزة",
          "brief": "آهة أو لازمة راي قصيرة تميّز الفنان، بنوع sound-effect ومدة 3–7 ثوانٍ",
          "closestSliderMode": "voice-mimic"
        }
      ],
      "capacity": 60
    },
    {
      "familyKey": "artist-photo",
      "name": "مين هذا الفنان؟",
      "description": "صورة حقيقية لـفنان مغاربي مشهور، واللاعب يقول اسمه. الصورة بدون أي كتابة تذكر اسمه (لا غلاف ألبوم ولا لافتة حفلة فيها الاسم). الفنانون في السكوب: سعد لمجرد، الشاب خالد، الشاب مامي، صابر الرباعي، لطيفة، بلطي، زهير بهاوي، حاتم عمور، أسماء لمنور، منال بنشليخة، سولكينغ، إل غراندي طوطو.",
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
          "brief": "صورة فنان مغاربي من السكوب",
          "prompt": "مين هذا الفنان؟"
        },
        {
          "key": "female-artist",
          "name": "فنانة",
          "brief": "صورة فنانة مغاربية من السكوب",
          "prompt": "مين هذي الفنانة؟"
        },
        {
          "key": "young-artist",
          "name": "الفنان في بدايته",
          "brief": "صورة قديمة لفنان مغاربي مشهور في أول مسيرته",
          "prompt": "مين هذا الفنان؟"
        },
        {
          "key": "on-stage",
          "name": "على المسرح",
          "brief": "صورة الفنان وهو يغني في حفلة، بدون لافتة فيها اسمه",
          "prompt": "مين هذا الفنان؟"
        }
      ],
      "capacity": 100
    },
    {
      "familyKey": "artist-country-photo",
      "name": "من أي دولة هذا الفنان؟",
      "description": "صورة حقيقية لـفنان مغاربي مشهور بدون أي نص، واللاعب يقول دولته الأصلية (المغرب، الجزائر، تونس). يُستخدم فقط لفنانين معروفة جنسيتهم بلا خلاف.",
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
          "brief": "صورة فنان مغاربي مشهور بدون نص، والمطلوب دولته",
          "prompt": "من أي دولة هذا الفنان؟"
        },
        {
          "key": "female-artist-country",
          "name": "دولة الفنانة",
          "brief": "صورة فنانة مغاربية مشهورة بدون نص، والمطلوب دولتها",
          "prompt": "من أي دولة هذي الفنانة؟"
        }
      ],
      "capacity": 60
    },
    {
      "familyKey": "song-opening",
      "name": "من أول نغمة",
      "description": "أغنية مغاربية من 2015 وطالع يعرفها المتابع من أول ثواني منها (أمثلة لفنانين حاليين: سعد لمجرد، حاتم عمور، منال بنشليخة، إل غراندي طوطو، بلطي، زهير بهاوي، أسماء لمنور). المحرك يجيب المقطع من أول المعاينة الرسمية للأغنية (أقصاه 15 ثانية)، والمزاد يحدد كم ثانية تنسمع. قبل المزاد يظهر تلميح واحد بس (الفنان أو سنة الإصدار أو الألبوم أو الحقبة) وما يكشف اسم الأغنية. الأغاني ثلاث شرائح: ترند (من 2024)، ضربات مشهورة، وأغاني شهرتها متوسطة؛ ولا أغنية قبل 2015. التسجيل الأصلي فقط؛ لا ريمكس ولا كوفر ولا لايف.",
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
      "status": "paused",
      "variants": [
        {
          "key": "track-length",
          "name": "طول الأغنية",
          "brief": "مدة تسجيل أغنية واحدة يختاره المحرك من المتجر؛ المحرك يكتب السؤال والجواب",
          "closestSliderMode": "numeric-range"
        }
      ],
      "capacity": 100,
      "pausedReason": "pool too thin to be fair: Data verified two artists only (DYSTINCT, Warda), below FIRST_NOTE_MIN_RECENT_ARTISTS; every length would be one singer's"
    }
  ]
}
```
