# Scope: Saudi National Team (المنتخب السعودي)

- `scopeId`: `football.saudi-national-team`
- `worldId`: `football`
- Boundary: The Saudi Arabia men's senior national football team and its history.
- Included: The team's identity, tournaments, qualification campaigns, historic matches, goals, and players as national team players.
- Excluded: Club football, which belongs to the league Scopes; youth, Olympic and other national teams; World Cup tournament facts not about this team.
- `excludedChallengeTypeIds`: []
- Pattern exclusions: current squad or coach without an effective date, live rankings, and disputed unofficial records.
- Safety & Precision: Anchor every fact to a named tournament, match or year.

## Approved Canonical Families (27 Families — V1)

| # | Family | Arabic | Media | Answer Modes |
|---|---|---|---|---|
| 1 | `player-club` | نادي اللاعب الدولي | Text Layout | `multiple_choice` |
| 2 | `coach-era` | المدرب وحقبته | Text Layout | `multiple_choice` |
| 3 | `iconic-moment` | اللحظة المشهورة | Image | `multiple_choice` |
| 4 | `kit-colours` | القميص | Image | `multiple_choice` |
| 5 | `name-fragment` | جزء من الاسم | Text Layout | `multiple_choice` |
| 6 | `opponent-recall` | الخصم | Text Layout | `multiple_choice` |
| 7 | `tournament-recall` | البطولة والمشاركة | Text Layout | `multiple_choice` |
| 8 | `odd-player-out` | اللاعب الشاذ | Text Layout | `multiple_choice` |
| 9 | `before-after` | أيهما قبل | Text Layout | `multiple_choice` |
| 10 | `captain-recall` | قائد المنتخب | Text Layout | `multiple_choice` |
| 11 | `title-count-choice` | كم بطولة | Text Layout | `multiple_choice, closest` |
| 12 | `tournament-goals-choice` | كم هدف في بطولة | Text Layout | `multiple_choice, closest` |
| 13 | `bomb-squad` | سمِّ لاعبي المنتخب | Composed picture | `match` |
| 14 | `bomb-coaches` | سمِّ المدربين | Composed picture | `match` |
| 15 | `bomb-opponents` | سمِّ الخصوم | Composed picture | `match` |
| 16 | `bomb-scorers` | سمِّ الهدافين | Composed picture | `match` |
| 17 | `event-year` | سنة الحدث | Text only | `closest` |
| 18 | `goal-minute` | دقيقة الهدف | Text only | `closest` |
| 19 | `age-at-moment` | العمر في اللحظة | Text only | `closest` |
| 20 | `years-between` | الفارق بين حدثين | Text only | `closest` |
| 21 | `caps-count` | المباريات الدولية | Text only | `closest` |
| 22 | `stadium-capacity` | سعة الملعب | Text only | `closest` |
| 23 | `top5-scorers` | أفضل 5 هدافين | Text Layout | `ranking` |
| 24 | `top5-caps` | أكثر 5 مشاركة | Text Layout | `ranking` |
| 25 | `top5-coaches` | أكثر 5 مدربين | Text Layout | `ranking` |
| 26 | `top5-tournaments` | أكثر 5 بطولات | Text Layout | `ranking` |
| 27 | `top5-biggest-wins` | أكبر 5 انتصارات | Text Layout | `ranking` |
