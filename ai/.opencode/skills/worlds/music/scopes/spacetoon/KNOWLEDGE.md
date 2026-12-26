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

```akwaan-families
{
  "version": 1,
  "scope": "music.spacetoon",
  "audioSource": "song-preview",
  "families": [
    {
      "familyKey": "song-opening",
      "name": "الشارة من أول نغمة",
      "description": "شارة كرتون من قائمة السكوب المثبّتة، والجواب اسم الكرتون (مو اسم الأغنية). السؤال «وش الكرتون؟». المحرك يعطي القائمة والنموذج يختار منها بس. المقطع (أقصاه 15 ثانية) من الشارة العربية الأصلية كما انعرضت، يختارها المراجع من يوتيوب: لا «الجديدة» ولا كوفر ولا بيانو ولا ميدلي. المقطع ما يكون فيه اسم الكرتون مغنّى؛ شارة ما لها نافذة كذا ما تطلع (SONG_TITLE_IN_CLIP). قبل المزاد تلميح واحد: صوت الشارة إذا موثّق من مصدرين، وإلا نوع الكرتون («كرتون رياضة»). ما فيه سنة ولا حد سنة. بس الأغاني المشهورة اللي مقدمتها واضحة ومختلفة من أول ثانيتين. ممنوع مقدمة هادية أو كلام أو صوت جمهور.",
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
      "capacity": 27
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
      "status": "active",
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
      "status": "active",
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
        }
      ],
      "capacity": 26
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
      "status": "active",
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
    }
  ]
}
```
