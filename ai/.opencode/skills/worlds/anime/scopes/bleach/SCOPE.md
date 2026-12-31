# Scope: Bleach

- `scopeId`: `anime.bleach`
- `worldId`: `anime`
- Boundary: canonical TV anime continuity of *Bleach* (Agent of the Shinigami, Soul Society, Arrancar, Hueco Mundo, Fake Karakura Town, Lost Agent / Fullbring) plus *Bleach: Thousand-Year Blood War* (TYBW) anime **Cours 1–3** (through Episode 40, aired 2024; D-110).
- Included: canon characters, races (Soul Reapers / الشينيغامي, Hollows, Arrancars / Espada, Quincies / Sternritter, Visored, Fullbringers), Gotei 13 divisions, Squad Zero, organizations, Zanpakutō Shikai & Bankai shown through TYBW Cour 3, Resurrección, Schrifts, relics, locations, events, quotes, and stable era-pinned affiliations.
- Excluded: non-canon TV filler arcs (Bount, New Captain Shūsuke Amagai, Zanpakutō Rebellion / Muramasa, Gotei 13 Invading Army / Reigai), unadapted TYBW Cour 4 manga finale chapters (Ch. 662–686, 10-year epilogue, and Cour 4 Bankai/battle reveals), non-canon theatrical movies, the 2018 live-action film, video games, light novels, and fan works.
- `excludedChallengeTypeIds`: []
- Pattern exclusions: classifications by temporary allegiance, squad leadership, or rank without an explicit era snapshot.
- Safety: strictly respect the TYBW Cour 3 cutoff — never leak unadapted Cour 4 Bankai reveals, fight outcomes, or epilogue identities through prompts, options, media, or metadata.

## Approved Canonical Families (29 Families — V1)

| # | Family | Arabic | Media | Answer Modes |
|---|---|---|---|---|
| 1 | `epithet-to-character` | اللقب للشخصية | Text Layout | `multiple_choice, match` |
| 2 | `technique-owner` | صاحب التقنية | Text Layout | `multiple_choice, match` |
| 3 | `quote-speaker` | من قال هذي الجملة | Text Layout | `multiple_choice, match` |
| 4 | `weapon-or-relic` | السلاح وصاحبه | Text Layout | `multiple_choice, match` |
| 5 | `mentor-student` | من علّم من | Text Layout | `multiple_choice, match` |
| 6 | `faction-member` | الانتماء | Text Layout | `multiple_choice` |
| 7 | `name-fragment` | إكمال الاسم (موقوفة) | Text Layout | `multiple_choice` |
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
| 23 | `zanpakuto-owner` | الزانباكتو وصاحبه | Text Layout | `multiple_choice, match` |
| 24 | `squad-number` | رقم الفرقة | Text Layout | `multiple_choice, match` |
| 25 | `bankai-owner` | البانكاي | Text Layout | `multiple_choice, match` |
| 26 | `hollow-or-arrancar` | الهولو والأرانكار | Text Layout | `multiple_choice, match` |
| 27 | `anime-estimation` | تقديرات من عالم الأنمي (موقوفة) | Text only | `closest` |
| 28 | `character-colour-recall` | تذكّر اللون | Image | `closest` |
| 29 | `voice-mimic` | تقليد الصوت | Audio | `closest` |
| 30 | `episode-number` | في أي حلقة؟ | Text only | `closest` |
| 31 | `character-height` | كم طوله؟ | Text only | `closest` |
| 32 | `whose-eyes` | عيون مين؟ | Photo | `match` |
| 33 | `fight-length` | كم حلقة طوّل القتال؟ | Text only | `closest` |
| 34 | `hair-colour` | وش لون شعره؟ | Photo | `match` |
| 35 | `technique-name` | وش اسم الحركة؟ | Photo | `match` |
| 36 | `what-is-this` | وش اسم هذا؟ | Photo | `match` |
