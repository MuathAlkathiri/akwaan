# Scope Knowledge Profile: spacetoon

## Identity / Boundaries
«سبيستون»: the Arabic theme songs of the cartoons a Saudi/Gulf table grew up
with on Spacetoon. See SCOPE.md for the boundary. Angles designed in
`docs/content/scopes/music/spacetoon/ANGLES.md` and approved at Gate 1 (owner,
2026-12-11): ship «الشارة من أول نغمة» first, the text angles («من أي شارة؟»,
«كمّل الشارة», «بصوت مين؟», «الشارة الدخيلة», «كم عمر الكرتون؟») after. The
Bomb frame of the Arabic opening is Music but deferred.

## Strong Content Territories
The first two seconds of a theme, the line everyone sings back, which voice
sang which theme (where verified), and the cartoon behind a theme.

## Weak / Boring Territories
Dubbing studios, composers and lyricists, Arabic air dates, episode counts,
remakes and covers, anything about the show's plot (Anime World).

# Spacetoon Knowledge

## Safe Entity Sets

- The theme list is the engine's (`backend/src/modules/content-engine/domain/
  first-note-themes.data.ts`): each theme with its cartoon's Arabic name, fan
  forms, original title, fame, genre clue and, only where two sources credit
  the voice, its performer.
- Voices of the era: رشا رزق, طارق العربي طرقان, سونيا بيطار, هالة الصباغ —
  each named only on themes whose vocal credit is verified.

## Ambiguity and Sources

- طارق العربي طرقان composed many themes others sang: a composer credit is
  not a vocal credit. A performer needs two sources for the voice.
- A theme sung by more than one voice (كونان، بوكيمون، سابق ولاحق) never offers
  a credited partner as a wrong option.
- صقور الأرض and روبن هود moved to كوكب مغامرات after كوكب تاريخ closed (2013).
  Planets of بوكيمون، النمر المقنع and سوسان are disputed: not asked.
- A show with several Arabic themes (أبطال الديجيتال parts, الكابتن ماجد parts)
  pins one version; the accepted answer is the cartoon's name whatever the part.
- The store holds re-recordings (album «شارات», 2015–2022, with guest
  singers), covers and piano versions, not the TV masters. من أول نغمة never
  uses the store here: the reviewer picks the original on YouTube.
- Many themes sing the cartoon's name early. The clip must not sing any
  accepted answer (`avoidSungTitles`); a theme with no such window is held.

---

## Machine-Readable Family Catalog

الكتلة أدناه هي عوائل سكوب **سبيستون (`music.spacetoon`)** كما اعتمدها المالك في البوابة 1 (2026-12-11). أول عائلة «الشارة من أول نغمة»، والعوائل النصية تنضاف بعدها. من أول نغمة هنا من قائمة الشارات المثبّتة (`first-note-themes.data.ts`): النموذج يختار الشارة ونوع التلميح بس، والمحرك يكتب السؤال «وش الكرتون؟» والإجابات والتلميح. التسجيل يختاره المراجع من يوتيوب (الشارة الأصلية فقط)، وحقوقه استرشادية وليست مُخلاة (D-012). وعائلتا القنبلة «الكلمة الناقصة» (`lyric-missing-word`) و«اسم الأغنية» (`lyric-to-song`) بطاقة نصية يرسمها المحرك صورةً للعنصر (D-140): السؤال القصير في `prompt` عنوان، والكلمات في `cardText`، وحد الكلمات في D-141. نصوصهما من البنك بس، وكل سطر متحقق من مصدرين (اعتمدها المالك في البوابة 1، 2026-12-13؛ التصميم في `docs/content/scopes/music/BOMB_TEXT_CARD_ANGLES.md`).

عوائل 2026-12-27 (اعتمدها المالك):

| التحدي | العائلة | المفتاح | العدد الحالي |
|---|---|---|---|
| القنبلة | الشارة من أي كرتون؟ (صوت 3 ثواني) | `theme-clip` | 45 تقدير، حسب المقاطع المنشورة |
| القنبلة | كمّل الشارة (صوت 3 ثواني) | `theme-last-word` | 10 تقدير، من بنك `lyric-missing-word` |
| اقرأ خصمك | على أي كوكب؟ | `which-planet` | 49 |
| اقرأ خصمك | مين غنّى الشارة؟ | `who-sang-theme` | 21 |
| اقرأ خصمك | قصة سبيستون | `channel-story` | 9 |
| مين أقرب | سنوات سبيستون | `channel-years` | 7 |
| مين أقرب | تذكّر لون الكوكب | `planet-colour-recall` | 5 |
| مين أقرب | نغمات تضحّك | `voice-mimic` / `funny-shout` | 5 مقاطع |
| مين أقرب | قلّد صوت القناة | `voice-mimic` / `channel-voice` | مقطعين |

سؤال «من أي كرتون؟» مسموح في قنبلة سبيستون بس، والمالك هو اللي رجّعه. و`lyric-to-song` باقي موقوف: الصوت يسأل نفس السؤال، وما نحتاج البطاقة. مقاطع التقليد ما سمعها أحد بعد، والمالك يسمع كل مقطع في المراجعة قبل ما ينشر.

```akwaan-families
{
  "version": 1,
  "scope": "music.spacetoon",
  "audioSource": "song-preview",
  "families": [
    {
      "familyKey": "song-opening",
      "name": "الشارة من أول نغمة",
      "description": "شارة كرتون من قائمة السكوب المثبّتة، والجواب اسم الكرتون والسؤال «وش الكرتون؟»؛ أو أغنية من أغاني القناة («يا طيبة»)، والجواب اسم الأغنية والسؤال «وش اسم الأغنية؟» (المالك 2026-12-27). المحرك يعطي القائمة والنموذج يختار منها بس. المقطع (أقصاه 15 ثانية) من الشارة العربية الأصلية كما انعرضت، يختارها المراجع من يوتيوب: لا «الجديدة» ولا كوفر ولا بيانو ولا ميدلي. المقطع ما يكون فيه اسم الكرتون مغنّى؛ شارة ما لها نافذة كذا ما تطلع (SONG_TITLE_IN_CLIP). قبل المزاد تلميح واحد: صوت الشارة إذا موثّق من مصدرين، وإلا نوع الكرتون («كرتون رياضة»). ما فيه سنة ولا حد سنة. بس الأغاني المشهورة اللي مقدمتها واضحة ومختلفة من أول ثانيتين. ممنوع مقدمة هادية أو كلام أو صوت جمهور.",
      "playerSolve": "اسمع أقل عدد ثواني تعرف منها الشارة، وزايد على قد ثقتك.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "LOW",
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
          "key": "icon-genre",
          "name": "أيقونة + نوع الكرتون",
          "brief": "ICON: شارة يغنيها كل اللي تربّى على سبيستون. التلميح نوع الكرتون (other)."
        },
        {
          "key": "icon-artist",
          "name": "أيقونة + الصوت",
          "brief": "ICON: شارة يغنيها كل اللي تربّى على سبيستون. التلميح صوت الشارة (artist) إذا القائمة تسمح، وإلا نوع الكرتون."
        },
        {
          "key": "known-genre",
          "name": "معروفة + نوع الكرتون",
          "brief": "KNOWN: شارة يعرفها متابع سبيستون. التلميح نوع الكرتون (other)."
        }
      ],
      "capacity": 63
    },
    {
      "familyKey": "lyric-missing-word",
      "name": "الكلمة الناقصة",
      "description": "بطاقة نصية يرسمها المحرك (D-140): سطر مشهور من شارة كرتون في سبيستون وكلمة وحدة منه مخفية، واللاعب يكتبها. السؤال `prompt` هو «وش الكلمة الناقصة؟» ويطلع عنوان مثل كل أسئلة القنبلة، والسطر في `cardText` والكلمة المخفية مكتوبة ____ مرة وحدة، والبطاقة ما فيها غير السطر. الحد (D-141): سطر واحد من الكرتون أو الشارة حتى 6 كلمات مع الفراغ، ما يدخل في السطر اللي بعده. الكلمة المخفية كلمة وحدة ما لها بديل يركب على المعنى والقافية والوزن، وما تكون أبدًا من اسم الكرتون أو الشارة. النص من البنك بس، حرفيًا: ممنوع سطر من الذاكرة. والإجابات المقبولة الكلمة كما تنغنّى وكتاباتها (ة/ه، ى/ي، الهمزات)، بلا مرادفات.",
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
          "key": "slam-dunk-mustaheel",
          "variant": "missing-word",
          "brief": "«سلام دانك» (شارة سبيستون). نص البطاقة (cardText) حرفيًا: «فليس هنالك ____». والجواب «مستحيل». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "سلام دانك",
            "شارة سبيستون"
          ],
          "readings": [
            {
              "source": "kalimat.anghami.com",
              "url": "https://kalimat.anghami.com/lyrics/38992177",
              "quote": "فليس هنالك مستحيل"
            },
            {
              "source": "aghanilyrics.com",
              "url": "https://aghanilyrics.com/songlyrics.php?lyrics=47522",
              "quote": "فليس هنالك مستحيل"
            }
          ],
          "accepted": [
            "مستحيل"
          ],
          "difficulty": "medium"
        },
        {
          "key": "babar-yakheef",
          "variant": "missing-word",
          "brief": "«بابار» (شارة سبيستون). نص البطاقة (cardText) حرفيًا: «ليس هنالك ما ____». والجواب «يخيف». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "بابار",
            "شارة سبيستون"
          ],
          "readings": [
            {
              "source": "kalimat.anghami.com",
              "url": "https://kalimat.anghami.com/lyrics/38012686",
              "quote": "ليس هنالك ما يخيف"
            },
            {
              "source": "nomorelyrics.net",
              "url": "https://nomorelyrics.net/ar/5618-lyric.html",
              "quote": "برفق قال لنا ليس هنالك ما يخيف"
            }
          ],
          "accepted": [
            "يخيف"
          ],
          "difficulty": "medium"
        },
        {
          "key": "hunter-x-hunter-aynah",
          "variant": "missing-word",
          "brief": "«القناص» (شارة سبيستون). نص البطاقة (cardText) حرفيًا: «قد لمعت ____». والجواب «عيناه». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "القناص",
            "شارة سبيستون"
          ],
          "readings": [
            {
              "source": "smule.com",
              "url": "https://www.smule.com/song/%D8%B1%D8%B4%D8%A7-%D8%B1%D8%B2%D9%82-%D8%B4%D8%A7%D8%B1%D8%A9-%D8%A7%D9%84%D9%82%D9%86%D8%A7%D8%B5-hd-karaoke-lyrics/151611914_2603783/arrangement",
              "quote": "قد لمعت عيناه"
            },
            {
              "source": "aghanylyrics.com",
              "url": "https://aghanylyrics.com/m/%D8%A3%D8%BA%D9%86%D9%8A%D8%A9-%D8%A7%D9%84%D9%82%D9%86%D8%A7%D8%B5",
              "quote": "قد لمعت عيناه"
            }
          ],
          "accepted": [
            "عيناه"
          ],
          "difficulty": "easy"
        },
        {
          "key": "conan-al-mihan",
          "variant": "missing-word",
          "brief": "«المحقق كونان» (شارة سبيستون). نص البطاقة (cardText) حرفيًا: «لا يخشى ____». والجواب «المحن». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "المحقق كونان",
            "شارة سبيستون"
          ],
          "readings": [
            {
              "source": "scribd.com",
              "url": "https://fr.scribd.com/document/657867597/%D9%83%D9%84%D9%85%D8%A7%D8%AA-%D8%A7%D8%BA%D9%86%D9%8A%D9%87-%D8%A7%D9%84%D9%85%D8%AD%D9%82%D9%82-%D9%83%D9%88%D9%86%D8%A7%D9%86",
              "quote": "لا يخشى المحن"
            },
            {
              "source": "youtube.com",
              "url": "https://www.youtube.com/watch?v=pVxsFeLHJWM",
              "quote": "لا يخشى المحن"
            }
          ],
          "accepted": [
            "المحن"
          ],
          "difficulty": "easy"
        },
        {
          "key": "ahd-al-asdiqa-amal",
          "variant": "missing-word",
          "brief": "«عهد الأصدقاء» (شارة سبيستون). نص البطاقة (cardText) حرفيًا: «حلمنا نهار نهارنا ____». والجواب «عمل». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "عهد الأصدقاء",
            "شارة سبيستون"
          ],
          "readings": [
            {
              "source": "kalimat.anghami.com",
              "url": "https://kalimat.anghami.com/lyrics/45294185",
              "quote": "حلمنا نهار نهارنا عمل"
            },
            {
              "source": "smule.com",
              "url": "https://www.smule.com/song/%D8%B7%D8%A7%D8%B1%D9%82-%D8%A7%D9%84%D8%B9%D8%B1%D8%A8%D9%8A-%D8%B7%D8%B1%D9%82%D8%A7%D9%86-%D8%B9%D9%87%D8%AF-%D8%A7%D9%84%D8%A3%D8%B5%D8%AF%D9%82%D8%A7%D8%A1-%D8%A3%D9%88%D8%B1%D9%83%D8%B3%D8%AA%D8%B1%D8%A7-karaoke-lyrics/12024627_12024627/arrangement",
              "quote": "حلمنا نهار.. نهارنا عمل"
            }
          ],
          "accepted": [
            "عمل"
          ],
          "difficulty": "easy"
        },
        {
          "key": "digimon-waqaana",
          "variant": "missing-word",
          "brief": "«أبطال الديجيتال» (شارة سبيستون). نص البطاقة (cardText) حرفيًا: «في فخ غريب ____». والجواب «وقعنا». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "أبطال الديجيتال",
            "شارة سبيستون"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%85%D9%88%D8%B3%D9%8A%D9%82%D9%89_%D8%A3%D8%A8%D8%B7%D8%A7%D9%84_%D8%A7%D9%84%D8%AF%D9%8A%D8%AC%D9%8A%D8%AA%D8%A7%D9%84_(%D8%A7%D9%84%D8%AC%D8%B2%D8%A1_%D8%A7%D9%84%D8%A3%D9%88%D9%84)",
              "quote": "في فخٍ غريب وقعنا"
            },
            {
              "source": "youtube.com",
              "url": "https://www.youtube.com/watch?v=-DH8UAlS5io",
              "quote": "في فخ غريب وقعنا"
            }
          ],
          "accepted": [
            "وقعنا"
          ],
          "difficulty": "easy"
        },
        {
          "key": "sp-hazeem-waad",
          "variant": "missing-word",
          "cardText": "أبرقي أرعدي أبطالاً وعدوك أنبل ____",
          "brief": "«هزيم الرعد» (شارة سبيستون). نص البطاقة (cardText) حرفيًا: «أبرقي أرعدي أبطالاً وعدوك أنبل ____». والجواب «وعد». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "هزيم الرعد",
            "سبيستون"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "أبرقي أرعدي أبطالاً وعدوك أنبل وعد"
            },
            {
              "source": "anghami.com",
              "quote": "أبرقي أرعدي أبطالاً وعدوك أنبل وعد — هزيم الرعد"
            }
          ],
          "accepted": [
            "وعد"
          ],
          "difficulty": "easy"
        },
        {
          "key": "sp-ana-wa-akhi-alam",
          "variant": "missing-word",
          "cardText": "لن نستسلم لـ ____",
          "brief": "«أنا وأخي» (شارة سبيستون). نص البطاقة (cardText) حرفيًا: «لن نستسلم لـ ____». والجواب «للآلام». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "أنا وأخي",
            "سبيستون"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "لن نستسلم للآلام .. لن نستسلم للآلام"
            },
            {
              "source": "anghami.com",
              "quote": "لن نستسلم للآلام — شارة أنا وأخي"
            }
          ],
          "accepted": [
            "الآلام",
            "للآلام"
          ],
          "difficulty": "easy"
        },
        {
          "key": "sp-remy-afdal",
          "variant": "missing-word",
          "cardText": "نسيت الحزن شوقاً للغد ____",
          "brief": "«ريمي» (شارة سبيستون). نص البطاقة (cardText) حرفيًا: «نسيت الحزن شوقاً للغد ____». والجواب «الأفضل». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "ريمي",
            "سبيستون"
          ],
          "readings": [
            {
              "source": "quora.com",
              "quote": "نسيت الحزن شوقاً للغد الأفضل"
            },
            {
              "source": "youtube.com",
              "quote": "نسيت الحزن شوقاً للغد الأفضل — دروب ريمي"
            }
          ],
          "accepted": [
            "الأفضل"
          ],
          "difficulty": "easy"
        },
        {
          "key": "sp-dragonball-hajar",
          "variant": "missing-word",
          "cardText": "رسمت الحروف بعمق ____",
          "brief": "«دراغون بول» (شارة سبيستون). نص البطاقة (cardText) حرفيًا: «رسمت الحروف بعمق ____». والجواب «الحجر». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "دراغون بول",
            "سبيستون"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "رأيت الحقيقة خلف البصر .. رسمت الحروف بعمق الحجر"
            },
            {
              "source": "anghami.com",
              "quote": "رسمت الحروف بعمق الحجر — دراغون بول"
            }
          ],
          "accepted": [
            "الحجر"
          ],
          "difficulty": "easy"
        },
        {
          "key": "sp-sabiq-muakkad",
          "variant": "missing-word",
          "cardText": "سابق لا تتردد لاحق الفوز ____",
          "brief": "«سابق ولاحق» (شارة سبيستون). نص البطاقة (cardText) حرفيًا: «سابق لا تتردد لاحق الفوز ____». والجواب «مؤكد». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "سابق ولاحق",
            "سبيستون"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "سابق لا تتردد .. لاحق الفوز مؤكد"
            },
            {
              "source": "smule.com",
              "quote": "سابق لا تتردد لاحق الفوز مؤكد — سابق ولاحق"
            }
          ],
          "accepted": [
            "مؤكد"
          ],
          "difficulty": "easy"
        }
      ],
      "capacity": 6
    },
    {
      "familyKey": "lyric-to-song",
      "name": "اسم الكرتون من الشارة",
      "description": "بطاقة نصية يرسمها المحرك (D-140): 4 كلمات أو أقل مشهورة من شارة كرتون في سبيستون، واللاعب يكتب اسم الكرتون. السؤال `prompt` هو «وش اسم الكرتون؟» ويطلع عنوان، والكلمات في `cardText` بلا علامات تنصيص ولا سؤال، والبطاقة ما فيها غيرها. الحد (D-141): 4 كلمات معروضة، وما فيها اسم الكرتون ولا أي إجابة مقبولة. النص من البنك بس، حرفيًا: ممنوع كلمات من الذاكرة. والإجابات المقبولة الاسم كما يكتبه الجمهور وكتاباته المنتشرة والاسم اللاتيني لو معروف (D-102، D-124).",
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
      "status": "paused",
      "pausedReason": "أسئلة كرتون مو أغاني (مراجعة المالك 2026-12-26).",
      "variants": [
        {
          "key": "name-the-cartoon",
          "name": "وش اسم الكرتون",
          "brief": "كلمات من البنك، والجواب الاسم",
          "prompt": "وش اسم الكرتون؟"
        }
      ],
      "bank": [
        {
          "key": "remy-fikra",
          "variant": "name-the-cartoon",
          "brief": "«دروب ريمي» (شارة سبيستون). نص البطاقة (cardText) حرفيًا: «مررتِ بخاطري فكرة». والجواب «دروب ريمي». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "دروب ريمي",
            "شارة سبيستون"
          ],
          "readings": [
            {
              "source": "kalimat.anghami.com",
              "url": "https://kalimat.anghami.com/lyrics/67082791",
              "quote": "مررتِ بخاطري فكرة"
            },
            {
              "source": "nomorelyrics.net",
              "url": "https://nomorelyrics.net/ar/5633-lyric.html",
              "quote": "مررت بخاطري فكرة"
            }
          ],
          "accepted": [
            "دروب ريمي",
            "ريمي",
            "Remi"
          ],
          "difficulty": "easy"
        },
        {
          "key": "mowgli-qanoon",
          "variant": "name-the-cartoon",
          "brief": "«ماوكلي» (شارة سبيستون). نص البطاقة (cardText) حرفيًا: «في الغابة قانون يسري». والجواب «ماوكلي». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "ماوكلي",
            "شارة سبيستون"
          ],
          "readings": [
            {
              "source": "nomorelyrics.net",
              "url": "https://nomorelyrics.net/ar/5651-lyric.html",
              "quote": "في الغابة قانون يسري"
            },
            {
              "source": "aghanilyrics.com",
              "url": "https://aghanilyrics.com/songlyrics.php?lyrics=47593",
              "quote": "في الغابة قانون يسري"
            }
          ],
          "accepted": [
            "ماوكلي",
            "موكلي",
            "Mowgli"
          ],
          "difficulty": "medium"
        },
        {
          "key": "ocean-luluati",
          "variant": "name-the-cartoon",
          "brief": "«أسرار المحيط» (شارة سبيستون). نص البطاقة (cardText) حرفيًا: «لؤلؤتي تريد أن نبحر». والجواب «أسرار المحيط». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "أسرار المحيط",
            "شارة سبيستون"
          ],
          "readings": [
            {
              "source": "kalimat.anghami.com",
              "url": "https://kalimat.anghami.com/lyrics/37078537",
              "quote": "لؤلؤتي تريد أن نبحر"
            },
            {
              "source": "nomorelyrics.net",
              "url": "https://nomorelyrics.net/ar/5604-lyric.html",
              "quote": "لؤلؤتي تريد ان نبحر"
            }
          ],
          "accepted": [
            "أسرار المحيط"
          ],
          "difficulty": "hard"
        },
        {
          "key": "captain-majid-jadid",
          "variant": "name-the-cartoon",
          "brief": "«الكابتن ماجد» (شارة سبيستون). نص البطاقة (cardText) حرفيًا: «عاد إليكم من جديد». والجواب «الكابتن ماجد». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "الكابتن ماجد",
            "شارة سبيستون"
          ],
          "readings": [
            {
              "source": "smule.com",
              "url": "https://www.smule.com/song/3azifala7zan-%D8%B9%D8%A7%D8%B2%D9%81-%D8%A7%D9%84%D8%A7%D8%AD%D8%B2%D8%A7%D9%86-%D9%83%D8%A7%D8%A8%D8%AA%D9%86-%D9%85%D8%A7%D8%AC%D8%AF-%D8%A7%D9%84%D8%AC%D8%B2%D8%A1-%D8%A7%D9%84%D8%AB%D8%A7%D9%84%D8%AB-%D8%B9%D8%A7%D8%B2%D9%81-%D8%A7%D9%84%D8%A7%D8%AD%D8%B2%D8%A7%D9%86-karaoke-lyrics/4968613_1064373/arrangement",
              "quote": "عاد إليكم من جديد"
            },
            {
              "source": "play.anghami.com",
              "url": "https://play.anghami.com/song/66577921",
              "quote": "عاد إليكم من جديد"
            }
          ],
          "accepted": [
            "الكابتن ماجد",
            "Captain Majid",
            "Captain Tsubasa"
          ],
          "difficulty": "easy"
        },
        {
          "key": "secret-garden-khadraa",
          "variant": "name-the-cartoon",
          "brief": "«الحديقة السرية» (شارة سبيستون). نص البطاقة (cardText) حرفيًا: «يرجعني خضراء اللون». والجواب «الحديقة السرية». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "الحديقة السرية",
            "شارة سبيستون"
          ],
          "readings": [
            {
              "source": "smule.com",
              "url": "https://www.smule.com/song/%D8%A7%D9%84%D8%B9%D8%A7%D8%B2%D9%81-%D8%AD%D8%B3%D9%8A%D9%86-%D8%A7%D9%84%D8%AD%D8%AF%D9%8A%D9%82%D8%A9-%D8%A7%D9%84%D8%B3%D8%B1%D9%8A%D8%A9-karaoke-lyrics/4219138_4219138/arrangement",
              "quote": "يرجعني خضراء اللون"
            },
            {
              "source": "play.anghami.com",
              "url": "https://play.anghami.com/song/66584417",
              "quote": "يرجعني خضراء اللون أعشاشاً للأطيار"
            }
          ],
          "accepted": [
            "الحديقة السرية",
            "The Secret Garden"
          ],
          "difficulty": "medium"
        },
        {
          "key": "hazeem-al-raad-al-zalim",
          "variant": "name-the-cartoon",
          "brief": "«هزيم الرعد» (شارة سبيستون). نص البطاقة (cardText) حرفيًا: «ما عاش الظالم يسبيك». والجواب «هزيم الرعد». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "هزيم الرعد",
            "شارة سبيستون"
          ],
          "readings": [
            {
              "source": "wattpad.com",
              "url": "https://www.wattpad.com/486141376-%D9%A1%D9%A9-%D9%87%D8%B2%D9%8A%D9%85-%D8%A7%D9%84%D8%B1%D8%B9%D8%AF",
              "quote": "ما عاشَ الظالمُ يسْبيكِ وفينا نفسٌ يَعدْ"
            },
            {
              "source": "smule.com",
              "url": "https://www.smule.com/song/%D8%B3%D8%A8%D9%8A%D8%B3%D8%AA%D9%88%D9%86-%D9%87%D8%B2%D9%8A%D9%85-%D8%A7%D9%84%D8%B1%D8%B9%D8%AF-karaoke-lyrics/4255528_4255528/arrangement",
              "quote": "ما عاش الظالم يسبيك.. وفينا نفس يعد"
            }
          ],
          "accepted": [
            "هزيم الرعد"
          ],
          "difficulty": "medium"
        },
        {
          "key": "sabiq-wa-lahiq-al-muna",
          "variant": "name-the-cartoon",
          "brief": "«سابق ولاحق» (شارة سبيستون). نص البطاقة (cardText) حرفيًا: «بالإصرار حققنا المنى». والجواب «سابق ولاحق». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "سابق ولاحق",
            "شارة سبيستون"
          ],
          "readings": [
            {
              "source": "smule.com",
              "url": "https://www.smule.com/song/%D8%A7%D8%BA%D9%86%D9%8A%D8%A9-%D8%B3%D8%A7%D8%A8%D9%82-%D9%88%D9%84%D8%A7%D8%AD%D9%82-%D8%B3%D8%A7%D8%A8%D9%82-%D9%88%D9%84%D8%A7%D8%AD%D9%82-karaoke-lyrics/776430426_896027/arrangement",
              "quote": "بالإصرار حققنا المنى"
            },
            {
              "source": "play.anghami.com",
              "url": "https://play.anghami.com/song/67082937",
              "quote": "بالإصرار حققنا المنى"
            }
          ],
          "accepted": [
            "سابق ولاحق",
            "سابق و لاحق"
          ],
          "difficulty": "medium"
        },
        {
          "key": "sp-hazeem-suyouf",
          "variant": "name-the-cartoon",
          "cardText": "بسيوف أقوى من نار",
          "brief": "«هزيم الرعد» (شارة سبيستون). نص البطاقة (cardText) حرفيًا: «بسيوف أقوى من نار». والجواب «هزيم الرعد». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "هزيم الرعد",
            "سبيستون"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "بسيوف أقوى من نار عرفت كيف الرد"
            },
            {
              "source": "anghami.com",
              "quote": "بسيوف أقوى من نار — شارة هزيم الرعد"
            }
          ],
          "accepted": [
            "هزيم الرعد"
          ],
          "difficulty": "easy"
        },
        {
          "key": "sp-ana-wa-akhi-yadak",
          "variant": "name-the-cartoon",
          "cardText": "لا تنس أخاك",
          "brief": "«أنا وأخي» (شارة سبيستون). نص البطاقة (cardText) حرفيًا: «لا تنس أخاك». والجواب «أنا وأخي». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "أنا وأخي",
            "سبيستون"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "لا تنس أخاك .. ترعاه يداك"
            },
            {
              "source": "smule.com",
              "quote": "لا تنس أخاك — شارة أنا وأخي"
            }
          ],
          "accepted": [
            "أنا وأخي"
          ],
          "difficulty": "easy"
        },
        {
          "key": "sp-abtal-alkura-jadid",
          "variant": "name-the-cartoon",
          "cardText": "هيا قفوا من جديد",
          "brief": "«أبطال الكرة» (شارة سبيستون). نص البطاقة (cardText) حرفيًا: «هيا قفوا من جديد». والجواب «أبطال الكرة». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "أبطال الكرة",
            "سبيستون"
          ],
          "readings": [
            {
              "source": "anghami.com",
              "quote": "هيا هيا قفوا من جديد .. هيا قولوا النصر نريد"
            },
            {
              "source": "youtube.com",
              "quote": "هيا قفوا من جديد — أبطال الكرة"
            }
          ],
          "accepted": [
            "أبطال الكرة"
          ],
          "difficulty": "easy"
        }
      ],
      "capacity": 7
    },
    {
      "familyKey": "release-year",
      "name": "سنة نزول الكرتون الأصلي",
      "description": "سنة العرض الأول للأنمي أو الكرتون الأصلي (الياباني/العالمي) المرتبط بشارة من قائمة سبيستون المثبّتة، على مسطرة سنوات. السنة لازم تكون سنة العرض الأصلي المتفق عليها وموثّقة من مصدرين، لا سنة الدبلجة العربية ولا سنة رفع المقطع. بس الأغاني اللي لها ذكرى عند الناس: ضربة موسم أو أغنية مناسبة أو أغنية مسلسل.",
      "playerSolve": "ثبّت حقبة الكرتون من أسلوب رسمه وجيله، وبعدها قرّب السنة.",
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
      "pausedReason": "قرار المالك 2026-12-31: سنة العرض الأصلي نص بس، وأسئلة السنوات انرفضت. الشارات ما لها سنة موثقة عشان تنسأل بالصوت.",
      "variants": [
        {
          "key": "show-original-year",
          "name": "سنة الأنمي أو الكرتون الأصلي",
          "brief": "سنة العرض الأصلي لكرتون من قائمة شارات سبيستون المثبّتة",
          "closestSliderMode": "numeric-references"
        }
      ],
      "capacity": 26,
      "closestSliderMode": "numeric-references"
    },
    {
      "familyKey": "era-timeline",
      "name": "وين تقع على الخط؟",
      "description": "موضع شارة مشهورة من سبيستون على خط زمني بين شارتين أيقونيتين من نفس السكوب، بدون أي أرقام أو سنوات في السؤال: «وين تقع شارة [X] بين [شارة قديمة أيقونية] و[شارة حديثة أيقونية]؟». المرساتان يعرفهما الكل ومتباعدتان بسنين كثيرة، وشارة المطلوبة سنة نزولها ثابتة ومتفق عليها (أول إصدار، مو إعادة توزيع) وتقع بينهما بوضوح وبعيد عن منتصف الخط. ممنوع ذكر أي سنة أو رقم، وممنوع صياغة «قبل/بعد مباشرة»، وممنوع مرساتين بينهما أقل من 8 أغاني معروفة (D-134). السؤال: «وين تقع «X» بين «A» و«B»؟». بس الأغاني اللي لها ذكرى عند الناس.",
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
          "name": "بين شارتين",
          "brief": "موضع شارة مشهورة بين شارة قديمة أيقونية وشارة حديثة أيقونية من السكوب",
          "closestSliderMode": "between-anchors"
        },
        {
          "key": "artist-career",
          "name": "في مسيرة الفنان",
          "brief": "موضع شارة في مسيرة فنان معروف، بين أول شارة اشتهر فيها وآخر شارة مشهورة له",
          "closestSliderMode": "between-anchors",
          "status": "paused",
          "pausedReason": "موقوف 2026-12-14: بنك «وين تقع على الخط؟» ما فيه مداخل لهالقالب، فكل دفعة تسحبه تنرفض بـ FAMILY_BANK_EXHAUSTED. يرجع لما ينكتب له بنك."
        }
      ],
      "capacity": 100,
      "bank": [
        {
          "key": "et-sp-digimon-2001",
          "prompt": "وين تقع بداية «أبطال الديجيتال» بين «المحقق كونان» و«القناص 2011»؟",
          "brief": "بدأ عرض «أبطال الديجيتال (ج1)» على سبيستون عام 2001 بين المحقق كونان (2000) ودبلجة القناص 2011 (2021).",
          "subject": [
            "أبطال الديجيتال",
            "سبيستون"
          ],
          "correctValue": 2001,
          "slider": {
            "mode": "between-anchors",
            "min": 2000,
            "max": 2021,
            "step": 1,
            "leftAnchor": "بداية المحقق كونان على سبيستون",
            "rightAnchor": "دبلجة القناص 2011 على سبيستون غو"
          },
          "readings": [
            {
              "source": "detectiveconanworld.com",
              "quote": "انطلق عرض المحقق كونان على قناة سبيستون لأول مرة في مارس 2000."
            },
            {
              "source": "ar.wikipedia.org",
              "quote": "عُرضت دبلجة القناص (نسخة 2011) عبر سبيستون وتطبيق سبيستون غو عام 2021."
            },
            {
              "source": "ar.wikipedia.org",
              "quote": "بدأ عرض أبطال الديجيتال الجزء الأول على سبيستون عام 2001."
            }
          ],
          "difficulty": "easy",
          "variant": "between-songs"
        },
        {
          "key": "et-sp-hazeem-2001",
          "prompt": "وين تقع بداية «هزيم الرعد» بين «المحقق كونان» و«القناص 2011»؟",
          "brief": "بدأ عرض «هزيم الرعد» على سبيستون عام 2001 بين المحقق كونان (2000) ودبلجة القناص 2011 (2021).",
          "subject": [
            "هزيم الرعد",
            "سبيستون"
          ],
          "correctValue": 2001,
          "slider": {
            "mode": "between-anchors",
            "min": 2000,
            "max": 2021,
            "step": 1,
            "leftAnchor": "بداية المحقق كونان على سبيستون",
            "rightAnchor": "دبلجة القناص 2011 على سبيستون غو"
          },
          "readings": [
            {
              "source": "detectiveconanworld.com",
              "quote": "انطلق عرض المحقق كونان على قناة سبيستون لأول مرة في مارس 2000."
            },
            {
              "source": "ar.wikipedia.org",
              "quote": "عُرضت دبلجة القناص (نسخة 2011) عبر سبيستون غو عام 2021."
            },
            {
              "source": "ar.wikipedia.org",
              "quote": "عُرض هزيم الرعد لأول مرة على سبيستون عام 2001."
            }
          ],
          "difficulty": "easy",
          "variant": "between-songs"
        },
        {
          "key": "et-sp-hxh-classic-2005",
          "prompt": "وين تقع بداية «القناص (النسخة الكلاسيكية)» بين «المحقق كونان» و«القناص 2011»؟",
          "brief": "بدأ عرض النسخة الكلاسيكية من «القناص» على سبيستون عام 2005 بين المحقق كونان (2000) ودبلجة القناص 2011 (2021).",
          "subject": [
            "القناص",
            "سبيستون"
          ],
          "correctValue": 2005,
          "slider": {
            "mode": "between-anchors",
            "min": 2000,
            "max": 2021,
            "step": 1,
            "leftAnchor": "بداية المحقق كونان على سبيستون",
            "rightAnchor": "دبلجة القناص 2011 على سبيستون غو"
          },
          "readings": [
            {
              "source": "detectiveconanworld.com",
              "quote": "انطلق عرض المحقق كونان على قناة سبيستون لأول مرة في مارس 2000."
            },
            {
              "source": "ar.wikipedia.org",
              "quote": "عُرضت دبلجة القناص (نسخة 2011) عبر سبيستون غو عام 2021."
            },
            {
              "source": "ar.wikipedia.org",
              "quote": "بدأت دبلجة وعرض النسخة الكلاسيكية من القناص على سبيستون عام 2005."
            }
          ],
          "difficulty": "easy",
          "variant": "between-songs"
        }
      ]
    },
    {
      "familyKey": "character-colour-recall",
      "name": "تذكّر اللون",
      "description": "تُعرض صورة أصلية فيها القطعة المطلوبة بالألوان 3 ثوانٍ ثم تتحول أبيض وأسود، ويختار اللاعبون درجة لون قطعة واضحة ومشبّعة على دائرة الألوان 0..360°. الصورة: شخصية كرتون أيقونية من مسلسلات سبيستون، أو شعار المسلسل كما ظهر في الشارة. ممنوع الأسود والأبيض والرمادي والبني الباهت، وممنوع ذكر اسم اللون في السؤال. الصورة يجيبها المحرك، لا رسمة ولا جسم عام، والسؤال يسمّي القطعة في الصورة مثل «تذكّر لون بدلة هذا البطل». المحرك يقيس درجة اللون من الصورة المجلوبة (D-134).",
      "playerSolve": "ثبّت لون القطعة المطلوبة في الصورة خلال 3 ثوانٍ ثم اختر أقرب درجة لها على دائرة الألوان.",
      "modality": "image",
      "evidenceType": "image",
      "closestSliderMode": "colour-hue",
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
          "key": "character-outfit",
          "name": "لون الشخصية",
          "brief": "لون ملابس أو شعر شخصية سبيستون أيقونية (ممنوع الأبيض والأسود)",
          "closestSliderMode": "colour-hue"
        },
        {
          "key": "show-logo",
          "name": "لون الشعار",
          "brief": "لون مميز في شعار مسلسل سبيستون كما ظهر في الشارة",
          "closestSliderMode": "colour-hue"
        }
      ],
      "capacity": 80
    },
    {
      "familyKey": "voice-mimic",
      "name": "غنّ الشارة",
      "description": "مقطع شهير من شارة سبيستون الأصلية (مطلع الشارة أو اللازمة أو نداء مميز)، مدته 3–8 ثوانٍ، ويقلّد اللاعبون نفس البارت بالتسجيل ويحكم الذكاء الاصطناعي الأقرب للحن والنبرة والكلمات (0–100%). الشارة الأصلية المذاعة فقط — بلا كوفر ولا بيانو ولا ريمكس. بس المقاطع اللي يعرفها الكل، وصوت المغني لحاله وواضح.",
      "playerSolve": "اسمع مطلع الشارة أو لازمتها وغنّها بنفس اللحن والنبرة.",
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
          "name": "اللازمة المشهورة",
          "brief": "اللازمة اللي يرددها الكل من شارة سبيستون الأصلية، بنوع speech ومدة 3–8 ثوانٍ",
          "closestSliderMode": "voice-mimic"
        },
        {
          "key": "song-intro",
          "name": "مطلع الشارة",
          "brief": "أول جملة مغنّاة في شارة سبيستون الأصلية، بنوع speech ومدة 3–8 ثوانٍ",
          "closestSliderMode": "voice-mimic"
        },
        {
          "key": "vocal-signature",
          "name": "نداء أو صيحة مميزة",
          "brief": "نداء أو صيحة قصيرة تميّز الشارة، بنوع sound-effect ومدة 3–7 ثوانٍ",
          "closestSliderMode": "voice-mimic"
        },
        {
          "key": "funny-shout",
          "name": "نغمات تضحّك",
          "brief": "صيحة أو ضحكة قصيرة يعرفها الكل ويضحّك تقليدها («بااااتمااان»، ضحكة شرشبيل)، من المقاطع المختارة",
          "closestSliderMode": "voice-mimic"
        },
        {
          "key": "channel-voice",
          "name": "قلّد صوت القناة",
          "brief": "جملة من فواصل القناة («سنعود بعد قليل»)، كلام مو غناء، من المقاطع المختارة",
          "closestSliderMode": "voice-mimic"
        }
      ],
      "capacity": 33
    },
    {
      "familyKey": "lyric-to-show",
      "name": "من أي شارة؟",
      "description": "جملة أيقونية قصيرة (4 كلمات أو أقل) من شارة كرتون من قائمة سبيستون المثبّتة، بلا ذكر اسم الكرتون، واللاعب يختار اسم الكرتون من 4 خيارات بنفس المزاج والحقبة. يُمنع تكرار نفس الجملة المستخدمة في بطاقات القنبلة (D-007)، وتُستبعد أغاني القناة (يا طيبة، أنا وأخي، أنا وأختي).",
      "playerSolve": "اسمع الجملة في راسك بلحن الشارة، وميّز الكرتون بين أربع شارات بنفس المزاج.",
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
      "pausedReason": "Owner review 2026-12-26: قلت ما تبغى «من أي كرتون؟» في الأغاني.",
      "variants": [
        {
          "key": "quote-to-cartoon",
          "name": "من شارة أي كرتون؟",
          "brief": "جملة من 4 كلمات أو أقل من شارة سبيستون (بدون اسم الكرتون) و4 خيارات بنفس المزاج"
        }
      ],
      "capacity": 40
    },
    {
      "familyKey": "lyric-completion",
      "name": "كمّل الشارة",
      "description": "بداية جملة مشهورة من شارة سبيستون، ويختار اللاعب التكملة الصحيحة من 4 خيارات تركب على اللحن والوزن. شرط المالك الصارم (2026-12-13): التكملة (الجواب وكل خيار مشتّت) لازم تكون كلمة واحدة فقط، ومجموع المعروض والتكملة لا يتعدى 4 كلمات. يُمنع تكرار نفس السطر المستخدم في القنبلة (D-007)، والشارة من قائمة سبيستون المثبّتة فقط.",
      "playerSolve": "كمّل اللحن في راسك واختر الكلمة الوحيدة الصحيحة من أربع كلمات تركب على الوزن.",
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
      "pausedReason": "قرار المالك 2026-12-31: نص بس. النص الباقي في «أي كوكب؟».",
      "variants": [
        {
          "key": "one-word-completion",
          "name": "كمّل الشارة بكلمة واحدة",
          "brief": "مقطع قصير من الشارة وتكملته كلمة واحدة فقط في كل خيار (المعروض + التكملة ≤ 4 كلمات)"
        }
      ],
      "capacity": 40
    },
    {
      "familyKey": "song-in-drawings",
      "name": "الشارة بالرسمات",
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
          "capacity": 5,
          "prompt": "شارة أي كرتون؟"
        }
      ],
      "capacity": 5
    },
    {
      "familyKey": "theme-clip",
      "name": "الشارة من أي كرتون؟",
      "description": "مقطع 3 ثواني بالكثير يشتغل من نفسه على شاشة المجلس، والساعة تنتظره (قرار المالك 2026-12-27، عالم الموسيقى بس). المقطع مقصوص من مقطع «من أول نغمة» معتمد ومنشور في نفس السكوب، والمحرك يسمعه مرتين: يختار أوضح 3 ثواني، ثم يسمع القصة نفسها. الجواب اسم الكرتون، والمقطع ما يكون فيه اسمه مغنّى ولا منطوق. سؤال «من أي كرتون؟» مسموح هنا بس: المالك رجّعه لقنبلة سبيستون يوم 2026-12-27، وممنوع في بقية عالم الموسيقى. أغاني القناة («يا طيبة») ما تدخل هنا: ما لها كرتون. اللي فيه شك ينرفض. المحرك يكتب السؤال والجواب بدون نموذج، والمراجعة بالأذن دايم، وصانع الأسئلة التلقائي ما يسحب من هالعائلة. حصة الصوت سؤال من كل ثلاثة، وما يكون الأول.",
      "playerSolve": "تسمع الشارة وتقول الكرتون قبل ما يخلص المقطع.",
      "modality": "audio",
      "evidenceType": "audio",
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
          "key": "name-the-cartoon",
          "name": "الشارة من أي كرتون",
          "brief": "3 ثواني من شارة كرتون مشهورة، والجواب اسم الكرتون",
          "prompt": "الشارة من أي كرتون؟"
        }
      ],
      "capacity": 45
    },
    {
      "familyKey": "theme-last-word",
      "name": "كمّل الشارة",
      "description": "مقطع 3 ثواني بالكثير يشتغل من نفسه على شاشة المجلس، والساعة تنتظره (قرار المالك 2026-12-27، عالم الموسيقى بس). المقطع مقصوص من مقطع «من أول نغمة» معتمد ومنشور في نفس السكوب، والمحرك يسمعه مرتين: يختار أوضح 3 ثواني، ثم يسمع القصة نفسها. المقطع يوقف قبل آخر كلمة في السطر، والجواب هالكلمة. السطور من بنك «الكلمة الناقصة» (`lyric-missing-word`) بس، اللي كلمتها المخفية آخر كلمة وشارتها لها مقطع منشور. الكلمة ما تنسمع في المقطع أبدًا. اللي فيه شك ينرفض. المحرك يكتب السؤال والجواب بدون نموذج، والمراجعة بالأذن دايم، وصانع الأسئلة التلقائي ما يسحب من هالعائلة. حصة الصوت سؤال من كل ثلاثة، وما يكون الأول.",
      "playerSolve": "كمّل السطر في راسك، والكلمة تطلع لحالها.",
      "modality": "audio",
      "evidenceType": "audio",
      "scalability": "LOW",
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
          "key": "last-word",
          "name": "آخر كلمة",
          "brief": "المقطع يوقف قبل آخر كلمة من سطر في البنك",
          "prompt": "كمّل الشارة"
        }
      ],
      "capacity": 10
    },
    {
      "familyKey": "which-planet",
      "name": "على أي كوكب؟",
      "description": "كرتون مشهور والكوكب اللي كان عليه في سبيستون، أو شعار كوكب واسمه. السؤال بنصه وخياراته الأربعة من البنك (الصحيح أول واحد والمحرك يخلطها). كل كرتون له مصدرين. كرتون انتقل بين كوكبين ما يدخل، أو ما ينحط كوكبه الثاني خيار: «صقور الأرض» و«روبن هود» راحوا لمغامرات بعد 2013، فمغامرات ممنوعة في خياراتهم. ممنوع أي كرتون مو في البنك.",
      "playerSolve": "الكل يحلف إن القناص على أكشن، وهنا تصير القراءة.",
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
          "key": "show-planet",
          "name": "كوكب الكرتون",
          "brief": "«X» على أي كوكب؟"
        },
        {
          "key": "planet-slogan",
          "name": "شعار الكوكب",
          "brief": "مين «شعار الكوكب»؟"
        }
      ],
      "bank": [
        {
          "key": "planet-show-01",
          "variant": "show-planet",
          "difficulty": "medium",
          "brief": "«القناص» كان على كوكب مغامرات في سبيستون.",
          "subject": [
            "القناص",
            "سبيستون"
          ],
          "prompt": "«القناص» على أي كوكب؟",
          "options": [
            "مغامرات",
            "أكشن",
            "رياضة",
            "كوميديا"
          ],
          "reasons": [
            "«أكشن»: كوكب الإثارة والغموض، يروح له اللي يتذكّر القتال والحماس.",
            "«رياضة»: كوكب المباريات والمنافسات، وهذا مو منها.",
            "«كوميديا»: الكوكب الضاحك، يروح له اللي يتذكّر الضحك."
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%82%D8%A7%D8%A6%D9%85%D8%A9_%D8%A8%D8%B1%D8%A7%D9%85%D8%AC_%D9%82%D9%86%D8%A7%D8%A9_%D8%B3%D8%A8%D9%8A%D8%B3%D8%AA%D9%88%D9%86",
              "quote": "القناص … مغامرات"
            },
            {
              "source": "arabicshara.wixsite.com",
              "url": "https://arabicshara.wixsite.com/shara/kwkb-mghamrat",
              "quote": "صفحة «كوكب مغامرات» تدرج: القناص"
            },
            {
              "source": "anime-tooon.com",
              "url": "https://www.anime-tooon.com/threads/38801/",
              "quote": "أنميات سبيستونية || كوكب مغامرات … ~ القناص ~"
            }
          ]
        },
        {
          "key": "planet-show-02",
          "variant": "show-planet",
          "difficulty": "medium",
          "brief": "«أنا وأخي» كان على كوكب مغامرات في سبيستون.",
          "subject": [
            "أنا وأخي",
            "سبيستون"
          ],
          "prompt": "«أنا وأخي» على أي كوكب؟",
          "options": [
            "مغامرات",
            "زمردة",
            "كوميديا",
            "أكشن"
          ],
          "reasons": [
            "«زمردة»: كوكب البنات، يروح له اللي يتذكّر القصص الهادية.",
            "«كوميديا»: الكوكب الضاحك، يروح له اللي يتذكّر الضحك.",
            "«أكشن»: كوكب الإثارة والغموض، يروح له اللي يتذكّر القتال والحماس."
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%82%D8%A7%D8%A6%D9%85%D8%A9_%D8%A8%D8%B1%D8%A7%D9%85%D8%AC_%D9%82%D9%86%D8%A7%D8%A9_%D8%B3%D8%A8%D9%8A%D8%B3%D8%AA%D9%88%D9%86",
              "quote": "أنا وأخي … مغامرات"
            },
            {
              "source": "arabicshara.wixsite.com",
              "url": "https://arabicshara.wixsite.com/shara/kwkb-mghamrat",
              "quote": "صفحة «كوكب مغامرات» تدرج: أنا وأخي"
            }
          ]
        },
        {
          "key": "planet-show-03",
          "variant": "show-planet",
          "difficulty": "medium",
          "brief": "«سندباد» كان على كوكب مغامرات في سبيستون.",
          "subject": [
            "سندباد",
            "سبيستون"
          ],
          "prompt": "«سندباد» على أي كوكب؟",
          "options": [
            "مغامرات",
            "تاريخ",
            "أكشن",
            "كوميديا"
          ],
          "reasons": [
            "«تاريخ»: كوكب القصص القديمة، يروح له اللي يتذكّر الأجواء القديمة.",
            "«أكشن»: كوكب الإثارة والغموض، يروح له اللي يتذكّر القتال والحماس.",
            "«كوميديا»: الكوكب الضاحك، يروح له اللي يتذكّر الضحك."
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%82%D8%A7%D8%A6%D9%85%D8%A9_%D8%A8%D8%B1%D8%A7%D9%85%D8%AC_%D9%82%D9%86%D8%A7%D8%A9_%D8%B3%D8%A8%D9%8A%D8%B3%D8%AA%D9%88%D9%86",
              "quote": "سندباد … مغامرات"
            },
            {
              "source": "arabicshara.wixsite.com",
              "url": "https://arabicshara.wixsite.com/shara/kwkb-mghamrat",
              "quote": "صفحة «كوكب مغامرات» تدرج: سندباد"
            }
          ]
        },
        {
          "key": "planet-show-04",
          "variant": "show-planet",
          "difficulty": "medium",
          "brief": "«ماوكلي» كان على كوكب مغامرات في سبيستون.",
          "subject": [
            "ماوكلي",
            "سبيستون"
          ],
          "prompt": "«ماوكلي» على أي كوكب؟",
          "options": [
            "مغامرات",
            "أكشن",
            "كوميديا",
            "زمردة"
          ],
          "reasons": [
            "«أكشن»: كوكب الإثارة والغموض، يروح له اللي يتذكّر القتال والحماس.",
            "«كوميديا»: الكوكب الضاحك، يروح له اللي يتذكّر الضحك.",
            "«زمردة»: كوكب البنات، يروح له اللي يتذكّر القصص الهادية."
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%82%D8%A7%D8%A6%D9%85%D8%A9_%D8%A8%D8%B1%D8%A7%D9%85%D8%AC_%D9%82%D9%86%D8%A7%D8%A9_%D8%B3%D8%A8%D9%8A%D8%B3%D8%AA%D9%88%D9%86",
              "quote": "ماوكلي … مغامرات"
            },
            {
              "source": "arabicshara.wixsite.com",
              "url": "https://arabicshara.wixsite.com/shara/kwkb-mghamrat",
              "quote": "صفحة «كوكب مغامرات» تدرج: ماوكلي"
            }
          ]
        },
        {
          "key": "planet-show-05",
          "variant": "show-planet",
          "difficulty": "hard",
          "brief": "«توم سوير» كان على كوكب مغامرات في سبيستون.",
          "subject": [
            "توم سوير",
            "سبيستون"
          ],
          "prompt": "«توم سوير» على أي كوكب؟",
          "options": [
            "مغامرات",
            "كوميديا",
            "زمردة",
            "أكشن"
          ],
          "reasons": [
            "«كوميديا»: الكوكب الضاحك، يروح له اللي يتذكّر الضحك.",
            "«زمردة»: كوكب البنات، يروح له اللي يتذكّر القصص الهادية.",
            "«أكشن»: كوكب الإثارة والغموض، يروح له اللي يتذكّر القتال والحماس."
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%82%D8%A7%D8%A6%D9%85%D8%A9_%D8%A8%D8%B1%D8%A7%D9%85%D8%AC_%D9%82%D9%86%D8%A7%D8%A9_%D8%B3%D8%A8%D9%8A%D8%B3%D8%AA%D9%88%D9%86",
              "quote": "توم سوير … مغامرات"
            },
            {
              "source": "arabicshara.wixsite.com",
              "url": "https://arabicshara.wixsite.com/shara/kwkb-mghamrat",
              "quote": "صفحة «كوكب مغامرات» تدرج: توم سوير"
            }
          ]
        },
        {
          "key": "planet-show-06",
          "variant": "show-planet",
          "difficulty": "medium",
          "brief": "«عهد الأصدقاء» كان على كوكب مغامرات في سبيستون.",
          "subject": [
            "عهد الأصدقاء",
            "سبيستون"
          ],
          "prompt": "«عهد الأصدقاء» على أي كوكب؟",
          "options": [
            "مغامرات",
            "زمردة",
            "تاريخ",
            "أكشن"
          ],
          "reasons": [
            "«زمردة»: كوكب البنات، يروح له اللي يتذكّر القصص الهادية.",
            "«تاريخ»: كوكب القصص القديمة، يروح له اللي يتذكّر الأجواء القديمة.",
            "«أكشن»: كوكب الإثارة والغموض، يروح له اللي يتذكّر القتال والحماس."
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%82%D8%A7%D8%A6%D9%85%D8%A9_%D8%A8%D8%B1%D8%A7%D9%85%D8%AC_%D9%82%D9%86%D8%A7%D8%A9_%D8%B3%D8%A8%D9%8A%D8%B3%D8%AA%D9%88%D9%86",
              "quote": "عهد الأصدقاء … مغامرات"
            },
            {
              "source": "arabicshara.wixsite.com",
              "url": "https://arabicshara.wixsite.com/shara/kwkb-mghamrat",
              "quote": "صفحة «كوكب مغامرات» تدرج: عهد الأصدقاء"
            }
          ]
        },
        {
          "key": "planet-show-07",
          "variant": "show-planet",
          "difficulty": "medium",
          "brief": "«البؤساء» كان على كوكب مغامرات في سبيستون.",
          "subject": [
            "البؤساء",
            "سبيستون"
          ],
          "prompt": "«البؤساء» على أي كوكب؟",
          "options": [
            "مغامرات",
            "زمردة",
            "تاريخ",
            "أكشن"
          ],
          "reasons": [
            "«زمردة»: كوكب البنات، يروح له اللي يتذكّر القصص الهادية.",
            "«تاريخ»: كوكب القصص القديمة، يروح له اللي يتذكّر الأجواء القديمة.",
            "«أكشن»: كوكب الإثارة والغموض، يروح له اللي يتذكّر القتال والحماس."
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%82%D8%A7%D8%A6%D9%85%D8%A9_%D8%A8%D8%B1%D8%A7%D9%85%D8%AC_%D9%82%D9%86%D8%A7%D8%A9_%D8%B3%D8%A8%D9%8A%D8%B3%D8%AA%D9%88%D9%86",
              "quote": "البؤساء … مغامرات"
            },
            {
              "source": "arabicshara.wixsite.com",
              "url": "https://arabicshara.wixsite.com/shara/kwkb-mghamrat",
              "quote": "صفحة «كوكب مغامرات» تدرج: البؤساء"
            }
          ]
        },
        {
          "key": "planet-show-09",
          "variant": "show-planet",
          "difficulty": "medium",
          "brief": "«جريندايزر» كان على كوكب أكشن في سبيستون.",
          "subject": [
            "جريندايزر",
            "سبيستون"
          ],
          "prompt": "«جريندايزر» على أي كوكب؟",
          "options": [
            "أكشن",
            "مغامرات",
            "رياضة",
            "كوميديا"
          ],
          "reasons": [
            "«مغامرات»: كوكب الخيال والتشويق، يروح له اللي يتذكّر الرحلات.",
            "«رياضة»: كوكب المباريات والمنافسات، وهذا مو منها.",
            "«كوميديا»: الكوكب الضاحك، يروح له اللي يتذكّر الضحك."
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%82%D8%A7%D8%A6%D9%85%D8%A9_%D8%A8%D8%B1%D8%A7%D9%85%D8%AC_%D9%82%D9%86%D8%A7%D8%A9_%D8%B3%D8%A8%D9%8A%D8%B3%D8%AA%D9%88%D9%86",
              "quote": "جريندايزر … أكشن"
            },
            {
              "source": "arabicshara.wixsite.com",
              "url": "https://arabicshara.wixsite.com/shara/kwkb-aakshn",
              "quote": "صفحة «كوكب أكشن» تدرج: جراندايزر"
            }
          ]
        },
        {
          "key": "planet-show-10",
          "variant": "show-planet",
          "difficulty": "medium",
          "brief": "«الكابتن ماجد» كان على كوكب رياضة في سبيستون.",
          "subject": [
            "الكابتن ماجد",
            "سبيستون"
          ],
          "prompt": "«الكابتن ماجد» على أي كوكب؟",
          "options": [
            "رياضة",
            "أكشن",
            "مغامرات",
            "كوميديا"
          ],
          "reasons": [
            "«أكشن»: كوكب الإثارة والغموض، يروح له اللي يتذكّر القتال والحماس.",
            "«مغامرات»: كوكب الخيال والتشويق، يروح له اللي يتذكّر الرحلات.",
            "«كوميديا»: الكوكب الضاحك، يروح له اللي يتذكّر الضحك."
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%82%D8%A7%D8%A6%D9%85%D8%A9_%D8%A8%D8%B1%D8%A7%D9%85%D8%AC_%D9%82%D9%86%D8%A7%D8%A9_%D8%B3%D8%A8%D9%8A%D8%B3%D8%AA%D9%88%D9%86",
              "quote": "كابتن ماجد … رياضة"
            },
            {
              "source": "arabicshara.wixsite.com",
              "url": "https://arabicshara.wixsite.com/shara/kwkb-ryadhh",
              "quote": "صفحة «كوكب رياضة» تدرج: الكابتن ماجد"
            }
          ]
        },
        {
          "key": "planet-show-11",
          "variant": "show-planet",
          "difficulty": "medium",
          "brief": "«سلام دانك» كان على كوكب رياضة في سبيستون.",
          "subject": [
            "سلام دانك",
            "سبيستون"
          ],
          "prompt": "«سلام دانك» على أي كوكب؟",
          "options": [
            "رياضة",
            "أكشن",
            "كوميديا",
            "مغامرات"
          ],
          "reasons": [
            "«أكشن»: كوكب الإثارة والغموض، يروح له اللي يتذكّر القتال والحماس.",
            "«كوميديا»: الكوكب الضاحك، يروح له اللي يتذكّر الضحك.",
            "«مغامرات»: كوكب الخيال والتشويق، يروح له اللي يتذكّر الرحلات."
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%82%D8%A7%D8%A6%D9%85%D8%A9_%D8%A8%D8%B1%D8%A7%D9%85%D8%AC_%D9%82%D9%86%D8%A7%D8%A9_%D8%B3%D8%A8%D9%8A%D8%B3%D8%AA%D9%88%D9%86",
              "quote": "سلام دانك … رياضة"
            },
            {
              "source": "arabicshara.wixsite.com",
              "url": "https://arabicshara.wixsite.com/shara/kwkb-ryadhh",
              "quote": "صفحة «كوكب رياضة» تدرج: سلام دانك"
            }
          ]
        },
        {
          "key": "planet-show-12",
          "variant": "show-planet",
          "difficulty": "medium",
          "brief": "«الرمية الملتهبة» كان على كوكب رياضة في سبيستون.",
          "subject": [
            "الرمية الملتهبة",
            "سبيستون"
          ],
          "prompt": "«الرمية الملتهبة» على أي كوكب؟",
          "options": [
            "رياضة",
            "أكشن",
            "مغامرات",
            "كوميديا"
          ],
          "reasons": [
            "«أكشن»: كوكب الإثارة والغموض، يروح له اللي يتذكّر القتال والحماس.",
            "«مغامرات»: كوكب الخيال والتشويق، يروح له اللي يتذكّر الرحلات.",
            "«كوميديا»: الكوكب الضاحك، يروح له اللي يتذكّر الضحك."
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%82%D8%A7%D8%A6%D9%85%D8%A9_%D8%A8%D8%B1%D8%A7%D9%85%D8%AC_%D9%82%D9%86%D8%A7%D8%A9_%D8%B3%D8%A8%D9%8A%D8%B3%D8%AA%D9%88%D9%86",
              "quote": "الرمية الملتهبة … رياضة"
            },
            {
              "source": "arabicshara.wixsite.com",
              "url": "https://arabicshara.wixsite.com/shara/kwkb-ryadhh",
              "quote": "صفحة «كوكب رياضة» تدرج: الرمية الملتهبة"
            }
          ]
        },
        {
          "key": "planet-show-13",
          "variant": "show-planet",
          "difficulty": "hard",
          "brief": "«أبطال الكرة» كان على كوكب رياضة في سبيستون.",
          "subject": [
            "أبطال الكرة",
            "سبيستون"
          ],
          "prompt": "«أبطال الكرة» على أي كوكب؟",
          "options": [
            "رياضة",
            "أكشن",
            "مغامرات",
            "كوميديا"
          ],
          "reasons": [
            "«أكشن»: كوكب الإثارة والغموض، يروح له اللي يتذكّر القتال والحماس.",
            "«مغامرات»: كوكب الخيال والتشويق، يروح له اللي يتذكّر الرحلات.",
            "«كوميديا»: الكوكب الضاحك، يروح له اللي يتذكّر الضحك."
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%82%D8%A7%D8%A6%D9%85%D8%A9_%D8%A8%D8%B1%D8%A7%D9%85%D8%AC_%D9%82%D9%86%D8%A7%D8%A9_%D8%B3%D8%A8%D9%8A%D8%B3%D8%AA%D9%88%D9%86",
              "quote": "أبطال الكرة … رياضة"
            },
            {
              "source": "arabicshara.wixsite.com",
              "url": "https://arabicshara.wixsite.com/shara/kwkb-ryadhh",
              "quote": "صفحة «كوكب رياضة» تدرج: أبطال الكرة"
            }
          ]
        },
        {
          "key": "planet-show-14",
          "variant": "show-planet",
          "difficulty": "medium",
          "brief": "«سابق ولاحق» كان على كوكب رياضة في سبيستون.",
          "subject": [
            "سابق ولاحق",
            "سبيستون"
          ],
          "prompt": "«سابق ولاحق» على أي كوكب؟",
          "options": [
            "رياضة",
            "أكشن",
            "مغامرات",
            "كوميديا"
          ],
          "reasons": [
            "«أكشن»: كوكب الإثارة والغموض، يروح له اللي يتذكّر القتال والحماس.",
            "«مغامرات»: كوكب الخيال والتشويق، يروح له اللي يتذكّر الرحلات.",
            "«كوميديا»: الكوكب الضاحك، يروح له اللي يتذكّر الضحك."
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%82%D8%A7%D8%A6%D9%85%D8%A9_%D8%A8%D8%B1%D8%A7%D9%85%D8%AC_%D9%82%D9%86%D8%A7%D8%A9_%D8%B3%D8%A8%D9%8A%D8%B3%D8%AA%D9%88%D9%86",
              "quote": "سابق ولاحق … رياضة"
            },
            {
              "source": "arabicshara.wixsite.com",
              "url": "https://arabicshara.wixsite.com/shara/kwkb-ryadhh",
              "quote": "صفحة «كوكب رياضة» تدرج: سابق ولاحق"
            }
          ]
        },
        {
          "key": "planet-show-15",
          "variant": "show-planet",
          "difficulty": "medium",
          "brief": "«همتارو» كان على كوكب زمردة في سبيستون.",
          "subject": [
            "همتارو",
            "سبيستون"
          ],
          "prompt": "«همتارو» على أي كوكب؟",
          "options": [
            "زمردة",
            "كوميديا",
            "مغامرات",
            "أكشن"
          ],
          "reasons": [
            "«كوميديا»: الكوكب الضاحك، يروح له اللي يتذكّر الضحك.",
            "«مغامرات»: كوكب الخيال والتشويق، يروح له اللي يتذكّر الرحلات.",
            "«أكشن»: كوكب الإثارة والغموض، يروح له اللي يتذكّر القتال والحماس."
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%82%D8%A7%D8%A6%D9%85%D8%A9_%D8%A8%D8%B1%D8%A7%D9%85%D8%AC_%D9%82%D9%86%D8%A7%D8%A9_%D8%B3%D8%A8%D9%8A%D8%B3%D8%AA%D9%88%D9%86",
              "quote": "همتارو … زمردة"
            },
            {
              "source": "arabicshara.wixsite.com",
              "url": "https://arabicshara.wixsite.com/shara/kwkb-zmrdh",
              "quote": "صفحة «كوكب زمردة» تدرج: همتارو"
            }
          ]
        },
        {
          "key": "planet-show-16",
          "variant": "show-planet",
          "difficulty": "hard",
          "brief": "«الحديقة السرية» كان على كوكب زمردة في سبيستون.",
          "subject": [
            "الحديقة السرية",
            "سبيستون"
          ],
          "prompt": "«الحديقة السرية» على أي كوكب؟",
          "options": [
            "زمردة",
            "مغامرات",
            "تاريخ",
            "كوميديا"
          ],
          "reasons": [
            "«مغامرات»: كوكب الخيال والتشويق، يروح له اللي يتذكّر الرحلات.",
            "«تاريخ»: كوكب القصص القديمة، يروح له اللي يتذكّر الأجواء القديمة.",
            "«كوميديا»: الكوكب الضاحك، يروح له اللي يتذكّر الضحك."
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%82%D8%A7%D8%A6%D9%85%D8%A9_%D8%A8%D8%B1%D8%A7%D9%85%D8%AC_%D9%82%D9%86%D8%A7%D8%A9_%D8%B3%D8%A8%D9%8A%D8%B3%D8%AA%D9%88%D9%86",
              "quote": "الحديقة السرية … زمردة"
            },
            {
              "source": "arabicshara.wixsite.com",
              "url": "https://arabicshara.wixsite.com/shara/kwkb-zmrdh",
              "quote": "صفحة «كوكب زمردة» تدرج: الحديقة السرية"
            }
          ]
        },
        {
          "key": "planet-show-17",
          "variant": "show-planet",
          "difficulty": "medium",
          "brief": "«سندريلا» كان على كوكب زمردة في سبيستون.",
          "subject": [
            "سندريلا",
            "سبيستون"
          ],
          "prompt": "«سندريلا» على أي كوكب؟",
          "options": [
            "زمردة",
            "مغامرات",
            "كوميديا",
            "تاريخ"
          ],
          "reasons": [
            "«مغامرات»: كوكب الخيال والتشويق، يروح له اللي يتذكّر الرحلات.",
            "«كوميديا»: الكوكب الضاحك، يروح له اللي يتذكّر الضحك.",
            "«تاريخ»: كوكب القصص القديمة، يروح له اللي يتذكّر الأجواء القديمة."
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%82%D8%A7%D8%A6%D9%85%D8%A9_%D8%A8%D8%B1%D8%A7%D9%85%D8%AC_%D9%82%D9%86%D8%A7%D8%A9_%D8%B3%D8%A8%D9%8A%D8%B3%D8%AA%D9%88%D9%86",
              "quote": "سندريلا … زمردة"
            },
            {
              "source": "arabicshara.wixsite.com",
              "url": "https://arabicshara.wixsite.com/shara/kwkb-zmrdh",
              "quote": "صفحة «كوكب زمردة» تدرج: سندريلا"
            }
          ]
        },
        {
          "key": "planet-show-18",
          "variant": "show-planet",
          "difficulty": "hard",
          "brief": "«لحن الحياة» كان على كوكب زمردة في سبيستون.",
          "subject": [
            "لحن الحياة",
            "سبيستون"
          ],
          "prompt": "«لحن الحياة» على أي كوكب؟",
          "options": [
            "زمردة",
            "مغامرات",
            "تاريخ",
            "كوميديا"
          ],
          "reasons": [
            "«مغامرات»: كوكب الخيال والتشويق، يروح له اللي يتذكّر الرحلات.",
            "«تاريخ»: كوكب القصص القديمة، يروح له اللي يتذكّر الأجواء القديمة.",
            "«كوميديا»: الكوكب الضاحك، يروح له اللي يتذكّر الضحك."
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%82%D8%A7%D8%A6%D9%85%D8%A9_%D8%A8%D8%B1%D8%A7%D9%85%D8%AC_%D9%82%D9%86%D8%A7%D8%A9_%D8%B3%D8%A8%D9%8A%D8%B3%D8%AA%D9%88%D9%86",
              "quote": "لحن الحياة … زمردة"
            },
            {
              "source": "arabicshara.wixsite.com",
              "url": "https://arabicshara.wixsite.com/shara/kwkb-zmrdh",
              "quote": "صفحة «كوكب زمردة» تدرج: لحن الحياة"
            }
          ]
        },
        {
          "key": "planet-show-19",
          "variant": "show-planet",
          "difficulty": "medium",
          "brief": "«القناع» كان على كوكب كوميديا في سبيستون.",
          "subject": [
            "القناع",
            "سبيستون"
          ],
          "prompt": "«القناع» على أي كوكب؟",
          "options": [
            "كوميديا",
            "أكشن",
            "مغامرات",
            "رياضة"
          ],
          "reasons": [
            "«أكشن»: كوكب الإثارة والغموض، يروح له اللي يتذكّر القتال والحماس.",
            "«مغامرات»: كوكب الخيال والتشويق، يروح له اللي يتذكّر الرحلات.",
            "«رياضة»: كوكب المباريات والمنافسات، وهذا مو منها."
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%82%D8%A7%D8%A6%D9%85%D8%A9_%D8%A8%D8%B1%D8%A7%D9%85%D8%AC_%D9%82%D9%86%D8%A7%D8%A9_%D8%B3%D8%A8%D9%8A%D8%B3%D8%AA%D9%88%D9%86",
              "quote": "القناع … كوميديا"
            },
            {
              "source": "arabicshara.wixsite.com",
              "url": "https://arabicshara.wixsite.com/shara/kwkb-kwmydya",
              "quote": "صفحة «كوكب كوميديا» تدرج: القناع"
            }
          ]
        },
        {
          "key": "planet-show-20",
          "variant": "show-planet",
          "difficulty": "medium",
          "brief": "«دورايمون» كان على كوكب كوميديا في سبيستون.",
          "subject": [
            "دورايمون",
            "سبيستون"
          ],
          "prompt": "«دورايمون» على أي كوكب؟",
          "options": [
            "كوميديا",
            "مغامرات",
            "أكشن",
            "زمردة"
          ],
          "reasons": [
            "«مغامرات»: كوكب الخيال والتشويق، يروح له اللي يتذكّر الرحلات.",
            "«أكشن»: كوكب الإثارة والغموض، يروح له اللي يتذكّر القتال والحماس.",
            "«زمردة»: كوكب البنات، يروح له اللي يتذكّر القصص الهادية."
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%82%D8%A7%D8%A6%D9%85%D8%A9_%D8%A8%D8%B1%D8%A7%D9%85%D8%AC_%D9%82%D9%86%D8%A7%D8%A9_%D8%B3%D8%A8%D9%8A%D8%B3%D8%AA%D9%88%D9%86",
              "quote": "دورايمون … كوميديا"
            },
            {
              "source": "arabicshara.wixsite.com",
              "url": "https://arabicshara.wixsite.com/shara/kwkb-kwmydya",
              "quote": "صفحة «كوكب كوميديا» تدرج: دورايمون"
            }
          ]
        },
        {
          "key": "planet-show-21",
          "variant": "show-planet",
          "difficulty": "hard",
          "brief": "«تايني تون» كان على كوكب كوميديا في سبيستون.",
          "subject": [
            "تايني تون",
            "سبيستون"
          ],
          "prompt": "«تايني تون» على أي كوكب؟",
          "options": [
            "كوميديا",
            "مغامرات",
            "أكشن",
            "رياضة"
          ],
          "reasons": [
            "«مغامرات»: كوكب الخيال والتشويق، يروح له اللي يتذكّر الرحلات.",
            "«أكشن»: كوكب الإثارة والغموض، يروح له اللي يتذكّر القتال والحماس.",
            "«رياضة»: كوكب المباريات والمنافسات، وهذا مو منها."
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%82%D8%A7%D8%A6%D9%85%D8%A9_%D8%A8%D8%B1%D8%A7%D9%85%D8%AC_%D9%82%D9%86%D8%A7%D8%A9_%D8%B3%D8%A8%D9%8A%D8%B3%D8%AA%D9%88%D9%86",
              "quote": "تايني تون … كوميديا"
            },
            {
              "source": "arabicshara.wixsite.com",
              "url": "https://arabicshara.wixsite.com/shara/kwkb-kwmydya",
              "quote": "صفحة «كوكب كوميديا» تدرج: تايني تون"
            }
          ]
        },
        {
          "key": "planet-show-22",
          "variant": "show-planet",
          "difficulty": "medium",
          "brief": "«المحقق كونان» كان على كوكب أكشن في سبيستون.",
          "subject": [
            "المحقق كونان",
            "سبيستون"
          ],
          "prompt": "«المحقق كونان» على أي كوكب؟",
          "options": [
            "أكشن",
            "مغامرات",
            "كوميديا",
            "رياضة"
          ],
          "reasons": [
            "«مغامرات»: كوكب الخيال والتشويق، يروح له اللي يتذكّر الرحلات.",
            "«كوميديا»: الكوكب الضاحك، يروح له اللي يتذكّر الضحك.",
            "«رياضة»: كوكب المباريات والمنافسات، وهذا مو منها."
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%82%D8%A7%D8%A6%D9%85%D8%A9_%D8%A8%D8%B1%D8%A7%D9%85%D8%AC_%D9%82%D9%86%D8%A7%D8%A9_%D8%B3%D8%A8%D9%8A%D8%B3%D8%AA%D9%88%D9%86",
              "quote": "المحقق كونان … أكشن"
            },
            {
              "source": "spacetoon.fandom.com",
              "url": "https://spacetoon.fandom.com/wiki/Detective_Conan",
              "quote": "planets_aired_on=[[Action]] (Spacetoon Arabic)"
            }
          ]
        },
        {
          "key": "planet-show-23",
          "variant": "show-planet",
          "difficulty": "medium",
          "brief": "«داي الشجاع» كان على كوكب أكشن في سبيستون.",
          "subject": [
            "داي الشجاع",
            "سبيستون"
          ],
          "prompt": "«داي الشجاع» على أي كوكب؟",
          "options": [
            "أكشن",
            "مغامرات",
            "رياضة",
            "كوميديا"
          ],
          "reasons": [
            "«مغامرات»: كوكب الخيال والتشويق، يروح له اللي يتذكّر الرحلات.",
            "«رياضة»: كوكب المباريات والمنافسات، وهذا مو منها.",
            "«كوميديا»: الكوكب الضاحك، يروح له اللي يتذكّر الضحك."
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%82%D8%A7%D8%A6%D9%85%D8%A9_%D8%A8%D8%B1%D8%A7%D9%85%D8%AC_%D9%82%D9%86%D8%A7%D8%A9_%D8%B3%D8%A8%D9%8A%D8%B3%D8%AA%D9%88%D9%86",
              "quote": "داي الشجاع … أكشن"
            },
            {
              "source": "spacetoon.fandom.com",
              "url": "https://spacetoon.fandom.com/wiki/Dragon_Quest",
              "quote": "planets_aired_on=[[Action]] (Spacetoon Arabic)"
            }
          ]
        },
        {
          "key": "planet-show-24",
          "variant": "show-planet",
          "difficulty": "medium",
          "brief": "«باتمان» كان على كوكب أكشن في سبيستون.",
          "subject": [
            "باتمان",
            "سبيستون"
          ],
          "prompt": "«باتمان» على أي كوكب؟",
          "options": [
            "أكشن",
            "مغامرات",
            "كوميديا",
            "رياضة"
          ],
          "reasons": [
            "«مغامرات»: كوكب الخيال والتشويق، يروح له اللي يتذكّر الرحلات.",
            "«كوميديا»: الكوكب الضاحك، يروح له اللي يتذكّر الضحك.",
            "«رياضة»: كوكب المباريات والمنافسات، وهذا مو منها."
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%82%D8%A7%D8%A6%D9%85%D8%A9_%D8%A8%D8%B1%D8%A7%D9%85%D8%AC_%D9%82%D9%86%D8%A7%D8%A9_%D8%B3%D8%A8%D9%8A%D8%B3%D8%AA%D9%88%D9%86",
              "quote": "باتمان … أكشن"
            },
            {
              "source": "spacetoon.fandom.com",
              "url": "https://spacetoon.fandom.com/wiki/Batman:_The_Animated_Series",
              "quote": "planets_aired_on=[[Action]] (Spacetoon Arabic"
            }
          ]
        },
        {
          "key": "planet-show-25",
          "variant": "show-planet",
          "difficulty": "medium",
          "brief": "«دراغون بول» كان على كوكب أكشن في سبيستون.",
          "subject": [
            "دراغون بول",
            "سبيستون"
          ],
          "prompt": "«دراغون بول» على أي كوكب؟",
          "options": [
            "أكشن",
            "مغامرات",
            "رياضة",
            "كوميديا"
          ],
          "reasons": [
            "«مغامرات»: كوكب الخيال والتشويق، يروح له اللي يتذكّر الرحلات.",
            "«رياضة»: كوكب المباريات والمنافسات، وهذا مو منها.",
            "«كوميديا»: الكوكب الضاحك، يروح له اللي يتذكّر الضحك."
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%82%D8%A7%D8%A6%D9%85%D8%A9_%D8%A8%D8%B1%D8%A7%D9%85%D8%AC_%D9%82%D9%86%D8%A7%D8%A9_%D8%B3%D8%A8%D9%8A%D8%B3%D8%AA%D9%88%D9%86",
              "quote": "دراغون بول … أكشن"
            },
            {
              "source": "spacetoon.fandom.com",
              "url": "https://spacetoon.fandom.com/wiki/Action",
              "quote": "Action page, Programming: Dragon Ball (and Z)"
            }
          ]
        },
        {
          "key": "planet-show-26",
          "variant": "show-planet",
          "difficulty": "medium",
          "brief": "«أبطال الديجيتال» كان على كوكب أكشن في سبيستون.",
          "subject": [
            "أبطال الديجيتال",
            "سبيستون"
          ],
          "prompt": "«أبطال الديجيتال» على أي كوكب؟",
          "options": [
            "أكشن",
            "مغامرات",
            "كوميديا",
            "رياضة"
          ],
          "reasons": [
            "«مغامرات»: كوكب الخيال والتشويق، يروح له اللي يتذكّر الرحلات.",
            "«كوميديا»: الكوكب الضاحك، يروح له اللي يتذكّر الضحك.",
            "«رياضة»: كوكب المباريات والمنافسات، وهذا مو منها."
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%82%D8%A7%D8%A6%D9%85%D8%A9_%D8%A8%D8%B1%D8%A7%D9%85%D8%AC_%D9%82%D9%86%D8%A7%D8%A9_%D8%B3%D8%A8%D9%8A%D8%B3%D8%AA%D9%88%D9%86",
              "quote": "أبطال الديجيتال … أكشن"
            },
            {
              "source": "spacetoon.fandom.com",
              "url": "https://spacetoon.fandom.com/wiki/Action",
              "quote": "Action page, Programming: Digimon Adventure"
            }
          ]
        },
        {
          "key": "planet-show-27",
          "variant": "show-planet",
          "difficulty": "medium",
          "brief": "«ناروتو» كان على كوكب أكشن في سبيستون.",
          "subject": [
            "ناروتو",
            "سبيستون"
          ],
          "prompt": "«ناروتو» على أي كوكب؟",
          "options": [
            "أكشن",
            "مغامرات",
            "رياضة",
            "زمردة"
          ],
          "reasons": [
            "«مغامرات»: كوكب الخيال والتشويق، يروح له اللي يتذكّر الرحلات.",
            "«رياضة»: كوكب المباريات والمنافسات، وهذا مو منها.",
            "«زمردة»: كوكب البنات، يروح له اللي يتذكّر القصص الهادية."
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%82%D8%A7%D8%A6%D9%85%D8%A9_%D8%A8%D8%B1%D8%A7%D9%85%D8%AC_%D9%82%D9%86%D8%A7%D8%A9_%D8%B3%D8%A8%D9%8A%D8%B3%D8%AA%D9%88%D9%86",
              "quote": "ناروتو … أكشن"
            },
            {
              "source": "spacetoon.fandom.com",
              "url": "https://spacetoon.fandom.com/wiki/Action",
              "quote": "Action page, Programming: Naruto"
            }
          ]
        },
        {
          "key": "planet-show-28",
          "variant": "show-planet",
          "difficulty": "medium",
          "brief": "«عدنان ولينا» كان على كوكب مغامرات في سبيستون.",
          "subject": [
            "عدنان ولينا",
            "سبيستون"
          ],
          "prompt": "«عدنان ولينا» على أي كوكب؟",
          "options": [
            "مغامرات",
            "أكشن",
            "زمردة",
            "كوميديا"
          ],
          "reasons": [
            "«أكشن»: كوكب الإثارة والغموض، يروح له اللي يتذكّر القتال والحماس.",
            "«زمردة»: كوكب البنات، يروح له اللي يتذكّر القصص الهادية.",
            "«كوميديا»: الكوكب الضاحك، يروح له اللي يتذكّر الضحك."
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%82%D8%A7%D8%A6%D9%85%D8%A9_%D8%A8%D8%B1%D8%A7%D9%85%D8%AC_%D9%82%D9%86%D8%A7%D8%A9_%D8%B3%D8%A8%D9%8A%D8%B3%D8%AA%D9%88%D9%86",
              "quote": "عدنان ولينا … مغامرات"
            },
            {
              "source": "spacetoon.fandom.com",
              "url": "https://spacetoon.fandom.com/wiki/Future_Boy_Conan",
              "quote": "planets_aired_on=[[Adventure]]"
            }
          ]
        },
        {
          "key": "planet-show-29",
          "variant": "show-planet",
          "difficulty": "medium",
          "brief": "«السنافر» كان على كوكب مغامرات في سبيستون.",
          "subject": [
            "السنافر",
            "سبيستون"
          ],
          "prompt": "«السنافر» على أي كوكب؟",
          "options": [
            "مغامرات",
            "كوميديا",
            "زمردة",
            "أكشن"
          ],
          "reasons": [
            "«كوميديا»: الكوكب الضاحك، يروح له اللي يتذكّر الضحك.",
            "«زمردة»: كوكب البنات، يروح له اللي يتذكّر القصص الهادية.",
            "«أكشن»: كوكب الإثارة والغموض، يروح له اللي يتذكّر القتال والحماس."
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%82%D8%A7%D8%A6%D9%85%D8%A9_%D8%A8%D8%B1%D8%A7%D9%85%D8%AC_%D9%82%D9%86%D8%A7%D8%A9_%D8%B3%D8%A8%D9%8A%D8%B3%D8%AA%D9%88%D9%86",
              "quote": "السنافر … مغامرات"
            },
            {
              "source": "spacetoon.fandom.com",
              "url": "https://spacetoon.fandom.com/wiki/Adventure",
              "quote": "Adventure page, Programming: The Smurfs"
            }
          ]
        },
        {
          "key": "planet-show-30",
          "variant": "show-planet",
          "difficulty": "medium",
          "brief": "«ون بيس» كان على كوكب مغامرات في سبيستون.",
          "subject": [
            "ون بيس",
            "سبيستون"
          ],
          "prompt": "«ون بيس» على أي كوكب؟",
          "options": [
            "مغامرات",
            "أكشن",
            "كوميديا",
            "رياضة"
          ],
          "reasons": [
            "«أكشن»: كوكب الإثارة والغموض، يروح له اللي يتذكّر القتال والحماس.",
            "«كوميديا»: الكوكب الضاحك، يروح له اللي يتذكّر الضحك.",
            "«رياضة»: كوكب المباريات والمنافسات، وهذا مو منها."
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%82%D8%A7%D8%A6%D9%85%D8%A9_%D8%A8%D8%B1%D8%A7%D9%85%D8%AC_%D9%82%D9%86%D8%A7%D8%A9_%D8%B3%D8%A8%D9%8A%D8%B3%D8%AA%D9%88%D9%86",
              "quote": "ون بيس … مغامرات"
            },
            {
              "source": "spacetoon.fandom.com",
              "url": "https://spacetoon.fandom.com/wiki/Adventure",
              "quote": "Adventure page, Programming: One Piece"
            }
          ]
        },
        {
          "key": "planet-show-31",
          "variant": "show-planet",
          "difficulty": "medium",
          "brief": "«سوبر ماريو» كان على كوكب مغامرات في سبيستون.",
          "subject": [
            "سوبر ماريو",
            "سبيستون"
          ],
          "prompt": "«سوبر ماريو» على أي كوكب؟",
          "options": [
            "مغامرات",
            "كوميديا",
            "أكشن",
            "رياضة"
          ],
          "reasons": [
            "«كوميديا»: الكوكب الضاحك، يروح له اللي يتذكّر الضحك.",
            "«أكشن»: كوكب الإثارة والغموض، يروح له اللي يتذكّر القتال والحماس.",
            "«رياضة»: كوكب المباريات والمنافسات، وهذا مو منها."
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%82%D8%A7%D8%A6%D9%85%D8%A9_%D8%A8%D8%B1%D8%A7%D9%85%D8%AC_%D9%82%D9%86%D8%A7%D8%A9_%D8%B3%D8%A8%D9%8A%D8%B3%D8%AA%D9%88%D9%86",
              "quote": "سوبر ماريو … مغامرات"
            },
            {
              "source": "spacetoon.fandom.com",
              "url": "https://spacetoon.fandom.com/wiki/Super_Mario_World",
              "quote": "planets_aired_on=[[Adventure]] (Spacetoon Arabic)"
            }
          ]
        },
        {
          "key": "planet-show-32",
          "variant": "show-planet",
          "difficulty": "medium",
          "brief": "«توم وجيري» كان على كوكب كوميديا في سبيستون.",
          "subject": [
            "توم وجيري",
            "سبيستون"
          ],
          "prompt": "«توم وجيري» على أي كوكب؟",
          "options": [
            "كوميديا",
            "مغامرات",
            "أكشن",
            "رياضة"
          ],
          "reasons": [
            "«مغامرات»: كوكب الخيال والتشويق، يروح له اللي يتذكّر الرحلات.",
            "«أكشن»: كوكب الإثارة والغموض، يروح له اللي يتذكّر القتال والحماس.",
            "«رياضة»: كوكب المباريات والمنافسات، وهذا مو منها."
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%82%D8%A7%D8%A6%D9%85%D8%A9_%D8%A8%D8%B1%D8%A7%D9%85%D8%AC_%D9%82%D9%86%D8%A7%D8%A9_%D8%B3%D8%A8%D9%8A%D8%B3%D8%AA%D9%88%D9%86",
              "quote": "توم وجيري … كوميديا"
            },
            {
              "source": "spacetoon.fandom.com",
              "url": "https://spacetoon.fandom.com/wiki/Tom_%26_Jerry",
              "quote": "planets_aired_on=[[Comedy]] (Spacetoon Arabic)"
            }
          ]
        },
        {
          "key": "planet-show-33",
          "variant": "show-planet",
          "difficulty": "medium",
          "brief": "«نقار الخشب» كان على كوكب كوميديا في سبيستون.",
          "subject": [
            "نقار الخشب",
            "سبيستون"
          ],
          "prompt": "«نقار الخشب» على أي كوكب؟",
          "options": [
            "كوميديا",
            "مغامرات",
            "أكشن",
            "رياضة"
          ],
          "reasons": [
            "«مغامرات»: كوكب الخيال والتشويق، يروح له اللي يتذكّر الرحلات.",
            "«أكشن»: كوكب الإثارة والغموض، يروح له اللي يتذكّر القتال والحماس.",
            "«رياضة»: كوكب المباريات والمنافسات، وهذا مو منها."
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%82%D8%A7%D8%A6%D9%85%D8%A9_%D8%A8%D8%B1%D8%A7%D9%85%D8%AC_%D9%82%D9%86%D8%A7%D8%A9_%D8%B3%D8%A8%D9%8A%D8%B3%D8%AA%D9%88%D9%86",
              "quote": "نقار الخشب … كوميديا"
            },
            {
              "source": "spacetoon.fandom.com",
              "url": "https://spacetoon.fandom.com/wiki/Comedy",
              "quote": "Comedy page, Programming: Woody Woodpecker"
            }
          ]
        },
        {
          "key": "planet-show-34",
          "variant": "show-planet",
          "difficulty": "medium",
          "brief": "«سكوبي دو» كان على كوكب كوميديا في سبيستون.",
          "subject": [
            "سكوبي دو",
            "سبيستون"
          ],
          "prompt": "«سكوبي دو» على أي كوكب؟",
          "options": [
            "كوميديا",
            "مغامرات",
            "أكشن",
            "رياضة"
          ],
          "reasons": [
            "«مغامرات»: كوكب الخيال والتشويق، يروح له اللي يتذكّر الرحلات.",
            "«أكشن»: كوكب الإثارة والغموض، يروح له اللي يتذكّر القتال والحماس.",
            "«رياضة»: كوكب المباريات والمنافسات، وهذا مو منها."
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%82%D8%A7%D8%A6%D9%85%D8%A9_%D8%A8%D8%B1%D8%A7%D9%85%D8%AC_%D9%82%D9%86%D8%A7%D8%A9_%D8%B3%D8%A8%D9%8A%D8%B3%D8%AA%D9%88%D9%86",
              "quote": "سكوبي دو … كوميديا"
            },
            {
              "source": "spacetoon.fandom.com",
              "url": "https://spacetoon.fandom.com/wiki/Comedy",
              "quote": "Comedy page, Programming: Scooby-Doo, Where Are You!"
            }
          ]
        },
        {
          "key": "planet-show-35",
          "variant": "show-planet",
          "difficulty": "medium",
          "brief": "«سالي» كان على كوكب زمردة في سبيستون.",
          "subject": [
            "سالي",
            "سبيستون"
          ],
          "prompt": "«سالي» على أي كوكب؟",
          "options": [
            "زمردة",
            "مغامرات",
            "تاريخ",
            "كوميديا"
          ],
          "reasons": [
            "«مغامرات»: كوكب الخيال والتشويق، يروح له اللي يتذكّر الرحلات.",
            "«تاريخ»: كوكب القصص القديمة، يروح له اللي يتذكّر الأجواء القديمة.",
            "«كوميديا»: الكوكب الضاحك، يروح له اللي يتذكّر الضحك."
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%82%D8%A7%D8%A6%D9%85%D8%A9_%D8%A8%D8%B1%D8%A7%D9%85%D8%AC_%D9%82%D9%86%D8%A7%D8%A9_%D8%B3%D8%A8%D9%8A%D8%B3%D8%AA%D9%88%D9%86",
              "quote": "سالي … زمردة"
            },
            {
              "source": "spacetoon.fandom.com",
              "url": "https://spacetoon.fandom.com/wiki/Zumorroda",
              "quote": "Zumorroda page, Programming: Princess Sarah"
            }
          ]
        },
        {
          "key": "planet-show-36",
          "variant": "show-planet",
          "difficulty": "medium",
          "brief": "«ساندي بل» كان على كوكب زمردة في سبيستون.",
          "subject": [
            "ساندي بل",
            "سبيستون"
          ],
          "prompt": "«ساندي بل» على أي كوكب؟",
          "options": [
            "زمردة",
            "مغامرات",
            "كوميديا",
            "أكشن"
          ],
          "reasons": [
            "«مغامرات»: كوكب الخيال والتشويق، يروح له اللي يتذكّر الرحلات.",
            "«كوميديا»: الكوكب الضاحك، يروح له اللي يتذكّر الضحك.",
            "«أكشن»: كوكب الإثارة والغموض، يروح له اللي يتذكّر القتال والحماس."
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%82%D8%A7%D8%A6%D9%85%D8%A9_%D8%A8%D8%B1%D8%A7%D9%85%D8%AC_%D9%82%D9%86%D8%A7%D8%A9_%D8%B3%D8%A8%D9%8A%D8%B3%D8%AA%D9%88%D9%86",
              "quote": "ساندي بل … زمردة"
            },
            {
              "source": "spacetoon.fandom.com",
              "url": "https://spacetoon.fandom.com/wiki/Zumorroda",
              "quote": "Zumorroda page, Programming: Hello! Sandybell"
            }
          ]
        },
        {
          "key": "planet-show-37",
          "variant": "show-planet",
          "difficulty": "medium",
          "brief": "«دروب ريمي» كان على كوكب زمردة في سبيستون.",
          "subject": [
            "دروب ريمي",
            "سبيستون"
          ],
          "prompt": "«دروب ريمي» على أي كوكب؟",
          "options": [
            "زمردة",
            "مغامرات",
            "تاريخ",
            "كوميديا"
          ],
          "reasons": [
            "«مغامرات»: كوكب الخيال والتشويق، يروح له اللي يتذكّر الرحلات.",
            "«تاريخ»: كوكب القصص القديمة، يروح له اللي يتذكّر الأجواء القديمة.",
            "«كوميديا»: الكوكب الضاحك، يروح له اللي يتذكّر الضحك."
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%82%D8%A7%D8%A6%D9%85%D8%A9_%D8%A8%D8%B1%D8%A7%D9%85%D8%AC_%D9%82%D9%86%D8%A7%D8%A9_%D8%B3%D8%A8%D9%8A%D8%B3%D8%AA%D9%88%D9%86",
              "quote": "دروب ريمي … زمردة"
            },
            {
              "source": "spacetoon.fandom.com",
              "url": "https://spacetoon.fandom.com/wiki/Zumorroda",
              "quote": "Zumorroda page, Programming: Nobody's Girl Remi"
            },
            {
              "source": "arabicshara.wixsite.com",
              "url": "https://arabicshara.wixsite.com/shara/kwkb-zmrdh",
              "quote": "صفحة «كوكب زمردة» تدرج: دروب ريمي"
            }
          ]
        },
        {
          "key": "planet-show-38",
          "variant": "show-planet",
          "difficulty": "medium",
          "brief": "«بابار» كان على كوكب بون بون في سبيستون.",
          "subject": [
            "بابار",
            "سبيستون"
          ],
          "prompt": "«بابار» على أي كوكب؟",
          "options": [
            "بون بون",
            "كوميديا",
            "مغامرات",
            "زمردة"
          ],
          "reasons": [
            "«كوميديا»: الكوكب الضاحك، يروح له اللي يتذكّر الضحك.",
            "«مغامرات»: كوكب الخيال والتشويق، يروح له اللي يتذكّر الرحلات.",
            "«زمردة»: كوكب البنات، يروح له اللي يتذكّر القصص الهادية."
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%82%D8%A7%D8%A6%D9%85%D8%A9_%D8%A8%D8%B1%D8%A7%D9%85%D8%AC_%D9%82%D9%86%D8%A7%D8%A9_%D8%B3%D8%A8%D9%8A%D8%B3%D8%AA%D9%88%D9%86",
              "quote": "بابار … بون بون"
            },
            {
              "source": "spacetoon.fandom.com",
              "url": "https://spacetoon.fandom.com/wiki/Babar",
              "quote": "planets_aired_on=[[Bon Bon]]"
            }
          ]
        },
        {
          "key": "planet-show-39",
          "variant": "show-planet",
          "difficulty": "hard",
          "brief": "«صقور الأرض» كان على كوكب تاريخ في سبيستون.",
          "subject": [
            "صقور الأرض",
            "سبيستون"
          ],
          "prompt": "«صقور الأرض» على أي كوكب؟",
          "options": [
            "تاريخ",
            "أكشن",
            "رياضة",
            "كوميديا"
          ],
          "reasons": [
            "«أكشن»: كوكب الإثارة والغموض، يروح له اللي يتذكّر القتال والحماس.",
            "«رياضة»: كوكب المباريات والمنافسات، وهذا مو منها.",
            "«كوميديا»: الكوكب الضاحك، يروح له اللي يتذكّر الضحك."
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%82%D8%A7%D8%A6%D9%85%D8%A9_%D8%A8%D8%B1%D8%A7%D9%85%D8%AC_%D9%82%D9%86%D8%A7%D8%A9_%D8%B3%D8%A8%D9%8A%D8%B3%D8%AA%D9%88%D9%86",
              "quote": "صقور الأرض … تاريخ"
            },
            {
              "source": "spacetoon.fandom.com",
              "url": "https://spacetoon.fandom.com/wiki/History",
              "quote": "History page, Programming: Sangokushi"
            }
          ]
        },
        {
          "key": "planet-show-40",
          "variant": "show-planet",
          "difficulty": "hard",
          "brief": "«روبن هود» كان على كوكب تاريخ في سبيستون.",
          "subject": [
            "روبن هود",
            "سبيستون"
          ],
          "prompt": "«روبن هود» على أي كوكب؟",
          "options": [
            "تاريخ",
            "أكشن",
            "كوميديا",
            "رياضة"
          ],
          "reasons": [
            "«أكشن»: كوكب الإثارة والغموض، يروح له اللي يتذكّر القتال والحماس.",
            "«كوميديا»: الكوكب الضاحك، يروح له اللي يتذكّر الضحك.",
            "«رياضة»: كوكب المباريات والمنافسات، وهذا مو منها."
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%82%D8%A7%D8%A6%D9%85%D8%A9_%D8%A8%D8%B1%D8%A7%D9%85%D8%AC_%D9%82%D9%86%D8%A7%D8%A9_%D8%B3%D8%A8%D9%8A%D8%B3%D8%AA%D9%88%D9%86",
              "quote": "روبن هود … تاريخ"
            },
            {
              "source": "spacetoon.fandom.com",
              "url": "https://spacetoon.fandom.com/wiki/History",
              "quote": "History page, Programming: The Great Adventures of Robin Hood"
            }
          ]
        },
        {
          "key": "planet-slogan-action",
          "variant": "planet-slogan",
          "difficulty": "medium",
          "brief": "شعار كوكب أكشن في سبيستون «كوكب الإثارة والغموض».",
          "subject": [
            "كوكب أكشن",
            "سبيستون"
          ],
          "prompt": "مين «كوكب الإثارة والغموض»؟",
          "options": [
            "أكشن",
            "مغامرات",
            "أفلام",
            "تاريخ"
          ],
          "reasons": [
            "«مغامرات» له شعار ثاني، ويركب على المعنى.",
            "«أفلام» له شعار ثاني، ويركب على المعنى.",
            "«تاريخ» له شعار ثاني، ويركب على المعنى."
          ],
          "readings": [
            {
              "source": "aranime.art",
              "url": "https://www.aranime.art/post/448",
              "quote": "أكشن (كوكب الإثارة والغموض)"
            },
            {
              "source": "marefa.org",
              "url": "https://www.marefa.org/%D9%82%D9%86%D8%A7%D8%A9_%D8%B3%D8%A8%D9%8A%D8%B3_%D8%AA%D9%88%D9%86",
              "quote": "أكشن (كوكب الاثارة والغموض)"
            },
            {
              "source": "spacetoon.fandom.com",
              "url": "https://spacetoon.fandom.com/wiki/Action",
              "quote": "Action, The Planet of Excitement and Mystery"
            }
          ]
        },
        {
          "key": "planet-slogan-adventure",
          "variant": "planet-slogan",
          "difficulty": "medium",
          "brief": "شعار كوكب مغامرات في سبيستون «كوكب الخيال والتشويق».",
          "subject": [
            "كوكب مغامرات",
            "سبيستون"
          ],
          "prompt": "مين «كوكب الخيال والتشويق»؟",
          "options": [
            "مغامرات",
            "أكشن",
            "أفلام",
            "علوم"
          ],
          "reasons": [
            "«أكشن» له شعار ثاني، ويركب على المعنى.",
            "«أفلام» له شعار ثاني، ويركب على المعنى.",
            "«علوم» له شعار ثاني، ويركب على المعنى."
          ],
          "readings": [
            {
              "source": "aranime.art",
              "url": "https://www.aranime.art/post/448",
              "quote": "مغامرات (كوكب الخيال والتشويق)"
            },
            {
              "source": "marefa.org",
              "url": "https://www.marefa.org/%D9%82%D9%86%D8%A7%D8%A9_%D8%B3%D8%A8%D9%8A%D8%B3_%D8%AA%D9%88%D9%86",
              "quote": "مغامرات (كوكب الخيال والتشويق)"
            },
            {
              "source": "spacetoon.fandom.com",
              "url": "https://spacetoon.fandom.com/wiki/Adventure",
              "quote": "Adventure, The Planet of Imagination and Excitement"
            }
          ]
        },
        {
          "key": "planet-slogan-sport",
          "variant": "planet-slogan",
          "difficulty": "medium",
          "brief": "شعار كوكب رياضة في سبيستون «كوكب التحدي والقوة».",
          "subject": [
            "كوكب رياضة",
            "سبيستون"
          ],
          "prompt": "مين «كوكب التحدي والقوة»؟",
          "options": [
            "رياضة",
            "أكشن",
            "مغامرات",
            "علوم"
          ],
          "reasons": [
            "«أكشن» له شعار ثاني، ويركب على المعنى.",
            "«مغامرات» له شعار ثاني، ويركب على المعنى.",
            "«علوم» له شعار ثاني، ويركب على المعنى."
          ],
          "readings": [
            {
              "source": "aranime.art",
              "url": "https://www.aranime.art/post/448",
              "quote": "رياضة (كوكب التحدي والقوة)"
            },
            {
              "source": "marefa.org",
              "url": "https://www.marefa.org/%D9%82%D9%86%D8%A7%D8%A9_%D8%B3%D8%A8%D9%8A%D8%B3_%D8%AA%D9%88%D9%86",
              "quote": "رياضة (كوكب التحدي والقوة)"
            },
            {
              "source": "spacetoon.fandom.com",
              "url": "https://spacetoon.fandom.com/wiki/Sports",
              "quote": "Sports, The Planet of Strength and Challenge"
            }
          ]
        },
        {
          "key": "planet-slogan-zumurruda",
          "variant": "planet-slogan",
          "difficulty": "medium",
          "brief": "شعار كوكب زمردة في سبيستون «كوكب للبنات فقط».",
          "subject": [
            "كوكب زمردة",
            "سبيستون"
          ],
          "prompt": "مين «كوكب للبنات فقط»؟",
          "options": [
            "زمردة",
            "بون بون",
            "كوميديا",
            "أفلام"
          ],
          "reasons": [
            "«بون بون» له شعار ثاني، ويركب على المعنى.",
            "«كوميديا» له شعار ثاني، ويركب على المعنى.",
            "«أفلام» له شعار ثاني، ويركب على المعنى."
          ],
          "readings": [
            {
              "source": "aranime.art",
              "url": "https://www.aranime.art/post/448",
              "quote": "زمردة (كوكب للفتيات فقط)"
            },
            {
              "source": "marefa.org",
              "url": "https://www.marefa.org/%D9%82%D9%86%D8%A7%D8%A9_%D8%B3%D8%A8%D9%8A%D8%B3_%D8%AA%D9%88%D9%86",
              "quote": "زمردة (كوكب للبنات فقط)"
            },
            {
              "source": "spacetoon.fandom.com",
              "url": "https://spacetoon.fandom.com/wiki/Zumorroda",
              "quote": "Zomorroda, A Planet for Girls only"
            }
          ]
        },
        {
          "key": "planet-slogan-bonbon",
          "variant": "planet-slogan",
          "difficulty": "medium",
          "brief": "شعار كوكب بون بون في سبيستون «كوكب الأبطال الكبار».",
          "subject": [
            "كوكب بون بون",
            "سبيستون"
          ],
          "prompt": "مين «كوكب الأبطال الكبار»؟",
          "options": [
            "بون بون",
            "أبجد",
            "أكشن",
            "زمردة"
          ],
          "reasons": [
            "«أبجد» له شعار ثاني، ويركب على المعنى.",
            "«أكشن» له شعار ثاني، ويركب على المعنى.",
            "«زمردة» له شعار ثاني، ويركب على المعنى."
          ],
          "readings": [
            {
              "source": "aranime.art",
              "url": "https://www.aranime.art/post/448",
              "quote": "بون بون (كوكب الأبطال الكبار)"
            },
            {
              "source": "marefa.org",
              "url": "https://www.marefa.org/%D9%82%D9%86%D8%A7%D8%A9_%D8%B3%D8%A8%D9%8A%D8%B3_%D8%AA%D9%88%D9%86",
              "quote": "بون بون (كوكب الابطال الكبار)"
            },
            {
              "source": "spacetoon.fandom.com",
              "url": "https://spacetoon.fandom.com/wiki/Bon_Bon",
              "quote": "(Bashir) The Planet of Big Heroes"
            }
          ]
        },
        {
          "key": "planet-slogan-history",
          "variant": "planet-slogan",
          "difficulty": "medium",
          "brief": "شعار كوكب تاريخ في سبيستون «كوكب من قديم الزمان».",
          "subject": [
            "كوكب تاريخ",
            "سبيستون"
          ],
          "prompt": "مين «كوكب من قديم الزمان»؟",
          "options": [
            "تاريخ",
            "علوم",
            "أفلام",
            "مغامرات"
          ],
          "reasons": [
            "«علوم» له شعار ثاني، ويركب على المعنى.",
            "«أفلام» له شعار ثاني، ويركب على المعنى.",
            "«مغامرات» له شعار ثاني، ويركب على المعنى."
          ],
          "readings": [
            {
              "source": "aranime.art",
              "url": "https://www.aranime.art/post/448",
              "quote": "وتاريخ (كوكب من قديم الزمان)"
            },
            {
              "source": "marefa.org",
              "url": "https://www.marefa.org/%D9%82%D9%86%D8%A7%D8%A9_%D8%B3%D8%A8%D9%8A%D8%B3_%D8%AA%D9%88%D9%86",
              "quote": "تاريخ (كوكب من قديم الزمان)"
            },
            {
              "source": "spacetoon.fandom.com",
              "url": "https://spacetoon.fandom.com/wiki/Spacetoon_Arabic",
              "quote": "Planet from time immemorial"
            }
          ]
        },
        {
          "key": "planet-slogan-science",
          "variant": "planet-slogan",
          "difficulty": "medium",
          "brief": "شعار كوكب علوم في سبيستون «كوكب الاكتشاف والمعرفة».",
          "subject": [
            "كوكب علوم",
            "سبيستون"
          ],
          "prompt": "مين «كوكب الاكتشاف والمعرفة»؟",
          "options": [
            "علوم",
            "أبجد",
            "تاريخ",
            "مغامرات"
          ],
          "reasons": [
            "«أبجد» له شعار ثاني، ويركب على المعنى.",
            "«تاريخ» له شعار ثاني، ويركب على المعنى.",
            "«مغامرات» له شعار ثاني، ويركب على المعنى."
          ],
          "readings": [
            {
              "source": "aranime.art",
              "url": "https://www.aranime.art/post/448",
              "quote": "علوم (كوكب الاكتشاف والمعرفة)"
            },
            {
              "source": "marefa.org",
              "url": "https://www.marefa.org/%D9%82%D9%86%D8%A7%D8%A9_%D8%B3%D8%A8%D9%8A%D8%B3_%D8%AA%D9%88%D9%86",
              "quote": "علوم (كوكب الاكتشاف والمعرفة)"
            },
            {
              "source": "spacetoon.fandom.com",
              "url": "https://spacetoon.fandom.com/wiki/Science",
              "quote": "Science, Planet of Discovery and Knowledge"
            }
          ]
        },
        {
          "key": "planet-slogan-abjad",
          "variant": "planet-slogan",
          "difficulty": "medium",
          "brief": "شعار كوكب أبجد في سبيستون «كوكب الأرقام والحروف».",
          "subject": [
            "كوكب أبجد",
            "سبيستون"
          ],
          "prompt": "مين «كوكب الأرقام والحروف»؟",
          "options": [
            "أبجد",
            "علوم",
            "بون بون",
            "تاريخ"
          ],
          "reasons": [
            "«علوم» له شعار ثاني، ويركب على المعنى.",
            "«بون بون» له شعار ثاني، ويركب على المعنى.",
            "«تاريخ» له شعار ثاني، ويركب على المعنى."
          ],
          "readings": [
            {
              "source": "aranime.art",
              "url": "https://www.aranime.art/post/448",
              "quote": "أبجد (كوكب الأرقام والحروف)"
            },
            {
              "source": "marefa.org",
              "url": "https://www.marefa.org/%D9%82%D9%86%D8%A7%D8%A9_%D8%B3%D8%A8%D9%8A%D8%B3_%D8%AA%D9%88%D9%86",
              "quote": "أبجد (كوكب الارقام والحروف)"
            },
            {
              "source": "spacetoon.fandom.com",
              "url": "https://spacetoon.fandom.com/wiki/Abjad",
              "quote": "Abjad, Planet of Numbers and Letters"
            }
          ]
        },
        {
          "key": "planet-slogan-comedy",
          "variant": "planet-slogan",
          "difficulty": "medium",
          "brief": "شعار كوكب كوميديا في سبيستون «الكوكب الضاحك».",
          "subject": [
            "كوكب كوميديا",
            "سبيستون"
          ],
          "prompt": "مين «الكوكب الضاحك»؟",
          "options": [
            "كوميديا",
            "بون بون",
            "زمردة",
            "أفلام"
          ],
          "reasons": [
            "«بون بون» له شعار ثاني، ويركب على المعنى.",
            "«زمردة» له شعار ثاني، ويركب على المعنى.",
            "«أفلام» له شعار ثاني، ويركب على المعنى."
          ],
          "readings": [
            {
              "source": "aranime.art",
              "url": "https://www.aranime.art/post/448",
              "quote": "كوميديا (الكوكب الضاحك)"
            },
            {
              "source": "marefa.org",
              "url": "https://www.marefa.org/%D9%82%D9%86%D8%A7%D8%A9_%D8%B3%D8%A8%D9%8A%D8%B3_%D8%AA%D9%88%D9%86",
              "quote": "كوميديا (الكوكب الضاحك)"
            },
            {
              "source": "spacetoon.fandom.com",
              "url": "https://spacetoon.fandom.com/wiki/Comedy",
              "quote": "Comedy, The Planet of Laughter"
            }
          ]
        },
        {
          "key": "planet-slogan-movies",
          "variant": "planet-slogan",
          "difficulty": "medium",
          "brief": "شعار كوكب أفلام في سبيستون «كوكب من كل الألوان».",
          "subject": [
            "كوكب أفلام",
            "سبيستون"
          ],
          "prompt": "مين «كوكب من كل الألوان»؟",
          "options": [
            "أفلام",
            "كوميديا",
            "بون بون",
            "زمردة"
          ],
          "reasons": [
            "«كوميديا» له شعار ثاني، ويركب على المعنى.",
            "«بون بون» له شعار ثاني، ويركب على المعنى.",
            "«زمردة» له شعار ثاني، ويركب على المعنى."
          ],
          "readings": [
            {
              "source": "aranime.art",
              "url": "https://www.aranime.art/post/448",
              "quote": "أفلام (كوكب من كل الألوان)"
            },
            {
              "source": "marefa.org",
              "url": "https://www.marefa.org/%D9%82%D9%86%D8%A7%D8%A9_%D8%B3%D8%A8%D9%8A%D8%B3_%D8%AA%D9%88%D9%86",
              "quote": "أفلام (كوكب من كل الالوان)"
            },
            {
              "source": "spacetoon.fandom.com",
              "url": "https://spacetoon.fandom.com/wiki/Movies",
              "quote": "Movies, Planet of All Colors"
            }
          ]
        }
      ],
      "capacity": 49
    },
    {
      "familyKey": "who-sang-theme",
      "name": "مين غنّى الشارة؟",
      "description": "شارة مشهورة من سبيستون وصوتها، والسؤال بنصه وخياراته الأربعة من البنك. كل صوت له مصدرين يقولون «غناء»، والملحّن ما ينحسب مغنّي. إذا الشارة غنّاها أكثر من واحد فما ينحط شريكه خيار غلط، والسؤال بصيغة ما تحتمل غير الجواب («مين غنّت»، أو «مع …»). ممنوع: باتمان وصقور الأرض والكابتن ماجد وسندباد والحديقة السرية، أصواتها بلا مصدرين متفقين.",
      "playerSolve": "كثير يحسبون كل الشارات لرشا رزق، وهذا فخ حلو.",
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
      "pausedReason": "قرار المالك 2026-12-31: نص بس. يرجع إذا انربط كل سؤال بمقطع شارته، لأن الشارات ما لها تسجيل ثابت في المتجر.",
      "variants": [
        {
          "key": "theme-singer",
          "name": "صوت الشارة",
          "brief": "مين غنّى شارة X؟"
        }
      ],
      "bank": [
        {
          "key": "singer-hunter",
          "variant": "theme-singer",
          "difficulty": "easy",
          "brief": "شارة «القناص» العربية بصوت رشا رزق. مصدرين للصوت نفسه، مو للحن.",
          "subject": [
            "القناص",
            "شارة سبيستون"
          ],
          "prompt": "مين غنّى شارة القناص؟",
          "options": [
            "رشا رزق",
            "سونيا بيطار",
            "طارق العربي طرقان",
            "عنان الخياط"
          ],
          "reasons": [
            "«سونيا بيطار»: من أصوات شارات سبيستون، ومعروفة بأبطال الديجيتال.",
            "«طارق العربي طرقان»: لحّن كثير من الشارات، فيختلط على الناس مين غنّى.",
            "«عنان الخياط»: صوت أبطال الديجيتال الثالث."
          ],
          "readings": [
            {
              "source": "arabicshara.wixsite.com",
              "url": "https://arabicshara.wixsite.com/shara/post/%D8%A7%D9%84%D9%82%D9%86%D8%A7%D8%B5",
              "quote": "غناء : رشا رزق"
            },
            {
              "source": "hunterxhunter.fandom.com",
              "url": "https://hunterxhunter.fandom.com/ar/wiki/%D8%A3%D8%BA%D9%86%D9%8A%D8%A9_%D8%A7%D9%84%D9%82%D9%86%D8%A7%D8%B5",
              "quote": "مؤدية الأغنية هي رشا رزق"
            }
          ]
        },
        {
          "key": "singer-digimon-1",
          "variant": "theme-singer",
          "difficulty": "medium",
          "brief": "شارة «أبطال الديجيتال (الجزء الأول)» العربية بصوت سونيا بيطار. مصدرين للصوت نفسه، مو للحن.",
          "subject": [
            "أبطال الديجيتال",
            "شارة سبيستون"
          ],
          "prompt": "مين غنّت أول شارة لأبطال الديجيتال؟",
          "options": [
            "سونيا بيطار",
            "رشا رزق",
            "عنان الخياط",
            "ثائرة حويجة"
          ],
          "reasons": [
            "«رشا رزق»: صوت أشهر شارات سبيستون، والكل يقولها أول.",
            "«عنان الخياط»: صوت أبطال الديجيتال الثالث.",
            "«ثائرة حويجة»: صوت ماوكلي، مو هالشارة."
          ],
          "readings": [
            {
              "source": "arabicshara.wixsite.com",
              "url": "https://arabicshara.wixsite.com/shara/post/%D8%A3%D8%A8%D8%B7%D8%A7%D9%84-%D8%A7%D9%84%D8%AF%D9%8A%D8%AC%D8%AA%D8%A7%D9%84-1",
              "quote": "غناء : سونيا بيطار - طارق العربي طرقان"
            },
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A3%D8%A8%D8%B7%D8%A7%D9%84_%D8%A7%D9%84%D8%AF%D9%8A%D8%AC%D9%8A%D8%AA%D8%A7%D9%84",
              "quote": "الجزئين الأول والثاني من غناء الفنانة السورية سونيا بيطار"
            }
          ]
        },
        {
          "key": "singer-digimon-3",
          "variant": "theme-singer",
          "difficulty": "hard",
          "brief": "شارة «أبطال الديجيتال (الجزء الثالث)» العربية بصوت عنان الخياط. مصدرين للصوت نفسه، مو للحن.",
          "subject": [
            "أبطال الديجيتال",
            "شارة سبيستون"
          ],
          "prompt": "مين غنّت شارة أبطال الديجيتال الثالث؟",
          "options": [
            "عنان الخياط",
            "رشا رزق",
            "سونيا بيطار",
            "ثائرة حويجة"
          ],
          "reasons": [
            "«رشا رزق»: صوت أشهر شارات سبيستون، والكل يقولها أول.",
            "«سونيا بيطار»: من أصوات شارات سبيستون، ومعروفة بأبطال الديجيتال.",
            "«ثائرة حويجة»: صوت ماوكلي، مو هالشارة."
          ],
          "readings": [
            {
              "source": "arabicshara.wixsite.com",
              "url": "https://arabicshara.wixsite.com/shara/post/%D8%A3%D8%A8%D8%B7%D8%A7%D9%84-%D8%A7%D9%84%D8%AF%D9%8A%D8%AC%D8%AA%D8%A7%D9%84-3",
              "quote": "غناء : عنان الخياط"
            },
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A3%D8%A8%D8%B7%D8%A7%D9%84_%D8%A7%D9%84%D8%AF%D9%8A%D8%AC%D9%8A%D8%AA%D8%A7%D9%84",
              "quote": "شارة الجزء الثالث من غناء الفنانة عنان الخياط"
            }
          ]
        },
        {
          "key": "singer-conan",
          "variant": "theme-singer",
          "difficulty": "easy",
          "brief": "شارة «المحقق كونان» العربية بصوت رشا رزق. مصدرين للصوت نفسه، مو للحن.",
          "subject": [
            "المحقق كونان",
            "شارة سبيستون"
          ],
          "prompt": "مين غنّت شارة المحقق كونان؟",
          "options": [
            "رشا رزق",
            "سونيا بيطار",
            "عنان الخياط",
            "ثائرة حويجة"
          ],
          "reasons": [
            "«سونيا بيطار»: من أصوات شارات سبيستون، ومعروفة بأبطال الديجيتال.",
            "«عنان الخياط»: صوت أبطال الديجيتال الثالث.",
            "«ثائرة حويجة»: صوت ماوكلي، مو هالشارة."
          ],
          "readings": [
            {
              "source": "arabicshara.wixsite.com",
              "url": "https://arabicshara.wixsite.com/shara/post/%D8%A7%D9%84%D9%85%D8%AD%D9%82%D9%82-%D9%83%D9%88%D9%86%D8%A7%D9%86",
              "quote": "غناء : رشا رزق - طارق العربي طرقان - عاصم سكر"
            },
            {
              "source": "elmeezan.com",
              "url": "https://www.elmeezan.com/%D8%B1%D8%B4%D8%A7-%D8%B1%D8%B2%D9%82/",
              "quote": "ككارتون ريمي، المحق كونان، القناص، أنا وأخي، عهد الأصدقاء"
            },
            {
              "source": "ujeeb.com",
              "url": "https://ujeeb.com/%D9%85%D9%86-%D9%87%D9%8A-%D8%B1%D8%B4%D8%A7-%D8%B1%D8%B2%D9%82",
              "quote": "شارة كرتون ، المحقق كونان"
            }
          ]
        },
        {
          "key": "singer-ana-wa-akhi",
          "variant": "theme-singer",
          "difficulty": "easy",
          "brief": "شارة «أنا وأخي» العربية بصوت رشا رزق. مصدرين للصوت نفسه، مو للحن.",
          "subject": [
            "أنا وأخي",
            "شارة سبيستون"
          ],
          "prompt": "مين غنّت شارة أنا وأخي؟",
          "options": [
            "رشا رزق",
            "سونيا بيطار",
            "عنان الخياط",
            "ثائرة حويجة"
          ],
          "reasons": [
            "«سونيا بيطار»: من أصوات شارات سبيستون، ومعروفة بأبطال الديجيتال.",
            "«عنان الخياط»: صوت أبطال الديجيتال الثالث.",
            "«ثائرة حويجة»: صوت ماوكلي، مو هالشارة."
          ],
          "readings": [
            {
              "source": "arabicshara.wixsite.com",
              "url": "https://arabicshara.wixsite.com/shara/post/%D8%A3%D9%86%D8%A7-%D9%88%D8%A3%D8%AE%D9%8A",
              "quote": "غناء : هالة الصباغ - رشا رزق - بسام الحسوني"
            },
            {
              "source": "elmeezan.com",
              "url": "https://www.elmeezan.com/%D8%B1%D8%B4%D8%A7-%D8%B1%D8%B2%D9%82/",
              "quote": "ككارتون ريمي، المحق كونان، القناص، أنا وأخي، عهد الأصدقاء"
            },
            {
              "source": "ujeeb.com",
              "url": "https://ujeeb.com/%D9%85%D9%86-%D9%87%D9%8A-%D8%B1%D8%B4%D8%A7-%D8%B1%D8%B2%D9%82",
              "quote": "شارة كرتون، أنا وأخي"
            }
          ]
        },
        {
          "key": "singer-remi",
          "variant": "theme-singer",
          "difficulty": "easy",
          "brief": "شارة «دروب ريمي» العربية بصوت رشا رزق. مصدرين للصوت نفسه، مو للحن.",
          "subject": [
            "دروب ريمي",
            "شارة سبيستون"
          ],
          "prompt": "مين غنّت شارة دروب ريمي؟",
          "options": [
            "رشا رزق",
            "سونيا بيطار",
            "عنان الخياط",
            "ثائرة حويجة"
          ],
          "reasons": [
            "«سونيا بيطار»: من أصوات شارات سبيستون، ومعروفة بأبطال الديجيتال.",
            "«عنان الخياط»: صوت أبطال الديجيتال الثالث.",
            "«ثائرة حويجة»: صوت ماوكلي، مو هالشارة."
          ],
          "readings": [
            {
              "source": "arabicshara.wixsite.com",
              "url": "https://arabicshara.wixsite.com/shara/post/%D8%AF%D8%B1%D9%88%D8%A8-%D8%B1%D9%8A%D9%85%D9%8A",
              "quote": "غناء : رشا رزق - رولا ورد - ربا ورد"
            },
            {
              "source": "elmeezan.com",
              "url": "https://www.elmeezan.com/%D8%B1%D8%B4%D8%A7-%D8%B1%D8%B2%D9%82/",
              "quote": "ككارتون ريمي، المحق كونان، القناص"
            }
          ]
        },
        {
          "key": "singer-romeo",
          "variant": "theme-singer",
          "difficulty": "easy",
          "brief": "شارة «عهد الأصدقاء» العربية بصوت رشا رزق. مصدرين للصوت نفسه، مو للحن.",
          "subject": [
            "عهد الأصدقاء",
            "شارة سبيستون"
          ],
          "prompt": "مين غنّت شارة عهد الأصدقاء؟",
          "options": [
            "رشا رزق",
            "سونيا بيطار",
            "عنان الخياط",
            "ثائرة حويجة"
          ],
          "reasons": [
            "«سونيا بيطار»: من أصوات شارات سبيستون، ومعروفة بأبطال الديجيتال.",
            "«عنان الخياط»: صوت أبطال الديجيتال الثالث.",
            "«ثائرة حويجة»: صوت ماوكلي، مو هالشارة."
          ],
          "readings": [
            {
              "source": "arabicshara.wixsite.com",
              "url": "https://arabicshara.wixsite.com/shara/post/%D8%B9%D9%87%D8%AF-%D8%A7%D9%84%D8%A3%D8%B5%D8%AF%D9%82%D8%A7%D8%A1",
              "quote": "غناء : رشا رزق - طارق العربي طرقان"
            },
            {
              "source": "elmeezan.com",
              "url": "https://www.elmeezan.com/%D8%B1%D8%B4%D8%A7-%D8%B1%D8%B2%D9%82/",
              "quote": "القناص، أنا وأخي، عهد الأصدقاء"
            }
          ]
        },
        {
          "key": "singer-cosette",
          "variant": "theme-singer",
          "difficulty": "medium",
          "brief": "شارة «البؤساء» العربية بصوت رشا رزق. مصدرين للصوت نفسه، مو للحن.",
          "subject": [
            "البؤساء",
            "شارة سبيستون"
          ],
          "prompt": "مين غنّى شارة البؤساء؟",
          "options": [
            "رشا رزق",
            "سونيا بيطار",
            "طارق العربي طرقان",
            "عنان الخياط"
          ],
          "reasons": [
            "«سونيا بيطار»: من أصوات شارات سبيستون، ومعروفة بأبطال الديجيتال.",
            "«طارق العربي طرقان»: لحّن كثير من الشارات، فيختلط على الناس مين غنّى.",
            "«عنان الخياط»: صوت أبطال الديجيتال الثالث."
          ],
          "readings": [
            {
              "source": "arabicshara.wixsite.com",
              "url": "https://arabicshara.wixsite.com/shara/post/%D8%A7%D9%84%D8%A8%D8%A4%D8%B3%D8%A7%D8%A1",
              "quote": "غناء : رشا رزق"
            },
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A7%D9%84%D8%A8%D8%A4%D8%B3%D8%A7%D8%A1_%28%D8%A3%D9%86%D9%85%D9%8A%29",
              "quote": "من غناء الفنانة رشا رزق وتوزيع إبراهيم سليماني"
            }
          ]
        },
        {
          "key": "singer-cinderella",
          "variant": "theme-singer",
          "difficulty": "medium",
          "brief": "شارة «سندريلا» العربية بصوت رشا رزق. مصدرين للصوت نفسه، مو للحن.",
          "subject": [
            "سندريلا",
            "شارة سبيستون"
          ],
          "prompt": "مين غنّى شارة سندريلا؟",
          "options": [
            "رشا رزق",
            "سونيا بيطار",
            "ثائرة حويجة",
            "عنان الخياط"
          ],
          "reasons": [
            "«سونيا بيطار»: من أصوات شارات سبيستون، ومعروفة بأبطال الديجيتال.",
            "«ثائرة حويجة»: صوت ماوكلي، مو هالشارة.",
            "«عنان الخياط»: صوت أبطال الديجيتال الثالث."
          ],
          "readings": [
            {
              "source": "arabicshara.wixsite.com",
              "url": "https://arabicshara.wixsite.com/shara/post/%D9%83%D8%B1%D8%AA%D9%88%D9%86-%D8%B3%D9%86%D8%AF%D8%B1%D9%8A%D9%84%D8%A7",
              "quote": "غناء : رشا رزق"
            },
            {
              "source": "elbalad.news",
              "url": "https://www.elbalad.news/3651337",
              "quote": "\"سندريلا\" تلك الوردة البيضاء التي غنتها رشا رزق"
            }
          ]
        },
        {
          "key": "singer-mask",
          "variant": "theme-singer",
          "difficulty": "medium",
          "brief": "شارة «القناع» العربية بصوت طارق العربي طرقان. مصدرين للصوت نفسه، مو للحن.",
          "subject": [
            "القناع",
            "شارة سبيستون"
          ],
          "prompt": "مين غنّى شارة القناع؟",
          "options": [
            "طارق العربي طرقان",
            "عاصم سكر",
            "سامي كلارك",
            "رشا رزق"
          ],
          "reasons": [
            "«عاصم سكر»: من أصوات شارات الأكشن.",
            "«سامي كلارك»: صوت شارات الجيل الأقدم.",
            "«رشا رزق»: صوت أشهر شارات سبيستون، والكل يقولها أول."
          ],
          "readings": [
            {
              "source": "arabicshara.wixsite.com",
              "url": "https://arabicshara.wixsite.com/shara/post/%D8%A7%D9%84%D9%82%D9%86%D8%A7%D8%B9",
              "quote": "غناء : طارق العربي طرقان"
            },
            {
              "source": "elcinema.com",
              "url": "https://elcinema.com/person/1979662/",
              "quote": "القناع 1995 - مسلسل - رسوم متحركة (غناء)"
            }
          ]
        },
        {
          "key": "singer-little-fisher",
          "variant": "theme-singer",
          "difficulty": "medium",
          "brief": "شارة «الصياد الصغير» العربية بصوت طارق العربي طرقان. مصدرين للصوت نفسه، مو للحن.",
          "subject": [
            "الصياد الصغير",
            "شارة سبيستون"
          ],
          "prompt": "مين غنّى شارة الصياد الصغير؟",
          "options": [
            "طارق العربي طرقان",
            "عاصم سكر",
            "رشا رزق",
            "سامي كلارك"
          ],
          "reasons": [
            "«عاصم سكر»: من أصوات شارات الأكشن.",
            "«رشا رزق»: صوت أشهر شارات سبيستون، والكل يقولها أول.",
            "«سامي كلارك»: صوت شارات الجيل الأقدم."
          ],
          "readings": [
            {
              "source": "arabicshara.wixsite.com",
              "url": "https://arabicshara.wixsite.com/shara/post/%D8%A7%D9%84%D8%B5%D9%8A%D8%A7%D8%AF-%D8%A7%D9%84%D8%B5%D8%BA%D9%8A%D8%B1",
              "quote": "غناء : طارق العربي طرقان"
            },
            {
              "source": "elcinema.com",
              "url": "https://elcinema.com/person/1979662/",
              "quote": "الصياد الصغير 1993 - مسلسل (غناء)"
            }
          ]
        },
        {
          "key": "singer-simba",
          "variant": "theme-singer",
          "difficulty": "medium",
          "brief": "شارة «سيمبا» العربية بصوت طارق العربي طرقان. مصدرين للصوت نفسه، مو للحن.",
          "subject": [
            "سيمبا",
            "شارة سبيستون"
          ],
          "prompt": "مين غنّى شارة سيمبا؟",
          "options": [
            "طارق العربي طرقان",
            "عاصم سكر",
            "سامي كلارك",
            "رشا رزق"
          ],
          "reasons": [
            "«عاصم سكر»: من أصوات شارات الأكشن.",
            "«سامي كلارك»: صوت شارات الجيل الأقدم.",
            "«رشا رزق»: صوت أشهر شارات سبيستون، والكل يقولها أول."
          ],
          "readings": [
            {
              "source": "arabicshara.wixsite.com",
              "url": "https://arabicshara.wixsite.com/shara/post/%D8%B3%D9%8A%D9%85%D8%A8%D8%A7",
              "quote": "غناء : طارق العربي طرقان"
            },
            {
              "source": "ma3azef.com",
              "url": "https://ma3azef.com/%D9%81%D9%86%D8%A7%D9%86%D9%88%D9%86/%D8%B3%D8%A8%D9%8A%D8%B3%D8%AA%D9%88%D9%86-%D8%B7%D8%A7%D8%B1%D9%82-%D8%A7%D9%84%D8%B9%D8%B1%D8%A8%D9%8A-%D8%B7%D8%B1%D9%82%D8%A7%D9%86",
              "quote": "لأغنية سيمبا، يؤدّيها رجل سَمِح الملامح"
            }
          ]
        },
        {
          "key": "singer-susan",
          "variant": "theme-singer",
          "difficulty": "hard",
          "brief": "شارة «سوسان» العربية بصوت طارق العربي طرقان. مصدرين للصوت نفسه، مو للحن.",
          "subject": [
            "سوسان",
            "شارة سبيستون"
          ],
          "prompt": "مين غنّى شارة سوسان؟",
          "options": [
            "طارق العربي طرقان",
            "رشا رزق",
            "سونيا بيطار",
            "عاصم سكر"
          ],
          "reasons": [
            "«رشا رزق»: صوت أشهر شارات سبيستون، والكل يقولها أول.",
            "«سونيا بيطار»: من أصوات شارات سبيستون، ومعروفة بأبطال الديجيتال.",
            "«عاصم سكر»: من أصوات شارات الأكشن."
          ],
          "readings": [
            {
              "source": "arabicshara.wixsite.com",
              "url": "https://arabicshara.wixsite.com/shara/post/%D9%85%D8%BA%D8%A7%D9%85%D8%B1%D8%A7%D8%AA-%D8%B3%D9%88%D8%B3%D8%A7%D9%86",
              "quote": "غناء : طارق العربي طرقان"
            },
            {
              "source": "ma3azef.com",
              "url": "https://ma3azef.com/%D9%81%D9%86%D8%A7%D9%86%D9%88%D9%86/%D8%B3%D8%A8%D9%8A%D8%B3%D8%AA%D9%88%D9%86-%D8%B7%D8%A7%D8%B1%D9%82-%D8%A7%D9%84%D8%B9%D8%B1%D8%A8%D9%8A-%D8%B7%D8%B1%D9%82%D8%A7%D9%86",
              "quote": "فمنها أغنية سيمبا وأسرارُ المحيط وسوسان"
            }
          ]
        },
        {
          "key": "singer-mowgli",
          "variant": "theme-singer",
          "difficulty": "hard",
          "brief": "شارة «ماوكلي» العربية بصوت ثائرة حويجة. مصدرين للصوت نفسه، مو للحن.",
          "subject": [
            "ماوكلي",
            "شارة سبيستون"
          ],
          "prompt": "مين غنّت ماوكلي مع طارق العربي طرقان؟",
          "options": [
            "ثائرة حويجة",
            "رشا رزق",
            "سونيا بيطار",
            "عنان الخياط"
          ],
          "reasons": [
            "«رشا رزق»: صوت أشهر شارات سبيستون، والكل يقولها أول.",
            "«سونيا بيطار»: من أصوات شارات سبيستون، ومعروفة بأبطال الديجيتال.",
            "«عنان الخياط»: صوت أبطال الديجيتال الثالث."
          ],
          "readings": [
            {
              "source": "arabicshara.wixsite.com",
              "url": "https://arabicshara.wixsite.com/shara/post/%D9%85%D8%A7%D9%88%D9%83%D9%84%D9%8A",
              "quote": "غناء : ثائرة حويجة - طارق العربي طرقان"
            },
            {
              "source": "elcinema.com",
              "url": "https://elcinema.com/person/1979662/",
              "quote": "أدائه بالاشتراك مع الفنانة المبدعة ثائرة حويجة"
            }
          ]
        },
        {
          "key": "singer-dodge",
          "variant": "theme-singer",
          "difficulty": "medium",
          "brief": "شارة «الرمية الملتهبة» العربية بصوت طارق العربي طرقان. مصدرين للصوت نفسه، مو للحن.",
          "subject": [
            "الرمية الملتهبة",
            "شارة سبيستون"
          ],
          "prompt": "مين غنّى شارة الرمية الملتهبة؟",
          "options": [
            "طارق العربي طرقان",
            "عاصم سكر",
            "سامي كلارك",
            "رشا رزق"
          ],
          "reasons": [
            "«عاصم سكر»: من أصوات شارات الأكشن.",
            "«سامي كلارك»: صوت شارات الجيل الأقدم.",
            "«رشا رزق»: صوت أشهر شارات سبيستون، والكل يقولها أول."
          ],
          "readings": [
            {
              "source": "arabicshara.wixsite.com",
              "url": "https://arabicshara.wixsite.com/shara/post/%D8%A7%D9%84%D8%B1%D9%85%D9%8A%D8%A9-%D8%A7%D9%84%D9%85%D9%84%D8%AA%D9%87%D8%A8%D8%A9",
              "quote": "غناء : طارق العربي طرقان - ديمة"
            },
            {
              "source": "elcinema.com",
              "url": "https://elcinema.com/person/1979662/",
              "quote": "Dodge Danpei 1991 - مسلسل - رسوم متحركة (غناء)"
            }
          ]
        },
        {
          "key": "singer-dragon-ball",
          "variant": "theme-singer",
          "difficulty": "medium",
          "brief": "شارة «دراغون بول» العربية بصوت عاصم سكر. مصدرين للصوت نفسه، مو للحن.",
          "subject": [
            "دراغون بول",
            "شارة سبيستون"
          ],
          "prompt": "مين غنّى دراغون بول مع طارق العربي طرقان؟",
          "options": [
            "عاصم سكر",
            "سامي كلارك",
            "رشا رزق",
            "سونيا بيطار"
          ],
          "reasons": [
            "«سامي كلارك»: صوت شارات الجيل الأقدم.",
            "«رشا رزق»: صوت أشهر شارات سبيستون، والكل يقولها أول.",
            "«سونيا بيطار»: من أصوات شارات سبيستون، ومعروفة بأبطال الديجيتال."
          ],
          "readings": [
            {
              "source": "arabicshara.wixsite.com",
              "url": "https://arabicshara.wixsite.com/shara/post/%D8%AF%D8%B1%D8%A7%D8%BA%D9%88%D9%86-%D8%A8%D9%88%D9%84",
              "quote": "غناء : عاصم سكر - طارق العربي طرقان"
            },
            {
              "source": "ma3azef.com",
              "url": "https://ma3azef.com/%D9%81%D9%86%D8%A7%D9%86%D9%88%D9%86/%D8%B3%D8%A8%D9%8A%D8%B3%D8%AA%D9%88%D9%86-%D8%B7%D8%A7%D8%B1%D9%82-%D8%A7%D9%84%D8%B9%D8%B1%D8%A8%D9%8A-%D8%B7%D8%B1%D9%82%D8%A7%D9%86",
              "quote": "ودراغون بول، كانت دائمًا من نصيب الفنان عاصم سكَّر"
            },
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B9%D8%A7%D8%B5%D9%85_%D8%B3%D9%83%D8%B1",
              "quote": "وأدى عدداً من الشارات … من أبرزها «دراغون بول»"
            }
          ]
        },
        {
          "key": "singer-sabiq",
          "variant": "theme-singer",
          "difficulty": "medium",
          "brief": "شارة «سابق ولاحق» العربية بصوت عاصم سكر. مصدرين للصوت نفسه، مو للحن.",
          "subject": [
            "سابق ولاحق",
            "شارة سبيستون"
          ],
          "prompt": "مين غنّى شارة سابق ولاحق؟",
          "options": [
            "عاصم سكر",
            "سامي كلارك",
            "رشا رزق",
            "عنان الخياط"
          ],
          "reasons": [
            "«سامي كلارك»: صوت شارات الجيل الأقدم.",
            "«رشا رزق»: صوت أشهر شارات سبيستون، والكل يقولها أول.",
            "«عنان الخياط»: صوت أبطال الديجيتال الثالث."
          ],
          "readings": [
            {
              "source": "arabicshara.wixsite.com",
              "url": "https://arabicshara.wixsite.com/shara/post/%D8%B3%D8%A7%D8%A8%D9%82-%D9%88%D9%84%D8%A7%D8%AD%D9%82",
              "quote": "غناء : عاصم سكر - سونيا بيطار - طارق العربي طرقان"
            },
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B9%D8%A7%D8%B5%D9%85_%D8%B3%D9%83%D8%B1",
              "quote": "من أبرزها «دراغون بول» و«هزيم الرعد» و«صقور الأرض» و«سابق ولاحق»"
            }
          ]
        },
        {
          "key": "singer-hazeem",
          "variant": "theme-singer",
          "difficulty": "medium",
          "brief": "شارة «هزيم الرعد» العربية بصوت عاصم سكر. مصدرين للصوت نفسه، مو للحن.",
          "subject": [
            "هزيم الرعد",
            "شارة سبيستون"
          ],
          "prompt": "مين غنّى شارة هزيم الرعد؟",
          "options": [
            "عاصم سكر",
            "طارق العربي طرقان",
            "سامي كلارك",
            "رشا رزق"
          ],
          "reasons": [
            "«طارق العربي طرقان»: لحّن كثير من الشارات، فيختلط على الناس مين غنّى.",
            "«سامي كلارك»: صوت شارات الجيل الأقدم.",
            "«رشا رزق»: صوت أشهر شارات سبيستون، والكل يقولها أول."
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B9%D8%A7%D8%B5%D9%85_%D8%B3%D9%83%D8%B1",
              "quote": "وأدى عدداً من الشارات … «هزيم الرعد»"
            },
            {
              "source": "ma3azef.com",
              "url": "https://ma3azef.com/%D9%81%D9%86%D8%A7%D9%86%D9%88%D9%86/%D8%B3%D8%A8%D9%8A%D8%B3%D8%AA%D9%88%D9%86-%D8%B7%D8%A7%D8%B1%D9%82-%D8%A7%D9%84%D8%B9%D8%B1%D8%A8%D9%8A-%D8%B7%D8%B1%D9%82%D8%A7%D9%86",
              "quote": "كهزيم الرعد ... من نصيب الفنان عاصم سكَّر"
            }
          ]
        },
        {
          "key": "singer-treasure",
          "variant": "theme-singer",
          "difficulty": "medium",
          "brief": "شارة «جزيرة الكنز» العربية بصوت سامي كلارك. مصدرين للصوت نفسه، مو للحن.",
          "subject": [
            "جزيرة الكنز",
            "شارة سبيستون"
          ],
          "prompt": "مين غنّى شارة جزيرة الكنز؟",
          "options": [
            "سامي كلارك",
            "طارق العربي طرقان",
            "عاصم سكر",
            "رشا رزق"
          ],
          "reasons": [
            "«طارق العربي طرقان»: لحّن كثير من الشارات، فيختلط على الناس مين غنّى.",
            "«عاصم سكر»: من أصوات شارات الأكشن.",
            "«رشا رزق»: صوت أشهر شارات سبيستون، والكل يقولها أول."
          ],
          "readings": [
            {
              "source": "arabicshara.wixsite.com",
              "url": "https://arabicshara.wixsite.com/shara/post/%D8%AC%D8%B2%D9%8A%D8%B1%D8%A9-%D8%A7%D9%84%D9%83%D9%86%D8%B2",
              "quote": "غناء : سامي كلارك"
            },
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%AC%D8%B2%D9%8A%D8%B1%D8%A9_%D8%A7%D9%84%D9%83%D9%86%D8%B2_%28%D8%A3%D9%86%D9%85%D9%8A%29",
              "quote": "وغنى «سامي كلارك» أغنية المقدمة"
            }
          ]
        },
        {
          "key": "singer-grendizer",
          "variant": "theme-singer",
          "difficulty": "easy",
          "brief": "شارة «جريندايزر» العربية بصوت سامي كلارك. مصدرين للصوت نفسه، مو للحن.",
          "subject": [
            "جريندايزر",
            "شارة سبيستون"
          ],
          "prompt": "مين غنّى شارة جريندايزر؟",
          "options": [
            "سامي كلارك",
            "طارق العربي طرقان",
            "عاصم سكر",
            "رشا رزق"
          ],
          "reasons": [
            "«طارق العربي طرقان»: لحّن كثير من الشارات، فيختلط على الناس مين غنّى.",
            "«عاصم سكر»: من أصوات شارات الأكشن.",
            "«رشا رزق»: صوت أشهر شارات سبيستون، والكل يقولها أول."
          ],
          "readings": [
            {
              "source": "arabicshara.wixsite.com",
              "url": "https://arabicshara.wixsite.com/shara/post/%D8%AC%D8%B1%D8%A7%D9%86%D8%AF%D8%A7%D9%8A%D8%B2%D8%B1",
              "quote": "غناء : سامي كلارك"
            },
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%AC%D8%B1%D9%8A%D9%86%D8%AF%D8%A7%D9%8A%D8%B2%D8%B1",
              "quote": "أغنية البداية … وغناء الفنان اللبناني سامي كلارك"
            }
          ]
        },
        {
          "key": "singer-pokemon",
          "variant": "theme-singer",
          "difficulty": "medium",
          "brief": "شارة «بوكيمون» العربية بصوت طارق العربي طرقان. مصدرين للصوت نفسه، مو للحن.",
          "subject": [
            "بوكيمون",
            "شارة سبيستون"
          ],
          "prompt": "مين غنّى بوكيمون مع بسام الحسوني؟",
          "options": [
            "طارق العربي طرقان",
            "عاصم سكر",
            "سامي كلارك",
            "سونيا بيطار"
          ],
          "reasons": [
            "«عاصم سكر»: من أصوات شارات الأكشن.",
            "«سامي كلارك»: صوت شارات الجيل الأقدم.",
            "«سونيا بيطار»: من أصوات شارات سبيستون، ومعروفة بأبطال الديجيتال."
          ],
          "readings": [
            {
              "source": "arabicshara.wixsite.com",
              "url": "https://arabicshara.wixsite.com/shara/post/%D8%A8%D9%88%D9%83%D9%8A%D9%85%D9%88%D9%86",
              "quote": "غناء : رشا رزق - طارق العربي طرقان - بسام الحسوني"
            },
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A8%D9%88%D9%83%D9%8A%D9%85%D9%88%D9%86_%28%D8%A3%D9%86%D9%85%D9%8A%29",
              "quote": "غناء: طارق العربي طرقان، بسام الحسوني"
            }
          ]
        }
      ],
      "capacity": 21
    },
    {
      "familyKey": "channel-story",
      "name": "قصة سبيستون",
      "description": "قصة القناة نفسها: وين بدت، وين مقرها، مين أسسها، كواكبها وشعارها. السؤال بنصه وخياراته الأربعة من البنك، وكل حقيقة لها مصدرين. ممنوع مركز الدبلجة (برا السكوب)، وسنة مقر دبي (المصادر مختلفة: 2003 و2004)، و«دبي» خيار في سؤال أول مقر.",
      "playerSolve": "قناة كبرت عليها وما تدري عن قصتها.",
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
      "pausedReason": "قرار المالك 2026-12-31: نص بس. النص الباقي في «أي كوكب؟».",
      "variants": [
        {
          "key": "channel-story",
          "name": "قصة القناة",
          "brief": "سؤال مباشر عن القناة من البنك"
        }
      ],
      "bank": [
        {
          "key": "history-first-tv",
          "variant": "channel-story",
          "difficulty": "medium",
          "brief": "سبيستون بدت على تلفزيون أي دولة؟ الجواب: البحرين.",
          "subject": [
            "سبيستون first-tv"
          ],
          "prompt": "سبيستون بدت على تلفزيون أي دولة؟",
          "options": [
            "البحرين",
            "سوريا",
            "الإمارات",
            "الكويت"
          ],
          "reasons": [
            "«سوريا»: مقرها الأول في دمشق، فيختلط على الناس.",
            "«الإمارات»: مقرها الثاني في دبي، فيختلط على الناس.",
            "«الكويت»: خليجية مثل البحرين."
          ],
          "readings": [
            {
              "source": "aljazeera.net",
              "url": "https://www.aljazeera.net/news/ebusiness/2003/10/18/%D8%B3%D8%A8%D9%8A%D8%B3-%D8%AA%D9%88%D9%86-%D8%AA%D8%B3%D8%AA%D8%AB%D9%85%D8%B1-200-%D9%85%D9%84%D9%8A%D9%88%D9%86-%D8%AF%D9%88%D9%84%D8%A7%D8%B1-%D9%84%D9%84%D8%A8%D8%AB",
              "quote": "من أستوديوهات تلفزيون البحرين في مارس/ آذار 2000"
            },
            {
              "source": "aranime.art",
              "url": "https://www.aranime.art/post/448",
              "quote": "فقرة أطفال ضمن تلفزيون البحرين الحكومي"
            }
          ]
        },
        {
          "key": "history-first-hq",
          "variant": "channel-story",
          "difficulty": "medium",
          "brief": "وين كان أول مقر لسبيستون؟ الجواب: دمشق.",
          "subject": [
            "سبيستون first-hq"
          ],
          "prompt": "وين كان أول مقر لسبيستون؟",
          "options": [
            "دمشق",
            "بيروت",
            "القاهرة",
            "عمّان"
          ],
          "reasons": [
            "«بيروت»: مدينة إعلام معروفة في الشام.",
            "«القاهرة»: مدينة دبلجة وإنتاج معروفة.",
            "«عمّان»: قريبة من دمشق."
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B3%D8%A8%D9%8A%D8%B3%D8%AA%D9%88%D9%86",
              "quote": "لها مقران؛ الأول في دمشق"
            },
            {
              "source": "egyptianstreets.com",
              "url": "https://egyptianstreets.com/2021/08/29/spacetoon-reliving-childhood-through-every-theme-song/",
              "quote": "in 2004, Spacetoon launched its second headquarters in Dubai"
            },
            {
              "source": "aranime.art",
              "url": "https://www.aranime.art/post/448",
              "quote": "من مقرها في المنطقة الحرة بدمشق"
            }
          ]
        },
        {
          "key": "history-second-hq",
          "variant": "channel-story",
          "difficulty": "easy",
          "brief": "وين المقر الثاني لسبيستون؟ الجواب: دبي.",
          "subject": [
            "سبيستون second-hq"
          ],
          "prompt": "وين المقر الثاني لسبيستون؟",
          "options": [
            "دبي",
            "الرياض",
            "الدوحة",
            "عمّان"
          ],
          "reasons": [
            "«الرياض»: أكبر جمهور للقناة، فيخطر على البال.",
            "«الدوحة»: فيها قنوات أطفال معروفة.",
            "«عمّان»: قريبة من المقر الأول."
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B3%D8%A8%D9%8A%D8%B3%D8%AA%D9%88%D9%86",
              "quote": "والثاني افتتح في 2003 في دبي"
            },
            {
              "source": "aranime.art",
              "url": "https://www.aranime.art/post/448",
              "quote": "من مقرها الثاني بالمدينة الإعلامية في دبي"
            },
            {
              "source": "egyptianstreets.com",
              "url": "https://egyptianstreets.com/2021/08/29/spacetoon-reliving-childhood-through-every-theme-song/",
              "quote": "second headquarters in Dubai"
            }
          ]
        },
        {
          "key": "history-gone-planet",
          "variant": "channel-story",
          "difficulty": "medium",
          "brief": "أي كوكب انشال من سبيستون وما رجع؟ الجواب: تاريخ.",
          "subject": [
            "سبيستون gone-planet"
          ],
          "prompt": "أي كوكب انشال من سبيستون وما رجع؟",
          "options": [
            "تاريخ",
            "زمردة",
            "أبجد",
            "بون بون"
          ],
          "reasons": [
            "«زمردة»: باقي على القناة.",
            "«أبجد»: باقي على القناة.",
            "«بون بون»: باقي على القناة."
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B3%D8%A8%D9%8A%D8%B3%D8%AA%D9%88%D9%86",
              "quote": "إلا أن كوكب علوم عاد … كوكب أفلام"
            },
            {
              "source": "spacetoon.fandom.com",
              "url": "https://spacetoon.fandom.com/wiki/Spacetoon_Arabic",
              "quote": "[[History]]''' (Former 2000-2013)"
            }
          ]
        },
        {
          "key": "history-slogan",
          "variant": "channel-story",
          "difficulty": "easy",
          "brief": "وش شعار قناة سبيستون؟ الجواب: قناة شباب المستقبل.",
          "subject": [
            "سبيستون slogan"
          ],
          "prompt": "وش شعار قناة سبيستون؟",
          "options": [
            "قناة شباب المستقبل",
            "قناة أبطال الغد",
            "قناة جيل المستقبل",
            "قناة أحلام الصغار"
          ],
          "reasons": [
            "«قناة أبطال الغد»: قريب في المعنى.",
            "«قناة جيل المستقبل»: قريب من الشعار الصحيح بكلمة.",
            "«قناة أحلام الصغار»: شعار يركب على قناة أطفال."
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B3%D8%A8%D9%8A%D8%B3%D8%AA%D9%88%D9%86",
              "quote": "«قَناةُ شَبابِ المُسْتَقبَل» هي الشعارُ الرسمي للقناة"
            },
            {
              "source": "spacetoon.fandom.com",
              "url": "https://spacetoon.fandom.com/wiki/Spacetoon_Arabic",
              "quote": "slogan = قناة شباب المستقبل (slogan)"
            }
          ]
        },
        {
          "key": "history-founder",
          "variant": "channel-story",
          "difficulty": "hard",
          "brief": "مين مؤسس قناة سبيستون؟ الجواب: فايز الصباغ.",
          "subject": [
            "سبيستون founder"
          ],
          "prompt": "مين مؤسس قناة سبيستون؟",
          "options": [
            "فايز الصباغ",
            "طارق العربي طرقان",
            "عاصم سكر",
            "بسام الحسوني"
          ],
          "reasons": [
            "«طارق العربي طرقان»: اسمه أشهر اسم في شارات القناة.",
            "«عاصم سكر»: من أصوات الشارات.",
            "«بسام الحسوني»: من أصوات الشارات."
          ],
          "readings": [
            {
              "source": "egyptianstreets.com",
              "url": "https://egyptianstreets.com/2021/08/29/spacetoon-reliving-childhood-through-every-theme-song/",
              "quote": "Maher Al Hag and Fayez Al-Sabbagh"
            },
            {
              "source": "aranime.art",
              "url": "https://www.aranime.art/post/448",
              "quote": "الشريكان ماهر وفايز (حاج ويس الصباغ)"
            },
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Spacetoon",
              "quote": "founder = Fayez Al-Sabbagh"
            }
          ]
        },
        {
          "key": "history-app",
          "variant": "channel-story",
          "difficulty": "easy",
          "brief": "وش اسم تطبيق سبيستون للمشاهدة؟ الجواب: سبيستون غو.",
          "subject": [
            "سبيستون app"
          ],
          "prompt": "وش اسم تطبيق سبيستون للمشاهدة؟",
          "options": [
            "سبيستون غو",
            "سبيستون بلس",
            "سبيستون بلاي",
            "سبيستون ستار"
          ],
          "reasons": [
            "«سبيستون بلس»: اسم دارج لتطبيقات المشاهدة.",
            "«سبيستون بلاي»: اسم دارج لتطبيقات المشاهدة.",
            "«سبيستون ستار»: اسم يركب على القناة."
          ],
          "readings": [
            {
              "source": "spacetoon.fandom.com",
              "url": "https://spacetoon.fandom.com/wiki/Spacetoon_Go",
              "quote": "Spacetoon Go is a streaming service"
            },
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B3%D8%A8%D9%8A%D8%B3%D8%AA%D9%88%D9%86_%D8%BA%D9%88",
              "quote": "سبيستون غو (Spacetoon Go) هي خدمة ترفيهية"
            }
          ]
        },
        {
          "key": "history-youth-channel",
          "variant": "channel-story",
          "difficulty": "medium",
          "brief": "وش اسم قناة سبيستون للشباب؟ الجواب: سبيس باور.",
          "subject": [
            "سبيستون youth-channel"
          ],
          "prompt": "وش اسم قناة سبيستون للشباب؟",
          "options": [
            "سبيس باور",
            "سبيستون بلس",
            "سبيس تينز",
            "سبيس ستار"
          ],
          "reasons": [
            "«سبيستون بلس»: اسم يركب على قناة ثانية.",
            "«سبيس تينز»: «تينز» تعني مراهقين، فتركب.",
            "«سبيس ستار»: يبدأ بنفس الكلمة."
          ],
          "readings": [
            {
              "source": "aranime.art",
              "url": "https://www.aranime.art/post/448",
              "quote": "فقرة سبيس باور (شبابية عربية) لمسلسلات الأنيمي"
            },
            {
              "source": "spacetoon.fandom.com",
              "url": "https://spacetoon.fandom.com/wiki/Space_Power_TV",
              "quote": "an Arabic channel within the [[Spacetoon]] group directed at youth"
            }
          ]
        },
        {
          "key": "history-planet-count",
          "variant": "channel-story",
          "difficulty": "medium",
          "brief": "كم كان عدد كواكب سبيستون بالبداية؟ الجواب: 10.",
          "subject": [
            "سبيستون planet-count"
          ],
          "prompt": "كم كان عدد كواكب سبيستون بالبداية؟",
          "options": [
            "10",
            "7",
            "8",
            "12"
          ],
          "reasons": [
            "«7»: عددها بعد ما قلّت سنة 2013.",
            "«8»: قريب من العدد الصحيح.",
            "«12»: رقم يركب على عدد كبير."
          ],
          "readings": [
            {
              "source": "egyptianstreets.com",
              "url": "https://egyptianstreets.com/2021/08/29/spacetoon-reliving-childhood-through-every-theme-song/",
              "quote": "the channel categorized its shows based on 10 virtual planets"
            },
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B3%D8%A8%D9%8A%D8%B3%D8%AA%D9%88%D9%86",
              "quote": "من عشرة كواكب إلى سبعة كواكب"
            }
          ]
        }
      ],
      "capacity": 9
    },
    {
      "familyKey": "channel-years",
      "name": "سنوات سبيستون",
      "description": "سنة من تاريخ القناة على مؤشر 1990 إلى 2026، والأقرب يفوز. السؤال ورقمه ومؤشره من البنك، وكل سنة لها مصدرين متفقين. سنة وحدة بالكثير في التحدي. إضافة صغيرة: السنوات المؤكدة قليلة.",
      "playerSolve": "تقدّرها من عمرك أيامها.",
      "modality": "text",
      "evidenceType": "none",
      "closestSliderMode": "numeric-range",
      "scalability": "LOW",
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
          "key": "channel-year",
          "name": "سنة من تاريخ القناة",
          "brief": "أي سنة …؟ مؤشر 1990 إلى 2026",
          "closestSliderMode": "numeric-range"
        }
      ],
      "bank": [
        {
          "key": "year-launch",
          "variant": "channel-year",
          "difficulty": "easy",
          "brief": "أي سنة بدت سبيستون؟ الجواب 2000.",
          "subject": [
            "سنة سبيستون launch"
          ],
          "prompt": "أي سنة بدت سبيستون؟",
          "correctValue": 2000,
          "slider": {
            "mode": "numeric-range",
            "min": 1990,
            "max": 2026,
            "step": 1,
            "displayFormat": "calendar-year"
          },
          "readings": [
            {
              "source": "aljazeera.net",
              "url": "https://www.aljazeera.net/news/ebusiness/2003/10/18/%D8%B3%D8%A8%D9%8A%D8%B3-%D8%AA%D9%88%D9%86-%D8%AA%D8%B3%D8%AA%D8%AB%D9%85%D8%B1-200-%D9%85%D9%84%D9%8A%D9%88%D9%86-%D8%AF%D9%88%D9%84%D8%A7%D8%B1-%D9%84%D9%84%D8%A8%D8%AB",
              "quote": "من أستوديوهات تلفزيون البحرين في مارس/ آذار 2000"
            },
            {
              "source": "egyptianstreets.com",
              "url": "https://egyptianstreets.com/2021/08/29/spacetoon-reliving-childhood-through-every-theme-song/",
              "quote": "On 15 March 2000, Spacetoon officially launched"
            }
          ]
        },
        {
          "key": "year-independent",
          "variant": "channel-year",
          "difficulty": "medium",
          "brief": "أي سنة صارت سبيستون قناة مستقلة؟ الجواب 2002.",
          "subject": [
            "سنة سبيستون independent"
          ],
          "prompt": "أي سنة صارت سبيستون قناة مستقلة؟",
          "correctValue": 2002,
          "slider": {
            "mode": "numeric-range",
            "min": 1990,
            "max": 2026,
            "step": 1,
            "displayFormat": "calendar-year"
          },
          "readings": [
            {
              "source": "egyptianstreets.com",
              "url": "https://egyptianstreets.com/2021/08/29/spacetoon-reliving-childhood-through-every-theme-song/",
              "quote": "until 12 January 2002 when the contract ended"
            },
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B3%D8%A8%D9%8A%D8%B3%D8%AA%D9%88%D9%86",
              "quote": "وانطلقت كقناة مستقلة في 2002"
            },
            {
              "source": "ketaeb.com",
              "url": "https://ketaeb.com/2024/06/20/%D8%B3%D8%A8%D9%8A%D8%B3%D8%AA%D9%88%D9%86-%D9%82%D9%86%D8%A7%D8%A9-%D8%AE%D8%B1%D8%A7%D8%A8-%D8%A7%D9%84%D9%85%D8%B3%D8%AA%D9%82%D8%A8%D9%84/",
              "quote": "ببثها الرسمي في ٢٠٠٢م كقناة مستقلة"
            }
          ]
        },
        {
          "key": "year-english-start",
          "variant": "channel-year",
          "difficulty": "hard",
          "brief": "أي سنة انطلقت سبيستون الإنجليزية؟ الجواب 2005.",
          "subject": [
            "سنة سبيستون english-start"
          ],
          "prompt": "أي سنة انطلقت سبيستون الإنجليزية؟",
          "correctValue": 2005,
          "slider": {
            "mode": "numeric-range",
            "min": 1990,
            "max": 2026,
            "step": 1,
            "displayFormat": "calendar-year"
          },
          "readings": [
            {
              "source": "spacetoon.fandom.com",
              "url": "https://spacetoon.fandom.com/wiki/Spacetoon_English",
              "quote": "Spacetoon English was launched in April 1, 2005"
            },
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Spacetoon",
              "quote": "On 1 April 2005, Spacetoon launched a second channel"
            }
          ]
        },
        {
          "key": "year-english-end",
          "variant": "channel-year",
          "difficulty": "hard",
          "brief": "أي سنة توقفت سبيستون الإنجليزية؟ الجواب 2011.",
          "subject": [
            "سنة سبيستون english-end"
          ],
          "prompt": "أي سنة توقفت سبيستون الإنجليزية؟",
          "correctValue": 2011,
          "slider": {
            "mode": "numeric-range",
            "min": 1990,
            "max": 2026,
            "step": 1,
            "displayFormat": "calendar-year"
          },
          "readings": [
            {
              "source": "spacetoon.fandom.com",
              "url": "https://spacetoon.fandom.com/wiki/Spacetoon_English",
              "quote": "On January 1, 2011, Spacetoon English closed down"
            },
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Spacetoon",
              "quote": "On 1 January 2011, Spacetoon English closed down"
            }
          ]
        },
        {
          "key": "year-power-end",
          "variant": "channel-year",
          "difficulty": "medium",
          "brief": "أي سنة توقفت قناة سبيس باور؟ الجواب 2014.",
          "subject": [
            "سنة سبيستون power-end"
          ],
          "prompt": "أي سنة توقفت قناة سبيس باور؟",
          "correctValue": 2014,
          "slider": {
            "mode": "numeric-range",
            "min": 1990,
            "max": 2026,
            "step": 1,
            "displayFormat": "calendar-year"
          },
          "readings": [
            {
              "source": "aranime.art",
              "url": "https://www.aranime.art/post/448",
              "quote": "سبيس باور (2008 – 2014)"
            },
            {
              "source": "spacetoon.fandom.com",
              "url": "https://spacetoon.fandom.com/wiki/Space_Power_TV",
              "quote": "The channel was stopped broadcasting on the twenty-eighth of April 2014"
            }
          ]
        },
        {
          "key": "year-power-start",
          "variant": "channel-year",
          "difficulty": "medium",
          "brief": "أي سنة انطلقت قناة سبيس باور؟ الجواب 2008.",
          "subject": [
            "سنة سبيستون power-start"
          ],
          "prompt": "أي سنة انطلقت قناة سبيس باور؟",
          "correctValue": 2008,
          "slider": {
            "mode": "numeric-range",
            "min": 1990,
            "max": 2026,
            "step": 1,
            "displayFormat": "calendar-year"
          },
          "readings": [
            {
              "source": "aranime.art",
              "url": "https://www.aranime.art/post/448",
              "quote": "سبيس باور (2008 – 2014)"
            },
            {
              "source": "spacetoon.fandom.com",
              "url": "https://spacetoon.fandom.com/wiki/Space_Power_TV",
              "quote": "experimental broadcast of the channel began on March 8, 2008"
            }
          ]
        },
        {
          "key": "year-go-app",
          "variant": "channel-year",
          "difficulty": "medium",
          "brief": "أي سنة نزل تطبيق سبيستون غو؟ الجواب 2019.",
          "subject": [
            "سنة سبيستون go-app"
          ],
          "prompt": "أي سنة نزل تطبيق سبيستون غو؟",
          "correctValue": 2019,
          "slider": {
            "mode": "numeric-range",
            "min": 1990,
            "max": 2026,
            "step": 1,
            "displayFormat": "calendar-year"
          },
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B3%D8%A8%D9%8A%D8%B3%D8%AA%D9%88%D9%86",
              "quote": "صدر هذا التطبيق في مُنتصف عام 2019"
            },
            {
              "source": "mac-topia.com",
              "url": "https://mac-topia.com/spacetoon-go/",
              "quote": "يوم 22 مايو 2019 من قبل الشركة المالكة"
            }
          ]
        }
      ],
      "capacity": 7
    },
    {
      "familyKey": "planet-colour-recall",
      "name": "تذكّر لون الكوكب",
      "description": "لقطة أصلية من أغنية الكوكب الرسمية على قناة سبيستون، ممسوح منها اسم الكوكب، تنعرض بالألوان ثم تصير أبيض وأسود، واللاعب يختار درجة اللون. المراجع يرفع اللقطة بنفسه من الرابط في البنك: ممنوع رسم، وممنوع لقطة من برا القناة. السؤال ما يذكر اسم اللون. المحرك يقيس اللون من اللقطة.",
      "playerSolve": "تتذكر الكوكب زين، بس الدرجة تضيع.",
      "modality": "image",
      "evidenceType": "image",
      "closestSliderMode": "colour-hue",
      "imageAcquisition": "upload",
      "scalability": "LOW",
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
          "key": "planet-frame",
          "name": "لقطة من الكوكب",
          "brief": "تذكّر لون جزء واضح من الكوكب",
          "closestSliderMode": "colour-hue"
        }
      ],
      "bank": [
        {
          "key": "planet-colour-comedy",
          "variant": "planet-frame",
          "difficulty": "medium",
          "brief": "لقطة من أغنية كوكب كوميديا الرسمية: الأرض صفراء. الجزء اللي ينقاس لونه (colourTargetPart): the yellow ground of the planet — أرض الكوكب",
          "subject": [
            "كوكب كوميديا",
            "سبيستون"
          ],
          "prompt": "تذكّر لون أرض كوكب كوميديا",
          "readings": [
            {
              "source": "Spacetoon (YouTube)",
              "url": "https://www.youtube.com/watch?v=4SO1Nq2QSmo",
              "quote": "سبيستون - أغنية كوكب كوميديا"
            }
          ],
          "colourTargetPart": "the yellow ground of the planet — أرض الكوكب",
          "pictureShows": "a real frame of the official planet song, never a drawing",
          "pictureHides": [
            "the planet's written name and slogan",
            "the channel's logo"
          ]
        },
        {
          "key": "planet-colour-zumurruda",
          "variant": "planet-frame",
          "difficulty": "medium",
          "brief": "لقطة من أغنية كوكب زمردة الرسمية: الممشى وردي. الجزء اللي ينقاس لونه (colourTargetPart): the pink walkway of the planet — ممشى الكوكب",
          "subject": [
            "كوكب زمردة",
            "سبيستون"
          ],
          "prompt": "تذكّر لون ممشى كوكب زمردة",
          "readings": [
            {
              "source": "Spacetoon (YouTube)",
              "url": "https://www.youtube.com/watch?v=rg7ln3q_NBE",
              "quote": "سبيستون - أغنية كوكب زمردة"
            }
          ],
          "colourTargetPart": "the pink walkway of the planet — ممشى الكوكب",
          "pictureShows": "a real frame of the official planet song, never a drawing",
          "pictureHides": [
            "the planet's written name and slogan",
            "the channel's logo"
          ]
        },
        {
          "key": "planet-colour-science",
          "variant": "planet-frame",
          "difficulty": "medium",
          "brief": "لقطة من أغنية كوكب علوم الرسمية: الأرض خضراء. الجزء اللي ينقاس لونه (colourTargetPart): the green ground of the planet — أرض الكوكب",
          "subject": [
            "كوكب علوم",
            "سبيستون"
          ],
          "prompt": "تذكّر لون أرض كوكب علوم",
          "readings": [
            {
              "source": "Spacetoon (YouTube)",
              "url": "https://www.youtube.com/watch?v=t4dPIuxNd_Y",
              "quote": "سبيستون - أغنية كوكب علوم"
            }
          ],
          "colourTargetPart": "the green ground of the planet — أرض الكوكب",
          "pictureShows": "a real frame of the official planet song, never a drawing",
          "pictureHides": [
            "the planet's written name and slogan",
            "the channel's logo"
          ]
        },
        {
          "key": "planet-colour-abjad",
          "variant": "planet-frame",
          "difficulty": "medium",
          "brief": "لقطة من أغنية كوكب أبجد الرسمية: الوجه أصفر. الجزء اللي ينقاس لونه (colourTargetPart): the round smiling face — الوجه الضاحك",
          "subject": [
            "كوكب أبجد",
            "سبيستون"
          ],
          "prompt": "تذكّر لون وجه كوكب أبجد الضاحك",
          "readings": [
            {
              "source": "Spacetoon (YouTube)",
              "url": "https://www.youtube.com/watch?v=_Y27AAE29rc",
              "quote": "سبيستون - أغنية كوكب أبجد"
            }
          ],
          "colourTargetPart": "the round smiling face — الوجه الضاحك",
          "pictureShows": "a real frame of the official planet song, never a drawing",
          "pictureHides": [
            "the planet's written name and slogan",
            "the channel's logo"
          ]
        },
        {
          "key": "planet-colour-sport",
          "variant": "planet-frame",
          "difficulty": "medium",
          "brief": "لقطة من أغنية كوكب رياضة الرسمية: الملعب أخضر. الجزء اللي ينقاس لونه (colourTargetPart): the playing field of the table-football game — أرض الملعب",
          "subject": [
            "كوكب رياضة",
            "سبيستون"
          ],
          "prompt": "تذكّر لون ملعب كوكب رياضة",
          "readings": [
            {
              "source": "Spacetoon (YouTube)",
              "url": "https://www.youtube.com/watch?v=qLIAfgfrT3s",
              "quote": "سبيستون - أغنية كوكب رياضة"
            }
          ],
          "colourTargetPart": "the playing field of the table-football game — أرض الملعب",
          "pictureShows": "a real frame of the official planet song, never a drawing",
          "pictureHides": [
            "the planet's written name and slogan",
            "the channel's logo"
          ]
        }
      ],
      "capacity": 5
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
          "prompt": "ثلاث شارات مخلوطة، أي وحدة ما اشتغلت؟"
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
          "prompt": "وش هالشارة بالمقلوب؟"
        }
      ],
      "capacity": 60
    }
  ]
}
```
