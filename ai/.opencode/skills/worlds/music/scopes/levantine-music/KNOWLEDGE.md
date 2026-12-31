# Scope Knowledge Profile: levantine-music

## Identity / Boundaries
Levantine music as players in the region know it: «أغاني شامية» — covering
Lebanon, Syria, Jordan, and Palestine. See SCOPE.md for the boundary. Egyptian,
Saudi, Gulf, Iraqi, and Maghreb artists belong to their own Scopes.

## Strong Content Territories
Strong: iconic Levantine voices and hits across generations — فيروز and جورج
وسوف, the Lebanese/Syrian pop golden wave (إليسا, نانسي عجرم, وائل كفوري,
أصالة, ناصيف زيتون), and current viral Levantine stars (الشامي, الأخرس,
سانت ليفانت).

## Weak / Boring Territories
Weak: chart positions, view counts, label and producer credits, exact
recording dates.

# Levantine Music Knowledge

## Safe Entity Sets

- Golden era / طرب: فيروز, وديع الصافي, صباح, ماجدة الرومي, جورج وسوف,
  صباح فخري, مارسيل خليفة.
- Modern pop classics: وائل كفوري, إليسا, نانسي عجرم, أصالة نصري, راغب علامة,
  عاصي الحلاني, مروان خوري, نوال الزغبي, ملحم زين, كارول سماحة, نجوى كرم,
  ناصيف زيتون, أدهم نابلسي.
- Current & indie (2024–2026): الشامي, الأخرس, سانت ليفانت, بيسان إسماعيل,
  سيلاوي, عزيز مرقة, فرقة جدل, أوتوستراد.
- Signature songs and albums widely recognizable and stably attributed.

## Stable Classifications

Artist-to-song, artist-to-album, artist-to-country (Lebanon / Syria / Jordan /
Palestine), artist-to-nickname, and artist-to-era associations are
deterministic and safe for flagship material.

## Ambiguity and Sources

- أصالة نصري is Syrian-born with a wide pan-Arab career; always state her
  Syrian origin clearly and avoid ambiguous nationality traps if dual
  citizenship is in play.
- فريد الأطرش and أسمهان built their careers in Egypt and belong to
  `egyptian-music`; do not duplicate them here.
- Streaming and chart statistics are banned unless date-bound.
- Arabic spellings must match established usage.


---

## Machine-Readable Family Catalog

الكتلة أدناه هي الصورة المهيكلة لعوائل سكوب **الأغاني الشامية (`music.levantine-music`)**. أعمدتها الأربعة هي لوح عالم الأغاني (§3.1): توقيع العالم «من أول نغمة» (`first-note`، يدوي — المحرك ما يولّده) مع النواة المشتركة — اقرأ خصمك ومين أقرب والقنبلة. القنبلة صورة حقيقية أو بطاقة يرسمها المحرك، والصوت ممنوع فيها (§25.4)، والسؤال في كل عائلة قنبلة هو `prompt` الـ variant حرفيًا. مقاطع «تقليد الصوت» يجيبها المحرك من معاينة الأغنية الرسمية في iTunes (`audioSource: song-preview`)، وحقوقها استرشادية وليست مُخلاة (D-012). وعائلتا القنبلة «الكلمة الناقصة» (`lyric-missing-word`) و«اسم الأغنية» (`lyric-to-song`) بطاقة نصية يرسمها المحرك صورةً للعنصر (D-140): السؤال القصير في `prompt` عنوان، والكلمات في `cardText`، وحد الكلمات في D-141. نصوصهما من البنك بس، وكل سطر متحقق من مصدرين (اعتمدها المالك في البوابة 1، 2026-12-13؛ التصميم في `docs/content/scopes/music/BOMB_TEXT_CARD_ANGLES.md`).

```akwaan-families
{
  "version": 1,
  "scope": "music.levantine-music",
  "audioSource": "song-preview",
  "families": [
    {
      "familyKey": "artist-nickname",
      "name": "لقب الفنان",
      "description": "لقب مشهور لـفنان شامي (لبناني، سوري، أردني، فلسطيني) من السكوب، واللاعب يختار صاحبه من 4 فنانين («جارة القمر» → فيروز، «سلطان الطرب» → جورج وسوف، «شمس الأغنية اللبنانية» → نجوى كرم، «ملكة الإحساس» → إليسا). اللقب لازم يكون لفنان واحد بس؛ لقب يتشاركه أكثر من فنان ما ينسأل إلا إذا الخيارات فيها واحد بس من أصحابه. بس الألقاب اللي تخلي الواحد يفكر شوي. ممنوع اللقب اللي يعرفه كل الناس مثل «كوكب الشرق»، وممنوع نسأل نفس اللقب بالعكس.",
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
      "capacity": 30
    },
    {
      "familyKey": "song-artist",
      "name": "صاحب الأغنية",
      "description": "أغنية مشهورة من الأغاني الشامية، واللاعب يختار مين غنّاها من 4 فنانين (مثل «صبراً» للشامي أو «بكتب اسمك يا حبيبي» لفيروز). الأغنية لازم تكون منسوبة لفنان واحد بلا خلاف؛ الأغاني المعادة أو اللي غنّاها أكثر من فنان ما تنسأل. الفنانون في السكوب: فيروز، جورج وسوف، وائل كفوري، إليسا، نانسي عجرم، أصالة، ناصيف زيتون، الشامي، الأخرس، سيلاوي، سانت ليفانت.",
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
          "key": "lv-fayrouz-nassam-alaina",
          "variant": "song-to-artist",
          "prompt": "مين غنّت أغنية «نسم علينا الهوى»؟",
          "brief": "«نسم علينا الهوى» من أشهر روائع السيدة فيروز والأخوين رحباني.",
          "subject": [
            "نسم علينا الهوى",
            "فيروز"
          ],
          "options": [
            "فيروز",
            "إليسا",
            "نانسي عجرم",
            "أصالة"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%81%D9%8A%D8%B1%D9%88%D8%B2_(%D9%85%D8%BA%D9%86%D9%8A%D8%A9)",
              "quote": "«نسم علينا الهوى» من أشهر أغاني فيروز."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "lv-fayrouz-baktub-ismak",
          "variant": "song-to-artist",
          "prompt": "مين غنّت أغنية «بكتب اسمك يا حبيبي»؟",
          "brief": "«بكتب اسمك يا حبيبي» من كلاسيكيات السيدة فيروز الخالدة.",
          "subject": [
            "بكتب اسمك يا حبيبي",
            "فيروز"
          ],
          "options": [
            "فيروز",
            "نجوى كرم",
            "نانسي عجرم",
            "أصالة"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%81%D9%8A%D8%B1%D9%88%D8%B2_(%D9%85%D8%BA%D9%86%D9%8A%D8%A9)",
              "quote": "«بكتب اسمك يا حبيبي» من أبرز أغاني فيروز."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "lv-fayrouz-kifak-inta",
          "variant": "song-to-artist",
          "prompt": "مين غنّت أغنية «كيفك إنت»؟",
          "brief": "«كيفك إنت» أغنية شهيرة لفيروز من كلمات وألحان زياد الرحباني.",
          "subject": [
            "كيفك إنت",
            "فيروز"
          ],
          "options": [
            "فيروز",
            "إليسا",
            "أصالة",
            "نانسي عجرم"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%83%D9%8A%D9%81%D9%83_%D8%A5%D9%86%D8%AA",
              "quote": "«كيفك إنت» ألبوم وأغنية لفيروز (1991)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "lv-wassouf-kalam-elnas",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «كلام الناس»؟",
          "brief": "«كلام الناس» من أشهر أغاني سلطان الطرب جورج وسوف، صدرت عام 1994.",
          "subject": [
            "كلام الناس",
            "جورج وسوف"
          ],
          "options": [
            "جورج وسوف",
            "وائل كفوري",
            "ناصيف زيتون",
            "ملحم زين"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%AC%D9%88%D8%B1%D8%AC_%D9%88%D8%B3%D9%88%D9%81",
              "quote": "«كلام الناس» ألبوم وأغنية لجورج وسوف (1994)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "lv-wassouf-khesirt-kol-elnas",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «خسرت كل الناس»؟",
          "brief": "«خسرت كل الناس» من أبرز أغاني جورج وسوف الشهيرة.",
          "subject": [
            "خسرت كل الناس",
            "جورج وسوف"
          ],
          "options": [
            "جورج وسوف",
            "وائل كفوري",
            "فضل شاكر",
            "ناصيف زيتون"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%AC%D9%88%D8%B1%D8%AC_%D9%88%D8%B3%D9%88%D9%81",
              "quote": "«خسرت كل الناس» من أشهر أغاني جورج وسوف."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "lv-wassouf-elhawa-sultan",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «الهوى سلطان»؟",
          "brief": "«الهوى سلطان» من كلاسيكيات جورج وسوف الخالدة.",
          "subject": [
            "الهوى سلطان",
            "جورج وسوف"
          ],
          "options": [
            "جورج وسوف",
            "ملحم زين",
            "وائل كفوري",
            "عاصي الحلاني"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%AC%D9%88%D8%B1%D8%AC_%D9%88%D8%B3%D9%88%D9%81",
              "quote": "«الهوى سلطان» من أشهر أغاني جورج وسوف."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "lv-nancy-ah-w-noss",
          "variant": "song-to-artist",
          "prompt": "مين غنّت أغنية «آه ونص»؟",
          "brief": "«آه ونص» من أشهر أغاني نانسي عجرم، صدرت عام 2004.",
          "subject": [
            "آه ونص",
            "نانسي عجرم"
          ],
          "options": [
            "نانسي عجرم",
            "إليسا",
            "نجوى كرم",
            "أصالة"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A2%D9%87_%D9%88%D9%86%D8%B5",
              "quote": "ألبوم وأغنية «آه ونص» لنانسي عجرم عام 2004."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "lv-nancy-akhasmak-ah",
          "variant": "song-to-artist",
          "prompt": "مين غنّت أغنية «أخاصمك آه»؟",
          "brief": "«أخاصمك آه» الأغنية التي صنعت شهرة نانسي عجرم العربية عام 2003.",
          "subject": [
            "أخاصمك آه",
            "نانسي عجرم"
          ],
          "options": [
            "نانسي عجرم",
            "إليسا",
            "أصالة",
            "نجوى كرم"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%86%D8%A7%D9%86%D8%B3%D9%8A_%D8%B9%D8%AC%D8%B1%D9%85",
              "quote": "«أخاصمك آه» من ألبوم «يا سلام» لنانسي عجرم (2003)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "lv-elissa-awakher-elsheta",
          "variant": "song-to-artist",
          "prompt": "مين غنّت أغنية «أواخر الشتا»؟",
          "brief": "«أواخر الشتا» من أشهر أغاني إليسا العاطفية، صدرت ضمن ألبوم «أيامي بيك».",
          "subject": [
            "أواخر الشتا",
            "إليسا"
          ],
          "options": [
            "إليسا",
            "نانسي عجرم",
            "أصالة",
            "نجوى كرم"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A3%D9%8A%D8%A7%D9%85%D9%8A_%D8%A8%D9%8A%D9%83",
              "quote": "أغنية «أواخر الشتا» لإليسا من ألبوم «أيامي بيك»."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "lv-elissa-ajmal-ehsas",
          "variant": "song-to-artist",
          "prompt": "مين غنّت أغنية «أجمل إحساس»؟",
          "brief": "«أجمل إحساس» من أبرز كلاسيكيات إليسا الرومانسية.",
          "subject": [
            "أجمل إحساس",
            "إليسا"
          ],
          "options": [
            "إليسا",
            "نانسي عجرم",
            "فيروز",
            "أصالة"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A5%D9%84%D9%8A%D8%B3%D8%A7",
              "quote": "«أجمل إحساس» من أشهر أغاني إليسا."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "lv-elissa-men-awel-deqiqa",
          "variant": "duet-partner",
          "prompt": "مع مين غنّت إليسا دويتو «من أول دقيقة»؟",
          "brief": "دويتو «من أول دقيقة» جمع إليسا مع سعد لمجرد عام 2022 وحقق انتشاراً قياسياً.",
          "subject": [
            "من أول دقيقة",
            "إليسا",
            "سعد لمجرد"
          ],
          "options": [
            "سعد لمجرد",
            "وائل كفوري",
            "ناصيف زيتون",
            "فضل شاكر"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A5%D9%84%D9%8A%D8%B3%D8%A7",
              "quote": "قدّمت إليسا دويتو «من أول دقيقة» مع سعد لمجرد عام 2022."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "lv-assala-shokran",
          "variant": "song-to-artist",
          "prompt": "مين غنّت أغنية «شكراً»؟",
          "brief": "«شكراً» من أنجح أغاني أصالة نصري الحديثة عام 2022.",
          "subject": [
            "شكراً",
            "أصالة"
          ],
          "options": [
            "أصالة",
            "إليسا",
            "نانسي عجرم",
            "نجوى كرم"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A3%D8%B5%D8%A7%D9%84%D8%A9_%D9%86%D8%B5%D8%B1%D9%8A",
              "quote": "أغنية «شكراً» من أبرز أعمال أصالة الحديثة."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "lv-assala-aktar",
          "variant": "song-to-artist",
          "prompt": "مين غنّت أغنية «أكثر»؟",
          "brief": "«أكثر» من أشهر أغاني أصالة الرومانسية في ألبوم «حياتي».",
          "subject": [
            "أكثر",
            "أصالة"
          ],
          "options": [
            "أصالة",
            "إليسا",
            "نانسي عجرم",
            "فيروز"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A3%D8%B5%D8%A7%D9%84%D8%A9_%D9%86%D8%B5%D8%B1%D9%8A",
              "quote": "«أكثر» من أشهر أغاني أصالة نصري."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "lv-wael-elbent-elqawiya",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «البنت القوية»؟",
          "brief": "«البنت القوية» أغنية ترند لبنانية لوائل كفوري صدرت عام 2021.",
          "subject": [
            "البنت القوية",
            "وائل كفوري"
          ],
          "options": [
            "وائل كفوري",
            "ناصيف زيتون",
            "جورج وسوف",
            "الشامي"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%88%D8%A7%D8%A6%D9%84_%D9%83%D9%81%D9%88%D8%B1%D9%8A",
              "quote": "أطلق وائل كفوري أغنية «البنت القوية» عام 2021."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "lv-wael-kolna-menjar",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «كلنا مننجر»؟",
          "brief": "«كلنا مننجر» أغنية شهيرة لوائل كفوري (شارة مسلسل داون تاون 2021).",
          "subject": [
            "كلنا مننجر",
            "وائل كفوري"
          ],
          "options": [
            "وائل كفوري",
            "ناصيف زيتون",
            "سيلاوي",
            "الأخرس"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%88%D8%A7%D8%A6%D9%84_%D9%83%D9%81%D9%88%D8%B1%D9%8A",
              "quote": "«كلنا مننجر» لوائل كفوري (2021)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "lv-nassif-majbour",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «مجبور» (شارة مسلسل الهيبة)؟",
          "brief": "«مجبور» أغنية ناصيف زيتون الشهيرة التي كانت شارة مسلسل «الهيبة» عام 2017.",
          "subject": [
            "مجبور",
            "ناصيف زيتون"
          ],
          "options": [
            "ناصيف زيتون",
            "وائل كفوري",
            "جورج وسوف",
            "الأخرس"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%86%D8%A7%D8%B5%D9%8A%D9%81_%D8%B2%D9%8A%D8%AA%D9%88%D9%86",
              "quote": "غنّى ناصيف زيتون شارة مسلسل الهيبة «مجبور» عام 2017."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "lv-nassif-mesh-am-tezbat",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «مش عم تضبط معي»؟",
          "brief": "«مش عم تضبط معي» من أشهر أغاني ناصيف زيتون.",
          "subject": [
            "مش عم تضبط معي",
            "ناصيف زيتون"
          ],
          "options": [
            "ناصيف زيتون",
            "وائل كفوري",
            "الشامي",
            "سيلاوي"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%86%D8%A7%D8%B5%D9%8A%D9%81_%D8%B2%D9%8A%D8%AA%D9%88%D9%86",
              "quote": "«مش عم تضبط معي» من أبرز أغاني ناصيف زيتون."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "lv-saintlevant-deira",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «ديرة» (Deira)؟",
          "brief": "«ديرة» أغنية شهيرة أطلقها الفنان الفلسطيني سانت ليفانت (Saint Levant) عام 2024.",
          "subject": [
            "ديرة",
            "سانت ليفانت"
          ],
          "options": [
            "سانت ليفانت",
            "الأخرس",
            "سيلاوي",
            "الشامي"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Saint_Levant",
              "quote": "Saint Levant released Deira in 2024."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "lv-saintlevant-kalamantina",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «كلمنتينا»؟",
          "brief": "«كلمنتينا» من أشهر أغاني سانت ليفانت (Saint Levant) التي انتشرت عربياً وعالمياً.",
          "subject": [
            "كلمنتينا",
            "سانت ليفانت"
          ],
          "options": [
            "سانت ليفانت",
            "الشامي",
            "سيلاوي",
            "الأخرس"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Saint_Levant",
              "quote": "Kalamantina is one of Saint Levant's notable Arabic-fusion singles."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "lv-siilawy-ashanak",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «عشانك»؟",
          "brief": "«عشانك» أغنية ترند شهيرة للفنان الأردني سيلاوي.",
          "subject": [
            "عشانك",
            "سيلاوي"
          ],
          "options": [
            "سيلاوي",
            "الأخرس",
            "الشامي",
            "ناصيف زيتون"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B3%D9%8A%D9%84%D8%A7%D9%88%D9%8A",
              "quote": "اشتهر سيلاوي بأغنية «عشانك» التي حققت انتشاراً عربياً واسعاً."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "lv-siilawy-qodam-elkol",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «قدام الكل»؟",
          "brief": "«قدام الكل» من أبرز أغاني الفنان الأردني سيلاوي.",
          "subject": [
            "قدام الكل",
            "سيلاوي"
          ],
          "options": [
            "سيلاوي",
            "الأخرس",
            "سانت ليفانت",
            "الشامي"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B3%D9%8A%D9%84%D8%A7%D9%88%D9%8A",
              "quote": "«قدام الكل» من أشهر أغاني سيلاوي."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "lv-alakhras-la-akher-nafas",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «لآخر نفس»؟",
          "brief": "«لآخر نفس» أغنية شهيرة للفنان الأردني الأخرس.",
          "subject": [
            "لآخر نفس",
            "الأخرس"
          ],
          "options": [
            "الأخرس",
            "سيلاوي",
            "سانت ليفانت",
            "ناصيف زيتون"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A7%D9%84%D8%A3%D8%AE%D8%B1%D8%B3_(%D9%85%D8%BA%D9%86%D9%8A)",
              "quote": "«لآخر نفس» من أبرز أغاني الفنان الأخرس."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "lv-alshami-sabran",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «صبراً»؟",
          "brief": "«صبراً» أغنية ترند شهيرة للفنان السوري الشامي صدرت عام 2024.",
          "subject": [
            "صبراً",
            "الشامي"
          ],
          "options": [
            "الشامي",
            "سيلاوي",
            "الأخرس",
            "ناصيف زيتون"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A7%D9%84%D8%B4%D8%A7%D9%85%D9%8A_(%D9%85%D8%BA%D9%86%D9%8A)",
              "quote": "طرح الشامي أغنية «صبراً» عام 2024 وحققت انتشاراً كبيراً."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "lv-melhem-alawah",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «علواه»؟",
          "brief": "«علواه» من أشهر أغاني الفنان اللبناني ملحم زين.",
          "subject": [
            "علواه",
            "ملحم زين"
          ],
          "options": [
            "ملحم زين",
            "وائل كفوري",
            "جورج وسوف",
            "ناصيف زيتون"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%85%D9%84%D8%AD%D9%85_%D8%B2%D9%8A%D9%86",
              "quote": "«علواه» من أبرز أغاني ملحم زين."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "lv-artist-to-song-nancy",
          "variant": "artist-to-song",
          "prompt": "أي وحدة من هالأغاني غنّتها نانسي عجرم؟",
          "brief": "«يا طبطب ودلع» من أشهر أغاني نانسي عجرم، بينما «أواخر الشتا» لإليسا و«أكثر» لأصالة و«نسم علينا الهوى» لفيروز.",
          "subject": [
            "يا طبطب ودلع",
            "نانسي عجرم"
          ],
          "options": [
            "يا طبطب ودلع",
            "أواخر الشتا",
            "أكثر",
            "نسم علينا الهوى"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%86%D8%A7%D9%86%D8%B3%D9%8A_%D8%B9%D8%AC%D8%B1%D9%85",
              "quote": "أغنية وألبوم «يا طبطب ودلع» لنانسي عجرم (2006)."
            }
          ],
          "difficulty": "easy"
        }
      ]
    },
    {
      "familyKey": "title-completion",
      "name": "كمّل اسم الأغنية",
      "description": "بداية عنوان أغنية شامية مشهورة، واللاعب يختار الكلمة أو الكلمتين اللي تكمّله من 4 خيارات. عنوان الأغنية فقط وليس كلماتها، والجزء الظاهر أقصاه 4 كلمات (لا مقاطع من كلمات الأغاني). الخيارات الغلط كلمات معقولة تنفع لعنوان أغنية. الكلمة الناقصة لازم تلخبط: فيه كلمتين على الأقل تركب في العنوان. ممنوع عنوان يعرفه الكل من أول كلمة.",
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
          "key": "tc-lv-fayrouz-nassam",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية فيروز: «نسم علينا ...»",
          "brief": "«نسم علينا الهوى» من أشهر أغاني فيروز.",
          "subject": [
            "نسم علينا الهوى",
            "فيروز"
          ],
          "options": [
            "الهوى",
            "الشتا",
            "القمر",
            "الندى"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%81%D9%8A%D8%B1%D9%88%D8%B2_(%D9%85%D8%BA%D9%86%D9%8A%D8%A9)",
              "quote": "«نسم علينا الهوى» لفيروز."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-lv-fayrouz-kifak",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية فيروز: «كيفك ...»",
          "brief": "«كيفك إنت» من أشهر أغاني فيروز.",
          "subject": [
            "كيفك إنت",
            "فيروز"
          ],
          "options": [
            "إنت",
            "اليوم",
            "هلق",
            "بعدي"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%83%D9%8A%D9%81%D9%83_%D8%A5%D9%86%D8%AA",
              "quote": "«كيفك إنت» لفيروز (1991)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-lv-wassouf-kalam-elnas",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية جورج وسوف: «كلام ...»",
          "brief": "«كلام الناس» أشهر أغاني جورج وسوف (1994).",
          "subject": [
            "كلام الناس",
            "جورج وسوف"
          ],
          "options": [
            "الناس",
            "الحب",
            "الليل",
            "القلب"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%AC%D9%88%D8%B1%D8%AC_%D9%88%D8%B3%D9%88%D9%81",
              "quote": "«كلام الناس» لجورج وسوف (1994)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-lv-wassouf-elhawa-sultan",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية جورج وسوف: «الهوى ...»",
          "brief": "«الهوى سلطان» من كلاسيكيات جورج وسوف.",
          "subject": [
            "الهوى سلطان",
            "جورج وسوف"
          ],
          "options": [
            "سلطان",
            "غدار",
            "حيران",
            "سهران"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%AC%D9%88%D8%B1%D8%AC_%D9%88%D8%B3%D9%88%D9%81",
              "quote": "«الهوى سلطان» لجورج وسوف."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-lv-wassouf-khesirt-kol",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية جورج وسوف: «خسرت كل ...»",
          "brief": "«خسرت كل الناس» من أبرز أغاني جورج وسوف.",
          "subject": [
            "خسرت كل الناس",
            "جورج وسوف"
          ],
          "options": [
            "الناس",
            "شي",
            "الحب",
            "الخلان"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%AC%D9%88%D8%B1%D8%AC_%D9%88%D8%B3%D9%88%D9%81",
              "quote": "«خسرت كل الناس» لجورج وسوف."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-lv-nancy-ah-w-noss",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية نانسي عجرم: «آه ...»",
          "brief": "«آه ونص» أغنية نانسي عجرم (2004).",
          "subject": [
            "آه ونص",
            "نانسي عجرم"
          ],
          "options": [
            "ونص",
            "وبس",
            "يا قلبي",
            "يا سلام"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A2%D9%87_%D9%88%D9%86%D8%B5",
              "quote": "«آه ونص» لنانسي عجرم (2004)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-lv-elissa-awakher-elsheta",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية إليسا: «أواخر ...»",
          "brief": "«أواخر الشتا» من أشهر أغاني إليسا.",
          "subject": [
            "أواخر الشتا",
            "إليسا"
          ],
          "options": [
            "الشتا",
            "السنة",
            "الليل",
            "الصيف"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A3%D9%8A%D8%A7%D9%85%D9%8A_%D8%A8%D9%8A%D9%83",
              "quote": "«أواخر الشتا» لإليسا."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-lv-elissa-ajmal-ehsas",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية إليسا: «أجمل ...»",
          "brief": "«أجمل إحساس» من أبرز أغاني إليسا.",
          "subject": [
            "أجمل إحساس",
            "إليسا"
          ],
          "options": [
            "إحساس",
            "أيام",
            "لحظة",
            "غرام"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A5%D9%84%D9%8A%D8%B3%D8%A7",
              "quote": "«أجمل إحساس» لإليسا."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-lv-elissa-men-awel-deqiqa",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان دويتو إليسا وسعد لمجرد: «من أول ...»",
          "brief": "«من أول دقيقة» دويتو إليسا وسعد لمجرد (2022).",
          "subject": [
            "من أول دقيقة",
            "إليسا"
          ],
          "options": [
            "دقيقة",
            "نظرة",
            "لحظة",
            "كلمة"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A5%D9%84%D9%8A%D8%B3%D8%A7",
              "quote": "«من أول دقيقة» لإليسا وسعد لمجرد (2022)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-lv-wael-elbent-elqawiya",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية وائل كفوري: «البنت ...»",
          "brief": "«البنت القوية» أغنية وائل كفوري (2021).",
          "subject": [
            "البنت القوية",
            "وائل كفوري"
          ],
          "options": [
            "القوية",
            "الحلوة",
            "العنيدة",
            "الغريبة"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%88%D8%A7%D8%A6%D9%84_%D9%83%D9%81%D9%88%D8%B1%D9%8A",
              "quote": "«البنت القوية» لوائل كفوري (2021)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-lv-wael-kolna-menjar",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية وائل كفوري: «كلنا ...»",
          "brief": "«كلنا مننجر» أغنية وائل كفوري (2021).",
          "subject": [
            "كلنا مننجر",
            "وائل كفوري"
          ],
          "options": [
            "مننجر",
            "منشتاق",
            "مننسى",
            "منحلم"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%88%D8%A7%D8%A6%D9%84_%D9%83%D9%81%D9%88%D8%B1%D9%8A",
              "quote": "«كلنا مننجر» لوائل كفوري (2021)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-lv-nassif-mesh-am-tezbat",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية ناصيف زيتون: «مش عم تضبط ...»",
          "brief": "«مش عم تضبط معي» من أشهر أغاني ناصيف زيتون.",
          "subject": [
            "مش عم تضبط معي",
            "ناصيف زيتون"
          ],
          "options": [
            "معي",
            "حالي",
            "وقتي",
            "معك"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%86%D8%A7%D8%B5%D9%8A%D9%81_%D8%B2%D9%8A%D8%AA%D9%88%D9%86",
              "quote": "«مش عم تضبط معي» لناصيف زيتون."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-lv-siilawy-qodam-elkol",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية سيلاوي: «قدام ...»",
          "brief": "«قدام الكل» من أبرز أغاني سيلاوي.",
          "subject": [
            "قدام الكل",
            "سيلاوي"
          ],
          "options": [
            "الكل",
            "الناس",
            "عيني",
            "العالم"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B3%D9%8A%D9%84%D8%A7%D9%88%D9%8A",
              "quote": "«قدام الكل» لسيلاوي."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-lv-alakhras-la-akher-nafas",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية الأخرس: «لآخر ...»",
          "brief": "«لآخر نفس» أغنية الأخرس الشهيرة.",
          "subject": [
            "لآخر نفس",
            "الأخرس"
          ],
          "options": [
            "نفس",
            "يوم",
            "لحظة",
            "العمر"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A7%D9%84%D8%A3%D8%AE%D8%B1%D8%B3_(%D9%85%D8%BA%D9%86%D9%8A)",
              "quote": "«لآخر نفس» للأخرس."
            }
          ],
          "difficulty": "easy"
        }
      ]
    },
    {
      "familyKey": "artist-origin",
      "name": "جنسية الفنان",
      "description": "فنان شامي مشهور واللاعب يختار دولته من دول الشام الأربع (لبنان، سوريا، الأردن، فلسطين). يُسأل فقط عن فنانين جنسيتهم الأصلية واضحة ومعروفة بلا لبس.",
      "playerSolve": "تذكّر لهجة الفنان في أغانيه أو مدينته.",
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
      "pausedReason": "Owner review 2026-12-26: «من أي دولة؟» سهلة ومملة.",
      "variants": [
        {
          "key": "artist-to-country",
          "name": "من أي دولة؟",
          "brief": "اسم الفنان في السؤال والخيارات أربع دول شامية"
        },
        {
          "key": "country-to-artist",
          "name": "أي فنان من هالدولة؟",
          "brief": "الدولة في السؤال والخيارات أربعة فنانين، واحد منهم فقط من هذه الدولة"
        }
      ],
      "capacity": 60
    },
    {
      "familyKey": "which-came-first",
      "name": "أيّهم نزل أول؟",
      "description": "أربع أغاني أو ألبومات شامية مشهورة من حقب مختلفة، واللاعب يختار الأقدم (أو الأحدث) إصداراً. لازم يكون فيه فارق زمني واضح وموثّق بين الخيارات بدون تعادل في نفس السنة.",
      "playerSolve": "رتّب الأغاني في راسك حسب حقبتها وجيلها.",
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
      "pausedReason": "Owner review 2026-12-26: رفضت نصها، وكتبت «ممل».",
      "variants": [
        {
          "key": "oldest-song",
          "name": "أقدم أغنية",
          "brief": "أربع أغاني شامية مشهورة، والمطلوب الأقدم نزولاً"
        },
        {
          "key": "newest-song",
          "name": "أحدث أغنية",
          "brief": "أربع أغاني شامية مشهورة، والمطلوب الأحدث نزولاً"
        }
      ],
      "capacity": 80
    },
    {
      "familyKey": "release-year",
      "name": "سنة نزول الأغنية",
      "description": "سنة نزول أغنية أو ألبوم مشهور من الأغاني الشامية، على مسطرة سنوات. السنة لازم تكون ثابتة ومتفق عليها (أول إصدار، مو إعادة توزيع). بس الأغاني اللي لها ذكرى عند الناس: ضربة موسم أو أغنية مناسبة أو أغنية مسلسل.",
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
      "description": "موضع أغنية مشهورة من الأغاني الشامية على خط زمني بين أغنيتين أيقونيتين من نفس السكوب، بدون أي أرقام أو سنوات في السؤال: «وين تقع أغنية [X] بين [أغنية قديمة أيقونية] و[أغنية حديثة أيقونية]؟». المرساتان يعرفهما الكل ومتباعدتان بسنين كثيرة، وأغنية المطلوبة سنة نزولها ثابتة ومتفق عليها (أول إصدار، مو إعادة توزيع) وتقع بينهما بوضوح وبعيد عن منتصف الخط. ممنوع ذكر أي سنة أو رقم، وممنوع صياغة «قبل/بعد مباشرة»، وممنوع مرساتين بينهما أقل من 8 أغاني معروفة (D-134). السؤال: «وين تقع «X» بين «A» و«B»؟». بس الأغاني اللي لها ذكرى عند الناس.",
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
          "key": "et-lv-ah-w-noss-2004",
          "prompt": "وين تقع «آه ونص» بين «كلام الناس» و«ديرة»؟",
          "brief": "صدرت أغنية «آه ونص» لنانسي عجرم عام 2004 بين «كلام الناس» (1994) و«ديرة» (2024).",
          "subject": [
            "آه ونص",
            "نانسي عجرم"
          ],
          "correctValue": 2004,
          "slider": {
            "mode": "between-anchors",
            "min": 1994,
            "max": 2024,
            "step": 1,
            "leftAnchor": "كلام الناس — جورج وسوف",
            "rightAnchor": "ديرة — سانت ليفانت"
          },
          "readings": [
            {
              "source": "apple.com",
              "quote": "صدرت أغنية «كلام الناس» لجورج وسوف عام 1994."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "صدرت أغنية «ديرة» لسانت ليفانت عام 2024."
            },
            {
              "source": "ar.wikipedia.org",
              "quote": "صدرت أغنية «آه ونص» لنانسي عجرم عام 2004."
            }
          ],
          "difficulty": "easy",
          "variant": "between-songs"
        },
        {
          "key": "et-lv-majbour-2017",
          "prompt": "وين تقع «مجبور» بين «كلام الناس» و«ديرة»؟",
          "brief": "صدرت أغنية «مجبور» لناصيف زيتون عام 2017 بين «كلام الناس» (1994) و«ديرة» (2024).",
          "subject": [
            "مجبور",
            "ناصيف زيتون"
          ],
          "correctValue": 2017,
          "slider": {
            "mode": "between-anchors",
            "min": 1994,
            "max": 2024,
            "step": 1,
            "leftAnchor": "كلام الناس — جورج وسوف",
            "rightAnchor": "ديرة — سانت ليفانت"
          },
          "readings": [
            {
              "source": "apple.com",
              "quote": "صدرت أغنية «كلام الناس» لجورج وسوف عام 1994."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "صدرت أغنية «ديرة» لسانت ليفانت عام 2024."
            },
            {
              "source": "youtube.com",
              "quote": "صدرت أغنية «مجبور» لناصيف زيتون (شارة الهيبة) عام 2017."
            }
          ],
          "difficulty": "easy",
          "variant": "between-songs"
        },
        {
          "key": "et-lv-elbent-elqawiya-2021",
          "prompt": "وين تقع «البنت القوية» بين «كلام الناس» و«ديرة»؟",
          "brief": "صدرت أغنية «البنت القوية» لوائل كفوري عام 2021 بين «كلام الناس» (1994) و«ديرة» (2024).",
          "subject": [
            "البنت القوية",
            "وائل كفوري"
          ],
          "correctValue": 2021,
          "slider": {
            "mode": "between-anchors",
            "min": 1994,
            "max": 2024,
            "step": 1,
            "leftAnchor": "كلام الناس — جورج وسوف",
            "rightAnchor": "ديرة — سانت ليفانت"
          },
          "readings": [
            {
              "source": "apple.com",
              "quote": "صدرت أغنية «كلام الناس» لجورج وسوف عام 1994."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "صدرت أغنية «ديرة» لسانت ليفانت عام 2024."
            },
            {
              "source": "ar.wikipedia.org",
              "quote": "صدرت أغنية «البنت القوية» لوائل كفوري عام 2021."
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
      "description": "رقم من حياة فنان شامي مشهور يتخمّن على المسطرة (عمر فيروز لما نزلت أغنية مشهورة، أو طول مسيرة وديع الصافي بالسنين). الرقم ثابت وموثّق، ومو عدد مشاهدات أو مبيعات أو متابعين.",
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
      "familyKey": "years-apart",
      "name": "كم سنة بينهم؟",
      "description": "الفرق بالسنين بين نزول أغنيتين أو ألبومين شاميين مشهورين، على المسطرة. الرقم ثابت للأبد ولا يتغير مع الوقت.",
      "playerSolve": "قدّر سنة كل أغنية واطرحهم من بعض.",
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
          "key": "between-two-songs",
          "name": "بين أغنيتين",
          "brief": "كم سنة بين نزول أغنيتين شاميتين مشهورتين"
        }
      ],
      "capacity": 60
    },
    {
      "familyKey": "voice-mimic",
      "name": "تقليد الصوت",
      "description": "مقطع شهير من أغنية شامية معروفة (مطلع «صبراً» أو «الهوى سلطان» أو كورس فيروز أو ناصيف زيتون)، مدته 3–8 ثوانٍ، ويقلّد اللاعبون نفس البارت بالتسجيل ويحكم الذكاء الاصطناعي الأقرب للحن والنبرة والكلمات (0–100%). البارت لازم يكون أيقوني ومعروف عند الكل (غالبًا الكورس، لأن معاينة الأغنية 30 ثانية من وسطها)، ومو مقطع طويل من الكلمات. المحرك يجيب المقطع بنفسه: يدوّر الأغنية في iTunes، ويسمع المعاينة ويحدد مكان البارت، ويقصّه. بس المقاطع اللي يعرفها الكل، وصوت المغني لحاله وواضح.",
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
          "name": "آهة أو موّال مميز",
          "brief": "آهة طرب أو موّال قصير يميّز الفنان، بنوع sound-effect ومدة 3–7 ثوانٍ",
          "closestSliderMode": "voice-mimic"
        }
      ],
      "capacity": 60
    },
    {
      "familyKey": "artist-photo",
      "name": "مين هذا الفنان؟",
      "description": "صورة حقيقية لـفنان شامي مشهور، واللاعب يقول اسمه. الصورة بدون أي كتابة تذكر اسمه (لا غلاف ألبوم ولا لافتة حفلة فيها الاسم). الفنانون في السكوب: فيروز، جورج وسوف، وائل كفوري، إليسا، نانسي عجرم، أصالة، راغب علامة، ناصيف زيتون، الشامي، الأخرس، سانت ليفانت. بس الفنانين اللي وجههم معروف لأي سعودي، وصورة قريبة وواضحة للوجه.",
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
      "familyKey": "artist-country-photo",
      "name": "من أي دولة هذا الفنان؟",
      "description": "صورة حقيقية لـفنان شامي مشهور بدون أي نص، واللاعب يقول دولته الأصلية (لبنان، سوريا، الأردن، فلسطين). يُستخدم فقط لفنانين معروفة جنسيتهم بلا خلاف.",
      "playerSolve": "اعرف الفنان من وجهه وتذكّر دولته فوراً.",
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
      "status": "paused",
      "pausedReason": "Owner review 2026-12-26: «من أي دولة؟» سهلة ومملة.",
      "variants": [
        {
          "key": "male-artist-country",
          "name": "دولة الفنان",
          "brief": "صورة فنان شامي مشهور بدون نص، والمطلوب دولته",
          "prompt": "من أي دولة هذا الفنان؟"
        },
        {
          "key": "female-artist-country",
          "name": "دولة الفنانة",
          "brief": "صورة فنانة شامية مشهورة بدون نص، والمطلوب دولتها",
          "prompt": "من أي دولة هذي الفنانة؟"
        }
      ],
      "capacity": 60
    },
    {
      "familyKey": "song-opening",
      "name": "من أول نغمة",
      "description": "أغنية شامية من 2015 وطالع يعرفها المتابع من أول ثواني منها (أمثلة لفنانين حاليين: الشامي، ناصيف زيتون، وائل كفوري، إليسا، نانسي عجرم، أدهم نابلسي، سانت ليفانت، بيسان إسماعيل). المحرك يجيب المقطع من أول المعاينة الرسمية للأغنية (أقصاه 15 ثانية)، والمزاد يحدد كم ثانية تنسمع. قبل المزاد يظهر تلميح واحد بس (الفنان أو سنة الإصدار أو الألبوم أو الحقبة) وما يكشف اسم الأغنية. الأغاني ثلاث شرائح: ترند (من 2024)، ضربات مشهورة، وأغاني شهرتها متوسطة؛ ولا أغنية قبل 2015. التسجيل الأصلي فقط؛ لا ريمكس ولا كوفر ولا لايف. بس الأغاني المشهورة اللي مقدمتها واضحة ومختلفة من أول ثانيتين. ممنوع مقدمة هادية أو كلام أو صوت جمهور.",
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
      "description": "بطاقة نصية يرسمها المحرك (D-140): سطر مشهور من أغنية شامية وكلمة وحدة منه مخفية، واللاعب يكتبها. السؤال `prompt` هو «وش الكلمة الناقصة؟» ويطلع عنوان مثل كل أسئلة القنبلة، والسطر في `cardText` والكلمة المخفية مكتوبة ____ مرة وحدة، والبطاقة ما فيها غير السطر. الحد (D-141): سطر واحد من الأغنية حتى 6 كلمات مع الفراغ، ما يدخل في السطر اللي بعده. الكلمة المخفية كلمة وحدة ما لها بديل يركب على المعنى والقافية والوزن، وما تكون أبدًا من اسم الأغنية. النص من البنك بس، حرفيًا: ممنوع سطر من الذاكرة. والإجابات المقبولة الكلمة كما تنغنّى وكتاباتها (ة/ه، ى/ي، الهمزات)، بلا مرادفات.",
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
          "key": "nassam-biladi",
          "variant": "missing-word",
          "brief": "«نسّم علينا الهوا» (فيروز). نص البطاقة (cardText) حرفيًا: «خذني على ____». والجواب «بلادي». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "نسّم علينا الهوا",
            "فيروز"
          ],
          "readings": [
            {
              "source": "Karafun",
              "url": "https://www.karafun.com/karaoke/fairuz/nassam-alayna-el-hawa/",
              "quote": "خذني على بلادي"
            },
            {
              "source": "e3arabi.com",
              "url": "https://e3arabi.com/%D9%81%D9%86%D9%88%D9%86-%D9%88%D8%AA%D8%B3%D9%84%D9%8A%D8%A9/%D9%86%D8%B3%D9%91%D9%8E%D9%85-%D8%B9%D9%84%D9%8A%D9%86%D8%A7-%D8%A7%D9%84%D9%87%D9%88%D9%89/",
              "quote": "خِدني عَلى بلادي"
            }
          ],
          "accepted": [
            "بلادي"
          ],
          "difficulty": "easy"
        },
        {
          "key": "saalouny-el-nas-hawa",
          "variant": "missing-word",
          "brief": "«سألوني الناس» (فيروز). نص البطاقة (cardText) حرفيًا: «كتبوا المكاتيب وأخدها ____». والجواب «الهوا». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "سألوني الناس",
            "فيروز"
          ],
          "readings": [
            {
              "source": "fairouziyat.com",
              "url": "https://fairouziyat.com/lyrics/%D9%81%D9%8A%D8%B1%D9%88%D8%B2/%D8%B3%D8%A3%D9%84%D9%88%D9%86%D9%8A%20%D8%A7%D9%84%D9%86%D8%A7%D8%B3.html",
              "quote": "كتبوا المكاتيب وأخدها الهوا"
            },
            {
              "source": "play.anghami.com",
              "url": "https://play.anghami.com/song/1147635448",
              "quote": "كتبوا المكاتيب وأخدها الهوا"
            }
          ],
          "accepted": [
            "الهوا",
            "الهوى"
          ],
          "difficulty": "easy"
        },
        {
          "key": "akhasmak-ah-aseebak",
          "variant": "missing-word",
          "brief": "«أخاصمك آه» (نانسي عجرم). نص البطاقة (cardText) حرفيًا: «أخاصمك آه ____ لا». والجواب «أسيبك». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "أخاصمك آه",
            "نانسي عجرم"
          ],
          "readings": [
            {
              "source": "fnanen.com",
              "url": "https://fnanen.com/klmat/alaghany/n/nansy-3jrm/a5a9mk-ah.html?arabic=%D8%A7%D8%AE%D8%A7%D8%B5%D9%85%D9%83%20%D8%A7%D9%87",
              "quote": "أخاصمك آه.. أسيبك لا"
            },
            {
              "source": "smule.com",
              "url": "https://www.smule.com/song/%D9%86%D8%A7%D9%86%D8%B3%D9%8A-%D8%B9%D8%AC%D8%B1%D9%85-%D8%A7%D8%AE%D8%A7%D8%B5%D9%85%D9%83-%D8%A7%D9%87-%D8%AC%D9%88%D8%AF%D8%A9-%D8%B9%D8%A7%D9%84%D9%8A%D8%A9-karaoke-lyrics/20072387_20072387/arrangement",
              "quote": "أخاصمك آه.. أسيبك لا"
            }
          ],
          "accepted": [
            "أسيبك"
          ],
          "difficulty": "easy"
        },
        {
          "key": "majbour-karama",
          "variant": "missing-word",
          "brief": "«مجبور» (ناصيف زيتون). نص البطاقة (cardText) حرفيًا: «لما تبقى القسوة نوع من ____». والجواب «الكرامة». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "مجبور",
            "ناصيف زيتون"
          ],
          "readings": [
            {
              "source": "smule.com",
              "url": "https://www.smule.com/song/%D9%86%D8%A7%D8%B5%D9%8A%D9%81-%D8%B2%D9%8A%D8%AA%D9%88%D9%86-%D9%85%D8%AC%D8%A8%D9%88%D8%B1-karaoke-lyrics/3818428_3818428/arrangement",
              "quote": "لما تبقى القسوة نوع من الكرامة"
            },
            {
              "source": "youtube.com",
              "url": "https://www.youtube.com/watch?v=CHOWuxzUuSw",
              "quote": "لما تبقى القسوة نوع من الكرامة"
            }
          ],
          "accepted": [
            "الكرامة"
          ],
          "difficulty": "medium"
        },
        {
          "key": "nassini-el-donia-alam",
          "variant": "missing-word",
          "brief": "«نسيني الدنيا» (راغب علامة). نص البطاقة (cardText) حرفيًا: «نسيني الدنيا نسيني ____». والجواب «العالم». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "نسيني الدنيا",
            "راغب علامة"
          ],
          "readings": [
            {
              "source": "kalimat.anghami.com",
              "url": "https://kalimat.anghami.com/lyrics/103447",
              "quote": "نسيني الدنيا نسيني العالم"
            },
            {
              "source": "fnanen.com",
              "url": "https://fnanen.com/klmat/alaghany/r/raghb-3lamt/nsyny-aldnya.html?arabic=%D9%86%D8%B3%D9%8A%D9%86%D9%8A%20%D8%A7%D9%84%D8%AF%D9%86%D9%8A%D8%A7",
              "quote": "نسيني الدنيا نسيني العالم"
            }
          ],
          "accepted": [
            "العالم"
          ],
          "difficulty": "easy"
        },
        {
          "key": "lv-siilawy-ashanak-nujoum",
          "variant": "missing-word",
          "cardText": "بس عشانك بنزل ____",
          "brief": "«عشانك» (سيلاوي). نص البطاقة (cardText) حرفيًا: «بس عشانك بنزل ____». والجواب «النجوم». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "عشانك",
            "سيلاوي"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "بس عشانك بنزل النجوم بنزلك سما"
            },
            {
              "source": "anghami.com",
              "quote": "بس عشانك بنزل النجوم — سيلاوي"
            }
          ],
          "accepted": [
            "النجوم"
          ],
          "difficulty": "easy"
        },
        {
          "key": "lv-siilawy-qodam-elmawt",
          "variant": "missing-word",
          "cardText": "نروح مكان بعيد نصرخ بأعلى ____",
          "brief": "«قدام الكل» (سيلاوي). نص البطاقة (cardText) حرفيًا: «نروح مكان بعيد نصرخ بأعلى ____». والجواب «صوت». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "قدام الكل",
            "سيلاوي"
          ],
          "readings": [
            {
              "source": "anghami.com",
              "quote": "نروح مكان بعيد نصرخ بأعلى صوت"
            },
            {
              "source": "youtube.com",
              "quote": "نروح مكان بعيد نصرخ بأعلى صوت — سيلاوي"
            }
          ],
          "accepted": [
            "صوت"
          ],
          "difficulty": "easy"
        },
        {
          "key": "lv-elissa-awel-deqiqa-mal",
          "variant": "missing-word",
          "cardText": "من أول دقيقة لحبك قلبي ____",
          "brief": "«من أول دقيقة» (إليسا وسعد لمجرد). نص البطاقة (cardText) حرفيًا: «من أول دقيقة لحبك قلبي ____». والجواب «مال». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "من أول دقيقة",
            "إليسا"
          ],
          "readings": [
            {
              "source": "kalimataghani.com",
              "quote": "دا من أول دقيقة لحبك قلبي مال"
            },
            {
              "source": "youtube.com",
              "quote": "دا من أول دقيقة لحبك قلبي مال — إليسا وسعد لمجرد"
            }
          ],
          "accepted": [
            "مال"
          ],
          "difficulty": "easy"
        },
        {
          "key": "lv-nassif-idman-sheryan",
          "variant": "missing-word",
          "cardText": "حبك عاملي ____ ماشي بدم الشريان",
          "brief": "«مش عم تضبط معي» (ناصيف زيتون). نص البطاقة (cardText) حرفيًا: «حبك عاملي ____ ماشي بدم الشريان». والجواب «إدمان». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "مش عم تضبط معي",
            "ناصيف زيتون"
          ],
          "readings": [
            {
              "source": "kalemat.app",
              "quote": "حبك عاملي ادمان ماشي بدم الشريان"
            },
            {
              "source": "youtube.com",
              "quote": "حبك عاملي إدمان — ناصيف زيتون"
            }
          ],
          "accepted": [
            "إدمان"
          ],
          "difficulty": "easy"
        },
        {
          "key": "lv-wassouf-khesirt-alloum",
          "variant": "missing-word",
          "cardText": "وعلى شانو استحملت ____",
          "brief": "«خسرت كل الناس» (جورج وسوف). نص البطاقة (cardText) حرفيًا: «وعلى شانو استحملت ____». والجواب «اللوم». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "خسرت كل الناس",
            "جورج وسوف"
          ],
          "readings": [
            {
              "source": "tqmagazine.net",
              "quote": "خسرت كل الناس على شانو .. وعلى شانو استحملت اللوم"
            },
            {
              "source": "youtube.com",
              "quote": "وعلى شانو استحملت اللوم — جورج وسوف"
            }
          ],
          "accepted": [
            "اللوم"
          ],
          "difficulty": "easy"
        }
      ],
      "capacity": 5
    },
    {
      "familyKey": "lyric-to-song",
      "name": "اسم الأغنية أو الفنان",
      "description": "بطاقة نصية يرسمها المحرك (D-140): 4 كلمات أو أقل مشهورة من أغنية شامية، واللاعب يكتب اسم الأغنية. السؤال `prompt` هو «وش اسم الأغنية؟» ويطلع عنوان، والكلمات في `cardText` بلا علامات تنصيص ولا سؤال، والبطاقة ما فيها غيرها. الحد (D-141): 4 كلمات معروضة، وما فيها اسم الأغنية ولا أي إجابة مقبولة. النص من البنك بس، حرفيًا: ممنوع كلمات من الذاكرة. والإجابات المقبولة الاسم كما يكتبه الجمهور وكتاباته المنتشرة والاسم اللاتيني لو معروف (D-102، D-124).",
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
          "key": "nassam-wadi",
          "variant": "name-the-song",
          "brief": "«نسّم علينا الهوا» (فيروز). نص البطاقة (cardText) حرفيًا: «من مفرق الوادي». والجواب «نسم علينا الهوا». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "نسّم علينا الهوا",
            "فيروز"
          ],
          "readings": [
            {
              "source": "Karafun",
              "url": "https://www.karafun.com/karaoke/fairuz/nassam-alayna-el-hawa/",
              "quote": "من مفرق الوادي"
            },
            {
              "source": "e3arabi.com",
              "url": "https://e3arabi.com/%D9%81%D9%86%D9%88%D9%86-%D9%88%D8%AA%D8%B3%D9%84%D9%8A%D8%A9/%D9%86%D8%B3%D9%91%D9%8E%D9%85-%D8%B9%D9%84%D9%8A%D9%86%D8%A7-%D8%A7%D9%84%D9%87%D9%88%D9%89/",
              "quote": "مِن مَفرَق الوادي"
            }
          ],
          "accepted": [
            "نسم علينا الهوا",
            "نسم علينا الهوى"
          ],
          "difficulty": "medium"
        },
        {
          "key": "ah-w-noss-kida",
          "variant": "name-the-song",
          "brief": "«آه ونص» (نانسي عجرم). نص البطاقة (cardText) حرفيًا: «مافيش حاجة تيجي كده». والجواب «آه ونص». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "آه ونص",
            "نانسي عجرم"
          ],
          "readings": [
            {
              "source": "Karafun",
              "url": "https://www.karafun.com/karaoke/nancy-ajram/ah-w-noss/",
              "quote": "مافيش حاجة تيجي كده"
            },
            {
              "source": "lyricstranslate.com",
              "url": "https://lyricstranslate.com/en/Nancy-Ajram-Ah-W-Noss-lyrics.html",
              "quote": "مافيش حاجة تيجي كده"
            }
          ],
          "accepted": [
            "آه ونص",
            "آه و نص",
            "Ah W Noss"
          ],
          "difficulty": "medium"
        },
        {
          "key": "kalam-el-nas-yeadem",
          "variant": "name-the-song",
          "brief": "«كلام الناس» (جورج وسوف). نص البطاقة (cardText) حرفيًا: «لا بيقدم ولا يأخر». والجواب «كلام الناس». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "كلام الناس",
            "جورج وسوف"
          ],
          "readings": [
            {
              "source": "fnanen.com",
              "url": "https://fnanen.com/klmat/alaghany/j/jorj-osof/klam-alnas.html?arabic=%D9%83%D9%84%D8%A7%D9%85%20%D8%A7%D9%84%D9%86%D8%A7%D8%B3",
              "quote": "كلام النّاس لا بيقدّم ولا يأخّر"
            },
            {
              "source": "kalimat.anghami.com",
              "url": "https://kalimat.anghami.com/lyrics/105873",
              "quote": "كلام النّاس لا بيقدّم ولا يأخّر"
            }
          ],
          "accepted": [
            "كلام الناس",
            "Kalam El Nas"
          ],
          "difficulty": "easy"
        },
        {
          "key": "agmal-ehsas-begnoun",
          "variant": "name-the-song",
          "brief": "«أجمل إحساس» (إليسا). نص البطاقة (cardText) حرفيًا: «إنك تعشق بجنون». والجواب «أجمل إحساس». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "أجمل إحساس",
            "إليسا"
          ],
          "readings": [
            {
              "source": "wneen.com",
              "url": "https://www.wneen.com/lyrics/13505",
              "quote": "إنك تعشق بجنون"
            },
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A3%D8%AC%D9%85%D9%84_%D8%A5%D8%AD%D8%B3%D8%A7%D8%B3_(%D8%A3%D8%BA%D9%86%D9%8A%D8%A9)",
              "quote": "إنك تعشق بجنون"
            }
          ],
          "accepted": [
            "أجمل إحساس",
            "أجمل إحساس في الكون",
            "Agmal Ehsas"
          ],
          "difficulty": "easy"
        },
        {
          "key": "ya-leil-w-yal-ein-qamar",
          "variant": "name-the-song",
          "brief": "«يا ليل ويالعين» (الشامي). نص البطاقة (cardText) حرفيًا: «ضي القمر عودي». والجواب «يا ليل ويالعين». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "يا ليل ويالعين",
            "الشامي"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "url": "https://www.youtube.com/watch?v=-D9ZrP58iXY",
              "quote": "يا ضي القمر عودي"
            },
            {
              "source": "lyrics-arabic.com",
              "url": "https://www.lyrics-arabic.com/2023/09/lyrics-ya-leil-w-yal-ein-al-shami.html",
              "quote": "يا ضي القمر عودي"
            }
          ],
          "accepted": [
            "يا ليل ويالعين",
            "يا ليل ويا العين",
            "يا ليل والعين",
            "Ya Leil W Yal Ein"
          ],
          "difficulty": "medium"
        },
        {
          "key": "el-bint-el-awiye-sokkar",
          "variant": "name-the-song",
          "brief": "«البنت القوية» (وائل كفوري). نص البطاقة (cardText) حرفيًا: «سكر على مربى». والجواب «البنت القوية». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "البنت القوية",
            "وائل كفوري"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "url": "https://www.youtube.com/watch?v=QqiqISFT15w",
              "quote": "يا ويلي من حبّا .. سكّر على مربّى"
            },
            {
              "source": "lyrics.lyricfind.com",
              "url": "https://lyrics.lyricfind.com/lyrics/wael-kfoury-el-bint-el-awiye",
              "quote": "يا ويلي من حبّها، سكّر على مربّى"
            }
          ],
          "accepted": [
            "البنت القوية",
            "هالبنت القوية",
            "El Bint El Awiye"
          ],
          "difficulty": "medium"
        },
        {
          "key": "lv-saintlevant-deira-ariha",
          "variant": "name-the-song",
          "cardText": "سلملي ع أريحا",
          "brief": "«ديرة» (سانت ليفانت). نص البطاقة (cardText) حرفيًا: «سلملي ع أريحا». والجواب «ديرة». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "ديرة",
            "سانت ليفانت"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "سلملي ع أريحا وسلم ع الديرة"
            },
            {
              "source": "anghami.com",
              "quote": "سلملي ع أريحا وسلم ع الديرة — سانت ليفانت (ديرة)"
            }
          ],
          "accepted": [
            "ديرة",
            "Deira"
          ],
          "difficulty": "easy"
        },
        {
          "key": "lv-elissa-awakher-bard",
          "variant": "name-the-song",
          "cardText": "والناس في عز البرد",
          "brief": "«أواخر الشتا» (إليسا). نص البطاقة (cardText) حرفيًا: «والناس في عز البرد». والجواب «أواخر الشتا». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "أواخر الشتا",
            "إليسا"
          ],
          "readings": [
            {
              "source": "blogspot.com",
              "quote": "والناس في عز البرد يجروا يستخبوا"
            },
            {
              "source": "anghami.com",
              "quote": "والناس في عز البرد يجروا يستخبوا — إليسا (أواخر الشتا)"
            }
          ],
          "accepted": [
            "أواخر الشتا",
            "أواخر الشتاء"
          ],
          "difficulty": "easy"
        },
        {
          "key": "lv-wael-kolna-mamnou",
          "variant": "name-the-song",
          "cardText": "كل شيء ممنوع مرغوب",
          "brief": "«كلنا مننجر» (وائل كفوري). نص البطاقة (cardText) حرفيًا: «كل شيء ممنوع مرغوب». والجواب «كلنا مننجر». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "كلنا مننجر",
            "وائل كفوري"
          ],
          "readings": [
            {
              "source": "almasryalyoum.com",
              "quote": "ماشي الدنيا بالمقلوب .. كل شيء ممنوع مرغوب"
            },
            {
              "source": "youtube.com",
              "quote": "كل شيء ممنوع مرغوب — وائل كفوري (كلنا مننجر)"
            }
          ],
          "accepted": [
            "كلنا مننجر"
          ],
          "difficulty": "medium"
        },
        {
          "key": "lv-wassouf-mazloum",
          "variant": "name-the-song",
          "cardText": "يا بخت اللي بات",
          "brief": "«خسرت كل الناس» (جورج وسوف). نص البطاقة (cardText) حرفيًا: «يا بخت اللي بات». والجواب «خسرت كل الناس». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "خسرت كل الناس",
            "جورج وسوف"
          ],
          "readings": [
            {
              "source": "tqmagazine.net",
              "quote": "انا ما ظلمتش ياللي ظالمني .. يا بخت اللي بات مظلوم"
            },
            {
              "source": "youtube.com",
              "quote": "يا بخت اللي بات مظلوم — جورج وسوف"
            }
          ],
          "accepted": [
            "خسرت كل الناس",
            "خسرت كل الناس علشانه"
          ],
          "difficulty": "easy"
        },
        {
          "key": "lv-elissa-deqiqa-nejma",
          "variant": "name-the-song",
          "cardText": "إرسمني في ليلك نجمة",
          "brief": "«من أول دقيقة» (إليسا وسعد لمجرد). نص البطاقة (cardText) حرفيًا: «إرسمني في ليلك نجمة». والجواب «من أول دقيقة». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "من أول دقيقة",
            "إليسا"
          ],
          "readings": [
            {
              "source": "kalimataghani.com",
              "quote": "إرسمني في ليلك نجمة ضيها يلمع في العين"
            },
            {
              "source": "youtube.com",
              "quote": "إرسمني في ليلك نجمة — إليسا وسعد لمجرد"
            }
          ],
          "accepted": [
            "من أول دقيقة"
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
          "capacity": 7,
          "prompt": "وش الأغنية؟"
        }
      ],
      "capacity": 7
    },
    {
      "familyKey": "duet-song",
      "name": "وش الأغنية اللي جمعتهم؟",
      "description": "صورة حقيقية وحدة فيها المغنيين الاثنين مع بعض، واللاعب يقول الأغنية اللي جمعتهم. المسموح بس الثنائيات اللي في القائمة (content-sources/music/levantine-music/duets.json): وائل كفوري ونوال الزغبي، فضل شاكر ويارا، مروان خوري وكارول سماحة، إليسا وسعد لمجرد، نانسي عجرم وMarshmello. لازم يبان وجه الاثنين بوضوح، وما في الصورة أي كتابة فيها اسم الأغنية أو أسماؤهم. imageSubject هو search من answers، وimageKind «person». لو ما فيه صورة تجمعهم، اترك الثنائي.",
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
          "answer": "مين حبيبي أنا",
          "accepted": [
            "مين حبيبي انا",
            "مين حبيبي",
            "Min Habibi Ana",
            "Meen Habibi Ana"
          ],
          "search": "Wael Kfoury وائل كفوري and Nawal Al Zoghbi نوال الزغبي together"
        },
        {
          "answer": "خدني معك",
          "accepted": [
            "خذني معك",
            "آخدني معك",
            "اخدني معك",
            "خدني معاك",
            "Khedni Maak",
            "Akhedni Maak"
          ],
          "search": "Fadel Chaker فضل شاكر and Yara Lebanese singer يارا together"
        },
        {
          "answer": "يا رب",
          "accepted": [
            "يارب",
            "Ya Rab",
            "Ya Rabb"
          ],
          "search": "Marwan Khoury مروان خوري and Carole Samaha كارول سماحة together"
        },
        {
          "answer": "من أول دقيقة",
          "accepted": [
            "من اول دقيقة",
            "من اول دقيقه",
            "أول دقيقة",
            "Min Awel Dekika",
            "Men Awel De2e2a"
          ],
          "search": "Elissa Lebanese singer إليسا and Saad Lamjarred سعد لمجرد together"
        },
        {
          "answer": "صح صح",
          "accepted": [
            "صح",
            "Sah Sah",
            "Sa7 Sa7"
          ],
          "search": "Nancy Ajram نانسي عجرم and Marshmello DJ together"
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
