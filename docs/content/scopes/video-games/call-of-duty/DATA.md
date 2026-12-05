# DATA — video-games / call-of-duty · gameplay-numbers (مين أقرب)

تاريخ القراءة: 2026-12-04 · دور Data. الملف: `content-sources/video-games/call-of-duty/gameplay-numbers.json` (شكل سجلات GTA نفسه: game, subject_en, subject_ar, metric, value, unit, store=السياق, note, sources, retrieved, confidence).

## الخلاصة الصريحة
**لم أبلغ حد الـ40 verified: الناتج 26 verified فقط، ولا أي سجل verified لمتغيّرات العائلة نفسها** (ضرر السلاح، مدى السلاح، سعة المخزن). السبب أن مصدر هذه الأرقام الوحيد المقروء بـcurl هو Call of Duty Wiki (Fandom)؛ ولم أجد مصدرًا ثانيًا مستقلًا يثبّت اللعبة والإصدار ويُقرأ بـcurl. لم أحشُ العدد بسجلات ضعيفة.

## العدد (29 سجلًا: verified 26، single 2، disputed 1)
- **verified:** `release_year` **23** عنوانًا (CoD 2003، 2، 3، 4 MW، WaW، MW2 2009، BO1، MW3 2011، BO2، Ghosts، AW، BO3، IW، WWII، BO4، MW 2019، Cold War، Vanguard، MWII 2022، Warzone 2.0، MWIII 2023، BO6، BO7) — Wikipedia مع Call of Duty Wiki؛ `zombies_perk_cost` **2** (Juggernog = 2500 نقطة في World at War وفي Black Ops 1) — Zombies Wiki مع Call of Duty Wiki؛ `max_players_per_match` **1** (Blackout في BO4: حتى 100) — Wikipedia مع Fandom.
- **single (غير صالحة):** Warzone سنة 2020 (صفحة ويكيبيديا لم تُقرأ)، Blackout القياسي 88 لاعبًا (Fandom وحده).
- **disputed (غير صالحة):** Ground War في MW2019: ويكيبيديا 64 (و«أكثر من 100» في جملة أخرى) مقابل 48 في Fandom.
- `subject_ar` = null في الكل (لا اسم عربي شائع مؤكد).

## مستبعد ولماذا (8 بنود في `excluded`)
- **سعة المخزن (الأهم):** Fandom وحده؛ صفحات codmunity.gg وأمثالها تُرسم بـJS ولا تُقرأ، وwiki.gg يرجع 403 (`https://callofduty.wiki.gg/wiki/Juggernog`: يحتاج متصفحًا) — الرابط مذكور هنا لمن يعيد المحاولة بمتصفح ظاهر.
- **ضرر ومدى السلاح:** يتغيران بكل تحديث ولم أجد تحديثًا مثبّتًا في مصدرين.
- **تكاليف الـscorestreak** وأسعار **Warzone buy station:** لا مصدر ثانٍ.
- **أسعار Zombies في BO2/BO3/BOCW/BO6/BO7:** نطاقات متصاعدة لا جواب واحد (BO6 2500–7500، BOCW 2500–7000)؛ أدلة PCGamesN وDexerto وCharlie INTEL لا تذكر الأسعار.
- **حجم Warzone الأصلي:** Fandom «حتى 200 وعادة 150» وصفحة ويكيبيديا لم تُقرأ.

## ما يحتاجه المحرك
المقاييس الجديدة (`release_year`, `zombies_perk_cost`, `max_players_per_match`) غير موجودة في `sourced-numbers.ts`؛ ومتغيّرات العائلة الأصلية بلا بيانات verified. قرار مالك المنسّق: هل تُقبل أسئلة سنة الإصدار/Juggernog كبديل مؤقت، أم يُمهَل الجمع بمتصفح ظاهر لمصادر سعة المخزن.
