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
      "description": "شارة كرتون من قائمة السكوب المثبّتة، والجواب اسم الكرتون (مو اسم الأغنية). السؤال «وش الكرتون؟». المحرك يعطي القائمة والنموذج يختار منها بس. المقطع (أقصاه 15 ثانية) من الشارة العربية الأصلية كما انعرضت، يختارها المراجع من يوتيوب: لا «الجديدة» ولا كوفر ولا بيانو ولا ميدلي. المقطع ما يكون فيه اسم الكرتون مغنّى؛ شارة ما لها نافذة كذا ما تطلع (SONG_TITLE_IN_CLIP). قبل المزاد تلميح واحد: صوت الشارة إذا موثّق من مصدرين، وإلا نوع الكرتون («كرتون رياضة»). ما فيه سنة ولا حد سنة.",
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
        }
      ],
      "capacity": 2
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
      "status": "active",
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
            "أسرار المحيط",
            "اسرار المحيط"
          ],
          "difficulty": "hard"
        }
      ],
      "capacity": 3
    }
  ]
}
```
