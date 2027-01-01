# Scope Knowledge Profile: international-music

## Identity / Boundaries
Defines exactly what belongs in international-music and what crosses into other scopes.

## Experience-Native Knowledge
What fans of international-music know from playing/watching, not from reading wikis.

## Strong Content Territories
Strong: The first iconic notes of a track, signature instruments.

## Weak / Boring Territories
Weak: Chart positions and release dates.

## Evidence Opportunities
Where to find the best IMAGE / AUDIO / TEXT for international-music.

## Terminology / Aliases
Canonical names and acceptable variants for international-music.

## Ambiguity Traps
Common pitfalls (e.g., remakes, reboots, localized names) specific to international-music.

## Scope-Specific Taste
Questions must feel like a satisfying international-music moment.

### Legacy Taxonomy Data:
# Scope: International Music

- `scopeId`: `music.international-music`
- `worldId`: `music`
- Boundary: Internationally recognizable music — Pop, Rock, Hip-Hop, major
  global artists, global songs, major bands, and major music eras.
- Included: globally recognizable artists and songs, band identity, eras,
  albums, collaborations, and major music moments.
- Excluded: niche local trivia unless intentionally Hard but fair; volatile
  streaming/chart totals; record-label trivia.
- `excludedChallengeTypeIds`: []
- Pattern exclusions: lyric-fragment content items beyond fair short fragments.
- Safety: avoid volatile popularity metrics; artist names with common Arabic
  transliterations (مايكل جاكسون, أديل, كوين, البيتلز).

# International Music Knowledge

## Identity and Vocabulary

Durable sets include globally recognizable artists and bands, their signature
songs and albums, and major eras of pop/rock/hip-hop.

## Safe Entity Sets

- Pop: Michael Jackson, Madonna, Beyoncé, Taylor Swift, Adele, Whitney
  Houston, Lady Gaga, Rihanna.
- Rock: The Beatles, Queen, Led Zeppelin, Nirvana, Guns N' Roses, AC/DC,
  Coldplay, U2, Elvis Presley.
- Hip-Hop: Eminem, Tupac, The Notorious B.I.G., Drake, Kanye West, Jay-Z,
  Snoop Dogg.
- Signature songs, albums, and famous collaborations widely recognizable.

## Stable Classifications

Artist-to-song, artist-to-album, and artist-to-genre associations are
deterministic and safe for flagship material.

## Ambiguity and Sources

Volatile chart/streaming statistics, live personnel changes, and lyric
ownership are high risk. Prefer official artist material; date-bound any
time-sensitive fact. Arabic transliterations must match common usage
(e.g. "مايكل جاكسون" not a novel spelling).


---

## Machine-Readable Family Catalog

الكتلة أدناه هي الصورة المهيكلة لعوائل سكوب **الأغاني الأجنبية (`music.international-music`)**. أعمدتها الأربعة هي لوح عالم الأغاني (§3.1): توقيع العالم «من أول نغمة» (`first-note`، يدوي — المحرك ما يولّده) مع النواة المشتركة — اقرأ خصمك ومين أقرب والقنبلة. القنبلة صورة حقيقية فقط والصوت ممنوع فيها (§25.4)، والسؤال في كل عائلة قنبلة هو `prompt` الـ variant حرفيًا. اختار المالك هذه العوائل يوم 2026-12-08. مقاطع «تقليد الصوت» يجيبها المحرك من معاينة الأغنية الرسمية في iTunes (`audioSource: song-preview`)، وحقوقها استرشادية وليست مُخلاة (D-012).

```akwaan-families
{
  "version": 1,
  "scope": "music.international-music",
  "audioSource": "song-preview",
  "families": [
    {
      "familyKey": "artist-nickname",
      "name": "لقب الفنان",
      "description": "لقب مشهور لـفنان أجنبي من السكوب، واللاعب يختار صاحبه من 4 فنانين («ملك البوب» → مايكل جاكسون، «ملكة البوب» → مادونا، «ملك الروك آند رول» → إلفيس بريسلي). اللقب لازم يكون لفنان واحد بس؛ لقب يتشاركه أكثر من فنان ما ينسأل إلا إذا الخيارات فيها واحد بس من أصحابه. بس الألقاب اللي تخلي الواحد يفكر شوي. ممنوع اللقب اللي يعرفه كل الناس مثل «كوكب الشرق»، وممنوع نسأل نفس اللقب بالعكس.",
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
          "brief": "اسم الفنان في السؤال والخيارات أربعة ألقاب، ثلاثة منها لفنانين آخرين من السكوب",
          "status": "paused"
        }
      ],
      "capacity": 6,
      "bank": [
        {
          "key": "intl-nick-queen-of-pop",
          "variant": "nickname-to-artist",
          "prompt": "مين لقبها «ملكة البوب»؟",
          "brief": "تُعرف المغنية الأمريكية مادونا عالميًا بلقب «ملكة البوب» (Queen of Pop) منذ ثمانينيات القرن العشرين.",
          "subject": [
            "مادونا",
            "Madonna",
            "ملكة البوب"
          ],
          "options": [
            "Madonna",
            "Beyoncé",
            "Lady Gaga",
            "Taylor Swift"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Honorific_nicknames_in_popular_music",
              "quote": "Madonna, dubbed the Queen of Pop, has been closely associated with the royal title since the 1980s."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "intl-nick-queen-bey",
          "variant": "nickname-to-artist",
          "prompt": "مين لقبها «Queen Bey»؟",
          "brief": "تُلقّب المغنية الأمريكية بيونسيه بلقب «Queen Bey» في الإعلام وبين جمهورها حول العالم.",
          "subject": [
            "بيونسيه",
            "Beyoncé",
            "Queen Bey"
          ],
          "options": [
            "Beyoncé",
            "Rihanna",
            "Adele",
            "Shakira"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Beyonc%C3%A9",
              "quote": "Beyoncé is widely known by the honorific nickname Queen Bey."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "intl-nick-princess-of-pop",
          "variant": "nickname-to-artist",
          "prompt": "مين لقبها «أميرة البوب»؟",
          "brief": "تُعرف المغنية الأمريكية بريتني سبيرز في الثقافة الشعبية والإعلام بلقب «أميرة البوب» (Princess of Pop).",
          "subject": [
            "بريتني سبيرز",
            "Britney Spears",
            "أميرة البوب"
          ],
          "options": [
            "Britney Spears",
            "Taylor Swift",
            "Dua Lipa",
            "Billie Eilish"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Britney_Spears",
              "quote": "Britney Jean Spears is frequently referred to in media and pop culture as the Princess of Pop."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "intl-nick-mother-monster",
          "variant": "nickname-to-artist",
          "prompt": "مين لقبها «Mother Monster»؟",
          "brief": "تُلقّب المغنية الأمريكية ليدي غاغا بلقب «Mother Monster» من قِبل جمهورها المعروف باسم «Little Monsters».",
          "subject": [
            "ليدي غاغا",
            "Lady Gaga",
            "Mother Monster"
          ],
          "options": [
            "Lady Gaga",
            "Lana Del Rey",
            "Sia",
            "Madonna"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Lady_Gaga",
              "quote": "Mother Monster is a well-known nickname for American singer Lady Gaga, who refers to her fan base as Little Monsters."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "intl-nick-queen-of-latin-pop",
          "variant": "nickname-to-artist",
          "prompt": "مين لقبها «ملكة اللاتين بوب»؟",
          "brief": "تُلقّب المغنية الكولومبية شاكيرا عالميًا بلقب «ملكة اللاتين بوب» (Queen of Latin Music) لدورها الكبير في نشر الموسيقى اللاتينية عالميًا.",
          "subject": [
            "شاكيرا",
            "Shakira",
            "ملكة اللاتين بوب"
          ],
          "options": [
            "Shakira",
            "Rihanna",
            "Madonna",
            "Dua Lipa"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Shakira",
              "quote": "Referred to as the Queen of Latin Music, Shakira has had a significant impact on the musical landscape of Latin America and globally."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "intl-nick-slim-shady",
          "variant": "nickname-to-artist",
          "prompt": "مين لقبه «Slim Shady»؟",
          "brief": "«Slim Shady» هو اللقب والشخصية الفنية الأشهر لمغني الراب الأمريكي إيمينيم منذ ألبومه «The Slim Shady LP».",
          "subject": [
            "إيمينيم",
            "Eminem",
            "Slim Shady"
          ],
          "options": [
            "Eminem",
            "Drake",
            "The Weeknd",
            "Bruno Mars"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Eminem",
              "quote": "Slim Shady is Eminem's famous alter ego, introduced on his Slim Shady EP (1997) and featured on The Slim Shady LP (1999)."
            }
          ],
          "difficulty": "easy"
        }
      ]
    },
    {
      "familyKey": "song-artist",
      "name": "صاحب الأغنية",
      "description": "أغنية عالمية مشهورة أو ترند معروفة عند الجمهور السعودي (ذا ويكند، بيلي إيليش، برونو مارس، أديل، إيمينيم، ريهانا، إد شيران، تايلور سويفت، دريك، جاستن بيبر، دوا ليبا، ليدي غاغا، لانا ديل راي، سابرينا كاربنتر، بنسون بون، هاري ستايلز، كولدبلاي، سيا، إيماجن دراغونز، مايكل جاكسون)، واللاعب يختار مين غنّاها أو الدويتو من 4 خيارات. كل الأسئلة من البنك المتحقق.",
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
          "key": "intl-blinding-lights",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «Blinding Lights»؟",
          "brief": "أغنية Blinding Lights من أبرز نجاحات ذا ويكند العالمية من ألبوم After Hours.",
          "subject": [
            "Blinding Lights",
            "The Weeknd"
          ],
          "options": [
            "ذا ويكند",
            "برونو مارس",
            "دريك",
            "جاستن بيبر"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Blinding_Lights",
              "quote": "\"Blinding Lights\" is a song by Canadian singer-songwriter the Weeknd from his fourth studio album, After Hours (2020)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "intl-espresso",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «Espresso»؟",
          "brief": "أغنية Espresso من ألبوم Short n' Sweet وحققت انتشاراً عالمياً لسابرينا كاربنتر عام 2024.",
          "subject": [
            "Espresso",
            "Sabrina Carpenter"
          ],
          "options": [
            "سابرينا كاربنتر",
            "دوا ليبا",
            "أريانا غراندي",
            "تايلور سويفت"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Espresso_(song)",
              "quote": "\"Espresso\" is a song by American singer Sabrina Carpenter from her sixth studio album, Short n' Sweet (2024)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "intl-beautiful-things",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «Beautiful Things»؟",
          "brief": "أغنية Beautiful Things كانت الانطلاقة العالمية الأبرز لبنسون بون عام 2024.",
          "subject": [
            "Beautiful Things",
            "Benson Boone"
          ],
          "options": [
            "بنسون بون",
            "هاري ستايلز",
            "إد شيران",
            "جاستن بيبر"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Beautiful_Things_(Benson_Boone_song)",
              "quote": "\"Beautiful Things\" is a song by American singer-songwriter Benson Boone, released on January 19, 2024, as the lead single from Fireworks & Rollerblades."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "intl-birds-of-a-feather",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «Birds of a Feather»؟",
          "brief": "أغنية Birds of a Feather من ألبوم Hit Me Hard and Soft لبيلي إيليش عام 2024.",
          "subject": [
            "Birds of a Feather",
            "Billie Eilish"
          ],
          "options": [
            "بيلي إيليش",
            "لانا ديل راي",
            "سابرينا كاربنتر",
            "مايلي سايرس"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Birds_of_a_Feather_(Billie_Eilish_song)",
              "quote": "\"Birds of a Feather\" is a song by American singer-songwriter Billie Eilish from her third studio album, Hit Me Hard and Soft (2024)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "intl-bad-guy",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «Bad Guy»؟",
          "brief": "أغنية Bad Guy من أشهر أغاني بيلي إيليش وتصدرت القوائم العالمية عام 2019.",
          "subject": [
            "Bad Guy",
            "Billie Eilish"
          ],
          "options": [
            "بيلي إيليش",
            "دوا ليبا",
            "أريانا غراندي",
            "سيا"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Bad_Guy_(Billie_Eilish_song)",
              "quote": "Bad Guy is a song recorded by American singer Billie Eilish."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "intl-shape-of-you",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «Shape of You»؟",
          "brief": "أغنية Shape of You من أنجح أغاني البوب لإد شيران على مستوى العالم.",
          "subject": [
            "Shape of You",
            "Ed Sheeran"
          ],
          "options": [
            "إد شيران",
            "جاستن بيبر",
            "برونو مارس",
            "هاري ستايلز"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Shape_of_You",
              "quote": "Shape of You is a song by English singer-songwriter Ed Sheeran."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "intl-rolling-in-the-deep",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «Rolling in the Deep»؟",
          "brief": "أغنية Rolling in the Deep من ألبوم 21 لأديل وفازت بجوائز غرامي كبرى.",
          "subject": [
            "Rolling in the Deep",
            "Adele"
          ],
          "options": [
            "أديل",
            "ريهانا",
            "سيا",
            "ليدي غاغا"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Rolling_in_the_Deep",
              "quote": "\"Rolling in the Deep\" is a song by English singer-songwriter Adele, released as the lead single from her second studio album, 21 (2011)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "intl-skyfall",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «Skyfall»؟",
          "brief": "أغنية Skyfall قدّمتها أديل لفيلم جيمس بوند الذي يحمل الاسم نفسه.",
          "subject": [
            "Skyfall",
            "Adele"
          ],
          "options": [
            "أديل",
            "بيلي إيليش",
            "لانا ديل راي",
            "شاكيرا"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Skyfall_(song)",
              "quote": "Skyfall is a song recorded by English singer-songwriter Adele for the James Bond film Skyfall."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "intl-lose-yourself",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «Lose Yourself»؟",
          "brief": "أغنية Lose Yourself من أشهر أعمال إيمينيم وفازت بالأوسكار عن فيلم 8 Mile.",
          "subject": [
            "Lose Yourself",
            "Eminem"
          ],
          "options": [
            "إيمينيم",
            "دريك",
            "ترافيس سكوت",
            "بوست مالون"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Lose_Yourself",
              "quote": "\"Lose Yourself\" is a song by American rapper Eminem, released as the lead single from the soundtrack of his 2002 film 8 Mile."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "intl-diamonds",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «Diamonds»؟",
          "brief": "أغنية Diamonds من أبرز أغاني ريهانا التي تصدرت القوائم العالمية.",
          "subject": [
            "Diamonds",
            "Rihanna"
          ],
          "options": [
            "ريهانا",
            "سيا",
            "أديل",
            "ليدي غاغا"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Diamonds_(Rihanna_song)",
              "quote": "Diamonds is a song recorded by Barbadian singer Rihanna."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "intl-levitating",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «Levitating»؟",
          "brief": "أغنية Levitating من أشهر أغاني البوب الراقص لدوا ليبا.",
          "subject": [
            "Levitating",
            "Dua Lipa"
          ],
          "options": [
            "دوا ليبا",
            "أريانا غراندي",
            "سابرينا كاربنتر",
            "مايلي سايرس"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Levitating_(song)",
              "quote": "Levitating is a song by English and Albanian singer Dua Lipa."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "intl-flowers",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «Flowers»؟",
          "brief": "أغنية Flowers حققت نجاحاً عالمياً ضخماً لمايلي سايرس وتصدرت القوائم.",
          "subject": [
            "Flowers",
            "Miley Cyrus"
          ],
          "options": [
            "مايلي سايرس",
            "تايلور سويفت",
            "دوا ليبا",
            "أديل"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Flowers_(Miley_Cyrus_song)",
              "quote": "Flowers is a song by American singer Miley Cyrus."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "intl-as-it-was",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «As It Was»؟",
          "brief": "أغنية As It Was من أشهر أغاني هاري ستايلز وتصدرت القوائم لأسابيع طويلة.",
          "subject": [
            "As It Was",
            "Harry Styles"
          ],
          "options": [
            "هاري ستايلز",
            "بنسون بون",
            "إد شيران",
            "ذا ويكند"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/As_It_Was",
              "quote": "As It Was is a song by English singer Harry Styles."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "intl-believer",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «Believer»؟",
          "brief": "أغنية Believer من أشهر أغاني فرقة إيماجن دراغونز عالمياً.",
          "subject": [
            "Believer",
            "Imagine Dragons"
          ],
          "options": [
            "إيماجن دراغونز",
            "كولدبلاي",
            "غلاس أنيملز",
            "ذا نيبرهود"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Believer_(Imagine_Dragons_song)",
              "quote": "Believer is a song by American pop rock band Imagine Dragons."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "intl-chandelier",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «Chandelier»؟",
          "brief": "أغنية Chandelier تُعد الأشهر في مسيرة المغنية الأسترالية سيا.",
          "subject": [
            "Chandelier",
            "Sia"
          ],
          "options": [
            "سيا",
            "أديل",
            "ريهانا",
            "لانا ديل راي"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Chandelier_(song)",
              "quote": "Chandelier is a song by Australian singer-songwriter Sia."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "intl-heat-waves",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «Heat Waves»؟",
          "brief": "أغنية Heat Waves حققت انتشاراً واسعاً لفرقة غلاس أنيملز وتصدرت القوائم.",
          "subject": [
            "Heat Waves",
            "Glass Animals"
          ],
          "options": [
            "غلاس أنيملز",
            "ذا نيبرهود",
            "إيماجن دراغونز",
            "كولدبلاي"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Heat_Waves",
              "quote": "Heat Waves is a song by English group Glass Animals."
            }
          ],
          "difficulty": "hard"
        },
        {
          "key": "intl-sweater-weather",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «Sweater Weather»؟",
          "brief": "أغنية Sweater Weather هي العمل الأشهر لفرقة ذا نيبرهود.",
          "subject": [
            "Sweater Weather",
            "The Neighbourhood"
          ],
          "options": [
            "ذا نيبرهود",
            "غلاس أنيملز",
            "كولدبلاي",
            "إيماجن دراغونز"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Sweater_Weather",
              "quote": "Sweater Weather is a song by American alternative rock band the Neighbourhood."
            }
          ],
          "difficulty": "hard"
        },
        {
          "key": "intl-anti-hero",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «Anti-Hero»؟",
          "brief": "أغنية Anti-Hero من أنجح أغاني تايلور سويفت وتصدرت قوائم البوب العالمية.",
          "subject": [
            "Anti-Hero",
            "Taylor Swift"
          ],
          "options": [
            "تايلور سويفت",
            "سابرينا كاربنتر",
            "أريانا غراندي",
            "بيلي إيليش"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Anti-Hero_(song)",
              "quote": "Anti-Hero is a song by American singer-songwriter Taylor Swift."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "intl-bad-romance",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «Bad Romance»؟",
          "brief": "أغنية Bad Romance من أشهر كلاسيكيات البوب التي قدّمتها ليدي غاغا.",
          "subject": [
            "Bad Romance",
            "Lady Gaga"
          ],
          "options": [
            "ليدي غاغا",
            "شاكيرا",
            "ريهانا",
            "مايلي سايرس"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Bad_Romance",
              "quote": "Bad Romance is a song by American singer Lady Gaga."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "intl-locked-out-of-heaven",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «Locked Out of Heaven»؟",
          "brief": "أغنية Locked Out of Heaven من أبرز الأغاني التي قدّمها برونو مارس.",
          "subject": [
            "Locked Out of Heaven",
            "Bruno Mars"
          ],
          "options": [
            "برونو مارس",
            "ذا ويكند",
            "جاستن بيبر",
            "إد شيران"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Locked_Out_of_Heaven",
              "quote": "Locked Out of Heaven is a song by American singer-songwriter Bruno Mars."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "intl-summertime-sadness",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «Summertime Sadness»؟",
          "brief": "أغنية Summertime Sadness من أكثر أغاني لانا ديل راي شهرة وانتشاراً.",
          "subject": [
            "Summertime Sadness",
            "Lana Del Rey"
          ],
          "options": [
            "لانا ديل راي",
            "بيلي إيليش",
            "أديل",
            "تايلور سويفت"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Summertime_Sadness",
              "quote": "Summertime Sadness is a song by American singer-songwriter Lana Del Rey."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "intl-billie-jean",
          "variant": "song-to-artist",
          "prompt": "مين غنّى أغنية «Billie Jean»؟",
          "brief": "أغنية Billie Jean من أشهر أيقونات البوب العالمية لمايكل جاكسون.",
          "subject": [
            "Billie Jean",
            "Michael Jackson"
          ],
          "options": [
            "مايكل جاكسون",
            "برونو مارس",
            "ذا ويكند",
            "إد شيران"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Billie_Jean",
              "quote": "Billie Jean is a song by American singer Michael Jackson."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "intl-duet-die-with-a-smile",
          "variant": "duet-partner",
          "prompt": "مع مين غنّى برونو مارس أغنية «Die With a Smile»؟",
          "brief": "دويتو Die With a Smile جمع برونو مارس وليدي غاغا وتصدر القوائم العالمية.",
          "subject": [
            "Die With a Smile",
            "Lady Gaga"
          ],
          "options": [
            "ليدي غاغا",
            "أديل",
            "أريانا غراندي",
            "ريهانا"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Die_with_a_Smile",
              "quote": "Die with a Smile is a song by American singers Lady Gaga and Bruno Mars."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "intl-duet-apt",
          "variant": "duet-partner",
          "prompt": "مع مين غنّى برونو مارس أغنية «APT.»؟",
          "brief": "أغنية APT. كانت تعاوناً عالمياً شهيراً بين روزي وبرونو مارس.",
          "subject": [
            "APT.",
            "Rosé"
          ],
          "options": [
            "روزي",
            "دوا ليبا",
            "سابرينا كاربنتر",
            "تايلور سويفت"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/APT._(song)",
              "quote": "APT. is a song by New Zealand and South Korean singer Rosé and American singer-songwriter Bruno Mars."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "intl-duet-love-the-way-you-lie",
          "variant": "duet-partner",
          "prompt": "مع مين غنّى إيمينيم أغنية «Love the Way You Lie»؟",
          "brief": "دويتو Love the Way You Lie جمع إيمينيم وريهانا وحقق نجاحاً عالمياً هائلاً.",
          "subject": [
            "Love the Way You Lie",
            "Rihanna"
          ],
          "options": [
            "ريهانا",
            "أديل",
            "شاكيرا",
            "سيا"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Love_the_Way_You_Lie",
              "quote": "Love the Way You Lie is a song by American rapper Eminem featuring Barbadian singer Rihanna."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "intl-duet-shallow",
          "variant": "duet-partner",
          "prompt": "مع مين غنّى برادلي كوبر أغنية «Shallow»؟",
          "brief": "أغنية Shallow من فيلم A Star Is Born جمعت برادلي كوبر وليدي غاغا.",
          "subject": [
            "Shallow",
            "Lady Gaga"
          ],
          "options": [
            "ليدي غاغا",
            "أديل",
            "لانا ديل راي",
            "مايلي سايرس"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Shallow_(Lady_Gaga_and_Bradley_Cooper_song)",
              "quote": "Shallow is a song performed by American singer Lady Gaga and American actor and filmmaker Bradley Cooper."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "intl-duet-senorita",
          "variant": "duet-partner",
          "prompt": "مع مين غنّى شون مينديز أغنية «Señorita»؟",
          "brief": "أغنية Señorita كانت دويتو شهيراً جمع شون مينديز وكاميلا كابيو.",
          "subject": [
            "Señorita",
            "Camila Cabello"
          ],
          "options": [
            "كاميلا كابيو",
            "دوا ليبا",
            "أريانا غراندي",
            "شاكيرا"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Se%C3%B1orita_(Shawn_Mendes_and_Camila_Cabello_song)",
              "quote": "Señorita is a song by Canadian singer Shawn Mendes and Cuban-born American singer Camila Cabello."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "intl-duet-stay",
          "variant": "duet-partner",
          "prompt": "مع مين غنّى ذا كيد لاروي أغنية «Stay»؟",
          "brief": "أغنية Stay جمعت ذا كيد لاروي وجاستن بيبر وتصدرت قوائم الاستماع العالمية.",
          "subject": [
            "Stay",
            "Justin Bieber"
          ],
          "options": [
            "جاستن بيبر",
            "ذا ويكند",
            "إد شيران",
            "بوست مالون"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Stay_(The_Kid_Laroi_and_Justin_Bieber_song)",
              "quote": "Stay is a song by Australian rapper and singer the Kid Laroi and Canadian singer Justin Bieber."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "intl-duet-see-you-again",
          "variant": "duet-partner",
          "prompt": "مع مين غنّى ويز خليفة أغنية «See You Again»؟",
          "brief": "أغنية See You Again من فيلم Furious 7 جمعت ويز خليفة وتشارلي بوث.",
          "subject": [
            "See You Again",
            "Charlie Puth"
          ],
          "options": [
            "تشارلي بوث",
            "برونو مارس",
            "إد شيران",
            "جاستن بيبر"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/See_You_Again_(Wiz_Khalifa_song)",
              "quote": "See You Again is a song by American rapper Wiz Khalifa featuring American singer Charlie Puth."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "intl-duet-sunflower",
          "variant": "duet-partner",
          "prompt": "مع مين غنّى بوست مالون أغنية «Sunflower»؟",
          "brief": "أغنية Sunflower من فيلم Spider-Man: Into the Spider-Verse جمعت بوست مالون وسواي لي.",
          "subject": [
            "Sunflower",
            "Swae Lee"
          ],
          "options": [
            "سواي لي",
            "ترافيس سكوت",
            "دريك",
            "إيمينيم"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Sunflower_(Post_Malone_and_Swae_Lee_song)",
              "quote": "Sunflower is a song by American rapper and singer Post Malone and American rapper and singer Swae Lee."
            }
          ],
          "difficulty": "hard"
        },
        {
          "key": "intl-ats-the-weeknd-blinding-lights",
          "variant": "artist-to-song",
          "prompt": "أي أغنية من هذي الأغاني لـ ذا ويكند؟",
          "brief": "أغنية «Blinding Lights» للمغني الكندي ذا ويكند، صدرت عام 2019 ضمن ألبومه الرابع «After Hours» وتصدّرت القوائم العالمية.",
          "subject": [
            "ذا ويكند",
            "The Weeknd",
            "Blinding Lights"
          ],
          "options": [
            "Blinding Lights",
            "Shape of You",
            "As It Was",
            "God's Plan"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Blinding_Lights",
              "quote": "Blinding Lights is a song by Canadian singer-songwriter the Weeknd, released on November 29, 2019, from his fourth studio album After Hours."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "intl-ats-billie-eilish-bad-guy",
          "variant": "artist-to-song",
          "prompt": "أي أغنية من هذي الأغاني لـ بيلي إيليش؟",
          "brief": "أغنية «Bad Guy» للمغنية الأمريكية بيلي إيليش، صدرت عام 2019 ضمن ألبومها الأول وفازت بجائزتي غرامي لأغنية وتسجيل العام.",
          "subject": [
            "بيلي إيليش",
            "Billie Eilish",
            "Bad Guy"
          ],
          "options": [
            "Bad Guy",
            "Espresso",
            "New Rules",
            "Blank Space"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Bad_Guy_(Billie_Eilish_song)",
              "quote": "Bad Guy is a song recorded by American singer Billie Eilish, released on March 29, 2019, from her debut studio album When We All Fall Asleep, Where Do We Go?."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "intl-ats-bruno-mars-just-the-way-you-are",
          "variant": "artist-to-song",
          "prompt": "أي أغنية من هذي الأغاني لـ برونو مارس؟",
          "brief": "أغنية «Just the Way You Are» أول أغنية منفردة للمغني الأمريكي برونو مارس، صدرت عام 2010 ضمن ألبوم «Doo-Wops & Hooligans».",
          "subject": [
            "برونو مارس",
            "Bruno Mars",
            "Just the Way You Are"
          ],
          "options": [
            "Just the Way You Are",
            "Blinding Lights",
            "Sorry",
            "Viva la Vida"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Just_the_Way_You_Are_(Bruno_Mars_song)",
              "quote": "Just the Way You Are is the debut solo single by American singer-songwriter Bruno Mars, released on July 20, 2010, from Doo-Wops & Hooligans."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "intl-ats-adele-rolling-in-the-deep",
          "variant": "artist-to-song",
          "prompt": "أي أغنية من هذي الأغاني لـ أديل؟",
          "brief": "أغنية «Rolling in the Deep» للمغنية البريطانية أديل، صدرت عام 2010 كالأغنية الرئيسية من ألبومها الشهير «21».",
          "subject": [
            "أديل",
            "Adele",
            "Rolling in the Deep"
          ],
          "options": [
            "Rolling in the Deep",
            "Diamonds",
            "Summertime Sadness",
            "Blank Space"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Rolling_in_the_Deep",
              "quote": "Rolling in the Deep is the lead single and opening track from English singer-songwriter Adele's second studio album, 21, released on November 29, 2010."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "intl-ats-eminem-lose-yourself",
          "variant": "artist-to-song",
          "prompt": "أي أغنية من هذي الأغاني لـ إيمينيم؟",
          "brief": "أغنية «Lose Yourself» لمغني الراب الأمريكي إيمينيم من فيلم «8 Mile» عام 2002، وهي أول أغنية راب تفوز بجائزة الأوسكار لأفضل أغنية أصلية.",
          "subject": [
            "إيمينيم",
            "Eminem",
            "Lose Yourself"
          ],
          "options": [
            "Lose Yourself",
            "God's Plan",
            "Viva la Vida",
            "Blinding Lights"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Lose_Yourself",
              "quote": "Lose Yourself is a song by American rapper Eminem from the soundtrack to the 2002 film 8 Mile, winning the Academy Award for Best Original Song."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "intl-ats-rihanna-diamonds",
          "variant": "artist-to-song",
          "prompt": "أي أغنية من هذي الأغاني لـ ريهانا؟",
          "brief": "أغنية «Diamonds» للمغنية ريهانا، صدرت عام 2012 كالأغنية الرئيسية لألبومها السابع «Unapologetic» وتصدّرت القوائم في أكثر من 20 دولة.",
          "subject": [
            "ريهانا",
            "Rihanna",
            "Diamonds"
          ],
          "options": [
            "Diamonds",
            "Rolling in the Deep",
            "Bad Guy",
            "New Rules"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Diamonds_(Rihanna_song)",
              "quote": "Diamonds is a song recorded by Barbadian singer Rihanna for her seventh studio album, Unapologetic, released on September 26, 2012."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "intl-ats-ed-sheeran-shape-of-you",
          "variant": "artist-to-song",
          "prompt": "أي أغنية من هذي الأغاني لـ إد شيران؟",
          "brief": "أغنية «Shape of You» للمغني البريطاني إد شيران، صدرت عام 2017 ضمن ألبوم «÷» وأصبحت من أكثر الأغاني استماعًا في تاريخ سبوتيفاي.",
          "subject": [
            "إد شيران",
            "Ed Sheeran",
            "Shape of You"
          ],
          "options": [
            "Shape of You",
            "Just the Way You Are",
            "As It Was",
            "Sorry"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Shape_of_You",
              "quote": "Shape of You is a song by English singer-songwriter Ed Sheeran, released on 6 January 2017 from his third studio album Divide."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "intl-ats-taylor-swift-blank-space",
          "variant": "artist-to-song",
          "prompt": "أي أغنية من هذي الأغاني لـ تايلور سويفت؟",
          "brief": "أغنية «Blank Space» للمغنية الأمريكية تايلور سويفت، صدرت عام 2014 ضمن ألبوم «1989» وتصدّرت قائمة بيلبورد هوت 100.",
          "subject": [
            "تايلور سويفت",
            "Taylor Swift",
            "Blank Space"
          ],
          "options": [
            "Blank Space",
            "Espresso",
            "Diamonds",
            "Summertime Sadness"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Blank_Space",
              "quote": "Blank Space is a song by American singer-songwriter Taylor Swift, released as the second single from her fifth studio album 1989 in November 2014."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "intl-ats-drake-gods-plan",
          "variant": "artist-to-song",
          "prompt": "أي أغنية من هذي الأغاني لـ دريك؟",
          "brief": "أغنية «God's Plan» لمغني الراب الكندي دريك، صدرت عام 2018 وفازت بجائزة غرامي لأفضل أغنية راب.",
          "subject": [
            "دريك",
            "Drake",
            "God's Plan"
          ],
          "options": [
            "God's Plan",
            "Lose Yourself",
            "Blinding Lights",
            "Sorry"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/God%27s_Plan_(song)",
              "quote": "God's Plan is a song recorded by Canadian rapper Drake, released on January 19, 2018, and winner of Best Rap Song at the 61st Grammy Awards."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "intl-ats-justin-bieber-sorry",
          "variant": "artist-to-song",
          "prompt": "أي أغنية من هذي الأغاني لـ جاستن بيبر؟",
          "brief": "أغنية «Sorry» للمغني الكندي جاستن بيبر، صدرت عام 2015 ضمن ألبوم «Purpose» وتصدّرت قوائم الأغاني في 13 دولة.",
          "subject": [
            "جاستن بيبر",
            "Justin Bieber",
            "Sorry"
          ],
          "options": [
            "Sorry",
            "Shape of You",
            "As It Was",
            "Just the Way You Are"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Sorry_(Justin_Bieber_song)",
              "quote": "Sorry is a song recorded by Canadian singer Justin Bieber for his fourth studio album Purpose, released on October 23, 2015."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "intl-ats-dua-lipa-new-rules",
          "variant": "artist-to-song",
          "prompt": "أي أغنية من هذي الأغاني لـ دوا ليبا؟",
          "brief": "أغنية «New Rules» للمغنية البريطانية دوا ليبا، صدرت عام 2017 ضمن ألبومها الأول وكانت انطلاقتها العالمية الكبرى.",
          "subject": [
            "دوا ليبا",
            "Dua Lipa",
            "New Rules"
          ],
          "options": [
            "New Rules",
            "Bad Guy",
            "Espresso",
            "Diamonds"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/New_Rules",
              "quote": "New Rules is a song by English singer Dua Lipa from her eponymous debut studio album."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "intl-ats-coldplay-viva-la-vida",
          "variant": "artist-to-song",
          "prompt": "أي أغنية من هذي الأغاني لـ كولدبلاي؟",
          "brief": "أغنية «Viva la Vida» لفرقة الروك البريطانية كولدبلاي، صدرت عام 2008 وفازت بجائزة غرامي لأغنية العام 2009.",
          "subject": [
            "كولدبلاي",
            "Coldplay",
            "Viva la Vida"
          ],
          "options": [
            "Viva la Vida",
            "Rolling in the Deep",
            "Lose Yourself",
            "As It Was"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Viva_la_Vida",
              "quote": "Viva la Vida is a song by British rock band Coldplay, released on May 25, 2008, winning the Grammy Award for Song of the Year in 2009."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "intl-ats-lana-del-rey-summertime-sadness",
          "variant": "artist-to-song",
          "prompt": "أي أغنية من هذي الأغاني لـ لانا ديل راي؟",
          "brief": "أغنية «Summertime Sadness» للمغنية الأمريكية لانا ديل راي، صدرت عام 2012 ضمن ألبوم «Born to Die» وتُعد من أشهر أغانيها.",
          "subject": [
            "لانا ديل راي",
            "Lana Del Rey",
            "Summertime Sadness"
          ],
          "options": [
            "Summertime Sadness",
            "Blank Space",
            "Bad Guy",
            "Rolling in the Deep"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Summertime_Sadness",
              "quote": "Summertime Sadness is a song by American singer-songwriter Lana Del Rey from her second studio album Born to Die, released on June 22, 2012."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "intl-ats-sabrina-carpenter-espresso",
          "variant": "artist-to-song",
          "prompt": "أي أغنية من هذي الأغاني لـ سابرينا كاربنتر؟",
          "brief": "أغنية «Espresso» للمغنية الأمريكية سابرينا كاربنتر، صدرت في أبريل 2024 ضمن ألبوم «Short n' Sweet» وتصدّرت القوائم العالمية.",
          "subject": [
            "سابرينا كاربنتر",
            "Sabrina Carpenter",
            "Espresso"
          ],
          "options": [
            "Espresso",
            "New Rules",
            "Blank Space",
            "Bad Guy"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Espresso_(song)",
              "quote": "Espresso is a song by American singer Sabrina Carpenter from her sixth studio album Short n' Sweet, released on April 11, 2024."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "intl-ats-harry-styles-as-it-was",
          "variant": "artist-to-song",
          "prompt": "أي أغنية من هذي الأغاني لـ هاري ستايلز؟",
          "brief": "أغنية «As It Was» للمغني البريطاني هاري ستايلز، صدرت عام 2022 ضمن ألبوم «Harry's House» وتصدّرت قائمة بيلبورد هوت 100 لـ 15 أسبوعًا.",
          "subject": [
            "هاري ستايلز",
            "Harry Styles",
            "As It Was"
          ],
          "options": [
            "As It Was",
            "Shape of You",
            "Blinding Lights",
            "Viva la Vida"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/As_It_Was",
              "quote": "As It Was is a song by English singer-songwriter Harry Styles, released on 1 April 2022 as the lead single from Harry's House."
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
          "brief": "العنوان ناقص كلمته الأخيرة",
          "capacity": 17
        },
        {
          "key": "complete-first-word",
          "name": "الكلمة الأولى",
          "brief": "العنوان ناقص كلمته الأولى",
          "capacity": 10
        }
      ],
      "capacity": 27,
      "bank": [
        {
          "key": "intl-tc-the-weeknd-blinding-lights",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية The Weeknd: «Blinding ...»",
          "brief": "«Blinding Lights» هي أشهر أغاني ذا ويكند من ألبوم After Hours (2020) وحققت أرقاماً قياسية تاريخية في الاستماع العالمي.",
          "subject": [
            "Blinding Lights",
            "The Weeknd"
          ],
          "options": [
            "Lights",
            "Nights",
            "Dreams",
            "Shadows"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Blinding_Lights",
              "quote": "\"Blinding Lights\" is a song by the Canadian singer-songwriter the Weeknd, released as the second single from his fourth studio album, After Hours."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "intl-tc-benson-boone-beautiful-things",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية Benson Boone: «Beautiful ...»",
          "brief": "«Beautiful Things» أغنية بنسون بون التي صدرت عام 2024 وتصدرت قائمة Billboard Global 200 وحققت انتشاراً واسعاً على تيك توك ومنصات الاستماع.",
          "subject": [
            "Beautiful Things",
            "Benson Boone"
          ],
          "options": [
            "Things",
            "Days",
            "Minds",
            "Scars"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Beautiful_Things_(Benson_Boone_song)",
              "quote": "\"Beautiful Things\" is a song by American singer-songwriter Benson Boone, released on January 19, 2024, as the lead single from his debut studio album, Fireworks & Rollerblades."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "intl-tc-adele-rolling-in-the-deep",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية Adele: «Rolling in the ...»",
          "brief": "«Rolling in the Deep» هي الأغنية الافتتاحية لألبوم أديل الشهير 21، وفازت بجائزتي غرامي لتسجيل العام وأغنية العام.",
          "subject": [
            "Rolling in the Deep",
            "Adele"
          ],
          "options": [
            "Deep",
            "Dark",
            "Rain",
            "Storm"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Rolling_in_the_Deep",
              "quote": "\"Rolling in the Deep\" is a song by English singer-songwriter Adele, released as the lead single from her second studio album, 21."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "intl-tc-eminem-lose-yourself",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية Eminem: «Lose ...»",
          "brief": "«Lose Yourself» هي أشهر أغاني الراب لإيمينيم من فيلم 8 Mile (2002)، وهي أول أغنية راب تفوز بجائزة الأوسكار لأفضل أغنية أصلية.",
          "subject": [
            "Lose Yourself",
            "Eminem"
          ],
          "options": [
            "Yourself",
            "Focus",
            "Ground",
            "Balance"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Lose_Yourself",
              "quote": "\"Lose Yourself\" is a song by American rapper Eminem from the soundtrack to the 2002 motion picture 8 Mile."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "intl-tc-billie-eilish-birds-of-a-feather",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية Billie Eilish: «Birds of a ...»",
          "brief": "«Birds of a Feather» من أبرز أغاني بيلي إيليش عام 2024 من ألبوم Hit Me Hard and Soft، وتصدرت قوائم الاستماع العالمية.",
          "subject": [
            "Birds of a Feather",
            "Billie Eilish"
          ],
          "options": [
            "Feather",
            "Season",
            "Kingdom",
            "Shadow"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Birds_of_a_Feather_(Billie_Eilish_song)",
              "quote": "\"Birds of a Feather\" is a song by American singer-songwriter Billie Eilish from her third studio album, Hit Me Hard and Soft (2024)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "intl-tc-harry-styles-watermelon-sugar",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية Harry Styles: «Watermelon ...»",
          "brief": "«Watermelon Sugar» أغنية هاري ستايلز من ألبوم Fine Line، وحصلت على جائزة غرامي لأفضل أداء بوب منفرد عام 2021.",
          "subject": [
            "Watermelon Sugar",
            "Harry Styles"
          ],
          "options": [
            "Sugar",
            "Summer",
            "Honey",
            "Sunset"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Watermelon_Sugar",
              "quote": "\"Watermelon Sugar\" is a song by English singer-songwriter Harry Styles from his second studio album, Fine Line (2019)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "intl-tc-the-neighbourhood-sweater-weather",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية The Neighbourhood: «Sweater ...»",
          "brief": "«Sweater Weather» هي أشهر أغاني فرقة The Neighbourhood، صدرت عام 2012 وشهدت عودة انتشار ضخمة على تيك توك وسبوتيفاي.",
          "subject": [
            "Sweater Weather",
            "The Neighbourhood"
          ],
          "options": [
            "Weather",
            "Season",
            "Morning",
            "Winter"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Sweater_Weather",
              "quote": "\"Sweater Weather\" is a song by American alternative rock band the Neighbourhood, included as the lead single on their debut studio album, I Love You."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "intl-tc-lana-del-rey-summertime-sadness",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية Lana Del Rey: «Summertime ...»",
          "brief": "«Summertime Sadness» من أشهر أغاني لانا ديل راي من ألبوم Born to Die (2012) وحققت انتشاراً عالمياً واسعاً.",
          "subject": [
            "Summertime Sadness",
            "Lana Del Rey"
          ],
          "options": [
            "Sadness",
            "Silence",
            "Madness",
            "Memories"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Summertime_Sadness",
              "quote": "\"Summertime Sadness\" is a song by American singer-songwriter Lana Del Rey for her second studio album, Born to Die (2012)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "intl-tc-glass-animals-heat-waves",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية Glass Animals: «Heat ...»",
          "brief": "«Heat Waves» أغنية فرقة Glass Animals التي تحولت لظاهرة عالمية على تيك توك وتصدرت قائمة Billboard Hot 100 عام 2022.",
          "subject": [
            "Heat Waves",
            "Glass Animals"
          ],
          "options": [
            "Waves",
            "Fires",
            "Storms",
            "Sparks"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Heat_Waves",
              "quote": "\"Heat Waves\" is a song by English rock band Glass Animals, released as a single from their third studio album, Dreamland (2020)."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "intl-tc-mark-ronson-bruno-mars-uptown-funk",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية Mark Ronson & Bruno Mars: «Uptown ...»",
          "brief": "«Uptown Funk» تعاون شهير بين مارك رونسون وبرونو مارس عام 2014، وفازت بجائزة غرامي لتسجيل العام.",
          "subject": [
            "Uptown Funk",
            "Mark Ronson & Bruno Mars"
          ],
          "options": [
            "Funk",
            "Groove",
            "Vibe",
            "Beat"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Uptown_Funk",
              "quote": "\"Uptown Funk\" is a song recorded by British record producer Mark Ronson and American singer Bruno Mars, released on November 10, 2014."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "intl-tc-bruno-mars-locked-out-of-heaven",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية Bruno Mars: «Locked Out of ...»",
          "brief": "«Locked Out of Heaven» هي الأغنية الرئيسية لألبوم برونو مارس Unorthodox Jukebox (2012) وتصدرت قائمة Billboard Hot 100 لستة أسابيع.",
          "subject": [
            "Locked Out of Heaven",
            "Bruno Mars"
          ],
          "options": [
            "Heaven",
            "Paradise",
            "Forever",
            "Tonight"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Locked_Out_of_Heaven",
              "quote": "\"Locked Out of Heaven\" is a song by American singer-songwriter Bruno Mars, released as the lead single from his second studio album, Unorthodox Jukebox (2012)."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "intl-tc-taylor-swift-cruel-summer",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية Taylor Swift: «Cruel ...»",
          "brief": "«Cruel Summer» من ألبوم Lover (2019) لتايلور سويفت، وتصدرت قائمة Billboard Hot 100 عام 2023 بعد انتشارها الكبير في جولة The Eras Tour.",
          "subject": [
            "Cruel Summer",
            "Taylor Swift"
          ],
          "options": [
            "Summer",
            "Winter",
            "Autumn",
            "Spring"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Cruel_Summer_(Taylor_Swift_song)",
              "quote": "\"Cruel Summer\" is a song by the American singer-songwriter Taylor Swift from her seventh studio album, Lover (2019)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "intl-tc-lady-gaga-bad-romance",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية Lady Gaga: «Bad ...»",
          "brief": "«Bad Romance» من أشهر أغاني ليدي غاغا وأكثرها تأثيراً، صدرت ضمن The Fame Monster (2009) وفازت بجائزتي غرامي.",
          "subject": [
            "Bad Romance",
            "Lady Gaga"
          ],
          "options": [
            "Romance",
            "Habit",
            "Desire",
            "Memory"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Bad_Romance",
              "quote": "\"Bad Romance\" is a song by American singer Lady Gaga, released as the lead single from her third extended play, The Fame Monster (2009)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "intl-tc-drake-gods-plan",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية Drake: «God's ...»",
          "brief": "«God's Plan» أغنية دريك الصادرة عام 2018 ضمن ألبوم Scorpion، وتصدرت قائمة Billboard Hot 100 لـ11 أسبوعاً متتالياً.",
          "subject": [
            "God's Plan",
            "Drake"
          ],
          "options": [
            "Plan",
            "Will",
            "Path",
            "Grace"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/God%27s_Plan_(song)",
              "quote": "\"God's Plan\" is a song recorded by Canadian rapper Drake, released on January 19, 2018, and included on his fifth studio album, Scorpion."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "intl-tc-onerepublic-counting-stars",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية OneRepublic: «Counting ...»",
          "brief": "«Counting Stars» من أشهر أغاني فرقة OneRepublic من ألبوم Native (2013)، وحققت مليارات المشاهدات على يوتيوب.",
          "subject": [
            "Counting Stars",
            "OneRepublic"
          ],
          "options": [
            "Stars",
            "Days",
            "Hours",
            "Miles"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Counting_Stars",
              "quote": "\"Counting Stars\" is a song by American pop rock band OneRepublic from their third studio album, Native (2013)."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "intl-tc-tones-and-i-dance-monkey",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية Tones and I: «Dance ...»",
          "brief": "«Dance Monkey» أغنية الفنانة الأسترالية تونز آند آي الصادرة عام 2019، وتصدرت القوائم في أكثر من 30 دولة حول العالم.",
          "subject": [
            "Dance Monkey",
            "Tones and I"
          ],
          "options": [
            "Monkey",
            "Floor",
            "Party",
            "Rhythm"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Dance_Monkey",
              "quote": "\"Dance Monkey\" is a song by Australian singer-songwriter Tones and I, released on 10 May 2019 as the second single from her debut EP, The Kids Are Coming."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "intl-tc-lady-gaga-bruno-mars-die-with-a-smile",
          "variant": "complete-last-word",
          "prompt": "كمّل عنوان أغنية Lady Gaga & Bruno Mars: «Die With a ...»",
          "brief": "«Die With a Smile» دويتو غنائي بين ليدي غاغا وبرونو مارس صدر عام 2024 وحقق انتشاراً عالمياً ضخماً في صدارة القوائم.",
          "subject": [
            "Die With a Smile",
            "Lady Gaga & Bruno Mars"
          ],
          "options": [
            "Smile",
            "Spark",
            "Tear",
            "Song"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Die_with_a_Smile",
              "quote": "\"Die with a Smile\" is a song by American singer-songwriters Lady Gaga and Bruno Mars, released on August 16, 2024."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "intl-tc-adele-someone-like-you",
          "variant": "complete-first-word",
          "prompt": "كمّل عنوان أغنية Adele: «... Like You»",
          "brief": "«Someone Like You» من أشهر أغاني البالاد لأديل من ألبوم 21 (2011)، وتصدرت القوائم العالمية وفازت بجائزة غرامي.",
          "subject": [
            "Someone Like You",
            "Adele"
          ],
          "options": [
            "Someone",
            "Nobody",
            "Anyone",
            "Nothing"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Someone_like_You_(Adele_song)",
              "quote": "\"Someone like You\" is a song recorded by English singer-songwriter Adele for her second studio album, 21 (2011)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "intl-tc-billie-eilish-bad-guy",
          "variant": "complete-first-word",
          "prompt": "كمّل عنوان أغنية Billie Eilish: «... Guy»",
          "brief": "«Bad Guy» هي الأغنية التي أطلقت شهرة بيلي إيليش العالمية عام 2019، وفازت بجائزتي غرامي لتسجيل العام وأغنية العام.",
          "subject": [
            "Bad Guy",
            "Billie Eilish"
          ],
          "options": [
            "Bad",
            "Shy",
            "Cold",
            "Wild"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Bad_Guy_(Billie_Eilish_song)",
              "quote": "\"Bad Guy\" is a song recorded by American singer-songwriter Billie Eilish from her debut studio album, When We All Fall Asleep, Where Do We Go? (2019)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "intl-tc-taylor-swift-love-story",
          "variant": "complete-first-word",
          "prompt": "كمّل عنوان أغنية Taylor Swift: «... Story»",
          "brief": "«Love Story» من أشهر أغاني تايلور سويفت المستوحاة من روميو وجولييت، صدرت في ألبوم Fearless وأُعيد تسجيلها عام 2021.",
          "subject": [
            "Love Story",
            "Taylor Swift"
          ],
          "options": [
            "Love",
            "True",
            "Last",
            "Wild"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Love_Story_(Taylor_Swift_song)",
              "quote": "\"Love Story\" is a song written and recorded by American singer-songwriter Taylor Swift, released as the lead single from her second studio album, Fearless."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "intl-tc-coldplay-viva-la-vida",
          "variant": "complete-first-word",
          "prompt": "كمّل عنوان أغنية Coldplay: «... La Vida»",
          "brief": "«Viva La Vida» من أبرز أغاني فرقة كولدبلاي، تصدرت القوائم في بريطانيا وأمريكا وفازت بجائزة غرامي لأغنية العام 2009.",
          "subject": [
            "Viva La Vida",
            "Coldplay"
          ],
          "options": [
            "Viva",
            "Baila",
            "Canta",
            "Mira"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Viva_la_Vida",
              "quote": "\"Viva la Vida\" is a song by the British rock band Coldplay, written by all members of the band for their fourth studio album, Viva la Vida or Death and All His Friends."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "intl-tc-harry-styles-as-it-was",
          "variant": "complete-first-word",
          "prompt": "كمّل عنوان أغنية Harry Styles: «... It Was»",
          "brief": "«As It Was» أغنية هاري ستايلز من ألبوم Harry's House (2022)، وكانت أكثر أغنية مبيعاً واستماعاً عالمياً في عام 2022.",
          "subject": [
            "As It Was",
            "Harry Styles"
          ],
          "options": [
            "As",
            "How",
            "When",
            "Once"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/As_It_Was",
              "quote": "\"As It Was\" is a song by English singer-songwriter Harry Styles, released on 1 April 2022 as the lead single from his third studio album, Harry's House."
            }
          ],
          "difficulty": "medium"
        },
        {
          "key": "intl-tc-wiz-khalifa-charlie-puth-see-you-again",
          "variant": "complete-first-word",
          "prompt": "كمّل عنوان أغنية Wiz Khalifa & Charlie Puth: «... You Again»",
          "brief": "«See You Again» أغنية فيلم Furious 7 تكريماً للممثل بول ووكر، وتُعد من أكثر الأغاني مشاهدة في تاريخ يوتيوب.",
          "subject": [
            "See You Again",
            "Wiz Khalifa & Charlie Puth"
          ],
          "options": [
            "See",
            "Meet",
            "Find",
            "Hold"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/See_You_Again_(Wiz_Khalifa_song)",
              "quote": "\"See You Again\" is a song by American rapper Wiz Khalifa featuring American singer Charlie Puth, commissioned for the soundtrack of the 2015 film Furious 7."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "intl-tc-lil-nas-x-old-town-road",
          "variant": "complete-first-word",
          "prompt": "كمّل عنوان أغنية Lil Nas X: «... Town Road»",
          "brief": "«Old Town Road» أغنية ليل ناس إكس التي حطمت الرقم القياسي في صدارة Billboard Hot 100 لـ19 أسبوعاً متتالياً عام 2019.",
          "subject": [
            "Old Town Road",
            "Lil Nas X"
          ],
          "options": [
            "Old",
            "Long",
            "Back",
            "West"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Old_Town_Road",
              "quote": "\"Old Town Road\" is a song by American rapper and singer Lil Nas X, which became a viral hit and topped the US Billboard Hot 100 for 19 consecutive weeks."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "intl-tc-michael-jackson-smooth-criminal",
          "variant": "complete-first-word",
          "prompt": "كمّل عنوان أغنية Michael Jackson: «... Criminal»",
          "brief": "«Smooth Criminal» من أبرز أغاني مايكل جاكسون في ألبوم Bad، واشتهرت بحركة الميلان المضاد للجاذبية وعبارة Annie, are you OK?.",
          "subject": [
            "Smooth Criminal",
            "Michael Jackson"
          ],
          "options": [
            "Smooth",
            "Silent",
            "Clever",
            "Gentle"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Smooth_Criminal",
              "quote": "\"Smooth Criminal\" is a song by American singer Michael Jackson from his seventh studio album, Bad (1987)."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "intl-tc-queen-bohemian-rhapsody",
          "variant": "complete-first-word",
          "prompt": "كمّل عنوان أغنية Queen: «... Rhapsody»",
          "brief": "«Bohemian Rhapsody» هي الأغنية الأيقونية لفرقة كوين من تأليف فريدي ميركوري عام 1975، وتُعد من أعظم أغاني الروك في التاريخ.",
          "subject": [
            "Bohemian Rhapsody",
            "Queen"
          ],
          "options": [
            "Bohemian",
            "Midnight",
            "Royal",
            "Golden"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Bohemian_Rhapsody",
              "quote": "\"Bohemian Rhapsody\" is a song by the British rock band Queen, written by Freddie Mercury for the band's 1975 studio album A Night at the Opera."
            }
          ],
          "difficulty": "easy"
        },
        {
          "key": "intl-tc-the-weeknd-save-your-tears",
          "variant": "complete-first-word",
          "prompt": "كمّل عنوان أغنية The Weeknd: «... Your Tears»",
          "brief": "«Save Your Tears» من ألبوم After Hours لذا ويكند، وتصدرت قائمة Billboard Hot 100 وكانت الأغنية الأكثر مبيعاً عالمياً عام 2021.",
          "subject": [
            "Save Your Tears",
            "The Weeknd"
          ],
          "options": [
            "Save",
            "Hide",
            "Wipe",
            "Keep"
          ],
          "readings": [
            {
              "source": "en.wikipedia.org",
              "url": "https://en.wikipedia.org/wiki/Save_Your_Tears",
              "quote": "\"Save Your Tears\" is a song by Canadian singer-songwriter the Weeknd from his fourth studio album, After Hours (2020)."
            }
          ],
          "difficulty": "easy"
        }
      ]
    },
    {
      "familyKey": "release-year",
      "name": "سنة نزول الأغنية",
      "description": "سنة نزول أغنية أو ألبوم مشهور من الأغاني الأجنبية، على مسطرة سنوات. السنة لازم تكون ثابتة ومتفق عليها (أول إصدار، مو إعادة توزيع). بس الأغاني اللي لها ذكرى عند الناس: ضربة موسم أو أغنية مناسبة أو أغنية مسلسل.",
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
      "description": "موضع أغنية مشهورة من الأغاني الأجنبية على خط زمني بين أغنيتين أيقونيتين من نفس السكوب، بدون أي أرقام أو سنوات في السؤال: «وين تقع أغنية [X] بين [أغنية قديمة أيقونية] و[أغنية حديثة أيقونية]؟». المرساتان يعرفهما الكل ومتباعدتان بسنين كثيرة، وأغنية المطلوبة سنة نزولها ثابتة ومتفق عليها (أول إصدار، مو إعادة توزيع) وتقع بينهما بوضوح وبعيد عن منتصف الخط. ممنوع ذكر أي سنة أو رقم، وممنوع صياغة «قبل/بعد مباشرة»، وممنوع مرساتين بينهما أقل من 8 أغاني معروفة (D-134). السؤال: «وين تقع «X» بين «A» و«B»؟». بس الأغاني اللي لها ذكرى عند الناس.",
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
          "key": "et-int-billie-jean-1983",
          "prompt": "وين تقع «Billie Jean» بين «Bohemian Rhapsody» و«Die With A Smile»؟",
          "brief": "صدرت أغنية Billie Jean لمايكل جاكسون عام 1983 بين Bohemian Rhapsody (1975) وDie With A Smile (2024).",
          "subject": [
            "Billie Jean",
            "Michael Jackson"
          ],
          "correctValue": 1983,
          "slider": {
            "mode": "between-anchors",
            "min": 1975,
            "max": 2024,
            "step": 1,
            "leftAnchor": "Bohemian Rhapsody — Queen",
            "rightAnchor": "Die With A Smile — Bruno Mars & Lady Gaga"
          },
          "readings": [
            {
              "source": "en.wikipedia.org",
              "quote": "Queen released Bohemian Rhapsody in 1975."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "Lady Gaga and Bruno Mars released Die With A Smile in 2024."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "Michael Jackson released Billie Jean as a single in 1983."
            }
          ],
          "difficulty": "easy",
          "variant": "between-songs"
        },
        {
          "key": "et-int-rolling-in-the-deep-2010",
          "prompt": "وين تقع «Rolling in the Deep» بين «Bohemian Rhapsody» و«Die With A Smile»؟",
          "brief": "صدرت أغنية Rolling in the Deep لأديل عام 2010 بين Bohemian Rhapsody (1975) وDie With A Smile (2024).",
          "subject": [
            "Rolling in the Deep",
            "Adele"
          ],
          "correctValue": 2010,
          "slider": {
            "mode": "between-anchors",
            "min": 1975,
            "max": 2024,
            "step": 1,
            "leftAnchor": "Bohemian Rhapsody — Queen",
            "rightAnchor": "Die With A Smile — Bruno Mars & Lady Gaga"
          },
          "readings": [
            {
              "source": "en.wikipedia.org",
              "quote": "Queen released Bohemian Rhapsody in 1975."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "Lady Gaga and Bruno Mars released Die With A Smile in 2024."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "Adele released Rolling in the Deep in November 2010."
            }
          ],
          "difficulty": "easy",
          "variant": "between-songs"
        },
        {
          "key": "et-int-despacito-2017",
          "prompt": "وين تقع «Despacito» بين «Bohemian Rhapsody» و«Die With A Smile»؟",
          "brief": "صدرت أغنية Despacito للويس فونسي عام 2017 بين Bohemian Rhapsody (1975) وDie With A Smile (2024).",
          "subject": [
            "Despacito",
            "Luis Fonsi"
          ],
          "correctValue": 2017,
          "slider": {
            "mode": "between-anchors",
            "min": 1975,
            "max": 2024,
            "step": 1,
            "leftAnchor": "Bohemian Rhapsody — Queen",
            "rightAnchor": "Die With A Smile — Bruno Mars & Lady Gaga"
          },
          "readings": [
            {
              "source": "en.wikipedia.org",
              "quote": "Queen released Bohemian Rhapsody in 1975."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "Lady Gaga and Bruno Mars released Die With A Smile in 2024."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "Luis Fonsi released Despacito in January 2017."
            }
          ],
          "difficulty": "easy",
          "variant": "between-songs"
        },
        {
          "key": "et-int-blinding-lights-2019",
          "prompt": "وين تقع «Blinding Lights» بين «Bohemian Rhapsody» و«Die With A Smile»؟",
          "brief": "صدرت أغنية Blinding Lights لذا ويكند عام 2019 بين Bohemian Rhapsody (1975) وDie With A Smile (2024).",
          "subject": [
            "Blinding Lights",
            "The Weeknd"
          ],
          "correctValue": 2019,
          "slider": {
            "mode": "between-anchors",
            "min": 1975,
            "max": 2024,
            "step": 1,
            "leftAnchor": "Bohemian Rhapsody — Queen",
            "rightAnchor": "Die With A Smile — Bruno Mars & Lady Gaga"
          },
          "readings": [
            {
              "source": "en.wikipedia.org",
              "quote": "Queen released Bohemian Rhapsody in 1975."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "Lady Gaga and Bruno Mars released Die With A Smile in 2024."
            },
            {
              "source": "en.wikipedia.org",
              "quote": "The Weeknd released Blinding Lights in November 2019."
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
      "description": "تُعرض صورة أصلية فيها القطعة المطلوبة بالألوان 3 ثوانٍ ثم تتحول أبيض وأسود، ويختار اللاعبون درجة لون قطعة واضحة ومشبّعة على دائرة الألوان 0..360°. الصورة: غلاف ألبوم عالمي أيقوني بلون صارخ، أو إطلالة مشهورة لفنان عالمي (فستان أو بدلة في كليب أو حفلة يعرفها الكل). ممنوع الأسود والأبيض والرمادي والبني الباهت، وممنوع ذكر اسم اللون في السؤال. الصورة يجيبها المحرك، لا رسمة ولا جسم عام، والسؤال يسمّي القطعة في الصورة مثل «تذكّر لون خلفية هذا الغلاف». المحرك يقيس درجة اللون من الصورة المجلوبة (D-134).",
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
          "key": "album-cover",
          "name": "لون الغلاف",
          "brief": "اللون الصارخ الأساسي في غلاف ألبوم عالمي أيقوني (ممنوع الأبيض والأسود)",
          "closestSliderMode": "colour-hue",
          "status": "paused"
        },
        {
          "key": "iconic-outfit",
          "name": "لون الإطلالة",
          "brief": "لون فستان أو بدلة فنان عالمي في كليب أو حفلة مشهورة",
          "closestSliderMode": "colour-hue"
        }
      ],
      "capacity": 80
    },
    {
      "familyKey": "artist-age-career",
      "name": "عمر الفنان ومسيرته",
      "description": "رقم من حياة فنان مشهور يتخمّن على المسطرة (عمر مايكل جاكسون لما نزل «Thriller»، أو كم سنة استمرت فرقة البيتلز). الرقم ثابت وموثّق، ومو عدد مشاهدات أو مبيعات أو متابعين.",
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
      "description": "مقطع شهير من أغنية أجنبية معروفة (مقطع «Bohemian Rhapsody» أو صرخة مايكل جاكسون المميزة)، مدته 3–8 ثوانٍ، ويقلّد اللاعبون نفس البارت بالتسجيل ويحكم الذكاء الاصطناعي الأقرب للحن والنبرة والكلمات (0–100%). البارت لازم يكون أيقوني ومعروف عند الكل (غالبًا الكورس، لأن معاينة الأغنية 30 ثانية من وسطها)، ومو مقطع طويل من الكلمات. المحرك يجيب المقطع بنفسه: يدوّر الأغنية في iTunes، ويسمع المعاينة ويحدد مكان البارت، ويقصّه. بس المقاطع اللي يعرفها الكل، وصوت المغني لحاله وواضح.",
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
      "description": "صورة حقيقية لـفنان أجنبي مشهور، واللاعب يقول اسمه. الصورة بدون أي كتابة تذكر اسمه (لا غلاف ألبوم ولا لافتة حفلة فيها الاسم). الفنانون في السكوب: مايكل جاكسون، مادونا، ليدي غاغا، أديل، ذا ويكند، إد شيران، تايلور سويفت، فرقة كوين، البيتلز، كولدبلاي. بس الفنانين اللي وجههم معروف لأي سعودي، وصورة قريبة وواضحة للوجه.",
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
      "familyKey": "band-photo",
      "name": "وش اسم هالفرقة؟",
      "description": "صورة حقيقية لفرقة أجنبية مشهورة (كوين، البيتلز، كولدبلاي، ABBA، ميامي ساوند ماشين…) بأعضائها، واللاعب يقول اسم الفرقة. الصورة بدون أي كتابة تذكر اسم الفرقة. بس الفرق المشهورة جدًا في السعودية، مثل كوين وABBA وBTS وكولدبلاي.",
      "playerSolve": "اعرف الفرقة من أعضائها أو من شكل صورتها المشهورة.",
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
          "key": "band-group-photo",
          "name": "صورة الفرقة كاملة",
          "brief": "صورة جماعية لأعضاء الفرقة",
          "prompt": "وش اسم هالفرقة؟"
        },
        {
          "key": "band-on-stage",
          "name": "الفرقة على المسرح",
          "brief": "صورة الفرقة في حفلة، بدون لافتة فيها اسمها",
          "prompt": "وش اسم هالفرقة؟"
        }
      ],
      "capacity": 40
    },
    {
      "familyKey": "song-opening",
      "name": "من أول نغمة",
      "description": "أغنية عالمية من فنانين اختارهم المالك، يعرفها المتابع من أول ثواني منها. المحرك يجيب قائمة أغاني حقيقية لهؤلاء الفنانين من المتجر (iTunes)، والنموذج يختار منها بس، والمقطع يُقص من نفس التسجيل (أقصاه 15 ثانية)، والمزاد يحدد كم ثانية تنسمع. قبل المزاد يظهر تلميح واحد بس (الفنان أو سنة الإصدار أو الألبوم أو الحقبة للكلاسيك) وما يكشف اسم الأغنية. الأغاني أربع شرائح: ترند (من 2024)، نجوم الصف الأول (من 2015)، شهرة وسط (من 2015)، وكلاسيك أيقوني (بلا حد سنة، ونصيبه 1% بس لأن الكلاسيكيات مكانها سكوب «زمن الطيبين»، قرار المالك 2026-12-10). التسجيل الأصلي فقط؛ لا ريمكس ولا كوفر ولا لايف. بس الأغاني المشهورة اللي مقدمتها واضحة ومختلفة من أول ثانيتين. ممنوع مقدمة هادية أو كلام أو صوت جمهور.",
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
      "capacity": 200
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
      "description": "بطاقة نصية يرسمها المحرك (D-140): سطر مشهور من أغنية عالمية وكلمة وحدة منه مخفية، واللاعب يكتبها. السؤال `prompt` هو «وش الكلمة الناقصة؟» ويطلع عنوان مثل كل أسئلة القنبلة، والسطر في `cardText` والكلمة المخفية مكتوبة ____ مرة وحدة، والبطاقة ما فيها غير السطر. الحد (D-141): سطر واحد من الأغنية حتى 6 كلمات مع الفراغ، ما يدخل في السطر اللي بعده. الكلمة المخفية كلمة وحدة ما لها بديل يركب على المعنى والقافية والوزن، وما تكون أبدًا من اسم الأغنية. النص من البنك بس، حرفيًا: ممنوع سطر من الذاكرة. والإجابات المقبولة الكلمة كما تنغنّى وكتاباتها (ة/ه، ى/ي، الهمزات)، بلا مرادفات.",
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
          "key": "bohemian-rhapsody-life",
          "variant": "missing-word",
          "brief": "«Bohemian Rhapsody» (Queen). نص البطاقة (cardText) حرفيًا: «Is this the real ____». والجواب «life». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "Bohemian Rhapsody",
            "Queen",
            "كوين"
          ],
          "readings": [
            {
              "source": "loveisbooksandmusic.co.za",
              "url": "https://www.loveisbooksandmusic.co.za/lyrics_queen_bohemianrhapsody.htm",
              "quote": "Is this the real life?"
            },
            {
              "source": "letras.mus.br",
              "url": "https://www.letras.mus.br/queen-paul-rodgers/1637274/",
              "quote": "Is this the real life?"
            }
          ],
          "accepted": [
            "life",
            "لايف"
          ],
          "difficulty": "easy"
        },
        {
          "key": "imagine-dreamer",
          "variant": "missing-word",
          "brief": "«Imagine» (John Lennon). نص البطاقة (cardText) حرفيًا: «You may say I'm a ____». والجواب «dreamer». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "Imagine",
            "John Lennon",
            "جون لينون"
          ],
          "readings": [
            {
              "source": "johnlennon.it",
              "url": "https://www.johnlennon.it/john-lennon-imagine-eng.htm",
              "quote": "You may say I'm a dreamer"
            },
            {
              "source": "allmusicals.com",
              "url": "https://www.allmusicals.com/lyrics/lennon/imagine.htm",
              "quote": "You may say I'm a dreamer"
            }
          ],
          "accepted": [
            "dreamer",
            "دريمر"
          ],
          "difficulty": "easy"
        },
        {
          "key": "billie-jean-son",
          "variant": "missing-word",
          "brief": "«Billie Jean» (Michael Jackson). نص البطاقة (cardText) حرفيًا: «The kid is not my ____». والجواب «son». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "Billie Jean",
            "Michael Jackson",
            "مايكل جاكسون"
          ],
          "readings": [
            {
              "source": "letras.mus.br",
              "url": "https://www.letras.mus.br/michael-jackson/63736/",
              "quote": "But the kid is not my son"
            },
            {
              "source": "lyricsmode.com",
              "url": "https://www.lyricsmode.com/lyrics/m/michael_jackson/billie_jean.html",
              "quote": "But the kid is not my son"
            }
          ],
          "accepted": [
            "son",
            "صن",
            "سن"
          ],
          "difficulty": "easy"
        },
        {
          "key": "rolling-in-the-deep-all",
          "variant": "missing-word",
          "brief": "«Rolling in the Deep» (Adele). نص البطاقة (cardText) حرفيًا: «We could have had it ____». والجواب «all». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "Rolling in the Deep",
            "Adele",
            "أديل"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "url": "https://www.youtube.com/watch?v=AIYpdjQVidc",
              "quote": "We could have had it all"
            },
            {
              "source": "lyricsear.ch",
              "url": "https://lyricsear.ch/lyrics/adele/rolling-in-the-deep",
              "quote": "We could have had it all"
            }
          ],
          "accepted": [
            "all",
            "أول"
          ],
          "difficulty": "easy"
        },
        {
          "key": "viva-la-vida-world",
          "variant": "missing-word",
          "brief": "«Viva La Vida» (Coldplay). نص البطاقة (cardText) حرفيًا: «I used to rule the ____». والجواب «world». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "Viva La Vida",
            "Coldplay",
            "كولدبلاي"
          ],
          "readings": [
            {
              "source": "scribd.com",
              "url": "https://www.scribd.com/document/723876037/Coldplay-viva-la-vida-lyrics",
              "quote": "I used to rule the world"
            },
            {
              "source": "letras.mus.br",
              "url": "https://www.letras.mus.br/coldplay/1253930/",
              "quote": "I used to rule the world"
            }
          ],
          "accepted": [
            "world",
            "وورلد",
            "ورلد"
          ],
          "difficulty": "medium"
        },
        {
          "key": "int-smile-ending",
          "variant": "missing-word",
          "cardText": "If the world was ____",
          "brief": "«Die With A Smile» (Lady Gaga & Bruno Mars). نص البطاقة (cardText) حرفيًا: «If the world was ____». والجواب «ending». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "Die With A Smile",
            "Lady Gaga",
            "Bruno Mars"
          ],
          "readings": [
            {
              "source": "karaoketexty.cz",
              "quote": "If the world was ending, I'd wanna be next to you"
            },
            {
              "source": "youtube.com",
              "quote": "If the world was ending — Lady Gaga & Bruno Mars"
            }
          ],
          "accepted": [
            "ending"
          ],
          "difficulty": "easy"
        },
        {
          "key": "int-birds-together",
          "variant": "missing-word",
          "cardText": "we should stick ____",
          "brief": "«Birds of a Feather» (Billie Eilish). نص البطاقة (cardText) حرفيًا: «we should stick ____». والجواب «together». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "Birds of a Feather",
            "Billie Eilish"
          ],
          "readings": [
            {
              "source": "zolex.dk",
              "quote": "Birds of a feather, we should stick together"
            },
            {
              "source": "youtube.com",
              "quote": "Birds of a feather, we should stick together — Billie Eilish"
            }
          ],
          "accepted": [
            "together"
          ],
          "difficulty": "easy"
        },
        {
          "key": "int-espresso-nintendo",
          "variant": "missing-word",
          "cardText": "Switch it up like ____",
          "brief": "«Espresso» (Sabrina Carpenter). نص البطاقة (cardText) حرفيًا: «Switch it up like ____». والجواب «Nintendo». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "Espresso",
            "Sabrina Carpenter"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "Switch it up like Nintendo"
            },
            {
              "source": "genius.com",
              "quote": "Switch it up like Nintendo — Sabrina Carpenter (Espresso)"
            }
          ],
          "accepted": [
            "Nintendo",
            "نينتندو"
          ],
          "difficulty": "easy"
        },
        {
          "key": "int-bohemian-fantasy",
          "variant": "missing-word",
          "cardText": "Is this just ____",
          "brief": "«Bohemian Rhapsody» (Queen). نص البطاقة (cardText) حرفيًا: «Is this just ____». والجواب «fantasy». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "Bohemian Rhapsody",
            "Queen"
          ],
          "readings": [
            {
              "source": "songfacts.com",
              "quote": "Is this the real life? Is this just fantasy?"
            },
            {
              "source": "youtube.com",
              "quote": "Is this just fantasy — Queen (Bohemian Rhapsody)"
            }
          ],
          "accepted": [
            "fantasy"
          ],
          "difficulty": "easy"
        },
        {
          "key": "int-eminem-spaghetti",
          "variant": "missing-word",
          "cardText": "knees weak, arms are ____",
          "brief": "«Lose Yourself» (Eminem). نص البطاقة (cardText) حرفيًا: «knees weak, arms are ____». والجواب «heavy». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "Lose Yourself",
            "Eminem"
          ],
          "readings": [
            {
              "source": "genius.com",
              "quote": "His palms are sweaty, knees weak, arms are heavy"
            },
            {
              "source": "youtube.com",
              "quote": "knees weak, arms are heavy — Eminem (Lose Yourself)"
            }
          ],
          "accepted": [
            "heavy"
          ],
          "difficulty": "easy"
        }
      ],
      "capacity": 5
    },
    {
      "familyKey": "lyric-to-song",
      "name": "اسم الأغنية أو الفنان",
      "description": "بطاقة نصية يرسمها المحرك (D-140): 4 كلمات أو أقل مشهورة من أغنية عالمية، واللاعب يكتب الاسم. السؤال `prompt` هو «وش اسم الأغنية؟» ويطلع عنوان، والكلمات في `cardText` بلا علامات تنصيص ولا سؤال، والبطاقة ما فيها غيرها. الحد (D-141): 4 كلمات معروضة، وما فيها الاسم ولا أي إجابة مقبولة. النص من البنك بس، حرفيًا: ممنوع كلمات من الذاكرة. والإجابات المقبولة الاسم كما يكتبه الجمهور وكتاباته المنتشرة والاسم اللاتيني لو معروف (D-102، D-124).",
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
          "key": "hotel-california-lovely-place",
          "variant": "name-the-song",
          "brief": "«Hotel California» (Eagles). نص البطاقة (cardText) حرفيًا: «Such a lovely place». والجواب «Hotel California». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "Hotel California",
            "Eagles",
            "إيغلز"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "url": "https://www.youtube.com/watch?v=8Ea83jemnXI",
              "quote": "Such a lovely place (Such a lovely place)"
            },
            {
              "source": "letras.mus.br",
              "url": "https://www.letras.mus.br/the-eagles/63266/",
              "quote": "Such a lovely place"
            }
          ],
          "accepted": [
            "Hotel California",
            "هوتيل كاليفورنيا",
            "فندق كاليفورنيا"
          ],
          "difficulty": "medium"
        },
        {
          "key": "hey-jude-sad-song",
          "variant": "name-the-song",
          "brief": "«Hey Jude» (The Beatles). نص البطاقة (cardText) حرفيًا: «Take a sad song». والجواب «Hey Jude». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "Hey Jude",
            "The Beatles",
            "البيتلز"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "url": "https://www.youtube.com/watch?v=E5nFPKQ1d4I",
              "quote": "Take a sad song and make it better"
            },
            {
              "source": "tabs.ultimate-guitar.com",
              "url": "https://tabs.ultimate-guitar.com/tab/the-beatles/hey-jude-chords-1061739",
              "quote": "Take a sad song and make it better"
            }
          ],
          "accepted": [
            "Hey Jude",
            "هي جود",
            "هاي جود"
          ],
          "difficulty": "medium"
        },
        {
          "key": "shake-it-off-haters",
          "variant": "name-the-song",
          "brief": "«Shake It Off» (Taylor Swift). نص البطاقة (cardText) حرفيًا: «Haters gonna hate». والجواب «Shake It Off». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "Shake It Off",
            "Taylor Swift",
            "تايلور سويفت"
          ],
          "readings": [
            {
              "source": "stlyrics.org",
              "url": "https://stlyrics.org/lyrics/taylorswifttheerastour/shakeitoff.htm",
              "quote": "And the haters gonna hate, hate, hate, hate, hate"
            },
            {
              "source": "letras.mus.br",
              "url": "https://www.letras.mus.br/taylor-swift/shake-it-off/",
              "quote": "And the haters gonna hate, hate, hate, hate, hate"
            }
          ],
          "accepted": [
            "Shake It Off",
            "شيك إت أوف"
          ],
          "difficulty": "easy"
        },
        {
          "key": "espresso-working-late",
          "variant": "name-the-song",
          "brief": "«Espresso» (Sabrina Carpenter). نص البطاقة (cardText) حرفيًا: «I'm working late». والجواب «Espresso». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "Espresso",
            "Sabrina Carpenter",
            "سابرينا كاربنتر"
          ],
          "readings": [
            {
              "source": "letras.mus.br",
              "url": "https://www.letras.mus.br/sabrina-carpenter/espresso/",
              "quote": "I'm working late 'cause I'm a singer"
            },
            {
              "source": "vagalume.com.br",
              "url": "https://www.vagalume.com.br/sabrina-carpenter/espresso.html",
              "quote": "I'm working late 'cause I'm a singer"
            }
          ],
          "accepted": [
            "Espresso",
            "إسبريسو"
          ],
          "difficulty": "easy"
        },
        {
          "key": "thriller-close-to-midnight",
          "variant": "name-the-song",
          "brief": "«Thriller» (Michael Jackson). نص البطاقة (cardText) حرفيًا: «It's close to midnight». والجواب «Thriller». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "Thriller",
            "Michael Jackson",
            "مايكل جاكسون"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "url": "https://www.youtube.com/watch?v=DRMZ5ydfFN0",
              "quote": "It's close to midnight"
            },
            {
              "source": "letras.mus.br",
              "url": "https://www.letras.mus.br/michael-jackson/295689/",
              "quote": "It's close to midnight"
            }
          ],
          "accepted": [
            "Thriller",
            "ثريلر"
          ],
          "difficulty": "medium"
        },
        {
          "key": "int-adele-california",
          "variant": "name-the-song",
          "cardText": "can you hear me?",
          "brief": "«Hello» (Adele). نص البطاقة (cardText) حرفيًا: «can you hear me?». والجواب «Hello». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "Hello",
            "Adele"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "Hello, can you hear me? I'm in California dreaming"
            },
            {
              "source": "genius.com",
              "quote": "Hello, can you hear me? — Adele"
            }
          ],
          "accepted": [
            "Hello",
            "هيلو",
            "هلو"
          ],
          "difficulty": "easy"
        },
        {
          "key": "int-sheeran-bar",
          "variant": "name-the-song",
          "cardText": "find a lover",
          "brief": "«Shape of You» (Ed Sheeran). نص البطاقة (cardText) حرفيًا: «find a lover». والجواب «Shape of You». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "Shape of You",
            "Ed Sheeran"
          ],
          "readings": [
            {
              "source": "ultimate-guitar.com",
              "quote": "The club isn't the best place to find a lover"
            },
            {
              "source": "youtube.com",
              "quote": "The club isn't the best place to find a lover — Ed Sheeran"
            }
          ],
          "accepted": [
            "Shape of You",
            "شيب اوف يو"
          ],
          "difficulty": "easy"
        },
        {
          "key": "int-benson-please-stay",
          "variant": "name-the-song",
          "cardText": "Please stay, I need",
          "brief": "«Beautiful Things» (Benson Boone). نص البطاقة (cardText) حرفيًا: «Please stay, I need». والجواب «Beautiful Things». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "Beautiful Things",
            "Benson Boone"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "Please stay, I want you, I need you, oh, God"
            },
            {
              "source": "genius.com",
              "quote": "I want you, I need you, oh God — Benson Boone (Beautiful Things)"
            }
          ],
          "accepted": [
            "Beautiful Things",
            "بيوتيفول ثينقز"
          ],
          "difficulty": "easy"
        },
        {
          "key": "int-weeknd-drowning",
          "variant": "name-the-song",
          "cardText": "drowning in the night",
          "brief": "«Blinding Lights» (The Weeknd). نص البطاقة (cardText) حرفيًا: «drowning in the night». والجواب «Blinding Lights». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "Blinding Lights",
            "The Weeknd"
          ],
          "readings": [
            {
              "source": "youtube.com",
              "quote": "I said, ooh, I'm drowning in the night"
            },
            {
              "source": "genius.com",
              "quote": "I'm drowning in the night — The Weeknd (Blinding Lights)"
            }
          ],
          "accepted": [
            "Blinding Lights",
            "بلايندنق لايتس"
          ],
          "difficulty": "easy"
        },
        {
          "key": "int-billie-bloody-nose",
          "variant": "name-the-song",
          "cardText": "White shirt, now red",
          "brief": "«bad guy» (Billie Eilish). نص البطاقة (cardText) حرفيًا: «White shirt, now red». والجواب «bad guy». النص متحقق من مصدرين (readings)، فلا يتغير ولا حرف منه.",
          "subject": [
            "bad guy",
            "Billie Eilish"
          ],
          "readings": [
            {
              "source": "genius.com",
              "quote": "White shirt, now red, my bloody nose"
            },
            {
              "source": "youtube.com",
              "quote": "White shirt, now red, my bloody nose — Billie Eilish (bad guy)"
            }
          ],
          "accepted": [
            "bad guy",
            "باد قاي"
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
          "capacity": 12,
          "prompt": "وش الأغنية؟"
        }
      ],
      "capacity": 12
    },
    {
      "familyKey": "song-film",
      "name": "أغنية أي فيلم؟",
      "description": "أغنية مشهورة طلعت في فيلم، واللاعب يختار الفيلم. الأغنية تشتغل مع السؤال. السؤال وجوابه من bank بالحرف (content-sources/music/international-music/song-film.json).",
      "playerSolve": "الأغنية ترجّع لك المشهد.",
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
          "key": "song-film",
          "name": "أغنية أي فيلم؟",
          "brief": "The film a famous song was sung in or made for.",
          "evidenceType": "audio",
          "capacity": 24
        }
      ],
      "capacity": 24,
      "bank": [
        {
          "key": "international-music-song-film-see-you-again",
          "variant": "song-film",
          "difficulty": "easy",
          "brief": "«See You Again» لـWiz Khalifa هي أغنية فيلم «Furious 7».",
          "subject": [
            "See You Again",
            "Wiz Khalifa"
          ],
          "prompt": "«See You Again» أغنية أي فيلم؟",
          "options": [
            "Furious 7",
            "Need for Speed",
            "Baby Driver",
            "Gone in 60 Seconds"
          ],
          "reasons": [
            "فيلم سيارات من نفس الفترة",
            "فيلم سيارات مشهور بأغانيه",
            "فيلم سيارات معروف"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/See_You_Again",
              "quote": "commissioned for the soundtrack of the 2015 film Furious 7 as a tribute to Fast & Furious actor Paul Walker"
            }
          ],
          "song": {
            "trackId": 966411602,
            "title": "See You Again",
            "singer": "Wiz Khalifa"
          }
        },
        {
          "key": "international-music-song-film-my-heart-will-go-on",
          "variant": "song-film",
          "difficulty": "easy",
          "brief": "«My Heart Will Go On» لـCeline Dion هي أغنية فيلم «Titanic».",
          "subject": [
            "My Heart Will Go On",
            "Celine Dion"
          ],
          "prompt": "«My Heart Will Go On» أغنية أي فيلم؟",
          "options": [
            "Titanic",
            "Pearl Harbor",
            "Ghost",
            "The Notebook"
          ],
          "reasons": [
            "قصة حب وسط كارثة",
            "فيلم رومانسي بأغنية مشهورة",
            "فيلم رومانسي مشهور"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/My_Heart_Will_Go_On",
              "quote": "recorded by the Canadian singer Celine Dion as the theme for the 1997 film Titanic"
            }
          ],
          "song": {
            "trackId": 479204873,
            "title": "My Heart Will Go On",
            "singer": "Celine Dion"
          }
        },
        {
          "key": "international-music-song-film-eye-of-the-tiger",
          "variant": "song-film",
          "difficulty": "medium",
          "brief": "«Eye of the Tiger» لـSurvivor هي أغنية فيلم «Rocky III».",
          "subject": [
            "Eye of the Tiger",
            "Survivor"
          ],
          "prompt": "«Eye of the Tiger» أغنية أي فيلم؟",
          "options": [
            "Rocky III",
            "Raging Bull",
            "The Karate Kid",
            "Bloodsport"
          ],
          "reasons": [
            "فيلم ملاكمة مشهور",
            "فيلم قتال من الثمانينات",
            "فيلم قتال من الثمانينات"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Eye_of_the_Tiger",
              "quote": "as the theme song for the 1982 film Rocky III"
            }
          ],
          "song": {
            "trackId": 254685026,
            "title": "Eye of the Tiger",
            "singer": "Survivor"
          }
        },
        {
          "key": "international-music-song-film-lose-yourself",
          "variant": "song-film",
          "difficulty": "easy",
          "brief": "«Lose Yourself» لـEminem هي أغنية فيلم «8 Mile».",
          "subject": [
            "Lose Yourself",
            "Eminem"
          ],
          "prompt": "«Lose Yourself» أغنية أي فيلم؟",
          "options": [
            "8 Mile",
            "Creed",
            "Straight Outta Compton",
            "Southpaw"
          ],
          "reasons": [
            "فيلم تحدي بأغاني راب",
            "فيلم عن الراب",
            "فيلم ملاكمة غنى فيه Eminem"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Lose_Yourself",
              "quote": "from the soundtrack to the 2002 film 8 Mile"
            }
          ],
          "song": {
            "trackId": 1440903439,
            "title": "Lose Yourself",
            "singer": "Eminem"
          }
        },
        {
          "key": "international-music-song-film-shallow",
          "variant": "song-film",
          "difficulty": "easy",
          "brief": "«Shallow» لـLady Gaga هي أغنية فيلم «A Star Is Born».",
          "subject": [
            "Shallow",
            "Lady Gaga"
          ],
          "prompt": "«Shallow» أغنية أي فيلم؟",
          "options": [
            "A Star Is Born",
            "La La Land",
            "House of Gucci",
            "Burlesque"
          ],
          "reasons": [
            "فيلم موسيقي من نفس الفترة",
            "فيلم ثاني مثلت فيه Lady Gaga",
            "فيلم بطلته مغنية"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Shallow_(Lady_Gaga_and_Bradley_Cooper_song)",
              "quote": "lead single from the soundtrack to the 2018 musical romantic drama film A Star Is Born"
            }
          ],
          "song": {
            "trackId": 1434371887,
            "title": "Shallow",
            "singer": "Lady Gaga"
          }
        },
        {
          "key": "international-music-song-film-i-will-always-love-you",
          "variant": "song-film",
          "difficulty": "medium",
          "brief": "«I Will Always Love You» لـWhitney Houston هي أغنية فيلم «The Bodyguard».",
          "subject": [
            "I Will Always Love You",
            "Whitney Houston"
          ],
          "prompt": "«I Will Always Love You» أغنية أي فيلم؟",
          "options": [
            "The Bodyguard",
            "Pretty Woman",
            "Dirty Dancing",
            "Waiting to Exhale"
          ],
          "reasons": [
            "فيلم رومانسي من التسعينات",
            "فيلم رومانسي مشهور بأغانيه",
            "فيلم ثاني مثلت فيه Whitney Houston"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/I_Will_Always_Love_You",
              "quote": "Whitney Houston recorded a pop-ballad arrangement of the song for the 1992 film The Bodyguard"
            }
          ],
          "song": {
            "trackId": 388151901,
            "title": "I Will Always Love You",
            "singer": "Whitney Houston"
          }
        },
        {
          "key": "international-music-song-film-gangstas-paradise",
          "variant": "song-film",
          "difficulty": "medium",
          "brief": "«Gangsta's Paradise» لـCoolio هي أغنية فيلم «Dangerous Minds».",
          "subject": [
            "Gangsta's Paradise",
            "Coolio"
          ],
          "prompt": "«Gangsta's Paradise» أغنية أي فيلم؟",
          "options": [
            "Dangerous Minds",
            "Bad Boys",
            "Dead Poets Society",
            "Menace II Society"
          ],
          "reasons": [
            "فيلم من نفس السنة",
            "فيلم عن معلم وطلابه",
            "فيلم عصابات من التسعينات"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Gangsta%27s_Paradise",
              "quote": "soundtrack to the film of Dangerous Minds starring Michelle Pfeiffer"
            }
          ],
          "song": {
            "trackId": 1604646670,
            "title": "Gangsta's Paradise",
            "singer": "Coolio"
          }
        },
        {
          "key": "international-music-song-film-sunflower",
          "variant": "song-film",
          "difficulty": "easy",
          "brief": "«Sunflower» لـPost Malone هي أغنية فيلم «Spider-Man: Into the Spider-Verse».",
          "subject": [
            "Sunflower",
            "Post Malone"
          ],
          "prompt": "«Sunflower» أغنية أي فيلم؟",
          "options": [
            "Spider-Man: Into the Spider-Verse",
            "Venom",
            "The Amazing Spider-Man 2",
            "Big Hero 6"
          ],
          "reasons": [
            "فيلم من عالم سبايدرمان بنفس السنة",
            "فيلم سبايدرمان ثاني",
            "فيلم أبطال كرتوني"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Sunflower_(Post_Malone_and_Swae_Lee_song)",
              "quote": "as a single from the soundtrack to the 2018 animated film Spider-Man: Into the Spider-Verse"
            }
          ],
          "song": {
            "trackId": 1445949267,
            "title": "Sunflower",
            "singer": "Post Malone"
          }
        },
        {
          "key": "international-music-song-film-what-was-i-made-for",
          "variant": "song-film",
          "difficulty": "easy",
          "brief": "«What Was I Made For?» لـBillie Eilish هي أغنية فيلم «Barbie».",
          "subject": [
            "What Was I Made For?",
            "Billie Eilish"
          ],
          "prompt": "«What Was I Made For?» أغنية أي فيلم؟",
          "options": [
            "Barbie",
            "Wicked",
            "Turning Red",
            "No Time to Die"
          ],
          "reasons": [
            "فيلم وردي بأغاني كثيرة",
            "فيلم شاركت Billie Eilish في أغانيه",
            "فيلم ثاني غنت له Billie Eilish"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/What_Was_I_Made_For%3F",
              "quote": "as the fifth single from the soundtrack to the fantasy comedy film Barbie (2023)"
            }
          ],
          "song": {
            "trackId": 1689239800,
            "title": "What Was I Made For?",
            "singer": "Billie Eilish"
          }
        },
        {
          "key": "international-music-song-film-happy",
          "variant": "song-film",
          "difficulty": "medium",
          "brief": "«Happy» لـPharrell Williams هي أغنية فيلم «Despicable Me 2».",
          "subject": [
            "Happy",
            "Pharrell Williams"
          ],
          "prompt": "«Happy» أغنية أي فيلم؟",
          "options": [
            "Despicable Me 2",
            "The Lego Movie",
            "Sing",
            "Hotel Transylvania"
          ],
          "reasons": [
            "فيلم كرتون بأغنية مرحة",
            "فيلم كرتون غنائي",
            "فيلم كرتون من نفس الفترة"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Happy_(Pharrell_Williams_song)",
              "quote": "the only single from the soundtrack album for the film Despicable Me 2 (2013)"
            }
          ],
          "song": {
            "trackId": 863835363,
            "title": "Happy",
            "singer": "Pharrell Williams"
          }
        },
        {
          "key": "international-music-song-film-lose-my-mind",
          "variant": "song-film",
          "difficulty": "medium",
          "brief": "«Lose My Mind» لـDon Toliver هي أغنية فيلم «F1».",
          "subject": [
            "Lose My Mind",
            "Don Toliver"
          ],
          "prompt": "«Lose My Mind» أغنية أي فيلم؟",
          "options": [
            "F1",
            "Rush",
            "Ford v Ferrari",
            "Gran Turismo"
          ],
          "reasons": [
            "فيلم عن الفورمولا 1",
            "فيلم سباقات مشهور",
            "فيلم سباقات قريب"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Lose_My_Mind_(Don_Toliver_song)",
              "quote": "as the lead single from the soundtrack album of the film F1"
            }
          ],
          "song": {
            "trackId": 1810796700,
            "title": "Lose My Mind",
            "singer": "Don Toliver"
          }
        },
        {
          "key": "international-music-song-film-i-dont-want-to-miss-a-thing",
          "variant": "song-film",
          "difficulty": "medium",
          "brief": "«I Don't Want to Miss a Thing» لـAerosmith هي أغنية فيلم «Armageddon».",
          "subject": [
            "I Don't Want to Miss a Thing",
            "Aerosmith"
          ],
          "prompt": "«I Don't Want to Miss a Thing» أغنية أي فيلم؟",
          "options": [
            "Armageddon",
            "Deep Impact",
            "Independence Day",
            "Con Air"
          ],
          "reasons": [
            "فيلم نيزك من نفس السنة",
            "فيلم إنقاذ الأرض من التسعينات",
            "فيلم أكشن من التسعينات بأغنية رومانسية"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/I_Don%27t_Want_to_Miss_a_Thing",
              "quote": "served as the theme song for the 1998 science fiction disaster film Armageddon"
            }
          ],
          "song": {
            "trackId": 217271368,
            "title": "I Don't Want to Miss a Thing",
            "singer": "Aerosmith"
          }
        },
        {
          "key": "international-music-song-film-hold-my-hand",
          "variant": "song-film",
          "difficulty": "medium",
          "brief": "«Hold My Hand» لـLady Gaga هي أغنية فيلم «Top Gun: Maverick».",
          "subject": [
            "Hold My Hand",
            "Lady Gaga"
          ],
          "prompt": "«Hold My Hand» أغنية أي فيلم؟",
          "options": [
            "Top Gun: Maverick",
            "Mission: Impossible – Fallout",
            "House of Gucci",
            "Joker: Folie à Deux"
          ],
          "reasons": [
            "فيلم ثاني لـTom Cruise",
            "فيلم مثلت فيه Lady Gaga",
            "فيلم غنت فيه Lady Gaga"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Hold_My_Hand_(Lady_Gaga_song)",
              "quote": "lead single for the movie soundtrack of Top Gun: Maverick (2022)"
            }
          ],
          "song": {
            "trackId": 1621817905,
            "title": "Hold My Hand",
            "singer": "Lady Gaga"
          }
        },
        {
          "key": "international-music-song-film-golden",
          "variant": "song-film",
          "difficulty": "easy",
          "brief": "«Golden» لـHUNTR/X هي أغنية فيلم «KPop Demon Hunters».",
          "subject": [
            "Golden",
            "HUNTR/X"
          ],
          "prompt": "«Golden» أغنية أي فيلم؟",
          "options": [
            "KPop Demon Hunters",
            "Elio",
            "The Mitchells vs. the Machines",
            "Trolls Band Together"
          ],
          "reasons": [
            "فيلم كرتون من نفس السنة",
            "فيلم كرتون من نفس الاستديو",
            "فيلم كرتون فيه فرقة غنائية"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Golden_(Huntrix_song)",
              "quote": "Huntrix in the 2025 animated musical urban fantasy film KPop Demon Hunters"
            }
          ],
          "song": {
            "trackId": 1820264150,
            "title": "Golden",
            "singer": "HUNTR/X"
          }
        },
        {
          "key": "international-music-song-film-cant-stop-the-feeling",
          "variant": "song-film",
          "difficulty": "easy",
          "brief": "«Can't Stop the Feeling» لـJustin Timberlake هي أغنية فيلم «Trolls».",
          "subject": [
            "Can't Stop the Feeling",
            "Justin Timberlake"
          ],
          "prompt": "«Can't Stop the Feeling» أغنية أي فيلم؟",
          "options": [
            "Trolls",
            "Shrek the Third",
            "Sing",
            "Minions"
          ],
          "reasons": [
            "فيلم كرتون بصوت Justin Timberlake",
            "فيلم كرتون غنائي من نفس السنة",
            "فيلم كرتون مرح من نفس الفترة"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Can%27t_Stop_the_Feeling!",
              "quote": "as the lead single of the soundtrack to the film Trolls (2016)"
            }
          ],
          "song": {
            "trackId": 1154239184,
            "title": "Can't Stop the Feeling",
            "singer": "Justin Timberlake"
          }
        },
        {
          "key": "international-music-song-film-try-everything",
          "variant": "song-film",
          "difficulty": "medium",
          "brief": "«Try Everything» لـShakira هي أغنية فيلم «Zootopia».",
          "subject": [
            "Try Everything",
            "Shakira"
          ],
          "prompt": "«Try Everything» أغنية أي فيلم؟",
          "options": [
            "Zootopia",
            "Madagascar",
            "Rio",
            "The Secret Life of Pets"
          ],
          "reasons": [
            "فيلم كرتون أبطاله حيوانات",
            "فيلم كرتون بأغاني لاتينية",
            "فيلم حيوانات من نفس السنة"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Try_Everything",
              "quote": "recorded by Colombian singer Shakira for the 2016 Walt Disney Animation Studios film Zootopia"
            }
          ],
          "song": {
            "trackId": 1440667007,
            "title": "Try Everything",
            "singer": "Shakira"
          }
        },
        {
          "key": "international-music-song-film-how-far-ill-go",
          "variant": "song-film",
          "difficulty": "easy",
          "brief": "«How Far I'll Go» لـAuliʻi Cravalho هي أغنية فيلم «Moana».",
          "subject": [
            "How Far I'll Go",
            "Auliʻi Cravalho"
          ],
          "prompt": "«How Far I'll Go» أغنية أي فيلم؟",
          "options": [
            "Moana",
            "Frozen",
            "Brave",
            "Tangled"
          ],
          "reasons": [
            "فيلم أميرات بأغنية حلم مشهورة",
            "فيلم أميرة شجاعة",
            "فيلم أميرة تحلم تطلع"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/How_Far_I%27ll_Go",
              "quote": "two musical numbers from Disney's 2016 animated musical feature film Moana"
            }
          ],
          "song": {
            "trackId": 1440635266,
            "title": "How Far I'll Go",
            "singer": "Auliʻi Cravalho"
          }
        },
        {
          "key": "international-music-song-film-remember-me",
          "variant": "song-film",
          "difficulty": "medium",
          "brief": "«Remember Me» لـBenjamin Bratt هي أغنية فيلم «Coco».",
          "subject": [
            "Remember Me",
            "Benjamin Bratt"
          ],
          "prompt": "«Remember Me» أغنية أي فيلم؟",
          "options": [
            "Coco",
            "Encanto",
            "Soul",
            "The Book of Life"
          ],
          "reasons": [
            "فيلم عائلة لاتينية بأغاني",
            "فيلم Pixar عن الموسيقى",
            "فيلم كرتون مكسيكي قريب"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Remember_Me_(Coco_song)",
              "quote": "is a song from the 2017 animated Disney/Pixar film Coco"
            }
          ],
          "song": {
            "trackId": 1440671244,
            "title": "Remember Me",
            "singer": "Benjamin Bratt"
          }
        },
        {
          "key": "international-music-song-film-jai-ho",
          "variant": "song-film",
          "difficulty": "medium",
          "brief": "«Jai Ho» لـA. R. Rahman هي أغنية فيلم «Slumdog Millionaire».",
          "subject": [
            "Jai Ho",
            "A. R. Rahman"
          ],
          "prompt": "«Jai Ho» أغنية أي فيلم؟",
          "options": [
            "Slumdog Millionaire",
            "3 Idiots",
            "Lagaan",
            "Life of Pi"
          ],
          "reasons": [
            "فيلم هندي مشهور من نفس الفترة",
            "فيلم هندي لحّن أغانيه A. R. Rahman",
            "فيلم عالمي بطله هندي"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Jai_Ho_(song)",
              "quote": "is a song composed by A.R. Rahman for the 2008 film Slumdog Millionaire"
            }
          ],
          "song": {
            "trackId": 1159292108,
            "title": "Jai Ho",
            "singer": "A. R. Rahman"
          }
        },
        {
          "key": "international-music-song-film-young-and-beautiful",
          "variant": "song-film",
          "difficulty": "hard",
          "brief": "«Young and Beautiful» لـLana Del Rey هي أغنية فيلم «The Great Gatsby».",
          "subject": [
            "Young and Beautiful",
            "Lana Del Rey"
          ],
          "prompt": "«Young and Beautiful» أغنية أي فيلم؟",
          "options": [
            "The Great Gatsby",
            "Moulin Rouge!",
            "Maleficent",
            "Romeo + Juliet"
          ],
          "reasons": [
            "فيلم فخم لنفس المخرج",
            "فيلم ثاني غنت له Lana Del Rey",
            "فيلم ثاني لـLeonardo DiCaprio"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Young_and_Beautiful_(Lana_Del_Rey_song)",
              "quote": "used for the soundtrack to the drama film The Great Gatsby"
            }
          ],
          "song": {
            "trackId": 1440857081,
            "title": "Young and Beautiful",
            "singer": "Lana Del Rey"
          }
        },
        {
          "key": "international-music-song-film-city-of-stars",
          "variant": "song-film",
          "difficulty": "medium",
          "brief": "«City of Stars» لـRyan Gosling هي أغنية فيلم «La La Land».",
          "subject": [
            "City of Stars",
            "Ryan Gosling"
          ],
          "prompt": "«City of Stars» أغنية أي فيلم؟",
          "options": [
            "La La Land",
            "The Greatest Showman",
            "Chicago",
            "Begin Again"
          ],
          "reasons": [
            "فيلم غنائي من نفس الفترة",
            "فيلم غنائي مشهور",
            "فيلم رومانسي عن الموسيقى"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/City_of_Stars",
              "quote": "performed by Ryan Gosling and Emma Stone in the Damien Chazelle directed film La La Land (2016)"
            }
          ],
          "song": {
            "trackId": 1440864026,
            "title": "City of Stars",
            "singer": "Ryan Gosling"
          }
        },
        {
          "key": "international-music-song-film-rewrite-the-stars",
          "variant": "song-film",
          "difficulty": "medium",
          "brief": "«Rewrite the Stars» لـZac Efron هي أغنية فيلم «The Greatest Showman».",
          "subject": [
            "Rewrite the Stars",
            "Zac Efron"
          ],
          "prompt": "«Rewrite the Stars» أغنية أي فيلم؟",
          "options": [
            "The Greatest Showman",
            "La La Land",
            "High School Musical",
            "Hairspray"
          ],
          "reasons": [
            "فيلم غنائي عن النجوم",
            "فيلم غنائي ثاني لـZac Efron",
            "فيلم غنائي ثاني لـZac Efron"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Rewrite_the_Stars",
              "quote": "performed by Zac Efron and Zendaya for the film The Greatest Showman (2017)"
            }
          ],
          "song": {
            "trackId": 1299856917,
            "title": "Rewrite the Stars",
            "singer": "Zac Efron"
          }
        },
        {
          "key": "international-music-song-film-we-dont-talk-about-bruno",
          "variant": "song-film",
          "difficulty": "easy",
          "brief": "«We Don't Talk About Bruno» لـCarolina Gaitán هي أغنية فيلم «Encanto».",
          "subject": [
            "We Don't Talk About Bruno",
            "Carolina Gaitán"
          ],
          "prompt": "«We Don't Talk About Bruno» أغنية أي فيلم؟",
          "options": [
            "Encanto",
            "Coco",
            "Luca",
            "Moana"
          ],
          "reasons": [
            "فيلم عائلة لاتينية بأغاني",
            "فيلم كرتون من نفس السنة",
            "فيلم Disney بأغاني مشهورة"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/We_Don%27t_Talk_About_Bruno",
              "quote": "is a song from Disney's 2021 animated musical film Encanto"
            }
          ],
          "song": {
            "trackId": 1594677760,
            "title": "We Don't Talk About Bruno",
            "singer": "Carolina Gaitán"
          }
        },
        {
          "key": "international-music-song-film-lift-me-up",
          "variant": "song-film",
          "difficulty": "medium",
          "brief": "«Lift Me Up» لـRihanna هي أغنية فيلم «Black Panther: Wakanda Forever».",
          "subject": [
            "Lift Me Up",
            "Rihanna"
          ],
          "prompt": "«Lift Me Up» أغنية أي فيلم؟",
          "options": [
            "Black Panther: Wakanda Forever",
            "Thor: Love and Thunder",
            "Eternals",
            "Avengers: Endgame"
          ],
          "reasons": [
            "فيلم Marvel من نفس السنة",
            "فيلم Marvel قريب منه",
            "فيلم Marvel حزين ومشهور"
          ],
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Lift_Me_Up_(Rihanna_song)",
              "quote": "lead single from the soundtrack album of the 2022 superhero film Black Panther: Wakanda Forever"
            }
          ],
          "song": {
            "trackId": 1653546259,
            "title": "Lift Me Up",
            "singer": "Rihanna"
          }
        }
      ]
    },
    {
      "familyKey": "duet-song",
      "name": "وش الأغنية اللي جمعتهم؟",
      "description": "صورة حقيقية وحدة فيها المغنيين الاثنين مع بعض، واللاعب يقول الأغنية اللي جمعتهم. المسموح بس الثنائيات اللي في القائمة (content-sources/music/international-music/duets.json): Lady Gaga وBruno Mars، Rosé وBruno Mars، Lady Gaga وBradley Cooper، The Kid LAROI وJustin Bieber، Wiz Khalifa وCharlie Puth، Post Malone وSwae Lee، Gotye وKimbra، Shakira وWyclef Jean، Billie Eilish وKhalid، Charlie Puth وSelena Gomez، Lil Nas X وBilly Ray Cyrus، Luis Fonsi وDaddy Yankee، Mark Ronson وBruno Mars، Sia وSean Paul، ZAYN وSia، Pitbull وKesha، DJ Snake وJustin Bieber، P!nk وNate Ruess. لازم يبان وجه الاثنين بوضوح، وما في الصورة أي كتابة فيها اسم الأغنية أو أسماؤهم. imageSubject هو search من answers، وimageKind «person». لو ما فيه صورة تجمعهم، اترك الثنائي.",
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
          "capacity": 18,
          "prompt": "وش أغنيتهم؟"
        }
      ],
      "capacity": 18,
      "photographOnly": true,
      "answers": [
        {
          "answer": "Die With a Smile",
          "accepted": [
            "داي وذ ا سمايل",
            "داي ويذ أ سمايل"
          ],
          "search": "Lady Gaga and Bruno Mars together"
        },
        {
          "answer": "APT.",
          "accepted": [
            "APT",
            "Apartment",
            "أبت",
            "ابتو",
            "اباتو",
            "أباتشو"
          ],
          "search": "Rosé and Bruno Mars together"
        },
        {
          "answer": "Shallow",
          "accepted": [
            "شالو",
            "شالوو"
          ],
          "search": "Lady Gaga and Bradley Cooper together"
        },
        {
          "answer": "Stay",
          "accepted": [
            "ستاي"
          ],
          "search": "The Kid LAROI and Justin Bieber together"
        },
        {
          "answer": "See You Again",
          "accepted": [
            "سي يو اقين",
            "سي يو أغين",
            "سي يو اجين"
          ],
          "search": "Wiz Khalifa and Charlie Puth together"
        },
        {
          "answer": "Sunflower",
          "accepted": [
            "سن فلاور",
            "صن فلاور"
          ],
          "search": "Post Malone and Swae Lee together"
        },
        {
          "answer": "Somebody That I Used to Know",
          "accepted": [
            "Somebody I Used to Know",
            "سمبدي ذات اي يوزد تو نو"
          ],
          "search": "Gotye and Kimbra together"
        },
        {
          "answer": "Hips Don't Lie",
          "accepted": [
            "Hips Dont Lie",
            "هيبس دونت لاي"
          ],
          "search": "Shakira and Wyclef Jean together"
        },
        {
          "answer": "Lovely",
          "accepted": [
            "لوفلي"
          ],
          "search": "Billie Eilish and Khalid together"
        },
        {
          "answer": "We Don't Talk Anymore",
          "accepted": [
            "We Dont Talk Anymore",
            "وي دونت توك انيمور"
          ],
          "search": "Charlie Puth and Selena Gomez together"
        },
        {
          "answer": "Old Town Road",
          "accepted": [
            "اولد تاون رود",
            "أولد تاون رود"
          ],
          "search": "Lil Nas X and Billy Ray Cyrus together"
        },
        {
          "answer": "Despacito",
          "accepted": [
            "ديسباسيتو",
            "دسباسيتو",
            "ديسباسيتوو"
          ],
          "search": "Luis Fonsi and Daddy Yankee together"
        },
        {
          "answer": "Uptown Funk",
          "accepted": [
            "اب تاون فنك",
            "أبتاون فانك",
            "ابتاون فنك"
          ],
          "search": "Mark Ronson and Bruno Mars together"
        },
        {
          "answer": "Cheap Thrills",
          "accepted": [
            "تشيب ثريلز",
            "شيب ثريلز"
          ],
          "search": "Sia and Sean Paul together"
        },
        {
          "answer": "Dusk Till Dawn",
          "accepted": [
            "Dusk Til Dawn",
            "دسك تل دون",
            "داسك تيل دون"
          ],
          "search": "ZAYN and Sia together"
        },
        {
          "answer": "Timber",
          "accepted": [
            "تيمبر",
            "تمبر"
          ],
          "search": "Pitbull and Kesha together"
        },
        {
          "answer": "Let Me Love You",
          "accepted": [
            "لت مي لوف يو",
            "ليت مي لوف يو"
          ],
          "search": "DJ Snake and Justin Bieber together"
        },
        {
          "answer": "Just Give Me a Reason",
          "accepted": [
            "Give Me a Reason",
            "جست قيف مي ا ريزن",
            "جست غيف مي أ ريزون"
          ],
          "search": "P!nk and Nate Ruess together"
        }
      ]
    },
    {
      "familyKey": "cover-colour",
      "name": "لون الغلاف",
      "description": "غلاف ألبوم مشهور ينعرض بالألوان 3 ثواني ثم يصير أبيض وأسود، واللاعب يختار درجة لونه. المحرك يجيب الغلاف ويقيس اللون منه. الجزء اللي ينقاس مكتوب في آخر سطر السؤال: انسخه مثل ما هو في `colourTargetPart`. ممنوع اسم اللون في السؤال وفي وصف الصورة. كل سؤال من القائمة بالحرف (content-sources/music/international-music/cover-colour.json)، وممنوع أي غلاف من برا القائمة.",
      "playerSolve": "يثبّت لون الغلاف في باله 3 ثواني، ثم يختار أقرب درجة له.",
      "modality": "image",
      "evidenceType": "image",
      "imageAcquisition": "retrieve",
      "closestSliderMode": "colour-hue",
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
          "key": "cover-colour",
          "name": "لون الغلاف",
          "brief": "The one colour of a famous album cover.",
          "closestSliderMode": "colour-hue",
          "capacity": 12
        }
      ],
      "capacity": 12,
      "bank": [
        {
          "key": "international-music-cover-colour-brat",
          "variant": "cover-colour",
          "difficulty": "easy",
          "brief": "غلاف ألبوم «brat» لـCharli xcx لونه أخضر ليموني. الجزء اللي ينقاس لونه (colourTargetPart): the plain background",
          "subject": [
            "brat",
            "Charli xcx"
          ],
          "prompt": "تذكّر لون غلاف ألبوم «brat»",
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Brat_(album)",
              "quote": "The cover is a lime green square with the title in lowercase imposed in Arial font"
            }
          ],
          "colourTargetPart": "the plain background",
          "pictureShows": "the album's front cover, whole",
          "pictureHides": [
            "another edition of the cover (white deluxe cover or remix album)"
          ]
        },
        {
          "key": "international-music-cover-colour-multiply",
          "variant": "cover-colour",
          "difficulty": "easy",
          "brief": "غلاف ألبوم «× (Multiply)» لـEd Sheeran لونه أخضر. الجزء اللي ينقاس لونه (colourTargetPart): the painted background around the black x",
          "subject": [
            "× (Multiply)",
            "Ed Sheeran"
          ],
          "prompt": "تذكّر لون غلاف ألبوم «Multiply»",
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/X_(Ed_Sheeran_album)",
              "quote": "shows a large black lowercase letter x in a green background"
            }
          ],
          "colourTargetPart": "the painted background around the black x",
          "pictureShows": "the album's front cover, whole",
          "pictureHides": [
            "another edition of the cover"
          ]
        },
        {
          "key": "international-music-cover-colour-divide",
          "variant": "cover-colour",
          "difficulty": "easy",
          "brief": "غلاف ألبوم «÷ (Divide)» لـEd Sheeran لونه أزرق فاتح. الجزء اللي ينقاس لونه (colourTargetPart): the painted blue background",
          "subject": [
            "÷ (Divide)",
            "Ed Sheeran"
          ],
          "prompt": "تذكّر لون غلاف ألبوم «Divide»",
          "readings": [
            {
              "source": "cornellsun.com",
              "url": "https://cornellsun.com/2017/03/10/test-spin-ed-sheeran-%c3%b7",
              "quote": "The light blue turned out to correlate with the color of the album cover for his third studio album"
            }
          ],
          "colourTargetPart": "the painted blue background",
          "pictureShows": "the album's front cover, whole",
          "pictureHides": [
            "another edition of the cover"
          ]
        },
        {
          "key": "international-music-cover-colour-subtract",
          "variant": "cover-colour",
          "difficulty": "medium",
          "brief": "غلاف ألبوم «- (Subtract)» لـEd Sheeran لونه أصفر. الجزء اللي ينقاس لونه (colourTargetPart): the plain background",
          "subject": [
            "- (Subtract)",
            "Ed Sheeran"
          ],
          "prompt": "تذكّر لون غلاف ألبوم «Subtract»",
          "readings": [
            {
              "source": "bedfordshirelive.co.uk",
              "url": "https://www.bedfordshirelive.co.uk/whats-on/music-nightlife/ed-sheeran-subtract-death-lutons-8205902",
              "quote": "a yellow background featuring a depiction of Ed Sheeran's face"
            }
          ],
          "colourTargetPart": "the plain background",
          "pictureShows": "the album's front cover, whole",
          "pictureHides": [
            "another edition of the cover"
          ]
        },
        {
          "key": "international-music-cover-colour-igor",
          "variant": "cover-colour",
          "difficulty": "easy",
          "brief": "غلاف ألبوم «IGOR» لـTyler, The Creator لونه وردي. الجزء اللي ينقاس لونه (colourTargetPart): the plain background",
          "subject": [
            "IGOR",
            "Tyler, The Creator"
          ],
          "prompt": "تذكّر لون غلاف ألبوم «IGOR»",
          "readings": [
            {
              "source": "numero.com",
              "url": "https://numero.com/en/culture/with-igor-tyler-the-creator-signs-a-future-musical-classic/",
              "quote": "On the pale pink album cover for Igor"
            }
          ],
          "colourTargetPart": "the plain background",
          "pictureShows": "the album's front cover, whole",
          "pictureHides": [
            "another edition of the cover (yellow, blue or green CD versions)"
          ]
        },
        {
          "key": "international-music-cover-colour-sour",
          "variant": "cover-colour",
          "difficulty": "easy",
          "brief": "غلاف ألبوم «SOUR» لـOlivia Rodrigo لونه بنفسجي. الجزء اللي ينقاس لونه (colourTargetPart): the plain background",
          "subject": [
            "SOUR",
            "Olivia Rodrigo"
          ],
          "prompt": "تذكّر لون غلاف ألبوم «SOUR»",
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Sour_(album)",
              "quote": "depicts Rodrigo standing against a purple backdrop"
            }
          ],
          "colourTargetPart": "the plain background",
          "pictureShows": "the album's front cover, whole",
          "pictureHides": [
            "another edition of the cover"
          ]
        },
        {
          "key": "international-music-cover-colour-changes",
          "variant": "cover-colour",
          "difficulty": "medium",
          "brief": "غلاف ألبوم «Changes» لـJustin Bieber لونه أحمر. الجزء اللي ينقاس لونه (colourTargetPart): the red tint over the whole cover",
          "subject": [
            "Changes",
            "Justin Bieber"
          ],
          "prompt": "تذكّر لون غلاف ألبوم «Changes»",
          "readings": [
            {
              "source": "iheart.com",
              "url": "https://iheart.com/content/2020-01-28-justin-bieber-unveils-release-date-cover-art-for-new-album-changes",
              "quote": "the all-red cover art for the LP"
            }
          ],
          "colourTargetPart": "the red tint over the whole cover",
          "pictureShows": "the album's front cover, whole",
          "pictureHides": [
            "another edition of the cover"
          ]
        },
        {
          "key": "international-music-cover-colour-short-n-sweet",
          "variant": "cover-colour",
          "difficulty": "medium",
          "brief": "غلاف ألبوم «Short n' Sweet» لـSabrina Carpenter لونه أزرق. الجزء اللي ينقاس لونه (colourTargetPart): the sky background",
          "subject": [
            "Short n' Sweet",
            "Sabrina Carpenter"
          ],
          "prompt": "تذكّر لون غلاف ألبوم «Short n' Sweet»",
          "readings": [
            {
              "source": "thetab.com",
              "url": "https://thetab.com/uk/2024/06/05/sabrina-carpenter-slammed-for-copying-artwork-for-new-album-cover-short-n-sweet-368646",
              "quote": "a photo of her in front of a bright blue background, looking over her shoulder"
            }
          ],
          "colourTargetPart": "the sky background",
          "pictureShows": "the album's front cover, whole",
          "pictureHides": [
            "another edition of the cover (deluxe or signed versions)"
          ]
        },
        {
          "key": "international-music-cover-colour-nothing-was-the-same",
          "variant": "cover-colour",
          "difficulty": "medium",
          "brief": "غلاف ألبوم «Nothing Was the Same» لـDrake لونه أزرق سماوي. الجزء اللي ينقاس لونه (colourTargetPart): the blue sky",
          "subject": [
            "Nothing Was the Same",
            "Drake"
          ],
          "prompt": "تذكّر لون غلاف ألبوم «Nothing Was the Same»",
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Nothing_Was_the_Same",
              "quote": "Both covers are set against a blissful cloudy blue sky"
            }
          ],
          "colourTargetPart": "the blue sky",
          "pictureShows": "the album's front cover, whole",
          "pictureHides": [
            "another edition of the cover (either the child or the adult cover; both have the same sky)"
          ]
        },
        {
          "key": "international-music-cover-colour-flower-boy",
          "variant": "cover-colour",
          "difficulty": "medium",
          "brief": "غلاف ألبوم «Flower Boy» لـTyler, The Creator لونه برتقالي. الجزء اللي ينقاس لونه (colourTargetPart): the orange sky",
          "subject": [
            "Flower Boy",
            "Tyler, The Creator"
          ],
          "prompt": "تذكّر لون غلاف ألبوم «Flower Boy»",
          "readings": [
            {
              "source": "itsnicethat.com",
              "url": "https://www.itsnicethat.com/articles/eric-white-tyler-the-creator-art-020817",
              "quote": "tangerine skies, a field of sunflowers and a buzzing fleet of supersized bees"
            }
          ],
          "colourTargetPart": "the orange sky",
          "pictureShows": "the album's front cover, whole",
          "pictureHides": [
            "another edition of the cover (the drawn alternate cover)"
          ]
        },
        {
          "key": "international-music-cover-colour-doo-wops-and-hooligans",
          "variant": "cover-colour",
          "difficulty": "medium",
          "brief": "غلاف ألبوم «Doo-Wops & Hooligans» لـBruno Mars لونه أصفر. الجزء اللي ينقاس لونه (colourTargetPart): the plain background",
          "subject": [
            "Doo-Wops & Hooligans",
            "Bruno Mars"
          ],
          "prompt": "تذكّر لون غلاف ألبوم «Doo-Wops & Hooligans»",
          "readings": [
            {
              "source": "peoplesgdarchive.org",
              "url": "https://peoplesgdarchive.org/item/12822/doo-wops-and-hooligans-by-bruno-mars-album-cover",
              "quote": "the use of yellow in color psychology often represents happiness or optimism"
            }
          ],
          "colourTargetPart": "the plain background",
          "pictureShows": "the album's front cover, whole",
          "pictureHides": [
            "another edition of the cover"
          ]
        },
        {
          "key": "international-music-cover-colour-sos",
          "variant": "cover-colour",
          "difficulty": "medium",
          "brief": "غلاف ألبوم «SOS» لـSZA لونه أزرق غامق. الجزء اللي ينقاس لونه (colourTargetPart): the sea that fills the background",
          "subject": [
            "SOS",
            "SZA"
          ],
          "prompt": "تذكّر لون غلاف ألبوم «SOS»",
          "readings": [
            {
              "source": "nme.com",
              "url": "https://www.nme.com/news/music/sza-shares-moody-nobody-gets-me-video-3364418",
              "quote": "The cover features SZA sitting on the edge of a white diving board, surrounded by deep blue water"
            }
          ],
          "colourTargetPart": "the sea that fills the background",
          "pictureShows": "the album's front cover, whole",
          "pictureHides": [
            "another edition of the cover (the SOS Deluxe: LANA cover)"
          ]
        }
      ]
    },
    {
      "familyKey": "song-clip",
      "name": "وش الأغنية من 3 ثواني؟",
      "description": "مقطع 3 ثواني بالكثير يشتغل من نفسه على شاشة المجلس، والساعة تنتظره (قرار المالك 2026-12-27، عالم الموسيقى بس). المقطع مقصوص من مقطع «من أول نغمة» معتمد ومنشور في نفس السكوب، والمحرك يسمعه مرتين: يختار أوضح 3 ثواني، ثم يسمع القصة نفسها. الجواب اسم الأغنية، والمقطع ما يكون فيه اسمها مغنّى ولا منطوق. بس الأغاني اللي تنعرف من 3 ثواني، والأسماء الأجنبية بالإنجليزي. اللي فيه شك ينرفض. المحرك يكتب السؤال والجواب بدون نموذج، والمراجعة بالأذن دايم، وصانع الأسئلة التلقائي ما يسحب من هالعائلة. حصة الصوت سؤال من كل ثلاثة، وما يكون الأول.",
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
      "capacity": 32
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
