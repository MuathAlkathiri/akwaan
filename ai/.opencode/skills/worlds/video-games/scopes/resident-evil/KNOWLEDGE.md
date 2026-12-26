# Scope Knowledge Profile: resident-evil

## Identity / Boundaries
Defines exactly what belongs in resident-evil and what crosses into other scopes.

## Experience-Native Knowledge
What fans of resident-evil know from playing/watching, not from reading wikis.

## Strong Content Territories
Strong: Safe room themes, signature bio-weapons, iconic puzzle items.

## Weak / Boring Territories
Weak: Speedrun strats, exact ammo counts.

## Evidence Opportunities
Where to find the best IMAGE / AUDIO / TEXT for resident-evil.

## Terminology / Aliases
Canonical names and acceptable variants for resident-evil.

## Ambiguity Traps
Common pitfalls (e.g., remakes, reboots, localized names) specific to resident-evil.

## Scope-Specific Taste
Questions must feel like a satisfying resident-evil moment.

### Legacy Taxonomy Data:
# Resident Evil Knowledge Base (قاعدة معرفة Resident Evil)

## Scope Summary
Capcom's pioneering survival horror franchise. Focuses on iconic bio-weapons, memorable protagonists, terrifying stalker villains, pharmaceutical conspiracies (Umbrella), inventory management, and key outbreak incidents.

## Key Territories & Recognizable Entities
- **Iconic Protagonists:**
  - Leon S. Kennedy (Rookie RPD cop in RE2, secret agent in Spain saving President's daughter Ashley Graham in RE4).
  - Chris Redfield (S.T.A.R.S. Alpha Team marksman, BSAA founder, boulder puncher in RE5).
  - Jill Valentine (S.T.A.R.S. master of unlocking in RE1, hunted by Nemesis across Raccoon City in RE3).
  - Claire Redfield (Chris's sister searching for him in RE2 and Code: Veronica, protects Sherry Birkin).
  - Ethan Winters (Faceless everyman saving Mia in RE7 Baker plantation and daughter Rose in RE8 Village).
  - Ada Wong (Mysterious red-dress spy working for enigmatic organizations).
- **Iconic Villains, Tyrants & Bosses:**
  - Albert Wesker (S.T.A.R.S. traitor, sunglasses, injected with virus, superhuman speed & strength).
  - Nemesis (STARS-hunting bio-weapon with rocket launcher and tentacles in RE3).
  - Mr. X / Tyrant T-00 (Fedora-wearing unstoppable stalker in RPD in RE2).
  - Osmund Saddler & Ramon Salazar (Los Iluminados cult leaders in RE4).
  - Lady Alcina Dimitrescu (Giant 9-foot vampire countess in Castle Dimitrescu in RE8).
  - Jack Baker ("Welcome to the family, son!" in RE7).
  - William Birkin (G-Virus creator mutated with giant eyeball on his shoulder).
- **Viruses, Parasites & Corporations:**
  - Umbrella Corporation (شركة أمبريلا / Red and white umbrella logo, "Our business is life itself").
  - S.T.A.R.S. (Special Tactics and Rescue Service in Raccoon City).
  - Viruses: T-Virus (Tyrant virus causing zombie outbreak), G-Virus, Las Plagas (parasite in Spain), The Mold / Megamycete.
- **Iconic Items & Mechanics:**
  - Green Herb (عشبة خضراء - healing), Red Herb (combines to boost healing), Yellow Herb (boosts max health in RE4).
  - Typewriter (آلة كاتبة) and Ink Ribbons (أشرطة الحبر - saving game).
  - Merchant ("What're ya buyin', stranger?" in RE4).
  - Raccoon City destruction by nuclear missile strike (October 1, 1998).

## Ambiguity Traps & Transliteration
- Resident Evil in Arabic: ريزدنت إيفل / ريزيدنت إيفل.
- Umbrella Corporation: شركة أمبريلا / منظمة أمبريلا.
- Herbs: عشبة خضراء، عشبة حمراء.

## Machine-Readable Family Catalog

هذه العوائل والزوايا من تصميم عوائل فيديو قيمز المعتمد بتاريخ 2026-12-02. كل عائلة هنا ملك لهذا السكوب؛ المشتركة مكررة في سكوباتها المقصودة. `status: paused` يعني أن زاوية الوسائط معتمدة تصميميًا وتنتظر أصلًا مرخّصًا ومسار عرض صالحًا، ولا تُعرض للمولد حاليًا. عوائل الأرقام غير المعلّقة مؤهلة لمين أقرب بعد تثبيت الجزء/الإصدار والتوثيق. اقرأ خصمك: `missing-symbol` و`where-it-happens`، نصّيتان بلا صورة، وأسئلتهما وخياراتهما من `bank` (قرار المالك 2026-12-12).

```akwaan-families
{
  "version": 1,
  "scope": "video-games.resident-evil",
  "pictureSubject": {
    "realm": "in-game",
    "title": "Resident Evil",
    "titleAr": "ريزدنت إيفل",
    "example": "Raccoon City Police Department, Resident Evil 2"
  },
  "families": [
    {
      "familyKey": "survival-recipes",
      "name": "وصفات النجاة",
      "description": "صور المكونات؛ ما الناتج من دمجها في الجزء المحدد؟؛ الناتج ظاهر ومكوّن واحد مخفي؛ تحديد المكوّن الناقص؛ تحديد كمية الموارد المطلوبة لصناعة ذخيرة/أداة بوصفة محددة؛ ثلاث وصفات مصورة؛ واحدة صحيحة فقط بحسب الجزء/الإصدار اسأل عن الناتج أو المكوّن الناقص بس. ممنوع السؤال عن الكميات.",
      "playerSolve": "صور المكونات؛ ما الناتج من دمجها في الجزء المحدد؟",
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
      "variants": [
        {
          "key": "ingredients",
          "name": "الناتج من المكونات",
          "brief": "المحرك يرسم وصفة دمج حقيقية من الجزء المكتوب على الصورة (المكوّنات ظاهرة والناتج مخفي)؛ اللاعب يكتب اسم الناتج بالإنجليزي كما تكتبه اللعبة.",
          "prompt": "وش يطلع لك لو دمجتهم؟",
          "recipeImage": {
            "dataset": "content-sources/video-games/resident-evil/recipes.json",
            "hidden": "result"
          }
        },
        {
          "key": "missing-ingredient",
          "name": "المكون الناقص",
          "brief": "المحرك يرسم وصفة دمج حقيقية من الجزء المكتوب على الصورة (الناتج ظاهر ومكوّن واحد مخفي، ولا يناسب الخانة إلا عنصر واحد)؛ اللاعب يكتب اسم المكوّن الناقص بالإنجليزي كما تكتبه اللعبة.",
          "prompt": "كمّل الوصفة: وش الشي الناقص؟",
          "recipeImage": {
            "dataset": "content-sources/video-games/resident-evil/recipes.json",
            "hidden": "input"
          }
        },
        {
          "key": "resource-amount",
          "name": "كمية الموارد",
          "brief": "تحديد كمية الموارد المطلوبة لصناعة ذخيرة/أداة بوصفة محددة"
        },
        {
          "key": "correct-recipe",
          "name": "الوصفة الصحيحة",
          "brief": "ثلاث وصفات مصورة؛ واحدة صحيحة فقط بحسب الجزء/الإصدار",
          "imagePartCount": 3,
          "imageAcquisition": "upload"
        }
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
      "familyKey": "umbrella-files",
      "name": "ملفات أمبريلا",
      "description": "ملف من ثلاث خانات قصيرة وصورة/اسم محجوب؛ تحديد الشخصية أو الـB.O.W. بس أشهر الشخصيات والوحوش، مثل Nemesis وTyrant وWesker.",
      "playerSolve": "ملف من ثلاث خانات قصيرة وصورة/اسم محجوب؛ تحديد الشخصية أو الـB.O.W.",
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
      "familyKey": "unknown-monster",
      "name": "الوحش المجهول",
      "description": "Silhouette لوحش معروف؛ تحديد اسمه؛ قصّ بصري لتفصيل مميز في وحش؛ تحديد اسمه؛ صوت وحش مميز من ثانية أو ثانيتين؛ تحديده",
      "playerSolve": "Silhouette لوحش معروف؛ تحديد اسمه",
      "modality": "image/audio",
      "mechanicFit": {
        "marhala": "EXCELLENT",
        "read-your-opponent": "LIMITED",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "match"
      ],
      "variants": [
        {
          "key": "silhouette",
          "name": "ظل الوحش",
          "brief": "Silhouette لوحش معروف؛ تحديد اسمه",
          "evidenceType": "image",
          "imageAcquisition": "upload"
        },
        {
          "key": "detail",
          "name": "تفصيل من الوحش",
          "brief": "قصّ بصري لتفصيل مميز في وحش؛ تحديد اسمه",
          "evidenceType": "image",
          "imageAcquisition": "upload"
        },
        {
          "key": "sound",
          "name": "صوت الوحش",
          "brief": "صوت وحش مميز من ثانية أو ثانيتين؛ تحديده",
          "evidenceType": "audio"
        }
      ],
      "status": "paused",
      "pausedReason": "تحتاج وسيطًا أصليًا ومسار حقوق ومراجعة للعرض قبل توليدها. اعتماد التصميم لا يوفّر الوسيط. القنبلة الحالية تمنع الصوت؛ زوايا الصوت للمرحلة فقط.",
      "pausedFor": [
        "read-your-opponent"
      ]
    },
    {
      "familyKey": "missing-symbol",
      "name": "الرمز الناقص",
      "description": "سؤال مكتوب بلا صورة: لغز رموز/قطع حقيقي من جزء مسمّى من ريزدنت إيفل (ميداليات، أحجار، رؤوس تماثيل، سيوف جداريات، قوارير وكرات شعارات اللوردات)؛ اختيار القطعة اللي تكمّل اللغز من أربع قطع تعرضها اللعبة نفسها. السؤال والخيارات من bank بالحرف، ممنوع أي لغز مو في البنك.",
      "playerSolve": "يتذكر اللغز في الجزء المذكور ويربط الخانة الناقصة بالقطعة الصح بين قطع اللعبة نفسها.",
      "modality": "text",
      "mechanicFit": {
        "marhala": "EXCELLENT",
        "read-your-opponent": "EXCELLENT",
        "bomb": "EXCELLENT",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "status": "paused",
      "pausedReason": "Owner review 2026-12-26: لغز واحد من اللعبة، وما تتوسع.",
      "evidenceType": "none",
      "pausedFor": [
        "marhala",
        "bomb"
      ],
      "capacity": 10,
      "bank": [
        {
          "key": "unicorn-medal-maiden-statue",
          "brief": "Resident Evil 2 (1998): Unicorn Medal goes in the slot of the Statue of a Maiden in the RPD Main Hall and releases the Spade Key (Evil Resource; Resident Evil Wiki).",
          "subject": [
            "Unicorn Medal",
            "تمثال العذراء",
            "Statue of a Maiden"
          ],
          "prompt": "في Resident Evil 2 الأصلية (1998)، وش القطعة اللي تحطها عند تمثال العذراء في القاعة الرئيسية بمركز الشرطة؟",
          "options": [
            "Unicorn Medal",
            "Eagle Medal",
            "Wolf Medal",
            "Jaguar Stone"
          ],
          "reasons": [
            "ميدالية من نفس الجزء، لكنها للشلال في المجاري.",
            "أخت ميدالية النسر في لغز الشلال، واللي يتذكر «ميدالية» بس يطيح فيها.",
            "حجر من لغز مكتب آيرنز في سيناريو كلير."
          ],
          "readings": [
            {
              "source": "Evil Resource",
              "url": "https://www.evilresource.com/resident-evil-2/items/unicorn-medal",
              "quote": "used on the \"Statue of a Maiden\" in the Main Hall of the Police Station in order to acquire the Spade Key"
            },
            {
              "source": "Resident Evil Wiki (Fandom) - Unicorn Medal",
              "url": "https://residentevil.fandom.com/wiki/Unicorn_Medal",
              "quote": "Unicorn Medal is placed in a slot in front of a statue in the main hall to release the Spade Key."
            }
          ]
        },
        {
          "key": "irons-office-three-stones",
          "brief": "Resident Evil 2 (1998), Claire: the Jaguar, Eagle and Serpent stones go on the panel in Chief Irons' office to open his secret elevator (Evil Resource; Resident Evil Wiki).",
          "subject": [
            "Serpent Stone",
            "Chief Irons",
            "آيرنز"
          ],
          "prompt": "في Resident Evil 2 الأصلية (1998) مع كلير: اللوحة في مكتب الرئيس آيرنز فيها حجر الجاكوار وحجر النسر. وش القطعة الثالثة اللي تفتح المصعد السري؟",
          "options": [
            "Serpent Stone",
            "Eagle Medal",
            "Wolf Medal",
            "Unicorn Medal"
          ],
          "reasons": [
            "«نسر» مرة ثانية، بس هذي ميدالية الشلال مو حجر.",
            "ميدالية الشلال في المجاري.",
            "ميدالية تمثال العذراء في القاعة الرئيسية."
          ],
          "readings": [
            {
              "source": "Evil Resource - Serpent Stone",
              "url": "https://www.evilresource.com/resident-evil-2/items/serpent-stone",
              "quote": "use it on the panel in Chief Irons' Office to access his secret elevator"
            },
            {
              "source": "Resident Evil Wiki (Fandom) - Jaguar Stone",
              "url": "https://residentevil.fandom.com/wiki/Jaguar_Stone",
              "quote": "It is one of the three stones needed to open a secret door in Chief Iron's office"
            }
          ]
        },
        {
          "key": "chimera-statue-serpent-head",
          "brief": "Resident Evil 4 (2023): the headless chimera statue in the castle Grand Hall takes three golden heads — lion, goat and serpent (Evil Resource; GamesRadar).",
          "subject": [
            "Serpent Head",
            "chimera",
            "الكيميرا"
          ],
          "prompt": "في Resident Evil 4 (2023)، تمثال الكيميرا اللي بلا راس في القاعة الكبرى بالقلعة: ركّبت راس الأسد وراس الماعز. وش القطعة الناقصة؟",
          "options": [
            "Serpent Head",
            "Unicorn Horn",
            "Apostate's Head",
            "Blasphemer's Head"
          ],
          "reasons": [
            "قطعة تمثال ثانية من نفس القلعة.",
            "راس تمثال من كهف الجداريات.",
            "راس تمثال من كهف الجداريات، أخو المرتد."
          ],
          "readings": [
            {
              "source": "Evil Resource",
              "url": "https://www.evilresource.com/resident-evil-4-remake/items/goat-head",
              "quote": "A statue piece in the shape of a goat's head."
            },
            {
              "source": "GamesRadar",
              "url": "https://www.gamesradar.com/resident-evil-4-headless-statue-grand-hall",
              "quote": "You need to collect three golden animal heads – a lion, a snake, and a goat"
            }
          ]
        },
        {
          "key": "treasury-knighted-mural-sword",
          "brief": "Resident Evil 4 (2023): four swords go on the four murals of the castle Treasury; the Golden Sword goes on the mural of a soldier being knighted (Evil Resource; PC Gamer).",
          "subject": [
            "Golden Sword",
            "Treasury",
            "الجداريات",
            "جدارية"
          ],
          "prompt": "في Resident Evil 4 (2023)، غرفة الكنز في القلعة فيها أربع جداريات تنتظر سيوف. أي سيف ينحط على جدارية الجندي اللي ينصّبونه فارس؟",
          "options": [
            "Golden Sword",
            "Iron Sword",
            "Bloodied Sword",
            "Rusted Sword"
          ],
          "reasons": [
            "سيف الفارس الواقف في جدارية ثانية.",
            "سيف جدارية الطعن.",
            "سيف جدارية القبر."
          ],
          "readings": [
            {
              "source": "Evil Resource",
              "url": "https://www.evilresource.com/resident-evil-4-remake/items/golden-sword",
              "quote": "This specific sword should be placed in the second wall mural on the southern side of the room, i.e. the depiction of a soldier being knighted."
            },
            {
              "source": "PC Gamer",
              "url": "https://www.pcgamer.com/resident-evil-4-remake-sword-puzzle",
              "quote": "Knight kneeling: Golden Sword"
            }
          ]
        },
        {
          "key": "main-hall-shadow-plinth",
          "brief": "Resident Evil 7: the light-projector plinth in the Main House Main Hall takes the Wooden Statuette; its shadow on the painting opens the hidden passage (Evil Resource; Resident Evil Wiki; Gameranx).",
          "subject": [
            "Wooden Statuette",
            "Main Hall",
            "القاعة الرئيسية"
          ],
          "prompt": "في Resident Evil 7، القاعدة اللي ترمي ظل على اللوحة في القاعة الرئيسية ببيت عائلة بيكر: أي قطعة تحطها عليها؟",
          "options": [
            "Wooden Statuette",
            "Stone Statuette",
            "Ox Statuette",
            "Toy Axe"
          ],
          "reasons": [
            "تمثال لغز الظل في البيت القديم.",
            "التمثال اللي يركب في فتحة باب القاعة.",
            "قطعة لغز الظل المخفي في الحوش."
          ],
          "readings": [
            {
              "source": "Evil Resource - Wooden Statuette",
              "url": "https://www.evilresource.com/resident-evil-7/items/wooden-statuette",
              "quote": "This is used to solve the Light Projector Plinth puzzle in the Main House's Main Hall in order to reveal the Hidden Passage."
            },
            {
              "source": "Resident Evil Wiki (Fandom) - Wooden Statuette",
              "url": "https://residentevil.fandom.com/wiki/Wooden_Statuette",
              "quote": "The Wooden Statuette is used to solve the shadowbox puzzle in Main Hall 1F to allow access to the Drawing Room."
            },
            {
              "source": "Gameranx RE7 puzzle guide",
              "url": "https://gameranx.com/features/id/89663/article/resident-evil-7-biohazard-how-to-solve-every-puzzle-solutions-guide/",
              "quote": "Place it on the pedestal in Main House 1F, Main Hall. Adjust the statue so that an eagle shadow silhouette appears on the painting."
            }
          ]
        },
        {
          "key": "heisenberg-flask",
          "brief": "Resident Evil Village: Rose's four flasks each carry a Lord's crest; the Torso Flask (horse-and-horseshoe crest) was entrusted to Heisenberg (Evil Resource; Resident Evil Wiki).",
          "subject": [
            "Village Lord flask",
            "Torso Flask",
            "Heisenberg",
            "هايزنبرغ",
            "هايزنبيرغ"
          ],
          "prompt": "في Resident Evil Village، قوارير روز الأربع توزّعت على اللوردات. أي قارورة كانت عند هايزنبرغ؟",
          "options": [
            "Torso Flask",
            "Head Flask",
            "Arms Flask",
            "Legs Flask"
          ],
          "reasons": [
            "قارورة ديميتريسكو، أول لورد تواجهه.",
            "قارورة مورو.",
            "قارورة بينيفينتو."
          ],
          "readings": [
            {
              "source": "Evil Resource - Torso Flask",
              "url": "https://www.evilresource.com/resident-evil-village/items/torso-flask",
              "quote": "A glass container with the horse and horseshoe crest... This one was entrusted to Karl Heisenberg"
            },
            {
              "source": "Resident Evil Wiki (Fandom) - Torso Flask",
              "url": "https://residentevil.fandom.com/wiki/Torso_Flask",
              "quote": "It is one of the four flasks containing Rosemary Winters and is the one given to Karl Heisenberg."
            },
            {
              "source": "Evil Resource - Giant's Chalice",
              "url": "https://www.evilresource.com/resident-evil-village/items/giants-chalice",
              "quote": "You need to insert the Arms Flask, the Head Flask, the Legs Flask and the Torso Flask"
            }
          ]
        },
        {
          "key": "moreau-flask",
          "brief": "Resident Evil Village: the Arms Flask (mermaid crest) is the one taken from Moreau (Evil Resource; Resident Evil Wiki).",
          "subject": [
            "Village Lord flask",
            "Arms Flask",
            "Moreau",
            "مورو"
          ],
          "prompt": "في Resident Evil Village، قوارير روز الأربع توزّعت على اللوردات. أي قارورة كانت عند مورو؟",
          "options": [
            "Arms Flask",
            "Head Flask",
            "Torso Flask",
            "Legs Flask"
          ],
          "reasons": [
            "قارورة ديميتريسكو.",
            "قارورة هايزنبرغ، آخر لورد.",
            "قارورة بينيفينتو."
          ],
          "readings": [
            {
              "source": "Evil Resource - Arms Flask",
              "url": "https://www.evilresource.com/resident-evil-village/items/arms-flask",
              "quote": "A glass container with the mermaid crest... This one was entrusted to Salvatore Moreau"
            },
            {
              "source": "Resident Evil Wiki (Fandom) - Arms Flask",
              "url": "https://residentevil.fandom.com/wiki/Arms_Flask",
              "quote": "the one taken from Salvatore Moreau."
            }
          ]
        },
        {
          "key": "moreau-labyrinth-ball",
          "brief": "Resident Evil Village: the Mermaid Ball carries Moreau's crest and solves the labyrinth puzzle at Moreau's Reservoir (Evil Resource; Resident Evil Wiki).",
          "subject": [
            "Village Lord ball",
            "Mermaid Ball",
            "Moreau",
            "مورو"
          ],
          "prompt": "في Resident Evil Village، لوح المتاهة اللي عند خزان مورو: أي كرة تحطها فيه؟",
          "options": [
            "Mermaid Ball",
            "Iron Horse Ball",
            "Flower Swords Ball",
            "Sun and Moon Ball"
          ],
          "reasons": [
            "كرة شعار هايزنبرغ.",
            "كرة شعار ديميتريسكو.",
            "كرة شعار بينيفينتو."
          ],
          "readings": [
            {
              "source": "Evil Resource - Mermaid Ball",
              "url": "https://www.evilresource.com/resident-evil-village/items/mermaid-ball",
              "quote": "A solid ball of metal that contains an image of the crest of Moreau. This is used to solve the labyrinth puzzle located in the Windmill Yard of Moreau's Reservoir."
            },
            {
              "source": "Resident Evil Wiki (Fandom) - Mermaid Ball",
              "url": "https://residentevil.fandom.com/wiki/Mermaid_Ball",
              "quote": "It's meant to be placed at the labyrinth located outside the entrance to Reservoir, before the elevator."
            }
          ]
        },
        {
          "key": "heisenberg-labyrinth-ball",
          "brief": "Resident Evil Village: the Iron Horse Ball carries Heisenberg's crest and solves the labyrinth puzzle in Heisenberg's Factory (Evil Resource; Resident Evil Wiki).",
          "subject": [
            "Village Lord ball",
            "Iron Horse Ball",
            "Heisenberg",
            "هايزنبرغ",
            "هايزنبيرغ"
          ],
          "prompt": "في Resident Evil Village، لوح المتاهة اللي في مصنع هايزنبرغ: أي كرة تحطها فيه؟",
          "options": [
            "Iron Horse Ball",
            "Mermaid Ball",
            "Flower Swords Ball",
            "Sun and Moon Ball"
          ],
          "reasons": [
            "كرة شعار مورو.",
            "كرة شعار ديميتريسكو.",
            "كرة شعار بينيفينتو."
          ],
          "readings": [
            {
              "source": "Evil Resource - Iron Horse Ball",
              "url": "https://www.evilresource.com/resident-evil-village/items/iron-horse-ball",
              "quote": "contains an image of the crest of Heisenberg... labyrinth puzzle located in the B4 Vacant Room of Heisenberg's Factory."
            },
            {
              "source": "Resident Evil Wiki (Fandom) - Iron Horse Ball",
              "url": "https://residentevil.fandom.com/wiki/Iron_Horse_Ball",
              "quote": "labyrinth located inside the room to the right of The Duke at Heisenberg's Factory B4."
            }
          ]
        },
        {
          "key": "dimitrescu-labyrinth-ball",
          "brief": "Resident Evil Village: the Flower Swords Ball carries Dimitrescu's crest and solves the labyrinth puzzle in the Merchant's Room of Castle Dimitrescu (Evil Resource; Resident Evil Wiki).",
          "subject": [
            "Village Lord ball",
            "Flower Swords Ball",
            "Dimitrescu",
            "ديميتريسكو"
          ],
          "prompt": "في Resident Evil Village، لوح المتاهة اللي في قلعة ديميتريسكو: أي كرة تحطها فيه؟",
          "options": [
            "Flower Swords Ball",
            "Iron Horse Ball",
            "Mermaid Ball",
            "Sun and Moon Ball"
          ],
          "reasons": [
            "كرة شعار هايزنبرغ.",
            "كرة شعار مورو.",
            "كرة شعار بينيفينتو."
          ],
          "readings": [
            {
              "source": "Evil Resource - Flower Swords Ball",
              "url": "https://www.evilresource.com/resident-evil-village/items/flower-swords-ball",
              "quote": "contains an image of the crest of Dimitrescu... labyrinth puzzle located in the Merchant's Room of Castle Dimitrescu."
            },
            {
              "source": "Resident Evil Wiki (Fandom) - Flower Swords Ball",
              "url": "https://residentevil.fandom.com/wiki/Flower_Swords_Ball",
              "quote": "placed at the labyrinth inside the Merchant's Room at Castle Dimitrescu 1F."
            }
          ]
        }
      ]
    },
    {
      "familyKey": "order-position",
      "name": "موضعه في التسلسل",
      "description": "موضع شي من ريزدنت إيفل على خط زمني بين مرساتين معروفتين، بدون أي أرقام أو سنوات في السؤال. الجزء: وين يقع بين جزأين على خط الإصدار، أو على خط زمن القصة. ممنوع القوائم الصغيرة (أقل من 8 عناصر بين المرساتين) وممنوع صياغة «قبل/بعد مباشرة» (D-134).",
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
          "brief": "موضع جزء أو ريميك بين جزأين متباعدين في الإصدار",
          "closestSliderMode": "between-anchors"
        },
        {
          "key": "story",
          "name": "على خط القصة",
          "brief": "موضع أحداث جزء على خط زمن القصة بين بدايتها (Resident Evil 0) وجزء متأخر",
          "closestSliderMode": "between-anchors"
        }
      ],
      "capacity": 50
    },
    {
      "familyKey": "character-colour-recall",
      "name": "تذكّر اللون",
      "description": "تُعرض لقطة أصلية من ريزدنت إيفل فيها الشخصية أو العنصر المطلوب بالألوان 3 ثوانٍ ثم تتحول أبيض وأسود، ويختار اللاعبون درجة لون قطعة واضحة ومشبّعة على دائرة الألوان 0..360°. القطعة لون ثابت ومعروف (مثل الأعشاب الخضراء والحمراء والزرقاء، أو شعار Umbrella الأحمر). ممنوع الأسود والأبيض والرمادي والبني الباهت، وممنوع ذكر اسم اللون في السؤال. الصورة يجيبها المحرك، لا رسمة ولا جسم عام (بالون أو هدية أو مظلة)، والسؤال يسمّي القطعة في الصورة مثل «تذكّر لون بدلة هذا البطل». المحرك يقيس درجة اللون من الصورة المجلوبة (D-134، مثل الأنمي). اختر صورة رسمية إضاءتها واضحة، والقطعة المطلوبة كبيرة ولونها واحد.",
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
          "key": "item",
          "name": "لون عنصر",
          "brief": "عنصر لونه ثابت ومعروف (عشبة، شعار، سائل، مفتاح ملون)",
          "closestSliderMode": "colour-hue"
        }
      ],
      "capacity": 30,
      "imageAcquisition": "retrieve"
    },
    {
      "familyKey": "inventory-items",
      "name": "من شنطة النجاة",
      "description": "أغراض الشنطة وأسلحتها في ريزدنت إيفل من القائمة الموثّقة لكل جزء (Evil Resource، نفس مصدر الوصفات D-137). في القنبلة: أيقونة الغرض أو render السلاح، والجواب اسمه بنظرة؛ الصورة من ملف صور يختاره المالك (content-sources/video-games/resident-evil/bomb-pictures.json)، لا من البحث، والغرض اللي ما اختار المالك صورته ما يُسأل (قرار المالك 2026-12-18). في اقرأ خصمك: اسم الغرض مكتوب، والسؤال وش يسوي في جزء محدد (موقوفة لين يُبنى بنك التأثيرات). بس الأسلحة والأغراض المعروفة اللي يستخدمها كل لاعب.",
      "playerSolve": "القنبلة: أيقونة الغرض أو render السلاح على خلفية نظيفة بلا اسم، والجواب اسمه بالإنجليزي كما تكتبه اللعبة (D-124). اقرأ خصمك: الغرض مكتوب باسمه والجزء مذكور، والخيارات الأربعة تأثيرات حقيقية لأغراض ثانية من نفس السلسلة (Blue Herb يعالج السم، First Aid Spray يرجّع الصحة كاملة). ممنوع خلطات الأعشاب في القنبلة لأن صورتها تكشف مكوّناتها (D-137)، وممنوع غرض يختلف تأثيره بين الأصل والريميك إلا إذا الجزء مكتوب. الأغراض والتأثيرات من صفحات Evil Resource لكل جزء، لا من الذاكرة (D-006).",
      "modality": "image",
      "mechanicFit": {
        "marhala": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "EXCELLENT",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "match",
        "multiple_choice"
      ],
      "variants": [
        {
          "key": "item-icon",
          "name": "وش هذا الغرض؟",
          "brief": "أيقونة غرض من شاشة الشنطة (عشبة، مفتاح، شريط حبر، صندوق ذخيرة) بلا اسم؛ الجواب اسمه.",
          "prompt": "وش اسم هذا الغرض؟",
          "pausedFor": [
            "read-your-opponent"
          ]
        },
        {
          "key": "weapon-render",
          "name": "وش هذا السلاح؟",
          "brief": "render سلاح بشكله الافتراضي بلا اسم (Red9، Matilda، W-870، Lightning Hawk)؛ الجواب اسمه كما في اللعبة.",
          "prompt": "وش اسم هذا السلاح؟",
          "pausedFor": [
            "read-your-opponent"
          ]
        },
        {
          "key": "item-effect",
          "name": "وش يسوي؟",
          "brief": "اسم غرض مكتوب والجزء مذكور؛ السؤال «وش يسوي الـ<الغرض> في <الجزء>؟» والخيارات الأربعة تأثيرات حقيقية لأغراض ثانية من نفس الجزء، ما يُخترع تأثير. سؤال عشبة واحد بالكثير في الدفعة.",
          "evidenceType": "none",
          "pausedFor": [
            "bomb"
          ]
        }
      ],
      "status": "active",
      "pausedFor": [
        "read-your-opponent"
      ],
      "evidenceType": "image",
      "imageAcquisition": "retrieve",
      "mechanicAngles": {
        "bomb": "تعرّف بنظرة: صورة الغرض أو السلاح، والجواب اسمه",
        "read-your-opponent": "معرفة الاستعمال: الغرض مكتوب باسمه، والسؤال وش يسوي، والخيارات تأثيرات أغراض ثانية"
      },
      "capacity": 86
    },
    {
      "familyKey": "character-picture",
      "name": "مين هذي الشخصية؟",
      "description": "صورة شخصية معروفة أو B.O.W. مشهور من ريزدنت إيفل بلا أي كتابة، والجواب اسمه. الصورة من ملف صور يختاره المالك (content-sources/video-games/resident-evil/bomb-pictures.json)، لا من البحث، والشخصية اللي ما اختار المالك صورتها ما تُسأل. قرار المالك 2026-12-18 تحت D-114: الموضوع (الشخصيات والوحوش) يتقاطع مع umbrella-files (ملف بخانات نصية، تبقى موقوفة للقنبلة) ومع unknown-monster (ظل أو تفصيل، للمرحلة)، لكن الدليل هنا نوع ثاني: الصورة كاملة والحل تعرّف بنظرة. بس الشخصيات المشهورة، والوجه أو الجسم واضح وكبير في الصورة.",
      "playerSolve": "يشوف الشخصية أو الوحش ويقول اسمه في ثانيتين. شخصيات ووحوش معروفة بس (Leon، Jill، Lady Dimitrescu، Nemesis، Mr. X)، بلا اسم ولا عنوان ولا شعار في الصورة. الإجابة بالاسم الإنجليزي اللي يعرفه اللاعبون مع كتابته العربية (D-124).",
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
      "variants": [
        {
          "key": "character",
          "name": "الشخصية",
          "brief": "صورة شخصية بشرية معروفة من جزء واحد واضح، بلا كتابة؛ الجواب اسمها.",
          "prompt": "مين هذي الشخصية؟"
        },
        {
          "key": "creature",
          "name": "الوحش",
          "brief": "صورة B.O.W. أو وحش مشهور (Nemesis، Mr. X، Licker، Regenerator)، بلا كتابة؛ الجواب اسمه.",
          "prompt": "مين هذي الشخصية؟"
        }
      ],
      "status": "active",
      "evidenceType": "image",
      "imageAcquisition": "retrieve",
      "capacity": 31
    },
    {
      "familyKey": "where-it-happens",
      "name": "وين صارت؟",
      "description": "سؤال مكتوب بلا صورة: مكان من ريزدنت إيفل (الأجزاء الأساسية حتى Requiem) مكتوب باسمه الإنجليزي (جزيرة، مدينة، قلعة، منشأة، قطار)؛ تحديد الجزء الأساسي اللي تدور أحداثه فيه من أربعة أجزاء. السؤال والخيارات من bank بالحرف (content-sources/video-games/resident-evil/locations.json)، ممنوع أي مكان مو في البنك.",
      "playerSolve": "اسم المكان بالإنجليزي كما في اللعبة (D-124)، والسؤال «<المكان> في أي جزء؟». الخيارات أربعة أجزاء أساسية بأسمائها الإنجليزية الرسمية، الأصل وريميكه جزء واحد (Resident Evil 4 تعني 2005 و2023)، ولا خياران لنسختين من نفس الجزء. ممنوع الأماكن اللي يعرفها كل أحد (Raccoon City، Spencer Mansion)، ومكان يتكرر في أكثر من جزء، ومكان في نسخة واحدة من جزء له ريميك، ومكان اسمه فيه كلمة من اسم الجزء.",
      "modality": "text",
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
          "key": "setting",
          "name": "المكان والجزء",
          "brief": "اسم مكان؛ السؤال «<المكان> في أي جزء؟» والإجابة الجزء."
        }
      ],
      "status": "active",
      "evidenceType": "none",
      "capacity": 18,
      "pausedFor": [
        "bomb",
        "marhala"
      ],
      "bank": [
        {
          "key": "ecliptic-express",
          "variant": "setting",
          "brief": "Ecliptic Express is a setting of Resident Evil 0 only, among the main games (Resident Evil Wiki; second source in content-sources/video-games/resident-evil/locations.json).",
          "subject": [
            "Ecliptic Express",
            "إكليبتيك إكسبرس",
            "قطار إكليبتيك إكسبرس"
          ],
          "readings": [
            {
              "source": "Resident Evil Wiki, Fandom",
              "url": "https://residentevil.fandom.com/wiki/Ecliptic_Express",
              "quote": "The Ecliptic Express was a limited express train service used by Umbrella USA for transporting its employees between cities."
            },
            {
              "source": "Gamepressure Resident Evil Zero HD guide",
              "url": "https://www.gamepressure.com/residentevilzerohd/ecliptic-express-train/z6966a",
              "quote": "Resident Evil Zero HD: Ecliptic Express Train"
            }
          ],
          "prompt": "Ecliptic Express في أي جزء؟",
          "options": [
            "Resident Evil 0",
            "Resident Evil (1996)",
            "Resident Evil 3",
            "Resident Evil – Code: Veronica"
          ],
          "reasons": [
            "نفس الليلة ونفس جبال Arklay، والفريق نفسه يبدأ من الغابة",
            "RE3 فيها عربة قطار يهربون فيها من المدينة",
            "CV كلها تنقّل بين جزيرة وقاعدة، فوسيلة نقل تقرّب لها"
          ]
        },
        {
          "key": "umbrella-executive-training-school",
          "variant": "setting",
          "brief": "Umbrella Executive Training School is a setting of Resident Evil 0 only, among the main games (Resident Evil Wiki; second source in content-sources/video-games/resident-evil/locations.json).",
          "subject": [
            "Umbrella Executive Training School",
            "مدرسة أمبريلا لتدريب الكوادر",
            "مركز تدريب أمبريلا"
          ],
          "readings": [
            {
              "source": "Resident Evil Wiki, Fandom",
              "url": "https://residentevil.fandom.com/wiki/Umbrella_Executive_Training_School",
              "quote": "The Umbrella Executive Training School was a boarding school and laboratory complex located in the Arklay Mountains at least eight miles north of Raccoon City."
            },
            {
              "source": "Evil Resource",
              "url": "https://www.evilresource.com/resident-evil-zero/maps/training-facility",
              "quote": "Interactive maps for Resident Evil Zero, including the Training Facility B1, the Training Facility 1F, the Training Facility 2F and the Training Facility 3F."
            }
          ],
          "prompt": "Umbrella Executive Training School في أي جزء؟",
          "options": [
            "Resident Evil 0",
            "Resident Evil (1996)",
            "Resident Evil – Code: Veronica",
            "Resident Evil 2"
          ],
          "reasons": [
            "مبنى لأمبريلا في نفس جبال Arklay، ويتلخبط مع القصر",
            "CV فيها منشأة تدريب عسكرية في Rockfort",
            "RE2 فيها منشآت أمبريلا تحت الأرض"
          ]
        },
        {
          "key": "nest",
          "variant": "setting",
          "brief": "NEST is a setting of Resident Evil 2 only, among the main games (Resident Evil Wiki; second source in content-sources/video-games/resident-evil/locations.json).",
          "subject": [
            "NEST",
            "نيست",
            "مختبر نيست تحت الأرض",
            "المختبر السري تحت راكون سيتي"
          ],
          "readings": [
            {
              "source": "Resident Evil Wiki, Fandom",
              "url": "https://residentevil.fandom.com/wiki/NEST",
              "quote": "was a secret research facility operated by the pharmaceutical giant Umbrella Corporation under the direction of Dr. William Birkin."
            },
            {
              "source": "Evil Resource",
              "url": "https://www.evilresource.com/resident-evil-2/maps",
              "quote": "A complete set of interactive maps for Resident Evil 2, including the Raccoon City Streets, the Police Station, the Raccoon Sewers, the Raccoon City Outskirts and the Underground Laboratory."
            }
          ],
          "prompt": "NEST في أي جزء؟",
          "options": [
            "Resident Evil 2",
            "Resident Evil 0",
            "Resident Evil (1996)",
            "Resident Evil – Code: Veronica"
          ],
          "reasons": [
            "RE0 فيها مختبرات أمبريلا قبل كارثة المدينة",
            "RE1 فيها مختبر أمبريلا تحت القصر",
            "CV فيها منشآت أمبريلا سرية بعد"
          ]
        },
        {
          "key": "rockfort-island",
          "variant": "setting",
          "brief": "Rockfort Island is a setting of Resident Evil – Code: Veronica only, among the main games (Resident Evil Wiki; second source in content-sources/video-games/resident-evil/locations.json).",
          "subject": [
            "Rockfort",
            "Rockfort Island",
            "جزيرة روكفورت"
          ],
          "readings": [
            {
              "source": "Resident Evil Wiki, Fandom",
              "url": "https://residentevil.fandom.com/wiki/Rockfort_Island",
              "quote": "Rockfort Island was an island in the South Pacific Ocean. The island was taken over by the Umbrella Corporation in the 1990s to accommodate its growing paramilitary"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Resident_Evil_–_Code:_Veronica",
              "quote": "Claire is imprisoned on Rockfort Island, a prison complex owned by the corporation, situated in the Southern Ocean."
            }
          ],
          "prompt": "Rockfort Island في أي جزء؟",
          "options": [
            "Resident Evil – Code: Veronica",
            "Resident Evil 4",
            "Resident Evil 2",
            "Resident Evil 0"
          ],
          "reasons": [
            "آخر جزء من RE4 على جزيرة",
            "Claire بطلة RE2 بعد، فاسمها يجيب الجزء",
            "RE0 نفس الحقبة وفيها منشآت أمبريلا معزولة"
          ]
        },
        {
          "key": "antarctic-base",
          "variant": "setting",
          "brief": "Antarctic Base is a setting of Resident Evil – Code: Veronica only, among the main games (Resident Evil Wiki; second source in content-sources/video-games/resident-evil/locations.json).",
          "subject": [
            "Antarctic Base",
            "القاعدة القطبية",
            "قاعدة أنتاركتيكا"
          ],
          "readings": [
            {
              "source": "Resident Evil Wiki, Fandom",
              "url": "https://residentevil.fandom.com/wiki/Antarctic_Base",
              "quote": "The Antarctic Base was an expansive complex built by the Umbrella Corporation in Antarctica, south of the 82nd parallel."
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Resident_Evil_–_Code:_Veronica",
              "quote": "directing it towards another Umbrella facility in Antarctica"
            }
          ],
          "prompt": "Antarctic Base في أي جزء؟",
          "options": [
            "Resident Evil – Code: Veronica",
            "Resident Evil 5",
            "Resident Evil 6",
            "Resident Evil 0"
          ],
          "reasons": [
            "RE5 فيها منشأة أبحاث سرية في آخرها",
            "RE6 تتنقل بين دول كثيرة حول العالم",
            "RE0 فيها منشأة تدريب معزولة لأمبريلا"
          ]
        },
        {
          "key": "salazar-castle",
          "variant": "setting",
          "brief": "Salazar Castle is a setting of Resident Evil 4 only, among the main games (Resident Evil Wiki; second source in content-sources/video-games/resident-evil/locations.json).",
          "subject": [
            "Salazar Castle",
            "قلعة سالازار"
          ],
          "readings": [
            {
              "source": "Resident Evil Wiki, Fandom",
              "url": "https://residentevil.fandom.com/wiki/Salazar_Castle",
              "quote": "Salazar Castle was an enormous fortress located in Valdelobos, a mountainous region of Spain."
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Resident_Evil_4",
              "quote": "another of Saddler's henchmen who owns the castle"
            }
          ],
          "prompt": "Salazar Castle في أي جزء؟",
          "options": [
            "Resident Evil 4",
            "Resident Evil Village",
            "Resident Evil 5",
            "Resident Evil 6"
          ],
          "reasons": [
            "Village فيها قلعة أوروبية ثانية (Dimitrescu)",
            "RE5 جاية بعد RE4 بنفس الأسلوب",
            "Leon بطل في RE6 بعد"
          ]
        },
        {
          "key": "kijuju",
          "variant": "setting",
          "brief": "Kijuju is a setting of Resident Evil 5 only, among the main games (Resident Evil Wiki; second source in content-sources/video-games/resident-evil/locations.json).",
          "subject": [
            "Kijuju",
            "كيجوجو"
          ],
          "readings": [
            {
              "source": "Resident Evil Wiki, Fandom",
              "url": "https://residentevil.fandom.com/wiki/Kijuju",
              "quote": "Kijuju is a city in an unnamed West African country, and the capital of the Kijuju Autonomous Zone."
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Resident_Evil_5",
              "quote": "is dispatched to Kijuju in West Africa"
            }
          ],
          "prompt": "Kijuju في أي جزء؟",
          "options": [
            "Resident Evil 5",
            "Resident Evil 4",
            "Resident Evil 6",
            "Resident Evil Village"
          ],
          "reasons": [
            "RE4 في ريف بعيد وأعداؤها بنفس الأسلوب",
            "RE6 تتنقل بين مدن ودول",
            "Village بعد في مكان ناءٍ بعيد عن أمريكا"
          ]
        },
        {
          "key": "tall-oaks",
          "variant": "setting",
          "brief": "Tall Oaks is a setting of Resident Evil 6 only, among the main games (Resident Evil Wiki; second source in content-sources/video-games/resident-evil/locations.json).",
          "subject": [
            "RE6 setting",
            "Tall Oaks",
            "تول أوكس"
          ],
          "readings": [
            {
              "source": "Resident Evil Wiki, Fandom",
              "url": "https://residentevil.fandom.com/wiki/Tall_Oaks",
              "quote": "Tall Oaks was a small city in the New England region of the Northeastern United States."
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Resident_Evil_6",
              "quote": "the venue, located in the American town of Tall Oaks, is hit by a gaseous form of the C-virus"
            }
          ],
          "prompt": "Tall Oaks في أي جزء؟",
          "options": [
            "Resident Evil 6",
            "Resident Evil 7: Biohazard",
            "Resident Evil 2",
            "Resident Evil Requiem"
          ],
          "reasons": [
            "RE7 في ريف أمريكي (Louisiana)",
            "RE2 في مدينة أمريكية وفيها Leon بعد",
            "Requiem في الغرب الأوسط الأمريكي وLeon فيها بعد"
          ]
        },
        {
          "key": "lanshiang",
          "variant": "setting",
          "brief": "Lanshiang is a setting of Resident Evil 6 only, among the main games (Resident Evil Wiki; second source in content-sources/video-games/resident-evil/locations.json).",
          "subject": [
            "RE6 setting",
            "Lanshiang",
            "لانشيانغ",
            "لانشيانج"
          ],
          "readings": [
            {
              "source": "Resident Evil Wiki, Fandom",
              "url": "https://residentevil.fandom.com/wiki/Lanshiang",
              "quote": "is a city in the People's Republic of China."
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Resident_Evil_6",
              "quote": "a new team in Lanshiang, where Neo-Umbrella has launched an open offensive"
            }
          ],
          "prompt": "Lanshiang في أي جزء؟",
          "options": [
            "Resident Evil 6",
            "Resident Evil 5",
            "Resident Evil 4",
            "Resident Evil Village"
          ],
          "reasons": [
            "RE5 برّا أمريكا وأوروبا، في أفريقيا",
            "RE4 في بلد أوروبي بأسماء أماكن غريبة",
            "Village في أوروبا الشرقية بأسماء غريبة"
          ]
        },
        {
          "key": "edonia",
          "variant": "setting",
          "brief": "Edonia is a setting of Resident Evil 6 only, among the main games (Resident Evil Wiki; second source in content-sources/video-games/resident-evil/locations.json).",
          "subject": [
            "RE6 setting",
            "Edonia",
            "إيدونيا",
            "إدونيا"
          ],
          "readings": [
            {
              "source": "Resident Evil Wiki, Fandom",
              "url": "https://residentevil.fandom.com/wiki/Edonia",
              "quote": "Edonia, officially the Republic of Edonia, is a country in Eastern Europe."
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Resident_Evil_6",
              "quote": "is fighting in a civil war within the Eastern European country of Edonia"
            }
          ],
          "prompt": "Edonia في أي جزء؟",
          "options": [
            "Resident Evil 6",
            "Resident Evil Village",
            "Resident Evil 4",
            "Resident Evil 5"
          ],
          "reasons": [
            "Village بعد في أوروبا الشرقية",
            "RE4 في أوروبا (إسبانيا)",
            "RE5 فيها Chris وقتال بأسلوب عسكري"
          ]
        },
        {
          "key": "baker-estate",
          "variant": "setting",
          "brief": "Baker Estate is a setting of Resident Evil 7: Biohazard only, among the main games (Resident Evil Wiki; second source in content-sources/video-games/resident-evil/locations.json).",
          "subject": [
            "Baker Estate",
            "عزبة بيكر",
            "بيت عائلة بيكر"
          ],
          "readings": [
            {
              "source": "Resident Evil Wiki, Fandom",
              "url": "https://residentevil.fandom.com/wiki/Baker_Estate",
              "quote": "The Baker Estate was a large property located in the parishes of Dulvey, Louisiana. Owned by the Baker family for raising cattle and keeping horses"
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Resident_Evil_7:_Biohazard",
              "quote": "explores the Baker family's abandoned rural estate in Dulvey, Louisiana, to try and save his wife Mia"
            }
          ],
          "prompt": "Baker Estate في أي جزء؟",
          "options": [
            "Resident Evil 7: Biohazard",
            "Resident Evil Village",
            "Resident Evil 4",
            "Resident Evil Requiem"
          ],
          "reasons": [
            "Village تكمّل قصة Ethan",
            "RE4 كلها ريف وبيوت قروية",
            "Requiem بعد أحداثها في أمريكا، بفندق ومصحة مهجورين"
          ]
        },
        {
          "key": "salt-mine",
          "variant": "setting",
          "brief": "Salt Mine is a setting of Resident Evil 7: Biohazard only, among the main games (Resident Evil Wiki; second source in content-sources/video-games/resident-evil/locations.json).",
          "subject": [
            "Salt Mine",
            "منجم الملح"
          ],
          "readings": [
            {
              "source": "Resident Evil Wiki, Fandom",
              "url": "https://residentevil.fandom.com/wiki/Abercrombie_Salt_Mine",
              "quote": "The Abercrombie Salt Mine, formerly known as the Patterson Mine, was a mine near the Baker Estate in South Dulvey, Louisiana."
            },
            {
              "source": "Evil Resource",
              "url": "https://www.evilresource.com/resident-evil-7/maps/salt-mine",
              "quote": "Interactive maps for Resident Evil 7 Biohazard, including the Swamp, the Salt Mine B3, the Salt Mine B2 and the Salt Mine B1."
            }
          ],
          "prompt": "Salt Mine في أي جزء؟",
          "options": [
            "Resident Evil 7: Biohazard",
            "Resident Evil Village",
            "Resident Evil 4",
            "Resident Evil 5"
          ],
          "reasons": [
            "Village فيها أماكن كثير تحت الأرض",
            "RE4 فيها منجم وعربات مناجم",
            "RE5 فيها كهوف وممرات تحت الأرض"
          ]
        },
        {
          "key": "house-beneviento",
          "variant": "setting",
          "brief": "House Beneviento is a setting of Resident Evil Village only, among the main games (Resident Evil Wiki; second source in content-sources/video-games/resident-evil/locations.json).",
          "subject": [
            "Village Lord domain",
            "House Beneviento",
            "بيت بينيفينتو",
            "منزل بينيفينتو"
          ],
          "readings": [
            {
              "source": "Resident Evil Wiki, Fandom",
              "url": "https://residentevil.fandom.com/wiki/House_Beneviento",
              "quote": "is a mansion built overlooking a waterfall in a mountainous region of Eastern Europe."
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Resident_Evil_Village",
              "quote": "rules from her mansion, House Beneviento"
            }
          ],
          "prompt": "House Beneviento في أي جزء؟",
          "options": [
            "Resident Evil Village",
            "Resident Evil 7: Biohazard",
            "Resident Evil (1996)",
            "Resident Evil 4"
          ],
          "reasons": [
            "بيت مرعب يذكّر ببيت Baker",
            "RE1 كلها داخل قصر واحد",
            "RE4 فيها ريف أوروبي وبيوت قروية"
          ]
        },
        {
          "key": "heisenbergs-factory",
          "variant": "setting",
          "brief": "Heisenberg's Factory is a setting of Resident Evil Village only, among the main games (Resident Evil Wiki; second source in content-sources/video-games/resident-evil/locations.json).",
          "subject": [
            "Village Lord domain",
            "Heisenberg's Factory",
            "مصنع هايزنبرغ"
          ],
          "readings": [
            {
              "source": "Resident Evil Wiki, Fandom",
              "url": "https://residentevil.fandom.com/wiki/Heisenberg_Factory",
              "quote": "Heisenberg's Factory was a massive complex located within an Eastern European mountain range on the outskirts of a small village."
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Resident_Evil_Village",
              "quote": "leads an army of cybernetic mutant humanoids (known as Soldats) from a contemporary factory"
            }
          ],
          "prompt": "Heisenberg's Factory في أي جزء؟",
          "options": [
            "Resident Evil Village",
            "Resident Evil 7: Biohazard",
            "Resident Evil 6",
            "Resident Evil 5"
          ],
          "reasons": [
            "RE7 قبلها مباشرة وبطلها Ethan بعد",
            "RE6 فيها منشآت ومختبرات ضخمة",
            "RE5 فيها حقول نفط ومنشآت Tricell"
          ]
        },
        {
          "key": "moreaus-reservoir",
          "variant": "setting",
          "brief": "Moreau's Reservoir is a setting of Resident Evil Village only, among the main games (Resident Evil Wiki; second source in content-sources/video-games/resident-evil/locations.json).",
          "subject": [
            "Village Lord domain",
            "Moreau's Reservoir",
            "خزان موريو",
            "سد موريو"
          ],
          "readings": [
            {
              "source": "Resident Evil Wiki, Fandom",
              "url": "https://residentevil.fandom.com/wiki/Moreau%27s_Reservoir",
              "quote": "The Reservoir is a location in Eastern Europe located close to an abandoned flooded fishing village."
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Resident_Evil_Village",
              "quote": "Salvatore Moreau, is a grotesque \"merman\" who operates from a reservoir near the village"
            }
          ],
          "prompt": "Moreau's Reservoir في أي جزء؟",
          "options": [
            "Resident Evil Village",
            "Resident Evil 7: Biohazard",
            "Resident Evil 4",
            "Resident Evil 5"
          ],
          "reasons": [
            "RE7 فيها مستنقعات Louisiana",
            "RE4 فيها بحيرة ووحش ماء (Del Lago)",
            "RE5 فيها مستنقعات"
          ]
        },
        {
          "key": "wrenwood-hotel",
          "variant": "setting",
          "brief": "Wrenwood Hotel is a setting of Resident Evil Requiem only, among the main games (Resident Evil Wiki; second source in content-sources/video-games/resident-evil/locations.json).",
          "subject": [
            "Wrenwood Hotel",
            "فندق رينوود",
            "فندق ورينوود"
          ],
          "readings": [
            {
              "source": "Resident Evil Wiki, Fandom",
              "url": "https://residentevil.fandom.com/wiki/Wrenwood_Hotel",
              "quote": "was a hotel located in Wrenwood, a city in midwestern United States."
            },
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Resident_Evil_Requiem",
              "quote": "She is assigned to inspect a victim discovered in the derelict Wrenwood Hotel, where her mother, Alyssa, was murdered"
            }
          ],
          "prompt": "Wrenwood Hotel في أي جزء؟",
          "options": [
            "Resident Evil Requiem",
            "Resident Evil 7: Biohazard",
            "Resident Evil 6",
            "Resident Evil 2"
          ],
          "reasons": [
            "RE7 فيها بيت أمريكي مهجور ومرعب",
            "RE6 فيها مدينة أمريكية (Tall Oaks) وLeon بطلها",
            "RE2 فيها Leon في مدينة أمريكية"
          ]
        },
        {
          "key": "rhodes-hill-chronic-care-center",
          "variant": "setting",
          "brief": "Rhodes Hill Chronic Care Center is a setting of Resident Evil Requiem only, among the main games (Resident Evil Wiki; second source in content-sources/video-games/resident-evil/locations.json).",
          "subject": [
            "Rhodes Hill Chronic Care Center",
            "Rhodes Hill",
            "مركز رودس هيل للرعاية المزمنة",
            "مصحة رودس هيل"
          ],
          "readings": [
            {
              "source": "Resident Evil Wiki, Fandom",
              "url": "https://residentevil.fandom.com/wiki/Rhodes_Hill_Chronic_Care_Center",
              "quote": "The Rhodes Hill Chronic Care Center is a sanatorium located in an unnamed Midwestern town in the United States."
            },
            {
              "source": "Evil Resource",
              "url": "https://www.evilresource.com/resident-evil-requiem/maps/rhodes-hill-care-center",
              "quote": "Interactive maps for Resident Evil Requiem, including the Care Center 1F, the Care Center 2F, the Care Center 3F and the Care Center Basement."
            }
          ],
          "prompt": "Rhodes Hill Chronic Care Center في أي جزء؟",
          "options": [
            "Resident Evil Requiem",
            "Resident Evil 3",
            "Resident Evil 7: Biohazard",
            "Resident Evil 0"
          ],
          "reasons": [
            "RE3 فيها مستشفى Raccoon",
            "RE7 أحداثها في ريف أمريكي (Louisiana)",
            "RE0 فيها مبنى قديم لأمبريلا قريب من Raccoon City"
          ]
        },
        {
          "key": "ark-laboratory",
          "variant": "setting",
          "brief": "ARK is a setting of Resident Evil Requiem only, among the main games (Resident Evil Wiki; second source in content-sources/video-games/resident-evil/locations.json).",
          "subject": [
            "ARK",
            "مختبر آرك",
            "آرك"
          ],
          "readings": [
            {
              "source": "Resident Evil Wiki, Fandom",
              "url": "https://residentevil.fandom.com/wiki/ARK_Laboratory",
              "quote": "ARK was formerly Oswell E. Spencer's private laboratory for the Umbrella Corporation situated beneath Raccoon City."
            },
            {
              "source": "Evil Resource",
              "url": "https://www.evilresource.com/resident-evil-requiem/maps/ark",
              "quote": "Interactive maps for Resident Evil Requiem, including the ARK (West), the ARK (East), the ARK B1, the ARK B2, the ARK B3, the ARK B4 and the ARK B5."
            }
          ],
          "prompt": "ARK في أي جزء؟",
          "options": [
            "Resident Evil Requiem",
            "Resident Evil 2",
            "Resident Evil (1996)",
            "Resident Evil – Code: Veronica"
          ],
          "reasons": [
            "RE2 فيها NEST، مختبر أمبريلا تحت Raccoon City",
            "RE1 فيها مختبر أمبريلا تحت قصر Spencer",
            "CV فيها منشأة أمبريلا سرية في القطب الجنوبي"
          ]
        }
      ]
    },
    {
      "familyKey": "which-entry",
      "name": "أي جزء هذا؟",
      "description": "لقطة من داخل ريزدنت إيفل تبيّن واجهة اللعب (HUD) أو شاشة الخسارة كما ترسمها اللعبة؛ تحديد الجزء. الجواب والخيارات من بنك أجزاء السلسلة، والمشتتات أجزاء حقيقية ثانية. الأجزاء اللي شاشتها تميّزها فقط: الأجزاء اللي تشترك في المحرك والجودة (Resident Evil 4 Remake، Resident Evil 2 Remake، Resident Evil 3 Remake، Village) ومعها RE5 وRE6. مستبعد: الأصل ضد الريميك (سؤال جودة رسوم مو واجهة)، RE7 ضد Village (واجهتين شبه فاضية)، والكلاسيكية. القنبلة (قرار المالك 2026-12-18): «هذي الواجهة من أي جزء؟»، الصورة لقطة واجهة من ملف صور يختاره المالك (content-sources/video-games/resident-evil/bomb-pictures.json)، لا من البحث، والجواب الجزء مكتوب أو منطوق بصيغة قصيرة («4»، «فور»، «ريزدنت إيفل 4»، «فيليج»، «فيلج») لأن الأصل مستبعد فما فيه لبس بين الأصل والريميك. بس الأجزاء اللي واجهتها مختلفة من نظرة. لو جزأين يتشابهون، اترك السؤال.",
      "playerSolve": "اللاعب يقرأ الشاشة (مكان الصحة والرادار والذخيرة، أو شكل شاشة الخسارة) ويعرف الجزء اللي قضى فيه ساعات. السؤال ثابت «أي جزء هذا؟»، والخيارات أسماء الأجزاء الرسمية بالإنجليزي (D-124). الصورة لقطة مختارة مثبّتة على صف البنك، لا من البحث: ممنوع شعار أو عنوان أو علامة مائية أو نص يسمّي الجزء. كل صف يحمل ادّعاءً مكتوبًا بما تعرضه الصورة ويُراجع قبل الاعتماد (D-116). جزءان بشاشة شبه متطابقة ما يجتمعان في سؤال واحد، والجزء اللي شاشته ما تتميّز ما يدخل البنك. قاعدة الاختيار: اللي يحسم الجواب لازم يكون الواجهة أو جيل الرسوم، بلا شخصية ولا زعيم ولا مكان مشهور في اللقطة (وإلا صار السؤال «مين هذي الشخصية»).",
      "modality": "image",
      "mechanicFit": {
        "marhala": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "EXCELLENT",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice",
        "match"
      ],
      "variants": [
        {
          "key": "hud",
          "name": "الواجهة",
          "brief": "لقطة لعب عادية تظهر فيها واجهة الجزء (صحة، رادار، ذخيرة) بلا قائمة ولا نص يسمّيه.",
          "prompt": "هذي الواجهة من أي جزء؟"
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
      "status": "active",
      "pausedFor": [
        "read-your-opponent"
      ],
      "evidenceType": "image",
      "imageAcquisition": "retrieve",
      "capacity": 4,
      "mechanicAngles": {
        "bomb": "تعرّف بنظرة: لقطة الواجهة، والجواب اسم الجزء بصيغة قصيرة تنكتب أو تنقال",
        "read-your-opponent": "أربعة أجزاء بنفس المحرك: الخيارات أسماء الأجزاء والفرق في شكل الواجهة (موقوفة لين يُبنى حقل صورة صف البنك)"
      }
    },
    {
      "familyKey": "vg-clue-card-open",
      "name": "عرفه من تلميح",
      "description": "بطاقة تلميح نصية سريعة بدون صورة (D-140) في القنبلة عن شخصية أو وحش أو زعيم أو مكان أو عنصر أيقوني في Resident Evil. التلميح جملة واحدة واضحة بلهجة سعودية بدون ذكر الاسم أو جزء منه، واللاعب يكتب الاسم الصحيح. مفتوحة بلا سقف ويتحقق المحرك من المعلومة عبر `fact-verify`.",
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
          "brief": "تلميح سريع عن ميزة أو قدرة أو علامة فارقة لـ شخصية أو وحش أو زعيم أو مكان أو عنصر أيقوني في Resident Evil."
        },
        {
          "key": "iconic-role-or-title",
          "name": "لقبه أو دوره المشهور",
          "brief": "لقب أو دور معروف بين اللاعبين يدل على عنصر واحد فقط في ريزدنت إيفل."
        }
      ]
    },
    {
      "familyKey": "vg-gameplay-mechanics-open",
      "name": "أسرار وميكانيكيات اللعب",
      "description": "سؤال «اقرأ خصمك» من 4 خيارات عن الأسلحة، خلط الأعشاب، الألغاز الشهيرة، الصندوق والمخزون، ونقاط ضعف الزعماء (مع تحديد الجزء الأصلي أو الريميك). يركّز على تفصيل لعب حقيقي يختبر خبرة اللاعب ويفتح نقاشًا على الطاولة (يقين 40–80%)، مع 3 خيارات غلط قريبة ومؤكدة. مفتوحة بلا سقف ويتحقق المحرك عبر `fact-verify`.",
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
          "brief": "تفصيل لعب حقيقي حول الأسلحة، خلط الأعشاب، الألغاز الشهيرة، الصندوق والمخزون، ونقاط ضعف الزعماء (مع تحديد الجزء الأصلي أو الريميك)."
        },
        {
          "key": "in-match-scenario",
          "name": "موقف داخل القيم",
          "brief": "سيناريو لعب محدد في ريزدنت إيفل والنتيجة المؤكدة التي تحصل فيه."
        }
      ]
    },
    {
      "familyKey": "vg-story-and-lore-open",
      "name": "القصة والشخصيات",
      "description": "سؤال «اقرأ خصمك» من 4 خيارات عن شركة Umbrella، كارثة راكون سيتي، ليون، كلير، جيل، كريس، أدا وونغ، ويسكر، نيمسيس، مستر إكس، الليدي ديميتريسكو، والفيروسات. أسئلة ممتعة ومفاجئة يعرفها محبّو اللعبة (ممنوع حرق ألعاب حديثة جدًا أو معلومات ويكيبيديا جافة). مفتوحة بلا سقف ويتحقق المحرك عبر `fact-verify`.",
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
          "brief": "حقيقة قصصية أو علاقة معروفة بين شخصيات في ريزدنت إيفل."
        },
        {
          "key": "iconic-moment",
          "name": "موقف ما يُنسى",
          "brief": "حدث أو تفصيل شهير في قصة أو تاريخ ريزدنت إيفل."
        }
      ]
    },
    {
      "familyKey": "vg-which-one-open",
      "name": "مين فيهم؟",
      "description": "سؤال «اقرأ خصمك» يعرض 4 شخصيات أو زعماء أو فيروسات أو أجزاء من Resident Evil، وواحد فقط منها تنطبق عليه المعلومة أو السبق أو الاستثناء المذكور في السؤال. الخيارات متقاربة ومقنعة، ويتحقق المحرك عبر `fact-verify`. السؤال جملة وحدة مباشرة من 9 كلمات بالكثير، بدون قصة ولا مقدمة. السؤال عن لحظة لعب عاشها اللاعب، مو تاريخ إصدار ولا كواليس.",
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
          "brief": "4 خيارات من ريزدنت إيفل وواحد فقط تنطبق عليه الصفة أو السبق المذكور."
        },
        {
          "key": "odd-one-out",
          "name": "المختلف بينهم",
          "brief": "4 عناصر من ريزدنت إيفل ثلاثة منها تشترك في قاعدة واضحة وواحد فقط يختلف."
        }
      ]
    },
    {
      "familyKey": "vg-myth-or-fact-open",
      "name": "خرافة وإلا حقيقة",
      "description": "سؤال «اقرأ خصمك» من 4 خيارات يصحّح معلومة شائعة أو يكشف حقيقة غير متوقعة بين لاعبي ريزدنت إيفل (كواليس تطوير، قاعدة لعب، أو تفصيل مخفي)، ويتحقق المحرك عبر `fact-verify`. السؤال جملة وحدة مباشرة من 9 كلمات بالكثير، بدون قصة ولا مقدمة. السؤال عن لحظة لعب عاشها اللاعب، مو كواليس التطوير.",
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
          "brief": "حقيقة مفاجئة أو تصحيح اعتقاد شائع في ريزدنت إيفل."
        }
      ]
    },
    {
      "familyKey": "vg-world-numbers-open",
      "name": "أرقام من عالم اللعبة",
      "description": "سؤال «مين أقرب» مفتوح بمؤشّر رقمي عن سنة أحداث جزء محدد، عدد الأجزاء الرئيسية، عدد الميداليات/المفاتيح في لغز شهير، أو عدد خانات/طلقات ثابتة في جزء محدد. يُثبَّت الجزء أو الإصدار داخل السؤال لتجنّب تغيّر الأرقام مع التحديثات، ويتحقق المحرك عبر `fact-verify`.",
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
          "brief": "عدد ثابت وموثّق في جزء محدد من ريزدنت إيفل (شخصيات، خرائط، مهام، زعماء، أو عناصر)."
        },
        {
          "key": "release-or-milestone",
          "name": "سنة أو محطة تاريخية",
          "brief": "سنة إصدار أو مدة تاريخية ثابتة في سلسلة ريزدنت إيفل."
        }
      ]
    },
    {
      "familyKey": "vg-record-stats-open",
      "name": "أرقام ومواصفات اللعب",
      "description": "سؤال «مين أقرب» مفتوح بمؤشّر رقمي عن أرقام لعب ثابتة ومشهورة في ريزدنت إيفل (مثل نقاط أو تكلفة أو وقت أو مستوى أو سعة في جزء/طور محدد بوضوح). يتحقق المحرك عبر `fact-verify`.",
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
          "brief": "قيمة لعب ثابتة ومعلومة في جزء وإصدار محددين من ريزدنت إيفل."
        }
      ]
    }
  ]
}
```
