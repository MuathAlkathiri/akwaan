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
      "description": "لقب مشهور لـفنان خليجي (كويتي، إماراتي، بحريني، قطري، عُماني) من السكوب، واللاعب يختار صاحبه من 4 فنانين (ألقاب الفنانين الخليجيين المتداولة، وكل لقب يتحقق منه المحرك قبل ما ينسأل). اللقب لازم يكون لفنان واحد بس؛ لقب يتشاركه أكثر من فنان ما ينسأل إلا إذا الخيارات فيها واحد بس من أصحابه. بس الألقاب اللي تخلي الواحد يفكر شوي. ممنوع اللقب اللي يعرفه كل الناس مثل «كوكب الشرق»، وممنوع نسأل نفس اللقب بالعكس.",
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
      "status": "paused",
      "pausedReason": "قرار المالك 2026-12-31: أسئلة الأغاني لازم يكون فيها صوت، وهذي نص بس. الصوت في «وين الأغنية؟» و«الدخيل».",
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
      "capacity": 150,
      "bank": [
        {
          "key": "gf-jassmi-bilbunt-alareed",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «بالبنط العريض»؟",
          "brief": "«بالبنط العريض» أغنية شهيرة أطلقها حسين الجسمي عام 2020 وتصدّرت القوائم العربية.",
          "subject": [
            "بالبنط العريض",
            "حسين الجسمي"
          ],
          "options": [
            "حسين الجسمي",
            "ماجد المهندس",
            "نبيل شعيل",
            "عبدالله الرويشد"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%AD%D8%B3%D9%8A%D9%86_%D8%A7%D9%84%D8%AC%D8%B3%D9%85%D9%8A",
              "quote": "طرح حسين الجسمي أغنية «بالبنط العريض» عام 2020 وحققت انتشاراً عربياً واسعاً."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "gf-jassmi-wallah-ma-yeswa",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «والله ما يسوى»؟",
          "brief": "«والله ما يسوى» من أشهر أغاني حسين الجسمي الخليجية، صدرت عام 2004.",
          "subject": [
            "والله ما يسوى",
            "حسين الجسمي"
          ],
          "options": [
            "حسين الجسمي",
            "ميحد حمد",
            "نبيل شعيل",
            "ماجد المهندس"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%AD%D8%B3%D9%8A%D9%86_%D8%A7%D9%84%D8%AC%D8%B3%D9%85%D9%8A",
              "quote": "أغنية «والله ما يسوى» من ألبوم حسين الجسمي 2004."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "gf-jassmi-sitta-alsobh",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «ستة الصبح»؟",
          "brief": "«ستة الصبح» من أبرز أغاني حسين الجسمي، صدرت ضمن ألبوم الجسمي 2010.",
          "subject": [
            "ستة الصبح",
            "حسين الجسمي"
          ],
          "options": [
            "حسين الجسمي",
            "عبدالله الرويشد",
            "بدر الشعيبي",
            "ماجد المهندس"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%AD%D8%B3%D9%8A%D9%86_%D8%A7%D9%84%D8%AC%D8%B3%D9%85%D9%8A",
              "quote": "«ستة الصبح» أغنية شهيرة لحسين الجسمي (2009/2010)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "gf-jassmi-bushret-kheir",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «بشرة خير»؟",
          "brief": "«بشرة خير» أغنية شهيرة غنّاها حسين الجسمي عام 2014 من ألحان عمرو مصطفى.",
          "subject": [
            "بشرة خير",
            "حسين الجسمي"
          ],
          "options": [
            "حسين الجسمي",
            "نبيل شعيل",
            "فرقة ميامي",
            "ميحد حمد"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A8%D8%B4%D8%B1%D8%A9_%D8%AE%D9%8A%D8%B1",
              "quote": "«بشرة خير» أغنية للفنان الإماراتي حسين الجسمي صدرت عام 2014."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "gf-jassmi-dalaa-witdalaa",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «دلع واتدلع»؟",
          "brief": "«دلع واتدلع» من أحدث الأغاني الترند التي أطلقها حسين الجسمي عام 2022.",
          "subject": [
            "دلع واتدلع",
            "حسين الجسمي"
          ],
          "options": [
            "حسين الجسمي",
            "ماجد المهندس",
            "بدر الشعيبي",
            "نبيل شعيل"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%AD%D8%B3%D9%8A%D9%86_%D8%A7%D9%84%D8%AC%D8%B3%D9%85%D9%8A",
              "quote": "طرح حسين الجسمي أغنية «دلع واتدلع» عام 2022."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "gf-nabeel-ma-arwaak",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «ما أروعك»؟",
          "brief": "«ما أروعك» من أشهر كلاسيكيات الفنان الكويتي نبيل شعيل، صدرت عام 1998.",
          "subject": [
            "ما أروعك",
            "نبيل شعيل"
          ],
          "options": [
            "نبيل شعيل",
            "عبدالله الرويشد",
            "حسين الجسمي",
            "ميحد حمد"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%86%D8%A8%D9%8A%D9%84_%D8%B4%D8%B9%D9%8A%D9%84",
              "quote": "«ما أروعك» من أشهر أغاني الفنان الكويتي نبيل شعيل (1998)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "gf-nabeel-ya-shams",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «يا شمس»؟",
          "brief": "«يا شمس» من أبرز الأغاني الخليجية الكلاسيكية لنبيل شعيل.",
          "subject": [
            "يا شمس",
            "نبيل شعيل"
          ],
          "options": [
            "نبيل شعيل",
            "عبدالله الرويشد",
            "ماجد المهندس",
            "فرقة ميامي"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%86%D8%A8%D9%8A%D9%84_%D8%B4%D8%B9%D9%8A%D9%84",
              "quote": "أغنية «يا شمس» من كلاسيكيات نبيل شعيل."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "gf-ruwaished-limni-beshouq",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «لمني بشوق»؟",
          "brief": "«لمني بشوق» من أشهر أغاني عبدالله الرويشد، صدرت في ألبوم يحمل نفس الاسم عام 1996.",
          "subject": [
            "لمني بشوق",
            "عبدالله الرويشد"
          ],
          "options": [
            "عبدالله الرويشد",
            "نبيل شعيل",
            "ميحد حمد",
            "حسين الجسمي"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B9%D8%A8%D8%AF_%D8%A7%D9%84%D9%84%D9%87_%D8%A7%D9%84%D8%B1%D9%88%D9%8A%D8%B4%D8%AF",
              "quote": "ألبوم وأغنية «لمني بشوق» لعبدالله الرويشد عام 1996."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "gf-ruwaished-dunya-alwalah",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «دنيا الوله»؟",
          "brief": "«دنيا الوله» من كلاسيكيات عبدالله الرويشد الشهيرة عام 1999.",
          "subject": [
            "دنيا الوله",
            "عبدالله الرويشد"
          ],
          "options": [
            "عبدالله الرويشد",
            "نبيل شعيل",
            "ماجد المهندس",
            "حسين الجسمي"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B9%D8%A8%D8%AF_%D8%A7%D9%84%D9%84%D9%87_%D8%A7%D9%84%D8%B1%D9%88%D9%8A%D8%B4%D8%AF",
              "quote": "«دنيا الوله» من أبرز أغاني عبدالله الرويشد (1999)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "gf-ruwaished-mafi-ahad-murtah",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «ما في أحد مرتاح»؟",
          "brief": "«ما في أحد مرتاح» من أشهر أغاني عبدالله الرويشد الخليجية.",
          "subject": [
            "ما في أحد مرتاح",
            "عبدالله الرويشد"
          ],
          "options": [
            "عبدالله الرويشد",
            "نبيل شعيل",
            "حسين الجسمي",
            "ميحد حمد"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B9%D8%A8%D8%AF_%D8%A7%D9%84%D9%84%D9%87_%D8%A7%D9%84%D8%B1%D9%88%D9%8A%D8%B4%D8%AF",
              "quote": "«ما في أحد مرتاح» من أشهر أعمال عبدالله الرويشد."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "gf-nawal-alshouq-jabak",
          "variant": "song-to-artist",
          "prompt": "مين غنّت أغنية «الشوق جابك»؟",
          "brief": "«الشوق جابك» من أبرز أغاني نوال الكويتية العاطفية.",
          "subject": [
            "الشوق جابك",
            "نوال الكويتية"
          ],
          "options": [
            "نوال الكويتية",
            "أحلام",
            "بلقيس",
            "هند البحرينية"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%86%D9%88%D8%A7%D9%84_%D8%A7%D9%84%D9%83%D9%88%D9%8A%D8%AA%D9%8A%D8%A9",
              "quote": "«الشوق جابك» من أشهر أغاني نوال الكويتية."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "gf-nawal-al-quloob-alsahiya",
          "variant": "song-to-artist",
          "prompt": "مين غنّت أغنية «القلوب الساهية»؟",
          "brief": "«القلوب الساهية» من كلاسيكيات نوال الكويتية الشهيرة.",
          "subject": [
            "القلوب الساهية",
            "نوال الكويتية"
          ],
          "options": [
            "نوال الكويتية",
            "أحلام",
            "بلقيس",
            "شما حمدان"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%86%D9%88%D8%A7%D9%84_%D8%A7%D9%84%D9%83%D9%88%D9%8A%D8%AA%D9%8A%D8%A9",
              "quote": "أغنية «القلوب الساهية» من أبرز كلاسيكيات نوال الكويتية."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "gf-ahlam-tedri-leish",
          "variant": "song-to-artist",
          "prompt": "مين غنّت أغنية «تدري ليش أزعل عليك»؟",
          "brief": "«تدري ليش أزعل عليك» من أشهر أغاني أحلام، صدرت عام 1996 في ألبوم «مع السلامة».",
          "subject": [
            "تدري ليش أزعل عليك",
            "أحلام"
          ],
          "options": [
            "أحلام",
            "نوال الكويتية",
            "بلقيس",
            "هند البحرينية"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A3%D8%AD%D9%84%D8%A7%D9%85_%D8%A7%D9%84%D8%B4%D8%A7%D9%85%D8%B3%D9%8A",
              "quote": "أغنية «تدري ليش أزعل عليك» لأحلام من ألبوم «مع السلامة» (1996)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "gf-majid-tanadeek",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «تناديك»؟",
          "brief": "«تناديك» من أشهر الأغاني الرومانسية التي غنّاها ماجد المهندس عام 2016.",
          "subject": [
            "تناديك",
            "ماجد المهندس"
          ],
          "options": [
            "ماجد المهندس",
            "حسين الجسمي",
            "عبدالله الرويشد",
            "نبيل شعيل"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%85%D8%A7%D8%AC%D8%AF_%D8%A7%D9%84%D9%85%D9%87%D9%86%D8%AF%D8%B3",
              "quote": "أطلق ماجد المهندس أغنية «تناديك» عام 2016."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "gf-majid-beina-edaya",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «بين إيديا»؟",
          "brief": "«بين إيديا» من أشهر أغاني ماجد المهندس العاطفية.",
          "subject": [
            "بين إيديا",
            "ماجد المهندس"
          ],
          "options": [
            "ماجد المهندس",
            "حسين الجسمي",
            "نبيل شعيل",
            "ميحد حمد"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%85%D8%A7%D8%AC%D8%AF_%D8%A7%D9%84%D9%85%D9%87%D9%86%D8%AF%D8%B3",
              "quote": "أغنية «بين إيديا» من أبرز أعمال ماجد المهندس."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "gf-majid-ahibbak-mawt",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «أحبك موت»؟",
          "brief": "«أحبك موت» أغنية شهيرة غنّاها ماجد المهندس عام 2011.",
          "subject": [
            "أحبك موت",
            "ماجد المهندس"
          ],
          "options": [
            "ماجد المهندس",
            "عبدالله الرويشد",
            "حسين الجسمي",
            "بدر الشعيبي"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%85%D8%A7%D8%AC%D8%AF_%D8%A7%D9%84%D9%85%D9%87%D9%86%D8%AF%D8%B3",
              "quote": "صدرت أغنية «أحبك موت» لماجد المهندس في يونيو 2011."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "gf-majid-atshan",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «عطشان»؟",
          "brief": "«عطشان» أغنية شهيرة لماجد المهندس حققت انتشاراً كبيراً.",
          "subject": [
            "عطشان",
            "ماجد المهندس"
          ],
          "options": [
            "ماجد المهندس",
            "حسين الجسمي",
            "نبيل شعيل",
            "عيضة المنهالي"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%85%D8%A7%D8%AC%D8%AF_%D8%A7%D9%84%D9%85%D9%87%D9%86%D8%AF%D8%B3",
              "quote": "«عطشان» من الأغاني المنفردة الناجحة لماجد المهندس."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "gf-miami-ya-halwa",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «بستانس»؟",
          "brief": "«بستانس» من أشهر الأغاني الشبابية الإيقاعية لفرقة ميامي الكويتية.",
          "subject": [
            "بستانس",
            "فرقة ميامي"
          ],
          "options": [
            "فرقة ميامي",
            "نبيل شعيل",
            "بدر الشعيبي",
            "حسين الجسمي"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%81%D8%B1%D9%82%D8%A9_%D9%85%D9%8A%D8%A7%D9%85%D9%8A",
              "quote": "أغنية «بستانس» من أشهر أغاني فرقة ميامي الكويتية."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "gf-miami-ashoofkom",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «صبوحة خطبها نصيب»؟",
          "brief": "«صبوحة خطبها نصيب» من أشهر الأعمال التي اشتُهرت بها فرقة ميامي الكويتية.",
          "subject": [
            "صبوحة خطبها نصيب",
            "فرقة ميامي"
          ],
          "options": [
            "فرقة ميامي",
            "عبدالله الرويشد",
            "نبيل شعيل",
            "ميحد حمد"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%81%D8%B1%D9%82%D8%A9_%D9%85%D9%8A%D8%A7%D9%85%D9%8A",
              "quote": "اشتُهرت فرقة ميامي الكويتية بأغنية «صبوحة خطبها نصيب»."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "gf-mehad-tal-leili",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «طال ليلي»؟",
          "brief": "«طال ليلي» من أشهر الأغاني الإماراتية الكلاسيكية للفنان ميحد حمد.",
          "subject": [
            "طال ليلي",
            "ميحد حمد"
          ],
          "options": [
            "ميحد حمد",
            "حسين الجسمي",
            "عبدالله الرويشد",
            "عيضة المنهالي"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%85%D9%8A%D8%AD%D8%AF_%D8%AD%D9%85%D8%AF",
              "quote": "«طال ليلي» من أبرز أغاني الفنان الإماراتي ميحد حمد."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "gf-bader-bravo-aleik",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «برافو عليك»؟",
          "brief": "«برافو عليك» أغنية ترند خليجية أطلقها بدر الشعيبي عام 2020 وحققت انتشاراً كبيراً.",
          "subject": [
            "برافو عليك",
            "بدر الشعيبي"
          ],
          "options": [
            "بدر الشعيبي",
            "حسين الجسمي",
            "فرقة ميامي",
            "ماجد المهندس"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A8%D8%AF%D8%B1_%D8%A7%D9%84%D8%B4%D8%B9%D9%8A%D8%A8%D9%8A",
              "quote": "أغنية «برافو عليك» للفنان الكويتي بدر الشعيبي (2020)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "gf-balqees-majnoon",
          "variant": "song-to-artist",
          "prompt": "مين غنّت أغنية «مجنون»؟",
          "brief": "«مجنون» من أشهر الأغاني الخليجية التي غنّتها الفنانة بلقيس.",
          "subject": [
            "مجنون",
            "بلقيس"
          ],
          "options": [
            "بلقيس",
            "نوال الكويتية",
            "أحلام",
            "شما حمدان"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A8%D9%84%D9%82%D9%8A%D8%B3_(%D9%85%D8%BA%D9%86%D9%8A%D8%A9)",
              "quote": "«مجنون» من أبرز أغاني بلقيس التي حققت شهرة واسعة."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "gf-eida-mahma-jara",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «مهما جرى»؟",
          "brief": "«مهما جرى» من أشهر أغاني الفنان الإماراتي عيضة المنهالي.",
          "subject": [
            "مهما جرى",
            "عيضة المنهالي"
          ],
          "options": [
            "عيضة المنهالي",
            "ميحد حمد",
            "حسين الجسمي",
            "نبيل شعيل"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B9%D9%8A%D8%B6%D8%A9_%D8%A7%D9%84%D9%85%D9%86%D9%87%D8%A7%D9%84%D9%8A",
              "quote": "«مهما جرى» من أشهر أعمال عيضة المنهالي."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "gf-duet-nawal-ruwaished-ahawel",
          "variant": "duet-partner",
          "prompt": "مع مين غنّت نوال الكويتية دويتو «أحاول»؟",
          "brief": "دويتو «أحاول» جمع نوال الكويتية مع الفنان فضل شاكر وحقق نجاحاً عربياً ضخماً.",
          "subject": [
            "أحاول",
            "نوال الكويتية",
            "فضل شاكر"
          ],
          "options": [
            "فضل شاكر",
            "عبدالله الرويشد",
            "نبيل شعيل",
            "ماجد المهندس"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%86%D9%88%D8%A7%D9%84_%D8%A7%D9%84%D9%83%D9%88%D9%8A%D8%AA%D9%8A%D8%A9",
              "quote": "قدّمت نوال الكويتية دويتو «أحاول» مع فضل شاكر."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "gf-artist-to-song-nabeel",
          "variant": "artist-to-song",
          "prompt": "أي وحدة من هالأغاني غنّاها نبيل شعيل؟",
          "brief": "«منساك» من أشهر أغاني نبيل شعيل، بينما «دنيا الوله» لعبدالله الرويشد و«بشرة خير» لحسين الجسمي و«تناديك» لماجد المهندس.",
          "subject": [
            "منساك",
            "نبيل شعيل"
          ],
          "options": [
            "منساك",
            "دنيا الوله",
            "بشرة خير",
            "تناديك"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%86%D8%A8%D9%8A%D9%84_%D8%B4%D8%B9%D9%8A%D9%84",
              "quote": "«منساك» من أبرز أغاني نبيل شعيل."
            }
          ],
          "difficulty": "medium"
        }
      ]
    },
    {
      "familyKey": "title-completion",
      "name": "كمّل اسم الأغنية",
      "description": "بداية عنوان أغنية مشهورة، واللاعب يختار الكلمة أو الكلمتين اللي تكمّله من 4 خيارات. عنوان الأغنية فقط وليس كلماتها، والجزء الظاهر أقصاه 4 كلمات (لا مقاطع من كلمات الأغاني). الخيارات الغلط كلمات معقولة تنفع لعنوان أغنية. الكلمة الناقصة لازم تلخبط: فيه كلمتين على الأقل تركب في العنوان. ممنوع عنوان يعرفه الكل من أول كلمة.",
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
        }
      ],
      "capacity": 120,
      "bank": [
        {
          "key": "tc-gf-jassmi-bilbunt",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية حسين الجسمي: «بالبنط ...»",
          "brief": "«بالبنط العريض» من أنجح أغاني حسين الجسمي عام 2020.",
          "subject": [
            "بالبنط العريض",
            "حسين الجسمي"
          ],
          "options": [
            "العريض",
            "الكبير",
            "الواضح",
            "الجميل"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%AD%D8%B3%D9%8A%D9%86_%D8%A7%D9%84%D8%AC%D8%B3%D9%85%D9%8A",
              "quote": "أغنية «بالبنط العريض» لحسين الجسمي (2020)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-gf-jassmi-sitta",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية حسين الجسمي: «ستة ...»",
          "brief": "«ستة الصبح» من أشهر أغاني حسين الجسمي.",
          "subject": [
            "ستة الصبح",
            "حسين الجسمي"
          ],
          "options": [
            "الصبح",
            "الفجر",
            "المسا",
            "الظهر"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%AD%D8%B3%D9%8A%D9%86_%D8%A7%D9%84%D8%AC%D8%B3%D9%85%D9%8A",
              "quote": "أغنية «ستة الصبح» لحسين الجسمي."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-gf-jassmi-wallah-ma-yeswa",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية حسين الجسمي: «والله ما ...»",
          "brief": "«والله ما يسوى» من أشهر أغاني حسين الجسمي (2004).",
          "subject": [
            "والله ما يسوى",
            "حسين الجسمي"
          ],
          "options": [
            "يسوى",
            "أقوى",
            "أنسى",
            "يهون"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%AD%D8%B3%D9%8A%D9%86_%D8%A7%D9%84%D8%AC%D8%B3%D9%85%D9%8A",
              "quote": "«والله ما يسوى» من ألبوم حسين الجسمي 2004."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-gf-ruwaished-dunya-alwalah",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية عبدالله الرويشد: «دنيا ...»",
          "brief": "«دنيا الوله» من أشهر أغاني عبدالله الرويشد (1999).",
          "subject": [
            "دنيا الوله",
            "عبدالله الرويشد"
          ],
          "options": [
            "الوله",
            "الشوق",
            "الغرام",
            "الهوى"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B9%D8%A8%D8%AF_%D8%A7%D9%84%D9%84%D9%87_%D8%A7%D9%84%D8%B1%D9%88%D9%8A%D8%B4%D8%AF",
              "quote": "«دنيا الوله» لعبدالله الرويشد (1999)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-gf-ruwaished-limni-beshouq",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية عبدالله الرويشد: «لمني ...»",
          "brief": "«لمني بشوق» من كلاسيكيات عبدالله الرويشد (1996).",
          "subject": [
            "لمني بشوق",
            "عبدالله الرويشد"
          ],
          "options": [
            "بشوق",
            "بحب",
            "برفق",
            "بدفا"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B9%D8%A8%D8%AF_%D8%A7%D9%84%D9%84%D9%87_%D8%A7%D9%84%D8%B1%D9%88%D9%8A%D8%B4%D8%AF",
              "quote": "«لمني بشوق» لعبدالله الرويشد (1996)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-gf-nabeel-ma-arwaak",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية نبيل شعيل: «ما ...»",
          "brief": "«ما أروعك» من أشهر أغاني نبيل شعيل (1998).",
          "subject": [
            "ما أروعك",
            "نبيل شعيل"
          ],
          "options": [
            "أروعك",
            "أجملك",
            "أحلاك",
            "أغلاك"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%86%D8%A8%D9%8A%D9%84_%D8%B4%D8%B9%D9%8A%D9%84",
              "quote": "«ما أروعك» أغنية نبيل شعيل (1998)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-gf-nawal-alshouq-jabak",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية نوال الكويتية: «الشوق ...»",
          "brief": "«الشوق جابك» من أبرز أغاني نوال الكويتية.",
          "subject": [
            "الشوق جابك",
            "نوال الكويتية"
          ],
          "options": [
            "جابك",
            "ناداك",
            "وداك",
            "زارك"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%86%D9%88%D8%A7%D9%84_%D8%A7%D9%84%D9%83%D9%88%D9%8A%D8%AA%D9%8A%D8%A9",
              "quote": "«الشوق جابك» من أشهر أغاني نوال الكويتية."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-gf-nawal-alquloob-alsahiya",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية نوال الكويتية: «القلوب ...»",
          "brief": "«القلوب الساهية» من كلاسيكيات نوال الكويتية.",
          "subject": [
            "القلوب الساهية",
            "نوال الكويتية"
          ],
          "options": [
            "الساهية",
            "الصافية",
            "الحانية",
            "الغالية"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%86%D9%88%D8%A7%D9%84_%D8%A7%D9%84%D9%83%D9%88%D9%8A%D8%AA%D9%8A%D8%A9",
              "quote": "«القلوب الساهية» لنوال الكويتية."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "tc-gf-ahlam-tedri-leish",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية أحلام: «تدري ليش أزعل ...»",
          "brief": "«تدري ليش أزعل عليك» من أشهر أغاني أحلام (1996).",
          "subject": [
            "تدري ليش أزعل عليك",
            "أحلام"
          ],
          "options": [
            "عليك",
            "معاك",
            "منك",
            "وياك"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A3%D8%AD%D9%84%D8%A7%D9%85_%D8%A7%D9%84%D8%B4%D8%A7%D9%85%D8%B3%D9%8A",
              "quote": "«تدري ليش أزعل عليك» من ألبوم أحلام (1996)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-gf-majid-beina-edaya",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية ماجد المهندس: «بين ...»",
          "brief": "«بين إيديا» من أشهر أغاني ماجد المهندس.",
          "subject": [
            "بين إيديا",
            "ماجد المهندس"
          ],
          "options": [
            "إيديا",
            "عينيا",
            "ضلوعي",
            "أحضاني"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%85%D8%A7%D8%AC%D8%AF_%D8%A7%D9%84%D9%85%D9%87%D9%86%D8%AF%D8%B3",
              "quote": "«بين إيديا» لماجد المهندس."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-gf-majid-ahibbak-mawt",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية ماجد المهندس: «أحبك ...»",
          "brief": "«أحبك موت» من أنجح أغاني ماجد المهندس (2011).",
          "subject": [
            "أحبك موت",
            "ماجد المهندس"
          ],
          "options": [
            "موت",
            "حيل",
            "دوم",
            "جد"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%85%D8%A7%D8%AC%D8%AF_%D8%A7%D9%84%D9%85%D9%87%D9%86%D8%AF%D8%B3",
              "quote": "«أحبك موت» لماجد المهندس (2011)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-gf-bader-bravo-aleik",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية بدر الشعيبي: «برافو ...»",
          "brief": "«برافو عليك» أغنية بدر الشعيبي الشهيرة (2020).",
          "subject": [
            "برافو عليك",
            "بدر الشعيبي"
          ],
          "options": [
            "عليك",
            "والله",
            "يا بطل",
            "لك"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A8%D8%AF%D8%B1_%D8%A7%D9%84%D8%B4%D8%B9%D9%8A%D8%A8%D9%8A",
              "quote": "«برافو عليك» لبدر الشعيبي (2020)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-gf-mehad-tal-leili",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية ميحد حمد: «طال ...»",
          "brief": "«طال ليلي» من كلاسيكيات ميحد حمد الإماراتية.",
          "subject": [
            "طال ليلي",
            "ميحد حمد"
          ],
          "options": [
            "ليلي",
            "صبري",
            "بعدك",
            "غيابك"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%85%D9%8A%D8%AD%D8%AF_%D8%AD%D9%85%D8%AF",
              "quote": "«طال ليلي» لميحد حمد."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "tc-gf-eida-mahma-jara",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية عيضة المنهالي: «مهما ...»",
          "brief": "«مهما جرى» من أبرز أغاني عيضة المنهالي.",
          "subject": [
            "مهما جرى",
            "عيضة المنهالي"
          ],
          "options": [
            "جرى",
            "صار",
            "حصل",
            "مضى"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B9%D9%8A%D8%B6%D8%A9_%D8%A7%D9%84%D9%85%D9%86%D9%87%D8%A7%D9%84%D9%8A",
              "quote": "«مهما جرى» لعيضة المنهالي."
            }
          ],
          "difficulty": "medium"
        }
      ]
    },
    {
      "familyKey": "release-year",
      "name": "سنة نزول الأغنية",
      "description": "سنة نزول أغنية أو ألبوم مشهور من الأغاني الخليجية، على مسطرة سنوات. السنة لازم تكون ثابتة ومتفق عليها (أول إصدار، مو إعادة توزيع). بس الأغاني اللي لها ذكرى عند الناس: ضربة موسم أو أغنية مناسبة أو أغنية مسلسل.",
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
          "status": "paused",
          "pausedReason": "قرار المالك 2026-12-31: سؤال السنة بدون صوت انرفض. الباقي «متى نزلت؟» والأغنية شغالة.",
          "name": "سنة الأغنية",
          "brief": "سنة نزول أغنية مشهورة",
          "closestSliderMode": "numeric-references"
        },
        {
          "key": "song-year-by-ear",
          "name": "سنة الأغنية بصوتها",
          "brief": "تشتغل الأغنية نفسها، والفريق يخمّن سنة نزولها. السنة الأصلية مؤكدة من مصدر غير المتجر، والمحرك يكتب السؤال والجواب",
          "evidenceType": "audio",
          "closestSliderMode": "numeric-range",
          "prompt": "بأي سنة نزلت؟"
        },
        {
          "key": "album-year",
          "status": "paused",
          "pausedReason": "قرار المالك 2026-12-31: سؤال السنة بدون صوت انرفض. الباقي «متى نزلت؟» والأغنية شغالة.",
          "name": "سنة الألبوم",
          "brief": "سنة نزول ألبوم مشهور",
          "closestSliderMode": "numeric-references"
        },
        {
          "key": "debut-year",
          "status": "paused",
          "pausedReason": "قرار المالك 2026-12-31: سؤال السنة بدون صوت انرفض. الباقي «متى نزلت؟» والأغنية شغالة.",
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
      "description": "موضع أغنية مشهورة من الأغاني الخليجية على خط زمني بين أغنيتين أيقونيتين من نفس السكوب، بدون أي أرقام أو سنوات في السؤال: «وين تقع أغنية [X] بين [أغنية قديمة أيقونية] و[أغنية حديثة أيقونية]؟». المرساتان يعرفهما الكل ومتباعدتان بسنين كثيرة، وأغنية المطلوبة سنة نزولها ثابتة ومتفق عليها (أول إصدار، مو إعادة توزيع) وتقع بينهما بوضوح وبعيد عن منتصف الخط. ممنوع ذكر أي سنة أو رقم، وممنوع صياغة «قبل/بعد مباشرة»، وممنوع مرساتين بينهما أقل من 8 أغاني معروفة (D-134). السؤال: «وين تقع «X» بين «A» و«B»؟». بس الأغاني اللي لها ذكرى عند الناس.",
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
        },
        {
          "key": "artist-career",
          "name": "في مسيرة الفنان",
          "brief": "موضع أغنية في مسيرة فنان معروف، بين أول أغنية اشتهر فيها وآخر أغنية مشهورة له",
          "closestSliderMode": "between-anchors",
          "status": "paused",
          "pausedReason": "موقوف 2026-12-14: بنك «وين تقع على الخط؟» ما فيه مداخل لهالقالب، فكل دفعة تسحبه تنرفض بـ FAMILY_BANK_EXHAUSTED. يرجع لما ينكتب له بنك."
        }
      ],
      "capacity": 100,
      "bank": [
        {
          "key": "et-gf-ma-arwaak-1998",
          "prompt": "وين تقع «ما أروعك» بين «لمني بشوق» و«بالبنط العريض»؟",
          "brief": "صدرت أغنية «ما أروعك» لنبيل شعيل عام 1998 بين «لمني بشوق» (1996) و«بالبنط العريض» (2020).",
          "subject": [
            "ما أروعك",
            "نبيل شعيل"
          ],
          "correctValue": 1998,
          "slider": {
            "mode": "between-anchors",
            "min": 1996,
            "max": 2020,
            "step": 1,
            "leftAnchor": "لمني بشوق — عبدالله الرويشد",
            "rightAnchor": "بالبنط العريض — حسين الجسمي"
          },
          "readings": [
            {
              "source": "apple.com",
              "quote": "صدرت أغنية «لمني بشوق» لعبدالله الرويشد عام 1996."
            },
            {
              "source": "ar.wikipedia.org",
              "quote": "صدرت أغنية «بالبنط العريض» لحسين الجسمي عام 2020."
            },
            {
              "source": "arabiapop.com",
              "quote": "صدرت أغنية «ما أروعك» لنبيل شعيل عام 1998."
            }
          ],
          "difficulty": "medium",
          "variant": "between-songs"
        },
        {
          "key": "et-gf-dunya-alwalah-1999",
          "prompt": "وين تقع «دنيا الوله» بين «لمني بشوق» و«بالبنط العريض»؟",
          "brief": "صدرت أغنية «دنيا الوله» لعبدالله الرويشد عام 1999 بين «لمني بشوق» (1996) و«بالبنط العريض» (2020).",
          "subject": [
            "دنيا الوله",
            "عبدالله الرويشد"
          ],
          "correctValue": 1999,
          "slider": {
            "mode": "between-anchors",
            "min": 1996,
            "max": 2020,
            "step": 1,
            "leftAnchor": "لمني بشوق — عبدالله الرويشد",
            "rightAnchor": "بالبنط العريض — حسين الجسمي"
          },
          "readings": [
            {
              "source": "apple.com",
              "quote": "صدرت أغنية «لمني بشوق» لعبدالله الرويشد عام 1996."
            },
            {
              "source": "ar.wikipedia.org",
              "quote": "صدرت أغنية «بالبنط العريض» لحسين الجسمي عام 2020."
            },
            {
              "source": "ar.wikipedia.org",
              "quote": "صدرت أغنية «دنيا الوله» لعبدالله الرويشد عام 1999."
            }
          ],
          "difficulty": "medium",
          "variant": "between-songs"
        },
        {
          "key": "et-gf-wallah-ma-yeswa-2004",
          "prompt": "وين تقع «والله ما يسوى» بين «لمني بشوق» و«بالبنط العريض»؟",
          "brief": "صدرت أغنية «والله ما يسوى» لحسين الجسمي عام 2004 بين «لمني بشوق» (1996) و«بالبنط العريض» (2020).",
          "subject": [
            "والله ما يسوى",
            "حسين الجسمي"
          ],
          "correctValue": 2004,
          "slider": {
            "mode": "between-anchors",
            "min": 1996,
            "max": 2020,
            "step": 1,
            "leftAnchor": "لمني بشوق — عبدالله الرويشد",
            "rightAnchor": "بالبنط العريض — حسين الجسمي"
          },
          "readings": [
            {
              "source": "apple.com",
              "quote": "صدرت أغنية «لمني بشوق» لعبدالله الرويشد عام 1996."
            },
            {
              "source": "ar.wikipedia.org",
              "quote": "صدرت أغنية «بالبنط العريض» لحسين الجسمي عام 2020."
            },
            {
              "source": "apple.com",
              "quote": "صدرت أغنية «والله ما يسوى» لحسين الجسمي عام 2004."
            }
          ],
          "difficulty": "easy",
          "variant": "between-songs"
        },
        {
          "key": "et-gf-ahibbak-mawt-2011",
          "prompt": "وين تقع «أحبك موت» بين «لمني بشوق» و«بالبنط العريض»؟",
          "brief": "صدرت أغنية «أحبك موت» لماجد المهندس عام 2011 بين «لمني بشوق» (1996) و«بالبنط العريض» (2020).",
          "subject": [
            "أحبك موت",
            "ماجد المهندس"
          ],
          "correctValue": 2011,
          "slider": {
            "mode": "between-anchors",
            "min": 1996,
            "max": 2020,
            "step": 1,
            "leftAnchor": "لمني بشوق — عبدالله الرويشد",
            "rightAnchor": "بالبنط العريض — حسين الجسمي"
          },
          "readings": [
            {
              "source": "apple.com",
              "quote": "صدرت أغنية «لمني بشوق» لعبدالله الرويشد عام 1996."
            },
            {
              "source": "ar.wikipedia.org",
              "quote": "صدرت أغنية «بالبنط العريض» لحسين الجسمي عام 2020."
            },
            {
              "source": "apple.com",
              "quote": "صدرت أغنية «أحبك موت» لماجد المهندس في يونيو 2011."
            }
          ],
          "difficulty": "easy",
          "variant": "between-songs"
        },
        {
          "key": "et-gf-bushret-kheir-2014",
          "prompt": "وين تقع «بشرة خير» بين «لمني بشوق» و«بالبنط العريض»؟",
          "brief": "صدرت أغنية «بشرة خير» لحسين الجسمي عام 2014 بين «لمني بشوق» (1996) و«بالبنط العريض» (2020).",
          "subject": [
            "بشرة خير",
            "حسين الجسمي"
          ],
          "correctValue": 2014,
          "slider": {
            "mode": "between-anchors",
            "min": 1996,
            "max": 2020,
            "step": 1,
            "leftAnchor": "لمني بشوق — عبدالله الرويشد",
            "rightAnchor": "بالبنط العريض — حسين الجسمي"
          },
          "readings": [
            {
              "source": "apple.com",
              "quote": "صدرت أغنية «لمني بشوق» لعبدالله الرويشد عام 1996."
            },
            {
              "source": "ar.wikipedia.org",
              "quote": "صدرت أغنية «بالبنط العريض» لحسين الجسمي عام 2020."
            },
            {
              "source": "ar.wikipedia.org",
              "quote": "صدرت أغنية «بشرة خير» لحسين الجسمي عام 2014."
            }
          ],
          "difficulty": "easy",
          "variant": "between-songs"
        }
      ]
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
      "description": "مقطع شهير من أغنية خليجية معروفة (مطلع «بشرة خير» أو مقطع طرب كويتي مشهور)، مدته 3–8 ثوانٍ، ويقلّد اللاعبون نفس البارت بالتسجيل ويحكم الذكاء الاصطناعي الأقرب للحن والنبرة والكلمات (0–100%). البارت لازم يكون أيقوني ومعروف عند الكل (غالبًا الكورس، لأن معاينة الأغنية 30 ثانية من وسطها)، ومو مقطع طويل من الكلمات. المحرك يجيب المقطع بنفسه: يدوّر الأغنية في iTunes، ويسمع المعاينة ويحدد مكان البارت، ويقصّه. بس المقاطع اللي يعرفها الكل، وصوت المغني لحاله وواضح.",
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
      "description": "صورة حقيقية لـفنان خليجي (كويتي، إماراتي، بحريني، قطري، عُماني) مشهور، واللاعب يقول اسمه. الصورة بدون أي كتابة تذكر اسمه (لا غلاف ألبوم ولا لافتة حفلة فيها الاسم). الفنانون في السكوب: نوال الكويتية، عبدالله الرويشد، نبيل شعيل، حسين الجسمي، ميحد حمد، ماجد المهندس، فرقة ميامي. بس الفنانين اللي وجههم معروف لأي سعودي، وصورة قريبة وواضحة للوجه.",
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
      "description": "أغنية خليجية من فنانين اختارهم المالك، يعرفها المتابع من أول ثواني منها. المحرك يجيب قائمة أغاني حقيقية لهؤلاء الفنانين من المتجر (iTunes)، والنموذج يختار منها بس، والمقطع يُقص من نفس التسجيل (أقصاه 15 ثانية)، والمزاد يحدد كم ثانية تنسمع. قبل المزاد يظهر تلميح واحد بس (الفنان أو سنة الإصدار أو الألبوم أو الحقبة للكلاسيك) وما يكشف اسم الأغنية. الأغاني أربع شرائح: ترند (من 2024)، نجوم الصف الأول (من 2015)، شهرة وسط (من 2015)، وكلاسيك أيقوني (بلا حد سنة، ونصيبه 1% بس لأن الكلاسيكيات مكانها سكوب «زمن الطيبين»، قرار المالك 2026-12-10). التسجيل الأصلي فقط؛ لا ريمكس ولا كوفر ولا لايف. بس الأغاني المشهورة اللي مقدمتها واضحة ومختلفة من أول ثانيتين. ممنوع مقدمة هادية أو كلام أو صوت جمهور.",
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
      "pausedReason": "Owner review 2026-12-26: ثواني الأغنية رقم ما يعرفه أحد. وقبلها: أوقفها المالك 2026-12-14: مدد الأغاني العادية متقاربة (3–5 دقايق) فالتخمين ممل. تبقى في زمن الطيبين بس، حيث تمتد التسجيلات من 3 إلى 45 دقيقة وأكثر.",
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
        },
        {
          "key": "gf-bilbunt-kahraba",
          "variant": "missing-word",
          "cardText": "ضحكتك فيها ____",
          "brief": "«بالبنط العريض» (حسين الجسمي). نص البطاقة (cardText) حرفيًا: «ضحكتك فيها ____». والجواب «كهربا». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "بالبنط العريض",
            "حسين الجسمي"
          ],
          "readings": [
            {
              "source": "anghami.com",
              "quote": "ضحكتك فيها كهربا.. ببقى زي واحد جديد"
            },
            {
              "source": "smule.com",
              "quote": "ضحكتك فيها كهربا — حسين الجسمي"
            }
          ],
          "accepted": [
            "كهربا",
            "كهرباء"
          ],
          "difficulty": "easy"
        },
        {
          "key": "gf-bravo-alahtimam",
          "variant": "missing-word",
          "cardText": "أهم نقاط ضعفي ____",
          "brief": "«برافو عليك» (بدر الشعيبي). نص البطاقة (cardText) حرفيًا: «أهم نقاط ضعفي ____». والجواب «الاهتمام». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "برافو عليك",
            "بدر الشعيبي"
          ],
          "readings": [
            {
              "source": "aghanylyrics.com",
              "quote": "عرف بأني أهم نقاط ضعفي الاهتمام"
            },
            {
              "source": "elteeta.com",
              "quote": "عرف بأني أهم نقاط ضعفي الاهتمام — برافو عليك"
            }
          ],
          "accepted": [
            "الاهتمام"
          ],
          "difficulty": "easy"
        },
        {
          "key": "gf-atshan-barq",
          "variant": "missing-word",
          "cardText": "عطشان يا برق ____",
          "brief": "«عطشان» (ماجد المهندس). نص البطاقة (cardText) حرفيًا: «عطشان يا برق ____». والجواب «السما». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "عطشان",
            "ماجد المهندس"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "عطشان يا برق السما.. بموت من طول الغياب"
            },
            {
              "source": "smule.com",
              "quote": "عطشان يا برق السما — ماجد المهندس"
            }
          ],
          "accepted": [
            "السما",
            "السماء"
          ],
          "difficulty": "easy"
        },
        {
          "key": "gf-beina-edaya-jaleed",
          "variant": "missing-word",
          "cardText": "ذوب بأحضاني مثل قطعة ____",
          "brief": "«بين إيديا» (ماجد المهندس). نص البطاقة (cardText) حرفيًا: «ذوب بأحضاني مثل قطعة ____». والجواب «جليد». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "بين إيديا",
            "ماجد المهندس"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "بين إيديا وأحس إنك بعيد.. ذوب بأحضاني مثل قطعة جليد"
            },
            {
              "source": "anghami.com",
              "quote": "ذوب بأحضاني مثل قطعة جليد — ماجد المهندس"
            }
          ],
          "accepted": [
            "جليد"
          ],
          "difficulty": "easy"
        },
        {
          "key": "gf-ahibbak-mawt-tafseer",
          "variant": "missing-word",
          "cardText": "أحبك موت كلمة مالها ____",
          "brief": "«أحبك موت» (ماجد المهندس). نص البطاقة (cardText) حرفيًا: «أحبك موت كلمة مالها ____». والجواب «تفسير». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "أحبك موت",
            "ماجد المهندس"
          ],
          "readings": [
            {
              "source": "anghami.com",
              "quote": "أحبك موت كلمة مالها تفسير"
            },
            {
              "source": "youtube.com",
              "quote": "أحبك موت كلمة مالها تفسير — ماجد المهندس"
            }
          ],
          "accepted": [
            "تفسير"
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
        },
        {
          "key": "gf-dalaa-taazim",
          "variant": "name-the-song",
          "cardText": "ضربلك مية تعظيم",
          "brief": "«دلع واتدلع» (حسين الجسمي). نص البطاقة (cardText) حرفيًا: «ضربلك مية تعظيم». والجواب «دلع واتدلع». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "دلع واتدلع",
            "حسين الجسمي"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "من غير ولا سين ولا جيم.. وضربلك 100 تعظيم"
            },
            {
              "source": "altreeq.com",
              "quote": "وضربلك 100 تعظيم — حسين الجسمي (دلع واتدلع)"
            }
          ],
          "accepted": [
            "دلع واتدلع",
            "دلع وتدلع"
          ],
          "difficulty": "medium"
        },
        {
          "key": "gf-sitta-hetta",
          "variant": "name-the-song",
          "cardText": "قلبي بيتكسر مية حتة",
          "brief": "«ستة الصبح» (حسين الجسمي). نص البطاقة (cardText) حرفيًا: «قلبي بيتكسر مية حتة». والجواب «ستة الصبح». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "ستة الصبح",
            "حسين الجسمي"
          ],
          "readings": [
            {
              "source": "anghami.com",
              "quote": "بتعدي في حتة أنا قلبي بيتكسر مية حتة"
            },
            {
              "source": "youtube.com",
              "quote": "قلبي بيتكسر مية حتة — حسين الجسمي (ستة الصبح)"
            }
          ],
          "accepted": [
            "ستة الصبح",
            "6 الصبح"
          ],
          "difficulty": "easy"
        },
        {
          "key": "gf-bushret-saidi",
          "variant": "name-the-song",
          "cardText": "قوم نادي ع الصعيدي",
          "brief": "«بشرة خير» (حسين الجسمي). نص البطاقة (cardText) حرفيًا: «قوم نادي ع الصعيدي». والجواب «بشرة خير». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "بشرة خير",
            "حسين الجسمي"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "quote": "قوم نادي ع الصعيدي.. وابن أخوك البورسعيدي"
            },
            {
              "source": "youtube.com",
              "quote": "قوم نادي ع الصعيدي — حسين الجسمي (بشرة خير)"
            }
          ],
          "accepted": [
            "بشرة خير"
          ],
          "difficulty": "easy"
        },
        {
          "key": "gf-balqees-majnoon-qamar",
          "variant": "name-the-song",
          "cardText": "شايف هالبشر تسواهم عندي",
          "brief": "«مجنون» (بلقيس). نص البطاقة (cardText) حرفيًا: «شايف هالبشر تسواهم عندي». والجواب «مجنون». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "مجنون",
            "بلقيس"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "حبيبي شايف هالبشر.. تسواهم عندي انا"
            },
            {
              "source": "anghami.com",
              "quote": "شايف هالبشر تسواهم عندي — بلقيس (مجنون)"
            }
          ],
          "accepted": [
            "مجنون"
          ],
          "difficulty": "medium"
        },
        {
          "key": "gf-ahlam-tedri-thawani",
          "variant": "name-the-song",
          "cardText": "تكسر الخاطر بدوني",
          "brief": "«تدري ليش أزعل عليك» (أحلام). نص البطاقة (cardText) حرفيًا: «تكسر الخاطر بدوني». والجواب «تدري ليش أزعل عليك». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "تدري ليش أزعل عليك",
            "أحلام"
          ],
          "readings": [
            {
              "source": "anghami.com",
              "quote": "تكسر الخاطر بدوني.. وينكسر قلبي وأجيك"
            },
            {
              "source": "fnanen.com",
              "quote": "تكسر الخاطر بدوني — أحلام (تدري ليش أزعل عليك)"
            }
          ],
          "accepted": [
            "تدري ليش أزعل عليك",
            "تدري ليش"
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
          "capacity": 5,
          "prompt": "وش الأغنية؟"
        }
      ],
      "capacity": 5
    },
    {
      "familyKey": "who-made-it",
      "name": "لحن مين؟",
      "description": "مين لحّن الأغنية أو كتبها. الاسم مؤكد من مصدر، وما يُسأل عن مغنيها. الأغنية تشتغل مع السؤال. السؤال وجوابه من bank بالحرف (content-sources/music/gulf-music/who-made-it.json).",
      "playerSolve": "كل ملحن له طعم، وكل شاعر له كلام.",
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
          "key": "composer",
          "name": "لحن مين؟",
          "brief": "Who composed a song everybody knows.",
          "evidenceType": "audio",
          "capacity": 1
        },
        {
          "key": "lyricist",
          "name": "كلمات مين؟",
          "brief": "Who wrote the words of a song everybody knows.",
          "evidenceType": "audio",
          "capacity": 2
        }
      ],
      "capacity": 3,
      "bank": [
        {
          "key": "gulf-music-lyricist-ghareeb",
          "variant": "lyricist",
          "difficulty": "hard",
          "brief": "بدر بورسلي هو اللي كتب «غريب» لعبدالكريم عبدالقادر.",
          "subject": [
            "بدر بورسلي",
            "غريب"
          ],
          "prompt": "مين كتب «غريب» لعبدالكريم عبدالقادر؟",
          "options": [
            "بدر بورسلي",
            "عبداللطيف البناي",
            "فائق عبدالجليل",
            "منصور الشادي"
          ],
          "reasons": [
            "كتب لعبدالكريم عبدالقادر أغاني ثانية",
            "شاعر كويتي من نفس الجيل",
            "كتب له «أبي شورك»"
          ],
          "readings": [
            {
              "source": "ويكيبيديا",
              "url": "https://ar.wikipedia.org/wiki/بدر_بورسلي",
              "quote": "دفع بقصيدته ـ غريب ـ إلى الملحن الدكتور عبد الرب إدريس"
            },
            {
              "source": "ويكيبيديا",
              "url": "https://ar.wikipedia.org/wiki/عبد_الرب_إدريس",
              "quote": "غريب لبدر بورسلي"
            }
          ],
          "song": {
            "trackId": 1136390704,
            "title": "غريب",
            "singer": "عبدالكريم عبدالقادر"
          }
        },
        {
          "key": "gulf-music-composer-ghareeb",
          "variant": "composer",
          "difficulty": "hard",
          "brief": "عبدالرب إدريس هو اللي لحّن «غريب» لعبدالكريم عبدالقادر.",
          "subject": [
            "عبدالرب إدريس",
            "عبد الرب إدريس",
            "غريب"
          ],
          "prompt": "مين لحّن «غريب» لعبدالكريم عبدالقادر؟",
          "options": [
            "عبدالرب إدريس",
            "سليمان الملا",
            "يوسف المهنا",
            "أحمد الهرمي"
          ],
          "reasons": [
            "لحّن لعبدالكريم عبدالقادر أغاني ثانية",
            "لحّن له «وداعية»",
            "لحّن له «أبي شورك»"
          ],
          "readings": [
            {
              "source": "ويكيبيديا",
              "url": "https://ar.wikipedia.org/wiki/بدر_بورسلي",
              "quote": "دفع بقصيدته ـ غريب ـ إلى الملحن الدكتور عبد الرب إدريس"
            },
            {
              "source": "ويكيبيديا",
              "url": "https://ar.wikipedia.org/wiki/عبد_الرب_إدريس",
              "quote": "غريب لبدر بورسلي"
            }
          ],
          "song": {
            "trackId": 1136390704,
            "title": "غريب",
            "singer": "عبدالكريم عبدالقادر"
          }
        },
        {
          "key": "gulf-music-lyricist-abi-shorak",
          "variant": "lyricist",
          "difficulty": "hard",
          "brief": "منصور الشادي هو اللي كتب «أبي شورك» لعبدالكريم عبدالقادر.",
          "subject": [
            "منصور الشادي",
            "أبي شورك"
          ],
          "prompt": "مين كتب «أبي شورك» لعبدالكريم عبدالقادر؟",
          "options": [
            "منصور الشادي",
            "بدر بورسلي",
            "عبداللطيف البناي",
            "فائق عبدالجليل"
          ],
          "reasons": [
            "كتب له «غريب»",
            "كتب لعبدالكريم عبدالقادر أغاني ثانية",
            "شاعر كويتي مشهور"
          ],
          "readings": [
            {
              "source": "sayidaty.net",
              "url": "https://www.sayidaty.net/node/808971",
              "quote": "بعنوان «أبي شورك» من كلمات منصور الشادي وألحان أحمد الهرمي"
            }
          ],
          "song": {
            "trackId": 1691570170,
            "title": "أبي شورك",
            "singer": "عبدالكريم عبدالقادر"
          }
        }
      ]
    },
    {
      "familyKey": "duet-song",
      "name": "وش الأغنية اللي جمعتهم؟",
      "description": "صورة حقيقية وحدة فيها المغنيين الاثنين مع بعض، واللاعب يقول الأغنية اللي جمعتهم. المسموح بس الثنائيات اللي في القائمة (content-sources/music/gulf-music/duets.json): نوال الكويتية وفضل شاكر، عبدالكريم عبدالقادر وراشد الماجد، حسين الجسمي ومروان خوري. لازم يبان وجه الاثنين بوضوح، وما في الصورة أي كتابة فيها اسم الأغنية أو أسماؤهم. imageSubject هو search من answers، وimageKind «person». لو ما فيه صورة تجمعهم، اترك الثنائي.",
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
          "capacity": 3,
          "prompt": "وش أغنيتهم؟"
        }
      ],
      "capacity": 3,
      "photographOnly": true,
      "answers": [
        {
          "answer": "أحاول",
          "accepted": [
            "احاول",
            "Ahawel",
            "Ahawil",
            "A7awel"
          ],
          "search": "Nawal El Kuwaitia نوال الكويتية and Fadel Chaker فضل شاكر together"
        },
        {
          "answer": "أبي شورك",
          "accepted": [
            "ابي شورك",
            "ابي شورج",
            "Abi Shorak",
            "Aby Shourak"
          ],
          "search": "Abdulkareem Abdulqader عبدالكريم عبدالقادر and Rashed Al Majid راشد الماجد together"
        },
        {
          "answer": "دقوا عالخشب",
          "accepted": [
            "دقوا على الخشب",
            "دقو عالخشب",
            "دقو على الخشب",
            "دق عالخشب",
            "Deko Ala Khashab",
            "Dekko Al Khashab"
          ],
          "search": "Hussain Al Jassmi حسين الجسمي and Marwan Khoury مروان خوري together"
        }
      ]
    },
    {
      "familyKey": "song-clip",
      "name": "وش الأغنية من 3 ثواني؟",
      "description": "مقطع 3 ثواني بالكثير يشتغل من نفسه على شاشة المجلس، والساعة تنتظره (قرار المالك 2026-12-27، عالم الموسيقى بس). المقطع مقصوص من مقطع «من أول نغمة» معتمد ومنشور في نفس السكوب، والمحرك يسمعه مرتين: يختار أوضح 3 ثواني، ثم يسمع القصة نفسها. الجواب اسم الأغنية، والمقطع ما يكون فيه اسمها مغنّى ولا منطوق. بس الأغاني اللي تنعرف من 3 ثواني. اللي فيه شك ينرفض. المحرك يكتب السؤال والجواب بدون نموذج، والمراجعة بالأذن دايم، وصانع الأسئلة التلقائي ما يسحب من هالعائلة. حصة الصوت سؤال من كل ثلاثة، وما يكون الأول.",
      "playerSolve": "اسمع أول ما يشتغل المقطع، وقل اسم الأغنية قبل ما يخلص.",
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
          "key": "name-the-song",
          "name": "وش اسم الأغنية",
          "brief": "3 ثواني من أغنية مشهورة، والجواب اسمها",
          "prompt": "وش اسم الأغنية؟"
        }
      ],
      "capacity": 43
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
