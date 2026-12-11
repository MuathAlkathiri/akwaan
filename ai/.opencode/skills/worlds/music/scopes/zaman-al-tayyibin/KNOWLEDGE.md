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

الكتلة أدناه هي عوائل سكوب **زمن الطيبين (`music.zaman-al-tayyibin`)** كما اعتمدها المالك في البوابة 1 (2026-12-10). من أول نغمة هنا من قائمة أغاني مثبّتة (`first-note-songs.data.ts`)، لا من أشهر أغاني الفنان في المتجر. القنبلة صورة حقيقية فقط والسؤال اسم الفنان، والصوت ممنوع فيها (§25.4). مقاطع الصوت من معاينة المتجر (`audioSource: song-preview`)، وحقوقها استرشادية وليست مُخلاة (D-012).

```akwaan-families
{
  "version": 1,
  "scope": "music.zaman-al-tayyibin",
  "audioSource": "song-preview",
  "families": [
    {
      "familyKey": "song-opening",
      "name": "من أول نغمة: صوت الطرب",
      "description": "أغنية طرب من قائمة أغاني السكوب المثبّتة (كل أغنية مربوطة بتسجيل واحد في المتجر سمعه شخص: صوت المطرب نفسه، استوديو أو إذاعة، لا لايف ولا «Belly Dance» ولا أوركسترا ولا كوفر). المحرك يعطي القائمة والنموذج يختار منها بس. المقطع (أقصاه 15 ثانية) لازم يكون فيه صوت المطرب وهو يغني وما يكون فيه اسم الأغنية مغنّى؛ أغنية ما لها نافذة كذا ما تطلع (SONG_TITLE_IN_CLIP). قبل المزاد تلميح واحد: الفنان، أو الحقبة (العقد) إذا سنة الإصدار الأصلي متحققة من مصدر خارج المتجر، أو لون الأغنية وبلدها («طرب كويتي»). ما فيه تلميح سنة ولا ألبوم لأن المتجر يعطي سنة إعادة الإصدار وألبومات تجميعية. أغنية وحدة لكل مطرب في الدفعة.",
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
      "description": "جملة طرب مشهورة أو آهة من أغنية في قائمة السكوب، بصوت المطرب لحاله (مو الكورال ولا الفرقة)، مدتها 4–8 ثوانٍ، ويقلّدها كابتن كل فريق بالتسجيل ويحكم الذكاء الاصطناعي الأقرب (0–100%). الجمل بطيئة ومزخرفة فالتسجيل يسمح بـ8–10 ثوانٍ. النص المرجعي أربع كلمات بالكثير. المحرك يجيب المقطع من معاينة المتجر ويحدد مكانه بالاستماع.",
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
      "description": "سنة الإصدار الأصلي لأغنية طرب مشهورة (أول إذاعة أو فيلم أو أسطوانة أو كاسيت) على مسطرة سنوات 1940–2000 (displayFormat calendar-year). السنة لازم تكون من مصدر خارج المتجر ومتفق عليها؛ سنة المتجر ممنوعة لأنها غالبًا سنة إعادة إصدار. إذا الأغنية نزلت في فيلم أو حفلة، السؤال يذكر ذلك. ما فيه سؤال عن سنة وفاة فنان أو عمره أبد.",
      "playerSolve": "ثبّت الحقبة من المطرب وأسلوب الأغنية (زمن الأبيض والأسود، الإذاعة، الكاسيت)، وبعدها ضيّق.",
      "modality": "text",
      "evidenceType": "none",
      "closestSliderMode": "numeric-range",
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
          "name": "سنة الأغنية",
          "brief": "سنة الإصدار الأصلي لأغنية واحدة، من مصدر خارج المتجر، على مسطرة 1940–2000",
          "closestSliderMode": "numeric-range"
        }
      ],
      "capacity": 60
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
      "status": "active",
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
      "capacity": 50
    },
    {
      "familyKey": "title-completion",
      "name": "كمّل اسم الأغنية",
      "description": "عنوان أغنية طرب ناقص كلمة، واللاعب يختار الكلمة من 4 خيارات. العنوان 3 كلمات أو أكثر وله صيغة وحدة متفق عليها (ما ينسأل «أبعاد/ليلة ليلة» ولا «على حسب وداد» اللي تنكتب أحيانًا بدون «قلبي»). عنوان الأغنية فقط وليس كلماتها. الخيارات الغلط على وزن العنوان ولهجته.",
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
        },
        {
          "key": "complete-middle-word",
          "name": "كلمة من النص",
          "brief": "عنوان من 4 كلمات أو أكثر ناقص كلمة من وسطه"
        }
      ],
      "capacity": 40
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
      "status": "active",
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
      "description": "صورة حقيقية من زمانهم لمطرب من السكوب: في شبابه أو على المسرح أيام زمان، بدون أي كتابة تذكر اسمه (لا غلاف ألبوم ولا كاسيت ولا لافتة حفلة). الأيقونات اللي يعرفها الكل (أم كلثوم، عبدالحليم) ما تطلع بصورتها المشهورة؛ صورة شبابهم بس. السؤال الوحيد في القنبلة هنا هو اسم الفنان؛ ما فيه سؤال عن دولته.",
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
    }
  ]
}
```
