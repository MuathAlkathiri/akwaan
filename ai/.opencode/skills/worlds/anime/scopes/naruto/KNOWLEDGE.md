# Scope Knowledge Profile: naruto

## Identity / Boundaries
- Scope `anime.naruto` covers the canonical anime continuity of *Naruto* (Part I) and *Naruto Shippuden* (through episode 500, D-110 — strictly adapted canon anime only).
- **Strictly excluded:** *Boruto: Naruto Next Generations* / *Two Blue Vortex* (next-gen characters, Ōtsutsuki sequel lore, Boruto-era titles), non-canon TV filler arcs (Land of Tea, Bikōchū, Curry of Life, Sora/Twelve Guardian Ninja, Three-Tails Guren filler, Six-Tails Utakata filler, Chikara, Infinite Tsukuyomi dream fillers, etc.), non-canon movie plots, video games, and unadapted novel-only details.
- Single-anime scope: never ask which anime a character belongs to or mix in characters from other anime worlds.

## Experience-Native Knowledge
- What real *Naruto* fans carry in memory from watching the anime: iconic epithets (`وميض كونوها الأصفر`, `شيطان الضباب المخفي`, `الناب الأبيض لكونوها`, `الوحش بلا ذيل`), signature jutsu & Kekkei Genkai, Akatsuki pairs & rings, Hokage & Five Kage lineages, Legendary Sannin, Seven Ninja Swordsmen of the Mist, major shinobi clans (Uchiha, Hyuga, Nara, Senju, Uzumaki, Aburame), Chunin Exams, Pain's Assault, Fourth Great Ninja War, and unforgettable quotes.

## Strong Content Territories
- **Bomb (`character-frame`):** Clean, iconic adapted anime frames of memorable characters across Part I and Shippuden (Konoha 11, Hokage, Sannin, Akatsuki, Five Kage, Jinchūriki, Seven Swordsmen).
- **RYO (`read-your-opponent`):** Signature & forbidden jutsu (`jutsu-owner`), iconic epithets (`epithet-to-character`), single-speaker quotes (`quote-speaker`), named blades & ninja tools (`weapon-or-relic`), shinobi mentor lineages (`mentor-student`), teams/organizations (`faction-member`) cleanly split from clans (`clan-member`, D-114), name fragments/aliases (`name-fragment`), Kage & shinobi ranks (`rank-or-tier`), odd-one-out (`odd-one-out`), and 4-option chronological debut order (`first-appearance-order`).
- **Combo (`combo` — Character Autocomplete):** Uses the Scope's character-name autocomplete library (`/admin/answer-aliases`). Every active Combo question MUST resolve to a **single canonical character name** (`epithet-to-character`, `quote-speaker`, `weapon-or-relic`, `mentor-student` [no `inherited-style`], `rank-or-tier` [`top`/`unique` single seat holders only], `character-frame`, `jutsu-owner` [no `clan`]). Non-character families (`faction-member`, `name-fragment`, `clan-member`) are paused for `combo` only (`pausedFor: ["combo"]`) while remaining active for RYO.
- **Closest (`closest`):** Timeline placement between two wide anchors (`order-position` via `between-anchors`), verified non-trivial canon scale numbers ≥ 15 (`anime-estimation` via `numeric-references`), `character-colour-recall` (`colour-hue`), and `voice-mimic`.

## Weak / Boring Territories
- *Boruto* era characters, events, or Hokage Naruto era details.
- Filler-arc villains/events, exact episode/chapter numbers, TV broadcast dates, and Databook ages/heights/blood types.
- Obvious giveaways (e.g., "Who taught Naruto Rasengan?", "Which group wears black cloaks with red clouds?", "3 Hyugas + Sasuke").

## Evidence Opportunities
- **Primary image source:** Brave-first anime screenshots + `naruto.fandom.com` via `pictureSubject` (`realm: "in-anime"`, `fandomWiki: "naruto"`).
- **Strictly blocked visuals:** cosplayers, Databook stat hexagon charts, isolated kanji symbols, fan art, manga panels, and subtitled or watermarked frames.
- **Fact verification:** Keep `factualClaims` concise, concrete, and written in clean English (e.g., `"Shisui Uchiha is the original owner of the Mangekyo Sharingan genjutsu Kotoamatsukami."`) so Narutopedia verification resolves unambiguously.

## Terminology / Aliases
- Use natural, conversational Saudi Arabic phrasing (D-001 / D-124) — avoid textbook MSA stiffness or awkward literal translations.
- Stick to established Arabic *Naruto* fandom spellings — **never truncate final letters:**
  - **Kage titles:** `هوكاجي`، `كازيكاجي`، `ميزوكاجي`، `رايكاجي`، `تسوتشيكاجي` (ممنوع `كاج` أو `ميزوكاج` أو `رايكاج`).
  - **Key characters:** `ناروتو`، `ساسكي` (لا `ساسوكي`)، `ساكورا`، `كاكاشي`، `إيتاشي`، `جيرايا`، `تسونادي` (لا `تسوناد`)، `أوروتشيمارو`، `غارا`، `ميناتو`، `هاشيراما`، `توبيراما`، `هيروزين`، `مادارا`، `أوبيتو`، `ناغاتو`، `باين`، `كونان`، `كيسامي` (لا `كيساميه`)، `زابوزا`، `ديدارا`، `ساسوري`، `هيدان`، `كاكوزو`، `شيكامارو`، `نيجي`، `روك لي`، `مايت غاي`، `كيلر بي`، `دانزو`.
  - **Core terms:** `الأكاتسكي`، `السانين الأسطوريون`، `الشارينغان`، `البياكوغان`، `الرينيغان`، `الجينشوريكي`، `جينين`، `تشونين`، `جونين`، `أنبو`، `الجذور (Root)`.

## Ambiguity Traps
- **Changing titles & teams:** Kage seats, Sasuke's teams (Team 7 → Sound/Orochimaru → Hebi/Taka), and Akatsuki rosters change over time — **always pin the era or seat number** (e.g., `في الجزء الأول`، `في بداية شيبودن`، `الهوكاجي الثالث`).
- **Transferred weapons:** Always pin the era for `ساميهادا` (كيسامي ← كيلر بي)، `كوبيكيريبوتشو` (زابوزا ← سويغيتسو ← كاكاشي)، `غونباي` (مادارا ← أوبيتو)، `شفرات أسوما` (أسوما ← شيكامارو). Never confuse Orochimaru's Sword of Kusanagi with Sasuke's sword, and never describe Gaara's sand gourd as wooden.
- **Shared jutsu, summons, epithets & quotes:** Never treat shared abilities as single-owner without specifying the inventor or exclusive feat: `الراسينغان`، `التشيدوري`، `شيكي فوجين` (ميناتو/هيروزين/أوروتشيمارو)، `إيدو تينسي` (اخترعها توبيراما واستخدمها أوروتشيمارو وكابوتو)، `استدعاء الثعابين` (أوروتشيمارو/كابوتو/ساسكي)، `استدعاء الضفادع`، `كاتسويو` (تسونادي/ساكورا)، `كاموي` (أوبيتو/كاكاشي)، لقب `إله الشينوبي` (هاشيراما وهيروزين)، وجملة «من يتخلى عن رفاقه أسوأ من الحثالة» (أوبيتو ثم كاكاشي).
- **Deaths & Edo Tensei:** Never confuse temporary Edo Tensei revivals with surviving characters, and never claim canonically dead characters survived (e.g., **كونان قُتلت على يد أوبيتو قبل الحرب الرابعة**، ونيجي وجيرايا وإيتاشي وأسوما ماتوا).
- **Exact names:** `رباعي الصوت` (Sound Four — not Sound Five); Zabuza's epithet is `شيطان الضباب المخفي` (not `الدامي`); Rock Lee opens up to the **6th** Gate in *Naruto/Shippuden* (Might Guy opens all 8).

## Scope-Specific Taste
- Every question should feel like a genuine *Naruto* fandom moment — clever, fair, and immediately grounded in *Naruto* / *Shippuden* canon anime.
- **RYO (D-043):** Always strictly 4 plausible, same-tier options with one indisputable answer and healthy 40–80% uncertainty (no giveaways and no cross-tier distractors).
- **Combo (Character Autocomplete):** Every answer must be one indisputable canonical character name matching the character library (no clan/team/organization/jutsu/rank names or name fragments).
- **Bomb:** Clean, recognizable anime frames with zero cosplayers, zero Databook charts, and zero embedded text.

### Legacy Taxonomy Data:
# Naruto Knowledge

## Identity and Vocabulary

Key sets include shinobi villages, clans, teams, ranks, chakra natures, jutsu,
dōjutsu, summons, tailed beasts, organizations, weapons, locations, wars, and arcs.

## Safe Entity Sets

Use established characters beyond only the central protagonist, village and
clan symbols, team membership at named eras, recognizable abilities, tools,
locations, and consequential events.

## Stable Classifications

Village origin, clan, chakra nature, team assignment, organization membership,
ability class, and weapon type are usable when time-dependent changes are stated.

## Media Anchors

Village emblems, headbands, weapons, hand signs, distinctive environments,
ability effects, voices, and event frames. Avoid frames whose subtitles or HUD
labels expose the result.

## Ambiguity and Sources

Aliases, transliteration, filler continuity, temporary teams, reincarnation,
forms, and identity reveals need explicit boundaries. Prefer official episode
material and licensed guides; retain Arabic and romanized accepted forms.

---

## Mechanic Compatibility Matrix

| # | Family Slug | Arabic Name | الكومبو | RYO | Bomb | Closest | Primary Media | Typical Phone Interaction |
|---|---|---|:---:|:---:|:---:|:---:|---|---|
| 1 | `epithet-to-character` | اللقب للشخصية | **EXCELLENT** | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Multiple Choice (4 options) · الكومبو: Match (typed or spoken) |
| 2 | `technique-owner` | صاحب التقنية | **EXCELLENT** | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Multiple Choice (4 options) · الكومبو: Match (typed or spoken) |
| 3 | `quote-speaker` | من قال هذي الجملة | **EXCELLENT** | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Multiple Choice (4 options) · الكومبو: Match (typed or spoken) |
| 4 | `weapon-or-relic` | السلاح وصاحبه | **EXCELLENT** | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Multiple Choice (4 options) · الكومبو: Match (typed or spoken) |
| 5 | `mentor-student` | من علّم من | **GOOD** | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Multiple Choice (4 options) · الكومبو: Match (typed or spoken) |
| 6 | `faction-member` | الانتماء | **EXCELLENT** | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Multiple Choice (4 options) · الكومبو: موقوفة (جوابها منظمة/فريق لا شخصية) |
| 7 | `name-fragment` | إكمال الاسم (موقوفة) | **EXCELLENT** | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Multiple Choice (4 options) · الكومبو: موقوفة (جوابها جزء اسم لا شخصية) |
| 8 | `character-to-work` | الشخصية لأي عمل | **EXCELLENT** | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Multiple Choice (4 options) · الكومبو: Match (typed or spoken) |
| 9 | `odd-one-out` | الشاذ من أربعة | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Multiple Choice (4 options) |
| 10 | `rank-or-tier` | الرتبة أو الدرجة | **EXCELLENT** | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Multiple Choice (4 options) · الكومبو: Match (typed or spoken) |
| 11 | `first-appearance-order` | أيهم ظهر أولًا | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Multiple Choice (4 options) |
| 12 | `character-frame` | مين هذي الشخصية؟ | **GOOD** | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | Photo | Match (typed) |
| 13 | `scene-recall` | وش هذا المشهد؟ | **GOOD** | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | Image | Bomb: Match (typed or spoken) |
| 14 | `card-quote` | بطاقة الجملة | **EXCELLENT** | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | Composed picture | Bomb: Match (typed or spoken) |
| 15 | `card-technique` | بطاقة التقنية | **EXCELLENT** | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | Composed picture | Bomb: Match (typed or spoken) |
| 16 | `card-epithet` | بطاقة اللقب | **EXCELLENT** | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | Composed picture | Bomb: Match (typed or spoken) |
| 17 | `character-age` | عمر الشخصية | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Text only | 1D Numeric Slider |
| 18 | `count-in-world` | كم عددهم | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Text only | 1D Numeric Slider |
| 19 | `power-number` | رقم من العالم | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Text only | 1D Numeric Slider |
| 20 | `size-or-height` | الحجم أو الطول | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Text only | 1D Numeric Slider |
| 21 | `release-year` | سنة الصدور | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Text only | 1D Numeric Slider |
| 22 | `order-position` | موضعه في التسلسل (موقوفة) | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Text only | 1D Slider (Between Anchors) |
| 23 | `jutsu-owner` | الجيتسو وصاحبه | **EXCELLENT** | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Multiple Choice (4 options) · الكومبو: Match (typed or spoken) |
| 24 | `village-symbol` | رمز القرية | **EXCELLENT** | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Multiple Choice (4 options) · الكومبو: Match (typed or spoken) |
| 25 | `hokage-order` | ترتيب الهوكاجي | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Text only | 1D Numeric Slider |
| 26 | `clan-member` | العشيرة (موقوفة) | **EXCELLENT** | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Multiple Choice (4 options) · الكومبو: موقوفة (جوابها عشيرة لا شخصية) |
| 27 | `anime-estimation` | تقديرات من عالم الأنمي (موقوفة) | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Text only | 1D Numeric Slider |
| 28 | `character-colour-recall` | تذكّر اللون | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Image | 1D Colour Slider |
| 29 | `voice-mimic` | تقليد الصوت | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Audio | Voice Recording (AI Similarity 0–100%) |
| 30 | `episode-number` | في أي حلقة؟ | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Text only | 1D Numeric Slider |
| 31 | `character-height` | كم طوله؟ | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Text only | 1D Numeric Slider |
| 32 | `whose-eyes` | عيون مين؟ | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | Photo | Match (typed) |
| 33 | `fight-length` | كم حلقة طوّل القتال؟ | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Text only | 1D Numeric Slider |
| 34 | `opening-views` | كم مشاهدة للأوبننق؟ | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Audio | 1D Numeric Slider |
| 35 | `hair-colour` | وش لون شعره؟ | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | Photo | Match (typed) |
| 36 | `technique-name` | وش اسم الحركة؟ | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | Photo | Match (typed) |
| 37 | `whose-symbol` | شعار مين؟ | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | Photo | Match (typed) |
| 38 | `what-is-this` | وش اسم هذا؟ | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | Photo | Match (typed) |
| 39 | `missing-part` | وش الناقص؟ (موقوفة) | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | Photo | Match (typed) |

---

## Machine-Readable Family Catalog

الكتلة أدناه هي الصورة المهيكلة لعوائل هذا السكوب. أعمدتها الأربعة هي لوح العالم كما يحدده §3.1 من الرودماب: توقيع الأنمي «الكومبو» مع النواة المشتركة — اقرأ خصمك ومين أقرب والقنبلة. الكومبو يعتمد مكتبة الإكمال التلقائي لأسماء الشخصيات (`/admin/answer-aliases`) ويحمل درجة صعوبته على السؤال نفسه (1–4)، فالعائلة النشطة له يجب أن يكون جوابها دائمًا اسم شخصية واحدًا معتمدًا في المكتبة. والقنبلة تفرض صورة واحدة ونصًّا مجرّدًا: الصورة هي السؤال.

```akwaan-families
{
  "version": 1,
  "scope": "anime.naruto",
  "audioSource": "game-youtube",
  "pictureSubject": {
    "realm": "in-anime",
    "title": "Naruto",
    "titleAr": "ناروتو",
    "fandomWiki": "naruto",
    "example": "Minato Namikaze, Naruto",
    "realWorldExample": "Minato Namikaze cosplayer or stat hexagon chart"
  },
  "families": [
    {
      "familyKey": "epithet-to-character",
      "name": "اللقب للشخصية",
      "description": "لقب شهير اشتهرت به شخصية واحدة في أنمي ناروتو أو شيبودن الكنسي (بصياغة سعودية طبيعية، وأربعة خيارات متقاربة في اقرأ خصمك بدون تلميحات مزدوجة وبدون ألقاب مشتركة مثل «إله الشينوبي» وبدون بوروتو أو الفيلر). في الكومبو الجواب دائمًا اسم شخصية معتمد في مكتبة الإكمال التلقائي.",
      "playerSolve": "الألقاب في عالم الشينوبي تعكس السرعة أو العنصر أو السمعة الحربية؛ اربط اللقب بصاحبه وميّزه بين أقرانه.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "combo": "EXCELLENT",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice",
        "match"
      ],
      "variants": [
        {
          "key": "hero",
          "name": "بطل أو حليف",
          "brief": "لقب معروف لبطل أو حليف من كونوها والقرى الحليفة (مثل «وميض كونوها الأصفر» لميناتو، «الوحش الأخضر النبيل» لمايت غاي، «شيسوي المتنقل») مع 4 خيارات من نفس الفئة وبعيدًا عن التلميحات المزدوجة المكشوفة"
        },
        {
          "key": "villain",
          "name": "خصم",
          "brief": "لقب خصم أو عضو أكاتسكي أو سياف ضباب بالصياغة الدقيقة (مثل «شيطان الضباب المخفي» لزابوزا — لا الدامي، «الوحش بلا ذيل» لكيسامي، «ساسوري الرمل الأحمر») مع 4 شخصيات متكافئة"
        },
        {
          "key": "mentor",
          "name": "معلّم أو أسطورة",
          "brief": "لقب معلّم أو أسطورة شينوبي حصرية لشخص واحد (مثل «الناب الأبيض لكونوها» لساكومو هاتاكي، «ناسك الضفادع» لجيرايا، «هانزو السمندر» — تجنّب «إله الشينوبي» لازدواجيته بين هاشيراما وهيروزين)"
        },
        {
          "key": "side",
          "name": "شخصية ثانوية",
          "brief": "لقب موثّق لشخصية جانبية معروفة لدى متابعي ناروتو وشيبودن (مثل «البروفيسور» لهيروزين، «أونوكي ذو الميزانين»، «الهابانيرو القرمزية» لكوشينا، «المجيء الثاني للشيطان» لمانغيتسو هوزوكي) بـ 4 خيارات من نفس الطبقة"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "technique-owner",
      "name": "صاحب التقنية",
      "status": "paused",
      "pausedReason": "مكرّرة مع jutsu-owner في سكوب ناروتو (D-114).",
      "description": "اسم تقنية أو قدرة، واللاعب يسمّي صاحبها.",
      "playerSolve": "التقنية تحمل أسلوب صاحبها؛ ابدأ من العنصر فيها.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "combo": "EXCELLENT",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice",
        "match"
      ],
      "variants": [
        {
          "key": "signature",
          "name": "التقنية الأشهر",
          "brief": "تقنية ارتبطت بشخصية"
        },
        {
          "key": "rare",
          "name": "تقنية نادرة",
          "brief": "تقنية ظهرت قليلًا"
        },
        {
          "key": "shared",
          "name": "تقنية مشتركة",
          "brief": "تقنية يعرفها أكثر من واحد"
        },
        {
          "key": "final",
          "name": "التقنية الأخيرة",
          "brief": "تقنية في مواجهة حاسمة"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "quote-speaker",
      "name": "من قال هذي الجملة",
      "description": "جملة أيقونية قالها شخص واحد بعينه في أنمي ناروتو أو شيبودن الكنسي (بصياغة عربية دقيقة ومألوفة للمتابعين، و4 خيارات متقاربة بدون جمل ردّدها أكثر من شخص مثل جملة «من يتخلى عن رفاقه أسوأ من الحثالة» المشتركة بين أوبيتو وكاكاشي). في الكومبو الجواب دائمًا اسم الشخصية القائل من مكتبة الإكمال التلقائي. بس الجمل اللي يعرفها أي متابع للأنمي، حتى اللي ما حفظ الحلقات. لو الجملة تحتاج تتذكر مشهد بعينه، اتركها.",
      "playerSolve": "نبرة الجملة وفلسفة صاحبها وموقفها العاطفي تدل على قائلها فورًا.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "combo": "EXCELLENT",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice",
        "match"
      ],
      "variants": [
        {
          "key": "oath",
          "name": "قسَم أو مبدأ",
          "brief": "جملة عهد أو مبدأ شخصي حصرية لقائل واحد في الأنمي (مثل مبدأ روك لي في العمل الجاد، أو قسم غارا بعد تغيّره، أو عهد تسونادي/ناروتو) بـ 4 خيارات plausible"
        },
        {
          "key": "farewell",
          "name": "وداع أو لحظة مؤثرة",
          "brief": "جملة في لحظة فراق أو تضحية شهيرة (مثل «آسف يا ساسكي... ربما في المرة القادمة» لإيتاشي، أو «حكاية جيرايا الشجاع... الآن ستنتهي» لجيرايا، أو وداع كوشينا/ميناتو) بلا تلميح يفضح الجواب"
        },
        {
          "key": "challenge",
          "name": "تحدٍّ أو خطاب معركة",
          "brief": "جملة تحدٍّ أو فلسفة شهيرة في مواجهة (مثل «اشعر بالألم... اعرف الألم» لباين، أو «استيقظ على الواقع!» لمادارا، أو خطاب هاكو عن حماية الأعزاء) بـ 4 خيارات من نفس الوزن"
        },
        {
          "key": "meme",
          "name": "جملة متداولة",
          "brief": "جملة أيقونية متداولة بين جمهور ناروتو (مثل «الفن انفجار!» لديدارا، أو «مزعج!» لشيكامارو، أو «هذا شبابك المشتعل!» لغاي) حصرية لقائل واحد"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "weapon-or-relic",
      "name": "السلاح وصاحبه",
      "description": "سلاح مسمّى أو أداة نينجا شهيرة في أنمي ناروتو أو شيبودن الكنسي، واللاعب يحدد صاحبها (مع إلزام تثبيت الحقبة للأسلحة المنقولة مثل ساميهادا وكوبيكيريبوتشو وغونباي وشفرات أسوما، ومنع الخلط بين سيف كوساناغي لأوروتشيمارو وسيف ساسكي، و4 خيارات متقاربة). في الكومبو الجواب دائمًا اسم الشخصية صاحب السلاح (لا اسم السلاح) من مكتبة الإكمال التلقائي.",
      "playerSolve": "الأسلحة المسمّاة وسيوف الضباب السبعة وأدوات القتال ترتبط مباشرة بأسلوب صاحبها وحقبته.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "combo": "EXCELLENT",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice",
        "match"
      ],
      "variants": [
        {
          "key": "blade",
          "name": "سيف",
          "brief": "سيف معروف من سيوف الضباب السبعة أو غيرها (مثل نويباري لكوشيمارو، شيبوكي لجينباتشي، هيراميكاري لتشوجورو في شيبودن) أو سيف منقول مع تثبيت الحقبة بوضوح و4 خيارات متكافئة"
        },
        {
          "key": "relic",
          "name": "أداة نينجا خاصة",
          "brief": "أداة قتالية مميّزة لشخصية واحدة (مثل منجل هيدان ذي الشفرات الثلاث، مروحة تيماري العملاقة، كوناي الرعد الطائر الثلاثي لميناتو، دمية الكازيكاجي الثالث لساسوري — وتذكّر أن جرة غارا من رمل لا خشب) بـ 4 خيارات متقاربة"
        },
        {
          "key": "named",
          "name": "سلاح له اسم",
          "brief": "سلاح يُعرف باسمه الخاص في الأنمي (مثل ساميهادا في بداية شيبودن لكيسامي، كوبيكيريبوتشو في أرض الأمواج لزابوزا، غونباي في زمن مادارا) مع تثبيت الحقبة و4 خيارات من نفس الفئة"
        },
        {
          "key": "inherited",
          "name": "سلاح موروث أو منقول",
          "brief": "سلاح انتقل بين شخصيتين في القصة (مثل ساميهادا من كيسامي لكيلر بي، كوبيكيريبوتشو من زابوزا لسويغيتسو ثم كاكاشي، غونباي من مادارا لأوبيتو، شفرات أسوما لشيكامارو — مع تحديد الحقبة بدقة وتجنّب التباس كوساناغي)"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "mentor-student",
      "name": "من علّم من",
      "description": "علاقة تدريب أو تعليم واضحة ومباشرة في أنمي ناروتو أو شيبودن الكنسي (سلاسل المعلّمين، الفرق المرقّمة، وتدريبات شيبودن الخاصة)، بـ 4 خيارات متقاربة وإجابة واحدة حاسمة وبعيدًا عن البديهيات المكشوفة (مثل «من علّم ناروتو الراسينغان؟»). في الكومبو يُسأل دائمًا عن اسم شخصية واحد معتمد في مكتبة الإكمال التلقائي مع تثبيت العلاقة حتى لا يتعدد التلاميذ.",
      "playerSolve": "تتبّع شجرة المعلّمين والتلاميذ في كونوها وتدريبات شيبودن الخاصة للوصول للطرف الصحيح.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "combo": "GOOD",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice",
        "match"
      ],
      "variants": [
        {
          "key": "teacher",
          "name": "المعلّم",
          "brief": "من درّب شخصية معيّنة على مهارة أو في مرحلة محددة (مثل كيلر بي لناروتو في جزيرة السلحفاة، فوكاساكو في جبل ميوبوكو، هيروزين للسانين، كوريناي للفريق الثامن، أسوما للفريق العاشر) بعيدًا عن البديهيات"
        },
        {
          "key": "student",
          "name": "التلميذ",
          "brief": "شخصية تدرّبت على يد معلّم معروف (مثل شيزوني لدى تسونادي، ميناتو لدى جيرايا، كاكاشي وأوبيتو ورين لدى ميناتو، ناغاتو وياهيكو وكونان لدى جيرايا) مع ضمان إجابة صحيحة واحدة فقط"
        },
        {
          "key": "rival-pair",
          "name": "رفيقا تدريب",
          "brief": "شخصية شاركت أخرى نفس المعلّم أو الفريق التدريبي (مثل أوبيتو ورين مع كاكاشي، أو تشوجي وإينو مع شيكامارو، أو ياهيكو وكونان مع ناغاتو) بـ 4 خيارات متكافئة"
        },
        {
          "key": "inherited-style",
          "name": "أسلوب موروث",
          "brief": "أسلوب قتال أو مهارة انتقلت بالتعليم المباشر (مثل ختم القوة المئوية من تسونادي لساكورا، تايجيتسو البوابات من مايت داي لمايت غاي، طور الناسك في ميوبوكو) بعيدًا عن بديهية التشيدوري والراسينغان",
          "pausedFor": [
            "combo"
          ],
          "pausedReason": "في الكومبو الإجابات المعتمدة أسماء شخصيات فقط (مكتبة الإكمال التلقائي)؛ هذا الفرع يميل لأسماء أساليب وتقنيات ويبقى نشطًا في اقرأ خصمك."
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "faction-member",
      "name": "الانتماء",
      "pausedFor": [
        "combo"
      ],
      "pausedReason": "جوابها الطبيعي اسم منظمة أو فرقة أو فريق وليس اسم شخصية؛ تُوقف في الكومبو التزامًا بمكتبة الإكمال التلقائي لأسماء الشخصيات وتبقى نشطة في اقرأ خصمك.",
      "description": "انتماء شخصية لفريق أو تنظيم أو وحدة رسمية في أنمي ناروتو أو شيبودن الكنسي (الأكاتسكي، فرقة الجذور Root، الأنبو، رباعي الصوت Sound Four، سيافو الضباب السبعة، فرق كونوها وتاكا/هيبي، فرق التحالف الشينوبي) مع تثبيت الحقبة و4 خيارات متقاربة — العشائر مكانها عائلة clan-member فقط (D-114)، وممنوع البديهيات المكشوفة مثل «عباءات سوداء عليها سحب حمراء».",
      "playerSolve": "اربط الشخصية بفريقها أو تنظيمها الرسمي وتثبّت من الحقبة إن كانت انتقلت أو انشقت.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "combo": "EXCELLENT",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice",
        "match"
      ],
      "variants": [
        {
          "key": "crew",
          "name": "الفريق",
          "brief": "الفرق المرقّمة والخاصة في ناروتو وشيبودن (فريق 7، فريق 8، فريق 10، فريق غاي، فريق هيبي/تاكا لساسكي، فريق ميناتو) مع تثبيت الحقبة و4 خيارات متقاربة"
        },
        {
          "key": "enemy-group",
          "name": "تنظيم معادٍ",
          "brief": "جماعة خصوم كنسية (مثل ثنائيات الأكاتسكي، رباعي الصوت Sound Four — لا Sound Five، سيافو الضباب السبعة) بعيدًا عن البديهيات المكشوفة وبـ 4 خيارات متكافئة"
        },
        {
          "key": "squad",
          "name": "وحدة أو فرقة رسمية",
          "brief": "وحدة داخل القرية أو الحرب الرابعة (مثل فرقة الجذور Root بقيادة دانزو، الأنبو، فرقة الاستجواب، فرق التحالف الشينوبي الخمس) بـ 4 خيارات من نفس النطاق"
        },
        {
          "key": "family",
          "name": "عائلة أو عشيرة",
          "brief": "انتماء عائلي",
          "status": "paused",
          "pausedReason": "العشائر مخصصة لعائلة clan-member (#26) لمنع التكرار (D-114)؛ هذه العائلة للفرق والمنظمات والوحدات."
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "name-fragment",
      "name": "إكمال الاسم",
      "pausedFor": [
        "combo"
      ],
      "description": "إكمال جزء من اسم شخصية شهيرة في أنمي ناروتو أو شيبودن الكنسي أو ربط اسمها الحقيقي باسمها الحركي/المستعار (بصياغة سعودية طبيعية و4 خيارات متقاربة بدون خيارات بديهية).",
      "playerSolve": "كثير من شخصيات ناروتو تُعرف بلقبها أو باسمها الأول فقط، بينما اسم عائلتها أو اسمها الحقيقي يكشفه المتابع المتعمق.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "combo": "EXCELLENT",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice",
        "match"
      ],
      "variants": [
        {
          "key": "family-name",
          "name": "اسم العائلة",
          "brief": "اسم العائلة لشخصية لا يُردّد لقبها العائلي كثيرًا (مثل موموتشي لزابوزا، هوشيغاكي لكيسامي، شيمورا لدانزو، يوهي لكوريناي، مورينو لإيبيكي، ياكوشي لكابوتو، تيرومي لمي) بـ 4 خيارات متكافئة"
        },
        {
          "key": "first-name",
          "name": "الاسم الأول أو الحقيقي",
          "brief": "الاسم الأول لكاجي أو شخصية تُعرف بمنصبها أو لقبها (مثل هيروزين للهوكاجي الثالث، توبيراما للثاني، أونوكي للتسوتشيكاجي الثالث، تينزو لياماتو) مع 4 خيارات من نفس الطبقة"
        },
        {
          "key": "full",
          "name": "الاسم الرسمي الكامل",
          "brief": "إكمال جزء ناقص من اسم رسمي في الأنمي (مثل كوشيمارو كورياراري، شيكاكو نارا، مايت داي، أومينو إيروكا، ميتاراشي أنكو) بـ 4 خيارات متقاربة"
        },
        {
          "key": "alias",
          "name": "الاسم المستعار أو الحركي",
          "brief": "الاسم الحركي أو التنكّري لشخصية في القصة (مثل تينزو لياماتو، توبي لأوبيتو، باين/تندو لناغاتو وياهيكو، ساي كاسم حركي من دانزو) بـ 4 خيارات plausible"
        }
      ],
      "capacity": 200,
      "status": "paused",
      "pausedReason": "Owner review 2026-12-26: «وش اسم العائلة؟» حفظ أسماء، مو متعة. وقبلها: جوابها جزء اسم أو لقب عائلي أو اسم مستعار وليس اسم الشخصية المعتمد في مكتبة الإكمال التلقائي للكومبو؛ تبقى نشطة في اقرأ خصمك."
    },
    {
      "familyKey": "character-to-work",
      "name": "الشخصية لأي عمل",
      "status": "paused",
      "pausedReason": "لا معنى لها داخل سكوب عمل واحد (anime.naruto).",
      "description": "شخصية، واللاعب يحدد العمل الذي تنتمي له.",
      "playerSolve": "المظهر والأسلوب يدلان على العمل حتى بلا اسم.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "combo": "EXCELLENT",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice",
        "match"
      ],
      "variants": [
        {
          "key": "main",
          "name": "شخصية رئيسية",
          "brief": "بطل عمل"
        },
        {
          "key": "villain",
          "name": "خصم",
          "brief": "عدو رئيسي"
        },
        {
          "key": "side",
          "name": "ثانوية",
          "brief": "شخصية جانبية"
        },
        {
          "key": "lookalike",
          "name": "متشابهتان",
          "brief": "شخصيتان متقاربتان في الشكل"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "odd-one-out",
      "name": "الشاذ من أربعة",
      "description": "أربع شخصيات أو عناصر من أنمي ناروتو أو شيبودن الكنسي تجمعها صفة واضحة وحاسمة إلا واحدًا (لا بد أن تكون الـ 4 خيارات من نفس الطبقة وبنسبة شك حقيقية 40–80% — ممنوع البديهيات مثل 3 من عشيرة هيوغا مع ساسكي، وممنوع أخطاء المصير مثل الزعم بنجاة كونان أو الخلط بين الإحياء المؤقت بالإيدو تينسي والنجاة الحقيقية). السؤال جملة وحدة مباشرة من 9 كلمات بالكثير، بدون قصة ولا مقدمة. اسأل بالإثبات: «مين فيهم عملاق؟» بدل «أي واحد من هذولا ليس…؟». ممنوع النفي في السؤال.",
      "playerSolve": "اكتشف القاسم المشترك بين ثلاثة (القرية، التنظيم، القدرة أو الجينشوريكي، المصير المؤكّد) ثم استبعد الرابع.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "combo": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "variants": [
        {
          "key": "faction",
          "name": "الانتماء أو المنصب",
          "brief": "ثلاث شخصيات تشترك في منصب أو تنظيم أو قرية (مثل الكاجي الخمسة في القمة، أعضاء الأكاتسكي، سيافو الضباب، مدربو فرق كونوها) وواحد لا ينتمي لها — مع تثبيت الحقبة و4 خيارات متكافئة"
        },
        {
          "key": "power",
          "name": "القدرة أو طبيعة التشاكرا",
          "brief": "ثلاث شخصيات تشترك في سمة قتالية دقيقة (مثل الجينشوريكي، مستخدمو طور الناسك، حاملو المانغيكيو شارينغان، مستخدمو عنصر طبيعة محدد أو الكيكي غينكاي) وواحد يختلف عنها — ممنوع البديهيات المكشوفة"
        },
        {
          "key": "fate",
          "name": "المصير المؤكّد",
          "brief": "اختلاف حاسم ومؤكّد في المصير بنهاية شيبودن (الوفيات المؤكدة: جيرايا، إيتاشي، أسوما، نيجي، كونان، ناغاتو، كيسامي، ساسوري، ديدارا، كاكوزو، هيروزين، دانزو — انتبه: كونان قُتلت على يد أوبيتو قبل الحرب الرابعة! ولا تخلط بين الإيدو تينسي والنجاة)"
        },
        {
          "key": "work",
          "name": "العمل",
          "brief": "من ينتمي لعمل آخر",
          "status": "paused",
          "pausedReason": "سكوب ناروتو عمل واحد، لا يوجد عمل آخر."
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "rank-or-tier",
      "name": "الرتبة أو الدرجة",
      "description": "رتبة شينوبي أو منصب قيادي أو تصنيف رسمي في عالم ناروتو وشيبودن الكنسي (الكاجي الخمسة، جينين/تشونين/جونين، تصنيف المهمات، قادة الفرق والوحدات) مع إلزام تثبيت الحقبة والتهجئة الكاملة الصحيحة (`هوكاجي`، `كازيكاجي`، `ميزوكاجي`، `رايكاجي`، `تسوتشيكاجي` — ممنوع حذف الياء) و4 خيارات متكافئة وبعيدًا عن البديهيات. في الكومبو يُسأل حصريًا عن اسم الشخصية الوحيدة التي شغلت منصبًا فرديًا مثبّت الحقبة (مثل كاجي مرقّم أو قائد وحدة فردية — ممنوع السؤال عن اسم الرتبة).",
      "playerSolve": "تذكّر ترتيب الكاجي والمناصب القيادية في القرى الخمس وتغيّر الرتب بين الجزء الأول وشيبودن.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "combo": "EXCELLENT",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice",
        "match"
      ],
      "variants": [
        {
          "key": "top",
          "name": "أعلى منصب أو كاجي",
          "brief": "من شغل منصب كاجي مرقّم في إحدى القرى الخمس (مثل الهوكاجي الثاني توبيراما، الميزوكاجي الخامسة مي تيرومي، التسوتشيكاجي الثالث أونوكي، الرايكاجي الرابع إي، الكازيكاجي الرابع راسا) مع تثبيت الرقم والحقبة وتجنّب بوروتو"
        },
        {
          "key": "entry",
          "name": "رتبة أو تصنيف محدد",
          "brief": "رتبة شينوبي أو تصنيف مهمة في موقف محدد بالأنمي (مثل تصنيف مهمة أرض الأمواج بعد انكشاف الخطر، رتبة شخصية في بداية شيبودن، النينجا الهارب من الرتبة S — ممنوع السؤال البديهي عن رتبة التخرج أو الرتبة بعد تشونين)",
          "pausedFor": [
            "combo"
          ],
          "pausedReason": "جوابها اسم رتبة أو تصنيف وليس اسم شخصية؛ تُوقف في الكومبو وتبقى نشطة في اقرأ خصمك."
        },
        {
          "key": "promotion",
          "name": "ترقية أو تولّي منصب",
          "brief": "ترقية أو انتقال منصب شهير في أحداث الأنمي (مثل ترقية شيكامارو وحده لتشونين في الاختبار الأول، ترقية نيجي لجونين خلال السنتين، تعيين دانزو هوكاجي سادس بالوكالة قبل القمة)",
          "pausedFor": [
            "combo"
          ],
          "pausedReason": "تميل لأسماء الرتب؛ تُوقف في الكومبو وتبقى نشطة في اقرأ خصمك."
        },
        {
          "key": "unique",
          "name": "منصب فردي فريد",
          "brief": "منصب قيادي أو دور فردي فريد في عالم ناروتو (مثل قائد فرقة الجذور Root دانزو، قائد فرقة الاستجواب إيبيكي مورينو، رئيس الاستراتيجيين في التحالف شيكاكو نارا، أول جينشوريكي لكوراما ميتو أوزوماكي، المشرفة على الغابة المميتة أنكو ميتاراشي)"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "first-appearance-order",
      "name": "أيهم ظهر أولًا",
      "description": "أربعة خيارات متباعدة بوضوح في خط قصة أنمي ناروتو وناروتو شيبودن الكنسي (دائمًا 4 خيارات متنافية التزامًا بـ D-043 — ممنوع سؤال خيارين فقط، وممنوع الفيلر وبوروتو، وممنوع الظهور كظل أو مجرد ذكر بالاسم أو بديهية زابوزا مقابل خصوم متأخرين جدًا). الخيارات الأربعة شخصيات بس. ممنوع التقنيات والأماكن والأحداث. السؤال: «مين ظهر أول؟».",
      "playerSolve": "اربط كل واحد من الأربعة بالقوس الذي ظهر فيه فعليًا على الشاشة في الأنمي ثم اختر الأسبق.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "combo": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "variants": [
        {
          "key": "two-characters",
          "name": "أربع شخصيات",
          "brief": "أي شخصية من بين 4 خيارات ظهرت فعليًا أولًا في أنمي ناروتو أو شيبودن الكنسي (ظهور حقيقي لا ظل ولا مجرد ذكر وبعيدًا عن البديهيات المكشوفة)"
        },
        {
          "key": "two-powers",
          "name": "أربع تقنيات أو قدرات",
          "brief": "أي تقنية أو تحوّل مسمّى من بين 4 خيارات ظهر واستُخدم فعليًا أولًا على الشاشة في الأنمي الكنسي (مثل الراسينغان مقابل طور الناسك أو التشيدوري أو الأماتيراسو)"
        },
        {
          "key": "two-arcs",
          "name": "أربعة أقواس",
          "brief": "أي قوس رئيسي من بين 4 خيارات جاء أولًا في أنمي ناروتو وناروتو شيبودن الكنسي (4 أقواس كنسية متباعدة بلا فيلر وبلا بوروتو)"
        },
        {
          "key": "two-enemies",
          "name": "أربعة خصوم",
          "brief": "أي خصم رئيسي من بين 4 خيارات ظهر فعليًا أولًا في الأنمي الكنسي (4 خصوم متقاربين نسبيًا في الحقبة بلا ظلال أو فلاشباك غامض وبلا بديهية زابوزا)"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "character-frame",
      "name": "مين هذي الشخصية؟",
      "description": "لقطة أنمي أصلية نظيفة من أنمي ناروتو أو شيبودن الكنسي لشخصية مميّزة، والسؤال سطر مجرّد ثابت: «مين هذي الشخصية؟» الصورة وحدها هي السؤال (والجواب دائمًا اسم الشخصية المعتمد في مكتبة الإكمال التلقائي) — ممنوع الكوزبلاي ومخططات الإحصاءات وشخصيات بوروتو والفيلر. في القنبلة: النجوم اللي يعرفهم كل متابع بس، وهم اللي في answers (Naruto، Sasuke، Kakashi، Itachi، Sakura، Gaara، Pain، Jiraiya، Hinata، Rock Lee، Madara، Minato، Orochimaru، Shikamaru)، وأي غيرهم مرفوض.",
      "playerSolve": "اعرفها من الشكل والتفاصيل فورًا؛ ما فيه أي تلميح في النص.",
      "modality": "image",
      "scalability": "HIGH",
      "mechanicFit": {
        "combo": "GOOD",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "EXCELLENT",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "match"
      ],
      "variants": [
        {
          "key": "clear",
          "name": "لقطة واضحة",
          "prompt": "مين هذي الشخصية؟",
          "brief": "لقطة أنمي أصلية واضحة ونظيفة لشخصية معروفة في ناروتو أو شيبودن (بلا كوزبلاي وبلا مخطط إحصاءات وبلا نص أو ترجمة)"
        },
        {
          "key": "face",
          "name": "الوجه",
          "prompt": "مين هذي الشخصية؟",
          "brief": "لقطة أنمي قريبة واضحة لوجه شخصية مميّزة من ناروتو أو شيبودن (بدون قص مشوّه وبدون نص)"
        },
        {
          "key": "battle",
          "name": "في مواجهة",
          "prompt": "مين هذي الشخصية؟",
          "brief": "لقطة أنمي نظيفة لشخصية من ناروتو أو شيبودن أثناء قتال أو وضعية أيقونية (بلا ترجمة أو مؤثرات نصية)"
        },
        {
          "key": "early",
          "name": "في بدايتها",
          "prompt": "مين هذي الشخصية؟",
          "brief": "لقطة أنمي واضحة لشخصية من ناروتو بتصميمها الأيقوني في الجزء الأول أو بداية شيبودن (بدون شخصيات بوروتو)"
        }
      ],
      "capacity": 200,
      "evidenceType": "image",
      "answersFor": [
        "bomb"
      ],
      "answers": [
        {
          "answer": "Naruto",
          "accepted": [
            "ناروتو",
            "Naruto Uzumaki",
            "ناروتو أوزوماكي"
          ],
          "search": "Naruto"
        },
        {
          "answer": "Sasuke",
          "accepted": [
            "ساسكي",
            "Sasuke Uchiha",
            "ساسكي أوتشيها"
          ],
          "search": "Sasuke"
        },
        {
          "answer": "Kakashi",
          "accepted": [
            "كاكاشي",
            "Kakashi Hatake",
            "كاكاشي هاتاكي"
          ],
          "search": "Kakashi"
        },
        {
          "answer": "Itachi",
          "accepted": [
            "إيتاشي",
            "Itachi Uchiha",
            "إيتاشي أوتشيها"
          ],
          "search": "Itachi"
        },
        {
          "answer": "Sakura",
          "accepted": [
            "ساكورا",
            "Sakura Haruno",
            "ساكورا هارونو"
          ],
          "search": "Sakura"
        },
        {
          "answer": "Gaara",
          "accepted": [
            "غارا",
            "قارا"
          ],
          "search": "Gaara"
        },
        {
          "answer": "Pain",
          "accepted": [
            "بين",
            "Nagato",
            "ناغاتو"
          ],
          "search": "Pain"
        },
        {
          "answer": "Jiraiya",
          "accepted": [
            "جيرايا"
          ],
          "search": "Jiraiya"
        },
        {
          "answer": "Hinata",
          "accepted": [
            "هيناتا",
            "Hinata Hyuga",
            "هيناتا هيوغا"
          ],
          "search": "Hinata"
        },
        {
          "answer": "Rock Lee",
          "accepted": [
            "روك لي"
          ],
          "search": "Rock Lee"
        },
        {
          "answer": "Madara",
          "accepted": [
            "مادارا",
            "Madara Uchiha",
            "مادارا أوتشيها"
          ],
          "search": "Madara"
        },
        {
          "answer": "Minato",
          "accepted": [
            "ميناتو",
            "Minato Namikaze",
            "ميناتو ناميكازي"
          ],
          "search": "Minato"
        },
        {
          "answer": "Orochimaru",
          "accepted": [
            "أوروتشيمارو"
          ],
          "search": "Orochimaru"
        },
        {
          "answer": "Shikamaru",
          "accepted": [
            "شيكامارو",
            "Shikamaru Nara",
            "شيكامارو نارا"
          ],
          "search": "Shikamaru"
        }
      ]
    },
    {
      "familyKey": "scene-recall",
      "name": "وش هذا المشهد؟",
      "status": "paused",
      "pausedReason": "0/7 صالحة في الدفعة 6b146529: صيغة «وش هذا المشهد؟» لا تطابق إجابة اسم شخصية/منظمة/مكان في القنبلة، إضافةً لمشكلة صور Wikimedia.",
      "description": "لقطة من مشهد، والسؤال سطر مجرّد. اللاعب يسمّي الحدث أو مكانه.",
      "playerSolve": "المكان والألوان يدلان على القوس.",
      "modality": "image",
      "scalability": "HIGH",
      "mechanicFit": {
        "combo": "GOOD",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "EXCELLENT",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "match"
      ],
      "variants": [
        {
          "key": "turning-point",
          "name": "نقطة تحوّل",
          "brief": "مشهد غيّر مسار القصة"
        },
        {
          "key": "place",
          "name": "مكان",
          "brief": "موقع معروف في العمل"
        },
        {
          "key": "duel",
          "name": "مواجهة",
          "brief": "لحظة من قتال"
        },
        {
          "key": "group",
          "name": "لمّة",
          "brief": "مشهد يجمع عدة شخصيات"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "card-quote",
      "name": "بطاقة الجملة",
      "status": "paused",
      "pausedReason": "معرّفة composed-visual ولا يوجد لها composer في المحرك حاليًا.",
      "description": "بطاقة يرسمها المحرك فيها جملة واحدة، واللاعب يسمّي قائلها. بلا صورة من العمل.",
      "playerSolve": "نبرة الجملة تدل على صاحبها.",
      "modality": "composed-visual",
      "scalability": "HIGH",
      "mechanicFit": {
        "combo": "EXCELLENT",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "EXCELLENT",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "match"
      ],
      "variants": [
        {
          "key": "oath",
          "name": "قسَم",
          "brief": "جملة عهد"
        },
        {
          "key": "farewell",
          "name": "وداع",
          "brief": "جملة فراق"
        },
        {
          "key": "challenge",
          "name": "تحدٍّ",
          "brief": "جملة مواجهة"
        },
        {
          "key": "meme",
          "name": "متداولة",
          "brief": "جملة انتشرت"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "card-technique",
      "name": "بطاقة التقنية",
      "status": "paused",
      "pausedReason": "معرّفة composed-visual ولا يوجد لها composer في المحرك حاليًا.",
      "description": "بطاقة يرسمها المحرك فيها اسم تقنية، واللاعب يسمّي صاحبها. بلا صورة من العمل.",
      "playerSolve": "اسم التقنية يحمل أسلوب صاحبها.",
      "modality": "composed-visual",
      "scalability": "HIGH",
      "mechanicFit": {
        "combo": "EXCELLENT",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "EXCELLENT",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "match"
      ],
      "variants": [
        {
          "key": "signature",
          "name": "الأشهر",
          "brief": "تقنية ارتبطت بشخصية"
        },
        {
          "key": "rare",
          "name": "نادرة",
          "brief": "تقنية قليلة الظهور"
        },
        {
          "key": "final",
          "name": "الأخيرة",
          "brief": "تقنية في مواجهة حاسمة"
        },
        {
          "key": "shared",
          "name": "مشتركة",
          "brief": "تقنية يعرفها أكثر من واحد"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "card-epithet",
      "name": "بطاقة اللقب",
      "status": "paused",
      "pausedReason": "معرّفة composed-visual ولا يوجد لها composer في المحرك حاليًا.",
      "description": "بطاقة يرسمها المحرك فيها لقب، واللاعب يسمّي صاحبه. بلا صورة من العمل.",
      "playerSolve": "اللقب يصف قدرة أو مظهرًا.",
      "modality": "composed-visual",
      "scalability": "HIGH",
      "mechanicFit": {
        "combo": "EXCELLENT",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "EXCELLENT",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "match"
      ],
      "variants": [
        {
          "key": "hero",
          "name": "بطل",
          "brief": "لقب شخصية رئيسية"
        },
        {
          "key": "villain",
          "name": "خصم",
          "brief": "لقب عدو"
        },
        {
          "key": "title",
          "name": "رتبة",
          "brief": "لقب رتبة أو منصب"
        },
        {
          "key": "feared",
          "name": "مرهوب",
          "brief": "لقب ارتبط بالخوف"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "character-age",
      "name": "عمر الشخصية",
      "status": "paused",
      "pausedReason": "2/7 صالحة فقط في الدفعة 6b146f42: الموديل يخطئ في أعمار الـ Databook بـ 1–2 سنة (مثل جيرايا 52 بدل 54) بلا dataset موثّق.",
      "description": "عمر شخصية في لحظة معروفة من العمل.",
      "playerSolve": "قارنها بشخصية تعرف عمرها في نفس القوس.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "combo": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "variants": [
        {
          "key": "start",
          "name": "في البداية",
          "brief": "العمر في أول العمل"
        },
        {
          "key": "timeskip",
          "name": "بعد القفزة",
          "brief": "العمر بعد قفزة زمنية"
        },
        {
          "key": "debut",
          "name": "أول ظهور",
          "brief": "العمر عند الظهور"
        },
        {
          "key": "oldest",
          "name": "الأكبر",
          "brief": "عمر أكبر شخصية"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "count-in-world",
      "name": "كم عددهم",
      "status": "paused",
      "pausedReason": "0/8 صالحة في الدفعة 6b146f42: يولّد أعدادًا صغيرة بديهية (3–9) ومؤشرات ضيّقة وأخطاء حقائق (بوابات لي 8 بدل 6)؛ تحتاج dataset أعداد موثّقة ≥ 10.",
      "description": "عدد عناصر معروفة داخل العالم.",
      "playerSolve": "العدد غالبًا ثابت ومذكور؛ قرّبه من نظام العمل.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "combo": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "variants": [
        {
          "key": "group",
          "name": "أفراد جماعة",
          "brief": "عدد أعضاء فريق"
        },
        {
          "key": "ranks",
          "name": "الرتب",
          "brief": "عدد درجات نظام"
        },
        {
          "key": "relics",
          "name": "الأدوات",
          "brief": "عدد أغراض ذات قوة"
        },
        {
          "key": "places",
          "name": "الأماكن",
          "brief": "عدد مواقع معروفة"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "power-number",
      "name": "رقم من العالم",
      "status": "paused",
      "pausedReason": "ناروتو لا يعتمد على نظام أرقام قوة ثابتة، فاحتمال اختراع الأرقام عالٍ.",
      "description": "رقم يذكره العمل نفسه عن قوة أو قيمة.",
      "playerSolve": "قارنه برقم شخصية أخرى تعرفه.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "combo": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "variants": [
        {
          "key": "value",
          "name": "قيمة",
          "brief": "رقم يقيس قيمة"
        },
        {
          "key": "level",
          "name": "مستوى",
          "brief": "رقم يقيس قوة"
        },
        {
          "key": "record",
          "name": "رقم قياسي",
          "brief": "أعلى رقم في العمل"
        },
        {
          "key": "low",
          "name": "رقم صغير",
          "brief": "أقل رقم مذكور"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "size-or-height",
      "name": "الحجم أو الطول",
      "status": "paused",
      "pausedReason": "0/5 صالحة في الدفعة 6b146f42: أرقام مخترعة (نصب الهوكاجي، كوراما) وخطأ فادح (غامابونتا 4م بدل 17م) وتقريب للمنتصف؛ تحتاج dataset موثّق في sourced-numbers.ts.",
      "description": "طول أو حجم شخصية أو كائن أو بناء.",
      "playerSolve": "قِسه على شيء تعرف حجمه في نفس المشهد.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "combo": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "variants": [
        {
          "key": "character",
          "name": "شخصية",
          "brief": "طول شخصية"
        },
        {
          "key": "creature",
          "name": "كائن",
          "brief": "حجم كائن"
        },
        {
          "key": "structure",
          "name": "بناء",
          "brief": "ارتفاع بناء"
        },
        {
          "key": "vehicle",
          "name": "مركبة",
          "brief": "حجم مركبة"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "release-year",
      "name": "سنة الصدور",
      "status": "paused",
      "pausedReason": "تواريخ البث لعمل واحد ضعيفة حسب WORLD.md ونطاقها محدود جدًا.",
      "description": "سنة صدور العمل أو أحد مواسمه.",
      "playerSolve": "ثبّت الحقبة أولًا ثم ضيّق داخلها.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "combo": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "variants": [
        {
          "key": "first-season",
          "name": "أول موسم",
          "brief": "سنة انطلاق العمل"
        },
        {
          "key": "movie",
          "name": "فيلم",
          "brief": "سنة صدور فيلم"
        },
        {
          "key": "manga",
          "name": "المانجا",
          "brief": "سنة بداية المانجا"
        },
        {
          "key": "latest",
          "name": "الأحدث",
          "brief": "سنة آخر موسم"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "order-position",
      "name": "موضعه في التسلسل",
      "description": "موضع حدث أو قتال أو تحوّل شهير على الخط الزمني لقصة ناروتو وشيبودن بين حدثين شهيرين (استخدم مقياس فصول المانجا الكنسي 1..700 أو حلقات الأنمي 1..720 خلف الكواليس بدون إظهار أي أرقام في السؤال، وممنوع تمامًا القوائم الصغيرة مثل الهوكاجي 1..7 أو شهور ميلاد الشخصيات 1..12 أو صياغة «قبل/بعد الرابع مباشرة»).",
      "playerSolve": "ثبّت الحدثين الشهيرين على طرفي الخط الزمني ثم قدّر وين وقع الحدث المطلوب بينهما في مسار القصة.",
      "modality": "position-estimation",
      "closestSliderMode": "between-anchors",
      "scalability": "HIGH",
      "mechanicFit": {
        "combo": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "variants": [
        {
          "key": "arc",
          "name": "بين قوسين",
          "brief": "موضع قوس أو حدث مفصلي شهير (مثل اختبارات التشونين، غزو كونوها، إنقاذ غارا، هجوم باين، قمة الكاجي الخمسة) على الخط الزمني للقصة بين مرساتين واسعتين مثل «مهمة أرض الأمواج» و«نهاية حرب النينجا الرابعة» — ممنوع الهوكاجي 1..7 وممنوع شهور الميلاد",
          "closestSliderMode": "between-anchors"
        },
        {
          "key": "debut",
          "name": "بين ظهورين",
          "brief": "موضع أول ظهور لشخصية أو جماعة محورية (مثل إيتاشي في كونوها، تسونادي، ساي وياماتو، هيدان وكاكوزو، مادارا الحقيقي) على الخط الزمني بين حدثين متباعدين في القصة بدون ذكر أرقام",
          "closestSliderMode": "between-anchors"
        },
        {
          "key": "power-up",
          "name": "بين تطورين",
          "brief": "موضع أول ظهور لتحوّل أو تقنية شهيرة (مثل الراسينغان، الراسين شوريكين، طور الناسك، المانغيكيو لساسكي، طور كوراما، السوسانو الكامل) على الخط الزمني للقصة بين بدايتها ونهايتها بدون أرقام",
          "closestSliderMode": "between-anchors"
        },
        {
          "key": "battle",
          "name": "بين مواجهتين",
          "brief": "موضع معركة أيقونية (مثل ناروتو ضد نييجي، معركة السانين، ساسكي ضد ديدارا، جيرايا ضد باين، إيتاشي ضد ساسكي، غاي ضد مادارا) على الخط الزمني بين معركة مبكرة ومعركة ختامية بدون أرقام",
          "closestSliderMode": "between-anchors"
        }
      ],
      "capacity": 200,
      "status": "paused",
      "pausedReason": "Owner review 2026-12-26: جملتها طويلة ومكانها على الخط ما أحد يعرفه بالضبط."
    },
    {
      "familyKey": "jutsu-owner",
      "name": "الجيتسو وصاحبه",
      "description": "اسم جيتسو أو استدعاء أو تقنية حصرية في أنمي ناروتو أو شيبودن الكنسي، واللاعب يسمّي صاحبها أو مخترعها (بصياغة سعودية سلسة و4 خيارات من نفس الفئة — ممنوع التقنيات والاستدعاءات المشتركة بلا تحديد المخترع مثل الراسينغان، التشيدوري، شيكي فوجين، إيدو تينسي، كاموي، أو استدعاء الثعابين والضفادع وكاتسويو العام). في الكومبو الجواب دائمًا اسم الشخصية الوحيدة صاحبة أو مخترعة التقنية (لا اسم التقنية ولا اسم العشيرة) من مكتبة الإكمال التلقائي.",
      "playerSolve": "اسم الجيتسو ونوع التشاكرا أو الاستدعاء يربطك مباشرة بمستخدمه الحصري أو مخترعه.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "combo": "EXCELLENT",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice",
        "match"
      ],
      "variants": [
        {
          "key": "signature",
          "name": "الأشهر الحصري",
          "brief": "جيتسو حصري لشخصية واحدة (مثل كوتواماتسوكامي لشيسوي، تسوكيومي لإيتاشي، شينرا تينسي لناغاتو/باين، قنبلة الطين C0/C4 لديدارا، رقصة الورق المقدس لكونان، المرايا الجليدية لهاكو) مع 4 خيارات من نفس المستوى"
        },
        {
          "key": "clan",
          "name": "عشائري",
          "brief": "جيتسو تتوارثه عشيرة معروفة (مثل تقييد الظل لنارا، التضخيم لأكيموتشي، تحويل العقل لياماناكا، حشرات الكيكاتشو لآبورامي، تدوير الكف الثمانية لهيوغا) بـ 4 عشائر متقاربة",
          "pausedFor": [
            "combo"
          ],
          "pausedReason": "جواب هذا الفرع اسم عشيرة وليس اسم شخصية؛ يُوقف في الكومبو التزامًا بمكتبة الإكمال التلقائي لأسماء الشخصيات ويبقى نشطًا في اقرأ خصمك."
        },
        {
          "key": "forbidden",
          "name": "محرّم (كينجيتسو)",
          "brief": "جيتسو محرّم مع تحديد المخترع أو المستخدم الوحيد بدقة (مثل مخترع الإيدو تينسي توبيراما، فاتح البوابة الثمانية في الحرب الرابعة مايت غاي، مستخدم إيزانامي ضد كابوتو إيتاشي — ممنوع شيكي فوجين أو إيدو تينسي بلا تحديد المخترع لتعدد مستخدميها)"
        },
        {
          "key": "summon",
          "name": "استدعاء حصري",
          "brief": "استدعاء خاص ومرتبط بشخصية واحدة حصرًا (مثل إينما ملك القرود لهيروزين ساروتوبي، باكون وكلاب النينكن لكاكاشي، كاماتاري لتيماري، السمندر إيبوسي لهانزو، نينغامي لمايت غاي، باكو لدانزو — ممنوع استدعاء الثعابين أو الضفادع أو كاتسويو العام لتعدد المتعاقدين)"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "village-symbol",
      "name": "رمز القرية",
      "status": "paused",
      "pausedReason": "سؤال بصري عن رمز العصابة معرّف خطأً كـ text؛ يحتاج تحويلًا إلى image مع أصول رموز القرى.",
      "description": "رمز قرية على عصابة الرأس، واللاعب يحدد القرية.",
      "playerSolve": "كل رمز خط بسيط مميز.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "combo": "EXCELLENT",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice",
        "match"
      ],
      "variants": [
        {
          "key": "five",
          "name": "القرى الكبرى",
          "brief": "رموز القرى الخمس"
        },
        {
          "key": "small",
          "name": "قرية صغيرة",
          "brief": "رمز قرية أصغر"
        },
        {
          "key": "scratched",
          "name": "مشطوب",
          "brief": "رمز منشق"
        },
        {
          "key": "ally",
          "name": "حليفة",
          "brief": "قرية متحالفة"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "hokage-order",
      "name": "ترتيب الهوكاجي",
      "status": "paused",
      "pausedReason": "نطاقها 1–7 فقط (ضيق جدًا للمؤشر) وبقية variants غير موثّقة.",
      "description": "موضع هوكاجي في التسلسل.",
      "playerSolve": "ثبّت الأول والأخير ثم قدّر بينهما.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "combo": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "variants": [
        {
          "key": "order",
          "name": "الترتيب",
          "brief": "موضعه بين الهوكاجي"
        },
        {
          "key": "age",
          "name": "العمر",
          "brief": "عمره وقت التولي"
        },
        {
          "key": "term",
          "name": "المدة",
          "brief": "سنوات توليه"
        },
        {
          "key": "students",
          "name": "التلاميذ",
          "brief": "عدد من علّمهم"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "clan-member",
      "name": "العشيرة",
      "pausedFor": [
        "combo"
      ],
      "description": "شخصية أو قدرة وراثية وعشيرتها في أنمي ناروتو أو شيبودن الكنسي (بصياغة سعودية طبيعية و4 عشائر متقاربة بدون أسئلة بديهية وبدون عشائر الفيلر أو بوروتو — هذه العائلة مخصصة للعشائر فقط، أما الفرق والتنظيمات فمكانها faction-member وفق D-114).",
      "playerSolve": "الدوجيتسو أو الكيكي غينكاي أو التقنية السرية تقودك مباشرة للعشيرة الصحيحة.",
      "modality": "text",
      "scalability": "HIGH",
      "mechanicFit": {
        "combo": "EXCELLENT",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice",
        "match"
      ],
      "variants": [
        {
          "key": "eye",
          "name": "عشيرة العين",
          "brief": "سؤال أعمق من البديهي حول عشائر الدوجيتسو الكنسية (أوتشيها والشارينغان، هيوغا والبياكوغان ونظام البيت الرئيسي والفرعي) مع 4 خيارات متقاربة"
        },
        {
          "key": "style",
          "name": "أسلوب خاص",
          "brief": "عشيرة تُعرف بقدرة أو أسلوب قتالي مميّز في كانون ناروتو وشيبودن (مثل نارا بالظل، أكيموتشي بالتضخيم، ياماناكا بالعقل، آبورامي بالحشرات، إينوزوكا بالكلاب، هوزوكي بتسييل الجسد، كاغويا بالعظام، يوكي بالجليد) بـ 4 عشائر متكافئة"
        },
        {
          "key": "extinct",
          "name": "عشيرة مُبادة أو نادرة",
          "brief": "عشيرة أُبيدت أو لم يبقَ منها إلا قلة في القصة (مثل أوزوماكي من قرية الدوامة، كاغويا، يوكي، سينجو، أوتشيها بعد المذبحة) بـ 4 خيارات متقاربة"
        },
        {
          "key": "outsider",
          "name": "من خارج العشيرة",
          "brief": "شخصية استخدمت عينًا أو قدرة وراثية لعشيرة لا تنتمي لها بالنسب (مثل كاكاشي ودانزو بالشارينغان، آو بالبياكوغان، ياماتو بأسلوب الخشب، ناغاتو برينيغان مادارا) بـ 4 خيارات من نفس المستوى"
        }
      ],
      "capacity": 200,
      "status": "paused",
      "pausedReason": "Owner review 2026-12-26: نفس فكرة «الانتماء». تكفينا وحدة. وقبلها: جوابها الطبيعي اسم عشيرة وليس اسم شخصية؛ تُوقف في الكومبو التزامًا بمكتبة الإكمال التلقائي لأسماء الشخصيات وتبقى نشطة في اقرأ خصمك."
    },
    {
      "familyKey": "anime-estimation",
      "name": "تقديرات من عالم الأنمي",
      "description": "أرقام تقديرية ممتعة وموثّقة من ناروتو وشيبودن بنمط numeric-references (إلزامي وضع مرجعين حقيقيين من نفس الوحدة عند min و max مثل طول قوسين مختلفين أو جيشين/رقمين معروفين، وكتابة 3 factualClaims بالإنجليزية للطرفين والهدف). ممنوع الأعداد الصغيرة أقل من 15 (مثل عدد الهوكاجي 7)، وممنوع تكرار نفس رقم الحلقات/المجلدات الكلي في أكثر من سؤال. السؤال جملة وحدة مباشرة من 9 كلمات بالكثير، بدون قصة ولا مقدمة. بس الأرقام المشهورة اللي يتكلم عنها المتابعين. ممنوع رقم انذكر مرة في بطاقة معلومات.",
      "playerSolve": "استعن بالمرجعين الحقيقيين على طرفي المؤشر لتقدير حجم القوس أو المعركة أو الرقم في ناروتو.",
      "modality": "text",
      "closestSliderMode": "numeric-references",
      "scalability": "HIGH",
      "mechanicFit": {
        "combo": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "variants": [
        {
          "key": "filler-percent",
          "name": "نسبة الفيلر أو المدة",
          "brief": "مدة فيلم ناروتو بالدقائق أو نسبة/عدد حلقات فيلر مقارنة بمرجعين معروفين من نفس الوحدة (مثل مدة فيلم ناروتو بين مرجعين لأفلام/أوفا، أو عدد حلقات الفيلر في شيبودن بين مرجعين)",
          "closestSliderMode": "numeric-references"
        },
        {
          "key": "arc-length",
          "name": "طول قوس بالحلقات أو الفصول",
          "brief": "عدد حلقات أو فصول قوس محدد ومعروف (مثل هجوم باين، اختبارات التشونين، إنقاذ ساسكي، مهمة إنقاذ الكازيكاجي) محصورًا بين قوس أقصر وقوس أطول من نفس المسلسل كمرجعين",
          "closestSliderMode": "numeric-references"
        },
        {
          "key": "battle-scale",
          "name": "حجم معركة أو جيش",
          "brief": "أعداد كبيرة مذكورة صراحة في القصة (مثل 80,000 في جيش التحالف الشينوبي، 100,000 زيتسو أبيض، 100 دمية لساسوري، 1000 نسخة ظل أو عدد المشاركين في اختبار التشونين) بين مرجعين من نفس المقياس",
          "closestSliderMode": "numeric-references"
        },
        {
          "key": "milestones",
          "name": "محطات كبرى في الأنمي والمانجا",
          "brief": "أرقام كبرى متمايزة وموثّقة ≥ 15 (مثل عدد شارات البداية في شيبودن 20، عدد شارات النهاية 40، عدد مجلدات الجزء الأول 27، عدد فصول الجزء الأول 244) بين مرجعين حقيقيين مختلفين من نفس الوحدة",
          "closestSliderMode": "numeric-references"
        }
      ],
      "capacity": 200,
      "bank": [
        {
          "key": "naruto-part1-chapters",
          "variant": "milestones",
          "brief": "عدد فصول الجزء الأول من مانجا ناروتو (مع كاكاشي غايدن) = 244 فصلًا بين 72 مجلدًا و700 فصل للمانجا كاملة",
          "prompt": "كم فصل في مانجا Naruto الأولى قبل شيبودن؟",
          "correctValue": 244,
          "slider": {
            "mode": "numeric-references",
            "min": 72,
            "max": 700,
            "step": 1,
            "unit": "فصل",
            "leftAnchor": "عدد مجلدات المانجا الكلي (72)",
            "rightAnchor": "إجمالي فصول مانجا ناروتو (700)"
          },
          "readings": [
            {
              "source": "Wikipedia — Naruto",
              "url": "https://en.wikipedia.org/wiki/Naruto",
              "quote": "with its 700 chapters collected in 72 tankōbon volumes."
            },
            {
              "source": "Wikipedia — Naruto",
              "url": "https://en.wikipedia.org/wiki/Naruto",
              "quote": "The first 244 chapters cover Part I (including Kakashi Gaiden chapters 239 to 244)."
            },
            {
              "source": "Wikipedia — Naruto",
              "url": "https://en.wikipedia.org/wiki/Naruto",
              "quote": "Naruto ran for 700 chapters in Weekly Shōnen Jump from 1999 to 2014."
            }
          ]
        },
        {
          "key": "naruto-part1-episodes-total",
          "variant": "milestones",
          "brief": "إجمالي حلقات أنمي ناروتو الجزء الأول = 220 حلقة بين 72 مجلدًا و500 حلقة لشيبودن",
          "prompt": "كم حلقة في أنمي Naruto الأول قبل شيبودن؟",
          "correctValue": 220,
          "slider": {
            "mode": "numeric-references",
            "min": 48,
            "max": 500,
            "step": 1,
            "unit": "حلقة",
            "leftAnchor": "أطول موسم في الجزء الأول (48)",
            "rightAnchor": "إجمالي حلقات ناروتو شيبودن (500)"
          },
          "readings": [
            {
              "source": "Wikipedia — List of Naruto episodes",
              "url": "https://en.wikipedia.org/wiki/List_of_Naruto_episodes",
              "quote": "Season 2 (2003–04): 48 episodes."
            },
            {
              "source": "Wikipedia — List of Naruto: Shippuden episodes",
              "url": "https://en.wikipedia.org/wiki/List_of_Naruto:_Shippuden_episodes",
              "quote": "Naruto: Shippuden ran for 500 episodes."
            },
            {
              "source": "Wikipedia — Naruto",
              "url": "https://en.wikipedia.org/wiki/Naruto",
              "quote": "The original Naruto anime concluded after 220 episodes."
            }
          ]
        },
        {
          "key": "naruto-shippuden-seasons-count",
          "variant": "milestones",
          "brief": "عدد مواسم ناروتو شيبودن = 22 موسمًا بين مواسم الجزء الأول (5) وإجمالي مجلدات المانجا (72)",
          "prompt": "كم موسم في أنمي Naruto Shippuden كله؟",
          "correctValue": 22,
          "slider": {
            "mode": "numeric-references",
            "min": 5,
            "max": 72,
            "step": 1,
            "unit": "موسم",
            "leftAnchor": "مواسم الجزء الأول (5)",
            "rightAnchor": "مجلدات المانجا الكلي (72)"
          },
          "readings": [
            {
              "source": "Wikipedia — List of Naruto episodes",
              "url": "https://en.wikipedia.org/wiki/List_of_Naruto_episodes",
              "quote": "The original Naruto anime consists of 5 seasons."
            },
            {
              "source": "Wikipedia — Naruto",
              "url": "https://en.wikipedia.org/wiki/Naruto",
              "quote": "700 chapters collected in 72 tankōbon volumes."
            },
            {
              "source": "Wikipedia — List of Naruto: Shippuden episodes",
              "url": "https://en.wikipedia.org/wiki/List_of_Naruto:_Shippuden_episodes",
              "quote": "Naruto: Shippuden ran for 22 seasons from 2007 to 2017."
            }
          ]
        }
      ],
      "status": "paused",
      "pausedReason": "قرار المالك 2026-12-31: أرقام من القصة ما يعرفها أحد، وانرفضت أسئلتها."
    },
    {
      "familyKey": "character-colour-recall",
      "name": "تذكّر اللون",
      "description": "تُعرض لقطة أنمي أصلية لشخصية من ناروتو بالألوان لمدة 3 ثوانٍ ثم تتحول أبيض وأسود، ويختار اللاعبون درجة لون قطعة واضحة ومشبّعة بالألوان (ملابس، شعر، عباءة، غيوم أكاتسوكي، ربطة أو جرة) على دائرة الألوان 0..360°. ممنوع تمامًا السؤال عن الأسود أو الأبيض أو الرمادي أو البني الباهت، وممنوع ذكر اسم اللون في السؤال. المحرك يقيس درجة اللون الدقيقة تلقائيًا من الصورة المجلوبة. اختر لقطة إضاءتها طبيعية والقطعة المطلوبة كبيرة وواضحة ولونها واحد. ممنوع اللقطات الليلية أو اللي عليها فلتر لون.",
      "playerSolve": "ثبّت لون القطعة المطلوبة في الصورة خلال 3 ثوانٍ ثم اختر أقرب درجة لها على دائرة الألوان.",
      "modality": "image",
      "evidenceType": "image",
      "closestSliderMode": "colour-hue",
      "scalability": "HIGH",
      "mechanicFit": {
        "combo": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "variants": [
        {
          "key": "outfit",
          "name": "لون اللبس أو السترة",
          "brief": "لون سترة أو درع أو زي واضح ومشبّع اللون لشخصية ناروتو (مثل سترة ناروتو البرتقالية، درع مادارا الأحمر، بدلة روك لي/غاي الخضراء، معطف تسونادي الأخضر، رداء غارا العنابي) — ممنوع الملابس السوداء أو البيضاء",
          "closestSliderMode": "colour-hue"
        },
        {
          "key": "hair",
          "name": "لون الشعر",
          "brief": "لون شعر مميز ومشبّع اللون لشخصية معروفة (مثل شعر ساكورا الوردي، شعر غارا الأحمر، شعر كونان الأزرق، شعر كوشينا الأحمر، شعر ناروتو/ميناتو الأصفر، شعر هيناتا الكحلي) — ممنوع الشعر الأسود أو الأبيض أو الرمادي",
          "closestSliderMode": "colour-hue"
        },
        {
          "key": "accessory",
          "name": "لون إكسسوار أو تفصيلة",
          "brief": "لون تفصيلة واضحة في اللقطة مثل غيوم الأكاتسوكي الحمراء أو وشاح/حزام أو ربطة ساكورا أو عيون الشارينغان الحمراء",
          "closestSliderMode": "colour-hue"
        }
      ],
      "capacity": 120,
      "imageAcquisition": "retrieve"
    },
    {
      "familyKey": "voice-mimic",
      "name": "تقليد الصوت",
      "description": "مقطع صوتي قصير (3–8 ثوانٍ) لصرخة أو جملة أو ضحكة شهيرة من أنمي ناروتو، ويقلّدها اللاعبون بالتسجيل ويحكم الذكاء الاصطناعي الأقرب للنبرة والكلمات (0–100%). اختر لحظات صوتية أيقونية وممتعة للتقليد في المجلس (مثل «راسينغان!»، «داتيبايو!»، «شينرا تينسي!»، «ساسكييي!»، ضحكة مادارا أو أوروتشيمارو). يُرفق المقطع الصوتي من شاشة المراجعة. بس الصرخات اللي يعرفها الكل، وصوت الشخصية لحاله وواضح بدون موسيقى عالية ولا أصوات ثانية.",
      "playerSolve": "اسمع نبرة الشخصية وإيقاعها في المقطع الأصلي وقلّدها بأقرب إحساس ونبرة.",
      "modality": "audio",
      "evidenceType": "audio",
      "closestSliderMode": "voice-mimic",
      "scalability": "HIGH",
      "mechanicFit": {
        "combo": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "variants": [
        {
          "key": "battle-cry",
          "name": "صرخة تقنية أو قتال",
          "brief": "صرخة هجمة أيقونية من ناروتو أو شيبودن (مثل «راسينغان!»، «تشيدوري!»، «شينرا تينسي!»، «كاتسو!»، «أماتيراسو!») بنوع speech ومدة 5–7 ثوانٍ",
          "closestSliderMode": "voice-mimic"
        },
        {
          "key": "catchphrase",
          "name": "جملة شهيرة",
          "brief": "جملة قصيرة مشهورة بنبرة مميزة (مثل «داتيبايو!» لناروتو أو «مزعج!» لشيكامارو أو «الفن انفجار!» لديدارا) بنوع speech",
          "closestSliderMode": "voice-mimic"
        },
        {
          "key": "dramatic-scream",
          "name": "صرخة درامية أو ضحكة",
          "brief": "صرخة اسم أو ضحكة درامية أيقونية (مثل صرخة «ساسكييي!» أو «ناروتووو!» أو ضحكة مادارا/أوروتشيمارو أو زئير كوراما) بنوع sound-effect أو speech",
          "closestSliderMode": "voice-mimic"
        }
      ],
      "capacity": 80
    },
    {
      "familyKey": "episode-number",
      "name": "في أي حلقة؟",
      "description": "رقم الحلقة اللي صارت فيها لحظة يعرفها كل متابع. ما ينكشف فيها موت ولا نهاية. السؤال وجوابه من bank بالحرف (content-sources/anime/naruto/episode-number.json).",
      "playerSolve": "كم حلقة شفت قبل ما توصلها؟",
      "modality": "numeric-estimation",
      "evidenceType": "none",
      "closestSliderMode": "numeric-range",
      "scalability": "MEDIUM",
      "mechanicFit": {
        "combo": "DO_NOT_FORCE",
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
          "key": "big-moment",
          "name": "لحظة كبيرة",
          "brief": "The episode of a moment everybody remembers.",
          "closestSliderMode": "numeric-range",
          "evidenceType": "none",
          "capacity": 9
        }
      ],
      "capacity": 9,
      "bank": [
        {
          "key": "nar-ep-zabuza-death",
          "variant": "big-moment",
          "difficulty": "medium",
          "brief": "مات Zabuza في الحلقة 19 من Naruto.",
          "subject": [
            "Zabuza",
            "Zabuza Momochi",
            "زابوزا"
          ],
          "prompt": "في أي حلقة من Naruto مات Zabuza؟",
          "correctValue": 19,
          "slider": {
            "mode": "numeric-range",
            "min": 1,
            "max": 220,
            "step": 1,
            "unit": "حلقة"
          },
          "readings": [
            {
              "source": "Wikipedia: Naruto season 1",
              "url": "https://en.wikipedia.org/wiki/Naruto_season_1",
              "quote": "19 19 \"The Demon in the Snow\""
            },
            {
              "source": "Wikipedia: Naruto season 1",
              "url": "https://en.wikipedia.org/wiki/Naruto_season_1",
              "quote": "Honouring Zabuza's dying wish to place him beside Haku"
            },
            {
              "source": "Naruto Fandom: The Demon in the Snow",
              "url": "https://naruto.fandom.com/wiki/The_Demon_in_the_Snow",
              "quote": "is episode 19 of the original Naruto anime"
            }
          ]
        },
        {
          "key": "nar-ep-lee-weights",
          "variant": "big-moment",
          "difficulty": "easy",
          "brief": "رمى Rock Lee أوزانه في الحلقة 48 من Naruto.",
          "subject": [
            "Rock Lee",
            "روك لي"
          ],
          "prompt": "في أي حلقة من Naruto رمى Rock Lee أوزانه؟",
          "correctValue": 48,
          "slider": {
            "mode": "numeric-range",
            "min": 1,
            "max": 220,
            "step": 1,
            "unit": "حلقة"
          },
          "readings": [
            {
              "source": "Wikipedia: Naruto season 2",
              "url": "https://en.wikipedia.org/wiki/Naruto_season_2",
              "quote": "48 13 \"Gaara vs. Rock Lee: The Power of Youth Explodes!\""
            },
            {
              "source": "Wikipedia: Naruto season 2",
              "url": "https://en.wikipedia.org/wiki/Naruto_season_2",
              "quote": "Lee then removes the heavy leg weights he was wearing, drastically increasing his speed"
            },
            {
              "source": "Naruto Fandom: Gaara vs. Rock Lee: The Power of Youth Explodes!",
              "url": "https://naruto.fandom.com/wiki/Gaara_vs._Rock_Lee:_The_Power_of_Youth_Explodes!",
              "quote": "is episode 48 of the original Naruto anime … he has been wearing heavy leg weights and removes them"
            }
          ]
        },
        {
          "key": "nar-ep-valley-end",
          "variant": "big-moment",
          "difficulty": "medium",
          "brief": "انتهى قتال Naruto vs Sasuke في Valley of the End في الحلقة 134 من Naruto.",
          "subject": [
            "Naruto vs Sasuke",
            "Valley of the End"
          ],
          "prompt": "في أي حلقة من Naruto انتهى قتال Naruto وSasuke؟",
          "correctValue": 134,
          "slider": {
            "mode": "numeric-range",
            "min": 1,
            "max": 220,
            "step": 1,
            "unit": "حلقة"
          },
          "readings": [
            {
              "source": "Wikipedia: Naruto season 4",
              "url": "https://en.wikipedia.org/wiki/Naruto_season_4",
              "quote": "134 3 \"The End of Tears\""
            },
            {
              "source": "Wikipedia: Naruto season 4",
              "url": "https://en.wikipedia.org/wiki/Naruto_season_4",
              "quote": "The dome disappears and Sasuke stands over Naruto in victory"
            },
            {
              "source": "Naruto Fandom: The End of Tears",
              "url": "https://naruto.fandom.com/wiki/The_End_of_Tears",
              "quote": "is episode 134 of the original Naruto anime … revealing that Sasuke has emerged as the victor in their fight"
            }
          ]
        },
        {
          "key": "nar-ep-jiraiya-death",
          "variant": "big-moment",
          "difficulty": "easy",
          "brief": "مات Jiraiya في الحلقة 133 من Naruto Shippuden.",
          "subject": [
            "Jiraiya",
            "جيرايا"
          ],
          "prompt": "في أي حلقة من Naruto Shippuden مات Jiraiya؟",
          "correctValue": 133,
          "slider": {
            "mode": "numeric-range",
            "min": 1,
            "max": 500,
            "step": 1,
            "unit": "حلقة"
          },
          "readings": [
            {
              "source": "Wikipedia: Naruto: Shippuden season 6",
              "url": "https://en.wikipedia.org/wiki/Naruto:_Shippuden_season_6",
              "quote": "133 21 \"The Tale of Jiraiya the Gallant\""
            },
            {
              "source": "Wikipedia: Naruto: Shippuden season 6",
              "url": "https://en.wikipedia.org/wiki/Naruto:_Shippuden_season_6",
              "quote": "Pain then blasts him into the ocean, where Jiraiya dies happy"
            },
            {
              "source": "Naruto Fandom: The Tale of Jiraiya the Gallant (episode)",
              "url": "https://naruto.fandom.com/wiki/The_Tale_of_Jiraiya_the_Gallant_(episode)",
              "quote": "is episode 133 of the Naruto: Shippūden anime"
            }
          ]
        },
        {
          "key": "nar-ep-itachi-death",
          "variant": "big-moment",
          "difficulty": "easy",
          "brief": "مات Itachi في الحلقة 138 من Naruto Shippuden.",
          "subject": [
            "Itachi",
            "Itachi Uchiha",
            "ايتاشي"
          ],
          "prompt": "في أي حلقة من Naruto Shippuden مات Itachi؟",
          "correctValue": 138,
          "slider": {
            "mode": "numeric-range",
            "min": 1,
            "max": 500,
            "step": 1,
            "unit": "حلقة"
          },
          "readings": [
            {
              "source": "Wikipedia: Naruto: Shippuden season 6",
              "url": "https://en.wikipedia.org/wiki/Naruto:_Shippuden_season_6",
              "quote": "138 26 \"The End\""
            },
            {
              "source": "Wikipedia: Naruto: Shippuden season 6",
              "url": "https://en.wikipedia.org/wiki/Naruto:_Shippuden_season_6",
              "quote": "Itachi taps Sasuke on his forehead and collapses onto the ground, dead"
            },
            {
              "source": "Naruto Fandom: The End",
              "url": "https://naruto.fandom.com/wiki/The_End",
              "quote": "is episode 138 of the Naruto: Shippūden anime … proceeds to poke his forehead before collapsing down to the floor, dead"
            }
          ]
        },
        {
          "key": "nar-ep-pain-village",
          "variant": "big-moment",
          "difficulty": "medium",
          "brief": "دمّر Pain القرية في الحلقة 162 من Naruto Shippuden.",
          "subject": [
            "Pain",
            "بين"
          ],
          "prompt": "في أي حلقة من Naruto Shippuden دمّر Pain القرية؟",
          "correctValue": 162,
          "slider": {
            "mode": "numeric-range",
            "min": 1,
            "max": 500,
            "step": 1,
            "unit": "حلقة"
          },
          "readings": [
            {
              "source": "Wikipedia: Naruto: Shippuden season 8",
              "url": "https://en.wikipedia.org/wiki/Naruto:_Shippuden_season_8",
              "quote": "162 11 \"Pain to the World\""
            },
            {
              "source": "Wikipedia: Naruto: Shippuden season 8",
              "url": "https://en.wikipedia.org/wiki/Naruto:_Shippuden_season_8",
              "quote": "uses his gravity-manipulating Deva Path ability to completely destroy the Hidden Leaf Village"
            },
            {
              "source": "Naruto Fandom: Pain to the World",
              "url": "https://naruto.fandom.com/wiki/Pain_to_the_World",
              "quote": "is episode 162 of the Naruto: Shippūden anime"
            }
          ]
        },
        {
          "key": "nar-ep-hinata-love",
          "variant": "big-moment",
          "difficulty": "medium",
          "brief": "اعترفت Hinata بحبها في الحلقة 166 من Naruto Shippuden.",
          "subject": [
            "Hinata",
            "Hinata Hyūga",
            "هيناتا"
          ],
          "prompt": "في أي حلقة من Naruto Shippuden اعترفت Hinata بحبها؟",
          "correctValue": 166,
          "slider": {
            "mode": "numeric-range",
            "min": 1,
            "max": 500,
            "step": 1,
            "unit": "حلقة"
          },
          "readings": [
            {
              "source": "Wikipedia: Naruto: Shippuden season 8",
              "url": "https://en.wikipedia.org/wiki/Naruto:_Shippuden_season_8",
              "quote": "166 15 \"Confessions\""
            },
            {
              "source": "Wikipedia: Naruto: Shippuden season 8",
              "url": "https://en.wikipedia.org/wiki/Naruto:_Shippuden_season_8",
              "quote": "finally admitting her love for Naruto as she fights a losing battle against Pain"
            },
            {
              "source": "Naruto Fandom: Confessions",
              "url": "https://naruto.fandom.com/wiki/Confessions",
              "quote": "She tells Naruto that she loves him"
            }
          ]
        },
        {
          "key": "nar-ep-tobi-mask",
          "variant": "big-moment",
          "difficulty": "medium",
          "brief": "انكسر قناع Tobi في الحلقة 343 من Naruto Shippuden.",
          "subject": [
            "Tobi",
            "Obito Uchiha",
            "توبي"
          ],
          "prompt": "في أي حلقة من Naruto Shippuden انكسر قناع Tobi؟",
          "correctValue": 343,
          "slider": {
            "mode": "numeric-range",
            "min": 1,
            "max": 500,
            "step": 1,
            "unit": "حلقة"
          },
          "readings": [
            {
              "source": "Wikipedia: Naruto: Shippuden season 15",
              "url": "https://en.wikipedia.org/wiki/Naruto:_Shippuden_season_15",
              "quote": "343 23 \"Who Are You?\""
            },
            {
              "source": "Wikipedia: Naruto: Shippuden season 15",
              "url": "https://en.wikipedia.org/wiki/Naruto:_Shippuden_season_15",
              "quote": "the Rasengan shatters his mask"
            },
            {
              "source": "Naruto Fandom: Who Are You?",
              "url": "https://naruto.fandom.com/wiki/Who_Are_You%3F",
              "quote": "is episode 343 of the Naruto: Shippūden anime"
            }
          ]
        },
        {
          "key": "nar-ep-neji-death",
          "variant": "big-moment",
          "difficulty": "medium",
          "brief": "مات Neji في الحلقة 364 من Naruto Shippuden.",
          "subject": [
            "Neji",
            "Neji Hyūga",
            "نيجي"
          ],
          "prompt": "في أي حلقة من Naruto Shippuden مات Neji؟",
          "correctValue": 364,
          "slider": {
            "mode": "numeric-range",
            "min": 1,
            "max": 500,
            "step": 1,
            "unit": "حلقة"
          },
          "readings": [
            {
              "source": "Wikipedia: Naruto: Shippuden season 17",
              "url": "https://en.wikipedia.org/wiki/Naruto:_Shippuden_season_17",
              "quote": "364 3 \"The Ties That Bind\""
            },
            {
              "source": "Wikipedia: Naruto: Shippuden season 17",
              "url": "https://en.wikipedia.org/wiki/Naruto:_Shippuden_season_17",
              "quote": "including Neji, who dies saving Naruto and Hinata"
            },
            {
              "source": "Naruto Fandom: The Ties That Bind",
              "url": "https://naruto.fandom.com/wiki/The_Ties_That_Bind",
              "quote": "is episode 364 of the Naruto: Shippūden anime … Neji succumbs to his wounds"
            }
          ]
        }
      ]
    },
    {
      "familyKey": "character-height",
      "name": "كم طوله؟",
      "description": "طول شخصية مشهورة بالسنتيمتر، من الرقم الرسمي بس. السؤال وجوابه من bank بالحرف (content-sources/anime/naruto/height.json).",
      "playerSolve": "حطه جنب واحد تعرف طوله.",
      "modality": "numeric-estimation",
      "evidenceType": "none",
      "closestSliderMode": "numeric-range",
      "scalability": "MEDIUM",
      "mechanicFit": {
        "combo": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "status": "paused",
      "pausedReason": "قرار المالك 2026-12-31: «كم طول الشخصية» ممل.",
      "variants": [
        {
          "key": "height",
          "name": "كم طوله؟",
          "brief": "The official height of a character everybody knows.",
          "closestSliderMode": "numeric-range",
          "evidenceType": "none",
          "capacity": 12
        }
      ],
      "capacity": 12,
      "bank": [
        {
          "key": "nar-h-naruto",
          "variant": "height",
          "difficulty": "easy",
          "brief": "طول Naruto في Shippuden هو 166 سم.",
          "subject": [
            "Naruto",
            "Naruto Uzumaki",
            "ناروتو"
          ],
          "prompt": "كم سنتيمتر طول Naruto في Shippuden؟",
          "correctValue": 166,
          "slider": {
            "mode": "numeric-range",
            "min": 100,
            "max": 250,
            "step": 1,
            "unit": "سم"
          },
          "readings": [
            {
              "source": "Naruto Fandom: Naruto Uzumaki",
              "url": "https://naruto.fandom.com/wiki/Naruto_Uzumaki",
              "quote": "Part II: 166 cm 1.66 m"
            }
          ]
        },
        {
          "key": "nar-h-sasuke",
          "variant": "height",
          "difficulty": "medium",
          "brief": "طول Sasuke في Shippuden هو 168 سم.",
          "subject": [
            "Sasuke",
            "Sasuke Uchiha",
            "ساسكي"
          ],
          "prompt": "كم سنتيمتر طول Sasuke في Shippuden؟",
          "correctValue": 168,
          "slider": {
            "mode": "numeric-range",
            "min": 100,
            "max": 250,
            "step": 1,
            "unit": "سم"
          },
          "readings": [
            {
              "source": "Naruto Fandom: Sasuke Uchiha",
              "url": "https://naruto.fandom.com/wiki/Sasuke_Uchiha",
              "quote": "Part II: 168 cm 1.68 m"
            }
          ]
        },
        {
          "key": "nar-h-sakura",
          "variant": "height",
          "difficulty": "medium",
          "brief": "طول Sakura في Shippuden هو 161 سم.",
          "subject": [
            "Sakura",
            "Sakura Haruno",
            "ساكورا"
          ],
          "prompt": "كم سنتيمتر طول Sakura في Shippuden؟",
          "correctValue": 161,
          "slider": {
            "mode": "numeric-range",
            "min": 100,
            "max": 250,
            "step": 1,
            "unit": "سم"
          },
          "readings": [
            {
              "source": "Naruto Fandom: Sakura Haruno",
              "url": "https://naruto.fandom.com/wiki/Sakura_Haruno",
              "quote": "Part II: 161 cm 1.61 m"
            }
          ]
        },
        {
          "key": "nar-h-kakashi",
          "variant": "height",
          "difficulty": "easy",
          "brief": "طول Kakashi هو 181 سم.",
          "subject": [
            "Kakashi",
            "Kakashi Hatake",
            "كاكاشي"
          ],
          "prompt": "كم سنتيمتر طول Kakashi؟",
          "correctValue": 181,
          "slider": {
            "mode": "numeric-range",
            "min": 100,
            "max": 250,
            "step": 1,
            "unit": "سم"
          },
          "readings": [
            {
              "source": "Naruto Fandom: Kakashi Hatake",
              "url": "https://naruto.fandom.com/wiki/Kakashi_Hatake",
              "quote": "Part I: 181 cm 1.81 m"
            }
          ]
        },
        {
          "key": "nar-h-itachi",
          "variant": "height",
          "difficulty": "medium",
          "brief": "طول Itachi في Shippuden هو 178 سم.",
          "subject": [
            "Itachi",
            "Itachi Uchiha",
            "ايتاشي"
          ],
          "prompt": "كم سنتيمتر طول Itachi في Shippuden؟",
          "correctValue": 178,
          "slider": {
            "mode": "numeric-range",
            "min": 100,
            "max": 250,
            "step": 1,
            "unit": "سم"
          },
          "readings": [
            {
              "source": "Naruto Fandom: Itachi Uchiha",
              "url": "https://naruto.fandom.com/wiki/Itachi_Uchiha",
              "quote": "Part II: 178 cm 1.78 m"
            }
          ]
        },
        {
          "key": "nar-h-rock-lee",
          "variant": "height",
          "difficulty": "medium",
          "brief": "طول Rock Lee في Shippuden هو 172 سم.",
          "subject": [
            "Rock Lee",
            "روك لي"
          ],
          "prompt": "كم سنتيمتر طول Rock Lee في Shippuden؟",
          "correctValue": 172,
          "slider": {
            "mode": "numeric-range",
            "min": 100,
            "max": 250,
            "step": 1,
            "unit": "سم"
          },
          "readings": [
            {
              "source": "Naruto Fandom: Rock Lee",
              "url": "https://naruto.fandom.com/wiki/Rock_Lee",
              "quote": "Part II: 172 cm 1.72 m"
            }
          ]
        },
        {
          "key": "nar-h-might-guy",
          "variant": "height",
          "difficulty": "medium",
          "brief": "طول Might Guy هو 184 سم.",
          "subject": [
            "Might Guy",
            "قاي"
          ],
          "prompt": "كم سنتيمتر طول Might Guy؟",
          "correctValue": 184,
          "slider": {
            "mode": "numeric-range",
            "min": 100,
            "max": 250,
            "step": 1,
            "unit": "سم"
          },
          "readings": [
            {
              "source": "Naruto Fandom: Might Guy",
              "url": "https://naruto.fandom.com/wiki/Might_Guy",
              "quote": "Part I: 184 cm 1.84 m"
            }
          ]
        },
        {
          "key": "nar-h-kisame",
          "variant": "height",
          "difficulty": "medium",
          "brief": "طول Kisame هو 195 سم.",
          "subject": [
            "Kisame",
            "Kisame Hoshigaki",
            "كيسامي"
          ],
          "prompt": "كم سنتيمتر طول Kisame؟",
          "correctValue": 195,
          "slider": {
            "mode": "numeric-range",
            "min": 100,
            "max": 250,
            "step": 1,
            "unit": "سم"
          },
          "readings": [
            {
              "source": "Naruto Fandom: Kisame Hoshigaki",
              "url": "https://naruto.fandom.com/wiki/Kisame_Hoshigaki",
              "quote": "Part I: 195 cm 1.95 m"
            }
          ]
        },
        {
          "key": "nar-h-hinata",
          "variant": "height",
          "difficulty": "medium",
          "brief": "طول Hinata في Shippuden هو 160 سم.",
          "subject": [
            "Hinata",
            "Hinata Hyūga",
            "هيناتا"
          ],
          "prompt": "كم سنتيمتر طول Hinata في Shippuden؟",
          "correctValue": 160,
          "slider": {
            "mode": "numeric-range",
            "min": 100,
            "max": 250,
            "step": 1,
            "unit": "سم"
          },
          "readings": [
            {
              "source": "Naruto Fandom: Hinata Hyūga",
              "url": "https://naruto.fandom.com/wiki/Hinata_Hy%C5%ABga",
              "quote": "Part II: 160 cm 1.6 m"
            }
          ]
        },
        {
          "key": "nar-h-shikamaru",
          "variant": "height",
          "difficulty": "medium",
          "brief": "طول Shikamaru في Shippuden هو 170 سم.",
          "subject": [
            "Shikamaru",
            "Shikamaru Nara",
            "شيكامارو"
          ],
          "prompt": "كم سنتيمتر طول Shikamaru في Shippuden؟",
          "correctValue": 170,
          "slider": {
            "mode": "numeric-range",
            "min": 100,
            "max": 250,
            "step": 1,
            "unit": "سم"
          },
          "readings": [
            {
              "source": "Naruto Fandom: Shikamaru Nara",
              "url": "https://naruto.fandom.com/wiki/Shikamaru_Nara",
              "quote": "Part II: 170 cm 1.7 m"
            }
          ]
        },
        {
          "key": "nar-h-madara",
          "variant": "height",
          "difficulty": "medium",
          "brief": "طول Madara هو 179 سم.",
          "subject": [
            "Madara",
            "Madara Uchiha",
            "مادارا"
          ],
          "prompt": "كم سنتيمتر طول Madara؟",
          "correctValue": 179,
          "slider": {
            "mode": "numeric-range",
            "min": 100,
            "max": 250,
            "step": 1,
            "unit": "سم"
          },
          "readings": [
            {
              "source": "Naruto Fandom: Madara Uchiha",
              "url": "https://naruto.fandom.com/wiki/Madara_Uchiha",
              "quote": "Part II: 179 cm 1.79 m"
            }
          ]
        },
        {
          "key": "nar-h-deidara",
          "variant": "height",
          "difficulty": "hard",
          "brief": "طول Deidara هو 166 سم.",
          "subject": [
            "Deidara",
            "ديدارا"
          ],
          "prompt": "كم سنتيمتر طول Deidara؟",
          "correctValue": 166,
          "slider": {
            "mode": "numeric-range",
            "min": 100,
            "max": 250,
            "step": 1,
            "unit": "سم"
          },
          "readings": [
            {
              "source": "Naruto Fandom: Deidara",
              "url": "https://naruto.fandom.com/wiki/Deidara",
              "quote": "Part II: 166 cm 1.66 m"
            }
          ]
        }
      ]
    },
    {
      "familyKey": "whose-eyes",
      "name": "عيون مين؟",
      "description": "لقطة أنمي أصلية مقصوصة على العيون بس، لشخصية تنعرف من عيونها. الشخصيات المسموحة بس اللي في answers. الوجه كامل ما يبين، وما فيها كتابة ولا ترجمة ولا كوزبلاي. imageSubject: اسم الشخصية بالإنجليزي ثم «eyes close-up».",
      "playerSolve": "العيون لحالها تكفي.",
      "modality": "image",
      "evidenceType": "image",
      "imageAcquisition": "retrieve",
      "subjectPresentation": "close-up",
      "scalability": "MEDIUM",
      "mechanicFit": {
        "combo": "DO_NOT_FORCE",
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
          "key": "eyes",
          "name": "العيون",
          "brief": "The eyes alone filling the frame, from the anime itself.",
          "capacity": 8,
          "prompt": "عيون مين؟",
          "pictureFraming": "detail"
        }
      ],
      "capacity": 8,
      "answers": [
        {
          "answer": "Itachi",
          "accepted": [
            "إيتاشي"
          ],
          "search": "Itachi",
          "closeUpPart": "red Sharingan eyes with the long lines beneath them"
        },
        {
          "answer": "Kakashi",
          "accepted": [
            "كاكاشي"
          ],
          "search": "Kakashi",
          "closeUpPart": "one eye showing between the mask and the headband"
        },
        {
          "answer": "Gaara",
          "accepted": [
            "غارا"
          ],
          "search": "Gaara",
          "closeUpPart": "pale green eyes with thick black rings"
        },
        {
          "answer": "Hinata",
          "accepted": [
            "هيناتا"
          ],
          "search": "Hinata",
          "closeUpPart": "pale lavender eyes with no clear pupils"
        },
        {
          "answer": "Pain",
          "accepted": [
            "بين"
          ],
          "search": "Pain",
          "closeUpPart": "grey Rinnegan eyes with rings around the pupil"
        },
        {
          "answer": "Rock Lee",
          "accepted": [
            "روك لي"
          ],
          "search": "Rock Lee",
          "closeUpPart": "round black eyes under very thick eyebrows"
        },
        {
          "answer": "Orochimaru",
          "accepted": [
            "أوروتشيمارو"
          ],
          "search": "Orochimaru",
          "closeUpPart": "yellow snake eyes with purple markings"
        },
        {
          "answer": "Sasuke",
          "accepted": [
            "ساسكي"
          ],
          "search": "Sasuke",
          "closeUpPart": "black eyes or a red Sharingan"
        }
      ]
    },
    {
      "familyKey": "fight-length",
      "name": "كم حلقة طوّل القتال؟",
      "description": "كم حلقة أخذ قتال يعرفه كل متابع. العد من الحلقة اللي بدأ فيها للحلقة اللي انحسم فيها، والاثنتين محسوبتين. السؤال وجوابه من bank بالحرف (content-sources/anime/naruto/fight-length.json).",
      "playerSolve": "تذكّر كم ليلة استنيت نهايته.",
      "modality": "numeric-estimation",
      "evidenceType": "none",
      "closestSliderMode": "numeric-range",
      "scalability": "MEDIUM",
      "mechanicFit": {
        "combo": "DO_NOT_FORCE",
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
          "key": "fight-length",
          "name": "كم حلقة؟",
          "brief": "How many episodes a fight every fan knows ran, first and last included.",
          "closestSliderMode": "numeric-range",
          "evidenceType": "none",
          "capacity": 3
        }
      ],
      "capacity": 3,
      "bank": [
        {
          "key": "nr-fight-pain",
          "variant": "fight-length",
          "difficulty": "easy",
          "brief": "قتال Naruto وPain: من الحلقة 163 إلى الحلقة 169، يعني 7 حلقات. العد من الحلقة اللي بدأ فيها القتال للحلقة اللي انحسم فيها، والاثنتين محسوبتين.",
          "subject": [
            "Naruto",
            "Pain",
            "ناروتو",
            "بين"
          ],
          "prompt": "كم حلقة طوّل قتال Naruto وPain؟",
          "correctValue": 7,
          "slider": {
            "mode": "numeric-range",
            "min": 1,
            "max": 20,
            "step": 1,
            "unit": "حلقة"
          },
          "readings": [
            {
              "source": "Wikipedia: Naruto: Shippuden season 8",
              "url": "https://en.wikipedia.org/wiki/Naruto:_Shippuden_season_8",
              "quote": "163: Naruto confronts Pain as his other Five Paths reappear"
            },
            {
              "source": "Wikipedia: Naruto: Shippuden season 8",
              "url": "https://en.wikipedia.org/wiki/Naruto:_Shippuden_season_8",
              "quote": "169: Naruto finally defeats Pain with his final Rasengan"
            },
            {
              "source": "CBR: 10 Longest Fights In Shonen Anime, Ranked By Number Of Episodes",
              "url": "https://www.cbr.com/shonen-anime-longest-fights-number-of-episodes-naruto-one-piece/",
              "quote": "Naruto Vs Pain (Naruto: Shippuden) 7 Episodes"
            }
          ]
        },
        {
          "key": "nr-fight-itachi",
          "variant": "fight-length",
          "difficulty": "medium",
          "brief": "قتال Sasuke وItachi الأخير: من الحلقة 135 إلى الحلقة 138، يعني 4 حلقات. العد من الحلقة اللي بدأ فيها القتال للحلقة اللي انحسم فيها، والاثنتين محسوبتين.",
          "subject": [
            "Sasuke",
            "Itachi",
            "ساسكي",
            "إيتاشي"
          ],
          "prompt": "كم حلقة طوّل قتال Sasuke وItachi الأخير؟",
          "correctValue": 4,
          "slider": {
            "mode": "numeric-range",
            "min": 1,
            "max": 20,
            "step": 1,
            "unit": "حلقة"
          },
          "readings": [
            {
              "source": "Wikipedia: Naruto: Shippuden season 6",
              "url": "https://en.wikipedia.org/wiki/Naruto:_Shippuden_season_6",
              "quote": "135: the fated battle between the two brothers begins"
            },
            {
              "source": "Wikipedia: Naruto: Shippuden season 6",
              "url": "https://en.wikipedia.org/wiki/Naruto:_Shippuden_season_6",
              "quote": "138: Itachi taps Sasuke on his forehead and collapses onto the ground, dead"
            }
          ]
        },
        {
          "key": "nr-fight-lee-gaara",
          "variant": "fight-length",
          "difficulty": "medium",
          "brief": "قتال Rock Lee وGaara: من الحلقة 48 إلى الحلقة 50، يعني 3 حلقات. العد من الحلقة اللي بدأ فيها القتال للحلقة اللي انحسم فيها، والاثنتين محسوبتين.",
          "subject": [
            "Rock Lee",
            "Gaara",
            "روك لي",
            "غارا"
          ],
          "prompt": "كم حلقة طوّل قتال Rock Lee وGaara؟",
          "correctValue": 3,
          "slider": {
            "mode": "numeric-range",
            "min": 1,
            "max": 20,
            "step": 1,
            "unit": "حلقة"
          },
          "readings": [
            {
              "source": "Fandom: Gaara vs. Rock Lee: The Power of Youth Explodes!",
              "url": "https://naruto.fandom.com/wiki/Gaara_vs._Rock_Lee:_The_Power_of_Youth_Explodes!",
              "quote": "48: Rock Lee is set to fight against Gaara"
            },
            {
              "source": "Fandom: The Fifth Gate: A Splendid Ninja is Born",
              "url": "https://naruto.fandom.com/wiki/The_Fifth_Gate:_A_Splendid_Ninja_is_Born",
              "quote": "50: Lee opens the Fifth Gate, and uses his most powerful attack"
            }
          ]
        }
      ]
    },
    {
      "familyKey": "opening-views",
      "name": "كم مشاهدة للأوبننق؟",
      "description": "كم مليون مشاهدة للرفعة الرسمية لأوبننق أيقوني، بتاريخ القراءة. ما يدخل إلا الأوبننق اللي رفعته الرسمية هي الأعلى مشاهدة. الأغنية تشتغل مع السؤال. السؤال وجوابه من bank بالحرف (content-sources/anime/naruto/opening-views.json).",
      "playerSolve": "اسمعه وقدّر كم واحد عاده مثلك.",
      "modality": "audio",
      "evidenceType": "audio",
      "closestSliderMode": "numeric-range",
      "scalability": "MEDIUM",
      "mechanicFit": {
        "combo": "DO_NOT_FORCE",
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
          "key": "opening-views",
          "name": "كم مليون؟",
          "brief": "The views of an iconic opening's official upload on the day they were read.",
          "closestSliderMode": "numeric-range",
          "evidenceType": "audio",
          "capacity": 3
        }
      ],
      "capacity": 3,
      "bank": [
        {
          "key": "nr-op-blue-bird",
          "variant": "opening-views",
          "difficulty": "easy",
          "brief": "أوبننق «Blue Bird» (Ikimonogakari): 107,615,535 مشاهدة على يوتيوب يوم 31 ديسمبر 2026.",
          "subject": [
            "Blue Bird"
          ],
          "prompt": "كم مليون مشاهدة يوتيوب لـ«Blue Bird» بنهاية 2026؟",
          "correctValue": 108,
          "slider": {
            "mode": "numeric-range",
            "min": 0,
            "max": 200,
            "step": 1,
            "unit": "مليون"
          },
          "readings": [
            {
              "source": "YouTube",
              "url": "https://www.youtube.com/watch?v=KpsJWFuVTdI",
              "quote": "いきものがかり 『ブルーバード』Music Video: 107615535 views on 2026-12-31"
            }
          ],
          "song": {
            "trackId": 1536256935,
            "title": "Blue Bird",
            "singer": "Ikimonogakari"
          }
        },
        {
          "key": "nr-op-silhouette",
          "variant": "opening-views",
          "difficulty": "easy",
          "brief": "أوبننق «Silhouette» (KANA-BOON): 372,653,178 مشاهدة على يوتيوب يوم 31 ديسمبر 2026.",
          "subject": [
            "Silhouette"
          ],
          "prompt": "كم مليون مشاهدة يوتيوب لـ«Silhouette» بنهاية 2026؟",
          "correctValue": 375,
          "slider": {
            "mode": "numeric-range",
            "min": 0,
            "max": 1000,
            "step": 5,
            "unit": "مليون"
          },
          "readings": [
            {
              "source": "YouTube",
              "url": "https://www.youtube.com/watch?v=dlFA0Zq1k2A",
              "quote": "KANA-BOON - Silhouette: 372653178 views on 2026-12-31"
            }
          ],
          "song": {
            "trackId": 1538157315,
            "title": "Silhouette",
            "singer": "KANA-BOON"
          }
        },
        {
          "key": "nr-op-haruka-kanata",
          "variant": "opening-views",
          "difficulty": "medium",
          "brief": "أوبننق «Haruka Kanata» (Asian Kung-Fu Generation): 114,549,244 مشاهدة على يوتيوب يوم 31 ديسمبر 2026.",
          "subject": [
            "Haruka Kanata"
          ],
          "prompt": "كم مليون مشاهدة يوتيوب لـ«Haruka Kanata» بنهاية 2026؟",
          "correctValue": 115,
          "slider": {
            "mode": "numeric-range",
            "min": 0,
            "max": 200,
            "step": 1,
            "unit": "مليون"
          },
          "readings": [
            {
              "source": "YouTube",
              "url": "https://www.youtube.com/watch?v=nJ6A6GC_ki4",
              "quote": "ASIAN KUNG-FU GENERATION - Haruka Kanata: 114549244 views on 2026-12-31"
            }
          ],
          "song": {
            "trackId": 1536394884,
            "title": "Haruka Kanata",
            "singer": "Asian Kung-Fu Generation"
          }
        }
      ]
    },
    {
      "familyKey": "hair-colour",
      "name": "وش لون شعره؟",
      "description": "صورة أصلية لشخصية مشهورة، تنعرض أبيض وأسود وقت السؤال ويرجع لونها مع الجواب. الشخصيات بس من القائمة، ولون شعرهم ثابت. ممنوع الشعر الأسود لأنه يبين، وممنوع اللي يتغير لون شعره.",
      "playerSolve": "تذكّر لون شعر الشخصية.",
      "modality": "image",
      "evidenceType": "image",
      "imageAcquisition": "retrieve",
      "subjectPresentation": "black-and-white",
      "scalability": "MEDIUM",
      "mechanicFit": {
        "combo": "DO_NOT_FORCE",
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
          "key": "his",
          "name": "شخصية ولد",
          "brief": "A real anime picture of the listed male character with the whole hair in view.",
          "prompt": "وش لون شعره؟",
          "capacity": 8
        },
        {
          "key": "hers",
          "name": "شخصية بنت",
          "brief": "A real anime picture of the listed female character with the whole hair in view.",
          "prompt": "وش لون شعرها؟",
          "capacity": 6
        }
      ],
      "capacity": 14
    },
    {
      "familyKey": "technique-name",
      "name": "وش اسم الحركة؟",
      "description": "صورة أصلية من الأنمي لحركة مشهورة وهي تنسوى، بس من القائمة. بلا كتابة ولا اسم.",
      "playerSolve": "اعرف الحركة من شكلها.",
      "modality": "image",
      "evidenceType": "image",
      "imageAcquisition": "retrieve",
      "scalability": "MEDIUM",
      "mechanicFit": {
        "combo": "DO_NOT_FORCE",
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
          "key": "technique",
          "name": "الحركة",
          "brief": "A real anime frame of the listed technique being done.",
          "prompt": "وش اسم الحركة؟",
          "capacity": 11
        }
      ],
      "capacity": 11
    },
    {
      "familyKey": "whose-symbol",
      "name": "شعار مين؟",
      "description": "الشعار الأصلي لمجموعة مشهورة من القائمة، لحاله أو على علم أو عصابة. المحرك ما يرسم الشعار أبدًا.",
      "playerSolve": "اعرف المجموعة من شعارها.",
      "modality": "image",
      "evidenceType": "image",
      "imageAcquisition": "retrieve",
      "scalability": "MEDIUM",
      "mechanicFit": {
        "combo": "DO_NOT_FORCE",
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
          "key": "symbol",
          "name": "الشعار",
          "brief": "The real emblem of the listed group, clear and large, with no writing.",
          "prompt": "شعار مين؟",
          "capacity": 8
        }
      ],
      "capacity": 8
    },
    {
      "familyKey": "what-is-this",
      "name": "وش اسم هذا؟",
      "description": "صورة أصلية من الأنمي لغرض أو مكان مشهور من القائمة. بلا كتابة ولا اسم.",
      "playerSolve": "اعرف الغرض أو المكان من شكله.",
      "modality": "image",
      "evidenceType": "image",
      "imageAcquisition": "retrieve",
      "scalability": "MEDIUM",
      "mechanicFit": {
        "combo": "DO_NOT_FORCE",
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
          "key": "thing",
          "name": "الغرض",
          "brief": "A real anime picture of the listed object, clear and large.",
          "prompt": "وش اسم هذا؟",
          "capacity": 8
        },
        {
          "key": "place",
          "name": "المكان",
          "brief": "A real anime picture of the listed place.",
          "prompt": "وش اسم هذا المكان؟",
          "capacity": 2
        }
      ],
      "capacity": 10
    },
    {
      "familyKey": "missing-part",
      "name": "وش الناقص؟ (موقوفة)",
      "description": "صورة أصلية انمسح منها شي واحد معروف (خطوط خد ناروتو، نقاط راس كريلين). المحرك ما يرسم الشخصية، بس يمسح من صورتها الحقيقية.",
      "playerSolve": "اعرف وش انمسح من الصورة.",
      "modality": "image",
      "evidenceType": "image",
      "imageAcquisition": "retrieve",
      "scalability": "LOW",
      "mechanicFit": {
        "combo": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "EXCELLENT",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "match"
      ],
      "status": "paused",
      "pausedReason": "تجربة 2026-12-31 على أربع صور: المسح المجاني يضبط على البشرة السادة، بس كل صورة تحتاج تحديد باليد، والقبعة وأي شي وراه رسم ما ينمسح مجانًا. تنتظر قرار المالك بعد صور قبل وبعد.",
      "variants": [
        {
          "key": "erased",
          "name": "الشي الناقص",
          "brief": "The real picture with one known mark erased.",
          "prompt": "وش الناقص؟",
          "capacity": 4
        }
      ],
      "capacity": 4
    }
  ]
}
```
