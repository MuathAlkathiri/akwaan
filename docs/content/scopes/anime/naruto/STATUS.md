# STATUS — anime / naruto

- **الفرع:** `scope/anime-naruto` من `origin/staging` (`429c0388`).
- **المهمة:** خطة عالم الأنمي (`docs/content/scopes/anime/GEMINI-PLAN.md`) — إقفال سكوب `naruto` على `staging` (بدون `combo` مؤقتًا بقرار معاذ 2026-12-05 أثناء نقاش `Autocomplete / Type-to-Pick`).
- **البداية:** 2026-12-05 21:54 (توقيت الرياض).
- **الحالة الحالية:** 🚧 **جاهز للدمج على staging** — تم تدقيق الكتالوج (§4.3) وإصلاح عكس الـ slugs في المحرك بموافقة معاذ، بانتظار دمج PR #280 ونشره قبل تشغيل الدفعات.
- **الإنفاق حتى الآن:** `0.0000 ر.س`.

---

## العوائل الـ26 (من `ai/.opencode/skills/worlds/anime/scopes/naruto/KNOWLEDGE.md`)

قرارات مطبّقة: `decisions.py --world anime --brief` (44 قرارًا نشطًا، أبرزها D-110: لا حد سبويلر للأنمي المقتبس ولا مانجا غير مقتبسة، D-114: لا تكرار عائلتين بنفس المحتوى، D-124: الأسماء بالصيغة التي يعرفها المتابعون). لا يوجد dataset للأنمي تحت `content-sources/` ولا صف في `sourced-numbers.ts`.

| # | العائلة (`familyKey`) | الاسم | `modality` | التحديات (`EXCELLENT` / `GOOD`) | الحالة بعد §4.3 | ملاحظة |
|---:|---|---|---|---|---|---|
| 1 | `epithet-to-character` | اللقب للشخصية | `text` | `combo` (E), `RYO` (E) | **active** | أساسية وممتازة لناروتو |
| 2 | `technique-owner` | صاحب التقنية | `text` | `combo` (E), `RYO` (E) | **paused** | مكرّرة مع `jutsu-owner` (D-114) |
| 3 | `quote-speaker` | من قال هذي الجملة | `text` | `combo` (E), `RYO` (E) | **active** | تحتاج تحقق حقائق في المراجعة |
| 4 | `weapon-or-relic` | السلاح وصاحبه | `text` | `combo` (E), `RYO` (E) | **active** | سيوف الضباب وأدوات الحكيم وغيرها |
| 5 | `mentor-student` | من علّم من | `text` | `combo` (G), `RYO` (E) | **active** | أساسية لناروتو |
| 6 | `faction-member` | الانتماء | `text` | `combo` (E), `RYO` (E) | **active** | الأكاتسكي، Root، الفرق، الأنبو |
| 7 | `name-fragment` | إكمال الاسم | `text` | `combo` (E), `RYO` (E) | **active** | مراقبة السهولة الزائدة في RYO |
| 8 | `character-to-work` | الشخصية لأي عمل | `text` | `combo` (E), `RYO` (E) | **paused** | لا معنى لها داخل سكوب عمل واحد |
| 9 | `odd-one-out` | الشاذ من أربعة | `text` | `RYO` (E) | **active** | أُوقف variant `work` فقط («من ينتمي لعمل آخر») |
| 10 | `rank-or-tier` | الرتبة أو الدرجة | `text` | `combo` (E), `RYO` (E) | **active** | يتطلب تثبيت الحقبة الزمنية |
| 11 | `first-appearance-order` | أيهما ظهر قبل | `text` | `RYO` (E) | **active** | ممتازة للأقواس والشخصيات الرئيسية |
| 12 | `character-frame` | مين هذي الشخصية؟ | `image` | `bomb` (E), `combo` (G) | **active** | العائلة البصرية الرئيسية للقنبلة |
| 13 | `scene-recall` | وش هذا المشهد؟ | `image` | `bomb` (E), `combo` (G) | **active** | مراقبة التباس الجواب النصي وصحة الصور |
| 14 | `card-quote` | بطاقة الجملة | `composed-visual` | `bomb` (E), `combo` (E) | **paused** | لا يوجد لها composer في المحرك |
| 15 | `card-technique` | بطاقة التقنية | `composed-visual` | `bomb` (E), `combo` (E) | **paused** | لا يوجد لها composer في المحرك |
| 16 | `card-epithet` | بطاقة اللقب | `composed-visual` | `bomb` (E), `combo` (E) | **paused** | لا يوجد لها composer في المحرك |
| 17 | `character-age` | عمر الشخصية | `text` | `closest` (E) | **active** | يُتحقّق من Narutopedia مع تثبيت الحقبة |
| 18 | `count-in-world` | كم عددهم | `text` | `closest` (E) | **active** | مراقبة عرض نطاق المؤشر (تجنب القيم الضيقة جدًا) |
| 19 | `power-number` | رقم من العالم | `text` | `closest` (E) | **paused** | لا يوجد نظام أرقام قوة ثابتة في ناروتو (خطر هلوسة) |
| 20 | `size-or-height` | الحجم أو الطول | `text` | `closest` (E) | **active** | أطوال الشخصيات موثّقة بالسم في Databooks |
| 21 | `release-year` | سنة الصدور | `text` | `closest` (E) | **paused** | ضعيفة حسب `WORLD.md` ونطاقها محدود لعمل واحد |
| 22 | `order-position` | موضعه في التسلسل | `text` | `closest` (E) | **paused** | تحتاج بيانات تسلسل ومراسي موثّقة |
| 23 | `jutsu-owner` | الجيتسو وصاحبه | `text` | `combo` (E), `RYO` (E) | **active** | أصيلة لناروتو (بدل `technique-owner`) |
| 24 | `village-symbol` | رمز القرية | `text` | `combo` (E), `RYO` (E) | **paused** | سؤال بصري معرّف خطأً كـ `text` ويحتاج `image` |
| 25 | `hokage-order` | ترتيب الهوكاجي | `text` | `closest` (E) | **paused** | نطاق 1–7 ضيق جدًا للمؤشر وبقية variants غير موثّقة |
| 26 | `clan-member` | العشيرة | `text` | `combo` (E), `RYO` (E) | **active** | أصيلة وممتازة لناروتو |

### ملخّص التغطية لكل تحدٍّ (قبل ← بعد تدقيق §4.3)

| التحدي | قبل التدقيق | بعد التدقيق (نشطة) | حالة التوليد في هذه المرحلة |
|---|---:|---:|---|
| **القنبلة (`bomb`)** | 5 | **2** (`character-frame`, `scene-recall`) | جاهز بعد §4.2 ودمج PR الكتالوج |
| **اقرأ خصمك (`read-your-opponent`)** | 13 | **11** | جاهز بعد §4.2 ودمج PR الكتالوج |
| **مين أقرب (`closest`)** | 7 | **3** (`character-age`, `count-in-world`, `size-or-height`) | جاهز بعد §4.2 ودمج PR الكتالوج |
| **الكومبو (`combo`)** | 16 | **11** | ⏸️ **مؤجّل بقرار معاذ** (2026-12-05) أثناء نقاش `Autocomplete` |

---

## فحص قاعدة بيانات staging (§4.2) واكتشاف سبب `NOT_CONFIGURED`

تم الفحص بالقراءة فقط على `https://stg.playakwaan.com/admin/content-engine` و`GET https://akwaan-api-staging.onrender.com/worlds/6a6e54159e10fe3b881da006/scopes` بتاريخ **2026-12-05 ~21:57–22:05 (+03)** (بلا إنشاء دفعات وبلا أي إنفاق):
- **في واجهة محرك المحتوى قبل الإصلاح:** ظهر `naruto` و`one-piece` كـ **`⚠️ بلا اسم معروض`** (`؟ تعذّر العد`)، وأعاد الـ preflight:
  `HISTORICAL_INVENTORY_INCOMPLETE` — `NOT_CONFIGURED: World or Scope "anime/naruto" missing or ambiguous in database catalog`.
- **السبب الجذري (عطل في كود المحرك لا نقص في DB):** النطاقان موجودان ونشطان في قاعدة بيانات `staging` (`عالم الانمي` `6a6e54159e10fe3b881da006`):
  - `ناروتو` (`6a7112f94d411d708f981a5c`): `slug = "scope-1785795316988"` (8 عناصر جاهزة)
  - `ون بيس` (`6a72618d4c19c862fcb4c4d6`): `slug = "scope-1785880972070"` (8 عناصر جاهزة)
  - لكن في `backend/src/modules/content-engine/application/authoring-target-aliases.ts` (وكذلك `ai/scripts/promote_approved_content.py`) كانت الـ slugs **معكوسة** بين `naruto` و`one-piece`، فاصطدم `slug` السجل بـ `name` السجل في `hasConflictingGroups` وأعاد `null` لكليهما!
- **الإصلاح (بموافقة معاذ 22:16):** تصحيح الـ slugs في `authoring-target-aliases.ts` و`engine-job-admin.service.spec.ts` و`promote_approved_content.py`.
- **حالة بقية سكوبات الأنمي على `staging`:** `dragon-ball`, `attack-on-titan`, `demon-slayer`, `jujutsu-kaisen`, `bleach` كلها موجودة ومعرّفة وسليمة.
- **طابور التشغيل:** 0 دفعات قيد التشغيل (`قيد التشغيل`: لا توجد دفعات مطابقة). الرصيد المتبقي على `staging`: `16.2549 ر.س` من `25.0000 ر.س`.

---

## الدفعات

| # | التحدي | رقم الدفعة | العوائل | الحالة | التكلفة (ر.س) |
|---|---|---|---|---|---:|
| — | — | — | — | لم تبدأ بعد (متوقّفة على §4.2 ودمج PR الكتالوج) | `0.0000` |

---

## السجل

- **21:54:** فتح فرع `scope/anime-naruto` من `origin/staging` (`429c0388`) وبداية الاستلام (§4.1).
- **21:57:** فحص `staging` (§4.2) بالقراءة فقط: ظهر `naruto` و`one-piece` كـ `⚠️ بلا اسم معروض` (`NOT_CONFIGURED`).
- **21:57:** تدقيق الكتالوج (§4.3): إيقاف 10 عوائل غير صالحة/مكرّرة + إيقاف variant `work` في `odd-one-out` داخل `ai/.opencode/skills/worlds/anime/scopes/naruto/KNOWLEDGE.md`.
- **21:58:** التحقق باختبارات الدومين (`cd backend && npx jest src/modules/content-engine/domain`): **54/54 suites passed · 1908/1908 tests passed** (`19.661 s`). فتح PR #280 (`733653c1`).
- **22:05:** التحقق من `/worlds/6a6e54159e10fe3b881da006/scopes` كشف أن النطاقين موجودان في DB لكن الـ slugs معكوسة في `authoring-target-aliases.ts` و`promote_approved_content.py`.
- **22:16:** بموافقة معاذ، تم تصحيح الـ slugs المعكوسة لـ `naruto` و`one-piece` في المحرك والسكربت والاختبار.

---

## العوائل الموقوفة (§4.3)

| العائلة | السبب | وش يرجّعها |
|---|---|---|
| `card-quote` | معرّفة `composed-visual` ولا يوجد لها composer في المحرك | بناء composer بطاقة الجملة في `content-engine` |
| `card-technique` | معرّفة `composed-visual` ولا يوجد لها composer في المحرك | بناء composer بطاقة التقنية في `content-engine` |
| `card-epithet` | معرّفة `composed-visual` ولا يوجد لها composer في المحرك | بناء composer بطاقة اللقب في `content-engine` |
| `character-to-work` | «الشخصية لأي عمل» لا تصلح لسكوب عمل واحد | تبقى موقوفة (لا تصلح لسكوب منفرد) |
| `technique-owner` | مكرّرة مع `jutsu-owner` في ناروتو (D-114) | تبقى موقوفة لصالح `jutsu-owner` |
| `village-symbol` | سؤال بصري معرّف خطأً كـ `text` | تحويل `modality` إلى `image` + توفير أصول رموز القرى |
| `power-number` | لا يوجد نظام أرقام قوة ثابتة في ناروتو (خطر هلوسة) | dataset موثّق إن وُجدت أرقام رسمية كافية |
| `release-year` | تواريخ البث لعمل واحد ضعيفة (`WORLD.md`) ومحدودة | تبقى موقوفة |
| `order-position` | تحتاج بيانات تسلسل ومراسي موثّقة بلا تريفيا حلقات | dataset مراسي/تسلسل موثّق |
| `hokage-order` | نطاقها 1–7 فقط (ضيق جدًا للمؤشر) وبقية variants غير موثّقة | تبقى موقوفة لـ `closest` (تصلح فقط لو أُعيد تصميمها كـ RYO) |
| `odd-one-out` / variant `work` | «من ينتمي لعمل آخر» لا يصلح لسكوب عمل واحد | يبقى موقوفًا |

---

## يحتاج معاذ

1. **مراجعة ودمج PR #280 إلى `staging`** (يحتوي تنظيف كتالوج `naruto` + إصلاح عكس الـ slugs لـ `naruto` و`one-piece` في المحرك). بمجرد دمجه ونشره على Render staging، يشتغل `naruto` و`one-piece` فورًا بدون أي تعديل في قاعدة البيانات.
2. **حسم قرار `combo` (`Autocomplete / Type-to-Pick`):** مؤجّل حاليًا؛ سنولّد فور دمج PR #280 ونشره دفعات **القنبلة + اقرأ خصمك + مين أقرب** لـ `naruto` (20 لكل تحدٍّ، واحدة تلو الأخرى).
