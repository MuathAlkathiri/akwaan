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
| 7 | `name-fragment` | إكمال الاسم | Text Layout | `multiple_choice, match` |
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
| 22 | `order-position` | موضعه في التسلسل | Text only | `closest` |
| 23 | `devil-fruit-owner` | الفاكهة وصاحبها | Text Layout | `multiple_choice, match` |
| 24 | `bounty-estimate` | المكافأة | Text only | `closest` |
| 25 | `crew-member` | الطاقم | Text Layout | `multiple_choice, match` |
| 26 | `haki-or-form` | الهاكي والأشكال | Text Layout | `multiple_choice, match` |
| 27 | `anime-estimation` | تقديرات من عالم الأنمي | Text only | `closest` |
| 28 | `character-colour-recall` | تذكّر اللون | Image | `closest` |
| 29 | `voice-mimic` | تقليد الصوت | Audio | `closest` |
