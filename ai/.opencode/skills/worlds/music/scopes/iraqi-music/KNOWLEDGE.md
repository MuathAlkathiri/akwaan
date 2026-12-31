# Scope Knowledge Profile: iraqi-music

## Identity / Boundaries
Iraqi music as players in the region know it: «أغاني عراقية». See SCOPE.md for
the boundary. ماجد المهندس stays in `gulf-music` by owner decision; do not
duplicate him here.

## Strong Content Territories
Strong: Iraqi طرب and maqam legends (كاظم الساهر, ناظم الغزالي, حاتم العراقي)
alongside modern Iraqi hits widely loved across Saudi and the Gulf (سيف نبيل,
رحمة رياض, محمود التركي, أصيل هميم, علي صابر).

## Weak / Boring Territories
Weak: chart positions, view counts, label and producer credits, exact
recording dates.

# Iraqi Music Knowledge

## Safe Entity Sets

- Golden era / طرب: ناظم الغزالي, كاظم الساهر, حاتم العراقي, إلهام المدفعي,
  سعدون جابر, ياس خضر, رضا العبدالله.
- Modern & current Iraqi pop (2015–2026): سيف نبيل, رحمة رياض, محمود التركي,
  أصيل هميم, علي صابر, محمد السالم, حسام الرسام, نور الزين, وليد الشامي,
  أوراس ستار, سيف عامر, مصطفى العبدالله.
- Signature songs and albums widely recognizable and stably attributed.

## Stable Classifications

Artist-to-song, artist-to-album, artist-to-nickname, and artist-to-era
associations are deterministic and safe for flagship material.

## Ambiguity and Sources

- ماجد المهندس is assigned to `gulf-music` and excluded here to prevent
  cross-scope overlap.
- Iraqi folk songs covered by many singers (such as traditional تراث pieces)
  must not be asked as single-artist attribution.
- Streaming and chart statistics are banned unless date-bound.
- Arabic spellings must match established usage.


---

## Machine-Readable Family Catalog

الكتلة أدناه هي الصورة المهيكلة لعوائل سكوب **الأغاني العراقية (`music.iraqi-music`)**. أعمدتها الأربعة هي لوح عالم الأغاني (§3.1): توقيع العالم «من أول نغمة» (`first-note`، يدوي — المحرك ما يولّده) مع النواة المشتركة — اقرأ خصمك ومين أقرب والقنبلة. القنبلة صورة حقيقية فقط والصوت ممنوع فيها (§25.4)، والسؤال في كل عائلة قنبلة هو `prompt` الـ variant حرفيًا. مقاطع «تقليد الصوت» يجيبها المحرك من معاينة الأغنية الرسمية في iTunes (`audioSource: song-preview`)، وحقوقها استرشادية وليست مُخلاة (D-012).

```akwaan-families
{
  "version": 1,
  "scope": "music.iraqi-music",
  "audioSource": "song-preview",
  "families": [
    {
      "familyKey": "artist-nickname",
      "name": "لقب الفنان",
      "description": "لقب مشهور لـفنان عراقي من السكوب، واللاعب يختار صاحبه من 4 فنانين («القيصر» → كاظم الساهر، «عندليب العراق» → حاتم العراقي، «صوت الأرض العراقية / أبو الفنون» عند ثبوته). اللقب لازم يكون لفنان واحد بس؛ لقب يتشاركه أكثر من فنان ما ينسأل إلا إذا الخيارات فيها واحد بس من أصحابه. بس الألقاب اللي تخلي الواحد يفكر شوي. ممنوع اللقب اللي يعرفه كل الناس مثل «كوكب الشرق»، وممنوع نسأل نفس اللقب بالعكس.",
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
      "capacity": 25
    },
    {
      "familyKey": "song-artist",
      "name": "صاحب الأغنية",
      "description": "أغنية مشهورة من الأغاني العراقية، واللاعب يختار مين غنّاها من 4 فنانين (مثل «عشق موت» لسيف نبيل أو «عاشق مجنون» لمحمود التركي أو «زيديني عشقاً» لكاظم الساهر). الأغنية لازم تكون منسوبة لفنان واحد بلا خلاف؛ الأغاني التراثية المعادة أو اللي غنّاها أكثر من فنان ما تنسأل. الفنانون في السكوب: كاظم الساهر، حاتم العراقي، سيف نبيل، رحمة رياض، محمود التركي، أصيل هميم، علي صابر، محمد السالم، حسام الرسام، نور الزين، وليد الشامي (بدون ماجد المهندس).",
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
          "key": "iq-kazem-zidini-ishqan",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «زيديني عشقاً»؟",
          "brief": "أغنية «زيديني عشقاً» من أشهر قصائد نزار قباني التي لحّنها وغنّاها كاظم الساهر في ألبوم «مدرسة الحب» عام 1997.",
          "subject": [
            "زيديني عشقاً",
            "كاظم الساهر"
          ],
          "options": [
            "كاظم الساهر",
            "حاتم العراقي",
            "حسام الرسام",
            "وليد الشامي"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%85%D8%AF%D8%B1%D8%B3%D8%A9_%D8%A7%D9%84%D8%AD%D8%A8_(%D8%A3%D9%84%D8%A8%D9%88%D9%85)",
              "quote": "ألبوم «مدرسة الحب» لكاظم الساهر (1997) يضم أغنية «زيديني عشقاً» من كلمات نزار قباني."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "iq-kazem-ana-wa-layla",
          "variant": "song-to-artist",
          "prompt": "مين غنّى قصيدة «أنا وليلى»؟",
          "brief": "«أنا وليلى» من أشهر قصائد كاظم الساهر الغنائية، كتبها حسن المرواني وصدرت في ألبوم «أنا وليلى» عام 1998.",
          "subject": [
            "أنا وليلى",
            "كاظم الساهر"
          ],
          "options": [
            "كاظم الساهر",
            "علي صابر",
            "حاتم العراقي",
            "سيف نبيل"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A3%D9%86%D8%A7_%D9%88%D9%84%D9%8A%D9%84%D9%89_(%D8%A3%D9%84%D8%A8%D9%88%D9%85)",
              "quote": "أغنية «أنا وليلى» غناء وألحان كاظم الساهر وكلمات حسن المرواني (1998)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "iq-kazem-ha-habibi",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «ها حبيبي»؟",
          "brief": "«ها حبيبي» من أبرز أغاني كاظم الساهر الشهيرة في منتصف التسعينيات من كلمات كريم العراقي.",
          "subject": [
            "ها حبيبي",
            "كاظم الساهر"
          ],
          "options": [
            "كاظم الساهر",
            "حسام الرسام",
            "نور الزين",
            "محمد السالم"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%83%D8%A7%D8%B8%D9%85_%D8%A7%D9%84%D8%B3%D8%A7%D9%87%D8%B1",
              "quote": "أغنية «ها حبيبي» من غناء كاظم الساهر وكلمات الشاعر كريم العراقي."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "iq-kazem-ahibini-bila-oqad",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «أحبيني بلا عقد»؟",
          "brief": "«أحبيني بلا عقد» من قصائد نزار قباني التي غنّاها كاظم الساهر في ألبوم «حافية القدمين» عام 2003.",
          "subject": [
            "أحبيني بلا عقد",
            "كاظم الساهر"
          ],
          "options": [
            "كاظم الساهر",
            "وليد الشامي",
            "محمود التركي",
            "حاتم العراقي"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%AD%D8%A7%D9%81%D9%8A%D8%A9_%D8%A7%D9%84%D9%82%D8%AF%D9%85%D9%8A%D9%86_(%D8%A3%D9%84%D8%A8%D9%88%D9%85)",
              "quote": "أغنية «أحبيني بلا عقد» ضمن ألبوم «حافية القدمين» لكاظم الساهر عام 2003."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "iq-kazem-qoli-ahibak",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «قولي أحبك»؟",
          "brief": "«قولي أحبك» من أشهر أغاني كاظم الساهر الرومانسية من كلمات نزار قباني.",
          "subject": [
            "قولي أحبك",
            "كاظم الساهر"
          ],
          "options": [
            "كاظم الساهر",
            "سيف نبيل",
            "علي صابر",
            "حسام الرسام"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%83%D8%A7%D8%B8%D9%85_%D8%A7%D9%84%D8%B3%D8%A7%D9%87%D8%B1",
              "quote": "قصيدة «قولي أحبك» من كلمات نزار قباني وغناء وألحان كاظم الساهر."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "iq-saif-ishq-mawt",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «عشق موت»؟",
          "brief": "«عشق موت» من أشهر الأغاني العراقية الحديثة التي طرحها سيف نبيل عام 2018 وحققت انتشاراً واسعاً.",
          "subject": [
            "عشق موت",
            "سيف نبيل"
          ],
          "options": [
            "سيف نبيل",
            "محمود التركي",
            "نور الزين",
            "محمد السالم"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B3%D9%8A%D9%81_%D9%86%D8%A8%D9%8A%D9%84",
              "quote": "أصدر الفنان العراقي سيف نبيل أغنية «عشق موت» عام 2018."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "iq-saif-ghalay-inta",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «غلاي أنت»؟",
          "brief": "«غلاي أنت» أغنية عراقية شهيرة غنّاها سيف نبيل وحققت مئات الملايين من المشاهدات.",
          "subject": [
            "غلاي أنت",
            "سيف نبيل"
          ],
          "options": [
            "سيف نبيل",
            "علي صابر",
            "محمود التركي",
            "وليد الشامي"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B3%D9%8A%D9%81_%D9%86%D8%A8%D9%8A%D9%84",
              "quote": "أغنية «غلاي أنت» من أبرز أعمال سيف نبيل الغنائية."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "iq-saif-qalb-thani",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «قلب ثاني»؟",
          "brief": "«قلب ثاني» من أبرز أغاني سيف نبيل الرومانسية الشهيرة.",
          "subject": [
            "قلب ثاني",
            "سيف نبيل"
          ],
          "options": [
            "سيف نبيل",
            "حسام الرسام",
            "نور الزين",
            "حاتم العراقي"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B3%D9%8A%D9%81_%D9%86%D8%A8%D9%8A%D9%84",
              "quote": "«قلب ثاني» من الأغاني المنفردة الشهيرة للفنان العراقي سيف نبيل."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "iq-saif-balqees-momken",
          "variant": "duet-partner",
          "prompt": "مع مين غنّى سيف نبيل دويتو «ممكن»؟",
          "brief": "دويتو «ممكن» جمع الفنان العراقي سيف نبيل مع الفنانة بلقيس وصدر عام 2021.",
          "subject": [
            "ممكن",
            "سيف نبيل",
            "بلقيس"
          ],
          "options": [
            "بلقيس",
            "رحمة رياض",
            "أصيل هميم",
            "شذى حسون"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B3%D9%8A%D9%81_%D9%86%D8%A8%D9%8A%D9%84",
              "quote": "قدّم سيف نبيل دويتو «ممكن» بمشاركة الفنانة بلقيس في مايو 2021."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "iq-mahmoud-ashiq-majnoon",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «عاشق مجنون»؟",
          "brief": "«عاشق مجنون» أغنية عراقية تصدّرت الترند العربي عام 2023 من غناء محمود التركي.",
          "subject": [
            "عاشق مجنون",
            "محمود التركي"
          ],
          "options": [
            "محمود التركي",
            "سيف نبيل",
            "نور الزين",
            "محمد السالم"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%85%D8%AD%D9%85%D9%88%D8%AF_%D8%A7%D9%84%D8%AA%D8%B1%D9%83%D9%8A",
              "quote": "طرح محمود التركي أغنية «عاشق مجنون» في أبريل 2023 وحققت انتشاراً واسعاً."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "iq-mahmoud-hasid-rohi",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «حاسد روحي»؟",
          "brief": "«حاسد روحي» من أشهر أغاني محمود التركي التي انتشرت عربياً بقوة.",
          "subject": [
            "حاسد روحي",
            "محمود التركي"
          ],
          "options": [
            "محمود التركي",
            "علي صابر",
            "سيف نبيل",
            "وليد الشامي"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%85%D8%AD%D9%85%D9%88%D8%AF_%D8%A7%D9%84%D8%AA%D8%B1%D9%83%D9%8A",
              "quote": "أغنية «حاسد روحي» من أبرز أغاني الفنان العراقي محمود التركي."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "iq-rahma-waed-minni",
          "variant": "song-to-artist",
          "prompt": "مين غنّت أغنية «وعد مني»؟",
          "brief": "«وعد مني» أغنية عراقية شهيرة أصدرتها رحمة رياض عام 2018 وحققت نجاحاً كبيراً.",
          "subject": [
            "وعد مني",
            "رحمة رياض"
          ],
          "options": [
            "رحمة رياض",
            "أصيل هميم",
            "شذى حسون",
            "دموع تحسين"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B1%D8%AD%D9%85%D8%A9_%D8%B1%D9%8A%D8%A7%D8%B6",
              "quote": "أطلقت رحمة رياض أغنية «وعد مني» في أغسطس 2018 وحققت انتشاراً واسعاً."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "iq-rahma-alkawkab",
          "variant": "song-to-artist",
          "prompt": "مين غنّت أغنية «الكوكب»؟",
          "brief": "«الكوكب» أغنية عراقية حديثة غنّتها رحمة رياض وتصدّرت القوائم العربية.",
          "subject": [
            "الكوكب",
            "رحمة رياض"
          ],
          "options": [
            "رحمة رياض",
            "أصيل هميم",
            "شذى حسون",
            "داليا مبارك"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B1%D8%AD%D9%85%D8%A9_%D8%B1%D9%8A%D8%A7%D8%B6",
              "quote": "طرحت رحمة رياض أغنية «الكوكب» عام 2021."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "iq-aseel-sir-alhayat",
          "variant": "song-to-artist",
          "prompt": "مين غنّت أغنية «سر الحياة»؟",
          "brief": "«سر الحياة» أغنية عراقية شهيرة غنّتها أصيل هميم عام 2019 وحققت انتشاراً كاسحاً.",
          "subject": [
            "سر الحياة",
            "أصيل هميم"
          ],
          "options": [
            "أصيل هميم",
            "رحمة رياض",
            "شذى حسون",
            "بلقيس"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A3%D8%B5%D9%8A%D9%84_%D9%87%D9%85%D9%8A%D9%85",
              "quote": "أصدرت الفنانة العراقية أصيل هميم أغنية «سر الحياة» عام 2019."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "iq-aseel-elmafrood",
          "variant": "song-to-artist",
          "prompt": "مين غنّت أغنية «المفروض»؟",
          "brief": "«المفروض» من أشهر الأغاني العراقية التي غنّتها أصيل هميم.",
          "subject": [
            "المفروض",
            "أصيل هميم"
          ],
          "options": [
            "أصيل هميم",
            "رحمة رياض",
            "دموع تحسين",
            "شذى حسون"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A3%D8%B5%D9%8A%D9%84_%D9%87%D9%85%D9%8A%D9%85",
              "quote": "أغنية «المفروض» من أبرز الأعمال المنفردة للفنانة أصيل هميم."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "iq-alisaber-almaqool",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «المعقول»؟",
          "brief": "«المعقول» من أشهر الأغاني العراقية التي غنّاها الفنان علي صابر.",
          "subject": [
            "المعقول",
            "علي صابر"
          ],
          "options": [
            "علي صابر",
            "نور الزين",
            "حسام الرسام",
            "حاتم العراقي"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B9%D9%84%D9%8A_%D8%B5%D8%A7%D8%A8%D8%B1",
              "quote": "قدّم الفنان العراقي علي صابر أغنية «المعقول» التي حققت شهرة واسعة."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "iq-alisaber-allah-yisahelak",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «الله يسهلك»؟",
          "brief": "«الله يسهلك» من أنجح الأغاني العراقية العاطفية للفنان علي صابر.",
          "subject": [
            "الله يسهلك",
            "علي صابر"
          ],
          "options": [
            "علي صابر",
            "سيف نبيل",
            "محمود التركي",
            "نور الزين"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B9%D9%84%D9%8A_%D8%B5%D8%A7%D8%A8%D8%B1",
              "quote": "أغنية «الله يسهلك» من أبرز أغاني علي صابر."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "iq-hatem-shlouma",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «شعلومه»؟",
          "brief": "«شعلومه» من أشهر الأغاني العراقية للفنان حاتم العراقي.",
          "subject": [
            "شعلومه",
            "حاتم العراقي"
          ],
          "options": [
            "حاتم العراقي",
            "كاظم الساهر",
            "حسام الرسام",
            "وليد الشامي"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%AD%D8%A7%D8%AA%D9%85_%D8%A7%D9%84%D8%B9%D8%B1%D8%A7%D9%82%D9%8A",
              "quote": "أغنية «شعلومه» من أشهر أعمال الفنان حاتم العراقي."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "iq-hatem-ya-teir",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «يا طير يا مسافر له»؟",
          "brief": "«يا طير يا مسافر له» من كلاسيكيات حاتم العراقي الشهيرة.",
          "subject": [
            "يا طير يا مسافر له",
            "حاتم العراقي"
          ],
          "options": [
            "حاتم العراقي",
            "حسام الرسام",
            "كاظم الساهر",
            "علي صابر"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%AD%D8%A7%D8%AA%D9%85_%D8%A7%D9%84%D8%B9%D8%B1%D8%A7%D9%82%D9%8A",
              "quote": "أغنية «يا طير يا مسافر له» من أشهر أغاني حاتم العراقي."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "iq-waleed-ahibbah-kalsh",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «أحبه كلش»؟",
          "brief": "«أحبه كلش» أغنية شهيرة غنّاها وليد الشامي وحققت انتشاراً واسعاً في الخليج والعراق.",
          "subject": [
            "أحبه كلش",
            "وليد الشامي"
          ],
          "options": [
            "وليد الشامي",
            "حاتم العراقي",
            "سيف نبيل",
            "محمد السالم"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%88%D9%84%D9%8A%D8%AF_%D8%A7%D9%84%D8%B4%D8%A7%D9%85%D9%8A",
              "quote": "«أحبه كلش» من أشهر أغاني الفنان العراقي وليد الشامي."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "iq-waleed-hala-hala",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «هلا هلا»؟",
          "brief": "«هلا هلا» من أبرز أغاني وليد الشامي الإيقاعية الشهيرة.",
          "subject": [
            "هلا هلا",
            "وليد الشامي"
          ],
          "options": [
            "وليد الشامي",
            "نور الزين",
            "حسام الرسام",
            "علي صابر"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%88%D9%84%D9%8A%D8%AF_%D8%A7%D9%84%D8%B4%D8%A7%D9%85%D9%8A",
              "quote": "أغنية «هلا هلا» من أعمال وليد الشامي."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "iq-mohammed-salem-qalb-qalb",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «قلب قلب»؟",
          "brief": "«قلب قلب» أغنية عراقية شهيرة أطلقها محمد السالم وحققت انتشاراً واسعاً.",
          "subject": [
            "قلب قلب",
            "محمد السالم"
          ],
          "options": [
            "محمد السالم",
            "نور الزين",
            "سيف نبيل",
            "محمود التركي"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%85%D8%AD%D9%85%D8%AF_%D8%A7%D9%84%D8%B3%D8%A7%D9%84%D9%85_(%D9%85%D8%BA%D9%86%D9%8A)",
              "quote": "اشتهر محمد السالم بأغنية «قلب قلب»."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "iq-noor-alzein-yadak-bilras",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «يدك بالراس»؟",
          "brief": "«يدك بالراس» أغنية عراقية شعبية شهيرة غنّاها نور الزين.",
          "subject": [
            "يدك بالراس",
            "نور الزين"
          ],
          "options": [
            "نور الزين",
            "محمد السالم",
            "محمود التركي",
            "حسام الرسام"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%86%D9%88%D8%B1_%D8%A7%D9%84%D8%B2%D9%8A%D9%86",
              "quote": "«يدك بالراس» من أشهر أغاني الفنان العراقي نور الزين."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "iq-hossam-min-zaalak",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «من زعلك»؟",
          "brief": "«من زعلك» من أشهر الأغاني العراقية للفنان حسام الرسام.",
          "subject": [
            "من زعلك",
            "حسام الرسام"
          ],
          "options": [
            "حسام الرسام",
            "حاتم العراقي",
            "علي صابر",
            "كاظم الساهر"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%AD%D8%B3%D8%A7%D9%85_%D8%A7%D9%84%D8%B1%D8%B3%D8%A7%D9%85",
              "quote": "أغنية «من زعلك» من أبرز أعمال الفنان العراقي حسام الرسام."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "iq-artist-to-song-rahma",
          "variant": "artist-to-song",
          "prompt": "أي وحدة من هالأغاني غنّتها رحمة رياض؟",
          "brief": "«أصعد للكمر» من أبرز أغاني رحمة رياض، بينما «سر الحياة» لأصيل هميم و«عشق موت» لسيف نبيل و«عاشق مجنون» لمحمود التركي.",
          "subject": [
            "أصعد للكمر",
            "رحمة رياض"
          ],
          "options": [
            "أصعد للكمر",
            "سر الحياة",
            "عشق موت",
            "عاشق مجنون"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B1%D8%AD%D9%85%D8%A9_%D8%B1%D9%8A%D8%A7%D8%B6",
              "quote": "قدّمت رحمة رياض أغنية «أصعد للكمر» عام 2022."
            }
          ],
          "difficulty": "easy"
        }
      ]
    },
    {
      "familyKey": "title-completion",
      "name": "كمّل اسم الأغنية",
      "description": "بداية عنوان أغنية عراقية مشهورة، واللاعب يختار الكلمة أو الكلمتين اللي تكمّله من 4 خيارات. عنوان الأغنية فقط وليس كلماتها، والجزء الظاهر أقصاه 4 كلمات (لا مقاطع من كلمات الأغاني). الخيارات الغلط كلمات معقولة تنفع لعنوان أغنية. الكلمة الناقصة لازم تلخبط: فيه كلمتين على الأقل تركب في العنوان. ممنوع عنوان يعرفه الكل من أول كلمة.",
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
          "key": "tc-iq-kazem-zidini",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية كاظم الساهر: «زيديني ...»",
          "brief": "«زيديني عشقاً» من أشهر أغاني كاظم الساهر من شعر نزار قباني.",
          "subject": [
            "زيديني عشقاً",
            "كاظم الساهر"
          ],
          "options": [
            "عشقاً",
            "شوقاً",
            "قرباً",
            "حباً"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%85%D8%AF%D8%B1%D8%B3%D8%A9_%D8%A7%D9%84%D8%AD%D8%A8_(%D8%A3%D9%84%D8%A8%D9%88%D9%85)",
              "quote": "أغنية «زيديني عشقاً» ضمن ألبوم «مدرسة الحب» لكاظم الساهر."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-iq-kazem-madrasat",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية كاظم الساهر: «مدرسة ...»",
          "brief": "«مدرسة الحب» عنوان ألبوم وأغنية شهيرة لكاظم الساهر عام 1997.",
          "subject": [
            "مدرسة الحب",
            "كاظم الساهر"
          ],
          "options": [
            "الحب",
            "العشق",
            "الشوق",
            "الغرام"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%85%D8%AF%D8%B1%D8%B3%D8%A9_%D8%A7%D9%84%D8%AD%D8%A8_(%D8%A3%D9%84%D8%A8%D9%88%D9%85)",
              "quote": "«مدرسة الحب» ألبوم وأغنية لكاظم الساهر من شعر نزار قباني."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-iq-kazem-hafiyat",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية كاظم الساهر: «حافية ...»",
          "brief": "«حافية القدمين» من أشهر أغاني وألبومات كاظم الساهر (2003).",
          "subject": [
            "حافية القدمين",
            "كاظم الساهر"
          ],
          "options": [
            "القدمين",
            "الكفين",
            "العينين",
            "الشفتين"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%AD%D8%A7%D9%81%D9%8A%D8%A9_%D8%A7%D9%84%D9%82%D8%AF%D9%85%D9%8A%D9%86_(%D8%A3%D9%84%D8%A8%D9%88%D9%85)",
              "quote": "«حافية القدمين» ألبوم وأغنية لكاظم الساهر صدرت عام 2003."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-iq-kazem-koll-ama-akbar",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية كاظم الساهر: «كل عام وأنتِ ...»",
          "brief": "«كل عام وأنتِ حبيبتي» من أشهر قصائد نزار قباني بصوت كاظم الساهر.",
          "subject": [
            "كل عام وأنتِ حبيبتي",
            "كاظم الساهر"
          ],
          "options": [
            "حبيبتي",
            "أميرتي",
            "عشيقتي",
            "ملهمتي"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%83%D8%A7%D8%B8%D9%85_%D8%A7%D9%84%D8%B3%D8%A7%D9%87%D8%B1",
              "quote": "أغنية «كل عام وأنتِ حبيبتي» من كلمات نزار قباني وغناء كاظم الساهر."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-iq-saif-ishq-mawt",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية سيف نبيل: «عشق ...»",
          "brief": "«عشق موت» من أشهر أغاني سيف نبيل التي صدرت عام 2018.",
          "subject": [
            "عشق موت",
            "سيف نبيل"
          ],
          "options": [
            "موت",
            "عمر",
            "روح",
            "ليل"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B3%D9%8A%D9%81_%D9%86%D8%A8%D9%8A%D9%84",
              "quote": "«عشق موت» أغنية شهيرة لسيف نبيل (2018)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-iq-mahmoud-ashiq-majnoon",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية محمود التركي: «عاشق ...»",
          "brief": "«عاشق مجنون» أغنية محمود التركي الشهيرة لعام 2023.",
          "subject": [
            "عاشق مجنون",
            "محمود التركي"
          ],
          "options": [
            "مجنون",
            "ولهان",
            "حيران",
            "سهران"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%85%D8%AD%D9%85%D9%88%D8%AF_%D8%A7%D9%84%D8%AA%D8%B1%D9%83%D9%8A",
              "quote": "«عاشق مجنون» أغنية لمحمود التركي صدرت عام 2023."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-iq-mahmoud-hasid-rohi",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية محمود التركي: «حاسد ...»",
          "brief": "«حاسد روحي» من أبرز أغاني محمود التركي.",
          "subject": [
            "حاسد روحي",
            "محمود التركي"
          ],
          "options": [
            "روحي",
            "قلبي",
            "عيني",
            "وقتي"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%85%D8%AD%D9%85%D9%88%D8%AF_%D8%A7%D9%84%D8%AA%D8%B1%D9%83%D9%8A",
              "quote": "«حاسد روحي» أغنية شهيرة للفنان العراقي محمود التركي."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-iq-aseel-sir-alhayat",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية أصيل هميم: «سر ...»",
          "brief": "«سر الحياة» أشهر أغاني أصيل هميم عام 2019.",
          "subject": [
            "سر الحياة",
            "أصيل هميم"
          ],
          "options": [
            "الحياة",
            "السعادة",
            "المحبة",
            "العيون"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A3%D8%B5%D9%8A%D9%84_%D9%87%D9%85%D9%8A%D9%85",
              "quote": "أغنية «سر الحياة» للفنانة أصيل هميم (2019)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-iq-rahma-waed-minni",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية رحمة رياض: «وعد ...»",
          "brief": "«وعد مني» من أنجح أغاني رحمة رياض (2018).",
          "subject": [
            "وعد مني",
            "رحمة رياض"
          ],
          "options": [
            "مني",
            "لقلبك",
            "علينا",
            "عمر"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B1%D8%AD%D9%85%D8%A9_%D8%B1%D9%8A%D8%A7%D8%B6",
              "quote": "«وعد مني» أغنية رحمة رياض الصادرة عام 2018."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-iq-rahma-asaad-lilgamar",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية رحمة رياض: «أصعد ...»",
          "brief": "«أصعد للكمر» أغنية عراقية شهيرة غنّتها رحمة رياض عام 2022.",
          "subject": [
            "أصعد للكمر",
            "رحمة رياض"
          ],
          "options": [
            "للكمر",
            "للغيم",
            "للنجم",
            "للسما"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B1%D8%AD%D9%85%D8%A9_%D8%B1%D9%8A%D8%A7%D8%B6",
              "quote": "أغنية «أصعد للكمر» لرحمة رياض (2022)."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "tc-iq-waleed-ahibbah-kalsh",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية وليد الشامي: «أحبه ...»",
          "brief": "«أحبه كلش» من أبرز أغاني وليد الشامي الشهيرة.",
          "subject": [
            "أحبه كلش",
            "وليد الشامي"
          ],
          "options": [
            "كلش",
            "واجد",
            "حيل",
            "كثير"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%88%D9%84%D9%8A%D8%AF_%D8%A7%D9%84%D8%B4%D8%A7%D9%85%D9%8A",
              "quote": "«أحبه كلش» أغنية للفنان العراقي وليد الشامي."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-iq-alisaber-allah-yisahelak",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية علي صابر: «الله ...»",
          "brief": "«الله يسهلك» من أشهر أغاني علي صابر.",
          "subject": [
            "الله يسهلك",
            "علي صابر"
          ],
          "options": [
            "يسهلك",
            "يصبرك",
            "يعوضك",
            "يوفقك"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B9%D9%84%D9%8A_%D8%B5%D8%A7%D8%A8%D8%B1",
              "quote": "«الله يسهلك» أغنية شهيرة لعلي صابر."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-iq-noor-yadak-bilras",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية نور الزين: «يدك ...»",
          "brief": "«يدك بالراس» من أبرز أغاني نور الزين الشعبية.",
          "subject": [
            "يدك بالراس",
            "نور الزين"
          ],
          "options": [
            "بالراس",
            "بالقلب",
            "بالبال",
            "بالروح"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%86%D9%88%D8%B1_%D8%A7%D9%84%D8%B2%D9%8A%D9%86",
              "quote": "«يدك بالراس» أغنية لنور الزين."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "tc-iq-hatem-ya-teir",
          "variant": "complete-first-word",
          "prompt": "كمّل بداية أغنية حاتم العراقي: «... يا مسافر له»",
          "brief": "«يا طير يا مسافر له» من أشهر أغاني حاتم العراقي.",
          "subject": [
            "يا طير يا مسافر له",
            "حاتم العراقي"
          ],
          "options": [
            "يا طير",
            "يا شوق",
            "يا ليل",
            "يا غيم"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%AD%D8%A7%D8%AA%D9%85_%D8%A7%D9%84%D8%B9%D8%B1%D8%A7%D9%82%D9%8A",
              "quote": "«يا طير يا مسافر له» من كلاسيكيات حاتم العراقي."
            }
          ],
          "difficulty": "medium"
        }
      ]
    },
    {
      "familyKey": "which-came-first",
      "name": "أيّهم نزل أول؟",
      "description": "أربع أغاني أو ألبومات عراقية مشهورة من حقب مختلفة، واللاعب يختار الأقدم (أو الأحدث) إصداراً. لازم يكون فيه فارق زمني واضح وموثّق بين الخيارات بدون تعادل في نفس السنة.",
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
          "brief": "أربع أغاني عراقية مشهورة، والمطلوب الأقدم نزولاً"
        },
        {
          "key": "newest-song",
          "name": "أحدث أغنية",
          "brief": "أربع أغاني عراقية مشهورة، والمطلوب الأحدث نزولاً"
        }
      ],
      "capacity": 80
    },
    {
      "familyKey": "release-year",
      "name": "سنة نزول الأغنية",
      "description": "سنة نزول أغنية أو ألبوم مشهور من الأغاني العراقية، على مسطرة سنوات. السنة لازم تكون ثابتة ومتفق عليها (أول إصدار، مو إعادة توزيع). بس الأغاني اللي لها ذكرى عند الناس: ضربة موسم أو أغنية مناسبة أو أغنية مسلسل.",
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
      "capacity": 140,
      "closestSliderMode": "numeric-references"
    },
    {
      "familyKey": "era-timeline",
      "name": "وين تقع على الخط؟",
      "description": "موضع أغنية مشهورة من الأغاني العراقية على خط زمني بين أغنيتين أيقونيتين من نفس السكوب، بدون أي أرقام أو سنوات في السؤال: «وين تقع أغنية [X] بين [أغنية قديمة أيقونية] و[أغنية حديثة أيقونية]؟». المرساتان يعرفهما الكل ومتباعدتان بسنين كثيرة، وأغنية المطلوبة سنة نزولها ثابتة ومتفق عليها (أول إصدار، مو إعادة توزيع) وتقع بينهما بوضوح وبعيد عن منتصف الخط. ممنوع ذكر أي سنة أو رقم، وممنوع صياغة «قبل/بعد مباشرة»، وممنوع مرساتين بينهما أقل من 8 أغاني معروفة (D-134). السؤال: «وين تقع «X» بين «A» و«B»؟». بس الأغاني اللي لها ذكرى عند الناس.",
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
          "key": "et-iq-taal-2018",
          "prompt": "وين تقع «تعال» بين «زيديني عشقاً» و«عاشق مجنون»؟",
          "brief": "صدرت أغنية «تعال» لعلي جاسم ومحمود التركي عام 2018 بين «زيديني عشقاً» (1997) و«عاشق مجنون» (2023).",
          "subject": [
            "تعال",
            "محمود التركي",
            "علي جاسم"
          ],
          "correctValue": 2018,
          "slider": {
            "mode": "between-anchors",
            "min": 1997,
            "max": 2023,
            "step": 1,
            "leftAnchor": "زيديني عشقاً — كاظم الساهر",
            "rightAnchor": "عاشق مجنون — محمود التركي"
          },
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "quote": "صدرت أغنية «زيديني عشقاً» لكاظم الساهر في ألبوم مدرسة الحب عام 1997."
            },
            {
              "source": "youtube.com",
              "quote": "صدرت أغنية «عاشق مجنون» لمحمود التركي في أبريل 2023."
            },
            {
              "source": "ar.wikipedia.org",
              "quote": "صدرت أغنية «تعال» لعلي جاسم ومحمود التركي ومصطفى العبدالله عام 2018."
            }
          ],
          "difficulty": "easy",
          "variant": "between-songs"
        },
        {
          "key": "et-iq-waed-minni-2018",
          "prompt": "وين تقع «وعد مني» بين «زيديني عشقاً» و«عاشق مجنون»؟",
          "brief": "صدرت أغنية «وعد مني» لرحمة رياض عام 2018 بين «زيديني عشقاً» (1997) و«عاشق مجنون» (2023).",
          "subject": [
            "وعد مني",
            "رحمة رياض"
          ],
          "correctValue": 2018,
          "slider": {
            "mode": "between-anchors",
            "min": 1997,
            "max": 2023,
            "step": 1,
            "leftAnchor": "زيديني عشقاً — كاظم الساهر",
            "rightAnchor": "عاشق مجنون — محمود التركي"
          },
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "quote": "صدرت أغنية «زيديني عشقاً» لكاظم الساهر عام 1997."
            },
            {
              "source": "youtube.com",
              "quote": "صدرت أغنية «عاشق مجنون» لمحمود التركي عام 2023."
            },
            {
              "source": "marefa.org",
              "quote": "صدرت أغنية «وعد مني» لرحمة رياض في أغسطس 2018."
            }
          ],
          "difficulty": "easy",
          "variant": "between-songs"
        },
        {
          "key": "et-iq-ishq-mawt-2018",
          "prompt": "وين تقع «عشق موت» بين «زيديني عشقاً» و«عاشق مجنون»؟",
          "brief": "صدرت أغنية «عشق موت» لسيف نبيل عام 2018 بين «زيديني عشقاً» (1997) و«عاشق مجنون» (2023).",
          "subject": [
            "عشق موت",
            "سيف نبيل"
          ],
          "correctValue": 2018,
          "slider": {
            "mode": "between-anchors",
            "min": 1997,
            "max": 2023,
            "step": 1,
            "leftAnchor": "زيديني عشقاً — كاظم الساهر",
            "rightAnchor": "عاشق مجنون — محمود التركي"
          },
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "quote": "صدرت أغنية «زيديني عشقاً» لكاظم الساهر عام 1997."
            },
            {
              "source": "youtube.com",
              "quote": "صدرت أغنية «عاشق مجنون» لمحمود التركي عام 2023."
            },
            {
              "source": "ar.wikipedia.org",
              "quote": "صدرت أغنية «عشق موت» لسيف نبيل عام 2018."
            }
          ],
          "difficulty": "easy",
          "variant": "between-songs"
        },
        {
          "key": "et-iq-sir-alhayat-2019",
          "prompt": "وين تقع «سر الحياة» بين «زيديني عشقاً» و«عاشق مجنون»؟",
          "brief": "صدرت أغنية «سر الحياة» لأصيل هميم عام 2019 بين «زيديني عشقاً» (1997) و«عاشق مجنون» (2023).",
          "subject": [
            "سر الحياة",
            "أصيل هميم"
          ],
          "correctValue": 2019,
          "slider": {
            "mode": "between-anchors",
            "min": 1997,
            "max": 2023,
            "step": 1,
            "leftAnchor": "زيديني عشقاً — كاظم الساهر",
            "rightAnchor": "عاشق مجنون — محمود التركي"
          },
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "quote": "صدرت أغنية «زيديني عشقاً» لكاظم الساهر عام 1997."
            },
            {
              "source": "youtube.com",
              "quote": "صدرت أغنية «عاشق مجنون» لمحمود التركي عام 2023."
            },
            {
              "source": "youtube.com",
              "quote": "صدرت أغنية «سر الحياة» لأصيل هميم في يونيو 2019."
            }
          ],
          "difficulty": "easy",
          "variant": "between-songs"
        },
        {
          "key": "et-iq-momken-2021",
          "prompt": "وين تقع «ممكن» بين «زيديني عشقاً» و«عاشق مجنون»؟",
          "brief": "صدر دويتو «ممكن» لسيف نبيل وبلقيس عام 2021 بين «زيديني عشقاً» (1997) و«عاشق مجنون» (2023).",
          "subject": [
            "ممكن",
            "سيف نبيل",
            "بلقيس"
          ],
          "correctValue": 2021,
          "slider": {
            "mode": "between-anchors",
            "min": 1997,
            "max": 2023,
            "step": 1,
            "leftAnchor": "زيديني عشقاً — كاظم الساهر",
            "rightAnchor": "عاشق مجنون — محمود التركي"
          },
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "quote": "صدرت أغنية «زيديني عشقاً» لكاظم الساهر عام 1997."
            },
            {
              "source": "youtube.com",
              "quote": "صدرت أغنية «عاشق مجنون» لمحمود التركي عام 2023."
            },
            {
              "source": "apple.com",
              "quote": "صدر دويتو «ممكن» لسيف نبيل وبلقيس في مايو 2021."
            }
          ],
          "difficulty": "easy",
          "variant": "between-songs"
        },
        {
          "key": "et-iq-hafiyat-2003",
          "prompt": "وين تقع «حافية القدمين» بين «زيديني عشقاً» و«عاشق مجنون»؟",
          "brief": "صدرت أغنية «حافية القدمين» لكاظم الساهر عام 2003 بين «زيديني عشقاً» (1997) و«عاشق مجنون» (2023).",
          "subject": [
            "حافية القدمين",
            "كاظم الساهر"
          ],
          "correctValue": 2003,
          "slider": {
            "mode": "between-anchors",
            "min": 1997,
            "max": 2023,
            "step": 1,
            "leftAnchor": "زيديني عشقاً — كاظم الساهر",
            "rightAnchor": "عاشق مجنون — محمود التركي"
          },
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "quote": "صدرت أغنية «زيديني عشقاً» لكاظم الساهر عام 1997."
            },
            {
              "source": "youtube.com",
              "quote": "صدرت أغنية «عاشق مجنون» لمحمود التركي عام 2023."
            },
            {
              "source": "ar.wikipedia.org",
              "quote": "صدر ألبوم وأغنية «حافية القدمين» لكاظم الساهر عام 2003."
            }
          ],
          "difficulty": "medium",
          "variant": "between-songs"
        }
      ]
    },
    {
      "familyKey": "artist-age-career",
      "name": "عمر الفنان ومسيرته",
      "description": "رقم من حياة فنان عراقي مشهور يتخمّن على المسطرة (عمر كاظم الساهر لما نزل ألبوم مشهور، أو عمر ناظم الغزالي لما توفى، أو طول مسيرة فنان بالسنين). الرقم ثابت وموثّق، ومو عدد مشاهدات أو مبيعات أو متابعين.",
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
      "capacity": 50
    },
    {
      "familyKey": "years-apart",
      "name": "كم سنة بينهم؟",
      "description": "الفرق بالسنين بين نزول أغنيتين أو ألبومين عراقيين مشهورين، على المسطرة. الرقم ثابت للأبد ولا يتغير مع الوقت.",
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
          "brief": "كم سنة بين نزول أغنيتين عراقيتين مشهورتين"
        }
      ],
      "capacity": 60
    },
    {
      "familyKey": "voice-mimic",
      "name": "تقليد الصوت",
      "description": "مقطع شهير من أغنية عراقية معروفة (مطلع «عشق موت» أو «عاشق مجنون» أو موّال عراقي قصير لحاتم العراقي أو كاظم الساهر)، مدته 3–8 ثوانٍ، ويقلّد اللاعبون نفس البارت بالتسجيل ويحكم الذكاء الاصطناعي الأقرب للحن والنبرة والكلمات (0–100%). البارت لازم يكون أيقوني ومعروف عند الكل (غالبًا الكورس، لأن معاينة الأغنية 30 ثانية من وسطها)، ومو مقطع طويل من الكلمات. المحرك يجيب المقطع بنفسه: يدوّر الأغنية في iTunes، ويسمع المعاينة ويحدد مكان البارت، ويقصّه. بس المقاطع اللي يعرفها الكل، وصوت المغني لحاله وواضح.",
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
          "name": "موّال أو آهة مميزة",
          "brief": "موّال عراقي قصير أو آهة طرب تميّز الفنان، بنوع sound-effect ومدة 3–7 ثوانٍ",
          "closestSliderMode": "voice-mimic"
        }
      ],
      "capacity": 70
    },
    {
      "familyKey": "artist-photo",
      "name": "مين هذا الفنان؟",
      "description": "صورة حقيقية لـفنان عراقي مشهور، واللاعب يقول اسمه. الصورة بدون أي كتابة تذكر اسمه (لا غلاف ألبوم ولا لافتة حفلة فيها الاسم). الفنانون في السكوب: كاظم الساهر، حاتم العراقي، سيف نبيل، رحمة رياض، محمود التركي، أصيل هميم، علي صابر، محمد السالم، حسام الرسام، نور الزين، وليد الشامي (بدون ماجد المهندس). بس الفنانين اللي وجههم معروف لأي سعودي، وصورة قريبة وواضحة للوجه.",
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
          "brief": "صورة فنان عراقي من السكوب",
          "prompt": "مين هذا الفنان؟"
        },
        {
          "key": "female-artist",
          "name": "فنانة",
          "brief": "صورة فنانة عراقية من السكوب",
          "prompt": "مين هذي الفنانة؟"
        },
        {
          "key": "young-artist",
          "name": "الفنان في بدايته",
          "brief": "صورة قديمة لفنان عراقي مشهور في أول مسيرته",
          "prompt": "مين هذا الفنان؟"
        },
        {
          "key": "on-stage",
          "name": "على المسرح",
          "brief": "صورة الفنان وهو يغني في حفلة، بدون لافتة فيها اسمه",
          "prompt": "مين هذا الفنان؟"
        }
      ],
      "capacity": 100
    },
    {
      "familyKey": "song-opening",
      "name": "من أول نغمة",
      "description": "أغنية عراقية من 2015 وطالع يعرفها المتابع من أول ثواني منها (أمثلة لفنانين حاليين: رحمة رياض، سيف نبيل، محمود التركي، أصيل هميم، حسام الرسام، نور الزين، كاظم الساهر بأغانيه الجديدة). المحرك يجيب المقطع من أول المعاينة الرسمية للأغنية (أقصاه 15 ثانية)، والمزاد يحدد كم ثانية تنسمع. قبل المزاد يظهر تلميح واحد بس (الفنان أو سنة الإصدار أو الألبوم أو الحقبة) وما يكشف اسم الأغنية. الأغاني ثلاث شرائح: ترند (من 2024)، ضربات مشهورة، وأغاني شهرتها متوسطة؛ ولا أغنية قبل 2015. التسجيل الأصلي فقط؛ لا ريمكس ولا كوفر ولا لايف. بس الأغاني المشهورة اللي مقدمتها واضحة ومختلفة من أول ثانيتين. ممنوع مقدمة هادية أو كلام أو صوت جمهور.",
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
      "capacity": 100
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
      "description": "بطاقة نصية يرسمها المحرك (D-140): سطر مشهور من أغنية عراقية وكلمة وحدة منه مخفية، واللاعب يكتبها. السؤال `prompt` هو «وش الكلمة الناقصة؟» ويطلع عنوان مثل كل أسئلة القنبلة، والسطر في `cardText` والكلمة المخفية مكتوبة ____ مرة وحدة، والبطاقة ما فيها غير السطر. الحد (D-141): سطر واحد من الأغنية حتى 6 كلمات مع الفراغ، ما يدخل في السطر اللي بعده. الكلمة المخفية كلمة وحدة ما لها بديل يركب على المعنى والقافية والوزن، وما تكون أبدًا من اسم الأغنية. النص من البنك بس، حرفيًا: ممنوع سطر من الذاكرة. والإجابات المقبولة الكلمة كما تنغنّى وكتاباتها (ة/ه، ى/ي، الهمزات)، بلا مرادفات.",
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
          "key": "ahebah-kollish-yermish",
          "variant": "missing-word",
          "brief": "«أحبه كلش» (وليد الشامي). نص البطاقة (cardText) حرفيًا: «عيني عليه مساهره بس قلبي ____». والجواب «يرمش». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "أحبه كلش",
            "وليد الشامي"
          ],
          "readings": [
            {
              "source": "kalimat.anghami.com",
              "url": "https://kalimat.anghami.com/lyrics/4404268",
              "quote": "عيني عليه مساهره بس قلبي يرمش"
            },
            {
              "source": "kalemat.app",
              "url": "https://kalemat.app/lyrics/%D8%A7%D8%AD%D8%A8%D9%87-%D9%83%D9%84%D8%B4-%D9%88%D9%84%D9%8A%D8%AF-%D8%A7%D9%84%D8%B4%D8%A7%D9%85%D9%8A/",
              "quote": "عيني عليه مساهره بس قلبي يرمش"
            }
          ],
          "accepted": [
            "يرمش"
          ],
          "difficulty": "easy"
        },
        {
          "key": "zeedini-eshqan-junooni",
          "variant": "missing-word",
          "brief": "«زيديني عشقاً» (كاظم الساهر). نص البطاقة (cardText) حرفيًا: «يا أحلى نوبات ____». والجواب «جنوني». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "زيديني عشقاً",
            "كاظم الساهر"
          ],
          "readings": [
            {
              "source": "kalimat.anghami.com",
              "url": "https://kalimat.anghami.com/lyrics/104668",
              "quote": "زِيديني عشْقاً زيديني.. يا أحلى نوبات جنوني زيديني"
            },
            {
              "source": "aghanylyrics.com",
              "url": "https://aghanylyrics.com/m/%D9%83%D9%84%D9%85%D8%A7%D8%AA-%D8%A3%D8%BA%D9%86%D9%8A%D8%A9-%D8%B2%D9%8A%D8%AF%D9%8A%D9%86%D9%8A-%D8%B9%D8%B4%D9%82%D8%A7",
              "quote": "زيديني عشقاً زيديني يا أحلى نوبات جنوني"
            }
          ],
          "accepted": [
            "جنوني"
          ],
          "difficulty": "easy"
        },
        {
          "key": "sir-al-hayah-bilmay",
          "variant": "missing-word",
          "brief": "«سر الحياة» (أصيل هميم). نص البطاقة (cardText) حرفيًا: «سر الحياة مو ____». والجواب «بالماي». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "سر الحياة",
            "أصيل هميم"
          ],
          "readings": [
            {
              "source": "kalimat.anghami.com",
              "url": "https://kalimat.anghami.com/lyrics/67610310",
              "quote": "سر الحياة مو بالماي.. لا سر حياتي عيونك"
            },
            {
              "source": "bekhtsar.com",
              "url": "https://bekhtsar.com/877",
              "quote": "سر الحياة مو بالماي.. لا سر حياتي عيونك"
            }
          ],
          "accepted": [
            "بالماي"
          ],
          "difficulty": "easy"
        },
        {
          "key": "taal-intiqam",
          "variant": "missing-word",
          "brief": "«تعال» (محمود التركي، علي جاسم، مصطفى العبدالله). نص البطاقة (cardText) حرفيًا: «أريد أحضنك حضنة مال ____». والجواب «انتقام». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "تعال",
            "محمود التركي"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%AA%D8%B9%D8%A7%D9%84_(%D8%A3%D8%BA%D9%86%D9%8A%D8%A9)",
              "quote": "اريد احضنك حضنه مال انتقام"
            },
            {
              "source": "kalimataghani.com",
              "url": "https://www.kalimataghani.com/%D8%A7%D9%84%D9%85%D8%B7%D8%B1%D8%A8%D9%8A%D9%86/%D9%85/%D9%85%D8%AD%D9%85%D9%88%D8%AF-%D8%A7%D9%84%D8%AA%D8%B1%D9%83%D9%8A/%D8%AA%D8%B9%D8%A7%D9%84-%D8%A3%D8%B4%D8%A8%D8%B9%D9%83-%D8%AD%D8%A8",
              "quote": "أريد أحضنك حضنة مال انتقام"
            }
          ],
          "accepted": [
            "انتقام"
          ],
          "difficulty": "easy"
        },
        {
          "key": "ahibbini-kalshama",
          "variant": "missing-word",
          "brief": "«أحبيني بلا عقد» (كاظم الساهر). نص البطاقة (cardText) حرفيًا: «وذوبي في فمي ____». والجواب «كالشمع». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "أحبيني بلا عقد",
            "كاظم الساهر"
          ],
          "readings": [
            {
              "source": "kalemat.app",
              "url": "https://kalemat.app/lyrics/%D8%A3%D8%AD%D8%A8%D9%8A%D9%86%D9%8A-%D8%A8%D9%84%D8%A7-%D8%B9%D9%82%D8%AF-%D9%83%D8%A7%D8%B8%D9%85-%D8%A7%D9%84%D8%B3%D8%A7%D9%87%D8%B1/",
              "quote": "وذوبي في فمي كالشمع وانعجني بأجزائي"
            },
            {
              "source": "fnanen.com",
              "url": "https://fnanen.com/klmat/alaghany/k/kazhm-alsahr/a7byny-bla-38d.html?arabic=%D8%A7%D8%AD%D8%A8%D9%8A%D9%86%D9%8A%20%D8%A8%D9%84%D8%A7%20%D8%B9%D9%82%D8%AF",
              "quote": "وذوبي في فمي كالشمع وانعجني بأجزائي"
            }
          ],
          "accepted": [
            "كالشمع"
          ],
          "difficulty": "medium"
        },
        {
          "key": "iq-ashiq-majnoon-tuzlim",
          "variant": "missing-word",
          "cardText": "ميت إذا عني تغيب الدنيا ____",
          "brief": "«عاشق مجنون» (محمود التركي). نص البطاقة (cardText) حرفيًا: «ميت إذا عني تغيب الدنيا ____». والجواب «تظلم». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "عاشق مجنون",
            "محمود التركي"
          ],
          "readings": [
            {
              "source": "lyricfind.com",
              "quote": "ميت إذا عني تغيب.. الدنيا تظلم"
            },
            {
              "source": "youtube.com",
              "quote": "ميت إذا عني تغيب الدنيا تظلم — محمود التركي"
            }
          ],
          "accepted": [
            "تظلم"
          ],
          "difficulty": "easy"
        },
        {
          "key": "iq-hasid-rohi-rizq",
          "variant": "missing-word",
          "cardText": "الحب مثل ____ مرات",
          "brief": "«حاسد روحي» (محمود التركي). نص البطاقة (cardText) حرفيًا: «الحب مثل ____ مرات». والجواب «الرزق». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "حاسد روحي",
            "محمود التركي"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "الحب مثل الرزق مرات.. وأحس بيك الله رازقني"
            },
            {
              "source": "anghami.com",
              "quote": "الحب مثل الرزق مرات — محمود التركي (حاسد روحي)"
            }
          ],
          "accepted": [
            "الرزق"
          ],
          "difficulty": "easy"
        },
        {
          "key": "iq-momken-ilaji",
          "variant": "missing-word",
          "cardText": "صار لي صوتك ____",
          "brief": "«ممكن» (سيف نبيل وبلقيس). نص البطاقة (cardText) حرفيًا: «صار لي صوتك ____». والجواب «علاجي». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "ممكن",
            "سيف نبيل",
            "بلقيس"
          ],
          "readings": [
            {
              "source": "sandid.info",
              "quote": "يمك أنا أضبط مزاجي.. صار لي صوتك علاجي"
            },
            {
              "source": "youtube.com",
              "quote": "صار لي صوتك علاجي — سيف نبيل وبلقيس (ممكن)"
            }
          ],
          "accepted": [
            "علاجي"
          ],
          "difficulty": "easy"
        },
        {
          "key": "iq-ghalay-daway",
          "variant": "missing-word",
          "cardText": "جرحي و____ أنت",
          "brief": "«غلاي أنت» (سيف نبيل). نص البطاقة (cardText) حرفيًا: «جرحي و____ أنت». والجواب «دواي». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "غلاي أنت",
            "سيف نبيل"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "عمري وغلاي أنت.. جرحي ودواي أنت"
            },
            {
              "source": "anghami.com",
              "quote": "جرحي ودواي أنت — سيف نبيل (غلاي أنت)"
            }
          ],
          "accepted": [
            "دواي",
            "دوائي"
          ],
          "difficulty": "easy"
        },
        {
          "key": "iq-alkawkab-wardiya",
          "variant": "missing-word",
          "cardText": "نخلي الدنيا ____",
          "brief": "«الكوكب» (رحمة رياض). نص البطاقة (cardText) حرفيًا: «نخلي الدنيا ____». والجواب «وردية». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "الكوكب",
            "رحمة رياض"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "وابد منجيب طاري افراگ نخلي الدنيا وردية"
            },
            {
              "source": "anghami.com",
              "quote": "نخلي الدنيا وردية — رحمة رياض (الكوكب)"
            }
          ],
          "accepted": [
            "وردية"
          ],
          "difficulty": "easy"
        }
      ],
      "capacity": 5
    },
    {
      "familyKey": "lyric-to-song",
      "name": "اسم الأغنية أو الفنان",
      "description": "بطاقة نصية يرسمها المحرك (D-140): 4 كلمات أو أقل مشهورة من أغنية عراقية، واللاعب يكتب الاسم. السؤال `prompt` هو «وش اسم الأغنية؟» ويطلع عنوان، والكلمات في `cardText` بلا علامات تنصيص ولا سؤال، والبطاقة ما فيها غيرها. الحد (D-141): 4 كلمات معروضة، وما فيها الاسم ولا أي إجابة مقبولة. النص من البنك بس، حرفيًا: ممنوع كلمات من الذاكرة. والإجابات المقبولة الاسم كما يكتبه الجمهور وكتاباته المنتشرة والاسم اللاتيني لو معروف (D-102، D-124).",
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
          "key": "qalb-qalb-yomeen",
          "variant": "name-the-song",
          "brief": "«قلب قلب» (محمد السالم). نص البطاقة (cardText) حرفيًا: «غايب عليا يومين». والجواب «قلب قلب». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "قلب قلب",
            "محمد السالم"
          ],
          "readings": [
            {
              "source": "kalimat.anghami.com",
              "url": "https://kalimat.anghami.com/lyrics/847815",
              "quote": "قلب قلب وين وين.. غايب عليا يومين"
            },
            {
              "source": "smule.com",
              "url": "https://www.smule.com/song/_tas_maryam_sol-%D9%82%D9%84%D8%A8-%D9%82%D9%84%D8%A8-%D9%88%D9%8A%D9%86-%D9%88%D9%8A%D9%86-karaoke-lyrics/399371701_183469/arrangement",
              "quote": "قلب قلب وين وين غايب عليا يومين"
            }
          ],
          "accepted": [
            "قلب قلب"
          ],
          "difficulty": "easy"
        },
        {
          "key": "eshg-mot-al-nafas",
          "variant": "name-the-song",
          "brief": "«عشك موت» (سيف نبيل). نص البطاقة (cardText) حرفيًا: «غير انت النفس مالي». والجواب «عشك موت». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "عشك موت",
            "سيف نبيل"
          ],
          "readings": [
            {
              "source": "kalemat.app",
              "url": "https://kalemat.app/lyrics/?q=29918",
              "quote": "غير انت النفس مالي"
            },
            {
              "source": "xn--mgbaj2hebh.com",
              "url": "https://xn--mgbaj2hebh.com/%D9%83%D9%84%D9%85%D8%A7%D8%AA-%D8%A7%D8%BA%D9%86%D9%8A%D8%A9-%D8%B9%D8%B4%D9%82-%D9%85%D9%88%D8%AA-%D8%B3%D9%8A%D9%81-%D9%86%D8%A8%D9%8A%D9%84/",
              "quote": "غير انت النفس مالي"
            }
          ],
          "accepted": [
            "عشك موت",
            "عشق موت",
            "عشگ موت"
          ],
          "difficulty": "easy"
        },
        {
          "key": "waad-minni-ysamihni",
          "variant": "name-the-song",
          "brief": "«وعد مني» (رحمة رياض). نص البطاقة (cardText) حرفيًا: «اريد الله يسامحني». والجواب «وعد مني». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "وعد مني",
            "رحمة رياض"
          ],
          "readings": [
            {
              "source": "words0.com",
              "url": "https://www.words0.com/%D9%83%D9%84%D9%85%D8%A7%D8%AA-%D9%88%D8%B9%D8%AF-%D9%85%D9%86%D9%8A-%D8%B1%D8%AD%D9%85%D9%87-%D8%B1%D9%8A%D8%A7%D8%B6/",
              "quote": "اريد الله يسامحني لان اذيت نفسي هواي"
            },
            {
              "source": "kalimat.anghami.com",
              "url": "https://kalimat.anghami.com/lyrics/40485110",
              "quote": "اريد الله يسامحني لان اذيت نفسي هواي"
            }
          ],
          "accepted": [
            "وعد مني"
          ],
          "difficulty": "easy"
        },
        {
          "key": "shloma-al-helu",
          "variant": "name-the-song",
          "brief": "«شعلومة» (حاتم العراقي). نص البطاقة (cardText) حرفيًا: «وينه الحلو من يومه». والجواب «شعلومة». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "شعلومة",
            "حاتم العراقي"
          ],
          "readings": [
            {
              "source": "kalimat.anghami.com",
              "url": "https://kalimat.anghami.com/lyrics/116412",
              "quote": "شعلومه.. وينه الحلو من يومه"
            },
            {
              "source": "kalimatna.net",
              "url": "https://kalimatna.net/songs/%D8%B4%D8%B9%D9%84%D9%88%D9%85%D9%87/",
              "quote": "شعلومه.. وينه الحلو من يومه"
            }
          ],
          "accepted": [
            "شعلومة"
          ],
          "difficulty": "medium"
        },
        {
          "key": "ha-habibi-ahissak",
          "variant": "name-the-song",
          "brief": "«ها حبيبي» (كاظم الساهر). نص البطاقة (cardText) حرفيًا: «مو على بعضك أحسك». والجواب «ها حبيبي». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "ها حبيبي",
            "كاظم الساهر"
          ],
          "readings": [
            {
              "source": "kalimatna.net",
              "url": "https://kalimatna.net/songs/%D9%87%D8%A7-%D8%AD%D8%A8%D9%8A%D8%A8%D9%8A/",
              "quote": "ها حبيبي.. مو على بعضك أحسك"
            },
            {
              "source": "fnanen.com",
              "url": "https://fnanen.com/klmat/alaghany/k/kazhm-alsahr/ha-7byby.html?arabic=%D9%87%D8%A7%20%D8%AD%D8%A8%D9%8A%D8%A8%D9%8A",
              "quote": "ها حبيبي مو على بعضك أحسك"
            }
          ],
          "accepted": [
            "ها حبيبي"
          ],
          "difficulty": "easy"
        },
        {
          "key": "iq-leila-wara-ahlam",
          "variant": "name-the-song",
          "cardText": "أفرش عيني وتنام",
          "brief": "«ليلة ورا ليلة» (سيف نبيل). نص البطاقة (cardText) حرفيًا: «أفرش عيني وتنام». والجواب «ليلة ورا ليلة». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "ليلة ورا ليلة",
            "سيف نبيل"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "ما تتكرر بالأحلام.. أفرش عيني وتنام"
            },
            {
              "source": "anghami.com",
              "quote": "أفرش عيني وتنام — سيف نبيل (ليلة ورا ليلة)"
            }
          ],
          "accepted": [
            "ليلة ورا ليلة"
          ],
          "difficulty": "medium"
        },
        {
          "key": "iq-asaad-maraya",
          "variant": "name-the-song",
          "cardText": "تحتاج المرايه بشنو",
          "brief": "«أصعد للكمر» (رحمة رياض). نص البطاقة (cardText) حرفيًا: «تحتاج المرايه بشنو». والجواب «أصعد للكمر». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "أصعد للكمر",
            "رحمة رياض"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "وانت من گد ما حلو تحتاج المرايه بشنو"
            },
            {
              "source": "anghami.com",
              "quote": "تحتاج المرايه بشنو — رحمة رياض (أصعد للكمر)"
            }
          ],
          "accepted": [
            "أصعد للكمر",
            "اصعد للقمر"
          ],
          "difficulty": "easy"
        },
        {
          "key": "iq-elmafrood-khan",
          "variant": "name-the-song",
          "cardText": "الوعدني بوعده خان",
          "brief": "«المفروض» (أصيل هميم). نص البطاقة (cardText) حرفيًا: «الوعدني بوعده خان». والجواب «المفروض». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "المفروض",
            "أصيل هميم"
          ],
          "readings": [
            {
              "source": "lyricsongation.com",
              "quote": "تعبي هان.. كلشي بان.. الوعدني بوعده خان"
            },
            {
              "source": "youtube.com",
              "quote": "الوعدني بوعده خان — أصيل هميم (المفروض)"
            }
          ],
          "accepted": [
            "المفروض"
          ],
          "difficulty": "easy"
        },
        {
          "key": "iq-allah-yisahelak-farga",
          "variant": "name-the-song",
          "cardText": "لو ناوي على الفرقه",
          "brief": "«الله يسهلك» (علي صابر). نص البطاقة (cardText) حرفيًا: «لو ناوي على الفرقه». والجواب «الله يسهلك». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "الله يسهلك",
            "علي صابر"
          ],
          "readings": [
            {
              "source": "anghami.com",
              "quote": "لو ناوي على الفرقه.. الله يسهلك"
            },
            {
              "source": "youtube.com",
              "quote": "لو ناوي على الفرقه — علي صابر (الله يسهلك)"
            }
          ],
          "accepted": [
            "الله يسهلك"
          ],
          "difficulty": "easy"
        },
        {
          "key": "iq-yadak-taj",
          "variant": "name-the-song",
          "cardText": "حبك سوالف ليل",
          "brief": "«يدك بالراس» (نور الزين). نص البطاقة (cardText) حرفيًا: «حبك سوالف ليل». والجواب «يدك بالراس». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "يدك بالراس",
            "نور الزين"
          ],
          "readings": [
            {
              "source": "smule.com",
              "quote": "حبك سوالف ليل.. وشفاك طعم الهيل"
            },
            {
              "source": "youtube.com",
              "quote": "حبك سوالف ليل — نور الزين (يدك بالراس)"
            }
          ],
          "accepted": [
            "يدك بالراس",
            "حبك يدك بالراس"
          ],
          "difficulty": "medium"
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
      "familyKey": "who-made-it",
      "name": "لحن مين؟",
      "description": "مين لحّن الأغنية أو كتبها. الاسم مؤكد من مصدر، وما يُسأل عن مغنيها. الأغنية تشتغل مع السؤال. السؤال وجوابه من bank بالحرف (content-sources/music/iraqi-music/who-made-it.json).",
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
          "key": "lyricist",
          "name": "كلمات مين؟",
          "brief": "Who wrote the words of a song everybody knows.",
          "evidenceType": "audio",
          "capacity": 2
        }
      ],
      "capacity": 2,
      "bank": [
        {
          "key": "iraqi-music-lyricist-zidini-ishqan",
          "variant": "lyricist",
          "difficulty": "hard",
          "brief": "نزار قباني هو اللي كتب «زيديني عشقاً» لكاظم الساهر.",
          "subject": [
            "نزار قباني",
            "زيديني عشقاً"
          ],
          "prompt": "مين كتب «زيديني عشقاً» لكاظم الساهر؟",
          "options": [
            "نزار قباني",
            "كريم العراقي",
            "حسن المرواني",
            "أسعد الغريري"
          ],
          "reasons": [
            "كتب لكاظم الساهر أغاني كثيرة",
            "كتب له «أنا وليلى»",
            "كتب لكاظم الساهر أغاني ثانية"
          ],
          "readings": [
            {
              "source": "ويكيبيديا",
              "url": "https://ar.wikipedia.org/wiki/نزار_قباني",
              "quote": "كاظم الساهر: إني خيّرتك فاختاري. زيديني عشقًا"
            }
          ],
          "song": {
            "trackId": 680576828,
            "title": "زيديني عشقاً",
            "singer": "كاظم الساهر"
          }
        },
        {
          "key": "iraqi-music-lyricist-abart-al-shat",
          "variant": "lyricist",
          "difficulty": "hard",
          "brief": "عزيز الرسام هو اللي كتب «عبرت الشط» لكاظم الساهر.",
          "subject": [
            "عزيز الرسام",
            "عبرت الشط"
          ],
          "prompt": "مين كتب «عبرت الشط» لكاظم الساهر؟",
          "options": [
            "عزيز الرسام",
            "كريم العراقي",
            "أسعد الغريري",
            "نزار قباني"
          ],
          "reasons": [
            "كتب لكاظم الساهر أغاني كثيرة",
            "كتب لكاظم في بداياته",
            "غنى له كاظم الساهر قصائد كثيرة"
          ],
          "readings": [
            {
              "source": "ويكيبيديا",
              "url": "https://ar.wikipedia.org/wiki/كاظم_الساهر",
              "quote": "في أغنية «عبرت الشط» من كلمات عزيز الرسام"
            },
            {
              "source": "ويكيبيديا",
              "url": "https://ar.wikipedia.org/wiki/عزيز_الرسام",
              "quote": "«شلون أودعك يالعزيز» و«عبرت الشط علي مودك»"
            }
          ],
          "song": {
            "trackId": 1560609398,
            "title": "عبرت الشط",
            "singer": "كاظم الساهر"
          }
        }
      ]
    },
    {
      "familyKey": "duet-song",
      "name": "وش الأغنية اللي جمعتهم؟",
      "description": "صورة حقيقية وحدة فيها المغنيين الاثنين مع بعض، واللاعب يقول الأغنية اللي جمعتهم. المسموح بس الثنائيات اللي في القائمة (content-sources/music/iraqi-music/duets.json): سيف نبيل وبلقيس. لازم يبان وجه الاثنين بوضوح، وما في الصورة أي كتابة فيها اسم الأغنية أو أسماؤهم. imageSubject هو search من answers، وimageKind «person». لو ما فيه صورة تجمعهم، اترك الثنائي.",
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
          "capacity": 1,
          "prompt": "وش أغنيتهم؟"
        }
      ],
      "capacity": 1,
      "photographOnly": true,
      "answers": [
        {
          "answer": "ممكن",
          "accepted": [
            "Momken",
            "Mumkin"
          ],
          "search": "Saif Nabeel سيف نبيل and Balqees Fathi بلقيس فتحي together"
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
      "capacity": 41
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
