# STATUS — video-games / valorant

- **الفرع:** `scope/video-games-valorant` من `origin/staging`.
- **المهمة:** DAY-PLAN الخطوة 2: دفعة 20 لكل تحدٍّ نشط، مراجعة كل سؤال، ثم إقفال السكوب.
- **البداية:** 2026-12-05 01:09 (توقيت الرياض).
- **آخر تحديث:** 2026-12-05 01:55 · المنسّق · **مُقفل**.

## ما يوجد اليوم (من `ai/.opencode/skills/worlds/video-games/scopes/valorant/KNOWLEDGE.md`)

`pictureSubject`: realm in-game، «Valorant». لا قرارات خاصة بـValorant في `OWNER_CONTENT_DECISIONS.md`. لا dataset تحت `content-sources/video-games/valorant/`، ولا سطر Valorant في `sourced-numbers.ts`.

| العائلة | الحالة | التحدي النشط (بعد `pausedFor`) | الوسيط |
|---|---|---|---|
| place-and-map | active | القنبلة (المرحلة موقوفة) | صورة، retrieve |
| visual-recognition | active | القنبلة (المرحلة موقوفة) | صورة، retrieve |
| gameplay-numbers | active (بلا status) | مين أقرب | رقمية، **بلا dataset**: لا تُولَّد (سابقة GoW وMinecraft: ممنوع التوليد من ذاكرة الموديل) |
| recognize-sound | **paused** | — | صوت |
| economy-balance | **paused** | — | رقمية بين مرجعين |
| round-clock | **paused** | — | رقمية بين مرجعين |
| between-weapons | **paused** | — | رقمية بين مرجعين |

التحديات: **القنبلة فقط** تُولَّد. المرحلة تنتظر runtime الاختيارات الأربعة (D-123/D-124)، واقرأ خصمك بلا عائلة نشطة، ومين أقرب بلا dataset.

## الدفعات

| # | التحدي | العوائل | الدفعة | الحالة |
|---|---|---|---|---|
| A | القنبلة | place-and-map، visual-recognition | `6b133d60` | جاهزة: التوصية اعتماد 4 |

## السجل

- 01:09: فتحت السكوب.
- 01:10–01:13: API الـstaging (Render free plan) كان نايم، ورجّع 502 مرات وهو يصحى.
- ~01:15: الحساب فاضي (ما فيه دفعة شغالة). جهّزت دفعة القنبلة 20 مع توجيه للصور (لقطة معلم بلا خريطة علوية ولا اسم مكتوب). **الـpreflight رفض قبل أي صرف:** `HISTORICAL_INVENTORY_INCOMPLETE` / `NOT_CONFIGURED: World or Scope "video-games/valorant" missing or ambiguous in database catalog`. قائمة النطاقات تعرض valorant (وmarvel-rivals) «⚠️ بلا اسم معروض»: ما فيه مستند Scope لفالورانت في قاعدة staging. إنشاؤه تعديل بيانات runtime، فسألت المنسّق.
- ~01:17: أوقفت `gameplay-numbers` في الكتالوج (بلا dataset)، وشلت valorant من اختبار التوزيع الرقمي في `video-games-family-catalog.spec.ts`. الـspec أخضر (7/7)، وكل `content-engine/domain` أخضر (53 suites / 1889 tests).
- ~01:19: المنسّق نقل موافقة معاذ («خلي الجلسات تنشئهم»)، ثم معاذ أكّدها هنا مباشرة. أنشأت النطاق من Admin › العوالم: الاسم Valorant، slug `valorant`، **مسودة**، بلا مكانيكا مستثناة. لا شيء غيره.
- 01:24: الـpreflight مرّ (تقدير 0.25 ر.س). الدفعة `6b133d60a5c86bd1e5073a4f` (القنبلة 20) أُرسلت وهي `queued` (attempts 0) خلف دفعة Marvel Rivals ‏`6b133d53` (leased). تبويبي يشغّل `/run` مرة وحدة لما يفضى الحساب.
- 01:34: فضى الحساب فاشتغلت الدفعة (attempts 1).
- ~01:45: الدفعة خلصت `awaiting_review`: 19 للمراجعة و1 حجزه التحقق (`fact_blocked`، Judge). الصرف 0.28 ر.س. 12 من 20 بصورة.
- 01:48: أوقفت `place-and-map` (سؤال صالح واحد من 10): `status: paused` + `pausedReason` في الكتالوج، والمفتاح انتقل من `RETRIEVE_OPENED` إلى `RETRIEVE_PAUSED` في `video-games-family-catalog.spec.ts`. الـspec أخضر.

## مراجعة A — القنبلة `6b133d60…` (الرقم = ordinal)

ملاحظة: الموديل ما التزم بعائلة الخانة في 8 من 20 (مثلًا خانة place-and-map فيها سؤال سلاح: #7، #10، #13، #18؛ وخانة visual-recognition فيها سؤال موقع: #9، #11، #14، #19). الجدول يذكر نوع السؤال الفعلي.

| # | النوع الفعلي | الجواب | الحكم | السبب |
|---|---|---|---|---|
| 0 | موقع (Bind) | Hookah | ❌ | الصورة من بوست Reddit «Hookah rework idea»: لقطة معدّلة برسمة رامب فوقها، مو من اللعبة كما هي |
| 1 | سلاح | Operator | ❌ | بلا صورة |
| 2 | موقع (Bind) | Teleporter | ✅ | لقطة من داخل اللعبة للبوابة نفسها. فيه minimap صغير بكلمة روسية مقطوعة «…порт»، ما تكشف لللاعب العربي |
| 3 | موقع | Belt | ❌ | بلا صورة |
| 4 | موقع (Bind) | Showers | ❌ | الـminimap مكتوب تحته «A Bath» وهو الاسم الثاني لنفس المكان: الجواب ظاهر. والصورة فريم من مشغّل فيديو |
| 5 | سلاح | Judge | ❌ | `fact_blocked`، وبلا صورة |
| 6 | سلاح | Sheriff | ✅ | render للشكل الافتراضي، نظيف |
| 7 | سلاح | Odin | ❌ | skin ملوّن يغطي الشكل الافتراضي؛ يصير سؤال skins مو سؤال سلاح |
| 8 | موقع | Rafters | ❌ | بلا صورة |
| 9 | موقع (Haven) | Garden | ❌ | لقطة علوية للماب كامل، ما تُظهر Garden تحديدًا |
| 10 | سلاح | Marshal | ❌ | بلا صورة |
| 11 | موقع (Lotus) | Pillars | ❌ | صورة ترويجية لإعلان Lotus، ما فيها أعمدة ولا تثبت الـcallout |
| 12 | سلاح | Ghost | ✅ | render رسمي (Riot Art Lead)، شعار VALORANT لا يكشف الجواب |
| 13 | سلاح | Vandal | ❌ | render لـReaver Vandal من متجر مجسمات؛ skin مو الشكل الافتراضي |
| 14 | موقع (Ascent) | Market | ❌ | كولاج 5 لقطات من ArtStation؛ ما يُعرف أي لقطة هي Market |
| 15 | سلاح | Phantom | ✅ | render للشكل الافتراضي، نظيف |
| 16 | سلاح | Spectre | ❌ | بلا صورة |
| 17 | موقع | Pipe | ❌ | بلا صورة |
| 18 | سلاح | Bulldog | ❌ | بلا صورة |
| 19 | موقع (Fracture) | Dish | ❌ | الصورة صحن قمر صناعي، فالجواب «Dish» ظاهر بالصورة نفسها |

**المجموع:** اعتماد 4 (#2، #6، #12، #15)، رفض 16. لا تكرار داخل الدفعة.

**الاستنتاج:**
- **visual-recognition:** الأسلحة بالشكل الافتراضي تشتغل (3 من 3 صالحة). المشاكل: 5 من 9 بلا صورة، وskins تغطي الشكل. ولا سؤال واحد عن عميل أو قدرة: الموديل اكتفى بالأسلحة.
- **place-and-map:** سؤال صالح واحد من 10. Brave يجيب صور فيها minimap بالاسم، أو لقطات علوية، أو صور ترويجية. نفس مشكلة GoW.

## الإقفال — 2026-12-05 01:55 (توقيت الرياض)

- **المدة:** من 01:09 إلى 01:55، يعني 46 دقيقة. منها نحو 10 دقائق انتظار للحساب (دفعات Resident Evil وMarvel Rivals)، ونحو 5 دقائق لإنشاء النطاق في قاعدة staging.
- **التكلفة:** 0.28 ر.س (دفعة واحدة، بلا محاولات فاشلة).
- **الحصيلة:** 4 أسئلة قنبلة مقترحة للاعتماد: Teleporter وSheriff وGhost وPhantom. الاعتماد والنشر بيد معاذ.
- **البيانات:** أنشأت نطاق Valorant (مسودة، slug `valorant`) في staging بموافقة معاذ. لا تعديل آخر على البيانات.

### التوصيات للاعتماد

| الدفعة | ordinal | الجواب | العائلة |
|---|---|---|---|
| `6b133d60` | 2 | Teleporter | place-and-map |
| `6b133d60` | 6 | Sheriff | visual-recognition |
| `6b133d60` | 12 | Ghost | visual-recognition |
| `6b133d60` | 15 | Phantom | visual-recognition |

الباقي (16) رفض: بلا صورة 8، صورة تكشف الجواب 2 (#4، #19)، صورة لا تُظهر الموضوع أو معدّلة 4 (#0، #9، #11، #14)، skin 2 (#7، #13).

### العوائل الموقوفة

| العائلة | السبب | وش يرجّعها |
|---|---|---|
| place-and-map | سؤال صالح واحد من 10: صور ناقصة أو معدّلة أو تكتب الجواب أو ما تُظهر الـcallout | صور callouts مرفوعة يدويًا أو من مكتبة الصور، أو تغيير الزاوية إلى «اسم الماب» من لقطة معلم |
| gameplay-numbers | ما فيه dataset، وممنوع التوليد من ذاكرة الموديل | dataset موثّق تحت `content-sources/video-games/valorant/` (أسعار، ضرر، مدد) مثبّت على باتش، وسطر في `sourced-numbers.ts` |
| recognize-sound | صوت (D-122) | أصوات من داخل اللعبة |
| economy-balance / round-clock / between-weapons | موقوفة من قبل: تحتاج حقائق مرجعية موثقة | نفس dataset الأرقام |

النشطة الآن: `visual-recognition` للقنبلة فقط (المرحلة موقوفة لها لين يوصل runtime D-123/D-124).

### ديون المحرك

- **عائلة الخانة ما تُحترم:** 8 من 20 سؤال جاء من العائلة الثانية (سؤال سلاح في خانة place-and-map والعكس). `familyCompliance.isCompliant` = false بدون ما يوقف شيء.
- **نطاق بلا مستند في قاعدة البيانات:** valorant وmarvel-rivals كانا بلا Scope في staging، فالـpreflight يفشل `HISTORICAL_INVENTORY_INCOMPLETE / NOT_CONFIGURED`. الكتالوج في Git يفتح عوائل لنطاق ما يقدر المحرك يولّد له. **الإنتاج غالبًا نفس الشي:** لازم نطاق Valorant هناك قبل أي دفعة.
- **دفعة واحدة لكل حساب admin** (معروف): انتظرت ~10 دقائق خلف Resident Evil وMarvel Rivals.
- **staging على Render free plan:** ينام بعد فترة خمول ويرجّع 502 وهو يصحى (~3 دقائق). أي دفعة شغالة وقت النوم تنقطع.
- **ما فيه dedup بين الدفعات** (معروف).

### طلب الإنتاج

- **الكود:** PR هذا الملف (الكتالوج: place-and-map وgameplay-numbers موقوفتان؛ والـspec). ما فيه كود محرك خاص بـValorant.
- **البيانات:** نطاق Valorant (slug `valorant`) تحت عالم الألعاب الإلكترونية في الإنتاج، قبل أي دفعة.
- **البيئة:** نفس طلب COD وOverwatch: `ENGINE_EVIDENCE_RETRIEVAL_ENABLED=true` و`ENGINE_EVIDENCE_RETRIEVAL_PROVIDER=brave`.
- **الدفعات:** قنبلة × **20** (visual-recognition). توقّع ~40% بلا صورة لين يتحسّن الاسترجاع. استبعد Sheriff وGhost وPhantom المعتمدة هنا لين يصير فيه dedup.

### يحتاج معاذ

- اعتماد الأسئلة الأربعة (#2، #6، #12، #15 من `6b133d60`) ورفض الباقي.
- دمج PR هذا الملف (المنسّق، بموافقتك).
- إنشاء نطاق Valorant في الإنتاج قبل دفعة الإنتاج.

## عائلة الصوت — 2026-12-06 (D-133)

- `recognize-sound` صارت active للمرحلة: جملة ألتمت العميل («<Agent>UltEnemyCast» من `valorant.fandom.com`)، والسؤال «الألتمت هذا لأي عميل؟».
- القنبلة ما تغيّرت (صورة بس).
- **الجاي:** دفعة مرحلة على staging، ثم مراجعة الأصوات.

## 2026-12-12 — اقرأ خصمك مفتوحة نصّية (wrong-role + ability-owner)

قرار المالك: تُبنى البنوك وتُفتح العائلتان من `LOCKED_CHALLENGES_DESIGN.md` (القسم 2). الاثنتان `active` لـ**اقرأ خصمك** فقط، نصّيتان بلا صورة (`evidenceType: none`)، والسؤال والخيارات من `bank` بالحرف مثل `required-weapon` في God of War (#449) و`missing-symbol` في Resident Evil (#455).

- **البيانات:** `content-sources/video-games/valorant/agents.json` (انظر `DATA.md` هناك): 30 عميل، الدور وأسماء القدرات من مصدرين متفقين، مثبّتة على release-13.11.
- **`wrong-role`:** `capacity: 20` (10 «مين فيهم مو <الدور>؟» + 10 «مين فيهم <الدور>؟»). كل سؤال فيه عميل دوره يلخبط.
- **`ability-owner`:** `capacity: 38` (29 «<القدرة> لأي عميل؟» + 9 «أي قدرة مو حق <العميل>؟»)، أقل من 50 في التصميم: البنك يستبعد الألتمت وTailwind وUpdraft، والقدرات اللي اسمها يكشف العميل (سموم Viper، Healing Orb، أسماء KAY/O بالشرطة)، وما يكرر قدرة جوابًا مرتين، وما يكثّر من أجوبة العملاء الجدد (Miks وVeto مرة وحدة لكل واحد).
- **مراجعة الناقد (akwaan-content-critic):** «زينة» للعائلتين. صُلّح 6 أسئلة في `wrong-role` (أجوبة تنحل بالإقصاء: Phoenix وNeon وClove بين Duelists مشهورين، وMiks بين Initiators مشهورين؛ وما يتكرر نفس الطُّعم أكثر من مرتين)، و4 في `ability-owner` (Wingman وStealth Drone دخيلتان مكشوفتان؛ وانحذفت Harmonize وChokehold عشان ما تكثر أجوبة العملاء الجدد). وتصحّح سبب فيه غلط: Harmonize ما يعالج، اللي يعالج M-pulse.
- **ما تغيّر في المرحلة والقنبلة:** لا شيء.
- **ما شُغّل:** ولا دفعة توليد ولا تجربة مدفوعة. الجاي: دفعة تجريبية على staging ومراجعتها.
- **الإنتاج:** نطاق Valorant موجود في الإنتاج (slug `valorant`، «Valorant»، active) وفيه 0 أسئلة. هذا يُغني عن طلب «إنشاء نطاق Valorant في الإنتاج» في الأقسام الأقدم فوق.
- **إذا Riot غيّرت عميل أو قدرة:** يُعاد سحب البيانات ويُشغّل الـspec؛ الـspec يقارن كل صف في البنك بـ`agents.json`.
