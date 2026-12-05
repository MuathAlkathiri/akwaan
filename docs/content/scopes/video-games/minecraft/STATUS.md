# STATUS — video-games / minecraft

- **الفرع:** `scope/video-games-minecraft` (worktree `~/akwaan-minecraft`، من `origin/staging` b1c305dc).
- **DAY-PLAN:** الخطوة 2 (إقفال سكوب). البداية **20:22**، الإقفال على staging **22:43** (+03، 2026-12-04) = **141 دقيقة**. (أوقات السجل بعد 21:00 كُتبت تقديريًا ومتأخرة عن الساعة الفعلية؛ الترتيب صحيح.)
- **المرحلة الحالية (2026-12-05):** **أُعيد فتحه** بمراجعة معاذ للدفعات (أسماء مترجمة، صياغة حرفية، «وش الناتج»، موبات بأكثر من دروب). فرع `scope/video-games-minecraft-fixes` (worktree `minecraft-fixes-746ee4`). مين أقرب ما زال ينتظر إصلاح الـslider.

## العوائل (من `KNOWLEDGE.md` على staging)

| العائلة | النوع | الحالة | التحدي المفتوح | الخطة |
|---|---|---|---|---|
| place-and-map | صورة · retrieve | active | القنبلة | دفعة القنبلة |
| visual-recognition | صورة · retrieve | active | القنبلة | دفعة القنبلة |
| crafting-grid | صورة · retrieve | active | المرحلة | دفعة المرحلة (خطر: صورة الشبكة قد تُظهر الناتج = تسريب) |
| transformation-lab | صورة · retrieve | active | المرحلة | دفعة المرحلة |
| mob-drops | صورة · retrieve | active | المرحلة | دفعة المرحلة |
| deceptive-block | صورة · retrieve | active | اقرأ خصمك | دفعة اقرأ خصمك |
| gameplay-numbers | رقم | active (بلا status) | مين أقرب | **لا يولَّد** قبل dataset موثّق + صف في `sourced-numbers.ts` |
| enchantment-effects | رقم | active (بلا status) | مين أقرب | نفس السابق |
| world-interactions | صورة من جزأين · upload | paused | — | **مؤجلة:** لوحة من صورتين (imagePartCount 2)، لم تُفتح في الخطوة 1 |
| recognize-sound | صوت | paused | — | **مؤجلة:** لا مسار صوت |
| resource-anchors | رقم بين مرجعين | paused | — | **مؤجلة:** تحتاج حقائق مرجعية موثّقة (pausedReason) |

## السجل

| الوقت | الخطوة | الحالة | ملاحظة |
|---|---|---|---|
| 2026-12-05 03:20 | إعادة فتح | ✅ | مراجعة معاذ: الأسماء بالإنجليزي (D-124)، صياغة القيمرز (D-126)، الـCrafting بخانة ناقصة مرسومة (D-127)، موب بدروب واحد (D-128). الثلاثة الجديدة في الـledger. |
| 2026-12-05 04:30 | Data | ✅ | `crafting-recipes.json` + 153 أيقونة (بيانات اللعبة 26.3 + minecraft.wiki). الدروب والصهر تحقّقت من loot tables ووصفات الصهر في بيانات اللعبة. انظر `DATA.md`. |
| 2026-12-05 05:10 | Engine | ✅ محلي | رسّام شبكة الـCrafting (`minecraft-crafting*`) على نمط بطاقات FC: المحرك يختار الوصفة والخانة الناقصة قبل الموديل ويرسم الشبكة. crafting-grid → active في القنبلة؛ mob-drops وtransformation-lab نُقلتا من المرحلة إلى القنبلة (المرحلة صارت خيارات D-123 وغير متاحة على staging). content-engine 134 suites / 3923 tests، tsc نظيف. |
| 2026-12-05 05:20 | Dry run محلي | ✅ | 20 خانة قنبلة: place-and-map 6، visual-recognition 4، transformation-lab 4، mob-drops 3، crafting-grid 3 (Anvil بلا Block of Iron، Fishing Rod بلا Stick، Crossbow بلا Iron Ingot). بلا موديل ولا إنفاق. |
| 2026-12-05 06:00 | القنبلة على staging (`2c8c59f8`) | ⛔ ×3 | ثلاث دفعات 20 (crafting-grid + mob-drops + transformation-lab) فشلت قبل أي مرشح: `6b135d6d` و`6b136076` `CANDIDATE_COUNT_INVALID` (21 بدل 20)، و`6b135ebc` `BOMB_IMAGE_SUBJECT_REQUIRED`. مجموع 0.1204 ر.س. دفعات القنبلة 20 لنطاقات أخرى تنجح، فالسبب عندنا: schema القنبلة يُلزم كل مرشح بـ`imageSubject`، وتوجيه خانة الـCrafting كان «لا تصف صورة» فتعارض مع «كل سؤال عن صورة واحدة». |
| 2026-12-05 06:20 | إصلاح التوجيه | ✅ محلي | خانة الـCrafting صارت «مرشح واحد عن صورة واحدة» وتعطي حقول الصورة قيمها (`Minecraft Crafting grid: <الناتج>`، والجواب في `imageMustNotShow`). المخرج يُرمى ويستبدله المحرك كما كان. فرضية لم تُجرَّب على الموديل بعد: تحتاج دمجًا ونشرًا ثم دفعة واحدة. |
| 2026-12-05 04:10 | القنبلة `6b136283` على `458f59aa` | ✅ روجعت | الإصلاح #271 نجح: 20 مرشحًا من أول محاولة، 0.1657 ر.س. لكن الموديل رقّم عناصره بخانة مزاحة، فنص خانات الـCrafting جاء من خانة ثانية (الشبكة والجواب صحيحان، السؤال لا). الجدول تحت. |
| 2026-12-05 04:40 | إصلاح ثانٍ | ✅ محلي | (1) المحرك يرمي سؤال الموديل لو يذكر عنصرًا غير ناتج الوصفة، أو جوابه المكتوب لخانة ثانية، أو ما هو سؤال خانة ناقصة، ويستخدم قالبه. (2) لا يُسأل عن عنصر اسمه داخل اسم الناتج (Diamond في Diamond Pickaxe). الخانات القابلة للسؤال 173 ← 140. content-engine 134 suites / 3933 tests. |
| 20:22 | Intake | ✅ | worktree + STATUS. لا PR مفتوح لماينكرافت. لا dataset في `content-sources/video-games/minecraft/`. |
| 20:30 | Data (أرقام) | ✅ | `gameplay-numbers.json`: 105 سجلًا، 104 verified (minecraft.wiki + Fandom، **استقلالهما جزئي**). health 46 · enchant max level 30 · duration 15 · distance/height/count 13. انظر `DATA.md`. |
| 20:45 | Engine (أرقام) | ✅ محلي | commit `0a3a8cc9` (غير مدفوع): صفّا Minecraft في `sourced-numbers.ts` (gameplay-numbers: health/distance/duration؛ enchantment-effects: variant واحد `max-level`). spec 25/25، content-engine 128 suites / 3788 tests، tsc نظيف (حسب Engine). **لا يولَّد بعد:** عطل الـslider تحت «يحتاج المحرك». |
| 20:50 | دفعة القنبلة `6b12f7ca…` | ✅ روجعت | 20 سؤالًا، الأجوبة كلها صحيحة. 18 بصورة (5 منها أُرفقت بعد مراجعتي الأولى): 17 سليمة من داخل اللعبة، و1 ملتبسة (Bee Nest: فيها Beehive أيضًا). 2 بلا صورة (Trident، Chorus Fruit). **التوصية لمعاذ (21:20):** اعتماد 17، رفض 3. |
| 21:05 | توليد بنفسي | ⛔ | معاذ أذن (عبر جلسة التنسيق: «نعم، خلهم يولدون بأنفسهم»)، لكن مصنّف auto mode منع ضغطة «توليد 20 أسئلة» (المرحلة). لم أتحايل. |
| 22:10 | المرحلة `6b12fbb8` | ✅ روجعت | 20 سؤالًا، الأجوبة صحيحة نصًا. **اعتماد 5:** Blaze Rod، Gold Ingot، Ink Sac، Slimeball، Copper Ingot. **رفض 15:** 8 بلا صورة (Boat، Stick، Anvil، Paper، Dried Kelp، Shield، Torch، Brick)؛ 4 crafting-grid **الصورة تكشف الناتج** (Enchanting Table، Bow، Bookshelf، Bucket)؛ Sponge الصورة للناتج (Sponge جاف) لا المدخل (Wet Sponge)؛ Cow→Leather وChicken→Feather ملتبسان (يسقطان لحمًا أيضًا). 0.2076 ر.س. |
| 23:50 | المرحلة جولة 2 `6b130fd8` | ✅ روجعت | نجت من نشر #250 (lease recovery، محاولات 2). 19/20 بصورة، mob-drops كلها بموب بدروب مميز، والتحويل بصورة المدخل. **اعتماد 15:** Gold Ingot، Charcoal، Blaze Rod، Stone (بعد حذف البديل «حجر ناعم»)، Nether Brick، Glass، Wither Skeleton Skull، Iron Ingot، Green Dye، Totem of Undying، Slimeball، Brick، Phantom Membrane، Ender Pearl، Ink Sac. **رفض 5:** Smooth Stone (texture مسطح غير واضح)، Shulker Shell (بلا صورة)، Copper Ingot (الصورة Exposed Copper لا Raw Copper)، Ghast Tear وWet Sponge (السؤال بلا «المميزة» والموب يسقط Gunpowder/Prismarine أيضًا). 0.20 ر.س. |
| 23:10 | المرحلة جولة 2 `6b130fd8` | 🚧 | deploy `bfcd3eee` live (Render). الدفعة أُنشئت؛ تنتظر: دفعة COD `6b130eee` ثم دمج God of War لـPR #247 ونشره (طلب جلسة التنسيق). شُغّلت 22:25 بعد رسالة God of War أن staging فارغ (محاولات 1). |
| 23:05 | إصلاحات المرحلة + PR | ✅ | `599f905f` (crafting-grid paused، mob-drops بدروب وحيد، transformation-lab صورة المدخل) + دمج staging (`9832db35`، صفّا Minecraft وGod of War معًا). content-engine 131 suites / 3850 tests، tsc نظيف. **PR #245 دُمج في staging (`bfcd3eee`) بموافقة معاذ، بعد انتهاء دفعة God of War.** |
| 22:45 | اقرأ خصمك `6b12fbcf` | ✅ روجعت | deceptive-block، 20/20 بصورة (renders)، ثلاثة خيارات متشابهة فعلًا (Andesite/Polished/Diorite…). **اعتماد 18، رفض 2:** Dark Prismarine (الصورة Prismarine Bricks، وهو أحد الخيارات = جواب خاطئ)؛ Deepslate Bricks (الصورة حجر مرصوف لا طوب). حدّي: Tinted Glass مقابل Black Stained Glass. 0.18 ر.س. |
| 21:55 | المرحلة `6b12fbb8` | 🚧 | اشتغلت فعلًا (محاولات 1). اقرأ خصمك ينتظر انتهاءها (قفل الـadmin). |
| 21:10 | توليد (بأمر معاذ المباشر «ولدها انت») | 🚧 | المرحلة `6b12fbb8…` (0.11 ر.س) واقرأ خصمك `6b12fbcf…` (0.14 ر.س)، 20 لكل منهما. «في الانتظار» يعني لا تعمل؛ ضغطت «تشغيل هذه الدفعة» للاثنتين ~21:25 (الصفحة ردّت «قيد التشغيل بالفعل»). |

## مراجعة دفعة القنبلة `6b136283` (2026-12-05) — توصية لمعاذ، لم يُضغط اعتماد ولا رفض

| الخانة | العائلة (الخطة) | السؤال | الجواب | الصورة | التوصية |
|---|---|---|---|---|---|
| #8 | مختبر التحويل | وش يطيح هذا الموب؟ | Slimeball | Slime ✅ | **اعتماد** |
| #7 | غنائم الموبات | وش يصير هذا إذا طبخته؟ | Brick | Clay Ball ✅ | **اعتماد** |
| #6 | مختبر التحويل | وش يطلع منها إذا انصهرت في الفرن؟ | Netherite Scrap | Ancient Debris ✅ | **اعتماد** («الفرن» بدل Furnace، مقبول) |
| #5 | مختبر التحويل | وش يصير هذا إذا طبخته؟ | Gold Ingot | Gold Ore ✅ | **اعتماد** |
| #3 | طاولة التصنيع | كمّل الوصفة: وش الشي الناقص؟ | Stone | شبكة Redstone Repeater ناقصها Stone ✅ | **اعتماد** |
| #1 | مختبر التحويل | لو حطيت هذا في الـFurnace، وش يطلع لك؟ | Gold Ingot | Gold Ore مع Raw Gold | رفض: يكرر جواب #5 |
| #2 | مختبر التحويل | وش يصير هذا إذا طبخته؟ | Sponge | Sponge جاف (الناتج) | رفض: الصورة يجب أن تكون Wet Sponge |
| #4 | مختبر التحويل | لو حطيت هذا في الـFurnace، وش يطلع لك؟ | Iron Ingot | لا صورة | رفض: بلا صورة |
| #11 | مختبر التحويل | وش يطيح هذا الموب لما يموت؟ | Gunpowder | لا صورة | رفض: بلا صورة (أو ارفع صورة Creeper) |
| #17 | مختبر التحويل | وش يطيح هذا الموب؟ | Phantom Membrane | لا صورة | رفض: بلا صورة (أو ارفع صورة Phantom) |
| #20 | مختبر التحويل | وش يطيح هذا الموب؟ | Blaze Rod | لا صورة | رفض: بلا صورة (أو ارفع صورة Blaze) |
| #10 | غنائم الموبات | وش الناقص عشان تطلع Book؟ | Paper | لقطة Crafting كاملة تكشف الـPaper | رفض: كتبه الموديل لا المحرك، والصورة تكشف الجواب |
| #16 | غنائم الموبات | وش الناقص عشان تطلع Note Block؟ | Redstone Dust | لا صورة | رفض: كتبه الموديل، بلا شبكة |
| #15 | طاولة التصنيع | وش الناقص عشان تطلع Spyglass؟ | Redstone Dust | شبكة Note Block | رفض: السؤال لخانة ثانية |
| #14 | طاولة التصنيع | وش الناقص عشان تطلع Cake؟ | Copper Ingot | شبكة Spyglass | رفض: السؤال لخانة ثانية |
| #13 | طاولة التصنيع | وش الناقص عشان تطلع Diamond Sword؟ | Milk Bucket | شبكة Cake | رفض: السؤال لخانة ثانية |
| #12 | طاولة التصنيع | وش يصير هذا إذا طبخته؟ | Stick | شبكة Diamond Sword | رفض: سؤال Furnace على شبكة Crafting |
| #9 | طاولة التصنيع | كمّل الوصفة: وش الشي الناقص؟ | — | شبكة | تعثّر تدقيق الحقائق (المحرك) |
| #18 | طاولة التصنيع | وش الناقص عشان تطلع Diamond Pickaxe؟ | Diamond | شبكة | رفضه المحرك: ANSWER_LEAKAGE |
| #19 | غنائم الموبات | وش الناقص عشان تطلع Diamond Pickaxe؟ | — | — | رفضه المحرك: ANSWER_LEAKAGE |

**الخلاصة:** اعتماد 5، رفض 12، و3 أوقفها المحرك. أخطاء الحقائق صفر: كل سؤال كتبه الموديل جوابه صحيح لسؤاله. السقوط له ثلاثة أسباب:
1. **إزاحة الخانات:** الموديل وضع كل عنصر بخانة مزاحة. لا يضر الأسئلة اللي يكتبها الموديل بالكامل، لكن يكسر الشبكات لأن المحرك يركّب نص الموديل على شبكته. الإصلاح الثاني يحمي الشبكات. السبب العام (السطر يعرض `Slot #N` من 1 والـschema يطلب `slotIndex` من 0) يخص كل النطاقات، فهو follow-up للمحرك.
2. **صور الموبات:** 5 بلا صورة (Blaze، Creeper، Phantom، Iron، و#16). الاسترجاع لا يجد صورة نظيفة للموب داخل اللعبة.
3. **Diamond Pickaxe:** الجواب داخل اسم الناتج. صار ممنوعًا في التخطيط.

## يحتاج معاذ

0. **(2026-12-05) نقل mob-drops وtransformation-lab من المرحلة إلى القنبلة.** كانتا للمرحلة وحدها (D-114)؛ المرحلة صارت خيارات (D-123) ولم تصل staging، والسؤالان «اكتب الاسم» يناسبان القنبلة. نُقلتا لتجربة دفعة القنبلة. إن أردتهما للمرحلة بخيارات، يُرجَع `pausedFor` في الكتالوج.

1. **لا تولّد مين أقرب** لماينكرافت الآن (عطل الـslider).
2. القنبلة `6b12f7ca`: اعتماد 17 ورفض 3 (Trident، Chorus Fruit: بلا صورة؛ Bee Nest: صورة ملتبسة).

## مراجعة المرحلة → إصلاحات مطلوبة (للجولة 2)

- **crafting-grid (Families/Engine):** صور الوصفات الجاهزة (wiki) تعرض خانة الناتج دائمًا = تسريب. 4/4 مرفوضة. الحل: composer يرسم الشبكة بلا ناتج، أو قص خانة الناتج. حتى ذلك **تُركن**.
- **mob-drops (Families):** فقط موبات لها Drop مميز واحد (Blaze، Squid، Slime، Creeper، Ghast…) — لا Cow/Chicken/Pig.
- **transformation-lab (Families/Engine):** الصورة يجب أن تكون المدخل لا الناتج (Wet Sponge لا Sponge).
- **تغطية الصور:** 8/20 بلا صورة (عناصر بسيطة: Stick، Paper، Torch…).

## يحتاج المحرك

- **ترتيب خيارات اقرأ خصمك:** في `6b12fbcf` الإجابة الصحيحة لم تأتِ أولًا في أي من الـ20 (ثانية 12، ثالثة 8). لم أجد خلطًا للخيارات في `ryo-gameplay.plugin.ts`. إن كان الترتيب يصل للاعب كما هو، فهو تلميح. يحتاج تأكيدًا.

0. **زر التشغيل = دفعة واحدة لكل حساب admin:** `engine-job-admin.service.ts` ~L1944 يرد `alreadyRunning` (201، بلا أثر) إذا عند نفس الـadmin دفعة شغالة في العملية. كل الجلسات تستخدم حساب معاذ، فضغطتي على المرحلة/اقرأ خصمك ضاعت (attempts 0) لأن دفعة God of War كانت شغالة. الواجهة تقول «قيد التشغيل بالفعل بواسطة مشرف آخر». ليس عطلًا قاتلًا، لكنه يجعل الدفعات تمشي واحدة واحدة.

1. **`sourcedNumberSlider` يكشف الجواب في القيم الصغيرة المدوّرة** (`sourced-numbers.ts`): الخطوة = أكبر رقم مدوّر يقسم القيمة، فيصير الـslider 3–5 نقاط. أمثلة: Warden 500 → 0–1500 خطوة 500؛ Cow 10 → 0–30 خطوة 10؛ Sharpness 5 → 0–15 خطوة 5؛ موبات 20 HP → 0–50 خطوة 10. 38 من 104 سجلات ماينكرافت (و1 من 86 في GTA: GTA V = 5). الإصلاح المقترح: سقف للخطوة بحيث لا تقل النقاط عن ~20. وبالعكس 29,999,984 خطوته 1.
2. `mustMention` بالـsubstring: سؤال عن Wither Skeleton يمر لسجل Wither (وPiglin/Piglin Brute، Spider/Cave Spider، Guardian/Elder Guardian).
3. `sourced-number-question.service.ts`: `playerReasoningStrategy` مكتوب لأسعار GTA («its class, its store…») ويصل لأسئلة ماينكرافت.

## الإقفال (2026-12-04 22:43)

| العائلة | التحدي | النتيجة |
|---|---|---|
| place-and-map + visual-recognition | القنبلة | `6b12f7ca`: 17 معتمد / 3 مرفوض |
| deceptive-block | اقرأ خصمك | `6b12fbcf`: 18 / 2 |
| mob-drops + transformation-lab | المرحلة | جولة 1 `6b12fbb8`: 5 / 15 → إصلاح الكتالوج (PR #245) → جولة 2 `6b130fd8`: 15 / 5 |
| crafting-grid | المرحلة | **مؤجلة:** صور الوصفات تكشف الناتج؛ تحتاج composer يرسم الشبكة بلا ناتج |
| gameplay-numbers + enchantment-effects | مين أقرب | **مؤجلة على المحرك:** البيانات (104 verified) والصفوف مدموجة (#245)، لكن `sourcedNumberSlider` يكشف الجواب في 38/104. تُولَّد بعد إصلاحه |
| world-interactions | — | مؤجلة: لوحة من صورتين |
| recognize-sound | — | مؤجلة: لا مسار صوت |
| resource-anchors | — | مؤجلة: تحتاج حقائق مرجعية موثّقة |

الإنفاق على staging: ~0.95 ر.س لأربع دفعات.

### طلب الإقفال لمعاذ (لا شيء منه نُفّذ)

1. **الكود للإنتاج:** PR #245 (`bfcd3eee` على staging): كتالوج Minecraft (crafting-grid paused، mob-drops، transformation-lab، enchantment-effects = max-level) وصفّا sourced-numbers. يصل الإنتاج مع دمج staging → main.
2. **البيانات للإنتاج:** `content-sources/video-games/minecraft/gameplay-numbers.json` (يُنسخ مع صورة Docker، لا خطوة إضافية).
3. **دفعات الإنتاج (Claude API):** القنبلة 40، اقرأ خصمك 40، المرحلة 40 (mob-drops + transformation-lab). مين أقرب: 30 **بعد** إصلاح الـslider فقط.
4. **قبل المرحلة في الإنتاج:** يُستحسن فرض «الصورة لا تُظهر الإجابة» على مستوى العائلة في المحرك (اليوم تعليمات للموديل فقط).
