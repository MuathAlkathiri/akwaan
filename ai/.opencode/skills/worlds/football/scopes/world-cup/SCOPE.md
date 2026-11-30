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
| 4 | `flag-recognition` | العلم أو القميص | Image | `multiple_choice, match` |
| 5 | `iconic-moment` | مين في اللحظة المشهورة؟ | Image | `multiple_choice, match` |
| 6 | `manager-titles` | المدرب والتتويج | Text Layout | `multiple_choice` |
| 7 | `odd-one-out` | الشاذ من أربعة | Text Layout | `multiple_choice` |
| 8 | `before-after` | أيهما قبل | Text Layout | `multiple_choice` |
| 9 | `name-fragment` | جزء من الاسم | Text Layout | `multiple_choice` |
| 10 | `host-recall` | المستضيف | Text Layout | `multiple_choice` |
| 11 | `title-count-choice` | كم بطولة | Text Layout | `multiple_choice, closest` |
| 12 | `edition-goals-choice` | كم هدف في النسخة | Text Layout | `multiple_choice, closest` |
| 13 | `event-year` | سنة الحدث | Text only | `closest` |
| 14 | `goal-minute` | دقيقة الهدف | Text only | `closest` |
| 15 | `age-at-moment` | العمر في اللحظة | Text only | `closest` |
| 16 | `years-between` | الفارق بين حدثين | Text only | `closest` |
| 17 | `final-attendance` | حضور المباراة | Text only | `closest` |
| 18 | `career-total` | إجمالي المسيرة | Text only | `closest` |
| 19 | `top5-winners` | أكثر 5 تتويجًا | Text Layout | `ranking` |
| 20 | `top5-scorers` | أفضل 5 هدافين | Text Layout | `ranking` |
| 21 | `top5-appearances` | أكثر 5 مشاركة | Text Layout | `ranking` |
| 22 | `top5-biggest-wins` | أكبر 5 انتصارات | Text Layout | `ranking` |
| 23 | `top5-host-cities` | أكثر 5 استضافة | Text Layout | `ranking` |
| 24 | `player-photo` | مين هذا اللاعب؟ | Image | `multiple_choice, match` |
| 25 | `coach-photo` | مين هذا المدرب؟ | Image | `multiple_choice, match` |
| 26 | `knockout-opponent` | الخصم في الدور | Text Layout | `multiple_choice` |
| 27 | `knockout-eliminator` | من أقصى من | Text Layout | `multiple_choice` |
| 28 | `match-scoreline` | نتيجة مباراة | Text Layout | `multiple_choice` |
| 29 | `shootout-score` | نتيجة الترجيح | Text Layout | `multiple_choice` |
| 30 | `edition-winner` | بطل المونديال | Text Layout | `multiple_choice` |
| 31 | `group-qualifiers` | المتأهل من المجموعة | Text Layout | `multiple_choice` |
| 32 | `group-missing-side` | الناقص من الجدول | Composed picture | `multiple_choice, match` |
| 33 | `squad-edition` | هذي التشكيلة في أي مونديال؟ | Composed picture | `multiple_choice, match` |