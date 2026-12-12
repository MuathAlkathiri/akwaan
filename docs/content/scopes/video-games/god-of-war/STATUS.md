# STATUS — video-games / god-of-war

- **الفرع:** `scope/video-games-god-of-war` (worktree `~/akwaan-god-of-war`) من `origin/staging` b1c305dc (PR #239).
- **المهمة:** DAY-PLAN الخطوة 2 — إقفال سكوب واحد: دفعة 20 لكل تحدٍّ نشط، مراجعة كل سؤال، إقفال.
- **البداية:** 2026-12-04 20:24 (توقيت الجهاز). **النهاية:** 22:02 — **98 دقيقة**. منها نحو 25 دقيقة انتظار: دفعة واحدة لكل حساب admin، ونشر #244 الذي قطع دفعة D، والموديل الذي أرجع 21 بدل 20.
- **آخر تحديث:** 2026-12-04 · المنسّق.

## ما يوجد اليوم (من الكتالوج `ai/.opencode/skills/worlds/video-games/scopes/god-of-war/KNOWLEDGE.md`)

`pictureSubject`: realm in-game، «God of War». لا قرارات خاصة بـGoW في `OWNER_CONTENT_DECISIONS.md`. لا PR مفتوح.

| العائلة | الحالة | التحدي النشط (بعد `pausedFor`) | الوسيط |
|---|---|---|---|
| place-and-map | active | القنبلة | retrieve |
| visual-recognition | active | القنبلة | retrieve |
| hidden-boss (portrait / arena) | active | القنبلة | retrieve |
| required-weapon (obstacle / environment) | active | **اقرأ خصمك** (موقوفة للمرحلة والقنبلة) | retrieve |
| gameplay-numbers | **paused** | مين أقرب | رقمية — بلا dataset |
| runic-attacks (video / icon) | **paused** | القنبلة | upload |
| recognize-sound | **paused** | المرحلة | صوت |

## الدفعات المطلوبة (20 لكل واحدة)

| # | التحدي | العوائل | الحالة |
|---|---|---|---|
| A | القنبلة | place-and-map، visual-recognition، hidden-boss | ✅ 8 منشورة |
| B | اقرأ خصمك | required-weapon | ❌ رُفضت 20/20، مركونة |
| D | القنبلة | runic-attacks (icon)، place-and-map | ✅ 1 منشورة (Helheim)؛ 19 مرفوضة |
| C | مين أقرب | gameplay-numbers | ✅ 15 منشورة |

## مراجعة A — القنبلة `6b12f9e8…` (الرقم = ordinal)

| # | العائلة | الجواب | الحكم | السبب |
|---|---|---|---|---|
| 0 | hidden-boss | Poseidon | ✅ | لقطة GoW III الافتتاحية؛ شعار PlayStation في الزاوية لا يضر |
| 1 | visual-recognition | Guardian Shield | ✅ | render للدرع، مطابق |
| 2 | place-and-map | Vanaheim | ❌ | بلا صورة |
| 3 | hidden-boss arena | Thor | ❌ | بلا صورة؛ والادعاء خاطئ: لا قتال Thor في GoW 2018 (في Ragnarök) |
| 4 | visual-recognition | Mjölnir | ❌ | بلا صورة؛ والادعاء «سلاح في GoW 2018» خاطئ |
| 5 | hidden-boss | Baldur | ✅ | قتال Kratos والغريب في الثلج |
| 6 | place-and-map | Alfheim | ❌ | الصورة جذع شجرة وأزهار؛ لا معلم يُعرف به Alfheim، لا يمكن التحقق |
| 7 | visual-recognition | Blade of Olympus | ✅ | render رسمي |
| 8 | hidden-boss arena | Kronos | ❌ | بلا صورة |
| 9 | hidden-boss | Hades | ❌ | الصورة عدو مظلم في عالم Hades، ليس Hades نفسه؛ وعلامة mahalo «God_of_War_3_Walkthrough» |
| 10 | place-and-map | Midgard | ❌ | بلا صورة |
| 11 | visual-recognition | Hermes Boots | ❌ | بلا صورة |
| 12 | visual-recognition | Brok | ✅ | |
| 13 | visual-recognition | Freya | ✅ | (لقطة Ragnarök؛ السؤال لا يذكر الجزء) |
| 14 | place-and-map | Jotunheim | ❌ | الصورة قتال Baldur في الثلج (اسم BALDUR على الشريط)، ليست Jötunheim |
| 15 | hidden-boss | Zeus | ✅ | |
| 16 | visual-recognition | Odin | ✅ | render Ragnarök؛ الادعاء يقول 2018 خطأً لكن السؤال لا يذكر الجزء |
| 17 | place-and-map | Svartalfheim | ❌ | بلا صورة |
| 18 | visual-recognition | Athena | ❌ | fan art/صورة مولّدة، ليست من اللعبة |
| 19 | place-and-map | Helheim | ❌ | بلا صورة |

ملاحظة: place-and-map أضعف عائلة (6 أسئلة، صورتان، والاثنتان خاطئتان). الصور عمومًا 12/20. السبب: الموديل يطلب صورة «العالم» فيجد Brave خرائط عليها الاسم فيرفضها فحص التسريب (`MEDIA_ANSWER_VISIBLE_IN_ALL`). **الإصلاح (كتالوج GoW):** description/playerSolve تطلب لقطة لمعلم محدد بلا خريطة ولا اسم على الشاشة.

## مراجعة B — اقرأ خصمك `6b12fedb…` (required-weapon): رفض الكل

- **الأزواج (عائق → سلاح) من ذاكرة الموديل وكثير منها خاطئ أو غير قابل للتحقق:** Mjölnir سلاح لـKratos في GoW 2018 (#3)؛ Guardian Shield «يزيل حاجزًا متوهجًا» في 2018 (#16) و«يفتح ممرًا/يتجاوز جدارًا» في Ragnarök (#8، #14)؛ Blade of Olympus «يفكك برجًا» في GoW III (#15)؛ Leviathan Axe «يكسر الجليد/بوابة متجمدة» (#0، #9، #11، #19) — في Ragnarök الجليد يُذاب بـBlades of Chaos؛ #5 صورة صندوق Nornir بأقفال رونية لا «ختم يُكسر بالرمح».
- **الصور لا تثبت الجواب:** 12/20 بصورة، وكلها لقطات ممرات وبوابات عامة (علامات mahalo وEurogamer، وسهم دليل أصفر في #14)؛ لا صورة تُظهر العائق المحدد الذي يقتضي سلاحًا واحدًا.
- **مشتتات ضعيفة لاقرأ خصمك:** خيارات من عصر آخر (Leviathan Axe في سؤال GoW III) تُستبعد فورًا، فيبقى خياران.
- **الحكم:** رفض #0–#19. العائلة تحتاج قائمة موثّقة عائق→أداة لكل جزء (Data) قبل أي دفعة.

## مركونة

- **runic-attacks (القنبلة):** الموديل يخترع أسماء الهجمات ولا يجد أيقونات. تعود بعد قائمة موثّقة (Data) لأسماء Runic Attacks الحقيقية لكل جزء مع أيقوناتها.
- **place-and-map (القنبلة):** سؤال واحد صالح من 13. Brave يجد خرائط مكتوب عليها الاسم، أو لقطات لا تُظهر المكان. تعود مع صور معالم مرفوعة يدويًا أو من مكتبة الصور.
- **hidden-boss / arena:** صفر صور لساحات القتال الخالية. الـportrait يبقى نشطًا.

- **required-weapon (اقرأ خصمك):** دفعة B رُفضت كاملة. تعود بعد dataset موثّق (مثلًا: Hel bramble، Sap، الأختام الرونية، نقاط الرمح، الجليد في Ragnarök) يحدد الأداة لكل عائق ولكل جزء، مع صور تُظهر العائق.

- **recognize-sound:** صوت؛ مسار غير مفحوص (DAY-PLAN الخطوة 1 تستثني الصوت).
- **runic-attacks:** `video` يبقى موقوفًا. `icon` يمكن فتحه بعد وصول إصلاح COD (قبول الأيقونات والـrenders كـin-game) إلى staging.
- **gameplay-numbers:** لا dataset تحت `content-sources/video-games/god-of-war/` ولا سطر في `sourced-numbers.ts`. ممنوع التوليد من ذاكرة الموديل.

## الخطوات

| # | الخطوة | الحالة | ملاحظات |
|---|---|---|---|
| 1 | Intake | ✅ 20:24 | جرد الكتالوج أعلاه |
| 2 | Data (gameplay-numbers) | ✅ | `gameplay-numbers.json`: 123 سجلًا، **111 verified** — collectible_total 20 (2018 + Ragnarök)، collectible_in_region 78 (2018، قيم 1–7 غالبًا)، release_year 8، trophy_count 5. single 7، disputed 5 (GoW III Gorgon/Phoenix/Minotaur، River Pass، Ascension trophies). تفاصيل في `DATA.md` |
| 2b | Engine: سطر GoW في `sourced-numbers.ts` + فتح gameplay-numbers للـclosest + فتح `runic-attacks/icon` للقنبلة | ✅ commit محلي `9831f9ed` (غير مرفوع) | tsc نظيف، 127 suites / 3765 tests (حسب Engine). gameplay-numbers: variant واحد نشط `edition-total` = 25 سجلًا (20 مقتنيات + 5 تروفيات)؛ `collectible-in-region` و`release-year` موقوفان (قيم صغيرة / slider سنة 0–5000). runic-attacks: active، `icon` نشط و`video` موقوف. PR إلى staging بعد دفعة القنبلة وبموافقة معاذ |
| 3a | دفعة A القنبلة | ✅ أُرسلت 20:35 | معاذ سمح بـChrome مباشرة. `6b12f9e8a5c86bd1e5053326` — 20، العوائل hidden-boss + place-and-map + visual-recognition، تقدير 0.13 ر.س |
| 3a✓ | مراجعة A | ✅ ~21:00 | بدأت فعليًا 20:45 بعد `/run` (انظر يحتاج المحرك). 0.228 ر.س. 12/20 بصورة. **اعتماد 8، رفض 12** (الجدول أدناه) |
| 3b | دفعة B اقرأ خصمك | ✅ 21:09 | `6b12fedba5c86bd1e5055834` — 20، required-weapon، 0.22 ر.س، 12/20 بصورة. **رفض 20/20، والعائلة مركونة** (أدناه) |
| 3c | الاعتماد والرفض | ✅ 21:2x | معاذ فوّضني بالضغط. A: 8 اعتُمدت ونُشرت على staging (#0،1،5،7،12،13،15،16)، 12 مرفوضة. B: 20 مرفوضة (UNSUPPORTED_CLAIM، وFACTUAL_ERROR لـ#3،8،14،15،16) |
| 4 | PR | ✅ مدموج 3b48e741 (21:32، بموافقة معاذ، بعد انتهاء دفعة Minecraft)؛ Render staging live 21:34 | [#243](https://github.com/MuathAlkathiri/akwaan/pull/243) → staging (9831f9ed + 5b4aa092)، MERGEABLE، فحص واحد pending. الدمج بموافقة معاذ ولا دفعة تعمل. بعده: دفعة C مين أقرب 20 + دفعة قنبلة runic icon |
| 5 | دفعة C مين أقرب | ✅ | `6b1307e2a5c86bd1e5058921` — 20، 0.12 ر.س. كل القيم الـ20 تطابق السجلات الموثّقة. **اعتمدتُ ونشرتُ 15**، رفضت 5: #1، #3، #12، #14 (slider 3–8 مواضع: القيم 10 و15، الخلل المسجل تحت يحتاج المحرك) و#16 (Horns of Blood Mead = 9 يكرر Idunn Apples = 9 من نفس الصناديق) |
| 6 | دفعة D القنبلة: runic-attacks (icon) + place-and-map بعد إصلاح الـbrief | ✅ | محاولة 1 `6b130939…`: قطعها نشر #244 (جلسة COD، 18:40 UTC) → `provider_outcome_ambiguous`، 0 مرشحين، 0.068 ر.س ضائعة. محاولة 2 `6b130ad4…`: `CANDIDATE_COUNT_INVALID` (الموديل أرجع 21 بدل 20)، 0.035 ر.س. محاولة 3 `6b130b55a5c86bd1e505a4d1` (0.22 ر.س): 3/20 بصورة، ولا صورة لأي سؤال من runic. **اعتمدتُ #3 Helheim فقط.** runic (10): الأسماء مخترعة (Lightning Strike، Wind Vortex، Frost Nova، Earthquake، Spartan Strike، Ice Shard، Fire Burst، Rune Surge)، و#6 «Rage of Sparta في GoW II» خطأ (في II اسمها Rage of the Titans)، و#2 Spartan Rage صحيح لكن بلا صورة. place (10): #5 Vanaheim «في GoW 2018» خطأ (لا يُزار إلا في Ragnarök)؛ #11 و#14 أعادتا صورتي قتال Baldur وجذع الشجرة الخاطئتين من دفعة A؛ والباقي بلا صورة |
| 7 | الإقفال | ✅ 22:02 | الكتالوج: `runic-attacks` و`place-and-map` موقوفتان مع السبب، و`hidden-boss/arena` موقوف (صفر صور). الاختبارات مُحدَّثة؛ tsc نظيف؛ content-engine 130 suites / 3826 tests. PR الإقفال إلى staging |
| 3 | الدفعتان A وB | — | معاذ أذن (عبر جلسة FIFA المنسّقة) أن أولّد بنفسي. **فتح تبويب Chrome جديد رفضه الـauto-mode classifier** («Unsanctioned Communication»)؛ لم أتحايل عليه. الفرع fast-forward إلى c8e2ad92 (PR #240 live: الأيقونات والـrenders مقبولة) |

## يحتاج المحرك

- **عدد زائد يُفشل الدفعة كلها:** `CANDIDATE_COUNT_INVALID: expected exactly 20 candidate(s), received 21` (دفعة `6b130ad4…`). الأرخص قصّ الزائد بدل رمي الدفعة.
- **نشر staging أثناء دفعة:** دفعة `6b130939…` انتهت `provider_outcome_ambiguous` / `GENERATION_OUTCOME_REQUIRES_RECONCILIATION` بلا مرشحين بعد نشر #244؛ استرجاع الـlease لم ينقذ نداء الموديل الجاري.

- **دفعة واحدة لكل حساب admin:** `engine-job-admin.service.ts` `runJob` يرجع `alreadyRunning: true` إذا `running.has('admin:<actorId>')`. كل الجلسات تستعمل حساب معاذ، فدفعة GoW `6b12f9e8…` بقيت `queued/pending` (attempts 0) بينما COD وMinecraft `leased`، والواجهة قالت «قيد التشغيل بالفعل». الدفعة المُرسلة لا تبدأ وحدها؛ تحتاج `/run` يدويًا بعد فراغ الحساب. ليس عائقًا، لكنه يسلسل الجلسات المتوازية.
- **slider الأرقام الموثّقة:** `sourcedNumberSlider` يختار أكثر خطوة «مستديرة» تقسم القيمة، فالقيمة 10 تعطي 0–30 بخطوة 10 (3 مواضع) والقيمة 15 تعطي 7–9 مواضع، أقل من قاعدة الـ10 مواضع. يصيب 5 من 25 سجلًا لـGoW (Berserker Gravestones وRemnants of Asgard وBuried Treasures في Ragnarök؛ Favors 2018؛ Yggdrasil Rifts). الإصلاح مشترك: حد أدنى لعدد المواضع (width/step ≥ 10)، أو فلتر/override لكل سجل في `SourcedMetricSpec`. اختبار في `sourced-numbers.spec.ts` يثبّت هذه الخمسة ويُحذف بعد الإصلاح.
- **قيود أخرى مشتركة:** لا فلتر قيمة لكل سجل (فالمناطق موقوفة)، لا slider للسنوات، لا حصة لكل variant في المخطط. و`SourcedNumberQuestionService.build` يكتب `playerReasoningStrategy` خاصًا بأسعار GTA في كل سؤال أرقام موثّقة.

## يحتاج معاذ

- توليد الدفعتين A وB على admin staging.

## الإغلاق — طلب لمعاذ

**المنشور على staging: 24 سؤالًا.** القنبلة 9 (hidden-boss portrait: Poseidon وBaldur وZeus؛ visual-recognition: Guardian Shield وBlade of Olympus وBrok وFreya وOdin؛ place-and-map: Helheim)، ومين أقرب 15 (أرقام موثّقة كلها).

| العائلة | التحدي | الحكم |
|---|---|---|
| visual-recognition | القنبلة | ✅ معتمدة (5/7 بصورة صحيحة) |
| hidden-boss (portrait) | القنبلة | ✅ معتمدة (3/4 بصورة صحيحة) |
| gameplay-numbers (edition-total) | مين أقرب | ✅ معتمدة (20/20 صحيحة؛ 15 منشورة) |
| hidden-boss (arena) | القنبلة | ⏸ مركونة: لا صور |
| place-and-map | القنبلة | ⏸ مركونة: صور خرائط أو لقطات خاطئة |
| runic-attacks | القنبلة | ⏸ مركونة: أسماء مخترعة، بلا أيقونات |
| required-weapon | اقرأ خصمك | ⏸ مركونة: أزواج عائق→سلاح غير موثّقة |
| recognize-sound | المرحلة | ⏸ مركونة: صوت |

1. **الكود للنشر على الإنتاج:** PR #243 (مدموج في staging 3b48e741) وPR الإقفال: سطر GoW في `sourced-numbers.ts`، و`content-sources/video-games/god-of-war/gameplay-numbers.json`، والكتالوج `KNOWLEDGE.md` بحالته النهائية. ثم `staging` → `main` بموافقتك.
2. **البيانات للإنتاج:** `gameplay-numbers.json` يُنسخ مع الصورة (Dockerfile ينسخ `content-sources/` منذ #228). لا بيانات أخرى.
3. **أحجام الدفعات على الإنتاج (Claude API):**
   - القنبلة (visual-recognition + hidden-boss): **20**، وتوقّع ~40% بلا صورة إلى أن يُحسَّن الاسترجاع.
   - مين أقرب (gameplay-numbers): **10** فقط. الـpool النشط 25 سجلًا، و15 منها منشورة الآن. خمسة منها لا تصلح قبل إصلاح الـslider. الباقي قليل.
4. **قبل التوسع:** Data — قائمة Runic Attacks وأيقوناتها، وقائمة عائق→أداة لكل جزء. وصور معالم مرفوعة لـplace-and-map.


## Data — 2026-12-12 (فرع `scope/gow-sourced-data`)

- **required-weapon (اقرأ خصمك):**
  - `content-sources/video-games/god-of-war/required-weapon.json`: 25 زوجًا عائق→أداة (15 موثّق، 9 بمصدر واحد، 1 مختلف عليه)، ولكل زوج اقتباس من الصفحة.
  - 14 زوجًا موثّقًا بأداة واحدة صارت `bank` العائلة في الكتالوج: المحرك يكتب السؤال والخيارات الأربعة، وكلها من الجزء نفسه.
  - العائلة صارت نصية (`evidenceType: none`، `multiple_choice`)، لأن الصورتين النظيفتين الوحيدتين تكشفان الجواب.
  - `capacity` = 14.
  - حالة العائلة لم تتغير، وتحتاج دفعة تجريبية تُراجَع.
- **runic-attacks (القنبلة):**
  - `runic-attacks.json`: الأسماء الحقيقية مع السلاح لكل هجمة: 2018 فيها 31، وRagnarök فيها 28.
  - لا أيقونة نظيفة في أي مصدر يصل له المحرك، فالعائلة تبقى موقوفة، والسبب مُحدَّث في الكتالوج.
- التفاصيل في `content-sources/video-games/god-of-war/DATA.md`.

## 2026-12-12 — hidden-boss › which-game مفتوحة للمرحلة

قرار المالك: `which-game` بدل `which-entry` للمرحلة (بلا صور). `hidden-boss` صار له بيتان (D-114): القنبلة بقالب `portrait` (`pausedFor: marhala`) كما كانت، والمرحلة بقالب `which-game` (`pausedFor: bomb`) نصّي بلا صورة. العائلة `pausedFor: read-your-opponent` بس، و`answerModes` صارت `match` و`multiple_choice` (الثانية للبنك فقط).

- **البنك:** 32 زعيمًا من الحقبة اليونانية، كل واحد بجزئه الوحيد، من `content-sources/video-games/god-of-war/boss-fights.json` (التفاصيل في `DATA.md` هناك). السؤال «قتال <الزعيم> في أي جزء؟» والخيارات أربعة أجزاء يونانية.
- **السعة:** 32 على القالب نفسه (`variants[which-game].capacity`). العائلة بلا `capacity` عشان قنبلتها تبقى على 6 للقالب كما كانت.
- **تعديلان في المحرك:**
  - `planFamilyBank` يترك قالب البيت الثاني (قالب بلا مدخلات في البنك، مفتوح لتحدٍّ ثاني غير تحدي القوالب المبنية) للتوليد كما كان، بدل ما يرفض الدفعة.
  - المخطط يعدّ المعتمد لكل تحدٍّ لما قوالب العائلة مقسومة بين التحديات، وللقالب سعة خاصة. فمعتمد القنبلة ما يملّي المرحلة.
  - الاختبار يثبت إن سحبة القنبلة لـ`hidden-boss` نفسها خانة بخانة على 25 بذرة.
- **المرحلة في GoW الحين:** `recognize-sound` (صوت YouTube، #457) و`hidden-boss` › `which-game`.
- راجع الأمثلة `akwaan-content-critic` (31 اعتماد، 1 تعديل، 1 رفض قبل التعديل، والتعديل والرفض مطبّقين). لم تُشغَّل أي دفعة توليد.
