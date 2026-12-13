# Scope Knowledge Profile: saudi-music

## Identity / Boundaries
Defines exactly what belongs in saudi-music and what crosses into other scopes.

## Experience-Native Knowledge
What fans of saudi-music know from playing/watching, not from reading wikis.

## Strong Content Territories
Strong: The first iconic notes of a track, signature instruments.

## Weak / Boring Territories
Weak: Chart positions and release dates.

## Evidence Opportunities
Where to find the best IMAGE / AUDIO / TEXT for saudi-music.

## Terminology / Aliases
Canonical names and acceptable variants for saudi-music.

## Ambiguity Traps
Common pitfalls (e.g., remakes, reboots, localized names) specific to saudi-music.

## Scope-Specific Taste
Questions must feel like a satisfying saudi-music moment.

### Legacy Taxonomy Data:
# Scope: Saudi Music

- `scopeId`: `music.saudi-music`
- `worldId`: `music`
- Boundary: Major recognizable Saudi artists and songs — محمد عبده,
  عبدالمجيد عبدالله, عبادي الجوهر, رابح صقر, خالد عبدالرحمن, راشد الماجد,
  طلال مداح, and other established Saudi artists.
- Included: song recognition, artist recognition, famous albums,
  collaborations, eras, famous intros, recognizable musical identity (without
  reproducing copyrighted lyrics unnecessarily), stable release chronology,
  and major artist facts.
- Excluded: volatile streaming/views/followers/chart totals; record-label
  trivia; obscure B-sides; songs with ambiguous artist attribution.
- `excludedChallengeTypeIds`: []
- Pattern exclusions: lyric-fragment content items beyond fair short fragments.
- Safety: keep answer-family diversity — no single artist may dominate a pool
  (e.g. not 6 of 9 answers from محمد عبده). Arabic artist names with verified
  romanized aliases (محمد عبده, عبدالمجيد عبدالله).

# Saudi Music Knowledge

## Identity and Vocabulary

Durable sets include flagship artists, their signature songs and albums,
long-running careers and eras, and famous collaborations.

## Safe Entity Sets

- Artists: محمد عبده, عبدالمجيد عبدالله, عبادي الجوهر, رابح صقر, خالد
  عبدالرحمن, راشد الماجد, طلال مداح, محمد عبده's iconic repertoire.
- Signature songs and albums that are widely recognizable and stably
  attributed.
- Eras and career-spanning facts (e.g. decades of career, genre identity).
- Famous collaborations between major Saudi artists.

## Stable Classifications

Artist-to-song, artist-to-album, and artist-to-genre associations are
deterministic and safe for flagship material.

## Ambiguity and Sources

Streaming and chart statistics, contested song attribution, and lyric
ownership are high risk. Prefer official artist material and licensed
reference data; date-bound any time-sensitive fact. Arabic fandom spellings
must match established usage.


---

## Machine-Readable Family Catalog

الكتلة أدناه هي الصورة المهيكلة لعوائل سكوب **الأغاني السعودية (`music.saudi-music`)**. أعمدتها الأربعة هي لوح عالم الأغاني (§3.1): توقيع العالم «من أول نغمة» (`first-note`، يدوي — المحرك ما يولّده) مع النواة المشتركة — اقرأ خصمك ومين أقرب والقنبلة. القنبلة صورة حقيقية أو بطاقة يرسمها المحرك، والصوت ممنوع فيها (§25.4)، والسؤال في كل عائلة قنبلة هو `prompt` الـ variant حرفيًا. اختار المالك هذه العوائل يوم 2026-12-08. مقاطع «تقليد الصوت» يجيبها المحرك من معاينة الأغنية الرسمية في iTunes (`audioSource: song-preview`)، وحقوقها استرشادية وليست مُخلاة (D-012). وعائلتا القنبلة «الكلمة الناقصة» (`lyric-missing-word`) و«اسم الأغنية» (`lyric-to-song`) بطاقة نصية يرسمها المحرك صورةً للعنصر (D-140): السؤال القصير في `prompt` عنوان، والكلمات في `cardText`، وحد الكلمات في D-141. نصوصهما من البنك بس، وكل سطر متحقق من مصدرين (اعتمدها المالك في البوابة 1، 2026-12-13؛ التصميم في `docs/content/scopes/music/BOMB_TEXT_CARD_ANGLES.md`).

```akwaan-families
{
  "version": 1,
  "scope": "music.saudi-music",
  "audioSource": "song-preview",
  "families": [
    {
      "familyKey": "artist-nickname",
      "name": "لقب الفنان",
      "description": "لقب مشهور لـفنان سعودي من السكوب، واللاعب يختار صاحبه من 4 فنانين («فنان العرب» → محمد عبده، «صوت الأرض» → طلال مداح، «مخاوي الليل» → خالد عبدالرحمن). اللقب لازم يكون لفنان واحد بس؛ لقب يتشاركه أكثر من فنان ما ينسأل إلا إذا الخيارات فيها واحد بس من أصحابه.",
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
      "description": "أغنية مشهورة من الأغاني السعودية، واللاعب يختار مين غنّاها من 4 فنانين (مثل «الأماكن» لمحمد عبده). الأغنية لازم تكون منسوبة لفنان واحد بلا خلاف؛ الأغاني المعادة أو اللي غنّاها أكثر من فنان ما تنسأل. الفنانون في السكوب: محمد عبده، طلال مداح، عبادي الجوهر، عبدالمجيد عبدالله، رابح صقر، خالد عبدالرحمن، راشد الماجد.",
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
      "description": "سنة نزول أغنية أو ألبوم مشهور من الأغاني السعودية، على مسطرة سنوات. السنة لازم تكون ثابتة ومتفق عليها (أول إصدار، مو إعادة توزيع).",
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
      "description": "رقم من حياة فنان مشهور يتخمّن على المسطرة (عمر طلال مداح لما توفى على المسرح، أو كم سنة غنّى محمد عبده). الرقم ثابت وموثّق، ومو عدد مشاهدات أو مبيعات أو متابعين.",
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
      "description": "مقطع شهير من أغنية سعودية معروفة (مطلع «الأماكن» أو «مقادير» أو آهة طرب مشهورة)، مدته 3–8 ثوانٍ، ويقلّد اللاعبون نفس البارت بالتسجيل ويحكم الذكاء الاصطناعي الأقرب للحن والنبرة والكلمات (0–100%). البارت لازم يكون أيقوني ومعروف عند الكل (غالبًا الكورس، لأن معاينة الأغنية 30 ثانية من وسطها)، ومو مقطع طويل من الكلمات. المحرك يجيب المقطع بنفسه: يدوّر الأغنية في iTunes، ويسمع المعاينة ويحدد مكان البارت، ويقصّه.",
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
      "description": "صورة حقيقية لـفنان سعودي مشهور، واللاعب يقول اسمه. الصورة بدون أي كتابة تذكر اسمه (لا غلاف ألبوم ولا لافتة حفلة فيها الاسم). الفنانون في السكوب: محمد عبده، طلال مداح، عبادي الجوهر، عبدالمجيد عبدالله، رابح صقر، خالد عبدالرحمن، راشد الماجد.",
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
      "description": "أغنية سعودية من فنانين اختارهم المالك، يعرفها المتابع من أول ثواني منها. المحرك يجيب قائمة أغاني حقيقية لهؤلاء الفنانين من المتجر (iTunes)، والنموذج يختار منها بس، والمقطع يُقص من نفس التسجيل (أقصاه 15 ثانية)، والمزاد يحدد كم ثانية تنسمع. قبل المزاد يظهر تلميح واحد بس (الفنان أو سنة الإصدار أو الألبوم أو الحقبة للكلاسيك) وما يكشف اسم الأغنية. الأغاني أربع شرائح: ترند (من 2024)، نجوم الصف الأول (من 2015)، شهرة وسط (من 2015)، وكلاسيك أيقوني (بلا حد سنة، ونصيبه 1% بس لأن الكلاسيكيات مكانها سكوب «زمن الطيبين»، قرار المالك 2026-12-10). التسجيل الأصلي فقط؛ لا ريمكس ولا كوفر ولا لايف.",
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
      "description": "بطاقة نصية يرسمها المحرك (D-140): سطر مشهور من أغنية سعودية وكلمة وحدة منه مخفية، واللاعب يكتبها. السؤال `prompt` هو «وش الكلمة الناقصة؟» ويطلع عنوان مثل كل أسئلة القنبلة، والسطر في `cardText` والكلمة المخفية مكتوبة ____ مرة وحدة، والبطاقة ما فيها غير السطر. الحد (D-141): سطر واحد من الأغنية حتى 6 كلمات مع الفراغ، ما يدخل في السطر اللي بعده. الكلمة المخفية كلمة وحدة ما لها بديل يركب على المعنى والقافية والوزن، وما تكون أبدًا من اسم الأغنية. النص من البنك بس، حرفيًا: ممنوع سطر من الذاكرة. والإجابات المقبولة الكلمة كما تنغنّى وكتاباتها (ة/ه، ى/ي، الهمزات)، بلا مرادفات.",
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
          "key": "lila-khamis-arees",
          "variant": "missing-word",
          "brief": "«ليلة خميس» (محمد عبده). نص البطاقة (cardText) حرفيًا: «والليل من فرحه ____». والجواب «عريس». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "ليلة خميس",
            "محمد عبده"
          ],
          "readings": [
            {
              "source": "klmat.com",
              "url": "https://klmat.com/lyrics/%D9%84%D9%8A%D9%84%D8%A9-%D8%AE%D9%85%D9%8A%D8%B3-%D9%85%D8%AD%D9%85%D8%AF-%D8%B9%D8%A8%D8%AF%D9%87",
              "quote": "والَّليل من فرحُه عريس .. ليلة خميس"
            },
            {
              "source": "osa.sa",
              "url": "https://osa.sa/lyrics/%D9%83%D9%84%D9%85%D8%A7%D8%AA-%D9%84%D9%8A%D9%84%D8%A9-%D8%AE%D9%85%D9%8A%D8%B3-%D9%85%D8%AD%D9%85%D8%AF-%D8%B9%D8%A8%D8%AF%D9%87/",
              "quote": "والليل من فرحه عريس"
            }
          ],
          "accepted": [
            "عريس"
          ],
          "difficulty": "medium"
        },
        {
          "key": "al-amaken-mushtaqa",
          "variant": "missing-word",
          "brief": "«الأماكن» (محمد عبده). نص البطاقة (cardText) حرفيًا: «الأماكن كلها ____ لك». والجواب «مشتاقة». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "الأماكن",
            "محمد عبده"
          ],
          "readings": [
            {
              "source": "klmat.com",
              "url": "https://klmat.com/%D8%A7%D9%84%D8%A7%D9%85%D8%A7%D9%83%D9%86-%D9%85%D8%AD%D9%85%D8%AF-%D8%B9%D8%A8%D8%AF%D9%87/",
              "quote": "الأماكن كلها مشتاقة لك"
            },
            {
              "source": "osa.sa",
              "url": "https://osa.sa/lyrics/%D9%83%D9%84%D9%85%D8%A7%D8%AA-%D8%A7%D9%84%D8%A7%D9%85%D8%A7%D9%83%D9%86-%D9%85%D8%AD%D9%85%D8%AF-%D8%B9%D8%A8%D8%AF%D9%87/",
              "quote": "الأماكن كلها مشتاقة لك"
            }
          ],
          "accepted": [
            "مشتاقة",
            "مشتاقه"
          ],
          "difficulty": "easy"
        },
        {
          "key": "ya-tayyib-al-qalb-missing",
          "variant": "missing-word",
          "brief": "«يا طيب القلب» (عبدالمجيد عبدالله). نص البطاقة (cardText) حرفيًا: «يا طيب القلب ____». والجواب «وينك». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "يا طيب القلب",
            "عبدالمجيد عبدالله"
          ],
          "readings": [
            {
              "source": "l2tl.com",
              "url": "https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHnq9BG64nCJ8vWKUCnZrjVz9pY6h8mpvWWuhfLzA_f7jXtDnSJTATvAEU-ifxwBSnU9pDxI6s_R3ruDopreZ5kWoAZQtLStOiT1SG-LAGn-D55OAtSMw==",
              "quote": "يا طيب القلب وينك .. حرام تهجر ضنينك"
            },
            {
              "source": "fnanen.com",
              "url": "https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEXm9EmXfahMjyc80om5TXn9eGdBu07pebyNObcLqIeyly2nzUbs7BvFhe6q27m2T9JC4bCcPhgJMYCd1148MbrZakmJktxHZsWJWBt88DteHvw-X3Apf_uuHkLThyXWdSN4b8Q_IXhAOK0Z0oF272nvURR5QN0ipv51FNJ6_Kl_7kqZlrPfUo5Gh3En5pXa32ETqvZ_9EK5O5RO7SLDjp0R_1PEASGn223Qhd7AYTMhGKwMziquscQOd-goW2fg_G7qAqY0Cxe",
              "quote": "يا طيب القلب وينك .. حرام تهجر ضنينك"
            }
          ],
          "accepted": [
            "وينك"
          ],
          "difficulty": "easy"
        },
        {
          "key": "mashkalni-missing",
          "variant": "missing-word",
          "brief": "«مشكلني» (راشد الماجد). نص البطاقة (cardText) حرفيًا: «مشكلني حبك يا روح ____». والجواب «الروح». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "مشكلني",
            "راشد الماجد"
          ],
          "readings": [
            {
              "source": "ghanny.net",
              "url": "https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHprbL-22WDK0PTLucfcKUuc5C1US7zfg14TWIO8lUiIO4TUpNMRH-TnUZO7ouZ0OT1XX8hHXecD13W9r2DOC2fNbKK5Y6awarWy3qxO2s-A-yueYt3JdqjLHeyuyTTMDfXecguAulqrjyNyYiRwtgAyviwQDb0mp-XNnqV",
              "quote": "مشكلني حبك يا روح الروح مشكلني"
            },
            {
              "source": "anghami.com",
              "url": "https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHdt1cVy1jtCqzqbhrBtCa00snSAdwbtrojdM1TLXpt1lhJYLXpwogcVjpsP-cXC_36sYc_gcIYDvOkcSjh2AG8gTLn2zFCMuO33kci28ULDzIkj4ZCaNQqcn0=",
              "quote": "مشكلني حبك يا روح الروح مشكلني"
            }
          ],
          "accepted": [
            "الروح"
          ],
          "difficulty": "easy"
        },
        {
          "key": "muntaha-al-riqqa-missing",
          "variant": "missing-word",
          "brief": "«منتهى الرقة» (رابح صقر). نص البطاقة (cardText) حرفيًا: «في منتهى الرقة وفي منتهى ____». والجواب «الذوق». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "منتهى الرقة",
            "رابح صقر"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "url": "https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQG9ccS0nIR9p5e4wmBxP4Fq3yprMfrhmLPtvN49hXeEvrtuo7XYbb7kQpueud6O1KcaM8Dq4xHAka-3o5qHpOajBDpUSKG6i9OfC8aFUKLQ6PUMUj_346-q7BymhKGu8tYv",
              "quote": "في منتهى الرقة وفي منتهى الذوق"
            },
            {
              "source": "kamalaljeresi.com",
              "url": "https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHZqhIJzfhhpbct8a1IQQpcjXmp3YnaRV_uxSDcdqlvTLoj05-OBtXGPOWQeEniziivZjMGLf_Qt-MQ3CHqkyrF_Ga8dc67_UGl0Ek31vS_gEb86i55SZHPw0fHNjpsByeyHC_PyWzpT8ErOxRo5IxCZ_ZdujcIU41HoIAOmWV1TcSihu0j8xLSTdyXeBo1xG9BDr11c1SxUmgVMZ-nQo22v4wopsco_5v0a_0srElMnFJoj3kKcGJoD4Zn",
              "quote": "في منتهى الرقة وفي منتهى الذوق .. حبيبتي في كل حاجة عجيبة"
            }
          ],
          "accepted": [
            "الذوق"
          ],
          "difficulty": "easy"
        },
        {
          "key": "lak-wahsha-missing",
          "variant": "missing-word",
          "brief": "«لك وحشة» (طلال سلامة). نص البطاقة (cardText) حرفيًا: «من نظرات عيونك تصيبني ____». والجواب «الرعشة». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "لك وحشة",
            "طلال سلامة"
          ],
          "readings": [
            {
              "source": "kalimatna.net",
              "url": "https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHGdIbuHAZDfeiJ-gjoLGJ8cwsj4O2FtgpbC66tm1XTqZyK2ImPGYgXGcp4wUY87C4CwhS_JwXGNgsD9hCqkvDVdocnmBOUEsBEmVkhSMfXrU2cHlja96QD7AKOzpM6ueZDdN6kxy5JtwamVCV_nUMvMdvG9_K8I44=",
              "quote": "ومن نظرات عيونك تصيبني الرعشة"
            },
            {
              "source": "fnanen.com",
              "url": "https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEOAKQRMpGpLeYaxBQuaK2a54KXhRj0KGJ7w29uA0UM0fpqwd1TZHkZAChp_BDTCfk01dmuQQ2JnuL4awWk9tZKh3KmA3fSYagO-mVOwYvnGUKElYQl1jbHHkmKox0DdJuefVjtQVL4ZsP-n-Yvm4K8H_Qj_5hO5He1oY-7lLIlIN6mj7t0byOIl5rJI-cWRFj7dZzB72uAfWa04qwdXeMd",
              "quote": "ومن نظرات عيونك تصيبني الرعشه"
            }
          ],
          "accepted": [
            "الرعشة",
            "الرعشه"
          ],
          "difficulty": "medium"
        }
      ],
      "capacity": 6
    },
    {
      "familyKey": "lyric-to-song",
      "name": "اسم الأغنية أو الفنان",
      "description": "بطاقة نصية يرسمها المحرك (D-140): 4 كلمات أو أقل مشهورة من أغنية سعودية، واللاعب يكتب اسم الأغنية. السؤال `prompt` هو «وش اسم الأغنية؟» ويطلع عنوان، والكلمات في `cardText` بلا علامات تنصيص ولا سؤال، والبطاقة ما فيها غيرها. الحد (D-141): 4 كلمات معروضة، وما فيها اسم الأغنية ولا أي إجابة مقبولة. النص من البنك بس، حرفيًا: ممنوع كلمات من الذاكرة. والإجابات المقبولة الاسم كما يكتبه الجمهور وكتاباته المنتشرة والاسم اللاتيني لو معروف (D-102، D-124).",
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
          "key": "lila-khamis-qamar",
          "variant": "name-the-song",
          "brief": "«ليلة خميس» (محمد عبده). نص البطاقة (cardText) حرفيًا: «طرز بها نور القمر». والجواب «ليلة خميس». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "ليلة خميس",
            "محمد عبده"
          ],
          "readings": [
            {
              "source": "klmat.com",
              "url": "https://klmat.com/lyrics/%D9%84%D9%8A%D9%84%D8%A9-%D8%AE%D9%85%D9%8A%D8%B3-%D9%85%D8%AD%D9%85%D8%AF-%D8%B9%D8%A8%D8%AF%D9%87",
              "quote": "طرَّز بها نور القمر"
            },
            {
              "source": "osa.sa",
              "url": "https://osa.sa/lyrics/%D9%83%D9%84%D9%85%D8%A7%D8%AA-%D9%84%D9%8A%D9%84%D8%A9-%D8%AE%D9%85%D9%8A%D8%B3-%D9%85%D8%AD%D9%85%D8%AF-%D8%B9%D8%A8%D8%AF%D9%87/",
              "quote": "طرز بها نور القمر"
            }
          ],
          "accepted": [
            "ليلة خميس",
            "ليلة الخميس"
          ],
          "difficulty": "medium"
        },
        {
          "key": "al-musafer-qitar",
          "variant": "name-the-song",
          "brief": "«المسافر» (راشد الماجد). نص البطاقة (cardText) حرفيًا: «القطار وفاتنا». والجواب «المسافر». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "المسافر",
            "راشد الماجد"
          ],
          "readings": [
            {
              "source": "klmat.com",
              "url": "https://klmat.com/%D8%A7%D9%84%D9%85%D8%B3%D8%A7%D9%81%D8%B1-%D8%B1%D8%A7%D8%B4%D8%AF-%D8%A7%D9%84%D9%85%D8%A7%D8%AC%D8%AF/",
              "quote": "القطار وفاتنا"
            },
            {
              "source": "osa.sa",
              "url": "https://osa.sa/lyrics/%D9%83%D9%84%D9%85%D8%A7%D8%AA-%D8%A7%D9%84%D9%85%D8%B3%D8%A7%D9%81%D8%B1-%D8%B1%D8%A7%D8%B4%D8%AF-%D8%A7%D9%84%D9%85%D8%A7%D8%AC%D8%AF/",
              "quote": "القطار وفاتنا"
            }
          ],
          "accepted": [
            "المسافر",
            "مسافر"
          ],
          "difficulty": "medium"
        },
        {
          "key": "al-amaken-itr",
          "variant": "name-the-song",
          "brief": "«الأماكن» (محمد عبده). نص البطاقة (cardText) حرفيًا: «جيت قبل العطر يبرد». والجواب «الأماكن». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "الأماكن",
            "محمد عبده"
          ],
          "readings": [
            {
              "source": "klmat.com",
              "url": "https://klmat.com/%D8%A7%D9%84%D8%A7%D9%85%D8%A7%D9%83%D9%86-%D9%85%D8%AD%D9%85%D8%AF-%D8%B9%D8%A8%D8%AF%D9%87/",
              "quote": "جيت قبل العطر يبرد"
            },
            {
              "source": "osa.sa",
              "url": "https://osa.sa/lyrics/%D9%83%D9%84%D9%85%D8%A7%D8%AA-%D8%A7%D9%84%D8%A7%D9%85%D8%A7%D9%83%D9%86-%D9%85%D8%AD%D9%85%D8%AF-%D8%B9%D8%A8%D8%AF%D9%87/",
              "quote": "جيت قبل العطر يبرد"
            }
          ],
          "accepted": [
            "الأماكن",
            "الاماكن",
            "اماكن"
          ],
          "difficulty": "hard"
        },
        {
          "key": "ya-baadahum-kullahum-song",
          "variant": "name-the-song",
          "brief": "«يا بعدهم كلهم» (عبدالمجيد عبدالله). نص البطاقة (cardText) حرفيًا: «عطني من دنياك حبك». والجواب «يا بعدهم كلهم». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "يا بعدهم كلهم",
            "عبدالمجيد عبدالله"
          ],
          "readings": [
            {
              "source": "fnanen.com",
              "url": "https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEw6GRKMZA4INiUjgHyykoJROJ1Cj0rtxxNPLuZ3GNm_rEP8mlwLIgDMb15zNGabxZYKDOZjITTZq9EANeX6A0uqaLj_j5YGX6dLBWb31lvSzLVMZGJfe4DE9VfHApuHov-QPVud2hBWp04C0G_Nc0MoopWcFK55lHznwNyubyZHPfFkfiTLCDDSLOMKYeLXrO1gq8qRXDvv-3HrhXwhgQk2u2_Gb55xkdSuEk_Jio=",
              "quote": "عطني من دنياك حبك .. واترك الباقي لهم"
            },
            {
              "source": "anghami.com",
              "url": "https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGK2xBMrLTuZEHISLTOTyuHw4kvVldYJdPEjeIp51T7EG5fLshARJ7vRFKt9ZCJJwOTBV6bCnrsZE2So162VkAukM4f6o94Dq8JAVyl1VoiZ-pOBYYt1ujbWxvdWS8YNSc1",
              "quote": "عطني من دنياك حبك .. واترك الباقي لهم"
            }
          ],
          "accepted": [
            "يا بعدهم كلهم",
            "يابعدهم كلهم"
          ],
          "difficulty": "easy"
        },
        {
          "key": "mudhhila-song",
          "variant": "name-the-song",
          "brief": "«مذهلة» (محمد عبده). نص البطاقة (cardText) حرفيًا: «ماهي بس قصة حسن». والجواب «مذهلة». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "مذهلة",
            "محمد عبده"
          ],
          "readings": [
            {
              "source": "fnanen.com",
              "url": "https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQE1G4bdT1VM4os0kt6X6aE81JstrqybxTx9he1wmVTB1DdTTdFCwpWwXvrEeuLF5BmYhZ4YFxwzMrWVSpZmyEBJOPhSfE2TuuhadgZHFgZoFTrFKHRguutLFTEQkHoAoKiJU3OjtAjiXcJZzcCeYGA=",
              "quote": "ماهي بس قصة حسن .. رغم ان الحسن فيها بحد ذاته .. مشكلة"
            },
            {
              "source": "youtube.com",
              "url": "https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQE5bGurIV08vd4aswNecYvXCZqqtTKunTIpousA1XyQEOA4vU3_34PBGKn8wyYhXGICCqf51QNDEO12-8hS6HNhNkmZkdUl9P0VezG5R5fZs244ORqFP758noIpHOSHMc8=",
              "quote": "ماهي بس قصة حسن ... رغم ان الحسن فيها بحد ذاته .. مشكلة"
            }
          ],
          "accepted": [
            "مذهلة",
            "مذهله"
          ],
          "difficulty": "easy"
        },
        {
          "key": "bint-al-noor-song",
          "variant": "name-the-song",
          "brief": "«بنت النور» (محمد عبده). نص البطاقة (cardText) حرفيًا: «عقد من الوله منثور». والجواب «بنت النور». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "بنت النور",
            "محمد عبده"
          ],
          "readings": [
            {
              "source": "fnanen.com",
              "url": "https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQE0h50Vjv3L1D9CObZcK3fvvJ211TK2yO1956RSsRr4wMPZE2wZNF7ZeAlVOEUudwaajAyjT0yuwgxepsUyTJvqUaVYWoUmonvRjdnRi1sT9pBqLFclJzgNngn0_QE12z_UUtEHcEcAzvkC8jYNYE22SBiG4BEU4QqPS2B7JFiewTy8SKj-OM_cg9A7rElxdXT0qkyWofNYw8jYhojFYtgGAkny9-zjBy_OFXtKCQ==",
              "quote": "يا بنت النور يا عقد من الوله منثور"
            },
            {
              "source": "wikipedia.org",
              "url": "https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQF-6WqecZt0UMare0CgJKdSqpoj1IS87-WWzl958-iG_DTN-VGnHC6n_j8hKSC9_u_YVfjdaiyuKEK5Z4WJnD3qeFYrQz5wX_cxVkked5E5iM_ezrl7cKYqO49MV1xIPlQznpTq8B99LaXuP0j4PNEzA0ytW2W_Uq8d69QXXI2FRrHdYHmQCcUUj5pjIXMmKUsshavjkETAK0leeCpOOyDp9fawSgsG",
              "quote": "يا بنت النور يا عقدٍ من الوله منثور"
            }
          ],
          "accepted": [
            "بنت النور"
          ],
          "difficulty": "easy"
        },
        {
          "key": "saqi-al-atash-song",
          "variant": "name-the-song",
          "brief": "«ساقي العطش» (عايض). نص البطاقة (cardText) حرفيًا: «شفني من الأحزان ذابل». والجواب «ساقي العطش». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "ساقي العطش",
            "عايض"
          ],
          "readings": [
            {
              "source": "smule.com",
              "url": "https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQE2e-MmiDt6NImzf83KRcnDS7K49UKJiE7KrgK7YIOaC14EEPmMU-UbSIKg0pWUtWV3Nharj9SOsIY2hrRP9wPg5-nrUeIxtT6Z3eF5IPBGq1MZLV2ovR6WTDXinmJ2VtXjSlTBXXk7K1J3KM9NboU4tGf4jR1RMW7350AvwwZM9eXdyWUxPLNS_6Pq_O06s6qObexR3pf3B-CK94DY3foSY3hFnWolG6Lze1C7oF93chIxCwdtqbRuUwPW3OpA-pLh39u8i-GJVdNr-oEIOA==",
              "quote": "يرضيك يا ساقي العطش / شفني من الأحزان ذابل"
            },
            {
              "source": "wneen.com",
              "url": "https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFcqges5wbxrk0rbzs2aM45hL29CQ2Pjz3FXk3h85id2fnzdjzNsFOtlWNunaGtBYAv0I04xMPRN6KQiSJzoHVaLVJsRYuXC4agjwK4HAQ6ZoBlXca2FA==",
              "quote": "يرضيك يا ساقي العطش / شفني من الاحزان ذابل"
            }
          ],
          "accepted": [
            "ساقي العطش"
          ],
          "difficulty": "medium"
        }
      ],
      "capacity": 7
    }
  ]
}
```
