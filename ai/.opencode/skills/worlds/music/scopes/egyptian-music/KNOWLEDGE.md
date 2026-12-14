# Scope Knowledge Profile: egyptian-music

## Identity / Boundaries
Egyptian music as players in the region know it: «أغاني مصرية». See SCOPE.md
for the boundary. This Scope supersedes the retired pan-Arab `arabic-music`
Scope (roadmap §25.1); Lebanese, Syrian and North African artists are out.

## Strong Content Territories
Strong: the songs every Arab household knows — the طرب classics of أم كلثوم and
عبدالحليم, the film songs, عمرو دياب's decades of hits, nicknames like «كوكب
الشرق» and «العندليب».

## Weak / Boring Territories
Weak: chart positions, view counts, label and producer credits, exact
recording dates.

# Egyptian Music Knowledge

## Safe Entity Sets

- Golden era / طرب: أم كلثوم, عبدالحليم حافظ, محمد عبدالوهاب, فريد الأطرش
  (career in Egypt), شادية, محمد فوزي.
- Modern pop: عمرو دياب, محمد حماقي, تامر حسني, شيرين عبدالوهاب, أنغام,
  محمد منير, هاني شاكر.
- Newer and indie: حمزة نمرة, ويجز, مروان بابلو, كايروكي.
- Signature songs, albums and film songs that are widely recognizable and
  stably attributed.

## Stable Classifications

Artist-to-song, artist-to-album, artist-to-nickname and artist-to-era
associations are deterministic and safe for flagship material.

## Ambiguity and Sources

- فريد الأطرش was Syrian-born and built his career in Egypt — state the
  Egyptian career when he appears; never ask his nationality.
- Composers and lyricists (بليغ حمدي, أحمد رامي) are high-risk attribution;
  ask only famous, uncontested pairings.
- Streaming and chart statistics are banned unless date-bound.
- Arabic spellings must match established usage.


---

## Machine-Readable Family Catalog

الكتلة أدناه هي الصورة المهيكلة لعوائل سكوب **الأغاني المصرية (`music.egyptian-music`)**. أعمدتها الأربعة هي لوح عالم الأغاني (§3.1): توقيع العالم «من أول نغمة» (`first-note`، يدوي — المحرك ما يولّده) مع النواة المشتركة — اقرأ خصمك ومين أقرب والقنبلة. القنبلة صورة حقيقية أو بطاقة يرسمها المحرك، والصوت ممنوع فيها (§25.4)، والسؤال في كل عائلة قنبلة هو `prompt` الـ variant حرفيًا. اختار المالك هذه العوائل يوم 2026-12-08. مقاطع «تقليد الصوت» يجيبها المحرك من معاينة الأغنية الرسمية في iTunes (`audioSource: song-preview`)، وحقوقها استرشادية وليست مُخلاة (D-012). وعائلتا القنبلة «الكلمة الناقصة» (`lyric-missing-word`) و«اسم الأغنية» (`lyric-to-song`) بطاقة نصية يرسمها المحرك صورةً للعنصر (D-140): السؤال القصير في `prompt` عنوان، والكلمات في `cardText`، وحد الكلمات في D-141. نصوصهما من البنك بس، وكل سطر متحقق من مصدرين (اعتمدها المالك في البوابة 1، 2026-12-13؛ التصميم في `docs/content/scopes/music/BOMB_TEXT_CARD_ANGLES.md`).

```akwaan-families
{
  "version": 1,
  "scope": "music.egyptian-music",
  "audioSource": "song-preview",
  "families": [
    {
      "familyKey": "artist-nickname",
      "name": "لقب الفنان",
      "description": "لقب مشهور لـفنان مصري من السكوب، واللاعب يختار صاحبه من 4 فنانين («كوكب الشرق» → أم كلثوم، «العندليب الأسمر» → عبدالحليم، «الهضبة» → عمرو دياب، «موسيقار الأجيال» → محمد عبدالوهاب). اللقب لازم يكون لفنان واحد بس؛ لقب يتشاركه أكثر من فنان ما ينسأل إلا إذا الخيارات فيها واحد بس من أصحابه.",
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
      "capacity": 40
    },
    {
      "familyKey": "song-artist",
      "name": "صاحب الأغنية",
      "description": "أغنية مشهورة من الأغاني المصرية، واللاعب يختار مين غنّاها من 4 فنانين (مثل «تملّي معاك» لعمرو دياب). الأغنية لازم تكون منسوبة لفنان واحد بلا خلاف؛ الأغاني المعادة أو اللي غنّاها أكثر من فنان ما تنسأل. الفنانون في السكوب: أم كلثوم، عبدالحليم حافظ، محمد عبدالوهاب، عمرو دياب، محمد منير، محمد حماقي، شيرين، أنغام، تامر حسني.",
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
      "description": "بداية عنوان أغنية مشهورة، واللاعب يختار الكلمة أو الكلمتين اللي تكمّله من 4 خيارات. عنوان الأغنية فقط وليس كلماتها، والجزء الظاهر أقصاه 4 كلمات (لا مقاطع من كلمات الأغاني). الخيارات الغلط كلمات معقولة تنفع لعنوان أغنية.",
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
      "familyKey": "release-year",
      "name": "سنة نزول الأغنية",
      "description": "سنة نزول أغنية أو ألبوم مشهور من الأغاني المصرية، على مسطرة سنوات. السنة لازم تكون ثابتة ومتفق عليها (أول إصدار، مو إعادة توزيع).",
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
      "capacity": 150,
      "closestSliderMode": "numeric-references"
    },
    {
      "familyKey": "era-timeline",
      "name": "وين تقع على الخط؟",
      "description": "موضع أغنية مشهورة من الأغاني المصرية على خط زمني بين أغنيتين أيقونيتين من نفس السكوب، بدون أي أرقام أو سنوات في السؤال: «وين تقع أغنية [X] بين [أغنية قديمة أيقونية] و[أغنية حديثة أيقونية]؟». المرساتان يعرفهما الكل ومتباعدتان بسنين كثيرة، وأغنية المطلوبة سنة نزولها ثابتة ومتفق عليها (أول إصدار، مو إعادة توزيع) وتقع بينهما بوضوح وبعيد عن منتصف الخط. ممنوع ذكر أي سنة أو رقم، وممنوع صياغة «قبل/بعد مباشرة»، وممنوع مرساتين بينهما أقل من 8 أغاني معروفة (D-134).",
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
      "description": "رقم من حياة فنان مشهور يتخمّن على المسطرة (عمر عبدالحليم لما توفى (47)، أو كم سنة غنّت أم كلثوم). الرقم ثابت وموثّق، ومو عدد مشاهدات أو مبيعات أو متابعين.",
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
      "capacity": 60
    },
    {
      "familyKey": "voice-mimic",
      "name": "تقليد الصوت",
      "description": "مقطع شهير من أغنية مصرية معروفة (مطلع «تملّي معاك» أو «نور العين»، أو آهة من وصلة طرب)، مدته 3–8 ثوانٍ، ويقلّد اللاعبون نفس البارت بالتسجيل ويحكم الذكاء الاصطناعي الأقرب للحن والنبرة والكلمات (0–100%). البارت لازم يكون أيقوني ومعروف عند الكل (غالبًا الكورس، لأن معاينة الأغنية 30 ثانية من وسطها)، ومو مقطع طويل من الكلمات. المحرك يجيب المقطع بنفسه: يدوّر الأغنية في iTunes، ويسمع المعاينة ويحدد مكان البارت، ويقصّه.",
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
          "name": "آهة أو صرخة مميزة",
          "brief": "آهة طرب أو صرخة أو موّال قصير يميّز الفنان، بنوع sound-effect ومدة 3–7 ثوانٍ",
          "closestSliderMode": "voice-mimic"
        }
      ],
      "capacity": 60
    },
    {
      "familyKey": "artist-photo",
      "name": "مين هذا الفنان؟",
      "description": "صورة حقيقية لـفنان مصري مشهور، واللاعب يقول اسمه. الصورة بدون أي كتابة تذكر اسمه (لا غلاف ألبوم ولا لافتة حفلة فيها الاسم). الفنانون في السكوب: أم كلثوم، عبدالحليم حافظ، محمد عبدالوهاب، عمرو دياب، محمد منير، محمد حماقي، شيرين، أنغام، تامر حسني.",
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
      "familyKey": "song-opening",
      "name": "من أول نغمة",
      "description": "أغنية مصرية من فنانين اختارهم المالك، يعرفها المتابع من أول ثواني منها. المحرك يجيب قائمة أغاني حقيقية لهؤلاء الفنانين من المتجر (iTunes)، والنموذج يختار منها بس، والمقطع يُقص من نفس التسجيل (أقصاه 15 ثانية)، والمزاد يحدد كم ثانية تنسمع. قبل المزاد يظهر تلميح واحد بس (الفنان أو سنة الإصدار أو الألبوم أو الحقبة للكلاسيك) وما يكشف اسم الأغنية. الأغاني أربع شرائح: ترند (من 2024)، نجوم الصف الأول (من 2015)، شهرة وسط (من 2015)، وكلاسيك أيقوني (بلا حد سنة، ونصيبه 1% بس لأن الكلاسيكيات مكانها سكوب «زمن الطيبين»، قرار المالك 2026-12-10). التسجيل الأصلي فقط؛ لا ريمكس ولا كوفر ولا لايف.",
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
        },
        {
          "key": "classic",
          "name": "كلاسيك أيقوني",
          "brief": "CLASSIC: أغنية قديمة أيقونية لفنان كلاسيكي، يعرفها الكل حتى اللي ما عاصرها",
          "share": 0.01
        }
      ],
      "capacity": 150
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
      "pausedReason": "أوقفها المالك 2026-12-14: مدد الأغاني العادية متقاربة (3–5 دقايق) فالتخمين ممل. تبقى في زمن الطيبين بس، حيث تمتد التسجيلات من 3 إلى 45 دقيقة وأكثر.",
      "variants": [
        {
          "key": "track-length",
          "name": "طول الأغنية",
          "brief": "مدة تسجيل أغنية واحدة يختاره المحرك من المتجر؛ المحرك يكتب السؤال والجواب",
          "closestSliderMode": "numeric-range"
        }
      ],
      "capacity": 100
    },
    {
      "familyKey": "lyric-missing-word",
      "name": "الكلمة الناقصة",
      "description": "بطاقة نصية يرسمها المحرك (D-140): سطر مشهور من أغنية مصرية وكلمة وحدة منه مخفية، واللاعب يكتبها. السؤال `prompt` هو «وش الكلمة الناقصة؟» ويطلع عنوان مثل كل أسئلة القنبلة، والسطر في `cardText` والكلمة المخفية مكتوبة ____ مرة وحدة، والبطاقة ما فيها غير السطر. الحد (D-141): سطر واحد من الأغنية حتى 6 كلمات مع الفراغ، ما يدخل في السطر اللي بعده. الكلمة المخفية كلمة وحدة ما لها بديل يركب على المعنى والقافية والوزن، وما تكون أبدًا من اسم الأغنية. النص من البنك بس، حرفيًا: ممنوع سطر من الذاكرة. والإجابات المقبولة الكلمة كما تنغنّى وكتاباتها (ة/ه، ى/ي، الهمزات)، بلا مرادفات.",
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
          "key": "tamly-maak-tendahlak",
          "variant": "missing-word",
          "brief": "«تملي معاك» (عمرو دياب). نص البطاقة (cardText) حرفيًا: «تملي عنيا ____». والجواب «تندهلك». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "تملي معاك",
            "عمرو دياب"
          ],
          "readings": [
            {
              "source": "Karafun",
              "url": "https://www.karafun.com/karaoke/amr-diab/tamly-maak/",
              "quote": "تملي عينيا تندهلك"
            },
            {
              "source": "lyricstranslate.com",
              "url": "https://lyricstranslate.com/en/Amr-Diab-Tamally-Maak-lyrics.html",
              "quote": "تملي عنيا تندهلك"
            }
          ],
          "accepted": [
            "تندهلك",
            "تندهالك"
          ],
          "difficulty": "medium"
        },
        {
          "key": "ali-sotak-momkena",
          "variant": "missing-word",
          "brief": "«علي صوتك بالغنا» (محمد منير). نص البطاقة (cardText) حرفيًا: «لسه الأغاني ____». والجواب «ممكنة». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "علي صوتك بالغنا",
            "محمد منير"
          ],
          "readings": [
            {
              "source": "arz.wikipedia.org",
              "url": "https://arz.wikipedia.org/wiki/%D8%B9%D9%84%D9%89_%D8%B5%D9%88%D8%AA%D9%83_%D8%A8%D8%A7%D9%84%D8%BA%D9%86%D8%A7_%D9%84%D8%B3%D9%87_%D8%A7%D9%84%D8%A3%D8%BA%D8%A7%D9%86%D9%89_%D9%85%D9%85%D9%83%D9%86%D9%87",
              "quote": "لسه الأغانى ممكنه"
            },
            {
              "source": "aghanilyrics.com",
              "url": "https://aghanilyrics.com/songlyrics.php?lyrics=21722&ar=%D9%83%D9%84%D9%85%D8%A7%D8%AA-%D8%A7%D8%BA%D9%86%D9%8A%D8%A9-%D8%B9%D9%84%D9%8A-%D8%B5%D9%88%D8%AA%D9%83-%D8%A8%D8%A7%D9%84%D8%BA%D9%86%D8%A7-%D9%85%D8%AD%D9%85%D8%AF-%D9%85%D9%86%D9%8A%D8%B1",
              "quote": "لسه الأغاني ممكنة"
            }
          ],
          "accepted": [
            "ممكنة"
          ],
          "difficulty": "easy"
        },
        {
          "key": "mashaer-mosafer",
          "variant": "missing-word",
          "brief": "«مشاعر» (شيرين عبدالوهاب). نص البطاقة (cardText) حرفيًا: «مشاعر تشاور تودع ____». والجواب «مسافر». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "مشاعر",
            "شيرين عبدالوهاب"
          ],
          "readings": [
            {
              "source": "kalemat.app",
              "url": "https://kalemat.app/lyrics/%D9%85%D8%B4%D8%A7%D8%B9%D8%B1-%D8%B4%D9%8A%D8%B1%D9%8A%D9%86-%D8%B9%D8%A8%D8%AF-%D8%A7%D9%84%D9%88%D9%87%D8%A7%D8%A8/",
              "quote": "مشاعر.. تشاور تودع مسافر"
            },
            {
              "source": "kalimat.anghami.com",
              "url": "https://kalimat.anghami.com/lyrics/2767776",
              "quote": "مشاعر.. تشاور تودع مسافر"
            }
          ],
          "accepted": [
            "مسافر"
          ],
          "difficulty": "easy"
        },
        {
          "key": "oum-ouaf-betkalemni",
          "variant": "missing-word",
          "brief": "«قوم أقف» (بهاء سلطان). نص البطاقة (cardText) حرفيًا: «قوم أقف وإنت ____». والجواب «بتكلمني». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "قوم أقف",
            "بهاء سلطان"
          ],
          "readings": [
            {
              "source": "kalimat.anghami.com",
              "url": "https://kalimat.anghami.com/lyrics/117260",
              "quote": "قوم أقف وإنت بتكلمني"
            },
            {
              "source": "youtube.com",
              "url": "https://www.youtube.com/watch?v=zAfkdH-nocw",
              "quote": "قوم أقف وانت بتكلمني"
            }
          ],
          "accepted": [
            "بتكلمني"
          ],
          "difficulty": "easy"
        },
        {
          "key": "osad-einy-boad",
          "variant": "missing-word",
          "brief": "«قصاد عيني» (عمرو دياب). نص البطاقة (cardText) حرفيًا: «بينا معاد لو إحنا ____». والجواب «بعاد». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "قصاد عيني",
            "عمرو دياب"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "url": "https://www.youtube.com/watch?v=K6gFu4f-Qes",
              "quote": "وبينا معاد لو إحنا بعاد"
            },
            {
              "source": "letras.com",
              "url": "https://www.letras.com/amr-diab/597717/",
              "quote": "وبيننا معاد لو إحنا بعاد"
            }
          ],
          "accepted": [
            "بعاد"
          ],
          "difficulty": "medium"
        }
      ],
      "capacity": 5
    },
    {
      "familyKey": "lyric-to-song",
      "name": "اسم الأغنية أو الفنان",
      "description": "بطاقة نصية يرسمها المحرك (D-140): 4 كلمات أو أقل مشهورة من أغنية مصرية، واللاعب يكتب اسم الأغنية. السؤال `prompt` هو «وش اسم الأغنية؟» ويطلع عنوان، والكلمات في `cardText` بلا علامات تنصيص ولا سؤال، والبطاقة ما فيها غيرها. الحد (D-141): 4 كلمات معروضة، وما فيها اسم الأغنية ولا أي إجابة مقبولة. النص من البنك بس، حرفيًا: ممنوع كلمات من الذاكرة. والإجابات المقبولة الاسم كما يكتبه الجمهور وكتاباته المنتشرة والاسم اللاتيني لو معروف (D-102، D-124).",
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
          "key": "tamly-maak-kon",
          "variant": "name-the-song",
          "brief": "«تملي معاك» (عمرو دياب). نص البطاقة (cardText) حرفيًا: «ولو حواليا كل الكون». والجواب «تملي معاك». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "تملي معاك",
            "عمرو دياب"
          ],
          "readings": [
            {
              "source": "Karafun",
              "url": "https://www.karafun.com/karaoke/amr-diab/tamly-maak/",
              "quote": "ولو حوليا كل الكون"
            },
            {
              "source": "lyricstranslate.com",
              "url": "https://lyricstranslate.com/en/Amr-Diab-Tamally-Maak-lyrics.html",
              "quote": "ولو حواليا كل الكون"
            }
          ],
          "accepted": [
            "تملي معاك",
            "تملي معك",
            "Tamally Maak"
          ],
          "difficulty": "medium"
        },
        {
          "key": "nour-el-ain-khayali",
          "variant": "name-the-song",
          "brief": "«نور العين» (عمرو دياب). نص البطاقة (cardText) حرفيًا: «يا ساكن خيالي». والجواب «نور العين». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "نور العين",
            "عمرو دياب"
          ],
          "readings": [
            {
              "source": "Karafun",
              "url": "https://www.karafun.com/karaoke/amr-diab/nour-el-ain/",
              "quote": "يا ساكن خيالي"
            },
            {
              "source": "lyricstranslate.com",
              "url": "https://lyricstranslate.com/en/amr-diab-%D9%86%D9%88%D8%B1-%D8%A7%D9%84%D8%B9%D9%8A%D9%86-nour-el-ein-lyrics.html",
              "quote": "يا ساكن خيالي"
            }
          ],
          "accepted": [
            "نور العين",
            "Nour El Ain"
          ],
          "difficulty": "medium"
        },
        {
          "key": "ma-balash-tegheeb",
          "variant": "name-the-song",
          "brief": "«ما بلاش» (محمد حماقي). نص البطاقة (cardText) حرفيًا: «تغيب عنا تاني». والجواب «ما بلاش». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "ما بلاش",
            "محمد حماقي"
          ],
          "readings": [
            {
              "source": "lyrtran.com",
              "url": "https://www.lyrtran.com/Ma-balaash--id-15558",
              "quote": "مابلاش تغيب عنا تاني"
            },
            {
              "source": "aghanylyrics.com",
              "url": "https://aghanylyrics.com/m/%D8%A3%D8%BA%D9%86%D9%8A%D8%A9-%D9%85%D8%A7-%D8%A8%D9%84%D8%A7%D8%B4",
              "quote": "مابلاش تغيب عنا تاني"
            }
          ],
          "accepted": [
            "ما بلاش",
            "مابلاش",
            "Ma Balash"
          ],
          "difficulty": "easy"
        },
        {
          "key": "sidi-wesalak-hanini",
          "variant": "name-the-song",
          "brief": "«سيدي وصالك» (أنغام). نص البطاقة (cardText) حرفيًا: «زاد عليا حنيني». والجواب «سيدي وصالك». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "سيدي وصالك",
            "أنغام"
          ],
          "readings": [
            {
              "source": "kalimat.anghami.com",
              "url": "https://kalimat.anghami.com/lyrics/102825",
              "quote": "زاد عليا حنيني"
            },
            {
              "source": "youtube.com",
              "url": "https://www.youtube.com/watch?v=I1bSXT1Xh5c",
              "quote": "سيدي وصالك زاد عليّ حنيني"
            }
          ],
          "accepted": [
            "سيدي وصالك",
            "Sidi Wesalak"
          ],
          "difficulty": "medium"
        },
        {
          "key": "dari-ya-alby-makshouf",
          "variant": "name-the-song",
          "brief": "«داري يا قلبي» (حمزة نمرة). نص البطاقة (cardText) حرفيًا: «قصاد الناس حزننا مكشوف». والجواب «داري يا قلبي». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "داري يا قلبي",
            "حمزة نمرة"
          ],
          "readings": [
            {
              "source": "arabicmusiclibrary.com",
              "url": "https://arabicmusiclibrary.com/ar/product/dari-ya-aalbi/",
              "quote": "قصاد الناس حزننا مكشوف"
            },
            {
              "source": "kalimataghani.com",
              "url": "https://www.kalimataghani.com/%D8%A7%D9%84%D9%85%D8%B7%D8%B1%D8%A8%D9%8A%D9%86/%D8%AD/%D8%AD%D9%85%D8%B2%D8%A9-%D9%86%D9%85%D8%B1%D8%A9/%D8%AF%D8%A7%D8%B1%D9%8A-%D9%8A%D8%A7-%D9%82%D9%84%D8%A8%D9%8A",
              "quote": "قصاد الناس حزننا مكشوف"
            }
          ],
          "accepted": [
            "داري يا قلبي",
            "Dari Ya Alby",
            "Dari Ya Qalbi"
          ],
          "difficulty": "easy"
        },
        {
          "key": "eesh-beshouak-zoak",
          "variant": "name-the-song",
          "brief": "«عيش بشوقك» (تامر حسني). نص البطاقة (cardText) حرفيًا: «ودماغك إملاها على ذوقك». والجواب «عيش بشوقك». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "عيش بشوقك",
            "تامر حسني"
          ],
          "readings": [
            {
              "source": "fnanen.com",
              "url": "https://fnanen.com/klmat/alaghany/t/tamr-7sny/3ysh-bsho8k.html?arabic=%D8%B9%D9%8A%D8%B4%20%D8%A8%D8%B4%D9%88%D9%82%D9%83",
              "quote": "وبشوقك عيش بشوقك.. ودماغك إملاها على ذوقك"
            },
            {
              "source": "smule.com",
              "url": "https://www.smule.com/song/%D8%AA%D8%A7%D9%85%D8%B1-%D8%AD%D8%B3%D9%86%D9%89-%D8%B9%D9%8A%D8%B4-%D8%A8%D8%B4%D9%88%D9%82%D9%83-%D8%A7%D9%84%D8%A3%D8%B5%D9%84%D9%8A%D8%A9-%D8%A8%D8%AC%D9%88%D8%AF%D8%A9-%D8%B9%D8%A7%D9%84%D9%8A%D8%A9-karaoke-lyrics/21100027_21100027/arrangement",
              "quote": "وبشوقك عيش بشوقك.. ودماغك إملاها على ذوقك"
            }
          ],
          "accepted": [
            "عيش بشوقك",
            "Eish Beshoak",
            "Eesh Beshouak"
          ],
          "difficulty": "medium"
        }
      ],
      "capacity": 6
    }
  ]
}
```
