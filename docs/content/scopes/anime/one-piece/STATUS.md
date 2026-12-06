# STATUS — anime / one-piece

- **الفرع:** `scope/anime-one-piece`
- **المعرّف الكنسي:** `anime.one-piece` · **معرّف staging (`scopeId` / slug):** `scope-1785880972070`
- **المهمة:** خطة عالم الأنمي (`docs/content/scopes/anime/GEMINI-PLAN.md`) — تنظيف وتجهيز كتالوج سكوب `one-piece` ثم تشغيل ومراجعة دفعات `staging` (بدون `combo` مؤقتًا حتى اكتمال `Autocomplete / Type-to-Pick`).
- **الحالة الحالية:** ✅ **Bomb 10/10 verified · RYO & Closest audited on staging** (مكتمل التنظيف + أول دفعات `staging` لتقييم جودة شغل الـ 3 subagents قبل قرار السوارم).
- **الإنفاق الإجمالي على staging حتى الآن:** **`0.3193 ر.س`** (3 دفعات: `0.1369` + `0.1331` + `0.0493`).

---

## ملخّص تنظيف الكتالوج وحواجز الجودة

قرارات مطبّقة: `D-110` (استمرارية أنمي Toei TV المقتبس حتى حلقات آرك إيغهيد المقتبسة؛ منع تام لأحداث وشخصيات المانجا غير المقتبسة مثل إلباف/لوكي/فرسان الرب، واللايف أكشن، والفيلر، والأفلام غير الكنسيّة)، `D-114` (فصل `crew-member` لأطقم القراصنة عن `faction-member` للبحرية والمنظمات الحكومية/الثورية)، `D-043` (إلزام 4 خيارات متنافية متقاربة في RYO بما فيها إعادة كتابة `first-appearance-order` إلى «أيهم ظهر أولًا»)، `D-001` / `D-124` (صياغة سعودية طبيعية وتهجئة جمهور ون بيس العربية المعتمدة).

- **العوائل الموقوفة (10 عوائل):** `character-to-work`, `scene-recall`, `card-quote`, `card-technique`, `card-epithet`, `character-age`, `count-in-world`, `power-number`, `size-or-height`, `release-year`.
- **الفروع الفردية الموقوفة (4 variants):**
  - `technique-owner` / `shared` (فخ تعدد الإجابات الصحيحة في RYO)
  - `faction-member` / `crew` (D-114: أطقم القراصنة في `crew-member`)
  - `odd-one-out` / `work` (سكوب عمل واحد)
  - `crew-member` / `marine` (D-114: البحرية والمنظمات الحكومية في `faction-member`)
- **ترقيات وإضافات `closest` (3 عوائل نشطة):**
  - `order-position` (`modality: "position-estimation"`, `closestSliderMode: "between-anchors"`، فروع `arc` / `crew-join` / `power-up` / `battle`)
  - `bounty-estimate` (`closestSliderMode: "numeric-references"`، فروع `first-bounty` / `arc-snapshot` / `fixed-legend` / `emperor-commander` بوحدة «مليون بيري» مع تثبيت الحقبة ومنع المكافآت الحية أو التقريب أو تشوبر)
  - `anime-estimation` (**جديدة #27**، `closestSliderMode: "numeric-references"`، فروع `completed-arc-length` / `battle-scale` / `lore-spans` / `pre-timeskip-milestones` للأرقام المكتملة ≥ 15 فقط)
- **حواجز الصور للقنبلة (`character-frame`):**
  - قفل صيغة السؤال في كل الفروع الأربعة على `"prompt": "مين هذي الشخصية؟"`.
  - إضافة `unpicturable` في `pictureSubject` لمنع `wanted-poster` (تطبع اسم الشخصية على الصورة) و`live-action` (نتفليكس خارج الكانون).
  - توسيع `BLOCKED_TITLE_PATTERN` في `fandom-wiki.discovery.ts` لحظر `wanted|bounty|poster|live[_ -]?action|netflix` قبل الفحص البصري.

---

## العوائل الـ27 (من `ai/.opencode/skills/worlds/anime/scopes/one-piece/KNOWLEDGE.md`)

| # | العائلة (`familyKey`) | الاسم | `modality` | التحديات (`EXCELLENT` / `GOOD`) | الحالة | ملاحظة |
|---:|---|---|---|---|---|---|
| 1 | `epithet-to-character` | اللقب للشخصية | `text` | `combo` (E), `RYO` (E) | **active** | ألقاب شهيرة بـ 4 خيارات متكافئة |
| 2 | `technique-owner` | صاحب التقنية | `text` | `combo` (E), `RYO` (E) | **active** | أُوقف variant `shared` فقط (فخ تعدد الإجابات) |
| 3 | `quote-speaker` | من قال هذي الجملة | `text` | `combo` (E), `RYO` (E) | **active** | جمل أيقونية حصرية لقائل واحد |
| 4 | `weapon-or-relic` | السلاح وصاحبه | `text` | `combo` (E), `RYO` (E) | **active** | تثبيت الحقبة للسيوف المنقولة (`إنما`, `شوسوي`, `أمي نو هاباكيري`) |
| 5 | `mentor-student` | من علّم من | `text` | `combo` (G), `RYO` (E) | **active** | تدريب السنتين ومعلّمو الطفولة |
| 6 | `faction-member` | الانتماء | `text` | `combo` (E), `RYO` (E) | **active** | البحرية/CP/الثوري/العائلات؛ أُوقف `crew` (D-114) |
| 7 | `name-fragment` | إكمال الاسم | `text` | `combo` (E), `RYO` (E) | **active** | أسماء العائلات والأدميرالات والأسماء الحركية |
| 8 | `character-to-work` | الشخصية لأي عمل | `text` | `combo` (E), `RYO` (E) | **paused** | لا معنى لها داخل سكوب عمل واحد |
| 9 | `odd-one-out` | الشاذ من أربعة | `text` | `RYO` (E) | **active** | أُوقف `work` فقط؛ منع الوفيات المزيّفة في `fate` |
| 10 | `rank-or-tier` | الرتبة أو الدرجة | `text` | `combo` (E), `RYO` (E) | **active** | يتطلب تثبيت الحقبة (يونكو/تشيبوكاي/بحرية) |
| 11 | `first-appearance-order` | أيهم ظهر أولًا | `text` | `RYO` (E) | **active** | أُعيدت كتابتها لـ 4 خيارات متنافية (D-043) بلا حلقات 1–4 ولا ظلال |
| 12 | `character-frame` | مين هذي الشخصية؟ | `image` | `bomb` (E), `combo` (G) | **active** | مقفلة على `"مين هذي الشخصية؟"` + حظر `wanted-poster` و`live-action` |
| 13 | `scene-recall` | وش هذا المشهد؟ | `image` | `bomb` (E), `combo` (G) | **paused** | 0/7 صالحة في ناروتو؛ تحتاج إعادة تصميم بصيغ كيانات محددة |
| 14 | `card-quote` | بطاقة الجملة | `composed-visual` | `bomb` (E), `combo` (E) | **paused** | لا يوجد لها composer في المحرك |
| 15 | `card-technique` | بطاقة التقنية | `composed-visual` | `bomb` (E), `combo` (E) | **paused** | لا يوجد لها composer في المحرك |
| 16 | `card-epithet` | بطاقة اللقب | `composed-visual` | `bomb` (E), `combo` (E) | **paused** | لا يوجد لها composer في المحرك |
| 17 | `character-age` | عمر الشخصية | `text` | `closest` (E) | **paused** | تريفيا SBS/Databook ضعيفة بلا dataset موثّق |
| 18 | `count-in-world` | كم عددهم | `text` | `closest` (E) | **paused** | أعداد صغيرة/نطاق ضيّق؛ الأعداد الكبيرة نُقلت إلى `anime-estimation` |
| 19 | `power-number` | رقم من العالم | `text` | `closest` (E) | **paused** | لا يوجد نظام أرقام قوة مستمر (المكافآت في `bounty-estimate`) |
| 20 | `size-or-height` | الحجم أو الطول | `text` | `closest` (E) | **paused** | تريفيا SBS ومقاسات غير متسقة في الأنمي |
| 21 | `release-year` | سنة الصدور | `text` | `closest` (E) | **paused** | تواريخ بث ضعيفة ونطاق محدود لعمل واحد |
| 22 | `order-position` | موضعه في التسلسل | `position-estimation` | `closest` (E) | **active** | `between-anchors` على خط رحلة ون بيس (بلا أرقام حلقات) |
| 23 | `devil-fruit-owner` | الفاكهة وصاحبها | `text` | `combo` (E), `RYO` (E) | **active** | تثبيت الفواكه المنقولة + الاستيقاظ المؤكّد في الأنمي فقط |
| 24 | `bounty-estimate` | المكافأة | `text` | `closest` (E) | **active** | `numeric-references` بوحدة «مليون بيري» + حقبة مثبّتة وبلا تقريب |
| 25 | `crew-member` | الطاقم | `text` | `combo` (E), `RYO` (E) | **active** | أطقم القراصنة فقط؛ أُوقف `marine` (D-114) |
| 26 | `haki-or-form` | الهاكي والأشكال | `text` | `combo` (E), `RYO` (E) | **active** | مهارات هاكي متقدمة وأشكال حصرية (بلا أسئلة هاكي عامة) |
| 27 | `anime-estimation` | تقديرات من عالم الأنمي | `text` | `closest` (E) | **active** | `numeric-references` لأرقام مكتملة ≥ 15 (بلا أرقام حية وبلا مكافآت) |

### ملخّص التغطية لكل تحدٍّ (بعد تنظيف الكتالوج)

| التحدي | إجمالي العوائل | النشطة بعد التدقيق | حالة التوليد |
|---|---:|---:|---|
| **القنبلة (`bomb`)** | 5 | **1** (`character-frame`) | جاهز لدفعة `staging` |
| **اقرأ خصمك (`read-your-opponent`)** | 14 | **13** | جاهز لدفعة `staging` |
| **مين أقرب (`closest`)** | 8 | **3** (`order-position`, `bounty-estimate`, `anime-estimation`) | جاهز لدفعة `staging` |
| **الكومبو (`combo`)** | 16 | **12** (11 نصية + `character-frame`) | ⏸️ **مؤجّل حتى اكتمال `Autocomplete`** |

---

## الدفعات (staging)

| # | التحدي | رقم الدفعة | العوائل | الحالة | التكلفة (ر.س) |
|---|---|---|---|---|---:|
| A | القنبلة (`bomb`, 10) | `6b1553f3a5c86bd1e517fda1` | `character-frame` | ✅ **10 / 10 (100%!) جاهز للاعتماد** — صور أنمي أصلية نظيفة (شانكس، لو، إيس، روبين، كاتاكوري، تشوبر، سانجي، كروكودايل، لوفي، زورو)، صفر ملصقات مكافآت/لايف أكشن/كوسبلاي | `0.1369` |
| B | اقرأ خصمك (`RYO`, 20) | `6b155635a5c86bd1e5180d12` | 13 عائلة نشطة | ✅ **7 جاهز للاعتماد** (أبرز النظيف: `#3` غارب، `#5` دوفلامينغو، `#6` الجير الخامس، `#8` لو، `#9` دراكول، `#1` شانكس) · **9/20** ممتازة رُفضت فقط بسبب `RYO_DISTRACTOR_RATIONALE_NAMES_ANSWER` (ذكر `"a"` في `distractorRationale`) · صفر حرق مانجا D-110 | `0.1331` |
| C | مين أقرب (`closest`, 10) | `6b15581ba5c86bd1e518290f` | `order-position` (4) + `anime-estimation` (4) + `bounty-estimate` (2) | ⚠️ فشلت عند التوليد: `PROVIDER_OUTPUT_TOKENS_EXHAUSTED` (`prompt_tokens=56511`, `reasoning_tokens=15000/15000`) — بسبب ضخامة برومبت الـ 27 عائلة واستنفاد توكنات التفكير | `0.0493` |
| D | الكومبو (`combo`) | — | 12 عائلة نشطة | ⬜ جاهز للتشغيل بعد تعبئة `answer-aliases` أو عند الطلب | `0.0000` |

---

## السجل

- **2026-12-05:** إكمال تنظيف وترقية كتالوج `anime.one-piece` عبر 3 subagents متوازية (`PR #293` دُمج في `ba503379` مع إصلاح Fandom و`wanted-poster`/`live-action`).
- **2026-12-06:**
  - دفعة القنبلة `6b1553f3` (`10` أسئلة، `0.1369 ر.س`): **10/10 (100%)** صور أنمي نظيفة ومخزّنة وجاهزة للاعتماد.
  - دفعة اقرأ خصمك `6b155635` (`20` سؤالاً، `0.1331 ر.س`): التزام ممتاز بتثبيت الحقبة والمشتتات المتكافئة وصفر حرق D-110؛ كشفت عطل المحرك `RYO_DISTRACTOR_RATIONALE_NAMES_ANSWER` اللي أضاع 9 أسئلة ممتازة عند `correctOptionId === "a"`.
  - دفعة مين أقرب `6b15581b` (`10` أسئلة، `0.0493 ر.س`): كشفت استنفاد `reasoning_tokens=15000/15000` عند `prompt_tokens=56511` — التوصية: اختصار أوصاف `KNOWLEDGE.md` وتقنين `reasoningEffort` قبل تشغيل `closest` على بقية السكوبات.
