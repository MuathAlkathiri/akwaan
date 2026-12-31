# Scope Knowledge Profile: one-piece

## Identity / Boundaries
- Scope `anime.one-piece` covers the canonical Toei TV anime continuity of *One Piece* through adapted Egghead episodes (D-110 — no spoiler cap on adapted anime, strictly no unadapted manga).
- **Strictly excluded:** unadapted manga events and characters (Elbaf, Loki, God's Knights, manga-only Egghead reveals), Netflix live-action series, video games, non-canon movie plots (e.g., *Film Red* / *Strong World* / *Stampede* plot events), and TV filler arcs (Warship Island, G-8, Spa Island, Silver Mine, etc.).
- Single-anime scope: never ask which anime a character belongs to or mix in characters from other anime worlds.

## Experience-Native Knowledge
- What real *One Piece* fans carry in memory from watching the series: iconic epithets (`صياد القراصنة`, `جراح الموت`, `ملك الظلام`, `الشبح السماوي`), Devil Fruits and signature named attacks, pirate crews, ships, Marine ranks, Yonko/Warlord lineups by era, legendary arcs (Alabasta, Enies Lobby, Marineford, Dressrosa, Whole Cake Island, Wano, adapted Egghead), and unforgettable speeches/quotes.

## Strong Content Territories
- **Bomb (`character-frame`):** Clean, iconic adapted Toei anime frames of memorable characters across eras (Straw Hats, Yonko, Warlords, Admirals, Supernovas, key arc allies & villains).
- **RYO (`read-your-opponent`):** Devil Fruits & anime-confirmed awakenings (`devil-fruit-owner`), signature named attacks (`technique-owner`), iconic epithets (`epithet-to-character`), pirate crews (`crew-member`) cleanly split from Marines/World Government/Revolutionary Army (`faction-member`), named blades & relics (`weapon-or-relic`), mentor-student lineages (`mentor-student`), legendary quotes (`quote-speaker`), era-pinned Marine/pirate ranks (`rank-or-tier`), name fragments/aliases (`name-fragment`), 4-option chronological debut order (`first-appearance-order`), odd-one-out (`odd-one-out`), and specific Haki/fighting forms (`haki-or-form`).
- **Combo (`combo` — Character Autocomplete):** Uses the Scope's character-name autocomplete library (`/admin/answer-aliases`). Every active Combo question MUST resolve to a **single canonical character name** (`epithet-to-character`, `technique-owner`, `quote-speaker`, `weapon-or-relic`, `mentor-student` [no `inherited-style`], `rank-or-tier` [`top`/`unique` single seat holders only], `character-frame`, `devil-fruit-owner`, `haki-or-form` [no `conquerors`]). Non-character families (`faction-member`, `name-fragment`, `crew-member`) are paused for `combo` only (`pausedFor: ["combo"]`) while remaining active for RYO.
- **Closest (`closest`):** Journey sequence placement between two well-known anchors (`order-position` using `between-anchors`), era-pinned or retired fixed bounties in million Berries (`bounty-estimate` using `numeric-references`), and completed non-drifting large figures ≥ 15 (`anime-estimation` using `numeric-references`).

## Weak / Boring Territories
- Live or unlabeled bounties without an explicit arc snapshot (bounties change constantly across arcs).
- Exact episode numbers, chapter numbers, TV broadcast dates, and movie release years.
- Wiki/SBS trivia such as exact character ages, heights, blood types, and favorite foods.
- Filler-arc characters/villains, minor fodder Marines/pirates, and lookalike clones or generic background designs.

## Evidence Opportunities
- **Primary image source:** `onepiece.fandom.com` via `pictureSubject` (`realm: "in-anime"`, `fandomWiki: "onepiece"`) with Brave anime screenshot fallback.
- **Strictly blocked visuals:** wanted/bounty posters (they print the character's name directly on the image), manga scans, Netflix live-action stills, real-world cosplayers, stat/power charts, fan art, and subtitled or watermarked frames.
- **Fact verification:** Keep `factualClaims` concise, concrete, and written in clean English (e.g., `"Trafalgar Law ate the Ope Ope no Mi, a Paramecia-type Devil Fruit."`) so web/wiki fact-checking resolves unambiguously.

## Terminology / Aliases
- Use natural, conversational Saudi Arabic phrasing (D-001 / D-124) — avoid textbook MSA stiffness or awkward literal translations.
- Stick to established Arabic *One Piece* fandom spellings:
  - **Straw Hats:** `لوفي`، `زورو`، `سانجي`، `نامي`، `أوسوب`، `تشوبر`، `نيكو روبين` (أو `روبين`)، `فرانكي`، `بروك`، `جينبي` / `جيمبي`.
  - **Major characters:** `ترافالغار لو`، `دوفلامينغو`، `كروكودايل`، `كاتاكوري`، `شانكس`، `ميهوك`، `ريلي`، `اللحية البيضاء`، `اللحية السوداء`، `أكاينو`، `أوكيجي`، `كيزارو`، `فوجيتورا`، `ريوكوغيو`.
  - **Core institutions & terms:** `اليونكو`، `التشيبوكاي`، `سايفر بول` (`CP9` / `CP0`)، `الهاكي` (`هاكي التسليح`، `هاكي الملاحظة`، `هاكي الملوك`).

## Ambiguity Traps
- **Changing titles, ranks, and memberships:** Yonko lineups, Seven Warlords (now abolished), Marine Admirals/Fleet Admirals, and crew rosters shift across eras — **always pin the arc or era** (e.g., `قبل السنتين`، `في حرب المارينفورد`، `بعد آرك وانو`).
- **Transferred Devil Fruits:** Always name the era or user context for fruits that changed owners: `ميرا ميرا` (إيس ← سابو)، `غورا غورا` (اللحية البيضاء ← اللحية السوداء)، `سوكي سوكي` (أبسالوم ← شيريو)، `باري باري` (كروزومي سيميمارو ← بارتولوميو)، `ماني ماني` (كروزومي هيغوراشي ← بون كلاي)، `سورو سورو` (كارميل ← بيغ مام).
- **Transferred swords:** Always pin the wielder/era for `إنما` (أودين ← زورو)، `شوسوي` (ريوما ← زورو ← أُعيد لوانو)، `أمي نو هاباكيري` (أودين ← مومونوسكي).
- **Secret identities & aliases:** Do not conflate disguised aliases with separate characters unless the question explicitly tests the alias (`سوجيكينغ` / أوسوب، `لوسي` / لوفي وسابو، `كوموراساكي` / هيوري، `كامازو` / كيلر).
- **Luffy's Devil Fruit dual naming:** Known throughout most of the series as `غومو غومو` (المطاط) and revealed in Wano as `هيتو هيتو: نموذج نيكا` — handle explicitly so neither name contradicts the other.
- **Fakeout deaths:** Never use survived fakeout deaths as "died" in `odd-one-out.fate` or trivia (`بيل`، `كينيمون`، `باوند`، `سابو`، `ساول`).

## Scope-Specific Taste
- Every question should feel like a genuine *One Piece* fandom moment — clever, fair, and immediately grounded in the anime.
- **RYO (D-043):** Always strictly 4 plausible, same-tier options with one indisputable answer and healthy 40–80% uncertainty (no giveaway trivia like "Who is the captain of the Straw Hats?" and no cross-tier filler distractors).
- **Combo (Character Autocomplete):** Every answer must be one indisputable canonical character name matching the character library (no crew/organization/fruit/technique/rank names or name fragments).
- **Bomb:** Clean, high-resolution, recognizable anime frames with zero wanted posters, zero live-action stills, and zero embedded text.

### Legacy Taxonomy Data:
# One Piece Knowledge

## Identity and Vocabulary

Core vocabulary includes pirates, Marines, crews, captains, islands, seas,
Grand Line, New World, Devil Fruits, Haki, bounties, ships, factions, titles,
and named arcs. Use established Arabic fandom spellings with verified English
or romanized aliases.

## Safe Entity Sets

- Straw Hat crew and other established crews within the spoiler boundary.
- Marines, Revolutionary Army, World Government institutions, and named factions.
- Islands, kingdoms, ships, weapons, symbols, abilities, and major events.

## Stable Relationships and Classifications

Crew membership, institutional affiliation, captain-to-crew association,
island-to-sea placement, ability type, and arc-era presence are useful only when
the selected era makes membership deterministic.

## Numeric Dimensions

Bounties, counts, sequence positions, and dates require an explicit canonical
snapshot because many change over time. Never use a live or unlabeled value.

## Media Anchors

Distinctive flags, ships, islands, uniforms, weapons, transformations, voices,
and bounded event frames. Remove subtitles, titles, watermarks, and visible names.

## Ambiguity and Sources

Continuity, translation, temporary alliances, and evolving titles are common
ambiguity risks. Prefer official anime material and licensed reference data;
record the spoiler endpoint and source date with every unstable claim.

---

## Mechanic Compatibility Matrix

| # | Family Slug | Arabic Name | الكومبو | RYO | Bomb | Closest | Primary Media | Typical Phone Interaction |
|---|---|---|:---:|:---:|:---:|:---:|---|---|
| 1 | `epithet-to-character` | اللقب للشخصية | **EXCELLENT** | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Multiple Choice (4 options) · الكومبو: Match (typed or spoken) |
| 2 | `technique-owner` | صاحب التقنية | **EXCELLENT** | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Multiple Choice (4 options) · الكومبو: Match (typed or spoken) |
| 3 | `quote-speaker` | من قال هذي الجملة | **EXCELLENT** | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Multiple Choice (4 options) · الكومبو: Match (typed or spoken) |
| 4 | `weapon-or-relic` | السلاح وصاحبه | **EXCELLENT** | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Multiple Choice (4 options) · الكومبو: Match (typed or spoken) |
| 5 | `mentor-student` | من علّم من | **GOOD** | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Multiple Choice (4 options) · الكومبو: Match (typed or spoken) |
| 6 | `faction-member` | الانتماء | **EXCELLENT** | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Multiple Choice (4 options) · الكومبو: موقوفة (جوابها منظمة لا شخصية) |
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
| 23 | `devil-fruit-owner` | الفاكهة وصاحبها | **EXCELLENT** | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Multiple Choice (4 options) · الكومبو: Match (typed or spoken) |
| 24 | `bounty-estimate` | المكافأة | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Text only | 1D Numeric Slider (With Reference Anchors) |
| 25 | `crew-member` | الطاقم (موقوفة) | **EXCELLENT** | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Multiple Choice (4 options) · الكومبو: موقوفة (جوابها طاقم لا شخصية) |
| 26 | `haki-or-form` | الهاكي والأشكال | **EXCELLENT** | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text Layout | Multiple Choice (4 options) · الكومبو: Match (typed or spoken) |
| 27 | `anime-estimation` | تقديرات من عالم الأنمي (موقوفة) | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Text only | 1D Numeric Slider (With Reference Anchors) |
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

---

## Machine-Readable Family Catalog

الكتلة أدناه هي الصورة المهيكلة لعوائل هذا السكوب. أعمدتها الأربعة هي لوح العالم كما يحدده §3.1 من الرودماب: توقيع الأنمي «الكومبو» مع النواة المشتركة — اقرأ خصمك ومين أقرب والقنبلة. الكومبو يعتمد مكتبة الإكمال التلقائي لأسماء الشخصيات (`/admin/answer-aliases`) ويحمل درجة صعوبته على السؤال نفسه (1–4)، فالعائلة النشطة له يجب أن يكون جوابها دائمًا اسم شخصية واحدًا معتمدًا في المكتبة. والقنبلة تفرض صورة واحدة ونصًّا مجرّدًا: الصورة هي السؤال.

```akwaan-families
{
  "version": 1,
  "scope": "anime.one-piece",
  "audioSource": "game-youtube",
  "pictureSubject": {
    "realm": "in-anime",
    "title": "One Piece",
    "titleAr": "ون بيس",
    "fandomWiki": "onepiece",
    "example": "Roronoa Zoro, One Piece",
    "realWorldExample": "Roronoa Zoro cosplayer, Netflix live-action actor, or wanted bounty poster with printed name",
    "unpicturable": [
      {
        "kind": "wanted-poster",
        "terms": [
          "wanted poster",
          "bounty poster",
          "wanted",
          "ملصق مطلوب",
          "ملصق مكافأة",
          "بوستر مكافأة"
        ],
        "reason": "One Piece wanted/bounty posters print the character's full name directly across the poster, leaking the answer immediately.",
        "instead": "a clean Toei anime screenshot showing the character directly in an episode scene with no wanted poster border or text."
      },
      {
        "kind": "live-action",
        "terms": [
          "live action",
          "live-action",
          "netflix",
          "لايف أكشن",
          "نتفليكس"
        ],
        "reason": "Netflix live-action adaptation stills are outside the canonical Toei anime continuity for anime.one-piece.",
        "instead": "an authentic animated frame from the canonical Toei One Piece TV anime through adapted Egghead episodes."
      }
    ]
  },
  "families": [
    {
      "familyKey": "epithet-to-character",
      "name": "اللقب للشخصية",
      "description": "لقب شهير اشتهرت به شخصية في أنمي ون بيس (بصياغة سعودية طبيعية، وأربعة خيارات متقاربة في اقرأ خصمك بدون تلميحات مزدوجة وبدون محتوى مانجا غير مقتبس). في الكومبو الجواب دائمًا اسم شخصية معتمد في مكتبة الإكمال التلقائي.",
      "playerSolve": "الألقاب في ون بيس تعكس الفاكهة أو السمعة أو السلاح؛ اربط اللقب بصاحبه وميّزه بين أقرانه.",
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
          "brief": "لقب معروف لعضو طاقم أو حليف رئيسي (مثل «جراح الموت» أو «روح السماء») مع 4 خيارات من نفس الفئة وبعيدًا عن الألقاب البديهية المكشوفة"
        },
        {
          "key": "villain",
          "name": "خصم",
          "brief": "لقب خصم أو تشيبوكاي أو قائد يونكو في الأنمي المقتبس (مثل «الشبح السماوي» أو «الجفاف») مع 4 خيارات متكافئة"
        },
        {
          "key": "mentor",
          "name": "معلّم أو أسطورة",
          "brief": "لقب شخصية معلّمة أو أسطورة بحرية/قرصان (مثل «ملك الظلام» أو «بطل البحرية» أو «السيف الأعظم») مع تثبيت السياق عند الحاجة"
        },
        {
          "key": "side",
          "name": "شخصية ثانوية",
          "brief": "لقب شخصية جانبية معروفة لدى المتابعين (سوبرنوفا، قائد أسطول، نائب أدميرال) بـ 4 خيارات من نفس الطبقة"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "technique-owner",
      "name": "صاحب التقنية",
      "description": "اسم هجمة أو تقنية حصرية لشخصية واحدة في أنمي ون بيس المقتبس (بصياغة سعودية سلسة، وأربعة خيارات من نفس الفئة، وممنوع التقنيات المشتركة أو تقنيات المانجا غير المقتبسة). في الكومبو الجواب دائمًا اسم الشخصية صاحب التقنية من مكتبة الإكمال التلقائي (لا اسم التقنية).",
      "playerSolve": "اسم الهجمة في ون بيس يفضح أسلوب القتال أو الفاكهة أو لغة الشخصية.",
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
          "brief": "هجمة باسم مميّز وحصري لشخصية واحدة (مثل Room / Shambles للو، أو Diable Jambe لسانجي، أو Birdcage لدوفلامينغو) مع 4 خيارات من نفس المستوى"
        },
        {
          "key": "rare",
          "name": "تقنية نادرة",
          "brief": "هجمة ظهرت في معارك معدودة وتُميّز المتابع المتعمق (حصرية لصاحبها فقط وبـ 4 خيارات متقاربة)"
        },
        {
          "key": "shared",
          "name": "تقنية مشتركة",
          "brief": "تقنية يعرفها أكثر من واحد",
          "status": "paused",
          "pausedReason": "فخ تعدد الإجابات الصحيحة في اقرأ خصمك (مثل غالاكسي/كاموساري/روكوشيكي المشتركة بين أكثر من شخصية)."
        },
        {
          "key": "final",
          "name": "التقنية الحاسمة",
          "brief": "هجمة قاضية حصرية في مواجهة كبرى بالأنمي المقتبس (مثل King Kong Gun أو Damned Punk أو Bajrang Gun) مع 4 خيارات متقاربة"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "quote-speaker",
      "name": "من قال هذي الجملة",
      "description": "جملة أيقونية قالها شخص واحد بعينه في أنمي ون بيس المقتبس (بصياغة عربية دقيقة ومألوفة للمتابعين، و4 خيارات متقاربة بدون جمل ردّدها أكثر من شخص). في الكومبو الجواب دائمًا اسم الشخصية القائل من مكتبة الإكمال التلقائي. بس الجمل اللي يعرفها أي متابع للأنمي، حتى اللي ما حفظ الحلقات. لو الجملة تحتاج تتذكر مشهد بعينه، اتركها.",
      "playerSolve": "نبرة الجملة وموقفها العاطفي أو الفلسفي يدلان على قائلها فورًا.",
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
          "name": "قسَم أو حلم",
          "brief": "جملة عهد أو حلم شهير قالها شخص واحد فقط في الأنمي (مثل قسم زورو بعد هزيمته أمام ميهوك أو حلم اللحية السوداء) مع 4 خيارات plausible"
        },
        {
          "key": "farewell",
          "name": "وداع أو لحظة مؤثرة",
          "brief": "جملة في لحظة فراق أو تضحية شهيرة (مثل خطاب الدكتور هيرولوك أو وداع إيس أو «أريد أن أعيش» لروبين) بلا تلميح يفضح الإجابة"
        },
        {
          "key": "challenge",
          "name": "تحدٍّ أو خطاب معركة",
          "brief": "جملة تحدٍّ أو فلسفة شهيرة في مواجهة (مثل خطاب دوفلامينغو عن العدالة في المارينفورد أو إعلان اللحية البيضاء) بـ 4 خيارات من نفس الوزن"
        },
        {
          "key": "meme",
          "name": "جملة متداولة",
          "brief": "جملة أيقونية متداولة بين جمهور ون بيس (مثل «لم يحدث شيء» لزورو أو «هل سبق وتعرّضت للركل بسرعة الضوء؟» لكيزارو) حصرية لقائل واحد"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "weapon-or-relic",
      "name": "السلاح وصاحبه",
      "description": "سلاح مسمّى أو أداة شهيرة في أنمي ون بيس، واللاعب يحدد صاحبها (مع إلزام تثبيت الحقبة للسيوف المنقولة مثل إنما وشوسوي وأمي نو هاباكيري، و4 خيارات متقاربة). في الكومبو الجواب دائمًا اسم الشخصية صاحب السلاح (لا اسم السلاح) من مكتبة الإكمال التلقائي.",
      "playerSolve": "السيوف والأسلحة المسمّاة في ون بيس ترتبط بأسلوب قتال صاحبها ورتبته.",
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
          "brief": "سيف معروف لشخصية واحدة (مثل يورو لميهوك، غريفون لشانكس، كيكوكو للو، رايجو لشيريو) أو سيف منقول مع تثبيت الحقبة بوضوح"
        },
        {
          "key": "relic",
          "name": "أداة أو سلاح خاص",
          "brief": "أداة قتالية أو غرض مميّز (مثل الكليما تاكت لنامي، الكابوتو لأوسوب، رمح موغورا لكاتاكوري، عصا كايدو هاسايكاي) بـ 4 خيارات من نفس الفئة"
        },
        {
          "key": "named",
          "name": "سلاح له اسم",
          "brief": "سلاح يُعرف باسمه الخاص في الأنمي (مثل موراكوموغيري للحية البيضاء، نابوليون لبيغ مام، إيس لغول دي روجر) بـ 4 خيارات متكافئة"
        },
        {
          "key": "inherited",
          "name": "سلاح موروث",
          "brief": "سلاح انتقل بين شخصيتين (مثل وادو إيتشيمونجي، إنما، شوسوي، أمي نو هاباكيري) مع تحديد واضح لمن حمله أولًا أو لمن آل إليه في آرك معيّن"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "mentor-student",
      "name": "من علّم من",
      "description": "علاقة تدريب أو تعليم واضحة ومباشرة في أنمي ون بيس المقتبس (خاصة تدريب السنتين أو معلّمي الطفولة)، بـ 4 خيارات متقاربة وإجابة واحدة حاسمة. في الكومبو يُسأل دائمًا عن اسم شخصية واحد معتمد في مكتبة الإكمال التلقائي (المعلّم أو التلميذ أو رفيق التدريب الوحيد).",
      "playerSolve": "تذكّر وين تدرب كل عضو خلال السنتين أو من أسّس أسلوبه القتالي في طفولته.",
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
          "brief": "من درّب شخصية معيّنة في مرحلة محددة (مثل هيركليسون لأوسوب، ميهوك لزورو، ريلي للوفي، زيف لسانجي، إيفانكوف، هيوغورو في أودون) بـ 4 خيارات plausible"
        },
        {
          "key": "student",
          "name": "التلميذ",
          "brief": "أي شخصية تدرّبت على يد معلّم معروف (مثل غارب وكوبي/هيلميبو، أو كوشيرو، أو توم مع فرانكي وآيسبرغ) مع ضمان خيار صحيح واحد فقط"
        },
        {
          "key": "rival-pair",
          "name": "رفيقا تدريب",
          "brief": "شخصية شاركت أخرى نفس المعلّم أو مدرسة التدريب (مثل كوبي وهيلميبو، أو سابو وكوالا في الجيش الثوري) بـ 4 خيارات متكافئة"
        },
        {
          "key": "inherited-style",
          "name": "أسلوب موروث",
          "brief": "أسلوب قتال أو مهارة انتقلت بالتعليم المباشر (مثل هاسشوكن، كاراتيه البرمائيين، الساق السوداء، الريوؤو) مع تثبيت العلاقة بدقة",
          "pausedFor": [
            "combo"
          ],
          "pausedReason": "في الكومبو الإجابات المعتمدة أسماء شخصيات فقط (مكتبة الإكمال التلقائي)؛ هذا الفرع يميل لأسماء أساليب قتالية ويبقى نشطًا في اقرأ خصمك."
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
      "pausedReason": "جوابها الطبيعي اسم منظمة أو وحدة أو عائلة وليس اسم شخصية؛ تُوقف في الكومبو التزامًا بمكتبة الإكمال التلقائي لأسماء الشخصيات وتبقى نشطة في اقرأ خصمك.",
      "description": "انتماء شخصية لتنظيم أو مؤسسة غير قراصنية في ون بيس (البحرية، سايفر بول CP9/CP0، الجيش الثوري، الباروك ووركس، جيرما 66، الأغماد التسعة، SWORD) مع تثبيت الحقبة — أطقم القراصنة مكانها عائلة crew-member فقط (D-114).",
      "playerSolve": "اربط الشخصية بجهتها الرسمية أو السرية وتثبّت من الحقبة إن كانت انتقلت أو انشقت.",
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
          "name": "الطاقم",
          "brief": "الفريق الذي تنتمي له",
          "status": "paused",
          "pausedReason": "أطقم القراصنة مخصصة لعائلة crew-member (#25) لمنع التكرار (D-114)؛ هذه العائلة للمؤسسات والتنظيمات غير القراصنية."
        },
        {
          "key": "enemy-group",
          "name": "تنظيم أو منظمة",
          "brief": "منظمة غير طاقم قرصنة (مثل سايفر بول CP9/CP0، باروك ووركس، كروس غيلد، الجيش الثوري) مع تثبيت الحقبة و4 خيارات متقاربة"
        },
        {
          "key": "squad",
          "name": "وحدة أو فرقة",
          "brief": "وحدة داخل البحرية أو مملكة (مثل وحدة SWORD، الأغماد التسعة في وانو، الحرس الملكي، قادة الجيش الثوري) مع 4 خيارات من نفس النطاق"
        },
        {
          "key": "family",
          "name": "عائلة أو عشيرة",
          "brief": "انتماء عائلي معروف في القصة (مثل عائلة فينسموك، كوزوكي، نيفيرتاري، دونكيهوتي، شارلوت، كوروزومي) بـ 4 خيارات متقاربة"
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
      "description": "إكمال جزء من اسم شخصية شهيرة في ون بيس أو ربط اسمها الحقيقي باسمها الحركي/المستعار (بصياغة سعودية طبيعية و4 خيارات متقاربة بدون خيارات بديهية).",
      "playerSolve": "الأسماء في ون بيس تحمل عائلات أو أسماء وسطى شهيرة أو أسماء حركية مثل وكلاء باروك ووركس.",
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
          "brief": "اسم العائلة أو اللقب العائلي لشخصية معروفة (مثل إدوارد نيوجيت، مارشال دي تيتش، بورتغاس دي إيس، دونكيهوتي روسينانتي، بارثولوميو كوما) بـ 4 خيارات متكافئة"
        },
        {
          "key": "first-name",
          "name": "الاسم الأول أو الحقيقي",
          "brief": "الاسم الأول الحقيقي لأدميرال أو شخصية تُعرف بلقبها (مثل ساكازوكي لأكاينو، كوزان لأوكيجي، بورسالينو لكيزارو، إيشو لفوجيتورا، أراماكي لريوكوغيو)"
        },
        {
          "key": "full",
          "name": "الاسم الرسمي الكامل",
          "brief": "جزء ناقص من اسم رسمي شهير في الأنمي (مثل ترافالغار دي واتر لو، كوتي فلام لفرانكي، غيكو موريا) مع 4 خيارات متقاربة"
        },
        {
          "key": "alias",
          "name": "الاسم المستعار أو الحركي",
          "brief": "الاسم الحركي أو التنكّري لشخصية (مثل مستر 0 لكروكودايل، ميس أول صنداي لروبين، سوجيكينغ لأوسوب، كوموراساكي لهيوري، كامازو لكيلر، سوباماسك/أوسوبا ماسك لسانجي — تجنّب لوسي لازدواجيته بين لوفي وسابو إلا بتحديد الآرك)"
        }
      ],
      "capacity": 200,
      "status": "paused",
      "pausedReason": "Owner review 2026-12-26: «وش اسم العائلة؟» حفظ أسماء، مو متعة. وقبلها: جوابها جزء اسم أو اسم عائلة أو اسم حركي وليس اسم الشخصية المعتمد في مكتبة الإكمال التلقائي للكومبو؛ تبقى نشطة في اقرأ خصمك."
    },
    {
      "familyKey": "character-to-work",
      "name": "الشخصية لأي عمل",
      "status": "paused",
      "pausedReason": "لا معنى لها داخل سكوب عمل واحد (anime.one-piece).",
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
      "description": "أربع شخصيات أو عناصر من ون بيس تجمعها صفة واضحة وحاسمة إلا واحدًا (لا بد أن تكون الـ 4 خيارات من نفس الطبقة وبنسبة شك حقيقية، وممنوع استخدام الوفيات المزيّفة مثل بيل أو كينيمون أو باوند أو سابو أو ساول). السؤال جملة وحدة مباشرة من 9 كلمات بالكثير، بدون قصة ولا مقدمة. اسأل بالإثبات: «مين فيهم عملاق؟» بدل «أي واحد من هذولا ليس…؟». ممنوع النفي في السؤال.",
      "playerSolve": "اكتشف القاسم المشترك بين ثلاثة (نوع الفاكهة، الانتماء، المصير، الجيل) ثم استبعد الرابع.",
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
          "brief": "ثلاث شخصيات تشترك في منصب أو جيل أو انتماء (مثل الجيل الأسوأ، التشيبوكاي السابقون، قادة يونكو، أدميرالات البحرية) وواحد لا ينتمي لها — مع تثبيت الحقبة عند الحاجة"
        },
        {
          "key": "power",
          "name": "نوع القدرة أو الفاكهة",
          "brief": "ثلاث شخصيات تشترك في نوع فاكهة (لوجيا / باراميشيا / زوان أسطورية) أو سمة قتالية محددة وواحد يختلف عنها (تجنّب التباس غومو غومو/نيكا وتأكد من التصنيف المعتمد في الأنمي)"
        },
        {
          "key": "fate",
          "name": "المصير المؤكّد",
          "brief": "اختلاف حاسم ومؤكّد في المصير بالأنمي المقتبس (مثل من قُتل فعلًا في المارينفورد أو الماضي المؤكّد: إيس، اللحية البيضاء، أودين، كورازون، بيدرو، ياسوي — ممنوع تمامًا الوفيات المزيّفة مثل بيل أو كينيمون أو باوند أو سابو أو ساول)"
        },
        {
          "key": "work",
          "name": "العمل",
          "brief": "من ينتمي لعمل آخر",
          "status": "paused",
          "pausedReason": "سكوب ون بيس عمل واحد، لا يوجد عمل آخر."
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "rank-or-tier",
      "name": "الرتبة أو الدرجة",
      "description": "رتبة بحرية أو منصب قيادي أو تصنيف رسمي في عالم ون بيس (مثل أدميرال أسطول، تشيبوكاي، يونكو، قائد كوارث، جنرال حلوى، درجة سيف) مع إلزام تثبيت الحقبة الزمنية و4 خيارات متكافئة. في الكومبو يُسأل حصريًا عن اسم الشخصية الوحيدة التي شغلت منصبًا فرديًا مثبّت الحقبة (مثل أدميرال الأسطول أو قائد إمبل داون أو رئيس أركان الجيش الثوري — ممنوع السؤال عن اسم الرتبة أو منصب يشترك فيه عدة شخصيات).",
      "playerSolve": "نظام الرتب والمناصب يتغيّر بعد السنتين وبعد وانو؛ انتبه للحقبة المذكورة في السؤال.",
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
          "name": "أعلى رتبة أو منصب",
          "brief": "من شغل أعلى رتبة أو منصب في حقبة محددة (مثل أدميرال الأسطول قبل السنتين سينغوكو وبعدها أكاينو، أو اليونكو قبل المارينفورد/بعد وانو)"
        },
        {
          "key": "entry",
          "name": "رتبة بداية أو تصنيف محدد",
          "brief": "رتبة شخصية في مرحلة محددة (مثل نائب أدميرال، عميد بحري، كابتن بحري في آرك معيّن، أو تصنيف سيف ضمن الـ 12 سيفًا الأعلى درجة)",
          "pausedFor": [
            "combo"
          ],
          "pausedReason": "جوابها اسم رتبة أو تصنيف سيف وليس اسم شخصية؛ تُوقف في الكومبو وتبقى نشطة في اقرأ خصمك."
        },
        {
          "key": "promotion",
          "name": "ترقية أو انتقال منصب",
          "brief": "تغيّر رتبة أو منصب شخصية في حدث معروف بالأنمي (مثل تعيين فوجيتورا وريوكوغيو، ترقية سموكر بعد السنتين، صعود باغي ولوفي لليونكو بعد وانو)",
          "pausedFor": [
            "combo"
          ],
          "pausedReason": "تميل لأسماء الرتب أو ترقيات مشتركة لأكثر من شخصية؛ تُوقف في الكومبو وتبقى نشطة في اقرأ خصمك."
        },
        {
          "key": "unique",
          "name": "منصب فريد",
          "brief": "منصب أو لقب قيادي فريد في المؤسسة أو الطاقم (مثل قائد أسطول، كبير مفتشي البحرية، قائد أركان الجيش الثوري، زعيم إمبل داون) مع تثبيت الحقبة"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "first-appearance-order",
      "name": "أيهم ظهر أولًا",
      "description": "أربعة خيارات متباعدة بوضوح في خط قصة أنمي ون بيس (دائمًا 4 خيارات متنافية — ممنوع خيارين نهائيًا وفق D-043)، واللاعب يحدد أيهم ظهر أو وقع أولًا في الأنمي المقتبس (ممنوع مفارقات الحلقات 1–4 بين المانجا والأنمي وممنوع الظهور كظل أو مجرد ذكر بالاسم). الخيارات الأربعة شخصيات بس. ممنوع التقنيات والأماكن والأحداث. السؤال: «مين ظهر أول؟».",
      "playerSolve": "اربط كل خيار بالآرك الذي ظهر فيه فعليًا على الشاشة، ثم قارن الترتيب الزمني للرحلة.",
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
          "key": "characters",
          "name": "أربع شخصيات",
          "brief": "أي شخصية من بين 4 خيارات ظهرت فعليًا أولًا في الأنمي (ظهور حقيقي لا ظل ولا مجرد ذكر، مع تجنّب حلقات 1–4 حيث يختلف ترتيب المانجا والأنمي)"
        },
        {
          "key": "powers",
          "name": "أربع قدرات أو تحوّلات",
          "brief": "أي قدرة أو تحوّل أو نوع هاكي من بين 4 خيارات ظهر واستُخدم أولًا على الشاشة في الأنمي المقتبس (مثل الغير الثاني مقابل الغير الرابع، أو فاكهة لوجيا معيّنة)"
        },
        {
          "key": "arcs",
          "name": "أربعة أقواس أو جزر",
          "brief": "أي جزيرة أو آرك من بين 4 خيارات وصل إليه طاقم قبعة القش أولًا في رحلتهم (4 خيارات متباعدة من الجراند لاين والعالم الجديد بدون فيلر)"
        },
        {
          "key": "enemies",
          "name": "أربعة خصوم",
          "brief": "أي خصم رئيسي من بين 4 خيارات ظهر فعليًا أولًا في الأنمي المقتبس (4 خصوم من أقواس مختلفة بوضوح بدون فلاشباك غامض أو ظلال)"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "character-frame",
      "name": "مين هذي الشخصية؟",
      "description": "لقطة أنمي أصلية نظيفة من أنمي ون بيس (تُوي أنميشن عبر الحلقات المقتبسة حتى إيغهيد فقط) لشخصية مميّزة، والسؤال سطر مجرّد ثابت: «مين هذي الشخصية؟» الصورة وحدها هي السؤال (والجواب دائمًا اسم الشخصية المعتمد في مكتبة الإكمال التلقائي) — ممنوع ملصقات المطلوبين (Wanted Posters) وممنوع اللايف أكشن وصفحات المانجا وشخصيات إلباف غير المقتبسة. في القنبلة: النجوم اللي يعرفهم كل متابع بس، وهم اللي في answers (Luffy، Zoro، Nami، Usopp، Sanji، Chopper، Robin، Franky، Brook، Ace، Shanks، Law، Boa Hancock، Kaido، Whitebeard، Doflamingo، Mihawk)، وأي غيرهم مرفوض.",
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
          "brief": "لقطة أنمي أصلية واضحة ونظيفة لشخصية معروفة في ون بيس (بلا ملصق مكافأة وبلا لايف أكشن وبلا نص أو ترجمة)"
        },
        {
          "key": "face",
          "name": "الوجه",
          "prompt": "مين هذي الشخصية؟",
          "brief": "لقطة أنمي قريبة واضحة لوجه شخصية مميّزة من ون بيس في الحلقات المقتبسة (بدون ملصق مطلوب وبدون قص مشوّه)"
        },
        {
          "key": "battle",
          "name": "في مواجهة",
          "prompt": "مين هذي الشخصية؟",
          "brief": "لقطة أنمي نظيفة لشخصية من ون بيس أثناء قتال أو وضعية أيقونية (بلا نص مؤثرات أو ترجمة أو لايف أكشن)"
        },
        {
          "key": "early",
          "name": "قبل السنتين أو في بدايتها",
          "prompt": "مين هذي الشخصية؟",
          "brief": "لقطة أنمي واضحة لشخصية من ون بيس بتصميمها الأيقوني في الأزرق الشرقي أو الجراند لاين (بدون ملصق مكافأة وبدون شخصيات مانجا غير مقتبسة)"
        }
      ],
      "capacity": 200,
      "evidenceType": "image",
      "answersFor": [
        "bomb"
      ],
      "answers": [
        {
          "answer": "Luffy",
          "accepted": [
            "لوفي",
            "Monkey D. Luffy",
            "مونكي دي لوفي"
          ],
          "search": "Luffy"
        },
        {
          "answer": "Zoro",
          "accepted": [
            "زورو",
            "Roronoa Zoro",
            "رورونوا زورو"
          ],
          "search": "Zoro"
        },
        {
          "answer": "Nami",
          "accepted": [
            "نامي"
          ],
          "search": "Nami"
        },
        {
          "answer": "Usopp",
          "accepted": [
            "يوسوب",
            "أوسوب"
          ],
          "search": "Usopp"
        },
        {
          "answer": "Sanji",
          "accepted": [
            "سانجي",
            "Vinsmoke Sanji",
            "فينسموك سانجي"
          ],
          "search": "Sanji"
        },
        {
          "answer": "Chopper",
          "accepted": [
            "تشوبر",
            "Tony Tony Chopper",
            "توني توني تشوبر"
          ],
          "search": "Chopper"
        },
        {
          "answer": "Robin",
          "accepted": [
            "روبن",
            "Nico Robin",
            "نيكو روبن"
          ],
          "search": "Robin"
        },
        {
          "answer": "Franky",
          "accepted": [
            "فرانكي"
          ],
          "search": "Franky"
        },
        {
          "answer": "Brook",
          "accepted": [
            "بروك"
          ],
          "search": "Brook"
        },
        {
          "answer": "Ace",
          "accepted": [
            "إيس",
            "Portgas D. Ace",
            "بورتغاس دي إيس"
          ],
          "search": "Ace"
        },
        {
          "answer": "Shanks",
          "accepted": [
            "شانكس"
          ],
          "search": "Shanks"
        },
        {
          "answer": "Law",
          "accepted": [
            "لاو",
            "Trafalgar Law",
            "ترافالغار لاو"
          ],
          "search": "Law"
        },
        {
          "answer": "Boa Hancock",
          "accepted": [
            "بوا هانكوك",
            "هانكوك",
            "Hancock"
          ],
          "search": "Boa Hancock"
        },
        {
          "answer": "Kaido",
          "accepted": [
            "كايدو"
          ],
          "search": "Kaido"
        },
        {
          "answer": "Whitebeard",
          "accepted": [
            "اللحية البيضاء",
            "وايت بيرد",
            "Edward Newgate",
            "إدوارد نيوغيت"
          ],
          "search": "Whitebeard"
        },
        {
          "answer": "Doflamingo",
          "accepted": [
            "دوفلامينغو",
            "دوفلامينقو",
            "Donquixote Doflamingo",
            "دونكيهوتي دوفلامينغو"
          ],
          "search": "Doflamingo"
        },
        {
          "answer": "Mihawk",
          "accepted": [
            "ميهوك",
            "Dracule Mihawk",
            "دراكولا ميهوك"
          ],
          "search": "Mihawk"
        }
      ]
    },
    {
      "familyKey": "scene-recall",
      "name": "وش هذا المشهد؟",
      "status": "paused",
      "pausedReason": "0/7 صالحة في تجربة القنبلة على ناروتو (6b146529): صيغة «وش هذا المشهد؟» لا تطابق إجابة اسم كيان واحد في القنبلة وتحتاج إعادة تصميم بصياغات محددة.",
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
      "pausedReason": "تريفيا SBS/Databook ضعيفة ونسبة خطأ الموديل فيها عالية جدًا بلا dataset موثّق.",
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
      "pausedReason": "تميل لأعداد صغيرة بديهية ومؤشرات ضيّقة؛ الأعداد التقديرية الكبيرة المكتملة (≥ 15) نُقلت إلى anime-estimation.",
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
      "pausedReason": "ون بيس لا يعتمد نظام أرقام قوة مستمر (الدوريكي ظهر في آرك واحد فقط)، والمكافآت تغطيها عائلة bounty-estimate.",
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
      "pausedReason": "أطوال SBS تريفيا ويكي ضعيفة والمقاسات داخل مشاهد الأنمي متقلّبة بلا dataset موثّق.",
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
      "pausedReason": "تواريخ البث والإصدار لعمل واحد ضعيفة حسب WORLD.md ونطاقها محدود جدًا.",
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
      "description": "موضع آرك أو انضمام عضو أو تحوّل أو معركة شهيرة على خط رحلة ون بيس بين مرساتين معروفتين (بدون ذكر أرقام حلقات أو فصول، وتجنّب تمامًا أن يكون الجواب في المنتصف بالضبط أو عند أحد الطرفين).",
      "playerSolve": "ثبّت المحطتين في طرفي المؤشر ثم قدّر وين صار الحدث المطلوب بينهما في رحلة طاقم قبعة القش.",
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
          "brief": "موضع جزيرة أو آرك شهير بين قوسين معروفين على خط رحلة ون بيس (مثل سكايبيا بين ألاباستا والمارينفورد، أو زو بين دريسروزا ووانو — بلا أرقام حلقات وبعيدًا عن المنتصف والطرفين)",
          "closestSliderMode": "between-anchors"
        },
        {
          "key": "crew-join",
          "name": "انضمام للطاقم",
          "brief": "موضع انضمام أحد أعضاء قبعة القش أو حلفائهم الكبار بين محطتين معروفتين في الرحلة (مثل انضمام فرانكي أو بروك أو تشوبر بين حدثين كبيرين — بلا أرقام حلقات وبعيدًا عن المنتصف)",
          "closestSliderMode": "between-anchors"
        },
        {
          "key": "power-up",
          "name": "بين تطورين",
          "brief": "موضع ظهور تحوّل أو تقنية مفصلية لأول مرة (مثل الغير الثاني، الغير الرابع باوندمان، استيقاظ لو وكيد، الغير الخامس في أونيغاشيما) بين حدثين معروفين بلا أرقام حلقات",
          "closestSliderMode": "between-anchors"
        },
        {
          "key": "battle",
          "name": "بين مواجهتين",
          "brief": "موضع معركة كبرى في ون بيس (مثل لوفي ضد لوتشي، لوفي ضد كاتاكوري، زورو ضد كينغ، لوفي ضد كروكودايل) بين مواجهتين أو قوسين معروفين وبعيدًا عن المنتصف والطرفين",
          "closestSliderMode": "between-anchors"
        }
      ],
      "capacity": 200,
      "status": "paused",
      "pausedReason": "Owner review 2026-12-26: جملتها طويلة ومكانها على الخط ما أحد يعرفه بالضبط."
    },
    {
      "familyKey": "devil-fruit-owner",
      "name": "الفاكهة وصاحبها",
      "description": "فاكهة شيطان باسمها أو قدرتها في أنمي ون بيس المقتبس، واللاعب يسمّي صاحبها (مع إلزام تثبيت الحقبة للفاكهة المنقولة مثل ميرا ميرا وغورا غورا وسوكي سوكي وباري باري وماني ماني وسورو سورو، وتجنّب التباس غومو غومو/نيكا، و4 خيارات متقاربة). في الكومبو الجواب دائمًا اسم الشخصية صاحب الفاكهة (لا اسم الفاكهة) من مكتبة الإكمال التلقائي.",
      "playerSolve": "نوع الفاكهة وطريقة عملها في المعركة تقودك مباشرة لمستخدمها في تلك الحقبة.",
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
          "key": "paramecia",
          "name": "باراميشيا",
          "brief": "فاكهة باراميشيا مميّزة (مثل أوبي أوبي للو، إيتو إيتو لدوفلامينغو، موشي موشي لكاتاكوري، نيكيو نيكيو لكوما) مع تثبيت الحقبة للفاكهة المنقولة و4 خيارات متكافئة"
        },
        {
          "key": "logia",
          "name": "لوجيا",
          "brief": "فاكهة لوجيا عنصرية في الأنمي المقتبس (مثل سونا سونا لكروكودايل، غورو غورو لإينيل، بيكا بيكا لكيزارو، ماغو ماغو لأكاينو، موري موري لريوكوغيو) مع تثبيت الحقبة للمنقولة"
        },
        {
          "key": "zoan",
          "name": "زوان",
          "brief": "فاكهة زوان عادية أو قديمة أو أسطورية في الأنمي المقتبس (مثل طائر العنقاء لماركو، التنين الأزرق لكايدو، بوذا لسينغوكو، الفهد للوتشي) بـ 4 خيارات من نفس الطبقة"
        },
        {
          "key": "awakened",
          "name": "مستيقظة",
          "brief": "فاكهة أُكّد استيقاظها صراحة في الأنمي المقتبس فقط (مثل دوفلامينغو، كاتاكوري، ترافالغار لو، يوستاس كيد، لوفي، روب لوتشي، كاكو — ممنوع التكهنات أو الاستيقاظ غير المؤكّد في الأنمي)"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "bounty-estimate",
      "name": "المكافأة",
      "description": "قيمة مكافأة رسمية موثّقة في أنمي ون بيس بوحدة «مليون بيري» بمؤشر يحمل أمثلة مرجعية عند الطرفين — إلزامي تثبيت لحظة المكافأة (أول مكافأة، أو بعد آرك محدد، أو مكافأة ثابتة لشخصية متوفاة/مجمّدة)؛ ممنوع تمامًا المكافآت الحية بلا تاريخ، وممنوع التقريب أو تغيير الرقم الرسمي، وممنوع مكافآت تشوبر الساخرة الأقل من مليون بيري. بس المكافآت المشهورة لشخصيات يعرفها الكل، مثل طاقم قبعة القش واليونكو. ممنوع مكافأة شخصية ثانوية.",
      "playerSolve": "قارن المكافأة في تلك الحقبة بالمرجعين على طرفي المؤشر وبمستوى القرصان وقتها.",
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
          "key": "first-bounty",
          "name": "أول مكافأة",
          "brief": "أول مكافأة رسمية وُضعت على شخصية بوحدة مليون بيري (مثل لوفي 30، زورو 60، سانجي 77، نيكو روبين 79، أرلونغ 20، فرانكي 44 — بالرقم الدقيق بلا تقريب وممنوع تشوبر)",
          "closestSliderMode": "numeric-references"
        },
        {
          "key": "arc-snapshot",
          "name": "مكافأة بعد آرك محدد",
          "brief": "مكافأة شخصية مُثبّتة صراحة بعد آرك محدد (مثل لوفي بعد إينيس لوبي 300، بعد دريسروزا 500، بعد الكعكة الكاملة 1500، بعد وانو 3000 مليون بيري — ممنوع أي سؤال بلا اسم آرك وممنوع التقريب)",
          "closestSliderMode": "numeric-references"
        },
        {
          "key": "fixed-legend",
          "name": "مكافأة ثابتة أو متقاعدة",
          "brief": "مكافأة نهائية ثابتة لشخصية متوفاة أو مجمّدة تاريخيًا بوحدة مليون بيري (مثل غول دي روجر 5564.8، اللحية البيضاء 5046، إيس 550، كروكودايل قبل التجميد 81، دوفلامينغو قبل التجميد 340 — بالرقم الرسمي الدقيق)",
          "closestSliderMode": "numeric-references"
        },
        {
          "key": "emperor-commander",
          "name": "قادة اليونكو واليونكو",
          "brief": "مكافأة موثّقة بالأنمي المقتبس لقائد يونكو أو يونكو في آرك محدد بوحدة مليون بيري (مثل كاتاكوري 1057، كينغ 1390، كوين 1320، جاك 1000، ماركو 1374، شانكس 4048.9 — بالرقم الرسمي الدقيق وبعيدًا عن المنتصف)",
          "closestSliderMode": "numeric-references"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "crew-member",
      "name": "الطاقم",
      "pausedFor": [
        "combo"
      ],
      "description": "شخصية وطاقم القراصنة الذي تنتمي له في أنمي ون بيس المقتبس (خاصة بقراصنة وأطقم القراصنة فقط، مع تثبيت الحقبة للعضويات المتغيّرة و4 خيارات متقاربة — البحرية والمنظمات الحكومية مكانها عائلة faction-member وفق D-114).",
      "playerSolve": "العلم، السفينة، ودور الشخصية في الآرك يربطونها بطاقم القراصنة الصحيح.",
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
          "key": "straw-hat",
          "name": "قبعة القش والأسطول",
          "brief": "أعضاء طاقم قبعة القش أو قادة أسطول قبعة القش الكبير (مثل بارتولوميو، كافنديش، ساي، ليو، هايرودين) مع 4 خيارات متقاربة بعيدًا عن البديهيات المكشوفة"
        },
        {
          "key": "rival",
          "name": "طاقم قراصنة منافس",
          "brief": "شخصية وطاقم قراصنة معروف (مثل طاقم القلب، طاقم كيد، قراصنة الشعر الأحمر، قراصنة الوحوش، قراصنة اللحية السوداء، قراصنة بيغ مام) بـ 4 خيارات من نفس الفئة"
        },
        {
          "key": "marine",
          "name": "البحرية",
          "brief": "منتسب للبحرية",
          "status": "paused",
          "pausedReason": "البحرية والمنظمات الحكومية مخصصة لعائلة faction-member (#6) لمنع التكرار (D-114)."
        },
        {
          "key": "former",
          "name": "عضو سابق في طاقم",
          "brief": "شخصية انتمت لطاقم قراصنة ثم غادرته أو انتقلت لطاقم آخر (مثل جينبي وقراصنة الشمس، تيتش وطاقم اللحية البيضاء، باغي وشانكس مع روجر، أوكيجي مع اللحية السوداء) مع تثبيت الحقبة بدقة"
        }
      ],
      "capacity": 200,
      "status": "paused",
      "pausedReason": "Owner review 2026-12-26: نفس فكرة «الانتماء». تكفينا وحدة. وقبلها: جوابها الطبيعي اسم طاقم قراصنة وليس اسم شخصية؛ تُوقف في الكومبو التزامًا بمكتبة الإكمال التلقائي لأسماء الشخصيات وتبقى نشطة في اقرأ خصمك."
    },
    {
      "familyKey": "haki-or-form",
      "name": "الهاكي والأشكال",
      "description": "تقنية هاكي متقدمة بعينها أو تحوّل/أسلوب قتالي فريد في أنمي ون بيس المقتبس (بـ 4 خيارات متقاربة — ممنوع تمامًا الأسئلة العامة مثل «من يملك هاكي التسليح؟» لأن عشرات الشخصيات تملكه؛ يجب تخصيص مهارة مميّزة أو تحوّل حصري أو إنجاز محدّد في الأنمي المقتبس). في الكومبو يُسأل دائمًا عن اسم الشخصية الوحيدة صاحبة المهارة أو التحوّل (لا اسم التحوّل) من مكتبة الإكمال التلقائي.",
      "playerSolve": "المهارات المتقدمة في الهاكي والتحوّلات المسمّاة تقتصر على شخصيات محددة جدًا في الأنمي.",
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
          "key": "armament",
          "name": "التسليح المتقدم",
          "brief": "تطبيق محدد ومميّز لهاكي التسليح أو الريوؤو أو النصل الأسود في الأنمي المقتبس (مثل من علّم لوفي الريوؤو في أودون، أو من اشتهر بلقب «فيرغو الخيزران الشيطاني» بتغطية كامل الجسد) مع إجابة حصرية واحدة فقط"
        },
        {
          "key": "observation",
          "name": "الملاحظة المتقدمة",
          "brief": "استخدام فريد لهاكي الملاحظة أو رؤية المستقبل في الأنمي المقتبس (مثل مانترا سكايبيا مع إينيل، رؤية المستقبل لكاتاكوري في الكعكة الكاملة، إيقاظ أوسوب للملاحظة في دريسروزا) بـ 4 خيارات متقاربة"
        },
        {
          "key": "conquerors",
          "name": "هاكي الملوك",
          "brief": "سؤال دقيق عن مستخدم مؤكّد لهاكي الملوك أو تغليفه في الأنمي المقتبس مع 3 خيارات أخرى لشخصيات قوية لم يثبت امتلاكها لهاكي الملوك (أو تحديد الحدث الأول لاستخدامه)",
          "pausedFor": [
            "combo"
          ],
          "pausedReason": "تحديد مستخدم هاكي الملوك بين 4 خيارات يصلح لاقرأ خصمك فقط؛ في الكومبو بدون خيارات تتعدد الشخصيات الصحيحة."
        },
        {
          "key": "form",
          "name": "تحوّل أو شكل قتالي",
          "brief": "تحوّل أو نمط قتالي حصري باسمه (مثل باوندمان، سنيكمان، تانكمان، مونستر بوينت لتشوبر، إيفريت جامب لسانجي، أشورا لزورو، نونام/سولونغ لقبيلة المينك) مع 4 خيارات متكافئة"
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "anime-estimation",
      "name": "تقديرات من عالم الأنمي",
      "description": "أرقام تقديرية ممتعة وموثّقة ومكتملة (لا تتغير مع استمرار العرض) من عالم أنمي ون بيس، دائمًا ≥ 15 وبمؤشر يحمل أمثلة مرجعية عند الطرفين — ممنوع تمامًا الأرقام الحية المتغيرة (إجمالي حلقات ون بيس أو عدد الأفلام المستمر)، وممنوع المكافآت (تغطيها bounty-estimate)، وممنوع أعمار وأطوال SBS. السؤال جملة وحدة مباشرة من 9 كلمات بالكثير، بدون قصة ولا مقدمة. بس الأرقام المشهورة اللي يتكلم عنها المتابعين. ممنوع رقم انذكر مرة في بطاقة معلومات.",
      "playerSolve": "استعن بالمرجعين على طرفي المؤشر وحدسك بحجم الآرك أو المعركة أو الفترة الزمنية في القصة.",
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
          "key": "completed-arc-length",
          "name": "طول آرك مكتمل",
          "brief": "عدد حلقات آرك مكتمل ونهائي في أنمي ون بيس (مثل آرك وانو 191 حلقة، دريسروزا 118، الكعكة الكاملة 95، إينيس لوبي 46، ألاباستا 39، المارينفورد 33 — ممنوع تمامًا إجمالي حلقات المسلسل أو آرك إيغهيد المستمر)",
          "closestSliderMode": "numeric-references"
        },
        {
          "key": "battle-scale",
          "name": "حجم معركة أو جيش",
          "brief": "أعداد كبيرة مذكورة صراحة وثابتة في الأنمي المقتبس (مثل 5,640 مقاتلًا في أسطول قبعة القش الكبير، 30,000 في جيش كايدو بأونيغاشيما، 5,400 في تحالف الساموراي، 100,000 جندي بحرية في المارينفورد، 100,000 في جيش هودي جونز)",
          "closestSliderMode": "numeric-references"
        },
        {
          "key": "lore-spans",
          "name": "مدد وأرقام تاريخية",
          "brief": "مدد زمنية وأرقام تاريخية ثابتة في عالم ون بيس ≥ 15 (مثل 800 سنة منذ القرن المفقود، 50 سنة قضاها بروك في المثلث الفلوريان، 100 سنة مدة قتال دوري وبروغي في ليتل غاردن، 20 سنة نبوءة توكي في وانو، 400 سنة قصة نولاند)",
          "closestSliderMode": "numeric-references"
        },
        {
          "key": "pre-timeskip-milestones",
          "name": "محطات مكتملة قبل السنتين",
          "brief": "أرقام محطات تاريخية مكتملة لا تتغير أبدًا (مثل عدد حلقات ما قبل السنتين حتى نهاية آرك ما بعد الحرب 516 حلقة، أو 85 ابنًا وابنة لبيغ مام، أو 50 سفينة في أسطول دون كريغ، أو 43 طاقمًا حليفًا للحية البيضاء في المارينفورد)",
          "closestSliderMode": "numeric-references"
        }
      ],
      "capacity": 200,
      "status": "paused",
      "pausedReason": "قرار المالك 2026-12-31: أرقام من القصة ما يعرفها أحد، وانرفضت أسئلتها."
    },
    {
      "familyKey": "character-colour-recall",
      "name": "تذكّر اللون",
      "description": "تُعرض لقطة أنمي أصلية لشخصية من ون بيس بالألوان لمدة 3 ثوانٍ ثم تتحول أبيض وأسود، ويختار اللاعبون درجة لون قطعة واضحة ومشبّعة بالألوان (سترة، قبعة، شعر، معطف، عباءة) على دائرة الألوان 0..360°. ممنوع تمامًا السؤال عن الأسود أو الأبيض أو الرمادي، وممنوع ذكر اسم اللون في السؤال، وممنوع ملصقات المطلوبين أو اللايف أكشن. المحرك يقيس درجة اللون الدقيقة تلقائيًا من الصورة المجلوبة. اختر لقطة إضاءتها طبيعية والقطعة المطلوبة كبيرة وواضحة ولونها واحد. ممنوع اللقطات الليلية أو اللي عليها فلتر لون.",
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
          "name": "لون السترة أو المعطف",
          "brief": "لون سترة أو معطف أو عباءة واضحة ومشبّعة اللون لشخصية ون بيس (مثل سترة لوفي الحمراء، معطف دوفلامينغو الوردي، سترة زورو الخضراء، بدلة أكاينو الحمراء، قميص فرانكي السماوي) — ممنوع الأبيض أو الأسود",
          "closestSliderMode": "colour-hue"
        },
        {
          "key": "hair",
          "name": "لون الشعر",
          "brief": "لون شعر واضح ومشبّع اللون لشخصية معروفة (مثل شعر زورو الأخضر، شعر نامي البرتقالي، شعر شانكس الأحمر، شعر فرانكي الأزرق، شعر كاتاكوري العنابي/الفوشي، شعر بيغ مام الوردي، شعر فيفي السماوي) — ممنوع الأسود أو الأبيض",
          "closestSliderMode": "colour-hue"
        },
        {
          "key": "hat-or-gear",
          "name": "لون قبعة أو تفصيلة مميزة",
          "brief": "لون قبعة أو حزام أو تفصيلة بارزة في لقطة الأنمي (مثل قبعة إيس البرتقالية، قبعة تشوبر الوردية/السماوية، شريط قبعة لوفي الأحمر، وشاح كاتاكوري، معطف كايدو) بدون ملصقات مطلوبين",
          "closestSliderMode": "colour-hue"
        }
      ],
      "capacity": 120,
      "imageAcquisition": "retrieve"
    },
    {
      "familyKey": "voice-mimic",
      "name": "تقليد الصوت",
      "description": "مقطع صوتي قصير (3–8 ثوانٍ) لضحكة مميزة أو صرخة هجمة أو جملة أيقونية من أنمي ون بيس، ويقلّدها اللاعبون بالتسجيل ويحكم الذكاء الاصطناعي الأقرب للنبرة والكلمات (0–100%). ون بيس غني بأشهر الضحكات والصرخات في عالم الأنمي (مثل ضحكة اللحية السوداء «زيهاهاها!»، ضحكة بروك «يوهوهوهو!»، ضحكة دوفلامينغو «فوفوفوفو!»، صرخة لوفي «غومو غومو نو!»، «روم... شامبلز!» للو). يُرفق المقطع الصوتي من شاشة المراجعة. بس الصرخات اللي يعرفها الكل، وصوت الشخصية لحاله وواضح بدون موسيقى عالية ولا أصوات ثانية.",
      "playerSolve": "اسمع نبرة الشخصية أو ضحكتها في المقطع الأصلي وقلّدها بأقرب إيقاع وحماس.",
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
          "key": "iconic-laugh",
          "name": "ضحكة أيقونية",
          "brief": "ضحكة شخصية شهيرة من ون بيس (مثل «زيهاهاها!» اللحية السوداء، «يوهوهوهو!» بروك، «غورارارا!» اللحية البيضاء، «فوفوفوفو!» دوفلامينغو، «وورورورو!» كايدو، «ماماماما!» بيغ مام، «شيرورورو!» سيزار) بنوع sound-effect ومدة 5–7 ثوانٍ",
          "closestSliderMode": "voice-mimic"
        },
        {
          "key": "attack-cry",
          "name": "صرخة هجمة",
          "brief": "صرخة هجمة شهيرة من الأنمي المقتبس (مثل «غومو غومو نو... جيت غاتلينغ!» للوفي، «سانتوريو: أوني غيري!» لزورو، «روم... شامبلز!» للو، «داي إنكاي: إنتي!» لإيس) بنوع speech",
          "closestSliderMode": "voice-mimic"
        },
        {
          "key": "iconic-line",
          "name": "جملة خالدة",
          "brief": "جملة قصيرة مشهورة بنبرة درامية عالية (مثل «ون بيس حقيقي!» للحية البيضاء، «أريد أن أعيش!» لروبين، «سأصبح ملك القراصنة!» للوفي) بنوع speech ومدة 5–8 ثوانٍ",
          "closestSliderMode": "voice-mimic"
        }
      ],
      "capacity": 80
    },
    {
      "familyKey": "episode-number",
      "name": "في أي حلقة؟",
      "description": "رقم الحلقة اللي صارت فيها لحظة يعرفها كل متابع. ما ينكشف فيها موت ولا نهاية. السؤال وجوابه من bank بالحرف (content-sources/anime/one-piece/episode-number.json).",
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
          "key": "first-time",
          "name": "أول مرة",
          "brief": "The episode something happened in for the first time.",
          "closestSliderMode": "numeric-range",
          "evidenceType": "none",
          "capacity": 3
        },
        {
          "key": "big-moment",
          "name": "لحظة كبيرة",
          "brief": "The episode of a moment everybody remembers.",
          "closestSliderMode": "numeric-range",
          "evidenceType": "none",
          "capacity": 9
        }
      ],
      "capacity": 12,
      "bank": [
        {
          "key": "op-ep-shanks-arm",
          "variant": "big-moment",
          "difficulty": "medium",
          "brief": "خسر Shanks ذراعه في الحلقة 4 من One Piece.",
          "subject": [
            "Shanks",
            "شانكس"
          ],
          "prompt": "في أي حلقة خسر Shanks ذراعه؟",
          "correctValue": 4,
          "slider": {
            "mode": "numeric-range",
            "min": 1,
            "max": 1155,
            "step": 1,
            "unit": "حلقة"
          },
          "readings": [
            {
              "source": "Wikipedia: One Piece season 1",
              "url": "https://en.wikipedia.org/wiki/One_Piece_season_1",
              "quote": "4 4 \"The Passing Of The Hat\""
            },
            {
              "source": "Onepiece Fandom: Episode 4",
              "url": "https://onepiece.fandom.com/wiki/Episode_4",
              "quote": "is the 4th episode of the One Piece anime … Shanks rescued Luffy, but he lost his left arm in the process"
            }
          ]
        },
        {
          "key": "op-ep-zoro-mihawk",
          "variant": "big-moment",
          "difficulty": "medium",
          "brief": "خسر Zoro من Mihawk في الحلقة 24 من One Piece.",
          "subject": [
            "Mihawk",
            "Zoro",
            "Roronoa Zoro"
          ],
          "prompt": "في أي حلقة خسر Zoro من Mihawk؟",
          "correctValue": 24,
          "slider": {
            "mode": "numeric-range",
            "min": 1,
            "max": 1155,
            "step": 1,
            "unit": "حلقة"
          },
          "readings": [
            {
              "source": "Wikipedia: One Piece season 1",
              "url": "https://en.wikipedia.org/wiki/One_Piece_season_1",
              "quote": "Zoro is easily outclassed by Mihawk and loses"
            },
            {
              "source": "Onepiece Fandom: Episode 24",
              "url": "https://onepiece.fandom.com/wiki/Episode_24",
              "quote": "is the 24th episode of the One Piece anime … In defeat, Zoro allows Mihawk to slash him across the chest"
            }
          ]
        },
        {
          "key": "op-ep-nami-help",
          "variant": "big-moment",
          "difficulty": "medium",
          "brief": "طلبت Nami المساعدة من Luffy في الحلقة 37 من One Piece.",
          "subject": [
            "Nami",
            "نامي"
          ],
          "prompt": "في أي حلقة طلبت Nami المساعدة من Luffy؟",
          "correctValue": 37,
          "slider": {
            "mode": "numeric-range",
            "min": 1,
            "max": 1155,
            "step": 1,
            "unit": "حلقة"
          },
          "readings": [
            {
              "source": "Wikipedia: One Piece season 1",
              "url": "https://en.wikipedia.org/wiki/One_Piece_season_1",
              "quote": "when she finally asks for help, Luffy puts his hat on her head"
            },
            {
              "source": "Onepiece Fandom: Episode 37",
              "url": "https://onepiece.fandom.com/wiki/Episode_37",
              "quote": "is the 37th episode of the One Piece anime … finally requesting Luffy's help in defeating Arlong"
            }
          ]
        },
        {
          "key": "op-ep-gear-2",
          "variant": "first-time",
          "difficulty": "medium",
          "brief": "ظهر Gear 2 لأول مرة في الحلقة 272 من One Piece.",
          "subject": [
            "Gear 2",
            "Gear Second"
          ],
          "prompt": "في أي حلقة ظهر Gear 2 لأول مرة؟",
          "correctValue": 272,
          "slider": {
            "mode": "numeric-range",
            "min": 1,
            "max": 1155,
            "step": 1,
            "unit": "حلقة"
          },
          "readings": [
            {
              "source": "Wikipedia: One Piece season 9",
              "url": "https://en.wikipedia.org/wiki/One_Piece_season_9",
              "quote": "272 9 \"Almost to Luffy! Gather at the Courthouse Plaza!\""
            },
            {
              "source": "Wikipedia: One Piece season 9",
              "url": "https://en.wikipedia.org/wiki/One_Piece_season_9",
              "quote": "Luffy activates his newest technique, the Second Gear"
            },
            {
              "source": "Onepiece Fandom: Episode 272",
              "url": "https://onepiece.fandom.com/wiki/Episode_272",
              "quote": "is the 272nd episode of the One Piece anime … Luffy activates \"Gear 2\" for the first time to fight against Blueno"
            }
          ]
        },
        {
          "key": "op-ep-robin-live",
          "variant": "big-moment",
          "difficulty": "easy",
          "brief": "قالت Nico Robin إنها تبي تعيش في الحلقة 278 من One Piece.",
          "subject": [
            "Nico Robin",
            "Robin",
            "روبن"
          ],
          "prompt": "في أي حلقة قالت Robin إنها تبي تعيش؟",
          "correctValue": 278,
          "slider": {
            "mode": "numeric-range",
            "min": 1,
            "max": 1155,
            "step": 1,
            "unit": "حلقة"
          },
          "readings": [
            {
              "source": "Wikipedia: One Piece season 9",
              "url": "https://en.wikipedia.org/wiki/One_Piece_season_9",
              "quote": "278 15 \"Say You Want to Live! We Are Your Friends!!\""
            },
            {
              "source": "Onepiece Fandom: Episode 278",
              "url": "https://onepiece.fandom.com/wiki/Episode_278",
              "quote": "is the 278th episode of the One Piece anime … She finally wails out that she wants to live"
            }
          ]
        },
        {
          "key": "op-ep-merry",
          "variant": "big-moment",
          "difficulty": "easy",
          "brief": "ودّع الطاقم سفينته Going Merry في الحلقة 312 من One Piece.",
          "subject": [
            "Going Merry",
            "قوينق ميري"
          ],
          "prompt": "في أي حلقة ودّع الطاقم سفينته Going Merry؟",
          "correctValue": 312,
          "slider": {
            "mode": "numeric-range",
            "min": 1,
            "max": 1155,
            "step": 1,
            "unit": "حلقة"
          },
          "readings": [
            {
              "source": "Wikipedia: One Piece season 9",
              "url": "https://en.wikipedia.org/wiki/One_Piece_season_9",
              "quote": "312 49 \"Thank You, Merry! Snow Falls over the Parting Sea!\""
            },
            {
              "source": "Wikipedia: One Piece season 9",
              "url": "https://en.wikipedia.org/wiki/One_Piece_season_9",
              "quote": "the ship bids the crew farewell and sinks into the sea"
            },
            {
              "source": "Onepiece Fandom: Episode 312",
              "url": "https://onepiece.fandom.com/wiki/Episode_312",
              "quote": "is the 312th episode of the One Piece anime"
            }
          ]
        },
        {
          "key": "op-ep-zoro-nothing",
          "variant": "big-moment",
          "difficulty": "medium",
          "brief": "قال Zoro «ما صار شي» في الحلقة 377 من One Piece.",
          "subject": [
            "Zoro",
            "Roronoa Zoro",
            "زورو"
          ],
          "prompt": "في أي حلقة قال Zoro «ما صار شي»؟",
          "correctValue": 377,
          "slider": {
            "mode": "numeric-range",
            "min": 1,
            "max": 1155,
            "step": 1,
            "unit": "حلقة"
          },
          "readings": [
            {
              "source": "Wikipedia: One Piece season 10",
              "url": "https://en.wikipedia.org/wiki/One_Piece_season_10",
              "quote": "377 41 \"The Pain of My Crewmates Is My Pain! Zoro's Desperate Fight!\""
            },
            {
              "source": "Onepiece Fandom: Episode 377",
              "url": "https://onepiece.fandom.com/wiki/Episode_377",
              "quote": "is the 377th episode of the One Piece anime … Zoro, who is covered head to toe in blood, says that nothing happened"
            }
          ]
        },
        {
          "key": "op-ep-charlos",
          "variant": "big-moment",
          "difficulty": "medium",
          "brief": "ضرب Luffy التنين السماوي Charlos في الحلقة 396 من One Piece.",
          "subject": [
            "Charlos",
            "Charloss"
          ],
          "prompt": "في أي حلقة ضرب Luffy التنين السماوي Charlos؟",
          "correctValue": 396,
          "slider": {
            "mode": "numeric-range",
            "min": 1,
            "max": 1155,
            "step": 1,
            "unit": "حلقة"
          },
          "readings": [
            {
              "source": "Wikipedia: One Piece season 11",
              "url": "https://en.wikipedia.org/wiki/One_Piece_season_11",
              "quote": "396 15 \"The Fist Explodes! Destroy the Auction\""
            },
            {
              "source": "Wikipedia: One Piece season 11",
              "url": "https://en.wikipedia.org/wiki/One_Piece_season_11",
              "quote": "Luffy snaps and punches Charloss in the face"
            },
            {
              "source": "Onepiece Fandom: Episode 396",
              "url": "https://onepiece.fandom.com/wiki/Episode_396",
              "quote": "is the 396th episode of the One Piece anime … Luffy snaps and punches Charlos in the face"
            }
          ]
        },
        {
          "key": "op-ep-ace-death",
          "variant": "big-moment",
          "difficulty": "easy",
          "brief": "مات Ace في الحلقة 483 من One Piece.",
          "subject": [
            "Ace",
            "Portgas D. Ace",
            "ايس"
          ],
          "prompt": "في أي حلقة مات Ace؟",
          "correctValue": 483,
          "slider": {
            "mode": "numeric-range",
            "min": 1,
            "max": 1155,
            "step": 1,
            "unit": "حلقة"
          },
          "readings": [
            {
              "source": "Wikipedia: One Piece season 14",
              "url": "https://en.wikipedia.org/wiki/One_Piece_season_14",
              "quote": "483 27 \"Looking for the Answer! Fire Fist Ace Dies on the Battlefield!\""
            },
            {
              "source": "Wikipedia: One Piece season 14",
              "url": "https://en.wikipedia.org/wiki/One_Piece_season_14",
              "quote": "Before Ace dies, he thanks Luffy, Whitebeard and his crewmates for loving him despite who he is"
            },
            {
              "source": "Onepiece Fandom: Episode 483",
              "url": "https://onepiece.fandom.com/wiki/Episode_483",
              "quote": "is the 483rd episode of the One Piece anime … The Vivre Card burns out and Ace dies with a smile"
            }
          ]
        },
        {
          "key": "op-ep-gear-4",
          "variant": "first-time",
          "difficulty": "medium",
          "brief": "ظهر Gear 4 لأول مرة في الحلقة 726 من One Piece.",
          "subject": [
            "Gear 4",
            "Gear Fourth"
          ],
          "prompt": "في أي حلقة ظهر Gear 4 لأول مرة؟",
          "correctValue": 726,
          "slider": {
            "mode": "numeric-range",
            "min": 1,
            "max": 1155,
            "step": 1,
            "unit": "حلقة"
          },
          "readings": [
            {
              "source": "Wikipedia: One Piece season 17",
              "url": "https://en.wikipedia.org/wiki/One_Piece_season_17",
              "quote": "726 98 \"Fourth Gear! The Phenomenal Bounce-man!\""
            },
            {
              "source": "Wikipedia: One Piece season 17",
              "url": "https://en.wikipedia.org/wiki/One_Piece_season_17",
              "quote": "Luffy activates Gear Fourth: Bounceman"
            },
            {
              "source": "Onepiece Fandom: Episode 726",
              "url": "https://onepiece.fandom.com/wiki/Episode_726",
              "quote": "is the 726th episode of the One Piece anime"
            }
          ]
        },
        {
          "key": "op-ep-gear-5",
          "variant": "first-time",
          "difficulty": "easy",
          "brief": "ظهر Gear 5 لأول مرة في الحلقة 1071 من One Piece.",
          "subject": [
            "Gear 5",
            "Gear Fifth"
          ],
          "prompt": "في أي حلقة ظهر Gear 5 لأول مرة؟",
          "correctValue": 1071,
          "slider": {
            "mode": "numeric-range",
            "min": 1,
            "max": 1155,
            "step": 1,
            "unit": "حلقة"
          },
          "readings": [
            {
              "source": "Wikipedia: One Piece season 20",
              "url": "https://en.wikipedia.org/wiki/One_Piece_season_20",
              "quote": "1071 180 \"Luffy's Peak - Attained! Fifth Gear\""
            },
            {
              "source": "Onepiece Fandom: Episode 1071",
              "url": "https://onepiece.fandom.com/wiki/Episode_1071",
              "quote": "is the 1071st episode of the One Piece anime … This is the first canon animated appearance of Gear 5"
            }
          ]
        },
        {
          "key": "op-ep-kaido-falls",
          "variant": "big-moment",
          "difficulty": "medium",
          "brief": "طاح Kaido من ضربة Luffy الأخيرة في الحلقة 1076 من One Piece.",
          "subject": [
            "Kaido",
            "Kaidou",
            "كايدو"
          ],
          "prompt": "في أي حلقة طاح Kaido من ضربة Luffy الأخيرة؟",
          "correctValue": 1076,
          "slider": {
            "mode": "numeric-range",
            "min": 1,
            "max": 1155,
            "step": 1,
            "unit": "حلقة"
          },
          "readings": [
            {
              "source": "Wikipedia: One Piece season 20",
              "url": "https://en.wikipedia.org/wiki/One_Piece_season_20",
              "quote": "1076 185 \"The World That Luffy Wants!\""
            },
            {
              "source": "Wikipedia: One Piece season 20",
              "url": "https://en.wikipedia.org/wiki/One_Piece_season_20",
              "quote": "unleashing a massive punch that sends Kaido crashing underground"
            },
            {
              "source": "Onepiece Fandom: Episode 1076",
              "url": "https://onepiece.fandom.com/wiki/Episode_1076",
              "quote": "is the 1076th episode of the One Piece anime"
            }
          ]
        }
      ]
    },
    {
      "familyKey": "character-height",
      "name": "كم طوله؟",
      "description": "طول شخصية مشهورة بالسنتيمتر، من الرقم الرسمي بس. السؤال وجوابه من bank بالحرف (content-sources/anime/one-piece/height.json).",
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
          "key": "op-h-luffy",
          "variant": "height",
          "difficulty": "easy",
          "brief": "طول Luffy بعد القفزة هو 174 سم.",
          "subject": [
            "Luffy",
            "Monkey D. Luffy",
            "لوفي"
          ],
          "prompt": "كم سنتيمتر طول Luffy بعد القفزة؟",
          "correctValue": 174,
          "slider": {
            "mode": "numeric-range",
            "min": 100,
            "max": 250,
            "step": 1,
            "unit": "سم"
          },
          "readings": [
            {
              "source": "Onepiece Fandom: Monkey D. Luffy",
              "url": "https://onepiece.fandom.com/wiki/Monkey_D._Luffy",
              "quote": "Height: 91 cm (3') (debut, child) 172 cm (5'8\") (pre-timeskip) 174 cm (5'9\")"
            }
          ]
        },
        {
          "key": "op-h-zoro",
          "variant": "height",
          "difficulty": "medium",
          "brief": "طول Zoro بعد القفزة هو 181 سم.",
          "subject": [
            "Zoro",
            "Roronoa Zoro",
            "زورو"
          ],
          "prompt": "كم سنتيمتر طول Zoro بعد القفزة؟",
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
              "source": "Onepiece Fandom: Roronoa Zoro",
              "url": "https://onepiece.fandom.com/wiki/Roronoa_Zoro",
              "quote": "Height: 178 cm (5'10\") (debut) 181 cm (5'11\")"
            }
          ]
        },
        {
          "key": "op-h-sanji",
          "variant": "height",
          "difficulty": "medium",
          "brief": "طول Sanji بعد القفزة هو 180 سم.",
          "subject": [
            "Sanji",
            "سانجي"
          ],
          "prompt": "كم سنتيمتر طول Sanji بعد القفزة؟",
          "correctValue": 180,
          "slider": {
            "mode": "numeric-range",
            "min": 100,
            "max": 250,
            "step": 1,
            "unit": "سم"
          },
          "readings": [
            {
              "source": "Onepiece Fandom: Sanji",
              "url": "https://onepiece.fandom.com/wiki/Sanji",
              "quote": "Height: 177 cm (5'10\") (debut) 180 cm (5'11\")"
            }
          ]
        },
        {
          "key": "op-h-nami",
          "variant": "height",
          "difficulty": "medium",
          "brief": "طول Nami بعد القفزة هو 170 سم.",
          "subject": [
            "Nami",
            "نامي"
          ],
          "prompt": "كم سنتيمتر طول Nami بعد القفزة؟",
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
              "source": "Onepiece Fandom: Nami",
              "url": "https://onepiece.fandom.com/wiki/Nami",
              "quote": "Height: 169 cm (5'7\") (debut) 170 cm (5'7\")"
            }
          ]
        },
        {
          "key": "op-h-robin",
          "variant": "height",
          "difficulty": "medium",
          "brief": "طول Robin هو 188 سم.",
          "subject": [
            "Robin",
            "Nico Robin",
            "روبن"
          ],
          "prompt": "كم سنتيمتر طول Robin؟",
          "correctValue": 188,
          "slider": {
            "mode": "numeric-range",
            "min": 100,
            "max": 250,
            "step": 1,
            "unit": "سم"
          },
          "readings": [
            {
              "source": "Onepiece Fandom: Nico Robin",
              "url": "https://onepiece.fandom.com/wiki/Nico_Robin",
              "quote": "Height: 188 cm (6'2\")"
            }
          ]
        },
        {
          "key": "op-h-franky",
          "variant": "height",
          "difficulty": "medium",
          "brief": "طول Franky بعد القفزة هو 240 سم.",
          "subject": [
            "Franky",
            "فرانكي"
          ],
          "prompt": "كم سنتيمتر طول Franky بعد القفزة؟",
          "correctValue": 240,
          "slider": {
            "mode": "numeric-range",
            "min": 100,
            "max": 250,
            "step": 1,
            "unit": "سم"
          },
          "readings": [
            {
              "source": "Onepiece Fandom: Franky",
              "url": "https://onepiece.fandom.com/wiki/Franky",
              "quote": "Height: 225 cm (7'5\") (debut) 240 cm (7'10\")"
            }
          ]
        },
        {
          "key": "op-h-ace",
          "variant": "height",
          "difficulty": "medium",
          "brief": "طول Ace هو 185 سم.",
          "subject": [
            "Ace",
            "Portgas D. Ace",
            "ايس"
          ],
          "prompt": "كم سنتيمتر طول Ace؟",
          "correctValue": 185,
          "slider": {
            "mode": "numeric-range",
            "min": 100,
            "max": 250,
            "step": 1,
            "unit": "سم"
          },
          "readings": [
            {
              "source": "Onepiece Fandom: Portgas D. Ace",
              "url": "https://onepiece.fandom.com/wiki/Portgas_D._Ace",
              "quote": "Height: 185 cm (6'1\")"
            }
          ]
        },
        {
          "key": "op-h-shanks",
          "variant": "height",
          "difficulty": "medium",
          "brief": "طول Shanks هو 199 سم.",
          "subject": [
            "Shanks",
            "شانكس"
          ],
          "prompt": "كم سنتيمتر طول Shanks؟",
          "correctValue": 199,
          "slider": {
            "mode": "numeric-range",
            "min": 100,
            "max": 250,
            "step": 1,
            "unit": "سم"
          },
          "readings": [
            {
              "source": "Onepiece Fandom: Shanks",
              "url": "https://onepiece.fandom.com/wiki/Shanks",
              "quote": "Height: 199 cm (6'6\")"
            }
          ]
        },
        {
          "key": "op-h-law",
          "variant": "height",
          "difficulty": "hard",
          "brief": "طول Law هو 191 سم.",
          "subject": [
            "Law",
            "Trafalgar D. Water Law",
            "لاو"
          ],
          "prompt": "كم سنتيمتر طول Law؟",
          "correctValue": 191,
          "slider": {
            "mode": "numeric-range",
            "min": 100,
            "max": 250,
            "step": 1,
            "unit": "سم"
          },
          "readings": [
            {
              "source": "Onepiece Fandom: Trafalgar D. Water Law",
              "url": "https://onepiece.fandom.com/wiki/Trafalgar_D._Water_Law",
              "quote": "Height: 191 cm (6'3\")"
            }
          ]
        },
        {
          "key": "op-h-boa-hancock",
          "variant": "height",
          "difficulty": "medium",
          "brief": "طول Boa Hancock هو 191 سم.",
          "subject": [
            "Boa Hancock",
            "هانكوك"
          ],
          "prompt": "كم سنتيمتر طول Boa Hancock؟",
          "correctValue": 191,
          "slider": {
            "mode": "numeric-range",
            "min": 100,
            "max": 250,
            "step": 1,
            "unit": "سم"
          },
          "readings": [
            {
              "source": "Onepiece Fandom: Boa Hancock",
              "url": "https://onepiece.fandom.com/wiki/Boa_Hancock",
              "quote": "Height: 191 cm (6'3\")"
            }
          ]
        },
        {
          "key": "op-h-buggy",
          "variant": "height",
          "difficulty": "hard",
          "brief": "طول Buggy هو 192 سم.",
          "subject": [
            "Buggy",
            "باقي"
          ],
          "prompt": "كم سنتيمتر طول Buggy؟",
          "correctValue": 192,
          "slider": {
            "mode": "numeric-range",
            "min": 100,
            "max": 250,
            "step": 1,
            "unit": "سم"
          },
          "readings": [
            {
              "source": "Onepiece Fandom: Buggy",
              "url": "https://onepiece.fandom.com/wiki/Buggy",
              "quote": "Height: 192 cm (6'4\")"
            }
          ]
        },
        {
          "key": "op-h-rob-lucci",
          "variant": "height",
          "difficulty": "hard",
          "brief": "طول Rob Lucci هو 212 سم.",
          "subject": [
            "Rob Lucci",
            "لوتشي"
          ],
          "prompt": "كم سنتيمتر طول Rob Lucci؟",
          "correctValue": 212,
          "slider": {
            "mode": "numeric-range",
            "min": 100,
            "max": 250,
            "step": 1,
            "unit": "سم"
          },
          "readings": [
            {
              "source": "Onepiece Fandom: Rob Lucci",
              "url": "https://onepiece.fandom.com/wiki/Rob_Lucci",
              "quote": "Height: 212 cm (6'11\") Blood Type"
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
          "capacity": 7,
          "prompt": "عيون مين؟",
          "pictureFraming": "detail"
        }
      ],
      "capacity": 7,
      "answers": [
        {
          "answer": "Luffy",
          "accepted": [
            "لوفي"
          ],
          "search": "Luffy",
          "closeUpPart": "round eyes with a scar under the left one"
        },
        {
          "answer": "Zoro",
          "accepted": [
            "زورو"
          ],
          "search": "Zoro",
          "closeUpPart": "one eye closed by a vertical scar"
        },
        {
          "answer": "Sanji",
          "accepted": [
            "سانجي"
          ],
          "search": "Sanji",
          "closeUpPart": "a curled eyebrow over one eye"
        },
        {
          "answer": "Mihawk",
          "accepted": [
            "ميهوك"
          ],
          "search": "Mihawk",
          "closeUpPart": "yellow hawk eyes with rings"
        },
        {
          "answer": "Shanks",
          "accepted": [
            "شانكس"
          ],
          "search": "Shanks",
          "closeUpPart": "three scars across one eye"
        },
        {
          "answer": "Doflamingo",
          "accepted": [
            "دوفلامينغو"
          ],
          "search": "Doflamingo",
          "closeUpPart": "narrow curved sunglasses"
        },
        {
          "answer": "Usopp",
          "accepted": [
            "يوسوب"
          ],
          "search": "Usopp",
          "closeUpPart": "round eyes above a very long nose"
        }
      ]
    },
    {
      "familyKey": "fight-length",
      "name": "كم حلقة طوّل القتال؟",
      "description": "كم حلقة أخذ قتال يعرفه كل متابع. العد من الحلقة اللي بدأ فيها للحلقة اللي انحسم فيها، والاثنتين محسوبتين. السؤال وجوابه من bank بالحرف (content-sources/anime/one-piece/fight-length.json).",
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
          "key": "op-fight-enel",
          "variant": "fight-length",
          "difficulty": "medium",
          "brief": "قتال Luffy وEnel: من الحلقة 182 إلى الحلقة 192، يعني 11 حلقة. العد من الحلقة اللي بدأ فيها القتال للحلقة اللي انحسم فيها، والاثنتين محسوبتين.",
          "subject": [
            "Luffy",
            "Enel",
            "لوفي",
            "إينيل"
          ],
          "prompt": "كم حلقة طوّل قتال Luffy وEnel؟",
          "correctValue": 11,
          "slider": {
            "mode": "numeric-range",
            "min": 1,
            "max": 50,
            "step": 1,
            "unit": "حلقة"
          },
          "readings": [
            {
              "source": "Wikipedia: One Piece season 6",
              "url": "https://en.wikipedia.org/wiki/One_Piece_season_6",
              "quote": "182: Luffy and Eneru start fighting"
            },
            {
              "source": "Wikipedia: One Piece season 6",
              "url": "https://en.wikipedia.org/wiki/One_Piece_season_6",
              "quote": "192: Luffy finally defeats Eneru by smashing him into the Golden Bell"
            }
          ]
        },
        {
          "key": "op-fight-lucci",
          "variant": "fight-length",
          "difficulty": "medium",
          "brief": "قتال Luffy وLucci في Enies Lobby: من الحلقة 294 إلى الحلقة 309، يعني 16 حلقة. العد من الحلقة اللي بدأ فيها القتال للحلقة اللي انحسم فيها، والاثنتين محسوبتين.",
          "subject": [
            "Luffy",
            "Rob Lucci",
            "لوفي",
            "لوتشي"
          ],
          "prompt": "كم حلقة طوّل قتال Luffy وLucci في Enies Lobby؟",
          "correctValue": 16,
          "slider": {
            "mode": "numeric-range",
            "min": 1,
            "max": 50,
            "step": 1,
            "unit": "حلقة"
          },
          "readings": [
            {
              "source": "Fandom: Episode 294",
              "url": "https://onepiece.fandom.com/wiki/Episode_294",
              "quote": "the rematch between Monkey D. Luffy and Rob Lucci finally begins"
            },
            {
              "source": "Fandom: Episode 309",
              "url": "https://onepiece.fandom.com/wiki/Episode_309",
              "quote": "manages to defeat his opponent using his most powerful attack"
            }
          ]
        },
        {
          "key": "op-fight-katakuri",
          "variant": "fight-length",
          "difficulty": "medium",
          "brief": "قتال Luffy وKatakuri: من الحلقة 851 إلى الحلقة 871، يعني 21 حلقة. العد من الحلقة اللي بدأ فيها القتال للحلقة اللي انحسم فيها، والاثنتين محسوبتين.",
          "subject": [
            "Luffy",
            "Katakuri",
            "لوفي",
            "كاتاكوري"
          ],
          "prompt": "كم حلقة طوّل قتال Luffy وKatakuri؟",
          "correctValue": 21,
          "slider": {
            "mode": "numeric-range",
            "min": 1,
            "max": 50,
            "step": 1,
            "unit": "حلقة"
          },
          "readings": [
            {
              "source": "Fandom: Episode 851",
              "url": "https://onepiece.fandom.com/wiki/Episode_851",
              "quote": "Luffy begins a fierce clash with Katakuri"
            },
            {
              "source": "Fandom: Episode 871",
              "url": "https://onepiece.fandom.com/wiki/Episode_871",
              "quote": "Luffy emerges victorious from his battle with Katakuri"
            },
            {
              "source": "CBR: 10 Longest Fights In Shonen Anime, Ranked By Number Of Episodes",
              "url": "https://www.cbr.com/shonen-anime-longest-fights-number-of-episodes-naruto-one-piece/",
              "quote": "Luffy Vs Katakuri (One Piece) 21 Episodes"
            }
          ]
        }
      ]
    },
    {
      "familyKey": "opening-views",
      "name": "كم مشاهدة للأوبننق؟",
      "description": "كم مليون مشاهدة للرفعة الرسمية لأوبننق أيقوني، بتاريخ القراءة. ما يدخل إلا الأوبننق اللي رفعته الرسمية هي الأعلى مشاهدة. الأغنية تشتغل مع السؤال. السؤال وجوابه من bank بالحرف (content-sources/anime/one-piece/opening-views.json).",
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
          "capacity": 1
        }
      ],
      "capacity": 1,
      "bank": [
        {
          "key": "op-op-we-are",
          "variant": "opening-views",
          "difficulty": "easy",
          "brief": "أوبننق «We Are!» (Hiroshi Kitadani)، رفعة ONE PIECE الرسمية للحلقة 1000: 38,873,559 مشاهدة على يوتيوب يوم 31 ديسمبر 2026.",
          "subject": [
            "We Are!"
          ],
          "prompt": "كم مليون مشاهدة يوتيوب لـ«We Are!» بنهاية 2026؟",
          "correctValue": 39,
          "slider": {
            "mode": "numeric-range",
            "min": 0,
            "max": 100,
            "step": 1,
            "unit": "مليون"
          },
          "readings": [
            {
              "source": "YouTube",
              "url": "https://www.youtube.com/watch?v=dM7x1PNZDo0",
              "quote": "TVアニメ「ONE PIECE」1000話記念：ウィーアー！: 38873559 views on 2026-12-31"
            }
          ],
          "song": {
            "trackId": 1770907052,
            "title": "We Are!",
            "singer": "Hiroshi Kitadani"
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
          "capacity": 4
        }
      ],
      "capacity": 12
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
          "capacity": 9
        }
      ],
      "capacity": 9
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
          "capacity": 11
        }
      ],
      "capacity": 11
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
          "capacity": 1
        }
      ],
      "capacity": 9
    }
  ]
}
```
