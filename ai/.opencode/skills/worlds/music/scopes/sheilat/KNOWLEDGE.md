# Scope Knowledge Profile: sheilat

## Identity / Boundaries
Saudi and Gulf sheilat as players know them: «شيلات». See SCOPE.md for the
boundary. Orchestrated Saudi and Gulf pop songs belong to `saudi-music` and
`gulf-music`; this Scope covers vocal-led sheilat and their well-known
munshids.

## Strong Content Territories
Strong: massively recognizable sheila hooks, choruses, munshid voices,
titles, and famous duets across Saudi and the Gulf.

## Weak / Boring Territories
Weak: YouTube view counts, subscriber counts, obscure regional releases,
contested lyricist credits.

# Sheilat Knowledge

## Safe Entity Sets

- Major munshids: غريب آل مخلص, عبدالله آل مخلص, فهد بن فصلا, بدر العزي,
  نادر الشراري, محمد بن غرمان, شبل الدواسر, مهنا العتيبي, عبدالكريم الحربي,
  ماجد الرسلاني, عايض المسردي, بندر بن عوير, فلاح المسردي, سلطان البريكي,
  منصور الوايلي.
- Signature sheilat widely recognizable across Saudi and Gulf audiences and
  stably attributed to one munshid (or one clearly credited duet).

## Stable Classifications

Sheila-to-munshid, duet-partner, title completion, and stable release year
associations are deterministic and safe for flagship material.

## Ambiguity and Sources

- Avoid sheilat with tribal boast controversies or contested ownership.
- Avoid confusing brothers/duo partners (غريب آل مخلص and عبدالله آل مخلص)
  on solo tracks — verify exact solo vs duet credit before authoring.
- Streaming and view counts are banned.
- Arabic spellings must match established usage.


---

## Machine-Readable Family Catalog

الكتلة أدناه هي الصورة المهيكلة لعوائل سكوب **الشيلات (`music.sheilat`)**. أعمدتها الأربعة هي لوح عالم الأغاني (§3.1): توقيع العالم «من أول نغمة» (`first-note`، يدوي — المحرك ما يولّده) مع النواة المشتركة — اقرأ خصمك ومين أقرب والقنبلة. القنبلة صورة حقيقية فقط والصوت ممنوع فيها (§25.4)، والسؤال في كل عائلة قنبلة هو `prompt` الـ variant حرفيًا. مقاطع «تقليد الصوت» يجيبها المحرك من معاينة الشيلة الرسمية في iTunes (`audioSource: song-preview`)، وحقوقها استرشادية وليست مُخلاة (D-012).

```akwaan-families
{
  "version": 1,
  "scope": "music.sheilat",
  "audioSource": "song-preview",
  "families": [
    {
      "familyKey": "song-artist",
      "name": "صاحب الشيلة",
      "description": "شيلة مشهورة من السكوب، واللاعب يختار مين أدّاها من 4 منشدين (مثل «الله لا يوفقهم» لنادر الشراري أو «اشكر جمالك» لغريب آل مخلص). الشيلة لازم تكون منسوبة لمنشد واحد بلا خلاف (أو دويتو موثّق في نمط الدويتو). المنشدون في السكوب: غريب آل مخلص، عبدالله آل مخلص، فهد بن فصلا، بدر العزي، نادر الشراري، محمد بن غرمان، شبل الدواسر، مهنا العتيبي، عبدالكريم الحربي، ماجد الرسلاني، بندر بن عوير، فلاح المسردي.",
      "playerSolve": "تذكّر صوت المنشد وأسلوبه في الأداء، أو استبعد اللي ما يشبه طريقته.",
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
          "name": "مين أدّاها؟",
          "brief": "اسم الشيلة في السؤال والخيارات أربعة منشدين"
        },
        {
          "key": "artist-to-song",
          "name": "أي شيلة له؟",
          "brief": "اسم المنشد في السؤال والخيارات أربع شيلات، ثلاث منها لمنشدين آخرين من نفس السكوب"
        },
        {
          "key": "duet-partner",
          "name": "مع مين أدّاها؟",
          "brief": "دويتو مشهور: الشيلة وأحد المنشدين في السؤال، والخيارات أربعة منشدين"
        }
      ],
      "capacity": 160,
      "bank": [
        {
          "key": "sh-fahad-hatha-alsaudi",
          "variant": "song-to-artist",
          "prompt": "مين أنشد شيلة «هذا السعودي فوق فوق»؟",
          "brief": "«هذا السعودي فوق فوق» من أشهر الشيلات الوطنية التي أنشدها فهد بن فصلا عام 2018.",
          "subject": [
            "هذا السعودي فوق فوق",
            "فهد بن فصلا"
          ],
          "options": [
            "فهد بن فصلا",
            "غريب آل مخلص",
            "بدر العزي",
            "نادر الشراري"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "شيلة «هذا السعودي فوق فوق» أداء المنشد فهد بن فصلا (2018)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "sh-fahad-tamnouh",
          "variant": "song-to-artist",
          "prompt": "مين أنشد شيلة «تمنّوه»؟",
          "brief": "«تمنّوه» من أشهر شيلات فهد بن فصلا.",
          "subject": [
            "تمنوه",
            "فهد بن فصلا"
          ],
          "options": [
            "فهد بن فصلا",
            "عبدالله آل مخلص",
            "فلاح المسردي",
            "بندر بن عوير"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "شيلة «تمنّوه» أداء فهد بن فصلا."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "sh-fahad-qous-alghala",
          "variant": "song-to-artist",
          "prompt": "مين أنشد شيلة «ليتني ما شفتك»؟",
          "brief": "«ليتني ما شفتك» من أبرز شيلات فهد بن فصلا العاطفية.",
          "subject": [
            "ليتني ما شفتك",
            "فهد بن فصلا"
          ],
          "options": [
            "فهد بن فصلا",
            "بدر العزي",
            "محمد بن غرمان",
            "ماجد الرسلاني"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "شيلة «ليتني ما شفتك» أداء فهد بن فصلا."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "sh-nader-allah-la-yuwaffiqhum",
          "variant": "song-to-artist",
          "prompt": "مين أنشد شيلة «الله لا يوفقهم»؟",
          "brief": "«الله لا يوفقهم» شيلة ترند كاسحة أنشدها نادر الشراري عام 2021.",
          "subject": [
            "الله لا يوفقهم",
            "نادر الشراري"
          ],
          "options": [
            "نادر الشراري",
            "غريب آل مخلص",
            "بدر العزي",
            "فهد بن فصلا"
          ],
          "readings": [
            {
              "source": "anghami.com",
              "quote": "شيلة «الله لا يوفقهم» أداء المنشد نادر الشراري (أكتوبر 2021)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "sh-nader-talibk-w-artajik",
          "variant": "song-to-artist",
          "prompt": "مين أنشد شيلة «طالبك وأرتجيك»؟",
          "brief": "«طالبك وأرتجيك» من أشهر شيلات المنشد نادر الشراري.",
          "subject": [
            "طالبك وأرتجيك",
            "نادر الشراري"
          ],
          "options": [
            "نادر الشراري",
            "عبدالله آل مخلص",
            "ماجد الرسلاني",
            "فلاح المسردي"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "شيلة «طالبك وأرتجيك» أداء نادر الشراري."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "sh-nader-tamoun",
          "variant": "song-to-artist",
          "prompt": "مين أنشد شيلة «تمون»؟",
          "brief": "«تمون» من أبرز الشيلات الحديثة للمنشد نادر الشراري.",
          "subject": [
            "تمون",
            "نادر الشراري"
          ],
          "options": [
            "نادر الشراري",
            "بدر العزي",
            "غريب آل مخلص",
            "محمد بن غرمان"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "شيلة «تمون» أداء نادر الشراري."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "sh-gharib-kheiba",
          "variant": "song-to-artist",
          "prompt": "مين أنشد شيلة «خيبة»؟",
          "brief": "«خيبة» شيلة شهيرة أنشدها غريب آل مخلص عام 2021 وتصدّرت القوائم.",
          "subject": [
            "خيبة",
            "غريب آل مخلص"
          ],
          "options": [
            "غريب آل مخلص",
            "بدر العزي",
            "نادر الشراري",
            "فهد بن فصلا"
          ],
          "readings": [
            {
              "source": "billboardarabia.com",
              "quote": "شيلة «خيبة» للمنشد غريب آل مخلص (2021)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "sh-gharib-minak-majrouh",
          "variant": "song-to-artist",
          "prompt": "مين أنشد شيلة «منك مجروح»؟",
          "brief": "«منك مجروح» من أشهر شيلات غريب آل مخلص.",
          "subject": [
            "منك مجروح",
            "غريب آل مخلص"
          ],
          "options": [
            "غريب آل مخلص",
            "عبدالله آل مخلص",
            "بدر العزي",
            "بندر بن عوير"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "شيلة «منك مجروح» أداء غريب آل مخلص."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "sh-gharib-al-hob-balwa",
          "variant": "song-to-artist",
          "prompt": "مين أنشد شيلة «الحب بلوى»؟",
          "brief": "«الحب بلوى» من أبرز الشيلات العاطفية للمنشد غريب آل مخلص.",
          "subject": [
            "الحب بلوى",
            "غريب آل مخلص"
          ],
          "options": [
            "غريب آل مخلص",
            "نادر الشراري",
            "فلاح المسردي",
            "مهنا العتيبي"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "شيلة «الحب بلوى» أداء غريب آل مخلص."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "sh-bader-alezzi-kalami-intaha",
          "variant": "song-to-artist",
          "prompt": "مين أنشد شيلة «كلامي انتهى»؟",
          "brief": "«كلامي انتهى» من أشهر شيلات المنشد بدر العزي.",
          "subject": [
            "كلامي انتهى",
            "بدر العزي"
          ],
          "options": [
            "بدر العزي",
            "غريب آل مخلص",
            "عبدالله آل مخلص",
            "نادر الشراري"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "شيلة «كلامي انتهى» أداء المنشد بدر العزي."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "sh-bader-alezzi-taaban",
          "variant": "song-to-artist",
          "prompt": "مين أنشد شيلة «تعبان»؟",
          "brief": "«تعبان» شيلة شهيرة أنشدها بدر العزي وحققت انتشاراً كبيراً.",
          "subject": [
            "تعبان",
            "بدر العزي"
          ],
          "options": [
            "بدر العزي",
            "غريب آل مخلص",
            "فهد بن فصلا",
            "ماجد الرسلاني"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "شيلة «تعبان» أداء بدر العزي."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "sh-bader-alezzi-dunya-dawara",
          "variant": "song-to-artist",
          "prompt": "مين أنشد شيلة «دنيا دوارة»؟",
          "brief": "«دنيا دوارة» من أبرز شيلات بدر العزي الشهيرة.",
          "subject": [
            "دنيا دوارة",
            "بدر العزي"
          ],
          "options": [
            "بدر العزي",
            "نادر الشراري",
            "محمد بن غرمان",
            "عبدالكريم الحربي"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "شيلة «دنيا دوارة» أداء بدر العزي."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "sh-abdullah-almukhlis-ashkurak",
          "variant": "song-to-artist",
          "prompt": "مين أنشد شيلة «أشكرك على جمالك»؟",
          "brief": "«أشكرك على جمالك» من أشهر شيلات المنشد عبدالله آل مخلص.",
          "subject": [
            "أشكرك على جمالك",
            "عبدالله آل مخلص"
          ],
          "options": [
            "عبدالله آل مخلص",
            "غريب آل مخلص",
            "بدر العزي",
            "نادر الشراري"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "شيلة «أشكرك على جمالك» أداء عبدالله آل مخلص."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "sh-abdullah-almukhlis-ghaltatk",
          "variant": "song-to-artist",
          "prompt": "مين أنشد شيلة «غلطتك وهوية»؟",
          "brief": "«غلطتك وهوية» من أبرز شيلات عبدالله آل مخلص.",
          "subject": [
            "غلطتك وهوية",
            "عبدالله آل مخلص"
          ],
          "options": [
            "عبدالله آل مخلص",
            "بدر العزي",
            "فهد بن فصلا",
            "ماجد الرسلاني"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "شيلة «غلطتك وهوية» أداء عبدالله آل مخلص."
            }
          ],
          "difficulty": "hard"
        },
        {
          "key": "sh-majed-adaj-oyoun",
          "variant": "song-to-artist",
          "prompt": "مين أنشد شيلة «أدعج عيون»؟",
          "brief": "«أدعج عيون» من أشهر الشيلات الحماسية للمنشد ماجد الرسلاني.",
          "subject": [
            "أدعج عيون",
            "ماجد الرسلاني"
          ],
          "options": [
            "ماجد الرسلاني",
            "فهد بن فصلا",
            "فلاح المسردي",
            "نادر الشراري"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "شيلة «أدعج عيون» أداء ماجد الرسلاني."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "sh-majed-zeinak-damar",
          "variant": "song-to-artist",
          "prompt": "مين أنشد شيلة «زينك دمار»؟",
          "brief": "«زينك دمار» شيلة شهيرة للمنشد ماجد الرسلاني.",
          "subject": [
            "زينك دمار",
            "ماجد الرسلاني"
          ],
          "options": [
            "ماجد الرسلاني",
            "بدر العزي",
            "غريب آل مخلص",
            "محمد بن غرمان"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "شيلة «زينك دمار» أداء ماجد الرسلاني."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "sh-falah-sareit-leil-alhawa",
          "variant": "song-to-artist",
          "prompt": "مين أنشد شيلة «سريت ليل الهوى»؟",
          "brief": "«سريت ليل الهوى» من أشهر شيلات فلاح المسردي (2018).",
          "subject": [
            "سريت ليل الهوى",
            "فلاح المسردي"
          ],
          "options": [
            "فلاح المسردي",
            "فهد بن فصلا",
            "مهنا العتيبي",
            "بندر بن عوير"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "شيلة «سريت ليل الهوى» أداء فلاح المسردي (2018)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "sh-falah-ya-sari",
          "variant": "song-to-artist",
          "prompt": "مين أنشد شيلة «يا ساري سرى الليل»؟",
          "brief": "«يا ساري سرى الليل» من أبرز شيلات المنشد فلاح المسردي.",
          "subject": [
            "يا ساري سرى الليل",
            "فلاح المسردي"
          ],
          "options": [
            "فلاح المسردي",
            "شبل الدواسر",
            "ماجد الرسلاني",
            "غريب آل مخلص"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "شيلة «يا ساري سرى الليل» أداء فلاح المسردي."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "sh-bader-alshuaifani-zalzala",
          "variant": "song-to-artist",
          "prompt": "مين أنشد شيلة «زلزلة»؟",
          "brief": "«زلزلة» شيلة حماسية شهيرة أنشدها بدر الشعيفاني عام 2017.",
          "subject": [
            "زلزلة",
            "بدر الشعيفاني"
          ],
          "options": [
            "بدر الشعيفاني",
            "شبل الدواسر",
            "فهد بن فصلا",
            "مهنا العتيبي"
          ],
          "readings": [
            {
              "source": "ma3azef.com",
              "quote": "شيلة «زلزلة» أداء بدر الشعيفاني (2017)."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "sh-muhanna-ya-hajousi",
          "variant": "song-to-artist",
          "prompt": "مين أنشد شيلة «يا هجوسي»؟",
          "brief": "«يا هجوسي» من أشهر شيلات المنشد مهنا العتيبي.",
          "subject": [
            "يا هجوسي",
            "مهنا العتيبي"
          ],
          "options": [
            "مهنا العتيبي",
            "فلاح المسردي",
            "بندر بن عوير",
            "شبل الدواسر"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "شيلة «يا هجوسي» أداء مهنا العتيبي."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "sh-ghorman-ya-aneed",
          "variant": "song-to-artist",
          "prompt": "مين أنشد شيلة «يا عنيد»؟",
          "brief": "«يا عنيد» من أبرز شيلات المنشد محمد بن غرمان.",
          "subject": [
            "يا عنيد",
            "محمد بن غرمان"
          ],
          "options": [
            "محمد بن غرمان",
            "غريب آل مخلص",
            "بدر العزي",
            "نادر الشراري"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "شيلة «يا عنيد» أداء محمد بن غرمان."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "sh-bandar-la-tgheeb",
          "variant": "song-to-artist",
          "prompt": "مين أنشد شيلة «لا تغيب»؟",
          "brief": "«لا تغيب» من أبرز شيلات المنشد بندر بن عوير.",
          "subject": [
            "لا تغيب",
            "بندر بن عوير"
          ],
          "options": [
            "بندر بن عوير",
            "فلاح المسردي",
            "مهنا العتيبي",
            "عبدالكريم الحربي"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "شيلة «لا تغيب» أداء بندر بن عوير."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "sh-abdulkarim-alharbi-la-tashki",
          "variant": "song-to-artist",
          "prompt": "مين أنشد شيلة «لا تشكي»؟",
          "brief": "«لا تشكي» من أبرز شيلات المنشد عبدالكريم الحربي.",
          "subject": [
            "لا تشكي",
            "عبدالكريم الحربي"
          ],
          "options": [
            "عبدالكريم الحربي",
            "محمد بن غرمان",
            "بدر العزي",
            "فلاح المسردي"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "شيلة «لا تشكي» أداء عبدالكريم الحربي."
            }
          ],
          "difficulty": "hard"
        },
        {
          "key": "sh-duet-gharib-abdullah-minak",
          "variant": "duet-partner",
          "prompt": "مع مين يشتهر غريب آل مخلص بأداء شيلات دويتو متكررة؟",
          "brief": "اشتهر غريب آل مخلص بعدد من الدويتوهات الناجحة مع شقيقه المنشد عبدالله آل مخلص.",
          "subject": [
            "غريب آل مخلص",
            "عبدالله آل مخلص"
          ],
          "options": [
            "عبدالله آل مخلص",
            "فهد بن فصلا",
            "مهنا العتيبي",
            "فلاح المسردي"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "قدّم غريب آل مخلص وعبدالله آل مخلص عدة شيلات مشتركة شهيرة."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "sh-artist-to-song-nader",
          "variant": "artist-to-song",
          "prompt": "أي وحدة من هالشيلات أنشدها نادر الشراري؟",
          "brief": "«الله لا يوفقهم» لنادر الشراري، بينما «هذا السعودي فوق فوق» لفهد بن فصلا و«خيبة» لغريب آل مخلص و«أدعج عيون» لماجد الرسلاني.",
          "subject": [
            "الله لا يوفقهم",
            "نادر الشراري"
          ],
          "options": [
            "الله لا يوفقهم",
            "هذا السعودي فوق فوق",
            "خيبة",
            "أدعج عيون"
          ],
          "readings": [
            {
              "source": "anghami.com",
              "quote": "شيلة «الله لا يوفقهم» لنادر الشراري (2021)."
            }
          ],
          "difficulty": "easy"
        }
      ]
    },
    {
      "familyKey": "title-completion",
      "name": "كمّل اسم الشيلة",
      "description": "بداية عنوان شيلة مشهورة، واللاعب يختار الكلمة أو الكلمتين اللي تكمّله من 4 خيارات. عنوان الشيلة فقط وليس كلماتها، والجزء الظاهر أقصاه 4 كلمات (لا مقاطع من كلمات الشيلات). الخيارات الغلط كلمات معقولة تنفع لعنوان شيلة. الكلمة الناقصة لازم تلخبط: فيه كلمتين على الأقل تركب في العنوان. ممنوع عنوان يعرفه الكل من أول كلمة.",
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
      "capacity": 130,
      "bank": [
        {
          "key": "tc-sh-fahad-hatha-alsaudi",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان شيلة فهد بن فصلا: «هذا السعودي ...»",
          "brief": "«هذا السعودي فوق فوق» من أشهر شيلات فهد بن فصلا (2018).",
          "subject": [
            "هذا السعودي فوق فوق",
            "فهد بن فصلا"
          ],
          "options": [
            "فوق فوق",
            "راسه فوق",
            "عزّه فوق",
            "دايم فوق"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "شيلة «هذا السعودي فوق فوق» لفهد بن فصلا (2018)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-sh-nader-allah-la",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان شيلة نادر الشراري: «الله لا ...»",
          "brief": "«الله لا يوفقهم» شيلة نادر الشراري الشهيرة (2021).",
          "subject": [
            "الله لا يوفقهم",
            "نادر الشراري"
          ],
          "options": [
            "يوفقهم",
            "يسامحهم",
            "يهنيهم",
            "يعوضهم"
          ],
          "readings": [
            {
              "source": "anghami.com",
              "quote": "شيلة «الله لا يوفقهم» لنادر الشراري (2021)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-sh-nader-talibk",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان شيلة نادر الشراري: «طالبك ...»",
          "brief": "«طالبك وأرتجيك» من أشهر شيلات نادر الشراري.",
          "subject": [
            "طالبك وأرتجيك",
            "نادر الشراري"
          ],
          "options": [
            "وأرتجيك",
            "وأناديك",
            "وأشتكيك",
            "وأحتريك"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "شيلة «طالبك وأرتجيك» لنادر الشراري."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-sh-gharib-minak",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان شيلة غريب آل مخلص: «منك ...»",
          "brief": "«منك مجروح» من أشهر شيلات غريب آل مخلص.",
          "subject": [
            "منك مجروح",
            "غريب آل مخلص"
          ],
          "options": [
            "مجروح",
            "مظلوم",
            "موجوع",
            "مقهور"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "شيلة «منك مجروح» لغريب آل مخلص."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-sh-gharib-alhob",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان شيلة غريب آل مخلص: «الحب ...»",
          "brief": "«الحب بلوى» من أبرز شيلات غريب آل مخلص.",
          "subject": [
            "الحب بلوى",
            "غريب آل مخلص"
          ],
          "options": [
            "بلوى",
            "قصة",
            "سلوى",
            "غلوة"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "شيلة «الحب بلوى» لغريب آل مخلص."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-sh-bader-kalami",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان شيلة بدر العزي: «كلامي ...»",
          "brief": "«كلامي انتهى» من أشهر شيلات بدر العزي.",
          "subject": [
            "كلامي انتهى",
            "بدر العزي"
          ],
          "options": [
            "انتهى",
            "انكسر",
            "ابتدى",
            "انمحى"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "شيلة «كلامي انتهى» لبدر العزي."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-sh-bader-dunya",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان شيلة بدر العزي: «دنيا ...»",
          "brief": "«دنيا دوارة» من أبرز شيلات بدر العزي.",
          "subject": [
            "دنيا دوارة",
            "بدر العزي"
          ],
          "options": [
            "دوارة",
            "غدارة",
            "محتارة",
            "جبارة"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "شيلة «دنيا دوارة» لبدر العزي."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-sh-majed-adaj",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان شيلة ماجد الرسلاني: «أدعج ...»",
          "brief": "«أدعج عيون» من أشهر شيلات ماجد الرسلاني.",
          "subject": [
            "أدعج عيون",
            "ماجد الرسلاني"
          ],
          "options": [
            "عيون",
            "رموش",
            "خدود",
            "جفون"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "شيلة «أدعج عيون» لماجد الرسلاني."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-sh-majed-zeinak",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان شيلة ماجد الرسلاني: «زينك ...»",
          "brief": "«زينك دمار» من أشهر شيلات ماجد الرسلاني.",
          "subject": [
            "زينك دمار",
            "ماجد الرسلاني"
          ],
          "options": [
            "دمار",
            "خطار",
            "شرار",
            "جبار"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "شيلة «زينك دمار» لماجد الرسلاني."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-sh-falah-sareit",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان شيلة فلاح المسردي: «سريت ليل ...»",
          "brief": "«سريت ليل الهوى» من أشهر شيلات فلاح المسردي (2018).",
          "subject": [
            "سريت ليل الهوى",
            "فلاح المسردي"
          ],
          "options": [
            "الهوى",
            "السهر",
            "العنا",
            "الشتا"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "شيلة «سريت ليل الهوى» لفلاح المسردي (2018)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-sh-falah-ya-sari",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان شيلة فلاح المسردي: «يا ساري سرى ...»",
          "brief": "«يا ساري سرى الليل» من أبرز شيلات فلاح المسردي.",
          "subject": [
            "يا ساري سرى الليل",
            "فلاح المسردي"
          ],
          "options": [
            "الليل",
            "الغيم",
            "الشوق",
            "البرق"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "شيلة «يا ساري سرى الليل» لفلاح المسردي."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-sh-abdullah-ashkurak",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان شيلة عبدالله آل مخلص: «أشكرك على ...»",
          "brief": "«أشكرك على جمالك» من أشهر شيلات عبدالله آل مخلص.",
          "subject": [
            "أشكرك على جمالك",
            "عبدالله آل مخلص"
          ],
          "options": [
            "جمالك",
            "وصالك",
            "سؤالك",
            "دلالك"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "شيلة «أشكرك على جمالك» لعبدالله آل مخلص."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-sh-muhanna-ya-hajousi",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان شيلة مهنا العتيبي: «يا ...»",
          "brief": "«يا هجوسي» من أشهر شيلات مهنا العتيبي.",
          "subject": [
            "يا هجوسي",
            "مهنا العتيبي"
          ],
          "options": [
            "هجوسي",
            "ضلوعي",
            "دموعي",
            "عيوني"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "شيلة «يا هجوسي» لمهنا العتيبي."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "tc-sh-fahad-leitani",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان شيلة فهد بن فصلا: «ليتني ما ...»",
          "brief": "«ليتني ما شفتك» من أبرز شيلات فهد بن فصلا.",
          "subject": [
            "ليتني ما شفتك",
            "فهد بن فصلا"
          ],
          "options": [
            "شفتك",
            "عرفتك",
            "خسرتك",
            "نسيتك"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "شيلة «ليتني ما شفتك» لفهد بن فصلا."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "tc-sh-ghorman-ya-aneed",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان شيلة محمد بن غرمان: «يا ...»",
          "brief": "«يا عنيد» من أبرز شيلات محمد بن غرمان.",
          "subject": [
            "يا عنيد",
            "محمد بن غرمان"
          ],
          "options": [
            "عنيد",
            "بعيد",
            "وحيد",
            "سعيد"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "شيلة «يا عنيد» لمحمد بن غرمان."
            }
          ],
          "difficulty": "medium"
        }
      ]
    },
    {
      "familyKey": "odd-song-out",
      "name": "الشيلة الدخيلة",
      "description": "أربع شيلات مشهورة، ثلاث منها لنفس المنشد وواحدة لمنشد آخر من السكوب، واللاعب يطلع الشيلة الدخيلة.",
      "playerSolve": "اجمع الشيلات اللي لنفس المنشد وبتبان الدخيلة فوراً.",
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
          "key": "not-by-munshid",
          "name": "مو لهالمنشد",
          "brief": "اسم المنشد في السؤال والخيارات أربع شيلات، واحدة منها ليست له"
        }
      ],
      "capacity": 100
    },
    {
      "familyKey": "which-came-first",
      "name": "أيّهم نزل أول؟",
      "description": "أربع شيلات مشهورة من سنوات مختلفة، واللاعب يختار الأقدم (أو الأحدث) نزولاً. لازم يكون فيه فارق زمني واضح وموثّق بين الخيارات بدون تعادل في نفس السنة.",
      "playerSolve": "تذكّر متى انتشرت كل شيلة ورتّبهم زمنياً.",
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
      "pausedReason": "Owner review 2026-12-26: رفضت نصها، وكتبت «ممل».",
      "variants": [
        {
          "key": "oldest-song",
          "name": "أقدم شيلة",
          "brief": "أربع شيلات مشهورة، والمطلوب الأقدم نزولاً"
        },
        {
          "key": "newest-song",
          "name": "أحدث شيلة",
          "brief": "أربع شيلات مشهورة، والمطلوب الأحدث نزولاً"
        }
      ],
      "capacity": 80
    },
    {
      "familyKey": "release-year",
      "name": "سنة نزول الشيلة",
      "description": "سنة نزول شيلة مشهورة من السكوب، على مسطرة سنوات. السنة لازم تكون ثابتة وموثّقة (أول إصدار رسمي، مو ريمكس أو مسرّع). بس الأغاني اللي لها ذكرى عند الناس: ضربة موسم أو أغنية مناسبة أو أغنية مسلسل.",
      "playerSolve": "تذكّر متى كانت الشيلة ترند وضيّق على السنة.",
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
          "name": "سنة الشيلة",
          "brief": "سنة نزول شيلة مشهورة",
          "closestSliderMode": "numeric-references"
        },
        {
          "key": "song-year-by-ear",
          "name": "سنة الشيلة بصوتها",
          "brief": "تشتغل الشيلة نفسها، والفريق يخمّن سنة نزولها. السنة الأصلية مؤكدة من مصدر غير المتجر، والمحرك يكتب السؤال والجواب",
          "evidenceType": "audio",
          "closestSliderMode": "numeric-range",
          "prompt": "بأي سنة نزلت؟"
        }
      ],
      "capacity": 140,
      "closestSliderMode": "numeric-references"
    },
    {
      "familyKey": "era-timeline",
      "name": "وين تقع على الخط؟",
      "description": "موضع أغنية مشهورة من الشيلات على خط زمني بين أغنيتين أيقونيتين من نفس السكوب، بدون أي أرقام أو سنوات في السؤال: «وين تقع أغنية [X] بين [أغنية قديمة أيقونية] و[أغنية حديثة أيقونية]؟». المرساتان يعرفهما الكل ومتباعدتان بسنين كثيرة، وأغنية المطلوبة سنة نزولها ثابتة ومتفق عليها (أول إصدار، مو إعادة توزيع) وتقع بينهما بوضوح وبعيد عن منتصف الخط. ممنوع ذكر أي سنة أو رقم، وممنوع صياغة «قبل/بعد مباشرة»، وممنوع مرساتين بينهما أقل من 8 أغاني معروفة (D-134). السؤال: «وين تقع «X» بين «A» و«B»؟». بس الأغاني اللي لها ذكرى عند الناس.",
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
          "key": "et-sh-hatha-alsaudi-2018",
          "prompt": "وين تقع «هذا السعودي فوق فوق» بين «زلزلة» و«مزيون يبن الناس»؟",
          "brief": "صدرت شيلة «هذا السعودي فوق فوق» لفهد بن فصلا عام 2018 بين «زلزلة» (2017) و«مزيون يبن الناس» (2022).",
          "subject": [
            "هذا السعودي فوق فوق",
            "فهد بن فصلا"
          ],
          "correctValue": 2018,
          "slider": {
            "mode": "between-anchors",
            "min": 2017,
            "max": 2022,
            "step": 1,
            "leftAnchor": "زلزلة — بدر الشعيفاني",
            "rightAnchor": "مزيون يبن الناس — بدر العزي"
          },
          "readings": [
            {
              "source": "ma3azef.com",
              "quote": "صدرت شيلة «زلزلة» لبدر الشعيفاني عام 2017."
            },
            {
              "source": "youtube.com",
              "quote": "صدرت شيلة «مزيون يبن الناس» لبدر العزي عام 2022."
            },
            {
              "source": "youtube.com",
              "quote": "صدرت شيلة «هذا السعودي فوق فوق» لفهد بن فصلا في سبتمبر 2018."
            }
          ],
          "difficulty": "easy",
          "variant": "between-songs"
        },
        {
          "key": "et-sh-sareit-leil-2018",
          "prompt": "وين تقع «سريت ليل الهوى» بين «زلزلة» و«مزيون يبن الناس»؟",
          "brief": "صدرت شيلة «سريت ليل الهوى» لفلاح المسردي عام 2018 بين «زلزلة» (2017) و«مزيون يبن الناس» (2022).",
          "subject": [
            "سريت ليل الهوى",
            "فلاح المسردي"
          ],
          "correctValue": 2018,
          "slider": {
            "mode": "between-anchors",
            "min": 2017,
            "max": 2022,
            "step": 1,
            "leftAnchor": "زلزلة — بدر الشعيفاني",
            "rightAnchor": "مزيون يبن الناس — بدر العزي"
          },
          "readings": [
            {
              "source": "ma3azef.com",
              "quote": "صدرت شيلة «زلزلة» لبدر الشعيفاني عام 2017."
            },
            {
              "source": "youtube.com",
              "quote": "صدرت شيلة «مزيون يبن الناس» لبدر العزي عام 2022."
            },
            {
              "source": "youtube.com",
              "quote": "صدرت شيلة «سريت ليل الهوى» لفلاح المسردي عام 2018."
            }
          ],
          "difficulty": "medium",
          "variant": "between-songs"
        },
        {
          "key": "et-sh-allah-la-yuwaffiqhum-2021",
          "prompt": "وين تقع «الله لا يوفقهم» بين «زلزلة» و«مزيون يبن الناس»؟",
          "brief": "صدرت شيلة «الله لا يوفقهم» لنادر الشراري عام 2021 بين «زلزلة» (2017) و«مزيون يبن الناس» (2022).",
          "subject": [
            "الله لا يوفقهم",
            "نادر الشراري"
          ],
          "correctValue": 2021,
          "slider": {
            "mode": "between-anchors",
            "min": 2017,
            "max": 2022,
            "step": 1,
            "leftAnchor": "زلزلة — بدر الشعيفاني",
            "rightAnchor": "مزيون يبن الناس — بدر العزي"
          },
          "readings": [
            {
              "source": "ma3azef.com",
              "quote": "صدرت شيلة «زلزلة» لبدر الشعيفاني عام 2017."
            },
            {
              "source": "youtube.com",
              "quote": "صدرت شيلة «مزيون يبن الناس» لبدر العزي عام 2022."
            },
            {
              "source": "anghami.com",
              "quote": "صدرت شيلة «الله لا يوفقهم» لنادر الشراري في أكتوبر 2021."
            }
          ],
          "difficulty": "easy",
          "variant": "between-songs"
        },
        {
          "key": "et-sh-kheiba-2021",
          "prompt": "وين تقع «خيبة» بين «زلزلة» و«مزيون يبن الناس»؟",
          "brief": "صدرت شيلة «خيبة» لغريب آل مخلص عام 2021 بين «زلزلة» (2017) و«مزيون يبن الناس» (2022).",
          "subject": [
            "خيبة",
            "غريب آل مخلص"
          ],
          "correctValue": 2021,
          "slider": {
            "mode": "between-anchors",
            "min": 2017,
            "max": 2022,
            "step": 1,
            "leftAnchor": "زلزلة — بدر الشعيفاني",
            "rightAnchor": "مزيون يبن الناس — بدر العزي"
          },
          "readings": [
            {
              "source": "ma3azef.com",
              "quote": "صدرت شيلة «زلزلة» لبدر الشعيفاني عام 2017."
            },
            {
              "source": "youtube.com",
              "quote": "صدرت شيلة «مزيون يبن الناس» لبدر العزي عام 2022."
            },
            {
              "source": "billboardarabia.com",
              "quote": "صدرت شيلة «خيبة» لغريب آل مخلص عام 2021."
            }
          ],
          "difficulty": "easy",
          "variant": "between-songs"
        }
      ]
    },
    {
      "familyKey": "years-apart",
      "name": "كم سنة بينهم؟",
      "description": "الفرق بالسنين بين نزول شيلتين مشهورتين من السكوب، على المسطرة. الرقم ثابت للأبد ولا يتغير مع الوقت.",
      "playerSolve": "قدّر سنة كل شيلة واطرحهم من بعض.",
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
          "name": "بين شيلتين",
          "brief": "كم سنة بين نزول شيلتين مشهورتين"
        }
      ],
      "capacity": 50
    },
    {
      "familyKey": "voice-mimic",
      "name": "تقليد الصوت",
      "description": "مقطع شهير من شيلة معروفة (لازمة أو مطلع حماس أو طرب مشهور لغريب آل مخلص أو نادر الشراري أو بدر العزي أو فهد بن فصلا)، مدته 3–8 ثوانٍ، ويقلّد اللاعبون نفس البارت بالتسجيل ويحكم الذكاء الاصطناعي الأقرب للحن والنبرة والكلمات (0–100%). البارت لازم يكون أيقوني ومعروف عند الكل (غالبًا الكورس، لأن معاينة الشيلة 30 ثانية من وسطها)، ومو مقطع طويل من الكلمات. المحرك يجيب المقطع بنفسه: يدوّر الشيلة في iTunes، ويسمع المعاينة ويحدد مكان البارت، ويقصّه. بس المقاطع اللي يعرفها الكل، وصوت المغني لحاله وواضح.",
      "playerSolve": "اسمع البارت المشهور وأدّه بنفس اللحن والنبرة.",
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
          "brief": "اللازمة أو المقطع اللي يعرفه الكل من الشيلة، بنوع speech ومدة 3–8 ثوانٍ",
          "closestSliderMode": "voice-mimic"
        },
        {
          "key": "song-intro",
          "name": "مطلع الشيلة",
          "brief": "أول جملة مغنّاة في شيلة مشهورة، بنوع speech ومدة 3–8 ثوانٍ",
          "closestSliderMode": "voice-mimic"
        },
        {
          "key": "vocal-signature",
          "name": "جرّة صوت أو صرخة مميزة",
          "brief": "جرّة صوت أو مطلع قصير يميّز المنشد، بنوع sound-effect ومدة 3–7 ثوانٍ",
          "closestSliderMode": "voice-mimic"
        }
      ],
      "capacity": 70
    },
    {
      "familyKey": "artist-photo",
      "name": "مين هذا المنشد؟",
      "description": "صورة حقيقية لمنشد شيلات مشهور ومعروف وجهه عند الجمهور، واللاعب يقول اسمه. الصورة بدون أي كتابة تذكر اسمه. المنشدون في السكوب: غريب آل مخلص، عبدالله آل مخلص، فهد بن فصلا، بدر العزي، نادر الشراري، محمد بن غرمان، شبل الدواسر، مهنا العتيبي، عبدالكريم الحربي، ماجد الرسلاني، بندر بن عوير، فلاح المسردي. بس الفنانين اللي وجههم معروف لأي سعودي، وصورة قريبة وواضحة للوجه.",
      "playerSolve": "الوجه يكفي؛ قل اسم المنشد المشهور.",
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
          "key": "munshid-portrait",
          "name": "صورة المنشد",
          "brief": "صورة واضحة لمنشد مشهور من السكوب بدون أي نص",
          "prompt": "مين هذا المنشد؟"
        },
        {
          "key": "on-stage",
          "name": "على المسرح",
          "brief": "صورة المنشد في حفلة أو مهرجان بدون لافتة فيها اسمه",
          "prompt": "مين هذا المنشد؟"
        }
      ],
      "capacity": 80
    },
    {
      "familyKey": "song-opening",
      "name": "من أول نغمة",
      "description": "شيلة من 2015 وطالع يعرفها المتابع من أول ثواني منها (أمثلة لفنانين حاليين: غريب آل مخلص، فهد بن فصلا، بدر العزي، نادر الشراري، شبل الدواسر، عبدالكريم الحربي). المحرك يجيب المقطع من أول المعاينة الرسمية للأغنية (أقصاه 15 ثانية)، والمزاد يحدد كم ثانية تنسمع. قبل المزاد يظهر تلميح واحد بس (الفنان أو سنة الإصدار أو الألبوم أو الحقبة) وما يكشف اسم الأغنية. الأغاني ثلاث شرائح: ترند (من 2024)، ضربات مشهورة، وأغاني شهرتها متوسطة؛ ولا أغنية قبل 2015. التسجيل الأصلي فقط؛ لا ريمكس ولا كوفر ولا لايف. بس الأغاني المشهورة اللي مقدمتها واضحة ومختلفة من أول ثانيتين. ممنوع مقدمة هادية أو كلام أو صوت جمهور.",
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
      "description": "بطاقة نصية يرسمها المحرك (D-140): سطر مشهور من شيلة وكلمة وحدة منه مخفية، واللاعب يكتبها. السؤال `prompt` هو «وش الكلمة الناقصة؟» ويطلع عنوان مثل كل أسئلة القنبلة، والسطر في `cardText` والكلمة المخفية مكتوبة ____ مرة وحدة، والبطاقة ما فيها غير السطر. الحد (D-141): سطر واحد من الأغنية حتى 6 كلمات مع الفراغ، ما يدخل في السطر اللي بعده. الكلمة المخفية كلمة وحدة ما لها بديل يركب على المعنى والقافية والوزن، وما تكون أبدًا من اسم الأغنية. النص من البنك بس، حرفيًا: ممنوع سطر من الذاكرة. والإجابات المقبولة الكلمة كما تنغنّى وكتاباتها (ة/ه، ى/ي، الهمزات)، بلا مرادفات.",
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
          "key": "tamoon-lilkaf",
          "variant": "missing-word",
          "brief": "«تمون» (نادر الشراري). نص البطاقة (cardText) حرفيًا: «خذ راحتك من كافها ____». والجواب «للكاف». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "تمون",
            "نادر الشراري"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "url": "https://www.youtube.com/watch?v=UKRcJ19LW0A",
              "quote": "خذ راحتك من كافها للكاف"
            },
            {
              "source": "kalimataghani.com",
              "url": "https://www.kalimataghani.com/%D8%A7%D9%84%D9%85%D8%B7%D8%B1%D8%A8%D9%8A%D9%86/%D9%86/%D9%86%D8%A7%D8%AF%D8%B1-%D8%A7%D9%84%D8%B4%D8%B1%D8%A7%D8%B1%D9%8A/%D8%AA%D9%85%D9%88%D9%86",
              "quote": "خذ راحتك من كافها للكاف"
            }
          ],
          "accepted": [
            "للكاف",
            "الكاف"
          ],
          "difficulty": "easy"
        },
        {
          "key": "hatha-al-saudi-altawheed",
          "variant": "missing-word",
          "brief": "«هذا السعودي فوق فوق» (فهد بن فصلا). نص البطاقة (cardText) حرفيًا: «يا بيرق ____ فوق». والجواب «التوحيد». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "هذا السعودي فوق فوق",
            "فهد بن فصلا"
          ],
          "readings": [
            {
              "source": "words0.com",
              "url": "https://www.words0.com/%D9%83%D9%84%D9%85%D8%A7%D8%AA-%D8%B4%D9%8A%D9%84%D8%A9-%D9%87%D8%B0%D8%A7-%D8%A7%D9%84%D8%B3%D8%B9%D9%88%D8%AF%D9%8A-%D9%81%D9%88%D9%82-%D9%81%D9%88%D9%82-%D9%81%D9%87%D8%AF-%D8%A8%D9%86-%D9%81/",
              "quote": "يا بيرق التوحيد فوق"
            },
            {
              "source": "kalimat.anghami.com",
              "url": "https://kalimat.anghami.com/lyrics/53762076",
              "quote": "يا بيرق التوحيد فوق"
            }
          ],
          "accepted": [
            "التوحيد"
          ],
          "difficulty": "easy"
        },
        {
          "key": "al-dunya-dawwarah-khab",
          "variant": "missing-word",
          "brief": "«الدنيا دوارة» (بدر العزي). نص البطاقة (cardText) حرفيًا: «فيهم ظني قد ____». والجواب «خاب». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "الدنيا دوارة",
            "بدر العزي"
          ],
          "readings": [
            {
              "source": "almtktk.com",
              "url": "https://www.almtktk.com/%D9%83%D9%84%D9%85%D8%A7%D8%AA-%D8%A7%D8%BA%D9%86%D9%8A%D8%A9-%D8%B4%D9%8A%D9%84%D8%A9-%D8%A7%D9%84%D8%AF%D9%86%D9%8A%D8%A7-%D8%AF%D9%88%D8%A7%D8%B1%D8%A9-%D8%A8%D8%AF%D8%B1-%D8%A7%D9%84%D8%B9%D8%B2/",
              "quote": "فيهم ظني قد خاب"
            },
            {
              "source": "kalimat.anghami.com",
              "url": "https://kalimat.anghami.com/lyrics/108538783",
              "quote": "فيهم ظني قد خاب"
            }
          ],
          "accepted": [
            "خاب"
          ],
          "difficulty": "medium"
        },
        {
          "key": "inhiyar-bab",
          "variant": "missing-word",
          "brief": "«انهيار» (محمد بن غرمان). نص البطاقة (cardText) حرفيًا: «فتحت للدمع ألف ____». والجواب «باب». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "انهيار",
            "محمد بن غرمان"
          ],
          "readings": [
            {
              "source": "aghanilyrics.com",
              "url": "https://aghanilyrics.com/songlyrics.php?lyrics=43955&ar=%D9%83%D9%84%D9%85%D8%A7%D8%AA-%D8%A7%D8%BA%D9%86%D9%8A%D8%A9-%D8%A7%D9%86%D9%87%D9%8A%D8%A7%D8%B1-%D9%85%D8%AD%D9%85%D8%AF-%D8%A8%D9%86-%D8%BA%D8%B1%D9%85%D8%A7%D9%86",
              "quote": "فتحت للدمع ألف باب"
            },
            {
              "source": "lyrics-arabic.com",
              "url": "https://www.lyrics-arabic.com/2021/11/lyrics-inhiyar-mohammed-bin-grman.html",
              "quote": "فتحت للدمع ألف باب"
            }
          ],
          "accepted": [
            "باب"
          ],
          "difficulty": "medium"
        },
        {
          "key": "jamalak-ghair-ghammazatain",
          "variant": "missing-word",
          "brief": "«جمالك غير» (عبدالله آل فروان). نص البطاقة (cardText) حرفيًا: «طول عنق ولا ابتسم ____». والجواب «غمازتين». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "جمالك غير",
            "عبدالله آل فروان"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "url": "https://www.youtube.com/watch?v=EEaNazpTrAM",
              "quote": "طول عنق ولا ابتسم غمازتين"
            },
            {
              "source": "shazam.com",
              "url": "https://www.shazam.com/es-es/song/1874680374/%D8%AC%D9%85%D8%A7%D9%84%D9%83-%D8%BA%D9%8A%D8%B1?tab=lyrics",
              "quote": "طول عنق ولا ابتسم غمازتين، غمازتين"
            }
          ],
          "accepted": [
            "غمازتين"
          ],
          "difficulty": "medium"
        },
        {
          "key": "sh-fahad-saudi-tawheed",
          "variant": "missing-word",
          "cardText": "يا بيرق التوحيد فوق ____ والبروق",
          "brief": "«هذا السعودي فوق فوق» (فهد بن فصلا). نص البطاقة (cardText) حرفيًا: «يا بيرق التوحيد فوق ____ والبروق». والجواب «العلالي». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "هذا السعودي فوق فوق",
            "فهد بن فصلا"
          ],
          "readings": [
            {
              "source": "aghanilyrics.com",
              "quote": "يا بيرق التوحيد فوق .. فوق العلالي والبروق"
            },
            {
              "source": "words0.com",
              "quote": "فوق العلالي والبروق — فهد بن فصلا"
            }
          ],
          "accepted": [
            "العلالي"
          ],
          "difficulty": "easy"
        },
        {
          "key": "sh-nader-allah-sahr",
          "variant": "missing-word",
          "cardText": "سهران ويا جروحي والشوق طلع ____",
          "brief": "«الله لا يوفقهم» (نادر الشراري). نص البطاقة (cardText) حرفيًا: «سهران ويا جروحي والشوق طلع ____». والجواب «روحي». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "الله لا يوفقهم",
            "نادر الشراري"
          ],
          "readings": [
            {
              "source": "aghanilyrics.com",
              "quote": "سهران ويا جروحي والشوق طلع روحي"
            },
            {
              "source": "youtube.com",
              "quote": "سهران ويا جروحي والشوق طلع روحي — نادر الشراري"
            }
          ],
          "accepted": [
            "روحي"
          ],
          "difficulty": "easy"
        },
        {
          "key": "sh-gharib-kheiba-mawt",
          "variant": "missing-word",
          "cardText": "موقف وداعه شبيه ____",
          "brief": "«خيبة» (غريب آل مخلص). نص البطاقة (cardText) حرفيًا: «موقف وداعه شبيه ____». والجواب «الموت». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "خيبة",
            "غريب آل مخلص"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "دمعي يفضفض وانا مكبوت.. موقف وداعه شبيه الموت"
            },
            {
              "source": "anghami.com",
              "quote": "موقف وداعه شبيه الموت — غريب آل مخلص (خيبة)"
            }
          ],
          "accepted": [
            "الموت"
          ],
          "difficulty": "easy"
        },
        {
          "key": "sh-bader-taaban-salamah",
          "variant": "missing-word",
          "cardText": "درب السلامة لو نويت ____",
          "brief": "«تعبان» (بدر العزي). نص البطاقة (cardText) حرفيًا: «درب السلامة لو نويت ____». والجواب «تروح». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "تعبان",
            "بدر العزي"
          ],
          "readings": [
            {
              "source": "anghami.com",
              "quote": "درب السلامة لو نويت تروح .. درب السلامة يا أغلى من الروح"
            },
            {
              "source": "youtube.com",
              "quote": "درب السلامة لو نويت تروح — بدر العزي (تعبان)"
            }
          ],
          "accepted": [
            "تروح"
          ],
          "difficulty": "easy"
        },
        {
          "key": "sh-majed-adaj-fannan",
          "variant": "missing-word",
          "cardText": "مياس خصره جلطة مرسوم بريشة ____",
          "brief": "«أدعج عيون» (ماجد الرسلاني). نص البطاقة (cardText) حرفيًا: «مياس خصره جلطة مرسوم بريشة ____». والجواب «فنان». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "أدعج عيون",
            "ماجد الرسلاني"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "مياس خصره جلطة مرسوم بريشة فنان"
            },
            {
              "source": "anghami.com",
              "quote": "مرسوم بريشة فنان — ماجد الرسلاني (أدعج عيون)"
            }
          ],
          "accepted": [
            "فنان"
          ],
          "difficulty": "easy"
        }
      ],
      "capacity": 5
    },
    {
      "familyKey": "lyric-to-song",
      "name": "اسم الشيلة أو المنشد",
      "description": "بطاقة نصية يرسمها المحرك (D-140): 4 كلمات أو أقل مشهورة من شيلة، واللاعب يكتب الاسم. السؤال `prompt` هو «وش اسم الشيلة؟» ويطلع عنوان، والكلمات في `cardText` بلا علامات تنصيص ولا سؤال، والبطاقة ما فيها غيرها. الحد (D-141): 4 كلمات معروضة، وما فيها الاسم ولا أي إجابة مقبولة. النص من البنك بس، حرفيًا: ممنوع كلمات من الذاكرة. والإجابات المقبولة الاسم كما يكتبه الجمهور وكتاباته المنتشرة والاسم اللاتيني لو معروف (D-102، D-124).",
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
          "name": "وش اسم الشيلة",
          "brief": "كلمات من البنك، والجواب الاسم",
          "prompt": "وش اسم الشيلة؟"
        }
      ],
      "bank": [
        {
          "key": "al-nafsiya-ghab",
          "variant": "name-the-song",
          "brief": "«النفسية» (غريب آل مخلص). نص البطاقة (cardText) حرفيًا: «غاب وجفى ثم اختفى». والجواب «النفسية». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "النفسية",
            "غريب آل مخلص"
          ],
          "readings": [
            {
              "source": "elteeta.com",
              "url": "https://elteeta.com/%D9%83%D9%84%D9%85%D8%A7%D8%AA-%D8%A7%D8%BA%D9%86%D9%8A%D8%A9-%D8%A7%D9%84%D9%86%D9%81%D8%B3%D9%8A%D9%87-%D8%BA%D8%B1%D9%8A%D8%A8-%D8%A7%D9%84-%D9%85%D8%AE%D9%84%D8%B5/",
              "quote": "غاب و جفى ثمّ اختفى وين الوفى يومي وفيت"
            },
            {
              "source": "aghanilyrics.com",
              "url": "https://aghanilyrics.com/songlyrics.php?lyrics=58420&ar=%D9%83%D9%84%D9%85%D8%A7%D8%AA-%D8%A7%D8%BA%D9%86%D9%8A%D8%A9-%D8%A7%D9%84%D9%86%D9%81%D8%B3%D9%8A%D9%87-%D8%BA%D8%B1%D9%8A%D8%A8-%D8%A7%D9%84-%D9%85%D8%AE%D9%84%D8%B5",
              "quote": "غاب و جفى ثمّ اختفى"
            }
          ],
          "accepted": [
            "النفسية"
          ],
          "difficulty": "easy"
        },
        {
          "key": "hatha-al-saudi-king",
          "variant": "name-the-song",
          "brief": "«هذا السعودي فوق فوق» (فهد بن فصلا). نص البطاقة (cardText) حرفيًا: «في ظل كنق المملكة». والجواب «هذا السعودي فوق فوق». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "هذا السعودي فوق فوق",
            "فهد بن فصلا"
          ],
          "readings": [
            {
              "source": "words0.com",
              "url": "https://www.words0.com/%D9%83%D9%84%D9%85%D8%A7%D8%AA-%D8%B4%D9%8A%D9%84%D8%A9-%D9%87%D8%B0%D8%A7-%D8%A7%D9%84%D8%B3%D8%B9%D9%88%D8%AF%D9%8A-%D9%81%D9%88%D9%82-%D9%81%D9%88%D9%82-%D9%81%D9%87%D8%AF-%D8%A8%D9%86-%D9%81/",
              "quote": "في ظل كنق المملكة"
            },
            {
              "source": "kalimat.anghami.com",
              "url": "https://kalimat.anghami.com/lyrics/53762076",
              "quote": "في ظل كنق المملكة"
            }
          ],
          "accepted": [
            "هذا السعودي فوق فوق",
            "هذا السعودي فوق"
          ],
          "difficulty": "easy"
        },
        {
          "key": "allah-la-ywaffiqhom-ahramooni",
          "variant": "name-the-song",
          "brief": "«الله لا يوفقهم» (نادر الشراري). نص البطاقة (cardText) حرفيًا: «اللي احرموني منه». والجواب «الله لا يوفقهم». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "الله لا يوفقهم",
            "نادر الشراري"
          ],
          "readings": [
            {
              "source": "aghanilyrics.com",
              "url": "https://aghanilyrics.com/songlyrics.php?lyrics=42851&ar=%D9%83%D9%84%D9%85%D8%A7%D8%AA-%D8%A7%D8%BA%D9%86%D9%8A%D8%A9-%D8%A7%D9%84%D9%84%D9%87-%D9%84%D8%A7-%D9%8A%D9%88%D9%81%D9%82%D9%87%D9%85-%D8%A7%D9%84%D9%84%D9%8A-%D8%A7%D8%AD%D8%B1%D9%85%D9%88%D9%86%D9%8A-%D9%85%D9%86%D9%87-%D9%86%D8%A7%D8%AF%D8%B1-%D8%A7%D9%84%D8%B4%D8%B1%D8%A7%D8%B1%D9%8A",
              "quote": "الله لايوفقهم.. اللي احرموني منه"
            },
            {
              "source": "starmakerstudios.com",
              "url": "https://www.starmakerstudios.com/ar/song/ndr-lshrry-llh-l-ywfqhm-lyrics/611752105029990539",
              "quote": "الله لايوفقهم اللي احرموني منه"
            }
          ],
          "accepted": [
            "الله لا يوفقهم"
          ],
          "difficulty": "easy"
        },
        {
          "key": "al-dunya-dawwarah-ashab",
          "variant": "name-the-song",
          "brief": "«الدنيا دوارة» (بدر العزي). نص البطاقة (cardText) حرفيًا: «منصدم من أصحاب». والجواب «الدنيا دوارة». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "الدنيا دوارة",
            "بدر العزي"
          ],
          "readings": [
            {
              "source": "almtktk.com",
              "url": "https://www.almtktk.com/%D9%83%D9%84%D9%85%D8%A7%D8%AA-%D8%A7%D8%BA%D9%86%D9%8A%D8%A9-%D8%B4%D9%8A%D9%84%D8%A9-%D8%A7%D9%84%D8%AF%D9%86%D9%8A%D8%A7-%D8%AF%D9%88%D8%A7%D8%B1%D8%A9-%D8%A8%D8%AF%D8%B1-%D8%A7%D9%84%D8%B9%D8%B2/",
              "quote": "منصدم من اصحاب"
            },
            {
              "source": "kalimat.anghami.com",
              "url": "https://kalimat.anghami.com/lyrics/108538783",
              "quote": "منصدم من اصحاب"
            }
          ],
          "accepted": [
            "الدنيا دوارة"
          ],
          "difficulty": "medium"
        },
        {
          "key": "inhiyar-qataat-qalbi",
          "variant": "name-the-song",
          "brief": "«انهيار» (محمد بن غرمان). نص البطاقة (cardText) حرفيًا: «قطعت قلبي بالغياب». والجواب «انهيار». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "انهيار",
            "محمد بن غرمان"
          ],
          "readings": [
            {
              "source": "aghanilyrics.com",
              "url": "https://aghanilyrics.com/songlyrics.php?lyrics=43955&ar=%D9%83%D9%84%D9%85%D8%A7%D8%AA-%D8%A7%D8%BA%D9%86%D9%8A%D8%A9-%D8%A7%D9%86%D9%87%D9%8A%D8%A7%D8%B1-%D9%85%D8%AD%D9%85%D8%AF-%D8%A8%D9%86-%D8%BA%D8%B1%D9%85%D8%A7%D9%86",
              "quote": "قطعت قلبي بالغياب"
            },
            {
              "source": "lyrics-arabic.com",
              "url": "https://www.lyrics-arabic.com/2021/11/lyrics-inhiyar-mohammed-bin-grman.html",
              "quote": "قطعت قلبي بالغياب"
            }
          ],
          "accepted": [
            "انهيار"
          ],
          "difficulty": "medium"
        },
        {
          "key": "sh-fahad-tamnouh-beit",
          "variant": "name-the-song",
          "cardText": "أمر من قدام بيته",
          "brief": "«طمنوه» (فهد بن فصلا). نص البطاقة (cardText) حرفيًا: «أمر من قدام بيته». والجواب «طمنوه». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "طمنوه",
            "فهد بن فصلا"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "يدري اني كل يوم امر من قدام بيته"
            },
            {
              "source": "anghami.com",
              "quote": "أمر من قدام بيته — فهد بن فصلا (طمنوه)"
            }
          ],
          "accepted": [
            "طمنوه",
            "تمنوه"
          ],
          "difficulty": "medium"
        },
        {
          "key": "sh-gharib-minak-tab",
          "variant": "name-the-song",
          "cardText": "يا طب جروحي كلها",
          "brief": "«منك مجروح» (غريب آل مخلص). نص البطاقة (cardText) حرفيًا: «يا طب جروحي كلها». والجواب «منك مجروح». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "منك مجروح",
            "غريب آل مخلص"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "انت اللي بشوفك أهنى يا طب جروحي كلها"
            },
            {
              "source": "anghami.com",
              "quote": "يا طب جروحي كلها — غريب آل مخلص (منك مجروح)"
            }
          ],
          "accepted": [
            "منك مجروح"
          ],
          "difficulty": "easy"
        },
        {
          "key": "sh-bader-intahaina-khaira",
          "variant": "name-the-song",
          "cardText": "والنهاية صعبة ومرة",
          "brief": "«انتهينا» (بدر العزي). نص البطاقة (cardText) حرفيًا: «والنهاية صعبة ومرة». والجواب «انتهينا». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "انتهينا",
            "بدر العزي"
          ],
          "readings": [
            {
              "source": "words0.com",
              "quote": "انتهينا يالله الخيره والنهاية صعبة ومرة"
            },
            {
              "source": "aghanilyrics.com",
              "quote": "والنهاية صعبة ومرة — بدر العزي (انتهينا)"
            }
          ],
          "accepted": [
            "انتهينا",
            "كلامي انتهى"
          ],
          "difficulty": "easy"
        },
        {
          "key": "sh-majed-zeinak-malak",
          "variant": "name-the-song",
          "cardText": "والقلب دار ولعت نار",
          "brief": "«زينك دمار» (ماجد الرسلاني). نص البطاقة (cardText) حرفيًا: «والقلب دار ولعت نار». والجواب «زينك دمار». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "زينك دمار",
            "ماجد الرسلاني"
          ],
          "readings": [
            {
              "source": "almofiid.com",
              "quote": "زينك دمار.. والقلب دار.. ولعت نار بروحي"
            },
            {
              "source": "lyrics-arabic.com",
              "quote": "والقلب دار ولعت نار — ماجد الرسلاني (زينك دمار)"
            }
          ],
          "accepted": [
            "زينك دمار"
          ],
          "difficulty": "easy"
        },
        {
          "key": "sh-fahad-saudi-ammar",
          "variant": "name-the-song",
          "cardText": "عمار يا داري عمار",
          "brief": "«هذا السعودي فوق فوق» (فهد بن فصلا). نص البطاقة (cardText) حرفيًا: «عمار يا داري عمار». والجواب «هذا السعودي فوق فوق». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "هذا السعودي فوق فوق",
            "فهد بن فصلا"
          ],
          "readings": [
            {
              "source": "elteeta.com",
              "quote": "عمار يا داري عمار .. طفرة ونهضة وازدهار"
            },
            {
              "source": "words0.com",
              "quote": "عمار يا داري عمار — فهد بن فصلا (هذا السعودي فوق فوق)"
            }
          ],
          "accepted": [
            "هذا السعودي فوق فوق",
            "هذا السعودي"
          ],
          "difficulty": "easy"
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
          "prompt": "ثلاث شيلات مخلوطة، أي وحدة ما اشتغلت؟"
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
          "prompt": "وش هالشيلة بالمقلوب؟"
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
