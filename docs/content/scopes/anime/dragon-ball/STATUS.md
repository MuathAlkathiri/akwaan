# STATUS — anime / dragon-ball

- **المعرّف الكنسي:** `anime.dragon-ball`
- **المهمة:** ترقية وتنظيف كتالوج سكوب `dragon-ball` إلى المعيار الذهبي المطابق لـ `one-piece` قبل تشغيل ومراجعة دفعات `staging`.
- **الحالة الحالية:** 🚧 **IN PROGRESS** — اكتملت ترقية الكتالوج (`SCOPE.md` + `KNOWLEDGE.md`) والتحقق البنيوي والتطابق الكامل؛ بانتظار تشغيل ومراجعة دفعات `staging` الحيّة.
- **الإنفاق الإجمالي على staging حتى الآن:** **`0.0000 ر.س`** (لم تُشغّل دفعات بعد).

---

## ملخّص ترقية الكتالوج وحواجز الجودة

قرارات وحواجز مطبّقة:
- **`D-110` (حدّ الأنمي الكانوني):** استمرارية أنمي Toei TV الكانوني لـ *Dragon Ball* + *Dragon Ball Z* + *Dragon Ball Super* (حتى نهاية بطولة الأكوان، الحلقة 131) + الفيلمان الكانونيان *DBS: Broly* و*DBS: Super Hero*. **حظر تام** لـ *Dragon Ball GT* (لا سوبر سايان 4 ولا بيبي ولا شينرون الظل)، ولأفلام Z غير الكانونية (كولر، جانيمبا، برولي Z، بوجاك، تورليس)، ولأقواس مانجا سوبر غير المقتبسة (مورو، غرانولا، غاس، بلاك فريزا، ألترا إيغو)، وللفيلر.
- **الحفاظ الكامل على المفاتيح السابقة (26 مفتاحًا أصليًا محفوظة + 4 عوائل جديدة = 30 عائلة):** لا حذف لأي `familyKey`؛ إيقاف العوائل الضعيفة أو المكررة أو غير القابلة للتصوير عبر `status: "paused"` أو `pausedFor`.
- **القنبلة (`bomb`):**
  - `pictureSubject` مضبوط على `realm: "in-anime"` و`fandomWiki: "dragonball"` مع `unpicturable` يحظر الكوسبلاي واللايف أكشن (*Dragonball Evolution*) والمجسمات والدمى والفان آرت وصفحات المانجا والبوسترات/الأغلفة النصية وبطاقات وواجهات الألعاب (*Dokkan Battle*, *DB Legends*, *DB Heroes*, *Xenoverse*).
  - إبقاء العوائل القابلة للتعرّف البصري الفوري فقط نشطة (`character-frame` للشخصيات والتحوّلات الأيقونية + `iconic-item-or-place` للأدوات والأماكن الأيقونية مثل رادار الكرات، حبة السينزو، العصا السحرية، السكاوتر، بيت كامي، غرفة الروح والزمان، كوكب ناميك)، وإيقاف `scene-recall` وبطاقات `card-*`.
- **اقرأ خصمك (`read-your-opponent`):**
  - صياغة سعودية طبيعية (D-001 / D-124) وأوصاف وفروع محددة من عالم دراغون بول.
  - إعادة كتابة `first-appearance-order` إلى **4 خيارات متنافية** (`أيهم ظهر أولًا`، D-043).
  - إيقاف `technique-owner/shared` و`odd-one-out/work` منعًا لتعدد الإجابات الصحيحة.
- **مين أقرب (`closest`):**
  - `order-position` (`modality: "position-estimation"`, `closestSliderMode: "between-anchors"`): مبني على خط زمني كانوني من **24 محطة رئيسية** (من لقاء غوكو الصغير وبولما والبطولة الـ 21 حتى بطولة الأكوان و*Broly* و*Super Hero* — بدون قوائم 1..7 وبدون أشهر ميلاد).
  - `anime-estimation` (**جديدة #27**، `closestSliderMode: "numeric-references"`): أرقام تقديرية مكتملة ≥ 15 بمراجع طرفية واضحة (حلقات DB 153 / DBZ 291 / DBS 131، الجاذبية 100G/300G، بطولات التينكايتشي 21–28، 80 مقاتلًا و48 دقيقة في بطولة الأكوان، 365 يومًا في غرفة الروح والزمان، مليون كم لطريق الأفعى — مع تجنّب أرقام القوة المتناقضة بعد فريزا وإيقاف `power-scale` و`power-number`).
  - `character-colour-recall` (**جديدة #28**، `modality: "image"`, `evidenceType: "image"`, `closestSliderMode: "colour-hue"`): أجزاء ملونة مشبّعة فقط (بدلة غوكو البرتقالية، بدلة فيجيتا الزرقاء، بشرة بيكولو الخضراء ورداؤه البنفسجي، شعر بولما الفيروزي، شعر SSJ God الأحمر وSSJ Blue السماوي، تاج فريزا البنفسجي، رداء غوهان البنفسجي/الأخضر — حظر الأسود والأبيض والرمادي والبني).
  - `voice-mimic` (**جديدة #29**، `modality: "audio"`, `evidenceType: "audio"`, `closestSliderMode: "voice-mimic"`): صرخات وضحكات ونداءات أيقونية (`كاميهاميها!`, `غاليك غان!`, `فاينل فلاش!`, `ماكانكوسابو!`, ضحكة فريزا `أوهوهوهو!`, `كاكاروت!`, `كايوكن!`, `غينكي داما!`, `فيوجن... ها!`).
- **الكومبو (`combo` — جاهز للإكمال التلقائي لأسماء الشخصيات):**
  - جميع العوائل التسع النشطة في `combo` تُنتج حصرًا **اسم شخصية واحدًا نظيفًا** مناسبًا للإكمال التلقائي من `الإجابات البديلة`.
  - ضبط `combo: "DO_NOT_FORCE"` على `faction-member` و`name-fragment` و`iconic-item-or-place`، وإيقاف `fusion-pair/method` و`fusion-pair/failed` بـ `pausedFor: ["combo"]`.

---

## العوائل الـ 30 (من `ai/.opencode/skills/worlds/anime/scopes/dragon-ball/KNOWLEDGE.md`)

| # | العائلة (`familyKey`) | الاسم | `modality` | التحديات (`EXCELLENT` / `GOOD`) | الحالة | ملاحظة |
|---:|---|---|---|---|---|---|
| 1 | `epithet-to-character` | اللقب للشخصية | `text` | `combo` (E), `RYO` (E) | **active** | جواب اسم شخصية واحد؛ ألقاب كانونية بـ 4 خيارات متكافئة |
| 2 | `technique-owner` | صاحب التقنية | `text` | `combo` (E), `RYO` (E) | **active** | أُوقف `shared` فقط (فخ التقنيات المشتركة كالكاميهاميها) |
| 3 | `quote-speaker` | من قال هذي الجملة | `text` | `combo` (E), `RYO` (E) | **active** | جمل أيقونية حصرية لقائل واحد |
| 4 | `weapon-or-relic` | السلاح وصاحبه | `text` | `combo` (E), `RYO` (E) | **active** | السؤال يطلب اسم الشخصية (المالك/المخترع/الوارث) |
| 5 | `mentor-student` | من علّم من | `text` | `combo` (G), `RYO` (E) | **active** | سلسلة معلّمي وتلاميذ دراغون بول الكانونية |
| 6 | `faction-member` | الانتماء | `text` | `RYO` (E) | **active** | `combo: DO_NOT_FORCE` (الجواب غالبًا تنظيم أو كون) |
| 7 | `name-fragment` | إكمال الاسم | `text` | `RYO` (E) | **active** | `combo: DO_NOT_FORCE` (مقاطع/أسماء أصلية مثل سون/لازولي/لابيس) |
| 8 | `character-to-work` | الشخصية لأي عمل | `text` | `combo` (E), `RYO` (E) | **paused** | سكوب عمل واحد (`anime.dragon-ball`) |
| 9 | `odd-one-out` | الشاذ من أربعة | `text` | `RYO` (E) | **active** | أُوقف `work` فقط؛ منع الوفيات القابلة للإحياء بلا تحديد |
| 10 | `rank-or-tier` | الرتبة أو الدرجة | `text` | `combo` (E), `RYO` (E) | **active** | بصياغة «من الشخصية…؟» لآلهة الدمار والملائكة والكايوشين والقادة |
| 11 | `first-appearance-order` | أيهم ظهر أولًا | `text` | `RYO` (E) | **active** | أُعيدت كتابتها لـ 4 خيارات متنافية (D-043) بلا فيلر |
| 12 | `character-frame` | مين هذي الشخصية؟ | `image` | `bomb` (E), `combo` (G) | **active** | مقفلة على `"مين هذي الشخصية؟"` للشخصيات والتحوّلات الأيقونية |
| 13 | `scene-recall` | وش هذا المشهد؟ | `image` | `bomb` (E), `combo` (G) | **paused** | صيغة مشهد مجرّد تفشل في القنبلة؛ بديلها `iconic-item-or-place` |
| 14 | `card-quote` | بطاقة الجملة | `composed-visual` | `bomb` (E), `combo` (E) | **paused** | لا يوجد لها composer في المحرك |
| 15 | `card-technique` | بطاقة التقنية | `composed-visual` | `bomb` (E), `combo` (E) | **paused** | لا يوجد لها composer في المحرك |
| 16 | `card-epithet` | بطاقة اللقب | `composed-visual` | `bomb` (E), `combo` (E) | **paused** | لا يوجد لها composer في المحرك |
| 17 | `character-age` | عمر الشخصية | `text` | `closest` (E) | **paused** | الأعمار مضطربة بسبب الإحياء وغرفة الروح والزمان |
| 18 | `count-in-world` | كم عددهم | `text` | `closest` (E) | **paused** | أعداد صغيرة بديهية؛ الأعداد المكتملة ≥ 15 في `anime-estimation` |
| 19 | `power-number` | رقم من العالم | `text` | `closest` (E) | **paused** | أرقام القوة متناقضة بعد فريزا ومكرّرة مع `power-scale` |
| 20 | `size-or-height` | الحجم أو الطول | `text` | `closest` (E) | **paused** | تريفيا كتيّبات ومقاسات غير متسقة في الأنمي |
| 21 | `release-year` | سنة الصدور | `text` | `closest` (E) | **paused** | تواريخ بث ضعيفة ونطاق محدود لعمل واحد |
| 22 | `order-position` | موضعه في التسلسل | `position-estimation` | `closest` (E) | **active** | `between-anchors` على خط الـ 24 محطة الكانونية |
| 23 | `transformation-owner` | التحوّل وصاحبه | `text` | `combo` (E), `RYO` (E) | **active** | تحوّلات كانونية فقط (لا GT ولا مانجا غير مقتبسة) |
| 24 | `power-scale` | مقياس القوة | `text` | `closest` (E) | **paused** | أرقام قارئ القوة توقفت بعد فريزا وتتناقض بعدها |
| 25 | `saga-order` | ترتيب الساغا | `text` | `closest` (E) | **paused** | مكرّرة مع `order-position` وتقع في قوائم 1..7 القصيرة |
| 26 | `fusion-pair` | الاندماج | `text` | `combo` (E), `RYO` (E) | **active** | `method` و`failed` بـ `pausedFor: ["combo"]` لإبقاء الكومبو أسماء شخصيات فقط |
| 27 | `anime-estimation` | تقديرات من عالم الأنمي | `text` | `closest` (E) | **active** | **جديدة** — `numeric-references` لأرقام كانونية مكتملة ≥ 15 بلا أرقام قوة بعد فريزا |
| 28 | `character-colour-recall` | تذكّر اللون | `image` | `closest` (E) | **active** | **جديدة** — `colour-hue` لأجزاء ملونة مشبّعة فقط (لا أسود/أبيض/رمادي/بني) |
| 29 | `voice-mimic` | تقليد الصوت | `audio` | `closest` (E) | **active** | **جديدة** — `voice-mimic` لصرخات الهجمات والضحكات والنداءات الأيقونية |
| 30 | `iconic-item-or-place` | الأداة أو المكان | `image` | `bomb` (E) | **active** | **جديدة** — أدوات وأماكن أيقونية للقنبلة (`combo: DO_NOT_FORCE`) |

### ملخّص التغطية لكل تحدٍّ (بعد الترقية)

| التحدي | إجمالي العوائل (`E`/`G`) | النشطة | الموقوفة | حالة التوليد |
|---|---:|---:|---:|---|
| **القنبلة (`bomb`)** | 6 | **2** (`character-frame`, `iconic-item-or-place`) | 4 | 🚧 جاهز لدفعة `staging` |
| **اقرأ خصمك (`read-your-opponent`)** | 13 | **12** | 1 (`character-to-work`) | 🚧 جاهز لدفعة `staging` |
| **مين أقرب (`closest`)** | 11 | **4** (`order-position`, `anime-estimation`, `character-colour-recall`, `voice-mimic`) | 7 | 🚧 جاهز لدفعة `staging` |
| **الكومبو (`combo`)** | 14 | **9** (8 نصية + `character-frame` — 100% أسماء شخصيات) | 5 (+2 فروع بـ `pausedFor`) | 🚧 جاهز للإكمال التلقائي للشخصيات |

---

## الدفعات (staging)

| # | التحدي | رقم الدفعة | العوائل | الحالة | التكلفة (ر.س) |
|---|---|---|---|---|---:|
| A | القنبلة (`bomb`) | — | `character-frame`, `iconic-item-or-place` | ⬜ بانتظار التشغيل على `staging` | `0.0000` |
| B | اقرأ خصمك (`RYO`) | — | 12 عائلة نشطة | ⬜ بانتظار التشغيل على `staging` | `0.0000` |
| C | مين أقرب (`closest`) | — | 4 عوائل نشطة | ⬜ بانتظار التشغيل على `staging` | `0.0000` |
| D | الكومبو (`combo`) | — | 9 عوائل نشطة (أسماء شخصيات) | ⬜ بانتظار التشغيل على `staging` | `0.0000` |

---

## السجل

- **2026-12-06:** ترقية وتنظيف كتالوج `anime.dragon-ball` (`SCOPE.md` و`KNOWLEDGE.md`) ليتطابق مع معيار `one-piece` الذهبي، وتطبيق حدود `D-110` الصارمة، وتجهيز `bomb` و`RYO` و`closest` (بما فيها `anime-estimation` و`character-colour-recall` و`voice-mimic`) و`combo` بإجابات أسماء شخصيات 100%، والتحقق من صحة JSON وتطابق الجداول دون أي انحراف.
