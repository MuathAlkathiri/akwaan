# Scope: Saudi National Team (المنتخب السعودي)

- `scopeId`: `football.saudi-national-team`
- `worldId`: `football`
- Boundary: The Saudi Arabia men's senior national football team and its history.
- Included: The team's identity, tournaments, qualification campaigns, historic matches, goals, and players as national team players.
- Excluded: Club football, which belongs to the league Scopes; youth, Olympic and other national teams; World Cup tournament facts not about this team.
- `excludedChallengeTypeIds`: []
- Pattern exclusions: current squad or coach without an effective date, live rankings, and disputed unofficial records.
- Safety & Precision: Anchor every fact to a named tournament, match or year.

## Approved Canonical Families (25 Families — V1)

| # | Family | Arabic | Media | Answer Modes |
|---|---|---|---|---|
| 1 | `player-club` | نادي اللاعب الدولي | Text Layout | `multiple_choice` |
| 2 | `coach-era` | المدرب وحقبته | Text Layout | `multiple_choice` |
| 3 | `iconic-moment` | مين في اللحظة المشهورة؟ | Image | `multiple_choice, match` |
| 4 | `kit-colours` | القميص | Image | `multiple_choice, match` |
| 5 | `name-fragment` | جزء من الاسم | Text Layout | `multiple_choice` |
| 6 | `opponent-recall` | الخصم | Text Layout | `multiple_choice` |
| 7 | `tournament-recall` | البطولة والمشاركة | Text Layout | `multiple_choice` |
| 8 | `odd-player-out` | اللاعب الشاذ | Text Layout | `multiple_choice` |
| 9 | `before-after` | أيهما قبل | Text Layout | `multiple_choice` |
| 10 | `captain-recall` | قائد المنتخب | Text Layout | `multiple_choice` |
| 11 | `title-count-choice` | كم بطولة | Text Layout | `multiple_choice, closest` |
| 12 | `tournament-goals-choice` | كم هدف في بطولة | Text Layout | `multiple_choice, closest` |
| 13 | `event-year` | سنة الحدث | Text only | `closest` |
| 14 | `goal-minute` | دقيقة الهدف | Text only | `closest` |
| 15 | `age-at-moment` | العمر في اللحظة | Text only | `closest` |
| 16 | `years-between` | الفارق بين حدثين (موقوفة) | Text only | `closest` |
| 17 | `caps-count` | المباريات الدولية | Text only | `closest` |
| 18 | `stadium-capacity` | سعة الملعب (موقوفة) | Text only | `closest` |
| 19 | `top5-scorers` | أفضل 5 هدافين | Text Layout | `ranking` |
| 20 | `top5-caps` | أكثر 5 مشاركة | Text Layout | `ranking` |
| 21 | `top5-coaches` | أكثر 5 مدربين | Text Layout | `ranking` |
| 22 | `top5-tournaments` | أكثر 5 بطولات | Text Layout | `ranking` |
| 23 | `top5-biggest-wins` | أكبر 5 انتصارات | Text Layout | `ranking` |
| 24 | `player-photo` | مين هذا اللاعب؟ | Image | `multiple_choice, match` |
| 25 | `coach-photo` | مين هذا المدرب؟ | Image | `multiple_choice, match` |
| 26 | `match-scoreline` | نتيجة مباراة | Text Layout | `multiple_choice` |
| 27 | `order-position` | موضعه في التسلسل (موقوفة) | Text only | `closest` |
| 28 | `character-colour-recall` | تذكّر اللون | Image | `closest` |
| 29 | `voice-mimic` | تقليد الصوت | Audio | `closest` |