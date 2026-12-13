# Scope Knowledge Profile: international-music

## Identity / Boundaries
Defines exactly what belongs in international-music and what crosses into other scopes.

## Experience-Native Knowledge
What fans of international-music know from playing/watching, not from reading wikis.

## Strong Content Territories
Strong: The first iconic notes of a track, signature instruments.

## Weak / Boring Territories
Weak: Chart positions and release dates.

## Evidence Opportunities
Where to find the best IMAGE / AUDIO / TEXT for international-music.

## Terminology / Aliases
Canonical names and acceptable variants for international-music.

## Ambiguity Traps
Common pitfalls (e.g., remakes, reboots, localized names) specific to international-music.

## Scope-Specific Taste
Questions must feel like a satisfying international-music moment.

### Legacy Taxonomy Data:
# Scope: International Music

- `scopeId`: `music.international-music`
- `worldId`: `music`
- Boundary: Internationally recognizable music — Pop, Rock, Hip-Hop, major
  global artists, global songs, major bands, and major music eras.
- Included: globally recognizable artists and songs, band identity, eras,
  albums, collaborations, and major music moments.
- Excluded: niche local trivia unless intentionally Hard but fair; volatile
  streaming/chart totals; record-label trivia.
- `excludedChallengeTypeIds`: []
- Pattern exclusions: lyric-fragment content items beyond fair short fragments.
- Safety: avoid volatile popularity metrics; artist names with common Arabic
  transliterations (مايكل جاكسون, أديل, كوين, البيتلز).

# International Music Knowledge

## Identity and Vocabulary

Durable sets include globally recognizable artists and bands, their signature
songs and albums, and major eras of pop/rock/hip-hop.

## Safe Entity Sets

- Pop: Michael Jackson, Madonna, Beyoncé, Taylor Swift, Adele, Whitney
  Houston, Lady Gaga, Rihanna.
- Rock: The Beatles, Queen, Led Zeppelin, Nirvana, Guns N' Roses, AC/DC,
  Coldplay, U2, Elvis Presley.
- Hip-Hop: Eminem, Tupac, The Notorious B.I.G., Drake, Kanye West, Jay-Z,
  Snoop Dogg.
- Signature songs, albums, and famous collaborations widely recognizable.

## Stable Classifications

Artist-to-song, artist-to-album, and artist-to-genre associations are
deterministic and safe for flagship material.

## Ambiguity and Sources

Volatile chart/streaming statistics, live personnel changes, and lyric
ownership are high risk. Prefer official artist material; date-bound any
time-sensitive fact. Arabic transliterations must match common usage
(e.g. "مايكل جاكسون" not a novel spelling).


---

## Machine-Readable Family Catalog

الكتلة أدناه هي الصورة المهيكلة لعوائل سكوب **الأغاني الأجنبية (`music.international-music`)**. أعمدتها الأربعة هي لوح عالم الأغاني (§3.1): توقيع العالم «من أول نغمة» (`first-note`، يدوي — المحرك ما يولّده) مع النواة المشتركة — اقرأ خصمك ومين أقرب والقنبلة. القنبلة صورة حقيقية فقط والصوت ممنوع فيها (§25.4)، والسؤال في كل عائلة قنبلة هو `prompt` الـ variant حرفيًا. اختار المالك هذه العوائل يوم 2026-12-08. مقاطع «تقليد الصوت» يجيبها المحرك من معاينة الأغنية الرسمية في iTunes (`audioSource: song-preview`)، وحقوقها استرشادية وليست مُخلاة (D-012).

```akwaan-families
{
  "version": 1,
  "scope": "music.international-music",
  "audioSource": "song-preview",
  "families": [
    {
      "familyKey": "artist-nickname",
      "name": "لقب الفنان",
      "description": "لقب مشهور لـفنان أجنبي من السكوب، واللاعب يختار صاحبه من 4 فنانين («ملك البوب» → مايكل جاكسون، «ملكة البوب» → مادونا، «ملك الروك آند رول» → إلفيس بريسلي). اللقب لازم يكون لفنان واحد بس؛ لقب يتشاركه أكثر من فنان ما ينسأل إلا إذا الخيارات فيها واحد بس من أصحابه.",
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
      "description": "أغنية مشهورة من الأغاني الأجنبية، واللاعب يختار مين غنّاها من 4 فنانين (مثل «Thriller» لمايكل جاكسون). الأغنية لازم تكون منسوبة لفنان واحد بلا خلاف؛ الأغاني المعادة أو اللي غنّاها أكثر من فنان ما تنسأل. الفنانون في السكوب: مايكل جاكسون، مادونا، ليدي غاغا، أديل، ذا ويكند، إد شيران، تايلور سويفت، فرقة كوين، البيتلز، كولدبلاي.",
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
      "description": "سنة نزول أغنية أو ألبوم مشهور من الأغاني الأجنبية، على مسطرة سنوات. السنة لازم تكون ثابتة ومتفق عليها (أول إصدار، مو إعادة توزيع).",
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
      "description": "رقم من حياة فنان مشهور يتخمّن على المسطرة (عمر مايكل جاكسون لما نزل «Thriller»، أو كم سنة استمرت فرقة البيتلز). الرقم ثابت وموثّق، ومو عدد مشاهدات أو مبيعات أو متابعين.",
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
      "familyKey": "voice-mimic",
      "name": "تقليد الصوت",
      "description": "مقطع شهير من أغنية أجنبية معروفة (مقطع «Bohemian Rhapsody» أو صرخة مايكل جاكسون المميزة)، مدته 3–8 ثوانٍ، ويقلّد اللاعبون نفس البارت بالتسجيل ويحكم الذكاء الاصطناعي الأقرب للحن والنبرة والكلمات (0–100%). البارت لازم يكون أيقوني ومعروف عند الكل (غالبًا الكورس، لأن معاينة الأغنية 30 ثانية من وسطها)، ومو مقطع طويل من الكلمات. المحرك يجيب المقطع بنفسه: يدوّر الأغنية في iTunes، ويسمع المعاينة ويحدد مكان البارت، ويقصّه.",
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
      "description": "صورة حقيقية لـفنان أجنبي مشهور، واللاعب يقول اسمه. الصورة بدون أي كتابة تذكر اسمه (لا غلاف ألبوم ولا لافتة حفلة فيها الاسم). الفنانون في السكوب: مايكل جاكسون، مادونا، ليدي غاغا، أديل، ذا ويكند، إد شيران، تايلور سويفت، فرقة كوين، البيتلز، كولدبلاي.",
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
      "familyKey": "band-photo",
      "name": "وش اسم هالفرقة؟",
      "description": "صورة حقيقية لفرقة أجنبية مشهورة (كوين، البيتلز، كولدبلاي، ABBA، ميامي ساوند ماشين…) بأعضائها، واللاعب يقول اسم الفرقة. الصورة بدون أي كتابة تذكر اسم الفرقة.",
      "playerSolve": "اعرف الفرقة من أعضائها أو من شكل صورتها المشهورة.",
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
          "key": "band-group-photo",
          "name": "صورة الفرقة كاملة",
          "brief": "صورة جماعية لأعضاء الفرقة",
          "prompt": "وش اسم هالفرقة؟"
        },
        {
          "key": "band-on-stage",
          "name": "الفرقة على المسرح",
          "brief": "صورة الفرقة في حفلة، بدون لافتة فيها اسمها",
          "prompt": "وش اسم هالفرقة؟"
        }
      ],
      "capacity": 40
    },
    {
      "familyKey": "song-opening",
      "name": "من أول نغمة",
      "description": "أغنية عالمية من فنانين اختارهم المالك، يعرفها المتابع من أول ثواني منها. المحرك يجيب قائمة أغاني حقيقية لهؤلاء الفنانين من المتجر (iTunes)، والنموذج يختار منها بس، والمقطع يُقص من نفس التسجيل (أقصاه 15 ثانية)، والمزاد يحدد كم ثانية تنسمع. قبل المزاد يظهر تلميح واحد بس (الفنان أو سنة الإصدار أو الألبوم أو الحقبة للكلاسيك) وما يكشف اسم الأغنية. الأغاني أربع شرائح: ترند (من 2024)، نجوم الصف الأول (من 2015)، شهرة وسط (من 2015)، وكلاسيك أيقوني (بلا حد سنة، ونصيبه 1% بس لأن الكلاسيكيات مكانها سكوب «زمن الطيبين»، قرار المالك 2026-12-10). التسجيل الأصلي فقط؛ لا ريمكس ولا كوفر ولا لايف.",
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
      "capacity": 200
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
    },
    {
      "familyKey": "lyric-missing-word",
      "name": "الكلمة الناقصة",
      "description": "بطاقة نصية يرسمها المحرك (D-140): سطر مشهور من أغنية عالمية وكلمة وحدة منه مخفية، واللاعب يكتبها. السؤال `prompt` هو «وش الكلمة الناقصة؟» ويطلع عنوان مثل كل أسئلة القنبلة، والسطر في `cardText` والكلمة المخفية مكتوبة ____ مرة وحدة، والبطاقة ما فيها غير السطر. الحد (D-141): سطر واحد من الأغنية حتى 6 كلمات مع الفراغ، ما يدخل في السطر اللي بعده. الكلمة المخفية كلمة وحدة ما لها بديل يركب على المعنى والقافية والوزن، وما تكون أبدًا من اسم الأغنية. النص من البنك بس، حرفيًا: ممنوع سطر من الذاكرة. والإجابات المقبولة الكلمة كما تنغنّى وكتاباتها (ة/ه، ى/ي، الهمزات)، بلا مرادفات.",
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
          "key": "bohemian-rhapsody-life",
          "variant": "missing-word",
          "brief": "«Bohemian Rhapsody» (Queen). نص البطاقة (cardText) حرفيًا: «Is this the real ____». والجواب «life». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "Bohemian Rhapsody",
            "Queen",
            "كوين"
          ],
          "readings": [
            {
              "source": "loveisbooksandmusic.co.za",
              "url": "https://www.loveisbooksandmusic.co.za/lyrics_queen_bohemianrhapsody.htm",
              "quote": "Is this the real life?"
            },
            {
              "source": "letras.mus.br",
              "url": "https://www.letras.mus.br/queen-paul-rodgers/1637274/",
              "quote": "Is this the real life?"
            }
          ],
          "accepted": [
            "life",
            "لايف"
          ],
          "difficulty": "easy"
        },
        {
          "key": "imagine-dreamer",
          "variant": "missing-word",
          "brief": "«Imagine» (John Lennon). نص البطاقة (cardText) حرفيًا: «You may say I'm a ____». والجواب «dreamer». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "Imagine",
            "John Lennon",
            "جون لينون"
          ],
          "readings": [
            {
              "source": "johnlennon.it",
              "url": "https://www.johnlennon.it/john-lennon-imagine-eng.htm",
              "quote": "You may say I'm a dreamer"
            },
            {
              "source": "allmusicals.com",
              "url": "https://www.allmusicals.com/lyrics/lennon/imagine.htm",
              "quote": "You may say I'm a dreamer"
            }
          ],
          "accepted": [
            "dreamer",
            "دريمر"
          ],
          "difficulty": "easy"
        },
        {
          "key": "billie-jean-son",
          "variant": "missing-word",
          "brief": "«Billie Jean» (Michael Jackson). نص البطاقة (cardText) حرفيًا: «The kid is not my ____». والجواب «son». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "Billie Jean",
            "Michael Jackson",
            "مايكل جاكسون"
          ],
          "readings": [
            {
              "source": "letras.mus.br",
              "url": "https://www.letras.mus.br/michael-jackson/63736/",
              "quote": "But the kid is not my son"
            },
            {
              "source": "lyricsmode.com",
              "url": "https://www.lyricsmode.com/lyrics/m/michael_jackson/billie_jean.html",
              "quote": "But the kid is not my son"
            }
          ],
          "accepted": [
            "son",
            "صن",
            "سن"
          ],
          "difficulty": "easy"
        },
        {
          "key": "rolling-in-the-deep-all",
          "variant": "missing-word",
          "brief": "«Rolling in the Deep» (Adele). نص البطاقة (cardText) حرفيًا: «We could have had it ____». والجواب «all». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "Rolling in the Deep",
            "Adele",
            "أديل"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "url": "https://www.youtube.com/watch?v=AIYpdjQVidc",
              "quote": "We could have had it all"
            },
            {
              "source": "lyricsear.ch",
              "url": "https://lyricsear.ch/lyrics/adele/rolling-in-the-deep",
              "quote": "We could have had it all"
            }
          ],
          "accepted": [
            "all",
            "أول",
            "اول"
          ],
          "difficulty": "easy"
        },
        {
          "key": "viva-la-vida-world",
          "variant": "missing-word",
          "brief": "«Viva La Vida» (Coldplay). نص البطاقة (cardText) حرفيًا: «I used to rule the ____». والجواب «world». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "Viva La Vida",
            "Coldplay",
            "كولدبلاي"
          ],
          "readings": [
            {
              "source": "scribd.com",
              "url": "https://www.scribd.com/document/723876037/Coldplay-viva-la-vida-lyrics",
              "quote": "I used to rule the world"
            },
            {
              "source": "letras.mus.br",
              "url": "https://www.letras.mus.br/coldplay/1253930/",
              "quote": "I used to rule the world"
            }
          ],
          "accepted": [
            "world",
            "وورلد",
            "ورلد"
          ],
          "difficulty": "medium"
        }
      ],
      "capacity": 5
    },
    {
      "familyKey": "lyric-to-song",
      "name": "اسم الأغنية أو الفنان",
      "description": "بطاقة نصية يرسمها المحرك (D-140): 4 كلمات أو أقل مشهورة من أغنية عالمية، واللاعب يكتب الاسم. السؤال `prompt` هو «وش اسم الأغنية؟» ويطلع عنوان، والكلمات في `cardText` بلا علامات تنصيص ولا سؤال، والبطاقة ما فيها غيرها. الحد (D-141): 4 كلمات معروضة، وما فيها الاسم ولا أي إجابة مقبولة. النص من البنك بس، حرفيًا: ممنوع كلمات من الذاكرة. والإجابات المقبولة الاسم كما يكتبه الجمهور وكتاباته المنتشرة والاسم اللاتيني لو معروف (D-102، D-124).",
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
          "key": "hotel-california-lovely-place",
          "variant": "name-the-song",
          "brief": "«Hotel California» (Eagles). نص البطاقة (cardText) حرفيًا: «Such a lovely place». والجواب «Hotel California». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "Hotel California",
            "Eagles",
            "إيغلز"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "url": "https://www.youtube.com/watch?v=8Ea83jemnXI",
              "quote": "Such a lovely place (Such a lovely place)"
            },
            {
              "source": "letras.mus.br",
              "url": "https://www.letras.mus.br/the-eagles/63266/",
              "quote": "Such a lovely place"
            }
          ],
          "accepted": [
            "Hotel California",
            "هوتيل كاليفورنيا",
            "فندق كاليفورنيا"
          ],
          "difficulty": "medium"
        },
        {
          "key": "hey-jude-sad-song",
          "variant": "name-the-song",
          "brief": "«Hey Jude» (The Beatles). نص البطاقة (cardText) حرفيًا: «Take a sad song». والجواب «Hey Jude». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "Hey Jude",
            "The Beatles",
            "البيتلز"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "url": "https://www.youtube.com/watch?v=E5nFPKQ1d4I",
              "quote": "Take a sad song and make it better"
            },
            {
              "source": "tabs.ultimate-guitar.com",
              "url": "https://tabs.ultimate-guitar.com/tab/the-beatles/hey-jude-chords-1061739",
              "quote": "Take a sad song and make it better"
            }
          ],
          "accepted": [
            "Hey Jude",
            "هي جود",
            "هاي جود"
          ],
          "difficulty": "medium"
        },
        {
          "key": "shake-it-off-haters",
          "variant": "name-the-song",
          "brief": "«Shake It Off» (Taylor Swift). نص البطاقة (cardText) حرفيًا: «Haters gonna hate». والجواب «Shake It Off». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "Shake It Off",
            "Taylor Swift",
            "تايلور سويفت"
          ],
          "readings": [
            {
              "source": "stlyrics.org",
              "url": "https://stlyrics.org/lyrics/taylorswifttheerastour/shakeitoff.htm",
              "quote": "And the haters gonna hate, hate, hate, hate, hate"
            },
            {
              "source": "letras.mus.br",
              "url": "https://www.letras.mus.br/taylor-swift/shake-it-off/",
              "quote": "And the haters gonna hate, hate, hate, hate, hate"
            }
          ],
          "accepted": [
            "Shake It Off",
            "شيك إت أوف",
            "شيك ات اوف"
          ],
          "difficulty": "easy"
        },
        {
          "key": "espresso-working-late",
          "variant": "name-the-song",
          "brief": "«Espresso» (Sabrina Carpenter). نص البطاقة (cardText) حرفيًا: «I'm working late». والجواب «Espresso». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "Espresso",
            "Sabrina Carpenter",
            "سابرينا كاربنتر"
          ],
          "readings": [
            {
              "source": "letras.mus.br",
              "url": "https://www.letras.mus.br/sabrina-carpenter/espresso/",
              "quote": "I'm working late 'cause I'm a singer"
            },
            {
              "source": "vagalume.com.br",
              "url": "https://www.vagalume.com.br/sabrina-carpenter/espresso.html",
              "quote": "I'm working late 'cause I'm a singer"
            }
          ],
          "accepted": [
            "Espresso",
            "إسبريسو",
            "اسبريسو"
          ],
          "difficulty": "easy"
        },
        {
          "key": "thriller-close-to-midnight",
          "variant": "name-the-song",
          "brief": "«Thriller» (Michael Jackson). نص البطاقة (cardText) حرفيًا: «It's close to midnight». والجواب «Thriller». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "Thriller",
            "Michael Jackson",
            "مايكل جاكسون"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "url": "https://www.youtube.com/watch?v=DRMZ5ydfFN0",
              "quote": "It's close to midnight"
            },
            {
              "source": "letras.mus.br",
              "url": "https://www.letras.mus.br/michael-jackson/295689/",
              "quote": "It's close to midnight"
            }
          ],
          "accepted": [
            "Thriller",
            "ثريلر"
          ],
          "difficulty": "medium"
        }
      ],
      "capacity": 5
    }
  ]
}
```
