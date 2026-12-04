# DATA — video-games / god-of-war · gameplay-numbers (مين أقرب)

تاريخ القراءة: 2026-12-04 · دور Data. الملف: `content-sources/video-games/god-of-war/gameplay-numbers.json` (نفس شكل `SourcedNumberRecord` كما في GTA، مع قائمة `excluded`). السكربتات في `ai/workbench/scripts/gow_*.py`.

## المقاييس (للتسجيل عند المنسّق)

| metric | الوحدة على المنزلق | قالب سؤال عربي مقترح | سجلات verified |
|---|---|---|---|
| `collectible_total` | عدد | «كم عدد {العنصر} في {اللعبة}؟» مثل: كم غراب أودين في God of War (2018)؟ | 20 |
| `collectible_in_region` | عدد | «كم {العنصر} في منطقة {المنطقة} في {اللعبة}؟» (المنطقة في الحقل `store`) | 78 |
| `release_year` | سنة | «في أي سنة صدرت {اللعبة} لأول مرة؟» | 8 |
| `trophy_count` | تروفي | «كم عدد تروفيات {اللعبة} (مع البلاتينية)؟» | 5 |

ملاحظة على `collectible_total`: يضم الغربان، صناديق Nornir، الصناديق الأسطورية، المقتنيات، علامات Lore، Valkyries، تفاح Idunn وأقداح Blood Mead، الـFavors، البوابات والمتاجر. اللعبة تُثبَّت في الحقل `game` ويجب أن تُذكر في نص السؤال.
ملاحظة على `collectible_in_region`: قيمها صغيرة (1 إلى 7 عادةً) فيحتاج المنزلق نطاقًا ضيقًا؛ ومنطقة Midgard كاملة (17 إلى 43) مسجَّلة بالوسم «Midgard (realm)».

## العدد

- **المجموع 123 سجلًا: verified 111، single 7، disputed 5.** (الهدف ≥30 محقَّق.)
- **verified:** `collectible_total` 20 (God of War 2018: 11 · Ragnarök: 9) · `collectible_in_region` 78 (God of War 2018 فقط: مناطق Midgard وAlfheim وHelheim، منها 5 لمنطقة Midgard كاملة) · `release_year` 8 (2005، II 2007، Chains of Olympus 2008، III 2010، Ghost of Sparta 2010، Ascension 2013، 2018، Ragnarök 2022) · `trophy_count` 5 (III 36، II 35، 2018 37، Ragnarök 36، Valhalla DLC 12).
- **single (7):** Ragnarök لـFavors 47 وLore 80 وBerserkers 13 وHel Tears 6 والزهور 9؛ God of War 2018 Jötnar Shrines 11؛ Gorgon Eyes في 2005/II (18).
- **disputed (5):** The River Pass الصناديق الأسطورية (Game8: 4، PowerPyx وShacknews: 5)؛ God of War III عيون Gorgon وريش Phoenix وقرون Minotaur (12 يكفي للتروفي لكن PowerPyx يقول إن الإجمالي أكثر من 12)؛ تروفيات Ascension (36 مقابل 35).
- **حجم المجمّع:** `release_year` و`trophy_count` مجمّعان صغيران (8 و5) فلا يتحملان أكثر من سؤال أو اثنين لكل منهما في الدفعة؛ المجمّع الواسع هو `collectible_in_region` (78) لكن قيمه متقاربة، و`collectible_total` (20) متوسط.

## المصادر
- **God of War Wiki (Fandom)** عبر `api.php?action=parse&prop=wikitext` بـcurl. **PowerPyx** (أدلة المقتنيات والتروفيات). **Game8** (ملخصات مناطق God of War 2018). **IGN** (صفحة Realms في Ragnarök، ومجاميع العوالم). **Shacknews** (الصناديق الأسطورية 2018). **GameClubz** (53 صندوقًا أسطوريًا في Ragnarök). **Gameranx** (تفاح Idunn وأقداح Blood Mead). **StrategyWiki** (تروفيات III وII). **Wikipedia** (تواريخ الإصدار). كل سجل يحمل مصادره وتاريخ القراءة.
- **التحقق:** مصدران متفقان لكل قيمة. في Ragnarök حيث لا يعطي IGN مجموعًا مباشرًا، جُمعت أرقام العوالم من IGN وقورنت بمجموع PowerPyx؛ وفي 2018 جُمعت مناطق Game8 وقورنت بمجموع PowerPyx.
- أرقام Ragnarök لا تشمل DLC Valhalla (يضيف 12 تروفي فقط). أرقام التروفيات للعبة الأساسية؛ God of War III Remastered فيها 35. لا يُعرف باتش يغيّر الأرقام.

## مستبعد / محظور ولماذا (12 بندًا في `excluded`)
- **متضارب:** الصناديق الأسطورية في The River Pass؛ Gorgon/Phoenix/Minotaur في III؛ تروفيات Ascension. القيم مسجلة بالقراءتين ولا تُستعمل.
- **مصدر واحد:** Jötnar Shrines في 2018 (11)، ومقتنيات Ragnarök الصغيرة (Favors وLore وغيرها)، وعيون Gorgon في 2005/II.
- **محظور (403 / تحدّي بوت):** PSNProfiles، PlayStationTrophies، TrueTrophies، Exophase، وCheatCC (قُرئ من مقتطف بحث فقط). لم يُفتح متصفح مرئي.
- **لم يُجمع:** أرقام Ragnarök لكل عالم أو منطقة (صفحات Fandom للمناطق ناقصة، وIGN المصدر الكامل الوحيد)؛ عدد العوالم لكل لعبة (المصادر تعدّ «Realm Between Realms» والمناطق غير المتتبعة بطرق مختلفة، يحتاج قرارًا)؛ عدد الفصول/المهام، عدد Labours، عدد الزعماء (لا مصدر ثانٍ في الوقت المتاح)؛ مواد الترقية والـspeedrun خارج النطاق حسب الـKNOWLEDGE.
