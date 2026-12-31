# Scope: One Piece

- `scopeId`: `anime.one-piece`
- `worldId`: `anime`
- Boundary: canonical anime continuity through the manifest's declared spoiler endpoint.
- Included: characters, crews, factions, islands, ships, abilities, objects,
  events, titles, and stable relationships within that boundary.
- Excluded: manga-only revelations, games, live action, fan theories, and
  disputed translations unless explicitly enabled.
- `excludedChallengeTypeIds`: []
- Pattern exclusions: classifications based on unstable allegiance without an explicit era.
- Safety: do not expose later identities or outcomes through media or metadata.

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
| 23 | `devil-fruit-owner` | الفاكهة وصاحبها | Text Layout | `multiple_choice, match` |
| 24 | `bounty-estimate` | المكافأة | Text only | `closest` |
| 25 | `crew-member` | الطاقم (موقوفة) | Text Layout | `multiple_choice, match` |
| 26 | `haki-or-form` | الهاكي والأشكال | Text Layout | `multiple_choice, match` |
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

## Combo Guidance (Character Autocomplete)

- Combo (`combo`) uses **character-name autocomplete** backed by `/admin/answer-aliases` (`formatAnswerLibrary` + `screenAnswerKey`).
- **Hard rule:** Every generated `combo` question in `anime.one-piece` MUST have a **single canonical character name** as its answer (matching the character autocomplete library). Never generate Combo questions whose answer is a Devil Fruit name, attack/style name, weapon name, pirate crew name, organization/family name, name fragment, island/arc name, or rank title.
- **Combo-active families (9):** `epithet-to-character`, `technique-owner` (excluding paused `shared`), `quote-speaker`, `weapon-or-relic` (owner only), `mentor-student` (`teacher`, `student`, `rival-pair` only; `inherited-style` paused for `combo`), `rank-or-tier` (`top`, `unique` pinned-era single seat holders only; `entry` & `promotion` paused for `combo`), `character-frame`, `devil-fruit-owner` (owner only), `haki-or-form` (`armament`, `observation`, `form` owner/performer only; `conquerors` paused for `combo`).
- **Paused for `combo` only (3 — remain active for `read-your-opponent`):** `faction-member` (organization/unit/family answers), `name-fragment` (name fragments/aliases), `crew-member` (pirate crew names).
