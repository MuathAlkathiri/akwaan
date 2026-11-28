# Scope: Serie A (الدوري الإيطالي)

- `scopeId`: `football.serie-a`
- `worldId`: `football`
- Boundary: Italian men's top-flight football championship (Serie A) and its domestic historical era (Scudetto, Coppa Italia domestic context).
- Included: Clubs (Juventus, AC Milan, Inter Milan, AS Roma, SS Lazio, Napoli, Fiorentina, Atalanta, Parma, Sampdoria, Torino), players, managers, stadiums (San Siro / Giuseppe Meazza, Stadio Olimpico, Diego Armando Maradona, Allianz Stadium), Derby della Madonnina, Derby d'Italia, Derby della Capitale, Capocannoniere records, and tactical legacies (Catenaccio, Seven Sisters era).
- Excluded: European club competitions (unless providing context for Italian club records); Italian national team matches.
- `excludedChallengeTypeIds`: []
- Safety & Precision: Anchor titles and stats to explicit seasons (e.g. Juventus 9 consecutive titles 2012-2020, Napoli 2022-23 Scudetto).

## Approved Canonical Families (29 Families — V1)

| # | Family | Arabic | Media | Answer Modes |
|---|---|---|---|---|
| 1 | `club-nickname` | ألقاب الأندية | Text Layout | `multiple_choice` |
| 2 | `career-path` | مسار اللاعب | Text Layout | `multiple_choice` |
| 3 | `crest-recognition` | شعار النادي | Image | `multiple_choice` |
| 4 | `stadium-recognition` | الملعب من صورته | Image | `multiple_choice` |
| 5 | `name-fragment` | جزء من الاسم | Text Layout | `multiple_choice` |
| 6 | `manager-clubs` | المدرب وأنديته | Text Layout | `multiple_choice` |
| 7 | `iconic-shirt-number` | الرقم الأيقوني | Text Layout | `multiple_choice` |
| 8 | `derby-pairing` | الديربي | Text Layout | `multiple_choice` |
| 9 | `odd-club-out` | النادي الشاذ | Text Layout | `multiple_choice` |
| 10 | `before-after` | أيهما قبل | Text Layout | `multiple_choice` |
| 11 | `iconic-moment` | اللحظة المشهورة | Image | `multiple_choice` |
| 12 | `kit-colours` | ألوان القميص | Image | `multiple_choice` |
| 13 | `title-count-choice` | كم بطولة | Text Layout | `multiple_choice, closest` |
| 14 | `season-goals-choice` | كم هدف في موسم | Text Layout | `multiple_choice, closest` |
| 15 | `bomb-club-players` | سمِّ لاعبي النادي | Composed picture | `match` |
| 16 | `bomb-champions` | سمِّ الأبطال | Composed picture | `match` |
| 17 | `bomb-stadiums` | سمِّ الملاعب | Composed picture | `match` |
| 18 | `bomb-nationalities` | سمِّ من جنسية | Composed picture | `match` |
| 19 | `event-year` | سنة الحدث | Text only | `closest` |
| 20 | `age-at-moment` | العمر في اللحظة | Text only | `closest` |
| 21 | `goal-minute` | دقيقة الهدف | Text only | `closest` |
| 22 | `stadium-capacity` | سعة الملعب | Text only | `closest` |
| 23 | `years-between` | الفارق بين حدثين | Text only | `closest` |
| 24 | `career-total` | إجمالي المسيرة | Text only | `closest` |
| 25 | `top5-club-titles` | أكثر 5 تتويجًا | Text Layout | `ranking` |
| 26 | `top5-scorers` | أفضل 5 هدافين | Text Layout | `ranking` |
| 27 | `top5-appearances` | أكثر 5 مشاركة | Text Layout | `ranking` |
| 28 | `top5-transfer-fees` | أغلى 5 صفقات | Text Layout | `ranking` |
| 29 | `top5-stadium-size` | أكبر 5 ملاعب | Text Layout | `ranking` |
