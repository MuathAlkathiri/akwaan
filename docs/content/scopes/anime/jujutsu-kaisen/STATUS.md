# STATUS — anime / jujutsu-kaisen

- **المعرّف الكنسي:** `anime.jujutsu-kaisen`
- **المهمة:** ترقية وتنظيف كتالوج سكوب `jujutsu-kaisen` لمعيار الجودة الذهبي المطابق لـ `one-piece` تمهيدًا لتشغيل ومراجعة دفعات `staging`.
- **الحالة الحالية:** 🚧 **IN PROGRESS** — اكتملت ترقية `SCOPE.md` و`KNOWLEDGE.md` وتوثيق حواجز D-110 والكتالوج المهيكَل (30 عائلة)؛ جاهز لتشغيل أول دفعات `staging` (`bomb` / `read-your-opponent` / `closest` / `combo`).
- **الإنفاق الإجمالي على staging حتى الآن:** **`0.0000 ر.س`** (لم تُشغّل دفعات بعد).

---

## ملخّص تنظيف الكتالوج وحواجز الجودة

قرارات مطبّقة:
- **`D-110` (حدّ الأنمي المقتبس — ممنوع حرق المانجا تمامًا):** يغطي السكوب فقط **الموسم الأول (24 حلقة) + فيلم *Jujutsu Kaisen 0* + الموسم الثاني (آرك الماضي وحادثة شيبويا، 23 حلقة، 2023)**. حظر تام لكل محتوى المانجا بعد الحلقة 47 (لا لعبة إقصائية Culling Game، لا معركة شينجوكو، لا كاشيمو أو هاكاري أو هيغوروما أو تاكابا أو أنجيل أو ناويا أو الاسم المانجي غير المقتبس أو قتال غوجو ضد سوكونا أو أي وفيات/كشوفات غير مقتبسة).
- **`D-114` (منع تداخل العوائل):** فصل `technique-owner` (الهجمات والضربات المسمّاة) عن `cursed-technique-owner` (التقنيات الملعونة الفطرية/الموروثة)، وفصل `weapon-or-relic` (الأسلحة والأغراض الشخصية) عن `cursed-tool` (الأدوات الملعونة المصنّفة بأسمائها)، وفصل `rank-or-tier` (رتب ومناصب السحرة) عن `curse-grade` (درجات الأرواح والأغراض الملعونة).
- **`D-043` (4 خيارات متقاربة في RYO):** إعادة كتابة `first-appearance-order` إلى «أيهم ظهر أولًا» بـ 4 خيارات متنافية تمامًا بدل خيارين، مع ضبط التفرقة بين الترتيب الزمني للقصة وترتيب العرض.
- **جاهزية الكومبو (`combo` — Character Autocomplete Ready):** كل عائلة نشطة لـ `combo` (9 عوائل) تُنتج حتمًا **اسم شخصية نظيفًا** (أو روحًا ملعونة/شيكيغامي باسمها). أُوقفت 4 عوائل لـ `combo` فقط عبر `pausedFor: ["combo"]` (`faction-member`, `name-fragment`, `rank-or-tier`, `curse-grade`)، و`cursed-object-frame` مضبوطة `DO_NOT_FORCE` لـ `combo`.
- **حواجز الصور للقنبلة (`bomb`):** ضبط `pictureSubject` (`realm: "in-anime"`, `fandomWiki: "jujutsu-kaisen"`) مع قائمة `unpicturable` تحظر `cosplay`, `fanart`, `manga-panel`, `action-figure`, `poster-cover-text`. العوائل النشطة للقنبلة هي فقط المرئية بالعين المجردة: `character-frame` (بما يشمل السحرة والأرواح الملعونة والشيكيغامي مثل ماهيتو/جوغو/هانامي/داغون/ريكا/ماهاراغا) و`cursed-object-frame` (الأدوات والأغراض الملعونة الأيقونية مثل إصبع سوكونا/عالم السجن/رمح السماء المعكوس/السحابة اللعوبة/قاتل الشياطين).
- **ترقيات وإضافات `closest` (4 عوائل نشطة):**
  - `order-position` (`modality: "position-estimation"`, `closestSliderMode: "between-anchors"`, 24 محطة كنسية من آرك الماضي/JJK 0/ابتلاع أول إصبع حتى نهاية شيبويا).
  - `anime-estimation` (**جديدة #28**, `closestSliderMode: "numeric-references"`, مراجع رقمية واضحة: أصابع سوكونا، حلقات S1/S2، مقاييس شيبويا/JJK 0، أطوال وأعمار 2018 الكنسية).
  - `character-colour-recall` (**جديدة #29**, `modality: "image"`, `evidenceType: "image"`, `closestSliderMode: "colour-hue"`, أجزاء زاهية مشبّعة فقط — حظر الأسود/الأبيض/الرمادي/البني).
  - `voice-mimic` (**جديدة #30**, `modality: "audio"`, `evidenceType: "audio"`, `closestSliderMode: "voice-mimic"`, صرخات توسيع المجال والجمل والضحكات الأيقونية من S1/JJK0/S2).

- **العوائل الموقوفة كليًا (10 عوائل):** `character-to-work`, `scene-recall`, `card-quote`, `card-technique`, `card-epithet`, `character-age`, `count-in-world`, `power-number`, `size-or-height`, `release-year`.
- **العوائل الموقوفة للكومبو فقط (`pausedFor: ["combo"]`, 4 عوائل):** `faction-member`, `name-fragment`, `rank-or-tier`, `curse-grade`.
- **الفروع الفردية الموقوفة (3 variants):**
  - `technique-owner` / `shared` (فخ تعدد الإجابات الصحيحة في التقنيات المشتركة)
  - `odd-one-out` / `work` (سكوب عمل واحد)
  - `cursed-technique-owner` / `copied` (ظهور وحيد في JJK 0 وخطر حرق اللعبة الإقصائية)

---

## العوائل الـ30 (من `ai/.opencode/skills/worlds/anime/scopes/jujutsu-kaisen/KNOWLEDGE.md`)

| # | العائلة (`familyKey`) | الاسم | `modality` | التحديات (`EXCELLENT` / `GOOD`) | الحالة | ملاحظة |
|---:|---|---|---|---|---|---|
| 1 | `epithet-to-character` | اللقب للشخصية | `text` | `combo` (E), `RYO` (E) | **active** | ألقاب S1/JJK0/S2؛ الجواب اسم شخصية نظيف |
| 2 | `technique-owner` | صاحب التقنية | `text` | `combo` (E), `RYO` (E) | **active** | هجمات مسمّاة؛ أُوقف `shared` فقط؛ الجواب اسم شخصية |
| 3 | `quote-speaker` | من قال هذي الجملة | `text` | `combo` (E), `RYO` (E) | **active** | جمل أيقونية حصرية لقائل واحد من S1/JJK0/S2 |
| 4 | `weapon-or-relic` | السلاح وصاحبه | `text` | `combo` (E), `RYO` (E) | **active** | أسلحة/أغراض شخصية مفصولة عن `cursed-tool`؛ الجواب اسم شخصية |
| 5 | `mentor-student` | من علّم من | `text` | `combo` (G), `RYO` (E) | **active** | علاقات تدريب وإشراف مباشرة؛ الجواب اسم شخصية |
| 6 | `faction-member` | الانتماء | `text` | `combo` (E), `RYO` (E) | **active** (`pausedFor: combo`) | المدارس/العشائر/فرق شيبويا؛ موقوفة للكومبو |
| 7 | `name-fragment` | إكمال الاسم | `text` | `combo` (E), `RYO` (E) | **active** (`pausedFor: combo`) | أسماء العائلات والأسماء الحركية؛ موقوفة للكومبو |
| 8 | `character-to-work` | الشخصية لأي عمل | `text` | `combo` (E), `RYO` (E) | **paused** | لا معنى لها داخل سكوب عمل واحد |
| 9 | `odd-one-out` | الشاذ من أربعة | `text` | `RYO` (E) | **active** | أُوقف `work` فقط؛ حظر إدراج نوبارا في `fate` |
| 10 | `rank-or-tier` | الرتبة أو الدرجة | `text` | `combo` (E), `RYO` (E) | **active** (`pausedFor: combo`) | رتب ومناصب السحرة مفصولة عن `curse-grade`؛ موقوفة للكومبو |
| 11 | `first-appearance-order` | أيهم ظهر أولًا | `text` | `RYO` (E) | **active** | أُعيدت كتابتها لـ 4 خيارات (D-043) مع فصل ترتيب العرض عن الزمن |
| 12 | `character-frame` | مين هذي الشخصية؟ | `image` | `bomb` (E), `combo` (G) | **active** | مقفلة على `"مين هذي الشخصية؟"` + فرع `cursed-spirit` للأرواح الملعونة والشيكيغامي |
| 13 | `scene-recall` | وش هذا المشهد؟ | `image` | `bomb` (E), `combo` (G) | **paused** | لا تطابق إجابة اسم كيان واحد قصير في القنبلة |
| 14 | `card-quote` | بطاقة الجملة | `composed-visual` | `bomb` (E), `combo` (E) | **paused** | لا يوجد لها composer في المحرك |
| 15 | `card-technique` | بطاقة التقنية | `composed-visual` | `bomb` (E), `combo` (E) | **paused** | لا يوجد لها composer في المحرك |
| 16 | `card-epithet` | بطاقة اللقب | `composed-visual` | `bomb` (E), `combo` (E) | **paused** | لا يوجد لها composer في المحرك |
| 17 | `character-age` | عمر الشخصية | `text` | `closest` (E) | **paused** | الأعمار الكنسية الموثّقة نُقلت لـ `anime-estimation` |
| 18 | `count-in-world` | كم عددهم | `text` | `closest` (E) | **paused** | أعداد صغيرة ضيّقة؛ الأرقام التقديرية في `anime-estimation` |
| 19 | `power-number` | رقم من العالم | `text` | `closest` (E) | **paused** | النظام يعتمد درجات وصفية لا أرقام قوة مستمرة |
| 20 | `size-or-height` | الحجم أو الطول | `text` | `closest` (E) | **paused** | الأطوال الكنسية الموثّقة نُقلت لـ `anime-estimation` |
| 21 | `release-year` | سنة الصدور | `text` | `closest` (E) | **paused** | نطاق ضيّق جدًا (2020–2023) لعمل واحد |
| 22 | `order-position` | موضعه في التسلسل | `position-estimation` | `closest` (E) | **active** | `between-anchors` عبر 24 محطة كنسية (الماضي/JJK0/S1/شيبويا) |
| 23 | `cursed-technique-owner` | التقنية الملعونة | `text` | `combo` (E), `RYO` (E) | **active** | تقنيات فطرية/موروثة؛ أُوقف `copied`؛ الجواب اسم شخصية |
| 24 | `curse-grade` | درجة اللعنة | `text` | `combo` (E), `RYO` (E) | **active** (`pausedFor: combo`) | درجات الأرواح والأغراض الملعونة مفصولة عن `rank-or-tier` |
| 25 | `domain-expansion` | توسيع المجال | `text` | `combo` (E), `RYO` (E) | **active** | مجالات S1/S2 فقط؛ تُصاغ «مين صاحب مجال...؟» (الجواب اسم شخصية) |
| 26 | `cursed-tool` | الأداة الملعونة | `text` | `combo` (E), `RYO` (E) | **active** | أدوات ملعونة مصنّفة مع تثبيت الحقبة؛ الجواب اسم شخصية |
| 27 | `cursed-object-frame` | الأداة أو الغرض الملعون | `image` | `bomb` (E) | **active** | **جديدة** للقنبلة فقط: إصبع سوكونا، عالم السجن، رمح السماء المعكوس، السحابة اللعوبة، قاتل الشياطين |
| 28 | `anime-estimation` | تقديرات من عالم الأنمي | `text` | `closest` (E) | **active** | **جديدة**: `numeric-references` بمرجعين (أصابع سوكونا، الحلقات، أطوال/أعمار 2018، مقاييس شيبويا) |
| 29 | `character-colour-recall` | تذكّر اللون | `image` | `closest` (E) | **active** | **جديدة**: `colour-hue` للأجزاء الزاهية المشبّعة فقط (حظر الأسود/الأبيض/الرمادي/البني) |
| 30 | `voice-mimic` | تقليد الصوت | `audio` | `closest` (E) | **active** | **جديدة**: `voice-mimic` لتوسيع المجالات والصرخات والضحكات الأيقونية من S1/JJK0/S2 |

### ملخّص التغطية لكل تحدٍّ (بعد تنظيف الكتالوج)

| التحدي | إجمالي العوائل (`E`/`G`) | النشطة | الموقوفة | حالة التوليد |
|---|---:|---:|---:|---|
| **القنبلة (`bomb`)** | 6 | **2** (`character-frame`, `cursed-object-frame`) | **4** (`scene-recall`, `card-*`) | ⬜ جاهز لأول دفعة `staging` |
| **اقرأ خصمك (`read-your-opponent`)** | 15 | **14** | **1** (`character-to-work`) | ⬜ جاهز لأول دفعة `staging` |
| **مين أقرب (`closest`)** | 9 | **4** (`order-position`, `anime-estimation`, `character-colour-recall`, `voice-mimic`) | **5** (`character-age`, `count-in-world`, `power-number`, `size-or-height`, `release-year`) | ⬜ جاهز لأول دفعة `staging` |
| **الكومبو (`combo`)** | 18 | **9** (8 نصية + `character-frame` — 100% أسماء شخصيات) | **9** (5 موقوفة كليًا + 4 `pausedFor: combo`) | ⬜ جاهز لتفعيل Autocomplete وتشغيل دفعة `staging` |

---

## الدفعات (staging)

| # | التحدي | رقم الدفعة | العوائل | الحالة | التكلفة (ر.س) |
|---|---|---|---|---|---:|
| A | القنبلة (`bomb`) | — | `character-frame`, `cursed-object-frame` | ⬜ لم تُشغّل بعد | `0.0000` |
| B | اقرأ خصمك (`RYO`) | — | 14 عائلة نشطة | ⬜ لم تُشغّل بعد | `0.0000` |
| C | مين أقرب (`closest`) | — | 4 عوائل نشطة | ⬜ لم تُشغّل بعد | `0.0000` |
| D | الكومبو (`combo`) | — | 9 عوائل نشطة (أسماء شخصيات فقط) | ⬜ لم تُشغّل بعد | `0.0000` |

---

## السجل

- **2026-12-06:** ترقية وتنظيف كتالوج `anime.jujutsu-kaisen` لمعيار `one-piece` الذهبي (`SCOPE.md` + `KNOWLEDGE.md` + `STATUS.md`): تثبيت حدّ D-110 (S1 + JJK 0 + S2 فقط ومنع حرق اللعبة الإقصائية ومعركة شينجوكو)، إضافة `unpicturable` للقنبلة، إضافة `cursed-object-frame` و`anime-estimation` و`character-colour-recall` و`voice-mimic`، إعادة كتابة `first-appearance-order` بـ 4 خيارات، وتنقية `combo` لتنتج كل عائلة نشطة اسم شخصية نظيفًا للإكمال التلقائي.
