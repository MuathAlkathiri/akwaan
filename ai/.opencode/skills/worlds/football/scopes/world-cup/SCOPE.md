# Scope: World Cup

- `scopeId`: `football.world-cup`
- `worldId`: `football`
- Boundary: FIFA men's senior tournament unless the manifest explicitly selects another competition.
- Included: editions, teams, players, venues, matches, goals, awards, records, and official symbols.
- Excluded: qualifiers unless enabled, youth events, and unlabeled historical rule differences.
- `excludedChallengeTypeIds`: []
- Pattern exclusions: live rankings and disputed unofficial records.

## Approved Canonical Families (25 Families — V1)

| # | Family | Arabic | Media | Answer Modes |
|---|---|---|---|---|
| 1 | `winner-by-edition` | بطل النسخة | Text Layout | `multiple_choice` |
| 2 | `final-venue` | ملعب النهائي | Text Layout | `multiple_choice` |
| 3 | `career-path` | مسار اللاعب | Text Layout | `multiple_choice` |
| 4 | `iconic-moment` | مين في اللحظة المشهورة؟ | Image | `multiple_choice, match` |
| 5 | `manager-titles` | المدرب والتتويج | Text Layout | `multiple_choice` |
| 6 | `odd-one-out` | الشاذ من أربعة | Text Layout | `multiple_choice` |
| 7 | `before-after` | أيهما قبل | Text Layout | `multiple_choice` |
| 8 | `name-fragment` | جزء من الاسم | Text Layout | `multiple_choice` |
| 9 | `host-recall` | المستضيف | Text Layout | `multiple_choice` |
| 10 | `title-count-choice` | كم بطولة | Text Layout | `multiple_choice, closest` |
| 11 | `edition-goals-choice` | كم هدف في النسخة | Text Layout | `multiple_choice, closest` |
| 12 | `event-year` | سنة الحدث | Text only | `closest` |
| 13 | `goal-minute` | دقيقة الهدف | Text only | `closest` |
| 14 | `age-at-moment` | العمر في اللحظة | Text only | `closest` |
| 15 | `years-between` | الفارق بين حدثين (موقوفة) | Text only | `closest` |
| 16 | `final-attendance` | حضور المباراة | Text only | `closest` |
| 17 | `career-total` | إجمالي المسيرة | Text only | `closest` |
| 18 | `top5-winners` | أكثر 5 تتويجًا | Text Layout | `ranking` |
| 19 | `top5-scorers` | أفضل 5 هدافين | Text Layout | `ranking` |
| 20 | `top5-appearances` | أكثر 5 مشاركة | Text Layout | `ranking` |
| 21 | `top5-biggest-wins` | أكبر 5 انتصارات | Text Layout | `ranking` |
| 22 | `top5-host-cities` | أكثر 5 استضافة | Text Layout | `ranking` |
| 23 | `player-photo` | مين هذا اللاعب؟ | Image | `multiple_choice, match` |
| 24 | `coach-photo` | مين هذا المدرب؟ | Image | `multiple_choice, match` |
| 25 | `knockout-opponent` | الخصم في الدور | Text Layout | `multiple_choice` |
| 26 | `knockout-eliminator` | من أقصى من | Text Layout | `multiple_choice` |
| 27 | `match-scoreline` | نتيجة مباراة | Text Layout | `multiple_choice` |
| 28 | `shootout-score` | نتيجة الترجيح | Text Layout | `multiple_choice` |
| 29 | `edition-winner` | بطل المونديال | Text Layout | `multiple_choice` |
| 30 | `group-qualifiers` | المتأهل من المجموعة | Text Layout | `multiple_choice` |
| 31 | `group-missing-side` | الناقص من الجدول | Composed picture | `multiple_choice, match` |
| 32 | `squad-edition` | هذي التشكيلة من أي مونديال؟ | Composed picture | `multiple_choice, match` |
| 33 | `order-position` | موضعه في التسلسل (موقوفة) | Text only | `closest` |
| 34 | `character-colour-recall` | تذكّر اللون | Image | `closest` |
| 35 | `voice-mimic` | تقليد الصوت | Audio | `closest` |
| 36 | `cup-moments` | لحظات المونديال | Text Layout | `multiple_choice` |
| 37 | `cup-arab` | العرب في المونديال | Text Layout | `multiple_choice` |
| 38 | `cup-symbols` | تمائم وأغاني | Text Layout | `multiple_choice` |
| 39 | `cup-2026` | مونديال 2026 | Text Layout | `multiple_choice` |
| 40 | `cup-numbers` | أرقام المونديال | Text only | `closest` |
