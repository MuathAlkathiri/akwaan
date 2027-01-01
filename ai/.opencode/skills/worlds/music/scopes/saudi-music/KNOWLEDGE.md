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
      "description": "لقب مشهور لـفنان سعودي من السكوب، واللاعب يختار صاحبه من 4 فنانين («فنان العرب» → محمد عبده، «صوت الأرض» → طلال مداح، «مخاوي الليل» → خالد عبدالرحمن). اللقب لازم يكون لفنان واحد بس؛ لقب يتشاركه أكثر من فنان ما ينسأل إلا إذا الخيارات فيها واحد بس من أصحابه. بس الألقاب اللي تخلي الواحد يفكر شوي. ممنوع اللقب اللي يعرفه كل الناس مثل «كوكب الشرق»، وممنوع نسأل نفس اللقب بالعكس.",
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
      "capacity": 45,
      "bank": [
        {
          "key": "al-amaken",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «الأماكن»؟",
          "brief": "غنّى محمد عبده أغنية «الأماكن» عام 2005 من كلمات منصور الشادي وألحان ناصر الصالح.",
          "subject": [
            "الأماكن",
            "محمد عبده"
          ],
          "options": [
            "محمد عبده",
            "عبدالمجيد عبدالله",
            "راشد الماجد",
            "عبادي الجوهر"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A7%D9%84%D8%A3%D9%85%D8%A7%D9%83%D9%86_(%D8%A3%D8%BA%D9%86%D9%8A%D8%A9)",
              "quote": "أغنية الأماكن من غناء الفنان السعودي محمد عبده، إنتاج عام 2005، كلمات منصور الشادي وألحان ناصر الصالح."
            },
            {
              "source": "osa.sa",
              "url": "https://osa.sa/lyrics/%D9%83%D9%84%D9%85%D8%A7%D8%AA-%D8%A7%D9%84%D8%A7%D9%85%D8%A7%D9%83%D9%86-%D9%85%D8%AD%D9%85%D8%AF-%D8%B9%D8%A8%D8%AF%D9%87/",
              "quote": "كلمات أغنية الأماكن — محمد عبده."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "mothhela",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «مذهلة»؟",
          "brief": "غنّى محمد عبده أغنية «مذهلة» من كلمات الأمير عبدالرحمن بن مساعد وألحان صادق الشاعر.",
          "subject": [
            "مذهلة",
            "محمد عبده"
          ],
          "options": [
            "محمد عبده",
            "عبادي الجوهر",
            "رابح صقر",
            "طلال سلامة"
          ],
          "readings": [
            {
              "source": "fnanen.com",
              "url": "https://fnanen.com/klmat/alaghany/m/m7md-3bdh/mzahlh.html",
              "quote": "مُذهلة .. ماهي بس قصة حسن — محمد عبده."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "bint-al-noor",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «بنت النور»؟",
          "brief": "أغنية «بنت النور» من أشهر أغاني فنان العرب محمد عبده.",
          "subject": [
            "بنت النور",
            "محمد عبده"
          ],
          "options": [
            "محمد عبده",
            "راشد الماجد",
            "خالد عبدالرحمن",
            "عبدالمجيد عبدالله"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A8%D9%86%D8%AA_%D8%A7%D9%84%D9%86%D9%88%D8%B1_(%D8%A3%D8%BA%D9%86%D9%8A%D8%A9)",
              "quote": "أغنية بنت النور لفنان العرب محمد عبده."
            },
            {
              "source": "fnanen.com",
              "url": "https://fnanen.com/klmat/alaghany/m/m7md-3bdh/bnt-alnor.html?arabic=%D8%A8%D9%86%D8%AA%20%D8%A7%D9%84%D9%86%D9%88%D8%B1",
              "quote": "أنا عيوني على سورك يا بنت النور — محمد عبده."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "ya-tayeb-al-qalb",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «يا طيب القلب»؟",
          "brief": "غنّى عبدالمجيد عبدالله أغنية «يا طيب القلب» من كلمات سالم الخالدي وألحان ممدوح سيف.",
          "subject": [
            "يا طيب القلب",
            "عبدالمجيد عبدالله"
          ],
          "options": [
            "عبدالمجيد عبدالله",
            "راشد الماجد",
            "رابح صقر",
            "محمد عبده"
          ],
          "readings": [
            {
              "source": "kalimat.anghami.com",
              "url": "https://kalimat.anghami.com/lyrics/3525097",
              "quote": "يا طيب القلب وينك .. حرام تهجر ضنينك — عبدالمجيد عبدالله."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "ya-baadhom-kollohom",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «يا بعدهم كلهم»؟",
          "brief": "غنّى عبدالمجيد عبدالله أغنية «يا بعدهم كلهم» من كلمات سامي الجمعان وألحان صالح الشهري.",
          "subject": [
            "يا بعدهم كلهم",
            "عبدالمجيد عبدالله"
          ],
          "options": [
            "عبدالمجيد عبدالله",
            "راشد الفارس",
            "أصيل أبو بكر",
            "طلال سلامة"
          ],
          "readings": [
            {
              "source": "smule.com",
              "url": "https://www.smule.com/song/%D9%8A%D8%A7-%D8%A8%D8%B9%D8%AF%D9%87%D9%85-%D9%83%D9%84%D9%87%D9%85-%D8%B9%D8%A8%D8%AF%D8%A7%D9%84%D9%85%D8%AC%D9%8A%D8%AF-%D8%B9%D8%A8%D8%AF%D8%A7%D9%84%D9%84%D9%87-%D9%8A%D8%A7%D8%A8%D8%B9%D8%AF%D9%87%D9%85-karaoke-lyrics/231094601_2047776/arrangement",
              "quote": "يا بعدهم كلهم .. يا سراجي بينهم — عبدالمجيد عبدالله."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "raheeb",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «رهيب»؟",
          "brief": "غنّى عبدالمجيد عبدالله أغنية «رهيب» من كلمات سالم الخالدي وألحان صالح الشهري.",
          "subject": [
            "رهيب",
            "عبدالمجيد عبدالله"
          ],
          "options": [
            "عبدالمجيد عبدالله",
            "رابح صقر",
            "راشد الماجد",
            "جواد العلي"
          ],
          "readings": [
            {
              "source": "fnanen.com",
              "url": "https://fnanen.com/klmat/alaghany/3/3bdalmjyd-3bdallh/rhyb.html?arabic=%D8%B1%D9%87%D9%8A%D8%A8",
              "quote": "الله ما أكبر غلاك .. ينبض بحبك فؤادي — عبدالمجيد عبدالله."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "al-musafer",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «المسافر»؟",
          "brief": "أغنية «المسافر» (لا تلوّح للمسافر) من أبرز كلاسيكيات راشد الماجد.",
          "subject": [
            "المسافر",
            "راشد الماجد"
          ],
          "options": [
            "راشد الماجد",
            "محمد عبده",
            "عبدالمجيد عبدالله",
            "خالد عبدالرحمن"
          ],
          "readings": [
            {
              "source": "osa.sa",
              "url": "https://osa.sa/lyrics/%D9%83%D9%84%D9%85%D8%A7%D8%AA-%D8%A7%D9%84%D9%85%D8%B3%D8%A7%D9%81%D8%B1-%D8%B1%D8%A7%D8%B4%D8%AF-%D8%A7%D9%84%D9%85%D8%A7%D8%AC%D8%AF/",
              "quote": "لا تلوح للمسافر المسافر راح — راشد الماجد."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "moshkelni",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «مشكلني»؟",
          "brief": "غنّى راشد الماجد أغنية «مشكلني» التي اشتهرت بمقطعها الإيقاعي «مشكلني حبك يا روح الروح».",
          "subject": [
            "مشكلني",
            "راشد الماجد"
          ],
          "options": [
            "راشد الماجد",
            "رابح صقر",
            "عبدالمجيد عبدالله",
            "عايض"
          ],
          "readings": [
            {
              "source": "smule.com",
              "url": "https://www.smule.com/song/%D8%B1%D8%A7%D8%B4%D8%AF-%D8%A7%D9%84%D9%85%D8%A7%D8%AC%D8%AF-mashkalni-hubbik-%D9%85%D8%B4%D9%83%D9%84%D9%86%D9%8A-%D8%AD%D8%A8%D9%83-whie_ziyad-karaoke-lyrics/10390936_10390936/arrangement",
              "quote": "مشكلني حبك يا روح الروح مشكلني — راشد الماجد."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "al-hal-al-saab",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «الحل الصعب»؟",
          "brief": "غنّى راشد الماجد أغنية «الحل الصعب» من كلمات الأمير بدر بن عبدالمحسن وألحان عبدالرب إدريس.",
          "subject": [
            "الحل الصعب",
            "راشد الماجد"
          ],
          "options": [
            "راشد الماجد",
            "عبادي الجوهر",
            "راشد الفارس",
            "أصيل أبو بكر"
          ],
          "readings": [
            {
              "source": "al-jazirah.com",
              "url": "https://www.al-jazirah.com/2005/20050723/at4.htm",
              "quote": "أغنية الحل الصعب لراشد الماجد من كلمات الأمير بدر بن عبدالمحسن وألحان د. عبدالرب إدريس."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "muntaha-al-riqqa",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «منتهى الرقة»؟",
          "brief": "غنّى رابح صقر أغنية «منتهى الرقة» من كلمات منصور الشادي وألحان سهم.",
          "subject": [
            "منتهى الرقة",
            "رابح صقر"
          ],
          "options": [
            "رابح صقر",
            "عبدالمجيد عبدالله",
            "راشد الماجد",
            "راشد الفارس"
          ],
          "readings": [
            {
              "source": "fnanen.com",
              "url": "https://fnanen.com/klmat/alaghany/r/rab7-98r/mntha-alr8h.html?arabic=%D9%85%D9%86%D8%AA%D9%87%D9%89%20%D8%A7%D9%84%D8%B1%D9%82%D9%87",
              "quote": "في منتهى الرقة وفي منتهى الذوق — رابح صقر، كلمات منصور الشادي وألحان سهم."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "maghroora",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «مغرورة»؟",
          "brief": "أغنية «مغرورة» من أشهر أغاني رابح صقر بمطلعها «وجهها مثل البدر نوره».",
          "subject": [
            "مغرورة",
            "رابح صقر"
          ],
          "options": [
            "رابح صقر",
            "راشد الماجد",
            "جواد العلي",
            "عايض"
          ],
          "readings": [
            {
              "source": "fnanen.com",
              "url": "https://fnanen.com/klmat/alaghany/r/rab7-98r/mghrort.html?arabic=%D9%85%D8%BA%D8%B1%D9%88%D8%B1%D8%A9",
              "quote": "كلمات أغنية مغرورة للفنان رابح صقر."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "saqa-allah",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «سقى الله»؟",
          "brief": "غنّى رابح صقر أغنية «سقى الله» بمطلعها «سقى الله زمان راح ولا ظنتي بيعود».",
          "subject": [
            "سقى الله",
            "رابح صقر"
          ],
          "options": [
            "رابح صقر",
            "خالد عبدالرحمن",
            "محمد عبده",
            "طلال سلامة"
          ],
          "readings": [
            {
              "source": "kalemat.app",
              "url": "https://kalemat.app/lyrics/%D8%B3%D9%82%D9%89-%D8%A7%D9%84%D9%84%D9%87-%D8%B1%D8%A7%D8%A8%D8%AD-%D8%B5%D9%82%D8%B1/",
              "quote": "سقى الله زمان راح ولا ظنتي بيعود — رابح صقر."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "azzah",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «عزاه»؟",
          "brief": "غنّى راشد الفارس أغنية «عزاه» من كلمات العالية وألحان سهم.",
          "subject": [
            "عزاه",
            "راشد الفارس"
          ],
          "options": [
            "راشد الفارس",
            "عبدالمجيد عبدالله",
            "رابح صقر",
            "عايض"
          ],
          "readings": [
            {
              "source": "fnanen.com",
              "url": "https://fnanen.com/klmat/alaghany/r/rashd-alfars/3zah.html?arabic=%D8%B9%D8%B2%D8%A7%D9%87",
              "quote": "أغنية عزاه للفنان راشد الفارس، كلمات العالية وألحان سهم."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "hazzi-helw",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «حظي حلو»؟",
          "brief": "غنّى راشد الفارس أغنية «حظي حلو» من كلمات أحمد علوي وألحان أحمد الهرمي.",
          "subject": [
            "حظي حلو",
            "راشد الفارس"
          ],
          "options": [
            "راشد الفارس",
            "راشد الماجد",
            "أصيل أبو بكر",
            "جواد العلي"
          ],
          "readings": [
            {
              "source": "fnanen.com",
              "url": "https://fnanen.com/klmat/alaghany/r/rashd-alfars/7zhy-7lo.html?arabic=%D8%AD%D8%B8%D9%8A%20%D8%AD%D9%84%D9%88",
              "quote": "أغنية حظي حلو للفنان راشد الفارس، كلمات أحمد علوي وألحان أحمد الهرمي."
            },
            {
              "source": "kalimat.anghami.com",
              "url": "https://kalimat.anghami.com/lyrics/18036237",
              "quote": "حظي حلو لأني هويتك — راشد الفارس."
            }
          ],
          "difficulty": "hard"
        },
        {
          "key": "al-ata",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «العطا»؟",
          "brief": "أغنية «العطا» (العطا ما تبادلنا العطا) من كلمات وألحان وغناء خالد عبدالرحمن.",
          "subject": [
            "العطا",
            "خالد عبدالرحمن"
          ],
          "options": [
            "خالد عبدالرحمن",
            "عبادي الجوهر",
            "رابح صقر",
            "طلال سلامة"
          ],
          "readings": [
            {
              "source": "e3arabi.com",
              "url": "https://e3arabi.com/%D9%81%D9%86%D9%88%D9%86-%D8%A7%D9%84%D8%AA%D8%B3%D9%84%D9%8A%D8%A9/%D9%83%D9%84%D9%85%D8%A7%D8%AA-%D8%A3%D8%BA%D9%86%D9%8A%D8%A9-%D8%A7%D9%84%D8%B9%D8%B7%D8%A7/",
              "quote": "العطا .. ما تبادلنا العطا — خالد عبدالرحمن."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "oyounak-akher-amali",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «عيونك آخر آمالي»؟",
          "brief": "أغنية «عيونك» (عيونك آخر آمالي) من أشهر روائع عبادي الجوهر، كلمات الأمير عبدالرحمن بن مساعد وألحان عبادي الجوهر.",
          "subject": [
            "عيونك آخر آمالي",
            "عبادي الجوهر"
          ],
          "options": [
            "عبادي الجوهر",
            "محمد عبده",
            "خالد عبدالرحمن",
            "عبدالمجيد عبدالله"
          ],
          "readings": [
            {
              "source": "kalimat.anghami.com",
              "url": "https://kalimat.anghami.com/lyrics/109735",
              "quote": "عيونك آخر آمالي وليلي أطول من اليم — عبادي الجوهر."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tadreen-wa-adri-benaftareq",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «تدرين وأدري بنفترق»؟",
          "brief": "غنّى عبادي الجوهر أغنية «تدرين وأدري بنفترق» (بنفترق) من كلمات الأمير عبدالرحمن بن مساعد.",
          "subject": [
            "تدرين وأدري بنفترق",
            "عبادي الجوهر"
          ],
          "options": [
            "عبادي الجوهر",
            "طلال سلامة",
            "محمد عبده",
            "راشد الفارس"
          ],
          "readings": [
            {
              "source": "osa.sa",
              "url": "https://osa.sa/lyrics/%D9%83%D9%84%D9%85%D8%A7%D8%AA-%D8%A8%D9%86%D9%81%D8%AA%D8%B1%D9%82-%D8%B9%D8%A8%D8%A7%D8%AF%D9%8A-%D8%A7%D9%84%D8%AC%D9%88%D9%87%D8%B1/",
              "quote": "كلمات أغنية تدرين وأدري بنفترق — عبادي الجوهر."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "lak-wahsha",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «لك وحشة»؟",
          "brief": "غنّى طلال سلامة أغنية «لك وحشة» من كلمات الناصر وألحان يعقوب الخبيزي.",
          "subject": [
            "لك وحشة",
            "طلال سلامة"
          ],
          "options": [
            "طلال سلامة",
            "أصيل أبو بكر",
            "عبادي الجوهر",
            "راشد الماجد"
          ],
          "readings": [
            {
              "source": "fnanen.com",
              "url": "https://fnanen.com/klmat/alaghany/6/6lal-slamh/lk-o7shh.html?arabic=%D9%84%D9%83%20%D9%88%D8%AD%D8%B4%D9%87",
              "quote": "أغنية لك وحشة للفنان طلال سلامة، كلمات الناصر وألحان يعقوب الخبيزي."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "saqi-al-atash",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «ساقي العطش»؟",
          "brief": "غنّى عايض أغنية «ساقي العطش» من كلمات يم وألحان حمد القطان.",
          "subject": [
            "ساقي العطش",
            "عايض"
          ],
          "options": [
            "عايض",
            "راشد الفارس",
            "جواد العلي",
            "عبدالمجيد عبدالله"
          ],
          "readings": [
            {
              "source": "fnanen.com",
              "url": "https://fnanen.com/klmat/alaghany/3/3aydh-yosf/sa8y-al36sh.html?arabic=%D8%B3%D8%A7%D9%82%D9%8A%20%D8%A7%D9%84%D8%B9%D8%B7%D8%B4",
              "quote": "أغنية ساقي العطش للفنان عايض يوسف، كلمات يم وألحان حمد القطان."
            },
            {
              "source": "kalemat.app",
              "url": "https://kalemat.app/lyrics/%D8%B3%D8%A7%D9%82%D9%8A-%D8%A7%D9%84%D8%B9%D8%B7%D8%B4-%D8%B9%D8%A7%D9%8A%D8%B6/",
              "quote": "يرضيك يا ساقي العطش — عايض."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "bil-mawt-ja",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «بالموت جا»؟",
          "brief": "أغنية «بالموت جا» (إنتا حب بالموت جا) من أبرز أغاني الفنان السعودي عايض.",
          "subject": [
            "بالموت جا",
            "عايض"
          ],
          "options": [
            "عايض",
            "رابح صقر",
            "راشد الفارس",
            "أصيل أبو بكر"
          ],
          "readings": [
            {
              "source": "lyricsongation.com",
              "url": "https://www.lyricsongation.com/%D9%83%D9%84%D9%85%D8%A7%D8%AA-%D8%A7%D8%BA%D9%86%D9%8A%D8%A9-%D8%B9%D8%A7%D9%8A%D8%B6-%D9%8A%D9%88%D8%B3%D9%81-%D8%A7%D9%84%D9%82%D8%B1%D9%86%D9%8A-%D8%A8%D8%A7%D9%84%D9%85%D9%88%D8%AA-%D8%AC%D8%A7",
              "quote": "إنتا حب بالموت جا.. يعني لا تشره علي — عايض يوسف."
            }
          ],
          "difficulty": "hard"
        },
        {
          "key": "al-khabar-nafs-al-khabar",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «الخبر نفس الخبر»؟",
          "brief": "غنّى أصيل أبو بكر أغنية «الخبر» (الخبر نفس الخبر) من كلمات علي الصومالي وألحان نواف عبدالله.",
          "subject": [
            "الخبر نفس الخبر",
            "أصيل أبو بكر"
          ],
          "options": [
            "أصيل أبو بكر",
            "طلال سلامة",
            "عبادي الجوهر",
            "خالد عبدالرحمن"
          ],
          "readings": [
            {
              "source": "kalimat.anghami.com",
              "url": "https://kalimat.anghami.com/lyrics/109986",
              "quote": "الخبر نفس الخبر.. ما طرى علمٍ جديد — أصيل أبو بكر."
            }
          ],
          "difficulty": "hard"
        },
        {
          "key": "al-maaroof",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «المعروف»؟",
          "brief": "أغنية «المعروف» (لا هذا جزا المعروف) من ألحان وغناء جواد العلي وكلمات فيصل الشعلان.",
          "subject": [
            "المعروف",
            "جواد العلي"
          ],
          "options": [
            "جواد العلي",
            "عايض",
            "راشد الفارس",
            "رابح صقر"
          ],
          "readings": [
            {
              "source": "kalimat.anghami.com",
              "url": "https://kalimat.anghami.com/lyrics/106521",
              "quote": "لا هذا جزا المعروف ولا هذا جزا طيبي — جواد العلي."
            }
          ],
          "difficulty": "hard"
        },
        {
          "key": "duet-gharqan",
          "variant": "duet-partner",
          "prompt": "مع مين غنّى راشد الماجد أغنية «غرقان» (تغرق الغرقان أكثر)؟",
          "brief": "دويتو «غرقان» جمع راشد الماجد وحسين الجسمي من كلمات الشيخ محمد بن سلطان آل نهيان وألحان وليد الشامي.",
          "subject": [
            "غرقان",
            "حسين الجسمي"
          ],
          "options": [
            "حسين الجسمي",
            "ماجد المهندس",
            "عبدالمجيد عبدالله",
            "رابح صقر"
          ],
          "readings": [
            {
              "source": "fnanen.com",
              "url": "https://fnanen.com/klmat/alaghany/r/rashd-almajd/ghr8an.html?arabic=%D8%BA%D8%B1%D9%82%D8%A7%D9%86",
              "quote": "أغنية غرقان (تغرق الغرقان أكثر) للفنان راشد الماجد والفنان حسين الجسمي."
            },
            {
              "source": "kalimat.anghami.com",
              "url": "https://kalimat.anghami.com/lyrics/757541",
              "quote": "غرقان — راشد الماجد وحسين الجسمي."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "duet-law-kan-bekhatri",
          "variant": "duet-partner",
          "prompt": "مع مين غنّى راشد الماجد أغنية «لو كان بخاطري»؟",
          "brief": "دويتو «لو كان بخاطري» جمع راشد الماجد وآمال ماهر من كلمات واحد وألحان عمرو مصطفى.",
          "subject": [
            "لو كان بخاطري",
            "آمال ماهر"
          ],
          "options": [
            "آمال ماهر",
            "أنغام",
            "شيرين عبدالوهاب",
            "أصالة"
          ],
          "readings": [
            {
              "source": "firstlyrics.blogspot.com",
              "url": "https://firstlyrics.blogspot.com/2017/01/law-kan-be5atry-song-amal-maher-rashed-almajid.html",
              "quote": "دويتو لو كان بخاطري للفنان راشد الماجد والفنانة آمال ماهر، كلمات واحد وألحان عمرو مصطفى."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "duet-al-mawed-al-dayea",
          "variant": "duet-partner",
          "prompt": "مع مين غنّى راشد الماجد أغنية «الموعد الضايع»؟",
          "brief": "دويتو «الموعد الضايع» جمع راشد الماجد ويارا من كلمات ساري وألحان أحمد الهرمي.",
          "subject": [
            "الموعد الضايع",
            "يارا"
          ],
          "options": [
            "يارا",
            "إليسا",
            "نانسي عجرم",
            "آمال ماهر"
          ],
          "readings": [
            {
              "source": "smule.com",
              "url": "https://www.smule.com/song/%D8%B1%D8%A7%D8%B4%D8%AF-%D8%A7%D9%84%D9%85%D8%A7%D8%AC%D8%AF-%D9%8A%D8%A7%D8%B1%D8%A7-%D8%A7%D9%84%D9%85%D9%88%D8%B9%D8%AF-%D8%A7%D9%84%D8%B6%D8%A7%D9%8A%D8%B9-%D8%A7%D9%84%D8%A7%D8%B5%D9%84%D9%8A%D8%A9-_sm1_-karaoke-lyrics/13421347_13421347/arrangement",
              "quote": "الموعد الضايع للفنان راشد الماجد والفنانة يارا، كلمات ساري وألحان أحمد الهرمي."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "duet-marrat-sana",
          "variant": "duet-partner",
          "prompt": "مع مين غنّى محمد عبده أغنية «مرت سنة»؟",
          "brief": "دويتو «مرت سنة» جمع فنان العرب محمد عبده وعبدالمجيد عبدالله من كلمات فزّاع وألحان فايز السعيد.",
          "subject": [
            "مرت سنة",
            "عبدالمجيد عبدالله"
          ],
          "options": [
            "عبدالمجيد عبدالله",
            "راشد الماجد",
            "رابح صقر",
            "عبادي الجوهر"
          ],
          "readings": [
            {
              "source": "fnanen.com",
              "url": "https://fnanen.com/klmat/alaghany/m/m7md-3bdh/mrt-snh--doyto-.html?arabic=%D9%85%D8%B1%D8%AA%20%D8%B3%D9%86%D9%87%20(%D8%AF%D9%88%D9%8A%D8%AA%D9%88)",
              "quote": "مرت سنة دويتو الفنان محمد عبده والفنان عبدالمجيد عبدالله، كلمات فزاع وألحان فايز السعيد."
            },
            {
              "source": "music.apple.com",
              "url": "https://music.apple.com/sa/song/marat-sana/968276753?l=ar",
              "quote": "Marat Sana — محمد عبده وعبدالمجيد عبدالله."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "duet-tafarreqna-al-seneen",
          "variant": "duet-partner",
          "prompt": "مع مين غنّى محمد عبده أغنية «تفرقنا السنين»؟",
          "brief": "دويتو «تفرقنا السنين» جمع فنان العرب محمد عبده وأصالة من كلمات فزّاع وألحان فايز السعيد.",
          "subject": [
            "تفرقنا السنين",
            "أصالة"
          ],
          "options": [
            "أصالة",
            "أحلام",
            "نوال الكويتية",
            "أنغام"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "url": "https://www.youtube.com/watch?v=LH_DsF-qZ58",
              "quote": "دويتو تفرقنا السنين — محمد عبده وأصالة، كلمات فزاع وألحان فايز السعيد."
            },
            {
              "source": "smule.com",
              "url": "https://www.smule.com/song/%D9%85%D8%AD%D9%85%D8%AF-%D8%B9%D8%A8%D8%AF%D9%87-%D8%A3%D8%B5%D8%A7%D9%84%D8%A9-%D8%AA%D9%81%D8%B1%D9%82%D9%86%D8%A7-%D8%A7%D9%84%D8%B3%D9%86%D9%8A%D9%86-%D8%AC%D9%88%D8%AF%D8%A9-%D8%B9%D8%A7%D9%84%D9%8A%D8%A9-karaoke-lyrics/19813920_19813920/arrangement",
              "quote": "تفرقنا السنين ونجتمع والجرح نفس الجرح — محمد عبده وأصالة."
            }
          ],
          "difficulty": "hard"
        },
        {
          "key": "ats-abdulmajeed-ya-tayyib-alqalb",
          "variant": "artist-to-song",
          "prompt": "أي أغنية من هذي الأغاني لـ عبدالمجيد عبدالله؟",
          "brief": "أغنية «يا طيب القلب» من أشهر أعمال عبدالمجيد عبدالله، صدرت عام 1998 في ألبوم يحمل الاسم نفسه.",
          "subject": [
            "يا طيب القلب",
            "عبدالمجيد عبدالله"
          ],
          "options": [
            "يا طيب القلب",
            "شرطان الذهب",
            "تحملتك",
            "ساقي العطش"
          ],
          "readings": [
            {
              "source": "osa.sa",
              "url": "https://osa.sa/albums/%D8%B9%D8%A8%D8%AF%D8%A7%D9%84%D9%85%D8%AC%D9%8A%D8%AF-%D8%B9%D8%A8%D8%AF%D8%A7%D9%84%D9%84%D9%87/%D8%B7%D9%8A%D8%A8-%D8%A7%D9%84%D9%82%D9%84%D8%A8/",
              "quote": "أغنية يا طيب القلب للفنان عبدالمجيد عبدالله، صدرت ضمن ألبوم يا طيب القلب عام 1998."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "ats-abdulmajeed-raheeb",
          "variant": "artist-to-song",
          "prompt": "أي أغنية من هذي الأغاني لـ عبدالمجيد عبدالله؟",
          "brief": "أغنية «رهيب» من أبرز علامات مسيرة عبدالمجيد عبدالله، صدرت ضمن ألبوم رهيب عام 1995.",
          "subject": [
            "رهيب",
            "عبدالمجيد عبدالله"
          ],
          "options": [
            "رهيب",
            "المسافر",
            "غرام أطفال",
            "مذهلة"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B9%D8%A8%D8%AF_%D8%A7%D9%84%D9%85%D8%AC%D9%8A%D8%AF_%D8%B9%D8%A8%D8%AF_%D8%A7%D9%84%D9%84%D9%87",
              "quote": "أصدر عبدالمجيد عبدالله ألبوم وأغنية رهيب عام 1995 وحققت نجاحاً جماهيرياً واسعاً."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "ats-abdulmajeed-insan-akthar",
          "variant": "artist-to-song",
          "prompt": "أي أغنية من هذي الأغاني لـ عبدالمجيد عبدالله؟",
          "brief": "أغنية «إنسان أكثر» هي الأغنية الرئيسية لألبوم عبدالمجيد عبدالله الشهير الصادر عام 2007.",
          "subject": [
            "إنسان أكثر",
            "عبدالمجيد عبدالله"
          ],
          "options": [
            "إنسان أكثر",
            "الحل الصعب",
            "ناوي",
            "الهوى الغايب"
          ],
          "readings": [
            {
              "source": "discogs.com",
              "url": "https://www.discogs.com/release/9897352-%D8%B9%D8%A8%D8%AF%D8%A7%D9%84%D9%85%D8%AC%D9%8A%D8%AF-%D8%B9%D8%A8%D8%AF%D8%A7%D9%84%D9%84%D9%87-%D8%A5%D9%86%D8%B3%D8%A7%D9%86-%D8%A3%D9%83%D8%AB%D8%B1-2007",
              "quote": "ألبوم إنسان أكثر للفنان عبدالمجيد عبدالله الصادر عام 2007."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "ats-rashed-almajed-shartan-aldhahab",
          "variant": "artist-to-song",
          "prompt": "أي أغنية من هذي الأغاني لـ راشد الماجد؟",
          "brief": "أغنية «شرطان الذهب» من أشهر أغاني راشد الماجد، صدرت عام 1994 من كلمات السامر وألحان صالح الشهري.",
          "subject": [
            "شرطان الذهب",
            "راشد الماجد"
          ],
          "options": [
            "شرطان الذهب",
            "يا طيب القلب",
            "أنت ملك",
            "لها ساري"
          ],
          "readings": [
            {
              "source": "osa.sa",
              "url": "https://osa.sa/albums/%D8%B1%D8%A7%D8%B4%D8%AF-%D8%A7%D9%84%D9%85%D8%A7%D8%AC%D8%AF/%D8%B4%D8%B1%D8%B7%D8%A7%D9%86-%D8%A7%D9%84%D8%B0%D9%87%D8%A8/",
              "quote": "ألبوم شرطان الذهب للفنان راشد الماجد عام 1994 ويضم الأغنية الرئيسية شرطان الذهب."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "ats-rashed-almajed-almusafir",
          "variant": "artist-to-song",
          "prompt": "أي أغنية من هذي الأغاني لـ راشد الماجد؟",
          "brief": "أغنية «المسافر» من أخلد أعمال راشد الماجد، صدرت عام 1996 من كلمات بدر بن عبدالمحسن وألحان عبدالرب إدريس.",
          "subject": [
            "المسافر",
            "راشد الماجد"
          ],
          "options": [
            "المسافر",
            "رهيب",
            "الأماكن",
            "عيونك آخر آمالي"
          ],
          "readings": [
            {
              "source": "billboardarabia.com",
              "url": "https://www.billboardarabia.com/artist-details/%D8%B1%D8%A7%D8%B4%D8%AF-%D8%A7%D9%84%D9%85%D8%A7%D8%AC%D8%AF",
              "quote": "المسافر واحدة من أشهر أغاني راشد الماجد، صدرت عام 1996 من كلمات الأمير بدر بن عبدالمحسن وألحان عبدالرب إدريس."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "ats-rashed-almajed-alhal-alsaab",
          "variant": "artist-to-song",
          "prompt": "أي أغنية من هذي الأغاني لـ راشد الماجد؟",
          "brief": "أغنية «الحل الصعب» عنوان ألبوم راشد الماجد الصادر عام 2005، وهي من كلمات بدر بن عبدالمحسن وألحان عبدالرب إدريس.",
          "subject": [
            "الحل الصعب",
            "راشد الماجد"
          ],
          "options": [
            "الحل الصعب",
            "إنسان أكثر",
            "تحملتك",
            "عزاه"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A7%D9%84%D8%AD%D9%84_%D8%A7%D9%84%D8%B5%D8%B9%D8%A8_(%D8%A7%D9%84%D8%A8%D9%88%D9%85)",
              "quote": "الحل الصعب ألبوم غنائي للفنان راشد الماجد صدر عام 2005 وحمل عنوان الأغنية الرئيسية الحل الصعب."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "ats-rabeh-saqer-tahammaltak",
          "variant": "artist-to-song",
          "prompt": "أي أغنية من هذي الأغاني لـ رابح صقر؟",
          "brief": "أغنية «تحملتك» أغنية منفردة شهيرة لرابح صقر صدرت عام 2006 من كلمات منصور الشادي وألحان سهم.",
          "subject": [
            "تحملتك",
            "رابح صقر"
          ],
          "options": [
            "تحملتك",
            "شرطان الذهب",
            "إنسان أكثر",
            "ناوي"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B1%D8%A7%D8%A8%D8%AD_%D8%B5%D9%82%D8%B1",
              "quote": "أغنية تحملتك من أشهر الأغاني المنفردة للفنان السعودي رابح صقر."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "ats-rabeh-saqer-gharam-atfal",
          "variant": "artist-to-song",
          "prompt": "أي أغنية من هذي الأغاني لـ رابح صقر؟",
          "brief": "أغنية «غرام أطفال» من أشهر أغاني رابح صقر، صدرت ضمن ألبوم إحساس رابح عام 2008 من ألحانه.",
          "subject": [
            "غرام أطفال",
            "رابح صقر"
          ],
          "options": [
            "غرام أطفال",
            "يا طيب القلب",
            "الحل الصعب",
            "لماح"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B1%D8%A7%D8%A8%D8%AD_%D8%B5%D9%82%D8%B1",
              "quote": "غرام أطفال من أشهر أغاني رابح صقر ضمن ألبوم إحساس رابح 2008 من كلمات أحمد الجوفي وألحان رابح صقر."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "ats-rabeh-saqer-anta-malik",
          "variant": "artist-to-song",
          "prompt": "أي أغنية من هذي الأغاني لـ رابح صقر؟",
          "brief": "أغنية «أنت ملك» أغنية وطنية شهيرة طرحها رابح صقر عام 2016 من كلمات واحد وألحان ياسر بو علي.",
          "subject": [
            "أنت ملك",
            "رابح صقر"
          ],
          "options": [
            "أنت ملك",
            "المسافر",
            "مذهلة",
            "ساقي العطش"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "url": "https://www.youtube.com/watch?v=4OFwtHwfbYw",
              "quote": "أغنية أنت ملك للفنان رابح صقر الصادرة عام 2016 من كلمات واحد وألحان ياسر بو علي."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "ats-mohammed-abdu-alamaken",
          "variant": "artist-to-song",
          "prompt": "أي أغنية من هذي الأغاني لـ محمد عبده؟",
          "brief": "أغنية «الأماكن» من أشهر أغاني محمد عبده بعد عام 2000، صدرت عام 2005 من كلمات منصور الشادي وألحان ناصر الصالح.",
          "subject": [
            "الأماكن",
            "محمد عبده"
          ],
          "options": [
            "الأماكن",
            "يا طيب القلب",
            "المسافر",
            "عيونك آخر آمالي"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A7%D9%84%D8%A3%D9%85%D8%A7%D9%83%D9%86_(%D8%A3%D8%BA%D9%86%D9%8A%D8%A9)",
              "quote": "الأماكن أغنية شهيرة لفنان العرب محمد عبده صدرت عام 2005 من كلمات منصور الشادي وألحان ناصر الصالح."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "ats-mohammed-abdu-mudhhila",
          "variant": "artist-to-song",
          "prompt": "أي أغنية من هذي الأغاني لـ محمد عبده؟",
          "brief": "أغنية «مذهلة» من أبرز روائع محمد عبده بعد عام 2000، صدرت عام 2003 من كلمات عبدالرحمن بن مساعد وألحان صادق الشاعر.",
          "subject": [
            "مذهلة",
            "محمد عبده"
          ],
          "options": [
            "مذهلة",
            "رهيب",
            "غرام أطفال",
            "عزاه"
          ],
          "readings": [
            {
              "source": "saudipedia.com",
              "url": "https://saudipedia.com/%D9%85%D8%AD%D9%85%D8%AF-%D8%B9%D8%A8%D8%AF%D9%87",
              "quote": "مذهلة من أبرز روائع محمد عبده، صدرت عام 2003 من كلمات الأمير عبدالرحمن بن مساعد وألحان صادق الشاعر."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "ats-mohammed-abdu-alhawa-alghayeb",
          "variant": "artist-to-song",
          "prompt": "أي أغنية من هذي الأغاني لـ محمد عبده؟",
          "brief": "أغنية «الهوى الغايب» هي الأغنية الرئيسية لألبوم محمد عبده الصادر عام 2008، من كلمات خالد الفيصل وألحان محمد عبده.",
          "subject": [
            "الهوى الغايب",
            "محمد عبده"
          ],
          "options": [
            "الهوى الغايب",
            "إنسان أكثر",
            "لها ساري",
            "ناوي"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A7%D9%84%D9%87%D9%88%D9%89_%D8%A7%D9%84%D8%BA%D8%A7%D9%8A%D8%A8_(%D8%A3%D9%84%D8%A8%D9%88%D9%85)",
              "quote": "الهوى الغايب ألبوم غنائي للفنان محمد عبده صدر عام 2008 وتصدرته أغنية الهوى الغايب من كلمات خالد الفيصل."
            }
          ],
          "difficulty": "hard"
        },
        {
          "key": "ats-ayedh-saqi-alatash",
          "variant": "artist-to-song",
          "prompt": "أي أغنية من هذي الأغاني لـ عايض؟",
          "brief": "أغنية «ساقي العطش» من أشهر أعمال عايض يوسف، صدرت عام 2015 من كلمات يم وألحان حمد القطان.",
          "subject": [
            "ساقي العطش",
            "عايض"
          ],
          "options": [
            "ساقي العطش",
            "أنت ملك",
            "عزاه",
            "الحل الصعب"
          ],
          "readings": [
            {
              "source": "fnanen.com",
              "url": "https://fnanen.com/klmat/alaghany/3/3aydh-yosf/sa8y-al36sh.html?arabic=%D8%B3%D8%A7%D9%82%D9%8A%20%D8%A7%D9%84%D8%B9%D8%B7%D8%B4",
              "quote": "أغنية ساقي العطش غناء عايض يوسف، كلمات يم وألحان حمد القطان."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "ats-ayedh-lammah",
          "variant": "artist-to-song",
          "prompt": "أي أغنية من هذي الأغاني لـ عايض؟",
          "brief": "أغنية «لماح» من أبرز إصدارات عايض الحديثة، صدرت عام 2024 وحققت انتشاراً واسعاً على المنصات الموسيقية.",
          "subject": [
            "لماح",
            "عايض"
          ],
          "options": [
            "لماح",
            "تحملتك",
            "ناوي",
            "إنسان أكثر"
          ],
          "readings": [
            {
              "source": "billboardarabia.com",
              "url": "https://www.billboardarabia.com/%D9%85%D9%88%D8%B3%D9%8A%D9%82%D9%89/%D8%AE%D9%84%D9%8A%D8%AC%D9%8A/%D8%B9%D8%A7%D9%8A%D8%B6-%D9%8A%D8%B9%D9%8A%D8%B4-%D9%82%D8%B5%D8%A9-%D8%AD%D8%A8-%D9%85%D9%86-%D8%B7%D8%B1%D9%81-%D9%88%D8%A7%D8%AD%D8%AF-%D9%81%D9%8A-%D8%A3%D8%AD%D8%AF%D8%AB-%D8%A5%D8%B5%D8%AF%D8%A7%D8%B1%D8%A7%D8%AA%D9%87-%D9%84%D9%85%D8%A7%D8%AD-1848",
              "quote": "عايض يعيش قصة حب من طرف واحد في أحدث إصداراته لماح."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "ats-talal-salama-laha-sari",
          "variant": "artist-to-song",
          "prompt": "أي أغنية من هذي الأغاني لـ طلال سلامة؟",
          "brief": "أغنية «لها ساري» من أشهر أعمال طلال سلامة الطربية، صدرت عام 1994 من كلمات محمد حسين وألحان عبدالرب إدريس.",
          "subject": [
            "لها ساري",
            "طلال سلامة"
          ],
          "options": [
            "لها ساري",
            "شرطان الذهب",
            "رهيب",
            "الهوى الغايب"
          ],
          "readings": [
            {
              "source": "music.apple.com",
              "url": "https://music.apple.com/ae/album/laha-sari/1894663035?l=ar",
              "quote": "لها ساري من أشهر ألبومات وأغاني الفنان السعودي طلال سلامة الصادرة عام 1994."
            }
          ],
          "difficulty": "hard"
        },
        {
          "key": "ats-rashed-alfares-azzah",
          "variant": "artist-to-song",
          "prompt": "أي أغنية من هذي الأغاني لـ راشد الفارس؟",
          "brief": "أغنية «عزاه» من أبرز أغاني راشد الفارس، اشتهرت بمطلعها «عزاه يا قلبي من الهم عزاه».",
          "subject": [
            "عزاه",
            "راشد الفارس"
          ],
          "options": [
            "عزاه",
            "ساقي العطش",
            "غرام أطفال",
            "يا طيب القلب"
          ],
          "readings": [
            {
              "source": "fnanen.com",
              "url": "https://fnanen.com/klmat/alaghany/r/rashd-alfars/3zah.html?arabic=%D8%B9%D8%B2%D8%A7%D9%87",
              "quote": "أغنية عزاه غناء راشد الفارس: عزاه يا قلبي من الهم عزاه."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "ats-rashed-alfares-nawi",
          "variant": "artist-to-song",
          "prompt": "أي أغنية من هذي الأغاني لـ راشد الفارس؟",
          "brief": "أغنية «ناوي» هي الأغنية الرئيسية لألبوم راشد الفارس «ناوي» الصادر عام 2016 من إنتاج روتانا.",
          "subject": [
            "ناوي",
            "راشد الفارس"
          ],
          "options": [
            "ناوي",
            "لماح",
            "تحملتك",
            "الحل الصعب"
          ],
          "readings": [
            {
              "source": "music.apple.com",
              "url": "https://music.apple.com/dz/song/nawi/1169551301?l=ar",
              "quote": "أغنية ناوي للفنان راشد الفارس من ألبوم ناوي الصادر عام 2016."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "ats-abadi-aljohar-uyunak-akher-amali",
          "variant": "artist-to-song",
          "prompt": "أي أغنية من هذي الأغاني لـ عبادي الجوهر؟",
          "brief": "أغنية «عيونك آخر آمالي» من أشهر روائع عبادي الجوهر، من كلمات عبدالرحمن بن مساعد وألحان عبادي الجوهر.",
          "subject": [
            "عيونك آخر آمالي",
            "عبادي الجوهر"
          ],
          "options": [
            "عيونك آخر آمالي",
            "الأماكن",
            "لها ساري",
            "المسافر"
          ],
          "readings": [
            {
              "source": "kalimat.anghami.com",
              "url": "https://kalimat.anghami.com/lyrics/109735",
              "quote": "عيونك آخر آمالي للفنان عبادي الجوهر، من كلمات الأمير عبدالرحمن بن مساعد وألحان عبادي الجوهر."
            }
          ],
          "difficulty": "easy"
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
      "capacity": 35,
      "bank": [
        {
          "key": "tc-abdulmajeed-ya-tayyib-alqalb",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية عبدالمجيد عبدالله: «يا طيب ...»",
          "brief": "أغنية «يا طيب القلب» من أشهر كلاسيكيات عبدالمجيد عبدالله وألبومه الشهير الذي حمل الاسم نفسه.",
          "subject": [
            "يا طيب القلب",
            "عبدالمجيد عبدالله"
          ],
          "options": [
            "القلب",
            "الروح",
            "العين",
            "الوصل"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B9%D8%A8%D8%AF_%D8%A7%D9%84%D9%85%D8%AC%D9%8A%D8%AF_%D8%B9%D8%A8%D8%AF_%D8%A7%D9%84%D9%84%D9%87",
              "quote": "أغنية «يا طيب القلب» من أبرز أغاني وألبومات الفنان عبد المجيد عبد الله."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-abdulmajeed-insan-akthar",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية عبدالمجيد عبدالله: «إنسان ...»",
          "brief": "«إنسان أكثر» من أشهر أغاني عبدالمجيد عبدالله العاطفية التي ارتبطت بمرحلة نضجه الفني.",
          "subject": [
            "إنسان أكثر",
            "عبدالمجيد عبدالله"
          ],
          "options": [
            "أكثر",
            "عادي",
            "ثاني",
            "صادق"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B9%D8%A8%D8%AF_%D8%A7%D9%84%D9%85%D8%AC%D9%8A%D8%AF_%D8%B9%D8%A8%D8%AF_%D8%A7%D9%84%D9%84%D9%87",
              "quote": "وردت أغنية «إنسان أكثر» ضمن أشهر أعمال عبد المجيد عبد الله في صفحته الموثقة."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-rashed-almajed-alhal-alsaab",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية راشد الماجد: «الحل ...»",
          "brief": "«الحل الصعب» هي الأغنية الرئيسية لألبوم راشد الماجد الشهير الصادر عام 2005.",
          "subject": [
            "الحل الصعب",
            "راشد الماجد"
          ],
          "options": [
            "الصعب",
            "الأخير",
            "السهل",
            "البعيد"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B1%D8%A7%D8%B4%D8%AF_%D8%A7%D9%84%D9%85%D8%A7%D8%AC%D8%AF",
              "quote": "2005: ألبوم «الحل الصعب» ضمن قائمة ألبومات وأعمال راشد الماجد الرسمية."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-rashed-almajed-shurtan-aldhahab",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية راشد الماجد: «شرطان ...»",
          "brief": "«شرطان الذهب» من أبرز أعمال راشد الماجد في التسعينيات، وحمل ألبومه لعام 1994 الاسم نفسه.",
          "subject": [
            "شرطان الذهب",
            "راشد الماجد"
          ],
          "options": [
            "الذهب",
            "الفضة",
            "الغلا",
            "السهر"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B1%D8%A7%D8%B4%D8%AF_%D8%A7%D9%84%D9%85%D8%A7%D8%AC%D8%AF",
              "quote": "في عامي 1994 و1995 قدّم راشد الماجد ألبوم «شرطان الذهب» وألبوم «أغلى حبيبة»."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-mohammed-abdu-majmuat-insan",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية محمد عبده: «مجموعة ...»",
          "brief": "«مجموعة إنسان» من أشهر روائع فنان العرب محمد عبده، من كلمات الأمير خالد الفيصل وألحان محمد عبده.",
          "subject": [
            "مجموعة إنسان",
            "محمد عبده"
          ],
          "options": [
            "إنسان",
            "أحزان",
            "أشواق",
            "أوهام"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%85%D8%AD%D9%85%D8%AF_%D8%B9%D8%A8%D8%AF%D9%87_(%D9%85%D8%BA%D9%86%D9%8A)",
              "quote": "«مجموعة إنسان» من أبرز أغاني محمد عبده في الألفية من ألحانه."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-mohammed-abdu-fawq-ham-alsuhub",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية محمد عبده: «فوق هام ...»",
          "brief": "«فوق هام السحب» من أشهر الأغاني الوطنية السعودية لفنان العرب محمد عبده، كتبها الأمير بدر بن عبدالمحسن.",
          "subject": [
            "فوق هام السحب",
            "محمد عبده"
          ],
          "options": [
            "السحب",
            "القمم",
            "الجبال",
            "النجوم"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%85%D8%AD%D9%85%D8%AF_%D8%B9%D8%A8%D8%AF%D9%87_(%D9%85%D8%BA%D9%86%D9%8A)",
              "quote": "من أغانيه الوطنية البارزة: «فوق هام السحب»."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-rabeh-saqer-muntaha-alriqqa",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية رابح صقر: «منتهى ...»",
          "brief": "«منتهى الرقة» من أبرز أغاني رابح صقر الرومانسية في ألبومه الشهير عام 2008.",
          "subject": [
            "منتهى الرقة",
            "رابح صقر"
          ],
          "options": [
            "الرقة",
            "الروعة",
            "الحيرة",
            "القسوة"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B1%D8%A7%D8%A8%D8%AD_%D8%B5%D9%82%D8%B1",
              "quote": "من أغاني هذا الألبوم: «إحساس»، «منتهى الرقة»، «غرام أطفال»."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "tc-rabeh-saqer-khali-mashair",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية رابح صقر: «خالي ...»",
          "brief": "«خالي مشاعر» من أشهر أغاني وألبومات رابح صقر في التسعينيات، من كلمات الأمير سعد بن سعود.",
          "subject": [
            "خالي مشاعر",
            "رابح صقر"
          ],
          "options": [
            "مشاعر",
            "عواطف",
            "مواقف",
            "سوالف"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B1%D8%A7%D8%A8%D8%AD_%D8%B5%D9%82%D8%B1",
              "quote": "كان الألبوم بعنوان «خالي مشاعر» من كلمات الأمير سعد بن سعود."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "tc-ayed-istirahat-muharib",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية عايض: «استراحة ...»",
          "brief": "«استراحة محارب» أغنية شهيرة للفنان السعودي عايض صدرت عام 2018 من كلمات العالية وألحان ياسر بوعلي.",
          "subject": [
            "استراحة محارب",
            "عايض"
          ],
          "options": [
            "محارب",
            "مسافر",
            "مغامر",
            "مفارق"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "url": "https://www.youtube.com/watch?v=bgWZkif_CY8",
              "quote": "عايض - استراحة محارب (2018) من كلمات العالية وألحان ياسر بوعلي."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "tc-ayed-kul-alkhata",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية عايض: «كل ...»",
          "brief": "«كل الخطا» الأغنية الرئيسية لألبوم عايض الصادر عام 2022 من كلمات شموخ العقلا وألحان ياسر بوعلي.",
          "subject": [
            "كل الخطا",
            "عايض"
          ],
          "options": [
            "الخطا",
            "الجفا",
            "العنا",
            "الوفا"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "url": "https://www.youtube.com/watch?v=iB_8fQURvt0",
              "quote": "عايض - كل الخطا، الأغنية الرئيسية من ألبوم «كل الخطا» (2022)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-rashed-alfares-raei-allitham",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية راشد الفارس: «راعي ...»",
          "brief": "«راعي اللثام» من أشهر أغاني ألبوم «البداية» لراشد الفارس عام 1997، من كلمات أسير الشوق وألحان صالح الشهري.",
          "subject": [
            "راعي اللثام",
            "راشد الفارس"
          ],
          "options": [
            "اللثام",
            "الهوى",
            "الغرام",
            "الملام"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B1%D8%A7%D8%B4%D8%AF_%D8%A7%D9%84%D9%81%D8%A7%D8%B1%D8%B3",
              "quote": "راعي اللثام — كلمات: أسير الشوق، ألحان: صالح الشهري (ألبوم البداية 1997)."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "tc-rashed-alfares-aljuruh-qisas",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية راشد الفارس: «الجروح ...»",
          "brief": "«الجروح قصاص» من الأغاني البارزة في ألبوم «البداية» لراشد الفارس عام 1997، من كلمات السامر وألحان صالح الشهري.",
          "subject": [
            "الجروح قصاص",
            "راشد الفارس"
          ],
          "options": [
            "قصاص",
            "عتاب",
            "وداع",
            "عذاب"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B1%D8%A7%D8%B4%D8%AF_%D8%A7%D9%84%D9%81%D8%A7%D8%B1%D8%B3",
              "quote": "الجروح قصاص — كلمات: السامر، ألحان: صالح الشهري (ألبوم البداية 1997)."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "tc-talal-salama-qadart-taghib",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية طلال سلامة: «قدرت ...»",
          "brief": "«قدرت تغيب» من أشهر أغاني وألبومات طلال سلامة، صدرت عام 1997 من إنتاج شركة الخيول.",
          "subject": [
            "قدرت تغيب",
            "طلال سلامة"
          ],
          "options": [
            "تغيب",
            "تنسى",
            "تقسى",
            "تروح"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B7%D9%84%D8%A7%D9%84_%D8%B3%D9%84%D8%A7%D9%85%D8%A9",
              "quote": "ألبوم وأغنية «قدرت تغيب» (1997) إنتاج شركة الخيول."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-talal-salama-lak-wahsha",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية طلال سلامة: «لك ...»",
          "brief": "«لك وحشة» من أبرز أغاني طلال سلامة، حملت عنوان ألبومه الصادر عام 2004 من كلمات الناصر وألحان يعقوب الخبيزي.",
          "subject": [
            "لك وحشة",
            "طلال سلامة"
          ],
          "options": [
            "وحشة",
            "ذكرى",
            "هيبة",
            "طلة"
          ],
          "readings": [
            {
              "source": "music.apple.com",
              "url": "https://music.apple.com/eg/album/lak-wahsha/1792604106?l=ar",
              "quote": "ألبوم وأغنية «لك وحشة» للفنان طلال سلامة (2004)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-abadi-aljohar-oyounak-akhir-amali",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية عبادي الجوهر: «عيونك آخر ...»",
          "brief": "«عيونك آخر آمالي» من أشهر روائع عبادي الجوهر الطربية، من كلمات وألحان الأمير عبدالرحمن بن مساعد.",
          "subject": [
            "عيونك آخر آمالي",
            "عبادي الجوهر"
          ],
          "options": [
            "آمالي",
            "أحلامي",
            "أيامي",
            "أوطاني"
          ],
          "readings": [
            {
              "source": "sayidaty.net",
              "url": "https://www.sayidaty.net/node/1353771/%D9%85%D8%B4%D8%A7%D9%87%D9%8A%D8%B1/%D9%85%D8%B4%D8%A7%D9%87%D9%8A%D8%B1-%D8%A7%D9%84%D8%B9%D8%B1%D8%A8/%D9%87%D8%B0%D9%87-%D8%A7%D9%84%D8%A3%D8%BA%D9%86%D9%8A%D8%A9-%D8%A7%D9%84%D8%AA%D9%8A-%D8%B7%D9%84%D8%A8-%D8%B9%D8%A8%D8%A7%D8%AF%D9%8A-%D8%A7%D9%84%D8%AC%D9%88%D9%87%D8%B1-%D9%85%D9%86-%D8%A7%D9%84%D8%AC%D9%85%D9%87%D9%88%D8%B1-%D9%85%D8%B4%D8%A7%D8%B1%D9%83%D8%AA%D9%87-%D8%BA%D9%86%D8%A7%D8%A1%D9%87%D8%A7",
              "quote": "أغنية «عيونك آخر آمالي» من أبرز وأشهر أعمال الفنان عبادي الجوهر."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-abadi-aljohar-kafak-ghurur",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية عبادي الجوهر: «كفاك ...»",
          "brief": "«كفاك غرور» من أعمال وألبومات عبادي الجوهر الكلاسيكية المعروفة في التسعينيات.",
          "subject": [
            "كفاك غرور",
            "عبادي الجوهر"
          ],
          "options": [
            "غرور",
            "عناد",
            "جحود",
            "صدود"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B9%D8%A8%D8%A7%D8%AF%D9%8A_%D8%A7%D9%84%D8%AC%D9%88%D9%87%D8%B1",
              "quote": "أدرج ألبوم «كفاك غرور» ضمن قائمة ألبومات عبادي الجوهر الرسمية."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "tc-khalid-abdulrahman-baqaya-juruh",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية خالد عبدالرحمن: «بقايا ...»",
          "brief": "«بقايا جروح» من أشهر ألبومات وأغاني خالد عبدالرحمن المبكرة التي صدرت عام 1989.",
          "subject": [
            "بقايا جروح",
            "خالد عبدالرحمن"
          ],
          "options": [
            "جروح",
            "دموع",
            "هموم",
            "ظنون"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%AE%D8%A7%D9%84%D8%AF_%D8%B9%D8%A8%D8%AF_%D8%A7%D9%84%D8%B1%D8%AD%D9%85%D9%86",
              "quote": "تتوالى أعماله الناجحة من «بقايا جروح» 1989 و«إفراق» 1990."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-khalid-abdulrahman-qalbak-kabir",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية خالد عبدالرحمن: «قلبك ...»",
          "brief": "«قلبك كبير» من أبرز ألبومات وأغاني خالد عبدالرحمن، قدّمه بنمط العود والإيقاع عام 1420هـ.",
          "subject": [
            "قلبك كبير",
            "خالد عبدالرحمن"
          ],
          "options": [
            "كبير",
            "حنين",
            "رحيم",
            "عنيد"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%AE%D8%A7%D9%84%D8%AF_%D8%B9%D8%A8%D8%AF_%D8%A7%D9%84%D8%B1%D8%AD%D9%85%D9%86",
              "quote": "في مطلع 1420هـ قدم ألبوم «قلبك كبير» وهو منفذ عود وإيقاع فقط."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "tc-aseel-abubakr-wahid-min-alnas",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية أصيل أبو بكر: «واحد من ...»",
          "brief": "«واحد من الناس» من أشهر أغاني أصيل أبو بكر وحملت عنوان ألبومه الصادر عام 1996 من إنتاج شركة النظائر.",
          "subject": [
            "واحد من الناس",
            "أصيل أبو بكر"
          ],
          "options": [
            "الناس",
            "العالم",
            "أهلي",
            "ربعي"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A3%D8%B5%D9%8A%D9%84_%D8%A3%D8%A8%D9%88_%D8%A8%D9%83%D8%B1",
              "quote": "ألبوم «واحد من الناس» إنتاج شركة النظائر (1996)."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "tc-dalia-mubarak-qalabt-altawila",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية داليا مبارك: «قلبت ...»",
          "brief": "«قلبت الطاولة» أول أغنية أطلقتها داليا مبارك عام 2014 وحققت لها انتشاراً واسعاً على يوتيوب والخليج.",
          "subject": [
            "قلبت الطاولة",
            "داليا مبارك"
          ],
          "options": [
            "الطاولة",
            "الصفحة",
            "الموازين",
            "الدنيا"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%AF%D8%A7%D9%84%D9%8A%D8%A7_%D9%85%D8%A8%D8%A7%D8%B1%D9%83",
              "quote": "عام 2014 أطلقت أول أغانيها «قلبت الطاولة»، وحققت أكثر من 9 ملايين مشاهدة عبر يوتيوب."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-abdulmajeed-tatanaffasak-dunyay",
          "variant": "complete-first-word",
          "prompt": "كمّل عنوان أغنية عبدالمجيد عبدالله: «... دنياي»",
          "brief": "«تتنفسك دنياي» من أبرز أغاني عبدالمجيد عبدالله الحديثة، صدرت عام 2022 وحققت انتشاراً جماهيرياً كبيراً.",
          "subject": [
            "تتنفسك دنياي",
            "عبدالمجيد عبدالله"
          ],
          "options": [
            "تتنفسك",
            "تتمناك",
            "تشتاقلك",
            "تحتاجلك"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B9%D8%A8%D8%AF_%D8%A7%D9%84%D9%85%D8%AC%D9%8A%D8%AF_%D8%B9%D8%A8%D8%AF_%D8%A7%D9%84%D9%84%D9%87",
              "quote": "2022: «تتنفسك دنياي» ضمن قائمة أغاني عبد المجيد عبد الله."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-abdulmajeed-khalas-hananak",
          "variant": "complete-first-word",
          "prompt": "كمّل عنوان أغنية عبدالمجيد عبدالله: «... حنانك»",
          "brief": "«خلص حنانك» من أشهر أغاني عبدالمجيد عبدالله التي صدرت عام 2009.",
          "subject": [
            "خلص حنانك",
            "عبدالمجيد عبدالله"
          ],
          "options": [
            "خلص",
            "غاب",
            "ضاع",
            "مات"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B9%D8%A8%D8%AF_%D8%A7%D9%84%D9%85%D8%AC%D9%8A%D8%AF_%D8%B9%D8%A8%D8%AF_%D8%A7%D9%84%D9%84%D9%87",
              "quote": "2009: «خلص حنانك» ضمن أعمال عبد المجيد عبد الله الموثقة."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "tc-rashed-almajed-noor-eini",
          "variant": "complete-first-word",
          "prompt": "كمّل عنوان أغنية راشد الماجد: «... عيني»",
          "brief": "«نور عيني» من أشهر أغاني راشد الماجد وحملت عنوان ألبومه الصادر عام 2009.",
          "subject": [
            "نور عيني",
            "راشد الماجد"
          ],
          "options": [
            "نور",
            "شوف",
            "دمع",
            "قرة"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B1%D8%A7%D8%B4%D8%AF_%D8%A7%D9%84%D9%85%D8%A7%D8%AC%D8%AF",
              "quote": "2009: ألبوم «نور عيني» ضمن ديسكوغرافيا راشد الماجد."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-rashed-almajed-aghla-habiba",
          "variant": "complete-first-word",
          "prompt": "كمّل عنوان أغنية راشد الماجد: «... حبيبة»",
          "brief": "«أغلى حبيبة» عنوان ألبوم راشد الماجد الشهير لعام 1995 وإحدى أبرز أغانيه الكلاسيكية.",
          "subject": [
            "أغلى حبيبة",
            "راشد الماجد"
          ],
          "options": [
            "أغلى",
            "أحلى",
            "أول",
            "أوفى"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B1%D8%A7%D8%B4%D8%AF_%D8%A7%D9%84%D9%85%D8%A7%D8%AC%D8%AF",
              "quote": "في عامي 1994 و1995 أطلق ألبوم «شرطان الذهب» و«أغلى حبيبة»."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-mohammed-abdu-shabih-alrih",
          "variant": "complete-first-word",
          "prompt": "كمّل عنوان أغنية محمد عبده: «... الريح»",
          "brief": "«شبيه الريح» من أبرز روائع فنان العرب محمد عبده، كتبها الأمير عبدالرحمن بن مساعد ولحنها صادق الشاعر.",
          "subject": [
            "شبيه الريح",
            "محمد عبده"
          ],
          "options": [
            "شبيه",
            "نسيم",
            "هبوب",
            "غريب"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%85%D8%AD%D9%85%D8%AF_%D8%B9%D8%A8%D8%AF%D9%87_(%D9%85%D8%BA%D9%86%D9%8A)",
              "quote": "تعاون مع الأمير عبد الرحمن بن مساعد في «شبيه الريح» ومساء الخير ومذهلة والبرواز."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-mohammed-abdu-bint-alnoor",
          "variant": "complete-first-word",
          "prompt": "كمّل عنوان أغنية محمد عبده: «... النور»",
          "brief": "«بنت النور» من أشهر أغاني محمد عبده الطربية، من ألحان ناصر الصالح وكلمات فيصل بن تركي.",
          "subject": [
            "بنت النور",
            "محمد عبده"
          ],
          "options": [
            "بنت",
            "وجه",
            "شمس",
            "فجر"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%85%D8%AD%D9%85%D8%AF_%D8%B9%D8%A8%D8%AF%D9%87_(%D9%85%D8%BA%D9%86%D9%8A)",
              "quote": "تعاون محمد عبده مع الملحن ناصر الصالح في «بنت النور» و«الأماكن» و«اعترفلك»."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-rabeh-saqer-gharam-atfal",
          "variant": "complete-first-word",
          "prompt": "كمّل عنوان أغنية رابح صقر: «... أطفال»",
          "brief": "«غرام أطفال» من أشهر أغاني رابح صقر في ألبومه لعام 2008 إلى جانب «إحساس» و«منتهى الرقة».",
          "subject": [
            "غرام أطفال",
            "رابح صقر"
          ],
          "options": [
            "غرام",
            "كلام",
            "حكاية",
            "براءة"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B1%D8%A7%D8%A8%D8%AD_%D8%B5%D9%82%D8%B1",
              "quote": "من أغاني هذا الألبوم: «إحساس»، «منتهى الرقة»، «غرام أطفال»."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "tc-ayed-saddait-mutaammid",
          "variant": "complete-first-word",
          "prompt": "كمّل عنوان أغنية عايض: «... متعمد»",
          "brief": "«صديت متعمد» أغنية للفنان السعودي عايض من كلمات سعود النايف وألحان فيصل المحمد.",
          "subject": [
            "صديت متعمد",
            "عايض"
          ],
          "options": [
            "صديت",
            "رحلت",
            "بعدت",
            "قسيت"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "url": "https://www.youtube.com/watch?v=Vf1t7Vy3cog",
              "quote": "عايض - صديت متعمد، كلمات سعود النايف وألحان فيصل المحمد."
            }
          ],
          "difficulty": "hard"
        },
        {
          "key": "tc-rashed-alfares-ras-mali",
          "variant": "complete-first-word",
          "prompt": "كمّل عنوان أغنية راشد الفارس: «... مالي»",
          "brief": "«راس مالي» أغنية وألبوم راشد الفارس الشهير الصادر عام 1998 من كلمات أسير الشوق وإشراف ناصر الصالح.",
          "subject": [
            "راس مالي",
            "راشد الفارس"
          ],
          "options": [
            "راس",
            "أصل",
            "عز",
            "كل"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B1%D8%A7%D8%B4%D8%AF_%D8%A7%D9%84%D9%81%D8%A7%D8%B1%D8%B3",
              "quote": "ألبوم «راس مالي» 1998 بإشراف الموسيقار ناصر الصالح."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "tc-talal-salama-shamaat-alhub",
          "variant": "complete-first-word",
          "prompt": "كمّل عنوان أغنية طلال سلامة: «... الحب»",
          "brief": "«شمعة الحب» من أشهر أغاني وألبومات طلال سلامة، صدرت عام 1996 من إنتاج شركة الخيول.",
          "subject": [
            "شمعة الحب",
            "طلال سلامة"
          ],
          "options": [
            "شمعة",
            "قصة",
            "دمعة",
            "كلمة"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B7%D9%84%D8%A7%D9%84_%D8%B3%D9%84%D8%A7%D9%85%D8%A9",
              "quote": "«شمعة الحب» (1996) من إنتاج شركة الخيول."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "tc-abadi-aljohar-aljarh-arham",
          "variant": "complete-first-word",
          "prompt": "كمّل عنوان أغنية عبادي الجوهر: «... أرحم»",
          "brief": "«الجرح أرحم» من أشهر ألبومات وأغاني عبادي الجوهر التي عاد بها بقوة إلى الساحة الغنائية.",
          "subject": [
            "الجرح أرحم",
            "عبادي الجوهر"
          ],
          "options": [
            "الجرح",
            "الهجر",
            "البعد",
            "الصمت"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B9%D8%A8%D8%A7%D8%AF%D9%8A_%D8%A7%D9%84%D8%AC%D9%88%D9%87%D8%B1",
              "quote": "عاد عبادي الجوهر وبقوة بألبوم «الجرح أرحم»."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "tc-khalid-abdulrahman-aqd-waswar",
          "variant": "complete-first-word",
          "prompt": "كمّل عنوان أغنية خالد عبدالرحمن: «... وسوار»",
          "brief": "«عقد وسوار» من أشهر ألبومات وأغاني خالد عبدالرحمن الصادرة عام 1416هـ بمشاركة الشاعر بدر بن عبدالمحسن.",
          "subject": [
            "عقد وسوار",
            "خالد عبدالرحمن"
          ],
          "options": [
            "عقد",
            "خاتم",
            "تاج",
            "ورد"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%AE%D8%A7%D9%84%D8%AF_%D8%B9%D8%A8%D8%AF_%D8%A7%D9%84%D8%B1%D8%AD%D9%85%D9%86",
              "quote": "في عام 1416هـ قدم خالد ألبوم «عقد وسوار» وتعاون فيه مع الشاعر بدر بن عبد المحسن."
            }
          ],
          "difficulty": "hard"
        },
        {
          "key": "tc-aseel-abubakr-dakhalat-bahrak",
          "variant": "complete-first-word",
          "prompt": "كمّل عنوان أغنية أصيل أبو بكر: «... بحرك»",
          "brief": "«دخلت بحرك» هو أول ألبومات أصيل أبو بكر الشهيرة عام 1992 وحمل عنوان إحدى أبرز أغانيه.",
          "subject": [
            "دخلت بحرك",
            "أصيل أبو بكر"
          ],
          "options": [
            "دخلت",
            "نزلت",
            "عبرت",
            "وصلت"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A3%D8%B5%D9%8A%D9%84_%D8%A3%D8%A8%D9%88_%D8%A8%D9%83%D8%B1",
              "quote": "صدر أول ألبوماته عام 1992 بعنوان «دخلت بحرك» وحقق نجاحاً لافتاً."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "tc-dalia-mubarak-hubbak-sarab",
          "variant": "complete-first-word",
          "prompt": "كمّل عنوان أغنية داليا مبارك: «... سراب»",
          "brief": "«حبك سراب» من الأغاني المعروفة في أرشيف الفنانة السعودية داليا مبارك.",
          "subject": [
            "حبك سراب",
            "داليا مبارك"
          ],
          "options": [
            "حبك",
            "وعدك",
            "دربك",
            "حلمك"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%AF%D8%A7%D9%84%D9%8A%D8%A7_%D9%85%D8%A8%D8%A7%D8%B1%D9%83",
              "quote": "وردت أغنية «حبك سراب» ضمن قائمة أغاني داليا مبارك الموثقة."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "tc-dalia-mubarak-omri-iktamal",
          "variant": "complete-first-word",
          "prompt": "كمّل عنوان أغنية داليا مبارك: «... اكتمل»",
          "brief": "«عمري اكتمل» من الأغاني البارزة في قائمة أعمال الفنانة السعودية داليا مبارك.",
          "subject": [
            "عمري اكتمل",
            "داليا مبارك"
          ],
          "options": [
            "عمري",
            "حلمي",
            "فرحي",
            "سعدي"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%AF%D8%A7%D9%84%D9%8A%D8%A7_%D9%85%D8%A8%D8%A7%D8%B1%D9%83",
              "quote": "أدرجت أغنية «عمري اكتمل» ضمن قائمة أغاني داليا مبارك."
            }
          ],
          "difficulty": "hard"
        }
      ]
    },
    {
      "familyKey": "release-year",
      "name": "سنة نزول الأغنية",
      "description": "سنة نزول أغنية أو ألبوم مشهور من الأغاني السعودية، على مسطرة سنوات. السنة لازم تكون ثابتة ومتفق عليها (أول إصدار، مو إعادة توزيع). بس الأغاني اللي لها ذكرى عند الناس: ضربة موسم أو أغنية مناسبة أو أغنية مسلسل.",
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
      "description": "موضع أغنية مشهورة من الأغاني السعودية على خط زمني بين أغنيتين أيقونيتين من نفس السكوب، بدون أي أرقام أو سنوات في السؤال: «وين تقع أغنية [X] بين [أغنية قديمة أيقونية] و[أغنية حديثة أيقونية]؟». المرساتان يعرفهما الكل ومتباعدتان بسنين كثيرة، وأغنية المطلوبة سنة نزولها ثابتة ومتفق عليها (أول إصدار، مو إعادة توزيع) وتقع بينهما بوضوح وبعيد عن منتصف الخط. ممنوع ذكر أي سنة أو رقم، وممنوع صياغة «قبل/بعد مباشرة»، وممنوع مرساتين بينهما أقل من 8 أغاني معروفة (D-134). السؤال: «وين تقع «X» بين «A» و«B»؟». بس الأغاني اللي لها ذكرى عند الناس.",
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
          "key": "et-sa-ya-tayyib-1998",
          "prompt": "وين تقع «يا طيب القلب» بين «رهيب» و«لمّاح»؟",
          "brief": "صدرت أغنية «يا طيب القلب» لعبدالمجيد عبدالله عام 1998 بين «رهيب» (1995) و«لمّاح» (2024).",
          "subject": [
            "يا طيب القلب",
            "عبدالمجيد عبدالله"
          ],
          "correctValue": 1998,
          "slider": {
            "mode": "between-anchors",
            "min": 1995,
            "max": 2024,
            "step": 1,
            "leftAnchor": "رهيب — عبدالمجيد عبدالله",
            "rightAnchor": "لمّاح — عايض"
          },
          "readings": [
            {
              "source": "youtube.com",
              "quote": "صدرت أغنية «رهيب» لعبدالمجيد عبدالله عام 1995."
            },
            {
              "source": "apple.com",
              "quote": "صدرت أغنية «لمّاح» لعايض في يوليو 2024."
            },
            {
              "source": "osa.sa",
              "quote": "صدرت أغنية «يا طيب القلب» لعبدالمجيد عبدالله عام 1998."
            }
          ],
          "difficulty": "medium",
          "variant": "between-songs"
        },
        {
          "key": "et-sa-bent-alnoor-2000",
          "prompt": "وين تقع «بنت النور» بين «رهيب» و«لمّاح»؟",
          "brief": "صدرت أغنية «بنت النور» لمحمد عبده عام 2000 بين «رهيب» (1995) و«لمّاح» (2024).",
          "subject": [
            "بنت النور",
            "محمد عبده"
          ],
          "correctValue": 2000,
          "slider": {
            "mode": "between-anchors",
            "min": 1995,
            "max": 2024,
            "step": 1,
            "leftAnchor": "رهيب — عبدالمجيد عبدالله",
            "rightAnchor": "لمّاح — عايض"
          },
          "readings": [
            {
              "source": "youtube.com",
              "quote": "صدرت أغنية «رهيب» لعبدالمجيد عبدالله عام 1995."
            },
            {
              "source": "apple.com",
              "quote": "صدرت أغنية «لمّاح» لعايض عام 2024."
            },
            {
              "source": "discogs.com",
              "quote": "صدرت أغنية «بنت النور» لمحمد عبده عام 2000."
            }
          ],
          "difficulty": "easy",
          "variant": "between-songs"
        },
        {
          "key": "et-sa-moshkilni-2002",
          "prompt": "وين تقع «مشكلني» بين «رهيب» و«لمّاح»؟",
          "brief": "صدرت أغنية «مشكلني» لراشد الماجد عام 2002 بين «رهيب» (1995) و«لمّاح» (2024).",
          "subject": [
            "مشكلني",
            "راشد الماجد"
          ],
          "correctValue": 2002,
          "slider": {
            "mode": "between-anchors",
            "min": 1995,
            "max": 2024,
            "step": 1,
            "leftAnchor": "رهيب — عبدالمجيد عبدالله",
            "rightAnchor": "لمّاح — عايض"
          },
          "readings": [
            {
              "source": "youtube.com",
              "quote": "صدرت أغنية «رهيب» لعبدالمجيد عبدالله عام 1995."
            },
            {
              "source": "apple.com",
              "quote": "صدرت أغنية «لمّاح» لعايض عام 2024."
            },
            {
              "source": "youtube.com",
              "quote": "صدرت أغنية «مشكلني» لراشد الماجد عام 2002."
            }
          ],
          "difficulty": "easy",
          "variant": "between-songs"
        },
        {
          "key": "et-sa-alamaken-2005",
          "prompt": "وين تقع «الأماكن» بين «رهيب» و«لمّاح»؟",
          "brief": "صدرت أغنية «الأماكن» لمحمد عبده عام 2005 بين «رهيب» (1995) و«لمّاح» (2024).",
          "subject": [
            "الأماكن",
            "محمد عبده"
          ],
          "correctValue": 2005,
          "slider": {
            "mode": "between-anchors",
            "min": 1995,
            "max": 2024,
            "step": 1,
            "leftAnchor": "رهيب — عبدالمجيد عبدالله",
            "rightAnchor": "لمّاح — عايض"
          },
          "readings": [
            {
              "source": "youtube.com",
              "quote": "صدرت أغنية «رهيب» لعبدالمجيد عبدالله عام 1995."
            },
            {
              "source": "apple.com",
              "quote": "صدرت أغنية «لمّاح» لعايض عام 2024."
            },
            {
              "source": "ar.wikipedia.org",
              "quote": "صدرت أغنية «الأماكن» لمحمد عبده عام 2005."
            }
          ],
          "difficulty": "easy",
          "variant": "between-songs"
        },
        {
          "key": "et-sa-saqi-alatash-2015",
          "prompt": "وين تقع «ساقي العطش» بين «رهيب» و«لمّاح»؟",
          "brief": "صدرت أغنية «ساقي العطش» لعايض عام 2015 بين «رهيب» (1995) و«لمّاح» (2024).",
          "subject": [
            "ساقي العطش",
            "عايض"
          ],
          "correctValue": 2015,
          "slider": {
            "mode": "between-anchors",
            "min": 1995,
            "max": 2024,
            "step": 1,
            "leftAnchor": "رهيب — عبدالمجيد عبدالله",
            "rightAnchor": "لمّاح — عايض"
          },
          "readings": [
            {
              "source": "youtube.com",
              "quote": "صدرت أغنية «رهيب» لعبدالمجيد عبدالله عام 1995."
            },
            {
              "source": "apple.com",
              "quote": "صدرت أغنية «لمّاح» لعايض عام 2024."
            },
            {
              "source": "anghami.com",
              "quote": "صدرت أغنية «ساقي العطش» لعايض في نوفمبر 2015."
            }
          ],
          "difficulty": "easy",
          "variant": "between-songs"
        },
        {
          "key": "et-sa-tatanafasak-2022",
          "prompt": "وين تقع «تتنفسك دنياي» بين «رهيب» و«لمّاح»؟",
          "brief": "صدرت أغنية «تتنفسك دنياي» لعبدالمجيد عبدالله عام 2022 بين «رهيب» (1995) و«لمّاح» (2024).",
          "subject": [
            "تتنفسك دنياي",
            "عبدالمجيد عبدالله"
          ],
          "correctValue": 2022,
          "slider": {
            "mode": "between-anchors",
            "min": 1995,
            "max": 2024,
            "step": 1,
            "leftAnchor": "رهيب — عبدالمجيد عبدالله",
            "rightAnchor": "لمّاح — عايض"
          },
          "readings": [
            {
              "source": "youtube.com",
              "quote": "صدرت أغنية «رهيب» لعبدالمجيد عبدالله عام 1995."
            },
            {
              "source": "apple.com",
              "quote": "صدرت أغنية «لمّاح» لعايض عام 2024."
            },
            {
              "source": "youtube.com",
              "quote": "صدرت أغنية «تتنفسك دنياي» لعبدالمجيد عبدالله عام 2022."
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
      "description": "مقطع شهير من أغنية سعودية معروفة (مطلع «الأماكن» أو «مقادير» أو آهة طرب مشهورة)، مدته 3–8 ثوانٍ، ويقلّد اللاعبون نفس البارت بالتسجيل ويحكم الذكاء الاصطناعي الأقرب للحن والنبرة والكلمات (0–100%). البارت لازم يكون أيقوني ومعروف عند الكل (غالبًا الكورس، لأن معاينة الأغنية 30 ثانية من وسطها)، ومو مقطع طويل من الكلمات. المحرك يجيب المقطع بنفسه: يدوّر الأغنية في iTunes، ويسمع المعاينة ويحدد مكان البارت، ويقصّه. بس المقاطع اللي يعرفها الكل، وصوت المغني لحاله وواضح.",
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
      "description": "صورة حقيقية لـفنان سعودي مشهور، واللاعب يقول اسمه. الصورة بدون أي كتابة تذكر اسمه (لا غلاف ألبوم ولا لافتة حفلة فيها الاسم). الفنانون في السكوب: محمد عبده، طلال مداح، عبادي الجوهر، عبدالمجيد عبدالله، رابح صقر، خالد عبدالرحمن، راشد الماجد. بس الفنانين اللي وجههم معروف لأي سعودي، وصورة قريبة وواضحة للوجه.",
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
      "description": "أغنية سعودية من فنانين اختارهم المالك، يعرفها المتابع من أول ثواني منها. المحرك يجيب قائمة أغاني حقيقية لهؤلاء الفنانين من المتجر (iTunes)، والنموذج يختار منها بس، والمقطع يُقص من نفس التسجيل (أقصاه 15 ثانية)، والمزاد يحدد كم ثانية تنسمع. قبل المزاد يظهر تلميح واحد بس (الفنان أو سنة الإصدار أو الألبوم أو الحقبة للكلاسيك) وما يكشف اسم الأغنية. الأغاني أربع شرائح: ترند (من 2024)، نجوم الصف الأول (من 2015)، شهرة وسط (من 2015)، وكلاسيك أيقوني (بلا حد سنة، ونصيبه 1% بس لأن الكلاسيكيات مكانها سكوب «زمن الطيبين»، قرار المالك 2026-12-10). التسجيل الأصلي فقط؛ لا ريمكس ولا كوفر ولا لايف. بس الأغاني المشهورة اللي مقدمتها واضحة ومختلفة من أول ثانيتين. ممنوع مقدمة هادية أو كلام أو صوت جمهور.",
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
            "مشتاقة"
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
            "الرعشة"
          ],
          "difficulty": "medium"
        },
        {
          "key": "sa-lammah-ma-fatahtah",
          "variant": "missing-word",
          "cardText": "والله إن قلبي لغيرك ما ____",
          "brief": "«لمّاح» (عايض). نص البطاقة (cardText) حرفيًا: «والله إن قلبي لغيرك ما ____». والجواب «فتحته». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "لمّاح",
            "عايض"
          ],
          "readings": [
            {
              "source": "lyrics-arabic.com",
              "quote": "والله إن قلبي لغيرك ما فتحته"
            },
            {
              "source": "youtube.com",
              "quote": "والله إن قلبي لغيرك ما فتحته — عايض (لمّاح)"
            }
          ],
          "accepted": [
            "فتحته"
          ],
          "difficulty": "easy"
        },
        {
          "key": "sa-halabesh-alreeh",
          "variant": "missing-word",
          "cardText": "حي من عاكس اتجاه ____ وجابش",
          "brief": "«هلا بش» (عبدالمجيد عبدالله). نص البطاقة (cardText) حرفيًا: «حي من عاكس اتجاه ____ وجابش». والجواب «الريح». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "هلا بش",
            "عبدالمجيد عبدالله"
          ],
          "readings": [
            {
              "source": "anghami.com",
              "quote": "هلا بش .. حي من عاكس اتجاه الريح وجابش"
            },
            {
              "source": "youtube.com",
              "quote": "حي من عاكس اتجاه الريح وجابش — عبدالمجيد عبدالله"
            }
          ],
          "accepted": [
            "الريح"
          ],
          "difficulty": "easy"
        },
        {
          "key": "sa-raddi-yadi",
          "variant": "missing-word",
          "cardText": "بأنك خدشت لي ____",
          "brief": "«ردي» (عايض). نص البطاقة (cardText) حرفيًا: «بأنك خدشت لي ____». والجواب «يدي». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "ردي",
            "عايض"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "ومبروك لك هذا الشرف بأنك خدشت لي يدي"
            },
            {
              "source": "anghami.com",
              "quote": "بأنك خدشت لي يدي — عايض (ردي)"
            }
          ],
          "accepted": [
            "يدي"
          ],
          "difficulty": "medium"
        },
        {
          "key": "sa-maghroora-albadr",
          "variant": "missing-word",
          "cardText": "وجهها مثل ____ نوره",
          "brief": "«مغرورة» (رابح صقر). نص البطاقة (cardText) حرفيًا: «وجهها مثل ____ نوره». والجواب «البدر». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "مغرورة",
            "رابح صقر"
          ],
          "readings": [
            {
              "source": "fnanen.com",
              "quote": "وجهها مثل البدر نوره"
            },
            {
              "source": "konouz.com",
              "quote": "وجهها مثل البدر نوره — رابح صقر"
            }
          ],
          "accepted": [
            "البدر"
          ],
          "difficulty": "easy"
        },
        {
          "key": "sa-insan-akthar-salah",
          "variant": "missing-word",
          "cardText": "هان طعن السيف ولا طعن ____",
          "brief": "«إنسان أكثر» (عبدالمجيد عبدالله). نص البطاقة (cardText) حرفيًا: «هان طعن السيف ولا طعن ____». والجواب «الكلام». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "إنسان أكثر",
            "عبدالمجيد عبدالله"
          ],
          "readings": [
            {
              "source": "fnanen.com",
              "quote": "هان طعن السيف ولا طعن الكلام"
            },
            {
              "source": "anghami.com",
              "quote": "هان طعن السيف ولا طعن الكلام — عبدالمجيد عبدالله"
            }
          ],
          "accepted": [
            "الكلام"
          ],
          "difficulty": "easy"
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
            "المسافر"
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
            "الأماكن"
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
            "مذهلة"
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
        },
        {
          "key": "sa-tatanafasak-taifak",
          "variant": "name-the-song",
          "cardText": "خجلان من طيفك",
          "brief": "«تتنفسك دنياي» (عبدالمجيد عبدالله). نص البطاقة (cardText) حرفيًا: «خجلان من طيفك». والجواب «تتنفسك دنياي». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "تتنفسك دنياي",
            "عبدالمجيد عبدالله"
          ],
          "readings": [
            {
              "source": "wneen.com",
              "quote": "خجلان من طيفك اللي متعبه وياي"
            },
            {
              "source": "altkia.com",
              "quote": "خجلان من طيفك اللي متعبه وياي — عبدالمجيد عبدالله"
            }
          ],
          "accepted": [
            "تتنفسك دنياي"
          ],
          "difficulty": "medium"
        },
        {
          "key": "sa-anta-malik-dar",
          "variant": "name-the-song",
          "cardText": "الدار دارك والوطن هلك",
          "brief": "«أنت ملك» (رابح صقر). نص البطاقة (cardText) حرفيًا: «الدار دارك والوطن هلك». والجواب «أنت ملك». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "أنت ملك",
            "رابح صقر"
          ],
          "readings": [
            {
              "source": "wa7ed.com",
              "quote": "الدار دارك.. والوطن كله هلك"
            },
            {
              "source": "youtube.com",
              "quote": "الدار دارك والوطن كله هلك — رابح صقر (أنت ملك)"
            }
          ],
          "accepted": [
            "أنت ملك"
          ],
          "difficulty": "easy"
        },
        {
          "key": "sa-tenhat-aljarh-qalb",
          "variant": "name-the-song",
          "cardText": "القلب سلم لك أمره",
          "brief": "«تنحط عالجرح» (راشد الماجد). نص البطاقة (cardText) حرفيًا: «القلب سلم لك أمره». والجواب «تنحط عالجرح». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "تنحط عالجرح",
            "راشد الماجد"
          ],
          "readings": [
            {
              "source": "fnanen.com",
              "quote": "القلب سلم لك أمره .. في حالتي إنتا أدرى"
            },
            {
              "source": "youtube.com",
              "quote": "القلب سلم لك أمره — راشد الماجد"
            }
          ],
          "accepted": [
            "تنحط عالجرح",
            "تنحط على الجرح",
            "تنحط عالجرح يبرى"
          ],
          "difficulty": "easy"
        },
        {
          "key": "sa-tara-haqqi-alam",
          "variant": "name-the-song",
          "cardText": "عالم ماكو بي ضحكة",
          "brief": "«ترا حقي» (داليا مبارك). نص البطاقة (cardText) حرفيًا: «عالم ماكو بي ضحكة». والجواب «ترا حقي». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "ترا حقي",
            "داليا مبارك"
          ],
          "readings": [
            {
              "source": "fnanen.com",
              "quote": "العالم ينتهي ويصير.. عالم ماكو بي ضحكة"
            },
            {
              "source": "youtube.com",
              "quote": "عالم ماكو بي ضحكة — داليا مبارك (ترا حقي)"
            }
          ],
          "accepted": [
            "ترا حقي",
            "ترى حقي"
          ],
          "difficulty": "medium"
        },
        {
          "key": "sa-naseitni-allaila",
          "variant": "name-the-song",
          "cardText": "علمني الليلة أنساك",
          "brief": "«نسيتني» (عايض). نص البطاقة (cardText) حرفيًا: «علمني الليلة أنساك». والجواب «نسيتني». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "نسيتني",
            "عايض"
          ],
          "readings": [
            {
              "source": "fnanen.com",
              "quote": "نسيتني.. علمني الليلة أنساك"
            },
            {
              "source": "youtube.com",
              "quote": "نسيتني علمني الليلة أنساك — عايض"
            }
          ],
          "accepted": [
            "نسيتني"
          ],
          "difficulty": "easy"
        }
      ],
      "capacity": 7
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
          "capacity": 8,
          "prompt": "وش الأغنية؟"
        }
      ],
      "capacity": 8
    },
    {
      "familyKey": "who-made-it",
      "name": "لحن مين؟",
      "description": "مين لحّن الأغنية أو كتبها. الاسم مؤكد من مصدر، وما يُسأل عن مغنيها. الأغنية تشتغل مع السؤال. السؤال وجوابه من bank بالحرف (content-sources/music/saudi-music/who-made-it.json).",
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
          "capacity": 4
        },
        {
          "key": "lyricist",
          "name": "كلمات مين؟",
          "brief": "Who wrote the words of a song everybody knows.",
          "evidenceType": "audio",
          "capacity": 3
        }
      ],
      "capacity": 7,
      "bank": [
        {
          "key": "saudi-music-lyricist-al-amaken",
          "variant": "lyricist",
          "difficulty": "hard",
          "brief": "منصور الشادي هو اللي كتب «الأماكن» لمحمد عبده.",
          "subject": [
            "منصور الشادي",
            "الأماكن"
          ],
          "prompt": "مين كتب «الأماكن» لمحمد عبده؟",
          "options": [
            "منصور الشادي",
            "بدر بن عبدالمحسن",
            "فائق عبدالجليل",
            "خالد الفيصل"
          ],
          "reasons": [
            "كتب لمحمد عبده أغاني كثيرة",
            "كتب له «أبعاد»",
            "شاعر غنى له محمد عبده كثير"
          ],
          "readings": [
            {
              "source": "ويكيبيديا",
              "url": "https://ar.wikipedia.org/wiki/الأماكن_(أغنية)",
              "quote": "من كلمات الشاعر السعودي منصور الشادي وغناء محمد عبده"
            },
            {
              "source": "diwanalarab.com",
              "url": "https://diwanalarab.com/%D8%A7%D9%84%D8%A3%D9%85%D8%A7%D9%83%D9%86-%D9%83%D9%84%D9%87%D8%A7-%D9%85%D8%B4%D8%AA%D8%A7%D9%82%D8%A9-%D9%84%D9%83.html",
              "quote": "كتب الشاعر منصور الشادي أغنية الأماكن"
            },
            {
              "source": "elbalad.news",
              "url": "https://elbalad.news/5140153",
              "quote": "يجتمع فيها مع الشاعر منصور الشادي، والملحن ناصر الصالح، بعد مرور ١٧ عاما من نجاح الثلاثي في أغنية الأماكن"
            }
          ],
          "song": {
            "trackId": 1792579076,
            "title": "الأماكن",
            "singer": "محمد عبده"
          }
        },
        {
          "key": "saudi-music-composer-al-amaken",
          "variant": "composer",
          "difficulty": "hard",
          "brief": "ناصر الصالح هو اللي لحّن «الأماكن» لمحمد عبده.",
          "subject": [
            "ناصر الصالح",
            "الأماكن"
          ],
          "prompt": "مين لحّن «الأماكن» لمحمد عبده؟",
          "options": [
            "ناصر الصالح",
            "عبدالرب إدريس",
            "سراج عمر",
            "يوسف المهنا"
          ],
          "reasons": [
            "ملحن كبير تعاون مع محمد عبده",
            "ملحن سعودي مشهور",
            "لحّن له «أبعاد»"
          ],
          "readings": [
            {
              "source": "diwanalarab.com",
              "url": "https://diwanalarab.com/%D8%A7%D9%84%D8%A3%D9%85%D8%A7%D9%83%D9%86-%D9%83%D9%84%D9%87%D8%A7-%D9%85%D8%B4%D8%AA%D8%A7%D9%82%D8%A9-%D9%84%D9%83.html",
              "quote": "وقد أعطت كلمات الأغنية للملحن ناصر الصالح ليلحنها"
            },
            {
              "source": "elbalad.news",
              "url": "https://elbalad.news/5140153",
              "quote": "يجتمع فيها مع الشاعر منصور الشادي، والملحن ناصر الصالح، بعد مرور ١٧ عاما من نجاح الثلاثي في أغنية الأماكن"
            }
          ],
          "song": {
            "trackId": 1792579076,
            "title": "الأماكن",
            "singer": "محمد عبده"
          }
        },
        {
          "key": "saudi-music-composer-maqadeer",
          "variant": "composer",
          "difficulty": "hard",
          "brief": "سراج عمر هو اللي لحّن «مقادير» لطلال مداح.",
          "subject": [
            "سراج عمر",
            "مقادير"
          ],
          "prompt": "مين لحّن «مقادير» لطلال مداح؟",
          "options": [
            "سراج عمر",
            "طارق عبدالحكيم",
            "عبدالرب إدريس",
            "يوسف المهنا"
          ],
          "reasons": [
            "ملحن سعودي من جيل الرواد",
            "ملحن كبير من نفس الفترة",
            "ملحن خليجي من نفس الفترة"
          ],
          "readings": [
            {
              "source": "ويكيبيديا",
              "url": "https://ar.wikipedia.org/wiki/مقادير_(أغنية)",
              "quote": "من كلمات الأمير محمد بن عبد الله الفيصل وألحان سراج عمر"
            },
            {
              "source": "ويكيبيديا",
              "url": "https://ar.wikipedia.org/wiki/سراج_عمر",
              "quote": "مقادير لمحمد بن عبد الله الفيصل آل سعود"
            }
          ],
          "song": {
            "trackId": 841088461,
            "title": "مقادير",
            "singer": "طلال مداح"
          }
        },
        {
          "key": "saudi-music-lyricist-abaad",
          "variant": "lyricist",
          "difficulty": "hard",
          "brief": "فائق عبدالجليل هو اللي كتب «أبعاد» لمحمد عبده.",
          "subject": [
            "فائق عبدالجليل",
            "فائق عبد الجليل",
            "أبعاد"
          ],
          "prompt": "مين كتب «أبعاد» لمحمد عبده؟",
          "options": [
            "فائق عبدالجليل",
            "بدر بورسلي",
            "بدر بن عبدالمحسن",
            "إبراهيم خفاجي"
          ],
          "reasons": [
            "شاعر كويتي من نفس الجيل",
            "كتب لمحمد عبده أغاني كثيرة",
            "كتب لمحمد عبده في بداياته"
          ],
          "readings": [
            {
              "source": "sayidaty.net",
              "url": "https://www.sayidaty.net/node/1509426",
              "quote": "وكلمات الشاعر الكويتي فائق عبدالجليل، وألحان يوسف المهنا"
            },
            {
              "source": "ويكيبيديا",
              "url": "https://ar.wikipedia.org/wiki/يوسف_المهنا",
              "quote": "«أبعاد» للشاعر فائق عبد الجليل"
            }
          ],
          "song": {
            "trackId": 1792578504,
            "title": "أبعاد",
            "singer": "محمد عبده"
          }
        },
        {
          "key": "saudi-music-composer-abaad",
          "variant": "composer",
          "difficulty": "hard",
          "brief": "يوسف المهنا هو اللي لحّن «أبعاد» لمحمد عبده.",
          "subject": [
            "يوسف المهنا",
            "أبعاد"
          ],
          "prompt": "مين لحّن «أبعاد» لمحمد عبده؟",
          "options": [
            "يوسف المهنا",
            "سراج عمر",
            "عبدالرب إدريس",
            "ناصر الصالح"
          ],
          "reasons": [
            "ملحن سعودي من نفس الفترة",
            "لحّن لمحمد عبده أغاني ثانية",
            "لحّن له «الأماكن»"
          ],
          "readings": [
            {
              "source": "sayidaty.net",
              "url": "https://www.sayidaty.net/node/1509426",
              "quote": "وكلمات الشاعر الكويتي فائق عبدالجليل، وألحان يوسف المهنا"
            },
            {
              "source": "ويكيبيديا",
              "url": "https://ar.wikipedia.org/wiki/فائق_عبد_الجليل",
              "quote": "(أبعاد) ألحان: يوسف المهنا عام 1975"
            }
          ],
          "song": {
            "trackId": 1792578504,
            "title": "أبعاد",
            "singer": "محمد عبده"
          }
        },
        {
          "key": "saudi-music-composer-al-musafer",
          "variant": "composer",
          "difficulty": "hard",
          "brief": "عبدالرب إدريس هو اللي لحّن «المسافر» لراشد الماجد.",
          "subject": [
            "عبدالرب إدريس",
            "عبد الرب إدريس",
            "المسافر"
          ],
          "prompt": "مين لحّن «المسافر» لراشد الماجد؟",
          "options": [
            "عبدالرب إدريس",
            "ناصر الصالح",
            "سراج عمر",
            "طارق عبدالحكيم"
          ],
          "reasons": [
            "ملحن سعودي لحّن لنجوم كثير",
            "ملحن سعودي مشهور",
            "ملحن سعودي من الرواد"
          ],
          "readings": [
            {
              "source": "ويكيبيديا",
              "url": "https://ar.wikipedia.org/wiki/عبد_الرب_إدريس",
              "quote": "المسافر لبدر بن عبد المحسن بن عبد العزيز آل سعود"
            }
          ],
          "song": {
            "trackId": 1792571841,
            "title": "المسافر",
            "singer": "راشد الماجد"
          }
        },
        {
          "key": "saudi-music-lyricist-sotak-yenadini",
          "variant": "lyricist",
          "difficulty": "hard",
          "brief": "بدر بن عبدالمحسن هو اللي كتب «صوتك يناديني» لمحمد عبده.",
          "subject": [
            "بدر بن عبدالمحسن",
            "بدر بن عبد المحسن",
            "صوتك يناديني"
          ],
          "prompt": "مين كتب «صوتك يناديني» لمحمد عبده؟",
          "options": [
            "بدر بن عبدالمحسن",
            "خالد الفيصل",
            "إبراهيم خفاجي",
            "فائق عبدالجليل"
          ],
          "reasons": [
            "أمير شاعر غنى له محمد عبده",
            "كتب لمحمد عبده كثير",
            "كتب له «أبعاد»"
          ],
          "readings": [
            {
              "source": "ويكيبيديا",
              "url": "https://ar.wikipedia.org/wiki/بدر_بن_عبد_المحسن_آل_سعود",
              "quote": "صوتك يناديني - محمد عبده"
            }
          ],
          "song": {
            "trackId": 1792579882,
            "title": "صوتك يناديني",
            "singer": "محمد عبده"
          }
        }
      ]
    },
    {
      "familyKey": "duet-song",
      "name": "وش الأغنية اللي جمعتهم؟",
      "description": "صورة حقيقية وحدة فيها المغنيين الاثنين مع بعض، واللاعب يقول الأغنية اللي جمعتهم. المسموح بس الثنائيات اللي في القائمة (content-sources/music/saudi-music/duets.json): راشد الماجد وحسين الجسمي، راشد الماجد ويارا، محمد عبده وذكرى، عبادي الجوهر ووردة، أبو بكر سالم وراشد الماجد. لازم يبان وجه الاثنين بوضوح، وما في الصورة أي كتابة فيها اسم الأغنية أو أسماؤهم. imageSubject هو search من answers، وimageKind «person». لو ما فيه صورة تجمعهم، اترك الثنائي.",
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
          "capacity": 5,
          "prompt": "وش أغنيتهم؟"
        }
      ],
      "capacity": 5,
      "photographOnly": true,
      "answers": [
        {
          "answer": "الغرقان",
          "accepted": [
            "غرقان",
            "Al Gharqan",
            "Gharqan",
            "Elghargan"
          ],
          "search": "Rashed Al Majid راشد الماجد and Hussain Al Jassmi حسين الجسمي together"
        },
        {
          "answer": "الموعد الضايع",
          "accepted": [
            "الموعد الضائع",
            "موعد ضايع",
            "Al Mawed Al Dayea",
            "Elmaw3ed Elday3"
          ],
          "search": "Rashed Al Majid راشد الماجد and Yara Lebanese singer يارا together"
        },
        {
          "answer": "حلمنا الوردي",
          "accepted": [
            "حلمنا الوردى",
            "Helmna Al Wardi",
            "Holmna Elwardy"
          ],
          "search": "Mohammed Abdu محمد عبده and Thekra Tunisian singer ذكرى together"
        },
        {
          "answer": "زمن ما هو زماني",
          "accepted": [
            "زمن ماهو زماني",
            "زمن مو زماني",
            "Zaman Maho Zamany",
            "Zaman Ma Hu Zamani"
          ],
          "search": "Abadi Al Johar عبادي الجوهر and Warda Al Jazairia وردة الجزائرية together"
        },
        {
          "answer": "سامح",
          "accepted": [
            "Sameh",
            "Samih"
          ],
          "search": "Abu Bakr Salem أبو بكر سالم and Rashed Al Majid راشد الماجد together"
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
      "capacity": 42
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
      "description": "أربع أغاني بصوت مغنّي كوفر واحد: ثلاث أصلها لنفس الفنان، والرابعة أصلها لفنان ثاني. الصوت ما يكشف شي، واللاعب لازم يعرف الأغنية لمن. الأغاني من قائمة تأكد منها شخص وحدة وحدة ومعها مصدر يسمّي صاحب الأغنية (song-covers.data.ts)، وبعد الجواب يطلع اسم كل أغنية وصاحبها. المحرك يكتب السؤال ويركّب الصوت بدون نموذج، والمراجعة بالأذن دايم. الأغنية ممكن ترجع في مجموعة ثانية، والأقل لعباً أول.",
      "playerSolve": "انسَ الصوت، وتذكّر كل أغنية أصلها لمين.",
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
          "key": "whose-song-it-is",
          "name": "المقطع الدخيل",
          "brief": "أربع أغاني بصوت واحد، والجواب رقم اللي أصلها لفنان ثاني",
          "prompt": "أي أغنية أصلها لفنان ثاني؟"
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
