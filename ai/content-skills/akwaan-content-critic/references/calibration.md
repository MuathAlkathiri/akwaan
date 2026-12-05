# Calibration examples (development set)

Real owner verdicts, used to tune your judgement. They are examples, not rules — the rule is the ledger
entry they cite, at the level stated there. Don't copy these items into new content. The held-out evaluation
set is kept outside this skill on purpose; don't go looking for it.

| Item | Owner's verdict | Why | Level · ledger |
|---|---|---|---|
| اقرأ خصمك · saudi-league: «أي نادي يلقب بالعميد؟» | rejected — naive | Every Saudi fan knows it instantly; no read. | global · D-003 (the family-wide status is an open conflict, D-045) |
| القنبلة · naruto, picture of Minato: «وميض كونوها الأصفر… مين؟» | rejected | The epithet is a clue beside the picture. | mechanic · D-023 |
| same, rewritten: «في ناروتو ايش اسم هذي الشخصية؟» | approved form | The picture is the question. | mechanic · D-023 |
| القنبلة · la-liga: «كم انتهت نتيجة الكلاسيكو عام 2018-2019» (with a picture of that match) | acceptable | A season pins the fact; it doesn't identify the subject. | mechanic · D-024 |
| إكس أو · wordplay: «رتّب الحروف» with a hint describing the watermelon by size and colour | rejected | The hint gives it away. | family · D-071 |
| مين أقرب · wordplay: «كم حرف في هالجملة؟» | rejected | A counting game, not a guess. | mechanic · D-051 |
| Any good question with needlessly long wording (owner's own engine trial, 22/11) | shortened, then approved | Fix, don't reject. | global · D-003 → `NEEDS_REVISION` |
| القنبلة · football: picture of a coach in a club jacket, «لأي نادي يدرّب هذا المدرب؟» | refused by the engine's visual check | The badge is in the photo. | mechanic · bomb SKILL |
| القنبلة · numbers-estimation: a batch of dice-total items | rejected as boring | Same question, different answer every time. | world/scope · D-081, global · D-004 |
| مين أقرب · puzzles «شحن الجوال»: a drawn battery, no number, slider empty→full | approved as excellent | A real guess with a clear anchor. | family · D-055 |
| القنبلة · champions-league, 8 engine items: 6 × «مين هذا اللاعب؟» (stars), 1 coach asked his club with the badge visible, 1 with «هداف ريال مدريد التاريخي» beside the photo | evaluation case moved to calibration (2026-12-03) | Repetition is a **batch** finding: keep a few, regenerate from other families — don't reject each item for it. The coach item is rejected (pictured person's club). The clue item is a revision: delete the clue. | global · D-004, D-028; mechanic · D-023, bomb SKILL |
