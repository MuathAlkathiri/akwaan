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
          "brief": "سنة نزول أغنية مشهورة",
          "closestSliderMode": "numeric-references"
        },
        {
          "key": "album-year",
          "name": "سنة الألبوم",
          "brief": "سنة نزول ألبوم مشهور",
          "closestSliderMode": "numeric-references"
        },
        {
          "key": "debut-year",
          "name": "بداية الفنان",
          "brief": "سنة أول أغنية أو أول ألبوم لفنان مشهور",
          "closestSliderMode": "numeric-references"
        }
      ],
      "capacity": 130,
      "closestSliderMode": "numeric-references"
    },
    {
      "familyKey": "era-timeline",
      "name": "وين تقع على الخط؟",
      "description": "موضع أغنية مشهورة من الأغاني المغاربية على خط زمني بين أغنيتين أيقونيتين من نفس السكوب، بدون أي أرقام أو سنوات في السؤال: «وين تقع أغنية [X] بين [أغنية قديمة أيقونية] و[أغنية حديثة أيقونية]؟». المرساتان يعرفهما الكل ومتباعدتان بسنين كثيرة، وأغنية المطلوبة سنة نزولها ثابتة ومتفق عليها (أول إصدار، مو إعادة توزيع) وتقع بينهما بوضوح وبعيد عن منتصف الخط. ممنوع ذكر أي سنة أو رقم، وممنوع صياغة «قبل/بعد مباشرة»، وممنوع مرساتين بينهما أقل من 8 أغاني معروفة (D-134).",
      "playerSolve": "ثبّت المرساتين على طرفي الخط، وتذكّر حقبة المطلوبة، وبعدها حط العلامة بينهما.",
      "modality": "text",
      "evidenceType": "none",
      "closestSliderMode": "between-anchors",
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
          "key": "between-songs",
          "name": "بين أغنيتين",
          "brief": "موضع أغنية مشهورة بين أغنية قديمة أيقونية وأغنية حديثة أيقونية من السكوب",
          "closestSliderMode": "between-anchors"
        },
        {
          "key": "artist-career",
          "name": "في مسيرة الفنان",
          "brief": "موضع أغنية في مسيرة فنان معروف، بين أول أغنية اشتهر فيها وآخر أغنية مشهورة له",
          "closestSliderMode": "between-anchors"
        }
      ],
      "capacity": 100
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
      "status": "paused",
      "pausedReason": "أوقفها المالك 2026-12-14: رقم جاف قليل المتعة. «مين أقرب» في الأغاني صار «وين تقع على الخط؟» وسنة النزول بين مرجعين مسمّيين.",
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
      "status": "paused",
      "pausedReason": "أوقفها المالك 2026-12-14: رقم جاف قليل المتعة. «مين أقرب» في الأغاني صار «وين تقع على الخط؟» وسنة النزول بين مرجعين مسمّيين.",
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
    },
    {
      "familyKey": "lyric-missing-word",
      "name": "الكلمة الناقصة",
      "description": "بطاقة نصية يرسمها المحرك (D-140): سطر مشهور من أغنية مغاربية وكلمة وحدة منه مخفية، واللاعب يكتبها. السؤال `prompt` هو «وش الكلمة الناقصة؟» ويطلع عنوان مثل كل أسئلة القنبلة، والسطر في `cardText` والكلمة المخفية مكتوبة ____ مرة وحدة، والبطاقة ما فيها غير السطر. الحد (D-141): سطر واحد من الأغنية حتى 6 كلمات مع الفراغ، ما يدخل في السطر اللي بعده. الكلمة المخفية كلمة وحدة ما لها بديل يركب على المعنى والقافية والوزن، وما تكون أبدًا من اسم الأغنية. النص من البنك بس، حرفيًا: ممنوع سطر من الذاكرة. والإجابات المقبولة الكلمة كما تنغنّى وكتاباتها (ة/ه، ى/ي، الهمزات)، بلا مرادفات.",
      "playerSolve": "اسمع السطر في راسك، والكلمة الناقصة تطلع لحالها.",
      "modality": "text",
      "evidenceType": "none",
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
          "key": "missing-word",
          "name": "الكلمة الناقصة",
          "brief": "سطر واحد من البنك، والكلمة المخفية ____",
          "prompt": "وش الكلمة الناقصة؟"
        }
      ],
      "bank": [
        {
          "key": "cest-la-vie-danser",
          "variant": "missing-word",
          "brief": "«C'est la vie» (الشاب خالد). نص البطاقة (cardText) حرفيًا: «On va s'aimer, on va ____». والجواب «danser». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "C'est la vie",
            "سي لا في",
            "الشاب خالد",
            "Khaled"
          ],
          "readings": [
            {
              "source": "paroles.net",
              "url": "https://www.paroles.net/khaled/paroles-c-est-la-vie",
              "quote": "On va s'aimer on va danser"
            },
            {
              "source": "scribd.com",
              "url": "https://fr.scribd.com/document/860405614/C-est-la-vie-by-KHALED-lyrics",
              "quote": "On va s'aimer on va danser"
            }
          ],
          "accepted": [
            "danser",
            "دانسي"
          ],
          "difficulty": "easy"
        },
        {
          "key": "ya-lili-yemma",
          "variant": "missing-word",
          "brief": "«يا ليلي» (بلطي وحمودة). نص البطاقة (cardText) حرفيًا: «واش باش نشكيلك ____». والجواب «يما». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "يا ليلي",
            "يا ليلي ويا ليلة",
            "بلطي",
            "Balti"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%8A%D8%A7_%D9%84%D9%8A%D9%84%D9%8A_%D9%88%D9%8A%D8%A7_%D9%84%D9%8A%D9%84%D8%A9_(%D8%A3%D8%BA%D9%86%D9%8A%D8%A9)",
              "quote": "واش باش نشكيلك يمّا"
            },
            {
              "source": "smule.com",
              "url": "https://www.smule.com/song/%D8%A8%D9%84%D8%B7%D9%8A-%D8%AD%D9%85%D9%88%D8%AF%D8%A9-balti-hamouda-%D9%8A%D8%A7-%D9%84%D9%8A%D9%84%D9%8A-%D9%8A%D8%A7-%D9%84%D9%8A%D9%84%D8%A7-ya-lili-ya-lila-karaoke-lyrics/6935643_6935643/arrangement",
              "quote": "واش باش نشكيلك يمّا"
            }
          ],
          "accepted": [
            "يما",
            "ياما"
          ],
          "difficulty": "easy"
        },
        {
          "key": "enty-bared",
          "variant": "missing-word",
          "brief": "«إنتي» (سعد لمجرد). نص البطاقة (cardText) حرفيًا: «إنتي باغية واحد يكون دمه ____». والجواب «بارد». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "إنتي",
            "إنتي باغية واحد",
            "سعد لمجرد",
            "Saad Lamjarred"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A5%D9%86%D8%AA%D9%8A_(%D8%A3%D8%BA%D9%86%D9%8A%D8%A9)",
              "quote": "إنتي باغية واحد.. يكون دمُه بارد"
            },
            {
              "source": "kalimat.anghami.com",
              "url": "https://kalimat.anghami.com/lyrics/88645166",
              "quote": "إنتي باغية واحد يكون دمه بارد"
            }
          ],
          "accepted": [
            "بارد"
          ],
          "difficulty": "easy"
        },
        {
          "key": "ya-rayah-musafer",
          "variant": "missing-word",
          "brief": "«يا رايح» (رشيد طه). نص البطاقة (cardText) حرفيًا: «يا رايح وين ____». والجواب «مسافر». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "يا رايح",
            "رشيد طه",
            "دحمان الحراشي",
            "Rachid Taha"
          ],
          "readings": [
            {
              "source": "arz.wikipedia.org",
              "url": "https://arz.wikipedia.org/wiki/%D9%8A%D8%A7%D8%B1%D8%A7%D9%8A%D8%AD_(%D8%A7%D8%BA%D9%86%D9%8A%D9%87)",
              "quote": "يا رايح وين مسافر تروح تعيا وتولي"
            },
            {
              "source": "lyricmusicarabic.blogspot.com",
              "url": "https://lyricmusicarabic.blogspot.com/2010/07/lyric-ya-rayah-rachid-taha.html",
              "quote": "يا رايح وين مسافر تروح تعيا وتولي"
            }
          ],
          "accepted": [
            "مسافر"
          ],
          "difficulty": "easy"
        },
        {
          "key": "andou-ezine-hamam",
          "variant": "missing-word",
          "brief": "«عندو الزين» (أسماء لمنور). نص البطاقة (cardText) حرفيًا: «عندو ____ دايرو في دارو». والجواب «لحمام». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "عندو الزين",
            "أسماء لمنور",
            "Asma Lmnawar"
          ],
          "readings": [
            {
              "source": "kalimataghani.com",
              "url": "https://www.kalimataghani.com/%D8%A7%D9%84%D9%85%D8%B7%D8%B1%D8%A8%D9%8A%D9%86/%D8%A3/%D8%A3%D8%B3%D9%85%D8%A7-%D9%84%D9%85%D9%86%D9%88%D8%B1/%D8%B9%D9%86%D8%AF%D9%88-%D8%A7%D9%84%D8%B2%D9%8A%D9%86",
              "quote": "عندو الزين، عندو لحمام دايرو في دارو"
            },
            {
              "source": "kalimat.anghami.com",
              "url": "https://kalimat.anghami.com/lyrics/22540259",
              "quote": "عندو الزين عندو لحمام دايرو في دارو"
            }
          ],
          "accepted": [
            "لحمام",
            "الحمام"
          ],
          "difficulty": "medium"
        }
      ],
      "capacity": 5
    },
    {
      "familyKey": "lyric-to-song",
      "name": "اسم الأغنية أو الفنان",
      "description": "بطاقة نصية يرسمها المحرك (D-140): 4 كلمات أو أقل مشهورة من أغنية مغاربية، واللاعب يكتب الاسم. السؤال `prompt` هو «وش اسم الأغنية؟» ويطلع عنوان، والكلمات في `cardText` بلا علامات تنصيص ولا سؤال، والبطاقة ما فيها غيرها. الحد (D-141): 4 كلمات معروضة، وما فيها الاسم ولا أي إجابة مقبولة. النص من البنك بس، حرفيًا: ممنوع كلمات من الذاكرة. والإجابات المقبولة الاسم كما يكتبه الجمهور وكتاباته المنتشرة والاسم اللاتيني لو معروف (D-102، D-124).",
      "playerSolve": "الكلمات تجيب اللحن، واللحن يجيب الاسم.",
      "modality": "text",
      "evidenceType": "none",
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
          "key": "name-the-song",
          "name": "وش اسم الأغنية",
          "brief": "كلمات من البنك، والجواب الاسم",
          "prompt": "وش اسم الأغنية؟"
        }
      ],
      "bank": [
        {
          "key": "lm3allem-naskut",
          "variant": "name-the-song",
          "brief": "«لمعلم» (سعد لمجرد). نص البطاقة (cardText) حرفيًا: «نسكت وإنت موجود». والجواب «لمعلم». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "لمعلم",
            "سعد لمجرد",
            "Saad Lamjarred"
          ],
          "readings": [
            {
              "source": "osa.sa",
              "url": "https://osa.sa/lyrics/%D9%83%D9%84%D9%85%D8%A7%D8%AA-%D9%84%D9%85%D8%B9%D9%84%D9%85-%D8%B3%D8%B9%D8%AF-%D9%84%D9%85%D8%AC%D8%B1%D8%AF/",
              "quote": "نسكت وإنت موجود ما نرضى نتكلم"
            },
            {
              "source": "ghanny.net",
              "url": "https://ghanny.net/ar/karaoke/sing/180/lyric/lmaallem-saad-lamjarred",
              "quote": "نسكت وانت موجود ما نرضى نتكلم"
            }
          ],
          "accepted": [
            "لمعلم",
            "المعلم",
            "Lm3allem",
            "Lmaallem"
          ],
          "difficulty": "easy"
        },
        {
          "key": "sidi-mansour-baba",
          "variant": "name-the-song",
          "brief": "«سيدي منصور» (صابر الرباعي). نص البطاقة (cardText) حرفيًا: «الله الله يا بابا». والجواب «سيدي منصور». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "سيدي منصور",
            "صابر الرباعي",
            "Saber Rebai"
          ],
          "readings": [
            {
              "source": "aghanilyrics.com",
              "url": "https://aghanilyrics.com/songlyrics.php?lyrics=4777&ar=%D9%83%D9%84%D9%85%D8%A7%D8%AA-%D8%A7%D8%BA%D9%86%D9%8A%D8%A9-%D8%B3%D9%8A%D8%AF%D9%8A-%D9%85%D9%86%D8%B5%D9%88%D8%B1-%D8%B5%D8%A7%D8%A8%D8%B1-%D8%A7%D9%84%D8%B1%D8%A8%D8%A7%D8%B9%D9%8A",
              "quote": "الله الله يا بابا و السلام عليك يا بابا"
            },
            {
              "source": "kalimat.anghami.com",
              "url": "https://kalimat.anghami.com/lyrics/1991638",
              "quote": "الله، الله يا بابا والسلام عليك يا بابا"
            }
          ],
          "accepted": [
            "سيدي منصور",
            "Sidi Mansour"
          ],
          "difficulty": "easy"
        },
        {
          "key": "aicha-tresors",
          "variant": "name-the-song",
          "brief": "«Aïcha / عائشة» (الشاب خالد). نص البطاقة (cardText) حرفيًا: «Garde tes trésors». والجواب «عائشة». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "عائشة",
            "Aïcha",
            "الشاب خالد",
            "Khaled"
          ],
          "readings": [
            {
              "source": "paroles.net",
              "url": "https://www.paroles.net/khaled/paroles-aicha",
              "quote": "Elle a dit : 'Garde tes trésors,"
            },
            {
              "source": "arabicmusictranslation.com",
              "url": "https://www.arabicmusictranslation.com/2013/12/cheb-khaled-aisha-aicha.html",
              "quote": "Elle a dit : Garde tes trésors"
            }
          ],
          "accepted": [
            "عائشة",
            "عيشة",
            "Aïcha",
            "Aisha"
          ],
          "difficulty": "medium"
        },
        {
          "key": "baheb-fi-gharamak-ramadi",
          "variant": "name-the-song",
          "brief": "«بحب في غرامك» (لطيفة). نص البطاقة (cardText) حرفيًا: «لكن مش رمادي». والجواب «بحب في غرامك». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "بحب في غرامك",
            "لطيفة",
            "Latifa"
          ],
          "readings": [
            {
              "source": "fnanen.com",
              "url": "https://fnanen.com/klmat/alaghany/l/l6yft/b7b-fy-ghramk.html?arabic=%D8%A8%D8%AD%D8%A8%20%D9%81%D9%8A%20%D8%BA%D8%B1%D8%A7%D9%85%D9%83",
              "quote": "كلام مش بيحود.. يا أبيض يا أسود.. لكن مش رمادي"
            },
            {
              "source": "wneen.com",
              "url": "https://www.wneen.com/lyrics/10032",
              "quote": "يا أبيض يا أسود.. لكن مش رمادي"
            }
          ],
          "accepted": [
            "بحب في غرامك",
            "باحب في غرامك",
            "بحب ف غرامك"
          ],
          "difficulty": "hard"
        },
        {
          "key": "al-awal-ayesh-hayati",
          "variant": "name-the-song",
          "brief": "«الأول» (حاتم عمور). نص البطاقة (cardText) حرفيًا: «عايش حياتي راضي بذاتي». والجواب «الأول». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "الأول",
            "حاتم عمور",
            "Hatim Ammor"
          ],
          "readings": [
            {
              "source": "kalimat.anghami.com",
              "url": "https://kalimat.anghami.com/lyrics/1070209376",
              "quote": "عايش حياتي راضي بذاتي"
            },
            {
              "source": "wneen.com",
              "url": "https://www.wneen.com/lyrics/11775",
              "quote": "عايش حياتي راضي بذاتي"
            }
          ],
          "accepted": [
            "الأول",
            "Al Awal"
          ],
          "difficulty": "medium"
        }
      ],
      "capacity": 5
    }
  ]
}
```
