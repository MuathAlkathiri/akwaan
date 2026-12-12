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

هذه العوائل والزوايا من تصميم عوائل فيديو قيمز المعتمد بتاريخ 2026-12-02. كل عائلة هنا ملك لهذا السكوب؛ المشتركة مكررة في سكوباتها المقصودة. `status: paused` يعني أن زاوية الوسائط معتمدة تصميميًا وتنتظر أصلًا مرخّصًا ومسار عرض صالحًا، ولا تُعرض للمولد حاليًا. عوائل الأرقام غير المعلّقة مؤهلة لمين أقرب بعد تثبيت الجزء/الإصدار والتوثيق. لا توجد عوائل اقرأ خصمك معتمدة في هذا التصميم.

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
      "description": "صور المكونات؛ ما الناتج من دمجها في الجزء المحدد؟؛ الناتج ظاهر ومكوّن واحد مخفي؛ تحديد المكوّن الناقص؛ تحديد كمية الموارد المطلوبة لصناعة ذخيرة/أداة بوصفة محددة؛ ثلاث وصفات مصورة؛ واحدة صحيحة فقط بحسب الجزء/الإصدار",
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
      "description": "ملف من ثلاث خانات قصيرة وصورة/اسم محجوب؛ تحديد الشخصية أو الـB.O.W.",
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
      "description": "لغز رموز/قطع حقيقي من جزء مسمّى من ريزدنت إيفل (ميداليات، أحجار، رؤوس تماثيل، سيوف جداريات، قوارير وكرات شعارات اللوردات)؛ اختيار القطعة اللي تكمّل اللغز من أربع قطع تعرضها اللعبة نفسها. السؤال والخيارات من bank بالحرف، ممنوع أي لغز مو في البنك.",
      "playerSolve": "يتذكر اللغز في الجزء المذكور ويربط الخانة الناقصة بالقطعة الصح بين قطع اللعبة نفسها.",
      "modality": "image",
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
      "pausedReason": "دفعة staging 6b133b1d (2026-12-05، اقرأ خصمك): الموديل اخترع 20 لغز رموز مجردًا بلا لغز حقيقي. البيانات وصلت (2026-12-12): 10 ألغاز حقيقية موثّقة بمصدرين في bank من content-sources/video-games/resident-evil/symbol-puzzles.json. تبقى مركونة حتى دفعة تجريبية مراجَعة؛ الصورة retrieve وقد تُظهر الجواب.",
      "evidenceType": "image",
      "imageAcquisition": "retrieve",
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
      "status": "active",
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
      "description": "تُعرض لقطة أصلية من ريزدنت إيفل فيها الشخصية أو العنصر المطلوب بالألوان 3 ثوانٍ ثم تتحول أبيض وأسود، ويختار اللاعبون درجة لون قطعة واضحة ومشبّعة على دائرة الألوان 0..360°. القطعة لون ثابت ومعروف (مثل الأعشاب الخضراء والحمراء والزرقاء، أو شعار Umbrella الأحمر). ممنوع الأسود والأبيض والرمادي والبني الباهت، وممنوع ذكر اسم اللون في السؤال. الصورة يجيبها المحرك، لا رسمة ولا جسم عام (بالون أو هدية أو مظلة)، والسؤال يسمّي القطعة في الصورة مثل «تذكّر لون بدلة هذا البطل». المحرك يقيس درجة اللون من الصورة المجلوبة (D-134، مثل الأنمي).",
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
      "description": "أغراض الشنطة وأسلحتها في ريزدنت إيفل من القائمة الموثّقة لكل جزء (Evil Resource، نفس مصدر الوصفات D-137). في القنبلة: صورة الغرض أو السلاح كما في شاشة الشنطة، والجواب اسمه بنظرة. في اقرأ خصمك: اسم الغرض مكتوب، والسؤال وش يسوي في جزء محدد.",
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
      "status": "paused",
      "pausedReason": "مقترح 2026-12-12 (docs/content/scopes/video-games/LOCKED_CHALLENGES_DESIGN.md): بانتظار موافقة المالك. تحتاج قائمة أغراض وأسلحة موثّقة لكل جزء من Evil Resource (الاسم، الأيقونة، التأثير).",
      "evidenceType": "image",
      "imageAcquisition": "retrieve",
      "mechanicAngles": {
        "bomb": "تعرّف بنظرة: صورة الغرض أو السلاح، والجواب اسمه",
        "read-your-opponent": "معرفة الاستعمال: الغرض مكتوب باسمه، والسؤال وش يسوي، والخيارات تأثيرات أغراض ثانية"
      },
      "capacity": 80
    },
    {
      "familyKey": "where-it-happens",
      "name": "وين صارت؟",
      "description": "مكان من ريزدنت إيفل مكتوب باسمه (جزيرة، مدينة، قرية، منشأة)؛ تحديد الجزء اللي تدور أحداثه فيه.",
      "playerSolve": "اسم المكان بالإنجليزي كما في اللعبة (D-124)، والسؤال «<المكان> في أي جزء؟». الخيارات أربعة أجزاء أساسية بأسمائها الإنجليزية الرسمية، وكلها من نفس الحقبة أو قريبة منها. ممنوع الأماكن اللي يعرفها كل أحد (Raccoon City، Spencer Mansion)، وممنوع مكان يتكرر في أكثر من جزء (RPD في 2 و3) إلا إذا السؤال يقول «أول ظهور». الأماكن من صفحات الأماكن في ويكي السلسلة لكل جزء، لا من الذاكرة (D-006).",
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
      "status": "paused",
      "pausedReason": "مقترح 2026-12-12 (docs/content/scopes/video-games/LOCKED_CHALLENGES_DESIGN.md): بانتظار موافقة المالك. تحتاج قائمة أماكن موثّقة لكل جزء من ويكي السلسلة.",
      "evidenceType": "none",
      "capacity": 40
    },
    {
      "familyKey": "which-entry",
      "name": "أي جزء هذا؟",
      "description": "لقطة من داخل ريزدنت إيفل تبيّن واجهة اللعب (HUD) أو شاشة الخسارة كما ترسمها اللعبة؛ تحديد الجزء. الجواب والخيارات من بنك أجزاء السلسلة، والمشتتات أجزاء حقيقية ثانية. الأجزاء اللي شاشتها تميّزها فقط: الأجزاء اللي تشترك في المحرك والجودة (Resident Evil 4 Remake، Resident Evil 2 Remake، Resident Evil 3 Remake، Village) ومعها RE5 وRE6. مستبعد: الأصل ضد الريميك (سؤال جودة رسوم مو واجهة)، RE7 ضد Village (واجهتين شبه فاضية)، والكلاسيكية.",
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
      "capacity": 8
    }
  ]
}
```
