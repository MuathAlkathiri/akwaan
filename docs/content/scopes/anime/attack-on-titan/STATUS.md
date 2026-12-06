# STATUS — anime / attack-on-titan

- **الفرع:** `close_anime_world_scope`
- **المعرّف الكنسي:** `anime.attack-on-titan` · **معرّف staging (`scopeId` / slug):** `scope-1785880979981`
- **المهمة:** ترقية وتنظيف كتالوج سكوب `attack-on-titan` إلى مستوى المعيار الذهبي (`one-piece`) وفق خطة عالم الأنمي (`docs/content/scopes/anime/GEMINI-PLAN.md`)، تمهيدًا لتشغيل ومراجعة دفعات `staging` لكل تحدٍّ نشط.
- **الحالة الحالية:** 🚧 **IN PROGRESS** — اكتمل تدقيق وترقية الكتالوج (`SCOPE.md` + `KNOWLEDGE.md` — 30 عائلة، التحقق من JSON وتكافؤ الجداول ناجح)، وبانتظار تشغيل دفعات `staging` (`bomb` · `read-your-opponent` · `closest` · `combo`).
- **الإنفاق الإجمالي على staging حتى الآن:** **`0.0000 ر.س`** (لم تُشغّل دفعات بعد).

---

## ملخّص تنظيف الكتالوج وحواجز الجودة

قرارات مطبّقة:
- **`D-110` (حدود الكانون):** الاستمرارية الكاملة لأنمي *Attack on Titan* التلفزيوني (المواسم 1–4 حتى الحلقتين الخاصتين *The Final Chapters Specials 1 & 2* — Wit Studio + MAPPA). منع تام لأعمال السبين-أوف الساخرة (*Attack on Titan: Junior High* / حلقات Chibi)، أفلام اللايف أكشن (2015)، ألعاب الفيديو، والنظريات غير الكنسية.
- **`D-114` (فصل الاختصاصات ومنع التكرار):** فصل `corps-member` (فيالق باراديس العسكرية: الاستطلاع، الحامية، الشرطة العسكرية، الكتيبة 104 والوحدات داخلها) عن `faction-member` (التنظيمات السياسية والمارلية والعائلات: محاربو مارلي، الياغريست، متطوعو مكافحة مارلي، مُعيدو إلديا، عائلات تايبر/ريس/أكرمان/أزومابيتو)، وإيقاف `size-or-height` لصالح `titan-size`.
- **`D-043` (اقرأ خصمك 4 خيارات متكافئة):** إعادة كتابة `first-appearance-order` إلى «أيهم ظهر أولًا» بأربعة خيارات متنافية متباعدة عبر المواسم الأربعة بدل خيارين، مع حظر الظلال ومجرد الذكر بالاسم.
- **`D-001` / `D-124` (الصياغة والتهجئة):** صياغة سعودية طبيعية ومصطلحات وتهجئات جمهور هجوم العمالقة العربية المعتمدة.
- **جاهزية الإكمال التلقائي في الكومبو (`combo`):** كل العوائل الـ 8 النشطة للكومبو تنتج إجابة **اسم شخصية صريح** (أو اسم شخصية حامل العملاق) لتعمل بسلاسة مع الإكمال التلقائي من `الإجابات البديلة`؛ تم إيقاف `faction-member` و`corps-member` و`name-fragment` للكومبو فقط عبر `pausedFor: ["combo"]`.

### ملخّص التعديلات على العوائل
- **العوائل الموقوفة كليًا (11 عائلة):** `character-to-work`, `scene-recall`, `card-quote`, `card-technique`, `card-epithet`, `character-age`, `count-in-world`, `power-number`, `size-or-height`, `release-year`, `wall-order`.
- **العوائل الموقوفة لتحدٍّ محدد (`pausedFor: ["combo"]` — 3 عوائل):** `faction-member`, `name-fragment`, `corps-member` (نشطة بالكامل في `read-your-opponent` وموقوفة في `combo` للحفاظ على الإكمال التلقائي بأسماء الشخصيات).
- **الفروع الفردية الموقوفة (4 variants):**
  - `technique-owner` / `shared` (فخ تعدد الإجابات الصحيحة)
  - `faction-member` / `crew` (D-114: فيالق باراديس في `corps-member`)
  - `odd-one-out` / `work` (سكوب عمل واحد)
  - `titan-size` / `shortest` (نطاق صغير جدًا 3–5 أمتار؛ يُستخدم كمرساة سفلية في `named`)
- **ترقيات وإضافات `closest` (5 عوائل نشطة):**
  - `order-position` (`modality: "position-estimation"`, `closestSliderMode: "between-anchors"` على خط قصة 22 محطة كنسية من سقوط شيغانشينا عام 845 حتى معركة السماء والأرض)
  - `titan-size` (`closestSliderMode: "numeric-references"` لأطوال العمالقة والأسوار بالأمتار مع مرساتين واضحتين مثل العربة 4م مقابل السور 50م والضخم 60م ورود ريس 120م)
  - `anime-estimation` (**جديدة #27**، `closestSliderMode: "numeric-references"` لأبعاد الأسوار الرسمية، المدد التاريخية، أرقام المعارك، ومحطات المواسم المكتملة)
  - `character-colour-recall` (**جديدة #28**، `modality: "image"`, `evidenceType: "image"`, `closestSliderMode: "colour-hue"` للألوان المشبّعة فقط: عباءة الاستطلاع الخضراء، وشاح ميكاسا الأحمر، شعر أرمين/هيستوريا/فلوك، عيون إيرين الخضراء وأرمين الزرقاء، شارات مارلي ووهج عيون العمالقة — ممنوع الأسود/الأبيض/الرمادي/البني)
  - `voice-mimic` (**جديدة #29**، `modality: "audio"`, `evidenceType: "audio"`, `closestSliderMode: "voice-mimic"` لصرخات المعارك وزئير العمالقة والجمل الأيقونية)
- **حواجز وإضافات القنبلة (`bomb` — عائلتان نشطتان):**
  - `character-frame`: مقفلة على `"prompt": "مين هذي الشخصية؟"` للشخصيات البشرية.
  - `aot-visual-icon` (**جديدة #30**، `modality: "image"`, `evidenceType: "image"`، `bomb: "EXCELLENT"` و`combo: "DO_NOT_FORCE"`): عناصر أيقونية قابلة للتعرّف الفوري بالعين فقط (العمالقة التسعة، شعارات الفيالق الأربعة، الأدوات الأيقونية مثل عدة المناورة ورماح الرعد ومفتاح القبو، والمواقع الأيقونية مثل شيغانشينا والأسوار وليبيريو).
  - `pictureSubject` (`realm: "in-anime"`, `fandomWiki: "attackontitan"`) مع 6 قواعد `unpicturable` لحظر: `cosplay`, `fanart`, `manga-panel`, `action-figure`, `live-action`, `poster-cover-text`.

---

## العوائل الـ 30 (من `ai/.opencode/skills/worlds/anime/scopes/attack-on-titan/KNOWLEDGE.md`)

| # | العائلة (`familyKey`) | الاسم | `modality` | التحديات (`EXCELLENT` / `GOOD`) | الحالة | ملاحظة |
|---:|---|---|---|---|---|---|
| 1 | `epithet-to-character` | اللقب للشخصية | `text` | `combo` (E), `RYO` (E) | **active** | ألقاب شهيرة بإجابة اسم شخصية صريح |
| 2 | `technique-owner` | صاحب التقنية | `text` | `combo` (E), `RYO` (E) | **active** | أُوقف `shared` فقط؛ قدرات وأساليب حصرية |
| 3 | `quote-speaker` | من قال هذي الجملة | `text` | `combo` (E), `RYO` (E) | **active** | جمل أيقونية حصرية لقائل واحد (بلا شعارات جماعية) |
| 4 | `weapon-or-relic` | السلاح وصاحبه | `text` | `combo` (E), `RYO` (E) | **active** | تُصاغ دائمًا لتسمية الشخصية + تثبيت الآثار المنقولة |
| 5 | `mentor-student` | من علّم من | `text` | `combo` (G), `RYO` (E) | **active** | علاقات تدريب وتربية وإرشاد مباشرة |
| 6 | `faction-member` | الانتماء | `text` | `combo` (E), `RYO` (E) | **active** (`pausedFor: combo`) | تنظيمات مارلي/الياغريست/العائلات؛ أُوقف `crew` (D-114) |
| 7 | `name-fragment` | إكمال الاسم | `text` | `combo` (E), `RYO` (E) | **active** (`pausedFor: combo`) | أسماء عائلات وأسماء أولى ومستعارة في RYO |
| 8 | `character-to-work` | الشخصية لأي عمل | `text` | `combo` (E), `RYO` (E) | **paused** | لا معنى لها داخل سكوب عمل واحد |
| 9 | `odd-one-out` | الشاذ من أربعة | `text` | `RYO` (E) | **active** | أُوقف `work` فقط؛ مصير مؤكّد بنهاية الأنمي الكامل |
| 10 | `rank-or-tier` | الرتبة أو الدرجة | `text` | `combo` (E), `RYO` (E) | **active** | قيادات مثبّتة بالحقبة وترتيب العشرة الأوائل بالكتيبة 104 |
| 11 | `first-appearance-order` | أيهم ظهر أولًا | `text` | `RYO` (E) | **active** | أُعيدت كتابتها لـ 4 خيارات متنافية (D-043) بلا ظلال |
| 12 | `character-frame` | مين هذي الشخصية؟ | `image` | `bomb` (E), `combo` (G) | **active** | مقفلة على `"مين هذي الشخصية؟"` + 6 حواجز `unpicturable` |
| 13 | `scene-recall` | وش هذا المشهد؟ | `image` | `bomb` (E), `combo` (G) | **paused** | صيغة عامة غير صالحة للقنبلة؛ استُعيض عنها بـ `aot-visual-icon` |
| 14 | `card-quote` | بطاقة الجملة | `composed-visual` | `bomb` (E), `combo` (E) | **paused** | لا يوجد لها composer في المحرك، وموقوفة للقنبلة |
| 15 | `card-technique` | بطاقة التقنية | `composed-visual` | `bomb` (E), `combo` (E) | **paused** | لا يوجد لها composer في المحرك، وموقوفة للقنبلة |
| 16 | `card-epithet` | بطاقة اللقب | `composed-visual` | `bomb` (E), `combo` (E) | **paused** | لا يوجد لها composer في المحرك، وموقوفة للقنبلة |
| 17 | `character-age` | عمر الشخصية | `text` | `closest` (E) | **paused** | تريفيا ويكي تتغيّر مع القفزة الزمنية |
| 18 | `count-in-world` | كم عددهم | `text` | `closest` (E) | **paused** | أعداد صغيرة بديهية؛ الأرقام التقديرية نُقلت إلى `anime-estimation` |
| 19 | `power-number` | رقم من العالم | `text` | `closest` (E) | **paused** | لا يوجد نظام أرقام قوة في هجوم العمالقة |
| 20 | `size-or-height` | الحجم أو الطول | `text` | `closest` (E) | **paused** | أطوال البشر ضعيفة؛ أطوال العمالقة في `titan-size` (D-114) |
| 21 | `release-year` | سنة الصدور | `text` | `closest` (E) | **paused** | تواريخ بث ضعيفة ونطاق محدود (2013–2023) |
| 22 | `order-position` | موضعه في التسلسل | `position-estimation` | `closest` (E) | **active** | `between-anchors` عبر 22 محطة كنسية (845 ← السماء والأرض) |
| 23 | `titan-form-owner` | شكل العملاق وصاحبه | `text` | `combo` (E), `RYO` (E) | **active** | حاملو العمالقة التسعة + تثبيت سلاسل التوارث |
| 24 | `corps-member` | الانتماء للفيلق | `text` | `combo` (E), `RYO` (E) | **active** (`pausedFor: combo`) | فيالق باراديس العسكرية والوحدات الميدانية (D-114) |
| 25 | `wall-order` | ترتيب الأسوار | `text` | `closest` (E) | **paused** | قائمة صغيرة جدًا (3 أسوار فقط)؛ أبعادها في `anime-estimation` |
| 26 | `titan-size` | حجم العملاق | `text` | `closest` (E) | **active** | `numeric-references` بالأمتار (4م–120م)؛ أُوقف `shortest` |
| 27 | `anime-estimation` | تقديرات من عالم الأنمي | `text` | `closest` (E) | **active** | `numeric-references` (أبعاد الأسوار، المدد، المعارك، المواسم) |
| 28 | `character-colour-recall` | تذكّر اللون | `image` | `closest` (E) | **active** | `colour-hue` لألوان مشبّعة فقط (بلا أسود/أبيض/رمادي/بني) |
| 29 | `voice-mimic` | تقليد الصوت | `audio` | `closest` (E) | **active** | `voice-mimic` للصرخات وزئير العمالقة والجمل الأيقونية |
| 30 | `aot-visual-icon` | عمالقة ورموز القصة | `image` | `bomb` (E) | **active** | العمالقة التسعة + شعارات الفيالق + الأدوات والمواقع الأيقونية |

### ملخّص التغطية لكل تحدٍّ (بعد ترقية الكتالوج)

| التحدي | إجمالي العوائل المتوافقة | النشطة | الموقوفة (كليًا أو `pausedFor`) | حالة التوليد |
|---|---:|---:|---:|---|
| **القنبلة (`bomb`)** | 6 | **2** (`character-frame`, `aot-visual-icon`) | 4 | ⬜ جاهز لدفعة `staging` |
| **اقرأ خصمك (`read-your-opponent`)** | 13 | **12** | 1 | ⬜ جاهز لدفعة `staging` |
| **مين أقرب (`closest`)** | 11 | **5** (`order-position`, `titan-size`, `anime-estimation`, `character-colour-recall`, `voice-mimic`) | 6 | ⬜ جاهز لدفعة `staging` |
| **الكومبو (`combo`)** | 16 | **8** (7 نصية + `character-frame` — كلها أسماء شخصيات) | 8 (5 كليًا + 3 `pausedFor`) | ⬜ جاهز لدفعة `staging` مع الإكمال التلقائي |

---

## الدفعات (staging)

| # | التحدي | رقم الدفعة | العوائل | الحالة | التكلفة (ر.س) |
|---|---|---|---|---|---:|
| A | القنبلة (`bomb`) | — | `character-frame`, `aot-visual-icon` | ⬜ لم تُشغّل بعد | `0.0000` |
| B | اقرأ خصمك (`RYO`) | — | 12 عائلة نشطة | ⬜ لم تُشغّل بعد | `0.0000` |
| C | مين أقرب (`closest`) | — | 5 عوائل نشطة | ⬜ لم تُشغّل بعد | `0.0000` |
| D | الكومبو (`combo`) | — | 8 عوائل نشطة (أسماء شخصيات فقط) | ⬜ لم تُشغّل بعد | `0.0000` |

---

## السجل

- **2026-12-06:** ترقية كتالوج `anime.attack-on-titan` إلى المعيار الذهبي (`SCOPE.md` + `KNOWLEDGE.md` — 30 عائلة: 19 نشطة، 11 موقوفة كليًا، 3 موقوفة للكومبو فقط، 4 فروع فردية موقوفة) وإنشاء ملف `STATUS.md` بحالة `🚧 IN PROGRESS` بعد التحقق من JSON وتكافؤ الجداول واختبارات الكتالوج.
