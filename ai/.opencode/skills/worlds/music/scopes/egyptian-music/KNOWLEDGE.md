# Scope Knowledge Profile: egyptian-music

## Identity / Boundaries
Egyptian music as players in the region know it: «أغاني مصرية». See SCOPE.md
for the boundary. This Scope supersedes the retired pan-Arab `arabic-music`
Scope (roadmap §25.1); Lebanese, Syrian and North African artists are out.

## Strong Content Territories
Strong: the songs every Arab household knows — the طرب classics of أم كلثوم and
عبدالحليم, the film songs, عمرو دياب's decades of hits, nicknames like «كوكب
الشرق» and «العندليب».

## Weak / Boring Territories
Weak: chart positions, view counts, label and producer credits, exact
recording dates.

# Egyptian Music Knowledge

## Safe Entity Sets

- Golden era / طرب: أم كلثوم, عبدالحليم حافظ, محمد عبدالوهاب, فريد الأطرش
  (career in Egypt), شادية, محمد فوزي.
- Modern pop: عمرو دياب, محمد حماقي, تامر حسني, شيرين عبدالوهاب, أنغام,
  محمد منير, هاني شاكر.
- Newer and indie: حمزة نمرة, ويجز, مروان بابلو, كايروكي.
- Signature songs, albums and film songs that are widely recognizable and
  stably attributed.

## Stable Classifications

Artist-to-song, artist-to-album, artist-to-nickname and artist-to-era
associations are deterministic and safe for flagship material.

## Ambiguity and Sources

- فريد الأطرش was Syrian-born and built his career in Egypt — state the
  Egyptian career when he appears; never ask his nationality.
- Composers and lyricists (بليغ حمدي, أحمد رامي) are high-risk attribution;
  ask only famous, uncontested pairings.
- Streaming and chart statistics are banned unless date-bound.
- Arabic spellings must match established usage.


---

## Machine-Readable Family Catalog

الكتلة أدناه هي الصورة المهيكلة لعوائل سكوب **الأغاني المصرية (`music.egyptian-music`)**. أعمدتها الأربعة هي لوح عالم الأغاني (§3.1): توقيع العالم «من أول نغمة» (`first-note`، يدوي — المحرك ما يولّده) مع النواة المشتركة — اقرأ خصمك ومين أقرب والقنبلة. القنبلة صورة حقيقية أو بطاقة يرسمها المحرك، والصوت ممنوع فيها (§25.4)، والسؤال في كل عائلة قنبلة هو `prompt` الـ variant حرفيًا. اختار المالك هذه العوائل يوم 2026-12-08. مقاطع «تقليد الصوت» يجيبها المحرك من معاينة الأغنية الرسمية في iTunes (`audioSource: song-preview`)، وحقوقها استرشادية وليست مُخلاة (D-012). وعائلتا القنبلة «الكلمة الناقصة» (`lyric-missing-word`) و«اسم الأغنية» (`lyric-to-song`) بطاقة نصية يرسمها المحرك صورةً للعنصر (D-140): السؤال القصير في `prompt` عنوان، والكلمات في `cardText`، وحد الكلمات في D-141. نصوصهما من البنك بس، وكل سطر متحقق من مصدرين (اعتمدها المالك في البوابة 1، 2026-12-13؛ التصميم في `docs/content/scopes/music/BOMB_TEXT_CARD_ANGLES.md`).

```akwaan-families
{
  "version": 1,
  "scope": "music.egyptian-music",
  "audioSource": "song-preview",
  "families": [
    {
      "familyKey": "artist-nickname",
      "name": "لقب الفنان",
      "description": "لقب مشهور لـفنان مصري من السكوب، واللاعب يختار صاحبه من 4 فنانين («كوكب الشرق» → أم كلثوم، «العندليب الأسمر» → عبدالحليم، «الهضبة» → عمرو دياب، «موسيقار الأجيال» → محمد عبدالوهاب). اللقب لازم يكون لفنان واحد بس؛ لقب يتشاركه أكثر من فنان ما ينسأل إلا إذا الخيارات فيها واحد بس من أصحابه. بس الألقاب اللي تخلي الواحد يفكر شوي. ممنوع اللقب اللي يعرفه كل الناس مثل «كوكب الشرق»، وممنوع نسأل نفس اللقب بالعكس.",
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
      "description": "أغنية مشهورة من الأغاني المصرية، واللاعب يختار مين غنّاها من 4 فنانين (مثل «تملّي معاك» لعمرو دياب). الأغنية لازم تكون منسوبة لفنان واحد بلا خلاف؛ الأغاني المعادة أو اللي غنّاها أكثر من فنان ما تنسأل. الفنانون في السكوب: أم كلثوم، عبدالحليم حافظ، محمد عبدالوهاب، عمرو دياب، محمد منير، محمد حماقي، شيرين، أنغام، تامر حسني.",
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
      "capacity": 150,
      "bank": [
        {
          "key": "eg-amr-noor-elein",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «نور العين»؟",
          "brief": "«نور العين» من أشهر أغاني عمرو دياب العالمية التي صدرت عام 1996.",
          "subject": [
            "نور العين",
            "عمرو دياب"
          ],
          "options": [
            "عمرو دياب",
            "محمد حماقي",
            "تامر حسني",
            "محمد منير"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%86%D9%88%D8%B1_%D8%A7%D9%84%D8%B9%D9%8A%D9%86_(%D8%A3%D9%84%D8%A8%D9%88%D9%85)",
              "quote": "أغنية «نور العين» من غناء عمرو دياب وصدرت عام 1996."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "eg-amr-tamally-maak",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «تملي معاك»؟",
          "brief": "«تملي معاك» من أنجح أغاني عمرو دياب، صدرت عام 2000.",
          "subject": [
            "تملي معاك",
            "عمرو دياب"
          ],
          "options": [
            "عمرو دياب",
            "تامر حسني",
            "محمد حماقي",
            "أحمد سعد"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%AA%D9%85%D9%84%D9%8A_%D9%85%D8%B9%D8%A7%D9%83",
              "quote": "أغنية وألبوم «تملي معاك» لعمرو دياب صدرت عام 2000."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "eg-amr-leily-nahari",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «ليلي نهاري»؟",
          "brief": "«ليلي نهاري» أغنية شهيرة لعمرو دياب صدرت عام 2004.",
          "subject": [
            "ليلي نهاري",
            "عمرو دياب"
          ],
          "options": [
            "عمرو دياب",
            "محمد حماقي",
            "تامر حسني",
            "محمد منير"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%84%D9%8A%D9%84%D9%8A_%D9%86%D9%87%D8%A7%D8%B1%D9%8A_(%D8%A3%D9%84%D8%A8%D9%88%D9%85)",
              "quote": "ألبوم وأغنية «ليلي نهاري» لعمرو دياب عام 2004."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "eg-amr-inta-el-haz",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «أنت الحظ»؟",
          "brief": "«أنت الحظ» من أبرز أغاني عمرو دياب الحديثة التي تصدّرت الترند عام 2021.",
          "subject": [
            "أنت الحظ",
            "عمرو دياب"
          ],
          "options": [
            "عمرو دياب",
            "تامر حسني",
            "محمد حماقي",
            "أحمد سعد"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B9%D9%85%D8%B1%D9%88_%D8%AF%D9%8A%D8%A7%D8%A8",
              "quote": "طرح عمرو دياب أغنية «أنت الحظ» عام 2021."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "eg-sherine-ah-ya-leil",
          "variant": "song-to-artist",
          "prompt": "مين غنّت أغنية «آه يا ليل»؟",
          "brief": "«آه يا ليل» الأغنية التي أطلقت شهرة شيرين عبدالوهاب عام 2002.",
          "subject": [
            "آه يا ليل",
            "شيرين عبدالوهاب"
          ],
          "options": [
            "شيرين عبدالوهاب",
            "أنغام",
            "آمال ماهر",
            "روبي"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B4%D9%8A%D8%B1%D9%8A%D9%86_%D8%B9%D8%A8%D8%AF_%D8%A7%D9%84%D9%88%D9%87%D8%A7%D8%A8",
              "quote": "انطلقت شهرة شيرين عبدالوهاب بأغنية «آه يا ليل» عام 2002."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "eg-sherine-mashaer",
          "variant": "song-to-artist",
          "prompt": "مين غنّت أغنية «مشاعر»؟",
          "brief": "«مشاعر» من أشهر أغاني شيرين عبدالوهاب وكانت تتر مسلسل «حكاية حياة» عام 2013.",
          "subject": [
            "مشاعر",
            "شيرين عبدالوهاب"
          ],
          "options": [
            "شيرين عبدالوهاب",
            "أنغام",
            "آمال ماهر",
            "مي فاروق"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B4%D9%8A%D8%B1%D9%8A%D9%86_%D8%B9%D8%A8%D8%AF_%D8%A7%D9%84%D9%88%D9%87%D8%A7%D8%A8",
              "quote": "غنّت شيرين عبدالوهاب «مشاعر» عام 2013."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "eg-sherine-keda-ya-albi",
          "variant": "song-to-artist",
          "prompt": "مين غنّت أغنية «كده يا قلبي»؟",
          "brief": "«كده يا قلبي» من أبرز الأغاني العاطفية لشيرين عبدالوهاب.",
          "subject": [
            "كده يا قلبي",
            "شيرين عبدالوهاب"
          ],
          "options": [
            "شيرين عبدالوهاب",
            "أنغام",
            "آمال ماهر",
            "روبي"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B4%D9%8A%D8%B1%D9%8A%D9%86_%D8%B9%D8%A8%D8%AF_%D8%A7%D9%84%D9%88%D9%87%D8%A7%D8%A8",
              "quote": "أغنية «كده يا قلبي» من أشهر أغاني شيرين عبدالوهاب."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "eg-angham-sidi-wesalak",
          "variant": "song-to-artist",
          "prompt": "مين غنّت أغنية «سيدي وصالك»؟",
          "brief": "«سيدي وصالك» من أشهر أغاني الفنانة المصرية أنغام، صدرت عام 2001.",
          "subject": [
            "سيدي وصالك",
            "أنغام"
          ],
          "options": [
            "أنغام",
            "شيرين عبدالوهاب",
            "آمال ماهر",
            "سميرة سعيد"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A3%D9%86%D8%BA%D8%A7%D9%85",
              "quote": "«سيدي وصالك» من أبرز أغاني وألبومات أنغام (2001)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "eg-angham-hala-khassa",
          "variant": "song-to-artist",
          "prompt": "مين غنّت أغنية «حالة خاصة جداً»؟",
          "brief": "«حالة خاصة جداً» أغنية شهيرة لأنغام صدرت عام 2019 في ألبوم يحمل نفس الاسم.",
          "subject": [
            "حالة خاصة جداً",
            "أنغام"
          ],
          "options": [
            "أنغام",
            "شيرين عبدالوهاب",
            "آمال ماهر",
            "روبي"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A3%D9%86%D8%BA%D8%A7%D9%85",
              "quote": "ألبوم وأغنية «حالة خاصة جداً» لأنغام (2019)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "eg-tamer-kol-mara",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «كل مرة»؟",
          "brief": "«كل مرة» من أشهر أغاني تامر حسني التي ارتبطت بفيلم «سيد العاطفي».",
          "subject": [
            "كل مرة",
            "تامر حسني"
          ],
          "options": [
            "تامر حسني",
            "عمرو دياب",
            "محمد حماقي",
            "أحمد سعد"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%AA%D8%A7%D9%85%D8%B1_%D8%AD%D8%B3%D9%86%D9%8A",
              "quote": "«كل مرة» من أشهر أغاني تامر حسني."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "eg-tamer-eish-beshooak",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «عيش بشوقك»؟",
          "brief": "«عيش بشوقك» أغنية وألبوم شهير لتامر حسني صدر عام 2018.",
          "subject": [
            "عيش بشوقك",
            "تامر حسني"
          ],
          "options": [
            "تامر حسني",
            "محمد حماقي",
            "عمرو دياب",
            "محمد منير"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%AA%D8%A7%D9%85%D8%B1_%D8%AD%D8%B3%D9%86%D9%8A",
              "quote": "ألبوم وأغنية «عيش بشوقك» لتامر حسني (2018)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "eg-tamer-helw-elmakan",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «حلو المكان»؟",
          "brief": "«حلو المكان» أغنية شهيرة لتامر حسني من فيلم «الفلوس» عام 2019.",
          "subject": [
            "حلو المكان",
            "تامر حسني"
          ],
          "options": [
            "تامر حسني",
            "أحمد سعد",
            "محمد حماقي",
            "عمرو دياب"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%AA%D8%A7%D9%85%D8%B1_%D8%AD%D8%B3%D9%86%D9%8A",
              "quote": "غنّى تامر حسني «حلو المكان» لفيلم الفلوس (2019)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "eg-hamaki-ahla-haga-feeki",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «أحلى حاجة فيكي»؟",
          "brief": "«أحلى حاجة فيكي» من أشهر أغاني محمد حماقي التي حققت انتشاراً واسعاً عام 2006.",
          "subject": [
            "أحلى حاجة فيكي",
            "محمد حماقي"
          ],
          "options": [
            "محمد حماقي",
            "تامر حسني",
            "عمرو دياب",
            "أحمد سعد"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%85%D8%AD%D9%85%D8%AF_%D8%AD%D9%85%D8%A7%D9%82%D9%8A",
              "quote": "«أحلى حاجة فيكي» من أبرز أغاني محمد حماقي (2006)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "eg-hamaki-ya-sattar",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «يا ستار»؟",
          "brief": "«يا ستار» أغنية شهيرة لمحمد حماقي صدرت عام 2019 في ألبوم «كل يوم من ده».",
          "subject": [
            "يا ستار",
            "محمد حماقي"
          ],
          "options": [
            "محمد حماقي",
            "عمرو دياب",
            "تامر حسني",
            "بهاء سلطان"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%85%D8%AD%D9%85%D8%AF_%D8%AD%D9%85%D8%A7%D9%82%D9%8A",
              "quote": "أغنية «يا ستار» لمحمد حماقي من ألبوم «كل يوم من ده» (2019)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "eg-hamaki-adrenaline",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «أدرينالين»؟",
          "brief": "«أدرينالين» أغنية ترند صيفية لمحمد حماقي صدرت عام 2022.",
          "subject": [
            "أدرينالين",
            "محمد حماقي"
          ],
          "options": [
            "محمد حماقي",
            "تامر حسني",
            "ويجز",
            "أحمد سعد"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%85%D8%AD%D9%85%D8%AF_%D8%AD%D9%85%D8%A7%D9%82%D9%8A",
              "quote": "طرح محمد حماقي أغنية «أدرينالين» عام 2022."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "eg-mounir-el-leila-ya-samra",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «الليلة يا سمرا»؟",
          "brief": "«الليلة يا سمرا» من أشهر أغاني الكينج محمد منير.",
          "subject": [
            "الليلة يا سمرا",
            "محمد منير"
          ],
          "options": [
            "محمد منير",
            "عمرو دياب",
            "عبدالحليم حافظ",
            "بهاء سلطان"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%85%D8%AD%D9%85%D8%AF_%D9%85%D9%86%D9%8A%D8%B1",
              "quote": "«الليلة يا سمرا» من كلاسيكيات محمد منير الشهيرة."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "eg-mounir-shababeek",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «شبابيك»؟",
          "brief": "«شبابيك» من أشهر كلاسيكيات محمد منير في مطلع الثمانينيات.",
          "subject": [
            "شبابيك",
            "محمد منير"
          ],
          "options": [
            "محمد منير",
            "محمد عبدالوهاب",
            "عمرو دياب",
            "محمد حماقي"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%85%D8%AD%D9%85%D8%AF_%D9%85%D9%86%D9%8A%D8%B1",
              "quote": "ألبوم وأغنية «شبابيك» لمحمد منير (1981)."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "eg-ahmed-saad-eh-elyoum",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «إيه اليوم الحلو ده»؟",
          "brief": "«إيه اليوم الحلو ده» أغنية ترند مصرية شهيرة غنّاها أحمد سعد عام 2022.",
          "subject": [
            "إيه اليوم الحلو ده",
            "أحمد سعد"
          ],
          "options": [
            "أحمد سعد",
            "تامر حسني",
            "بهاء سلطان",
            "محمد حماقي"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A3%D8%AD%D9%85%D8%AF_%D8%B3%D8%B9%D8%AF",
              "quote": "طرح أحمد سعد أغنية «إيه اليوم الحلو ده» عام 2022."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "eg-ahmed-saad-wasa-wasa",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «وسّع وسّع»؟",
          "brief": "«وسّع وسّع» أغنية شعبية ترند أطلقها أحمد سعد عام 2022.",
          "subject": [
            "وسّع وسّع",
            "أحمد سعد"
          ],
          "options": [
            "أحمد سعد",
            "ويجز",
            "تامر حسني",
            "بهاء سلطان"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A3%D8%AD%D9%85%D8%AF_%D8%B3%D8%B9%D8%AF",
              "quote": "أغنية «وسّع وسّع» لأحمد سعد (2022)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "eg-wegz-elbakht",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «البخت»؟",
          "brief": "«البخت» أغنية راب مصرية تصدّرت الترند العربي عام 2022 من غناء ويجز.",
          "subject": [
            "البخت",
            "ويجز"
          ],
          "options": [
            "ويجز",
            "توليت",
            "مروان بابلو",
            "أحمد سعد"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%88%D9%8A%D8%AC%D8%B2",
              "quote": "أطلق مغني الراب المصري ويجز أغنية «البخت» عام 2022."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "eg-tul8te-habibi-leih",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «حبيبي ليه»؟",
          "brief": "«حبيبي ليه» أغنية مصرية تصدّرت الترند عام 2024 للمغني المقنّع توليت.",
          "subject": [
            "حبيبي ليه",
            "توليت"
          ],
          "options": [
            "توليت",
            "ويجز",
            "عمرو دياب",
            "محمد حماقي"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%AA%D9%88%D9%84%D9%8A%D8%AA",
              "quote": "تصدّر توليت القوائم بأغنية «حبيبي ليه» عام 2024."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "eg-bahaa-taala-adalaak",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «تعالى أدلعك»؟",
          "brief": "«تعالى أدلعك» أغنية شهيرة لبهاء سلطان صدرت عام 2021 وحققت انتشاراً كبيراً.",
          "subject": [
            "تعالى أدلعك",
            "بهاء سلطان"
          ],
          "options": [
            "بهاء سلطان",
            "أحمد سعد",
            "تامر حسني",
            "محمد منير"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A8%D9%87%D8%A7%D8%A1_%D8%B3%D9%84%D8%B7%D8%A7%D9%86",
              "quote": "طرح بهاء سلطان أغنية «تعالى أدلعك» عام 2021."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "eg-duet-abu-yousra-3daqqat",
          "variant": "duet-partner",
          "prompt": "مع مين غنّى «أبو» أغنية «3 دقات»؟",
          "brief": "أغنية «3 دقات» الشهيرة عام 2017 جمعت المغني «أبو» مع الفنانة يسرا.",
          "subject": [
            "3 دقات",
            "أبو",
            "يسرا"
          ],
          "options": [
            "يسرا",
            "شيرين عبدالوهاب",
            "أنغام",
            "روبي"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/3_%D8%AF%D9%82%D8%A7%D8%AA",
              "quote": "أغنية «3 دقات» غناء أبو بمشاركة الفنانة يسرا (2017)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "eg-omkalthoum-alf-leila",
          "variant": "song-to-artist",
          "prompt": "مين غنّت أغنية «ألف ليلة وليلة»؟",
          "brief": "«ألف ليلة وليلة» من أشهر روائع أم كلثوم من ألحان بليغ حمدي عام 1969.",
          "subject": [
            "ألف ليلة وليلة",
            "أم كلثوم"
          ],
          "options": [
            "أم كلثوم",
            "أنغام",
            "شيرين عبدالوهاب",
            "وردة"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A3%D9%84%D9%81_%D9%84%D9%8A%D9%84%D8%A9_%D9%88%D9%84%D9%8A%D9%84%D8%A9_(%D8%A3%D8%BA%D9%86%D9%8A%D8%A9)",
              "quote": "«ألف ليلة وليلة» أغنية لأم كلثوم من ألحان بليغ حمدي (1969)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "eg-halim-ahwak",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «أهواك»؟",
          "brief": "«أهواك» من أشهر أغاني العندليب عبدالحليم حافظ من ألحان محمد عبدالوهاب.",
          "subject": [
            "أهواك",
            "عبدالحليم حافظ"
          ],
          "options": [
            "عبدالحليم حافظ",
            "محمد منير",
            "عمرو دياب",
            "تامر حسني"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A3%D9%87%D9%88%D8%A7%D9%83_(%D8%A3%D8%BA%D9%86%D9%8A%D8%A9)",
              "quote": "«أهواك» أغنية شهيرة لعبدالحليم حافظ من ألحان محمد عبدالوهاب."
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
      "capacity": 120,
      "bank": [
        {
          "key": "tc-eg-sherine-ah-ya-leil",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية شيرين: «آه يا ...»",
          "brief": "«آه يا ليل» أشهر أغاني شيرين عبدالوهاب (2002).",
          "subject": [
            "آه يا ليل",
            "شيرين عبدالوهاب"
          ],
          "options": [
            "ليل",
            "قلب",
            "عين",
            "شوق"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B4%D9%8A%D8%B1%D9%8A%D9%86_%D8%B9%D8%A8%D8%AF_%D8%A7%D9%84%D9%88%D9%87%D8%A7%D8%A8",
              "quote": "«آه يا ليل» لشيرين عبدالوهاب (2002)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-eg-sherine-keda-ya-albi",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية شيرين: «كده يا ...»",
          "brief": "«كده يا قلبي» من أبرز أغاني شيرين عبدالوهاب.",
          "subject": [
            "كده يا قلبي",
            "شيرين عبدالوهاب"
          ],
          "options": [
            "قلبي",
            "عمري",
            "روحي",
            "عيني"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B4%D9%8A%D8%B1%D9%8A%D9%86_%D8%B9%D8%A8%D8%AF_%D8%A7%D9%84%D9%88%D9%87%D8%A7%D8%A8",
              "quote": "«كده يا قلبي» لشيرين عبدالوهاب."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-eg-angham-sidi-wesalak",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية أنغام: «سيدي ...»",
          "brief": "«سيدي وصالك» من أشهر أغاني أنغام (2001).",
          "subject": [
            "سيدي وصالك",
            "أنغام"
          ],
          "options": [
            "وصالك",
            "غرامك",
            "حنانك",
            "جمالك"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A3%D9%86%D8%BA%D8%A7%D9%85",
              "quote": "«سيدي وصالك» لأنغام (2001)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-eg-tamer-eish-beshooak",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية تامر حسني: «عيش ...»",
          "brief": "«عيش بشوقك» أغنية وألبوم لتامر حسني (2018).",
          "subject": [
            "عيش بشوقك",
            "تامر حسني"
          ],
          "options": [
            "بشوقك",
            "بحلمك",
            "بيومك",
            "بعمرك"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%AA%D8%A7%D9%85%D8%B1_%D8%AD%D8%B3%D9%86%D9%8A",
              "quote": "«عيش بشوقك» لتامر حسني (2018)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-eg-tamer-helw-elmakan",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية تامر حسني: «حلو ...»",
          "brief": "«حلو المكان» أغنية تامر حسني (2019).",
          "subject": [
            "حلو المكان",
            "تامر حسني"
          ],
          "options": [
            "المكان",
            "الكلام",
            "الزمان",
            "السهر"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%AA%D8%A7%D9%85%D8%B1_%D8%AD%D8%B3%D9%86%D9%8A",
              "quote": "«حلو المكان» لتامر حسني (2019)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-eg-hamaki-ahla-haga",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية محمد حماقي: «أحلى حاجة ...»",
          "brief": "«أحلى حاجة فيكي» أغنية محمد حماقي الشهيرة (2006).",
          "subject": [
            "أحلى حاجة فيكي",
            "محمد حماقي"
          ],
          "options": [
            "فيكي",
            "عندك",
            "بيكي",
            "معاكي"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%85%D8%AD%D9%85%D8%AF_%D8%AD%D9%85%D8%A7%D9%82%D9%8A",
              "quote": "«أحلى حاجة فيكي» لمحمد حماقي (2006)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-eg-hamaki-ya-sattar",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية محمد حماقي: «يا ...»",
          "brief": "«يا ستار» من أبرز أغاني محمد حماقي عام 2019.",
          "subject": [
            "يا ستار",
            "محمد حماقي"
          ],
          "options": [
            "ستار",
            "جبار",
            "غدار",
            "محتار"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%85%D8%AD%D9%85%D8%AF_%D8%AD%D9%85%D8%A7%D9%82%D9%8A",
              "quote": "«يا ستار» لمحمد حماقي (2019)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-eg-mounir-elleila-ya-samra",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية محمد منير: «الليلة يا ...»",
          "brief": "«الليلة يا سمرا» من أشهر أغاني محمد منير.",
          "subject": [
            "الليلة يا سمرا",
            "محمد منير"
          ],
          "options": [
            "سمرا",
            "قمرة",
            "حلوة",
            "نجمة"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%85%D8%AD%D9%85%D8%AF_%D9%85%D9%86%D9%8A%D8%B1",
              "quote": "«الليلة يا سمرا» لمحمد منير."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-eg-saad-eh-elyoum",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية أحمد سعد: «إيه اليوم الحلو ...»",
          "brief": "«إيه اليوم الحلو ده» أغنية أحمد سعد الشهيرة (2022).",
          "subject": [
            "إيه اليوم الحلو ده",
            "أحمد سعد"
          ],
          "options": [
            "ده",
            "بس",
            "كده",
            "يا ناس"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A3%D8%AD%D9%85%D8%AF_%D8%B3%D8%B9%D8%AF",
              "quote": "«إيه اليوم الحلو ده» لأحمد سعد (2022)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-eg-bahaa-taala-adalaak",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية بهاء سلطان: «تعالى ...»",
          "brief": "«تعالى أدلعك» أغنية بهاء سلطان الشهيرة (2021).",
          "subject": [
            "تعالى أدلعك",
            "بهاء سلطان"
          ],
          "options": [
            "أدلعك",
            "أصالحك",
            "أفرحك",
            "أسمعك"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A8%D9%87%D8%A7%D8%A1_%D8%B3%D9%84%D8%B7%D8%A7%D9%86",
              "quote": "«تعالى أدلعك» لبهاء سلطان (2021)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-eg-tul8te-habibi-leih",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية توليت: «حبيبي ...»",
          "brief": "«حبيبي ليه» من أنجح أغاني توليت عام 2024.",
          "subject": [
            "حبيبي ليه",
            "توليت"
          ],
          "options": [
            "ليه",
            "فين",
            "إزاي",
            "مين"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%AA%D9%88%D9%84%D9%8A%D8%AA",
              "quote": "«حبيبي ليه» لتوليت (2024)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-eg-abu-3-daqqat",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية أبو ويسرا: «3 ...»",
          "brief": "«3 دقات» أغنية أبو ويسرا الشهيرة عام 2017.",
          "subject": [
            "3 دقات",
            "أبو"
          ],
          "options": [
            "دقات",
            "كلمات",
            "ليالي",
            "خطوات"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/3_%D8%AF%D9%82%D8%A7%D8%AA",
              "quote": "«3 دقات» لأبو ويسرا (2017)."
            }
          ],
          "difficulty": "easy"
        }
      ]
    },
    {
      "familyKey": "release-year",
      "name": "سنة نزول الأغنية",
      "description": "سنة نزول أغنية أو ألبوم مشهور من الأغاني المصرية، على مسطرة سنوات. السنة لازم تكون ثابتة ومتفق عليها (أول إصدار، مو إعادة توزيع). بس الأغاني اللي لها ذكرى عند الناس: ضربة موسم أو أغنية مناسبة أو أغنية مسلسل.",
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
          "key": "song-year-by-ear",
          "name": "سنة الأغنية بصوتها",
          "brief": "تشتغل الأغنية نفسها، والفريق يخمّن سنة نزولها. السنة الأصلية مؤكدة من مصدر غير المتجر، والمحرك يكتب السؤال والجواب",
          "evidenceType": "audio",
          "closestSliderMode": "numeric-range",
          "prompt": "بأي سنة نزلت؟"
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
      "description": "موضع أغنية مشهورة من الأغاني المصرية على خط زمني بين أغنيتين أيقونيتين من نفس السكوب، بدون أي أرقام أو سنوات في السؤال: «وين تقع أغنية [X] بين [أغنية قديمة أيقونية] و[أغنية حديثة أيقونية]؟». المرساتان يعرفهما الكل ومتباعدتان بسنين كثيرة، وأغنية المطلوبة سنة نزولها ثابتة ومتفق عليها (أول إصدار، مو إعادة توزيع) وتقع بينهما بوضوح وبعيد عن منتصف الخط. ممنوع ذكر أي سنة أو رقم، وممنوع صياغة «قبل/بعد مباشرة»، وممنوع مرساتين بينهما أقل من 8 أغاني معروفة (D-134). السؤال: «وين تقع «X» بين «A» و«B»؟». بس الأغاني اللي لها ذكرى عند الناس.",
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
          "closestSliderMode": "between-anchors",
          "status": "paused",
          "pausedReason": "موقوف 2026-12-14: بنك «وين تقع على الخط؟» ما فيه مداخل لهالقالب، فكل دفعة تسحبه تنرفض بـ FAMILY_BANK_EXHAUSTED. يرجع لما ينكتب له بنك."
        }
      ],
      "capacity": 100,
      "bank": [
        {
          "key": "et-eg-tamally-maak-2000",
          "prompt": "وين تقع «تملي معاك» بين «نور العين» و«حبيبي ليه»؟",
          "brief": "صدرت أغنية «تملي معاك» لعمرو دياب عام 2000 بين «نور العين» (1996) و«حبيبي ليه» (2024).",
          "subject": [
            "تملي معاك",
            "عمرو دياب"
          ],
          "correctValue": 2000,
          "slider": {
            "mode": "between-anchors",
            "min": 1996,
            "max": 2024,
            "step": 1,
            "leftAnchor": "نور العين — عمرو دياب",
            "rightAnchor": "حبيبي ليه — توليت"
          },
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "quote": "صدرت أغنية «نور العين» لعمرو دياب عام 1996."
            },
            {
              "source": "youtube.com",
              "quote": "صدرت أغنية «حبيبي ليه» لتوليت عام 2024."
            },
            {
              "source": "ar.wikipedia.org",
              "quote": "صدرت أغنية «تملي معاك» لعمرو دياب عام 2000."
            }
          ],
          "difficulty": "easy",
          "variant": "between-songs"
        },
        {
          "key": "et-eg-ah-ya-leil-2002",
          "prompt": "وين تقع «آه يا ليل» بين «نور العين» و«حبيبي ليه»؟",
          "brief": "صدرت أغنية «آه يا ليل» لشيرين عام 2002 بين «نور العين» (1996) و«حبيبي ليه» (2024).",
          "subject": [
            "آه يا ليل",
            "شيرين"
          ],
          "correctValue": 2002,
          "slider": {
            "mode": "between-anchors",
            "min": 1996,
            "max": 2024,
            "step": 1,
            "leftAnchor": "نور العين — عمرو دياب",
            "rightAnchor": "حبيبي ليه — توليت"
          },
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "quote": "صدرت أغنية «نور العين» لعمرو دياب عام 1996."
            },
            {
              "source": "youtube.com",
              "quote": "صدرت أغنية «حبيبي ليه» لتوليت عام 2024."
            },
            {
              "source": "ar.wikipedia.org",
              "quote": "صدرت أغنية «آه يا ليل» لشيرين عبدالوهاب عام 2002."
            }
          ],
          "difficulty": "easy",
          "variant": "between-songs"
        },
        {
          "key": "et-eg-3daqqat-2017",
          "prompt": "وين تقع «3 دقات» بين «نور العين» و«حبيبي ليه»؟",
          "brief": "صدرت أغنية «3 دقات» لأبو ويسرا عام 2017 بين «نور العين» (1996) و«حبيبي ليه» (2024).",
          "subject": [
            "3 دقات",
            "أبو"
          ],
          "correctValue": 2017,
          "slider": {
            "mode": "between-anchors",
            "min": 1996,
            "max": 2024,
            "step": 1,
            "leftAnchor": "نور العين — عمرو دياب",
            "rightAnchor": "حبيبي ليه — توليت"
          },
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "quote": "صدرت أغنية «نور العين» لعمرو دياب عام 1996."
            },
            {
              "source": "youtube.com",
              "quote": "صدرت أغنية «حبيبي ليه» لتوليت عام 2024."
            },
            {
              "source": "ar.wikipedia.org",
              "quote": "صدرت أغنية «3 دقات» لأبو ويسرا عام 2017."
            }
          ],
          "difficulty": "easy",
          "variant": "between-songs"
        },
        {
          "key": "et-eg-elbakht-2022",
          "prompt": "وين تقع «البخت» بين «نور العين» و«حبيبي ليه»؟",
          "brief": "صدرت أغنية «البخت» لويجز عام 2022 بين «نور العين» (1996) و«حبيبي ليه» (2024).",
          "subject": [
            "البخت",
            "ويجز"
          ],
          "correctValue": 2022,
          "slider": {
            "mode": "between-anchors",
            "min": 1996,
            "max": 2024,
            "step": 1,
            "leftAnchor": "نور العين — عمرو دياب",
            "rightAnchor": "حبيبي ليه — توليت"
          },
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "quote": "صدرت أغنية «نور العين» لعمرو دياب عام 1996."
            },
            {
              "source": "youtube.com",
              "quote": "صدرت أغنية «حبيبي ليه» لتوليت عام 2024."
            },
            {
              "source": "ar.wikipedia.org",
              "quote": "صدرت أغنية «البخت» لويجز عام 2022."
            }
          ],
          "difficulty": "easy",
          "variant": "between-songs"
        },
        {
          "key": "et-eg-eh-elyoum-2022",
          "prompt": "وين تقع «إيه اليوم الحلو ده» بين «نور العين» و«حبيبي ليه»؟",
          "brief": "صدرت أغنية «إيه اليوم الحلو ده» لأحمد سعد عام 2022 بين «نور العين» (1996) و«حبيبي ليه» (2024).",
          "subject": [
            "إيه اليوم الحلو ده",
            "أحمد سعد"
          ],
          "correctValue": 2022,
          "slider": {
            "mode": "between-anchors",
            "min": 1996,
            "max": 2024,
            "step": 1,
            "leftAnchor": "نور العين — عمرو دياب",
            "rightAnchor": "حبيبي ليه — توليت"
          },
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "quote": "صدرت أغنية «نور العين» لعمرو دياب عام 1996."
            },
            {
              "source": "youtube.com",
              "quote": "صدرت أغنية «حبيبي ليه» لتوليت عام 2024."
            },
            {
              "source": "ar.wikipedia.org",
              "quote": "صدرت أغنية «إيه اليوم الحلو ده» لأحمد سعد عام 2022."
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
      "description": "رقم من حياة فنان مشهور يتخمّن على المسطرة (عمر عبدالحليم لما توفى (47)، أو كم سنة غنّت أم كلثوم). الرقم ثابت وموثّق، ومو عدد مشاهدات أو مبيعات أو متابعين.",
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
      "description": "مقطع شهير من أغنية مصرية معروفة (مطلع «تملّي معاك» أو «نور العين»، أو آهة من وصلة طرب)، مدته 3–8 ثوانٍ، ويقلّد اللاعبون نفس البارت بالتسجيل ويحكم الذكاء الاصطناعي الأقرب للحن والنبرة والكلمات (0–100%). البارت لازم يكون أيقوني ومعروف عند الكل (غالبًا الكورس، لأن معاينة الأغنية 30 ثانية من وسطها)، ومو مقطع طويل من الكلمات. المحرك يجيب المقطع بنفسه: يدوّر الأغنية في iTunes، ويسمع المعاينة ويحدد مكان البارت، ويقصّه. بس المقاطع اللي يعرفها الكل، وصوت المغني لحاله وواضح.",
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
      "description": "صورة حقيقية لـفنان مصري مشهور، واللاعب يقول اسمه. الصورة بدون أي كتابة تذكر اسمه (لا غلاف ألبوم ولا لافتة حفلة فيها الاسم). الفنانون في السكوب: أم كلثوم، عبدالحليم حافظ، محمد عبدالوهاب، عمرو دياب، محمد منير، محمد حماقي، شيرين، أنغام، تامر حسني. بس الفنانين اللي وجههم معروف لأي سعودي، وصورة قريبة وواضحة للوجه.",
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
      "description": "أغنية مصرية من فنانين اختارهم المالك، يعرفها المتابع من أول ثواني منها. المحرك يجيب قائمة أغاني حقيقية لهؤلاء الفنانين من المتجر (iTunes)، والنموذج يختار منها بس، والمقطع يُقص من نفس التسجيل (أقصاه 15 ثانية)، والمزاد يحدد كم ثانية تنسمع. قبل المزاد يظهر تلميح واحد بس (الفنان أو سنة الإصدار أو الألبوم أو الحقبة للكلاسيك) وما يكشف اسم الأغنية. الأغاني أربع شرائح: ترند (من 2024)، نجوم الصف الأول (من 2015)، شهرة وسط (من 2015)، وكلاسيك أيقوني (بلا حد سنة، ونصيبه 1% بس لأن الكلاسيكيات مكانها سكوب «زمن الطيبين»، قرار المالك 2026-12-10). التسجيل الأصلي فقط؛ لا ريمكس ولا كوفر ولا لايف. بس الأغاني المشهورة اللي مقدمتها واضحة ومختلفة من أول ثانيتين. ممنوع مقدمة هادية أو كلام أو صوت جمهور.",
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
      "capacity": 150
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
      "description": "بطاقة نصية يرسمها المحرك (D-140): سطر مشهور من أغنية مصرية وكلمة وحدة منه مخفية، واللاعب يكتبها. السؤال `prompt` هو «وش الكلمة الناقصة؟» ويطلع عنوان مثل كل أسئلة القنبلة، والسطر في `cardText` والكلمة المخفية مكتوبة ____ مرة وحدة، والبطاقة ما فيها غير السطر. الحد (D-141): سطر واحد من الأغنية حتى 6 كلمات مع الفراغ، ما يدخل في السطر اللي بعده. الكلمة المخفية كلمة وحدة ما لها بديل يركب على المعنى والقافية والوزن، وما تكون أبدًا من اسم الأغنية. النص من البنك بس، حرفيًا: ممنوع سطر من الذاكرة. والإجابات المقبولة الكلمة كما تنغنّى وكتاباتها (ة/ه، ى/ي، الهمزات)، بلا مرادفات.",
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
          "key": "tamly-maak-tendahlak",
          "variant": "missing-word",
          "brief": "«تملي معاك» (عمرو دياب). نص البطاقة (cardText) حرفيًا: «تملي عنيا ____». والجواب «تندهلك». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "تملي معاك",
            "عمرو دياب"
          ],
          "readings": [
            {
              "source": "Karafun",
              "url": "https://www.karafun.com/karaoke/amr-diab/tamly-maak/",
              "quote": "تملي عينيا تندهلك"
            },
            {
              "source": "lyricstranslate.com",
              "url": "https://lyricstranslate.com/en/Amr-Diab-Tamally-Maak-lyrics.html",
              "quote": "تملي عنيا تندهلك"
            }
          ],
          "accepted": [
            "تندهلك",
            "تندهالك"
          ],
          "difficulty": "medium"
        },
        {
          "key": "ali-sotak-momkena",
          "variant": "missing-word",
          "brief": "«علي صوتك بالغنا» (محمد منير). نص البطاقة (cardText) حرفيًا: «لسه الأغاني ____». والجواب «ممكنة». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "علي صوتك بالغنا",
            "محمد منير"
          ],
          "readings": [
            {
              "source": "arz.wikipedia.org",
              "url": "https://arz.wikipedia.org/wiki/%D8%B9%D9%84%D9%89_%D8%B5%D9%88%D8%AA%D9%83_%D8%A8%D8%A7%D9%84%D8%BA%D9%86%D8%A7_%D9%84%D8%B3%D9%87_%D8%A7%D9%84%D8%A3%D8%BA%D8%A7%D9%86%D9%89_%D9%85%D9%85%D9%83%D9%86%D9%87",
              "quote": "لسه الأغانى ممكنه"
            },
            {
              "source": "aghanilyrics.com",
              "url": "https://aghanilyrics.com/songlyrics.php?lyrics=21722&ar=%D9%83%D9%84%D9%85%D8%A7%D8%AA-%D8%A7%D8%BA%D9%86%D9%8A%D8%A9-%D8%B9%D9%84%D9%8A-%D8%B5%D9%88%D8%AA%D9%83-%D8%A8%D8%A7%D9%84%D8%BA%D9%86%D8%A7-%D9%85%D8%AD%D9%85%D8%AF-%D9%85%D9%86%D9%8A%D8%B1",
              "quote": "لسه الأغاني ممكنة"
            }
          ],
          "accepted": [
            "ممكنة"
          ],
          "difficulty": "easy"
        },
        {
          "key": "mashaer-mosafer",
          "variant": "missing-word",
          "brief": "«مشاعر» (شيرين عبدالوهاب). نص البطاقة (cardText) حرفيًا: «مشاعر تشاور تودع ____». والجواب «مسافر». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "مشاعر",
            "شيرين عبدالوهاب"
          ],
          "readings": [
            {
              "source": "kalemat.app",
              "url": "https://kalemat.app/lyrics/%D9%85%D8%B4%D8%A7%D8%B9%D8%B1-%D8%B4%D9%8A%D8%B1%D9%8A%D9%86-%D8%B9%D8%A8%D8%AF-%D8%A7%D9%84%D9%88%D9%87%D8%A7%D8%A8/",
              "quote": "مشاعر.. تشاور تودع مسافر"
            },
            {
              "source": "kalimat.anghami.com",
              "url": "https://kalimat.anghami.com/lyrics/2767776",
              "quote": "مشاعر.. تشاور تودع مسافر"
            }
          ],
          "accepted": [
            "مسافر"
          ],
          "difficulty": "easy"
        },
        {
          "key": "oum-ouaf-betkalemni",
          "variant": "missing-word",
          "brief": "«قوم أقف» (بهاء سلطان). نص البطاقة (cardText) حرفيًا: «قوم أقف وإنت ____». والجواب «بتكلمني». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "قوم أقف",
            "بهاء سلطان"
          ],
          "readings": [
            {
              "source": "kalimat.anghami.com",
              "url": "https://kalimat.anghami.com/lyrics/117260",
              "quote": "قوم أقف وإنت بتكلمني"
            },
            {
              "source": "youtube.com",
              "url": "https://www.youtube.com/watch?v=zAfkdH-nocw",
              "quote": "قوم أقف وانت بتكلمني"
            }
          ],
          "accepted": [
            "بتكلمني"
          ],
          "difficulty": "easy"
        },
        {
          "key": "osad-einy-boad",
          "variant": "missing-word",
          "brief": "«قصاد عيني» (عمرو دياب). نص البطاقة (cardText) حرفيًا: «بينا معاد لو إحنا ____». والجواب «بعاد». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "قصاد عيني",
            "عمرو دياب"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "url": "https://www.youtube.com/watch?v=K6gFu4f-Qes",
              "quote": "وبينا معاد لو إحنا بعاد"
            },
            {
              "source": "letras.com",
              "url": "https://www.letras.com/amr-diab/597717/",
              "quote": "وبيننا معاد لو إحنا بعاد"
            }
          ],
          "accepted": [
            "بعاد"
          ],
          "difficulty": "medium"
        },
        {
          "key": "eg-tul8te-habibi-leih-saal",
          "variant": "missing-word",
          "cardText": "وحشاني ليه ما كنتي معايا ____",
          "brief": "«حبيبي ليه» (توليت). نص البطاقة (cardText) حرفيًا: «وحشاني ليه ما كنتي معايا ____». والجواب «ثواني». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "حبيبي ليه",
            "توليت"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "وحشاني ليه؟ ما كنتي معايا دي ثواني"
            },
            {
              "source": "anghami.com",
              "quote": "وحشاني ليه ما كنتي معايا دي ثواني — توليت (حبيبي ليه)"
            }
          ],
          "accepted": [
            "ثواني",
            "دي ثواني"
          ],
          "difficulty": "easy"
        },
        {
          "key": "eg-tul8te-matigi-shams",
          "variant": "missing-word",
          "cardText": "حبي زي الشمس وإنتِ ____ بالليل",
          "brief": "«ما تيجي أعدي عليكي» (توليت). نص البطاقة (cardText) حرفيًا: «حبي زي الشمس وإنتِ ____ بالليل». والجواب «القمر». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "ما تيجي أعدي عليكي",
            "توليت"
          ],
          "readings": [
            {
              "source": "azlyrics.com",
              "quote": "حبي زي الشمس وإنتِ القمر بالليل"
            },
            {
              "source": "elteeta.com",
              "quote": "حبي زي الشمس وإنتِ القمر بالليل — توليت"
            }
          ],
          "accepted": [
            "القمر"
          ],
          "difficulty": "easy"
        },
        {
          "key": "eg-wegz-elbakht-jiddi",
          "variant": "missing-word",
          "cardText": "عيني منها بشكل ____",
          "brief": "«البخت» (ويجز). نص البطاقة (cardText) حرفيًا: «عيني منها بشكل ____». والجواب «جدي». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "البخت",
            "ويجز"
          ],
          "readings": [
            {
              "source": "aghanilyrics.com",
              "quote": "عيني منها بشكل جدي"
            },
            {
              "source": "smule.com",
              "quote": "عيني منها بشكل جدي — ويجز (البخت)"
            }
          ],
          "accepted": [
            "جدي"
          ],
          "difficulty": "easy"
        },
        {
          "key": "eg-saad-eh-elyoum-nas",
          "variant": "missing-word",
          "cardText": "إيه اليوم الحلو ده وإيه ____",
          "brief": "«إيه اليوم الحلو ده» (أحمد سعد). نص البطاقة (cardText) حرفيًا: «إيه اليوم الحلو ده وإيه ____». والجواب «الناس الحلوة دي». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "إيه اليوم الحلو ده",
            "أحمد سعد"
          ],
          "readings": [
            {
              "source": "anghami.com",
              "quote": "إيه اليوم الحلو ده؟ وإيه الناس الحلوة دي؟"
            },
            {
              "source": "wneen.com",
              "quote": "إيه اليوم الحلو ده وإيه الناس الحلوة دي — أحمد سعد"
            }
          ],
          "accepted": [
            "الناس الحلوة دي",
            "الناس الحلوة"
          ],
          "difficulty": "easy"
        },
        {
          "key": "eg-hamaki-ya-sattar-nar",
          "variant": "missing-word",
          "cardText": "يا ستار قلبي ولع ____",
          "brief": "«يا ستار» (محمد حماقي). نص البطاقة (cardText) حرفيًا: «يا ستار قلبي ولع ____». والجواب «نار». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "يا ستار",
            "محمد حماقي"
          ],
          "readings": [
            {
              "source": "aghanylyrics.com",
              "quote": "يا ستار قلبي ولع نار ده أنا عيني منك"
            },
            {
              "source": "youtube.com",
              "quote": "يا ستار قلبي ولع نار — محمد حماقي"
            }
          ],
          "accepted": [
            "نار"
          ],
          "difficulty": "easy"
        },
        {
          "key": "eg-tamer-helw-zaman",
          "variant": "missing-word",
          "cardText": "حلو المكان يا صحاب ____",
          "brief": "«حلو المكان» (تامر حسني). نص البطاقة (cardText) حرفيًا: «حلو المكان يا صحاب ____». والجواب «زمان». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "حلو المكان",
            "تامر حسني"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "حلو المكان .. ياصحاب زمان"
            },
            {
              "source": "anghami.com",
              "quote": "حلو المكان يا صحاب زمان — تامر حسني"
            }
          ],
          "accepted": [
            "زمان"
          ],
          "difficulty": "easy"
        }
      ],
      "capacity": 5
    },
    {
      "familyKey": "lyric-to-song",
      "name": "اسم الأغنية أو الفنان",
      "description": "بطاقة نصية يرسمها المحرك (D-140): 4 كلمات أو أقل مشهورة من أغنية مصرية، واللاعب يكتب اسم الأغنية. السؤال `prompt` هو «وش اسم الأغنية؟» ويطلع عنوان، والكلمات في `cardText` بلا علامات تنصيص ولا سؤال، والبطاقة ما فيها غيرها. الحد (D-141): 4 كلمات معروضة، وما فيها اسم الأغنية ولا أي إجابة مقبولة. النص من البنك بس، حرفيًا: ممنوع كلمات من الذاكرة. والإجابات المقبولة الاسم كما يكتبه الجمهور وكتاباته المنتشرة والاسم اللاتيني لو معروف (D-102، D-124).",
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
          "key": "tamly-maak-kon",
          "variant": "name-the-song",
          "brief": "«تملي معاك» (عمرو دياب). نص البطاقة (cardText) حرفيًا: «ولو حواليا كل الكون». والجواب «تملي معاك». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "تملي معاك",
            "عمرو دياب"
          ],
          "readings": [
            {
              "source": "Karafun",
              "url": "https://www.karafun.com/karaoke/amr-diab/tamly-maak/",
              "quote": "ولو حوليا كل الكون"
            },
            {
              "source": "lyricstranslate.com",
              "url": "https://lyricstranslate.com/en/Amr-Diab-Tamally-Maak-lyrics.html",
              "quote": "ولو حواليا كل الكون"
            }
          ],
          "accepted": [
            "تملي معاك",
            "تملي معك",
            "Tamally Maak"
          ],
          "difficulty": "medium"
        },
        {
          "key": "nour-el-ain-khayali",
          "variant": "name-the-song",
          "brief": "«نور العين» (عمرو دياب). نص البطاقة (cardText) حرفيًا: «يا ساكن خيالي». والجواب «نور العين». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "نور العين",
            "عمرو دياب"
          ],
          "readings": [
            {
              "source": "Karafun",
              "url": "https://www.karafun.com/karaoke/amr-diab/nour-el-ain/",
              "quote": "يا ساكن خيالي"
            },
            {
              "source": "lyricstranslate.com",
              "url": "https://lyricstranslate.com/en/amr-diab-%D9%86%D9%88%D8%B1-%D8%A7%D9%84%D8%B9%D9%8A%D9%86-nour-el-ein-lyrics.html",
              "quote": "يا ساكن خيالي"
            }
          ],
          "accepted": [
            "نور العين",
            "Nour El Ain"
          ],
          "difficulty": "medium"
        },
        {
          "key": "ma-balash-tegheeb",
          "variant": "name-the-song",
          "brief": "«ما بلاش» (محمد حماقي). نص البطاقة (cardText) حرفيًا: «تغيب عنا تاني». والجواب «ما بلاش». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "ما بلاش",
            "محمد حماقي"
          ],
          "readings": [
            {
              "source": "lyrtran.com",
              "url": "https://www.lyrtran.com/Ma-balaash--id-15558",
              "quote": "مابلاش تغيب عنا تاني"
            },
            {
              "source": "aghanylyrics.com",
              "url": "https://aghanylyrics.com/m/%D8%A3%D8%BA%D9%86%D9%8A%D8%A9-%D9%85%D8%A7-%D8%A8%D9%84%D8%A7%D8%B4",
              "quote": "مابلاش تغيب عنا تاني"
            }
          ],
          "accepted": [
            "ما بلاش",
            "مابلاش",
            "Ma Balash"
          ],
          "difficulty": "easy"
        },
        {
          "key": "sidi-wesalak-hanini",
          "variant": "name-the-song",
          "brief": "«سيدي وصالك» (أنغام). نص البطاقة (cardText) حرفيًا: «زاد عليا حنيني». والجواب «سيدي وصالك». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "سيدي وصالك",
            "أنغام"
          ],
          "readings": [
            {
              "source": "kalimat.anghami.com",
              "url": "https://kalimat.anghami.com/lyrics/102825",
              "quote": "زاد عليا حنيني"
            },
            {
              "source": "youtube.com",
              "url": "https://www.youtube.com/watch?v=I1bSXT1Xh5c",
              "quote": "سيدي وصالك زاد عليّ حنيني"
            }
          ],
          "accepted": [
            "سيدي وصالك",
            "Sidi Wesalak"
          ],
          "difficulty": "medium"
        },
        {
          "key": "dari-ya-alby-makshouf",
          "variant": "name-the-song",
          "brief": "«داري يا قلبي» (حمزة نمرة). نص البطاقة (cardText) حرفيًا: «قصاد الناس حزننا مكشوف». والجواب «داري يا قلبي». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "داري يا قلبي",
            "حمزة نمرة"
          ],
          "readings": [
            {
              "source": "arabicmusiclibrary.com",
              "url": "https://arabicmusiclibrary.com/ar/product/dari-ya-aalbi/",
              "quote": "قصاد الناس حزننا مكشوف"
            },
            {
              "source": "kalimataghani.com",
              "url": "https://www.kalimataghani.com/%D8%A7%D9%84%D9%85%D8%B7%D8%B1%D8%A8%D9%8A%D9%86/%D8%AD/%D8%AD%D9%85%D8%B2%D8%A9-%D9%86%D9%85%D8%B1%D8%A9/%D8%AF%D8%A7%D8%B1%D9%8A-%D9%8A%D8%A7-%D9%82%D9%84%D8%A8%D9%8A",
              "quote": "قصاد الناس حزننا مكشوف"
            }
          ],
          "accepted": [
            "داري يا قلبي",
            "Dari Ya Alby",
            "Dari Ya Qalbi"
          ],
          "difficulty": "easy"
        },
        {
          "key": "eesh-beshouak-zoak",
          "variant": "name-the-song",
          "brief": "«عيش بشوقك» (تامر حسني). نص البطاقة (cardText) حرفيًا: «ودماغك إملاها على ذوقك». والجواب «عيش بشوقك». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "عيش بشوقك",
            "تامر حسني"
          ],
          "readings": [
            {
              "source": "fnanen.com",
              "url": "https://fnanen.com/klmat/alaghany/t/tamr-7sny/3ysh-bsho8k.html?arabic=%D8%B9%D9%8A%D8%B4%20%D8%A8%D8%B4%D9%88%D9%82%D9%83",
              "quote": "وبشوقك عيش بشوقك.. ودماغك إملاها على ذوقك"
            },
            {
              "source": "smule.com",
              "url": "https://www.smule.com/song/%D8%AA%D8%A7%D9%85%D8%B1-%D8%AD%D8%B3%D9%86%D9%89-%D8%B9%D9%8A%D8%B4-%D8%A8%D8%B4%D9%88%D9%82%D9%83-%D8%A7%D9%84%D8%A3%D8%B5%D9%84%D9%8A%D8%A9-%D8%A8%D8%AC%D9%88%D8%AF%D8%A9-%D8%B9%D8%A7%D9%84%D9%8A%D8%A9-karaoke-lyrics/21100027_21100027/arrangement",
              "quote": "وبشوقك عيش بشوقك.. ودماغك إملاها على ذوقك"
            }
          ],
          "accepted": [
            "عيش بشوقك",
            "Eish Beshoak",
            "Eesh Beshouak"
          ],
          "difficulty": "medium"
        },
        {
          "key": "eg-tul8te-hossini-majanin",
          "variant": "name-the-song",
          "cardText": "أفلام زي الأغاني",
          "brief": "«حسيني» (توليت). نص البطاقة (cardText) حرفيًا: «أفلام زي الأغاني». والجواب «حسيني». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "حسيني",
            "توليت"
          ],
          "readings": [
            {
              "source": "altkia.com",
              "quote": "أفلام زي الأغاني بتملى كل الحياة"
            },
            {
              "source": "youtube.com",
              "quote": "أفلام زي الأغاني بتملى كل الحياة — توليت (حسيني)"
            }
          ],
          "accepted": [
            "حسيني"
          ],
          "difficulty": "medium"
        },
        {
          "key": "eg-saad-wasa-youmein",
          "variant": "name-the-song",
          "cardText": "عملته أنا في يومين",
          "brief": "«وسّع وسّع» (أحمد سعد). نص البطاقة (cardText) حرفيًا: «عملته أنا في يومين». والجواب «وسّع وسّع». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "وسّع وسّع",
            "أحمد سعد"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "ده اللي عملته في حياتك عملته انا في يومين"
            },
            {
              "source": "lyrics-arabic.com",
              "quote": "عملته انا في يومين — أحمد سعد (وسّع وسّع)"
            }
          ],
          "accepted": [
            "وسع وسع"
          ],
          "difficulty": "easy"
        },
        {
          "key": "eg-abu-3daqqat-arousa",
          "variant": "name-the-song",
          "cardText": "كنت فاكرها عروسة البحر",
          "brief": "«3 دقات» (أبو ويسرا). نص البطاقة (cardText) حرفيًا: «كنت فاكرها عروسة البحر». والجواب «3 دقات». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "3 دقات",
            "أبو"
          ],
          "readings": [
            {
              "source": "wneen.com",
              "quote": "فجأة لقيتها وكنت فاكرها عروسة البحر"
            },
            {
              "source": "words0.com",
              "quote": "كنت فاكرها عروسة البحر — أبو ويسرا (3 دقات)"
            }
          ],
          "accepted": [
            "3 دقات",
            "ثلاث دقات",
            "تلات دقات"
          ],
          "difficulty": "easy"
        },
        {
          "key": "eg-sherine-ah-ya-leil-anani",
          "variant": "name-the-song",
          "cardText": "إبعد واهجر يا أناني",
          "brief": "«آه يا ليل» (شيرين). نص البطاقة (cardText) حرفيًا: «إبعد واهجر يا أناني». والجواب «آه يا ليل». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "آه يا ليل",
            "شيرين"
          ],
          "readings": [
            {
              "source": "konouz.com",
              "quote": "إبعد واهجر يا أناني .. وأنا عارفة هترجع تاني"
            },
            {
              "source": "anghami.com",
              "quote": "إبعد واهجر يا أناني — شيرين (آه يا ليل)"
            }
          ],
          "accepted": [
            "آه يا ليل"
          ],
          "difficulty": "easy"
        },
        {
          "key": "eg-sherine-keda-hetta",
          "variant": "name-the-song",
          "cardText": "مش فاضلي غير جروح",
          "brief": "«كده يا قلبي» (شيرين). نص البطاقة (cardText) حرفيًا: «مش فاضلي غير جروح». والجواب «كده يا قلبي». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "كده يا قلبي",
            "شيرين"
          ],
          "readings": [
            {
              "source": "altkia.com",
              "quote": "مش فاضلي مني غير حبة جروح"
            },
            {
              "source": "i7lm.com",
              "quote": "مش فاضلي مني غير حبة جروح — شيرين (كده يا قلبي)"
            }
          ],
          "accepted": [
            "كده يا قلبي"
          ],
          "difficulty": "medium"
        },
        {
          "key": "eg-bahaa-taala-khisamna",
          "variant": "name-the-song",
          "cardText": "طوّل خصامنا زلزلني",
          "brief": "«تعالى أدلعك» (بهاء سلطان). نص البطاقة (cardText) حرفيًا: «طوّل خصامنا زلزلني». والجواب «تعالى أدلعك». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "تعالى أدلعك",
            "بهاء سلطان"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "ده انت فوق دماغي وحقك عليا طوّل خصامنا زلزلني"
            },
            {
              "source": "altreeq.com",
              "quote": "طوّل خصامنا زلزلني — بهاء سلطان (تعالى أدلعك)"
            }
          ],
          "accepted": [
            "تعالى أدلعك"
          ],
          "difficulty": "easy"
        }
      ],
      "capacity": 6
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
      "familyKey": "song-film",
      "name": "أغنية أي فيلم؟",
      "description": "أغنية مشهورة طلعت في فيلم، واللاعب يختار الفيلم. السؤال وجوابه من bank بالحرف (content-sources/music/egyptian-music/song-film.json).",
      "playerSolve": "الأغنية ترجّع لك المشهد.",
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
          "key": "song-film",
          "name": "أغنية أي فيلم؟",
          "brief": "The film a famous song was sung in or made for.",
          "evidenceType": "none",
          "capacity": 12
        }
      ],
      "capacity": 12,
      "bank": [
        {
          "key": "egyptian-music-song-film-el-ghazala-rayqa",
          "variant": "song-film",
          "difficulty": "easy",
          "brief": "«الغزالة رايقة» لـمحمد أسامة هي أغنية فيلم «من أجل زيكو».",
          "subject": [
            "الغزالة رايقة",
            "محمد أسامة"
          ],
          "prompt": "«الغزالة رايقة» أغنية أي فيلم؟",
          "options": [
            "من أجل زيكو",
            "وقفة رجالة",
            "بعد الشر",
            "مش أنا"
          ],
          "reasons": [
            "فيلم كوميدي من نفس الفترة",
            "فيلم كوميدي طلعت منه أغنية ضاربة",
            "فيلم من نفس الفترة بأغنية ضاربة"
          ],
          "readings": [
            {
              "source": "sollywood.com.sa",
              "url": "https://sollywood.com.sa/?p=47694",
              "quote": "لأغنية «الغزالة رايقة» من فيلم «من أجل زيكو»"
            },
            {
              "source": "emaratalyoum.com",
              "url": "https://www.emaratalyoum.com/life/celebrities/2022-01-04-1.1581972",
              "quote": "حققت أغنية \"الغزالة رايقة\" الأغنية الدعائية لفيلم \"من أجل زيكو\" نجاحا كبيرا"
            }
          ]
        },
        {
          "key": "egyptian-music-song-film-satalana",
          "variant": "song-film",
          "difficulty": "easy",
          "brief": "«سطلانة» لـعبدالباسط حمودة هي أغنية فيلم «بعد الشر».",
          "subject": [
            "سطلانة",
            "عبدالباسط حمودة"
          ],
          "prompt": "«سطلانة» أغنية أي فيلم؟",
          "options": [
            "بعد الشر",
            "الحريفة",
            "مرعي البريمو",
            "بيت الروبي"
          ],
          "reasons": [
            "فيلم من نفس الفترة بأغاني شعبية",
            "فيلم كوميدي من نفس الفترة",
            "فيلم كوميدي من نفس الفترة"
          ],
          "readings": [
            {
              "source": "almalnews.com",
              "url": "https://almalnews.com/1556754/",
              "quote": "مثل أغنية \" سطلانة\" من فيلم علي ربيع\" بعد الشر\""
            }
          ]
        },
        {
          "key": "egyptian-music-song-film-ali-sotak",
          "variant": "song-film",
          "difficulty": "medium",
          "brief": "«علّي صوتك بالغنا» لـمحمد منير هي أغنية فيلم «المصير».",
          "subject": [
            "علّي صوتك بالغنا",
            "محمد منير"
          ],
          "prompt": "«علّي صوتك بالغنا» أغنية أي فيلم؟",
          "options": [
            "المصير",
            "حدوتة مصرية",
            "اليوم السادس",
            "المهاجر"
          ],
          "reasons": [
            "فيلم ليوسف شاهين غنى له محمد منير",
            "فيلم ليوسف شاهين مثّل فيه محمد منير",
            "فيلم تاريخي ليوسف شاهين"
          ],
          "readings": [
            {
              "source": "asharq.com",
              "url": "https://asharq.com/art/206974/%D9%85%D8%AD%D9%85%D8%AF-%D9%85%D9%86%D9%8A%D8%B1-%D9%81%D9%8A-13-%D9%81%D9%8A%D9%84%D9%85%D8%A7-%D9%83%D9%8A%D9%81-%D8%A3%D8%B5%D8%A8%D8%AD-%D8%B5%D9%88%D8%AA-%D9%8A%D9%88%D8%B3%D9%81-%D8%B4%D8%A7%D9%87%D9%8A%D9%86-%D9%81%D9%8A-%D8%A7%D9%84%D8%B3%D9%8A%D9%86%D9%85%D8%A7/",
              "quote": "وقدم منير في \"المصير\" 3 أغنيات، هي \"جمر الهوى\"، و\"يا ربنا\"، و\"علّي صوتك بالغنا\""
            }
          ]
        },
        {
          "key": "egyptian-music-song-film-gana-el-hawa",
          "variant": "song-film",
          "difficulty": "medium",
          "brief": "«جانا الهوى» لـعبدالحليم حافظ هي أغنية فيلم «أبي فوق الشجرة».",
          "subject": [
            "جانا الهوى",
            "عبدالحليم حافظ"
          ],
          "prompt": "«جانا الهوى» أغنية أي فيلم؟",
          "options": [
            "أبي فوق الشجرة",
            "معبودة الجماهير",
            "الخطايا",
            "يوم من عمري"
          ],
          "reasons": [
            "فيلم ثاني لعبدالحليم من الستينات",
            "فيلم ثاني لعبدالحليم",
            "فيلم ثاني لعبدالحليم"
          ],
          "readings": [
            {
              "source": "ويكيبيديا",
              "url": "https://ar.wikipedia.org/wiki/أبي_فوق_الشجرة",
              "quote": "في هذا الفيلم غنى عبد الحليم حافظ خمس أغان هي قاضي البلاج والهوا هوايا، ويا خلى القلب، وجانا الهوى جانا"
            }
          ]
        },
        {
          "key": "egyptian-music-song-film-haga-ghariba",
          "variant": "song-film",
          "difficulty": "medium",
          "brief": "«حاجة غريبة» لـعبدالحليم حافظ وشادية هي أغنية فيلم «معبودة الجماهير».",
          "subject": [
            "حاجة غريبة",
            "عبدالحليم حافظ وشادية"
          ],
          "prompt": "«حاجة غريبة» أغنية أي فيلم؟",
          "options": [
            "معبودة الجماهير",
            "لحن الوفاء",
            "دليلة",
            "شارع الحب"
          ],
          "reasons": [
            "فيلم ثاني جمع عبدالحليم وشادية",
            "فيلم ثاني جمع عبدالحليم وشادية",
            "فيلم غنائي لعبدالحليم"
          ],
          "readings": [
            {
              "source": "ويكيبيديا",
              "url": "https://ar.wikipedia.org/wiki/معبودة_الجماهير",
              "quote": "حاجة غريبة غناء عبد الحليم حافظ وشادية تأليف حسين السيد، ألحان منير مراد"
            }
          ]
        },
        {
          "key": "egyptian-music-song-film-ahwak",
          "variant": "song-film",
          "difficulty": "hard",
          "brief": "«أهواك» لـعبدالحليم حافظ هي أغنية فيلم «بنات اليوم».",
          "subject": [
            "أهواك",
            "عبدالحليم حافظ"
          ],
          "prompt": "«أهواك» أغنية أي فيلم؟",
          "options": [
            "بنات اليوم",
            "الوسادة الخالية",
            "أيام وليالي",
            "ليالي الحب"
          ],
          "reasons": [
            "فيلم لعبدالحليم من نفس السنة",
            "فيلم لعبدالحليم من الخمسينات",
            "فيلم لعبدالحليم من الخمسينات"
          ],
          "readings": [
            {
              "source": "ويكيبيديا",
              "url": "https://ar.wikipedia.org/wiki/بنات_اليوم_(فيلم)",
              "quote": "أهواك تأليف حسين السيد، ألحان محمد عبد الوهاب"
            }
          ]
        },
        {
          "key": "egyptian-music-song-film-betlomony-leih",
          "variant": "song-film",
          "difficulty": "hard",
          "brief": "«بتلوموني ليه» لـعبدالحليم حافظ هي أغنية فيلم «حكاية حب».",
          "subject": [
            "بتلوموني ليه",
            "عبدالحليم حافظ"
          ],
          "prompt": "«بتلوموني ليه» أغنية أي فيلم؟",
          "options": [
            "حكاية حب",
            "شارع الحب",
            "البنات والصيف",
            "الخطايا"
          ],
          "reasons": [
            "فيلم لعبدالحليم من نفس الفترة",
            "فيلم لعبدالحليم من نفس الفترة",
            "فيلم مشهور لعبدالحليم"
          ],
          "readings": [
            {
              "source": "ويكيبيديا",
              "url": "https://ar.wikipedia.org/wiki/حكاية_حب_(فيلم)",
              "quote": "بتلوموني ليه كمال الطويل مرسي جميل عزيز"
            }
          ]
        },
        {
          "key": "egyptian-music-song-film-ya-wad-ya-teel",
          "variant": "song-film",
          "difficulty": "easy",
          "brief": "«يا واد يا تقيل» لـسعاد حسني هي أغنية فيلم «خلي بالك من زوزو».",
          "subject": [
            "يا واد يا تقيل",
            "سعاد حسني"
          ],
          "prompt": "«يا واد يا تقيل» أغنية أي فيلم؟",
          "options": [
            "خلي بالك من زوزو",
            "أميرة حبي أنا",
            "صغيرة على الحب",
            "الكرنك"
          ],
          "reasons": [
            "فيلم غنائي ثاني لسعاد حسني",
            "فيلم خفيف لسعاد حسني",
            "فيلم مشهور لسعاد حسني"
          ],
          "readings": [
            {
              "source": "aletihad.ae",
              "url": "https://www.aletihad.ae/article/27664/2015/",
              "quote": "وغنت سعاد فيه مجموعة من الأغنيات منها «خلي بالك من زوزو»، و«استنى» من ألحان سيد مكاوي، و«يا واد يا تقيل» من ألحان كمال الطويل"
            }
          ]
        },
        {
          "key": "egyptian-music-song-film-el-donia-rabee",
          "variant": "song-film",
          "difficulty": "medium",
          "brief": "«الدنيا ربيع» لـسعاد حسني هي أغنية فيلم «أميرة حبي أنا».",
          "subject": [
            "الدنيا ربيع",
            "سعاد حسني"
          ],
          "prompt": "«الدنيا ربيع» أغنية أي فيلم؟",
          "options": [
            "أميرة حبي أنا",
            "خلي بالك من زوزو",
            "صغيرة على الحب",
            "شفيقة ومتولي"
          ],
          "reasons": [
            "فيلم غنائي ثاني لسعاد حسني",
            "فيلم خفيف لسعاد حسني",
            "فيلم ثاني غنت فيه سعاد حسني"
          ],
          "readings": [
            {
              "source": "albawabhnews.com",
              "url": "https://www.albawabhnews.com/5187306",
              "quote": "\"الدنيا ربيع والجو بديع\" التي غنتها سعاد حسني في فيلم أميرة حبي أنا عام 1974"
            }
          ]
        },
        {
          "key": "egyptian-music-song-film-helw-el-makan",
          "variant": "song-film",
          "difficulty": "hard",
          "brief": "«حلو المكان» لـتامر حسني هي أغنية فيلم «الفلوس».",
          "subject": [
            "حلو المكان",
            "تامر حسني"
          ],
          "prompt": "«حلو المكان» أغنية أي فيلم؟",
          "options": [
            "الفلوس",
            "البدلة",
            "تصبح على خير",
            "مش أنا"
          ],
          "reasons": [
            "فيلم ثاني لتامر حسني",
            "فيلم ثاني لتامر حسني",
            "فيلم ثاني لتامر حسني"
          ],
          "readings": [
            {
              "source": "sayidaty.net",
              "url": "https://www.sayidaty.net/node/1003751",
              "quote": "تامر حسني يصدم علي ربيع وويزو بحذف مشهدهما من فيلم \"الفلوس\" ... وطرحت مؤخرًا الأغنية الدعائية للفيلم بعنوان \"حلو المكان\""
            }
          ]
        },
        {
          "key": "egyptian-music-song-film-kamenna",
          "variant": "song-film",
          "difficulty": "medium",
          "brief": "«كامننا» لـمحمد فؤاد ومحمد هنيدي هي أغنية فيلم «إسماعيلية رايح جاي».",
          "subject": [
            "كامننا",
            "محمد فؤاد ومحمد هنيدي"
          ],
          "prompt": "«كامننا» أغنية أي فيلم؟",
          "options": [
            "إسماعيلية رايح جاي",
            "صعيدي في الجامعة الأمريكية",
            "همام في أمستردام",
            "رحلة حب"
          ],
          "reasons": [
            "فيلم لهنيدي من نفس الفترة",
            "فيلم لهنيدي بأغنية مشهورة",
            "فيلم ثاني لمحمد فؤاد"
          ],
          "readings": [
            {
              "source": "aawsat.com",
              "url": "https://aawsat.com/node/4261881",
              "quote": "وطرحت أغنيات الفيلم ضمن ألبوم غنائي حمل عنوان «كامننا»"
            }
          ]
        },
        {
          "key": "egyptian-music-song-film-abgad-hawaz",
          "variant": "song-film",
          "difficulty": "medium",
          "brief": "«أبجد هوز» لـليلى مراد هي أغنية فيلم «غزل البنات».",
          "subject": [
            "أبجد هوز",
            "ليلى مراد"
          ],
          "prompt": "«أبجد هوز» أغنية أي فيلم؟",
          "options": [
            "غزل البنات",
            "عنبر",
            "قلبي دليلي",
            "شاطئ الغرام"
          ],
          "reasons": [
            "فيلم غنائي ثاني لليلى مراد",
            "فيلم غنائي ثاني لليلى مراد",
            "فيلم غنائي ثاني لليلى مراد"
          ],
          "readings": [
            {
              "source": "ويكيبيديا",
              "url": "https://ar.wikipedia.org/wiki/غزل_البنات_(فيلم)",
              "quote": "أبجد هوز ليلى مراد حسين السيد محمد عبد الوهاب"
            }
          ]
        }
      ]
    },
    {
      "familyKey": "who-made-it",
      "name": "لحن مين؟",
      "description": "مين لحّن الأغنية أو كتبها. الاسم مؤكد من مصدر، وما يُسأل عن مغنيها. السؤال وجوابه من bank بالحرف (content-sources/music/egyptian-music/who-made-it.json).",
      "playerSolve": "كل ملحن له طعم، وكل شاعر له كلام.",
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
          "key": "composer",
          "name": "لحن مين؟",
          "brief": "Who composed a song everybody knows.",
          "evidenceType": "none",
          "capacity": 4
        },
        {
          "key": "lyricist",
          "name": "كلمات مين؟",
          "brief": "Who wrote the words of a song everybody knows.",
          "evidenceType": "none",
          "capacity": 4
        }
      ],
      "capacity": 8,
      "bank": [
        {
          "key": "egyptian-music-composer-enta-omri",
          "variant": "composer",
          "difficulty": "hard",
          "brief": "محمد عبدالوهاب هو اللي لحّن «أنت عمري» لأم كلثوم.",
          "subject": [
            "محمد عبدالوهاب",
            "محمد عبد الوهاب",
            "أنت عمري"
          ],
          "prompt": "مين لحّن «أنت عمري» لأم كلثوم؟",
          "options": [
            "محمد عبدالوهاب",
            "بليغ حمدي",
            "رياض السنباطي",
            "محمد الموجي"
          ],
          "reasons": [
            "لحّن لأم كلثوم أغاني كثيرة",
            "أكثر ملحن ارتبط بأم كلثوم",
            "لحّن لأم كلثوم «للصبر حدود»"
          ],
          "readings": [
            {
              "source": "ويكيبيديا",
              "url": "https://ar.wikipedia.org/wiki/أنت_عمري",
              "quote": "من تأليف الشاعر أحمد شفيق كامل، وألحان محمد عبد الوهاب"
            },
            {
              "source": "ويكيبيديا",
              "url": "https://ar.wikipedia.org/wiki/محمد_عبد_الوهاب",
              "quote": "لتغنى أم كلثوم عشر أغنيات من ألحان عبد الوهاب خلال تسع سنوات فقط هي: إنت عمري"
            }
          ]
        },
        {
          "key": "egyptian-music-composer-alf-leila",
          "variant": "composer",
          "difficulty": "hard",
          "brief": "بليغ حمدي هو اللي لحّن «ألف ليلة وليلة» لأم كلثوم.",
          "subject": [
            "بليغ حمدي",
            "ألف ليلة وليلة"
          ],
          "prompt": "مين لحّن «ألف ليلة وليلة» لأم كلثوم؟",
          "options": [
            "بليغ حمدي",
            "محمد عبدالوهاب",
            "رياض السنباطي",
            "محمد الموجي"
          ],
          "reasons": [
            "لحّن لأم كلثوم «أنت عمري»",
            "لحّن لأم كلثوم «الأطلال»",
            "لحّن لأم كلثوم أغاني ثانية"
          ],
          "readings": [
            {
              "source": "ويكيبيديا",
              "url": "https://ar.wikipedia.org/wiki/ألف_ليلة_وليلة_(أغنية)",
              "quote": "من كلمات مرسي جميل عزيز، وألحان بليغ حمدي"
            },
            {
              "source": "ويكيبيديا",
              "url": "https://ar.wikipedia.org/wiki/مرسي_جميل_عزيز",
              "quote": "غنّت له أم كلثوم الثلاثية الشهيرة التي لحنّها بليغ حمدي وهي: سيرة الحب، فات المعاد، ألف ليلة وليلة"
            }
          ]
        },
        {
          "key": "egyptian-music-lyricist-qariat-el-fingan",
          "variant": "lyricist",
          "difficulty": "hard",
          "brief": "نزار قباني هو اللي كتب «قارئة الفنجان» لعبدالحليم حافظ.",
          "subject": [
            "نزار قباني",
            "قارئة الفنجان"
          ],
          "prompt": "مين كتب «قارئة الفنجان» لعبدالحليم حافظ؟",
          "options": [
            "نزار قباني",
            "أحمد رامي",
            "مرسي جميل عزيز",
            "عبدالرحمن الأبنودي"
          ],
          "reasons": [
            "شاعر كبير كتب لأم كلثوم",
            "كتب لعبدالحليم أغاني كثيرة",
            "كتب لعبدالحليم أغاني مشهورة"
          ],
          "readings": [
            {
              "source": "ويكيبيديا",
              "url": "https://ar.wikipedia.org/wiki/قارئة_الفنجان",
              "quote": "وكلمات الشاعر السوري نزار قباني، وألحان محمد الموجي"
            },
            {
              "source": "ويكيبيديا",
              "url": "https://ar.wikipedia.org/wiki/محمد_الموجي",
              "quote": "قصيدتين من تأليف نزار قباني هما «رسالة من تحت الماء»، و«قارئة الفنجان»"
            }
          ]
        },
        {
          "key": "egyptian-music-composer-qariat-el-fingan",
          "variant": "composer",
          "difficulty": "hard",
          "brief": "محمد الموجي هو اللي لحّن «قارئة الفنجان» لعبدالحليم حافظ.",
          "subject": [
            "محمد الموجي",
            "قارئة الفنجان"
          ],
          "prompt": "مين لحّن «قارئة الفنجان» لعبدالحليم حافظ؟",
          "options": [
            "محمد الموجي",
            "بليغ حمدي",
            "كمال الطويل",
            "محمد عبدالوهاب"
          ],
          "reasons": [
            "لحّن لعبدالحليم أغاني كثيرة",
            "لحّن لعبدالحليم من بداياته",
            "لحّن لعبدالحليم أغاني طويلة"
          ],
          "readings": [
            {
              "source": "ويكيبيديا",
              "url": "https://ar.wikipedia.org/wiki/قارئة_الفنجان",
              "quote": "وكلمات الشاعر السوري نزار قباني، وألحان محمد الموجي"
            },
            {
              "source": "ويكيبيديا",
              "url": "https://ar.wikipedia.org/wiki/محمد_الموجي",
              "quote": "لحّن الموجي أيضاً لعبد الحليم قصيدتين من تأليف نزار قباني"
            }
          ]
        },
        {
          "key": "egyptian-music-lyricist-al-atlal",
          "variant": "lyricist",
          "difficulty": "hard",
          "brief": "إبراهيم ناجي هو اللي كتب «الأطلال» لأم كلثوم.",
          "subject": [
            "إبراهيم ناجي",
            "الأطلال"
          ],
          "prompt": "مين كتب «الأطلال» لأم كلثوم؟",
          "options": [
            "إبراهيم ناجي",
            "أحمد شوقي",
            "أحمد رامي",
            "نزار قباني"
          ],
          "reasons": [
            "غنت له أم كلثوم قصائد كثيرة",
            "أكثر شاعر كتب لأم كلثوم",
            "شاعر قصائد غناها الكبار"
          ],
          "readings": [
            {
              "source": "ويكيبيديا",
              "url": "https://ar.wikipedia.org/wiki/إبراهيم_ناجي",
              "quote": "ومن أشهر قصائده قصيدة الأطلال التي تغنت بها المغنية أم كلثوم"
            }
          ]
        },
        {
          "key": "egyptian-music-composer-al-atlal",
          "variant": "composer",
          "difficulty": "hard",
          "brief": "رياض السنباطي هو اللي لحّن «الأطلال» لأم كلثوم.",
          "subject": [
            "رياض السنباطي",
            "الأطلال"
          ],
          "prompt": "مين لحّن «الأطلال» لأم كلثوم؟",
          "options": [
            "رياض السنباطي",
            "محمد عبدالوهاب",
            "بليغ حمدي",
            "زكريا أحمد"
          ],
          "reasons": [
            "لحّن لأم كلثوم «أنت عمري»",
            "لحّن لأم كلثوم «ألف ليلة وليلة»",
            "لحّن لأم كلثوم أغاني قديمة"
          ],
          "readings": [
            {
              "source": "ويكيبيديا",
              "url": "https://ar.wikipedia.org/wiki/رياض_السنباطي",
              "quote": "أغنية الأطلال من كلاسيكيات الموسيقى العربية وهي الأغنية التي اعتبرها النقاد تاج الأغنية العربية وأروع"
            }
          ]
        },
        {
          "key": "egyptian-music-lyricist-sawah",
          "variant": "lyricist",
          "difficulty": "hard",
          "brief": "محمد حمزة هو اللي كتب «سواح» لعبدالحليم حافظ.",
          "subject": [
            "محمد حمزة",
            "سواح"
          ],
          "prompt": "مين كتب «سواح» لعبدالحليم حافظ؟",
          "options": [
            "محمد حمزة",
            "عبدالرحمن الأبنودي",
            "مرسي جميل عزيز",
            "صلاح جاهين"
          ],
          "reasons": [
            "كتب لعبدالحليم أغاني مشهورة",
            "كتب لعبدالحليم أغاني كثيرة",
            "كتب لعبدالحليم أغاني وطنية"
          ],
          "readings": [
            {
              "source": "ويكيبيديا",
              "url": "https://ar.wikipedia.org/wiki/سواح_(أغنية)",
              "quote": "من كلمات الشاعر محمد حمزة وألحان الموسيقار بليغ حمدي"
            },
            {
              "source": "ويكيبيديا",
              "url": "https://ar.wikipedia.org/wiki/محمد_حمزة_(شاعر)",
              "quote": "من أشهرها «مداح القمر» و«موعود»، و«سواح»"
            }
          ]
        },
        {
          "key": "egyptian-music-lyricist-el-donia-rabee",
          "variant": "lyricist",
          "difficulty": "hard",
          "brief": "صلاح جاهين هو اللي كتب «الدنيا ربيع» لسعاد حسني.",
          "subject": [
            "صلاح جاهين",
            "الدنيا ربيع"
          ],
          "prompt": "مين كتب «الدنيا ربيع» لسعاد حسني؟",
          "options": [
            "صلاح جاهين",
            "عبدالرحمن الأبنودي",
            "أحمد فؤاد نجم",
            "محمد حمزة"
          ],
          "reasons": [
            "شاعر عامية مشهور",
            "شاعر عامية مصري كبير",
            "كتب أغاني كثيرة من نفس الفترة"
          ],
          "readings": [
            {
              "source": "albawabhnews.com",
              "url": "https://www.albawabhnews.com/5187306",
              "quote": "غنتها سعاد حسني في فيلم أميرة حبي أنا عام 1974، كلمات صلاح جاهين"
            }
          ]
        }
      ]
    },
    {
      "familyKey": "duet-song",
      "name": "وش الأغنية اللي جمعتهم؟",
      "description": "صورة حقيقية وحدة فيها المغنيين الاثنين مع بعض، واللاعب يقول الأغنية اللي جمعتهم. المسموح بس الثنائيات اللي في القائمة (content-sources/music/egyptian-music/duets.json): عمرو دياب ومحمد منير، أبو ويسرا، أحمد عدوية ورامي عياش، تامر حسني والشامي. لازم يبان وجه الاثنين بوضوح، وما في الصورة أي كتابة فيها اسم الأغنية أو أسماؤهم. imageSubject هو search من answers، وimageKind «person». لو ما فيه صورة تجمعهم، اترك الثنائي.",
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
          "capacity": 4,
          "prompt": "وش أغنيتهم؟"
        }
      ],
      "capacity": 4,
      "photographOnly": true,
      "answers": [
        {
          "answer": "القاهرة",
          "accepted": [
            "القاهره",
            "قاهرة",
            "Al Qahira",
            "El Qahera",
            "Cairo"
          ],
          "search": "Amr Diab عمرو دياب and Mohamed Mounir محمد منير together"
        },
        {
          "answer": "3 دقات",
          "accepted": [
            "ثلاث دقات",
            "تلات دقات",
            "ثلاثة دقات",
            "دقات",
            "3 Daqat",
            "Talat Daqat"
          ],
          "search": "Abu Egyptian singer 3 Daqat أبو and Yousra actress يسرا together"
        },
        {
          "answer": "الناس الرايقة",
          "accepted": [
            "الناس الرايقه",
            "ناس رايقة",
            "الناس الرايئة",
            "El Nas El Rayqa",
            "Elnas Elray2a"
          ],
          "search": "Ahmed Adaweya أحمد عدوية and Ramy Ayach رامي عياش together"
        },
        {
          "answer": "ملكة جمال الكون",
          "accepted": [
            "ملكه جمال الكون",
            "ملكة الكون",
            "Maleket Gamal El Kon",
            "Malket Gamal Elkon"
          ],
          "search": "Tamer Hosny تامر حسني and Al Shami Syrian singer الشامي together"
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
      "capacity": 57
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
          "prompt": "أي أغنية ما اشتغلت؟"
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
          "prompt": "وش هالأغنية؟"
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
      "status": "active",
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
