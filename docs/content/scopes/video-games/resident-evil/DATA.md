# DATA — video-games / resident-evil · missing-symbol (اقرأ خصمك)

تاريخ القراءة: 2026-12-12 · دور Data. الملف: `content-sources/video-games/resident-evil/symbol-puzzles.json` (صف لكل لغز: الجزء، المكان، اللغز، الجواب، القطع اللي تعرضها اللعبة نفسها كخيارات غلط، المصادر، صور مرشحة، الثقة، وحكم الفرز `screen`). السكربتات لمرة واحدة في `ai/workbench/scripts/re_symbol_*.py`.

## لماذا

دفعة staging `6b133b1d` (2026-12-05) اخترعت 20 لغز رموز مجرد (تناوب، تماثل، عدّ نقاط) من غير أي جزء، فرُكنت العائلة. هذا الملف قائمة ألغاز حقيقية من الأجزاء الرئيسية، والعائلة تُسحب منها فقط عبر `bank`.

## العدد

- **61 صفًا** على RE1 (1996)، REmake، RE2 (1998)، RE2 (2019)، RE3 (1999)، RE3 (2020)، RE4 (2005)، RE4 (2023)، RE7، Village. بعضها ملاحظات «لا يوجد لغز» (RE3 2020 مثلًا) لا ألغاز.
- **الثقة:** verified (مصدران مستقلان متفقان) **45** · single **14** · disputed **2**.
- **الفرز:** **bank 10** · held 1 · dropped 50.

## البنك (10، كلها verified بمصدرين، وكل الخيارات قطع حقيقية من نفس الجزء)

| الجزء | اللغز | الجواب | الخيارات الغلط |
|---|---|---|---|
| RE2 (1998) | تمثال العذراء، القاعة الرئيسية | Unicorn Medal | Eagle Medal، Wolf Medal، Jaguar Stone |
| RE2 (1998)، كلير | لوحة مكتب آيرنز (جاكوار + نسر + ؟) | Serpent Stone | Eagle Medal، Wolf Medal، Unicorn Medal |
| RE4 (2023) | تمثال الكيميرا، القاعة الكبرى | Serpent Head | Unicorn Horn، Apostate's Head، Blasphemer's Head |
| RE4 (2023) | جدارية الفارس المنصَّب، غرفة الكنز | Golden Sword | Iron Sword، Bloodied Sword، Rusted Sword |
| RE7 | قاعدة الظل، القاعة الرئيسية | Wooden Statuette | Stone Statuette، Ox Statuette، Toy Axe |
| Village | قارورة هايزنبرغ | Torso Flask | Head/Arms/Legs Flask |
| Village | قارورة مورو | Arms Flask | Head/Torso/Legs Flask |
| Village | متاهة خزان مورو | Mermaid Ball | Iron Horse، Flower Swords، Sun and Moon Ball |
| Village | متاهة مصنع هايزنبرغ | Iron Horse Ball | Mermaid، Flower Swords، Sun and Moon Ball |
| Village | متاهة قلعة ديميتريسكو | Flower Swords Ball | Iron Horse، Mermaid، Sun and Moon Ball |

أسماء الخيارات بالإنجليزي كما تكتبها اللعبة (تحققت من كل اسم على صفحة Evil Resource الخاصة به في 2026-12-12).

**capacity = 10.** صادقة لا أكثر: RE1 وREmake وRE3 وRE3 (2020) ما لها ولا صف يمر. وقوارير Village وكراتها تختبر نفس معرفة شعارات اللوردات، فما يجتمع أكثر من اثنين منها في دفعة حتى 7 أسئلة (`subject[0]` المشترك «Village Lord flask» / «Village Lord ball»).

## ليش سقط الباقي (الأنماط)

- **الشعار يسمّي الجواب:** باب عليه خوذة ← Helmet Key؛ أبواب مفاتيح الغراب/العقرب/الأفعى في RE7؛ برج الغضب ← Mask of Rage؛ فتحة الثور ← Ox Statuette؛ «Place your wisdom here» ← Book of Wisdom.
- **بحث في الدليل:** أقفال رموز تماثيل RE2 (2019) (Lion, Twig, Eagle… من دفتر في اللعبة، وأسماء الرموز مختلَف عليها: Jar/Aquarius، Maid/Woman)؛ أي جدار يحمل أي قطعة شطرنج؛ أي مفتاح يفتح أي باب؛ ترتيب الشعارات في REmake.
- **ما فيه قطعة ناقصة واحدة:** شعارات RE1 الأربعة تنحط بأي ترتيب؛ جواهر RE3 (2020) بأي ترتيب؛ ألغاز الدوران والأجراس والتماثيل في Village وRE4 (2023).
- **زوج فقط أو خيارات من نوع ثاني:** ميداليات النسر/الذئب، تاجي RE4، جواهر بوابة RE3 (خياراتها «Ball» والجواب جوهرة: الشكل يفضح الجواب).
- **held:** قطع شطرنج ليون في RE2 (1998): الجواب Bishop Plug موثّق، لكن Queen/Pawn ما توجد في 1998 (من نسخة 2019)، وقاعدة المالك أن الخيارات من اللعبة نفسها.
- **disputed:** مكان متاهة كرة بينيفينتو (Evil Resource: حديقة بيت بينيفينتو؛ Fandom: القرية)؛ حل تماثيل Hall of Ablution.

## المصادر

- **Evil Resource** (صفحات العناصر لكل جزء؛ أدلة الألغاز لـRE1 فقط) · **Resident Evil Wiki (Fandom)** عبر `api.php` · **PowerPyx** · **GamesRadar** · **PC Gamer** · **Gameranx** · **GamePressure** · **Vandal**.
- **محظور/فشل:** StrategyWiki (Cloudflare 403)، روابط أدلة Evil Resource (404)، Push Square (فارغ). ludo.guide تجاهلناه (يخترع ظل عنكبوت لـOx Statuette، يخالف Evil Resource وFandom).

## الصور

- كل صف فيه `pictures` بـ`showsAnswer`. أغلب الصور من Fandom وأدلة الألعاب، **وأغلبها لم يُفتح** (مكتوب في `note`). الحقوق **unknown** (فن Capcom عبر مواقع معجبين) — D-012.
- العائلة الآن نصّية (`evidenceType: none`)، فلا يُبحث عن صورة. **الفجوة:** البنك لا يقدر يثبّت صورة بعينها لكل لغز (لا يوجد `picture` في `FamilyBankEntry`). أصغر تغيير مقترح: حقل اختياري `picture: PinnedMedia` في مدخل البنك يُمرَّر كصورة مثبّتة، بنفس شكل `pinnedMediaOf` المستعمل في «لا تحرقها». غير منفّذ هنا.

## الربط

- `missing-symbol` في `ai/.opencode/skills/worlds/video-games/scopes/resident-evil/KNOWLEDGE.md`: `bank` (10)، `capacity: 10`، `answerModes: ["multiple_choice"]` (البنك يكتب أربعة خيارات، D-043)، والوصف يمنع أي لغز خارج البنك. فُتحت `active` لاقرأ خصمك **نصّية بلا صورة** بقرار المالك 2026-12-12 (انظر `STATUS.md`).
- الـspec `video-games-family-catalog.spec.ts` يقفل: البنك = صفوف `bank` في الملف، كلها verified بمصدرين، كل خيار غلط من `distractors` اللي سجّلها Data، والسؤال لا يذكر جوابه.

---

# DATA — video-games / resident-evil · where-it-happens (اقرأ خصمك)

تاريخ القراءة: 2026-12-12 · دور Data. الملف: `content-sources/video-games/resident-evil/locations.json` (صف لكل مكان: الجزء، النسخ اللي فيها المكان، الحقبة، الشهرة، المصادر باقتباساتها، الحكم). سكربت البنك لمرة واحدة: `ai/workbench/scripts/re_where_it_happens_bank.py`.

## العدد

- **38 صفًا** على الأجزاء الأساسية وRequiem: verified **32** · single **6** · disputed **0**، و10 أماكن مستبعدة.
- **المصادر:** Resident Evil Wiki (Fandom) عبر `api.php`، وEvil Resource (خرائط كل جزء)، وWikipedia، وGamepressure. كل اقتباس تأكدنا إنه موجود حرفيًا في الصفحة.
- **المستبعد:** RPD، Raccoon City وأحياؤها، Spencer Mansion، جبال Arklay، مصنع أمبريلا الكيميائي، Gun Shop Kendo، ميتم راكون، مجاري راكون (كلها في أكثر من جزء أو يعرفها كل أحد)، وAncient Village وقرية RE4 (اسمها فيه «Village»).

## البنك (18، كلها verified بمصدرين؛ كان 15 قبل Requiem)

| الجزء | الأماكن |
|---|---|
| RE0 | Ecliptic Express، Umbrella Executive Training School |
| RE2 | NEST |
| Code: Veronica | Rockfort Island، Antarctic Base |
| RE4 | Salazar Castle |
| RE5 | Kijuju |
| RE6 | Tall Oaks، Lanshiang، Edonia |
| RE7 | Baker Estate، Salt Mine |
| Village | House Beneviento، Heisenberg's Factory، Moreau's Reservoir |
| Requiem | Wrenwood Hotel، Rhodes Hill Chronic Care Center، ARK |

- **الأصل وريميكه جزء واحد:** الخيار «Resident Evil 4» يعني 2005 و2023، ولا خياران لنسختين من نفس الجزء. والأول اسمه «Resident Evil (1996)» لأن «Resident Evil» وحده داخل كل اسم ثاني (البنك يرفضه)، وهو مشتت بس.
- **ليش سقط الباقي من الـ32:**
  - مكان في نسخة واحدة من جزء له ريميك: Saint Michael Clock Tower وRaccoon Park (انشالوا من ريميك RE3)، Aqua Ring (REmake بس)، Guardhouse (اسمه Residence في REmake)، Raccoon General Hospital (الناقد: اسمه غير في ريميك RE3).
  - اسم عام ما يتعرّف: The Island، Old House، Guest House، Treatment Plant، Experimental Facility.
  - تكرار: Rockfort Airport وRockfort Prison ومركز التدريب (الناقد: نفس «Rockfort» ونفس الجواب)؛ Castle Dimitrescu (الناقد: مشهورة برّا اللاعبين، فما فيه قراءة في اقرأ خصمك).
  - **Requiem** (3 أماكن موثّقة): كانت برّا حدود السكوب. المالك أدخلها في 2026-12-12، والقسم تحت يشرح.
- **الخيارات** أجزاء من نفس الحقبة أو قريبة، ولكل خيار غلط سبب يغري. NEST ما يجي معه RE3 خيار (ريميك RE3 فيه «NEST 2»). أماكن لوردات Village تشارك موضوعًا أول واحدًا، ومدن RE6 الثلاث بعد، فما يطلع منها أكثر من واحد في دفعة.
- **capacity = 15.** RE1 وRE3 ما لها ولا مكان يمر، والتصميم كان يتوقع 40.

## Requiem (قرار المالك 2026-12-12)

- **الإضافة:** الأماكن الثلاثة الموثّقة في `locations.json` دخلت البنك بنفس القواعد.
  - كل مكان له مصدران: Resident Evil Wiki، ومعها Wikipedia لـWrenwood وEvil Resource للاثنين الباقيين.
  - حقل الظهور (appearance) في صفحة Fandom لكل واحد فيه Requiem بس، قُرئ عبر `api.php` في 2026-12-12.
  - ولا اسم فيها يكشف الجزء.
- **ARK:** اسمه في السؤال «ARK».
  - صندوق المعلومات في Fandom وخرائط Evil Resource («ARK (West)»، «ARK B1») يسمّونه ARK.
  - «ARK Laboratory» عنوان الصفحة بس، وصار في `nameVariants`.
  - المكان تحت Raccoon City، فـRE2 (NEST) وRE1 (مختبر Arklay) خيارات غلط تغري، وما يعني هذا إنه موجود فيهما.
- **الخيارات:**
  - Wrenwood: RE7، RE6، RE2.
  - Rhodes Hill: RE3 (فيها مستشفى)، RE7، RE0.
  - ARK: RE2، RE (1996)، Code: Veronica.
- **Requiem كخيار غلط:**
  - في Tall Oaks، بدل RE4: مدينة أمريكية وفيها Leon.
  - في Baker Estate، بدل RE6: أحداثها في أمريكا.
- **السعة:** **18** = البنك.
- **ما راجعها الناقد بعد.**
