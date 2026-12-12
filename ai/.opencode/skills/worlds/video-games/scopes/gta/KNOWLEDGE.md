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

هذه العوائل والزوايا من تصميم عوائل فيديو قيمز المعتمد بتاريخ 2026-12-02. كل عائلة هنا ملك لهذا السكوب؛ المشتركة مكررة في سكوباتها المقصودة. `status: paused` يعني أن زاوية الوسائط معتمدة تصميميًا وتنتظر أصلًا مرخّصًا ومسار عرض صالحًا، ولا تُعرض للمولد حاليًا. عوائل الأرقام غير المعلّقة مؤهلة لمين أقرب بعد تثبيت الجزء/الإصدار والتوثيق. اقرأ خصمك: `mission-memory` بقالب نصّي ثانٍ `mission-giver` «مين يعطيك المهمة؟» بلا صورة، من `bank` موثّق (قرار المالك 2026-12-12، D-114)؛ قالب اللقطة باقٍ للمرحلة كما هو.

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
      "status": "active",
      "pausedFor": [
        "read-your-opponent"
      ],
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
        "bomb"
      ],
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
      "status": "active",
      "evidenceType": "image",
      "imageAcquisition": "retrieve",
      "pausedFor": [
        "read-your-opponent",
        "bomb"
      ]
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
      "status": "active",
      "evidenceType": "image",
      "imageAcquisition": "retrieve",
      "pausedFor": [
        "read-your-opponent",
        "bomb"
      ]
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
      "status": "active",
      "evidenceType": "image",
      "imageAcquisition": "retrieve",
      "pausedFor": [
        "read-your-opponent",
        "bomb"
      ]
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
    }
  ]
}
```
