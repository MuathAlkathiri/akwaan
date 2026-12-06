# STATUS — anime / bleach

- **الفرع:** `close_anime_world_scope`
- **المعرّف الكنسي:** `anime.bleach`
- **المهمة:** ترقية وتنظيف كتالوج سكوب `bleach` إلى المعيار الذهبي المطابق لـ `one-piece` تمهيدًا لتشغيل ومراجعة دفعات `staging` عبر التحديات الأربعة (`bomb`, `read-your-opponent`, `closest`, `combo`).
- **الحالة الحالية:** 🚧 **IN PROGRESS** (اكتملت ترقية وتدقيق `SCOPE.md` و`KNOWLEDGE.md` والتحقق من تطابق الكتالوج وقواعد D-110/D-043/D-114؛ جاهز لتشغيل دفعات `staging`).
- **الإنفاق الإجمالي على staging حتى الآن:** **`0.0000 ر.س`** (لم تُشغّل دفعات بعد).

---

## ملخّص تنظيف الكتالوج وحواجز الجودة

قرارات مطبّقة: `D-110` (استمرارية أنمي *Bleach* الكنسي: أقواس الأنمي الأصلي الكنسية + *Bleach: Thousand-Year Blood War* الأجزاء **1–3** حتى الحلقة 40 المعروضة في 2024؛ منع تام لأقواس الفيلر مثل الباونت وأماغاي وتمرد الزانباكتو والريغاي، ومنع تام لمحتوى TYBW الجزء 4 غير المقتبس مثل بانكاي أوراهارا وبانكاي كينباتشي وهيئة هيتسوغايا البالغة وبانكاي إيتشيغو الحقيقي وخاتمة الـ 10 سنوات، والأفلام غير الكنسية وفيلم اللايف أكشن 2018)، `D-114` (فصل `zanpakuto-owner` للشيكاي وعبارات الإطلاق عن `bankai-owner` للبانكاي وعن `weapon-or-relic` للأسلحة والأدوات غير الزانباكتو، وفصل `squad-number` لفرق الغوتي 13 عن `faction-member` لبقية الفصائل والعشائر)، `D-043` (إلزام 4 خيارات متنافية متقاربة في RYO بما فيها إعادة كتابة `first-appearance-order` إلى «أيهم ظهر أولًا» بـ 4 خيارات)، `D-001` / `D-124` (صياغة سعودية طبيعية وتهجئة جمهور بليتش العربية المعتمدة)، وتجهيز كل العوائل النشطة في `combo` لإنتاج **اسم شخصية نظيف** يتوافق مع الإكمال التلقائي (`الإجابات البديلة`).

- **العوائل الموقوفة (10 عوائل):** `character-to-work`, `scene-recall`, `card-quote`, `card-technique`, `card-epithet`, `character-age`, `count-in-world`, `power-number`, `size-or-height`, `release-year`.
- **الفروع الفردية الموقوفة (5 variants):**
  - `technique-owner` / `shared` (`status: "paused"` — فخ تعدد الإجابات الصحيحة في RYO والكومبو)
  - `faction-member` / `crew` (`status: "paused"` — D-114: عالم بليتش يعتمد الفصائل والعشائر وفرق الغوتي 13 في `squad-number`)
  - `odd-one-out` / `work` (`status: "paused"` — سكوب عمل واحد)
  - `zanpakuto-owner` / `bankai` (`status: "paused"` — D-114: البانكاي مخصص لعائلة `bankai-owner`)
  - `squad-number` / `role` (`pausedFor: ["combo"]` — RYO فقط لأن الجواب تخصص/رقم فرقة وليس اسم شخصية للإكمال التلقائي في الكومبو)
- **ترقيات وإضافات `closest` (4 عوائل نشطة):**
  - `order-position` (`modality: "position-estimation"`, `closestSliderMode: "between-anchors"`، مع 24 محطة كنسية من لقاء إيتشيغو بروكيا حتى نهاية TYBW الجزء 3 — بلا فيلر وبلا أرقام فرق 1..13 أو إسبادا 1..10)
  - `anime-estimation` (**جديدة #27**، `closestSliderMode: "numeric-references"`، فروع `completed-arc-length` / `lore-spans` / `world-scale` / `character-heights` بأرقام كنسية موثّقة ≥ 15 مع مراجع طرفية واضحة)
  - `character-colour-recall` (**جديدة #28**، `modality: "image"`, `evidenceType: "image"`, `closestSliderMode: "colour-hue"`، أجزاء مشبّعة وحيوية بالألوان فقط — ممنوع الأسود/الأبيض/الرمادي/البني)
  - `voice-mimic` (**جديدة #29**، `modality: "audio"`, `evidenceType: "audio"`, `closestSliderMode: "voice-mimic"`، إطلاقات الشيكاي والبانكاي وصرخات الهجمات والضحكات والجمل الأيقونية)
- **حواجز الصور للقنبلة (`character-frame`):**
  - قفل صيغة السؤال في كل الفروع الأربعة على `"prompt": "مين هذي الشخصية؟"`.
  - إضافة 6 فئات حظر في `pictureSubject.unpicturable`: `cosplay`, `fanart`, `manga-panel`, `action-figure`, `live-action`, `poster-or-cover-text` مع `realm: "in-anime"` و`fandomWiki: "bleach"`.
- **جاهزية الكومبو (`combo` — Character Autocomplete):**
  - ضبط `faction-member` و`name-fragment` على `combo: "DO_NOT_FORCE"` (تبقى نشطة لـ RYO فقط) وإيقاف فرع `squad-number / role` للكومبو (`pausedFor: ["combo"]`)، مع إضافة `mechanicAngles.combo` لكل عائلة نصية نشطة في الكومبو لضمان أن يكون الجواب دائمًا **اسم شخصية واحد نظيف**.

---

## العوائل الـ29 (من `ai/.opencode/skills/worlds/anime/scopes/bleach/KNOWLEDGE.md`)

| # | العائلة (`familyKey`) | الاسم | `modality` | التحديات (`EXCELLENT` / `GOOD`) | الحالة | ملاحظة |
|---:|---|---|---|---|---|---|
| 1 | `epithet-to-character` | اللقب للشخصية | `text` | `combo` (E), `RYO` (E) | **active** | ألقاب وعناوين شريفت حتى TYBW C3؛ جواب اسم شخصية |
| 2 | `technique-owner` | صاحب التقنية | `text` | `combo` (E), `RYO` (E) | **active** | أُوقف `shared` فقط؛ هجمات حصرية وجواب اسم شخصية |
| 3 | `quote-speaker` | من قال هذي الجملة | `text` | `combo` (E), `RYO` (E) | **active** | جمل أيقونية حصرية لقائل واحد |
| 4 | `weapon-or-relic` | السلاح وصاحبه | `text` | `combo` (E), `RYO` (E) | **active** | أسلحة غير زانباكتو وآثار/فولبرينغ (D-114)؛ جواب اسم شخصية |
| 5 | `mentor-student` | من علّم من | `text` | `combo` (G), `RYO` (E) | **active** | علاقات تدريب كنسية حتى TYBW C3؛ جواب اسم شخصية |
| 6 | `faction-member` | الانتماء | `text` | `RYO` (E) | **active** | RYO فقط (فصائل/عشائر نبيلة)؛ أُوقف `crew` (D-114) |
| 7 | `name-fragment` | إكمال الاسم | `text` | `RYO` (E) | **active** | RYO فقط (أجزاء الأسماء تتعارض مع autocomplete الكومبو) |
| 8 | `character-to-work` | الشخصية لأي عمل | `text` | `combo` (E), `RYO` (E) | **paused** | لا معنى لها داخل سكوب عمل واحد |
| 9 | `odd-one-out` | الشاذ من أربعة | `text` | `RYO` (E) | **active** | أُوقف `work` فقط؛ منع الوفيات المزيّفة ومصائر Cour 4 |
| 10 | `rank-or-tier` | الرتبة أو الدرجة | `text` | `combo` (E), `RYO` (E) | **active** | رتب ومقاعد مثبّتة الحقبة؛ الكومبو يسأل عن اسم الشخصية فقط |
| 11 | `first-appearance-order` | أيهم ظهر أولًا | `text` | `RYO` (E) | **active** | أُعيدت كتابتها لـ 4 خيارات متنافية (D-043) بلا فيلر ولا ظلال |
| 12 | `character-frame` | مين هذي الشخصية؟ | `image` | `bomb` (E), `combo` (G) | **active** | مقفلة على `"مين هذي الشخصية؟"` + 6 فئات حظر `unpicturable` |
| 13 | `scene-recall` | وش هذا المشهد؟ | `image` | `bomb` (E), `combo` (G) | **paused** | لا تطابق إجابة اسم كيان واحد نظيفة في القنبلة والكومبو |
| 14 | `card-quote` | بطاقة الجملة | `composed-visual` | `bomb` (E), `combo` (E) | **paused** | لا يوجد لها composer في المحرك |
| 15 | `card-technique` | بطاقة التقنية | `composed-visual` | `bomb` (E), `combo` (E) | **paused** | لا يوجد لها composer في المحرك |
| 16 | `card-epithet` | بطاقة اللقب | `composed-visual` | `bomb` (E), `combo` (E) | **paused** | لا يوجد لها composer في المحرك |
| 17 | `character-age` | عمر الشخصية | `text` | `closest` (E) | **paused** | أعمار الشينيغامي والهولو غير محددة بدقة (بالقرون) |
| 18 | `count-in-world` | كم عددهم | `text` | `closest` (E) | **paused** | أعداد صغيرة/نطاق ضيّق (13 فرقة، 10 إسبادا)؛ نُقلت الأعداد ≥ 15 إلى `anime-estimation` |
| 19 | `power-number` | رقم من العالم | `text` | `closest` (E) | **paused** | لا يوجد نظام أرقام قوة مستمر؛ الأرقام الموثّقة في `anime-estimation` |
| 20 | `size-or-height` | الحجم أو الطول | `text` | `closest` (E) | **paused** | دُمجت الأطوال الموثّقة ذات المراجع الطرفية في `anime-estimation` (`character-heights`) |
| 21 | `release-year` | سنة الصدور | `text` | `closest` (E) | **paused** | تواريخ بث ضعيفة ونطاق محدود لعمل واحد |
| 22 | `order-position` | موضعه في التسلسل | `position-estimation` | `closest` (E) | **active** | `between-anchors` على 24 محطة كنسية (Ep 1 → TYBW C3) |
| 23 | `zanpakuto-owner` | الزانباكتو وصاحبه | `text` | `combo` (E), `RYO` (E) | **active** | شيكاي وعبارات إطلاق فقط؛ أُوقف `bankai` (D-114)؛ جواب اسم شخصية |
| 24 | `squad-number` | رقم الفرقة | `text` | `combo` (E), `RYO` (E) | **active** | فرق الغوتي 13 مثبّتة الحقبة؛ `role` موقوف للكومبو (`pausedFor: ["combo"]`) |
| 25 | `bankai-owner` | البانكاي | `text` | `combo` (E), `RYO` (E) | **active** | بانكاي كنسي حتى TYBW C3 فقط (ممنوع Cour 4)؛ جواب اسم شخصية |
| 26 | `hollow-or-arrancar` | الهولو والأرانكار | `text` | `combo` (E), `RYO` (E) | **active** | الإسبادا/الأرانكار/الفايزرد مع تثبيت الحقبة؛ جواب اسم شخصية |
| 27 | `anime-estimation` | تقديرات من عالم الأنمي | `text` | `closest` (E) | **active** | `numeric-references` لأرقام كنسية مكتملة ≥ 15 مع مراجع طرفية |
| 28 | `character-colour-recall` | تذكّر اللون | `image` | `closest` (E) | **active** | `colour-hue` لأجزاء مشبّعة وحيوية بالألوان فقط (بلا أسود/أبيض/رمادي/بني) |
| 29 | `voice-mimic` | تقليد الصوت | `audio` | `closest` (E) | **active** | `voice-mimic` لإطلاقات البانكاي وصرخات وجمل بليتش الأيقونية |

### ملخّص التغطية لكل تحدٍّ (بعد ترقية الكتالوج)

| التحدي | إجمالي العوائل | النشطة | الموقوفة | حالة التوليد |
|---|---:|---:|---:|---|
| **القنبلة (`bomb`)** | 5 | **1** (`character-frame`) | 4 | ⬜ جاهز لدفعة `staging` |
| **اقرأ خصمك (`read-your-opponent`)** | 15 | **14** | 1 (`character-to-work`) | ⬜ جاهز لدفعة `staging` |
| **مين أقرب (`closest`)** | 9 | **4** (`order-position`, `anime-estimation`, `character-colour-recall`, `voice-mimic`) | 5 | ⬜ جاهز لدفعة `staging` |
| **الكومبو (`combo`)** | 16 | **11** (10 نصية + `character-frame`) | 5 | ⬜ جاهز للإكمال التلقائي لأسماء الشخصيات |

---

## الدفعات (staging)

| # | التحدي | رقم الدفعة | العوائل | الحالة | التكلفة (ر.س) |
|---|---|---|---|---|---:|
| A | القنبلة (`bomb`) | — | `character-frame` | ⬜ لم تُشغّل بعد | `0.0000` |
| B | اقرأ خصمك (`RYO`) | — | 14 عائلة نشطة | ⬜ لم تُشغّل بعد | `0.0000` |
| C | مين أقرب (`closest`) | — | `order-position`, `anime-estimation`, `character-colour-recall`, `voice-mimic` | ⬜ لم تُشغّل بعد | `0.0000` |
| D | الكومبو (`combo`) | — | 11 عائلة نشطة (جاهزة لـ Character Autocomplete) | ⬜ لم تُشغّل بعد | `0.0000` |

---

## السجل

- **2026-12-06:** ترقية كتالوج `anime.bleach` (`SCOPE.md`, `KNOWLEDGE.md`, وإنشاء `STATUS.md`) إلى المعيار الذهبي المطابق لـ `one-piece`: تثبيت حد D-110 حتى نهاية TYBW الجزء 3 ومنع الفيلر وCour 4، إضافة 6 فئات حظر صور في `pictureSubject`، إعادة كتابة `first-appearance-order` إلى 4 خيارات، إضافة `anime-estimation` و`character-colour-recall` و`voice-mimic`، وترقية `order-position` بـ 24 محطة كنسية، وضمان توافق جميع عوائل الكومبو النشطة مع الإكمال التلقائي لأسماء الشخصيات.
