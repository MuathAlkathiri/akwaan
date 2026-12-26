# Scope: Serie A (الدوري الإيطالي)

- `scopeId`: `football.serie-a`
- `worldId`: `football`
- Boundary: Italian men's top-flight football championship (Serie A) and its domestic historical era (Scudetto, Coppa Italia domestic context).
- Included: Clubs (Juventus, AC Milan, Inter Milan, AS Roma, SS Lazio, Napoli, Fiorentina, Atalanta, Parma, Sampdoria, Torino), players, managers, stadiums (San Siro / Giuseppe Meazza, Stadio Olimpico, Diego Armando Maradona, Allianz Stadium), Derby della Madonnina, Derby d'Italia, Derby della Capitale, Capocannoniere records, and tactical legacies (Catenaccio, Seven Sisters era).
- Excluded: European club competitions (unless providing context for Italian club records); Italian national team matches.
- `excludedChallengeTypeIds`: []
- Safety & Precision: Anchor titles and stats to explicit seasons (e.g. Juventus 9 consecutive titles 2012-2020, Napoli 2022-23 Scudetto).

## Approved Canonical Families (28 Families — V1)

| # | Family | Arabic | Media | Answer Modes |
|---|---|---|---|---|
| 1 | `club-nickname` | ألقاب الأندية (موقوفة) | Text Layout | `multiple_choice` |
| 2 | `career-path` | مسار اللاعب | Text Layout | `multiple_choice` |
| 3 | `crest-recognition` | شعار النادي | Image | `multiple_choice, match` |
| 4 | `stadium-recognition` | الملعب من صورته | Image | `multiple_choice, match` |
| 5 | `name-fragment` | جزء من الاسم | Text Layout | `multiple_choice` |
| 6 | `manager-clubs` | المدرب وأنديته | Text Layout | `multiple_choice` |
| 7 | `iconic-shirt-number` | الرقم الأيقوني | Text Layout | `multiple_choice` |
| 8 | `derby-pairing` | الديربي | Text Layout | `multiple_choice` |
| 9 | `odd-club-out` | النادي الشاذ | Text Layout | `multiple_choice` |
| 10 | `before-after` | أيهما قبل | Text Layout | `multiple_choice` |
| 11 | `iconic-moment` | مين في اللحظة المشهورة؟ | Image | `multiple_choice, match` |
| 12 | `title-count-choice` | كم بطولة | Text Layout | `multiple_choice, closest` |
| 13 | `season-goals-choice` | كم هدف في موسم | Text Layout | `multiple_choice, closest` |
| 14 | `event-year` | سنة الحدث | Text only | `closest` |
| 15 | `age-at-moment` | العمر في اللحظة | Text only | `closest` |
| 16 | `goal-minute` | دقيقة الهدف | Text only | `closest` |
| 17 | `stadium-capacity` | سعة الملعب (موقوفة) | Text only | `closest` |
| 18 | `years-between` | الفارق بين حدثين (موقوفة) | Text only | `closest` |
| 19 | `career-total` | إجمالي المسيرة | Text only | `closest` |
| 20 | `top5-club-titles` | أكثر 5 تتويجًا | Text Layout | `ranking` |
| 21 | `top5-scorers` | أفضل 5 هدافين | Text Layout | `ranking` |
| 22 | `top5-appearances` | أكثر 5 مشاركة | Text Layout | `ranking` |
| 23 | `top5-transfer-fees` | أغلى 5 صفقات | Text Layout | `ranking` |
| 24 | `top5-stadium-size` | أكبر 5 ملاعب (موقوفة) | Text Layout | `ranking` |
| 25 | `player-photo` | مين هذا اللاعب؟ | Image | `multiple_choice, match` |
| 26 | `coach-photo` | مين هذا المدرب؟ | Image | `multiple_choice, match` |
| 27 | `lineup-flags` | خمّن النادي من جنسيات لاعبيه | Composed picture | `multiple_choice, match` |
| 28 | `season-champion` | بطل الموسم | Text Layout | `multiple_choice` |
| 29 | `season-top-scorer` | هداف الموسم | Text Layout | `multiple_choice` |
| 30 | `top-scorer-club` | نادي الهداف | Text Layout | `multiple_choice` |
| 31 | `top5-season-points` | أكثر 5 نقاطًا في موسم | Text Layout | `ranking` |
| 32 | `top5-season-wins` | أكثر 5 انتصارًا في موسم | Text Layout | `ranking` |
| 33 | `top5-season-goals-for` | أكثر 5 تسجيلًا في موسم | Text Layout | `ranking` |
| 34 | `top5-season-goals-against` | أقل 5 استقبالًا في موسم | Text Layout | `ranking` |
| 35 | `top5-season-goal-difference` | أفضل 5 فارق أهداف في موسم | Text Layout | `ranking` |
| 36 | `kit-season` | قميص أي موسم | Image | `multiple_choice, closest` |
| 37 | `order-position` | موضعه في التسلسل (موقوفة) | Text only | `closest` |
| 38 | `character-colour-recall` | تذكّر اللون | Image | `closest` |
| 39 | `voice-mimic` | تقليد الصوت | Audio | `closest` |