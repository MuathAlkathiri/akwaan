# Scope: Naruto

- `scopeId`: `anime.naruto`
- `worldId`: `anime`
- Boundary: Naruto and Naruto Shippuden anime continuity through the declared endpoint.
- Included: characters, villages, clans, teams, abilities, objects, locations,
  events, organizations, and stable affiliations.
- Excluded: sequel-only material, games, fan works, and unmarked filler when the
  manifest requires main continuity.
- `excludedChallengeTypeIds`: []
- Pattern exclusions: direct classification by temporary allegiance without an era.
- Safety: respect death, identity, and transformation spoiler boundaries.

## Approved Canonical Families (29 Families — V1)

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
| 23 | `jutsu-owner` | الجيتسو وصاحبه | Text Layout | `multiple_choice, match` |
| 24 | `village-symbol` | رمز القرية | Text Layout | `multiple_choice, match` |
| 25 | `hokage-order` | ترتيب الهوكاجي | Text only | `closest` |
| 26 | `clan-member` | العشيرة (موقوفة) | Text Layout | `multiple_choice, match` |
| 27 | `anime-estimation` | تقديرات من عالم الأنمي (موقوفة) | Text only | `closest` |
| 28 | `character-colour-recall` | تذكّر اللون | Image | `closest` |
| 29 | `voice-mimic` | تقليد الصوت | Audio | `closest` |
| 30 | `episode-number` | في أي حلقة؟ | Text only | `closest` |
| 31 | `character-height` | كم طوله؟ | Text only | `closest` |
| 32 | `whose-eyes` | عيون مين؟ | Photo | `match` |
| 33 | `fight-length` | كم حلقة طوّل القتال؟ | Text only | `closest` |
| 34 | `opening-views` | كم مشاهدة للأوبننق؟ | Audio | `closest` |
| 35 | `hair-colour` | وش لون شعره؟ | Photo | `match` |
| 36 | `technique-name` | وش اسم الحركة؟ | Photo | `match` |
| 37 | `whose-symbol` | شعار مين؟ | Photo | `match` |
| 38 | `what-is-this` | وش اسم هذا؟ | Photo | `match` |
| 39 | `missing-part` | وش الناقص؟ (موقوفة) | Photo | `match` |

## Combo Guidance (Character Autocomplete)

- Combo (`combo`) uses **character-name autocomplete** backed by `/admin/answer-aliases` (`formatAnswerLibrary` + `screenAnswerKey`).
- **Hard rule:** Every generated `combo` question in `anime.naruto` MUST have a **single canonical character name** as its answer (matching the character autocomplete library), strictly within canonical *Naruto* and *Naruto Shippuden* anime continuity (D-110 — no *Boruto*, no non-canon filler). Never generate Combo questions whose answer is a jutsu/style name, clan name, village name, team/organization name, weapon name, name fragment, arc name, or shinobi rank title.
- **Combo-active families (7):** `epithet-to-character`, `quote-speaker` (single-speaker quotes only), `weapon-or-relic` (owner only, era-pinned for transferred weapons), `mentor-student` (`teacher`, `student`, `rival-pair` only; `inherited-style` paused for `combo`), `rank-or-tier` (`top`, `unique` pinned-era single seat holders only; `entry` & `promotion` paused for `combo`), `character-frame`, `jutsu-owner` (`signature`, `forbidden`, `summon` single unique owner/inventor only; `clan` paused for `combo`).
- **Paused for `combo` only (3 — remain active for `read-your-opponent`):** `faction-member` (team/organization/squad answers), `name-fragment` (family names/fragments/aliases), `clan-member` (clan names).
