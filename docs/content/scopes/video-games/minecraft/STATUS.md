# STATUS — video-games / minecraft

- **الفرع:** `scope/video-games-minecraft` (worktree `~/akwaan-minecraft`، من `origin/staging` b1c305dc).
- **DAY-PLAN:** الخطوة 2 (إقفال سكوب). البداية **20:22** (+03، 2026-12-04). النهاية: —
- **المرحلة الحالية:** بانتظار دفعات معاذ (القنبلة، المرحلة، اقرأ خصمك). Data يبني dataset الأرقام بالتوازي.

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
| 20:22 | Intake | ✅ | worktree + STATUS. لا PR مفتوح لماينكرافت. لا dataset في `content-sources/video-games/minecraft/`. |
| 20:30 | Data (أرقام) | ✅ | `gameplay-numbers.json`: 105 سجلًا، 104 verified (minecraft.wiki + Fandom، **استقلالهما جزئي**). health 46 · enchant max level 30 · duration 15 · distance/height/count 13. انظر `DATA.md`. |
| 20:45 | Engine (أرقام) | ✅ محلي | commit `0a3a8cc9` (غير مدفوع): صفّا Minecraft في `sourced-numbers.ts` (gameplay-numbers: health/distance/duration؛ enchantment-effects: variant واحد `max-level`). spec 25/25، content-engine 128 suites / 3788 tests، tsc نظيف (حسب Engine). **لا يولَّد بعد:** عطل الـslider تحت «يحتاج المحرك». |
| 20:50 | دفعة القنبلة `6b12f7ca…` | ✅ روجعت | 20 سؤالًا، الأجوبة كلها صحيحة. 18 بصورة (5 منها أُرفقت بعد مراجعتي الأولى): 17 سليمة من داخل اللعبة، و1 ملتبسة (Bee Nest: فيها Beehive أيضًا). 2 بلا صورة (Trident، Chorus Fruit). **التوصية لمعاذ (21:20):** اعتماد 17، رفض 3. |
| 21:05 | توليد بنفسي | ⛔ | معاذ أذن (عبر جلسة التنسيق: «نعم، خلهم يولدون بأنفسهم»)، لكن مصنّف auto mode منع ضغطة «توليد 20 أسئلة» (المرحلة). لم أتحايل. |
| 22:10 | المرحلة `6b12fbb8` | ✅ روجعت | 20 سؤالًا، الأجوبة صحيحة نصًا. **اعتماد 5:** Blaze Rod، Gold Ingot، Ink Sac، Slimeball، Copper Ingot. **رفض 15:** 8 بلا صورة (Boat، Stick، Anvil، Paper، Dried Kelp، Shield، Torch، Brick)؛ 4 crafting-grid **الصورة تكشف الناتج** (Enchanting Table، Bow، Bookshelf، Bucket)؛ Sponge الصورة للناتج (Sponge جاف) لا المدخل (Wet Sponge)؛ Cow→Leather وChicken→Feather ملتبسان (يسقطان لحمًا أيضًا). 0.2076 ر.س. |
| 23:05 | إصلاحات المرحلة + PR | ✅ | `599f905f` (crafting-grid paused، mob-drops بدروب وحيد، transformation-lab صورة المدخل) + دمج staging (`9832db35`، صفّا Minecraft وGod of War معًا). content-engine 131 suites / 3850 tests، tsc نظيف. **PR #245 إلى staging، بانتظار موافقة معاذ.** |
| 22:45 | اقرأ خصمك `6b12fbcf` | ✅ روجعت | deceptive-block، 20/20 بصورة (renders)، ثلاثة خيارات متشابهة فعلًا (Andesite/Polished/Diorite…). **اعتماد 18، رفض 2:** Dark Prismarine (الصورة Prismarine Bricks، وهو أحد الخيارات = جواب خاطئ)؛ Deepslate Bricks (الصورة حجر مرصوف لا طوب). حدّي: Tinted Glass مقابل Black Stained Glass. 0.18 ر.س. |
| 21:55 | المرحلة `6b12fbb8` | 🚧 | اشتغلت فعلًا (محاولات 1). اقرأ خصمك ينتظر انتهاءها (قفل الـadmin). |
| 21:10 | توليد (بأمر معاذ المباشر «ولدها انت») | 🚧 | المرحلة `6b12fbb8…` (0.11 ر.س) واقرأ خصمك `6b12fbcf…` (0.14 ر.س)، 20 لكل منهما. «في الانتظار» يعني لا تعمل؛ ضغطت «تشغيل هذه الدفعة» للاثنتين ~21:25 (الصفحة ردّت «قيد التشغيل بالفعل»). |

## يحتاج معاذ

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
