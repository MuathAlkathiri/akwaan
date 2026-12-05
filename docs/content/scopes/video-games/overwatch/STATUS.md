# STATUS — video-games / overwatch

- **الفرع:** `scope/video-games-overwatch` من `origin/staging` (بعد #251).
- **المهمة:** DAY-PLAN الخطوة 2: نولّد دفعة 20 لكل تحدٍّ نشط، ونراجع كل سؤال، ثم نقفل السكوب.
- **البداية:** 2026-12-04 23:25 (توقيت الرياض).
- **آخر تحديث:** 2026-12-05 01:05 · المنسّق · **مُقفل**.

## ما يوجد اليوم (من `ai/.opencode/skills/worlds/video-games/scopes/overwatch/KNOWLEDGE.md`)

`pictureSubject`: realm in-game، «Overwatch». لا قرارات خاصة بـOverwatch في `OWNER_CONTENT_DECISIONS.md`. لا dataset تحت `content-sources/video-games/overwatch/`.

| العائلة | الحالة | التحدي النشط (بعد `pausedFor`) | الوسيط |
|---|---|---|---|
| place-and-map | active | القنبلة | صورة |
| visual-recognition | active | القنبلة | صورة |
| hero-perks | active | القنبلة | صورة |
| stadium-mode | active | القنبلة | صورة |
| recognize-sound | **paused** | المرحلة | صوت |
| gameplay-numbers | **paused** | مين أقرب | رقمية، بلا dataset |
| odd-ability | **paused** | اقرأ خصمك | صورة |

التحديات: القنبلة فقط. المرحلة واقرأ خصمك ومين أقرب ما فيها عائلة نشطة.

## الدفعات

| # | التحدي | الدفعة | الحالة |
|---|---|---|---|
| A | القنبلة | `6b1320a2` → `6b132440` | جاهزة: التوصية اعتماد 5 |
| B | القنبلة (خرائط وأبطال) | `6b132a63` | جاهزة: التوصية اعتماد 15 |

## السجل

- 23:25: فتحت السكوب، والدفعة A تبدأ الحين.
- 23:42: الدفعة 6b1320a2 فشلت `CANDIDATE_COUNT_INVALID` (21 بدل 20) بعد ما صرفت 0.0252 ر.س. هذا ثاني مرة بعد GoW 6b130ad4. أعدت التوليد: 6b132440. ⚠️ **دين محرك:** المفروض يقبل أول 20 بدل ما يفشل الدفعة كلها.
- 00:05: الدفعة 6b132440 جاهزة، وكلّفت 0.2783 ر.س. 19 للمراجعة و1 حجزه التحقق.

## مراجعة A — القنبلة `6b132440…`

| العائلة | الأسئلة | النتيجة |
|---|---|---|
| place-and-map | Dorado (المكسيك)، Eichenwalde (ألمانيا)، Lijiang (المدينة)، Hanamura (اليابان)، Nepal (نيبال) | 5 بصورة من داخل اللعبة. **اعتماد 3:** Dorado وEichenwalde وLijiang. **رفض LOW_QUALITY:** Nepal (الجواب هو اسم الماب نفسه)، وHanamura (السؤال عن الدولة والصورة تقولها: معبد ياباني وأزهار ساكورا). الحَكَم رفض الثلاثة: Nepal وHanamura وDorado |
| visual-recognition | Riptire، Infra-Sight، Dragonblade، Earthshatter، Teleporter، Self-Destruct | **اعتماد 2:** Riptire (Junkrat والإطار)، وInfra-Sight (منظور Widowmaker والأعداء محدّدين بالأحمر). الأربعة الباقية بلا صورة |
| stadium-mode | Ultimate Charge، Rocket Launcher، Health Surge، Shield Generator، Speed Boost، Bulwark، Hero Swap | **رفض الكل:** أسماء عامة مخترعة غالبًا، ولا وحدة منها مدعومة في التحقق، وكلها بلا صورة. Hero Swap حجزه التحقق |
| hero-perks | Charge Boost (Reinhardt)، Rapid Recovery (Mercy) | **رفض:** ما انوجد مصدر يثبتها، وبلا صورة |

**المجموع:** 5 للاعتماد من 20.

**الاستنتاج:** stadium-mode وhero-perks نفس مشكلة runic-attacks في GoW: الموديل يخترع الأسماء ولا يلقى لها أيقونات. تحتاج قائمة موثّقة (Data) بالأسماء الحقيقية وأيقوناتها، أو نركنها.
- 00:02: #257 دُمج (3f02875b): hero-perks وstadium-mode موقوفتان، وأُضيف D-123 (المرحلة اختيارات). الدفعة B ‏6b132a63 تشتغل، وعوائلها place-and-map وvisual-recognition بس.

## مراجعة B — القنبلة `6b132a63…`

كل الصور بالمرشحين مطابقة للموضوع (خرائط من داخل اللعبة، وصور رسمية للأبطال).

| القرار | الأسئلة |
|---|---|
| **اعتماد 15** | خرائط: Junkertown، Paraíso، Rialto، Numbani، Hollywood، Ilios، Nepal (هنا السؤال عن اسم الخريطة فهو عادل). أبطال: Ashe، Zenyatta، Pharah. دولة البطل: Lúcio (البرازيل)، Junkrat (أستراليا)، D.Va (كوريا)، Mei (الصين)، Widowmaker (فرنسا) |
| **رفض 5** | Lijiang وEichenwalde وDorado مكرّرة من الدفعة A (DUPLICATE). وDorado فوقها أدلة متناقضة. Busan: اللافتة الكورية «부산역» تكشف الجواب. Soldier: 76 السؤال يعطي نص الاسم فالجواب تافه |

**ملاحظة دين:** التكرار بين الدفعتين (3 من 20) هو نفس دين المحرك (ما فيه dedup بين الدفعات).

## الإقفال — 2026-12-05 01:05 (توقيت الرياض)

- **المدة:** من 23:25 إلى 01:05، يعني ساعة و40 دقيقة.
- **التكلفة:** A ‏0.2783 ر.س، والمحاولة الفاشلة 0.0252 ر.س، وB موجودة في لوحة المحرك.
- **الحصيلة:** 20 سؤال قنبلة مقترحة للاعتماد (5 من A و15 من B). الاعتماد والنشر بيد معاذ.
- **الكود:** #257 دُمج (3f02875b). أوقف hero-perks وstadium-mode، وأضاف D-123. ما فيه كود محرك خاص بـOverwatch.

### العوائل الموقوفة

| العائلة | السبب | وش يرجّعها |
|---|---|---|
| hero-perks | الموديل يخترع أسماء ما لها مصدر ولا أيقونة | dataset موثّق بأسماء الـperks وأيقوناتها |
| stadium-mode | نفس المشكلة | dataset موثّق بقدرات Stadium وأيقوناتها |
| recognize-sound | D-122، ما فيه صوت | أصوات من داخل اللعبة |
| gameplay-numbers | ما فيه dataset | dataset أرقام مسجّل في `sourced-numbers.ts` |
| odd-ability | موقوفة من قبل | مراجعة العائلة |

### ديون المحرك (تتكرّر)

- `CANDIDATE_COUNT_INVALID`: لو رجع الموديل 21 بدل 20 تفشل الدفعة كلها. صارت مرتين (GoW وOverwatch).
- ما فيه dedup بين الدفعات: 3 من 20 مكرّرة في B.

### طلب الإنتاج

- **الكود:** #257 على staging، ويروح للإنتاج مع الدفعة الجاية من staging إلى main.
- **البيئة:** نفس طلب COD، `ENGINE_EVIDENCE_RETRIEVAL_ENABLED=true` و`ENGINE_EVIDENCE_RETRIEVAL_PROVIDER=brave`.
- **الدفعات:** 2 قنبلة × 20 (place-and-map وvisual-recognition). استبعد الخرائط والأبطال المعتمدة هنا لين يصير فيه dedup.

### يحتاج معاذ

- اعتماد الأسئلة العشرين في المراجعة (A وB).
- دمج PR هذا الملف.
