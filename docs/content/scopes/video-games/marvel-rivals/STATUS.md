# STATUS — video-games / marvel-rivals

- **الفرع:** `scope/video-games-marvel-rivals` من `origin/staging` 9fe3732a (بعد #261).
- **المهمة:** DAY-PLAN الخطوة 2: دفعة 20 لكل تحدٍّ نشط، مراجعة كل سؤال، ثم إقفال السكوب.
- **البداية:** 2026-12-05 01:09 (توقيت الرياض). **النهاية:** 01:36 · **مُقفل**.
- **بالتوازي:** Valorant وResident Evil على نفس حساب admin، فالدفعات بالدور (دفعة واحدة لكل admin).

## ما يوجد اليوم (من `ai/.opencode/skills/worlds/video-games/scopes/marvel-rivals/KNOWLEDGE.md`)

`pictureSubject`: realm in-game، «Marvel Rivals». لا قرارات خاصة بـMarvel Rivals في `OWNER_CONTENT_DECISIONS.md`. لا dataset تحت `content-sources/video-games/marvel-rivals/`، ولا سطر لها في `sourced-numbers.ts`.

| العائلة | الحالة | التحدي النشط (بعد `pausedFor`) | الوسيط |
|---|---|---|---|
| place-and-map | active | القنبلة (المرحلة موقوفة) | retrieve |
| visual-recognition | active | القنبلة (المرحلة موقوفة) | retrieve |
| team-up | active → **paused** بعد الدفعة A | القنبلة (المرحلة موقوفة) | retrieve |
| gameplay-numbers | active (بلا `status`) → **paused** قبل التوليد | مين أقرب | رقمية، **بلا dataset** |
| recognize-sound | **paused** | المرحلة | صوت |
| hero-from-two-clues | **paused** | اقرأ خصمك (المرحلة والقنبلة موقوفتان) | صورتان، upload |
| battle-balance | **paused** | مين أقرب | رقمية مرجعية |

التحديات النشطة: **القنبلة** (3 عوائل) و**مين أقرب** (gameplay-numbers). المرحلة: لا عائلة نشطة، والانتقال لأربعة خيارات (D-123/D-124) لم يصل staging بعد، فلا دفعات مرحلة. اقرأ خصمك: لا عائلة نشطة.

## قرار قبل التوليد: gameplay-numbers تُوقف بلا دفعة

لا dataset موثّق ولا سطر في `sourced-numbers.ts`، فدفعة مين أقرب ستأخذ الصحة والتبريد والضرر من ذاكرة الموديل. Marvel Rivals تغيّر هذه القيم كل Season، و`SCOPE.md` يستثني «أرقام التوازن غير المثبتة لنسخة محددة». هذا نفس حكم GoW («ممنوع التوليد من ذاكرة الموديل»)، فلا صرف على دفعة ستُرفض كلها.

## الدفعات

| # | التحدي | العوائل | الدفعة | الحالة |
|---|---|---|---|---|
| A | القنبلة | place-and-map، visual-recognition، team-up | `6b133d53a5c86bd1e5073a1e` | جاهزة: التوصية اعتماد 16، رفض 4 |

## السجل

- 01:09: فتحت السكوب.
- 01:11–01:13: staging API يرجع 502 (Render نائم ويصحى)، ثم رجع.
- 01:13: لا دفعة تشتغل على الحساب. سجل الدفعات: آخرها Overwatch `6b132a63` (awaiting_review).
- ~01:14: **عائق قبل أي صرف.** preflight القنبلة يرفض: `HISTORICAL_INVENTORY_INCOMPLETE` — `NOT_CONFIGURED: World or Scope "video-games/marvel-rivals" missing or ambiguous in database catalog` (`deterministic-screen.service.ts` ~L754، `resolveHistoricalTarget`). زر التوليد معطّل («تعذر تحديد الحد الأقصى للتكلفة من الخادم»)، والقائمة تعرض السكوب «⚠️ بلا اسم معروض». نفس حال Valorant. Overwatch اشتغل لأن له مستند Scope قديم (`scope-1785881026837`). الحل: إنشاء مستند Scope لـ`marvel-rivals` في DB الـstaging (Admin → العوالم)، وهذا تعديل بيانات runtime ينتظر موافقة المنسّق/معاذ. لا job أُنشئ، صفر صرف.
- ~01:16: gameplay-numbers أُوقفت في الكتالوج (`status: paused` + `pausedReason`)، وأُضيفت لاختبار «unsupported slider angles» في `video-games-family-catalog.spec.ts` وحُذفت من قائمة الأرقام المفتوحة. الـspec: 7/7 ✅.
- ~01:18: المنسّق نقل موافقة معاذ («خلي الجلسات تنشئهم»). عبّيت نموذج «إضافة نطاق محتوى» تحت عالم الألعاب: الاسم Marvel Rivals، الوصف «مارفل رايفلز»، slug `marvel-rivals`، الحالة نشط، بلا مكانيكا مستثناة. **زر «إضافة نطاق» رفضه الـauto-mode classifier** لأن الموافقة جاءت من جلسة أخرى لا من معاذ مباشرة. لم أتحايل عليه؛ النموذج مفتوح ومعبّأ في تبويبي، ينتظر ضغطة معاذ أو موافقته المباشرة هنا.
- 01:20: معاذ وافق مباشرة هنا، فأنشأت الـScope على staging: Marvel Rivals، `marvel-rivals`، نشط، بلا مكانيكا مستثناة. لم يتغيّر غيره في DB. الـpreflight نجح: «توليد 20 أسئلة — 0.25 ر.س». أنتظر دفعة Resident Evil `6b133b1d` (leased) حتى يفرغ حساب الـadmin.
- 01:23: دفعة RE انتهت والحساب فاضي. أرسلت دفعة A القنبلة: `6b133d53a5c86bd1e5073a1e` — 20، تقدير 0.25 ر.س، قيد التشغيل.
- 01:34: الدفعة A جاهزة: `awaiting_review` (PHASE_1C_EVALUATION_COMPLETE)، وكلّفت 0.249 ر.س، بمحاولة واحدة. 19/20 بصورة. حررت حساب الـadmin في ملاحظة القفل.
- 01:35: team-up أُوقفت: `status: paused` + `pausedReason` في الكتالوج، والمفتاح انتقل من `RETRIEVE_OPENED` إلى `RETRIEVE_PAUSED`. الـspec: 7/7 ✅، وcontent-engine كله 132 suites / 3904 tests ✅.

## مراجعة A — القنبلة `6b133d53…` (الرقم = ordinal)

كل الصور render رسمي للبطل أو لقطة خريطة من داخل اللعبة (المصادر: Liquipedia وmarvelrivals.gg وGameRant وDexerto وغيرها). ولا صورة عليها اسم الجواب. أحكام الفاحص الآلي: PASS لتسعة، وREVIEW لأحد عشر، وبلا finding حاجب.

| # | العائلة (الخانة) | الجواب | الحكم | السبب |
|---|---|---|---|---|
| 0 | visual-recognition | Hulk | ✅ | render داخل اللعبة وسط طاقة خضراء |
| 1 | visual-recognition | Iron Man | ❌ LOW_QUALITY | تافه: درع أحمر وذهبي يعرفه أي أحد من الأفلام، ما يحتاج معرفة باللعبة |
| 2 | place-and-map | Yggsgard | ✅ | قاعة ذهبية داخل اللعبة. عليها خطوط مسار من دليل، لكنها ما تكشف الجواب. يُستحسن إضافة alias «Asgard» |
| 3 | team-up | Groot | ✅ كـvisual-recognition | الصورة صحيحة، لكن ما فيها Team-Up (انظر تحت) |
| 4 | team-up | Rocket Raccoon | ✅ كـvisual-recognition | شعار «RIVALS» في الزاوية ما يضر |
| 5 | place-and-map | Wakanda | ✅ | قاعة واكاندية داخل اللعبة |
| 6 | team-up | Magneto | ✅ كـvisual-recognition | |
| 7 | team-up | Storm | ✅ كـvisual-recognition | key art رسمي |
| 8 | visual-recognition | Venom | ✅ | |
| 9 | place-and-map | Hell's Heaven | ❌ | بلا صورة. والمكان نفسه هو خريطة #11 (Hydra Charteris Base: Hell's Heaven)، يعني تكرار. والاسم العربي «جحيم هيفن» ركيك |
| 10 | place-and-map | Tokyo 2099 | ✅ | شارع Shin-Shibuya: فوانيس ونيون. يلمّح لطوكيو، لكن السؤال عن اسم الخريطة، فهو عادل |
| 11 | place-and-map | Hydra Charteris | ❌ | ممر sci-fi عام عليه خط مسار من دليل. ما يُعرف أنه Hydra، ولا يمكن التحقق منه من الصورة |
| 12 | visual-recognition | Doctor Strange | ✅ | |
| 13 | team-up | Star-Lord | ✅ كـvisual-recognition | |
| 14 | team-up | Black Widow | ✅ كـvisual-recognition | |
| 15 | team-up | Thor | ✅ كـvisual-recognition | تصميم Thor في اللعبة يختلف عن الأفلام |
| 16 | place-and-map (انحراف) | Captain America | ❌ LOW_QUALITY | تافه: الدرع ذو النجمة. والخانة خانة خريطة رجعت سؤال بطل |
| 17 | place-and-map (انحراف) | Scarlet Witch | ✅ مع تعديل | خانة خريطة رجعت سؤال بطل. والـalias العربي «ساحرة القرمزية» خطأ؛ يُضاف «الساحرة القرمزية» و«سكارليت ويتش» قبل الاعتماد |
| 18 | team-up | Loki | ✅ كـvisual-recognition | |
| 19 | visual-recognition | Black Panther | ✅ | |

**المجموع: اعتماد 16** (#0، 2، 3، 4، 5، 6، 7، 8، 10، 12، 13، 14، 15، 17، 18، 19)، **ورفض 4** (#1، 9، 11، 16).

**ملاحظات على العوائل:**
- **team-up:** الخانات الثماني (#3، 4، 6، 7، 13، 14، 15، 18) رجعت كلها صورة بطل وسؤال «من هذه الشخصية؟». ما فيه ولا أيقونة قدرة Team-Up، ولا شريك. الأسئلة نفسها صالحة كتعرّف بصري، لكن العائلة ما أنتجت زاويتها، فأُوقفت.
- **place-and-map:** 4 صالحة من 8 خانات. خانتان انحرفتا إلى أبطال (#16، #17)، وواحدة بلا صورة، وواحدة صورتها غير معروفة. تبقى نشطة.
- **visual-recognition:** كلها صور أبطال، ولا أيقونة قدرة ولا سلاح. والتنويع ضعيف: 15 من 20 سؤال «من هذه الشخصية؟».

## الإقفال — 2026-12-05 01:36 (توقيت الرياض)

- **المدة:** من 01:09 إلى 01:36، يعني 27 دقيقة. منها نحو 10 دقائق عائق الـScope المفقود في DB، ونحو 4 دقائق انتظار دفعة Resident Evil، ونحو 11 دقيقة توليد.
- **التكلفة:** 0.249 ر.س (دفعة واحدة، بلا محاولة فاشلة).
- **الحصيلة:** 16 سؤال قنبلة مقترحة للاعتماد. الاعتماد والنشر بيد معاذ، ولم أضغط اعتماد ولا رفض.
- **تعديل runtime واحد بموافقة معاذ:** إنشاء الـScope `marvel-rivals` (Marvel Rivals، نشط) تحت عالم الألعاب في DB الـstaging. **ونفس الشي مطلوب على الإنتاج قبل أي دفعة هناك.**

### العوائل الموقوفة

| العائلة | السبب | وش يرجّعها |
|---|---|---|
| team-up | رجعت صور أبطال بلا قدرة Team-Up ولا شريك | قائمة موثّقة بأزواج Team-Up الحقيقية لكل Season مع أيقوناتها (Data) |
| gameplay-numbers | ما فيه dataset، والقيم تتغيّر كل Season | dataset موثّق مثبّت على Season (مصدران لكل قيمة) وسطر في `sourced-numbers.ts` |
| recognize-sound | صوت (D-122) | أصوات من داخل اللعبة |
| hero-from-two-clues | تحتاج صورتين مركّبتين، upload | مركّب صورة واحدة من جزأين |
| battle-balance | ما فيه قيم مرجعية موثّقة | dataset مرجعي لنفس الإصدار |

المرحلة ما فيها عائلة نشطة، وتنتظر وصول D-123/D-124 (أربعة خيارات) إلى staging.

### ديون المحرك

- **Scope غير موجود في DB يوقف المحرك:** سكوب له كتالوج في `KNOWLEDGE.md` لكن ما له مستند Scope يفشل في الـpreflight بـ`HISTORICAL_INVENTORY_INCOMPLETE / NOT_CONFIGURED`. ورسالة الواجهة («المحرك ما قدر يقرأ الأسئلة الموجودة… أعد المحاولة بعد شوي») توحي إنه خلل مؤقت. صار مع Valorant وMarvel Rivals. المفروض الرسالة تقول إن الـScope ناقص.
- **انحراف الخانة عن عائلتها:** خانات team-up وخانتان من place-and-map رجعت سؤال بطل عادي، والفاحص ما التقط إن الزاوية ما تطابق العائلة (`FAMILY_COMPLIANCE_UNVERIFIED` فقط).
- ما فيه dedup بين الدفعات، و`CANDIDATE_COUNT_INVALID` لو رجع الموديل 21 (ما صار هنا).
- staging على Render ينام ويرجع 502 لدقائق لين يصحى (01:11–01:13).

### طلب الإنتاج

- **الكود:** هذا الـPR (الكتالوج: إيقاف gameplay-numbers وteam-up، وتحديث الـspec). ما فيه كود محرك خاص بـMarvel Rivals.
- **البيانات:** إنشاء الـScope `marvel-rivals` في DB الإنتاج (Admin › العوالم، slug `marvel-rivals`).
- **البيئة:** نفس طلب COD/Overwatch: `ENGINE_EVIDENCE_RETRIEVAL_ENABLED=true` و`ENGINE_EVIDENCE_RETRIEVAL_PROVIDER=brave`.
- **الدفعات:** قنبلة × 20 مرة وحدة (place-and-map وvisual-recognition). مع batch guidance: «نصف الأسئلة خرائط بأسماء الخرائط الفرعية، ونصفها أيقونات قدرات أو أسلحة، لا صور أبطال فقط». واستبعد الأبطال والخرائط المعتمدة هنا لين يصير فيه dedup.

### يحتاج معاذ

- اعتماد الـ16 في المراجعة A، وتعديل الـalias في #17 قبل اعتماده.
- دمج هذا الـPR في staging (بعد ما تخلص الدفعات الشغّالة).
- إنشاء الـScope على الإنتاج قبل دفعة الإنتاج.

## عائلات الصوت — 2026-12-06 (D-131)

- `recognize-sound` صارت active للمرحلة: صرخة الألتمت، والسؤال «الألتمت هذا لأي بطل؟». المحرك يدوّر على المقطع في `marvelrivals.fandom.com` (ملفات «<Hero> - Ultimate Self and Enemy.ogg») والمراجع يختاره.
- عائلة جديدة `who-said-it` «من القائل؟» للمرحلة: جملة اختيار البطل أو بداية الماتش مكتوبة بالنص.
- القنبلة ما تغيّرت (صورة بس).
- **الجاي:** دفعة مرحلة على staging للعائلتين، ثم مراجعة الأصوات.


## اقرأ خصمك — 2026-12-06 (D-132)

- دفعة اقرأ خصمك على الإنتاج (`6b15a8aaa5c86bd1e51b781e`) فشلت بـ`NO_COMPATIBLE_FAMILIES_FOR_MECHANIC`: كل العوائل موقوفة لهالتحدي.
- عائلتان نصيتان جديدتان لاقرأ خصمك بس:
  - `wrong-role` «الدور الغلط»: أربعة أبطال، مين مو من الدور أو مين صاحب الدور.
  - `ultimate-owner` «الألتمت لمين؟»: اسم الألتمت، وصفه، أو القدرة الدخيلة.
- **الجاي:** دفعة اقرأ خصمك صغيرة، ومراجعة الأدوار وأسماء القدرات مقابل الويكي.
