# STATUS — anime / demon-slayer

- **الفرع:** `close_anime_world_scope`
- **المعرّف الكنسي:** `anime.demon-slayer`
- **المهمة:** ترقية وتنظيف كتالوج سكوب `demon-slayer` (قاتل الشياطين / Kimetsu no Yaiba) لمطابقة معيار `one-piece` الذهبي قبل تشغيل دفعات `staging`.
- **الحالة الحالية:** 🚧 **IN PROGRESS** — اكتمل تنظيف وترقية `SCOPE.md` و`KNOWLEDGE.md` (29 عائلة مع التحقق من صحة JSON وتطابق القوائم 100%)، بانتظار تشغيل ومراجعة دفعات `staging`.

---

## ملخّص تنظيف الكتالوج وحواجز الجودة

قرارات مطبّقة:
- **`D-110` (حاجز الحرق الصارم — ممنوع مانجا القلعة اللانهائية!):** الاستمرارية الكنسيّة لأنمي Ufotable التلفزيوني حتى **آرك تدريب الهاشيرا (الموسم الرابع، 2024)** فقط — تشمل المواسم 1–4 (العزيمة الثابتة، قطار موغين، حي الترفيه، قرية صانعي السيوف، تدريب الهاشيرا). حُذف ومنع تمامًا أي حرق غير مقتبس من آرك القلعة اللانهائية أو شروق الشمس (لا معارك أو ماضي غير مقتبس للأقمار العليا 1/2/3، لا تنفس القمر، لا كايغاكو كقمر علوي سادس، لا وفيات هاشيرا غير مقتبسة، لا علامات هاشيرا أو عالم شفاف خارج تانجيرو ومويتشيرو وميتسوري).
- **`D-114` (فصل الاختصاصات ومنع التكرار):** فصل `nichirin-blade` (#26) لسيوف النيتشيرين عن `weapon-or-relic` (#4) للأقنعة والأدوات وأسلحة الشياطين (إيقاف variant `blade`)؛ فصل `rank-or-tier` (#10) لرتب الفيلق العشر والتسوغوكو والكاكوشي عن `hashira-rank` (#24) و`demon-moon-rank` (#25).
- **`D-043` (اقرأ خصمك — 4 خيارات متنافية):** إعادة كتابة `first-appearance-order` إلى «أيهم ظهر أولًا» بأربعة خيارات متباعدة بدل خيارين، مع فروع `characters` / `powers` / `arcs` / `enemies`.
- **جاهزية الكومبو للإكمال التلقائي (`Character Autocomplete`):** كل العوائل الـ 10 النشطة في `combo` مضبوطة لتنتج **اسم شخصية نظيفًا فقط**؛ تم تعيين `combo: "DO_NOT_FORCE"` للعوائل التي تكون إجابتها اسم فصيل أو جزء اسم أو رتبة (`faction-member`، `name-fragment`، `rank-or-tier`).
- **حواجز الصور للقنبلة (`bomb`):** قفل `character-frame` على `"prompt": "مين هذي الشخصية؟"` للشخصيات والهاشيرا والأقمار والأقنعة والهاوري والسيوف الظاهرة في الأنمي، مع حظر `cosplay`, `fanart`, `manga-panel`, `action-figure`, `stage-play`, `poster-text` في `pictureSubject.unpicturable` وإيقاف `scene-recall` وبطاقات `card-*`.
- **ترقيات وإضافات `closest` (4 عوائل نشطة):**
  - `order-position` (`modality: "position-estimation"`, `closestSliderMode: "between-anchors"` على خط القصة الموثّق بـ 22 محطة من مأساة عائلة كامادو حتى نهاية الموسم 4).
  - `anime-estimation` (**جديدة #27**، `closestSliderMode: "numeric-references"` بمرساتين مرجعيتين لحلقات الأقواس المكتملة وأرقام القصة الرسمية وحركات التنفس ومقاييس الـ Fanbook الموثّقة).
  - `character-colour-recall` (**جديدة #28**، `modality: "image"`, `evidenceType: "image"`, `closestSliderMode: "colour-hue"` للألوان المشبّعة المميّزة — ممنوع الأسود/الأبيض/الرمادي/البني).
  - `voice-mimic` (**جديدة #29**، `modality: "audio"`, `evidenceType: "audio"`, `closestSliderMode: "voice-mimic"` لأشهر صرخات التنفس والجمل الأيقونية).

- **العوائل الموقوفة عالميًا (10 عوائل):** `character-to-work`, `scene-recall`, `card-quote`, `card-technique`, `card-epithet`, `character-age`, `count-in-world`, `power-number`, `size-or-height`, `release-year`.
- **الفروع الفردية الموقوفة (4 variants):**
  - `technique-owner` / `shared` (فخ تعدد الإجابات الصحيحة)
  - `weapon-or-relic` / `blade` (D-114: سيوف النيتشيرين في `nichirin-blade`)
  - `faction-member` / `crew` (لا يوجد نظام أطقم في قاتل الشياطين)
  - `odd-one-out` / `work` (سكوب عمل واحد)

---

## العوائل الـ29 (من `ai/.opencode/skills/worlds/anime/scopes/demon-slayer/KNOWLEDGE.md`)

| # | العائلة (`familyKey`) | الاسم | `modality` | التحديات (`EXCELLENT` / `GOOD`) | الحالة | ملاحظة |
|---:|---|---|---|---|---|---|
| 1 | `epithet-to-character` | اللقب للشخصية | `text` | `combo` (E), `RYO` (E) | **active** | ألقاب شخصية (غير ألقاب الهاشيرا) · جواب اسم شخصية |
| 2 | `technique-owner` | صاحب التقنية | `text` | `combo` (E), `RYO` (E) | **active** | فنون الدم والهجمات الحصرية · أُوقف `shared` · جواب اسم شخصية |
| 3 | `quote-speaker` | من قال هذي الجملة | `text` | `combo` (E), `RYO` (E) | **active** | جمل أيقونية من المواسم 1–4 · جواب اسم شخصية |
| 4 | `weapon-or-relic` | السلاح وصاحبه | `text` | `combo` (E), `RYO` (E) | **active** | الأقنعة والأدوات وأسلحة الشياطين · أُوقف `blade` (D-114) |
| 5 | `mentor-student` | من علّم من | `text` | `combo` (G), `RYO` (E) | **active** | المعلّمون والتلاميذ ووارثو الأساليب · جواب اسم شخصية |
| 6 | `faction-member` | الانتماء | `text` | `RYO` (E) | **active** | `combo: DO_NOT_FORCE` (الجواب جهة/عائلة) · أُوقف `crew` |
| 7 | `name-fragment` | إكمال الاسم | `text` | `RYO` (E) | **active** | `combo: DO_NOT_FORCE` (الجواب جزء اسم وليس اسمًا كاملًا) |
| 8 | `character-to-work` | الشخصية لأي عمل | `text` | `combo` (E), `RYO` (E) | **paused** | لا معنى لها داخل سكوب عمل واحد |
| 9 | `odd-one-out` | الشاذ من أربعة | `text` | `RYO` (E) | **active** | أُوقف `work` · منع وفيات وعلامات المانجا |
| 10 | `rank-or-tier` | الرتبة أو الدرجة | `text` | `RYO` (E) | **active** | رتب الفيلق (ميزونوتو–كينوي، تسوغوكو، كاكوشي) · `combo: DO_NOT_FORCE` |
| 11 | `first-appearance-order` | أيهم ظهر أولًا | `text` | `RYO` (E) | **active** | أُعيدت كتابتها لـ 4 خيارات متنافية (D-043) |
| 12 | `character-frame` | مين هذي الشخصية؟ | `image` | `bomb` (E), `combo` (G) | **active** | مقفلة على `"مين هذي الشخصية؟"` + حظر 6 فئات بصرية في `unpicturable` |
| 13 | `scene-recall` | وش هذا المشهد؟ | `image` | `bomb` (E), `combo` (G) | **paused** | عائلة مشاهد عامة/تجريدية غير مناسبة للقنبلة |
| 14 | `card-quote` | بطاقة الجملة | `composed-visual` | `bomb` (E), `combo` (E) | **paused** | لا يوجد لها composer في المحرك |
| 15 | `card-technique` | بطاقة التقنية | `composed-visual` | `bomb` (E), `combo` (E) | **paused** | لا يوجد لها composer في المحرك |
| 16 | `card-epithet` | بطاقة اللقب | `composed-visual` | `bomb` (E), `combo` (E) | **paused** | لا يوجد لها composer في المحرك |
| 17 | `character-age` | عمر الشخصية | `text` | `closest` (E) | **paused** | تريفيا منفردة ضعيفة؛ الأعمار الموثّقة بمرجعين في `anime-estimation` |
| 18 | `count-in-world` | كم عددهم | `text` | `closest` (E) | **paused** | أعداد صغيرة بلا مراجع؛ التقديرات الكمية في `anime-estimation` |
| 19 | `power-number` | رقم من العالم | `text` | `closest` (E) | **paused** | لا يوجد نظام أرقام قوة مستمر في قاتل الشياطين |
| 20 | `size-or-height` | الحجم أو الطول | `text` | `closest` (E) | **paused** | أطوال منفردة ضعيفة؛ المقارنات الرسمية بمرجعين في `anime-estimation` |
| 21 | `release-year` | سنة الصدور | `text` | `closest` (E) | **paused** | نطاق البث ضيّق جدًا (2019–2024) |
| 22 | `order-position` | موضعه في التسلسل | `position-estimation` | `closest` (E) | **active** | `between-anchors` على خط قصة من 22 محطة (S1–S4) |
| 23 | `breathing-style` | أسلوب التنفس | `text` | `combo` (E), `RYO` (E) | **active** | جواب اسم شخصية فقط · ممنوع تنفس القمر (D-110) |
| 24 | `hashira-rank` | رتبة الهاشيرا | `text` | `combo` (E), `RYO` (E) | **active** | الهاشيرا الـ 9 والسابقون · العلامة لـ تانجيرو/مويتشيرو/ميتسوري فقط |
| 25 | `demon-moon-rank` | أقمار الشياطين | `text` | `combo` (E), `RYO` (E) | **active** | الأقمار في المواسم 1–4 فقط · ممنوع كايغاكو وحرق القلعة اللانهائية |
| 26 | `nichirin-blade` | سيف النيتشيرين | `text` | `combo` (E), `RYO` (E) | **active** | ألوان وتصاميم ومقابض سيوف النيتشيرين · جواب اسم شخصية |
| 27 | `anime-estimation` | تقديرات من عالم الأنمي | `text` | `closest` (E) | **active** | `numeric-references` بمرساتين مرجعيتين لأرقام وحلقات ومقاييس موثّقة |
| 28 | `character-colour-recall` | تذكّر اللون | `image` | `closest` (E) | **active** | `colour-hue` للألوان المشبّعة (هاوري، كيمونو، شعر، خيزران، جواهر) |
| 29 | `voice-mimic` | تقليد الصوت | `audio` | `closest` (E) | **active** | `voice-mimic` لصرخات التنفس والجمل الأيقونية في المواسم 1–4 |

### ملخّص التغطية لكل تحدٍّ (بعد ترقية الكتالوج)

| التحدي | إجمالي العوائل (`E`/`G`) | النشطة | الموقوفة | حالة التوليد |
|---|---:|---:|---:|---|
| **القنبلة (`bomb`)** | 5 | **1** (`character-frame`) | 4 | ⬜ جاهز لدفعة `staging` |
| **اقرأ خصمك (`read-your-opponent`)** | 15 | **14** | 1 | ⬜ جاهز لدفعة `staging` |
| **مين أقرب (`closest`)** | 9 | **4** (`order-position`, `anime-estimation`, `character-colour-recall`, `voice-mimic`) | 5 | ⬜ جاهز لدفعة `staging` |
| **الكومبو (`combo`)** | 15 | **10** (9 نصية + `character-frame` — 100% أسماء شخصيات) | 5 | ⬜ جاهز بعد `Autocomplete` |

---

## السجل

- **2026-12-06:** ترقية كتالوج `anime.demon-slayer` إلى المعيار الذهبي (`SCOPE.md` + `KNOWLEDGE.md` + `STATUS.md`): تثبيت حاجز `D-110` عند نهاية آرك تدريب الهاشيرا (S4)، إزالة حرق المانجا من الملف القديم، حظر 6 فئات بصرية في `unpicturable`، إعادة كتابة `first-appearance-order` لـ 4 خيارات، تنقية جميع عوائل `combo` لإنتاج أسماء شخصيات فقط، وإضافة `anime-estimation` و`character-colour-recall` و`voice-mimic`.
