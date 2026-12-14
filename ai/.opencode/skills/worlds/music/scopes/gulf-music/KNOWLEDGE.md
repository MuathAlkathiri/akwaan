# Scope Knowledge Profile: gulf-music

## Identity / Boundaries
Defines exactly what belongs in gulf-music and what crosses into other scopes.

## Experience-Native Knowledge
What fans of gulf-music know from playing/watching, not from reading wikis.

## Strong Content Territories
Strong: The first iconic notes of a track, signature instruments.

## Weak / Boring Territories
Weak: Chart positions and release dates.

## Evidence Opportunities
Where to find the best IMAGE / AUDIO / TEXT for gulf-music.

## Terminology / Aliases
Canonical names and acceptable variants for gulf-music.

## Ambiguity Traps
Common pitfalls (e.g., remakes, reboots, localized names) specific to gulf-music.

## Scope-Specific Taste
Questions must feel like a satisfying gulf-music moment.

### Legacy Taxonomy Data:
# Scope: Gulf Music

- `scopeId`: `music.gulf-music`
- `worldId`: `music`
- Boundary: Recognizable music and artists from Kuwait, UAE, Bahrain, Qatar,
  Oman, and the wider Gulf scene — excluding Saudi artists who belong to the
  dedicated Saudi Music scope.
- Included: recognizable Gulf artists, famous songs, musical identity,
  collaborations, eras, artist/song recognition, and famous albums.
- Excluded: Saudi-heavy pools (Saudi Music has its own scope); volatile
  streaming/chart totals; ambiguous-attribution songs.
- `excludedChallengeTypeIds`: []
- Pattern exclusions: lyric-fragment content items beyond fair short fragments.
- Safety: keep geographic and artist diversity across the Gulf states. Arabic
  artist names with verified romanized aliases (نبيل شعيل, حسين الجسمي,
  عيضة المنهالي).

# Gulf Music Knowledge

## Identity and Vocabulary

Durable sets include flagship Gulf artists per country, their signature songs,
and regional musical identity.

## Safe Entity Sets

- Kuwait: نبيل شعيل, عبدالله الرويشد, نوال الكويتية.
- UAE: حسين الجسمي, أحلام, عيضة المنهالي, بلقيس.
- Bahrain: خالد الشيخ, عبدالله المطيري.
- Qatar: فهد الكبيسي.
- Oman: صالح زعل.
- Signature songs and albums widely recognizable and stably attributed.

## Stable Classifications

Artist-to-country, artist-to-song, and artist-to-album associations are
deterministic and safe for flagship material.

## Ambiguity and Sources

Streaming and chart statistics, contested song attribution, and lyric
ownership are high risk. Prefer official artist material and licensed
reference data; date-bound any time-sensitive fact. Arabic fandom spellings
must match established usage.


---

## Machine-Readable Family Catalog

الكتلة أدناه هي الصورة المهيكلة لعوائل سكوب **الأغاني الخليجية (`music.gulf-music`)**. أعمدتها الأربعة هي لوح عالم الأغاني (§3.1): توقيع العالم «من أول نغمة» (`first-note`، يدوي — المحرك ما يولّده) مع النواة المشتركة — اقرأ خصمك ومين أقرب والقنبلة. القنبلة صورة حقيقية أو بطاقة يرسمها المحرك، والصوت ممنوع فيها (§25.4)، والسؤال في كل عائلة قنبلة هو `prompt` الـ variant حرفيًا. اختار المالك هذه العوائل يوم 2026-12-08. مقاطع «تقليد الصوت» يجيبها المحرك من معاينة الأغنية الرسمية في iTunes (`audioSource: song-preview`)، وحقوقها استرشادية وليست مُخلاة (D-012). وعائلتا القنبلة «الكلمة الناقصة» (`lyric-missing-word`) و«اسم الأغنية» (`lyric-to-song`) بطاقة نصية يرسمها المحرك صورةً للعنصر (D-140): السؤال القصير في `prompt` عنوان، والكلمات في `cardText`، وحد الكلمات في D-141. نصوصهما من البنك بس، وكل سطر متحقق من مصدرين (اعتمدها المالك في البوابة 1، 2026-12-13؛ التصميم في `docs/content/scopes/music/BOMB_TEXT_CARD_ANGLES.md`).

```akwaan-families
{
  "version": 1,
  "scope": "music.gulf-music",
  "audioSource": "song-preview",
  "families": [
    {
      "familyKey": "artist-nickname",
      "name": "لقب الفنان",
      "description": "لقب مشهور لـفنان خليجي (كويتي، إماراتي، بحريني، قطري، عُماني) من السكوب، واللاعب يختار صاحبه من 4 فنانين (ألقاب الفنانين الخليجيين المتداولة، وكل لقب يتحقق منه المحرك قبل ما ينسأل). اللقب لازم يكون لفنان واحد بس؛ لقب يتشاركه أكثر من فنان ما ينسأل إلا إذا الخيارات فيها واحد بس من أصحابه.",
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
      "description": "أغنية مشهورة من الأغاني الخليجية، واللاعب يختار مين غنّاها من 4 فنانين (مثل «بشرة خير» لحسين الجسمي). الأغنية لازم تكون منسوبة لفنان واحد بلا خلاف؛ الأغاني المعادة أو اللي غنّاها أكثر من فنان ما تنسأل. الفنانون في السكوب: نوال الكويتية، عبدالله الرويشد، نبيل شعيل، حسين الجسمي، ميحد حمد، ماجد المهندس، فرقة ميامي.",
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
      "description": "سنة نزول أغنية أو ألبوم مشهور من الأغاني الخليجية، على مسطرة سنوات. السنة لازم تكون ثابتة ومتفق عليها (أول إصدار، مو إعادة توزيع).",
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
      "description": "موضع أغنية مشهورة من الأغاني الخليجية على خط زمني بين أغنيتين أيقونيتين من نفس السكوب، بدون أي أرقام أو سنوات في السؤال: «وين تقع أغنية [X] بين [أغنية قديمة أيقونية] و[أغنية حديثة أيقونية]؟». المرساتان يعرفهما الكل ومتباعدتان بسنين كثيرة، وأغنية المطلوبة سنة نزولها ثابتة ومتفق عليها (أول إصدار، مو إعادة توزيع) وتقع بينهما بوضوح وبعيد عن منتصف الخط. ممنوع ذكر أي سنة أو رقم، وممنوع صياغة «قبل/بعد مباشرة»، وممنوع مرساتين بينهما أقل من 8 أغاني معروفة (D-134).",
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
      "description": "رقم من حياة فنان مشهور يتخمّن على المسطرة (عمر الفنان وقت أشهر أغنية له، أو طول مسيرته بالسنين). الرقم ثابت وموثّق، ومو عدد مشاهدات أو مبيعات أو متابعين.",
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
      "description": "مقطع شهير من أغنية خليجية معروفة (مطلع «بشرة خير» أو مقطع طرب كويتي مشهور)، مدته 3–8 ثوانٍ، ويقلّد اللاعبون نفس البارت بالتسجيل ويحكم الذكاء الاصطناعي الأقرب للحن والنبرة والكلمات (0–100%). البارت لازم يكون أيقوني ومعروف عند الكل (غالبًا الكورس، لأن معاينة الأغنية 30 ثانية من وسطها)، ومو مقطع طويل من الكلمات. المحرك يجيب المقطع بنفسه: يدوّر الأغنية في iTunes، ويسمع المعاينة ويحدد مكان البارت، ويقصّه.",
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
      "description": "صورة حقيقية لـفنان خليجي (كويتي، إماراتي، بحريني، قطري، عُماني) مشهور، واللاعب يقول اسمه. الصورة بدون أي كتابة تذكر اسمه (لا غلاف ألبوم ولا لافتة حفلة فيها الاسم). الفنانون في السكوب: نوال الكويتية، عبدالله الرويشد، نبيل شعيل، حسين الجسمي، ميحد حمد، ماجد المهندس، فرقة ميامي.",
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
      "description": "أغنية خليجية من فنانين اختارهم المالك، يعرفها المتابع من أول ثواني منها. المحرك يجيب قائمة أغاني حقيقية لهؤلاء الفنانين من المتجر (iTunes)، والنموذج يختار منها بس، والمقطع يُقص من نفس التسجيل (أقصاه 15 ثانية)، والمزاد يحدد كم ثانية تنسمع. قبل المزاد يظهر تلميح واحد بس (الفنان أو سنة الإصدار أو الألبوم أو الحقبة للكلاسيك) وما يكشف اسم الأغنية. الأغاني أربع شرائح: ترند (من 2024)، نجوم الصف الأول (من 2015)، شهرة وسط (من 2015)، وكلاسيك أيقوني (بلا حد سنة، ونصيبه 1% بس لأن الكلاسيكيات مكانها سكوب «زمن الطيبين»، قرار المالك 2026-12-10). التسجيل الأصلي فقط؛ لا ريمكس ولا كوفر ولا لايف.",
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
      "description": "بطاقة نصية يرسمها المحرك (D-140): سطر مشهور من أغنية خليجية وكلمة وحدة منه مخفية، واللاعب يكتبها. السؤال `prompt` هو «وش الكلمة الناقصة؟» ويطلع عنوان مثل كل أسئلة القنبلة، والسطر في `cardText` والكلمة المخفية مكتوبة ____ مرة وحدة، والبطاقة ما فيها غير السطر. الحد (D-141): سطر واحد من الأغنية حتى 6 كلمات مع الفراغ، ما يدخل في السطر اللي بعده. الكلمة المخفية كلمة وحدة ما لها بديل يركب على المعنى والقافية والوزن، وما تكون أبدًا من اسم الأغنية. النص من البنك بس، حرفيًا: ممنوع سطر من الذاكرة. والإجابات المقبولة الكلمة كما تنغنّى وكتاباتها (ة/ه، ى/ي، الهمزات)، بلا مرادفات.",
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
          "key": "irtawait-atash",
          "variant": "missing-word",
          "brief": "«ارتويت» (عبدالله الرويشد). نص البطاقة (cardText) حرفيًا: «زادني وصلك ____». والجواب «عطش». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "ارتويت",
            "عبدالله الرويشد"
          ],
          "readings": [
            {
              "source": "klmat.com",
              "url": "https://www.klmat.com/%D8%A7%D8%B1%D8%AA%D9%88%D9%8A%D8%AA-%D8%B9%D8%A8%D8%AF%D8%A7%D9%84%D9%84%D9%87-%D8%A7%D9%84%D8%B1%D9%88%D9%8A%D8%B4%D8%AF/",
              "quote": "زادني وصلك عطش"
            },
            {
              "source": "aghanilyrics.com",
              "url": "https://aghanilyrics.com/songlyrics.php?lyrics=55528&ar=x",
              "quote": "زادني وصلك عطش"
            }
          ],
          "accepted": [
            "عطش"
          ],
          "difficulty": "medium"
        },
        {
          "key": "illi-nasak-insah-missing",
          "variant": "missing-word",
          "brief": "«اللي نساك انساه» (عبدالله الرويشد). نص البطاقة (cardText) حرفيًا: «اللي نساك انساه واللي هواك ____». والجواب «اهواه». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "اللي نساك انساه",
            "عبدالله الرويشد"
          ],
          "readings": [
            {
              "source": "wneen.com",
              "url": "https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQH9r9NQlH3KBgVmfRAm8WYtLCxKCoaIXvqoxmG5uqZrF0N98Elo7cB1-Lz5ggV3ZQdoYJ3vy8FaQqRfNyyAXITXdcuIsppekBkGWcB1FYm0NnleAwZrMzI=",
              "quote": "اللي نساك انساه .. واللي هواك اهواه"
            },
            {
              "source": "kalimataghani.com",
              "url": "https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQG1JG_p7CmfS4k_ABYbienbvLZ7hklo2pA9l4iTNYIBzJC0XgDJZKYDFiA3qRFebO66nkVfml8pYlIbTp2OUl__S7CfvWHVDWIC25iesRa4guHeRR6Ey7GS740wJ8C0nuoetqqb4-0YMeLkI3kgE1ynPVZ2oXSk4tLlr066UDWrfYsv4uz8hEByD7gU9bn2LYs-uwmdaeHXrkEI40SDD4M_qTY9eIECzCyomJc3urQCi7_gN1OSJWzdjXvB1wSnjj-iaWQN_Tn5z8JnQhz4VjspmYFy5BcAcvR2tD6RKrXdonIHpPbWbXiHEpzm69Do2RJ0E3f3ccWTXkrO_sctaMJ-aF94QRukdc6QKg==",
              "quote": "اللي نساك انساه .. واللي هواك اهواه"
            }
          ],
          "accepted": [
            "اهواه"
          ],
          "difficulty": "easy"
        },
        {
          "key": "ma-arwaak-missing",
          "variant": "missing-word",
          "brief": "«ما أروعك» (نبيل شعيل). نص البطاقة (cardText) حرفيًا: «ما أروعك أعجب وأغرب من ____». والجواب «الخيال». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "ما أروعك",
            "نبيل شعيل"
          ],
          "readings": [
            {
              "source": "fnanen.com",
              "url": "https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHyy7wLVmoBdv-r0Hiwc4UZmqpdZHHecHtsYLetmQJl5mkeDyWUGPDz855EJIsNJyp2D9CZl8fCNzwds8P3L7ffmfYW3wUrFN7ZjunJwscBNXBjAF-5R_Gi3bY5SaEQhhamgp1MWtjrjSgKOpZ64jkcwh4ylyjGVmJh1a1UqYRDOO1aGA2LaqPZX2l2qgcKk6kh7ewQw51fAuxlGjwEd6hlDJP2NPxfcA==",
              "quote": "ما أروعك.. أعجب وأغرب من الخيال"
            },
            {
              "source": "youtube.com",
              "url": "https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHIwaDSHHHWVAlbAWWezcD2l7EVTRq6QmEQ_AMEJyXsZRzJyXy8Tba8kQDUFiJ-g5cLmgGj-onunreVbeVtkjnowwbHdPVmdrzns6L6utm-TyM_FK6J4ehaC15pDBFCl3Qd",
              "quote": "ما أروعك.. أعجب وأغرب من الخيال"
            }
          ],
          "accepted": [
            "الخيال"
          ],
          "difficulty": "easy"
        },
        {
          "key": "tanadik-missing",
          "variant": "missing-word",
          "brief": "«تناديك» (ماجد المهندس). نص البطاقة (cardText) حرفيًا: «ترى كل هالدنيا ____». والجواب «تساهيل». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "تناديك",
            "ماجد المهندس"
          ],
          "readings": [
            {
              "source": "arriyadiyah.com",
              "url": "https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHMW7xvlPhg5m9pRxdAUiJaPodIlh1EpoY3ycTzDsasdCaS4ZLKYhOxMBRdYaFM_UPj8ZiFhRm3O5Y4A5OUPOoZytaulRb4TDybpGFxidW0bDKbX9EpfYmXrR8cwzr2Ag4bWfis2J1B0MYcphom2ciGAxtcqk1q7Xju",
              "quote": "ترى كل هالدنيا تساهيل .. ما دام إننا بنعيش مرة"
            },
            {
              "source": "fnanen.com",
              "url": "https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQERlF0tMM__2IOEi66SliHAFuwjhXC-TCSQIfZiWRGBdTJySvKpMCWI4GlJQuJClKt3Kc1xNsd54rlT-cq4ae5I4sUyV1sqH2tx4MqZvD3vrt3VO3EDHMZAP_fk3KVgoE4WsrUlBi0IV_HAxNU8qZFiq_92N0C1FyuPKX3GdIy5CUFypRJAgWtagV4M1KbC9tCFWEhkI2L7Soqu_ePdBg==",
              "quote": "ترى كل هالدنيا تساهيل .. مادام اننا بنعيش مرّه"
            }
          ],
          "accepted": [
            "تساهيل"
          ],
          "difficulty": "medium"
        },
        {
          "key": "al-shaki-missing",
          "variant": "missing-word",
          "brief": "«الشاكي» (حسين الجسمي). نص البطاقة (cardText) حرفيًا: «أنا الشاكي أنا الباكي أنا ____». والجواب «الحساس». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "الشاكي",
            "حسين الجسمي"
          ],
          "readings": [
            {
              "source": "anghami.com",
              "url": "https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEq7Jh2bFvP7XIb_yOev6jLUtQ-EmYpHVfrT9ljSIpT-tHZqbXqAhVeL7ii8xNOb-8N-aj3wO6KVaiMRPqUfnAJp_H_HMNwgNbs0GK4Z4ZSMrqwETThrl36z1aXwfdGxBn6",
              "quote": "أنا الشاكي، أنا الباكي، أنا الحساس"
            },
            {
              "source": "fnanen.com",
              "url": "https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGpfKPq4eHlJuRxEcfKH90kenUsH4z5ykMDmLmGKgtNKrLAjPK81M7YkGtJZwSyc-pfKgrdLXjCLaimtaX4OdMj-x5wmnrQ34xE3KIOmz3eEClUOA4tdW5pbUL4LMpSglLEbG_Db5g2wT5hXJKc1AIL_VouH9KFrPqO9wKqd-DXWmtRbETYOYW72RjQJ0IcGX-0AKCEh6ZY-WofBMno",
              "quote": "انا الشاكي انا الباكي انا الحساس"
            }
          ],
          "accepted": [
            "الحساس"
          ],
          "difficulty": "easy"
        }
      ],
      "capacity": 5
    },
    {
      "familyKey": "lyric-to-song",
      "name": "اسم الأغنية أو الفنان",
      "description": "بطاقة نصية يرسمها المحرك (D-140): 4 كلمات أو أقل مشهورة من أغنية خليجية، واللاعب يكتب اسم الأغنية. السؤال `prompt` هو «وش اسم الأغنية؟» ويطلع عنوان، والكلمات في `cardText` بلا علامات تنصيص ولا سؤال، والبطاقة ما فيها غيرها. الحد (D-141): 4 كلمات معروضة، وما فيها اسم الأغنية ولا أي إجابة مقبولة. النص من البنك بس، حرفيًا: ممنوع كلمات من الذاكرة. والإجابات المقبولة الاسم كما يكتبه الجمهور وكتاباته المنتشرة والاسم اللاتيني لو معروف (D-102، D-124).",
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
          "key": "hattan-layali",
          "variant": "name-the-song",
          "brief": "«هتان» (ماجد المهندس). نص البطاقة (cardText) حرفيًا: «الليالي برد وأشواقي هبوب». والجواب «هتان». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "هتان",
            "ماجد المهندس"
          ],
          "readings": [
            {
              "source": "klmat.com",
              "url": "https://www.klmat.com/%D9%87%D8%AA%D8%A7%D9%86-%D9%85%D8%A7%D8%AC%D8%AF-%D8%A7%D9%84%D9%85%D9%87%D9%86%D8%AF%D8%B3/",
              "quote": "الليالي برد وأشواقي هبوب"
            },
            {
              "source": "osa.sa",
              "url": "https://osa.sa/lyrics/%D9%83%D9%84%D9%85%D8%A7%D8%AA-%D9%87%D8%AA%D8%A7%D9%86-%D9%85%D8%A7%D8%AC%D8%AF-%D8%A7%D9%84%D9%85%D9%87%D9%86%D8%AF%D8%B3/",
              "quote": "الليالي برد وأشواقي هبوب"
            }
          ],
          "accepted": [
            "هتان"
          ],
          "difficulty": "medium"
        },
        {
          "key": "wallah-ma-yeswa-song",
          "variant": "name-the-song",
          "brief": "«والله ما يسوى» (حسين الجسمي). نص البطاقة (cardText) حرفيًا: «أعيش الدنيا دونك». والجواب «والله ما يسوى». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "والله ما يسوى",
            "حسين الجسمي"
          ],
          "readings": [
            {
              "source": "anghami.com",
              "url": "https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFJOijzg1T01eeffaZDsdvRhpXvZfyOqYHZcJ2HOXDm6BdYUtdMHBEtARTwEcPtpkTFKNUr0XQsJwT6pHRuq51V4yvWp1UWQPLTq7PftMwu4duw_xx9ABi3teH5tkXcsUpx",
              "quote": "والله ما يسوى .. أعيش الدنيا دونك"
            },
            {
              "source": "aghanilyrics.com",
              "url": "https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGaYsRMpLnmB-j_agZUyegUFXEZwkh1ZsfiWDcrrQUijCgRICGFspNCO_OzRCx2EHNTliEABwofVv-GNFMIUONz9KSdlK4dVe8F2scSlD-al2T-x0ukc_FQLYXY4HDmekj3VmEmtfpgab3PteQPNcG74K4IowtqGNtzN_d4NeUv8PVMHhjiUlc3UcJcbnRp1lZ_eLrUo3Cz7tlBrfqsCn0AovHgYZiVFFPfzltgXcHDWbCfIIEa1M93MmPVSHKyF8mZpB9oRQVrl7uKaBxokkedic0WV7I8XFTEgotPVRGTIoEnE-7sI7jGZ7dhAOUoHnKtaeHQsPmhPPOkhjoP2uJOJBiWRRqQREt0Xet9MUE8SA==",
              "quote": "والله ما يسوى أعيش الدنيا دونك"
            }
          ],
          "accepted": [
            "والله ما يسوى",
            "ما يسوى",
            "والله مايسوى",
            "مايسوى"
          ],
          "difficulty": "easy"
        },
        {
          "key": "ya-hilukum-song",
          "variant": "name-the-song",
          "brief": "«يا حلوكم» (فرقة ميامي). نص البطاقة (cardText) حرفيًا: «انتوا ربعي وانتوا ناسي». والجواب «يا حلوكم». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "يا حلوكم",
            "فرقة ميامي"
          ],
          "readings": [
            {
              "source": "wneen.com",
              "url": "https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHeFDUMRw79v4hU9WJcjnHnP9Oi1IXCLzkaSRun9yb3qAcWgj7FIE6hPjO3_XnXobmYCRkDDo71TtWYzZQOmpqnmWcyxFi7SG2lGAUWavu0-QkqUeqjCoSE",
              "quote": "على عيني وعلى راسي / انتوا ربعي وانتوا ناسي"
            },
            {
              "source": "fnanen.com",
              "url": "https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQH6i-JvKOKwAA53UGJ0DmKx4BIkAz7pKEZD-kPWWedTa0aLPtzaCgPdMgvm2Pt-JPFyUnmWgdzJVBEP6RhRmdk8mRm3RrPoPrM1L_zmACqXBKkJT71iu8R-9SzqLHDVzlkf2Hej-VnVM6_sQigzxv4m7NBmQzPK3AE0vEb4sXDApakbjKeZvEDIyE2HApMhuVLLa1bZmPDJAk91NbggEfmzYlgd",
              "quote": "على عيني وعلى راسي.. انتوا ربعي وانتوا ناسي"
            }
          ],
          "accepted": [
            "يا حلوكم",
            "ياحلوكم"
          ],
          "difficulty": "easy"
        },
        {
          "key": "ahtajak-ana-song",
          "variant": "name-the-song",
          "brief": "«أحتاجك أنا» (أحلام). نص البطاقة (cardText) حرفيًا: «تختلط عندي الوجوه». والجواب «أحتاجك أنا». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "أحتاجك أنا",
            "أحلام"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "url": "https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFZQsie1A1saliVOlYXCVhm_utTPQ1PZJ4hFBikDPi2r_u0PPaGgKV2GwTUS46wSvfSEOMBTORhgjM11kVQU-xMJ1WewZ4vT4YlXhQEkPPWfUd6kfg3goNwEQ7CfGyso1j0",
              "quote": "تختلط عندي الوجوه.. العدو يصبح صديق"
            },
            {
              "source": "aghanilyrics.com",
              "url": "https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQF4bxoVcM71daQERdMi4mBhpWQhzOFK8f6YoIcRsz6jd92FmsejHAc2aeP9D_rx2I-AOhPr3jjQbwd0hwmvPrDOOgntlupcIs4Wh-tQFfUES8ZHBiNlJ3T5caZFSzIsFsBw5uVzfd7HTvDb4-dsiG4xfqs_cRxMP6Tw8lj5uang2oBPQhO9k6IXjSQN-MN7h3BDBQDzXtZZIEpnbBd0o2sPrGPeNQiyDRuEfECt_FUk6i-YBn-5QxJXicLAIGGsc9d50pmtRRYDFybQC_5w1eBaP-YzZ46oU5sKFsOF2RgVxNYEBKxbmCddmhNu4gyeb0jRC6fzZmquKF4ZlsRbWjtZ_nY=",
              "quote": "تختلط عندي الوجوه .. العدو يصبح صديق"
            }
          ],
          "accepted": [
            "أحتاجك أنا",
            "والله أحتاجك أنا"
          ],
          "difficulty": "medium"
        },
        {
          "key": "al-shawq-jabak-song",
          "variant": "name-the-song",
          "brief": "«الشوق جابك» (نوال الكويتية). نص البطاقة (cardText) حرفيًا: «عمري الغايب هلا بك». والجواب «الشوق جابك». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "الشوق جابك",
            "نوال الكويتية"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "url": "https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGGjQc5fUzv2wr0a5YwDLG2jTgKk9-X1ZSRuII8oXAJlK2tSmURDKwD1t98g6uuH107DadQId-yN1mcs-tuiJrsGqqFHfCf-ZER21edaPQZXCiOZj2ybmimycp5xeO6tG3W",
              "quote": "غبت عني والشوق جابك.. عمري الغايب هلا بك"
            },
            {
              "source": "wneen.com",
              "url": "https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHvipEFhDb80S2DsKlywVyRUUEo9furEMhHZ4EFyiAuTHH1qbGrEV1wHOqh3KjG8abSvQh3BUt7VqFeOeQJL2Dxuf5OQZyJkVrt0Cb7caiCS_8OL4nzQvE=",
              "quote": "غبت عني و الشوق جابك.. عمري الغايب هلابك"
            }
          ],
          "accepted": [
            "الشوق جابك"
          ],
          "difficulty": "medium"
        }
      ],
      "capacity": 5
    }
  ]
}
```
