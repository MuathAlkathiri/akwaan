# حيوانات البر (`wild`) — DATA.md

> **التاريخ:** 2026-12-11 (**نسخة 2**، بعد مراجعة الجولة 3). **النطاق:** يحلّ محل السافانا (`savanna`) بقرار المالك: حيوان يعرفه أغلب السعوديين من النظرة الأولى باسم عربي شائع واحد. **المنهج:** صفحات خام بـcurl أو API بدون متصفح؛ كل اقتباس في ملفات `data/` مطابَق بالسكربت على نص الصفحة المحمّلة (أي اقتباس غير موجود يوقف السكربت). المصادر: ADW، ويكيبيديا (API)، San Diego Zoo Wildlife Alliance، Smithsonian National Zoo، National Geographic، Australian Museum، SeaWorld، Zoo d'Amneville، Diergaarde Blijdorp، Scientific American، Live Science، ScienceInsights.
> **الحالات:** `verified` صفحتان مستقلتان أو أكثر **تذكران الرقم نفسه** (بعد قاعدة نصف الشهر للحمل، وهي تحويل مذكور) وفرق ≤ 15%؛ `disputed` فرق أعلى من 15% أو تعارض داخل الصفحة (القيمة محجوبة ولا نختار)؛ `unverified` صفحة واحدة أو لا شيء؛ `blocked` ما لا يقدر قرار القاعدة أن يعطيه.
> **تغيير النسخة 2 (2026-12-11):** الجولة 3 وجدت أن أرقامًا `verified` لا تذكرها أي صفحة (منتصف مدى أو منتصف رقمين مختلفين). كل رقم من هذا النوع صار `disputed` (أو `unverified` إن ذكرته صفحة واحدة)، والقراءات الأصلية محفوظة في `data/wild-data-stats.json` (`previousStatus`، `previousValue`). أُضيفت قراءات SDZWA للكنغر والفهد والذئب. **لا تستعمل أي رقم وزن أو سرعة قديم من هذا الملف كجواب.**
> **قاعدة الشهور (من السافانا):** الشهور = الأيام ÷ 30.44، لأقرب نصف شهر، ولا تُقبل إلا داخل مدى المصدر أو إذا ذكر المصدر الشهور.

## 1. الجدول الرئيسي: كل حاجة، حالتها، سعتها

| الحاجة | الحالة | السعة | ما ينقص |
|---|---|---|---|
| قائمة اللعبة «خمّن المخفي» (§2) | `verified` مع **3 أحكام مطلوبة** | **18 حيوانًا** (16 جواب صورة + الفهد وفرس النهر أرقام فقط). لا صفّان متطابقان في الأعمدة الخمسة، ولا تعارض مع بقية الملف | الأرجل للغوريلا والشمبانزي والكنغر؛ اسم «النمر»؛ نوع الغزال (§3) |
| رقم الحيوان: **الوزن** (§4.1) | `blocked` | **0 من 16**. كل «الأوزان المؤكدة» القديمة (الأسد 199، الضبع 63، الحمار الوحشي 280، الباندا 103، فرس النهر 2900) كانت منتصف مدى، والغزال 16.5 تذكره ADW وحدها (`unverified`) | يفتح لو قرّر المنسّق قبول «متوسط البالغين المذكور» من صفحة واحدة، أو سمح بمدى بدل رقم |
| رقم الحيوان: **الحمل / الحضانة** (§4.2) | `verified` | **9 من 16**: الأسد 3.5، النمر 3.5، الذئب 2، الفيل 22، الغوريلا 8.5، القرد 7.5، الكنغر 1 (بالأيام 33 أفضل)، التمساح 3، الغزال 6 + الفهد 3.0 = **10** (الأخير أرقام فقط) | صارت متنازعة في الجولة 3: الدب، الزرافة (15 مقابل 14)، الحمار الوحشي، وحيد القرن، الباندا؛ والضبع وفرس النهر من قبل؛ الثعلب لا تعطيه القاعدة قيمة |
| رقم الحيوان: **أعلى سرعة** (§4.3) | `partial` | **2 من 16**: الضبع 60 (ثلاث صفحات)، الزرافة 60 (ADW أعلى المدى وWP «up to 60»؛ SDZWA 56 معارضة 7%) | صارت متنازعة: الذئب (ADW 55–70، WP 56–64، SDZWA 61)، الثعلب (48 مقابل 50)، الكنغر (ADW 64، WP ~60، SDZWA 56)، الفهد (مرشح 112 لقرار المنسّق)، + الحمار الوحشي ووحيد القرن وفرس النهر من قبل |
| رقم الحيوان: **العمر في البرية** (§4.4) | `partial` | **2**: الدب 25 (ثلاث صفحات)، التمساح 45 (ثلاث صفحات). بركة صغيرة جدًا | الأسد 14 والثعلب 3 (صفحة واحدة) صارا `unverified`؛ الغوريلا 37.5 منتصف فصار `disputed` |
| خرافة وإلا حقيقة (§5) | `verified` | **18 عبارة** (10 صحيحة، 8 خاطئة) عن **14 حيوانًا**، لكل عبارة صفحتان. حيوان واحد في التحدي الواحد: التحدي حتى 14 سؤالًا | ما بقي محجوبًا في §5.2 |
| صور القنبلة (§6) | `partial` | بركة صور موجودة على Commons للـ16، لكن **لم تُفتح صورة**؛ «واضحة نهارية بجسم كامل» لم تتأكد من أي رقم | الكنغر (3 QI)، الباندا (11)، الشمبانزي (13)، الزرافة (18): بركة ضيقة؛ الغزال بلا فئة QI |

## 2. قائمة اللعبة — `data/wild-game-list.json`

نفس شكل `qassa-athar-animals.json` (`id`، `nameAr`، `scopeId: "wild"`، `values`، `aliasesAr`). الحقل الإضافي `sourcesPerEntry` في أعلى الملف يشرح مصدر الوزن والبيئة لكل سطر، وهو **ليس** جزءًا من شكل الإدخال. القيم القديمة أُعيد استعمالها كما هي للـ10 الموجودين (الأسد، النمر، الضبع، الفيل، الزرافة، الحمار الوحشي، وحيد القرن، الباندا، الفهد، فرس النهر)؛ **`nameAr` جُعل اسم المالك المختصر** (الضبع، الفيل، وحيد القرن، الباندا)، والاسم القديم صار بديلًا. الجديد: الذئب، الدب، الثعلب، الغوريلا، القرد، الكنغر، التمساح، الغزال.

| id | الاسم | الفئة | الأكل | البيئة | الوزن كجم | الأرجل | أسماء بديلة |
|---|---|---|---|---|---|---|---|
| lion | الأسد | mammal | carnivore | savanna | 199 | 4 |  |
| tiger | النمر | mammal | carnivore | forest | 257 | 4 | التايغر، النمر البنغالي |
| gray-wolf | الذئب | mammal | carnivore | forest | 40 | 4 | الذئب الرمادي |
| brown-bear | الدب | mammal | omnivore | forest | 340 | 4 | الدب البني |
| red-fox | الثعلب | mammal | omnivore | forest | 8.5 | 4 | الثعلب الأحمر |
| spotted-hyena | الضبع | mammal | carnivore | savanna | 63 | 4 | الضبع المرقط |
| african-bush-elephant | الفيل | mammal | herbivore | savanna | 4050 | 4 | الفيل الأفريقي |
| giraffe | الزرافة | mammal | herbivore | savanna | 1555 | 4 |  |
| plains-zebra | الحمار الوحشي | mammal | herbivore | savanna | 280 | 4 | الزيبرا |
| white-rhinoceros | وحيد القرن | mammal | herbivore | savanna | 2300 | 4 | وحيد القرن الأبيض |
| western-gorilla | الغوريلا | mammal | herbivore | forest | 180 | 2 | الغوريلا الغربية |
| chimpanzee | القرد | mammal | omnivore | forest | 48 | 2 | الشمبانزي |
| red-kangaroo | الكنغر | mammal | herbivore | desert | 72.5 | 2 | الكنغر الأحمر، الكانجارو |
| giant-panda | الباندا | mammal | herbivore | forest | 103 | 4 | الباندا العملاقة |
| nile-crocodile | التمساح | reptile | carnivore | freshwater | 227 | 4 | تمساح النيل |
| dorcas-gazelle | الغزال | mammal | herbivore | desert | 16.5 | 4 | غزال أعفر، الظبي |
| cheetah | الفهد | mammal | carnivore | savanna | 47 | 4 | الشيتا |
| hippopotamus | فرس النهر | mammal | herbivore | freshwater | 2900 | 4 | هيبو |

**الفحوص:** لا صفّان متطابقان في الأعمدة الخمسة بين الـ18 (سكربت)، ولا مع أي حيوان آخر في الملف. أوزان تتطابق مع حيوانات من نطاقات أخرى بأعمدة مختلفة (الذئب 40 مع السبرينغبوك وغيره، الثعلب 8.5 مع أفعى الغابون): لا مشكلة لأن الجدول يُطابق بالتساوي الكامل.

**قاعدة الوزن:** وزن واحد لبالغ نموذجي من مصدر مسمّى (متوسط مذكور في المصدر، أو منتصف مدى البالغين). أخذت متوسط ADW لـ: الدب 340، الثعلب 8.5، الشمبانزي 48، الغوريلا 180 (ADW «Average mass 180 kg»)؛ ويكيبيديا لـ: الذئب 40 (متوسط مذكور)، الكنغر 72.5 (منتصف مدى الذكر 55–90)؛ ناشيونال جيوغرافيك لـ: التمساح 227 (500 رطل).

**أحكام مطلوبة (لم أقرّرها):**
1. **الأرجل:** الغوريلا والشمبانزي والكنغر وضعتها **2** (أرجل تشريحية، والباقي أيدٍ)، والبديل 4 (أطراف). لا سابقة في الملف للقردة. أيهما يُقرأ لاعبًا عاديًا؟
2. **«النمر»:** في السعودية «النمر العربي» هو الـleopard، والمالك ثبّت «النمر = tiger (بنغالي)». هذا معرفتي أنا لا قراءة مصدر في هذه الجولة، لكن احتمال أن يكتب لاعب «النمر» ويقصد الـleopard قائم. موضوع تسمية للمنسّق/المالك.
3. **أوزان تحتاج انتباه:** النمر 257 من ADW للنوع كله، **لا** رقم النمر البنغالي (منتصف مدى WP للبنغالي 180)؛ الغوريلا 180 ضعف ما تجمعه الصفحات الأخرى (~125)؛ الفيل 4050 رقم محسوب من مدى ADW كله. لا أغيّر قيمة موجودة في الملف.

**اسم الغزال في القائمة:** `dorcas-gazelle`، `الغزال`، بدائل: غزال أعفر، الظبي. تنبيه تعارض: الملف فيه أصلًا `thomsons-gazelle` (غزال طومسون، savanna) و`goitered-gazelle` (غزال الريم، desert). لو بقيا في قائمة التخمين فهناك ثلاثة «غزال».

**البيئة:** مفردات الملف سبع (savanna/desert/forest/mountains/polar/sea/freshwater). لا تناسب بالضبط: الذئب والدب والثعلب (ADW يعدّد tundra وtaiga وforest وmountains وغيرها؛ اخترت `forest`)، الكنغر (ADW: desert وsavanna وscrub forest؛ اخترت `desert`).

## 3. الغزال — أي نوع؟

**المقترح: غزال أعفر (Gazella dorcas)**، الاسم العربي لويكيبيديا «غزال أعفر». السبب من البيانات: (أ) نوع عربي: صفحة ويكيبيديا تذكر «Africa and Arabia» وتحت نوعي «G. d. saudiya – Saudi gazelle» (منقرض)؛ طومسون أفريقي شرقي فقط؛ (ب) رقمان `verified` من صفحتين (الوزن 16.5، الحمل 6 شهور). **لم أستطع التحقق من أي غزال يتخيله السعودي**؛ هذا حكم مني لا مصدر.

| الصنف | الوزن | الحمل | السرعة | العمر في البرية |
|---|---|---|---|---|
| dorcas-gazelle — Gazella dorcas (dorcas gazelle; Arabic Wikipedia title: غزال أعفر) | 16.5 (verified) | 6 (verified) | unverified | unverified |
| mountain-gazelle — Gazella gazella (mountain gazelle) | disputed | 6 (unverified) | 80 (verified) | 8 (verified) |
| thomsons-gazelle — Eudorcas thomsonii (Thomson's gazelle) - already in the file under scope savanna | 25 (verified) | 6 (verified) | disputed | unverified |

**ضد المقترح:** صور Commons لغزال أعفر قليلة النوعية: فئة النوع المباشرة 95 ملفًا، لا فئة «Quality images»، وعيّنة بحث الجسم الكامل رجعت كتبًا ورسومًا (§6). طومسون أفضل مصدرًا وصورة (18 ملفًا QI، 424 في البحث العميق) وله الوزن 25 والحمل 6 `verified`، وهو موجود في الملف أصلًا؛ لكنه حيوان سافانا شرق أفريقي. **الفاصل بين الخيارين صورة لا أرقام**؛ الاختيار للمنسّق. غزال الجبل (Gazella gazella): السرعة 80 والعمر 8 `verified` لكن الوزن متنازع (20%) والحمل بصفحة واحدة، وبلا فئة QI (28 ملفًا مباشرًا).

## 4. أرقام «قدّر رقم الحيوان» — `data/wild-data-stats.json`

كل قراءة في الملف: الصفحة، رابطها، الاقتباس الحرفي، القيمة المستعملة (منتصف المدى إن كان مدى). الحقل `spreadPct` = (الأكبر − الأصغر) ÷ الأصغر.

### 4.1 الوزن (كجم)
| الحيوان | القيمة | الحالة | الفرق بين المصادر | المصادر | ملاحظة |
|---|---|---|---|---|---|
| الأسد | —  | disputed | 4.2% | ADW, SDZWA | ROUND 3: لا صفحة تذكر هذا الرقم؛ كان منتصف مدى/أرقام مختلفة (كانت verified). ADW مدى 126–272؛ SDZWA أنثى 122–180 وذكر 150–260. |
| النمر | —  | disputed | 42.8% | ADW, SDZWA, WP | Game-list value 257 (ADW species midpoint) is not a Bengal figure; Bengal pooled midpoint is 180. |
| الذئب | —  | disputed | 28.7% | ADW, NZP, NatGeo, WP | Game-list value 40 = Wikipedia stated mean (the only stated average). Others use range midpoints near 50. |
| الدب | —  | disputed | 110.6% | ADW, NatGeo, SDZWA, WP | Game-list 340 = ADW range midpoint; population averages are 152 to 217. Withheld for estimates. |
| الثعلب | —  | disputed | 23.2% | ADW, NatGeo, WP | Game-list 8.5 = ADW midpoint. NatGeo is 23% lower. |
| الضبع | —  | disputed | 4.0% | ADW, SDZWA, WP | ROUND 3: لا صفحة تذكر هذا الرقم؛ كان منتصف مدى/أرقام مختلفة (كانت verified). ADW مدى 45–80؛ SDZWA 40–86؛ WP متوسط مدى 60–70. |
| الفيل | —  | disputed | 48.1% | ADW, WP | Game-list 4050 is a computed ADW midpoint (see savanna DATA §1). Not comparable with male-only figures. Withheld for estimates. |
| الزرافة | —  | disputed | 54.0% | ADW, SDZWA, WP | Game-list 1555 = ADW midpoint; the other two are ~35% lower. Withheld. |
| الحمار الوحشي | —  | disputed | 12.7% | ADW, WP | ROUND 3: متنازع بحكم المنسّق (فرق 22%): ADW مدى 175–385؛ WP ذكر 220–322 وأنثى 175–250. لا صفحة تذكر هذا الرقم؛ كان منتصف مدى/أرقام مختلفة (كانت verified). |
| وحيد القرن | —  | disputed | 17.9% | ADW, WP | 18% apart. Game-list 2300 is the ADW midpoint. |
| الغوريلا | —  | disputed | 44.6% | ADW, SDZWA, WP | Game-list 180 = ADW stated average; the pooled midpoints are about 125 (45% apart). Withheld. |
| القرد | —  | disputed | 37.1% | ADW, SDZWA, WP | Game-list 48 = ADW midpoint; WP means imply 35 (37% apart). Withheld. |
| الكنغر | —  | disputed | 27.2% | ADW, SDZWA, WP | Sex difference is a factor of two; no single adult figure is stated. Game-list value 72.5 = WP male-typical midpoint, a choice. |
| الباندا | —  | disputed | 10.3% | ADW, SDZWA, WP | ROUND 3: لا صفحة تذكر هذا الرقم؛ كان منتصف مدى/أرقام مختلفة (كانت verified). ADW مدى 80–125؛ WP 100–115؛ SDZWA 70–125. |
| التمساح | —  | disputed | 473.5% | NatGeo, SDZWA (ielc fact sheet), WP, Zoo d'Amneville | Game-list 227 = National Geographic stated average (500 lb). Others 85 to 487. Withheld. |
| الفهد (أرقام فقط) | —  | disputed | 19.8% | ADW, NZP, SDZWA, WP | 20% apart. Game-list 47. Withheld. |
| فرس النهر (أرقام فقط) | —  | disputed | 1.7% | ADW, SDZWA | ROUND 3: لا صفحة تذكر هذا الرقم؛ كان منتصف مدى/أرقام مختلفة (كانت verified). ADW مدى 1300–4500؛ SDZWA أنثى 1400 وذكر 1600–4500. |
| الغزال | — | unverified | 6.1% | ADW | ROUND 3: ADW وحدها تذكر متوسط 16.5؛ WP مدى 15–20. (كانت verified) |

### 4.2 الحمل بالشهور (الحضانة للتمساح)
| الحيوان | القيمة | الحالة | الفرق بين المصادر | المصادر | ملاحظة |
|---|---|---|---|---|---|
| الأسد | **3.5** months | verified | 14.3% | ADW, NZP, SDZWA, WP | Three pages say 3.5 months, SDZWA says almost 4. |
| النمر | **3.5** months | verified | 12.7% | ADW, SDZWA, WP | 3.5 lies inside the ADW range (3.15 to 3.65 months). |
| الذئب | **2** months | verified | 11.4% | ADW, NZP, WP | 2.0 months = 60.9 days, inside the ADW range (60 to 63); just under the WP and NZP lower bound (62). |
| الدب | —  | disputed | 4.7% | ADW, SDZWA, WP | ROUND 3: لا صفحتان تذكران 7.5: ADW مدى 180–266 يوم؛ SDZWA 6–8 شهور؛ WP نحو 8 أسابيع بعد 6 شهور تأخير. (كانت verified) |
| الثعلب | —  | blocked | 2.9% | ADW, WP | Both sources agree (about 52 days = 1.7 months) but 1.5 months (45.7 d) lies outside both ranges and 2.0 months (60.9 d) too, so the half-month rule gives no value. Usable only in days. |
| الضبع | —  | disputed | 16.6% | ADW, SDZWA, WP | Savanna DATA blocked this on the ADW page conflict (110 days vs 4 months). Two independent pages (SDZWA 98 to 111 d, WP 110 d) back 110 days; 3.5 months = 106.5 d is inside the SDZWA range. WITHHELD by the 15% rule: with the AD... |
| الفيل | **22** months | verified | 0.0% | ADW, WP |  |
| الزرافة | —  | disputed | 7.2% | ADW, SDZWA, WP | ROUND 3: ADW متوسط 457 يوم (15.0 شهر)؛ SDZWA 14 شهر؛ WP 400–460 يوم. 15 مقابل 14 لم تتوحد. (كانت verified) |
| الحمار الوحشي | —  | disputed | 8.3% | ADW, SDZWA, WP | ROUND 3: ADW مدى 360–396 يوم؛ SDZWA مدى 12–14 شهر؛ WP «نحو سنة». لا صفحة تذكر 12.5. (كانت verified) |
| وحيد القرن | —  | disputed | 10.9% | ADW, WP | ROUND 3: ADW مدى 530–550 يوم (17.4–18.1)؛ WP 16 شهر. 17.5 تحويل مدى لا تذكره صفحة. (كانت verified) |
| الغوريلا | **8.5** months | verified | 7.0% | ADW, NZP, NatGeo, SDZWA | 256 d = 8.41 months; 8.5 stated by NZP. |
| القرد | **7.5** months | verified | 6.7% | ADW, SDZWA, WP | WP says 8, 7% higher. |
| الكنغر | **1** months | verified | 0.0% | ADW, Australian Museum, SDZWA (ielc fact sheet) | 33 days = 1.08 months. Three pages agree in DAYS; the months rule gives 1.0, which is 30.4 days (8% below). Better asked in days. |
| الباندا | —  | disputed | 7.9% | ADW, SDZWA, WP | ROUND 3: ADW 112–163 يوم؛ WP 95–160؛ SDZWA 84–184: ثلاثة مدى بلا رقم مذكور. (كانت verified) |
| التمساح | **3** months | verified | 13.6% | Diergaarde Blijdorp, SDZWA (ielc fact sheet), WP, Zoo d'Amneville (labelled "gestation") | Three pages in days (84 to 90), one in months (3 to 3.5). 3.0 = 91 days, one day over the day-ranges but stated in months by Blijdorp. |
| الفهد (أرقام فقط) | **3** months | verified | 1.3% | ADW, SDZWA, WP | Inside the ADW range (2.96 to 3.12). |
| فرس النهر (أرقام فقط) | — | disputed | 32.6% | ADW, SDZWA, WP | ADW تذكر 324 يومًا (10.6 شهر) و234 يومًا (7.7) في الصفحة نفسها؛ محجوب بنفس قاعدة الضبع. بدون الـ324: SDZWA وويكيبيديا 8 شهور وADW 234 يوم = 7.7، فتصح 8. للمنسّق أن يقرّر أن الـ324 خطأ مطبعي. |
| الغزال | **6** months | verified | 0.3% | ADW, WP |  |

### 4.3 أعلى سرعة (كم/س)
| الحيوان | القيمة | الحالة | الفرق بين المصادر | المصادر | ملاحظة |
|---|---|---|---|---|---|
| الأسد | —  | unverified | 38.5% | WP | One page only; ADW, NZP, SDZWA give none. Withheld. |
| النمر | —  | unverified | — | WP | One page only. Withheld. |
| الذئب | —  | disputed | 4.2% | ADW, WP | ROUND 3: لا رقم تذكره صفحتان. ADW «up to 55 to 70»؛ WP «56–64 km/h»؛ SDZWA (جديدة) «up to 38 mph (61 km/h)». كان 60 منتصفًا. (كانت verified) |
| الدب | —  | unverified | — | NatGeo | One page only. Withheld. |
| الثعلب | —  | disputed | 4.2% | ADW, WP | ROUND 3: ADW 48 مقابل WP 50؛ لا رقم مشترك. (كانت verified) |
| الضبع | **60** km/h | verified | 0.0% | ADW, SDZWA, WP | Same as savanna cross-check. |
| الفيل | —  | unverified | — | ADW | One page only. |
| الزرافة | **60** km/h | verified | 7.1% | ADW, SDZWA, WP | SDZWA 56 is 7% lower. |
| الحمار الوحشي | —  | disputed | 38.3% | ADW, SDZWA, WP | ADW is 38% above SDZWA. Withheld. |
| وحيد القرن | —  | disputed | 60.0% | ADW, WP | Carried from the savanna cross-check (5 institutional pages at 40, WP at 64 and 48 to 50). Withheld. |
| الغوريلا | —  | unverified | — |  | No page read gives a running speed. |
| القرد | —  | unverified | — |  | No page read gives a running speed. |
| الكنغر | —  | disputed | 6.7% | ADW, WP | ROUND 3: كان 62 منتصف ADW 64 وWP «around 60». SDZWA (صفحة kangaroo-and-wallaby، قُرئت 2026-12-11): الكنغر الأحمر «up to almost 35 miles (56 kilometers) per hour»، والصفحة نفسها تقول 48 كم/س للكنغر الأكبر والإناث. لا رقم تذكره صفحتان. (كانت verified) |
| الباندا | —  | unverified | — |  | No page read gives a running speed. |
| التمساح | —  | unverified | 132.1% | WP | One page only; land vs water not comparable. |
| الفهد (أرقام فقط) | —  | disputed | 8.3% | ADW, NZP, WP | ROUND 3: كان 100 «وسط تداخل» ولا صفحة تذكره. ADW مدى 80–112؛ WP 93–104 (الأعلى الموثوق 104)؛ NZP 60–70 ميل (96–112)؛ SDZWA «up to 70 mph (112 km/h)». مرشّح 112: تذكره SDZWA صراحة وتنتهي عنده مدى ADW وNZP، لكن WP تقول 104؛ القرار للمنسّق. (كانت verified) |
| فرس النهر (أرقام فقط) | —  | disputed | 0.0% | ADW, SDZWA | Carried from savanna cross-check (NatGeo 22 mph = 35 km/h, 18% apart). Withheld. |
| الغزال | —  | unverified | — | WP | One page only; ADW has none. |

### 4.4 العمر في البرية (سنة)
| الحيوان | القيمة | الحالة | الفرق بين المصادر | المصادر | ملاحظة |
|---|---|---|---|---|---|
| الأسد | — | unverified | — | ADW | ROUND 3: صفحة ADW وحدها تذكر 14؛ WP مدى 12–17. (كانت verified) |
| النمر | —  | disputed | 50.0% | ADW, WP | Withheld. |
| الذئب | —  | disputed | 27.3% | ADW, NatGeo | Withheld (27% apart). |
| الدب | **25** years | verified | 0.0% | NatGeo, SDZWA, WP | Three pages. |
| الثعلب | — | unverified | — | ADW | ROUND 3: ADW وحدها تذكر 3.0؛ NatGeo «2 to 4»؛ WP لا تتجاوز 5. (كانت verified) |
| الضبع | —  | unverified | — | ADW | One page only. |
| الفيل | —  | unverified | 11.5% | ADW, WP | Average vs maximum: not the same measure. |
| الزرافة | —  | disputed | 204.0% | ADW, WP | Withheld. |
| الحمار الوحشي | —  | disputed | 25.0% | ADW, WP | ADW page also lists a 9-year wild average. Withheld. |
| وحيد القرن | —  | disputed | 17.1% | ADW, WP | ADW lists two different wild figures. Withheld. |
| الغوريلا | —  | disputed | 14.3% | ADW, NatGeo, WP | ROUND 3: كان 37.5 منتصف: ADW مدى 35–40؛ NatGeo 35؛ WP حتى 40. (كانت verified) |
| القرد | —  | disputed | 112.9% | WP | Same page, 13 to 33 depending on site. Withheld. |
| الكنغر | —  | unverified | 4.5% | ADW, NatGeo | Both are maxima, not averages. |
| الباندا | —  | unverified | — | ADW | One page only. |
| التمساح | **45** years | verified | 0.0% | Diergaarde Blijdorp, NatGeo, SeaWorld | Three pages. |
| الفهد (أرقام فقط) | —  | unverified | — |  | Not collected. |
| فرس النهر (أرقام فقط) | —  | disputed | 100.0% | ADW, SDZWA, WP | Withheld. |
| الغزال | —  | unverified | — | ADW | ADW says the wild average is unknown. |

**ملاحظات تعريف (لا أقرّرها):** الدب: الـ7.5 يشمل زرع البويضة المتأخر (ستة شهور)؛ الحمل الفعلي نحو 8 أسابيع (ADW وويكيبيديا). الباندا: الـ4.5 يشمل التأخير؛ SDZWA تقول الجنين نفسه نحو 50 يومًا. الكنغر: الصفحات الثلاث بالأيام (33)، الشهر 1.0 أقل من اليوم الفعلي بنسبة 8%. الضبع: ADW تقول مرة «4 شهور» ومرة «110 يوم»؛ بتلك الجملة الفرق 16.6%، بدونها لا فرق يُذكر (السافانا كانت `blocked`)؛ إن رأى المنسّق أن «4 شهور» تقريب لـ110 يوم صارت 3.5 صالحة.

**وزن ذكر الغوريلا (طلب ANGLES §4.1، D-139):** `disputed`، مصادر ثلاثة للذكر وحده: ويكيبيديا 145–191 (168)، SDZWA 136–181 (158.5)، NZP متوسط 136.1؛ الفرق 23%، محجوب. مدى الذكر والأنثى لا يتداخلان في أي مصدر (الأنثى 58–98).

**السرعات المحجوبة المنقولة من السافانا:** وحيد القرن (40 مقابل 64، ويكيبيديا ذاتها 48–50)، فرس النهر (30 مقابل 35.4)، غزال طومسون (60–90). الحمار الوحشي جديد: ADW 88 كم/س (55 ميلًا) مقابل SDZWA 64.

**الجولة 3، ما قد يُستعمل:** (أ) الكنغر: لا رقم تذكره صفحتان (64 / ~60 / 56)، فلا يُستعمل رقم. (ب) الذئب: لا (55–70 / 56–64 / 61). (ج) الفهد: 112 كم/س (70 ميل) تذكره SDZWA صراحة وتنتهي عنده مدى ADW وNZP، ويعارضه WP (الأعلى الموثوق 104)؛ **مرشّح لا جاهز**، حكم للمنسّق. (د) الزرافة 60: تذكرها ADW (أعلى مدى 32–60) وWP («up to 60»)، فصالحة بملاحظة SDZWA 56. (هـ) غزال الجبل (mountain) سرعته 80 تذكرها ADW وWP صراحة، لكنه ليس الغزال المقترح (dorcas: WP وحدها 80/96).

**سعة كل مقياس بعد الجولة 3 (من 16 جواب صورة):** الوزن 0؛ الحمل/الحضانة 9 (+الفهد = 10)؛ السرعة 2؛ العمر في البرية 2.

## 5. خرافة وإلا حقيقة — `data/wild-data-myths.json`

لكل عبارة: الصفحتان، الاقتباس الحرفي، تاريخ القراءة 2026-12-11. الحيوانات الستة من السافانا أُعيد استعمالها: الأسد، الضبع، الحمار الوحشي، وحيد القرن، الزرافة، الفيل. **ما كان بمصدر واحد في v3 أُضيف له مصدر ثانٍ هذه الجولة** (الزرافة صامتة، جلد الحمار الوحشي، خطوط الحمار الوحشي، لون وحيد القرن، اللبوة تصيد، الضبع جيّاف).

### 5.1 البركة (18)
| # | الحيوان | العبارة | الجواب | المصدران |
|---|---|---|---|---|
| 1 | الزرافة | الزرافة حيوان أخرس لا يصدر أي صوت. | خاطئة | [pmc.ncbi.nlm.nih.gov](https://pmc.ncbi.nlm.nih.gov/articles/PMC4565008/) ؛ [en.wikipedia.org](https://en.wikipedia.org/wiki/Giraffe) |
| 2 | الزرافة | عدد فقرات رقبة الزرافة هو نفسه عند الإنسان: سبع فقرات. | صحيحة | [pmc.ncbi.nlm.nih.gov](https://pmc.ncbi.nlm.nih.gov/articles/PMC4547811/) ؛ [snopes.com](https://www.snopes.com/fact-check/giraffes-neck-bones-humans/) |
| 3 | الفيل الأفريقي | الفيل يخاف من الفأر. | خاطئة | [livescience.com](https://www.livescience.com/33261-elephants-afraid-of-mice-.html) ؛ [snopes.com](https://www.snopes.com/fact-check/of-mice-and-then/) |
| 4 | الحمار الوحشي | جلد الحمار الوحشي تحت فروه أبيض اللون. | خاطئة | [livescience.com](https://www.livescience.com/zebras-black-and-white) ؛ [en.wikipedia.org](https://en.wikipedia.org/wiki/Zebra) |
| 5 | الحمار الوحشي | لكل حمار وحشي نمط خطوط فريد يميّزه عن غيره. | صحيحة | [animaldiversity.org](https://animaldiversity.org/accounts/Equus_burchellii/) ؛ [en.wikipedia.org](https://en.wikipedia.org/wiki/Plains_zebra) |
| 6 | وحيد القرن الأبيض | لون وحيد القرن الأبيض أفتح بكثير من لون وحيد القرن الأسود. | خاطئة | [savetherhino.org](https://www.savetherhino.org/rhino-info/species/white-rhino/) ؛ [animaldiversity.org](https://animaldiversity.org/accounts/Ceratotherium_simum/) |
| 7 | وحيد القرن الأبيض | قرن وحيد القرن مصنوع من العظم. | خاطئة | [people.ohio.edu](https://people.ohio.edu/witmerl/2006_rhino_horn.htm) ؛ [savetherhino.org](https://www.savetherhino.org/our-work/protecting-rhinos/what-is-rhino-horn-made-of) |
| 8 | الأسد | في السافانا المفتوحة، اللبوات هن من يقمن بمعظم الصيد في القطيع. | صحيحة | [animaldiversity.org](https://animaldiversity.org/accounts/Panthera_leo/) ؛ [nationalgeographic.com](https://www.nationalgeographic.com/animals/mammals/facts/lion) |
| 9 | الضبع المرقط | الضبع أقرب في القرابة إلى القطط منه إلى الكلاب. | صحيحة | [animaldiversity.org](https://animaldiversity.org/accounts/Hyaenidae/) ؛ [en.wikipedia.org](https://en.wikipedia.org/wiki/Hyena) |
| 10 | الضبع المرقط | الضبع المرقط يعيش أساسًا على جيف الحيوانات التي تقتلها حيوانات أخرى. | خاطئة | [animaldiversity.org](https://animaldiversity.org/accounts/Crocuta_crocuta/) ؛ [en.wikipedia.org](https://en.wikipedia.org/wiki/Spotted_hyena) |
| 11 | الذئب | الذئاب تعوي لأنها ترى القمر. | خاطئة | [nationalzoo.si.edu](https://nationalzoo.si.edu/node/10397) ؛ [livescience.com](https://livescience.com/animals/why-do-wolves-howl) |
| 12 | النمر | النمور تتجنب الماء ولا تحب السباحة. | خاطئة | [animals.sandiegozoo.org](https://animals.sandiegozoo.org/animals/tiger) ؛ [animaldiversity.org](https://animaldiversity.org/accounts/Panthera_tigris/) |
| 13 | الباندا | الباندا العملاقة من فصيلة الدببة. | صحيحة | [en.wikipedia.org](https://en.wikipedia.org/wiki/Giant_panda) ؛ [animaldiversity.org](https://animaldiversity.org/accounts/Ailuropoda_melanoleuca/) |
| 14 | الكنغر | صغير الكنغر عند ولادته أصغر من حبة كرز، ويصل إلى الجراب بنفسه. | صحيحة | [nationalgeographic.com](https://www.nationalgeographic.com/animals/mammals/facts/red-kangaroo) ؛ [animaldiversity.org](https://animaldiversity.org/accounts/Macropus_rufus/) |
| 15 | التمساح | لسان التمساح ملتصق بقاع فمه فلا يستطيع إخراجه. | صحيحة | [scientificamerican.com](https://www.scientificamerican.com/article/t-rex-couldnt-stick-out-its-tongue/) ؛ [scienceinsights.org](https://scienceinsights.org/why-cant-crocodiles-stick-out-their-tongue/) |
| 16 | الدب | الدب البني الأنثى تحمل البويضة المخصبة عدة أشهر قبل أن تلتصق بالرحم. | صحيحة | [animaldiversity.org](https://animaldiversity.org/accounts/Ursus_arctos/) ؛ [en.wikipedia.org](https://en.wikipedia.org/wiki/Brown_bear) |
| 17 | الغوريلا | الغوريلا البرية تعيش أساسًا على النباتات. | صحيحة | [animaldiversity.org](https://animaldiversity.org/accounts/Gorilla_gorilla/) ؛ [nationalzoo.si.edu](https://nationalzoo.si.edu/animals/western-lowland-gorilla) |
| 18 | الثعلب | الثعلب الأحمر هو أكبر أنواع الثعالب الحقيقية. | صحيحة | [en.wikipedia.org](https://en.wikipedia.org/wiki/Red_fox) ؛ [animaldiversity.org](https://animaldiversity.org/accounts/Vulpes_vulpes/) |

**ملاحظات:** (1) اللبوة تصيد: ويكيبيديا تقول إن بعض الأدلة تشير إلى أن الذكور ناجحون مثلهم حين يصطادون منفردين؛ العبارة مقيّدة بـ«في القطيع». (2) التمساح: الصفحة الأولى تتحدث عن الـcrocodilians عمومًا (Scientific American) والثانية موقع عام أضعف؛ Britannica رجعت 403 ولم أتحايل. (3) النمر يسبح، الغوريلا نباتية، الثعلب أكبر ثعلب: المصدران لا يسمّيان الخرافة، فهي افتراضي مني. (4) الثعلب أضعفها كخرافة: حقيقة عادية بلا خرافة مصدّرة. (5) احتياطي: «الضبع: الإناث مسيطرة» (ADW وويكيبيديا).

### 5.2 المحجوب
- الفيل لا يقفز: مصدر واحد (Live Science)، والسبب غير مدروس.
- أشبال الأسد بقع: مصدر واحد (ADW).
- فرس النهر يقتل أكثر من الأسد: متنازع (من السافانا).
- الغوريلا تضرب صدرها بقبضتها: **متنازع بين الصفحات**، ADW «with their fists» وSDZWA «with cupped hands».
- حدقة الثعلب عمودية: ويكيبيديا فقط.
- الذئب ألفا، دموع التمساح، سرعة الدب: لم تُبحث أو مصدر واحد.

## 6. توفر الصور على Wikimedia Commons — `data/wild-data-photos.json`

**كيف:** API فقط بدون تنزيل وبدون فتح صورة. (1) أعضاء فئة «Quality images of …» (صور راجعها محررو Commons؛ هي المؤشر الأوثق على صور حقيقية). (2) ملفات فئة النوع المباشرة (0 يعني أن الملفات في فئات فرعية). (3) البحث العميق (متضخم: يشمل كتبًا ورسومًا؛ عيّنة «lion standing» رجعت صور احتفال إندونيسي، وعيّنة التمساح رجعت لوحات مصرية). (4) عناوين الملفات التي تدل على لقطة قريبة أو جسم كامل.
**ما لا يثبته هذا:** أن الصورة «واضحة»، «نهارية»، «جسم كامل». أغلب العناوين مكان ورقم فقط. أي حكم على الوضوح يحتاج فتح الصور (لم أفعل).

| الحيوان | ملفات «Quality images» | ملفات فئة النوع المباشرة | بحث عميق (يشمل رسومًا وكتبًا، متضخم) | عناوين تدل على لقطة قريبة (من الـQI) | عناوين تدل على جسم كامل (من الـQI) |
|---|---|---|---|---|---|
| الأسد | 179 | 160 | 73744 | 10: Left Head Lioness Serengeti Nov26 A7CR 16363.jpg، Lion (Panthera leo) cub head Chobe.jpg | 2: A lion resting at Dulahazra Safari Park, Banglad، Lioness Collar Sitting Luangwa Jul23 A7C 06324.j |
| النمر | 78 | 58 | 20670 | 2: Close-up view of the head of a white tiger, yawn، The Powerful Yawn of a Bengal Tiger at Ranthambo | 3: Amur Tiger Panthera tigris altaica Cub Walking 1، Standing white tiger.jpg |
| الذئب | 50 | 32 | 40467 | 0: — | 1: Juraparc 06-07-2013 - Wolf resting in the sun.jp |
| الدب | 46 | 77 | 8219 | 2: Closeup kodiak bear hamburg.JPG، Male kodiak bear face.JPG | 2: Brown bear (Ursus arctos arctos) running.jpg، Juraparc 06-07-2013 - Bear resting.jpg |
| الثعلب | 66 | 3 | 11235 | 1: Red Fox Portrait.png | 0: — |
| الضبع | 30 | 0 | 2135 | 0: — | 5: Sitting Spotted Hyena Luangwa Jul23 A7C 06239.jp، Sitting Spotted Hyena Luangwa Jul23 A7C 06244.jp |
| الفيل | 217 | 0 | 8151 | 6: 101 African bush elephant face close-up in Etosh، Elephant Bull Trunk 2019-07-27.jpg | 4: Elephant running.jpg، Female Calf Bush Elephant Walking Luangwa Jul23  |
| الزرافة | 18 | 119 | 1420 | 0: — | 0: — |
| الحمار الوحشي | 105 | 0 | 4407 | 11: 011 Plains zebra eye close-up in Etosha National، 098 Plains zebra eyes close-up in Etosha Nationa | 0: — |
| وحيد القرن | 53 | 114 | 2689 | 3: Waterberg Nashorn2.jpg، White rhinoceros head - Sofia zoo - 2.jpg | 0: — |
| الغوريلا | 40 | 0 | 1568 | 1: Western lowland gorilla (Gorilla gorilla gorilla | 0: — |
| القرد (شمبانزي) | 13 | 132 | 1848 | 0: — | 1: 016 Alpha male chimpanzee walking at Kibale fore |
| الكنغر | 3 | 29 | 663 | 0: — | 0: — |
| الباندا | 11 | 35 | 5598 | 0: — | 0: — |
| التمساح | 35 | 166 | 3143 | 0: — | 0: — |
| الغزال: dorcas (المقترح) | 0 (لا فئة) | 95 | 217 | 0: — | 0: — |
| غزال الجبل: mountain | 0 (لا فئة) | 28 | 56 | 0: — | 1: PikiWiki Israel 14396 Deer resting.JPG |
| غزال طومسون | 18 | 0 | 424 | 0: — | 0: — |

**القراءة:** لقطات قريبة بعنوان يدل عليها موجودة بوضوح للأسد (رأس لبوة، رأس ذكر)، النمر (تثاؤب، رأس نمر أبيض)، الدب (closeup, face)، الفيل (face close-up, trunk)، الحمار الوحشي (عين، رأس)، وحيد القرن (رأس)، الغوريلا (close-up). **بركة ضيقة**: الكنغر (3 QI)، الباندا (11)، الشمبانزي (13)، الزرافة (18)، والغزال بأنواعه الثلاثة بلا فئة QI أو 18 فقط. الثعلب (66 QI) والذئب (50) والتمساح (35): QI موجودة لكن لا عنوان يدل على جسم كامل أو قريب في العيّنة، تحتاج فتح الصور.

## 7. ما لم أصل إليه

- **403:** Britannica، Animalia.bio، Denver Zoo (لم أتحايل).
- **404 (أخطأت الرابط أو لا صفحة):** SDZWA للذئب والثعلب والفيل ووحيد القرن والكنغر والتمساح؛ Smithsonian NZP للكنغر والفيل والزرافة والشمبانزي والدب والثعلب والتمساح والضبع ووحيد القرن والحمار الوحشي وفرس النهر.
- **Wikimedia API:** تجاوزت الحد مرة في البحث (هدأت بعد انتظار؛ خفّضت الوتيرة).
- **أرقام بلا مصدر ثانٍ:** سرعة الأسد والنمر والدب والفيل والباندا والتمساح والغزال؛ لا أي سرعة للغوريلا والشمبانزي.
- **خارج هذا الطلب ولم أفعله (بنود `ANGLES.md` §7):** قبول الأسماء (ذيب، الحصني، سعدان، الكركدن، الخرتيت، سبع، ريم)، وزن المولود، الصوت، الشبيه، أسماء الصغار، الارتفاعات.

## 8. قرارات للمنسّق / المالك

1. نوع الغزال (§3).
2. الأرجل للقردة والكنغر (§2).
3. «النمر» وتعارضه مع الـleopard (§2).
4. اسم القيمة الموجودة: أُبقي النمر 257 (نوع كامل) أم أُصحح لبنغالي؟ والغوريلا 180؟
5. الضبع: هل «4 شهور» تقريب لـ110 يوم؟ (§4 ملاحظات).
6. الدب والباندا: الحمل بتعريف يشمل التأخير؛ هل يدخلان «قدّر رقم الحيوان»؟
7. اسم `nameAr` المختصر لـ4 من الـ10 الموجودين (§2).

## الملفات

- `data/wild-game-list.json`: القائمة (18) بشكل `qassa-athar-animals.json` + `sourcesPerEntry`.
- `data/wild-data-stats.json`: أرقام الوزن والحمل والسرعة والعمر، كل قراءة باقتباسها ورابطها (+ `gazelleCandidates`).
- `data/wild-data-myths.json`: 18 عبارة + احتياطي + محجوب.
- `data/wild-data-photos.json`: أرقام Commons وعناوين الأمثلة (+ `noisyKeywordSearch` للبحث المتضخم).
