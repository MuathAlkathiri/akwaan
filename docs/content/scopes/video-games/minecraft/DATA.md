# DATA — video-games / minecraft · gameplay-numbers (مين أقرب)

تاريخ القراءة: 2026-12-04 · دور Data. الملف: `content-sources/video-games/minecraft/gameplay-numbers.json`.
الهدف: أرقام «مين أقرب» تأتي من بيانات موثّقة لا من ذاكرة الموديل. اللعبة = Minecraft Java Edition (حالة الويكي يوم القراءة).

## المصادر والانضباط
- **minecraft.wiki** (الويكي الرسمي) عبر `api.php?action=parse&prop=wikitext` بـcurl، و**Minecraft Fandom wiki** (`minecraft.fandom.com`) بنفس الطريقة كمصدر ثانٍ. لا متصفح مرئي.
- **تنبيه استقلالية:** Fandom هو الأصل التاريخي الذي انشق عنه minecraft.wiki، فالاستقلال بين المصدرين جزئي. لم أستعمل مصدرًا ثالثًا (Wikipedia/minecraft.net) في هذه الدفعة. إن أراد المنسّق استقلالًا أقوى فليُراجَع الرقم على minecraft.net أو في اللعبة.
- `confidence`: `verified` = المصدران متفقان على القيمة (استخرجتها من حقل infobox أو نص الصفحة)؛ `single` = مصدر واحد؛ `disputed` = اختلاف. **المستعمل كجواب: verified فقط** (وقيمة صحيحة موجبة ومصدران على الأقل كما في `usableSourcedRecords`).
- الصحة بوحدة **health points** (القلب = نقطتان) والتنويه بالقلوب في `note`. القيمة التي تتغير بين الإصدارات تُسمّى في `note` (مثل Wither: 300 في Java).
- `subject_ar` = null حيث لا اسم عربي شائع أعرفه (لا تخمين). عبارة الـvariant مكتوبة في `note` لكل سجل.
- الارتفاعات: سجل الأرقام = رقم الطبقة Y (مثلًا أعلى كتلة 319، ومستوى البحر 62) والوحدة «blocks».

## العدد
- **المجموع 105 سجلات: verified 104، single 1، disputed 0.** كلها قابلة للاستعمال (verified وصحيحة موجبة ومصدران).
- `mob_max_health` 46 (من Ender Dragon 200 إلى Rabbit 3، بينها Player 20) · `enchant_max_level` 30 · `duration_seconds` 14 verified (+1 single: خروج orb الخبرة، مصدر واحد) · `count_fixed` 8 · `world_height` 4 · `world_border_distance` 1 · `duration_ticks` 1 (مهلة Creeper = 30 tick لأن 1.5 ثانية ليست عددًا صحيحًا).

## الـvariants وحجم المخزون (verified)
| variant | المقياس | العدد |
|---|---|---|
| health-or-damage | `mob_max_health` | 46 |
| distance-or-height | `world_height` 4 + `world_border_distance` 1 + `count_fixed` (نسبة 1:8، strongholds 128، إطارات End 12، 15 رفّ كتب، beacon 164، صندوق 27/54، hotbar 9) | 13 |
| duration | `duration_seconds` 14 + `duration_ticks` 1 | 15 |
| enchantment-effects / combat | `enchant_max_level` | 16 |
| enchantment-effects / fall-protection | `enchant_max_level` (Protection ×4 أنواع + Feather Falling) | **5 فقط: مخزون صغير** |
| enchantment-effects / other-utility | Efficiency, Unbreaking, Fortune, Lure, Respiration, Depth Strider … | 8 |
- `enchantment-effects` مجتمعًا 29 سجلًا (+ سقف مستوى طاولة التطوير 30). مستويات الإنتشانتمنت كلها 1–5: مدى ضيق للسلايدر، ويفضَّل جمعها في جولة واحدة مع أرقام أخرى.
- تكرار القيم: كثير من الوحوش 20 أو 10 HP؛ اختر عند التوليد تباعدًا في القيم.

## مستبعد ولماذا (في `excluded`)
- قيم سالبة (Y=-64) · وحوش بقيم غير وحيدة: Horse/Wolf/Cat/Panda (نطاقات أو مروَّض/بري أو فرق Java/Bedrock) · Slime/Magma Cube (حسب الحجم) · Husk/Drowned/Zombified Piglin (مغطاة بـZombie).
- ارتفاع المبنى: Fandom كتب 383 طبقة في صفحة واحدة (خطأ؛ صفحاته الأخرى وminecraft.wiki تقول 384) فأُخذ 384.
- مهلة orb الخبرة (300 ث): minecraft.wiki فقط → `single` وغير قابلة للاستعمال.
- ضرر Sharpness لكل مستوى (0.5×المستوى+0.5): كسري ولم يُتحقق منه من صفحة ثانية · ارتفاع الغيوم (غير ثابت بين الإصدارات) · حدّ بناء Nether (256 Java / 128 Bedrock).
- لم يُحجب شيء بسبب متصفح مرئي؛ كل الصفحات قُرئت عبر API.

## ملفات العمل (غير محفوظة في git)
`ai/workbench/scripts/mc_fetch.sh`, `mc_build_numbers.py`; dumps في `ai/workbench/artifacts/mc/`.
