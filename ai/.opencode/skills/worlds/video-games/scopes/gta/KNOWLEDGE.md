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

هذه العوائل والزوايا من تصميم عوائل فيديو قيمز المعتمد بتاريخ 2026-12-02. كل عائلة هنا ملك لهذا السكوب؛ المشتركة مكررة في سكوباتها المقصودة. `status: paused` يعني أن زاوية الوسائط معتمدة تصميميًا وتنتظر أصلًا مرخّصًا ومسار عرض صالحًا، ولا تُعرض للمولد حاليًا. عوائل الأرقام غير المعلّقة مؤهلة لمين أقرب بعد تثبيت الجزء/الإصدار والتوثيق. اقرأ خصمك: `mission-memory` بقالب نصّي ثانٍ `mission-giver` «مين يعطيك المهمة؟» بلا صورة، من `bank` موثّق (قرار المالك 2026-12-12، D-114)؛ قالب اللقطة باقٍ للمرحلة كما هو. المرحلة (قرار المالك 2026-12-12 بعد رفض دفعة من 10): `mission-memory` موقوفة فيها (`pausedFor`)، و`heists` و`niko-phone` و`gangs-and-neighborhoods` و`recognize-sound` كان بيتها الوحيد المفتوح، فصارت `status: paused`؛ لأن أسئلتها تحتاج لقطة أو جملة صوتية ما تنجاب آليًا؛ `cheat-codes` باقية، وانضافت عائلتين بنك صورهما تنجاب آليًا: `character-face` «وجه الشخصية» (content-sources/video-games/gta/characters.json) و`entry-from-cover-or-map` «الجزء من غلافه أو خريطته» (content-sources/video-games/gta/entries.json).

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
      "status": "active",
      "evidenceType": "image",
      "imageAcquisition": "retrieve",
      "pausedFor": [
        "marhala",
        "read-your-opponent"
      ]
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
      "status": "active",
      "evidenceType": "image",
      "imageAcquisition": "retrieve",
      "pausedFor": [
        "marhala",
        "read-your-opponent"
      ]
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
      "status": "active",
      "evidenceType": "image",
      "imageAcquisition": "retrieve",
      "pausedFor": [
        "marhala",
        "read-your-opponent"
      ]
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
      "status": "active",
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
      "description": "الصورة الرسمية لشخصية من GTA (صورة صندوق الشخصية في GTA Fandom أو رسمة Rockstar الرسمية)؛ «مين هذي الشخصية؟» والجواب اسمها كما تكتبه اللعبة، والخيارات الثلاث الباقية شخصيات من نفس الجزء. السؤال والخيارات من bank بالحرف (content-sources/video-games/gta/characters.json).",
      "playerSolve": "تشوف وجه الشخصية وتختار اسمها من أربع شخصيات من نفس الجزء",
      "modality": "image",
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
      "evidenceType": "image",
      "imageAcquisition": "retrieve",
      "capacity": 59,
      "bank": [
        {
          "key": "gta-iii-claude",
          "difficulty": "medium",
          "brief": "The official picture of Claude («Claude» in the game), a character in Grand Theft Auto III: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it.",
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
          "prompt": "مين هذي الشخصية؟",
          "options": [
            "Claude",
            "Salvatore Leone",
            "8-Ball",
            "Catalina"
          ]
        },
        {
          "key": "gta-iii-salvatore-leone",
          "difficulty": "medium",
          "brief": "The official picture of Salvatore Leone («Salvatore Leone» in the game), a character in Grand Theft Auto III: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it.",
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
          "prompt": "مين هذي الشخصية؟",
          "options": [
            "Salvatore Leone",
            "8-Ball",
            "Catalina",
            "Joey Leone"
          ]
        },
        {
          "key": "gta-iii-8-ball",
          "difficulty": "medium",
          "brief": "The official picture of 8-Ball («8-Ball» in the game), a character in Grand Theft Auto III: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it.",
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
          "prompt": "مين هذي الشخصية؟",
          "options": [
            "8-Ball",
            "Catalina",
            "Joey Leone",
            "Luigi Goterelli"
          ]
        },
        {
          "key": "gta-iii-catalina",
          "difficulty": "medium",
          "brief": "The official picture of Catalina («Catalina» in the game), a character in Grand Theft Auto III: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it.",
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
          "prompt": "مين هذي الشخصية؟",
          "options": [
            "Catalina",
            "Joey Leone",
            "Luigi Goterelli",
            "Asuka Kasen"
          ]
        },
        {
          "key": "gta-iii-joey-leone",
          "difficulty": "hard",
          "brief": "The official picture of Joey Leone («Joey Leone» in the game), a character in Grand Theft Auto III: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it.",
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
          "prompt": "مين هذي الشخصية؟",
          "options": [
            "Joey Leone",
            "Luigi Goterelli",
            "Asuka Kasen",
            "Maria Latore"
          ]
        },
        {
          "key": "gta-iii-luigi-goterelli",
          "difficulty": "hard",
          "brief": "The official picture of Luigi Goterelli («Luigi Goterelli» in the game), a character in Grand Theft Auto III: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it.",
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
          "prompt": "مين هذي الشخصية؟",
          "options": [
            "Luigi Goterelli",
            "Asuka Kasen",
            "Maria Latore",
            "Claude"
          ]
        },
        {
          "key": "gta-iii-asuka-kasen",
          "difficulty": "hard",
          "brief": "The official picture of Asuka Kasen («Asuka Kasen» in the game), a character in Grand Theft Auto III: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it.",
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
          "prompt": "مين هذي الشخصية؟",
          "options": [
            "Asuka Kasen",
            "Maria Latore",
            "Claude",
            "Salvatore Leone"
          ]
        },
        {
          "key": "gta-iii-maria-latore",
          "difficulty": "hard",
          "brief": "The official picture of Maria Latore («Maria Latore» in the game), a character in Grand Theft Auto III: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it.",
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
          "prompt": "مين هذي الشخصية؟",
          "options": [
            "Maria Latore",
            "Claude",
            "Salvatore Leone",
            "8-Ball"
          ]
        },
        {
          "key": "gta-vice-city-tommy-vercetti",
          "difficulty": "easy",
          "brief": "The official picture of Tommy Vercetti («Tommy Vercetti» in the game), a character in Grand Theft Auto: Vice City: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it.",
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
          "prompt": "مين هذي الشخصية؟",
          "options": [
            "Tommy Vercetti",
            "Lance Vance",
            "Ken Rosenberg",
            "Ricardo Diaz"
          ]
        },
        {
          "key": "gta-vice-city-lance-vance",
          "difficulty": "medium",
          "brief": "The official picture of Lance Vance («Lance Vance» in the game), a character in Grand Theft Auto: Vice City: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it.",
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
          "prompt": "مين هذي الشخصية؟",
          "options": [
            "Lance Vance",
            "Ken Rosenberg",
            "Ricardo Diaz",
            "Sonny Forelli"
          ]
        },
        {
          "key": "gta-vice-city-ken-rosenberg",
          "difficulty": "medium",
          "brief": "The official picture of Ken Rosenberg («Ken Rosenberg» in the game), a character in Grand Theft Auto: Vice City: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it.",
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
          "prompt": "مين هذي الشخصية؟",
          "options": [
            "Ken Rosenberg",
            "Ricardo Diaz",
            "Sonny Forelli",
            "Avery Carrington"
          ]
        },
        {
          "key": "gta-vice-city-ricardo-diaz",
          "difficulty": "medium",
          "brief": "The official picture of Ricardo Diaz («Ricardo Diaz» in the game), a character in Grand Theft Auto: Vice City: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it.",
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
          "prompt": "مين هذي الشخصية؟",
          "options": [
            "Ricardo Diaz",
            "Sonny Forelli",
            "Avery Carrington",
            "Kent Paul"
          ]
        },
        {
          "key": "gta-vice-city-sonny-forelli",
          "difficulty": "hard",
          "brief": "The official picture of Sonny Forelli («Sonny Forelli» in the game), a character in Grand Theft Auto: Vice City: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it.",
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
          "prompt": "مين هذي الشخصية؟",
          "options": [
            "Sonny Forelli",
            "Avery Carrington",
            "Kent Paul",
            "Umberto Robina"
          ]
        },
        {
          "key": "gta-vice-city-avery-carrington",
          "difficulty": "hard",
          "brief": "The official picture of Avery Carrington («Avery Carrington» in the game), a character in Grand Theft Auto: Vice City: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it.",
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
          "prompt": "مين هذي الشخصية؟",
          "options": [
            "Avery Carrington",
            "Kent Paul",
            "Umberto Robina",
            "Tommy Vercetti"
          ]
        },
        {
          "key": "gta-vice-city-kent-paul",
          "difficulty": "hard",
          "brief": "The official picture of Kent Paul («Kent Paul» in the game), a character in Grand Theft Auto: Vice City: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it.",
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
          "prompt": "مين هذي الشخصية؟",
          "options": [
            "Kent Paul",
            "Umberto Robina",
            "Tommy Vercetti",
            "Lance Vance"
          ]
        },
        {
          "key": "gta-vice-city-umberto-robina",
          "difficulty": "hard",
          "brief": "The official picture of Umberto Robina («Umberto Robina» in the game), a character in Grand Theft Auto: Vice City: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it.",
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
          "prompt": "مين هذي الشخصية؟",
          "options": [
            "Umberto Robina",
            "Tommy Vercetti",
            "Lance Vance",
            "Ken Rosenberg"
          ]
        },
        {
          "key": "gta-san-andreas-cj",
          "difficulty": "easy",
          "brief": "The official picture of Carl Johnson («CJ» in the game), a character in Grand Theft Auto: San Andreas: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it.",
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
          "prompt": "مين هذي الشخصية؟",
          "options": [
            "CJ",
            "Big Smoke",
            "Ryder",
            "Sweet"
          ]
        },
        {
          "key": "gta-san-andreas-big-smoke",
          "difficulty": "easy",
          "brief": "The official picture of Big Smoke («Big Smoke» in the game), a character in Grand Theft Auto: San Andreas: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it.",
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
          "prompt": "مين هذي الشخصية؟",
          "options": [
            "Big Smoke",
            "Ryder",
            "Sweet",
            "Officer Tenpenny"
          ]
        },
        {
          "key": "gta-san-andreas-ryder",
          "difficulty": "easy",
          "brief": "The official picture of Ryder («Ryder» in the game), a character in Grand Theft Auto: San Andreas: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it.",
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
          "prompt": "مين هذي الشخصية؟",
          "options": [
            "Ryder",
            "Sweet",
            "Officer Tenpenny",
            "Cesar Vialpando"
          ]
        },
        {
          "key": "gta-san-andreas-sweet",
          "difficulty": "easy",
          "brief": "The official picture of Sweet Johnson («Sweet» in the game), a character in Grand Theft Auto: San Andreas: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it.",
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
          "prompt": "مين هذي الشخصية؟",
          "options": [
            "Sweet",
            "Officer Tenpenny",
            "Cesar Vialpando",
            "Woozie"
          ]
        },
        {
          "key": "gta-san-andreas-officer-tenpenny",
          "difficulty": "medium",
          "brief": "The official picture of Frank Tenpenny («Officer Tenpenny» in the game), a character in Grand Theft Auto: San Andreas: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it.",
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
          "prompt": "مين هذي الشخصية؟",
          "options": [
            "Officer Tenpenny",
            "Cesar Vialpando",
            "Woozie",
            "Mike Toreno"
          ]
        },
        {
          "key": "gta-san-andreas-cesar-vialpando",
          "difficulty": "medium",
          "brief": "The official picture of Cesar Vialpando («Cesar Vialpando» in the game), a character in Grand Theft Auto: San Andreas: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it.",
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
          "prompt": "مين هذي الشخصية؟",
          "options": [
            "Cesar Vialpando",
            "Woozie",
            "Mike Toreno",
            "The Truth"
          ]
        },
        {
          "key": "gta-san-andreas-woozie",
          "difficulty": "medium",
          "brief": "The official picture of Wu Zi Mu («Woozie» in the game), a character in Grand Theft Auto: San Andreas: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it.",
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
          "prompt": "مين هذي الشخصية؟",
          "options": [
            "Woozie",
            "Mike Toreno",
            "The Truth",
            "OG Loc"
          ]
        },
        {
          "key": "gta-san-andreas-mike-toreno",
          "difficulty": "medium",
          "brief": "The official picture of Mike Toreno («Mike Toreno» in the game), a character in Grand Theft Auto: San Andreas: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it.",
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
          "prompt": "مين هذي الشخصية؟",
          "options": [
            "Mike Toreno",
            "The Truth",
            "OG Loc",
            "CJ"
          ]
        },
        {
          "key": "gta-san-andreas-the-truth",
          "difficulty": "medium",
          "brief": "The official picture of The Truth («The Truth» in the game), a character in Grand Theft Auto: San Andreas: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it.",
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
          "prompt": "مين هذي الشخصية؟",
          "options": [
            "The Truth",
            "OG Loc",
            "CJ",
            "Big Smoke"
          ]
        },
        {
          "key": "gta-san-andreas-og-loc",
          "difficulty": "medium",
          "brief": "The official picture of OG Loc (3D Universe) («OG Loc» in the game), a character in Grand Theft Auto: San Andreas: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it.",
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
          "prompt": "مين هذي الشخصية؟",
          "options": [
            "OG Loc",
            "CJ",
            "Big Smoke",
            "Ryder"
          ]
        },
        {
          "key": "gta-liberty-city-stories-toni-cipriani",
          "difficulty": "medium",
          "brief": "The official picture of Toni Cipriani («Toni Cipriani» in the game), a character in Grand Theft Auto: Liberty City Stories: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it.",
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
          "prompt": "مين هذي الشخصية؟",
          "options": [
            "Toni Cipriani",
            "Vincenzo Cilli",
            "Ma Cipriani",
            "Massimo Torini"
          ]
        },
        {
          "key": "gta-liberty-city-stories-vincenzo-cilli",
          "difficulty": "hard",
          "brief": "The official picture of Vincenzo Cilli («Vincenzo Cilli» in the game), a character in Grand Theft Auto: Liberty City Stories: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it.",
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
          "prompt": "مين هذي الشخصية؟",
          "options": [
            "Vincenzo Cilli",
            "Ma Cipriani",
            "Massimo Torini",
            "Donald Love"
          ]
        },
        {
          "key": "gta-liberty-city-stories-ma-cipriani",
          "difficulty": "hard",
          "brief": "The official picture of Mrs. Cipriani («Ma Cipriani» in the game), a character in Grand Theft Auto: Liberty City Stories: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it.",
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
          "prompt": "مين هذي الشخصية؟",
          "options": [
            "Ma Cipriani",
            "Massimo Torini",
            "Donald Love",
            "Toni Cipriani"
          ]
        },
        {
          "key": "gta-liberty-city-stories-massimo-torini",
          "difficulty": "hard",
          "brief": "The official picture of Massimo Torini («Massimo Torini» in the game), a character in Grand Theft Auto: Liberty City Stories: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it.",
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
          "prompt": "مين هذي الشخصية؟",
          "options": [
            "Massimo Torini",
            "Donald Love",
            "Toni Cipriani",
            "Vincenzo Cilli"
          ]
        },
        {
          "key": "gta-liberty-city-stories-donald-love",
          "difficulty": "hard",
          "brief": "The official picture of Donald Love («Donald Love» in the game), a character in Grand Theft Auto: Liberty City Stories: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it.",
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
          "prompt": "مين هذي الشخصية؟",
          "options": [
            "Donald Love",
            "Toni Cipriani",
            "Vincenzo Cilli",
            "Ma Cipriani"
          ]
        },
        {
          "key": "gta-vice-city-stories-victor-vance",
          "difficulty": "medium",
          "brief": "The official picture of Victor Vance («Victor Vance» in the game), a character in Grand Theft Auto: Vice City Stories: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it.",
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
          "prompt": "مين هذي الشخصية؟",
          "options": [
            "Victor Vance",
            "Jerry Martinez",
            "Phil Cassidy",
            "Louise Cassidy-Williams"
          ]
        },
        {
          "key": "gta-vice-city-stories-jerry-martinez",
          "difficulty": "hard",
          "brief": "The official picture of Jerry Martinez («Jerry Martinez» in the game), a character in Grand Theft Auto: Vice City Stories: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it.",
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
          "prompt": "مين هذي الشخصية؟",
          "options": [
            "Jerry Martinez",
            "Phil Cassidy",
            "Louise Cassidy-Williams",
            "Marty Jay Williams"
          ]
        },
        {
          "key": "gta-vice-city-stories-phil-cassidy",
          "difficulty": "hard",
          "brief": "The official picture of Phil Cassidy («Phil Cassidy» in the game), a character in Grand Theft Auto: Vice City Stories: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it.",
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
          "prompt": "مين هذي الشخصية؟",
          "options": [
            "Phil Cassidy",
            "Louise Cassidy-Williams",
            "Marty Jay Williams",
            "Victor Vance"
          ]
        },
        {
          "key": "gta-vice-city-stories-louise-cassidy-williams",
          "difficulty": "hard",
          "brief": "The official picture of Louise Cassidy-Williams («Louise Cassidy-Williams» in the game), a character in Grand Theft Auto: Vice City Stories: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it.",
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
          "prompt": "مين هذي الشخصية؟",
          "options": [
            "Louise Cassidy-Williams",
            "Marty Jay Williams",
            "Victor Vance",
            "Jerry Martinez"
          ]
        },
        {
          "key": "gta-vice-city-stories-marty-jay-williams",
          "difficulty": "hard",
          "brief": "The official picture of Marty Jay Williams («Marty Jay Williams» in the game), a character in Grand Theft Auto: Vice City Stories: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it.",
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
          "prompt": "مين هذي الشخصية؟",
          "options": [
            "Marty Jay Williams",
            "Victor Vance",
            "Jerry Martinez",
            "Phil Cassidy"
          ]
        },
        {
          "key": "gta-iv-niko-bellic",
          "difficulty": "easy",
          "brief": "The official picture of Niko Bellic («Niko Bellic» in the game), a character in Grand Theft Auto IV: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it.",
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
          "prompt": "مين هذي الشخصية؟",
          "options": [
            "Niko Bellic",
            "Roman Bellic",
            "Little Jacob",
            "Brucie Kibbutz"
          ]
        },
        {
          "key": "gta-iv-roman-bellic",
          "difficulty": "easy",
          "brief": "The official picture of Roman Bellic («Roman Bellic» in the game), a character in Grand Theft Auto IV: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it.",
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
          "prompt": "مين هذي الشخصية؟",
          "options": [
            "Roman Bellic",
            "Little Jacob",
            "Brucie Kibbutz",
            "Packie McReary"
          ]
        },
        {
          "key": "gta-iv-little-jacob",
          "difficulty": "medium",
          "brief": "The official picture of Little Jacob («Little Jacob» in the game), a character in Grand Theft Auto IV: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it.",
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
          "prompt": "مين هذي الشخصية؟",
          "options": [
            "Little Jacob",
            "Brucie Kibbutz",
            "Packie McReary",
            "Dimitri Rascalov"
          ]
        },
        {
          "key": "gta-iv-brucie-kibbutz",
          "difficulty": "medium",
          "brief": "The official picture of Brucie Kibbutz («Brucie Kibbutz» in the game), a character in Grand Theft Auto IV: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it.",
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
          "prompt": "مين هذي الشخصية؟",
          "options": [
            "Brucie Kibbutz",
            "Packie McReary",
            "Dimitri Rascalov",
            "Vlad Glebov"
          ]
        },
        {
          "key": "gta-iv-packie-mcreary",
          "difficulty": "medium",
          "brief": "The official picture of Patrick McReary («Packie McReary» in the game), a character in Grand Theft Auto IV: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it.",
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
          "prompt": "مين هذي الشخصية؟",
          "options": [
            "Packie McReary",
            "Dimitri Rascalov",
            "Vlad Glebov",
            "Niko Bellic"
          ]
        },
        {
          "key": "gta-iv-dimitri-rascalov",
          "difficulty": "medium",
          "brief": "The official picture of Dimitri Rascalov («Dimitri Rascalov» in the game), a character in Grand Theft Auto IV: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it.",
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
          "prompt": "مين هذي الشخصية؟",
          "options": [
            "Dimitri Rascalov",
            "Vlad Glebov",
            "Niko Bellic",
            "Roman Bellic"
          ]
        },
        {
          "key": "gta-iv-vlad-glebov",
          "difficulty": "hard",
          "brief": "The official picture of Vladimir Glebov («Vlad Glebov» in the game), a character in Grand Theft Auto IV: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it.",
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
          "prompt": "مين هذي الشخصية؟",
          "options": [
            "Vlad Glebov",
            "Niko Bellic",
            "Roman Bellic",
            "Little Jacob"
          ]
        },
        {
          "key": "the-lost-and-damned-johnny-klebitz",
          "difficulty": "medium",
          "brief": "The official picture of Johnny Klebitz («Johnny Klebitz» in the game), a character in Grand Theft Auto IV: The Lost and Damned: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it.",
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
          "prompt": "مين هذي الشخصية؟",
          "options": [
            "Johnny Klebitz",
            "Billy Grey",
            "Jim Fitzgerald",
            "Ashley Butler"
          ]
        },
        {
          "key": "the-lost-and-damned-billy-grey",
          "difficulty": "hard",
          "brief": "The official picture of Billy Grey («Billy Grey» in the game), a character in Grand Theft Auto IV: The Lost and Damned: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it.",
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
          "prompt": "مين هذي الشخصية؟",
          "options": [
            "Billy Grey",
            "Jim Fitzgerald",
            "Ashley Butler",
            "Johnny Klebitz"
          ]
        },
        {
          "key": "the-lost-and-damned-jim-fitzgerald",
          "difficulty": "hard",
          "brief": "The official picture of Jim Fitzgerald («Jim Fitzgerald» in the game), a character in Grand Theft Auto IV: The Lost and Damned: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it.",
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
          "prompt": "مين هذي الشخصية؟",
          "options": [
            "Jim Fitzgerald",
            "Ashley Butler",
            "Johnny Klebitz",
            "Billy Grey"
          ]
        },
        {
          "key": "the-lost-and-damned-ashley-butler",
          "difficulty": "hard",
          "brief": "The official picture of Ashley Butler («Ashley Butler» in the game), a character in Grand Theft Auto IV: The Lost and Damned: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it.",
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
          "prompt": "مين هذي الشخصية؟",
          "options": [
            "Ashley Butler",
            "Johnny Klebitz",
            "Billy Grey",
            "Jim Fitzgerald"
          ]
        },
        {
          "key": "the-ballad-of-gay-tony-luis-lopez",
          "difficulty": "medium",
          "brief": "The official picture of Luis Fernando Lopez («Luis Lopez» in the game), a character in Grand Theft Auto: The Ballad of Gay Tony: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it.",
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
          "prompt": "مين هذي الشخصية؟",
          "options": [
            "Luis Lopez",
            "Gay Tony",
            "Yusuf Amir",
            "Ray Bulgarin"
          ]
        },
        {
          "key": "the-ballad-of-gay-tony-gay-tony",
          "difficulty": "medium",
          "brief": "The official picture of Tony Prince («Gay Tony» in the game), a character in Grand Theft Auto: The Ballad of Gay Tony: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it.",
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
          "prompt": "مين هذي الشخصية؟",
          "options": [
            "Gay Tony",
            "Yusuf Amir",
            "Ray Bulgarin",
            "Luis Lopez"
          ]
        },
        {
          "key": "the-ballad-of-gay-tony-yusuf-amir",
          "difficulty": "hard",
          "brief": "The official picture of Yusuf Amir («Yusuf Amir» in the game), a character in Grand Theft Auto: The Ballad of Gay Tony: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it.",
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
          "prompt": "مين هذي الشخصية؟",
          "options": [
            "Yusuf Amir",
            "Ray Bulgarin",
            "Luis Lopez",
            "Gay Tony"
          ]
        },
        {
          "key": "the-ballad-of-gay-tony-ray-bulgarin",
          "difficulty": "hard",
          "brief": "The official picture of Ray Bulgarin («Ray Bulgarin» in the game), a character in Grand Theft Auto: The Ballad of Gay Tony: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it.",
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
          "prompt": "مين هذي الشخصية؟",
          "options": [
            "Ray Bulgarin",
            "Luis Lopez",
            "Gay Tony",
            "Yusuf Amir"
          ]
        },
        {
          "key": "gta-v-michael",
          "difficulty": "easy",
          "brief": "The official picture of Michael De Santa («Michael» in the game), a character in Grand Theft Auto V: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it.",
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
          "prompt": "مين هذي الشخصية؟",
          "options": [
            "Michael",
            "Franklin",
            "Trevor",
            "Lamar"
          ]
        },
        {
          "key": "gta-v-franklin",
          "difficulty": "easy",
          "brief": "The official picture of Franklin Clinton («Franklin» in the game), a character in Grand Theft Auto V: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it.",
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
          "prompt": "مين هذي الشخصية؟",
          "options": [
            "Franklin",
            "Trevor",
            "Lamar",
            "Lester"
          ]
        },
        {
          "key": "gta-v-trevor",
          "difficulty": "easy",
          "brief": "The official picture of Trevor Philips («Trevor» in the game), a character in Grand Theft Auto V: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it.",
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
          "prompt": "مين هذي الشخصية؟",
          "options": [
            "Trevor",
            "Lamar",
            "Lester",
            "Jimmy"
          ]
        },
        {
          "key": "gta-v-lamar",
          "difficulty": "easy",
          "brief": "The official picture of Lamar Davis («Lamar» in the game), a character in Grand Theft Auto V: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it.",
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
          "prompt": "مين هذي الشخصية؟",
          "options": [
            "Lamar",
            "Lester",
            "Jimmy",
            "Dave Norton"
          ]
        },
        {
          "key": "gta-v-lester",
          "difficulty": "medium",
          "brief": "The official picture of Lester Crest («Lester» in the game), a character in Grand Theft Auto V: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it.",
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
          "prompt": "مين هذي الشخصية؟",
          "options": [
            "Lester",
            "Jimmy",
            "Dave Norton",
            "Devin Weston"
          ]
        },
        {
          "key": "gta-v-jimmy",
          "difficulty": "medium",
          "brief": "The official picture of Jimmy De Santa («Jimmy» in the game), a character in Grand Theft Auto V: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it.",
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
          "prompt": "مين هذي الشخصية؟",
          "options": [
            "Jimmy",
            "Dave Norton",
            "Devin Weston",
            "Michael"
          ]
        },
        {
          "key": "gta-v-dave-norton",
          "difficulty": "hard",
          "brief": "The official picture of Dave Norton («Dave Norton» in the game), a character in Grand Theft Auto V: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it.",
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
          "prompt": "مين هذي الشخصية؟",
          "options": [
            "Dave Norton",
            "Devin Weston",
            "Michael",
            "Franklin"
          ]
        },
        {
          "key": "gta-v-devin-weston",
          "difficulty": "hard",
          "brief": "The official picture of Devin Weston («Devin Weston» in the game), a character in Grand Theft Auto V: the GTA Fandom infobox portrait or Rockstar's official artwork, the face clearly shown and no name written on it.",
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
          "prompt": "مين هذي الشخصية؟",
          "options": [
            "Devin Weston",
            "Michael",
            "Franklin",
            "Trevor"
          ]
        }
      ]
    },
    {
      "familyKey": "entry-from-cover-or-map",
      "name": "الجزء من غلافه أو خريطته",
      "description": "قصّة من غلاف جزء من GTA، أو خريطة مدينته؛ «أي جزء من GTA؟» والخيارات أجزاء قريبة منه. السؤال والخيارات من bank بالحرف (content-sources/video-games/gta/entries.json): سؤال واحد لكل غلاف وواحد لكل خريطة.",
      "playerSolve": "تشوف قطعة من الغلاف أو خريطة المدينة وتعرف أي جزء",
      "modality": "image",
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
      "evidenceType": "image",
      "imageAcquisition": "retrieve",
      "variants": [
        {
          "key": "cover",
          "name": "قطعة من الغلاف",
          "brief": "قصّة من غلاف الجزء (box art) بدون اسم اللعبة أو شعارها. الغلاف من صفحة الجزء في GTA Fandom أو Wikipedia؛ الشعار مكتوب فيه اسم الجزء، فإذا ما لقى المحرك صورة بدون الشعار يقصّها المراجع من شاشة الوسائط (قصّ موجود، derivedFromUrl).",
          "capacity": 11
        },
        {
          "key": "map",
          "name": "خريطة المدينة",
          "brief": "خريطة المدينة كما في اللعبة (ملف الخريطة في GTA Fandom). الخيارات ما فيها جزء بنفس الخريطة (LCS مع III، VCS مع VC، حلقات IV مع IV) لأن الخريطة ما تفرّق بينها.",
          "capacity": 6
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
          "prompt": "أي جزء من GTA؟",
          "options": [
            "GTA III",
            "GTA Vice City",
            "GTA Liberty City Stories",
            "GTA San Andreas"
          ],
          "reasons": [
            "نفس غلاف الشبكة اللي صار علامة الأجزاء الثلاثية الأبعاد",
            "نفس المدينة (Liberty City) ونفس رسم الغلاف",
            "الجزء اللي بعده بسنتين وغلافه بنفس التقسيم"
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
          "prompt": "أي جزء من GTA؟",
          "options": [
            "GTA Vice City",
            "GTA III",
            "GTA San Andreas",
            "GTA Liberty City Stories"
          ],
          "reasons": [
            "الجزء اللي قبله بنفس شبكة الغلاف",
            "غلافه بنفس التقسيم وألوانه دافية",
            "نفس عائلة الأغلفة على PSP"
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
          "prompt": "أي جزء من GTA؟",
          "options": [
            "GTA San Andreas",
            "GTA Vice City",
            "GTA III",
            "GTA IV"
          ],
          "reasons": [
            "غلاف شبكة بألوان صيفية مثله",
            "أول غلاف بهالأسلوب",
            "غلاف أبطال وعصابات بمدينة كبيرة"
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
          "prompt": "أي جزء من GTA؟",
          "options": [
            "GTA Liberty City Stories",
            "GTA Vice City Stories",
            "GTA III",
            "GTA Advance"
          ],
          "reasons": [
            "توأمه على PSP بنفس شكل الغلاف",
            "نفس المدينة ونفس عصابة Leone",
            "جزء محمول آخر في Liberty City"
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
          "prompt": "أي جزء من GTA؟",
          "options": [
            "GTA Vice City Stories",
            "GTA Liberty City Stories",
            "GTA San Andreas",
            "GTA Chinatown Wars"
          ],
          "reasons": [
            "توأمه على PSP بنفس شكل الغلاف",
            "غلاف شبكة بألوان دافية مثله",
            "جزء محمول آخر"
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
          "prompt": "أي جزء من GTA؟",
          "options": [
            "GTA Advance",
            "GTA Chinatown Wars",
            "GTA III",
            "GTA Liberty City Stories"
          ],
          "reasons": [
            "جزء محمول برسم من فوق مثله",
            "نفس المدينة وزمن قريب",
            "جزء محمول في Liberty City"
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
          "prompt": "أي جزء من GTA؟",
          "options": [
            "GTA Chinatown Wars",
            "GTA Advance",
            "GTA IV",
            "GTA Liberty City Stories"
          ],
          "reasons": [
            "جزء محمول برسم من فوق مثله",
            "نفس Liberty City الجديدة",
            "جزء محمول في Liberty City"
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
          "prompt": "أي جزء من GTA؟",
          "options": [
            "GTA IV",
            "The Lost and Damned",
            "The Ballad of Gay Tony",
            "GTA V"
          ],
          "reasons": [
            "حلقة من نفس اللعبة ونفس المدينة",
            "حلقة من نفس اللعبة ونفس المدينة",
            "الجزء اللي بعده بنفس أسلوب الرسم"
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
          "prompt": "أي جزء من GTA؟",
          "options": [
            "The Lost and Damned",
            "GTA IV",
            "The Ballad of Gay Tony",
            "GTA San Andreas"
          ],
          "reasons": [
            "اللعبة الأم بنفس المدينة",
            "الحلقة الثانية من نفس اللعبة",
            "جزء فيه عصابات ودراجات"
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
          "prompt": "أي جزء من GTA؟",
          "options": [
            "The Ballad of Gay Tony",
            "GTA IV",
            "The Lost and Damned",
            "GTA V"
          ],
          "reasons": [
            "اللعبة الأم بنفس المدينة",
            "الحلقة الثانية من نفس اللعبة",
            "غلاف بنفس أسلوب الرسم"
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
          "prompt": "أي جزء من GTA؟",
          "options": [
            "GTA V",
            "GTA IV",
            "The Ballad of Gay Tony",
            "GTA San Andreas"
          ],
          "reasons": [
            "الجزء اللي قبله بنفس أسلوب الرسم",
            "غلاف بنفس الألوان والأسلوب",
            "نفس الولاية (San Andreas) قبل الريميك"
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
      ]
    }
  ]
}
```
