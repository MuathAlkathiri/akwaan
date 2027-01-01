# Scope: Jujutsu Kaisen (جوجوتسو كايسن)

- `scopeId`: `anime.jujutsu-kaisen`
- `worldId`: `anime`
- Boundary: canonical MAPPA anime continuity strictly through **Season 1 (24 episodes) + Jujutsu Kaisen 0 movie + Season 2 (Hidden Inventory / Premature Death & Shibuya Incident, 23 episodes, aired 2023)** (D-110 anime cutoff).
- Included: sorcerers, students, teachers, antagonists, and allies within that boundary (Yuji Itadori, Megumi Fushiguro, Nobara Kugisaki, Satoru Gojo, Ryomen Sukuna, Yuta Okkotsu, Kento Nanami, Suguru Geto & Fake Geto, Toji Fushiguro, Aoi Todo, Maki Zen'in, Toge Inumaki, Panda, Mei Mei, Choso, Naobito Zen'in, Yuki Tsukumo, Kokichi Muta / Mechamaru, Riko Amanai, Shoko Ieiri, Masamichi Yaga, Yoshinobu Gakuganji, Atsuya Kusakabe), Tokyo & Kyoto Jujutsu High, the Three Great Clans (Gojo, Zen'in, Kamo), Cursed Energy, Innate & Inherited Cursed Techniques, Domain Expansions shown in S1/S2, Special Grade Cursed Spirits & Shikigami (Mahito, Jogo, Hanami, Dagon, Rika, Mahoraga, Finger Bearer), iconic Cursed Tools & Objects (Sukuna's Finger, Prison Realm, Inverted Spear of Heaven, Playful Cloud, Slaughter Demon, Black Rope), and canonical arcs through the end of Shibuya Incident.
- Excluded: ALL unadapted manga content beyond the end of Season 2 (Episode 47) — strictly NO Culling Game, NO Shinjuku Showdown, NO Kashimo, Hakari's unadapted fights/Domain, Higuruma, Takaba, Angel/Hana, Naoya Zen'in, Yorozu, Ryu, Uro, Kenjaku's unadapted manga name/backstory/Culling Game plans, Meguna, Gojo's unsealing or Gojo vs Sukuna fight/outcome, Maki's Zen'in Clan massacre, Yuta's Culling Game fights, or any unadapted deaths/reveals; also NO video games, stage plays, fan theories, cosplay, fanart, or manga panels.
- `excludedChallengeTypeIds`: []
- Pattern exclusions: ownership of transferred cursed tools (`Playful Cloud`, `Slaughter Demon`) without an explicit era/arc; conflating real Suguru Geto (Hidden Inventory / JJK 0) with Fake Geto (Shibuya); treating Nobara's uncertain end-of-Shibuya condition as a confirmed death.
- Safety: do not expose unadapted manga identities, techniques, or outcomes through prompts, distractors, media, or metadata.

## Approved Canonical Families (30 Families — V1)

| # | Family | Arabic | Media | Answer Modes |
|---|---|---|---|---|
| 1 | `epithet-to-character` | اللقب للشخصية | Text Layout | `multiple_choice, match` |
| 2 | `technique-owner` | صاحب التقنية | Text Layout | `multiple_choice, match` |
| 3 | `quote-speaker` | من قال هذي الجملة | Text Layout | `multiple_choice, match` |
| 4 | `weapon-or-relic` | السلاح وصاحبه | Text Layout | `multiple_choice, match` |
| 5 | `mentor-student` | من علّم من | Text Layout | `multiple_choice, match` |
| 6 | `faction-member` | الانتماء | Text Layout | `multiple_choice, match` |
| 7 | `name-fragment` | إكمال الاسم (موقوفة) | Text Layout | `multiple_choice, match` |
| 8 | `character-to-work` | الشخصية لأي عمل | Text Layout | `multiple_choice, match` |
| 9 | `odd-one-out` | الشاذ من أربعة | Text Layout | `multiple_choice` |
| 10 | `rank-or-tier` | الرتبة أو الدرجة | Text Layout | `multiple_choice, match` |
| 11 | `first-appearance-order` | أيهم ظهر أولًا | Text Layout | `multiple_choice` |
| 12 | `character-frame` | مين هذي الشخصية؟ | Image | `match` |
| 13 | `scene-recall` | وش هذا المشهد؟ | Image | `match` |
| 14 | `card-quote` | بطاقة الجملة | Composed picture | `match` |
| 15 | `card-technique` | بطاقة التقنية | Composed picture | `match` |
| 16 | `card-epithet` | بطاقة اللقب | Composed picture | `match` |
| 17 | `character-age` | عمر الشخصية | Text only | `closest` |
| 18 | `count-in-world` | كم عددهم | Text only | `closest` |
| 19 | `power-number` | رقم من العالم | Text only | `closest` |
| 20 | `size-or-height` | الحجم أو الطول | Text only | `closest` |
| 21 | `release-year` | سنة الصدور | Text only | `closest` |
| 22 | `order-position` | موضعه في التسلسل (موقوفة) | Text only | `closest` |
| 23 | `cursed-technique-owner` | التقنية الملعونة | Text Layout | `multiple_choice, match` |
| 24 | `curse-grade` | درجة اللعنة (موقوفة) | Text Layout | `multiple_choice, match` |
| 25 | `domain-expansion` | توسيع المجال | Text Layout | `multiple_choice, match` |
| 26 | `cursed-tool` | الأداة الملعونة | Text Layout | `multiple_choice, match` |
| 27 | `cursed-object-frame` | الأداة أو الغرض الملعون | Image | `match` |
| 28 | `anime-estimation` | تقديرات من عالم الأنمي (موقوفة) | Text only | `closest` |
| 29 | `character-colour-recall` | تذكّر اللون | Image | `closest` |
| 30 | `voice-mimic` | تقليد الصوت | Audio | `closest` |
| 31 | `episode-number` | في أي حلقة؟ | Text only | `closest` |
| 32 | `character-height` | كم طوله؟ | Text only | `closest` |
| 33 | `whose-eyes` | عيون مين؟ | Photo | `match` |
| 34 | `opening-views` | كم مشاهدة للأوبننق؟ | Audio | `closest` |
| 35 | `technique-name` | وش اسم الحركة؟ | Photo | `match` |
