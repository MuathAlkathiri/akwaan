# Scope Knowledge Profile: zaman-al-tayyibin

## Identity / Boundaries
«زمن الطيبين»: classic Arabic طرب across countries, original release 1999 or
earlier. See SCOPE.md for the boundary. Families designed in
`docs/content/scopes/music/zaman-al-tayyibin/ANGLES.md` and approved at Gate 1
(owner, 2026-12-10): angles 1–7 and 9, plus «كم مدة الأغنية؟» for every Music
Scope. Cancelled by the owner: the Bomb «من أي دولة؟» and every question about
an artist's age or death.

## Strong Content Territories
The voice of the singer, the long poetic titles, which singer a song belongs
to, the era a song comes from, and the faces of the singers when they were
young.

## Weak / Boring Territories
Store release years (reissues), compilation album names, composer/lyricist
credits, chart and view counts, anything about an artist's death.

# Zaman Al-Tayyibin Knowledge

## Safe Entity Sets

- Saudi / Hijazi: طلال مداح, محمد عبده (before 2000), عبادي الجوهر (before
  2000), خالد عبدالرحمن (before 2000), عتاب, ابتسام لطفي.
- Gulf / Yemeni: عبدالكريم عبدالقادر (Kuwait), أبو بكر سالم (born in تريم,
  حضرموت).
- Egyptian golden era: أم كلثوم, عبدالحليم حافظ, محمد عبدالوهاب, نجاة الصغيرة.
- Levantine / North African: ميادة الحناوي (Syria), وردة الجزائرية (Algeria).

## Ambiguity and Sources

- The store's year for these songs is a reissue's (Sawah: store 1970, real
  1966). Years come from a source outside the store, or are not asked.
- One song, several recordings (Anta Oumri 15.5 min and a 4.1 min «Belly
  Dance» cut): من أول نغمة and «كم مدة الأغنية؟» use the pinned recording
  only.
- Heritage songs sung by several singers («من بعد مزح ولعب», «جاني الأسمر»)
  are never asked as "who sang it" or in الأغنية الدخيلة.
- Songs with two names carry both in accepted answers (أبعاد = ليلة ليلة).
- Never ask when an artist died, their age at death, their age at all, or how
  they died.

---

## Machine-Readable Family Catalog

الكتلة أدناه هي عوائل سكوب **زمن الطيبين (`music.zaman-al-tayyibin`)** كما اعتمدها المالك في البوابة 1 (2026-12-10). من أول نغمة هنا من قائمة أغاني مثبّتة (`first-note-songs.data.ts`)، لا من أشهر أغاني الفنان في المتجر. القنبلة صورة حقيقية أو بطاقة نصية يرسمها المحرك (D-140 / D-141)، والصوت ممنوع فيها (§25.4). مقاطع الصوت من معاينة المتجر (`audioSource: song-preview`)، وحقوقها استرشادية وليست مُخلاة (D-012).

```akwaan-families
{
  "version": 1,
  "scope": "music.zaman-al-tayyibin",
  "audioSource": "song-preview",
  "families": [
    {
      "familyKey": "song-opening",
      "name": "من أول نغمة: صوت الطرب",
      "description": "أغنية طرب من قائمة أغاني السكوب المثبّتة (كل أغنية مربوطة بتسجيل واحد في المتجر سمعه شخص: صوت المطرب نفسه، استوديو أو إذاعة، لا لايف ولا «Belly Dance» ولا أوركسترا ولا كوفر). المحرك يعطي القائمة والنموذج يختار منها بس. المقطع (أقصاه 15 ثانية) لازم يكون فيه صوت المطرب وهو يغني وما يكون فيه اسم الأغنية مغنّى؛ أغنية ما لها نافذة كذا ما تطلع (SONG_TITLE_IN_CLIP). قبل المزاد تلميح واحد: الفنان، أو الحقبة (العقد) إذا سنة الإصدار الأصلي متحققة من مصدر خارج المتجر، أو لون الأغنية وبلدها («طرب كويتي»). ما فيه تلميح سنة ولا ألبوم لأن المتجر يعطي سنة إعادة الإصدار وألبومات تجميعية. أغنية وحدة لكل مطرب في الدفعة. بس الأغاني المشهورة اللي مقدمتها واضحة ومختلفة من أول ثانيتين. ممنوع مقدمة هادية أو كلام أو صوت جمهور.",
      "playerSolve": "اسمع أقل عدد ثواني تعرف منها صوت المطرب واللحن، وزايد على قد ثقتك.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "MEDIUM",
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
          "key": "icon-artist",
          "name": "أيقونة + الفنان",
          "brief": "ICON: أغنية يعرفها جيل اليوم حتى لو ما عاصرها (أعراس، كوفر حديث، إذاعة). التلميح اسم المطرب."
        },
        {
          "key": "icon-era",
          "name": "أيقونة + الحقبة",
          "brief": "ICON: أغنية يعرفها جيل اليوم. التلميح الحقبة (era) إذا كانت مكتوبة في القائمة، وإلا لون الأغنية وبلدها (other) مثل «طرب حضرمي»."
        },
        {
          "key": "known-artist",
          "name": "سمّيعة + الفنان",
          "brief": "KNOWN: أغنية يعرفها اللي تربّى عليها مع أهله. التلميح اسم المطرب."
        }
      ],
      "capacity": 60
    },
    {
      "familyKey": "voice-mimic",
      "name": "تقليد الطرب",
      "description": "جملة طرب مشهورة أو آهة من أغنية في قائمة السكوب، بصوت المطرب لحاله (مو الكورال ولا الفرقة)، مدتها 4–8 ثوانٍ، ويقلّدها كابتن كل فريق بالتسجيل ويحكم الذكاء الاصطناعي الأقرب (0–100%). الجمل بطيئة ومزخرفة فالتسجيل يسمح بـ8–10 ثوانٍ. النص المرجعي أربع كلمات بالكثير. المحرك يجيب المقطع من معاينة المتجر ويحدد مكانه بالاستماع. بس المقاطع اللي يعرفها الكل، وصوت المغني لحاله وواضح.",
      "playerSolve": "اسمع الجملة وغنّها بنفس اللحن والزخرفة والنَفَس.",
      "modality": "audio",
      "evidenceType": "audio",
      "closestSliderMode": "voice-mimic",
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
          "key": "iconic-hook",
          "name": "المذهب",
          "brief": "المذهب أو الجملة اللي يعرفها الكل من الأغنية، بنوع speech ومدة 4–8 ثوانٍ، بصوت المطرب لحاله",
          "closestSliderMode": "voice-mimic"
        },
        {
          "key": "song-intro",
          "name": "أول جملة مغنّاة",
          "brief": "أول جملة يغنيها المطرب في أغنية مشهورة، بنوع speech ومدة 4–8 ثوانٍ",
          "closestSliderMode": "voice-mimic"
        },
        {
          "key": "vocal-signature",
          "name": "آهة أو «يا ليل»",
          "brief": "آهة طويلة أو «يا ليل يا عين» أو موّال قصير يميّز المطرب، بنوع sound-effect ومدة 4–8 ثوانٍ",
          "closestSliderMode": "voice-mimic"
        }
      ],
      "capacity": 40
    },
    {
      "familyKey": "release-year",
      "name": "على خط الزمن",
      "description": "سنة الإصدار الأصلي لأغنية طرب مشهورة (أول إذاعة أو فيلم أو أسطوانة أو كاسيت) على مسطرة سنوات 1940–2000 (displayFormat calendar-year). السنة لازم تكون من مصدر خارج المتجر ومتفق عليها؛ سنة المتجر ممنوعة لأنها غالبًا سنة إعادة إصدار. إذا الأغنية نزلت في فيلم أو حفلة، السؤال يذكر ذلك. ما فيه سؤال عن سنة وفاة فنان أو عمره أبد. بس الأغاني اللي لها ذكرى عند الناس: ضربة موسم أو أغنية مناسبة أو أغنية مسلسل.",
      "playerSolve": "ثبّت الحقبة من المطرب وأسلوب الأغنية (زمن الأبيض والأسود، الإذاعة، الكاسيت)، وبعدها ضيّق.",
      "modality": "text",
      "evidenceType": "none",
      "closestSliderMode": "numeric-references",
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
          "key": "song-year",
          "status": "paused",
          "pausedReason": "قرار المالك 2026-12-31: سؤال السنة بدون صوت انرفض. الباقي «متى نزلت؟» والأغنية شغالة.",
          "name": "سنة الأغنية",
          "brief": "سنة الإصدار الأصلي لأغنية واحدة، من مصدر خارج المتجر، على مسطرة 1940–2000",
          "closestSliderMode": "numeric-references"
        },
        {
          "key": "song-year-by-ear",
          "name": "سنة الأغنية بصوتها",
          "brief": "تشتغل الأغنية نفسها، والفريق يخمّن سنة نزولها. السنة الأصلية مؤكدة من مصدر غير المتجر، والمحرك يكتب السؤال والجواب",
          "evidenceType": "audio",
          "closestSliderMode": "numeric-range",
          "prompt": "بأي سنة نزلت؟"
        }
      ],
      "capacity": 60
    },
    {
      "familyKey": "era-timeline",
      "name": "وين تقع على الخط؟",
      "description": "موضع أغنية مشهورة من زمن الطيبين على خط زمني بين أغنيتين أيقونيتين من نفس السكوب، بدون أي أرقام أو سنوات في السؤال: «وين تقع أغنية [X] بين [أغنية قديمة أيقونية] و[أغنية حديثة أيقونية]؟». المرساتان يعرفهما الكل ومتباعدتان بسنين كثيرة، وأغنية المطلوبة سنة نزولها ثابتة ومتفق عليها (أول إصدار، مو إعادة توزيع) وتقع بينهما بوضوح وبعيد عن منتصف الخط. ممنوع ذكر أي سنة أو رقم، وممنوع صياغة «قبل/بعد مباشرة»، وممنوع مرساتين بينهما أقل من 8 أغاني معروفة (D-134). السؤال: «وين تقع «X» بين «A» و«B»؟». بس الأغاني اللي لها ذكرى عند الناس.",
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
      "status": "paused",
      "pausedReason": "قرار المالك 2026-12-31: «وين صدرت الأغنية بين الأغنيتين» غامض وما ينفهم. عوائل الصوت بداله.",
      "variants": [
        {
          "key": "between-songs",
          "name": "بين أغنيتين",
          "brief": "موضع أغنية مشهورة بين أغنية قديمة أيقونية وأغنية حديثة أيقونية من السكوب",
          "closestSliderMode": "between-anchors"
        }
      ],
      "capacity": 100,
      "bank": [
        {
          "key": "et-zt-enta-omri-1964",
          "prompt": "وين تقع «أنت عمري» بين «جبار» و«بتونس بيك»؟",
          "brief": "صدرت أغنية «أنت عمري» لأم كلثوم عام 1964 بين «جبار» (1963) و«بتونس بيك» (1992).",
          "subject": [
            "أنت عمري",
            "أم كلثوم"
          ],
          "correctValue": 1964,
          "slider": {
            "mode": "between-anchors",
            "min": 1963,
            "max": 1992,
            "step": 1,
            "leftAnchor": "جبار — عبدالحليم حافظ",
            "rightAnchor": "بتونس بيك — وردة"
          },
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "quote": "صدرت أغنية «جبار» لعبدالحليم حافظ عام 1963."
            },
            {
              "source": "ar.wikipedia.org",
              "quote": "صدرت أغنية «بتونس بيك» لوردة الجزائرية عام 1992."
            },
            {
              "source": "ar.wikipedia.org",
              "quote": "غُنيت «أنت عمري» لأم كلثوم لأول مرة في فبراير 1964."
            }
          ],
          "difficulty": "medium",
          "variant": "between-songs"
        },
        {
          "key": "et-zt-al-atlal-1966",
          "prompt": "وين تقع «الأطلال» بين «جبار» و«بتونس بيك»؟",
          "brief": "صدرت قصيدة «الأطلال» لأم كلثوم عام 1966 بين «جبار» (1963) و«بتونس بيك» (1992).",
          "subject": [
            "الأطلال",
            "أم كلثوم"
          ],
          "correctValue": 1966,
          "slider": {
            "mode": "between-anchors",
            "min": 1963,
            "max": 1992,
            "step": 1,
            "leftAnchor": "جبار — عبدالحليم حافظ",
            "rightAnchor": "بتونس بيك — وردة"
          },
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "quote": "صدرت أغنية «جبار» لعبدالحليم حافظ عام 1963."
            },
            {
              "source": "ar.wikipedia.org",
              "quote": "صدرت أغنية «بتونس بيك» لوردة الجزائرية عام 1992."
            },
            {
              "source": "ar.wikipedia.org",
              "quote": "غُنيت «الأطلال» لأم كلثوم لأول مرة في مايو 1966."
            }
          ],
          "difficulty": "medium",
          "variant": "between-songs"
        },
        {
          "key": "et-zt-zay-elhawa-1970",
          "prompt": "وين تقع «زي الهوى» بين «جبار» و«بتونس بيك»؟",
          "brief": "صدرت أغنية «زي الهوى» لعبدالحليم حافظ عام 1970 بين «جبار» (1963) و«بتونس بيك» (1992).",
          "subject": [
            "زي الهوى",
            "عبدالحليم حافظ"
          ],
          "correctValue": 1970,
          "slider": {
            "mode": "between-anchors",
            "min": 1963,
            "max": 1992,
            "step": 1,
            "leftAnchor": "جبار — عبدالحليم حافظ",
            "rightAnchor": "بتونس بيك — وردة"
          },
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "quote": "صدرت أغنية «جبار» لعبدالحليم حافظ عام 1963."
            },
            {
              "source": "ar.wikipedia.org",
              "quote": "صدرت أغنية «بتونس بيك» لوردة الجزائرية عام 1992."
            },
            {
              "source": "ar.wikipedia.org",
              "quote": "قُدمت أغنية «زي الهوى» لعبدالحليم حافظ عام 1970."
            }
          ],
          "difficulty": "easy",
          "variant": "between-songs"
        },
        {
          "key": "et-zt-maqadeer-1973",
          "prompt": "وين تقع «مقادير» بين «جبار» و«بتونس بيك»؟",
          "brief": "صدرت أغنية «مقادير» لطلال مداح عام 1973 بين «جبار» (1963) و«بتونس بيك» (1992).",
          "subject": [
            "مقادير",
            "طلال مداح"
          ],
          "correctValue": 1973,
          "slider": {
            "mode": "between-anchors",
            "min": 1963,
            "max": 1992,
            "step": 1,
            "leftAnchor": "جبار — عبدالحليم حافظ",
            "rightAnchor": "بتونس بيك — وردة"
          },
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "quote": "صدرت أغنية «جبار» لعبدالحليم حافظ عام 1963."
            },
            {
              "source": "ar.wikipedia.org",
              "quote": "صدرت أغنية «بتونس بيك» لوردة الجزائرية عام 1992."
            },
            {
              "source": "ar.wikipedia.org",
              "quote": "صدرت أغنية «مقادير» لطلال مداح عام 1973."
            }
          ],
          "difficulty": "easy",
          "variant": "between-songs"
        }
      ]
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
      "pausedReason": "Owner review 2026-12-26: ثواني الأغنية رقم ما يعرفه أحد.",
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
      "familyKey": "odd-song-out",
      "name": "الأغنية الدخيلة",
      "description": "أربع أغاني طرب، ثلاث منها تجمعها صفة (نفس المطرب، نفس البلد، أو قبل 2000) ووحدة لا، واللاعب يطلع الدخيلة. الدخيلة من نفس الجو: زميل من نفس البلد ونفس الحقبة، أو بلد لهجته قريبة. كل أغنية من الأربع لها مطرب واحد معروف؛ أغاني التراث اللي غنّاها أكثر من واحد ما تدخل.",
      "playerSolve": "اجمع الأغاني اللي لنفس المطرب أو البلد أو الزمن، وبتبان الدخيلة.",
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
          "key": "not-by-artist",
          "name": "مو لهالمطرب",
          "brief": "اسم المطرب في السؤال والخيارات أربع أغاني، وحدة منها لزميل من نفس البلد ونفس الحقبة"
        },
        {
          "key": "not-from-country",
          "name": "مو من هالبلد",
          "brief": "«وحدة من هالأغاني مو سعودية»: الدخيلة من بلد لهجته قريبة (الكويت مع السعودية)"
        },
        {
          "key": "not-from-era",
          "name": "مو من زمن الطيبين",
          "brief": "ثلاث أغاني لمطرب قبل 2000 ووحدة له بعد 2000 كتضاد بس، وسنوات الأربع متحققة"
        }
      ],
      "capacity": 40
    },
    {
      "familyKey": "song-artist",
      "name": "مين غنّاها؟",
      "description": "أغنية طرب مشهورة واللاعب يختار مطربها من 4 أصوات من نفس الجيل. الأغنية لها مطرب واحد بلا خلاف (ما تنسأل «جاني الأسمر» ولا «من بعد مزح ولعب» ولا أي أغنية تراث غنّاها أكثر من واحد). صيغة العنوان (مذكر أو مؤنث) ما تكشف الجواب.",
      "playerSolve": "تذكّر صوت الأغنية ومين يغنيها، أو استبعد بلهجة العنوان.",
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
      "status": "paused",
      "pausedReason": "قرار المالك 2026-12-31: أسئلة الأغاني لازم يكون فيها صوت، وهذي نص بس. الصوت في «وين الأغنية؟» و«الدخيل».",
      "variants": [
        {
          "key": "cross-country",
          "name": "مطربين من بلدان مختلفة",
          "brief": "اسم الأغنية في السؤال والخيارات أربعة مطربين من بلدان مختلفة: لهجة العنوان تقرّب للجواب"
        },
        {
          "key": "same-country",
          "name": "مطربين من نفس البلد",
          "brief": "اسم الأغنية في السؤال والخيارات أربعة مطربين من نفس البلد ونفس الجنس: الذاكرة بس"
        },
        {
          "key": "artist-to-song",
          "name": "أي أغنية له؟",
          "brief": "اسم المطرب في السؤال والخيارات أربع أغاني، ثلاث منها لزملاء من نفس الجيل"
        }
      ],
      "capacity": 50,
      "bank": [
        {
          "key": "zt-omkalthoum-enta-omri",
          "variant": "cross-country",
          "prompt": "مين غنّت أغنية «أنت عمري»؟",
          "brief": "«أنت عمري» من أشهر روائع أم كلثوم وأول لقاء فني لها مع محمد عبدالوهاب عام 1964.",
          "subject": [
            "أنت عمري",
            "أم كلثوم"
          ],
          "options": [
            "أم كلثوم",
            "وردة الجزائرية",
            "فيروز",
            "فايزة أحمد"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A3%D9%86%D8%AA_%D8%B9%D9%85%D8%B1%D9%8A_(%D8%A3%D8%BA%D9%86%D9%8A%D8%A9)",
              "quote": "«أنت عمري» أغنية لأم كلثوم من ألحان محمد عبدالوهاب (فبراير 1964)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "zt-omkalthoum-al-atlal",
          "variant": "cross-country",
          "prompt": "مين غنّت قصيدة «الأطلال»؟",
          "brief": "«الأطلال» من أعظم قصائد أم كلثوم من شعر إبراهيم ناجي وألحان رياض السنباطي (1966).",
          "subject": [
            "الأطلال",
            "أم كلثوم"
          ],
          "options": [
            "أم كلثوم",
            "نجاة الصغيرة",
            "وردة الجزائرية",
            "شادية"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A7%D9%84%D8%A3%D8%B7%D9%84%D8%A7%D9%84_(%D8%A3%D8%BA%D9%86%D9%8A%D8%A9)",
              "quote": "«الأطلال» قصيدة غنّتها أم كلثوم لأول مرة في مايو 1966."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "zt-omkalthoum-sirat-alhob",
          "variant": "cross-country",
          "prompt": "مين غنّت أغنية «سيرة الحب»؟",
          "brief": "«سيرة الحب» من روائع أم كلثوم من ألحان بليغ حمدي (1964).",
          "subject": [
            "سيرة الحب",
            "أم كلثوم"
          ],
          "options": [
            "أم كلثوم",
            "وردة الجزائرية",
            "فايزة أحمد",
            "نجاة الصغيرة"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B3%D9%8A%D8%B1%D8%A9_%D8%A7%D9%84%D8%AD%D8%A8",
              "quote": "«سيرة الحب» أغنية أم كلثوم من ألحان بليغ حمدي (1964)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "zt-halim-jabbar",
          "variant": "cross-country",
          "prompt": "مين غنّى أغنية «جبار»؟",
          "brief": "«جبار» من أشهر أغاني عبدالحليم حافظ من ألحان محمد الموجي.",
          "subject": [
            "جبار",
            "عبدالحليم حافظ"
          ],
          "options": [
            "عبدالحليم حافظ",
            "فريد الأطرش",
            "صباح فخري",
            "طلال مداح"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B9%D8%A8%D8%AF_%D8%A7%D9%84%D8%AD%D9%84%D9%8A%D9%85_%D8%AD%D8%A7%D9%81%D8%B8",
              "quote": "«جبار» من أشهر أغاني العندليب عبدالحليم حافظ."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "zt-halim-zay-elhawa",
          "variant": "cross-country",
          "prompt": "مين غنّى أغنية «زي الهوى»؟",
          "brief": "«زي الهوى» من روائع عبدالحليم حافظ من ألحان بليغ حمدي (1970).",
          "subject": [
            "زي الهوى",
            "عبدالحليم حافظ"
          ],
          "options": [
            "عبدالحليم حافظ",
            "فريد الأطرش",
            "محمد عبدالوهاب",
            "هاني شاكر"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B2%D9%8A_%D8%A7%D9%84%D9%87%D9%88%D9%89_(%D8%A3%D8%BA%D9%86%D9%8A%D8%A9)",
              "quote": "«زي الهوى» غنّاها عبدالحليم حافظ عام 1970."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "zt-halim-qariat-elfinjan",
          "variant": "cross-country",
          "prompt": "مين غنّى قصيدة «قارئة الفنجان»؟",
          "brief": "«قارئة الفنجان» آخر روائع عبدالحليم حافظ من شعر نزار قباني وألحان محمد الموجي (1976).",
          "subject": [
            "قارئة الفنجان",
            "عبدالحليم حافظ"
          ],
          "options": [
            "عبدالحليم حافظ",
            "فريد الأطرش",
            "ناظم الغزالي",
            "صباح فخري"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%82%D8%A7%D8%B1%D8%A6%D8%A9_%D8%A7%D9%84%D9%81%D9%86%D8%AC%D8%A7%D9%86_(%D8%A3%D8%BA%D9%86%D9%8A%D8%A9)",
              "quote": "«قارئة الفنجان» أغنية عبدالحليم حافظ (1976)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "zt-halim-sawah",
          "variant": "cross-country",
          "prompt": "مين غنّى أغنية «سواح»؟",
          "brief": "«سواح» من أشهر أغاني عبدالحليم حافظ من ألحان بليغ حمدي (1966).",
          "subject": [
            "سواح",
            "عبدالحليم حافظ"
          ],
          "options": [
            "عبدالحليم حافظ",
            "فريد الأطرش",
            "أبو بكر سالم",
            "طلال مداح"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B3%D9%88%D8%A7%D8%AD_(%D8%A3%D8%BA%D9%86%D9%8A%D8%A9)",
              "quote": "«سواح» أغنية عبدالحليم حافظ من ألحان بليغ حمدي."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "zt-farid-ya-zahra",
          "variant": "cross-country",
          "prompt": "مين غنّى أغنية «يا زهرة في خيالي»؟",
          "brief": "«يا زهرة في خيالي» من أشهر أغاني الموسيقار فريد الأطرش.",
          "subject": [
            "يا زهرة في خيالي",
            "فريد الأطرش"
          ],
          "options": [
            "فريد الأطرش",
            "عبدالحليم حافظ",
            "محمد عبدالوهاب",
            "صباح فخري"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%81%D8%B1%D9%8A%D8%AF_%D8%A7%D9%84%D8%A3%D8%B7%D8%B1%D8%B4",
              "quote": "«يا زهرة في خيالي» من روائع فريد الأطرش."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "zt-farid-alrabi",
          "variant": "cross-country",
          "prompt": "مين غنّى أغنية «الربيع»؟",
          "brief": "«الربيع» من أعظم أغاني فريد الأطرش الطربية (1949).",
          "subject": [
            "الربيع",
            "فريد الأطرش"
          ],
          "options": [
            "فريد الأطرش",
            "عبدالحليم حافظ",
            "ناظم الغزالي",
            "محمد عبدالوهاب"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%81%D8%B1%D9%8A%D8%AF_%D8%A7%D9%84%D8%A3%D8%B7%D8%B1%D8%B4",
              "quote": "«الربيع» من أشهر ألحان وغناء فريد الأطرش."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "zt-warda-batwanes-beek",
          "variant": "cross-country",
          "prompt": "مين غنّت أغنية «بتونس بيك»؟",
          "brief": "«بتونس بيك» من أشهر أغاني وردة الجزائرية من ألحان صلاح الشرنوبي (1992).",
          "subject": [
            "بتونس بيك",
            "وردة الجزائرية"
          ],
          "options": [
            "وردة الجزائرية",
            "أم كلثوم",
            "ميادة الحناوي",
            "شادية"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A8%D8%AA%D9%88%D9%86%D8%B3_%D8%A8%D9%8A%D9%83",
              "quote": "«بتونس بيك» أغنية وردة الجزائرية صدرت عام 1992."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "zt-warda-fi-youm-w-leila",
          "variant": "cross-country",
          "prompt": "مين غنّت أغنية «في يوم وليلة»؟",
          "brief": "«في يوم وليلة» من أشهر روائع وردة الجزائرية من ألحان محمد عبدالوهاب (1978).",
          "subject": [
            "في يوم وليلة",
            "وردة الجزائرية"
          ],
          "options": [
            "وردة الجزائرية",
            "أم كلثوم",
            "نجاة الصغيرة",
            "فايزة أحمد"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%88%D8%B1%D8%AF%D8%A9_%D8%A7%D9%84%D8%AC%D8%B2%D8%A7%D8%A6%D8%B1%D9%8A%D8%A9",
              "quote": "«في يوم وليلة» لوردة الجزائرية من ألحان محمد عبدالوهاب."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "zt-talal-maqadeer",
          "variant": "cross-country",
          "prompt": "مين غنّى أغنية «مقادير»؟",
          "brief": "«مقادير» من أشهر كلاسيكيات صوت الأرض طلال مداح (1973).",
          "subject": [
            "مقادير",
            "طلال مداح"
          ],
          "options": [
            "طلال مداح",
            "أبو بكر سالم",
            "عبدالكريم عبدالقادر",
            "عوض الدوخي"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B7%D9%84%D8%A7%D9%84_%D9%85%D8%AF%D8%A7%D8%AD",
              "quote": "«مقادير» من أشهر أغاني طلال مداح (1973)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "zt-talal-zaman-alsamt",
          "variant": "cross-country",
          "prompt": "مين غنّى أغنية «زمان الصمت»؟",
          "brief": "«زمان الصمت» من روائع طلال مداح الخالدة.",
          "subject": [
            "زمان الصمت",
            "طلال مداح"
          ],
          "options": [
            "طلال مداح",
            "أبو بكر سالم",
            "عبدالحليم حافظ",
            "عبدالكريم عبدالقادر"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B7%D9%84%D8%A7%D9%84_%D9%85%D8%AF%D8%A7%D8%AD",
              "quote": "«زمان الصمت» من أشهر كلاسيكيات طلال مداح."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "zt-abubakr-sir-hobbi",
          "variant": "cross-country",
          "prompt": "مين غنّى أغنية «سر حبي»؟",
          "brief": "«سر حبي» من أشهر روائع الفنان الكبير أبو بكر سالم بالفقيه.",
          "subject": [
            "سر حبي",
            "أبو بكر سالم"
          ],
          "options": [
            "أبو بكر سالم",
            "طلال مداح",
            "عبدالكريم عبدالقادر",
            "عوض الدوخي"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A3%D8%A8%D9%88_%D8%A8%D9%83%D8%B1_%D8%B3%D8%A7%D9%84%D9%85",
              "quote": "«سر حبي» من أشهر أغاني أبو بكر سالم."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "zt-abubakr-ya-zariin",
          "variant": "cross-country",
          "prompt": "مين غنّى أغنية «يا زارعين العنب»؟",
          "brief": "«يا زارعين العنب» من كلاسيكيات أبو بكر سالم الشهيرة.",
          "subject": [
            "يا زارعين العنب",
            "أبو بكر سالم"
          ],
          "options": [
            "أبو بكر سالم",
            "طلال مداح",
            "صباح فخري",
            "ناظم الغزالي"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A3%D8%A8%D9%88_%D8%A8%D9%83%D8%B1_%D8%B3%D8%A7%D9%84%D9%85",
              "quote": "«يا زارعين العنب» من أشهر أغاني أبو بكر سالم."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "zt-najet-oyoun-alqalb",
          "variant": "cross-country",
          "prompt": "مين غنّت أغنية «عيون القلب»؟",
          "brief": "«عيون القلب» من أشهر أغاني نجاة الصغيرة من ألحان محمد الموجي.",
          "subject": [
            "عيون القلب",
            "نجاة الصغيرة"
          ],
          "options": [
            "نجاة الصغيرة",
            "وردة الجزائرية",
            "فايزة أحمد",
            "شادية"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%86%D8%AC%D8%A7%D8%A9_%D8%A7%D9%84%D8%B5%D8%BA%D9%8A%D8%B1%D8%A9",
              "quote": "«عيون القلب» من أشهر أغاني نجاة الصغيرة."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "zt-faiza-set-alhabayeb",
          "variant": "cross-country",
          "prompt": "مين غنّت أغنية «ست الحبايب»؟",
          "brief": "«ست الحبايب» أشهر أغنية عربية عن الأم، غنّتها فايزة أحمد من ألحان محمد عبدالوهاب.",
          "subject": [
            "ست الحبايب",
            "فايزة أحمد"
          ],
          "options": [
            "فايزة أحمد",
            "شادية",
            "نجاة الصغيرة",
            "وردة الجزائرية"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B3%D8%AA_%D8%A7%D9%84%D8%AD%D8%A8%D8%A7%D9%8A%D8%A8",
              "quote": "«ست الحبايب» غناء فايزة أحمد وألحان محمد عبدالوهاب."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "zt-shadia-ya-habibti-ya-masr",
          "variant": "cross-country",
          "prompt": "مين غنّت أغنية «يا حبيبتي يا مصر»؟",
          "brief": "«يا حبيبتي يا مصر» من أشهر الأغاني الوطنية التي غنّتها شادية من ألحان بليغ حمدي.",
          "subject": [
            "يا حبيبتي يا مصر",
            "شادية"
          ],
          "options": [
            "شادية",
            "فايزة أحمد",
            "نجاة الصغيرة",
            "أم كلثوم"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B4%D8%A7%D8%AF%D9%8A%D8%A9",
              "quote": "«يا حبيبتي يا مصر» غنّتها الفنانة شادية."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "zt-mayada-ana-baashaqak",
          "variant": "cross-country",
          "prompt": "مين غنّت أغنية «أنا بعشقك»؟",
          "brief": "«أنا بعشقك» من أشهر أغاني ميادة الحناوي من ألحان بليغ حمدي.",
          "subject": [
            "أنا بعشقك",
            "ميادة الحناوي"
          ],
          "options": [
            "ميادة الحناوي",
            "وردة الجزائرية",
            "فايزة أحمد",
            "نجاة الصغيرة"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%85%D9%8A%D8%A7%D8%AF%D8%A9_%D8%A7%D9%84%D8%AD%D9%86%D8%A7%D9%88%D9%8A",
              "quote": "«أنا بعشقك» من أشهر أغاني ميادة الحناوي."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "zt-abdulkarim-ghareeb",
          "variant": "cross-country",
          "prompt": "مين غنّى أغنية «غريب»؟",
          "brief": "«غريب» من أشهر كلاسيكيات الصوت الجريح عبدالكريم عبدالقادر.",
          "subject": [
            "غريب",
            "عبدالكريم عبدالقادر"
          ],
          "options": [
            "عبدالكريم عبدالقادر",
            "طلال مداح",
            "أبو بكر سالم",
            "عوض الدوخي"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B9%D8%A8%D8%AF_%D8%A7%D9%84%D9%83%D8%B1%D9%8A%D9%85_%D8%B9%D8%A8%D8%AF_%D8%A7%D9%84%D9%82%D8%A7%D8%AF%D8%B1",
              "quote": "«غريب» من أشهر أغاني الفنان الكويتي عبدالكريم عبدالقادر."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "zt-abdulkarim-mahal-altayeb",
          "variant": "cross-country",
          "prompt": "مين غنّى أغنية «محال»؟",
          "brief": "«محال» من كلاسيكيات عبدالكريم عبدالقادر الخليجية.",
          "subject": [
            "محال",
            "عبدالكريم عبدالقادر"
          ],
          "options": [
            "عبدالكريم عبدالقادر",
            "طلال مداح",
            "أبو بكر سالم",
            "ناظم الغزالي"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B9%D8%A8%D8%AF_%D8%A7%D9%84%D9%83%D8%B1%D9%8A%D9%85_%D8%B9%D8%A8%D8%AF_%D8%A7%D9%84%D9%82%D8%A7%D8%AF%D8%B1",
              "quote": "«محال» من أبرز كلاسيكيات عبدالكريم عبدالقادر."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "zt-awad-aldoukhi-sawti-alsari",
          "variant": "cross-country",
          "prompt": "مين غنّى الأغنية الكويتية الكلاسيكية «صوت السهارى»؟",
          "brief": "«صوت السهارى» من أشهر كلاسيكيات الفنان الكويتي الراحل عوض الدوخي.",
          "subject": [
            "صوت السهارى",
            "عوض الدوخي"
          ],
          "options": [
            "عوض الدوخي",
            "عبدالكريم عبدالقادر",
            "أبو بكر سالم",
            "طلال مداح"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B9%D9%88%D8%B6_%D8%A7%D9%84%D8%AF%D9%88%D8%AE%D9%8A",
              "quote": "«صوت السهارى» من أشهر أغاني عوض الدوخي."
            }
          ],
          "difficulty": "hard"
        },
        {
          "key": "zt-artist-to-song-omkalthoum",
          "variant": "artist-to-song",
          "prompt": "أي وحدة من هالأغاني غنّتها أم كلثوم؟",
          "brief": "«فات الميعاد» من روائع أم كلثوم، بينما «بتونس بيك» لوردة و«عيون القلب» لنجاة الصغيرة و«ست الحبايب» لفايزة أحمد.",
          "subject": [
            "فات الميعاد",
            "أم كلثوم"
          ],
          "options": [
            "فات الميعاد",
            "بتونس بيك",
            "عيون القلب",
            "ست الحبايب"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%81%D8%A7%D8%AA_%D8%A7%D9%84%D9%85%D9%8A%D8%B9%D8%A7%D8%AF",
              "quote": "«فات الميعاد» أغنية أم كلثوم من ألحان بليغ حمدي (1967)."
            }
          ],
          "difficulty": "easy"
        }
      ]
    },
    {
      "familyKey": "title-completion",
      "name": "كمّل اسم الأغنية",
      "description": "عنوان أغنية طرب ناقص كلمة، واللاعب يختار الكلمة من 4 خيارات. العنوان 3 كلمات أو أكثر وله صيغة وحدة متفق عليها (ما ينسأل «أبعاد/ليلة ليلة» ولا «على حسب وداد» اللي تنكتب أحيانًا بدون «قلبي»). عنوان الأغنية فقط وليس كلماتها. الخيارات الغلط على وزن العنوان ولهجته. الكلمة الناقصة لازم تلخبط: فيه كلمتين على الأقل تركب في العنوان. ممنوع عنوان يعرفه الكل من أول كلمة.",
      "playerSolve": "غنّ العنوان في راسك وكمّله، أو استبعد اللي ما يركب على وزنه.",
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
      "status": "paused",
      "pausedReason": "قرار المالك 2026-12-31: أسئلة الأغاني لازم يكون فيها صوت، وتكملة العنوان نص بس.",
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
        },
        {
          "key": "complete-middle-word",
          "name": "كلمة من النص",
          "brief": "عنوان من 4 كلمات أو أكثر ناقص كلمة من وسطه"
        }
      ],
      "capacity": 40,
      "bank": [
        {
          "key": "tc-zt-omkalthoum-fat-almiad",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية أم كلثوم: «فات ...»",
          "brief": "«فات الميعاد» من روائع أم كلثوم (1967).",
          "subject": [
            "فات الميعاد",
            "أم كلثوم"
          ],
          "options": [
            "الميعاد",
            "الزمان",
            "الأوان",
            "القطار"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%81%D8%A7%D8%AA_%D8%A7%D9%84%D9%85%D9%8A%D8%B9%D8%A7%D8%AF",
              "quote": "«فات الميعاد» لأم كلثوم (1967)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-zt-omkalthoum-sirat",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية أم كلثوم: «سيرة ...»",
          "brief": "«سيرة الحب» من روائع أم كلثوم (1964).",
          "subject": [
            "سيرة الحب",
            "أم كلثوم"
          ],
          "options": [
            "الحب",
            "الشوق",
            "العمر",
            "الليل"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B3%D9%8A%D8%B1%D8%A9_%D8%A7%D9%84%D8%AD%D8%A8",
              "quote": "«سيرة الحب» لأم كلثوم (1964)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-zt-halim-zay-elhawa",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية عبدالحليم حافظ: «زي ...»",
          "brief": "«زي الهوى» من روائع عبدالحليم حافظ (1970).",
          "subject": [
            "زي الهوى",
            "عبدالحليم حافظ"
          ],
          "options": [
            "الهوى",
            "القمر",
            "المطر",
            "الندى"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B2%D9%8A_%D8%A7%D9%84%D9%87%D9%88%D9%89_(%D8%A3%D8%BA%D9%86%D9%8A%D8%A9)",
              "quote": "«زي الهوى» لعبدالحليم حافظ (1970)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-zt-halim-qariat",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان قصيدة عبدالحليم حافظ: «قارئة ...»",
          "brief": "«قارئة الفنجان» من أشهر أغاني عبدالحليم حافظ (1976).",
          "subject": [
            "قارئة الفنجان",
            "عبدالحليم حافظ"
          ],
          "options": [
            "الفنجان",
            "الكف",
            "الطالع",
            "العيون"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%82%D8%A7%D8%B1%D8%A6%D8%A9_%D8%A7%D9%84%D9%81%D9%86%D8%AC%D8%A7%D9%86_(%D8%A3%D8%BA%D9%86%D9%8A%D8%A9)",
              "quote": "«قارئة الفنجان» لعبدالحليم حافظ (1976)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-zt-warda-batwanes",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية وردة: «بتونس ...»",
          "brief": "«بتونس بيك» من أشهر أغاني وردة الجزائرية (1992).",
          "subject": [
            "بتونس بيك",
            "وردة الجزائرية"
          ],
          "options": [
            "بيك",
            "فيك",
            "معاك",
            "عشانك"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A8%D8%AA%D9%88%D9%86%D8%B3_%D8%A8%D9%8A%D9%83",
              "quote": "«بتونس بيك» لوردة الجزائرية (1992)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-zt-warda-fi-youm",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية وردة: «في يوم ...»",
          "brief": "«في يوم وليلة» من روائع وردة الجزائرية.",
          "subject": [
            "في يوم وليلة",
            "وردة الجزائرية"
          ],
          "options": [
            "وليلة",
            "وساعة",
            "وعام",
            "ولحظة"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%88%D8%B1%D8%AF%D8%A9_%D8%A7%D9%84%D8%AC%D8%B2%D8%A7%D8%A6%D8%B1%D9%8A%D8%A9",
              "quote": "«في يوم وليلة» لوردة الجزائرية."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-zt-talal-zaman",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية طلال مداح: «زمان ...»",
          "brief": "«زمان الصمت» من روائع طلال مداح.",
          "subject": [
            "زمان الصمت",
            "طلال مداح"
          ],
          "options": [
            "الصمت",
            "الوصل",
            "الشوق",
            "الحب"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B7%D9%84%D8%A7%D9%84_%D9%85%D8%AF%D8%A7%D8%AD",
              "quote": "«زمان الصمت» لطلال مداح."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-zt-abubakr-sir-hobbi",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية أبو بكر سالم: «سر ...»",
          "brief": "«سر حبي» من أشهر كلاسيكيات أبو بكر سالم.",
          "subject": [
            "سر حبي",
            "أبو بكر سالم"
          ],
          "options": [
            "حبي",
            "قلبي",
            "شوقي",
            "عمري"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A3%D8%A8%D9%88_%D8%A8%D9%83%D8%B1_%D8%B3%D8%A7%D9%84%D9%85",
              "quote": "«سر حبي» لأبو بكر سالم."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-zt-abubakr-ya-zariin",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية أبو بكر سالم: «يا زارعين ...»",
          "brief": "«يا زارعين العنب» من كلاسيكيات أبو بكر سالم.",
          "subject": [
            "يا زارعين العنب",
            "أبو بكر سالم"
          ],
          "options": [
            "العنب",
            "الورد",
            "النخل",
            "الرمان"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A3%D8%A8%D9%88_%D8%A8%D9%83%D8%B1_%D8%B3%D8%A7%D9%84%D9%85",
              "quote": "«يا زارعين العنب» لأبو بكر سالم."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-zt-faiza-set",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية فايزة أحمد: «ست ...»",
          "brief": "«ست الحبايب» أشهر أغنية عن الأم بصوت فايزة أحمد.",
          "subject": [
            "ست الحبايب",
            "فايزة أحمد"
          ],
          "options": [
            "الحبايب",
            "القلوب",
            "الدنيا",
            "الكلام"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B3%D8%AA_%D8%A7%D9%84%D8%AD%D8%A8%D8%A7%D9%8A%D8%A8",
              "quote": "«ست الحبايب» لفايزة أحمد."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-zt-najet-oyoun",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية نجاة الصغيرة: «عيون ...»",
          "brief": "«عيون القلب» من أشهر أغاني نجاة الصغيرة.",
          "subject": [
            "عيون القلب",
            "نجاة الصغيرة"
          ],
          "options": [
            "القلب",
            "الليل",
            "الشوق",
            "القمر"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%86%D8%AC%D8%A7%D8%A9_%D8%A7%D9%84%D8%B5%D8%BA%D9%8A%D8%B1%D8%A9",
              "quote": "«عيون القلب» لنجاة الصغيرة."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-zt-farid-ya-zahra",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية فريد الأطرش: «يا زهرة في ...»",
          "brief": "«يا زهرة في خيالي» من روائع فريد الأطرش.",
          "subject": [
            "يا زهرة في خيالي",
            "فريد الأطرش"
          ],
          "options": [
            "خيالي",
            "بستاني",
            "زماني",
            "أحلامي"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%81%D8%B1%D9%8A%D8%AF_%D8%A7%D9%84%D8%A3%D8%B7%D8%B1%D8%B4",
              "quote": "«يا زهرة في خيالي» لفريد الأطرش."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-zt-mayada-ana",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية ميادة الحناوي: «أنا ...»",
          "brief": "«أنا بعشقك» من أشهر أغاني ميادة الحناوي.",
          "subject": [
            "أنا بعشقك",
            "ميادة الحناوي"
          ],
          "options": [
            "بعشقك",
            "بحبك",
            "بشتاقلك",
            "فداك"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%85%D9%8A%D8%A7%D8%AF%D8%A9_%D8%A7%D9%84%D8%AD%D9%86%D8%A7%D9%88%D9%8A",
              "quote": "«أنا بعشقك» لميادة الحناوي."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-zt-awad-sawt",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية عوض الدوخي: «صوت ...»",
          "brief": "«صوت السهارى» من أشهر كلاسيكيات عوض الدوخي.",
          "subject": [
            "صوت السهارى",
            "عوض الدوخي"
          ],
          "options": [
            "السهارى",
            "الليالي",
            "البحارة",
            "المنارة"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B9%D9%88%D8%B6_%D8%A7%D9%84%D8%AF%D9%88%D8%AE%D9%8A",
              "quote": "«صوت السهارى» لعوض الدوخي."
            }
          ],
          "difficulty": "medium"
        }
      ]
    },
    {
      "familyKey": "artist-origin",
      "name": "من وين الفنان؟",
      "description": "مطرب من السكوب واللاعب يختار بلده أو مكان ولادته من 4 خيارات. السكوب يجمع أكثر من دولة فالشك حقيقي (ميادة الحناوي سورية وأغانيها بالمصري؛ عبدالكريم عبدالقادر كويتي). ما ينسأل عن وردة الجزائرية (اسمها فيه الجواب)، ولا تنسأل جنسية مطرب فيها خلاف (أبو بكر سالم يُسأل عن مكان ولادته بس). ما فيه سؤال عن عمر أو وفاة.",
      "playerSolve": "تذكّر لهجة المطرب في أغانيه ووين عاش ووين بدأ.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "LOW",
      "mechanicFit": {
        "first-note": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "status": "paused",
      "pausedReason": "Owner review 2026-12-26: «من أي دولة؟» سهلة ومملة.",
      "variants": [
        {
          "key": "artist-to-country",
          "name": "من أي دولة؟",
          "brief": "اسم المطرب في السؤال والخيارات أربع دول"
        },
        {
          "key": "country-to-artist",
          "name": "مين فيهم من هالدولة؟",
          "brief": "الدولة في السؤال والخيارات أربعة مطربين، واحد بس منها"
        },
        {
          "key": "birthplace",
          "name": "وين انولد؟",
          "brief": "مكان الولادة (مدينة أو بلد) لمطرب انتقل أو جنسيته مزدوجة، من مصدر متفق عليه"
        }
      ],
      "capacity": 20
    },
    {
      "familyKey": "artist-photo",
      "name": "مين هذا الفنان؟",
      "description": "صورة حقيقية من زمانهم لمطرب من السكوب: في شبابه أو على المسرح أيام زمان، بدون أي كتابة تذكر اسمه (لا غلاف ألبوم ولا كاسيت ولا لافتة حفلة). الأيقونات اللي يعرفها الكل (أم كلثوم، عبدالحليم) ما تطلع بصورتها المشهورة؛ صورة شبابهم بس. السؤال الوحيد في القنبلة هنا هو اسم الفنان؛ ما فيه سؤال عن دولته. بس الفنانين اللي وجههم معروف لأي سعودي، وصورة قريبة وواضحة للوجه.",
      "playerSolve": "الوجه والزمن يكفون؛ قل الاسم المشهور.",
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
          "key": "young-artist",
          "name": "المطرب في شبابه",
          "brief": "صورة قديمة لمطرب من السكوب في أول مسيرته",
          "prompt": "مين هذا الفنان؟"
        },
        {
          "key": "on-stage",
          "name": "على المسرح زمان",
          "brief": "صورة قديمة للمطرب وهو يغني في حفلة، بدون لافتة فيها اسمه",
          "prompt": "مين هذا الفنان؟"
        },
        {
          "key": "young-female-artist",
          "name": "المطربة في شبابها",
          "brief": "صورة قديمة لمطربة من السكوب (أم كلثوم في شبابها، نجاة، وردة، ميادة، عتاب، ابتسام لطفي)",
          "prompt": "مين هذي الفنانة؟"
        }
      ],
      "capacity": 60
    },
    {
      "familyKey": "lyric-missing-word",
      "name": "الكلمة الناقصة",
      "description": "بطاقة نصية يرسمها المحرك (D-140): سطر مشهور من أغنية من زمن الطيبين وكلمة وحدة منه مخفية، واللاعب يكتبها. السؤال `prompt` هو «وش الكلمة الناقصة؟» ويطلع عنوان مثل كل أسئلة القنبلة، والسطر في `cardText` والكلمة المخفية مكتوبة ____ مرة وحدة، والبطاقة ما فيها غير السطر. الحد (D-141): سطر واحد من الأغنية حتى 6 كلمات مع الفراغ، ما يدخل في السطر اللي بعده. الكلمة المخفية كلمة وحدة ما لها بديل يركب على المعنى والقافية والوزن، وما تكون أبدًا من اسم الأغنية. النص من البنك بس، حرفيًا: ممنوع سطر من الذاكرة. والإجابات المقبولة الكلمة كما تنغنّى وكتاباتها (ة/ه، ى/ي، الهمزات)، بلا مرادفات.",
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
          "key": "maqadir-ana",
          "variant": "missing-word",
          "brief": "«مقادير» (طلال مداح). نص البطاقة (cardText) حرفيًا: «مقادير وش ذنبي ____». والجواب «أنا». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "مقادير",
            "طلال مداح"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%85%D9%82%D8%A7%D8%AF%D9%8A%D8%B1_(%D8%A3%D8%BA%D9%86%D9%8A%D8%A9)",
              "quote": "مقادير وش ذنبي أنا"
            },
            {
              "source": "fnanen.com",
              "url": "https://fnanen.com/klmat/alaghany/6/6lal-mda7/m8adyr.html?arabic=%D9%85%D9%82%D8%A7%D8%AF%D9%8A%D8%B1",
              "quote": "مقادير وش ذنبي أنا"
            }
          ],
          "accepted": [
            "أنا"
          ],
          "difficulty": "easy"
        },
        {
          "key": "abaatadher-ozr",
          "variant": "missing-word",
          "brief": "«أبعتذر» (محمد عبده). نص البطاقة (cardText) حرفيًا: «ما للهوى عندي ____». والجواب «عذر». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "أبعتذر",
            "محمد عبده"
          ],
          "readings": [
            {
              "source": "fnanen.com",
              "url": "https://fnanen.com/klmat/alaghany/m/m7md-3bdh/ab3tzar.html?arabic=%D8%A7%D8%A8%D8%B9%D8%AA%D8%B0%D8%B1",
              "quote": "ما للهوى عندي عذر"
            },
            {
              "source": "osa.sa",
              "url": "https://osa.sa/lyrics/%D9%83%D9%84%D9%85%D8%A7%D8%AA-%D8%A3%D8%A8%D8%B9%D8%AA%D8%B0%D8%B1-%D9%85%D8%AD%D9%85%D8%AF-%D8%B9%D8%A8%D8%AF%D9%87/",
              "quote": "ما للهوى عندي عذر"
            }
          ],
          "accepted": [
            "عذر"
          ],
          "difficulty": "medium"
        },
        {
          "key": "al-atlal-al-hawa",
          "variant": "missing-word",
          "brief": "«الأطلال» (أم كلثوم). نص البطاقة (cardText) حرفيًا: «يا فؤادي لا تسل أين ____». والجواب «الهوى». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "الأطلال",
            "أم كلثوم"
          ],
          "readings": [
            {
              "source": "fnanen.com",
              "url": "https://fnanen.com/klmat/alaghany/a/am-klthom/ala6lal.html",
              "quote": "يا فؤادي لا تسل أين الهوىٰ"
            },
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%82%D8%B5%D9%8A%D8%AF%D8%A9_%D8%A7%D9%84%D8%A3%D8%B7%D9%84%D8%A7%D9%84",
              "quote": "يا فؤادي لا تسل أين الهوى"
            }
          ],
          "accepted": [
            "الهوى"
          ],
          "difficulty": "easy"
        },
        {
          "key": "gana-el-hawa-yekhalasna",
          "variant": "missing-word",
          "brief": "«جانا الهوى» (عبدالحليم حافظ). نص البطاقة (cardText) حرفيًا: «واللي شبكنا ____». والجواب «يخلصنا». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "جانا الهوى",
            "عبدالحليم حافظ"
          ],
          "readings": [
            {
              "source": "arz.wikipedia.org",
              "url": "https://arz.wikipedia.org/wiki/%D8%AC%D8%A7%D9%86%D8%A7_%D8%A7%D9%84%D9%87%D9%88%D9%89_(%D8%A7%D8%BA%D9%86%D9%8A%D9%87)",
              "quote": "واللي شبكنا يخلصنا"
            },
            {
              "source": "fnanen.com",
              "url": "https://fnanen.com/klmat/alaghany/3/3bdal7lym-7afzh/jana-alhoa.html?arabic=%D8%AC%D8%A7%D9%86%D8%A7%20%D8%A7%D9%84%D9%87%D9%88%D9%89",
              "quote": "واللي شبكنا يخلصنا"
            }
          ],
          "accepted": [
            "يخلصنا"
          ],
          "difficulty": "easy"
        },
        {
          "key": "batwanes-beek-maaya",
          "variant": "missing-word",
          "brief": "«بتونس بيك» (وردة الجزائرية). نص البطاقة (cardText) حرفيًا: «بتونس بيك وأنت ____». والجواب «معايا». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "بتونس بيك",
            "وردة الجزائرية"
          ],
          "readings": [
            {
              "source": "arz.wikipedia.org",
              "url": "https://arz.wikipedia.org/wiki/%D8%A8%D8%AA%D9%88%D9%86%D8%B3_%D8%A8%D9%8A%D9%83",
              "quote": "بتونس بيك وأنت معايا"
            },
            {
              "source": "fnanen.com",
              "url": "https://fnanen.com/klmat/alaghany/o/ordt-aljzairyt/btons-byk.html?arabic=%D8%A8%D8%AA%D9%88%D9%86%D8%B3%20%D8%A8%D9%8A%D9%83",
              "quote": "بتونس بيك وانت معايا"
            }
          ],
          "accepted": [
            "معايا"
          ],
          "difficulty": "easy"
        },
        {
          "key": "zt-omkalthoum-enta-sabaho",
          "variant": "missing-word",
          "cardText": "رجعوني عينيك لأيامي اللي ____",
          "brief": "«أنت عمري» (أم كلثوم). نص البطاقة (cardText) حرفيًا: «رجعوني عينيك لأيامي اللي ____». والجواب «راحوا». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "أنت عمري",
            "أم كلثوم"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "quote": "رجعوني عينيك لأيامي اللي راحوا"
            },
            {
              "source": "xpredo.com",
              "quote": "رجعوني عينيك لأيامي اللي راحوا — أم كلثوم"
            }
          ],
          "accepted": [
            "راحوا",
            "راحو"
          ],
          "difficulty": "easy"
        },
        {
          "key": "zt-omkalthoum-atlal-khayal",
          "variant": "missing-word",
          "cardText": "كان صرحاً من ____ فهوى",
          "brief": "«الأطلال» (أم كلثوم). نص البطاقة (cardText) حرفيًا: «كان صرحاً من ____ فهوى». والجواب «خيال». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "الأطلال",
            "أم كلثوم"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "quote": "يا فؤادي لا تسل أين الهوى .. كان صرحاً من خيال فهوى"
            },
            {
              "source": "smule.com",
              "quote": "كان صرحاً من خيال فهوى — أم كلثوم (الأطلال)"
            }
          ],
          "accepted": [
            "خيال"
          ],
          "difficulty": "easy"
        },
        {
          "key": "zt-halim-sawah-bilad",
          "variant": "missing-word",
          "cardText": "سواح وماشي في ____ سواح",
          "brief": "«سواح» (عبدالحليم حافظ). نص البطاقة (cardText) حرفيًا: «سواح وماشي في ____ سواح». والجواب «البلاد». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "سواح",
            "عبدالحليم حافظ"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "quote": "سواح وماشي في البلاد سواح"
            },
            {
              "source": "kalemat.app",
              "quote": "سواح وماشي في البلاد سواح — عبدالحليم حافظ"
            }
          ],
          "accepted": [
            "البلاد"
          ],
          "difficulty": "easy"
        },
        {
          "key": "zt-warda-batwanes-dunyaya",
          "variant": "missing-word",
          "cardText": "وبلاقي في قربك ____",
          "brief": "«بتونس بيك» (وردة الجزائرية). نص البطاقة (cardText) حرفيًا: «وبلاقي في قربك ____». والجواب «دنيايا». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "بتونس بيك",
            "وردة الجزائرية"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "quote": "بتونس بيك وبلاقي في قربك دنيايا"
            },
            {
              "source": "youtube.com",
              "quote": "وبلاقي في قربك دنيايا — وردة (بتونس بيك)"
            }
          ],
          "accepted": [
            "دنيايا",
            "دنياي"
          ],
          "difficulty": "easy"
        },
        {
          "key": "zt-faiza-set-dami",
          "variant": "missing-word",
          "cardText": "يا أغلى من روحي و____",
          "brief": "«ست الحبايب» (فايزة أحمد). نص البطاقة (cardText) حرفيًا: «يا أغلى من روحي و____». والجواب «دمي». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "ست الحبايب",
            "فايزة أحمد"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "quote": "ست الحبايب يا حبيبة.. يا أغلى من روحي ودمي"
            },
            {
              "source": "youtube.com",
              "quote": "يا أغلى من روحي ودمي — فايزة أحمد"
            }
          ],
          "accepted": [
            "دمي"
          ],
          "difficulty": "easy"
        }
      ],
      "capacity": 5
    },
    {
      "familyKey": "lyric-to-song",
      "name": "اسم الأغنية أو الفنان",
      "description": "بطاقة نصية يرسمها المحرك (D-140): 4 كلمات أو أقل مشهورة من أغنية من زمن الطيبين، واللاعب يكتب الاسم. السؤال `prompt` هو «وش اسم الأغنية؟» ويطلع عنوان، والكلمات في `cardText` بلا علامات تنصيص ولا سؤال، والبطاقة ما فيها غيرها. الحد (D-141): 4 كلمات معروضة، وما فيها الاسم ولا أي إجابة مقبولة. النص من البنك بس، حرفيًا: ممنوع كلمات من الذاكرة. والإجابات المقبولة الاسم كما يكتبه الجمهور وكتاباته المنتشرة والاسم اللاتيني لو معروف (D-102، D-124).",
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
          "key": "qalu-tara-qamar-binjum",
          "variant": "name-the-song",
          "brief": "«قالوا ترى» (عبادي الجوهر). نص البطاقة (cardText) حرفيًا: «ما أبدل قمر بنجوم». والجواب «قالوا ترى». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "قالوا ترى",
            "عبادي الجوهر"
          ],
          "readings": [
            {
              "source": "fnanen.com",
              "url": "https://fnanen.com/klmat/alaghany/3/3bady-aljohr/8alo-tra.html?arabic=%D9%82%D8%A7%D9%84%D9%88%20%D8%AA%D8%B1%D9%89",
              "quote": "ما أبدل قمر بنجوم"
            },
            {
              "source": "aghanilyrics.com",
              "url": "https://aghanilyrics.com/songlyrics.php?lyrics=21449&ar=%D9%83%D9%84%D9%85%D8%A7%D8%AA-%D8%A7%D8%BA%D9%86%D9%8A%D8%A9-%D9%82%D8%A7%D9%84%D9%88%D8%AA%D8%B1%D9%89-%D8%B9%D8%A8%D8%A7%D8%AF%D9%8A-%D8%A7%D9%84%D8%AC%D9%88%D9%87%D8%B1",
              "quote": "ما أبدل قمر بنجوم"
            }
          ],
          "accepted": [
            "قالوا ترى",
            "قالو ترى"
          ],
          "difficulty": "medium"
        },
        {
          "key": "taqwa-al-hajr-wesh-li-baqa",
          "variant": "name-the-song",
          "brief": "«تقوى الهجر» (خالد عبدالرحمن). نص البطاقة (cardText) حرفيًا: «وش لي بقى عندك». والجواب «تقوى الهجر». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "تقوى الهجر",
            "خالد عبدالرحمن"
          ],
          "readings": [
            {
              "source": "fnanen.com",
              "url": "https://fnanen.com/klmat/alaghany/5/5ald-3bdalr7mn/t8oa-alhjr.html?arabic=%D8%AA%D9%82%D9%88%D9%89%20%D8%A7%D9%84%D9%87%D8%AC%D8%B1",
              "quote": "وش لي بقى عندك تدورلي عذر"
            },
            {
              "source": "wneen.com",
              "url": "https://www.wneen.com/lyrics/3754",
              "quote": "وش لي بقى عندك تدورلي عذر"
            }
          ],
          "accepted": [
            "تقوى الهجر"
          ],
          "difficulty": "easy"
        },
        {
          "key": "ma-alaina-markab-hawana",
          "variant": "name-the-song",
          "brief": "«ما علينا» (أبو بكر سالم). نص البطاقة (cardText) حرفيًا: «يا مركب هوانا». والجواب «ما علينا». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "ما علينا",
            "أبو بكر سالم"
          ],
          "readings": [
            {
              "source": "kalimat.anghami.com",
              "url": "https://kalimat.anghami.com/lyrics/33674465",
              "quote": "ما يهزك ريح يا مركب هوانا"
            },
            {
              "source": "youtube.com",
              "url": "https://www.youtube.com/watch?v=R_MPwI2V5dU",
              "quote": "ما يهزك ريح يا مركب هوانا"
            }
          ],
          "accepted": [
            "ما علينا",
            "ماعلينا"
          ],
          "difficulty": "medium"
        },
        {
          "key": "ya-musafir-wahdak-tabad-anni",
          "variant": "name-the-song",
          "brief": "«يا مسافر وحدك» (محمد عبدالوهاب). نص البطاقة (cardText) حرفيًا: «ليه تبعد عني وتشغلني». والجواب «يا مسافر وحدك». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "يا مسافر وحدك",
            "محمد عبدالوهاب"
          ],
          "readings": [
            {
              "source": "fnanen.com",
              "url": "https://fnanen.com/klmat/alaghany/m/m7md-3bdalohab/ya-msafr-o7dk.html?arabic=%D9%8A%D8%A7%20%D9%85%D8%B3%D8%A7%D9%81%D8%B1%20%D9%88%D8%AD%D8%AF%D9%83",
              "quote": "ليه تبعد عني وتشغلني"
            },
            {
              "source": "arz.wikipedia.org",
              "url": "https://arz.wikipedia.org/wiki/%D9%8A%D8%A7_%D9%85%D8%B3%D8%A7%D9%81%D8%B1_%D9%88%D8%AD%D8%AF%D9%83",
              "quote": "ليه تبعد عني وتشغلني"
            }
          ],
          "accepted": [
            "يا مسافر وحدك",
            "يامسافر وحدك",
            "مسافر وحدك"
          ],
          "difficulty": "medium"
        },
        {
          "key": "uyun-al-qalb-sahrana",
          "variant": "name-the-song",
          "brief": "«عيون القلب» (نجاة الصغيرة). نص البطاقة (cardText) حرفيًا: «سهرانة مابتنامش». والجواب «عيون القلب». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "عيون القلب",
            "نجاة الصغيرة"
          ],
          "readings": [
            {
              "source": "arz.wikipedia.org",
              "url": "https://arz.wikipedia.org/wiki/%D8%B9%D9%8A%D9%88%D9%86_%D8%A7%D9%84%D9%82%D9%84%D8%A8",
              "quote": "عيون القلب سهرانه مابتنامش"
            },
            {
              "source": "fnanen.com",
              "url": "https://fnanen.com/klmat/alaghany/n/njat-al9ghyrh/3yon-al8lb.html?arabic=%D8%B9%D9%8A%D9%88%D9%86%20%D8%A7%D9%84%D9%82%D9%84%D8%A8",
              "quote": "عيون القلب سهرانة مابتنامش"
            }
          ],
          "accepted": [
            "عيون القلب"
          ],
          "difficulty": "easy"
        },
        {
          "key": "zt-omkalthoum-alf-leila-shams",
          "variant": "name-the-song",
          "cardText": "ونقول للشمس تعالي",
          "brief": "«ألف ليلة وليلة» (أم كلثوم). نص البطاقة (cardText) حرفيًا: «ونقول للشمس تعالي». والجواب «ألف ليلة وليلة». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "ألف ليلة وليلة",
            "أم كلثوم"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "quote": "يلا نعيش في عيون الليل.. ونقول للشمس تعالي"
            },
            {
              "source": "youtube.com",
              "quote": "ونقول للشمس تعالي — أم كلثوم (ألف ليلة وليلة)"
            }
          ],
          "accepted": [
            "ألف ليلة وليلة"
          ],
          "difficulty": "easy"
        },
        {
          "key": "zt-halim-zay-elhawa-kalam",
          "variant": "name-the-song",
          "cardText": "وفي عز الكلام سكت",
          "brief": "«زي الهوى» (عبدالحليم حافظ). نص البطاقة (cardText) حرفيًا: «وفي عز الكلام سكت». والجواب «زي الهوى». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "زي الهوى",
            "عبدالحليم حافظ"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "quote": "وفي عز الكلام سكت الكلام"
            },
            {
              "source": "youtube.com",
              "quote": "وفي عز الكلام سكت الكلام — عبدالحليم حافظ (زي الهوى)"
            }
          ],
          "accepted": [
            "زي الهوى"
          ],
          "difficulty": "easy"
        },
        {
          "key": "zt-omkalthoum-atlal-sokara",
          "variant": "name-the-song",
          "cardText": "هل رأى الحب سكارى",
          "brief": "«الأطلال» (أم كلثوم). نص البطاقة (cardText) حرفيًا: «هل رأى الحب سكارى». والجواب «الأطلال». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "الأطلال",
            "أم كلثوم"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "quote": "هل رأى الحب سكارى مثلنا"
            },
            {
              "source": "smule.com",
              "quote": "هل رأى الحب سكارى مثلنا — أم كلثوم (الأطلال)"
            }
          ],
          "accepted": [
            "الأطلال"
          ],
          "difficulty": "easy"
        },
        {
          "key": "zt-halim-sawah-asmarani",
          "variant": "name-the-song",
          "cardText": "طمنوني الأسمراني عامله إيه",
          "brief": "«سواح» (عبدالحليم حافظ). نص البطاقة (cardText) حرفيًا: «طمنوني الأسمراني عامله إيه». والجواب «سواح». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "سواح",
            "عبدالحليم حافظ"
          ],
          "readings": [
            {
              "source": "kalemat.app",
              "quote": "طمنوني الأسمراني عامله إيه الغربة فيه"
            },
            {
              "source": "ar.wikipedia.org",
              "quote": "طمنوني الأسمراني — عبدالحليم حافظ (سواح)"
            }
          ],
          "accepted": [
            "سواح"
          ],
          "difficulty": "easy"
        },
        {
          "key": "zt-faiza-set-hanina",
          "variant": "name-the-song",
          "cardText": "يا حنينة وكلك طيبة",
          "brief": "«ست الحبايب» (فايزة أحمد). نص البطاقة (cardText) حرفيًا: «يا حنينة وكلك طيبة». والجواب «ست الحبايب». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "ست الحبايب",
            "فايزة أحمد"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "quote": "يا حنينة وكلك طيبة.. يا رب يخليكي يا أمي"
            },
            {
              "source": "youtube.com",
              "quote": "يا حنينة وكلك طيبة — فايزة أحمد (ست الحبايب)"
            }
          ],
          "accepted": [
            "ست الحبايب"
          ],
          "difficulty": "easy"
        }
      ],
      "capacity": 5
    },
    {
      "familyKey": "song-in-drawings",
      "name": "الأغنية بالرسمات",
      "description": "رسمتين أو ثلاث يرسمها المحرك تدل على اسم مشهور. كل اسم من القائمة بالحرف (backend/src/modules/content-engine/domain/drawn-titles.data.ts)، وينسأل مرة وحدة.",
      "playerSolve": "اجمع الرسمات مع بعض وقل الاسم.",
      "modality": "composed-visual",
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
          "key": "drawings",
          "name": "الرسمات",
          "brief": "Two or three drawings that say the title.",
          "capacity": 6,
          "prompt": "وش الأغنية؟"
        }
      ],
      "capacity": 6
    },
    {
      "familyKey": "duet-song",
      "name": "وش الأغنية اللي جمعتهم؟",
      "description": "صورة حقيقية وحدة فيها المغنيين الاثنين مع بعض، واللاعب يقول الأغنية اللي جمعتهم. المسموح بس الثنائيات اللي في القائمة (content-sources/music/zaman-al-tayyibin/duets.json): صباح وفؤاد المهندس، ليلى مراد ونجيب الريحاني. لازم يبان وجه الاثنين بوضوح، وما في الصورة أي كتابة فيها اسم الأغنية أو أسماؤهم. imageSubject هو search من answers، وimageKind «person». لو ما فيه صورة تجمعهم، اترك الثنائي.",
      "playerSolve": "تعرف الاثنين، وتتذكر وش غنّوا مع بعض.",
      "modality": "image",
      "evidenceType": "image",
      "imageAcquisition": "retrieve",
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
          "key": "duet",
          "name": "الاثنين مع بعض",
          "brief": "One photo with both singers of a famous duet in it, faces clear, no writing.",
          "capacity": 2,
          "prompt": "وش أغنيتهم؟"
        }
      ],
      "capacity": 2,
      "photographOnly": true,
      "answers": [
        {
          "answer": "الراجل ده هيجنني",
          "accepted": [
            "الراجل ده حيجنني",
            "الراجل دا هيجنني",
            "الراجل ده",
            "رمضان قال احمدوه",
            "El Ragel Da Haygannini"
          ],
          "search": "Sabah Lebanese singer صباح and Fouad el-Mohandes فؤاد المهندس together"
        },
        {
          "answer": "عيني بترف",
          "accepted": [
            "عينى بترف",
            "Eini Betref",
            "Einy Betref"
          ],
          "search": "Leila Mourad ليلى مراد and Naguib el-Rihani نجيب الريحاني together"
        }
      ]
    },
    {
      "familyKey": "where-is-the-song",
      "name": "وين الأغنية؟",
      "description": "السؤال يعطي اسم الأغنية، وتشتغل أربعة مقاطع ورا بعض: أي واحد منها؟ ما تدخل أغنية بدايتها تغني اسمها. الأغاني من الأغاني المعتمدة في السكوب بس (مكتبة الأغاني، ثم أغاني «من أول نغمة» المثبّتة والمنشورة)، والمحرك يكتب السؤال ويركّب الصوت، والمراجعة بالأذن دايم، وصانع الأسئلة التلقائي ما يسحب من هالعائلة.",
      "playerSolve": "تذكّر بداية الأغنية، وطابقها مع المقاطع الأربعة.",
      "modality": "audio",
      "evidenceType": "audio",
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
          "key": "name-to-clip",
          "name": "من الاسم للمقطع",
          "brief": "اسم أغنية وأربعة مقاطع، والجواب رقم المقطع"
        }
      ],
      "capacity": 60
    },
    {
      "familyKey": "mixed-songs",
      "name": "الأغاني المخلوطة",
      "description": "ثلاث أغاني تشتغل مع بعض في نفس الوقت، والخيارات أربعة أسماء: أي وحدة ما كانت معها؟ الأغاني من الأغاني المعتمدة في السكوب بس (مكتبة الأغاني، ثم أغاني «من أول نغمة» المثبّتة والمنشورة)، والمحرك يكتب السؤال ويركّب الصوت، والمراجعة بالأذن دايم، وصانع الأسئلة التلقائي ما يسحب من هالعائلة.",
      "playerSolve": "افصل الأصوات عن بعض، وشطّب اللي سمعته.",
      "modality": "audio",
      "evidenceType": "audio",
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
          "key": "not-playing",
          "name": "اللي ما اشتغلت",
          "brief": "ثلاث أغاني مع بعض وأربعة أسماء، والجواب الاسم اللي ما اشتغل",
          "prompt": "ثلاث أغاني مخلوطة، أي وحدة ما اشتغلت؟"
        }
      ],
      "capacity": 60
    },
    {
      "familyKey": "song-in-reverse",
      "name": "بالمقلوب",
      "description": "مقطع من أغنية مشهورة يشتغل بالمقلوب، والخيارات أربعة أسماء. الأغاني من الأغاني المعتمدة في السكوب بس (مكتبة الأغاني، ثم أغاني «من أول نغمة» المثبّتة والمنشورة)، والمحرك يكتب السؤال ويركّب الصوت، والمراجعة بالأذن دايم، وصانع الأسئلة التلقائي ما يسحب من هالعائلة.",
      "playerSolve": "امسك اللحن والإيقاع، لأن الكلام ما ينفهم.",
      "modality": "audio",
      "evidenceType": "audio",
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
          "key": "name-the-reversed",
          "name": "وش المقلوبة",
          "brief": "مقطع مقلوب وأربعة أسماء",
          "prompt": "وش هالأغنية بالمقلوب؟"
        }
      ],
      "capacity": 60
    },
    {
      "familyKey": "oldest-by-ear",
      "name": "أي وحدة الأقدم؟",
      "description": "أربعة مقاطع من أربع أغاني، والجواب أقدمها نزولًا. لازم تكون السنة الأصلية للأربع مؤكدة من مصدر غير المتجر، وما يتعادل اثنان على الأقدم. الأغاني من الأغاني المعتمدة في السكوب بس (مكتبة الأغاني، ثم أغاني «من أول نغمة» المثبّتة والمنشورة)، والمحرك يكتب السؤال ويركّب الصوت، والمراجعة بالأذن دايم، وصانع الأسئلة التلقائي ما يسحب من هالعائلة.",
      "playerSolve": "قارن جودة التسجيل والتوزيع وصوت الفنان بين المقاطع.",
      "modality": "audio",
      "evidenceType": "audio",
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
          "key": "oldest-of-four",
          "name": "أقدم مقطع",
          "brief": "أربعة مقاطع، والجواب رقم الأقدم",
          "prompt": "أي وحدة الأقدم؟"
        }
      ],
      "capacity": 60
    },
    {
      "familyKey": "odd-singer-out",
      "name": "الدخيل",
      "description": "ثلاثة مقاطع لنفس الفنان ومقطع لفنان ثاني. بدون دويتو ولا أغنية معادة بصوت غير صاحبها. الأغاني من الأغاني المعتمدة في السكوب بس (مكتبة الأغاني، ثم أغاني «من أول نغمة» المثبّتة والمنشورة)، والمحرك يكتب السؤال ويركّب الصوت، والمراجعة بالأذن دايم، وصانع الأسئلة التلقائي ما يسحب من هالعائلة.",
      "playerSolve": "ثبّت الصوت المتكرر، ودوّر اللي ما يشبهه.",
      "modality": "audio",
      "evidenceType": "audio",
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
      "status": "paused",
      "pausedReason": "قرار المالك 2026-12-31: «الدخيل» صار بأغاني كوفر بصوت واحد، وما فيه مغنّي كوفر متأكد من أغانيه لهالسكوب. النسخة القديمة بالأصوات الأصلية ما تتولّد.",
      "variants": [
        {
          "key": "not-the-same-singer",
          "name": "المقطع الدخيل",
          "brief": "أربعة مقاطع، والجواب رقم اللي مو لنفس الفنان",
          "prompt": "أي مقطع مو لنفس الفنان؟"
        }
      ],
      "capacity": 60
    },
    {
      "familyKey": "view-count",
      "name": "كم مشاهدة؟",
      "description": "تشتغل الأغنية، والفريق يخمّن مشاهدات مقطعها الرسمي على يوتيوب بالملايين. البرنامج يقرأ الرقم من يوتيوب وقت التوليد، وتاريخ القراءة مكتوب في السؤال ومحفوظ معه. النموذج ما يكتب أي رقم. الأغاني من الأغاني المعتمدة في السكوب بس (مكتبة الأغاني، ثم أغاني «من أول نغمة» المثبّتة والمنشورة)، والمحرك يكتب السؤال ويركّب الصوت، والمراجعة بالأذن دايم، وصانع الأسئلة التلقائي ما يسحب من هالعائلة.",
      "playerSolve": "قدّر شهرة الأغنية وعمرها، وبعدها حطها على المسطرة.",
      "modality": "audio",
      "evidenceType": "audio",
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
          "key": "youtube-millions",
          "name": "مشاهدات يوتيوب",
          "brief": "مشاهدات المقطع الرسمي بالملايين في تاريخ محدد",
          "closestSliderMode": "numeric-range"
        }
      ],
      "capacity": 40,
      "closestSliderMode": "numeric-range"
    },
    {
      "familyKey": "phrase-count",
      "name": "كم مرة قالها؟",
      "description": "تشتغل الأغنية، والفريق يخمّن كم مرة تتكرر عبارة قصيرة فيها كاملة. العدد من بنك عدّه شخص وكتب مصدره (song-phrase-counts.data.ts)، والبنك فاضي إلى أن يُضاف له. ما نحفظ الكلمات كاملة ولا نعرضها. الأغاني من الأغاني المعتمدة في السكوب بس (مكتبة الأغاني، ثم أغاني «من أول نغمة» المثبّتة والمنشورة)، والمحرك يكتب السؤال ويركّب الصوت، والمراجعة بالأذن دايم، وصانع الأسئلة التلقائي ما يسحب من هالعائلة.",
      "playerSolve": "غنّها في راسك، وعدّ كم مرة يرجع المذهب.",
      "modality": "audio",
      "evidenceType": "audio",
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
          "key": "phrase-repeats",
          "name": "تكرار العبارة",
          "brief": "كم مرة تتكرر عبارة قصيرة في الأغنية كاملة",
          "closestSliderMode": "numeric-range"
        }
      ],
      "capacity": 40,
      "closestSliderMode": "numeric-range"
    }
  ]
}
```
