# Glossary — Arabic terms ↔ repo keys

| Arabic (as the owner says it) | Meaning | Repo key / field |
|---|---|---|
| عالم / العوالم | World | `world` (e.g. `football`, `puzzles`, `anime`, `video-games`) |
| سكوب | Scope inside a World | `world/scope` (e.g. `football/saudi-league`) |
| عائلة / عوائل | Question family — one reusable question idea | `familyKey` in the `akwaan-families` block of `KNOWLEDGE.md` |
| زاوية / زوايا | Angle — the way a family asks; often maps to a family or a `variant` | `variants[]`, or a family |
| تلبيسة / تلبيسات | Dressing a puzzle idea onto a Scope/challenge (owner's word) | a family + its variants |
| تحدي | Challenge = mechanic | `mechanicKey` |
| اقرأ خصمك | Read Your Opponent (bluff: answer + Steal/Trust) | `read-your-opponent` (alias `ryo`) |
| مين أقرب | Closest (slider estimate) | `closest` |
| القنبلة | Bomb (1v1 picture recognition race, typed answer) | `bomb` |
| إكس أو المتحرك | Moving XO (puzzles signature) | `moving-xo` |
| توب 5 / أفضل 5 | Top 5 keep-or-give (football signature) | `top-5` |
| الكومبو | Combo ladder (anime signature) | `combo` |
| المرحلة | Marhala (video-games signature, snakes-and-ladders) | `marhala` |
| القطعة الدخيلة | Odd piece (cars signature) | `odd-piece` |
| اكشفني / لا تحرقها / من أول نغمة | Celebrities / music signatures | `ekshifni` / … / `first-note` |
| الحسم | Decider state (e.g. after 12 XO moves) | runtime, not content |
| المؤشر | The slider, as players see it | `closestSlider` |
| بين نقطتين / مرساتين | Between two anchors slider | `closestSlider.mode: between-anchors` |
| مركّب / تركيب | Composed: the engine builds the item from repo data, the model writes nothing | `domain/composed-*.ts` |
| اعتمد | Owner approves | — |
| ساذج | Naive (owner's rejection word) | critic code `NAIVE` |
| الصورة هي السؤال | The picture is the question (Bomb) | ledger D-023 |
| EXCELLENT / DO_NOT_FORCE | Family's fit for a mechanic; only EXCELLENT is generated | `mechanicFit` |
| paused / pausedFor | Family switched off (for all or some mechanics) | `status`, `pausedFor` |
