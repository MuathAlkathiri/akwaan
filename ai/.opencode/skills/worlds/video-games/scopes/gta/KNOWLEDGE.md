# Scope Knowledge Profile: gta

## Identity / Boundaries
Defines exactly what belongs in gta and what crosses into other scopes.

## Experience-Native Knowledge
What fans of gta know from playing/watching, not from reading wikis.

## Strong Content Territories
Strong: Cultural touchstone locations deeply tied to the protagonist's identity, iconic radio/audio cues.

## Weak / Boring Territories
Weak: Weapon price tags, exact mission payouts.

## Evidence Opportunities
Where to find the best IMAGE / AUDIO / TEXT for gta.

## Terminology / Aliases
Canonical names and acceptable variants for gta.

## Ambiguity Traps
Common pitfalls (e.g., remakes, reboots, localized names) specific to gta.

## Scope-Specific Taste
Questions must feel like a satisfying gta moment.

### Legacy Taxonomy Data:
# GTA Knowledge

## Identity and Vocabulary

Key sets include mainline titles (III, Vice City, San Andreas, IV, V, VI),
protagonists, cities and states, gangs, radio stations, vehicles, missions, and
maps within the mainline continuity.

## Stable Classifications

City of origin, state, protagonist, title of origin, and feature introduction
are deterministic when the universe (3D vs. HD) and edition are explicit. Sales
and live figures are dated and require the reporting period.

## Recognition Saturation

Los Santos, Michael, Franklin, Trevor, Niko Bellic, Carl Johnson, Tommy
Vercetti, Liberty City, and Vice City are instantly recognized by many casual
players. Use them as context or comparison rather than relying on bare
identification.

## Media Anchors

Distinctive city skylines, character silhouettes, vehicle lineups, radio-branded
sound cues, and bounded gameplay clips. Avoid menus or audio that state the
intended result.

## Ambiguity and Sources

Cities and states recur across universes with different layouts, and names
carry translated-name risks (Arabic/localized spellings such as «لوس سانتوس» and
«فايس سيتي»). New releases require spoiler-safe wording and dated labels.
Prefer official Rockstar Games and Take-Two material, supported by reliable
franchise wikis when needed.

---

## Machine-Readable Family Catalog

هذه العوائل والزوايا من تصميم عوائل فيديو قيمز المعتمد بتاريخ 2026-12-02. كل عائلة هنا ملك لهذا السكوب؛ المشتركة مكررة في سكوباتها المقصودة. `status: paused` يعني أن زاوية الوسائط معتمدة تصميميًا وتنتظر أصلًا مرخّصًا ومسار عرض صالحًا، ولا تُعرض للمولد حاليًا. عوائل الأرقام غير المعلّقة مؤهلة لمين أقرب بعد تثبيت الجزء/الإصدار والتوثيق. اقرأ خصمك: `mission-memory` بقالب نصّي ثانٍ `mission-giver` «مين يعطيك المهمة؟» بلا صورة، من `bank` موثّق (قرار المالك 2026-12-12، D-114)؛ قالب اللقطة باقٍ للمرحلة كما هو. المرحلة (قرار المالك 2026-12-12 بعد رفض دفعة من 10): `mission-memory` موقوفة فيها (`pausedFor`)، و`heists` و`niko-phone` و`gangs-and-neighborhoods` و`recognize-sound` كان بيتها الوحيد المفتوح، فصارت `status: paused`؛ لأن أسئلتها تحتاج لقطة أو جملة صوتية ما تنجاب آليًا؛ `cheat-codes` باقية، وانضافت عائلتين بنك صورهما تنجاب آليًا: `character-face` «وجه الشخصية» (content-sources/video-games/gta/characters.json) و`entry-from-cover-or-map` «الجزء من غلافه أو خريطته» (content-sources/video-games/gta/entries.json). بعدها (قرار المالك 2026-12-12، بعد بحث في اختبارات الويب المشهورة): `character-face` انتقلت للقنبلة «في GTA، مين هذي الشخصية؟» والجواب الاسم يُكتب بأشكاله المقبولة؛ و`entry-from-cover-or-map` انقسمت: الغلاف للقنبلة بلا خيارات، والخريطة باقية في المرحلة بخيارات (`pausedFor` لكل قالب). وانضافت أربع عوائل بنك: `parody-brand` «الماركة الساخرة» و`quote-who-said` «اقتباس مكتوب ← مين قاله» للمرحلة، و`district-from-map` «الحي من الخريطة» للقنبلة، و`collectible-counts` «أرقام المقتنيات» لمين أقرب (content-sources/video-games/gta/: parody-brands.json، quotes.json، districts.json، collectibles.json). القنبلة (قرار المالك 2026-12-13): `place-and-map` و`city-stores` و`visual-recognition` صارت `status: paused` لأن سؤالها يحتاج لقطة من داخل اللعبة ما تنجاب آليًا؛ بيوت القنبلة المفتوحة في GTA: `character-face` وقالب الغلاف في `entry-from-cover-or-map` و`district-from-map`.

```akwaan-families
{
  "version": 1,
  "scope": "video-games.gta",
  "audioSource": "game-youtube",
  "pictureSubject": {
    "realm": "in-game",
    "title": "Grand Theft Auto",
    "titleAr": "جراند ثفت أوتو",
    "example": "Vinewood Sign, Grand Theft Auto V",
    "realWorldExample": "Hollywood Sign"
  },
  "families": [
    {
      "familyKey": "place-and-map",
      "name": "اعرف المكان والخريطة",
      "description": "لقطة من معلم أو شارع أو حي؛ تحديد المكان والجزء المقصود",
      "playerSolve": "لقطة من معلم أو شارع أو حي؛ تحديد المكان والجزء المقصود",
      "modality": "image",
      "mechanicFit": {
        "marhala": "EXCELLENT",
        "read-your-opponent": "LIMITED",
        "bomb": "EXCELLENT",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "match"
      ],
      "status": "paused",
      "evidenceType": "image",
      "imageAcquisition": "retrieve",
      "pausedFor": [
        "marhala",
        "read-your-opponent"
      ],
      "pausedReason": "موقوفة (قرار المالك 2026-12-13): كانت القنبلة بيتها الوحيد المفتوح، وسؤالها يحتاج لقطة من داخل اللعبة ما تنجاب آليًا؛ دفعة 2026-12-13 طلعت أسئلتها بلا صور. تقييماتها باقية: ترجع بحذف status."
    },
    {
      "familyKey": "recognize-sound",
      "name": "اعرف الصوت",
      "description": "جملة قصيرة لشخصية أو صوت عنصر مميز من جزء محدد",
      "playerSolve": "جملة قصيرة لشخصية أو صوت عنصر مميز من جزء محدد",
      "modality": "audio",
      "mechanicFit": {
        "marhala": "EXCELLENT",
        "read-your-opponent": "GOOD",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "match"
      ],
      "status": "paused",
      "pausedFor": [
        "read-your-opponent"
      ],
      "pausedReason": "موقوفة (قرار المالك 2026-12-12): بيتها الوحيد المفتوح كان المرحلة، وسؤالها يحتاج لقطة من داخل اللعبة بالضبط أو جملة صوتية بعينها ما تنجاب آليًا، فطلع السؤال بلا وسائط؛ ورفض المالك دفعة من 10 أسئلة. تقييماتها باقية: ترجع بحذف status.",
      "evidenceType": "audio"
    },
    {
      "familyKey": "visual-recognition",
      "name": "التعرف البصري على الشخصية والقدرة والعنصر",
      "description": "صورة شخصية أو مركبة أو سلاح أو عنصر معروف؛ تحديد الاسم",
      "playerSolve": "صورة شخصية أو مركبة أو سلاح أو عنصر معروف؛ تحديد الاسم",
      "modality": "image",
      "mechanicFit": {
        "marhala": "EXCELLENT",
        "read-your-opponent": "LIMITED",
        "bomb": "EXCELLENT",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "match"
      ],
      "status": "paused",
      "evidenceType": "image",
      "imageAcquisition": "retrieve",
      "pausedFor": [
        "marhala",
        "read-your-opponent"
      ],
      "pausedReason": "موقوفة (قرار المالك 2026-12-13): كانت القنبلة بيتها الوحيد المفتوح، وسؤالها يحتاج لقطة من داخل اللعبة ما تنجاب آليًا؛ دفعة 2026-12-13 طلعت أسئلتها بلا صور. تقييماتها باقية: ترجع بحذف status."
    },
    {
      "familyKey": "gameplay-numbers",
      "name": "أرقام اللعب وخصائصه",
      "description": "أسعار وسرعات وقياسات وإحصاءات داخل جزء محدد",
      "playerSolve": "أسعار وسرعات وقياسات وإحصاءات داخل جزء محدد",
      "modality": "numeric",
      "mechanicFit": {
        "marhala": "DO_NOT_FORCE",
        "read-your-opponent": "GOOD",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "closestSliderMode": "numeric-range",
      "variants": [
        {
          "key": "vehicle-price",
          "name": "سعر مركبة",
          "brief": "المحرك يختار المركبة وسعرها الأساسي في متجر GTA Online من البيانات الموثقة؛ صِغ السؤال فقط: اذكر المركبة واللعبة (GTA Online لا قصة GTA V) والمتجر والسعر الأساسي."
        },
        {
          "key": "vehicle-performance",
          "name": "أداء مركبة",
          "brief": "قدّر سرعة أو قياس أداء لمركبة محددة في جزء محدد، مع وحدة القياس وطريقة القياس الموثقة.",
          "status": "paused",
          "pausedReason": "لا سجل verified في content-sources/video-games/gta/gameplay-numbers.json: السرعات القصوى من مصدر واحد (single). تعود حين يتحقق Data من مصدر ثانٍ."
        },
        {
          "key": "world-measure",
          "name": "قياس من عالم اللعبة",
          "brief": "قدّر مسافة أو قيمة لعب ثابتة في جزء محدد؛ عرّف وحدة القياس وحدود الحالة بدل رقم يتغير بين الأجزاء.",
          "status": "paused",
          "pausedReason": "خمسة سجلات verified فقط (أقصى نجوم المطلوب لـIII/VC/IV/V وعدد أبطال V) وأجوبتها 6 و6 و6 و5 و3: مدى صغير يُخمَّن ويتكرر وينفد في دفعة واحدة. تعود حين يجمع Data قياسات أكثر تنوعًا."
        }
      ],
      "pausedFor": [
        "read-your-opponent"
      ]
    },
    {
      "familyKey": "mission-memory",
      "name": "ذاكرة المهمات",
      "description": "لقطة مهمة أو هدف بارز؛ تحديد اسم المهمة. وفي اقرأ خصمك (بيت ثانٍ، D-114): اسم مهمة قصة مشهورة والجزء مكتوبين، والجواب الشخصية اللي تعطيها، من bank فقط.",
      "playerSolve": "لقطة مهمة أو هدف بارز؛ تحديد اسم المهمة أو الشخصية المرتبطة بها",
      "modality": "image",
      "mechanicFit": {
        "marhala": "EXCELLENT",
        "read-your-opponent": "EXCELLENT",
        "bomb": "EXCELLENT",
        "closest": "DO_NOT_FORCE"
      },
      "mechanicAngles": {
        "marhala": "تعرّف على لقطة: الجواب اسم المهمة",
        "read-your-opponent": "تذكّر القصة: المهمة مكتوبة، والجواب الشخصية اللي تعطيها"
      },
      "answerModes": [
        "match",
        "multiple_choice"
      ],
      "status": "active",
      "evidenceType": "image",
      "imageAcquisition": "retrieve",
      "pausedFor": [
        "bomb",
        "marhala"
      ],
      "pausedReason": "موقوفة في المرحلة فقط (قرار المالك 2026-12-12): لقطة المهمة تحتاج صورة من داخل اللعبة بالضبط ما تنجاب آليًا، فطلع السؤال بلا صورة؛ ورفض المالك دفعة من 10 أسئلة. بيتها في اقرأ خصمك (mission-giver) باقٍ.",
      "variants": [
        {
          "key": "mission-shot",
          "name": "لقطة المهمة",
          "brief": "لقطة مهمة أو هدف بارز؛ تحديد اسم المهمة",
          "pausedFor": [
            "read-your-opponent"
          ],
          "capacity": 60
        },
        {
          "key": "mission-giver",
          "name": "مين يعطيك المهمة؟",
          "brief": "سؤال مكتوب بلا صورة: اسم مهمة قصة مشهورة والجزء؛ «مين يعطيك إياها؟» والخيارات أربع شخصيات تعطي مهمات قصة في نفس الجزء. السؤال والخيارات من bank بالحرف (content-sources/video-games/gta/mission-givers.json)، ممنوع أي مهمة مو في البنك.",
          "evidenceType": "none",
          "pausedFor": [
            "marhala"
          ],
          "capacity": 28
        }
      ],
      "bank": [
        {
          "key": "gta3-bomb-da-base-act-2",
          "variant": "mission-giver",
          "brief": "GTA III: مهمة القصة «Bomb Da Base: Act II» يعطيها 8-Ball (GTA Wiki ومصدر ثانٍ).",
          "subject": [
            "GTA III",
            "Bomb Da Base: Act II"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Bomb_Da_Base:_Act_II",
              "quote": "Bomb Da Base: Act II is a mission in [game] given to protagonist Claude by explosives expert 8-Ball from his shop in Harwood, Portland, Liberty City."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Bomb_Da_Base_Act_II",
              "quote": "Bomb Da Base Act II is a mission in Grand Theft Auto III given to protagonist Claude by explosives expert 8-Ball from his shop in Saint Mark's, Portland, Liberty City."
            }
          ],
          "prompt": "في GTA III، مين يعطيك مهمة «Bomb Da Base: Act II»؟",
          "options": [
            "8-Ball",
            "Salvatore Leone",
            "Joey Leone",
            "Luigi Goterelli"
          ],
          "reasons": [
            "هو اللي عطاك الجزء الأول (Act I) من نفس المهمة",
            "من عائلة ليون وله كراج يعطيك منه مهام",
            "يعطيك مهام من ناديه بحي الرد لايت"
          ]
        },
        {
          "key": "gta3-drive-misty-for-me",
          "variant": "mission-giver",
          "brief": "GTA III: مهمة القصة «Drive Misty For Me» يعطيها Luigi Goterelli (GTA Wiki ومصدر ثانٍ).",
          "subject": [
            "GTA III",
            "Drive Misty For Me"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Drive_Misty_For_Me",
              "quote": "Drive Misty For Me is a mission in Grand Theft Auto III given to protagonist Claude by Luigi Goterelli from Luigi's Sex Club 7 bar in the Red Light District of Portland, Liberty City."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Drive_Misty_For_Me",
              "quote": "Drive Misty For Me\" is a mission in Grand Theft Auto III given to protagonist Claude by Luigi Goterelli from Sex Club Seven bar in the Red Light District of Portland, Liberty City."
            }
          ],
          "prompt": "في GTA III، مين يعطيك مهمة «Drive Misty For Me»؟",
          "options": [
            "Luigi Goterelli",
            "Joey Leone",
            "Salvatore Leone",
            "Asuka Kasen"
          ],
          "reasons": [
            "من عائلة ليون وله كراج يعطيك منه مهام",
            "دون عائلة ليون",
            "زعيمة الياكوزا"
          ]
        },
        {
          "key": "gta3-sayonara-salvatore",
          "variant": "mission-giver",
          "brief": "GTA III: مهمة القصة «Sayonara Salvatore» يعطيها Asuka Kasen (GTA Wiki ومصدر ثانٍ).",
          "subject": [
            "GTA III",
            "Sayonara Salvatore"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Sayonara_Salvatore",
              "quote": "Sayonara Salvatore is a mission in Grand Theft Auto III, given to protagonist Claude by Yakuza co-leader Asuka Kasen from her condominium in the Newport district of Staunton Island, Liberty City."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Sayonara_Salvatore",
              "quote": "Sayonara Salvatore is a mission in Grand Theft Auto III, given to protagonist Claude by Yakuza co-leader Asuka Kasen from her condominium in the Newport district of Staunton Island, Liberty City"
            }
          ],
          "prompt": "في GTA III، مين يعطيك مهمة «Sayonara Salvatore»؟",
          "options": [
            "Asuka Kasen",
            "Ray Machowski",
            "Donald Love",
            "King Courtney"
          ],
          "reasons": [
            "الشرطي الفاسد اللي يعطيك مهام من التلفون",
            "قطب إعلام ورجل أعمال يعطيك مهام كبيرة",
            "زعيم عصابة اليارديز"
          ]
        },
        {
          "key": "gtavc-four-iron",
          "variant": "mission-giver",
          "brief": "GTA Vice City: مهمة القصة «Four Iron» يعطيها Avery Carrington (GTA Wiki ومصدر ثانٍ).",
          "subject": [
            "GTA Vice City",
            "Four Iron"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Four_Iron",
              "quote": "Four Iron is the first mission in [game] given to protagonist Tommy Vercetti by property developer Avery Carrington from his limo in his construction site in Vice Point, Vice City."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Four_Iron",
              "quote": "Four Iron is a mission in Grand Theft Auto: Vice City given to protagonist Tommy Vercetti by property developer Avery Carrington from his construction site in Vice Point, Vice City."
            }
          ],
          "prompt": "في GTA Vice City، مين يعطيك مهمة «Four Iron»؟",
          "options": [
            "Avery Carrington",
            "Colonel Cortez",
            "Ricardo Diaz",
            "Ken Rosenberg"
          ],
          "reasons": [
            "العقيد المتقاعد",
            "بارون المخدرات",
            "المحامي اللي يمشي أمورك"
          ]
        },
        {
          "key": "gtavc-demolition-man",
          "variant": "mission-giver",
          "brief": "GTA Vice City: مهمة القصة «Demolition Man» يعطيها Avery Carrington (GTA Wiki ومصدر ثانٍ).",
          "subject": [
            "GTA Vice City",
            "Demolition Man"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Demolition_Man",
              "quote": "Demolition Man is a mission in [game] given to protagonist Tommy Vercetti by property developer Avery Carrington from his construction site in Vice Point, Vice City Beach, Vice City."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Demolition_Man",
              "quote": "Demolition Man is a mission in Grand Theft Auto: Vice City given to protagonist Tommy Vercetti by Texas property developer Avery Carrington from his construction site in Vice Point, Vice City."
            }
          ],
          "prompt": "في GTA Vice City، مين يعطيك مهمة «Demolition Man»؟",
          "options": [
            "Avery Carrington",
            "Phil Cassidy",
            "Colonel Cortez",
            "Earnest Kelly"
          ],
          "reasons": [
            "تاجر السلاح",
            "العقيد المتقاعد",
            "صاحب المطبعة"
          ]
        },
        {
          "key": "gtavc-the-party",
          "variant": "mission-giver",
          "brief": "GTA Vice City: مهمة القصة «The Party» يعطيها Ken Rosenberg (GTA Wiki ومصدر ثانٍ).",
          "subject": [
            "GTA Vice City",
            "The Party"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/The_Party",
              "quote": "The Party is the first mission in [game] given to the protagonist Tommy Vercetti by lawyer Ken Rosenberg from his office in Washington Beach, Vice City."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/The_Party",
              "quote": "The Party is a mission in Grand Theft Auto: Vice City given to the protagonist Tommy Vercetti by lawyer Ken Rosenberg from his office in Washington Beach, Vice City."
            }
          ],
          "prompt": "في GTA Vice City، مين يعطيك مهمة «The Party»؟",
          "options": [
            "Ken Rosenberg",
            "Colonel Cortez",
            "Phil Cassidy",
            "Avery Carrington"
          ],
          "reasons": [
            "العقيد المتقاعد",
            "تاجر السلاح",
            "مطوّر عقاري يعطيك مهام تخريب"
          ]
        },
        {
          "key": "gtavc-mall-shootout",
          "variant": "mission-giver",
          "brief": "GTA Vice City: مهمة القصة «Mall Shootout» يعطيها Colonel Cortez (GTA Wiki ومصدر ثانٍ).",
          "subject": [
            "GTA Vice City",
            "Mall Shootout"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Mall_Shootout",
              "quote": "Mall Shootout is a mission in [game] given to protagonist Tommy Vercetti by retired army colonel Juan Cortez from his yacht docked in Ocean Bay Marina in Ocean Beach, Vice City."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Mall_Shootout",
              "quote": "Mall Shootout is a mission in Grand Theft Auto: Vice City given to protagonist Tommy Vercetti by Juan Cortez from his yacht in Ocean Beach/Viceport, Vice City."
            }
          ],
          "prompt": "في GTA Vice City، مين يعطيك مهمة «Mall Shootout»؟",
          "options": [
            "Colonel Cortez",
            "Ricardo Diaz",
            "Avery Carrington",
            "Phil Cassidy"
          ],
          "reasons": [
            "بارون المخدرات",
            "مطوّر عقاري يعطيك مهام تخريب",
            "تاجر السلاح"
          ]
        },
        {
          "key": "gtavc-sir-yes-sir",
          "variant": "mission-giver",
          "brief": "GTA Vice City: مهمة القصة «Sir, Yes Sir!» يعطيها Colonel Cortez (GTA Wiki ومصدر ثانٍ).",
          "subject": [
            "GTA Vice City",
            "Sir, Yes Sir!"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Sir,_Yes_Sir!",
              "quote": "Sir, Yes, Sir! is a mission in [game] given to protagonist Tommy Vercetti by retired army colonel Juan Cortez from his yacht docked in the Ocean Bay Marina in Ocean Beach, Vice City."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Sir,_Yes_Sir!",
              "quote": "Sir, Yes, Sir! is a mission in Grand Theft Auto: Vice City given to protagonist Tommy Vercetti by retired army colonel Juan Cortez from his yacht docked in the Ocean Bay Marina in Ocean Beach/Viceport, Vice City."
            }
          ],
          "prompt": "في GTA Vice City، مين يعطيك مهمة «Sir, Yes Sir!»؟",
          "options": [
            "Colonel Cortez",
            "Phil Cassidy",
            "Ricardo Diaz",
            "Mitch Baker"
          ],
          "reasons": [
            "تاجر السلاح",
            "بارون المخدرات",
            "زعيم عصابة الدراجات"
          ]
        },
        {
          "key": "gtavc-phnom-penh-86",
          "variant": "mission-giver",
          "brief": "GTA Vice City: مهمة القصة «Phnom Penh '86» يعطيها Ricardo Diaz (GTA Wiki ومصدر ثانٍ).",
          "subject": [
            "GTA Vice City",
            "Phnom Penh '86"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Phnom_Penh_'86",
              "quote": "Phnom Penh '86 is a mission in [game] given to protagonist Tommy Vercetti by drug baron Ricardo Diaz from his mansion on Starfish Island, Vice City."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Phnom_Penh_'86",
              "quote": "Phnom Penh '86 is a mission in Grand Theft Auto: Vice City given to protagonist Tommy Vercetti by drug baron Ricardo Diaz from his mansion on Starfish Island, Vice City."
            }
          ],
          "prompt": "في GTA Vice City، مين يعطيك مهمة «Phnom Penh '86»؟",
          "options": [
            "Ricardo Diaz",
            "Colonel Cortez",
            "Umberto Robina",
            "Phil Cassidy"
          ],
          "reasons": [
            "العقيد المتقاعد",
            "زعيم الكوبيين",
            "تاجر السلاح وماضيه بالحرب"
          ]
        },
        {
          "key": "gtavc-trojan-voodoo",
          "variant": "mission-giver",
          "brief": "GTA Vice City: مهمة القصة «Trojan Voodoo» يعطيها Umberto Robina (GTA Wiki ومصدر ثانٍ).",
          "subject": [
            "GTA Vice City",
            "Trojan Voodoo"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Trojan_Voodoo",
              "quote": "Trojan Voodoo is the final mission in [game] given to protagonist Tommy Vercetti by Cubans leader Umberto Robina from his father's café in Little Havana, Vice City."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Trojan_Voodoo",
              "quote": "Trojan Voodoo is a mission in Grand Theft Auto: Vice City given to protagonist Tommy Vercetti by Cubans leader Umberto Robina from his father's café in Little Havana, Vice City."
            }
          ],
          "prompt": "في GTA Vice City، مين يعطيك مهمة «Trojan Voodoo»؟",
          "options": [
            "Umberto Robina",
            "Auntie Poulet",
            "Ricardo Diaz",
            "Colonel Cortez"
          ],
          "reasons": [
            "زعيمة الهايتيين",
            "بارون المخدرات",
            "العقيد المتقاعد"
          ]
        },
        {
          "key": "gtasa-wrong-side-of-the-tracks",
          "variant": "mission-giver",
          "brief": "GTA San Andreas: مهمة القصة «Wrong Side of the Tracks» يعطيها Big Smoke (GTA Wiki ومصدر ثانٍ).",
          "subject": [
            "GTA San Andreas",
            "Wrong Side of the Tracks"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Wrong_Side_of_the_Tracks",
              "quote": "Wrong Side of the Tracks is a mission in [game] given to protagonist Carl Johnson by Grove Street Families member Melvin \"Big Smoke\" Harris from his home in Idlewood, Los Santos, San Andreas."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Wrong_Side_of_the_Tracks",
              "quote": "Wrong Side of the Tracks is a mission in Grand Theft Auto: San Andreas given to protagonist Carl \"CJ\" Johnson by secondary antagonist and high-ranking Grove Street Families member Melvin \"Big Smoke\" Harris, under inspiration from the primarily antagonistic C.R.A.S.H. team, from his house in Idlewood, Los Santos."
            }
          ],
          "prompt": "في GTA San Andreas، مين يعطيك مهمة «Wrong Side of the Tracks»؟",
          "options": [
            "Big Smoke",
            "Sweet",
            "Ryder",
            "Frank Tenpenny"
          ],
          "reasons": [
            "أخوك وزعيم الجروف ستريت",
            "من شلة الجروف",
            "الشرطي الفاسد"
          ]
        },
        {
          "key": "gtasa-drive-thru",
          "variant": "mission-giver",
          "brief": "GTA San Andreas: مهمة القصة «Drive-Thru» يعطيها Sweet (GTA Wiki ومصدر ثانٍ).",
          "subject": [
            "GTA San Andreas",
            "Drive-Thru"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Drive-Thru",
              "quote": "Drive-Thru is a mission in [game] given to protagonist Carl Johnson by Grove Street Families leader Sean \"Sweet\" Johnson from his home in Ganton, Los Santos, San Andreas."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Drive-Thru",
              "quote": "Drive-Thru is the fifth storyline mission and third central storyline mission in Grand Theft Auto: San Andreas given to protagonist Carl \"CJ\" Johnson by his brother, deuteragonist and Grove Street Families leader Sean \"Sweet\" Johnson from his house in the Grove Street cul-de-sac in Ganton, Los Santos, San Andreas."
            }
          ],
          "prompt": "في GTA San Andreas، مين يعطيك مهمة «Drive-Thru»؟",
          "options": [
            "Sweet",
            "Big Smoke",
            "Ryder",
            "OG Loc"
          ],
          "reasons": [
            "صاحبك بالعصابة",
            "من شلة الجروف",
            "مغني الراب اللي يشتغل ببرجر شوت"
          ]
        },
        {
          "key": "gtasa-reuniting-the-families",
          "variant": "mission-giver",
          "brief": "GTA San Andreas: مهمة القصة «Reuniting the Families» يعطيها Sweet (GTA Wiki ومصدر ثانٍ).",
          "subject": [
            "GTA San Andreas",
            "Reuniting the Families"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Reuniting_the_Families",
              "quote": "Reuniting the Families is a mission in Grand Theft Auto: San Andreas given to protagonist Carl Johnson by Grove Street Families leader Sean \"Sweet\" Johnson from his home in Ganton, Los Santos, San Andreas."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Reuniting_the_Families",
              "quote": "Reuniting the Families is the twenty-sixth storyline mission and the twenty-fourth central storyline mission in Grand Theft Auto: San Andreas given to protagonist Carl \"CJ\" Johnson by his brother, deueragonist and Grove Street Families leader Sean \"Sweet\" Johnson from his house in Ganton, Los Santos, San Andreas."
            }
          ],
          "prompt": "في GTA San Andreas، مين يعطيك مهمة «Reuniting the Families»؟",
          "options": [
            "Sweet",
            "Cesar Vialpando",
            "Big Smoke",
            "The Truth"
          ],
          "reasons": [
            "زعيم لوس أزتيكاس",
            "صاحبك بالعصابة",
            "الهبي صاحب المزرعة"
          ]
        },
        {
          "key": "gtasa-body-harvest",
          "variant": "mission-giver",
          "brief": "GTA San Andreas: مهمة القصة «Body Harvest» يعطيها The Truth (GTA Wiki ومصدر ثانٍ).",
          "subject": [
            "GTA San Andreas",
            "Body Harvest"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Body_Harvest",
              "quote": "Body Harvest is a mission in [game] given to protagonist Carl Johnson by pot-growing hippie The Truth from the U Get Inn Motel in the town of Angel Pine in Whetstone, San Andreas."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Body_Harvest",
              "quote": "Body Harvest is the thirtieth storyline mission, the twenty-eighth central storyline mission and the third exile chapter mission in Grand Theft Auto: San Andreas, given to protagonist Carl \"CJ\" Johnson by pot-growing hippie The Truth from the U Get Inn Motel in the town of Angel Pine in Whetstone, San Andreas."
            }
          ],
          "prompt": "في GTA San Andreas، مين يعطيك مهمة «Body Harvest»؟",
          "options": [
            "The Truth",
            "Mike Toreno",
            "Zero",
            "Woozie"
          ],
          "reasons": [
            "العميل الحكومي",
            "صاحب متجر الإلكترونيات",
            "زعيم التراياد"
          ]
        },
        {
          "key": "gtasa-freefall",
          "variant": "mission-giver",
          "brief": "GTA San Andreas: مهمة القصة «Freefall» يعطيها Salvatore Leone (GTA Wiki ومصدر ثانٍ).",
          "subject": [
            "GTA San Andreas",
            "Freefall"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Freefall",
              "quote": "Freefall is a mission in Grand Theft Auto: San Andreas given to protagonist Carl Johnson by Leone Family Don Salvatore Leone from the Caligula's Palace, a casino located along The Strip in Las Venturas, San Andreas."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Freefall",
              "quote": "Freefall is a mission in Grand Theft Auto: San Andreas given to protagonist Carl \"CJ\" Johnson by Leone Family don Salvatore from the office in Caligula's Palace, a casino located along The Strip in Las Venturas, San Andreas."
            }
          ],
          "prompt": "في GTA San Andreas، مين يعطيك مهمة «Freefall»؟",
          "options": [
            "Salvatore Leone",
            "Woozie",
            "Mike Toreno",
            "Zero"
          ],
          "reasons": [
            "زعيم التراياد",
            "العميل الحكومي",
            "صاحب متجر الإلكترونيات"
          ]
        },
        {
          "key": "gtasa-air-raid",
          "variant": "mission-giver",
          "brief": "GTA San Andreas: مهمة القصة «Air Raid» يعطيها Zero (GTA Wiki ومصدر ثانٍ).",
          "subject": [
            "GTA San Andreas",
            "Air Raid"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Air_Raid",
              "quote": "Air Raid is a mission in [game] given to protagonist Carl Johnson by electronics expert Zero from his store in Garcia, San Fierro, San Andreas."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Air_Raid",
              "quote": "Air Raid is a playably voluntary but canonically mandatory storyline mission in Grand Theft Auto: San Andreas given to protagonist Carl \"CJ\" Johnson by electronics expert Zero from his RC store in the Garcia district of San Fierro, San Andreas."
            }
          ],
          "prompt": "في GTA San Andreas، مين يعطيك مهمة «Air Raid»؟",
          "options": [
            "Zero",
            "Mike Toreno",
            "Woozie",
            "The Truth"
          ],
          "reasons": [
            "العميل الحكومي",
            "زعيم التراياد",
            "الهبي صاحب المزرعة"
          ]
        },
        {
          "key": "gtasa-tanker-commander",
          "variant": "mission-giver",
          "brief": "GTA San Andreas: مهمة القصة «Tanker Commander» يعطيها Catalina (GTA Wiki ومصدر ثانٍ).",
          "subject": [
            "GTA San Andreas",
            "Tanker Commander"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Tanker_Commander",
              "quote": "Tanker Commander is a mission in [game] given to protagonist Carl Johnson by Catalina from the Gasso filling station in the town of Dillimore in Red County, San Andreas."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Tanker_Commander",
              "quote": "Tanker Commander is a mission in Grand Theft Auto: San Andreas given to protagonist Carl \"CJ\" Johnson by countryside criminal Catalina from the Gasso filling station in the town of Dillimore in Red County, San Andreas."
            }
          ],
          "prompt": "في GTA San Andreas، مين يعطيك مهمة «Tanker Commander»؟",
          "options": [
            "Catalina",
            "Ryder",
            "Cesar Vialpando",
            "Woozie"
          ],
          "reasons": [
            "من شلة الجروف",
            "زعيم لوس أزتيكاس وكان معك بالريف",
            "زعيم التراياد"
          ]
        },
        {
          "key": "gtasa-are-you-going-to-san-fierro",
          "variant": "mission-giver",
          "brief": "GTA San Andreas: مهمة القصة «Are You Going to San Fierro?» يعطيها The Truth (GTA Wiki ومصدر ثانٍ).",
          "subject": [
            "GTA San Andreas",
            "Are You Going to San Fierro?"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Are_You_Going_to_San_Fierro?",
              "quote": "Are You Going to San Fierro? is a mission in [game] given to protagonist Carl Johnson by pot-growing hippie The Truth from his farm in Leafy Hollow, Flint County, San Andreas."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Are_You_Going_to_San_Fierro?",
              "quote": "Are You Going to San Fierro? is the thirty-seventh storyline mission, thirty-fifth central storyline mission and tenth exile chapter mission in Grand Theft Auto: San Andreas, given to protagonist Carl \"CJ\" Johnson by aging hippie The Truth from his farm in the Leafy Hollow area of Flint County, San Andreas."
            }
          ],
          "prompt": "في GTA San Andreas، مين يعطيك مهمة «Are You Going to San Fierro?»؟",
          "options": [
            "The Truth",
            "Cesar Vialpando",
            "Zero",
            "Woozie"
          ],
          "reasons": [
            "زعيم لوس أزتيكاس",
            "صاحب متجر الإلكترونيات",
            "زعيم التراياد"
          ]
        },
        {
          "key": "gta4-three-leaf-clover",
          "variant": "mission-giver",
          "brief": "GTA IV: مهمة القصة «Three Leaf Clover» يعطيها Packie (GTA Wiki ومصدر ثانٍ).",
          "subject": [
            "GTA IV",
            "Three Leaf Clover"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Three_Leaf_Clover",
              "quote": "Three Leaf Clover is a mission in [game] given to protagonist Niko Bellic by Irish gangster Patrick McReary from his mother's house in Meadows Park, Dukes, Liberty City."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Three_Leaf_Clover",
              "quote": "Three Leaf Clover is the third and final mission offered by Patrick McReary in Grand Theft Auto IV."
            }
          ],
          "prompt": "في GTA IV، مين يعطيك مهمة «Three Leaf Clover»؟",
          "options": [
            "Packie",
            "Derrick",
            "Francis McReary",
            "Roman"
          ],
          "reasons": [
            "من عائلة ماكريري ويشارك بالسرقة",
            "نائب مفوض الشرطة",
            "ابن عمك"
          ]
        },
        {
          "key": "gta4-museum-piece",
          "variant": "mission-giver",
          "brief": "GTA IV: مهمة القصة «Museum Piece» يعطيها Ray Boccino (GTA Wiki ومصدر ثانٍ).",
          "subject": [
            "GTA IV",
            "Museum Piece"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Museum_Piece",
              "quote": "Museum Piece is a mission in [game] given to protagonist Niko Bellic by Italian mobster Ray Boccino from the Drusilla's restaurant in Little Italy, Algonquin, Liberty City."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Museum_Piece",
              "quote": "Museum Piece is a mission given to Niko Bellic by Ray Boccino in Grand Theft Auto IV."
            }
          ],
          "prompt": "في GTA IV، مين يعطيك مهمة «Museum Piece»؟",
          "options": [
            "Ray Boccino",
            "Phil Bell",
            "Jimmy Pegorino",
            "Dimitri"
          ],
          "reasons": [
            "من عائلة بيجورينو",
            "زعيم عائلة بيجورينو",
            "المجرم الروسي"
          ]
        },
        {
          "key": "gta4-the-master-and-the-molotov",
          "variant": "mission-giver",
          "brief": "GTA IV: مهمة القصة «The Master and the Molotov» يعطيها Dimitri (GTA Wiki ومصدر ثانٍ).",
          "subject": [
            "GTA IV",
            "The Master and the Molotov"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/The_Master_and_the_Molotov",
              "quote": "The Master and the Molotov is a mission in [game] given to protagonist Niko Bellic by Russian mobster Dimitri Rascalov from the Funland in Firefly Island, Broker, Liberty City."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/The_Master_and_the_Molotov",
              "quote": "The Master and the Molotov is a mission in Grand Theft Auto IV, given to protagonist Niko Bellic by Dimitri Rascalov from the Hove Beach district of Broker, Liberty City."
            }
          ],
          "prompt": "في GTA IV، مين يعطيك مهمة «The Master and the Molotov»؟",
          "options": [
            "Dimitri",
            "Vlad",
            "Mikhail Faustin",
            "Roman"
          ],
          "reasons": [
            "المرابي الروسي",
            "زعيم المافيا الروسية",
            "ابن عمك"
          ]
        },
        {
          "key": "gta4-uncle-vlad",
          "variant": "mission-giver",
          "brief": "GTA IV: مهمة القصة «Uncle Vlad» يعطيها Roman (GTA Wiki ومصدر ثانٍ).",
          "subject": [
            "GTA IV",
            "Uncle Vlad"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Uncle_Vlad",
              "quote": "Uncle Vlad is a mission in Grand Theft Auto IV given to protagonist Niko Bellic by his cousin Roman Bellic from his taxi depot office in Hove Beach, Broker, Liberty City."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Uncle_Vlad",
              "quote": "Uncle Vlad is a mission in Grand Theft Auto IV given to protagonist Niko Bellic by his cousin Roman Bellic from his cab depot."
            }
          ],
          "prompt": "في GTA IV، مين يعطيك مهمة «Uncle Vlad»؟",
          "options": [
            "Roman",
            "Brucie",
            "Dimitri",
            "Little Jacob"
          ],
          "reasons": [
            "تاجر السيارات الفاخرة",
            "المجرم الروسي",
            "الجامايكي صاحبك"
          ]
        },
        {
          "key": "gta5-franklin-and-lamar",
          "variant": "mission-giver",
          "brief": "GTA V: مهمة القصة «Franklin and Lamar» يعطيها Simeon (GTA Wiki ومصدر ثانٍ).",
          "subject": [
            "GTA V",
            "Franklin and Lamar"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Franklin_and_Lamar",
              "quote": "Franklin and Lamar is the first mission in [game], given to protagonist Franklin Clinton by car dealer Simeon Yetarian."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Franklin_and_Lamar",
              "quote": "(intro sentence names no giver) [mission infobox 'for' field: Simeon Yetarian]"
            }
          ],
          "prompt": "في GTA V، مين يعطيك مهمة «Franklin and Lamar»؟",
          "options": [
            "Simeon",
            "Lamar",
            "Lester",
            "Steve Haines"
          ],
          "reasons": [
            "هو اللي يسابقك بالمهمة، بس مو هو اللي عطاك الشغلة",
            "مخطط السرقات",
            "عميل FIB الفاسد"
          ]
        },
        {
          "key": "gta5-repossession",
          "variant": "mission-giver",
          "brief": "GTA V: مهمة القصة «Repossession» يعطيها Simeon (GTA Wiki ومصدر ثانٍ).",
          "subject": [
            "GTA V",
            "Repossession"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Repossession",
              "quote": "Repossession is a mission in [game], given to protagonist Franklin Clinton by Armenian car salesman Simeon Yetarian from his business in Pillbox Hill."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Repossession",
              "quote": "Repossession is a mission in Grand Theft Auto V, given by Simeon Yetarian to Franklin Clinton."
            }
          ],
          "prompt": "في GTA V، مين يعطيك مهمة «Repossession»؟",
          "options": [
            "Simeon",
            "Lamar",
            "Devin Weston",
            "Martin Madrazo"
          ],
          "reasons": [
            "صاحب فرانكلين",
            "رجل الأعمال",
            "زعيم الكارتل"
          ]
        },
        {
          "key": "gta5-hood-safari",
          "variant": "mission-giver",
          "brief": "GTA V: مهمة القصة «Hood Safari» يعطيها Lamar (GTA Wiki ومصدر ثانٍ).",
          "subject": [
            "GTA V",
            "Hood Safari"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Hood_Safari",
              "quote": "Hood Safari is a mission in [game], given by Lamar Davis to protagonists Franklin Clinton and Trevor Philips at Franklin's House, in Strawberry, South Los Santos, San Andreas."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Hood_Safari",
              "quote": "Hood Safari is a mission in Grand Theft Auto V given to protagonist Franklin Clinton, later joined by Trevor Philips, by Lamar Davis from the Strawberry safehouse in Strawberry, Los Santos."
            }
          ],
          "prompt": "في GTA V، مين يعطيك مهمة «Hood Safari»؟",
          "options": [
            "Lamar",
            "Simeon",
            "Lester",
            "Martin Madrazo"
          ],
          "reasons": [
            "تاجر السيارات",
            "مخطط السرقات",
            "زعيم الكارتل"
          ]
        },
        {
          "key": "gta5-chop",
          "variant": "mission-giver",
          "brief": "GTA V: مهمة القصة «Chop» يعطيها Lamar (GTA Wiki ومصدر ثانٍ).",
          "subject": [
            "GTA V",
            "Chop"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Chop_(mission)",
              "quote": "Chop is a mission in [game], given to protagonist Franklin Clinton by Lamar Davis."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Chop_(mission)",
              "quote": "Chop is a mission in Grand Theft Auto V given to Franklin Clinton by Lamar Davis from the Strawberry safehouse on Forum Dr in Strawberry, Los Santos."
            }
          ],
          "prompt": "في GTA V، مين يعطيك مهمة «Chop»؟",
          "options": [
            "Lamar",
            "Simeon",
            "Steve Haines",
            "Lester"
          ],
          "reasons": [
            "تاجر السيارات",
            "عميل FIB الفاسد",
            "مخطط السرقات"
          ]
        },
        {
          "key": "gta5-by-the-book",
          "variant": "mission-giver",
          "brief": "GTA V: مهمة القصة «By the Book» يعطيها Steve Haines (GTA Wiki ومصدر ثانٍ).",
          "subject": [
            "GTA V",
            "By the Book"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/By_the_Book",
              "quote": "By the Book is a mission in [game], given by FIB agent Steve Haines to protagonists Michael De Santa and Trevor Philips at the Walker & Sons Warehouse, on Dutch London Street in Banning, South Los Santos, San Andreas."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/By_the_Book",
              "quote": "By the Book is a mission in Grand Theft Auto V given to protagonists Michael De Santa and Trevor Philips by corrupt FIB agent Steve Haines from a warehouse along Dutch London St in Banning, Los Santos."
            }
          ],
          "prompt": "في GTA V، مين يعطيك مهمة «By the Book»؟",
          "options": [
            "Steve Haines",
            "Dave Norton",
            "Lester",
            "Martin Madrazo"
          ],
          "reasons": [
            "شريك هاينز في FIB، يمشي مع مايكل من أول القصة",
            "مخطط السرقات",
            "زعيم الكارتل"
          ]
        },
        {
          "key": "gta5-friend-request",
          "variant": "mission-giver",
          "brief": "GTA V: مهمة القصة «Friend Request» يعطيها Lester (GTA Wiki ومصدر ثانٍ).",
          "subject": [
            "GTA V",
            "Friend Request"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Friend_Request",
              "quote": "Friend Request is the first mission in [game] given to protagonist Michael De Santa by Lester Crest."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Friend_Request",
              "quote": "Friend Request is a mission in Grand Theft Auto V, given by Lester Crest to Michael De Santa."
            }
          ],
          "prompt": "في GTA V، مين يعطيك مهمة «Friend Request»؟",
          "options": [
            "Lester",
            "Solomon Richards",
            "Dave Norton",
            "Devin Weston"
          ],
          "reasons": [
            "منتج الأفلام",
            "عميل FIB الفاسد",
            "رجل الأعمال"
          ]
        }
      ]
    },
    {
      "familyKey": "gangs-and-neighborhoods",
      "name": "العصابات والأحياء",
      "description": "شعار أو لون أو منطقة نفوذ؛ تحديد العصابة بحسب جزء اللعبة",
      "playerSolve": "شعار أو لون أو منطقة نفوذ؛ تحديد العصابة بحسب جزء اللعبة",
      "modality": "image",
      "mechanicFit": {
        "marhala": "EXCELLENT",
        "read-your-opponent": "LIMITED",
        "bomb": "EXCELLENT",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "match"
      ],
      "status": "paused",
      "evidenceType": "image",
      "imageAcquisition": "retrieve",
      "pausedFor": [
        "read-your-opponent",
        "bomb"
      ],
      "pausedReason": "موقوفة (قرار المالك 2026-12-12): بيتها الوحيد المفتوح كان المرحلة، وسؤالها يحتاج لقطة من داخل اللعبة بالضبط أو جملة صوتية بعينها ما تنجاب آليًا، فطلع السؤال بلا وسائط؛ ورفض المالك دفعة من 10 أسئلة. تقييماتها باقية: ترجع بحذف status."
    },
    {
      "familyKey": "heists",
      "name": "السرقات",
      "description": "صورة تجهيز أو موقع Heist؛ تحديد اسم السرقة أو أحد أطرافها",
      "playerSolve": "صورة تجهيز أو موقع Heist؛ تحديد اسم السرقة أو أحد أطرافها",
      "modality": "image",
      "mechanicFit": {
        "marhala": "EXCELLENT",
        "read-your-opponent": "LIMITED",
        "bomb": "EXCELLENT",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "match"
      ],
      "status": "paused",
      "evidenceType": "image",
      "imageAcquisition": "retrieve",
      "pausedFor": [
        "read-your-opponent",
        "bomb"
      ],
      "pausedReason": "موقوفة (قرار المالك 2026-12-12): بيتها الوحيد المفتوح كان المرحلة، وسؤالها يحتاج لقطة من داخل اللعبة بالضبط أو جملة صوتية بعينها ما تنجاب آليًا، فطلع السؤال بلا وسائط؛ ورفض المالك دفعة من 10 أسئلة. تقييماتها باقية: ترجع بحذف status."
    },
    {
      "familyKey": "city-stores",
      "name": "متاجر المدينة",
      "description": "واجهة/شعار منشأة من عالم GTA؛ تحديد اسم المنشأة",
      "playerSolve": "واجهة/شعار منشأة من عالم GTA؛ تحديد اسم المنشأة",
      "modality": "image",
      "mechanicFit": {
        "marhala": "EXCELLENT",
        "read-your-opponent": "LIMITED",
        "bomb": "EXCELLENT",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "match"
      ],
      "status": "paused",
      "evidenceType": "image",
      "imageAcquisition": "retrieve",
      "pausedFor": [
        "marhala",
        "read-your-opponent"
      ],
      "pausedReason": "موقوفة (قرار المالك 2026-12-13): كانت القنبلة بيتها الوحيد المفتوح، وسؤالها يحتاج لقطة من داخل اللعبة ما تنجاب آليًا؛ دفعة 2026-12-13 طلعت أسئلتها بلا صور. تقييماتها باقية: ترجع بحذف status."
    },
    {
      "familyKey": "niko-phone",
      "name": "هاتف نيكو",
      "description": "لقطة اتصال/جهة اتصال مميزة من GTA IV؛ تحديد صاحبها",
      "playerSolve": "لقطة اتصال/جهة اتصال مميزة من GTA IV؛ تحديد صاحبها",
      "modality": "image",
      "mechanicFit": {
        "marhala": "EXCELLENT",
        "read-your-opponent": "LIMITED",
        "bomb": "EXCELLENT",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "match"
      ],
      "status": "paused",
      "evidenceType": "image",
      "imageAcquisition": "retrieve",
      "pausedFor": [
        "read-your-opponent",
        "bomb"
      ],
      "pausedReason": "موقوفة (قرار المالك 2026-12-12): بيتها الوحيد المفتوح كان المرحلة، وسؤالها يحتاج لقطة من داخل اللعبة بالضبط أو جملة صوتية بعينها ما تنجاب آليًا، فطلع السؤال بلا وسائط؛ ورفض المالك دفعة من 10 أسئلة. تقييماتها باقية: ترجع بحذف status."
    },
    {
      "familyKey": "vehicle-balance",
      "name": "ميزان السيارات",
      "description": "قيمة سعر أو سرعة أو وزن مركبة ثالثة بين مركبتين مرجعيتين من الإصدار نفسه تعرض في مين أقرب كموضع بين مرجعين من الإصدار نفسه، بمقياس رقمي بين مرجعين.",
      "playerSolve": "قيمة سعر أو سرعة أو وزن مركبة ثالثة بين مركبتين مرجعيتين من الإصدار نفسه",
      "modality": "numeric-comparison",
      "closestSliderMode": "numeric-references",
      "mechanicFit": {
        "marhala": "DO_NOT_FORCE",
        "read-your-opponent": "GOOD",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "status": "paused",
      "pausedReason": "تحتاج حقائق مرجعية موثقة لقيم الحدين والهدف ضمن الإصدار نفسه قبل توليدها ومراجعتها.",
      "pausedFor": [
        "read-your-opponent"
      ]
    },
    {
      "familyKey": "cheat-codes",
      "name": "شفرات الغش",
      "description": "إكمال/تمييز شفرة مشهورة من جزء محدد؛ عدد أسئلة محدود",
      "playerSolve": "إكمال/تمييز شفرة مشهورة من جزء محدد؛ عدد أسئلة محدود",
      "modality": "image",
      "mechanicFit": {
        "marhala": "EXCELLENT",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "EXCELLENT",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "match"
      ],
      "status": "active",
      "evidenceType": "image",
      "imageAcquisition": "retrieve",
      "pausedFor": [
        "bomb"
      ]
    },
    {
      "familyKey": "order-position",
      "name": "موضعه في التسلسل",
      "description": "موضع شي من GTA على خط زمني بين مرساتين معروفتين، بدون أي أرقام أو سنوات في السؤال. الجزء: وين يقع بين جزأين على خط إصدارات السلسلة، أو على خط زمن القصة (السنة اللي تدور فيها أحداث الجزء). ممنوع القوائم الصغيرة (أقل من 8 عناصر بين المرساتين) وممنوع صياغة «قبل/بعد مباشرة» (D-134).",
      "playerSolve": "ثبّت المرساتين على طرفي الخط ثم قدّر وين يقع المطلوب بينهما.",
      "modality": "position-estimation",
      "evidenceType": "none",
      "closestSliderMode": "between-anchors",
      "scalability": "HIGH",
      "mechanicFit": {
        "marhala": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "status": "paused",
      "pausedReason": "Owner review 2026-12-26: ترتيب القصة صعب وجملته طويلة.",
      "variants": [
        {
          "key": "release",
          "name": "بين إصدارين",
          "brief": "موضع جزء أو إضافة (مثل Vice City Stories، The Lost and Damned) بين جزأين متباعدين في الإصدار",
          "closestSliderMode": "between-anchors"
        },
        {
          "key": "story-year",
          "name": "بين قصتين",
          "brief": "وين تدور أحداث جزء على خط زمن العالم، بين جزأين متباعدين (مثل GTA III وGTA V)",
          "closestSliderMode": "between-anchors"
        }
      ],
      "capacity": 50
    },
    {
      "familyKey": "character-colour-recall",
      "name": "تذكّر اللون",
      "description": "تُعرض لقطة أصلية من GTA فيها الشخصية أو العنصر المطلوب بالألوان 3 ثوانٍ ثم تتحول أبيض وأسود، ويختار اللاعبون درجة لون قطعة واضحة ومشبّعة على دائرة الألوان 0..360°. القطعة لون ثابت ومعروف في اللعبة (مثل لون عصابة Grove Street الأخضر، أو Ballas البنفسجي، أو Vagos الأصفر). ممنوع الأسود والأبيض والرمادي والبني الباهت، وممنوع ذكر اسم اللون في السؤال. الصورة يجيبها المحرك، لا رسمة ولا جسم عام (بالون أو هدية أو مظلة)، والسؤال يسمّي القطعة في الصورة مثل «تذكّر لون بدلة هذا البطل». المحرك يقيس درجة اللون من الصورة المجلوبة (D-134، مثل الأنمي).",
      "playerSolve": "ثبّت لون القطعة المطلوبة في الصورة خلال 3 ثوانٍ ثم اختر أقرب درجة لها على دائرة الألوان.",
      "modality": "image",
      "evidenceType": "image",
      "closestSliderMode": "colour-hue",
      "scalability": "HIGH",
      "mechanicFit": {
        "marhala": "DO_NOT_FORCE",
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
          "key": "gang-colour",
          "name": "لون العصابة",
          "brief": "اللون الرسمي لعصابة معروفة في الصورة",
          "closestSliderMode": "colour-hue"
        }
      ],
      "capacity": 30,
      "imageAcquisition": "retrieve"
    },
    {
      "familyKey": "which-entry",
      "name": "أي جزء هذا؟",
      "description": "لقطة من داخل GTA تبيّن واجهة اللعب (HUD) أو شاشة الخسارة كما ترسمها اللعبة؛ تحديد الجزء. الجواب والخيارات من بنك أجزاء السلسلة، والمشتتات أجزاء حقيقية ثانية. الأجزاء اللي شاشتها تميّزها فقط: III، Vice City، San Andreas، IV، V (يتحقق Data إن III وVice City يتفرقون). مستبعد: Liberty City Stories وVice City Stories وEpisodes from Liberty City (نفس واجهة أجزاء ثانية)، وGTA Online.",
      "playerSolve": "اللاعب يقرأ الشاشة (مكان الصحة والرادار والذخيرة، أو شكل شاشة الخسارة) ويعرف الجزء اللي قضى فيه ساعات. السؤال ثابت «أي جزء هذا؟»، والخيارات أسماء الأجزاء الرسمية بالإنجليزي (D-124). الصورة لقطة مختارة مثبّتة على صف البنك، لا من البحث: ممنوع شعار أو عنوان أو علامة مائية أو نص يسمّي الجزء. كل صف يحمل ادّعاءً مكتوبًا بما تعرضه الصورة ويُراجع قبل الاعتماد (D-116). جزءان بشاشة شبه متطابقة ما يجتمعان في سؤال واحد، والجزء اللي شاشته ما تتميّز ما يدخل البنك. قاعدة الاختيار: اللي يحسم الجواب لازم يكون الواجهة أو جيل الرسوم، بلا شخصية ولا زعيم ولا مكان مشهور في اللقطة (وإلا صار السؤال «مين هذي الشخصية»).",
      "modality": "image",
      "mechanicFit": {
        "marhala": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "variants": [
        {
          "key": "hud",
          "name": "الواجهة",
          "brief": "لقطة لعب عادية تظهر فيها واجهة الجزء (صحة، رادار، ذخيرة) بلا قائمة ولا نص يسمّيه."
        },
        {
          "key": "game-over",
          "name": "شاشة الخسارة",
          "brief": "شاشة الخسارة أو الموت كما ترسمها اللعبة؛ الكلمة المكتوبة عليها مسموحة إذا ما تسمّي الجزء.",
          "status": "paused",
          "pausedReason": "شاشة الخسارة متشابهة بين الأجزاء (WASTED في GTA، YOU ARE DEAD في RE Engine)، فاللي يفرّقها يصير الشخصية أو العدو في الخلفية لا الشاشة. ناقد 2026-12-12: مرفوضة."
        },
        {
          "key": "main-menu",
          "name": "القائمة الرئيسية",
          "brief": "القائمة الرئيسية بلا شعار.",
          "status": "paused",
          "pausedReason": "القوائم الرئيسية تكتب اسم اللعبة أو شعارها غالبًا، والقص يخرّب اللقطة. تُفتح فقط لجزء قائمته بلا شعار، بصف بنك مثبّت."
        }
      ],
      "status": "paused",
      "pausedReason": "مقترح المالك 2026-12-12 (docs/content/scopes/video-games/LOCKED_CHALLENGES_DESIGN.md): بانتظار موافقة المالك. تحتاج بنك أجزاء بصورة مختارة لكل صف، وحقل صورة على صف البنك (تعديل محرك صغير، غير مبني).",
      "evidenceType": "image",
      "imageAcquisition": "upload",
      "capacity": 10
    },
    {
      "familyKey": "character-face",
      "name": "وجه الشخصية",
      "description": "الصورة الرسمية لشخصية من GTA (صورة صندوق الشخصية في GTA Fandom أو رسمة Rockstar الرسمية)؛ «في GTA، مين هذي الشخصية؟» والجواب يُكتب بسرعة: اسمها كما تكتبه اللعبة، ويُقبل الاسم الكامل أو الأول أو اللقب المعروف أو كتابته بالعربي (CJ / Carl Johnson / سي جي). السؤال والأجوبة المقبولة من bank بالحرف (content-sources/video-games/gta/characters.json). اسم عائلة يشترك فيه اثنين (Leone، Bellic، Cipriani، De Santa، Cassidy، Johnson، Vance) ما يُقبل لحاله.",
      "playerSolve": "تشوف وجه الشخصية وتكتب اسمها بسرعة قبل ما تنفجر القنبلة",
      "modality": "image",
      "mechanicFit": {
        "marhala": "EXCELLENT",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "EXCELLENT",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "match"
      ],
      "status": "active",
      "evidenceType": "image",
      "imageAcquisition": "retrieve",
      "capacity": 59,
      "bank": [
        {
          "key": "gta-iii-claude",
          "difficulty": "medium",
          "brief": "The official picture of Claude («Claude» in the game), a character in Grand Theft Auto III: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it. القنبلة: the answer is typed.",
          "subject": [
            "Claude"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Claude",
              "quote": "Claude is the protagonist of Grand Theft Auto III and a minor character in Grand Theft Auto: San Andreas. He also makes a non-canon Social Club promotional appearance in Grand Theft Auto Online as a selectable \"Special Dad\" in the Character Creator."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Claude",
              "quote": "Claude is a character in the 3D Universe who appears as the protagonist of Grand Theft Auto III and as a minor character in Grand Theft Auto: San Andreas. There is no voice actor for Claude, as he does not speak in either of his appearances. Rockstar Games have never revealed whether Claude from the GTA III Era is the same as Claude Speed, the protagonist of Grand Theft Auto 2 - just answering \"probably\"."
            }
          ],
          "prompt": "في GTA، مين هذي الشخصية؟",
          "accepted": [
            "Claude",
            "كلود"
          ]
        },
        {
          "key": "gta-iii-salvatore-leone",
          "difficulty": "medium",
          "brief": "The official picture of Salvatore Leone («Salvatore Leone» in the game), a character in Grand Theft Auto III: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it. القنبلة: the answer is typed.",
          "subject": [
            "Salvatore Leone"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Salvatore_Leone",
              "quote": "Salvatore Leone is the secondary antagonist in Grand Theft Auto III, a supporting character and antagonist in Grand Theft Auto: San Andreas, and the deuteragonist of Grand Theft Auto: Liberty City Stories."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Salvatore_Leone",
              "quote": "Salvatore Leone is a recurring character in the 3D Universe who appears as a main character in Grand Theft Auto III, a supporting character in Grand Theft Auto: San Andreas and a main character in Grand Theft Auto: Liberty City Stories. He is the Don of the Leone Family, father of Joey Leone and husband of Maria Latore. He is voiced by Frank Vincent in each appearance."
            }
          ],
          "prompt": "في GTA، مين هذي الشخصية؟",
          "accepted": [
            "Salvatore Leone",
            "Salvatore",
            "سالفاتوري",
            "سالفاتوري ليوني",
            "سلفاتوري"
          ]
        },
        {
          "key": "gta-iii-8-ball",
          "difficulty": "medium",
          "brief": "The official picture of 8-Ball («8-Ball» in the game), a character in Grand Theft Auto III: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it. القنبلة: the answer is typed.",
          "subject": [
            "8-Ball"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/8-Ball",
              "quote": "8-Ball is a main character in Grand Theft Auto III (set in 2001), the tritagonist of Grand Theft Auto Advance (set in 2000), and a supporting character in Grand Theft Auto: Liberty City Stories (set in 1998)."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/8-Ball",
              "quote": "8-Ball is a character in the 3D Universe who appears as a supporting character in Grand Theft Auto III, a main character in Grand Theft Auto Advance and a minor character in Grand Theft Auto: Liberty City Stories. He is an explosives expert and firearms trader, owning explosives garages in Liberty City, Vice City and San Andreas. In GTA III and Liberty City Stories, he is voiced by the late Keith \"The Guru\" Elam."
            }
          ],
          "prompt": "في GTA، مين هذي الشخصية؟",
          "accepted": [
            "8-Ball",
            "8 Ball",
            "Eight Ball",
            "ايت بول",
            "إيت بول",
            "8 بول"
          ]
        },
        {
          "key": "gta-iii-catalina",
          "difficulty": "medium",
          "brief": "The official picture of Catalina («Catalina» in the game), a character in Grand Theft Auto III: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it. القنبلة: the answer is typed.",
          "subject": [
            "Catalina"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Catalina",
              "quote": "Catalina is the main antagonist of Grand Theft Auto III and a major character in Grand Theft Auto: San Andreas."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Catalina",
              "quote": "Catalina is a recurring character in the 3D Universe who appears as the main antagonist in Grand Theft Auto III and as a supporting character in Grand Theft Auto: San Andreas. She is a criminal in Red County in GTA San Andreas and the leader of the Colombian Cartel in GTA III. She is also the cousin of Varrios Los Aztecas leader Cesar Vialpando. She is voiced by Cynthia Farrell."
            }
          ],
          "prompt": "في GTA، مين هذي الشخصية؟",
          "accepted": [
            "Catalina",
            "كاتالينا",
            "كتالينا"
          ]
        },
        {
          "key": "gta-iii-joey-leone",
          "difficulty": "hard",
          "brief": "The official picture of Joey Leone («Joey Leone» in the game), a character in Grand Theft Auto III: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it. القنبلة: the answer is typed.",
          "subject": [
            "Joey Leone"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Joey_Leone",
              "quote": "Joey Leone is a main character in Grand Theft Auto III and is mentioned in Grand Theft Auto: San Andreas and Grand Theft Auto: Liberty City Stories."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Joey_Leone",
              "quote": "Joey Leone is a character in the 3D Universe who appears as a supporting character in Grand Theft Auto III (set in 2001). He is also mentioned in The Introduction (set in 1992), a prequel to Grand Theft Auto: San Andreas, and in Grand Theft Auto: Liberty City Stories. He is the son of the Don of the Leone Family, Salvatore Leone and owns his own business, Joey's Garage. He is voiced by Michael Rapaport, who has starred in such television programs as Prison Break and Boston Public."
            }
          ],
          "prompt": "في GTA، مين هذي الشخصية؟",
          "accepted": [
            "Joey Leone",
            "Joey",
            "جوي",
            "جوي ليوني"
          ]
        },
        {
          "key": "gta-iii-luigi-goterelli",
          "difficulty": "hard",
          "brief": "The official picture of Luigi Goterelli («Luigi Goterelli» in the game), a character in Grand Theft Auto III: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it. القنبلة: the answer is typed.",
          "subject": [
            "Luigi Goterelli"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Luigi_Goterelli",
              "quote": "Luigi Goterelli is a main character in Grand Theft Auto III. He is also referenced in The Introduction, a prequel to Grand Theft Auto: San Andreas (although being an oversight), and Grand Theft Auto: Liberty City Stories, with the appearance of his business part way through the game."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Luigi_Goterelli",
              "quote": "Luigi Goterelli is a character in the 3D Universe who appears as a supporting character in Grand Theft Auto III. He is the owner of the Sex Club Seven business in the Red Light District, which also appears in both The Introduction, a prequel to Grand Theft Auto: San Andreas, and Grand Theft Auto: Liberty City Stories. Luigi is voiced by Joe Pantoliano."
            }
          ],
          "prompt": "في GTA، مين هذي الشخصية؟",
          "accepted": [
            "Luigi Goterelli",
            "Luigi",
            "لويجي",
            "لويجي قوتيريلي"
          ]
        },
        {
          "key": "gta-iii-asuka-kasen",
          "difficulty": "hard",
          "brief": "The official picture of Asuka Kasen («Asuka Kasen» in the game), a character in Grand Theft Auto III: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it. القنبلة: the answer is typed.",
          "subject": [
            "Asuka Kasen"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Asuka_Kasen",
              "quote": "Asuka Kasen (Japanese: カセンアスカ, Hepburn: Kasen Asuka) is the tritagonist in Grand Theft Auto III and a main character in Grand Theft Auto Advance."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Asuka_Kasen",
              "quote": "Asuka Kasen (Japanese: 加瀬明日香, Hiragana: かせん あすか, Romaji: Kasen Asuka) is a character in the 3D Universe appearing as a main character in both Grand Theft Auto III (set in 2001) and Grand Theft Auto Advance (set in 2000, entering 2001). She is the co-leader of the Yakuza in both her appearances, alongside her brother Kenji. Asuka is also related to former Yakuza leader Kazuki, her brother, and her niece Yuka. She is voiced by Lianna Pai."
            }
          ],
          "prompt": "في GTA، مين هذي الشخصية؟",
          "accepted": [
            "Asuka Kasen",
            "Asuka",
            "أسوكا",
            "اسوكا",
            "أسوكا كاسن"
          ]
        },
        {
          "key": "gta-iii-maria-latore",
          "difficulty": "hard",
          "brief": "The official picture of Maria Latore («Maria Latore» in the game), a character in Grand Theft Auto III: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it. القنبلة: the answer is typed.",
          "subject": [
            "Maria Latore"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Maria_Latore",
              "quote": "Maria Latore (also credited as Maria La Torra) is the deuteragonist in Grand Theft Auto III, a minor character in Grand Theft Auto: San Andreas and a main character in Grand Theft Auto: Liberty City Stories."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Maria_Latore",
              "quote": "Maria Latore, also credited as Maria La Torra is a character in the 3D Universe who appears as a main character in Grand Theft Auto III, a minor character in Grand Theft Auto: San Andreas and a supporting character in Grand Theft Auto: Liberty City Stories. She is the estranged wife of Leone Family Don Salvatore Leone and step mother to his son, Joey. She is voiced in GTA III and GTA San Andreas by Debi Mazar, who has also appeared in shows such as Entourage and Civil Wars, while in GTA Liberty City Stories she was voiced by Fiona Gallagher."
            }
          ],
          "prompt": "في GTA، مين هذي الشخصية؟",
          "accepted": [
            "Maria Latore",
            "Maria",
            "ماريا",
            "ماريا لاتوري"
          ]
        },
        {
          "key": "gta-vice-city-tommy-vercetti",
          "difficulty": "easy",
          "brief": "The official picture of Tommy Vercetti («Tommy Vercetti» in the game), a character in Grand Theft Auto: Vice City: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it. القنبلة: the answer is typed.",
          "subject": [
            "Tommy Vercetti"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Tommy_Vercetti",
              "quote": "Thomas \"Tommy\" Vercetti is the protagonist of Grand Theft Auto: Vice City. He is also mentioned in The Introduction, a prequel short film to Grand Theft Auto: San Andreas, and in the game itself in the mission The Meat Business by former friend and lawyer Ken Rosenberg."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Tommy_Vercetti",
              "quote": "Tommy Vercetti is a 35 year old character in the 3D Universe appearing as the protagonist of Grand Theft Auto: Vice City in 1986 and mentioned in The Introduction, a prequel of Grand Theft Auto: San Andreas set in 1992. He is a former member of the Forelli Family and the leader of the Vercetti Gang, based out of Vice City."
            }
          ],
          "prompt": "في GTA، مين هذي الشخصية؟",
          "accepted": [
            "Tommy Vercetti",
            "Tommy",
            "Vercetti",
            "تومي",
            "تومي فيرسيتي",
            "فيرسيتي"
          ]
        },
        {
          "key": "gta-vice-city-lance-vance",
          "difficulty": "medium",
          "brief": "The official picture of Lance Vance («Lance Vance» in the game), a character in Grand Theft Auto: Vice City: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it. القنبلة: the answer is typed.",
          "subject": [
            "Lance Vance"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Lance_Vance",
              "quote": "Lance Vance is the tritagonist-turned-secondary antagonist in Grand Theft Auto: Vice City and the deuteragonist in Grand Theft Auto: Vice City Stories. In addition, he also makes a cameo appearance in ."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Lance_Vance",
              "quote": "Lance T. Vance is a character in the 3D Universe appearing in Grand Theft Auto Vice City and Grand Theft Auto: Vice City Stories. He is the co-leader of the Vance Crime Family with his brother Victor Vance. He is a cocaine dealer who soon becomes the partner-in-crime of protagonist Tommy Vercetti in Grand Theft Auto: Vice City."
            }
          ],
          "prompt": "في GTA، مين هذي الشخصية؟",
          "accepted": [
            "Lance Vance",
            "Lance",
            "لانس",
            "لانس فانس"
          ]
        },
        {
          "key": "gta-vice-city-ken-rosenberg",
          "difficulty": "medium",
          "brief": "The official picture of Ken Rosenberg («Ken Rosenberg» in the game), a character in Grand Theft Auto: Vice City: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it. القنبلة: the answer is typed.",
          "subject": [
            "Ken Rosenberg"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Ken_Rosenberg",
              "quote": "Ken Rosenberg is the deuteragonist in Grand Theft Auto: Vice City and a main character in Grand Theft Auto: San Andreas. He is also indirectly mentioned in Grand Theft Auto: Vice City Stories."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Ken_Rosenberg",
              "quote": "Ken \"Rosie\" Rosenberg is a character in the 3D Universe who appears as a main character in Grand Theft Auto: Vice City and as a supporting character in Grand Theft Auto: San Andreas. He is also mentioned in Grand Theft Auto: Vice City Stories. He is a lawyer in GTA Vice City but by GTA San Andreas had been disbarred and began running Caligula's Palace. He is voiced by William Fichtner, also credited as Bill Fitchner, who has starred in, amongst other things, the film Empire Falls."
            }
          ],
          "prompt": "في GTA، مين هذي الشخصية؟",
          "accepted": [
            "Ken Rosenberg",
            "Rosenberg",
            "Ken",
            "كين روزنبيرغ",
            "روزنبيرغ",
            "روزنبرق",
            "كين"
          ]
        },
        {
          "key": "gta-vice-city-ricardo-diaz",
          "difficulty": "medium",
          "brief": "The official picture of Ricardo Diaz («Ricardo Diaz» in the game), a character in Grand Theft Auto: Vice City: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it. القنبلة: the answer is typed.",
          "subject": [
            "Ricardo Diaz"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Ricardo_Diaz",
              "quote": "Ricardo Diaz is the tertiary antagonist in Grand Theft Auto: Vice City and a main character in Grand Theft Auto: Vice City Stories."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Ricardo_Diaz",
              "quote": "Ricardo Diaz is a character in the 3D Universe appearing in Grand Theft Auto: Vice City (set in 1986) and in Grand Theft Auto: Vice City Stories (set in 1984). He is the leader of his own gang and, by 1986, is the drug baron of Vice City. Luis Guzmán, who has also starred in such films as ‘‘Out of Sight’’ voices him."
            }
          ],
          "prompt": "في GTA، مين هذي الشخصية؟",
          "accepted": [
            "Ricardo Diaz",
            "Diaz",
            "Ricardo",
            "دياز",
            "ريكاردو دياز",
            "ريكاردو"
          ]
        },
        {
          "key": "gta-vice-city-sonny-forelli",
          "difficulty": "hard",
          "brief": "The official picture of Sonny Forelli («Sonny Forelli» in the game), a character in Grand Theft Auto: Vice City: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it. القنبلة: the answer is typed.",
          "subject": [
            "Sonny Forelli"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Sonny_Forelli",
              "quote": "Sonny Forelli is the main antagonist of Grand Theft Auto: Vice City. He is also mentioned in The Introduction, a prequel for Grand Theft Auto: San Andreas and referenced in Grand Theft Auto: Liberty City Stories."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Sonny_Forelli",
              "quote": "Sonny Forelli is a character in the Grand Theft Auto series and the main antagonist in Grand Theft Auto: Vice City (set in 1986). He is also mentioned in The Introduction, a prequel from Grand Theft Auto: San Andreas (set in 1992) and appears in a poster in Grand Theft Auto: Liberty City Stories (set in 1998). He is Don of the Forelli Family, with Vice City Police Department criminal files stating that he came to power young. He is voiced by Tom Sizemore."
            }
          ],
          "prompt": "في GTA، مين هذي الشخصية؟",
          "accepted": [
            "Sonny Forelli",
            "Sonny",
            "Forelli",
            "سوني",
            "سوني فوريلي"
          ]
        },
        {
          "key": "gta-vice-city-avery-carrington",
          "difficulty": "hard",
          "brief": "The official picture of Avery Carrington («Avery Carrington» in the game), a character in Grand Theft Auto: Vice City: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it. القنبلة: the answer is typed.",
          "subject": [
            "Avery Carrington"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Avery_Carrington",
              "quote": "Avery Carrington is a main character in Grand Theft Auto: Vice City and a minor antagonist in Grand Theft Auto: Liberty City Stories."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Avery_Carrington",
              "quote": "Avery Carrington is a character in the 3D Universe who appears as a major character in Grand Theft Auto: Vice City and a minor character in Grand Theft Auto: Liberty City Stories. A billboard of Avery Carrington also appears in Grand Theft Auto: San Andreas and he is mentioned on the Grand Theft Auto: Vice City Stories [http://www.rockstargames.com/vicecitystories website]. Carrington is an extreme capitalist property magnate and real estate mogul based in Vice City. He is voiced by Burt Reynolds in GTA Vice City."
            }
          ],
          "prompt": "في GTA، مين هذي الشخصية؟",
          "accepted": [
            "Avery Carrington",
            "Avery",
            "إيفري",
            "ايفري كارينغتون",
            "ايفري"
          ]
        },
        {
          "key": "gta-vice-city-kent-paul",
          "difficulty": "hard",
          "brief": "The official picture of Kent Paul («Kent Paul» in the game), a character in Grand Theft Auto: Vice City: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it. القنبلة: the answer is typed.",
          "subject": [
            "Kent Paul"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Kent_Paul",
              "quote": "\"Kent\" Paul is a main character in Grand Theft Auto: Vice City and Grand Theft Auto: San Andreas, and makes a cameo appearance in ."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Kent_Paul",
              "quote": "Kent \"Pablo\" Paul (Paul, from Kent, England), is a supporting character in Grand Theft Auto: Vice City and Grand Theft Auto: San Andreas. He is heavily involved in the music industry, including being the manager of The Gurning Chimps and an associate of the band Love Fist. In both games, he was voiced by Danny Dyer. He also owns a website in real life called [http://www.kentpaul.com Kent Paul's 80's Nostalgia zone]"
            }
          ],
          "prompt": "في GTA، مين هذي الشخصية؟",
          "accepted": [
            "Kent Paul",
            "كنت بول",
            "كينت بول"
          ]
        },
        {
          "key": "gta-vice-city-umberto-robina",
          "difficulty": "hard",
          "brief": "The official picture of Umberto Robina («Umberto Robina» in the game), a character in Grand Theft Auto: Vice City: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it. القنبلة: the answer is typed.",
          "subject": [
            "Umberto Robina"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Umberto_Robina",
              "quote": "Umberto Robina is a main character in Grand Theft Auto: Vice City and Grand Theft Auto: Vice City Stories."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Umberto_Robina",
              "quote": "Umberto Robina is a character in the 3D Universe who appears as a supporting character in Grand Theft Auto: Vice City (set in 1986) and Grand Theft Auto: Vice City Stories (set in 1984). He is the leader of the Cubans gang, also known as Los Cabrones, in Little Havana, Vice City. He is the son of café owner Alberto Robina. He is voiced by Danny Trejo in both appearances."
            }
          ],
          "prompt": "في GTA، مين هذي الشخصية؟",
          "accepted": [
            "Umberto Robina",
            "Umberto",
            "أومبيرتو",
            "امبرتو",
            "أومبيرتو روبينا"
          ]
        },
        {
          "key": "gta-san-andreas-cj",
          "difficulty": "easy",
          "brief": "The official picture of Carl Johnson («CJ» in the game), a character in Grand Theft Auto: San Andreas: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it. القنبلة: the answer is typed.",
          "subject": [
            "CJ",
            "Carl Johnson"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Carl_Johnson",
              "quote": "Carl \"CJ\" Johnson is the protagonist of Grand Theft Auto: San Andreas."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Carl_Johnson",
              "quote": "Carl \"CJ\" Johnson is a character in the 3D Universe who appears as the protagonist in Grand Theft Auto: San Andreas."
            }
          ],
          "prompt": "في GTA، مين هذي الشخصية؟",
          "accepted": [
            "CJ",
            "Carl Johnson",
            "Carl",
            "سي جي",
            "كارل جونسون",
            "كارل"
          ]
        },
        {
          "key": "gta-san-andreas-big-smoke",
          "difficulty": "easy",
          "brief": "The official picture of Big Smoke («Big Smoke» in the game), a character in Grand Theft Auto: San Andreas: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it. القنبلة: the answer is typed.",
          "subject": [
            "Big Smoke"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Big_Smoke",
              "quote": "Melvin Harris, more commonly known as Big Smoke, is a main character and the secondary antagonist of Grand Theft Auto: San Andreas."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Big_Smoke",
              "quote": "Melvin \"Big Smoke\" Harris, better known simply as Smoke, is a character in the 3D Universe who appears as a secondary antagonist in Grand Theft Auto: San Andreas. A high ranking member of the Grove Street Families who later joined forces with the Ballas, Los Santos Vagos and Russian Mafia, becoming the biggest criminal in the underworld of Los Santos, he is voiced by Clifton Powell, who has also appeared in Menace II Society."
            }
          ],
          "prompt": "في GTA، مين هذي الشخصية؟",
          "accepted": [
            "Big Smoke",
            "Smoke",
            "بيق سموك",
            "بيغ سموك",
            "سموك"
          ]
        },
        {
          "key": "gta-san-andreas-ryder",
          "difficulty": "easy",
          "brief": "The official picture of Ryder («Ryder» in the game), a character in Grand Theft Auto: San Andreas: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it. القنبلة: the answer is typed.",
          "subject": [
            "Ryder"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Ryder",
              "quote": "Lance Wilson, more commonly known as Ryder, is the tertiary antagonist in Grand Theft Auto: San Andreas."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Ryder",
              "quote": "Lance \"Ryder\" Wilson is a character in the Grand Theft Auto series who appears as a tertiary antagonist in Grand Theft Auto: San Andreas. A high ranking member of the Grove Street Families who later joined forces with the Ballas, Los Santos Vagos and Russian Mafia besides becoming a right hand lieutenant in the antagonistic crack cocaine drug trade, he is voiced by MC Eiht."
            }
          ],
          "prompt": "في GTA، مين هذي الشخصية؟",
          "accepted": [
            "Ryder",
            "رايدر"
          ]
        },
        {
          "key": "gta-san-andreas-sweet",
          "difficulty": "easy",
          "brief": "The official picture of Sweet Johnson («Sweet» in the game), a character in Grand Theft Auto: San Andreas: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it. القنبلة: the answer is typed.",
          "subject": [
            "Sweet",
            "Sweet Johnson"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Sweet_Johnson",
              "quote": "Sean \"Sweet\" Johnson is the deuteragonist of Grand Theft Auto: San Andreas."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Sweet",
              "quote": "Sean \"Sweet\" Johnson is a character in the 3D Universe who appears as a principal deuteragonist in Grand Theft Auto: San Andreas. Leader of the Grove Street Families gang based in Ganton, Los Santos, he is the eldest son of Beverly Johnson, whose other children are Carl, Kendl and Brian. Shown to have an unnamed girlfriend in two missions, he is voiced by Faizon Love, who has also appeared in the television show The Parent 'Hood and more recently the film Couples Retreat."
            }
          ],
          "prompt": "في GTA، مين هذي الشخصية؟",
          "accepted": [
            "Sweet",
            "Sweet Johnson",
            "سويت",
            "سويت جونسون"
          ]
        },
        {
          "key": "gta-san-andreas-officer-tenpenny",
          "difficulty": "medium",
          "brief": "The official picture of Frank Tenpenny («Officer Tenpenny» in the game), a character in Grand Theft Auto: San Andreas: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it. القنبلة: the answer is typed.",
          "subject": [
            "Officer Tenpenny",
            "Frank Tenpenny"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Frank_Tenpenny",
              "quote": "Officer Frank Tenpenny is the main antagonist in Grand Theft Auto: San Andreas."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Frank_Tenpenny",
              "quote": "Frank Tenpenny is a character in the 3D Universe who appears as the central antagonist of Grand Theft Auto: San Andreas. He is the corrupt leader of the Community Resources Against Street Hoodlums division of the Los Santos Police Department. He is voiced by Samuel L. Jackson."
            }
          ],
          "prompt": "في GTA، مين هذي الشخصية؟",
          "accepted": [
            "Officer Tenpenny",
            "Tenpenny",
            "Frank Tenpenny",
            "تنبيني",
            "تين بيني",
            "فرانك تنبيني"
          ]
        },
        {
          "key": "gta-san-andreas-cesar-vialpando",
          "difficulty": "medium",
          "brief": "The official picture of Cesar Vialpando («Cesar Vialpando» in the game), a character in Grand Theft Auto: San Andreas: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it. القنبلة: the answer is typed.",
          "subject": [
            "Cesar Vialpando"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Cesar_Vialpando",
              "quote": "Cesar Vialpando is the tritagonist of Grand Theft Auto: San Andreas."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Cesar_Vialpando",
              "quote": "Cesar \"Ces\" Vialpando is a character in the 3D Universe who appears as a tritagonist in Grand Theft Auto: San Andreas. Ranking as a gang leader of the Mexican-American Varrios Los Aztecas based in El Corona and Little Mexico in Los Santos, he lives in El Corona and is the boyfriend and later fiancée of Kendl Johnson, and is voiced by Clifton Collins Jr.."
            }
          ],
          "prompt": "في GTA، مين هذي الشخصية؟",
          "accepted": [
            "Cesar Vialpando",
            "Cesar",
            "سيزار",
            "سيزر",
            "سيزار فيالباندو"
          ]
        },
        {
          "key": "gta-san-andreas-woozie",
          "difficulty": "medium",
          "brief": "The official picture of Wu Zi Mu («Woozie» in the game), a character in Grand Theft Auto: San Andreas: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it. القنبلة: the answer is typed.",
          "subject": [
            "Woozie",
            "Wu Zi Mu"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Wu_Zi_Mu",
              "quote": "Wu Zi Mu (Traditional Chinese: 穆伍茲, Simplified Chinese: 穆吴梓, Pinyin: Mù Wǔ Zī, Sino-Vietnamese: Ngô Tử Mục), also known to his friends as \"Woozie\" is a main character in Grand Theft Auto: San Andreas."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Wu_Zi_Mu",
              "quote": "Wu Zi \"Woozie\" Mu is a character in the 3D Universe who appears as a main character in Grand Theft Auto: San Andreas. He is the blind Chinese-American leader of the Mountain Cloud Boys and Dai Dai Lo of the San Fierro Triads based in San Fierro, where he also lives and runs a betting shop. He is voiced by James Yaegashi."
            }
          ],
          "prompt": "في GTA، مين هذي الشخصية؟",
          "accepted": [
            "Woozie",
            "Wu Zi Mu",
            "ووزي",
            "وزي"
          ]
        },
        {
          "key": "gta-san-andreas-mike-toreno",
          "difficulty": "medium",
          "brief": "The official picture of Mike Toreno («Mike Toreno» in the game), a character in Grand Theft Auto: San Andreas: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it. القنبلة: the answer is typed.",
          "subject": [
            "Mike Toreno"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Mike_Toreno",
              "quote": "Mike Toreno is a main character and false antagonist in Grand Theft Auto: San Andreas."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Mike_Toreno",
              "quote": "Michael \"Mike\" Toreno is a character in the Grand Theft Auto series who appears as a main character in Grand Theft Auto: San Andreas. An undercover government agent from a \"government agency\", most likely the CIA, who disguises himself as a drug dealer and one of the co-leaders of the Loco Syndicate, more specifically, its leader de mysterio, he is voiced by James Woods, who bears some resemblance to the character, and has featured in films such as Once Upon a Time in America."
            }
          ],
          "prompt": "في GTA، مين هذي الشخصية؟",
          "accepted": [
            "Mike Toreno",
            "Toreno",
            "تورينو",
            "مايك تورينو"
          ]
        },
        {
          "key": "gta-san-andreas-the-truth",
          "difficulty": "medium",
          "brief": "The official picture of The Truth («The Truth» in the game), a character in Grand Theft Auto: San Andreas: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it. القنبلة: the answer is typed.",
          "subject": [
            "The Truth"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/The_Truth",
              "quote": "The Truth is a main character in Grand Theft Auto: San Andreas."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/The_Truth",
              "quote": "The Truth is a character in the 3D Universe who appears as a main character in Grand Theft Auto: San Andreas. An aging hippie and former drug manufacturer who lives in San Fierro, He is voiced by Peter Fonda."
            }
          ],
          "prompt": "في GTA، مين هذي الشخصية؟",
          "accepted": [
            "The Truth",
            "Truth",
            "ذا تروث",
            "تروث"
          ]
        },
        {
          "key": "gta-san-andreas-og-loc",
          "difficulty": "medium",
          "brief": "The official picture of OG Loc (3D Universe) («OG Loc» in the game), a character in Grand Theft Auto: San Andreas: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it. القنبلة: the answer is typed.",
          "subject": [
            "OG Loc",
            "OG Loc (3D Universe)"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/OG_Loc_(3D_Universe)",
              "quote": "Jeffrey Cross, known professionally as OG Loc, is a main character and minor antagonist in Grand Theft Auto: San Andreas."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/OG_Loc",
              "quote": "Jeffrey \"OG Loc\" Cross is a character in the 3D Universe who appears as a supporting character and a minor antagonist in Grand Theft Auto: San Andreas. An aspiring rapper and part-time member of the Grove Street Families, who later abandons the Families upon gaining fame, and is later discarded by them following his breakaway post the gang's resurgence, he is voiced by Jonathan \"Jas\" Anderson."
            }
          ],
          "prompt": "في GTA، مين هذي الشخصية؟",
          "accepted": [
            "OG Loc",
            "OG Lock",
            "Jeffrey",
            "أو جي لوك",
            "او جي لوك"
          ]
        },
        {
          "key": "gta-liberty-city-stories-toni-cipriani",
          "difficulty": "medium",
          "brief": "The official picture of Toni Cipriani («Toni Cipriani» in the game), a character in Grand Theft Auto: Liberty City Stories: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it. القنبلة: the answer is typed.",
          "subject": [
            "Toni Cipriani"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Toni_Cipriani",
              "quote": "Antonio \"Toni\" Cipriani is a main character in Grand Theft Auto III and the protagonist of Grand Theft Auto: Liberty City Stories."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Toni_Cipriani",
              "quote": "Antonio Cipriani, also referred to as Toni or Anthony, is a recurring character in the 3D Universe who appears as the protagonist of Grand Theft Auto: Liberty City Stories and a main character in Grand Theft Auto III. He is a made man in the Leone Family, the main Mafia family in Liberty City and also helps run his mother's restaurant in Saint Mark's, Portland, Liberty City. Cipriani is voiced by Michael Madsen in GTA III and by Daniel Mastrogiorgio in GTA Liberty City Stories."
            }
          ],
          "prompt": "في GTA، مين هذي الشخصية؟",
          "accepted": [
            "Toni Cipriani",
            "Toni",
            "توني تشيبرياني",
            "توني سيبرياني"
          ]
        },
        {
          "key": "gta-liberty-city-stories-vincenzo-cilli",
          "difficulty": "hard",
          "brief": "The official picture of Vincenzo Cilli («Vincenzo Cilli» in the game), a character in Grand Theft Auto: Liberty City Stories: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it. القنبلة: the answer is typed.",
          "subject": [
            "Vincenzo Cilli"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Vincenzo_Cilli",
              "quote": "Vincenzo \"Lucky\" Cilli is a main character and the tertiary antagonist in Grand Theft Auto: Liberty City Stories."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Vincenzo_Cilli",
              "quote": "Vincenzo \"Lucky\" Cilli is a member of the Leone Family and Salvatore Leone's current consigliere in the beginning of Grand Theft Auto: Liberty City Stories. He is voiced by Joe Lo Truglio."
            }
          ],
          "prompt": "في GTA، مين هذي الشخصية؟",
          "accepted": [
            "Vincenzo Cilli",
            "Vincenzo",
            "فينسينزو",
            "فينتشنزو"
          ]
        },
        {
          "key": "gta-liberty-city-stories-ma-cipriani",
          "difficulty": "hard",
          "brief": "The official picture of Mrs. Cipriani («Ma Cipriani» in the game), a character in Grand Theft Auto: Liberty City Stories: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it. القنبلة: the answer is typed.",
          "subject": [
            "Ma Cipriani",
            "Mrs. Cipriani"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Mrs._Cipriani",
              "quote": "Mrs. Cipriani is a minor character in Grand Theft Auto III and a main character in Grand Theft Auto: Liberty City Stories, and is mentioned in Grand Theft Auto Advance through her restaurant."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Ma_Cipriani",
              "quote": "Ma Cipriani is a character in the 3D Universe who can be heard in both Grand Theft Auto III (set in 2001) and Grand Theft Auto: Liberty City Stories (set in 1998), although she is not seen during either game. She is widow and mother of Antonio Cipriani, as well as the owner of Momma's Restaurante in Saint Mark's, Portland, Liberty City, which is also her home. She is voiced by Sondra James in both appearances."
            }
          ],
          "prompt": "في GTA، مين هذي الشخصية؟",
          "accepted": [
            "Ma Cipriani",
            "Mrs. Cipriani",
            "Mama Cipriani",
            "ما سيبرياني",
            "أم توني"
          ]
        },
        {
          "key": "gta-liberty-city-stories-massimo-torini",
          "difficulty": "hard",
          "brief": "The official picture of Massimo Torini («Massimo Torini» in the game), a character in Grand Theft Auto: Liberty City Stories: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it. القنبلة: the answer is typed.",
          "subject": [
            "Massimo Torini"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Massimo_Torini",
              "quote": "Massimo Torini is a central character and the main antagonist of Grand Theft Auto: Liberty City Stories."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Massimo_Torini",
              "quote": "Massimo Torini is a character in the 3D Universe who appears as the main antagonist in Grand Theft Auto: Liberty City Stories. He is a feared Mafioso from Sicily who runs a hotel outside of Palermo, and its been said that he often killed men with his bare hands when he was younger. He was voiced by Duccio Faggella."
            }
          ],
          "prompt": "في GTA، مين هذي الشخصية؟",
          "accepted": [
            "Massimo Torini",
            "Massimo",
            "ماسيمو",
            "ماسيمو توريني"
          ]
        },
        {
          "key": "gta-liberty-city-stories-donald-love",
          "difficulty": "hard",
          "brief": "The official picture of Donald Love («Donald Love» in the game), a character in Grand Theft Auto: Liberty City Stories: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it. القنبلة: the answer is typed.",
          "subject": [
            "Donald Love"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Donald_Love",
              "quote": "Donald Love is a main character in Grand Theft Auto III, a minor character in Grand Theft Auto: Vice City, and the tritagonist of Grand Theft Auto: Liberty City Stories. He is also mentioned in Grand Theft Auto Advance."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Donald_Love",
              "quote": "Donald Love is a character in the 3D Universe who appears as a supporting character in Grand Theft Auto III (set in 2001), a minor character in Grand Theft Auto: Vice City (set in 1986), and a main character in Grand Theft Auto: Liberty City Stories (set in 1998). He is the multi-billionaire owner of the Love Media conglomerate and is also involved in construction and real estate industries. In GTA III he is voiced by Kyle MacLachlan, who has also appeared in Desperate Housewives, and in GTA Liberty City Stories by Will Janowitz, who has also appeared in The Sopranos. The voice actor for Donald Love's appearance in GTA Vice City is not credited."
            }
          ],
          "prompt": "في GTA، مين هذي الشخصية؟",
          "accepted": [
            "Donald Love",
            "دونالد لوف",
            "دونالد لاف"
          ]
        },
        {
          "key": "gta-vice-city-stories-victor-vance",
          "difficulty": "medium",
          "brief": "The official picture of Victor Vance («Victor Vance» in the game), a character in Grand Theft Auto: Vice City Stories: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it. القنبلة: the answer is typed.",
          "subject": [
            "Victor Vance"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Victor_Vance",
              "quote": "Victor \"Vic\" Vance is the protagonist of Grand Theft Auto: Vice City Stories and a minor character in Grand Theft Auto: Vice City."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Victor_Vance",
              "quote": "Victor \"Vic\" Vance (1956 - 1986) is a character in the 3D Universe who appears as a minor character in Grand Theft Auto: Vice City and the protagonist of Grand Theft Auto: Vice City Stories. He is voiced by Armando Riesco in GTA Vice City and Dorian Missick in GTA Vice City Stories."
            }
          ],
          "prompt": "في GTA، مين هذي الشخصية؟",
          "accepted": [
            "Victor Vance",
            "Victor",
            "Vic",
            "فكتور",
            "فيكتور",
            "فيكتور فانس",
            "فيك"
          ]
        },
        {
          "key": "gta-vice-city-stories-jerry-martinez",
          "difficulty": "hard",
          "brief": "The official picture of Jerry Martinez («Jerry Martinez» in the game), a character in Grand Theft Auto: Vice City Stories: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it. القنبلة: the answer is typed.",
          "subject": [
            "Jerry Martinez"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Jerry_Martinez",
              "quote": "Sgt. Jerry Martinez is the main antagonist of Grand Theft Auto: Vice City Stories."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Jerry_Martinez",
              "quote": "Sgt. Jerry Martinez is the main antagonist in Grand Theft Auto: Vice City Stories and is one of Victor Vance's commanding officers at the Fort Baxter Air Base. Martinez is one of the first characters introduced in the game, giving Victor the game's first missions."
            }
          ],
          "prompt": "في GTA، مين هذي الشخصية؟",
          "accepted": [
            "Jerry Martinez",
            "Martinez",
            "Jerry",
            "جيري مارتينيز",
            "مارتينيز",
            "جيري"
          ]
        },
        {
          "key": "gta-vice-city-stories-phil-cassidy",
          "difficulty": "hard",
          "brief": "The official picture of Phil Cassidy («Phil Cassidy» in the game), a character in Grand Theft Auto: Vice City Stories: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it. القنبلة: the answer is typed.",
          "subject": [
            "Phil Cassidy"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Phil_Cassidy",
              "quote": "Phil Cassidy is a main character in Grand Theft Auto: Vice City Stories and Grand Theft Auto: Vice City and a minor character in Grand Theft Auto: Liberty City Stories and Grand Theft Auto III. He is also briefly mentioned in Rockstar North's Manhunt."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Phil_Cassidy",
              "quote": "Phil Cassidy, also referred to as Phil, The One Armed Bandit, is a character in the 3D Universe who appears as a minor character in Grand Theft Auto III, a main character in Grand Theft Auto: Vice City, a minor character in Grand Theft Auto: Liberty City Stories and a main character in Grand Theft Auto: Vice City Stories. Cassidy is a weaponry expert and claims to have served in the US military although these claims are false. He is voiced by Hunter Platin in GTA III and Gary Busey in GTA Vice City and GTA Vice City Stories. His voice actor from GTA Liberty City Stories is not credited."
            }
          ],
          "prompt": "في GTA، مين هذي الشخصية؟",
          "accepted": [
            "Phil Cassidy",
            "Phil",
            "فيل",
            "فيل كاسيدي"
          ]
        },
        {
          "key": "gta-vice-city-stories-louise-cassidy-williams",
          "difficulty": "hard",
          "brief": "The official picture of Louise Cassidy-Williams («Louise Cassidy-Williams» in the game), a character in Grand Theft Auto: Vice City Stories: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it. القنبلة: the answer is typed.",
          "subject": [
            "Louise Cassidy-Williams"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Louise_Cassidy-Williams",
              "quote": "Louise Cassidy-Williams is the tritagonist of Grand Theft Auto: Vice City Stories, and love interest to protagonist, Victor \"Vic\" Vance."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Louise_Cassidy-Williams",
              "quote": "Louise Cassidy-Williams is a major character in Grand Theft Auto: Vice City Stories."
            }
          ],
          "prompt": "في GTA، مين هذي الشخصية؟",
          "accepted": [
            "Louise Cassidy-Williams",
            "Louise",
            "لويز",
            "لويز كاسيدي"
          ]
        },
        {
          "key": "gta-vice-city-stories-marty-jay-williams",
          "difficulty": "hard",
          "brief": "The official picture of Marty Jay Williams («Marty Jay Williams» in the game), a character in Grand Theft Auto: Vice City Stories: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it. القنبلة: the answer is typed.",
          "subject": [
            "Marty Jay Williams"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Marty_Jay_Williams",
              "quote": "Marty Jay Williams is the quaternary antagonist of Grand Theft Auto: Vice City Stories."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Marty_Jay_Williams",
              "quote": "Marty Jay Williams is the head of his own gang in 1984, the setting of Grand Theft Auto: Vice City Stories."
            }
          ],
          "prompt": "في GTA، مين هذي الشخصية؟",
          "accepted": [
            "Marty Jay Williams",
            "Marty",
            "Marty Williams",
            "مارتي",
            "مارتي ويليامز"
          ]
        },
        {
          "key": "gta-iv-niko-bellic",
          "difficulty": "easy",
          "brief": "The official picture of Niko Bellic («Niko Bellic» in the game), a character in Grand Theft Auto IV: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it. القنبلة: the answer is typed.",
          "subject": [
            "Niko Bellic"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Niko_Bellic",
              "quote": "Niko Bellic (Serbian: Нико Белић, Latinica: Niko Belić) is the protagonist of Grand Theft Auto IV, a supporting character in The Lost and Damned and The Ballad of Gay Tony and the overarching protagonist in Grand Theft Auto VI. He is also mentioned by Lester Crest and Patrick McReary in Grand Theft Auto V and by Agent ULP in Grand Theft Auto Online."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Niko_Bellic",
              "quote": "Niko Bellic (Croatian: Niko Belić) (Serbian: Нико Белић) is the playable protagonist of Grand Theft Auto IV. Born 1978 in Yugoslavia, he worked as a soldier in the Yugoslav Wars during adolescence; as a young man he worked as a smuggler across the Adriatic Sea. In 2008, he moved to Liberty City to get rich with his cousin Roman, but instead ended up involved in a life of crime."
            }
          ],
          "prompt": "في GTA، مين هذي الشخصية؟",
          "accepted": [
            "Niko Bellic",
            "Niko",
            "نيكو",
            "نيكو بيليك"
          ]
        },
        {
          "key": "gta-iv-roman-bellic",
          "difficulty": "easy",
          "brief": "The official picture of Roman Bellic («Roman Bellic» in the game), a character in Grand Theft Auto IV: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it. القنبلة: the answer is typed.",
          "subject": [
            "Roman Bellic"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Roman_Bellic",
              "quote": "Roman Bellic (Serbian: Роман Белић, Latinica: Roman Belić) is the deuteragonist and a friend in Grand Theft Auto IV and a minor character in The Lost and Damned and The Ballad of Gay Tony. Roman is the older cousin of GTA IVs protagonist, Niko Bellic."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Roman_Bellic",
              "quote": "Roman Bellic (Serbian: Роман Белић, Roman Belić) is a character in Grand Theft Auto IV and the 31-year old cousin of the game protagonist, Niko Bellic. Bellic was born in Eastern Europe in 1977 but moved to Liberty City in 1998, at age twenty-one. He later claims to be living the \"American Dream\" and that he has two women, four hot tubs and fifteen sports cars. This prompts Niko to join him in America, where Niko discovers he owns a small, gritty taxi firm, an apartment in Broker, and has large gambling debts, owed to the Albanians and Vladimir Glebov. Roman is also the boyfriend, later husband, of Mallorie Bardas, and the nephew of Milica Bellic. Roman has been arrested on two occasions: in 2005 for promoting gambling and in 2006 for public intoxication and disorderly conduct."
            }
          ],
          "prompt": "في GTA، مين هذي الشخصية؟",
          "accepted": [
            "Roman Bellic",
            "Roman",
            "رومان",
            "رومان بيليك"
          ]
        },
        {
          "key": "gta-iv-little-jacob",
          "difficulty": "medium",
          "brief": "The official picture of Little Jacob («Little Jacob» in the game), a character in Grand Theft Auto IV: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it. القنبلة: the answer is typed.",
          "subject": [
            "Little Jacob"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Little_Jacob",
              "quote": "\"Little\" Jacob Hughes is the tritagonist and a friend in Grand Theft Auto IV."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Little_Jacob",
              "quote": "\"Little\" Jacob Hughes is a character in the HD Universe and a prominent character in Grand Theft Auto IV, he is friends with Roman Bellic and becomes a good friend to protagonist Niko Bellic shortly after the start of the game. He is 26-year old Jamaican arms and drug dealer who lives at 1006, Dillion St in Schottler, Broker. Jacob is second-in-command and a good friend of Real Badman, and is part of the Hillside Posse. He operates from his home, and out of a pool hall called the Homebrew Café."
            }
          ],
          "prompt": "في GTA، مين هذي الشخصية؟",
          "accepted": [
            "Little Jacob",
            "Jacob",
            "ليتل جيكوب",
            "جيكوب",
            "جاكوب"
          ]
        },
        {
          "key": "gta-iv-brucie-kibbutz",
          "difficulty": "medium",
          "brief": "The official picture of Brucie Kibbutz («Brucie Kibbutz» in the game), a character in Grand Theft Auto IV: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it. القنبلة: the answer is typed.",
          "subject": [
            "Brucie Kibbutz"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Brucie_Kibbutz",
              "quote": "Bruce Motivation \"Brucie\" Kibbutz (born Bruce Kibbutz, Hebrew: בְּרוּס קִבּוּץ) is a central character and a friend in Grand Theft Auto IV, and a supporting character in The Ballad of Gay Tony and Grand Theft Auto Online."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Brucie_Kibbutz",
              "quote": "Bruce \"Brucie\" Kibbutz is a character in the HD Universe appearing in Grand Theft Auto IV, The Ballad of Gay Tony and Grand Theft Auto Online. He is a young, rich luxury automotive entrepeneur, a 31-year old fitness enthusiast and lifestyle coach (very much in the vein of English entrepreneur [http://www.scottalexander.tv/welcome.php Scott Alexander], \"the most vain man in Britain\"). According to his website, he legally changed his middle name to Motivation."
            }
          ],
          "prompt": "في GTA، مين هذي الشخصية؟",
          "accepted": [
            "Brucie Kibbutz",
            "Brucie",
            "بروسي",
            "بروسي كيبوتز"
          ]
        },
        {
          "key": "gta-iv-packie-mcreary",
          "difficulty": "medium",
          "brief": "The official picture of Patrick McReary («Packie McReary» in the game), a character in Grand Theft Auto IV: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it. القنبلة: the answer is typed.",
          "subject": [
            "Packie McReary",
            "Patrick McReary"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Patrick_McReary",
              "quote": "Patrick \"Packie\" McReary (Irish: Pádraig Mac Ruairí) is a central character and a friend in Grand Theft Auto IV, a cameo character in The Lost and Damned, a supporting character in The Ballad of Gay Tony, and a minor character in Grand Theft Auto V. In the latter, he appears in a random event and based on its outcome, he can become an optional heist accomplice. In the Grand Theft Auto Online update The Diamond Casino Heist, he returns as a recruitable member for the heist in 2019."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Patrick_McReary",
              "quote": "Patrick \"Packie\" McReary (Irish: Pádraig Mac Ruairí) is a character in the HD Universe appearing in Grand Theft Auto IV and Grand Theft Auto V. Packie is a 29-year old member of the Irish Mob and the youngest brother of the McReary family. He acts as a boss, partner, and friend in GTA IV, and as a gunman for hire in GTA V. Once the player has Packie's friendship and respect percentages to a certain level, Niko may call Packie and request a car bomb. Packie will leave it in the player's general location, and once picked up it may be attached to any vehicle and remote detonated via cell phone."
            }
          ],
          "prompt": "في GTA، مين هذي الشخصية؟",
          "accepted": [
            "Packie McReary",
            "Packie",
            "Patrick McReary",
            "باكي",
            "باكي مكريري"
          ]
        },
        {
          "key": "gta-iv-dimitri-rascalov",
          "difficulty": "medium",
          "brief": "The official picture of Dimitri Rascalov («Dimitri Rascalov» in the game), a character in Grand Theft Auto IV: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it. القنبلة: the answer is typed.",
          "subject": [
            "Dimitri Rascalov"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Dimitri_Rascalov",
              "quote": "Dimitri Rascalov (Russian: Дмитрий Раскалов) is a character appearing as the main antagonist of Grand Theft Auto IV. He is also mentioned in The Lost and Damned and The Ballad of Gay Tony."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Dimitri_Rascalov",
              "quote": "Dimitri Rascalov (Russian: Дмитрий Раскалoв) is a character in the HD Universe and the main antagonist of Grand Theft Auto IV. He initially serves as the right hand man to Mikhail Faustin; however, Faustin's instability would lead Dimitri to betray him. After Faustin's assassination, Dimitri becomes an influential criminal in Liberty City."
            }
          ],
          "prompt": "في GTA، مين هذي الشخصية؟",
          "accepted": [
            "Dimitri Rascalov",
            "Dimitri",
            "ديميتري",
            "دميتري",
            "ديميتري راسكالوف"
          ]
        },
        {
          "key": "gta-iv-vlad-glebov",
          "difficulty": "hard",
          "brief": "The official picture of Vladimir Glebov («Vlad Glebov» in the game), a character in Grand Theft Auto IV: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it. القنبلة: the answer is typed.",
          "subject": [
            "Vlad Glebov",
            "Vladimir Glebov"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Vladimir_Glebov",
              "quote": "Vladimir \"Vlad\" Glebov (Russian: Владимир Глебов) is a main character and the quaternary antagonist in Grand Theft Auto IV, appearing as the first antagonist in the first half of the storyline and a cameo character in The Lost and Damned."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Vladimir_Glebov",
              "quote": "Vladimir \"Vlad\" Glebov (Russian: Владимир Глебов) is a major character in Grand Theft Auto IV, appearing early during GTA IV's storyline."
            }
          ],
          "prompt": "في GTA، مين هذي الشخصية؟",
          "accepted": [
            "Vlad Glebov",
            "Vlad",
            "Vladimir Glebov",
            "فلاد",
            "فلاد غليبوف"
          ]
        },
        {
          "key": "the-lost-and-damned-johnny-klebitz",
          "difficulty": "medium",
          "brief": "The official picture of Johnny Klebitz («Johnny Klebitz» in the game), a character in Grand Theft Auto IV: The Lost and Damned: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it. القنبلة: the answer is typed.",
          "subject": [
            "Johnny Klebitz"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Johnny_Klebitz",
              "quote": "Jonathan \"Johnny\" Klebitz is a character in the . He appears as a supporting character in Grand Theft Auto IV and The Ballad of Gay Tony, the protagonist of The Lost and Damned, a minor character in Grand Theft Auto V, and makes a posthumous cameo appearance in Grand Theft Auto Online as part of the continuation of the San Andreas Mercenaries update."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Johnny_Klebitz",
              "quote": "Jonathan \"Johnny\" Klebitz is a 34-year old character in the HD Universe, appearing in Grand Theft Auto IV, The Lost and Damned, The Ballad of Gay Tony and Grand Theft Auto V, the second of which he is the protagonist for. In 2008, Johnny is the acting president of the Alderney Chapter of The Lost Brotherhood motorcycle gang, while the gang's leader, Billy Grey, was incarcerated. While he is the leader, Klebitz maintains a relative peace between The Lost Brotherhood and the gang's rival, The Angels of Death. Later in 2013 Johnny becomes the Vice President of the Los Santos Chapter."
            }
          ],
          "prompt": "في GTA، مين هذي الشخصية؟",
          "accepted": [
            "Johnny Klebitz",
            "Johnny",
            "جوني",
            "جوني كليبيتز"
          ]
        },
        {
          "key": "the-lost-and-damned-billy-grey",
          "difficulty": "hard",
          "brief": "The official picture of Billy Grey («Billy Grey» in the game), a character in Grand Theft Auto IV: The Lost and Damned: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it. القنبلة: the answer is typed.",
          "subject": [
            "Billy Grey"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Billy_Grey",
              "quote": "William \"Billy\" Grey is the main antagonist of The Lost and Damned, a minor character in The Ballad of Gay Tony and is mentioned in Grand Theft Auto V."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Billy_Grey",
              "quote": "William \"Billy\" Grey is a character in the HD Universe and in 2008, the President of the Alderney Chapter of The Lost MC, who occasionally passed on control to the Vice President Johnny Klebitz. He is the main antagonist of The Lost and Damned."
            }
          ],
          "prompt": "في GTA، مين هذي الشخصية؟",
          "accepted": [
            "Billy Grey",
            "Billy",
            "بيلي",
            "بيلي جراي",
            "بيلي غراي"
          ]
        },
        {
          "key": "the-lost-and-damned-jim-fitzgerald",
          "difficulty": "hard",
          "brief": "The official picture of Jim Fitzgerald («Jim Fitzgerald» in the game), a character in Grand Theft Auto IV: The Lost and Damned: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it. القنبلة: the answer is typed.",
          "subject": [
            "Jim Fitzgerald"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Jim_Fitzgerald",
              "quote": "James \"Jim\" Fitzgerald is a minor character in Grand Theft Auto IV, and the deuteragonist and a friend in The Lost and Damned."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Jim_Fitzgerald",
              "quote": "James \"Jim\" Fitzgerald is a character in the HD Universe, appearing in Grand Theft Auto IV and The Lost and Damned. He is a former U.S. Marine, who later became the Treasurer of The Lost Brotherhood, Alderney Chapter. ."
            }
          ],
          "prompt": "في GTA، مين هذي الشخصية؟",
          "accepted": [
            "Jim Fitzgerald",
            "Jim",
            "جيم",
            "جيم فيتزجيرالد"
          ]
        },
        {
          "key": "the-lost-and-damned-ashley-butler",
          "difficulty": "hard",
          "brief": "The official picture of Ashley Butler («Ashley Butler» in the game), a character in Grand Theft Auto IV: The Lost and Damned: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it. القنبلة: the answer is typed.",
          "subject": [
            "Ashley Butler"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Ashley_Butler",
              "quote": "Ashley \"Ash\" Butler is a minor character in Grand Theft Auto IV, the tritagonist of The Lost and Damned, and a minor character in Grand Theft Auto V."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Ashley_Butler",
              "quote": "Ashley Butler (1981 - 2013) is a character in the HD Universe who appears in Grand Theft Auto IV as a minor character, appears in The Lost and Damned as a supporting character and appears in Grand Theft Auto V as a minor character. She is the ex \"old lady\" of Johnny Klebitz, the former President and Vice President of the Alderney chapter of The Lost Brotherhood motorcycle gang and was once a known associate of Ray Boccino, a capo of the Pegorino Family. She is voiced by Traci Godfrey in her two appearances."
            }
          ],
          "prompt": "في GTA، مين هذي الشخصية؟",
          "accepted": [
            "Ashley Butler",
            "Ashley",
            "آشلي",
            "اشلي",
            "آشلي بتلر"
          ]
        },
        {
          "key": "the-ballad-of-gay-tony-luis-lopez",
          "difficulty": "medium",
          "brief": "The official picture of Luis Fernando Lopez («Luis Lopez» in the game), a character in Grand Theft Auto: The Ballad of Gay Tony: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it. القنبلة: the answer is typed.",
          "subject": [
            "Luis Lopez",
            "Luis Fernando Lopez"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Luis_Fernando_Lopez",
              "quote": "Luis Fernando Lopez is a supporting character appearing in Grand Theft Auto IV and The Lost and Damned and the protagonist of The Ballad of Gay Tony. He is also mentioned in Grand Theft Auto Online."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Luis_Fernando_Lopez",
              "quote": "Luis Fernando Lopez is a character in the HD Universe, appearing in Grand Theft Auto IV, The Lost and Damned and The Ballad of Gay Tony, the third of which he is the protagonist. In the game, he is Tony Prince's 25-year old bodyguard and business associate (making Luis the youngest of Grand Theft Auto IV's three protagonists)."
            }
          ],
          "prompt": "في GTA، مين هذي الشخصية؟",
          "accepted": [
            "Luis Lopez",
            "Luis",
            "Luis Fernando Lopez",
            "لويس",
            "لويس لوبيز"
          ]
        },
        {
          "key": "the-ballad-of-gay-tony-gay-tony",
          "difficulty": "medium",
          "brief": "The official picture of Tony Prince («Gay Tony» in the game), a character in Grand Theft Auto: The Ballad of Gay Tony: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it. القنبلة: the answer is typed.",
          "subject": [
            "Gay Tony",
            "Tony Prince"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Tony_Prince",
              "quote": "Anthony \"Tony\" Prince, also known as Gay Tony, is a minor character in Grand Theft Auto IV and The Lost and Damned, the titular deuteragonist of The Ballad of Gay Tony, and a main character in Grand Theft Auto Online introduced in the After Hours update."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Gay_Tony",
              "quote": "Anthony Prince, otherwise known as Gay Tony or Tony Prince, is a nightclub entrepreneur in the GTA IV Era, and the owner of both Maisonette 9 and Hercules. Tony plays a major role in the episodic pack The Ballad of Gay Tony, as its name suggests."
            }
          ],
          "prompt": "في GTA، مين هذي الشخصية؟",
          "accepted": [
            "Gay Tony",
            "Tony Prince",
            "قاي توني",
            "غاي توني",
            "توني برنس"
          ]
        },
        {
          "key": "the-ballad-of-gay-tony-yusuf-amir",
          "difficulty": "hard",
          "brief": "The official picture of Yusuf Amir («Yusuf Amir» in the game), a character in Grand Theft Auto: The Ballad of Gay Tony: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it. القنبلة: the answer is typed.",
          "subject": [
            "Yusuf Amir"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Yusuf_Amir",
              "quote": "Yusuf Amir (Arabic: يوسف أمير) is the tritagonist in The Ballad of Gay Tony and a main character in Grand Theft Auto Online, as part of The Chop Shop update. Prior to his physical debut, he was briefly mentioned in Grand Theft Auto IV."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Yusuf_Amir",
              "quote": "Yusuf Amir (Arabic: يوسف امير) is a character mentioned in Grand Theft Auto IV and first appears in The Ballad of Gay Tony. He is voiced by British-Iranian comedian Omid Djalili."
            }
          ],
          "prompt": "في GTA، مين هذي الشخصية؟",
          "accepted": [
            "Yusuf Amir",
            "Yusuf",
            "يوسف",
            "يوسف أمير",
            "يوسف امير"
          ]
        },
        {
          "key": "the-ballad-of-gay-tony-ray-bulgarin",
          "difficulty": "hard",
          "brief": "The official picture of Ray Bulgarin («Ray Bulgarin» in the game), a character in Grand Theft Auto: The Ballad of Gay Tony: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it. القنبلة: the answer is typed.",
          "subject": [
            "Ray Bulgarin"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Ray_Bulgarin",
              "quote": "Ray Bulgarin (Russian: Рэй Булгарин) is one of the overarching antagonists in Grand Theft Auto IV and the main antagonist of The Ballad of Gay Tony."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Ray_Bulgarin",
              "quote": "Ray Bulgarin (Russian: Рэй Булгарин) is a character in the HD Universe and is a 50-year old Russian mobster appearing as a minor antagonist in Grand Theft Auto IV and the main antagonist of The Ballad of Gay Tony. He is an extremely wealthy, powerful Russian crime lord operating across the Adriatic Sea and also in Liberty City until he was deported in 1989. He returns to seek revenge on Niko Bellic for losing a shipment of people, and others involved in the loss of his diamonds."
            }
          ],
          "prompt": "في GTA، مين هذي الشخصية؟",
          "accepted": [
            "Ray Bulgarin",
            "Bulgarin",
            "راي بولغارين",
            "بولغارين",
            "بلغارين"
          ]
        },
        {
          "key": "gta-v-michael",
          "difficulty": "easy",
          "brief": "The official picture of Michael De Santa («Michael» in the game), a character in Grand Theft Auto V: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it. القنبلة: the answer is typed.",
          "subject": [
            "Michael",
            "Michael De Santa"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Michael_De_Santa",
              "quote": "Michael De Santa, formerly Michael Townley, is a character appearing as one of the three protagonists in Grand Theft Auto V, alongside Franklin Clinton and Trevor Philips, and as a main character in Grand Theft Auto Online as part of the A Safehouse in the Hills update. He is also mentioned in ."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Michael_De_Santa",
              "quote": "Michael De Santa (born in 1968 as Michael Townley) is a character in the HD Universe who appears as one of the three protagonists in Grand Theft Auto V. He is a retired bank robber forced to return to his criminal activity due to a lack of money while remaining under the protection of FIB agent Dave Norton. He is the husband of Amanda and father of both Jimmy and Tracey. He is voiced by Ned Luke."
            }
          ],
          "prompt": "في GTA، مين هذي الشخصية؟",
          "accepted": [
            "Michael",
            "Michael De Santa",
            "مايكل",
            "مايكل دي سانتا"
          ]
        },
        {
          "key": "gta-v-franklin",
          "difficulty": "easy",
          "brief": "The official picture of Franklin Clinton («Franklin» in the game), a character in Grand Theft Auto V: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it. القنبلة: the answer is typed.",
          "subject": [
            "Franklin",
            "Franklin Clinton"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Franklin_Clinton",
              "quote": "Franklin Clinton is a character appearing as one of the three protagonists in Grand Theft Auto V, along with Michael De Santa and Trevor Philips, and as a main character in Grand Theft Auto Online as part of The Contract update. He also appears as one of the two playable characters of the Short Trips mission series and the Double Down Adversary Modes, along with Lamar Davis, and is mentioned in Grand Theft Auto VI."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Franklin_Clinton",
              "quote": "Franklin Clinton is a 25 year old character in the HD Universe who appears as a protagonist in Grand Theft Auto V. He is a member of The Families. Previously of the Chamberlain Gangster Families set, by 2013 Franklin has branched off with his best friend Lamar Davis into a separate set: Forum Drive Gangsters. He is voiced by Shawn \"Solo\" Fonteno."
            }
          ],
          "prompt": "في GTA، مين هذي الشخصية؟",
          "accepted": [
            "Franklin",
            "Franklin Clinton",
            "فرانكلين",
            "فرانكلن",
            "فرانكلين كلينتون"
          ]
        },
        {
          "key": "gta-v-trevor",
          "difficulty": "easy",
          "brief": "The official picture of Trevor Philips («Trevor» in the game), a character in Grand Theft Auto V: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it. القنبلة: the answer is typed.",
          "subject": [
            "Trevor",
            "Trevor Philips"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Trevor_Philips",
              "quote": "Trevor Philips is a character appearing as one of the three protagonists of Grand Theft Auto V, along with Michael De Santa and Franklin Clinton, and as a main character in Grand Theft Auto Online. He is also mentioned in ."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Trevor_Philips",
              "quote": "Trevor Philips is a Canadian character in the HD Universe who appears as one of the protagonists in Grand Theft Auto V and as a main character in Grand Theft Auto Online. He is voiced by Steven Ogg."
            }
          ],
          "prompt": "في GTA، مين هذي الشخصية؟",
          "accepted": [
            "Trevor",
            "Trevor Philips",
            "تريفور",
            "تريفر",
            "تريفور فيليبس"
          ]
        },
        {
          "key": "gta-v-lamar",
          "difficulty": "easy",
          "brief": "The official picture of Lamar Davis («Lamar» in the game), a character in Grand Theft Auto V: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it. القنبلة: the answer is typed.",
          "subject": [
            "Lamar",
            "Lamar Davis"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Lamar_Davis",
              "quote": "Lamar Davis is a character appearing as a central character and deuteragonist to Franklin Clinton in Grand Theft Auto V and a main character in Grand Theft Auto Online. He is also one of the two playable characters, along with Franklin, of the Short Trips missions and the Double Down Adversary Modes, included as part of The Contract update."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Lamar_Davis",
              "quote": "Lamar Davis is a character in the HD Universe who appears as a supporting character in Grand Theft Auto V and a main character in Grand Theft Auto Online. He is voiced by Slink Johnson."
            }
          ],
          "prompt": "في GTA، مين هذي الشخصية؟",
          "accepted": [
            "Lamar",
            "Lamar Davis",
            "لامار",
            "لامار ديفيس"
          ]
        },
        {
          "key": "gta-v-lester",
          "difficulty": "medium",
          "brief": "The official picture of Lester Crest («Lester» in the game), a character in Grand Theft Auto V: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it. القنبلة: the answer is typed.",
          "subject": [
            "Lester",
            "Lester Crest"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Lester_Crest",
              "quote": "Lester Crest (also known as Long John Teabag/LJT) is a character appearing as a central character and the main deuteragonist in Grand Theft Auto V, and as a main character in Grand Theft Auto Online."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Lester_Crest",
              "quote": "Lester Crest is a character in the HD Universe who appears as a supporting character in Grand Theft Auto V and as a main character in Grand Theft Auto Online. He is voiced by Jay Klaitz."
            }
          ],
          "prompt": "في GTA، مين هذي الشخصية؟",
          "accepted": [
            "Lester",
            "Lester Crest",
            "ليستر",
            "ليستر كريست"
          ]
        },
        {
          "key": "gta-v-jimmy",
          "difficulty": "medium",
          "brief": "The official picture of Jimmy De Santa («Jimmy» in the game), a character in Grand Theft Auto V: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it. القنبلة: the answer is typed.",
          "subject": [
            "Jimmy",
            "Jimmy De Santa"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Jimmy_De_Santa",
              "quote": "James \"Jimmy\" De Santa, formerly James Townley, is a main character appearing as a tritagonist to Michael De Santa in Grand Theft Auto V, a supporting character in Grand Theft Auto Online, introduced in The Diamond Casino Heist update, and a minor character in ."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Jimmy_De_Santa",
              "quote": "James \"Jimmy\" De Santa is a in the HD Universe who appears as a supporting character in Grand Theft Auto V. He is voiced by Danny Tamberelli."
            }
          ],
          "prompt": "في GTA، مين هذي الشخصية؟",
          "accepted": [
            "Jimmy",
            "Jimmy De Santa",
            "جيمي",
            "جيمي دي سانتا"
          ]
        },
        {
          "key": "gta-v-dave-norton",
          "difficulty": "hard",
          "brief": "The official picture of Dave Norton («Dave Norton» in the game), a character in Grand Theft Auto V: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it. القنبلة: the answer is typed.",
          "subject": [
            "Dave Norton"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Dave_Norton",
              "quote": "David \"Dave\" Norton is a character appearing as a central character and deuteragonist to Michael De Santa in Grand Theft Auto V. He also has a minor voice-only role in ."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Dave_Norton",
              "quote": "David \"Dave\" Norton is a character HD Universe appearing in Grand Theft Auto V as a major supporting character."
            }
          ],
          "prompt": "في GTA، مين هذي الشخصية؟",
          "accepted": [
            "Dave Norton",
            "Dave",
            "Norton",
            "ديف نورتن",
            "ديف نورتون",
            "ديف"
          ]
        },
        {
          "key": "gta-v-devin-weston",
          "difficulty": "hard",
          "brief": "The official picture of Devin Weston («Devin Weston» in the game), a character in Grand Theft Auto V: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it. القنبلة: the answer is typed.",
          "subject": [
            "Devin Weston"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Devin_Weston",
              "quote": "Devin Weston is a character appearing as a central character and the main antagonist of Grand Theft Auto V. He also makes a posthumous cameo appearance in Grand Theft Auto Online as part of The Kortz Center Heist update."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Devin_Weston",
              "quote": "Devin Weston is a character in the HD Universe appearing as a main character and one of the two main antagonists in Grand Theft Auto V. He is an influential billionaire hedge fund manager in the state of San Andreas, a developer of condo towers and shopping malls, and minority shareholder of Merryweather Security Consulting. He is voiced by Jonathan Walker."
            }
          ],
          "prompt": "في GTA، مين هذي الشخصية؟",
          "accepted": [
            "Devin Weston",
            "Devin",
            "Weston",
            "ديفين ويستن",
            "ديفين ويستون",
            "ديفين"
          ]
        }
      ],
      "pausedFor": [
        "marhala"
      ],
      "pausedReason": "بيتها القنبلة (قرار المالك 2026-12-12): انتقلت من المرحلة، والجواب اسم يُكتب بسرعة بدل أربعة خيارات. تقييم المرحلة باقٍ: ترجع لها بحذف marhala من pausedFor."
    },
    {
      "familyKey": "entry-from-cover-or-map",
      "name": "الجزء من غلافه أو خريطته",
      "description": "غلاف جزء من GTA أو خريطة مدينته. الغلاف في القنبلة: «أي جزء من GTA هذا الغلاف؟» والجواب اسم الجزء يُكتب بسرعة (San Andreas / GTA SA / سان أندرياس). الخريطة في المرحلة: «أي جزء من GTA؟» والخيارات أجزاء قريبة منه. السؤال والأجوبة والخيارات من bank بالحرف (content-sources/video-games/gta/entries.json): سؤال واحد لكل غلاف وواحد لكل خريطة.",
      "playerSolve": "تشوف الغلاف وتكتب الجزء بسرعة، أو تشوف خريطة المدينة وتختار الجزء",
      "modality": "image",
      "mechanicFit": {
        "marhala": "EXCELLENT",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "EXCELLENT",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "match",
        "multiple_choice"
      ],
      "status": "active",
      "evidenceType": "image",
      "imageAcquisition": "retrieve",
      "variants": [
        {
          "key": "cover",
          "name": "قطعة من الغلاف",
          "brief": "القنبلة: قصّة من غلاف الجزء (box art) بدون اسم اللعبة أو شعارها، والجواب اسم الجزء مكتوب. الغلاف من صفحة الجزء في GTA Fandom أو Wikipedia؛ الشعار مكتوب فيه اسم الجزء، فإذا ما لقى المحرك صورة بدون الشعار يقصّها المراجع من شاشة الوسائط (قصّ موجود، derivedFromUrl).",
          "capacity": 11,
          "pausedFor": [
            "marhala"
          ]
        },
        {
          "key": "map",
          "name": "خريطة المدينة",
          "brief": "خريطة المدينة كما في اللعبة (ملف الخريطة في GTA Fandom). الخيارات ما فيها جزء بنفس الخريطة (LCS مع III، VCS مع VC، حلقات IV مع IV) لأن الخريطة ما تفرّق بينها.",
          "capacity": 6,
          "pausedFor": [
            "bomb"
          ]
        }
      ],
      "bank": [
        {
          "key": "cover-gta-iii",
          "variant": "cover",
          "difficulty": "medium",
          "brief": "Cover (box art) of Grand Theft Auto III (2001), cropped so the title/logo does not show. Sources: GTA Fandom https://gta.fandom.com/wiki/File:GTA3_Box_Art.jpg and Wikipedia https://en.wikipedia.org/wiki/Grand_Theft_Auto_III.",
          "subject": [
            "GTA III",
            "Grand Theft Auto III"
          ],
          "prompt": "أي جزء من GTA هذا الغلاف؟",
          "accepted": [
            "GTA III",
            "GTA 3",
            "Grand Theft Auto III",
            "قراند 3",
            "جي تي اي 3"
          ]
        },
        {
          "key": "map-gta-iii",
          "variant": "map",
          "difficulty": "medium",
          "brief": "City map of Grand Theft Auto III (Liberty City (3D Universe)), the game's own map. Source: GTA Fandom https://gta.fandom.com/wiki/File:GTA_III_Map.png.",
          "subject": [
            "GTA III",
            "Grand Theft Auto III"
          ],
          "prompt": "أي جزء من GTA؟",
          "options": [
            "GTA III",
            "GTA IV",
            "GTA Vice City",
            "GTA San Andreas"
          ],
          "reasons": [
            "نفس اسم المدينة بس بخريطة HD مختلفة",
            "جزء ثلاثي الأبعاد قريب منه",
            "جزء ثلاثي الأبعاد قريب منه"
          ]
        },
        {
          "key": "cover-gta-vice-city",
          "variant": "cover",
          "difficulty": "medium",
          "brief": "Cover (box art) of Grand Theft Auto: Vice City (2002), cropped so the title/logo does not show. Sources: GTA Fandom https://gta.fandom.com/wiki/File:GTA_Vice_City_Box_Art.jpg and Wikipedia https://en.wikipedia.org/wiki/Grand_Theft_Auto:_Vice_City.",
          "subject": [
            "GTA Vice City",
            "Grand Theft Auto: Vice City"
          ],
          "prompt": "أي جزء من GTA هذا الغلاف؟",
          "accepted": [
            "GTA Vice City",
            "Vice City",
            "GTA VC",
            "فايس سيتي",
            "قراند فايس سيتي"
          ]
        },
        {
          "key": "map-gta-vice-city",
          "variant": "map",
          "difficulty": "medium",
          "brief": "City map of Grand Theft Auto: Vice City (Vice City (1986)), the game's own map. Source: GTA Fandom https://gta.fandom.com/wiki/File:ViceCity-GTAVC-MapHD.jpg.",
          "subject": [
            "GTA Vice City",
            "Grand Theft Auto: Vice City"
          ],
          "prompt": "أي جزء من GTA؟",
          "options": [
            "GTA Vice City",
            "GTA III",
            "GTA San Andreas",
            "GTA V"
          ],
          "reasons": [
            "مدينة جزر قبله بسنة",
            "خريطة ثلاثية الأبعاد قريبة",
            "مدينة ساحلية مشمسة مثلها"
          ]
        },
        {
          "key": "cover-gta-san-andreas",
          "variant": "cover",
          "difficulty": "easy",
          "brief": "Cover (box art) of Grand Theft Auto: San Andreas (2004), cropped so the title/logo does not show. Sources: GTA Fandom https://gta.fandom.com/wiki/File:CoverArt-GTASA.png and Wikipedia https://en.wikipedia.org/wiki/Grand_Theft_Auto:_San_Andreas.",
          "subject": [
            "GTA San Andreas",
            "Grand Theft Auto: San Andreas"
          ],
          "prompt": "أي جزء من GTA هذا الغلاف؟",
          "accepted": [
            "GTA San Andreas",
            "San Andreas",
            "GTA SA",
            "سان أندرياس",
            "سان اندرياس",
            "قراند سان أندرياس"
          ]
        },
        {
          "key": "map-gta-san-andreas",
          "variant": "map",
          "difficulty": "easy",
          "brief": "City map of Grand Theft Auto: San Andreas (State of San Andreas (Los Santos, San Fierro, Las Venturas)), the game's own map. Source: GTA Fandom https://gta.fandom.com/wiki/File:StateofSanAndreas-GTASA-StreetMap.png.",
          "subject": [
            "GTA San Andreas",
            "Grand Theft Auto: San Andreas"
          ],
          "prompt": "أي جزء من GTA؟",
          "options": [
            "GTA San Andreas",
            "GTA V",
            "GTA Vice City",
            "GTA IV"
          ],
          "reasons": [
            "نفس الولاية بس خريطة HD مختلفة",
            "خريطة ثلاثية الأبعاد قريبة",
            "خريطة مدينة كبيرة"
          ]
        },
        {
          "key": "cover-gta-liberty-city-stories",
          "variant": "cover",
          "difficulty": "hard",
          "brief": "Cover (box art) of Grand Theft Auto: Liberty City Stories (2005), cropped so the title/logo does not show. Sources: GTA Fandom https://gta.fandom.com/wiki/File:CoverArt-GTALCS.png and Wikipedia https://en.wikipedia.org/wiki/Grand_Theft_Auto:_Liberty_City_Stories.",
          "subject": [
            "GTA Liberty City Stories",
            "Grand Theft Auto: Liberty City Stories"
          ],
          "prompt": "أي جزء من GTA هذا الغلاف؟",
          "accepted": [
            "GTA Liberty City Stories",
            "Liberty City Stories",
            "LCS",
            "ليبرتي سيتي ستوريز"
          ]
        },
        {
          "key": "cover-gta-vice-city-stories",
          "variant": "cover",
          "difficulty": "hard",
          "brief": "Cover (box art) of Grand Theft Auto: Vice City Stories (2006), cropped so the title/logo does not show. Sources: GTA Fandom https://gta.fandom.com/wiki/File:GTAVCS-Cover.jpg and Wikipedia https://en.wikipedia.org/wiki/Grand_Theft_Auto:_Vice_City_Stories.",
          "subject": [
            "GTA Vice City Stories",
            "Grand Theft Auto: Vice City Stories"
          ],
          "prompt": "أي جزء من GTA هذا الغلاف؟",
          "accepted": [
            "GTA Vice City Stories",
            "Vice City Stories",
            "VCS",
            "فايس سيتي ستوريز"
          ]
        },
        {
          "key": "cover-gta-advance",
          "variant": "cover",
          "difficulty": "hard",
          "brief": "Cover (box art) of Grand Theft Auto Advance (2004), cropped so the title/logo does not show. Sources: GTA Fandom https://gta.fandom.com/wiki/File:GTAA-SocialClubCover.jpg and Wikipedia https://en.wikipedia.org/wiki/Grand_Theft_Auto_Advance.",
          "subject": [
            "GTA Advance",
            "Grand Theft Auto Advance"
          ],
          "prompt": "أي جزء من GTA هذا الغلاف؟",
          "accepted": [
            "GTA Advance",
            "Grand Theft Auto Advance",
            "جي تي اي أدفانس",
            "قراند أدفانس"
          ]
        },
        {
          "key": "cover-gta-chinatown-wars",
          "variant": "cover",
          "difficulty": "hard",
          "brief": "Cover (box art) of Grand Theft Auto: Chinatown Wars (2009), cropped so the title/logo does not show. Sources: GTA Fandom https://gta.fandom.com/wiki/File:CoverArt-GTACW.png and Wikipedia https://en.wikipedia.org/wiki/Grand_Theft_Auto:_Chinatown_Wars.",
          "subject": [
            "GTA Chinatown Wars",
            "Grand Theft Auto: Chinatown Wars"
          ],
          "prompt": "أي جزء من GTA هذا الغلاف؟",
          "accepted": [
            "GTA Chinatown Wars",
            "Chinatown Wars",
            "تشايناتاون وورز",
            "شايناتاون وورز"
          ]
        },
        {
          "key": "map-gta-chinatown-wars",
          "variant": "map",
          "difficulty": "hard",
          "brief": "City map of Grand Theft Auto: Chinatown Wars (Liberty City (HD Universe, without Alderney)), the game's own map. Source: GTA Fandom https://gta.fandom.com/wiki/File:LibertyCity-GTACW-Map.jpg.",
          "subject": [
            "GTA Chinatown Wars",
            "Grand Theft Auto: Chinatown Wars"
          ],
          "prompt": "أي جزء من GTA؟",
          "options": [
            "GTA Chinatown Wars",
            "GTA III",
            "GTA Advance",
            "GTA Vice City Stories"
          ],
          "reasons": [
            "نفس اسم المدينة بخريطة قديمة",
            "جزء محمول في Liberty City القديمة",
            "جزء محمول آخر"
          ]
        },
        {
          "key": "cover-gta-iv",
          "variant": "cover",
          "difficulty": "medium",
          "brief": "Cover (box art) of Grand Theft Auto IV (2008), cropped so the title/logo does not show. Sources: GTA Fandom https://gta.fandom.com/wiki/File:GTAIV-Boxart.jpg and Wikipedia https://en.wikipedia.org/wiki/Grand_Theft_Auto_IV.",
          "subject": [
            "GTA IV",
            "Grand Theft Auto IV"
          ],
          "prompt": "أي جزء من GTA هذا الغلاف؟",
          "accepted": [
            "GTA IV",
            "GTA 4",
            "Grand Theft Auto IV",
            "قراند 4",
            "جي تي اي 4"
          ]
        },
        {
          "key": "map-gta-iv",
          "variant": "map",
          "difficulty": "medium",
          "brief": "City map of Grand Theft Auto IV (Liberty City (HD Universe)), the game's own map. Source: GTA Fandom https://gta.fandom.com/wiki/File:LibertyCity-GTAIV-Map.png.",
          "subject": [
            "GTA IV",
            "Grand Theft Auto IV"
          ],
          "prompt": "أي جزء من GTA؟",
          "options": [
            "GTA IV",
            "GTA III",
            "GTA V",
            "GTA San Andreas"
          ],
          "reasons": [
            "نفس اسم المدينة بخريطة قديمة مختلفة",
            "خريطة HD مثلها",
            "خريطة كبيرة فيها جسور ومدن"
          ]
        },
        {
          "key": "cover-the-lost-and-damned",
          "variant": "cover",
          "difficulty": "hard",
          "brief": "Cover (box art) of Grand Theft Auto IV: The Lost and Damned (2009), cropped so the title/logo does not show. Sources: GTA Fandom https://gta.fandom.com/wiki/File:Tlad_boxart.JPG and Wikipedia https://en.wikipedia.org/wiki/Grand_Theft_Auto_IV:_The_Lost_and_Damned.",
          "subject": [
            "The Lost and Damned",
            "Grand Theft Auto IV: The Lost and Damned"
          ],
          "prompt": "أي جزء من GTA هذا الغلاف؟",
          "accepted": [
            "The Lost and Damned",
            "Lost and Damned",
            "TLAD",
            "ذا لوست آند دامند"
          ]
        },
        {
          "key": "cover-the-ballad-of-gay-tony",
          "variant": "cover",
          "difficulty": "hard",
          "brief": "Cover (box art) of Grand Theft Auto: The Ballad of Gay Tony (2009), cropped so the title/logo does not show. Sources: GTA Fandom https://gta.fandom.com/wiki/File:CoverArt-TBoGT.JPG and Wikipedia https://en.wikipedia.org/wiki/Grand_Theft_Auto:_The_Ballad_of_Gay_Tony.",
          "subject": [
            "The Ballad of Gay Tony",
            "Grand Theft Auto: The Ballad of Gay Tony"
          ],
          "prompt": "أي جزء من GTA هذا الغلاف؟",
          "accepted": [
            "The Ballad of Gay Tony",
            "Ballad of Gay Tony",
            "TBoGT",
            "ذا بالاد أوف قاي توني"
          ]
        },
        {
          "key": "cover-gta-v",
          "variant": "cover",
          "difficulty": "easy",
          "brief": "Cover (box art) of Grand Theft Auto V (2013), cropped so the title/logo does not show. Sources: GTA Fandom https://gta.fandom.com/wiki/File:CoverArt-GTAV.png and Wikipedia https://en.wikipedia.org/wiki/Grand_Theft_Auto_V.",
          "subject": [
            "GTA V",
            "Grand Theft Auto V"
          ],
          "prompt": "أي جزء من GTA هذا الغلاف؟",
          "accepted": [
            "GTA V",
            "GTA 5",
            "Grand Theft Auto V",
            "قراند 5",
            "جي تي اي 5"
          ]
        },
        {
          "key": "map-gta-v",
          "variant": "map",
          "difficulty": "easy",
          "brief": "City map of Grand Theft Auto V (Los Santos and Blaine County), the game's own map. Source: GTA Fandom https://gta.fandom.com/wiki/File:LosSantos-GTAV-Map.jpg.",
          "subject": [
            "GTA V",
            "Grand Theft Auto V"
          ],
          "prompt": "أي جزء من GTA؟",
          "options": [
            "GTA V",
            "GTA San Andreas",
            "GTA IV",
            "GTA Vice City"
          ],
          "reasons": [
            "نفس الولاية وLos Santos بخريطة قديمة",
            "خريطة HD قبلها",
            "مدينة ساحلية مشمسة"
          ]
        }
      ],
      "mechanicAngles": {
        "bomb": "الغلاف: قطعة من غلاف الجزء بدون اسمه، والجواب اسم الجزء يُكتب بسرعة",
        "marhala": "الخريطة: خريطة مدينة الجزء، والجواب واحد من أربعة أجزاء قريبة"
      }
    },
    {
      "familyKey": "collectible-counts",
      "name": "أرقام المقتنيات",
      "description": "كم قطعة من مقتنى مشهور موجودة في جزء من GTA (Flying Rats، Hidden Packages، Spray Tags، Oysters…)؛ رقم ثابت موثّق في مصدرين. السؤال والرقم والمؤشر من bank بالحرف (content-sources/video-games/gta/collectibles.json)، ومؤشر واحد مشترك للعائلة كلها (المدى من أكبر مجموعة مقتنيات في السلسلة، لا من جواب السؤال). التكرار: At most 25% of banked rows share one answer value (currently max 4 of 17 = 23.5% for 50, 3 of 17 = 17.6% for 100). Per batch: at most one 100 and one 50, and never two rows with the same answer value in one match; at most one row per collectible type per match (a rampage or stunt-jump row once). Pool is 17 banked rows, which is small: rotate rather than repeat within a session.",
      "playerSolve": "تتذكر كم جمعت منها، أو تقدّر من حجم المدينة وأرقام المقتنيات المعتادة",
      "modality": "numeric",
      "mechanicFit": {
        "marhala": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "closestSliderMode": "numeric-range",
      "status": "active",
      "evidenceType": "none",
      "capacity": 16,
      "bank": [
        {
          "key": "iii-hidden-packages",
          "difficulty": "easy",
          "brief": "GTA III: there are 100 Hidden Packages in the game (two sources, content-sources/video-games/gta/collectibles.json).",
          "subject": [
            "Hidden Packages"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom): Hidden Packages in GTA III",
              "url": "https://gta.fandom.com/wiki/Hidden_Packages_in_GTA_III",
              "quote": "There are 100 Hidden Packages located all around Liberty City"
            },
            {
              "source": "Grand Theft Wiki: Hidden Packages in GTA III",
              "url": "https://www.grandtheftwiki.com/Hidden_Packages_in_GTA_III",
              "quote": "has altogether 100 hidden packages to offer"
            }
          ],
          "prompt": "في GTA III، كم طرد مخفي (Hidden Packages) في مدينة ليبرتي؟",
          "correctValue": 100,
          "slider": {
            "min": 0,
            "max": 250,
            "step": 1,
            "unit": "طرد"
          }
        },
        {
          "key": "iii-rampages",
          "difficulty": "medium",
          "brief": "GTA III: there are 20 Rampages in the game (two sources, content-sources/video-games/gta/collectibles.json).",
          "subject": [
            "Rampages"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom): Rampages in GTA III",
              "url": "https://gta.fandom.com/wiki/Rampages_in_GTA_III",
              "quote": "There are a total of 20 Rampages located all around Liberty City"
            },
            {
              "source": "Grand Theft Wiki: Collectibles (GTA III section)",
              "url": "https://www.grandtheftwiki.com/Collectibles",
              "quote": "There are 20 Rampages in Liberty City."
            }
          ],
          "prompt": "في GTA III، كم تحدي هياج (Rampages) في مدينة ليبرتي؟",
          "correctValue": 20,
          "slider": {
            "min": 0,
            "max": 250,
            "step": 1,
            "unit": "تحدي"
          }
        },
        {
          "key": "vc-hidden-packages",
          "difficulty": "easy",
          "brief": "GTA Vice City: there are 100 Hidden Packages in the game (two sources, content-sources/video-games/gta/collectibles.json).",
          "subject": [
            "Hidden Packages"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom): Hidden Packages in GTA Vice City",
              "url": "https://gta.fandom.com/wiki/Hidden_Packages_in_GTA_Vice_City",
              "quote": "There are 100 Hidden Packages located all around Vice City"
            },
            {
              "source": "Grand Theft Wiki: Collectibles (GTA Vice City section)",
              "url": "https://www.grandtheftwiki.com/Collectibles",
              "quote": "There are 100 Hidden Packages show up as green \"tiki statues\" in Vice City."
            }
          ],
          "prompt": "في GTA Vice City، كم طرد مخفي (Hidden Packages) في المدينة؟",
          "correctValue": 100,
          "slider": {
            "min": 0,
            "max": 250,
            "step": 1,
            "unit": "طرد"
          }
        },
        {
          "key": "vc-rampages",
          "difficulty": "hard",
          "brief": "GTA Vice City: there are 35 Rampages in the game (two sources, content-sources/video-games/gta/collectibles.json).",
          "subject": [
            "Rampages"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom): Rampages in GTA Vice City",
              "url": "https://gta.fandom.com/wiki/Rampages_in_GTA_Vice_City",
              "quote": "There are a total of 35 Rampages located all around Vice City"
            },
            {
              "source": "Grand Theft Wiki: Collectibles (GTA Vice City section)",
              "url": "https://www.grandtheftwiki.com/Collectibles",
              "quote": "There are 35 Rampages in Vice City."
            }
          ],
          "prompt": "في GTA Vice City، كم تحدي هياج (Rampages) في المدينة؟",
          "correctValue": 35,
          "slider": {
            "min": 0,
            "max": 250,
            "step": 1,
            "unit": "تحدي"
          }
        },
        {
          "key": "vc-stunt-jumps",
          "difficulty": "hard",
          "brief": "GTA Vice City: there are 36 Unique Stunt Jumps in the game (two sources, content-sources/video-games/gta/collectibles.json).",
          "subject": [
            "Unique Stunt Jumps"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom): Unique Stunt Jumps in GTA Vice City",
              "url": "https://gta.fandom.com/wiki/Unique_Stunt_Jumps_in_GTA_Vice_City",
              "quote": "There are 36 jumps located around Vice City."
            },
            {
              "source": "Grand Theft Wiki: Collectibles (GTA Vice City section)",
              "url": "https://www.grandtheftwiki.com/Collectibles",
              "quote": "There are 36 Unique Jumps over Vice City."
            }
          ],
          "prompt": "في GTA Vice City، كم قفزة استعراضية (Unique Stunt Jumps) في المدينة؟",
          "correctValue": 36,
          "slider": {
            "min": 0,
            "max": 250,
            "step": 1,
            "unit": "قفزة"
          }
        },
        {
          "key": "sa-tags",
          "difficulty": "easy",
          "brief": "GTA San Andreas: there are 100 Tags in the game (two sources, content-sources/video-games/gta/collectibles.json).",
          "subject": [
            "Tags"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom): Tags",
              "url": "https://gta.fandom.com/wiki/Tags",
              "quote": "There are 100 Tags located all around Los Santos"
            },
            {
              "source": "Grand Theft Wiki: Tags",
              "url": "https://www.grandtheftwiki.com/Tags",
              "quote": "Carl Johnson has to search for a total of 100 gang tags"
            }
          ],
          "prompt": "في GTA San Andreas، كم علامة عصابات (Tags) يرشّها سي جي في لوس سانتوس؟",
          "correctValue": 100,
          "slider": {
            "min": 0,
            "max": 250,
            "step": 1,
            "unit": "علامة"
          }
        },
        {
          "key": "sa-oysters",
          "difficulty": "easy",
          "brief": "GTA San Andreas: there are 50 Oysters in the game (two sources, content-sources/video-games/gta/collectibles.json).",
          "subject": [
            "Oysters"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom): Oysters",
              "url": "https://gta.fandom.com/wiki/Oysters",
              "quote": "There are 50 Oysters located all around San Andreas"
            },
            {
              "source": "Grand Theft Wiki: Oysters",
              "url": "https://www.grandtheftwiki.com/Oysters",
              "quote": "A total of 50 oysters are dotted across the state of San Andreas"
            }
          ],
          "prompt": "في GTA San Andreas، كم محارة (Oysters) مخبّاة في الولاية؟",
          "correctValue": 50,
          "slider": {
            "min": 0,
            "max": 250,
            "step": 1,
            "unit": "محارة"
          }
        },
        {
          "key": "sa-stunt-jumps",
          "difficulty": "hard",
          "brief": "GTA San Andreas: there are 70 Unique Stunt Jumps in the game (two sources, content-sources/video-games/gta/collectibles.json).",
          "subject": [
            "Unique Stunt Jumps"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom): Unique Stunt Jumps in GTA San Andreas",
              "url": "https://gta.fandom.com/wiki/Unique_Stunt_Jumps_in_GTA_San_Andreas",
              "quote": "There are 70 jumps located all around the San Andreas state."
            },
            {
              "source": "Grand Theft Wiki: Unique Stunt Jumps in San Andreas",
              "url": "https://www.grandtheftwiki.com/Unique_Stunt_Jumps_in_San_Andreas",
              "quote": "the seventy unique stunt jumps in Grand Theft Auto: San Andreas"
            }
          ],
          "prompt": "في GTA San Andreas، كم قفزة استعراضية (Unique Stunt Jumps) في الولاية؟",
          "correctValue": 70,
          "slider": {
            "min": 0,
            "max": 250,
            "step": 1,
            "unit": "قفزة"
          }
        },
        {
          "key": "lcs-stunt-jumps",
          "difficulty": "hard",
          "brief": "GTA Liberty City Stories: there are 26 Unique Stunt Jumps in the game (two sources, content-sources/video-games/gta/collectibles.json).",
          "subject": [
            "Unique Stunt Jumps"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom): Unique Stunt Jumps in GTA Liberty City Stories",
              "url": "https://gta.fandom.com/wiki/Unique_Stunt_Jumps_in_GTA_Liberty_City_Stories",
              "quote": "There are 26 stunt jumps located around Liberty City."
            },
            {
              "source": "Grand Theft Wiki: Collectibles (GTA Liberty City Stories section)",
              "url": "https://www.grandtheftwiki.com/Collectibles",
              "quote": "There are 26 Unique Stunt Jumps over Liberty City."
            }
          ],
          "prompt": "في GTA Liberty City Stories، كم قفزة استعراضية (Unique Stunt Jumps) في المدينة؟",
          "correctValue": 26,
          "slider": {
            "min": 0,
            "max": 250,
            "step": 1,
            "unit": "قفزة"
          }
        },
        {
          "key": "vcs-red-balloons",
          "difficulty": "medium",
          "brief": "GTA Vice City Stories: there are 99 Red Balloons in the game (two sources, content-sources/video-games/gta/collectibles.json).",
          "subject": [
            "Red Balloons"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom): Red Balloons",
              "url": "https://gta.fandom.com/wiki/Red_Balloons",
              "quote": "There are 99 Red Balloons located all around Vice City"
            },
            {
              "source": "Grand Theft Wiki: Red Balloons",
              "url": "https://www.grandtheftwiki.com/Red_Balloons",
              "quote": "There are 99 red balloons across Vice City"
            }
          ],
          "prompt": "في GTA Vice City Stories، كم بالون أحمر (Red Balloons) يفجّره اللاعب في المدينة؟",
          "correctValue": 99,
          "slider": {
            "min": 0,
            "max": 250,
            "step": 1,
            "unit": "بالون"
          }
        },
        {
          "key": "iv-flying-rats",
          "difficulty": "easy",
          "brief": "GTA IV: there are 200 Flying Rats in the game (two sources, content-sources/video-games/gta/collectibles.json).",
          "subject": [
            "Flying Rats"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom): Flying Rats",
              "url": "https://gta.fandom.com/wiki/Flying_Rats",
              "quote": "There are 200 pigeons located all around Liberty City and Alderney"
            },
            {
              "source": "Grand Theft Wiki: Flying Rats",
              "url": "https://www.grandtheftwiki.com/Flying_Rats",
              "quote": "Flying Rats are 200 collectible pigeons"
            }
          ],
          "prompt": "في GTA IV، كم حمامة طايرة (Flying Rats) في المدينة؟",
          "correctValue": 200,
          "slider": {
            "min": 0,
            "max": 250,
            "step": 1,
            "unit": "حمامة"
          }
        },
        {
          "key": "iv-stunt-jumps",
          "difficulty": "medium",
          "brief": "GTA IV: there are 50 Unique Stunt Jumps in the game (two sources, content-sources/video-games/gta/collectibles.json).",
          "subject": [
            "Unique Stunt Jumps"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom): Unique Stunt Jumps in GTA IV",
              "url": "https://gta.fandom.com/wiki/Unique_Stunt_Jumps_in_GTA_IV",
              "quote": "The player must complete all 50 jumps"
            },
            {
              "source": "Grand Theft Wiki: Unique Stunt Jumps in GTA IV",
              "url": "https://www.grandtheftwiki.com/Unique_Stunt_Jumps_in_GTA_IV",
              "quote": "There are 50 stunt jumps that the player must complete"
            }
          ],
          "prompt": "في GTA IV، كم قفزة استعراضية (Stunt Jumps) في مدينة ليبرتي؟",
          "correctValue": 50,
          "slider": {
            "min": 0,
            "max": 250,
            "step": 1,
            "unit": "قفزة"
          }
        },
        {
          "key": "v-spaceship-parts",
          "difficulty": "medium",
          "brief": "GTA V: there are 50 Spaceship Parts in the game (two sources, content-sources/video-games/gta/collectibles.json).",
          "subject": [
            "Spaceship Parts"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom): Spaceship Parts",
              "url": "https://gta.fandom.com/wiki/Spaceship_Parts",
              "quote": "There are 50 devices scattered around San Andreas"
            },
            {
              "source": "Grand Theft Wiki: Collectibles (GTA V section)",
              "url": "https://www.grandtheftwiki.com/Collectibles",
              "quote": "There are 50 Spaceship Parts in Los Santos and Blaine County."
            }
          ],
          "prompt": "في GTA V، كم قطعة من السفينة الفضائية (Spaceship Parts) مبعثرة في الولاية؟",
          "correctValue": 50,
          "slider": {
            "min": 0,
            "max": 250,
            "step": 1,
            "unit": "قطعة"
          }
        },
        {
          "key": "v-letter-scraps",
          "difficulty": "medium",
          "brief": "GTA V: there are 50 Letter Scraps in the game (two sources, content-sources/video-games/gta/collectibles.json).",
          "subject": [
            "Letter Scraps"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom): Letter Scraps",
              "url": "https://gta.fandom.com/wiki/Letter_Scraps",
              "quote": "The locations of all 50 Letter Scraps"
            },
            {
              "source": "Grand Theft Wiki: Collectibles (GTA V section)",
              "url": "https://www.grandtheftwiki.com/Collectibles",
              "quote": "There are 50 Letter Scraps in Los Santos and Blaine County."
            }
          ],
          "prompt": "في GTA V، كم قصاصة رسالة (Letter Scraps) مخبّاة في الولاية؟",
          "correctValue": 50,
          "slider": {
            "min": 0,
            "max": 250,
            "step": 1,
            "unit": "قصاصة"
          }
        },
        {
          "key": "v-nuclear-waste",
          "difficulty": "hard",
          "brief": "GTA V: there are 30 Nuclear Waste in the game (two sources, content-sources/video-games/gta/collectibles.json).",
          "subject": [
            "Nuclear Waste"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom): Nuclear Waste",
              "url": "https://gta.fandom.com/wiki/Nuclear_Waste",
              "quote": "The are a total of 30 Nuclear Waste barrels around San Andreas."
            },
            {
              "source": "Grand Theft Wiki: Collectibles (GTA V section)",
              "url": "https://www.grandtheftwiki.com/Collectibles",
              "quote": "There are 30 pieces of Nuclear Waste in Los Santos and Blaine County."
            }
          ],
          "prompt": "في GTA V، كم برميل نفايات نووية (Nuclear Waste) في قاع البحر؟",
          "correctValue": 30,
          "slider": {
            "min": 0,
            "max": 250,
            "step": 1,
            "unit": "برميل"
          }
        },
        {
          "key": "v-epsilon-tracts",
          "difficulty": "medium",
          "brief": "GTA V: there are 10 Epsilon Tracts in the game (two sources, content-sources/video-games/gta/collectibles.json).",
          "subject": [
            "Epsilon Tracts"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom): Epsilon Program (HD Universe)",
              "url": "https://gta.fandom.com/wiki/Epsilon_Program_(HD_Universe)",
              "quote": "The 10 Epsilon Tracts must be collected in a specific order"
            },
            {
              "source": "GamesRadar: GTA 5 Kifflom guide",
              "url": "https://www.gamesradar.com/au/gta-5-kifflom-guide",
              "quote": "there are 10 total to find"
            }
          ],
          "prompt": "في GTA V، كم نشرة من نشرات إبسيلون (Epsilon Tracts) يجمعها مايكل؟",
          "correctValue": 10,
          "slider": {
            "min": 0,
            "max": 250,
            "step": 1,
            "unit": "نشرة"
          }
        }
      ]
    },
    {
      "familyKey": "parody-brand",
      "name": "الماركة الساخرة",
      "description": "اسم ماركة من داخل GTA مكتوب في السؤال (Sprunk، Cluckin' Bell…)؛ «تقليد ساخر لأي ماركة حقيقية؟» والخيارات أربع ماركات حقيقية من نفس الفئة (مشروب مع مشروبات، أكل مع مطاعم). السؤال والخيارات من bank بالحرف (content-sources/video-games/gta/parody-brands.json)، وكل زوج مذكور صراحةً في مصدرين؛ الأزواج المختلف عليها مستبعدة. سؤال مكتوب بلا صورة: شعار الماركة على Fandom، وFandom محجوب عن خوادم المحرك، فالصورة ما تنجاب آليًا.",
      "playerSolve": "تقرأ اسم الماركة اللي في اللعبة وتعرف أي ماركة حقيقية تضحك عليها",
      "modality": "text",
      "mechanicFit": {
        "marhala": "EXCELLENT",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "status": "active",
      "evidenceType": "none",
      "capacity": 11,
      "bank": [
        {
          "key": "sprunk",
          "difficulty": "easy",
          "brief": "GTA: the in-game brand «Sprunk» is a parody of the real brand Sprite (drink; two sources state it, content-sources/video-games/gta/parody-brands.json). Text question, no picture.",
          "subject": [
            "Sprunk"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Sprunk_(HD_Universe)",
              "quote": "Sprunk is an obvious parody of Sprite."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Sprunk",
              "quote": "The Sprunk logo and color scheme are a parody mix of Sprite and \"spunk\""
            }
          ],
          "prompt": "في GTA، ماركة «Sprunk» تقليد ساخر لأي ماركة حقيقية؟",
          "options": [
            "Sprite",
            "7 Up",
            "Fanta",
            "Dr Pepper"
          ],
          "reasons": [
            "نفس اللون الأخضر والليموني، مشروب غازي شفاف شهير",
            "مشروب ليمون غازي ثاني معروف جداً",
            "علبة ملونة ومشروب غازي مألوف في كل بقالة"
          ]
        },
        {
          "key": "ecola",
          "difficulty": "easy",
          "brief": "GTA: the in-game brand «eCola» is a parody of the real brand Coca-Cola (drink; two sources state it, content-sources/video-games/gta/parody-brands.json). Text question, no picture.",
          "subject": [
            "eCola"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Sprunk_(HD_Universe)",
              "quote": "Sprunk co-exists with eCola, a parody of Coca-Cola."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/eCola",
              "quote": "Its color and logo implies that eCola is a caricature of Coca-Cola."
            }
          ],
          "prompt": "في GTA، ماركة «eCola» تقليد ساخر لأي ماركة حقيقية؟",
          "options": [
            "Coca-Cola",
            "Pepsi",
            "Dr Pepper",
            "RC Cola"
          ],
          "reasons": [
            "منافس الكولا الأول وشعاره أحمر وأزرق",
            "كولا بنكهة مختلفة وشعبية كبيرة",
            "كولا قديمة معروفة بسعر أقل"
          ]
        },
        {
          "key": "burger-shot",
          "difficulty": "easy",
          "brief": "GTA: the in-game brand «Burger Shot» is a parody of the real brand Burger King (fast-food; two sources state it, content-sources/video-games/gta/parody-brands.json). Text question, no picture.",
          "subject": [
            "Burger Shot"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Burger_Shot_(HD_Universe)",
              "quote": "The chain is a parody of American fast food chain Burger King."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Burger_Shot",
              "quote": "In the late 2000s, Burger King, the real-world restaurant Burger Shot is spoofing, actually had a menu item named \"Burger Shots\""
            }
          ],
          "prompt": "في GTA، ماركة «Burger Shot» تقليد ساخر لأي ماركة حقيقية؟",
          "options": [
            "Burger King",
            "Wendy's",
            "Carl's Jr.",
            "Jack in the Box"
          ],
          "reasons": [
            "سلسلة برغر أمريكية كبيرة بنفس فكرة الطلب السريع",
            "برغر مربع وإعلانات مشهورة",
            "وجبات سريعة بنفس أجواء الدرايف ثرو"
          ]
        },
        {
          "key": "up-n-atom",
          "difficulty": "medium",
          "brief": "GTA: the in-game brand «Up-n-Atom» is a parody of the real brand In-N-Out (fast-food; two sources state it, content-sources/video-games/gta/parody-brands.json). Text question, no picture.",
          "subject": [
            "Up-n-Atom"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Up-n-Atom_Burger",
              "quote": "Up-n-Atom is evidently based on the hamburger chain In-N-Out Burger"
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Up-n-Atom_Burger",
              "quote": "The company is a parody of California-based In-N-Out Burger."
            }
          ],
          "prompt": "في GTA، ماركة «Up-n-Atom» تقليد ساخر لأي ماركة حقيقية؟",
          "options": [
            "In-N-Out",
            "Five Guys",
            "Shake Shack",
            "Whataburger"
          ],
          "reasons": [
            "برغر طازج بأجواء المطاعم الأمريكية الشهيرة",
            "برغر ومخفوق بتصميم عصري",
            "سلسلة برغر أمريكية شهيرة بالجنوب"
          ]
        },
        {
          "key": "fruit",
          "difficulty": "easy",
          "brief": "GTA: the in-game brand «Fruit» is a parody of the real brand Apple (tech; two sources state it, content-sources/video-games/gta/parody-brands.json). Text question, no picture.",
          "subject": [
            "Fruit"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Fruit_(HD_Universe)",
              "quote": "The company is a clear parody of Apple Inc., given the logo similarities, business sector, product lineup, and \"i\" naming scheme for their smartphones."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Fruit_Computers",
              "quote": "Fruit Computers is mentioned in GTA IV to be established in 1975, one year before its parody, Apple, actually became an independent company."
            }
          ],
          "prompt": "في GTA، ماركة «Fruit» تقليد ساخر لأي ماركة حقيقية؟",
          "options": [
            "Apple",
            "Samsung",
            "Huawei",
            "Dell"
          ],
          "reasons": [
            "منافس الهواتف الأول عالمياً",
            "شركة هواتف وأجهزة ضخمة",
            "شركة كمبيوترات معروفة"
          ]
        },
        {
          "key": "lifeinvader",
          "difficulty": "easy",
          "brief": "GTA: the in-game brand «Lifeinvader» is a parody of the real brand Facebook (media; two sources state it, content-sources/video-games/gta/parody-brands.json). Text question, no picture.",
          "subject": [
            "Lifeinvader"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Lifeinvader",
              "quote": "It is a parody of Facebook, while the interface is based on the old Facebook Wall instead of the current Timeline."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Lifeinvader",
              "quote": "Lifeinvader is an online social networking service in Grand Theft Auto V based on Facebook."
            }
          ],
          "prompt": "في GTA، ماركة «Lifeinvader» تقليد ساخر لأي ماركة حقيقية؟",
          "options": [
            "Facebook",
            "Instagram",
            "Snapchat",
            "TikTok"
          ],
          "reasons": [
            "تطبيق صور ومتابعة مشاهير مثل لايف إنفيدر",
            "تطبيق شبكة اجتماعية للشباب",
            "تطبيق فيديوهات قصيرة منتشر"
          ]
        },
        {
          "key": "bleeter",
          "difficulty": "medium",
          "brief": "GTA: the in-game brand «Bleeter» is a parody of the real brand Twitter (media; two sources state it, content-sources/video-games/gta/parody-brands.json). Text question, no picture.",
          "subject": [
            "Bleeter"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Bleeter",
              "quote": "The service is an obvious parody of Twitter."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Bleeter",
              "quote": "It is a parody of the social networking and microblogging site Twitter."
            }
          ],
          "prompt": "في GTA، ماركة «Bleeter» تقليد ساخر لأي ماركة حقيقية؟",
          "options": [
            "Twitter",
            "Facebook",
            "Reddit",
            "Tumblr"
          ],
          "reasons": [
            "أشهر شبكة اجتماعية لكن تقوم على صور وأخبار الأصدقاء",
            "منصة نقاشات وتعليقات مثل المنشورات القصيرة",
            "منصة تدوين قصيرة ومعروفة"
          ]
        },
        {
          "key": "weazel-news",
          "difficulty": "medium",
          "brief": "GTA: the in-game brand «Weazel News» is a parody of the real brand Fox News (media; two sources state it, content-sources/video-games/gta/parody-brands.json). Text question, no picture.",
          "subject": [
            "Weazel News"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Weazel_News",
              "quote": "Weazel News is a parody of Fox News, as both weasels and foxes are mammals native to North America."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Weazel_News",
              "quote": "Weazel News is a news branch of Weazel that parodies Fox News."
            }
          ],
          "prompt": "في GTA، ماركة «Weazel News» تقليد ساخر لأي ماركة حقيقية؟",
          "options": [
            "Fox News",
            "MSNBC",
            "BBC News",
            "Al Jazeera"
          ],
          "reasons": [
            "قناة أخبار أمريكية كبيرة ومعروفة",
            "قناة أخبار عالمية مشهورة",
            "قناة أخبار عربية وعالمية معروفة"
          ]
        },
        {
          "key": "tube",
          "difficulty": "hard",
          "brief": "GTA: the in-game brand «TUBE» is a parody of the real brand Subway (fast-food; two sources state it, content-sources/video-games/gta/parody-brands.json). Text question, no picture.",
          "subject": [
            "TUBE"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/TUBE",
              "quote": "TUBE is a parody of the Subway as tube, particularly in London, and subway both to refer to the London Underground rail system."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/TUBE",
              "quote": "Tube is a parody of the Subway restaurant."
            }
          ],
          "prompt": "في GTA، ماركة «TUBE» تقليد ساخر لأي ماركة حقيقية؟",
          "options": [
            "Subway",
            "Quiznos",
            "Jimmy John's",
            "Panera Bread"
          ],
          "reasons": [
            "سلسلة ساندويتشات مشابهة للساندويتش الطويل",
            "ساندويتشات سريعة بنفس الفكرة",
            "مخبز ومطعم ساندويتشات معروف"
          ]
        },
        {
          "key": "bawsaq",
          "difficulty": "medium",
          "brief": "GTA: the in-game brand «BAWSAQ» is a parody of the real brand Nasdaq (other; two sources state it, content-sources/video-games/gta/parody-brands.json). Text question, no picture.",
          "subject": [
            "BAWSAQ"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/BAWSAQ",
              "quote": "BAWSAQ is a parody of the real-life Nasdaq stock exchange"
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Bawsaq",
              "quote": "It is a parody of NASDAQ"
            }
          ],
          "prompt": "في GTA، ماركة «BAWSAQ» تقليد ساخر لأي ماركة حقيقية؟",
          "options": [
            "Nasdaq",
            "NYSE",
            "FTSE",
            "Nikkei"
          ],
          "reasons": [
            "أشهر بورصة في وول ستريت",
            "مؤشر البورصة البريطانية",
            "مؤشر البورصة اليابانية"
          ]
        },
        {
          "key": "krapea",
          "difficulty": "medium",
          "brief": "GTA: the in-game brand «Krapea» is a parody of the real brand IKEA (retail; two sources state it, content-sources/video-games/gta/parody-brands.json). Text question, no picture.",
          "subject": [
            "Krapea"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Krapea",
              "quote": "It is a parody of Swedish furniture manufacturer IKEA, whose products have often been criticized for being of poor quality."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Krapea",
              "quote": "It is a parody of Swedish manufacturer IKEA."
            }
          ],
          "prompt": "في GTA، ماركة «Krapea» تقليد ساخر لأي ماركة حقيقية؟",
          "options": [
            "IKEA",
            "Walmart",
            "Costco",
            "Home Depot"
          ],
          "reasons": [
            "متجر ضخم يبيع أثاث وأغراض البيت",
            "متجر جملة كبير بنظام عضوية",
            "متجر أدوات وأثاث للبيت"
          ]
        }
      ]
    },
    {
      "familyKey": "quote-who-said",
      "name": "اقتباس مكتوب ← مين قاله",
      "description": "جملة مشهورة من GTA مكتوبة بالإنجليزي كما في اللعبة، والجزء؛ «مين قال هذي الجملة؟» والخيارات أربع شخصيات من نفس الجزء (من characters.json). السؤال والخيارات من bank بالحرف (content-sources/video-games/gta/quotes.json): الجمل المشهورة فقط، وما فيها اسم القائل ولا شي يفضحه.",
      "playerSolve": "تقرأ الجملة وتتذكر مين قالها في الجزء",
      "modality": "text",
      "mechanicFit": {
        "marhala": "EXCELLENT",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "status": "active",
      "evidenceType": "none",
      "capacity": 19,
      "bank": [
        {
          "key": "sa-cj-here-we-go-again",
          "difficulty": "easy",
          "brief": "GTA San Andreas: the line \"Ah shit, here we go again.\" is said by CJ in the mission In the Beginning (two sources, content-sources/video-games/gta/quotes.json). Text question, no picture.",
          "subject": [
            "CJ"
          ],
          "readings": [
            {
              "source": "GTA Fandom, transcript",
              "url": "https://gta.fandom.com/wiki/In_the_Beginning/Transcript",
              "quote": "Ah shit, here we go again. Worst place in the world."
            },
            {
              "source": "Grand Theft Wiki, script",
              "url": "https://www.grandtheftwiki.com/First_Mission_(GTA_SA)/Script",
              "quote": "CJ (to himself): Ah shit, here we go again. Worst place in the world."
            }
          ],
          "prompt": "«Ah shit, here we go again.» — في GTA San Andreas، مين قال هذي الجملة؟",
          "options": [
            "CJ",
            "Sweet",
            "Big Smoke",
            "Ryder"
          ],
          "reasons": [
            "أخو سي جي: من نفس الجزء وقريب من جو الجملة، فيلتبس على اللي ما يتذكر المشهد",
            "صديق سي جي من غروف ستريت: من نفس الجزء وقريب من جو الجملة، فيلتبس على اللي ما يتذكر المشهد",
            "من رفقاء سي جي في غروف ستريت: من نفس الجزء وقريب من جو الجملة، فيلتبس على اللي ما يتذكر المشهد"
          ]
        },
        {
          "key": "sa-smoke-order",
          "difficulty": "easy",
          "brief": "GTA San Andreas: the line \"I'll have two number 9s, a number 9 large, a number 6 with extra dip, a number 7, two number 45s, one with cheese, and a large soda.\" is said by Big Smoke in the mission Drive-Thru (two sources, content-sources/video-games/gta/quotes.json). Text question, no picture.",
          "subject": [
            "Big Smoke"
          ],
          "readings": [
            {
              "source": "GTA Fandom, transcript",
              "url": "https://gta.fandom.com/wiki/Drive-Thru/Transcript",
              "quote": "I'll have two number 9s, a number 9 large, a number 6 with extra dip, a number 7, two number 45s, one with cheese and a large soda."
            },
            {
              "source": "Grand Theft Wiki, script",
              "url": "https://www.grandtheftwiki.com/Drive-Thru/Script",
              "quote": "Big Smoke: I'll have two number 9s, a number 9 large, a number 6 with extra dip, a number 7, two number 45s, (Carl and Ryder turn to him, astounded) one with cheese, and a large soda."
            }
          ],
          "prompt": "«I'll have two number 9s, a number 9 large, a number 6 with extra dip, a number 7, two number 45s, one with cheese, and a large soda.» — في GTA San Andreas، مين قال هذي الجملة؟",
          "options": [
            "Big Smoke",
            "CJ",
            "Ryder",
            "Sweet"
          ],
          "reasons": [
            "بطل الجزء وأكثر من يتكلم فيه: من نفس الجزء وقريب من جو الجملة، فيلتبس على اللي ما يتذكر المشهد",
            "من رفقاء سي جي في غروف ستريت: من نفس الجزء وقريب من جو الجملة، فيلتبس على اللي ما يتذكر المشهد",
            "أخو سي جي: من نفس الجزء وقريب من جو الجملة، فيلتبس على اللي ما يتذكر المشهد"
          ]
        },
        {
          "key": "sa-smoke-wrong-house",
          "difficulty": "easy",
          "brief": "GTA San Andreas: the line \"You picked the wrong house, fool!\" is said by Big Smoke in the mission Big Smoke (two sources, content-sources/video-games/gta/quotes.json). Text question, no picture.",
          "subject": [
            "Big Smoke"
          ],
          "readings": [
            {
              "source": "GTA Fandom, transcript",
              "url": "https://gta.fandom.com/wiki/Big_Smoke_(mission)/Transcript",
              "quote": "You picked the wrong house, fool!"
            },
            {
              "source": "Grand Theft Wiki, mission page",
              "url": "https://www.grandtheftwiki.com/Big_Smoke_(mission)",
              "quote": "Big Smoke: You picked the wrong house, fool!"
            }
          ],
          "prompt": "«You picked the wrong house, fool!» — في GTA San Andreas، مين قال هذي الجملة؟",
          "options": [
            "Big Smoke",
            "Ryder",
            "Sweet",
            "Officer Tenpenny"
          ],
          "reasons": [
            "من رفقاء سي جي في غروف ستريت: من نفس الجزء وقريب من جو الجملة، فيلتبس على اللي ما يتذكر المشهد",
            "أخو سي جي: من نفس الجزء وقريب من جو الجملة، فيلتبس على اللي ما يتذكر المشهد",
            "الشرطي الفاسد: من نفس الجزء وقريب من جو الجملة، فيلتبس على اللي ما يتذكر المشهد"
          ]
        },
        {
          "key": "sa-smoke-streets-cold",
          "difficulty": "medium",
          "brief": "GTA San Andreas: the line \"The streets is cold, dog. Like it says in the book, we are blessed and cursed.\" is said by Big Smoke in the mission Big Smoke (two sources, content-sources/video-games/gta/quotes.json). Text question, no picture.",
          "subject": [
            "Big Smoke"
          ],
          "readings": [
            {
              "source": "GTA Fandom, transcript",
              "url": "https://gta.fandom.com/wiki/Big_Smoke_(mission)/Transcript",
              "quote": "The streets is cold, Dog. Like it says in the book, we are blessed and cursed."
            },
            {
              "source": "Grand Theft Wiki, mission page",
              "url": "https://www.grandtheftwiki.com/Big_Smoke_(mission)",
              "quote": "Big Smoke: Hey, I don't know why this had to happen, but I promise you, I'm going to find out who killed your moms. The streets is cold, dog. Like it says in the book, we are blessed and cursed."
            }
          ],
          "prompt": "«The streets is cold, dog. Like it says in the book, we are blessed and cursed.» — في GTA San Andreas، مين قال هذي الجملة؟",
          "options": [
            "Big Smoke",
            "Sweet",
            "The Truth",
            "Cesar Vialpando"
          ],
          "reasons": [
            "أخو سي جي: من نفس الجزء وقريب من جو الجملة، فيلتبس على اللي ما يتذكر المشهد",
            "الهيبي صاحب المزرعة: من نفس الجزء وقريب من جو الجملة، فيلتبس على اللي ما يتذكر المشهد",
            "حبيب كندل: من نفس الجزء وقريب من جو الجملة، فيلتبس على اللي ما يتذكر المشهد"
          ]
        },
        {
          "key": "sa-tenpenny-trash",
          "difficulty": "medium",
          "brief": "GTA San Andreas: the line \"You never understood what I did! Fifty of me and this town would be okay! I took the trash out!\" is said by Officer Tenpenny in the mission End of the Line (two sources, content-sources/video-games/gta/quotes.json). Text question, no picture.",
          "subject": [
            "Officer Tenpenny"
          ],
          "readings": [
            {
              "source": "GTA Fandom, transcript",
              "url": "https://gta.fandom.com/wiki/End_of_the_Line/Transcript",
              "quote": "You never understood what I did! Fifty of me, and this town would be okay! (coughs) I took the trash out!"
            },
            {
              "source": "Grand Theft Wiki, script",
              "url": "https://www.grandtheftwiki.com/End_of_the_Line/Script",
              "quote": "Assholes, you never understood what I did. Fifty of me and this town would be okay. I took the trash out."
            }
          ],
          "prompt": "«You never understood what I did! Fifty of me and this town would be okay! I took the trash out!» — في GTA San Andreas، مين قال هذي الجملة؟",
          "options": [
            "Officer Tenpenny",
            "Mike Toreno",
            "Big Smoke",
            "Ryder"
          ],
          "reasons": [
            "العميل الحكومي: من نفس الجزء وقريب من جو الجملة، فيلتبس على اللي ما يتذكر المشهد",
            "صديق سي جي من غروف ستريت: من نفس الجزء وقريب من جو الجملة، فيلتبس على اللي ما يتذكر المشهد",
            "من رفقاء سي جي في غروف ستريت: من نفس الجزء وقريب من جو الجملة، فيلتبس على اللي ما يتذكر المشهد"
          ]
        },
        {
          "key": "sa-toreno-white-knights",
          "difficulty": "hard",
          "brief": "GTA San Andreas: the line \"You just don't understand, do you, kid? It's all white knights and heroes. We have to make decisions, kid. You know, I try to set bad people on other bad people. And sometimes, I let good guys die.\" is said by Mike Toreno in the mission Interdiction (two sources, content-sources/video-games/gta/quotes.json). Text question, no picture.",
          "subject": [
            "Mike Toreno"
          ],
          "readings": [
            {
              "source": "GTA Fandom, character page quote",
              "url": "https://gta.fandom.com/wiki/Mike_Toreno",
              "quote": "You just don't understand, do you, kid? It's all white knights and heroes. We have to make decisions, kid. You know, I try to set bad people on other bad people. And sometimes, I let good guys die."
            },
            {
              "source": "Grand Theft Wiki, mission page",
              "url": "https://www.grandtheftwiki.com/Interdiction",
              "quote": "Toreno: You just don't understand, do you, kid. Its all white knights and heroes. We have to make decisions, kid. You know, I try to set bad people on other bad people. And sometimes, I let good guys die."
            }
          ],
          "prompt": "«You just don't understand, do you, kid? It's all white knights and heroes. We have to make decisions, kid. You know, I try to set bad people on other bad people. And sometimes, I let good guys die.» — في GTA San Andreas، مين قال هذي الجملة؟",
          "options": [
            "Mike Toreno",
            "Officer Tenpenny",
            "The Truth",
            "Woozie"
          ],
          "reasons": [
            "الشرطي الفاسد: من نفس الجزء وقريب من جو الجملة، فيلتبس على اللي ما يتذكر المشهد",
            "الهيبي صاحب المزرعة: من نفس الجزء وقريب من جو الجملة، فيلتبس على اللي ما يتذكر المشهد",
            "زعيم التراياد: من نفس الجزء وقريب من جو الجملة، فيلتبس على اللي ما يتذكر المشهد"
          ]
        },
        {
          "key": "sa-og-loc-artiste",
          "difficulty": "hard",
          "brief": "GTA San Andreas: the line \"Man, I'm an artiste! I'd rather be inside!\" is said by OG Loc in the mission Management Issues (two sources, content-sources/video-games/gta/quotes.json). Text question, no picture.",
          "subject": [
            "OG Loc"
          ],
          "readings": [
            {
              "source": "GTA Fandom, transcript",
              "url": "https://gta.fandom.com/wiki/Management_Issues/Transcript",
              "quote": "Man, I'm an artiste! I'd rather be inside!"
            },
            {
              "source": "Grand Theft Wiki, mission page",
              "url": "https://www.grandtheftwiki.com/Management_Issues",
              "quote": "OG Loc: Happy? Man, hell, no. I can't take this shit much longer. Man, I'm an artiste! I'd rather be inside!"
            }
          ],
          "prompt": "«Man, I'm an artiste! I'd rather be inside!» — في GTA San Andreas، مين قال هذي الجملة؟",
          "options": [
            "OG Loc",
            "Ryder",
            "Cesar Vialpando",
            "The Truth"
          ],
          "reasons": [
            "من رفقاء سي جي في غروف ستريت: من نفس الجزء وقريب من جو الجملة، فيلتبس على اللي ما يتذكر المشهد",
            "حبيب كندل: من نفس الجزء وقريب من جو الجملة، فيلتبس على اللي ما يتذكر المشهد",
            "الهيبي صاحب المزرعة: من نفس الجزء وقريب من جو الجملة، فيلتبس على اللي ما يتذكر المشهد"
          ]
        },
        {
          "key": "vc-ken-jury",
          "difficulty": "medium",
          "brief": "GTA Vice City: the line \"Do I look like I can intimidate a jury? I couldn't intimidate a child - and believe me, I've tried.\" is said by Ken Rosenberg in the mission Jury Fury (two sources, content-sources/video-games/gta/quotes.json). Text question, no picture.",
          "subject": [
            "Ken Rosenberg"
          ],
          "readings": [
            {
              "source": "GTA Fandom, character page quote",
              "url": "https://gta.fandom.com/wiki/Ken_Rosenberg",
              "quote": "Do I look like I can intimidate a jury? I couldn't intimidate a child - and believe me, I've tried."
            },
            {
              "source": "Grand Theft Wiki, script",
              "url": "https://www.grandtheftwiki.com/Jury_Fury/Script",
              "quote": "Ken Rosenberg: Oh, of course that's what I mean. Do I look like I can intimidate a jury? I couldn't intimidate a child - and believe me, I've tried."
            }
          ],
          "prompt": "«Do I look like I can intimidate a jury? I couldn't intimidate a child - and believe me, I've tried.» — في GTA Vice City، مين قال هذي الجملة؟",
          "options": [
            "Ken Rosenberg",
            "Kent Paul",
            "Lance Vance",
            "Avery Carrington"
          ],
          "reasons": [
            "المنتج البريطاني الثرثار: من نفس الجزء وقريب من جو الجملة، فيلتبس على اللي ما يتذكر المشهد",
            "شريك تومي: من نفس الجزء وقريب من جو الجملة، فيلتبس على اللي ما يتذكر المشهد",
            "رجل العقارات الثري: من نفس الجزء وقريب من جو الجملة، فيلتبس على اللي ما يتذكر المشهد"
          ]
        },
        {
          "key": "vc-avery-gang-war",
          "difficulty": "medium",
          "brief": "GTA Vice City: the line \"Nothing brings down real estate prices quicker than a good old-fashioned gang war.\" is said by Avery Carrington in the mission Two Bit Hit (two sources, content-sources/video-games/gta/quotes.json). Text question, no picture.",
          "subject": [
            "Avery Carrington"
          ],
          "readings": [
            {
              "source": "GTA Fandom, transcript",
              "url": "https://gta.fandom.com/wiki/Two_Bit_Hit/Transcript",
              "quote": "nothing brings down real estate prices quicker than a good old-fashioned gang war"
            },
            {
              "source": "Grand Theft Wiki, mission page",
              "url": "https://www.grandtheftwiki.com/Two_Bit_Hit",
              "quote": "Avery: Donald, you just shut up and listen, and you might learn something. Now, nothing brings down real estate prices quicker than a good old-fashioned gang war"
            }
          ],
          "prompt": "«Nothing brings down real estate prices quicker than a good old-fashioned gang war.» — في GTA Vice City، مين قال هذي الجملة؟",
          "options": [
            "Avery Carrington",
            "Sonny Forelli",
            "Ricardo Diaz",
            "Kent Paul"
          ],
          "reasons": [
            "زعيم عائلة فوريلي اللي أرسل تومي: من نفس الجزء وقريب من جو الجملة، فيلتبس على اللي ما يتذكر المشهد",
            "تاجر المخدرات المتهوّر: من نفس الجزء وقريب من جو الجملة، فيلتبس على اللي ما يتذكر المشهد",
            "المنتج البريطاني الثرثار: من نفس الجزء وقريب من جو الجملة، فيلتبس على اللي ما يتذكر المشهد"
          ]
        },
        {
          "key": "vc-sonny-24-carat",
          "difficulty": "hard",
          "brief": "GTA Vice City: the line \"Vice City is twenty-four carat gold these days. The Colombians, the Mexicans, hell, even those Cuban refugees are cutting themselves a piece of some nice action.\" is said by Sonny Forelli in the mission In the Beginning... (two sources, content-sources/video-games/gta/quotes.json). Text question, no picture.",
          "subject": [
            "Sonny Forelli"
          ],
          "readings": [
            {
              "source": "GTA Fandom, transcript",
              "url": "https://gta.fandom.com/wiki/In_The_Beginning.../Transcript",
              "quote": "Vice City is twenty-four carat gold these days. The Colombians, the Mexicans, hell, even those Cuban refugees are cutting themselves a piece of some nice action."
            },
            {
              "source": "Grand Theft Wiki, script",
              "url": "https://www.grandtheftwiki.com/Introduction_(GTA_VC)/Script",
              "quote": "Sonny Forelli: We treat him like an old friend and keep him busy out of town. OK? We been talking about expanding down South, right? Vice City is twenty-four carat gold these days. The Colombians, the Mexicans, hell, even those Cuban refugees are cutting themselves a piece of some nice action."
            }
          ],
          "prompt": "«Vice City is twenty-four carat gold these days. The Colombians, the Mexicans, hell, even those Cuban refugees are cutting themselves a piece of some nice action.» — في GTA Vice City، مين قال هذي الجملة؟",
          "options": [
            "Sonny Forelli",
            "Ricardo Diaz",
            "Ken Rosenberg",
            "Avery Carrington"
          ],
          "reasons": [
            "تاجر المخدرات المتهوّر: من نفس الجزء وقريب من جو الجملة، فيلتبس على اللي ما يتذكر المشهد",
            "المحامي المتوتر: من نفس الجزء وقريب من جو الجملة، فيلتبس على اللي ما يتذكر المشهد",
            "رجل العقارات الثري: من نفس الجزء وقريب من جو الجملة، فيلتبس على اللي ما يتذكر المشهد"
          ]
        },
        {
          "key": "iii-catalina-small-time",
          "difficulty": "medium",
          "brief": "GTA III: the line \"Sorry, babe. I'm an ambitious girl and you, you're just small time.\" is said by Catalina in the mission Introduction (two sources, content-sources/video-games/gta/quotes.json). Text question, no picture.",
          "subject": [
            "Catalina"
          ],
          "readings": [
            {
              "source": "GTA Fandom, mission page quote",
              "url": "https://gta.fandom.com/wiki/Introduction_(GTA_III)",
              "quote": "Sorry, babe. I'm an ambitious girl and you, you're just small time."
            },
            {
              "source": "Grand Theft Wiki, mission page",
              "url": "https://www.grandtheftwiki.com/Introduction_(GTA_III)",
              "quote": "Catalina: Sorry babe. I'm an ambitious girl. And you (shoots Claude), you're just small time."
            }
          ],
          "prompt": "«Sorry, babe. I'm an ambitious girl and you, you're just small time.» — في GTA III، مين قال هذي الجملة؟",
          "options": [
            "Catalina",
            "Maria Latore",
            "Asuka Kasen",
            "Joey Leone"
          ],
          "reasons": [
            "زوجة الدون اللي تورّطك: من نفس الجزء وقريب من جو الجملة، فيلتبس على اللي ما يتذكر المشهد",
            "زعيمة الياكوزا اللي تعطيك مهام: من نفس الجزء وقريب من جو الجملة، فيلتبس على اللي ما يتذكر المشهد",
            "ابن الدون وصاحب الكراج: من نفس الجزء وقريب من جو الجملة، فيلتبس على اللي ما يتذكر المشهد"
          ]
        },
        {
          "key": "iii-asuka-efficient-killer",
          "difficulty": "hard",
          "brief": "GTA III: the line \"You are an efficient killer, I like that in a man.\" is said by Asuka Kasen in the mission Under Surveillance (two sources, content-sources/video-games/gta/quotes.json). Text question, no picture.",
          "subject": [
            "Asuka Kasen"
          ],
          "readings": [
            {
              "source": "GTA Fandom, transcript",
              "url": "https://gta.fandom.com/wiki/Under_Surveillance/Transcript",
              "quote": "You are an efficient killer, I like that in a man."
            },
            {
              "source": "Grand Theft Wiki, mission page",
              "url": "https://www.grandtheftwiki.com/Under_Surveillance",
              "quote": "Asuka Kasen: Salvatore's death comes as pleasurable news, you are an efficient killer. I like that in a man."
            }
          ],
          "prompt": "«You are an efficient killer, I like that in a man.» — في GTA III، مين قال هذي الجملة؟",
          "options": [
            "Asuka Kasen",
            "Catalina",
            "Maria Latore",
            "Luigi Goterelli"
          ],
          "reasons": [
            "الخائنة اللي تبدأ فيها القصة: من نفس الجزء وقريب من جو الجملة، فيلتبس على اللي ما يتذكر المشهد",
            "زوجة الدون اللي تورّطك: من نفس الجزء وقريب من جو الجملة، فيلتبس على اللي ما يتذكر المشهد",
            "صاحب النادي وأول من يشغّلك: من نفس الجزء وقريب من جو الجملة، فيلتبس على اللي ما يتذكر المشهد"
          ]
        },
        {
          "key": "iii-luigi-my-girls",
          "difficulty": "hard",
          "brief": "GTA III: the line \"Remember no one messes with my girls! So keep your hands on the wheel!\" is said by Luigi Goterelli in the mission Luigi's Girls (two sources, content-sources/video-games/gta/quotes.json). Text question, no picture.",
          "subject": [
            "Luigi Goterelli"
          ],
          "readings": [
            {
              "source": "GTA Fandom, transcript",
              "url": "https://gta.fandom.com/wiki/Luigi's_Girls/Transcript",
              "quote": "Remember no one messes with my girls! So keep your hands on the wheel!"
            },
            {
              "source": "Grand Theft Wiki, script",
              "url": "https://www.grandtheftwiki.com/Luigi's_Girls/Script",
              "quote": "Luigi Goterelli: 8-Ball's got some business up stairs. Maybe you can do me a favor. One of my girls needs a ride so grab a car and pick up Misty from the clinic. Then bring her back here. Remember no one messes with my girls! So keep your hands on the wheel!"
            }
          ],
          "prompt": "«Remember no one messes with my girls! So keep your hands on the wheel!» — في GTA III، مين قال هذي الجملة؟",
          "options": [
            "Luigi Goterelli",
            "8-Ball",
            "Salvatore Leone",
            "Joey Leone"
          ],
          "reasons": [
            "خبير المتفجرات اللي يرافقك من أول القصة: من نفس الجزء وقريب من جو الجملة، فيلتبس على اللي ما يتذكر المشهد",
            "دون عائلة ليون: من نفس الجزء وقريب من جو الجملة، فيلتبس على اللي ما يتذكر المشهد",
            "ابن الدون وصاحب الكراج: من نفس الجزء وقريب من جو الجملة، فيلتبس على اللي ما يتذكر المشهد"
          ]
        },
        {
          "key": "iv-jacob-fist-clenched",
          "difficulty": "medium",
          "brief": "GTA IV: the line \"Ya can't shake no hands when your fist be clenched. Ya hear me, breda?\" is said by Little Jacob in the mission Concrete Jungle (two sources, content-sources/video-games/gta/quotes.json). Text question, no picture.",
          "subject": [
            "Little Jacob"
          ],
          "readings": [
            {
              "source": "GTA Fandom, transcript",
              "url": "https://gta.fandom.com/wiki/Concrete_Jungle/Transcript",
              "quote": "Ya can't shake no hands when your fist be clenched. Ya hear me, breda?"
            },
            {
              "source": "Grand Theft Wiki, script",
              "url": "https://www.grandtheftwiki.com/Concrete_Jungle/Script",
              "quote": "Ya can't shake no hands when your fist be clenched. Ya hear me, breda?"
            }
          ],
          "prompt": "«Ya can't shake no hands when your fist be clenched. Ya hear me, breda?» — في GTA IV، مين قال هذي الجملة؟",
          "options": [
            "Little Jacob",
            "Roman Bellic",
            "Brucie Kibbutz",
            "Packie McReary"
          ],
          "reasons": [
            "ابن عم نيكو وكثير الكلام: من نفس الجزء وقريب من جو الجملة، فيلتبس على اللي ما يتذكر المشهد",
            "صاحب السيارات المتحمّس دايم: من نفس الجزء وقريب من جو الجملة، فيلتبس على اللي ما يتذكر المشهد",
            "الإيرلندي اللي يشاركك السرقات: من نفس الجزء وقريب من جو الجملة، فيلتبس على اللي ما يتذكر المشهد"
          ]
        },
        {
          "key": "iv-dimitri-rules-of-the-game",
          "difficulty": "hard",
          "brief": "GTA IV: the line \"You know, if there is one thing I have learned, it's that we must obey the rules of the game. We can pick the game, Niko Bellic, but we cannot change the rules.\" is said by Dimitri Rascalov in the mission The Master and the Molotov (two sources, content-sources/video-games/gta/quotes.json). Text question, no picture.",
          "subject": [
            "Dimitri Rascalov"
          ],
          "readings": [
            {
              "source": "GTA Fandom, character page quote",
              "url": "https://gta.fandom.com/wiki/Dimitri_Rascalov",
              "quote": "You know, if there is one thing I have learned, it's that we must obey the rules of the game. We can pick the game, Niko Bellic, but we cannot change the rules."
            },
            {
              "source": "Grand Theft Wiki, script",
              "url": "https://www.grandtheftwiki.com/The_Master_and_the_Molotov/Script",
              "quote": "Dimitri: Yes, that's the way it is. He'll be leaving his house in a little while and heading for the club. Do what you have to do. You know, if there is one thing I have learned, it's that we must obey the rules of the game. We can pick the game, Niko Bellic, but we cannot change the rules."
            }
          ],
          "prompt": "«You know, if there is one thing I have learned, it's that we must obey the rules of the game. We can pick the game, Niko Bellic, but we cannot change the rules.» — في GTA IV، مين قال هذي الجملة؟",
          "options": [
            "Dimitri Rascalov",
            "Vlad Glebov",
            "Packie McReary",
            "Little Jacob"
          ],
          "reasons": [
            "صاحب الدين المتعجرف على رومان: من نفس الجزء وقريب من جو الجملة، فيلتبس على اللي ما يتذكر المشهد",
            "الإيرلندي اللي يشاركك السرقات: من نفس الجزء وقريب من جو الجملة، فيلتبس على اللي ما يتذكر المشهد",
            "صديق نيكو الجامايكي: من نفس الجزء وقريب من جو الجملة، فيلتبس على اللي ما يتذكر المشهد"
          ]
        },
        {
          "key": "tbogt-yusuf-lost-my-pants",
          "difficulty": "medium",
          "brief": "The Ballad of Gay Tony: the line \"We were just having a little creative meeting and things went a bit crazy and I somehow lost my pants!\" is said by Yusuf Amir in the mission Caught with Your Pants Down (two sources, content-sources/video-games/gta/quotes.json). Text question, no picture.",
          "subject": [
            "Yusuf Amir"
          ],
          "readings": [
            {
              "source": "GTA Fandom, character page quote",
              "url": "https://gta.fandom.com/wiki/Yusuf_Amir",
              "quote": "We were just having a little creative meeting and things went a bit crazy and I somehow lost my pants!"
            },
            {
              "source": "Grand Theft Wiki, script",
              "url": "https://www.grandtheftwiki.com/Caught_with_your_Pants_Down/Script",
              "quote": "Yusuf: Yes. And you know...we were just having a little creative meeting and things went a bit crazy and I somehow lost my pants."
            }
          ],
          "prompt": "«We were just having a little creative meeting and things went a bit crazy and I somehow lost my pants!» — في The Ballad of Gay Tony، مين قال هذي الجملة؟",
          "options": [
            "Yusuf Amir",
            "Gay Tony",
            "Luis Lopez",
            "Ray Bulgarin"
          ],
          "reasons": [
            "صاحب النوادي وشريك لويس: من نفس الجزء وقريب من جو الجملة، فيلتبس على اللي ما يتذكر المشهد",
            "بطل الجزء: من نفس الجزء وقريب من جو الجملة، فيلتبس على اللي ما يتذكر المشهد",
            "رجل العصابات الروسي: من نفس الجزء وقريب من جو الجملة، فيلتبس على اللي ما يتذكر المشهد"
          ]
        },
        {
          "key": "v-michael-thousand-things",
          "difficulty": "easy",
          "brief": "GTA V: the line \"You forget a thousand things every day. How 'bout you make sure this is one of 'em?\" is said by Michael in the mission Prologue (two sources, content-sources/video-games/gta/quotes.json). Text question, no picture.",
          "subject": [
            "Michael"
          ],
          "readings": [
            {
              "source": "GTA Fandom, transcript",
              "url": "https://gta.fandom.com/wiki/Prologue/Transcript",
              "quote": "You forget a thousand things every day. How 'bout you make sure this is one of 'em?"
            },
            {
              "source": "Grand Theft Wiki, script",
              "url": "https://www.grandtheftwiki.com/Prologue_(GTA_V)/Script",
              "quote": "Michael Townley: You forget a thousand things every day. How 'bout you make sure this is one of 'em?"
            }
          ],
          "prompt": "«You forget a thousand things every day. How 'bout you make sure this is one of 'em?» — في GTA V، مين قال هذي الجملة؟",
          "options": [
            "Michael",
            "Trevor",
            "Franklin",
            "Dave Norton"
          ],
          "reasons": [
            "أحد الأبطال الثلاثة وأكثرهم جنونًا: من نفس الجزء وقريب من جو الجملة، فيلتبس على اللي ما يتذكر المشهد",
            "أحد الأبطال الثلاثة: من نفس الجزء وقريب من جو الجملة، فيلتبس على اللي ما يتذكر المشهد",
            "عميل FIB اللي يضغط على مايكل: من نفس الجزء وقريب من جو الجملة، فيلتبس على اللي ما يتذكر المشهد"
          ]
        },
        {
          "key": "v-lester-darwinism",
          "difficulty": "medium",
          "brief": "GTA V: the line \"We are about to put the Darwinism back in social Darwinism, and brother, it is gonna be fun.\" is said by Lester in the mission Friend Request (two sources, content-sources/video-games/gta/quotes.json). Text question, no picture.",
          "subject": [
            "Lester"
          ],
          "readings": [
            {
              "source": "GTA Fandom, character page quote",
              "url": "https://gta.fandom.com/wiki/Lester_Crest",
              "quote": "We are about to put the Darwinism back in Social Darwinism, and brother, it is gonna be fun."
            },
            {
              "source": "Grand Theft Wiki, script",
              "url": "https://www.grandtheftwiki.com/Friend_Request/Script",
              "quote": "Lester Crest: Get out of here! Call me when you're ready. We are about to put the Darwinism back in social Darwinism, and brother, it is gonna be fun."
            }
          ],
          "prompt": "«We are about to put the Darwinism back in social Darwinism, and brother, it is gonna be fun.» — في GTA V، مين قال هذي الجملة؟",
          "options": [
            "Lester",
            "Devin Weston",
            "Dave Norton",
            "Lamar"
          ],
          "reasons": [
            "الملياردير المتعالي: من نفس الجزء وقريب من جو الجملة، فيلتبس على اللي ما يتذكر المشهد",
            "عميل FIB اللي يضغط على مايكل: من نفس الجزء وقريب من جو الجملة، فيلتبس على اللي ما يتذكر المشهد",
            "صديق فرانكلين الكثير الهذرة: من نفس الجزء وقريب من جو الجملة، فيلتبس على اللي ما يتذكر المشهد"
          ]
        },
        {
          "key": "v-trevor-international-drug-dealer",
          "difficulty": "hard",
          "brief": "GTA V: the line \"This is my life's work. I mean since I was a little kid I-I dreamt big. Y'know, I've always wanted to be an international drug dealer and... weapons trader. Alright, so I'm begging you, let's make this happen.\" is said by Trevor in the mission Crystal Maze (two sources, content-sources/video-games/gta/quotes.json). Text question, no picture.",
          "subject": [
            "Trevor"
          ],
          "readings": [
            {
              "source": "GTA Fandom, transcript",
              "url": "https://gta.fandom.com/wiki/Crystal_Maze/Transcript",
              "quote": "This is my life's work. I mean since I was a little kid I-I dreamt big. Y'know, I've always wanted to be an international drug dealer and...weapons trader. Alright, so I'm begging you, let's make this happen."
            },
            {
              "source": "Grand Theft Wiki, script",
              "url": "https://www.grandtheftwiki.com/Crystal_Maze/Script",
              "quote": "Trevor Philips: This is my life's work. I mean since I was a little kid I-I dreamt big. Y'know, I've always wanted to be an international drug dealer and... weapons trader. Alright, so I'm begging you, let's make this happen."
            }
          ],
          "prompt": "«This is my life's work. I mean since I was a little kid I-I dreamt big. Y'know, I've always wanted to be an international drug dealer and... weapons trader. Alright, so I'm begging you, let's make this happen.» — في GTA V، مين قال هذي الجملة؟",
          "options": [
            "Trevor",
            "Michael",
            "Lamar",
            "Devin Weston"
          ],
          "reasons": [
            "أحد الأبطال الثلاثة: من نفس الجزء وقريب من جو الجملة، فيلتبس على اللي ما يتذكر المشهد",
            "صديق فرانكلين الكثير الهذرة: من نفس الجزء وقريب من جو الجملة، فيلتبس على اللي ما يتذكر المشهد",
            "الملياردير المتعالي: من نفس الجزء وقريب من جو الجملة، فيلتبس على اللي ما يتذكر المشهد"
          ]
        }
      ]
    },
    {
      "familyKey": "district-from-map",
      "name": "الحي من الخريطة",
      "description": "خريطة المدينة والحي المطلوب مظلّل عليها (خريطة الموقع من صفحة الحي في GTA Fandom)؛ «في <الجزء>، وش اسم هذا الحي؟» والجواب اسم الحي يُكتب بسرعة. السؤال والأجوبة المقبولة من bank بالحرف (content-sources/video-games/gta/districts.json): أحياء مشهورة فقط، وخريطة ما يُكتب عليها اسم الحي (أو تنقص لين يختفي). زاوية غير place-and-map: هناك لقطة من الشارع، هنا موقع الحي على الخريطة.",
      "playerSolve": "تشوف وين الحي المظلل على خريطة المدينة وتكتب اسمه بسرعة",
      "modality": "image",
      "mechanicFit": {
        "marhala": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "EXCELLENT",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "match"
      ],
      "status": "active",
      "evidenceType": "image",
      "imageAcquisition": "retrieve",
      "capacity": 37,
      "bank": [
        {
          "key": "ganton",
          "difficulty": "easy",
          "brief": "The locator map of Ganton (Los Santos, GTA San Andreas): the city map with the district shaded, from the district's GTA Fandom page (https://gta.fandom.com/wiki/File:Ganton-GTASA-LosSantosMap.jpg). imageSubject «Ganton locator map GTA San Andreas». No district name may be written on the picture.",
          "subject": [
            "Ganton"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Ganton",
              "quote": "Ganton is a neighborhood of Los Santos, San Andreas, that appears in Grand Theft Auto: San Andreas."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Ganton",
              "quote": "Ganton is a deprived district in Grand Theft Auto: San Andreas located in the eastern part of Los Santos, San Andreas and based on real life Compton."
            }
          ],
          "prompt": "في GTA San Andreas، وش اسم هذا الحي؟",
          "accepted": [
            "Ganton",
            "غانتون",
            "قانتون",
            "جانتون"
          ]
        },
        {
          "key": "idlewood",
          "difficulty": "easy",
          "brief": "The locator map of Idlewood (Los Santos, GTA San Andreas): the city map with the district shaded, from the district's GTA Fandom page (https://gta.fandom.com/wiki/File:Idlewood-GTASA-LosSantosMap.jpg). imageSubject «Idlewood locator map GTA San Andreas». No district name may be written on the picture.",
          "subject": [
            "Idlewood"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Idlewood",
              "quote": "Idlewood is a neighborhood of Los Santos, San Andreas, that appears in Grand Theft Auto: San Andreas."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Idlewood",
              "quote": "Idlewood is a district in Los Santos, San Andreas. North of the district are Glen Park and Jefferson, while to the south are Willowfield and El Corona."
            }
          ],
          "prompt": "في GTA San Andreas، وش اسم هذا الحي؟",
          "accepted": [
            "Idlewood",
            "ايدلوود",
            "أيدلوود",
            "ايدل وود"
          ]
        },
        {
          "key": "east-los-santos",
          "difficulty": "easy",
          "brief": "The locator map of East Los Santos (Los Santos, GTA San Andreas): the city map with the district shaded, from the district's GTA Fandom page (https://gta.fandom.com/wiki/File:EastLosSantos-GTASA-LosSantosMap.jpg). imageSubject «East Los Santos locator map GTA San Andreas». No district name may be written on the picture.",
          "subject": [
            "East Los Santos"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/East_Los_Santos_(3D_Universe)",
              "quote": "East Los Santos is a neighborhood of Los Santos, San Andreas, that appears in Grand Theft Auto: San Andreas."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/East_Los_Santos_in_GTA_III_Era",
              "quote": "East Los Santos is a large district in the east of Los Santos, hence the name. It exists in Grand Theft Auto: San Andreas and Grand Theft Auto V."
            }
          ],
          "prompt": "في GTA San Andreas، وش اسم هذا الحي؟",
          "accepted": [
            "East Los Santos",
            "ELS",
            "East LS",
            "ايست لوس سانتوس",
            "شرق لوس سانتوس"
          ]
        },
        {
          "key": "vinewood-sa",
          "difficulty": "easy",
          "brief": "The locator map of Vinewood (Los Santos, GTA San Andreas): the city map with the district shaded, from the district's GTA Fandom page (https://gta.fandom.com/wiki/File:Vinewood-GTASA-LosSantosMap.jpg). imageSubject «Vinewood locator map GTA San Andreas». No district name may be written on the picture.",
          "subject": [
            "Vinewood"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Vinewood_(3D_Universe)",
              "quote": "Vinewood is an affluent neighborhood in Los Santos, San Andreas featured in Grand Theft Auto: San Andreas. It is bordered by Mulholland to the north, Richman to the northwest, Market to the south and east, Temple to the east and Rodeo to the west."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Vinewood_in_GTA_III_Era",
              "quote": "Vinewood is a affluent district in Los Santos in Grand Theft Auto: San Andreas. It is located in the north-central region of the city."
            }
          ],
          "prompt": "في GTA San Andreas، وش اسم هذا الحي؟",
          "accepted": [
            "Vinewood",
            "فاينوود",
            "فينوود",
            "فاين وود"
          ]
        },
        {
          "key": "santa-maria-beach",
          "difficulty": "medium",
          "brief": "The locator map of Santa Maria Beach (Los Santos, GTA San Andreas): the city map with the district shaded, from the district's GTA Fandom page (https://gta.fandom.com/wiki/File:SantaMariaBeach-GTASA-LosSantosMap.jpg). imageSubject «Santa Maria Beach locator map GTA San Andreas». No district name may be written on the picture.",
          "subject": [
            "Santa Maria Beach"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Santa_Maria_Beach",
              "quote": "Santa Maria Beach is a district to the south-west of the city center of Los Santos, and is controlled by the Grove Street Families."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Santa_Maria_Beach",
              "quote": "Santa Maria Beach is a district to the southwest of the city center of Los Santos, and is controlled by the Grove Street Families."
            }
          ],
          "prompt": "في GTA San Andreas، وش اسم هذا الحي؟",
          "accepted": [
            "Santa Maria Beach",
            "Santa Maria",
            "سانتا ماريا",
            "سانتا ماريا بيتش"
          ]
        },
        {
          "key": "downtown-los-santos-sa",
          "difficulty": "medium",
          "brief": "The locator map of Downtown Los Santos (Los Santos, GTA San Andreas): the city map with the district shaded, from the district's GTA Fandom page (https://gta.fandom.com/wiki/File:DowntownLosSantos-GTASA-LosSantosMap.jpg). imageSubject «Downtown Los Santos locator map GTA San Andreas». No district name may be written on the picture.",
          "subject": [
            "Downtown Los Santos"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Downtown_Los_Santos_(3D_Universe)",
              "quote": "Downtown Los Santos is a neighborhood of Los Santos, San Andreas, that appears in Grand Theft Auto: San Andreas."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Downtown_Los_Santos_in_GTA_III_Era",
              "quote": "Downtown Los Santos is a district of Los Santos, San Andreas, and is modeled after Downtown Los Angeles. This is the location of the city's tallest structures, as well as numerous small businesses and public facilities."
            }
          ],
          "prompt": "في GTA San Andreas، وش اسم هذا الحي؟",
          "accepted": [
            "Downtown Los Santos",
            "Downtown LS",
            "داونتاون لوس سانتوس",
            "وسط لوس سانتوس"
          ]
        },
        {
          "key": "verona-beach",
          "difficulty": "medium",
          "brief": "The locator map of Verona Beach (Los Santos, GTA San Andreas): the city map with the district shaded, from the district's GTA Fandom page (https://gta.fandom.com/wiki/File:VeronaBeach-GTASA-LosSantosMap.jpg). imageSubject «Verona Beach locator map GTA San Andreas». No district name may be written on the picture.",
          "subject": [
            "Verona Beach"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Verona_Beach",
              "quote": "Verona Beach is a district and beach located in south-west Los Santos, San Andreas. It is bordered by Santa Maria Beach to the west, Verdant Bluffs, Commerce and Conference Center to the east and Market and Marina to the north."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Verona_Beach",
              "quote": "Verona Beach is a district and beach located south-west of Los Santos, San Andreas. It is based off of Venice Beach in Los Angeles."
            }
          ],
          "prompt": "في GTA San Andreas، وش اسم هذا الحي؟",
          "accepted": [
            "Verona Beach",
            "Verona",
            "فيرونا بيتش",
            "فيرونا"
          ]
        },
        {
          "key": "willowfield",
          "difficulty": "medium",
          "brief": "The locator map of Willowfield (Los Santos, GTA San Andreas): the city map with the district shaded, from the district's GTA Fandom page (https://gta.fandom.com/wiki/File:Willowfield-GTASA-LosSantosMap.jpg). imageSubject «Willowfield locator map GTA San Andreas». No district name may be written on the picture.",
          "subject": [
            "Willowfield"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Willowfield",
              "quote": "Willowfield is a district in southeastern Los Santos, San Andreas. The districts of Idlewood, Ganton and East Beach are located to the north, while the Los Santos International Airport and Ocean Docks are situated to the south."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Willowfield",
              "quote": "Willowfield is a neighborhood in southeastern Los Santos, San Andreas. It is mainly based on the census-designated place of Willowbrook in Los Angeles County, California, but because of its large industrial character and its location, it might also share some influence from West Compton, California."
            }
          ],
          "prompt": "في GTA San Andreas، وش اسم هذا الحي؟",
          "accepted": [
            "Willowfield",
            "ويلوفيلد",
            "ويلو فيلد"
          ]
        },
        {
          "key": "glen-park",
          "difficulty": "medium",
          "brief": "The locator map of Glen Park (Los Santos, GTA San Andreas): the city map with the district shaded, from the district's GTA Fandom page (https://gta.fandom.com/wiki/File:GlenPark-GTASA-LosSantosMap.jpg). imageSubject «Glen Park locator map GTA San Andreas». No district name may be written on the picture.",
          "subject": [
            "Glen Park"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Glen_Park",
              "quote": "Glen Park is a neighborhood of Los Santos, San Andreas, that appears in Grand Theft Auto: San Andreas."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Glen_Park",
              "quote": "Glen Park is a district slightly to the north-east of the city centre of Los Santos San Andreas. It is based on the real life MacArthur Park and its layout is incredibly similar."
            }
          ],
          "prompt": "في GTA San Andreas، وش اسم هذا الحي؟",
          "accepted": [
            "Glen Park",
            "غلين بارك",
            "جلين بارك",
            "قلين بارك"
          ]
        },
        {
          "key": "jefferson",
          "difficulty": "medium",
          "brief": "The locator map of Jefferson (Los Santos, GTA San Andreas): the city map with the district shaded, from the district's GTA Fandom page (https://gta.fandom.com/wiki/File:Jefferson-GTASA-LosSantosMap.jpg). imageSubject «Jefferson locator map GTA San Andreas». No district name may be written on the picture.",
          "subject": [
            "Jefferson"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Jefferson_(neighborhood)",
              "quote": "Jefferson is a neighborhood of Los Santos, San Andreas, that appears in Grand Theft Auto: San Andreas."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Jefferson,_Los_Santos",
              "quote": "Jefferson is a district slightly to the northeast of the city center of Los Santos, San Andreas, modeled after the residential district of Watts in Los Angeles."
            }
          ],
          "prompt": "في GTA San Andreas، وش اسم هذا الحي؟",
          "accepted": [
            "Jefferson",
            "جيفرسون",
            "جيفيرسون"
          ]
        },
        {
          "key": "rodeo",
          "difficulty": "medium",
          "brief": "The locator map of Rodeo (Los Santos, GTA San Andreas): the city map with the district shaded, from the district's GTA Fandom page (https://gta.fandom.com/wiki/File:Rodeo-GTASA-LosSantosMap.jpg). imageSubject «Rodeo locator map GTA San Andreas». No district name may be written on the picture.",
          "subject": [
            "Rodeo"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Rodeo",
              "quote": "Rodeo is a district to the west of the city centre of Los Santos, San Andreas, in Grand Theft Auto: San Andreas."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Rodeo",
              "quote": "Rodeo is a district to the west of the city center of Los Santos, San Andreas, and is not controlled by any of the four gangs based in Los Santos."
            }
          ],
          "prompt": "في GTA San Andreas، وش اسم هذا الحي؟",
          "accepted": [
            "Rodeo",
            "روديو"
          ]
        },
        {
          "key": "temple",
          "difficulty": "hard",
          "brief": "The locator map of Temple (Los Santos, GTA San Andreas): the city map with the district shaded, from the district's GTA Fandom page (https://gta.fandom.com/wiki/File:Temple-GTASA-LosSantosMap.jpg). imageSubject «Temple locator map GTA San Andreas». No district name may be written on the picture.",
          "subject": [
            "Temple"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Temple",
              "quote": "Temple (also known as Sunrise or Sunnyside), is a district of Los Santos, San Andreas, in Grand Theft Auto: San Andreas."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Temple",
              "quote": "Temple is a district of Los Santos, San Andreas. This middle-income neighborhood is surrounded by the districts of Downtown Los Santos, Market, Mulholland and Vinewood."
            }
          ],
          "prompt": "في GTA San Andreas، وش اسم هذا الحي؟",
          "accepted": [
            "Temple",
            "تيمبل",
            "تمبل"
          ]
        },
        {
          "key": "downtown-san-fierro",
          "difficulty": "hard",
          "brief": "The locator map of Downtown San Fierro (San Fierro, GTA San Andreas): the city map with the district shaded, from the district's GTA Fandom page (https://gta.fandom.com/wiki/File:DowntownSanFierro-GTASA-SanFierroMap.jpg). imageSubject «Downtown San Fierro locator map GTA San Andreas». No district name may be written on the picture.",
          "subject": [
            "Downtown San Fierro"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Downtown_San_Fierro",
              "quote": "Downtown San Fierro (only referred to as Downtown in the game) is the center of San Fierro, San Andreas, and envelops the city's Financial district."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Downtown_San_Fierro",
              "quote": "Downtown San Fierro (only referred to Downtown in the game) is the center of San Fierro, San Andreas in Grand Theft Auto: San Andreas."
            }
          ],
          "prompt": "في GTA San Andreas، وش اسم هذا الحي؟",
          "accepted": [
            "Downtown San Fierro",
            "Downtown SF",
            "داونتاون سان فييرو",
            "وسط سان فييرو"
          ]
        },
        {
          "key": "old-venturas-strip",
          "difficulty": "hard",
          "brief": "The locator map of Old Venturas Strip (Las Venturas, GTA San Andreas): the city map with the district shaded, from the district's GTA Fandom page (https://gta.fandom.com/wiki/File:OldVenturasStrip-GTASA-LasVenturasMap.jpg). imageSubject «Old Venturas Strip locator map GTA San Andreas». No district name may be written on the picture.",
          "subject": [
            "Old Venturas Strip"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Old_Venturas_Strip",
              "quote": "The Old Venturas Strip is a district in Las Venturas, which appears in Grand Theft Auto: San Andreas. It houses all of the older and original casinos and is only a short drive away from The Strip."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Old_Venturas_Strip",
              "quote": "The Old Venturas Strip is a district in Las Venturas, which appears in Grand Theft Auto: San Andreas. It houses all of the older and original casinos and is only a short drive away from The Strip."
            }
          ],
          "prompt": "في GTA San Andreas، وش اسم هذا الحي؟",
          "accepted": [
            "Old Venturas Strip",
            "Venturas Strip",
            "اولد فنتوراس ستريب",
            "فنتوراس ستريب"
          ]
        },
        {
          "key": "ocean-beach",
          "difficulty": "easy",
          "brief": "The locator map of Ocean Beach (Vice City, GTA Vice City): the city map with the district shaded, from the district's GTA Fandom page (https://gta.fandom.com/wiki/File:OceanBeach-GTAVC-MapFull.jpg). imageSubject «Ocean Beach locator map GTA Vice City». No district name may be written on the picture.",
          "subject": [
            "Ocean Beach"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Ocean_Beach_(3D_Universe)",
              "quote": "Ocean Beach is a shopping district in Vice City, Florida, in Grand Theft Auto: Vice City and Grand Theft Auto: Vice City Stories."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Ocean_Beach",
              "quote": "Ocean Beach is a tourist and shopping district on the eastern island of Vice City and has the majority of Vice City's beach."
            }
          ],
          "prompt": "في GTA Vice City، وش اسم هذا الحي؟",
          "accepted": [
            "Ocean Beach",
            "اوشن بيتش",
            "أوشن بيتش",
            "اوشين بيتش"
          ]
        },
        {
          "key": "little-havana",
          "difficulty": "easy",
          "brief": "The locator map of Little Havana (Vice City, GTA Vice City): the city map with the district shaded, from the district's GTA Fandom page (https://gta.fandom.com/wiki/File:LittleHavana-GTAVC-MapFull.jpg). imageSubject «Little Havana locator map GTA Vice City». No district name may be written on the picture.",
          "subject": [
            "Little Havana"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Little_Havana",
              "quote": "Little Havana is a neighborhood in Vice City, Florida in Grand Theft Auto: Vice City and Grand Theft Auto: Vice City Stories."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Little_Havana",
              "quote": "Little Havana is a district in the Grand Theft Auto: Vice City and Grand Theft Auto: Vice City Stories renditions of Vice City, Florida."
            }
          ],
          "prompt": "في GTA Vice City، وش اسم هذا الحي؟",
          "accepted": [
            "Little Havana",
            "ليتل هافانا",
            "هافانا الصغيرة"
          ]
        },
        {
          "key": "little-haiti",
          "difficulty": "easy",
          "brief": "The locator map of Little Haiti (Vice City, GTA Vice City): the city map with the district shaded, from the district's GTA Fandom page (https://gta.fandom.com/wiki/File:LittleHaiti-GTAVC-MapFull.jpg). imageSubject «Little Haiti locator map GTA Vice City». No district name may be written on the picture.",
          "subject": [
            "Little Haiti"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Little_Haiti",
              "quote": "Little Haiti is a neighborhood in Vice City, Florida, that appears in Grand Theft Auto: Vice City and Grand Theft Auto: Vice City Stories."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Little_Haiti",
              "quote": "Little Haiti is a district in Vice City, which is predominantly inhabited by Haitians and is home to the Haitians gang. The Haitians are led by Auntie Poulet, from her small wooden shack, which is in a slum in the center of Little Haiti."
            }
          ],
          "prompt": "في GTA Vice City، وش اسم هذا الحي؟",
          "accepted": [
            "Little Haiti",
            "ليتل هايتي",
            "هايتي",
            "Haiti"
          ]
        },
        {
          "key": "washington-beach",
          "difficulty": "medium",
          "brief": "The locator map of Washington Beach (Vice City, GTA Vice City): the city map with the district shaded, from the district's GTA Fandom page (https://gta.fandom.com/wiki/File:WashingtonBeach-GTAVC-MapFull.jpg). imageSubject «Washington Beach locator map GTA Vice City». No district name may be written on the picture.",
          "subject": [
            "Washington Beach"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Washington_Beach_(3D_Universe)",
              "quote": "Washington Beach is a neighborhood in Vice City, Florida, in Grand Theft Auto: Vice City and Grand Theft Auto: Vice City Stories."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Washington_Beach",
              "quote": "Washington Beach is a small district in Vice City. It is the smallest district in Vice City."
            }
          ],
          "prompt": "في GTA Vice City، وش اسم هذا الحي؟",
          "accepted": [
            "Washington Beach",
            "واشنطن بيتش",
            "واشنطن"
          ]
        },
        {
          "key": "vice-point",
          "difficulty": "medium",
          "brief": "The locator map of Vice Point (Vice City, GTA Vice City): the city map with the district shaded, from the district's GTA Fandom page (https://gta.fandom.com/wiki/File:VicePoint-GTAVC-MapFull.jpg). imageSubject «Vice Point locator map GTA Vice City». No district name may be written on the picture.",
          "subject": [
            "Vice Point"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Vice_Point",
              "quote": "Vice Point is a more middle class and residential neighborhood of Vice City Beach in Vice City, Florida, in Grand Theft Auto: Vice City and Grand Theft Auto: Vice City Stories."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Vice_Point",
              "quote": "Caption: \"Vice Point in GTA Vice City, as viewed to the north.\" Lead: Vice Point is a more middle class and residential area of Vice Beach, covering the remaining areas of the island at the north. (Page is filed under Vice City; the lead itself names Vice Beach, so the city is confirmed by the caption.)"
            }
          ],
          "prompt": "في GTA Vice City، وش اسم هذا الحي؟",
          "accepted": [
            "Vice Point",
            "فايس بوينت",
            "فاس بوينت"
          ]
        },
        {
          "key": "downtown-vice-city",
          "difficulty": "medium",
          "brief": "The locator map of Downtown (Vice City, GTA Vice City): the city map with the district shaded, from the district's GTA Fandom page (https://gta.fandom.com/wiki/File:Downtown-GTAVC-MapFull.jpg). imageSubject «Downtown locator map GTA Vice City». No district name may be written on the picture.",
          "subject": [
            "Downtown"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Downtown_Vice_City_(3D_Universe)",
              "quote": "Downtown is the business sector of Vice City, Florida, in Grand Theft Auto: Vice City and Grand Theft Auto: Vice City Stories."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Downtown_Vice_City",
              "quote": "Downtown is the business sector of Vice City in Grand Theft Auto: Vice City and Grand Theft Auto: Vice City Stories. It is bordered by Little Haiti to the south and a body of water elsewhere."
            }
          ],
          "prompt": "في GTA Vice City، وش اسم هذا الحي؟",
          "accepted": [
            "Downtown",
            "Downtown Vice City",
            "داونتاون",
            "داون تاون"
          ]
        },
        {
          "key": "starfish-island",
          "difficulty": "easy",
          "brief": "The locator map of Starfish Island (Vice City, GTA Vice City): the city map with the district shaded, from the district's GTA Fandom page (https://gta.fandom.com/wiki/File:StarfishIsland-GTAVC-MapFull.jpg). imageSubject «Starfish Island locator map GTA Vice City». No district name may be written on the picture.",
          "subject": [
            "Starfish Island"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Starfish_Island",
              "quote": "Starfish Island is a large oval-shaped island at the center of Ocean Bay in Vice City, Florida, appearing in Grand Theft Auto: Vice City and Grand Theft Auto: Vice City Stories."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Starfish_Island",
              "quote": "Starfish Island is a large oval-shaped island at the center of Vice City's bay."
            }
          ],
          "prompt": "في GTA Vice City، وش اسم هذا الحي؟",
          "accepted": [
            "Starfish Island",
            "Starfish",
            "ستارفش ايلاند",
            "ستارفيش ايلاند",
            "جزيرة ستارفش"
          ]
        },
        {
          "key": "prawn-island",
          "difficulty": "hard",
          "brief": "The locator map of Prawn Island (Vice City, GTA Vice City): the city map with the district shaded, from the district's GTA Fandom page (https://gta.fandom.com/wiki/File:PrawnIsland-GTAVC-MapFull.jpg). imageSubject «Prawn Island locator map GTA Vice City». No district name may be written on the picture.",
          "subject": [
            "Prawn Island"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Prawn_Island",
              "quote": "Prawn Island is a small island in northern Ocean Bay in Vice City, Florida, appearing in Grand Theft Auto: Vice City and Grand Theft Auto: Vice City Stories."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Prawn_Island",
              "quote": "Prawn Island is a small island in northern Vice City, between Downtown and Vice Point. The island harbors InterGlobal Films and is the turf of the Sharks."
            }
          ],
          "prompt": "في GTA Vice City، وش اسم هذا الحي؟",
          "accepted": [
            "Prawn Island",
            "Prawn",
            "برون ايلاند",
            "جزيرة برون"
          ]
        },
        {
          "key": "viceport",
          "difficulty": "medium",
          "brief": "The locator map of Viceport (Vice City, GTA Vice City): the city map with the district shaded, from the district's GTA Fandom page (https://gta.fandom.com/wiki/File:Viceport-GTAVC-MapFull.jpg). imageSubject «Viceport locator map GTA Vice City». No district name may be written on the picture.",
          "subject": [
            "Viceport"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Viceport",
              "quote": "Viceport, stylized as VicePort, is an industrial port in Vice City, Florida, in Grand Theft Auto: Vice City and Grand Theft Auto: Vice City Stories."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Viceport",
              "quote": "Viceport (rarely spelled as Vice Port) is a district and the principal seaport in Vice City in Grand Theft Auto: Vice City and Grand Theft Auto: Vice City Stories."
            }
          ],
          "prompt": "في GTA Vice City، وش اسم هذا الحي؟",
          "accepted": [
            "Viceport",
            "Vice Port",
            "فايس بورت",
            "فايسبورت"
          ]
        },
        {
          "key": "strawberry",
          "difficulty": "medium",
          "brief": "The locator map of Strawberry (Los Santos, GTA V): the city map with the district shaded, from the district's GTA Fandom page (https://gta.fandom.com/wiki/File:Strawberry-IngameGPS-GTAV-LosSantosMap.png). imageSubject «Strawberry locator map GTA V». No district name may be written on the picture.",
          "subject": [
            "Strawberry"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Strawberry",
              "quote": "Strawberry is a mixed commercial and residential neighborhood in South Los Santos, San Andreas, in Grand Theft Auto V and Grand Theft Auto Online."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Strawberry",
              "quote": "Strawberry is a neighbourhood in Los Santos, San Andreas. The neighbourhood is one of Los Santos' poorest, has a limited number of houses and many businesses, and is controlled by The Families gang."
            }
          ],
          "prompt": "في GTA V، وش اسم هذا الحي؟",
          "accepted": [
            "Strawberry",
            "ستروبيري",
            "ستروبري"
          ]
        },
        {
          "key": "davis",
          "difficulty": "medium",
          "brief": "The locator map of Davis (Los Santos, GTA V): the city map with the district shaded, from the district's GTA Fandom page (https://gta.fandom.com/wiki/File:Davis-IngameGPS-GTAV-LosSantosMap.png). imageSubject «Davis locator map GTA V». No district name may be written on the picture.",
          "subject": [
            "Davis"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Davis",
              "quote": "The City of Davis, simply referred to as Davis, is an incorporated city in southern Los Santos County, San Andreas, appearing in Grand Theft Auto V and Grand Theft Auto Online."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Davis",
              "quote": "Davis is an incorporated city and neighbourhood of Los Santos appearing in Grand Theft Auto V and Grand Theft Auto Online."
            }
          ],
          "prompt": "في GTA V، وش اسم هذا الحي؟",
          "accepted": [
            "Davis",
            "ديفيس",
            "دافيس"
          ]
        },
        {
          "key": "chamberlain-hills",
          "difficulty": "medium",
          "brief": "The locator map of Chamberlain Hills (Los Santos, GTA V): the city map with the district shaded, from the district's GTA Fandom page (https://gta.fandom.com/wiki/File:ChamberlainHills-IngameGPS-GTAV-LosSantosMap.png). imageSubject «Chamberlain Hills locator map GTA V». No district name may be written on the picture. Crop: district is a small block at city scale: crop to the middle-south of the city so it fills more of the frame.",
          "subject": [
            "Chamberlain Hills"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Chamberlain_Hills",
              "quote": "Chamberlain Hills is a neighborhood in the south region of Los Santos, San Andreas, appearing in Grand Theft Auto V and Grand Theft Auto Online."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Chamberlain_Hills",
              "quote": "Chamberlain Hills is a low-income and gang controlled residential neighbourhood in southern Los Santos appearing in Grand Theft Auto V and Grand Theft Auto Online."
            }
          ],
          "prompt": "في GTA V، وش اسم هذا الحي؟",
          "accepted": [
            "Chamberlain Hills",
            "Chamberlain",
            "تشامبرلين هيلز",
            "شامبرلين هيلز",
            "تشامبرلين",
            "شامبرلين"
          ]
        },
        {
          "key": "mirror-park",
          "difficulty": "medium",
          "brief": "The locator map of Mirror Park (Los Santos, GTA V): the city map with the district shaded, from the district's GTA Fandom page (https://gta.fandom.com/wiki/File:MirrorPark-IngameGPS-GTAV-LosSantosMap.png). imageSubject «Mirror Park locator map GTA V». No district name may be written on the picture.",
          "subject": [
            "Mirror Park"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Mirror_Park",
              "quote": "Mirror Park is a suburban neighborhood and park in Grand Theft Auto V and Grand Theft Auto Online located in East Vinewood, Los Santos."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Mirror_Park",
              "quote": "Mirror Park is a middle class residential neighbourhood in Los Santos in Grand Theft Auto V and Grand Theft Auto Online."
            }
          ],
          "prompt": "في GTA V، وش اسم هذا الحي؟",
          "accepted": [
            "Mirror Park",
            "ميرور بارك",
            "ميرور"
          ]
        },
        {
          "key": "rancho",
          "difficulty": "hard",
          "brief": "The locator map of Rancho (Los Santos, GTA V): the city map with the district shaded, from the district's GTA Fandom page (https://gta.fandom.com/wiki/File:Rancho-IngameGPS-GTAV-LosSantosMap.png). imageSubject «Rancho locator map GTA V». No district name may be written on the picture.",
          "subject": [
            "Rancho"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Rancho",
              "quote": "Rancho is a neighbourhood in southern Los Santos, San Andreas in Grand Theft Auto V and Grand Theft Auto Online. It is bordered by Strawberry to the north, Cypress Flats to the southeast, La Mesa to the northeast, and Davis to the west."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Rancho",
              "quote": "Rancho is a primarily Hispanic neighbourhood in Los Santos appearing in Grand Theft Auto V and Grand Theft Auto Online. Rancho has borders to Strawberry to the north, La Mesa to the east, Cypress Flats to the south east, Banning to the south and Davis to the west."
            }
          ],
          "prompt": "في GTA V، وش اسم هذا الحي؟",
          "accepted": [
            "Rancho",
            "رانشو",
            "رانتشو"
          ]
        },
        {
          "key": "mission-row",
          "difficulty": "medium",
          "brief": "The locator map of Mission Row (Los Santos, GTA V): the city map with the district shaded, from the district's GTA Fandom page (https://gta.fandom.com/wiki/File:MissionRow-IngameGPS-GTAV-LosSantosMap.png). imageSubject «Mission Row locator map GTA V». No district name may be written on the picture. Crop: district is a small block at city scale: crop to the middle of the city so it fills more of the frame.",
          "subject": [
            "Mission Row"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Mission_Row",
              "quote": "Mission Row is a neighborhood in southeastern Downtown Los Santos in Grand Theft Auto V and Grand Theft Auto Online."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Mission_Row",
              "quote": "Mission Row is a neighbourhood in Los Santos appearing in Grand Theft Auto V and Grand Theft Auto Online."
            }
          ],
          "prompt": "في GTA V، وش اسم هذا الحي؟",
          "accepted": [
            "Mission Row",
            "ميشن رو"
          ]
        },
        {
          "key": "hove-beach",
          "difficulty": "easy",
          "brief": "The locator map of Hove Beach (Liberty City, GTA IV): the city map with the district shaded, from the district's GTA Fandom page (https://gta.fandom.com/wiki/File:HoveBeach-GTAIV-Map.jpg). imageSubject «Hove Beach locator map GTA IV». No district name may be written on the picture.",
          "subject": [
            "Hove Beach"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Hove_Beach",
              "quote": "Hove Beach is a neighborhood in Grand Theft Auto IV, Episodes from Liberty City, and Grand Theft Auto: Chinatown Wars, located in the southern region of Broker, Liberty City."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Hove_Beach",
              "quote": "Hove Beach is a neighborhood in southern Broker, Liberty City. It is bordered to the northeast by the Algonquin-Dukes Expressway (South Slopes); to the north by Gibson Street (Outlook); to the northwest by Cisco Street and Delaware Avenue (East Hook); to the west by the Humboldt River; to the south by Crockett Avenue (Firefly Island); and to the east by Onondaga Avenue (Firefly"
            }
          ],
          "prompt": "في GTA IV، وش اسم هذا الحي؟",
          "accepted": [
            "Hove Beach",
            "هوف بيتش",
            "هوف"
          ]
        },
        {
          "key": "star-junction",
          "difficulty": "medium",
          "brief": "The locator map of Star Junction (Liberty City, GTA IV): the city map with the district shaded, from the district's GTA Fandom page (https://gta.fandom.com/wiki/File:StarJunction-GTAIV-Map.jpg). imageSubject «Star Junction locator map GTA IV». No district name may be written on the picture.",
          "subject": [
            "Star Junction"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Star_Junction",
              "quote": "Star Junction is an 8-block neighborhood in Grand Theft Auto IV, Episodes from Liberty City and Grand Theft Auto: Chinatown Wars located in the heart of Algonquin, Liberty City."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Star_Junction",
              "quote": "Star Junction is a district in the borough of Algonquin in Liberty City featured in Grand Theft Auto IV and Grand Theft Auto: Chinatown Wars."
            }
          ],
          "prompt": "في GTA IV، وش اسم هذا الحي؟",
          "accepted": [
            "Star Junction",
            "ستار جنكشن",
            "ستار جانكشن"
          ]
        },
        {
          "key": "northwood",
          "difficulty": "hard",
          "brief": "The locator map of Northwood (Liberty City, GTA IV): the city map with the district shaded, from the district's GTA Fandom page (https://gta.fandom.com/wiki/File:Northwood-GTAIV-Map.jpg). imageSubject «Northwood locator map GTA IV». No district name may be written on the picture.",
          "subject": [
            "Northwood"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Northwood",
              "quote": "Northwood is a neighborhood in Grand Theft Auto IV, Grand Theft Auto: Episodes from Liberty City and Grand Theft Auto: Chinatown Wars located in the northern region of Algonquin, Liberty City."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Northwood",
              "quote": "Northwood is the northernmost neighborhood of Algonquin in the Grand Theft Auto IV and Grand Theft Auto: Chinatown Wars renditions of Liberty City."
            }
          ],
          "prompt": "في GTA IV، وش اسم هذا الحي؟",
          "accepted": [
            "Northwood",
            "نورثوود",
            "نورث وود"
          ]
        },
        {
          "key": "little-italy",
          "difficulty": "medium",
          "brief": "The locator map of Little Italy (Liberty City, GTA IV): the city map with the district shaded, from the district's GTA Fandom page (https://gta.fandom.com/wiki/File:LittleItaly-GTAIV-Map.jpg). imageSubject «Little Italy locator map GTA IV». No district name may be written on the picture.",
          "subject": [
            "Little Italy"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Little_Italy",
              "quote": "Little Italy is a 3-block neighborhood in Grand Theft Auto IV, Grand Theft Auto: Episodes from Liberty City and Grand Theft Auto: Chinatown Wars located in the southern region of Algonquin, Liberty City."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Little_Italy",
              "quote": "Little Italy is an area in southern Algonquin, Liberty City, in Grand Theft Auto IV. It is the smallest area in the game."
            }
          ],
          "prompt": "في GTA IV، وش اسم هذا الحي؟",
          "accepted": [
            "Little Italy",
            "ليتل ايطاليا",
            "ليتل إيطاليا"
          ]
        },
        {
          "key": "south-bohan",
          "difficulty": "medium",
          "brief": "The locator map of South Bohan (Liberty City, GTA IV): the city map with the district shaded, from the district's GTA Fandom page (https://gta.fandom.com/wiki/File:SouthBohan-GTAIV-Map.jpg). imageSubject «South Bohan locator map GTA IV». No district name may be written on the picture.",
          "subject": [
            "South Bohan"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/South_Bohan",
              "quote": "South Bohan is a neighborhood in Grand Theft Auto IV, Episodes from Liberty City and Grand Theft Auto: Chinatown Wars located in Bohan, Liberty City."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/South_Bohan",
              "quote": "South Bohan is a neighborhood in southern Bohan, Liberty City. It is bordered to the north by Switch Street (Fortside), to the west and to the south by an unnamed body of water, and to the east by Attica Avenue (Chase Point)."
            }
          ],
          "prompt": "في GTA IV، وش اسم هذا الحي؟",
          "accepted": [
            "South Bohan",
            "ساوث بوهان"
          ]
        },
        {
          "key": "cerveza-heights",
          "difficulty": "hard",
          "brief": "The locator map of Cerveza Heights (Liberty City, GTA IV): the city map with the district shaded, from the district's GTA Fandom page (https://gta.fandom.com/wiki/File:CervezaHeights-GTAIV-Map.jpg). imageSubject «Cerveza Heights locator map GTA IV». No district name may be written on the picture.",
          "subject": [
            "Cerveza Heights"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Cerveza_Heights",
              "quote": "Cerveza Heights is a neighborhood in Grand Theft Auto IV, Grand Theft Auto: Episodes from Liberty City and Grand Theft Auto: Chinatown Wars located in central Dukes, Liberty City."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Cerveza_Heights",
              "quote": "Cerveza Heights is a neighborhood in central Dukes. It is bordered to the northeast by Charleston Avenue (Meadows Park); Livingston Street and Hoober Street to the northwest (East Island City); Stone Street and Valley Forge Avenue to the west (BOABO); Brunner Street to the southwest (Downtown); Thornton Street to the south (Schottler); and Carson Street and Stillwater Avenue to"
            }
          ],
          "prompt": "في GTA IV، وش اسم هذا الحي؟",
          "accepted": [
            "Cerveza Heights",
            "سيرفيزا هايتس",
            "سيرفيزا"
          ]
        },
        {
          "key": "schottler",
          "difficulty": "hard",
          "brief": "The locator map of Schottler (Liberty City, GTA IV): the city map with the district shaded, from the district's GTA Fandom page (https://gta.fandom.com/wiki/File:Schottler-GTAIV-Map.jpg). imageSubject «Schottler locator map GTA IV». No district name may be written on the picture.",
          "subject": [
            "Schottler"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Schottler",
              "quote": "Schottler is a neighborhood in Grand Theft Auto IV, Episodes from Liberty City and Grand Theft Auto: Chinatown Wars in central Broker, Liberty City."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Schottler",
              "quote": "Schottler is a neighborhood in central Broker, Liberty City in Grand Theft Auto IV. It is bordered to the northeast and to the north by Thornton Street (Cerveza Heights); to the west by Montauk Avenue (Downtown); to the south by Earp Street (South Slopes); and to the east by Wenrohronon Avenue (Beechwood City)."
            }
          ],
          "prompt": "في GTA IV، وش اسم هذا الحي؟",
          "accepted": [
            "Schottler",
            "شوتلر",
            "سكوتلر"
          ]
        },
        {
          "key": "castle-gardens",
          "difficulty": "hard",
          "brief": "The locator map of Castle Gardens (Liberty City, GTA IV): the city map with the district shaded, from the district's GTA Fandom page (https://gta.fandom.com/wiki/File:CastleGardens-GTAIV-Map.jpg). imageSubject «Castle Gardens locator map GTA IV». No district name may be written on the picture.",
          "subject": [
            "Castle Gardens"
          ],
          "readings": [
            {
              "source": "GTA Wiki (Fandom)",
              "url": "https://gta.fandom.com/wiki/Castle_Gardens",
              "quote": "Castle Gardens is a neighborhood in Grand Theft Auto IV, Episodes from Liberty City and Grand Theft Auto: Chinatown Wars located in the southern region of Algonquin, Liberty City."
            },
            {
              "source": "Grand Theft Wiki",
              "url": "https://www.grandtheftwiki.com/Castle_Gardens",
              "quote": "Castle Gardens is the southerly most neighborhood in Algonquin, as well as Liberty City as a whole (excluding Happiness Island)."
            }
          ],
          "prompt": "في GTA IV، وش اسم هذا الحي؟",
          "accepted": [
            "Castle Gardens",
            "كاسل غاردنز",
            "كاستل جاردنز",
            "كاسل قاردنز"
          ]
        }
      ]
    },
    {
      "familyKey": "vg-clue-card-open",
      "name": "عرفه من تلميح",
      "description": "بطاقة تلميح نصية سريعة بدون صورة (D-140) في القنبلة عن شخصية أو مدينة أو عصابة أو مهمة أيقونية في سلسلة GTA. التلميح جملة واحدة واضحة بلهجة سعودية بدون ذكر الاسم أو جزء منه، واللاعب يكتب الاسم الصحيح. مفتوحة بلا سقف ويتحقق المحرك من المعلومة عبر `fact-verify`.",
      "playerSolve": "اقرأ التلميح السريع واربطه بالاسم الصحيح فورًا.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "HIGH",
      "mechanicFit": {
        "marhala": "DO_NOT_FORCE",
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
          "key": "signature-clue",
          "name": "صفة ما تخطئها",
          "brief": "تلميح سريع عن ميزة أو قدرة أو علامة فارقة لـ شخصية أو مدينة أو عصابة أو مهمة أيقونية في سلسلة GTA."
        },
        {
          "key": "iconic-role-or-title",
          "name": "لقبه أو دوره المشهور",
          "brief": "لقب أو دور معروف بين اللاعبين يدل على عنصر واحد فقط في قراند (GTA)."
        }
      ]
    },
    {
      "familyKey": "vg-gameplay-mechanics-open",
      "name": "أسرار وميكانيكيات اللعب",
      "description": "سؤال «اقرأ خصمك» من 4 خيارات عن المدن والمناطق، المهام والسطو (Heists)، كلمات السر الكلاسيكية، المحطات الإذاعية، وقوانين اللعب (مع تحديد الجزء: Vice City، San Andreas، IV، V). يركّز على تفصيل لعب حقيقي يختبر خبرة اللاعب ويفتح نقاشًا على الطاولة (يقين 40–80%)، مع 3 خيارات غلط قريبة ومؤكدة. مفتوحة بلا سقف ويتحقق المحرك عبر `fact-verify`.",
      "playerSolve": "اعتمد على خبرتك داخل اللعب وحدّد الميكانيكية الصحيحة بين 4 خيارات قريبة.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "HIGH",
      "mechanicFit": {
        "marhala": "DO_NOT_FORCE",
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
          "key": "how-it-works",
          "name": "كيف تشتغل؟",
          "brief": "تفصيل لعب حقيقي حول المدن والمناطق، المهام والسطو (Heists)، كلمات السر الكلاسيكية، المحطات الإذاعية، وقوانين اللعب (مع تحديد الجزء: Vice City، San Andreas، IV، V)."
        },
        {
          "key": "in-match-scenario",
          "name": "موقف داخل القيم",
          "brief": "سيناريو لعب محدد في قراند (GTA) والنتيجة المؤكدة التي تحصل فيه."
        }
      ]
    },
    {
      "familyKey": "vg-story-and-lore-open",
      "name": "القصة والشخصيات",
      "description": "سؤال «اقرأ خصمك» من 4 خيارات عن CJ، تومي فيرسيتي، نيكو بيليك، مايكل، فرانكلين، تريفور، العصابات، والخيانة والتحالفات في القصة. أسئلة ممتعة ومفاجئة يعرفها محبّو اللعبة (ممنوع حرق ألعاب حديثة جدًا أو معلومات ويكيبيديا جافة). مفتوحة بلا سقف ويتحقق المحرك عبر `fact-verify`.",
      "playerSolve": "تذكّر القصة والعلاقات بين الشخصيات واختر الجواب الصحيح.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "HIGH",
      "mechanicFit": {
        "marhala": "DO_NOT_FORCE",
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
          "key": "character-origin",
          "name": "قصة وعلاقة شخصية",
          "brief": "حقيقة قصصية أو علاقة معروفة بين شخصيات في قراند (GTA)."
        },
        {
          "key": "iconic-moment",
          "name": "موقف ما يُنسى",
          "brief": "حدث أو تفصيل شهير في قصة أو تاريخ قراند (GTA)."
        }
      ]
    },
    {
      "familyKey": "vg-which-one-open",
      "name": "مين فيهم؟",
      "description": "سؤال «اقرأ خصمك» يعرض 4 شخصيات أو مدن أو عصابات أو أجزاء من سلسلة GTA، وواحد فقط منها تنطبق عليه المعلومة أو السبق أو الاستثناء المذكور في السؤال. الخيارات متقاربة ومقنعة، ويتحقق المحرك عبر `fact-verify`.",
      "playerSolve": "قارن بين الخيارات الأربعة المتقاربة واصطد الوحيد الذي تنطبق عليه المعلومة.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "HIGH",
      "mechanicFit": {
        "marhala": "DO_NOT_FORCE",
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
          "key": "unique-match",
          "name": "الوحيد اللي فيه هالميزة",
          "brief": "4 خيارات من قراند (GTA) وواحد فقط تنطبق عليه الصفة أو السبق المذكور."
        },
        {
          "key": "odd-one-out",
          "name": "المختلف بينهم",
          "brief": "4 عناصر من قراند (GTA) ثلاثة منها تشترك في قاعدة واضحة وواحد فقط يختلف."
        }
      ]
    },
    {
      "familyKey": "vg-myth-or-fact-open",
      "name": "خرافة وإلا حقيقة",
      "description": "سؤال «اقرأ خصمك» من 4 خيارات يصحّح معلومة شائعة أو يكشف حقيقة غير متوقعة بين لاعبي قراند (GTA) (كواليس تطوير، قاعدة لعب، أو تفصيل مخفي)، ويتحقق المحرك عبر `fact-verify`.",
      "playerSolve": "لا تنخدع بالمتداول بين اللاعبين واختر الحقيقة المؤكدة.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "HIGH",
      "mechanicFit": {
        "marhala": "DO_NOT_FORCE",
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
          "key": "surprising-truth",
          "name": "معلومة تصدم اللاعبين",
          "brief": "حقيقة مفاجئة أو تصحيح اعتقاد شائع في قراند (GTA)."
        }
      ]
    },
    {
      "familyKey": "vg-world-numbers-open",
      "name": "أرقام من عالم اللعبة",
      "description": "سؤال «مين أقرب» مفتوح بمؤشّر رقمي عن عدد المهام الرئيسية، عدد الأبطال القابلين للعب، أسعار ممتلكات أو مكافآت سطو ثابتة، أو سنوات إصدار أجزاء GTA. يُثبَّت الجزء أو الإصدار داخل السؤال لتجنّب تغيّر الأرقام مع التحديثات، ويتحقق المحرك عبر `fact-verify`.",
      "playerSolve": "قدّر الرقم الأقرب على المؤشّر من خبرتك باللعبة.",
      "modality": "text",
      "evidenceType": "none",
      "closestSliderMode": "numeric-range",
      "scalability": "HIGH",
      "mechanicFit": {
        "marhala": "DO_NOT_FORCE",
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
          "key": "count-and-scale",
          "name": "كم عددها؟",
          "brief": "عدد ثابت وموثّق في جزء محدد من قراند (GTA) (شخصيات، خرائط، مهام، زعماء، أو عناصر)."
        },
        {
          "key": "release-or-milestone",
          "name": "سنة أو محطة تاريخية",
          "brief": "سنة إصدار أو مدة تاريخية ثابتة في سلسلة قراند (GTA)."
        }
      ]
    },
    {
      "familyKey": "vg-record-stats-open",
      "name": "أرقام ومواصفات اللعب",
      "description": "سؤال «مين أقرب» مفتوح بمؤشّر رقمي عن أرقام لعب ثابتة ومشهورة في قراند (GTA) (مثل نقاط أو تكلفة أو وقت أو مستوى أو سعة في جزء/طور محدد بوضوح). يتحقق المحرك عبر `fact-verify`.",
      "playerSolve": "احسبها من تجربتك داخل القيم وحط المؤشّر على أقرب رقم.",
      "modality": "text",
      "evidenceType": "none",
      "closestSliderMode": "numeric-range",
      "scalability": "HIGH",
      "mechanicFit": {
        "marhala": "DO_NOT_FORCE",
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
          "key": "in-game-value",
          "name": "رقم داخل القيم",
          "brief": "قيمة لعب ثابتة ومعلومة في جزء وإصدار محددين من قراند (GTA)."
        }
      ]
    }
  ]
}
```
