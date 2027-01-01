# Scope Knowledge Profile: maghreb-music

## Identity / Boundaries
Maghreb music as players across the Arab world know it: «أغاني مغربية» —
covering Morocco, Algeria, and Tunisia. See SCOPE.md for the boundary.

## Strong Content Territories
Strong: Raï icons (الشاب خالد, الشاب مامي, الشاب حسني), Arab-wide Maghreb
pop hits (سعد لمجرد, صابر الرباعي, لطيفة, زهير بهاوي, حاتم عمور, بلطي), and
modern Moroccan/Algerian hits (إل غراندي طوطو, منال بنشليخة, سولكينغ).

## Weak / Boring Territories
Weak: chart positions, view counts, label and producer credits, hyper-local
tracks unknown outside one city.

# Maghreb Music Knowledge

## Safe Entity Sets

- Morocco: سعد لمجرد, زهير بهاوي, حاتم عمور, أسماء لمنور, منال بنشليخة,
  إل غراندي طوطو, ديزي دروس, عبدالحفيظ الدوزي, جنات.
- Algeria: الشاب خالد, الشاب مامي, الشاب حسني, سولكينغ (Soolking), وردة
  الجزائرية (Algerian origin; avoid Egyptian-era career confusion), الشاب بلال.
- Tunisia: صابر الرباعي, لطيفة, بلطي (Balti), أنور براهم, يسرا محنوش.
- Signature songs and albums widely recognizable and stably attributed.

## Songs for «من أول نغمة» (owner, 2026-12-25)

The mood comes first: modern, danceable Moroccan pop, like «هواسي» (لبنج) and
سعد لمجرد. The pinned songs are asked first; a song you name yourself once they
run out meets the same bar, all of it:

- That mood: a song people dance to at a wedding or play in the car. No slow
  ballad, no tarab, no older classic (وردة, ذكرى, سميرة سعيد, رشيد طه).
- Known in Saudi Arabia: on the radio, at weddings, on TikTok or in the Saudi
  charts. Famous in Morocco alone is not enough.
- A title a Saudi player can say and type after hearing it. A Moroccan or
  French title («ديكابوطابل», «سيليباتير») is fine only when the song itself is
  a hit in Saudi Arabia; then accept its Arabic and Latin spellings generously.
- Among the songs you name yourself, one per singer. سعد لمجرد, alone or in a
  duet, never twice.
- When you are not sure Saudi players know the song, choose another.

## Stable Classifications

Artist-to-song, artist-to-country (Morocco / Algeria / Tunisia),
artist-to-nickname, and artist-to-era associations are deterministic and safe
for flagship material.

## Ambiguity and Sources

- Many Maghreb artists also sing in Egyptian or Gulf dialect (صابر الرباعي,
  لطيفة, أسماء لمنور) — attribute them to `maghreb-music` by artist identity
  and do not ask ambiguous dialect traps.
- Streaming and chart statistics are banned unless date-bound.
- Arabic spellings must match established usage (with French/Latin aliases
  where players know them, e.g., Cheb Khaled, Soolking, Balti, ElGrandeToto).


---

## Machine-Readable Family Catalog

الكتلة أدناه هي الصورة المهيكلة لعوائل سكوب **الأغاني المغاربية (`music.maghreb-music`)**. أعمدتها الأربعة هي لوح عالم الأغاني (§3.1): توقيع العالم «من أول نغمة» (`first-note`، يدوي — المحرك ما يولّده) مع النواة المشتركة — اقرأ خصمك ومين أقرب والقنبلة. القنبلة صورة حقيقية فقط والصوت ممنوع فيها (§25.4)، والسؤال في كل عائلة قنبلة هو `prompt` الـ variant حرفيًا. مقاطع «تقليد الصوت» يجيبها المحرك من معاينة الأغنية الرسمية في iTunes (`audioSource: song-preview`)، وحقوقها استرشادية وليست مُخلاة (D-012).

```akwaan-families
{
  "version": 1,
  "scope": "music.maghreb-music",
  "audioSource": "song-preview",
  "families": [
    {
      "familyKey": "artist-nickname",
      "name": "لقب الفنان",
      "description": "لقب مشهور لـفنان مغاربي (مغربي، جزائري، تونسي) من السكوب، واللاعب يختار صاحبه من 4 فنانين («ملك الراي» → الشاب خالد، «أمير الطرب العربي» → صابر الرباعي، «المعلم» → سعد لمجرد، «ملك الراي العاطفي» → الشاب حسني). اللقب لازم يكون لفنان واحد بس؛ لقب يتشاركه أكثر من فنان ما ينسأل إلا إذا الخيارات فيها واحد بس من أصحابه. بس الألقاب اللي تخلي الواحد يفكر شوي. ممنوع اللقب اللي يعرفه كل الناس مثل «كوكب الشرق»، وممنوع نسأل نفس اللقب بالعكس.",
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
      "capacity": 20
    },
    {
      "familyKey": "song-artist",
      "name": "صاحب الأغنية",
      "description": "أغنية مشهورة من الأغاني المغاربية، واللاعب يختار مين غنّاها من 4 فنانين (مثل «لمعلم» لسعد لمجرد أو «ديدي» للشاب خالد أو «يا ليلي» لبلطي). الأغنية لازم تكون منسوبة لفنان واحد بلا خلاف؛ الأغاني المعادة أو اللي غنّاها أكثر من فنان ما تنسأل. الفنانون في السكوب: سعد لمجرد، الشاب خالد، الشاب مامي، صابر الرباعي، لطيفة، بلطي، زهير بهاوي، حاتم عمور، أسماء لمنور، منال بنشليخة، سولكينغ، إل غراندي طوطو.",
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
      "capacity": 140,
      "bank": [
        {
          "key": "ma-saad-lm3allem",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «لمعلم»؟",
          "brief": "«لمعلم» أغنية مغربية شهيرة أطلقها سعد لمجرد عام 2015 وحققت رقماً قياسياً عربياً.",
          "subject": [
            "لمعلم",
            "سعد لمجرد"
          ],
          "options": [
            "سعد لمجرد",
            "حاتم عمور",
            "زهير بهاوي",
            "الدوزي"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%84%D9%85%D8%B9%D9%84%D9%85_(%D8%A3%D8%BA%D9%86%D9%8A%D8%A9)",
              "quote": "أغنية «لمعلم» للفنان المغربي سعد لمجرد صدرت عام 2015."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "ma-saad-enty",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «أنتي باغية واحد»؟",
          "brief": "«أنتي باغية واحد» من أشهر أغاني سعد لمجرد التي أطلقت نجوميته عام 2014.",
          "subject": [
            "أنتي باغية واحد",
            "سعد لمجرد"
          ],
          "options": [
            "سعد لمجرد",
            "زهير بهاوي",
            "أمينوكس",
            "حاتم عمور"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B3%D8%B9%D8%AF_%D9%84%D9%85%D8%AC%D8%B1%D8%AF",
              "quote": "طرح سعد لمجرد أغنية «أنتي باغية واحد» عام 2014."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "ma-saad-ghaltana",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «غلطانة»؟",
          "brief": "«غلطانة» من أبرز أغاني سعد لمجرد التي صدرت عام 2016.",
          "subject": [
            "غلطانة",
            "سعد لمجرد"
          ],
          "options": [
            "سعد لمجرد",
            "الدوزي",
            "نعمان بلعياشي",
            "زهير بهاوي"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B3%D8%B9%D8%AF_%D9%84%D9%85%D8%AC%D8%B1%D8%AF",
              "quote": "أغنية «غلطانة» لسعد لمجرد صدرت عام 2016."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "ma-saad-casablanca",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «كازابلانكا»؟",
          "brief": "«كازابلانكا» أغنية مغربية شهيرة غنّاها سعد لمجرد عام 2018.",
          "subject": [
            "كازابلانكا",
            "سعد لمجرد"
          ],
          "options": [
            "سعد لمجرد",
            "ديستينكت",
            "حاتم عمور",
            "أمينوكس"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B3%D8%B9%D8%AF_%D9%84%D9%85%D8%AC%D8%B1%D8%AF",
              "quote": "طرح سعد لمجرد أغنية «كازابلانكا» عام 2018."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "ma-saad-ensay",
          "variant": "duet-partner",
          "prompt": "مع مين غنّى سعد لمجرد دويتو «إنساي»؟",
          "brief": "دويتو «إنساي» جمع سعد لمجرد مع الفنان المصري محمد رمضان عام 2019.",
          "subject": [
            "إنساي",
            "سعد لمجرد",
            "محمد رمضان"
          ],
          "options": [
            "محمد رمضان",
            "حاتم عمور",
            "زهير بهاوي",
            "ديستينكت"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B3%D8%B9%D8%AF_%D9%84%D9%85%D8%AC%D8%B1%D8%AF",
              "quote": "قدّم سعد لمجرد دويتو «إنساي» بمشاركة محمد رمضان عام 2019."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "ma-dystinct-ghazali",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «غزالة» (Ghazali)؟",
          "brief": "«غزالة» أغنية مغربية ترند أطلقها الفنان المغربي البلجيكي ديستينكت (DYSTINCT) عام 2022.",
          "subject": [
            "غزالة",
            "ديستينكت"
          ],
          "options": [
            "ديستينكت",
            "إلغراندي طوطو",
            "سعد لمجرد",
            "زهير بهاوي"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Dystinct",
              "quote": "DYSTINCT released the hit single Ghazali in 2022."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "ma-dystinct-tek-tek",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «تيك تيك» (Tek Tek)؟",
          "brief": "«تيك تيك» أغنية مغربية حديثة لديستينكت (DYSTINCT) حققت انتشاراً واسعاً.",
          "subject": [
            "تيك تيك",
            "ديستينكت"
          ],
          "options": [
            "ديستينكت",
            "أمينوكس",
            "الدوزي",
            "حاتم عمور"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Dystinct",
              "quote": "Tek Tek is one of DYSTINCT's popular tracks."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "ma-zouhair-decapotable",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «ديكابوطابل»؟",
          "brief": "«ديكابوطابل» من أشهر أغاني الفنان المغربي زهير بهاوي التي صدرت عام 2018.",
          "subject": [
            "ديكابوطابل",
            "زهير بهاوي"
          ],
          "options": [
            "زهير بهاوي",
            "سعد لمجرد",
            "حاتم عمور",
            "نعمان بلعياشي"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B2%D9%87%D9%8A%D8%B1_%D8%A8%D9%87%D8%A7%D9%88%D9%8A",
              "quote": "حققت أغنية «ديكابوطابل» لزهير بهاوي انتشاراً واسعاً عام 2018."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "ma-zouhair-hasta-luego",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «هاستا لويغو»؟",
          "brief": "«هاستا لويغو» أغنية مغربية شهيرة غنّاها زهير بهاوي.",
          "subject": [
            "هاستا لويغو",
            "زهير بهاوي"
          ],
          "options": [
            "زهير بهاوي",
            "أمينوكس",
            "سعد لمجرد",
            "الدوزي"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B2%D9%87%D9%8A%D8%B1_%D8%A8%D9%87%D8%A7%D9%88%D9%8A",
              "quote": "«هاستا لويغو» من أشهر أغاني زهير بهاوي."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "ma-hatim-bela-onwan",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «بلا عنوان»؟",
          "brief": "«بلا عنوان» من أشهر أغاني الفنان المغربي حاتم عمور.",
          "subject": [
            "بلا عنوان",
            "حاتم عمور"
          ],
          "options": [
            "حاتم عمور",
            "زهير بهاوي",
            "الدوزي",
            "سعد لمجرد"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%AD%D8%A7%D8%AA%D9%85_%D8%B9%D9%85%D9%88%D8%B1",
              "quote": "«بلا عنوان» ألبوم وأغنية للفنان المغربي حاتم عمور."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "ma-hatim-mchiti-fiha",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «مشيتي فيها»؟",
          "brief": "«مشيتي فيها» أغنية مغربية شهيرة غنّاها حاتم عمور.",
          "subject": [
            "مشيتي فيها",
            "حاتم عمور"
          ],
          "options": [
            "حاتم عمور",
            "سعد لمجرد",
            "أمينوكس",
            "نعمان بلعياشي"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%AD%D8%A7%D8%AA%D9%85_%D8%B9%D9%85%D9%88%D8%B1",
              "quote": "«مشيتي فيها» من أشهر أعمال حاتم عمور."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "ma-douzi-mazal-mazal",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «مازال مازال»؟",
          "brief": "«مازال مازال» من أبرز أغاني الفنان المغربي الدوزي.",
          "subject": [
            "مازال مازال",
            "الدوزي"
          ],
          "options": [
            "الدوزي",
            "حاتم عمور",
            "زهير بهاوي",
            "سعد لمجرد"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A7%D9%84%D8%AF%D9%88%D8%B2%D9%8A",
              "quote": "«مازال مازال» من أشهر أغاني الفنان المغربي عبدالحفيظ الدوزي."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "ma-douzi-el-amar",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «العيون عينيا»؟",
          "brief": "«العيون عينيا» من الأغاني المغربية الشهيرة التي قدّمها الدوزي.",
          "subject": [
            "العيون عينيا",
            "الدوزي"
          ],
          "options": [
            "الدوزي",
            "أمينوكس",
            "سعد لمجرد",
            "نعمان بلعياشي"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A7%D9%84%D8%AF%D9%88%D8%B2%D9%8A",
              "quote": "«العيون عينيا» من أبرز أعمال الدوزي."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "ma-asmaa-ando-elzein",
          "variant": "song-to-artist",
          "prompt": "مين غنّت أغنية «عندو الزين»؟",
          "brief": "«عندو الزين» أغنية مغربية شهيرة غنّتها أسماء لمنور وحققت انتشاراً واسعاً عام 2017.",
          "subject": [
            "عندو الزين",
            "أسماء لمنور"
          ],
          "options": [
            "أسماء لمنور",
            "سميرة سعيد",
            "منال بنشليخة",
            "سلمى رشيد"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A3%D8%B3%D9%85%D8%A7%D8%A1_%D9%84%D9%85%D9%86%D9%88%D8%B1",
              "quote": "أطلقت أسماء لمنور أغنية «عندو الزين» عام 2017."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "ma-asmaa-sayed-elgharam",
          "variant": "song-to-artist",
          "prompt": "مين غنّت دويتو «سيد الغرام» مع أصالة؟",
          "brief": "دويتو «سيد الغرام» جمع الفنانة المغربية أسماء لمنور مع أصالة عام 2022.",
          "subject": [
            "سيد الغرام",
            "أسماء لمنور"
          ],
          "options": [
            "أسماء لمنور",
            "سميرة سعيد",
            "منال بنشليخة",
            "دنيا بطمة"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A3%D8%B3%D9%85%D8%A7%D8%A1_%D9%84%D9%85%D9%86%D9%88%D8%B1",
              "quote": "قدّمت أسماء لمنور دويتو «سيد الغرام» المغربي مع أصالة عام 2022."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "ma-samira-youm-wara-youm",
          "variant": "song-to-artist",
          "prompt": "مين غنّت أغنية «يوم ورا يوم»؟",
          "brief": "«يوم ورا يوم» من أشهر أغاني الفنانة المغربية سميرة سعيد (بمشاركة الشاب مامي عام 2002).",
          "subject": [
            "يوم ورا يوم",
            "سميرة سعيد"
          ],
          "options": [
            "سميرة سعيد",
            "أسماء لمنور",
            "سلمى رشيد",
            "منال بنشليخة"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%8A%D9%88%D9%85_%D9%88%D8%B1%D8%A7_%D9%8A%D9%88%D9%85_(%D8%A3%D9%84%D8%A8%D9%88%D9%85)",
              "quote": "ألبوم وأغنية «يوم ورا يوم» لسميرة سعيد (2002)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "ma-samira-mahasalsh-haga",
          "variant": "song-to-artist",
          "prompt": "مين غنّت أغنية «محصلش حاجة»؟",
          "brief": "«محصلش حاجة» من أبرز أغاني سميرة سعيد الحديثة عام 2015.",
          "subject": [
            "محصلش حاجة",
            "سميرة سعيد"
          ],
          "options": [
            "سميرة سعيد",
            "أسماء لمنور",
            "دنيا بطمة",
            "سلمى رشيد"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B3%D9%85%D9%8A%D8%B1%D8%A9_%D8%B3%D8%B9%D9%8A%D8%AF",
              "quote": "«محصلش حاجة» من ألبوم «عايزة أعيش» لسميرة سعيد (2015)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "ma-manal-taj",
          "variant": "song-to-artist",
          "prompt": "مين غنّت أغنية «تاج» (Taj)؟",
          "brief": "«تاج» أغنية بوب/راب مغربية شهيرة غنّتها منال بنشليخة.",
          "subject": [
            "تاج",
            "منال بنشليخة"
          ],
          "options": [
            "منال بنشليخة",
            "أسماء لمنور",
            "سلمى رشيد",
            "سميرة سعيد"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Manal_(singer)",
              "quote": "Taj is one of Moroccan singer Manal Benchlikha's biggest hits."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "ma-manal-niya",
          "variant": "song-to-artist",
          "prompt": "مين غنّت أغنية «نية» (Niya)؟",
          "brief": "«نية» من أشهر أغاني الفنانة المغربية منال بنشليخة.",
          "subject": [
            "نية",
            "منال بنشليخة"
          ],
          "options": [
            "منال بنشليخة",
            "سميرة سعيد",
            "أسماء لمنور",
            "دنيا بطمة"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Manal_(singer)",
              "quote": "Niya is a hit song by Moroccan singer Manal."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "ma-elgrandetoto-mghayer",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «مغيّر» (Mghayer)؟",
          "brief": "«مغيّر» أغنية راب مغربية شهيرة للفنان إلغراندي طوطو (ElGrandeToto).",
          "subject": [
            "مغيّر",
            "إلغراندي طوطو"
          ],
          "options": [
            "إلغراندي طوطو",
            "ديستينكت",
            "أمينوكس",
            "زهير بهاوي"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/ElGrandeToto",
              "quote": "Mghayer is one of Moroccan rapper ElGrandeToto's most streamed songs."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "ma-aminux-ana-wiyak",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «أنا وياك»؟",
          "brief": "«أنا وياك» من أبرز أغاني الفنان المغربي أمينوكس.",
          "subject": [
            "أنا وياك",
            "أمينوكس"
          ],
          "options": [
            "أمينوكس",
            "حاتم عمور",
            "الدوزي",
            "نعمان بلعياشي"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A3%D9%85%D9%8A%D9%86%D9%88%D9%83%D8%B3",
              "quote": "«أنا وياك» من أشهر أغاني الفنان المغربي أمينوكس."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "ma-nouamane-madamti",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «مدامتي»؟",
          "brief": "«مدامتي» أغنية مغربية شهيرة غنّاها نعمان بلعياشي.",
          "subject": [
            "مدامتي",
            "نعمان بلعياشي"
          ],
          "options": [
            "نعمان بلعياشي",
            "زهير بهاوي",
            "حاتم عمور",
            "الدوزي"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%86%D8%B9%D9%85%D8%A7%D9%86_%D8%A8%D9%84%D8%B9%D9%8A%D8%A7%D8%B4%D9%8A",
              "quote": "«مدامتي» من أبرز أغاني الفنان المغربي نعمان بلعياشي."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "ma-salma-maghribi",
          "variant": "song-to-artist",
          "prompt": "مين غنّت أغنية «همسة حب»؟",
          "brief": "«همسة حب» من أبرز أغاني الفنانة المغربية سلمى رشيد.",
          "subject": [
            "همسة حب",
            "سلمى رشيد"
          ],
          "options": [
            "سلمى رشيد",
            "أسماء لمنور",
            "منال بنشليخة",
            "سميرة سعيد"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B3%D9%84%D9%85%D9%89_%D8%B1%D8%B4%D9%8A%D8%AF",
              "quote": "«همسة حب» من أشهر أغاني المغربية سلمى رشيد."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "ma-artist-to-song-saad",
          "variant": "artist-to-song",
          "prompt": "أي وحدة من هالأغاني غنّاها سعد لمجرد؟",
          "brief": "«عدى الكلام» أغنية لسعد لمجرد (2020)، بينما «ديكابوطابل» لزهير بهاوي و«عندو الزين» لأسماء لمنور و«غزالة» لديستينكت.",
          "subject": [
            "عدى الكلام",
            "سعد لمجرد"
          ],
          "options": [
            "عدى الكلام",
            "ديكابوطابل",
            "عندو الزين",
            "غزالة"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B3%D8%B9%D8%AF_%D9%84%D9%85%D8%AC%D8%B1%D8%AF",
              "quote": "طرح سعد لمجرد أغنية «عدى الكلام» عام 2020."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "ma-abdelhadi-ya-bent-elnas",
          "variant": "song-to-artist",
          "prompt": "مين غنّى الأغنية المغربية الكلاسيكية «يا بنت الناس»؟",
          "brief": "«يا بنت الناس» من أشهر كلاسيكيات الفنان المغربي الكبير عبدالهادي بلخياط.",
          "subject": [
            "يا بنت الناس",
            "عبدالهادي بلخياط"
          ],
          "options": [
            "عبدالهادي بلخياط",
            "سعد لمجرد",
            "حاتم عمور",
            "الدوزي"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B9%D8%A8%D8%AF_%D8%A7%D9%84%D9%87%D8%A7%D8%AF%D9%8A_%D8%A8%D9%84%D8%AE%D9%8A%D8%A7%D8%B7",
              "quote": "«يا بنت الناس» من أشهر أغاني عبدالهادي بلخياط."
            }
          ],
          "difficulty": "hard"
        }
      ]
    },
    {
      "familyKey": "title-completion",
      "name": "كمّل اسم الأغنية",
      "description": "بداية عنوان أغنية مغاربية مشهورة، واللاعب يختار الكلمة أو الكلمتين اللي تكمّله من 4 خيارات. عنوان الأغنية فقط وليس كلماتها، والجزء الظاهر أقصاه 4 كلمات (لا مقاطع من كلمات الأغاني). الخيارات الغلط كلمات معقولة تنفع لعنوان أغنية. الكلمة الناقصة لازم تلخبط: فيه كلمتين على الأقل تركب في العنوان. ممنوع عنوان يعرفه الكل من أول كلمة.",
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
      "capacity": 100,
      "bank": [
        {
          "key": "tc-ma-saad-enty-baghya",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية سعد لمجرد: «أنتي باغية ...»",
          "brief": "«أنتي باغية واحد» من أشهر أغاني سعد لمجرد (2014).",
          "subject": [
            "أنتي باغية واحد",
            "سعد لمجرد"
          ],
          "options": [
            "واحد",
            "زوين",
            "قلبي",
            "تاني"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B3%D8%B9%D8%AF_%D9%84%D9%85%D8%AC%D8%B1%D8%AF",
              "quote": "«أنتي باغية واحد» لسعد لمجرد (2014)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-ma-saad-adda-elkalam",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية سعد لمجرد: «عدى ...»",
          "brief": "«عدى الكلام» أغنية سعد لمجرد الشهيرة عام 2020.",
          "subject": [
            "عدى الكلام",
            "سعد لمجرد"
          ],
          "options": [
            "الكلام",
            "الزمان",
            "النهار",
            "الهوى"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B3%D8%B9%D8%AF_%D9%84%D9%85%D8%AC%D8%B1%D8%AF",
              "quote": "«عدى الكلام» لسعد لمجرد (2020)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-ma-asmaa-ando-elzein",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية أسماء لمنور: «عندو ...»",
          "brief": "«عندو الزين» من أشهر أغاني أسماء لمنور (2017).",
          "subject": [
            "عندو الزين",
            "أسماء لمنور"
          ],
          "options": [
            "الزين",
            "الخير",
            "القلب",
            "الحق"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A3%D8%B3%D9%85%D8%A7%D8%A1_%D9%84%D9%85%D9%86%D9%88%D8%B1",
              "quote": "«عندو الزين» لأسماء لمنور (2017)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-ma-asmaa-sayed-elgharam",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية أسماء لمنور وأصالة: «سيد ...»",
          "brief": "«سيد الغرام» دويتو مغربي لأسماء لمنور وأصالة (2022).",
          "subject": [
            "سيد الغرام",
            "أسماء لمنور"
          ],
          "options": [
            "الغرام",
            "الكلام",
            "القلوب",
            "الهوى"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A3%D8%B3%D9%85%D8%A7%D8%A1_%D9%84%D9%85%D9%86%D9%88%D8%B1",
              "quote": "«سيد الغرام» لأسماء لمنور وأصالة (2022)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-ma-hatim-bela-onwan",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية حاتم عمور: «بلا ...»",
          "brief": "«بلا عنوان» من أبرز أغاني حاتم عمور.",
          "subject": [
            "بلا عنوان",
            "حاتم عمور"
          ],
          "options": [
            "عنوان",
            "كلام",
            "وداع",
            "رجوع"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%AD%D8%A7%D8%AA%D9%85_%D8%B9%D9%85%D9%88%D8%B1",
              "quote": "«بلا عنوان» لحاتم عمور."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-ma-hatim-mchiti-fiha",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية حاتم عمور: «مشيتي ...»",
          "brief": "«مشيتي فيها» من أشهر أغاني حاتم عمور.",
          "subject": [
            "مشيتي فيها",
            "حاتم عمور"
          ],
          "options": [
            "فيها",
            "عني",
            "بعيد",
            "وحدك"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%AD%D8%A7%D8%AA%D9%85_%D8%B9%D9%85%D9%88%D8%B1",
              "quote": "«مشيتي فيها» لحاتم عمور."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-ma-samira-mahasalsh",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية سميرة سعيد: «محصلش ...»",
          "brief": "«محصلش حاجة» أغنية سميرة سعيد (2015).",
          "subject": [
            "محصلش حاجة",
            "سميرة سعيد"
          ],
          "options": [
            "حاجة",
            "شي",
            "فراق",
            "كلام"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B3%D9%85%D9%8A%D8%B1%D8%A9_%D8%B3%D8%B9%D9%8A%D8%AF",
              "quote": "«محصلش حاجة» لسميرة سعيد (2015)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-ma-zouhair-hasta",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية زهير بهاوي: «هاستا ...»",
          "brief": "«هاستا لويغو» من أشهر أغاني زهير بهاوي.",
          "subject": [
            "هاستا لويغو",
            "زهير بهاوي"
          ],
          "options": [
            "لويغو",
            "فيستا",
            "سييمبري",
            "بونيتا"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B2%D9%87%D9%8A%D8%B1_%D8%A8%D9%87%D8%A7%D9%88%D9%8A",
              "quote": "«هاستا لويغو» لزهير بهاوي."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-ma-aminux-ana-wiyak",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية أمينوكس: «أنا ...»",
          "brief": "«أنا وياك» من أبرز أغاني أمينوكس.",
          "subject": [
            "أنا وياك",
            "أمينوكس"
          ],
          "options": [
            "وياك",
            "بلاك",
            "معاك",
            "حداك"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A3%D9%85%D9%8A%D9%86%D9%88%D9%83%D8%B3",
              "quote": "«أنا وياك» لأمينوكس."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "tc-ma-abdelhadi-ya-bent",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية عبدالهادي بلخياط: «يا بنت ...»",
          "brief": "«يا بنت الناس» من كلاسيكيات عبدالهادي بلخياط.",
          "subject": [
            "يا بنت الناس",
            "عبدالهادي بلخياط"
          ],
          "options": [
            "الناس",
            "الدار",
            "بلادي",
            "الخير"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B9%D8%A8%D8%AF_%D8%A7%D9%84%D9%87%D8%A7%D8%AF%D9%8A_%D8%A8%D9%84%D8%AE%D9%8A%D8%A7%D8%B7",
              "quote": "«يا بنت الناس» لعبدالهادي بلخياط."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "tc-ma-saad-mal-hbibi",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية سعد لمجرد: «مال حبيبي ...»",
          "brief": "«مال حبيبي مالو» من أشهر أغاني سعد لمجرد.",
          "subject": [
            "مال حبيبي مالو",
            "سعد لمجرد"
          ],
          "options": [
            "مالو",
            "غاب",
            "زعلان",
            "تغير"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B3%D8%B9%D8%AF_%D9%84%D9%85%D8%AC%D8%B1%D8%AF",
              "quote": "«مال حبيبي مالو» لسعد لمجرد."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "tc-ma-salma-hamsat-hob",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية سلمى رشيد: «همسة ...»",
          "brief": "«همسة حب» من أشهر أغاني سلمى رشيد.",
          "subject": [
            "همسة حب",
            "سلمى رشيد"
          ],
          "options": [
            "حب",
            "شوق",
            "قلب",
            "ليل"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%B3%D9%84%D9%85%D9%89_%D8%B1%D8%B4%D9%8A%D8%AF",
              "quote": "«همسة حب» لسلمى رشيد."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "tc-ma-douzi-aloyoun",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية الدوزي: «العيون ...»",
          "brief": "«العيون عينيا» من الأغاني المغربية الشهيرة للدوزي.",
          "subject": [
            "العيون عينيا",
            "الدوزي"
          ],
          "options": [
            "عينيا",
            "السود",
            "الكبار",
            "الغالية"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A7%D9%84%D8%AF%D9%88%D8%B2%D9%8A",
              "quote": "«العيون عينيا» للدوزي."
            }
          ],
          "difficulty": "medium"
        }
      ]
    },
    {
      "familyKey": "artist-origin",
      "name": "جنسية الفنان",
      "description": "فنان مغاربي مشهور واللاعب يختار دولته (المغرب، الجزائر، تونس، مع خيار رابع من المغرب العربي مثل ليبيا). يُسأل فقط عن فنانين جنسيتهم الأصلية واضحة ومعروفة بلا لبس.",
      "playerSolve": "تذكّر لهجة الفنان أو أسلوبه (راي جزائري، بوب مغربي، تونسي).",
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
          "brief": "اسم الفنان في السؤال والخيارات أربع دول مغاربية"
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
      "description": "أربع أغاني أو ألبومات مغاربية مشهورة من حقب مختلفة، واللاعب يختار الأقدم (أو الأحدث) إصداراً. لازم يكون فيه فارق زمني واضح وموثّق بين الخيارات بدون تعادل في نفس السنة.",
      "playerSolve": "رتّب الأغاني في راسك حسب حقبتها وجيلها.",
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
          "name": "أقدم أغنية",
          "brief": "أربع أغاني مغاربية مشهورة، والمطلوب الأقدم نزولاً"
        },
        {
          "key": "newest-song",
          "name": "أحدث أغنية",
          "brief": "أربع أغاني مغاربية مشهورة، والمطلوب الأحدث نزولاً"
        }
      ],
      "capacity": 80
    },
    {
      "familyKey": "release-year",
      "name": "سنة نزول الأغنية",
      "description": "سنة نزول أغنية أو ألبوم مشهور من الأغاني المغاربية، على مسطرة سنوات. السنة لازم تكون ثابتة ومتفق عليها (أول إصدار، مو إعادة توزيع). بس الأغاني اللي لها ذكرى عند الناس: ضربة موسم أو أغنية مناسبة أو أغنية مسلسل.",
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
      "capacity": 130,
      "closestSliderMode": "numeric-references"
    },
    {
      "familyKey": "era-timeline",
      "name": "وين تقع على الخط؟",
      "description": "موضع أغنية مشهورة من الأغاني المغاربية على خط زمني بين أغنيتين أيقونيتين من نفس السكوب، بدون أي أرقام أو سنوات في السؤال: «وين تقع أغنية [X] بين [أغنية قديمة أيقونية] و[أغنية حديثة أيقونية]؟». المرساتان يعرفهما الكل ومتباعدتان بسنين كثيرة، وأغنية المطلوبة سنة نزولها ثابتة ومتفق عليها (أول إصدار، مو إعادة توزيع) وتقع بينهما بوضوح وبعيد عن منتصف الخط. ممنوع ذكر أي سنة أو رقم، وممنوع صياغة «قبل/بعد مباشرة»، وممنوع مرساتين بينهما أقل من 8 أغاني معروفة (D-134). السؤال: «وين تقع «X» بين «A» و«B»؟». بس الأغاني اللي لها ذكرى عند الناس.",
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
          "key": "et-ma-aicha-1996",
          "prompt": "وين تقع «عائشة» بين «ديدي» و«غزالة»؟",
          "brief": "صدرت أغنية «عائشة» للشاب خالد عام 1996 بين «ديدي» (1992) و«غزالة» (2022).",
          "subject": [
            "عائشة",
            "الشاب خالد"
          ],
          "correctValue": 1996,
          "slider": {
            "mode": "between-anchors",
            "min": 1992,
            "max": 2022,
            "step": 1,
            "leftAnchor": "ديدي — الشاب خالد",
            "rightAnchor": "غزالة — ديستينكت"
          },
          "readings": [
            {
              "source": "youtube.com",
              "quote": "صدرت أغنية «ديدي» للشاب خالد عام 1992."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "صدرت أغنية «غزالة» لديستينكت عام 2022."
            },
            {
              "source": "ar.wikipedia.org",
              "quote": "صدرت أغنية «عائشة» للشاب خالد عام 1996."
            }
          ],
          "difficulty": "medium",
          "variant": "between-songs"
        },
        {
          "key": "et-ma-desert-rose-1999",
          "prompt": "وين تقع «Desert Rose» بين «ديدي» و«غزالة»؟",
          "brief": "صدرت أغنية «Desert Rose» عام 1999 بين «ديدي» (1992) و«غزالة» (2022).",
          "subject": [
            "Desert Rose",
            "الشاب مامي"
          ],
          "correctValue": 1999,
          "slider": {
            "mode": "between-anchors",
            "min": 1992,
            "max": 2022,
            "step": 1,
            "leftAnchor": "ديدي — الشاب خالد",
            "rightAnchor": "غزالة — ديستينكت"
          },
          "readings": [
            {
              "source": "youtube.com",
              "quote": "صدرت أغنية «ديدي» للشاب خالد عام 1992."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "صدرت أغنية «غزالة» لديستينكت عام 2022."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "صدرت أغنية «Desert Rose» لستينغ والشاب مامي عام 1999."
            }
          ],
          "difficulty": "easy",
          "variant": "between-songs"
        },
        {
          "key": "et-ma-lm3allem-2015",
          "prompt": "وين تقع «لمعلم» بين «ديدي» و«غزالة»؟",
          "brief": "صدرت أغنية «لمعلم» لسعد لمجرد عام 2015 بين «ديدي» (1992) و«غزالة» (2022).",
          "subject": [
            "لمعلم",
            "سعد لمجرد"
          ],
          "correctValue": 2015,
          "slider": {
            "mode": "between-anchors",
            "min": 1992,
            "max": 2022,
            "step": 1,
            "leftAnchor": "ديدي — الشاب خالد",
            "rightAnchor": "غزالة — ديستينكت"
          },
          "readings": [
            {
              "source": "youtube.com",
              "quote": "صدرت أغنية «ديدي» للشاب خالد عام 1992."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "صدرت أغنية «غزالة» لديستينكت عام 2022."
            },
            {
              "source": "ar.wikipedia.org",
              "quote": "صدرت أغنية «لمعلم» لسعد لمجرد عام 2015."
            }
          ],
          "difficulty": "easy",
          "variant": "between-songs"
        },
        {
          "key": "et-ma-ya-lili-2017",
          "prompt": "وين تقع «يا ليلي» بين «ديدي» و«غزالة»؟",
          "brief": "صدرت أغنية «يا ليلي» لبلطي وحمودة عام 2017 بين «ديدي» (1992) و«غزالة» (2022).",
          "subject": [
            "يا ليلي",
            "بلطي"
          ],
          "correctValue": 2017,
          "slider": {
            "mode": "between-anchors",
            "min": 1992,
            "max": 2022,
            "step": 1,
            "leftAnchor": "ديدي — الشاب خالد",
            "rightAnchor": "غزالة — ديستينكت"
          },
          "readings": [
            {
              "source": "youtube.com",
              "quote": "صدرت أغنية «ديدي» للشاب خالد عام 1992."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "صدرت أغنية «غزالة» لديستينكت عام 2022."
            },
            {
              "source": "ar.wikipedia.org",
              "quote": "صدرت أغنية «يا ليلي» لبلطي عام 2017."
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
      "description": "رقم من حياة فنان مغاربي مشهور يتخمّن على المسطرة (عمر الشاب خالد لما نزل «ديدي»، أو عمر الشاب حسني لما توفى، أو طول مسيرة فنان بالسنين). الرقم ثابت وموثّق، ومو عدد مشاهدات أو مبيعات أو متابعين.",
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
      "description": "الفرق بالسنين بين نزول أغنيتين أو ألبومين مغاربيين مشهورين، على المسطرة. الرقم ثابت للأبد ولا يتغير مع الوقت.",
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
          "brief": "كم سنة بين نزول أغنيتين مغاربيتين مشهورتين"
        }
      ],
      "capacity": 50
    },
    {
      "familyKey": "voice-mimic",
      "name": "تقليد الصوت",
      "description": "مقطع شهير من أغنية مغاربية معروفة (مطلع «لمعلم» أو «ديدي» أو «C'est la vie» أو «يا ليلي»)، مدته 3–8 ثوانٍ، ويقلّد اللاعبون نفس البارت بالتسجيل ويحكم الذكاء الاصطناعي الأقرب للحن والنبرة والكلمات (0–100%). البارت لازم يكون أيقوني ومعروف عند الكل (غالبًا الكورس، لأن معاينة الأغنية 30 ثانية من وسطها)، ومو مقطع طويل من الكلمات. المحرك يجيب المقطع بنفسه: يدوّر الأغنية في iTunes، ويسمع المعاينة ويحدد مكان البارت، ويقصّه. بس المقاطع اللي يعرفها الكل، وصوت المغني لحاله وواضح.",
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
          "name": "آهة أو لازمة راي مميزة",
          "brief": "آهة أو لازمة راي قصيرة تميّز الفنان، بنوع sound-effect ومدة 3–7 ثوانٍ",
          "closestSliderMode": "voice-mimic"
        }
      ],
      "capacity": 60
    },
    {
      "familyKey": "artist-photo",
      "name": "مين هذا الفنان؟",
      "description": "صورة حقيقية لـفنان مغاربي مشهور، واللاعب يقول اسمه. الصورة بدون أي كتابة تذكر اسمه (لا غلاف ألبوم ولا لافتة حفلة فيها الاسم). الفنانون في السكوب: سعد لمجرد، الشاب خالد، الشاب مامي، صابر الرباعي، لطيفة، بلطي، زهير بهاوي، حاتم عمور، أسماء لمنور، منال بنشليخة، سولكينغ، إل غراندي طوطو. بس الفنانين اللي وجههم معروف لأي سعودي، وصورة قريبة وواضحة للوجه.",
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
          "brief": "صورة فنان مغاربي من السكوب",
          "prompt": "مين هذا الفنان؟"
        },
        {
          "key": "female-artist",
          "name": "فنانة",
          "brief": "صورة فنانة مغاربية من السكوب",
          "prompt": "مين هذي الفنانة؟"
        },
        {
          "key": "young-artist",
          "name": "الفنان في بدايته",
          "brief": "صورة قديمة لفنان مغاربي مشهور في أول مسيرته",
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
      "familyKey": "artist-country-photo",
      "name": "من أي دولة هذا الفنان؟",
      "description": "صورة حقيقية لـفنان مغاربي مشهور بدون أي نص، واللاعب يقول دولته الأصلية (المغرب، الجزائر، تونس). يُستخدم فقط لفنانين معروفة جنسيتهم بلا خلاف.",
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
          "brief": "صورة فنان مغاربي مشهور بدون نص، والمطلوب دولته",
          "prompt": "من أي دولة هذا الفنان؟"
        },
        {
          "key": "female-artist-country",
          "name": "دولة الفنانة",
          "brief": "صورة فنانة مغاربية مشهورة بدون نص، والمطلوب دولتها",
          "prompt": "من أي دولة هذي الفنانة؟"
        }
      ],
      "capacity": 60
    },
    {
      "familyKey": "song-opening",
      "name": "من أول نغمة",
      "description": "بوب مغربي حديث يرقّص، بجو «هواسي» وسعد لمجرد، معروف في السعودية واسمه ينقال وينكتب (أمثلة: سعد لمجرد، لبنج، ديستينكت، زهير بهاوي، منال، بلطي). الاسم المغربي أو الفرنسي مقبول بس إذا الأغنية نفسها ضاربة في السعودية، وتنقبل كتاباته بالعربي واللاتيني. لا كلاسيكيات قديمة (قرار المالك 2026-12-25). الأغاني المثبتة أول، وإذا خلصت يختار النموذج بنفس الشرط. المقطع أقصاه 15 ثانية، والمزاد يحدد كم ثانية تنسمع. قبل المزاد يظهر تلميح واحد بس (الفنان أو سنة الإصدار أو الألبوم أو الحقبة) وما يكشف اسم الأغنية. الأغاني ثلاث شرائح: ترند (من 2024)، ضربات مشهورة، وأغاني شهرتها أقل شوي. التسجيل الأصلي فقط؛ لا ريمكس ولا كوفر ولا لايف. بس الأغاني المشهورة اللي مقدمتها واضحة ومختلفة من أول ثانيتين. ممنوع مقدمة هادية أو كلام أو صوت جمهور.",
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
          "brief": "TREND: أغنية من 2024 وطالع منتشرة الحين في السعودية (تيك توك، الإذاعة، الأعراس هالموسم)، بنفس الجو، واسمها ينقال"
        },
        {
          "key": "big-hit",
          "name": "ضربة مشهورة",
          "brief": "BIG HIT: أغنية يعرفها تقريبًا كل السعوديين، بنفس الجو، واسمها ينقال"
        },
        {
          "key": "mid-fame",
          "name": "شهرة متوسطة",
          "brief": "MID FAME: أغنية معروفة في السعودية لكنها مو أشهر أغاني صاحبها، بنفس الجو، واسمها ينقال"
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
      "description": "بطاقة نصية يرسمها المحرك (D-140): سطر مشهور من أغنية مغاربية وكلمة وحدة منه مخفية، واللاعب يكتبها. السؤال `prompt` هو «وش الكلمة الناقصة؟» ويطلع عنوان مثل كل أسئلة القنبلة، والسطر في `cardText` والكلمة المخفية مكتوبة ____ مرة وحدة، والبطاقة ما فيها غير السطر. الحد (D-141): سطر واحد من الأغنية حتى 6 كلمات مع الفراغ، ما يدخل في السطر اللي بعده. الكلمة المخفية كلمة وحدة ما لها بديل يركب على المعنى والقافية والوزن، وما تكون أبدًا من اسم الأغنية. النص من البنك بس، حرفيًا: ممنوع سطر من الذاكرة. والإجابات المقبولة الكلمة كما تنغنّى وكتاباتها (ة/ه، ى/ي، الهمزات)، بلا مرادفات.",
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
          "key": "cest-la-vie-danser",
          "variant": "missing-word",
          "brief": "«C'est la vie» (الشاب خالد). نص البطاقة (cardText) حرفيًا: «On va s'aimer, on va ____». والجواب «danser». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "C'est la vie",
            "سي لا في",
            "الشاب خالد",
            "Khaled"
          ],
          "readings": [
            {
              "source": "paroles.net",
              "url": "https://www.paroles.net/khaled/paroles-c-est-la-vie",
              "quote": "On va s'aimer on va danser"
            },
            {
              "source": "scribd.com",
              "url": "https://fr.scribd.com/document/860405614/C-est-la-vie-by-KHALED-lyrics",
              "quote": "On va s'aimer on va danser"
            }
          ],
          "accepted": [
            "danser",
            "دانسي"
          ],
          "difficulty": "easy"
        },
        {
          "key": "ya-lili-yemma",
          "variant": "missing-word",
          "brief": "«يا ليلي» (بلطي وحمودة). نص البطاقة (cardText) حرفيًا: «واش باش نشكيلك ____». والجواب «يما». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "يا ليلي",
            "يا ليلي ويا ليلة",
            "بلطي",
            "Balti"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D9%8A%D8%A7_%D9%84%D9%8A%D9%84%D9%8A_%D9%88%D9%8A%D8%A7_%D9%84%D9%8A%D9%84%D8%A9_(%D8%A3%D8%BA%D9%86%D9%8A%D8%A9)",
              "quote": "واش باش نشكيلك يمّا"
            },
            {
              "source": "smule.com",
              "url": "https://www.smule.com/song/%D8%A8%D9%84%D8%B7%D9%8A-%D8%AD%D9%85%D9%88%D8%AF%D8%A9-balti-hamouda-%D9%8A%D8%A7-%D9%84%D9%8A%D9%84%D9%8A-%D9%8A%D8%A7-%D9%84%D9%8A%D9%84%D8%A7-ya-lili-ya-lila-karaoke-lyrics/6935643_6935643/arrangement",
              "quote": "واش باش نشكيلك يمّا"
            }
          ],
          "accepted": [
            "يما",
            "ياما"
          ],
          "difficulty": "easy"
        },
        {
          "key": "enty-bared",
          "variant": "missing-word",
          "brief": "«إنتي» (سعد لمجرد). نص البطاقة (cardText) حرفيًا: «إنتي باغية واحد يكون دمه ____». والجواب «بارد». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "إنتي",
            "إنتي باغية واحد",
            "سعد لمجرد",
            "Saad Lamjarred"
          ],
          "readings": [
            {
              "source": "ar.wikipedia.org",
              "url": "https://ar.wikipedia.org/wiki/%D8%A5%D9%86%D8%AA%D9%8A_(%D8%A3%D8%BA%D9%86%D9%8A%D8%A9)",
              "quote": "إنتي باغية واحد.. يكون دمُه بارد"
            },
            {
              "source": "kalimat.anghami.com",
              "url": "https://kalimat.anghami.com/lyrics/88645166",
              "quote": "إنتي باغية واحد يكون دمه بارد"
            }
          ],
          "accepted": [
            "بارد"
          ],
          "difficulty": "easy"
        },
        {
          "key": "ya-rayah-musafer",
          "variant": "missing-word",
          "brief": "«يا رايح» (رشيد طه). نص البطاقة (cardText) حرفيًا: «يا رايح وين ____». والجواب «مسافر». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "يا رايح",
            "رشيد طه",
            "دحمان الحراشي",
            "Rachid Taha"
          ],
          "readings": [
            {
              "source": "arz.wikipedia.org",
              "url": "https://arz.wikipedia.org/wiki/%D9%8A%D8%A7%D8%B1%D8%A7%D9%8A%D8%AD_(%D8%A7%D8%BA%D9%86%D9%8A%D9%87)",
              "quote": "يا رايح وين مسافر تروح تعيا وتولي"
            },
            {
              "source": "lyricmusicarabic.blogspot.com",
              "url": "https://lyricmusicarabic.blogspot.com/2010/07/lyric-ya-rayah-rachid-taha.html",
              "quote": "يا رايح وين مسافر تروح تعيا وتولي"
            }
          ],
          "accepted": [
            "مسافر"
          ],
          "difficulty": "easy"
        },
        {
          "key": "andou-ezine-hamam",
          "variant": "missing-word",
          "brief": "«عندو الزين» (أسماء لمنور). نص البطاقة (cardText) حرفيًا: «عندو ____ دايرو في دارو». والجواب «لحمام». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "عندو الزين",
            "أسماء لمنور",
            "Asma Lmnawar"
          ],
          "readings": [
            {
              "source": "kalimataghani.com",
              "url": "https://www.kalimataghani.com/%D8%A7%D9%84%D9%85%D8%B7%D8%B1%D8%A8%D9%8A%D9%86/%D8%A3/%D8%A3%D8%B3%D9%85%D8%A7-%D9%84%D9%85%D9%86%D9%88%D8%B1/%D8%B9%D9%86%D8%AF%D9%88-%D8%A7%D9%84%D8%B2%D9%8A%D9%86",
              "quote": "عندو الزين، عندو لحمام دايرو في دارو"
            },
            {
              "source": "kalimat.anghami.com",
              "url": "https://kalimat.anghami.com/lyrics/22540259",
              "quote": "عندو الزين عندو لحمام دايرو في دارو"
            }
          ],
          "accepted": [
            "لحمام",
            "الحمام"
          ],
          "difficulty": "medium"
        },
        {
          "key": "ma-saad-ghaltana-nadmana",
          "variant": "missing-word",
          "cardText": "غلطانة جيتني ____",
          "brief": "«غلطانة» (سعد لمجرد). نص البطاقة (cardText) حرفيًا: «غلطانة جيتني ____». والجواب «ندمانة». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "غلطانة",
            "سعد لمجرد"
          ],
          "readings": [
            {
              "source": "azlyrics.com",
              "quote": "غلطانة.. جيتني ندمانة.. قلتلي ريحني هالمرة سامحني"
            },
            {
              "source": "youtube.com",
              "quote": "غلطانة جيتني ندمانة — سعد لمجرد"
            }
          ],
          "accepted": [
            "ندمانة"
          ],
          "difficulty": "easy"
        },
        {
          "key": "ma-saad-adda-salam",
          "variant": "missing-word",
          "cardText": "ادفع العمر الجاي بس وتردي ____",
          "brief": "«عدى الكلام» (سعد لمجرد). نص البطاقة (cardText) حرفيًا: «ادفع العمر الجاي بس وتردي ____». والجواب «السلام». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "عدى الكلام",
            "سعد لمجرد"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "ادفع العمر اللي جاي بس وتردي السلام"
            },
            {
              "source": "anghami.com",
              "quote": "ادفع العمر اللي جاي بس وتردي السلام — سعد لمجرد"
            }
          ],
          "accepted": [
            "السلام"
          ],
          "difficulty": "easy"
        },
        {
          "key": "ma-saad-ensay-moallem",
          "variant": "missing-word",
          "cardText": "بتلعبي على مين الأسطورة و____",
          "brief": "«إنساي» (سعد لمجرد ومحمد رمضان). نص البطاقة (cardText) حرفيًا: «بتلعبي على مين الأسطورة و____». والجواب «المعلم». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "إنساي",
            "سعد لمجرد"
          ],
          "readings": [
            {
              "source": "anghami.com",
              "quote": "بتلعبي على مين؟ الأسطورة والمعلم"
            },
            {
              "source": "youtube.com",
              "quote": "بتلعبي على مين الأسطورة والمعلم — سعد لمجرد ومحمد رمضان"
            }
          ],
          "accepted": [
            "المعلم"
          ],
          "difficulty": "easy"
        },
        {
          "key": "ma-zouhair-decapotable-portable",
          "variant": "missing-word",
          "cardText": "ف حديدة Décapotable شفتك هازة ____",
          "brief": "«ديكابوطابل» (زهير بهاوي). نص البطاقة (cardText) حرفيًا: «ف حديدة Décapotable شفتك هازة ____». والجواب «Portable». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "ديكابوطابل",
            "زهير بهاوي"
          ],
          "readings": [
            {
              "source": "elteeta.com",
              "quote": "فـ حديدة Décapotable.. شفتك هازة Portable"
            },
            {
              "source": "youtube.com",
              "quote": "شفتك هازة Portable — زهير بهاوي"
            }
          ],
          "accepted": [
            "Portable",
            "بورطابل",
            "بورتابل"
          ],
          "difficulty": "medium"
        },
        {
          "key": "ma-douzi-mazal-mouhal",
          "variant": "missing-word",
          "cardText": "عشقك في البال ننساك ____",
          "brief": "«مازال مازال» (الدوزي). نص البطاقة (cardText) حرفيًا: «عشقك في البال ننساك ____». والجواب «موحال». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "مازال مازال",
            "الدوزي"
          ],
          "readings": [
            {
              "source": "sandid.info",
              "quote": "مازال مازال.. عشقك في البال، ننساك موحال"
            },
            {
              "source": "youtube.com",
              "quote": "عشقك في البال ننساك موحال — الدوزي"
            }
          ],
          "accepted": [
            "موحال",
            "محال"
          ],
          "difficulty": "easy"
        }
      ],
      "capacity": 5
    },
    {
      "familyKey": "lyric-to-song",
      "name": "اسم الأغنية أو الفنان",
      "description": "بطاقة نصية يرسمها المحرك (D-140): 4 كلمات أو أقل مشهورة من أغنية مغاربية، واللاعب يكتب الاسم. السؤال `prompt` هو «وش اسم الأغنية؟» ويطلع عنوان، والكلمات في `cardText` بلا علامات تنصيص ولا سؤال، والبطاقة ما فيها غيرها. الحد (D-141): 4 كلمات معروضة، وما فيها الاسم ولا أي إجابة مقبولة. النص من البنك بس، حرفيًا: ممنوع كلمات من الذاكرة. والإجابات المقبولة الاسم كما يكتبه الجمهور وكتاباته المنتشرة والاسم اللاتيني لو معروف (D-102، D-124).",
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
          "key": "lm3allem-naskut",
          "variant": "name-the-song",
          "brief": "«لمعلم» (سعد لمجرد). نص البطاقة (cardText) حرفيًا: «نسكت وإنت موجود». والجواب «لمعلم». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "لمعلم",
            "سعد لمجرد",
            "Saad Lamjarred"
          ],
          "readings": [
            {
              "source": "osa.sa",
              "url": "https://osa.sa/lyrics/%D9%83%D9%84%D9%85%D8%A7%D8%AA-%D9%84%D9%85%D8%B9%D9%84%D9%85-%D8%B3%D8%B9%D8%AF-%D9%84%D9%85%D8%AC%D8%B1%D8%AF/",
              "quote": "نسكت وإنت موجود ما نرضى نتكلم"
            },
            {
              "source": "ghanny.net",
              "url": "https://ghanny.net/ar/karaoke/sing/180/lyric/lmaallem-saad-lamjarred",
              "quote": "نسكت وانت موجود ما نرضى نتكلم"
            }
          ],
          "accepted": [
            "لمعلم",
            "المعلم",
            "Lm3allem",
            "Lmaallem"
          ],
          "difficulty": "easy"
        },
        {
          "key": "sidi-mansour-baba",
          "variant": "name-the-song",
          "brief": "«سيدي منصور» (صابر الرباعي). نص البطاقة (cardText) حرفيًا: «الله الله يا بابا». والجواب «سيدي منصور». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "سيدي منصور",
            "صابر الرباعي",
            "Saber Rebai"
          ],
          "readings": [
            {
              "source": "aghanilyrics.com",
              "url": "https://aghanilyrics.com/songlyrics.php?lyrics=4777&ar=%D9%83%D9%84%D9%85%D8%A7%D8%AA-%D8%A7%D8%BA%D9%86%D9%8A%D8%A9-%D8%B3%D9%8A%D8%AF%D9%8A-%D9%85%D9%86%D8%B5%D9%88%D8%B1-%D8%B5%D8%A7%D8%A8%D8%B1-%D8%A7%D9%84%D8%B1%D8%A8%D8%A7%D8%B9%D9%8A",
              "quote": "الله الله يا بابا و السلام عليك يا بابا"
            },
            {
              "source": "kalimat.anghami.com",
              "url": "https://kalimat.anghami.com/lyrics/1991638",
              "quote": "الله، الله يا بابا والسلام عليك يا بابا"
            }
          ],
          "accepted": [
            "سيدي منصور",
            "Sidi Mansour"
          ],
          "difficulty": "easy"
        },
        {
          "key": "aicha-tresors",
          "variant": "name-the-song",
          "brief": "«Aïcha / عائشة» (الشاب خالد). نص البطاقة (cardText) حرفيًا: «Garde tes trésors». والجواب «عائشة». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "عائشة",
            "Aïcha",
            "الشاب خالد",
            "Khaled"
          ],
          "readings": [
            {
              "source": "paroles.net",
              "url": "https://www.paroles.net/khaled/paroles-aicha",
              "quote": "Elle a dit : 'Garde tes trésors,"
            },
            {
              "source": "arabicmusictranslation.com",
              "url": "https://www.arabicmusictranslation.com/2013/12/cheb-khaled-aisha-aicha.html",
              "quote": "Elle a dit : Garde tes trésors"
            }
          ],
          "accepted": [
            "عائشة",
            "عيشة",
            "Aïcha",
            "Aisha"
          ],
          "difficulty": "medium"
        },
        {
          "key": "baheb-fi-gharamak-ramadi",
          "variant": "name-the-song",
          "brief": "«بحب في غرامك» (لطيفة). نص البطاقة (cardText) حرفيًا: «لكن مش رمادي». والجواب «بحب في غرامك». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "بحب في غرامك",
            "لطيفة",
            "Latifa"
          ],
          "readings": [
            {
              "source": "fnanen.com",
              "url": "https://fnanen.com/klmat/alaghany/l/l6yft/b7b-fy-ghramk.html?arabic=%D8%A8%D8%AD%D8%A8%20%D9%81%D9%8A%20%D8%BA%D8%B1%D8%A7%D9%85%D9%83",
              "quote": "كلام مش بيحود.. يا أبيض يا أسود.. لكن مش رمادي"
            },
            {
              "source": "wneen.com",
              "url": "https://www.wneen.com/lyrics/10032",
              "quote": "يا أبيض يا أسود.. لكن مش رمادي"
            }
          ],
          "accepted": [
            "بحب في غرامك",
            "باحب في غرامك",
            "بحب ف غرامك"
          ],
          "difficulty": "hard"
        },
        {
          "key": "al-awal-ayesh-hayati",
          "variant": "name-the-song",
          "brief": "«الأول» (حاتم عمور). نص البطاقة (cardText) حرفيًا: «عايش حياتي راضي بذاتي». والجواب «الأول». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "الأول",
            "حاتم عمور",
            "Hatim Ammor"
          ],
          "readings": [
            {
              "source": "kalimat.anghami.com",
              "url": "https://kalimat.anghami.com/lyrics/1070209376",
              "quote": "عايش حياتي راضي بذاتي"
            },
            {
              "source": "wneen.com",
              "url": "https://www.wneen.com/lyrics/11775",
              "quote": "عايش حياتي راضي بذاتي"
            }
          ],
          "accepted": [
            "الأول",
            "Al Awal"
          ],
          "difficulty": "medium"
        },
        {
          "key": "ma-dystinct-ghazali-nari",
          "variant": "name-the-song",
          "cardText": "قلبي هزاه الما",
          "brief": "«غزالة» (ديستينكت). نص البطاقة (cardText) حرفيًا: «قلبي هزاه الما». والجواب «غزالة». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "غزالة",
            "ديستينكت"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "ناري ناري وغزالي.. قلبي هزاه الما"
            },
            {
              "source": "anghami.com",
              "quote": "قلبي هزاه الما — ديستينكت (غزالة)"
            }
          ],
          "accepted": [
            "غزالة",
            "غزالي",
            "Ghazali"
          ],
          "difficulty": "easy"
        },
        {
          "key": "ma-asmaa-sayed-shamaa",
          "variant": "name-the-song",
          "cardText": "را الحب دمعة",
          "brief": "«سيد الغرام» (أسماء لمنور وأصالة). نص البطاقة (cardText) حرفيًا: «را الحب دمعة». والجواب «سيد الغرام». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "سيد الغرام",
            "أسماء لمنور"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "عنداك تنساي يا عيوني.. را الحب دمعة"
            },
            {
              "source": "anghami.com",
              "quote": "را الحب دمعة — أسماء لمنور وأصالة (سيد الغرام)"
            }
          ],
          "accepted": [
            "سيد الغرام"
          ],
          "difficulty": "medium"
        },
        {
          "key": "ma-samira-youm-taazib",
          "variant": "name-the-song",
          "cardText": "كفاية في الفراق تعذيب",
          "brief": "«يوم ورا يوم» (سميرة سعيد). نص البطاقة (cardText) حرفيًا: «كفاية في الفراق تعذيب». والجواب «يوم ورا يوم». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "يوم ورا يوم",
            "سميرة سعيد"
          ],
          "readings": [
            {
              "source": "lyricsongation.com",
              "quote": "كفاية في الفراق تعذيب لقينا الحب من جديد"
            },
            {
              "source": "youtube.com",
              "quote": "كفاية في الفراق تعذيب — سميرة سعيد (يوم ورا يوم)"
            }
          ],
          "accepted": [
            "يوم ورا يوم"
          ],
          "difficulty": "easy"
        },
        {
          "key": "ma-hatim-bela-onwan-habali",
          "variant": "name-the-song",
          "cardText": "يا ميمتي زاد هبالي",
          "brief": "«بلا عنوان» (حاتم عمور). نص البطاقة (cardText) حرفيًا: «يا ميمتي زاد هبالي». والجواب «بلا عنوان». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "بلا عنوان",
            "حاتم عمور"
          ],
          "readings": [
            {
              "source": "lyricsongation.com",
              "quote": "جيت نحيدو من بالي.. يا ميمتي زاد هبالي"
            },
            {
              "source": "youtube.com",
              "quote": "يا ميمتي زاد هبالي — حاتم عمور (بلا عنوان)"
            }
          ],
          "accepted": [
            "بلا عنوان"
          ],
          "difficulty": "medium"
        },
        {
          "key": "ma-saad-ensay-bye",
          "variant": "name-the-song",
          "cardText": "سلام مش هسلم",
          "brief": "«إنساي» (سعد لمجرد ومحمد رمضان). نص البطاقة (cardText) حرفيًا: «سلام مش هسلم». والجواب «إنساي». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "إنساي",
            "سعد لمجرد"
          ],
          "readings": [
            {
              "source": "anghami.com",
              "quote": "سلام مش هسلم، كلام مش هتكلم"
            },
            {
              "source": "youtube.com",
              "quote": "سلام مش هسلم — سعد لمجرد ومحمد رمضان (إنساي)"
            }
          ],
          "accepted": [
            "إنساي"
          ],
          "difficulty": "easy"
        }
      ],
      "capacity": 5
    },
    {
      "familyKey": "duet-song",
      "name": "وش الأغنية اللي جمعتهم؟",
      "description": "صورة حقيقية وحدة فيها المغنيين الاثنين مع بعض، واللاعب يقول الأغنية اللي جمعتهم. المسموح بس الثنائيات اللي في القائمة (content-sources/music/maghreb-music/duets.json): سميرة سعيد والشاب مامي، الشاب خالد وديانا حداد، سعد لمجرد ومحمد رمضان، Sting والشاب مامي. لازم يبان وجه الاثنين بوضوح، وما في الصورة أي كتابة فيها اسم الأغنية أو أسماؤهم. imageSubject هو search من answers، وimageKind «person». لو ما فيه صورة تجمعهم، اترك الثنائي.",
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
          "answer": "يوم ورا يوم",
          "accepted": [
            "يوم ورى يوم",
            "يوم وراء يوم",
            "Youm Wara Youm",
            "Yom Wara Yom"
          ],
          "search": "Samira Said سميرة سعيد and Cheb Mami الشاب مامي together"
        },
        {
          "answer": "ماس ولولي",
          "accepted": [
            "ماس و لولي",
            "الماس ولولي",
            "Mas Wi Loli",
            "Mas W Loly"
          ],
          "search": "Cheb Khaled الشاب خالد and Diana Haddad ديانا حداد together"
        },
        {
          "answer": "إنساي",
          "accepted": [
            "انساي",
            "أنساي",
            "انساى",
            "Ensay",
            "Insay"
          ],
          "search": "Saad Lamjarred سعد لمجرد and Mohamed Ramadan actor محمد رمضان together"
        },
        {
          "answer": "Desert Rose",
          "accepted": [
            "ديزرت روز",
            "ديزيرت روز",
            "وردة الصحراء"
          ],
          "search": "Sting singer and Cheb Mami الشاب مامي together"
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
