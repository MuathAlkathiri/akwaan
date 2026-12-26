# Scope: UEFA Super Cup (كأس السوبر الأوروبي)

- `scopeId`: `football.uefa-super-cup`
- `worldId`: `football`
- Boundary: The UEFA Super Cup and its earlier European Super Cup era, played between the champions of Europe's two leading club competitions.
- Included: Editions, finalists, winners, matches, goals, venues, and the format of the fixture across its history.
- Excluded: Champions League and Europa League campaigns, except to state how a club qualified; domestic super cups; club histories beyond this fixture.
- `excludedChallengeTypeIds`: []
- Pattern exclusions: live rankings, disputed unofficial records, and any edition named without its year.
- Safety & Precision: Anchor every fact to a named edition and year.

## Approved Canonical Families (24 Families — V1)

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
| 18 | `top5-winners` | أكثر 5 تتويجًا | Text Layout | `ranking` |
| 19 | `top5-scorers` | أفضل 5 هدافين | Text Layout | `ranking` |
| 20 | `top5-biggest-wins` | أكبر 5 انتصارات | Text Layout | `ranking` |
| 21 | `top5-host-cities` | أكثر 5 استضافة | Text Layout | `ranking` |
| 22 | `player-photo` | مين هذا اللاعب؟ | Image | `multiple_choice, match` |
| 23 | `coach-photo` | مين هذا المدرب؟ | Image | `multiple_choice, match` |
| 24 | `lineup-flags` | خمّن النادي من جنسيات لاعبيه | Composed picture | `multiple_choice, match` |
| 25 | `final-opponent` | الخصم في النهائي | Text Layout | `multiple_choice` |
| 26 | `final-scoreline` | نتيجة النهائي | Text Layout | `multiple_choice` |
| 27 | `final-shootout` | نتيجة الترجيح | Text Layout | `multiple_choice` |
| 28 | `order-position` | موضعه في التسلسل (موقوفة) | Text only | `closest` |
| 29 | `character-colour-recall` | تذكّر اللون | Image | `closest` |
| 30 | `voice-mimic` | تقليد الصوت | Audio | `closest` |

> **Not a live Scope yet (owner, 2026-11-28).** السوبر الأوروبي is not defined
> on the site today. Its catalog is written in full anyway so the engine knows
> the Scope exists and can author for it the day the owner decides to put it
> on the board. It is one match a year, so its real material is thinner than a
> catalog this size suggests — expect its questions to run out before the
> other Scopes'. Keep it as it is; do not trim it and do not activate it.