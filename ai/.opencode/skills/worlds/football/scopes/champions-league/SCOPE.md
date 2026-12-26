# Scope: Champions League

- `scopeId`: `football.champions-league`
- `worldId`: `football`
- Boundary: UEFA men's senior competition and its documented historical names.
- Included: clubs, players, seasons, stages, finals, venues, goals, records, and official symbols.
- Excluded: domestic leagues, Europa League, youth events, and unstable live claims without dates.
- `excludedChallengeTypeIds`: []
- Pattern exclusions: coefficient or qualification grouping without season context.

## Approved Canonical Families (26 Families — V1)

| # | Family | Arabic | Media | Answer Modes |
|---|---|---|---|---|
| 1 | `winner-by-edition` | بطل النسخة | Text Layout | `multiple_choice` |
| 2 | `final-venue` | ملعب النهائي | Text Layout | `multiple_choice` |
| 3 | `career-path` | مسار اللاعب | Text Layout | `multiple_choice` |
| 4 | `crest-recognition` | شعار النادي | Image | `multiple_choice, match` |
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
| 16 | `years-between` | الفارق بين حدثين (موقوفة) | Text only | `closest` |
| 17 | `final-attendance` | حضور المباراة | Text only | `closest` |
| 18 | `career-total` | إجمالي المسيرة | Text only | `closest` |
| 19 | `top5-winners` | أكثر 5 تتويجًا | Text Layout | `ranking` |
| 20 | `top5-scorers` | أفضل 5 هدافين | Text Layout | `ranking` |
| 21 | `top5-appearances` | أكثر 5 مشاركة | Text Layout | `ranking` |
| 22 | `top5-biggest-wins` | أكبر 5 انتصارات | Text Layout | `ranking` |
| 23 | `top5-host-cities` | أكثر 5 استضافة | Text Layout | `ranking` |
| 24 | `player-photo` | مين هذا اللاعب؟ | Image | `multiple_choice, match` |
| 25 | `coach-photo` | مين هذا المدرب؟ | Image | `multiple_choice, match` |
| 26 | `lineup-flags` | خمّن النادي من جنسيات لاعبيه | Composed picture | `multiple_choice, match` |
| 27 | `final-opponent` | الخصم في النهائي | Text Layout | `multiple_choice` |
| 28 | `final-scoreline` | نتيجة النهائي | Text Layout | `multiple_choice` |
| 29 | `final-shootout` | نتيجة الترجيح | Text Layout | `multiple_choice` |
| 30 | `top5-season-points` | أكثر 5 نقاطًا في موسم | Text Layout | `ranking` |
| 31 | `top5-season-wins` | أكثر 5 انتصارًا في موسم | Text Layout | `ranking` |
| 32 | `top5-season-goals-for` | أكثر 5 تسجيلًا في موسم | Text Layout | `ranking` |
| 33 | `top5-season-goals-against` | أقل 5 استقبالًا في موسم | Text Layout | `ranking` |
| 34 | `order-position` | موضعه في التسلسل (موقوفة) | Text only | `closest` |
| 35 | `character-colour-recall` | تذكّر اللون | Image | `closest` |
| 36 | `voice-mimic` | تقليد الصوت | Audio | `closest` |