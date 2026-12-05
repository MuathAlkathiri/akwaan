# DATA — video-games / gta · gameplay-numbers (مين أقرب)

تاريخ القراءة: 2026-12-04 · دور Data. الملف: `content-sources/video-games/gta/gameplay-numbers.json`.
السبب: دفعة staging السابقة (`6b12ad7f…`) جاءت من ذاكرة الموديل وفيها 5 أسعار خاطئة. هذا الملف مصدر الأرقام البديل.

## المصادر والانضباط
- **GTA Wiki (Fandom)** عبر `api.php?action=parse&prop=wikitext` بـcurl (صفحات HTML تعطي 403، الـAPI يعمل). **GTABase** (`gtabase.com/grand-theft-auto-v/vehicles/<slug>`) كمصدر ثانٍ مستقل. **Wikipedia** لحقائق الألعاب.
- `confidence`: `verified` = مصدران متفقان (القيمة، والمتجر حيث يسمّيه الاثنان)؛ `single`؛ `disputed`. **المستعمل كجواب: verified فقط.**
- السعر = سعر المتجر الأساسي في GTA Online (لا سعر المقايضة ولا التخفيض ولا الترقية) مع اسم المتجر. الأسعار تتغير بقرار Rockstar فيُعاد فحصها قبل الاستعمال الطويل.
- السرعة القصوى: فقط رقم GTABase المقاس داخل اللعبة بمركبة مطوَّرة كليًا (اختبار Broughy)، **وتبقى `single`** (مصدر واحد)، ولا تُستعمل أرقام شريط الإحصاء ولا ملفات اللعبة.
- `subject_ar` = null حيث لا اسم عربي شائع أعرفه (لا تخمين).

## العدد
- **المجموع 174 سجلًا: verified 86، single 87، disputed 1.**
- **verified حسب اللعبة/المقياس:** GTA Online `store_price` 81 · GTA V `max_wanted_stars` 1 و`playable_protagonists` 1 · GTA III `max_wanted_stars` 1 · GTA Vice City 1 · GTA IV 1 (كلها 6 نجوم، وV خمس).
- **single:** `top_speed_measured` 79 (مركبات)، `story_missions` لـIII/VC/SA/IV/V (50/38/101/88/69؛ مصدر واحد فلا تُستعمل؛ IV = 88 لا 105)، `radio_stations` لـIII (9) وVC (10)، `max_wanted_stars` لـOnline (5).
- **disputed:** Karin Sultan $12,000: المصدران يتفقان على الرقم ويختلفان في المتجر (Benny's مقابل «Can be stolen / found») فلا يُسمّى متجر.
- الأسعار الخمسة التي أخطأتها دفعة staging: Coquette **138,000** (Legendary Motorsport) · Banshee **105,000** (Legendary، الهاردتوب؛ المكشوف 126,000) · Buzzard Attack Chopper **1,750,000** (Warstock) · Sanchez **8,000** (Southern SA Super Autos؛ اسم المتجر من GTA Wiki وحده) · Sultan **12,000** (disputed كما فوق).

## مستبعد ولماذا (53 بندًا في `excluded`)
- مركبات: **سعران متضاربان** (Raiden 1,375,000 مقابل 975,000؛ Cyclone 1,890,000 مقابل 1,034,000؛ Ruffian 9,000 مقابل 10,000؛ Insurgent Pick-Up 1,795,000 مقابل 1,795,500)؛ 30 مركبة بلا صفحة GTABase يمكن مطابقتها (مصدر واحد)؛ أخرى بلا متجر مسمّى أو بلا سعر منسوب لـOnline.
- حقائق: GTA SA أقصى نجوم (Wikipedia ست، والويكي: المقياس ست والممكن أربع) · SA محطات الراديو (11 مقابل 12) · V محطات الراديو عند الإطلاق (17 مقابل 18/19 PC) · IV محطات الراديو (رقم مدمج مع EFLC فقط) · عدد الأبطال لـIII/VC/SA/IV (لا مصدر؛ IV يتوقف على DLC) · **مساحة الخريطة**: لم تُجمع (لا مصدرين متفقين) · سرعات من شريط الإحصاء.
- ما لم يُجرَّب: أرقام IV/SA/VC/III للمركبات (لا سعر متجر)، وأرقام الأعمال/العقارات.

- **تنظيف (2026-12-04):** سجل Buzzard كان مكررًا باسمين («Buzzard Attack Chopper» و«Nagasaki Buzzard Attack Chopper»، كلاهما Warstock 1,750,000)؛ دُمج في سجل واحد باسم «Buzzard Attack Chopper». فحصت كل الملف: لا تكرار آخر لاسم أو لمركبة باسمين.
