# التحديات المقفلة في عالم الألعاب: عائلة مفتوحة لكل تحدٍّ

- **التاريخ:** 2026-12-12
- **الحالة:** 🟡 مقترح للمالك، **لا شيء مفعّل**. كل عائلة جديدة أو زاوية جديدة في الكتالوج `paused` وتنتظر موافقة معاذ. ما فيه دفعة توليد ولا تجربة مدفوعة.
- **الفرع:** `claude/design-locked-challenges-5a7566` ← PR إلى `staging`.
- **المراجع:** `AGENTS.md`؛ القرارات D-040، D-041، D-042، D-043، D-114، D-116، D-121، D-123، D-124، D-130، D-132، D-133، D-137؛ ملفات `SKILL.md` للتحديات الثلاثة؛ `KNOWLEDGE.md` لكل سكوب؛ `STATUS.md` لكل سكوب (سبب الإيقاف)؛ جرد 2026-12-12.

## الخلاصة

| التحدي المقفل | المسار المقترح | من وين الجواب | الثقة |
|---|---|---|---|
| اقرأ خصمك · Overwatch | إحياء `odd-ability` بنسخة نصية (أسماء القدرات بدل الأيقونات) + عائلة جديدة `wrong-role` | صفحات الأبطال الرسمية، مثبّتة على Season | عالية |
| اقرأ خصمك · Valorant | عائلتان جديدتان: `wrong-role` و`ability-owner` | قائمة العملاء الرسمية، مثبّتة على Patch | عالية |
| اقرأ خصمك · Call of Duty | بيت ثاني لـ`killstreak-recognition` («أي Killstreak يحتاج 11 قتلة؟») + بيت ثاني لـ`place-and-map` («أول جزء نزلت فيه») | جداول الـkillstreaks والخرائط لكل جزء في ويكي السلسلة | متوسطة إلى عالية |
| اقرأ خصمك · GTA | بيت ثاني لـ`mission-memory` («مين يعطيك المهمة؟») | خانة «Mission giver» في صفحة كل مهمة بويكي GTA | عالية |
| اقرأ خصمك · Resident Evil | عائلتان جديدتان: `inventory-items` (زاوية «وش يسوي؟») و`where-it-happens` | Evil Resource (نفس مصدر الوصفات D-137) وويكي السلسلة | متوسطة إلى عالية |
| القنبلة · Resident Evil | نفس العائلة الجديدة `inventory-items` (زاوية «وش اسم هذا الغرض/السلاح؟») | أيقونات Evil Resource | متوسطة |
| المرحلة · God of War | بيت ثاني لـ`hidden-boss` («قتال الزعيم في أي جزء؟»)، نصي | قائمة الزعماء لكل جزء في ويكي السلسلة | عالية |
| فكرة المالك `which-entry` «أي جزء هذا؟» | اقرأ خصمك في GTA وRE، المرحلة في GoW (بدل `which-game` أو معه، تختار)، والمرحلة في FIFA بالقائمة الرئيسية (القسم 8). COD: لا كعائلة؛ صوت المعلّق قالب داخل `recognize-sound` الموقوفة | بنك أجزاء السلسلة، وصورة مختارة مثبّتة على كل صف (تحتاج تعديل محرك صغير، القسم 7) | GTA متوسطة إلى عالية؛ RE وGoW متوسطة |

**القاعدة اللي مشيت عليها في كل الاقتراحات:** الجواب والخيارات يجون من **بنك** في الكتالوج (`"bank"`، `family-bank.ts`) يبنيه Data من مصدر مغلق، والموديل يصيغ بس. هذا هو الفرق بين اللي اشتغل واللي فشل في دفعات 2026-12-04/05: كل عائلة فشلت كان الموديل فيها يخترع الأسماء (perks، Stadium، Runic Attacks، ألغاز الرموز، أزواج العائق والسلاح)، وكل عائلة نجحت كان جوابها من قائمة ثابتة (render رسمي، أرقام موثّقة، أسماء خرائط). البنك موجود في المحرك من جولات عالم الحيوانات: يكتب السؤال والخيارات والجواب الصحيح وأسباب المشتتات، ويرفض المسودة اللي تطلع عن موضوعها. ولما تكون الإجابة كتابة (القنبلة) تُقفل بقائمة `answers` (`catalog-answers.ts`)، والجواب اللي مو في القائمة يُرفض (`CATALOG_ANSWER_NOT_LISTED`).

**درس من التحقق اليوم:** Valorant بدّلت قدرة Cascade حق Harbor بـStorm Surge في Patch 11.10، وأوفرواتش شالت الرقم 2 في 2026 وأضافت أدوار فرعية غيّرتها أكثر من مرة خلال السنة. عشان كذا كل عائلة عن أسماء قدرات أو أدوار تُثبَّت على Season أو Patch، والأدوار الفرعية مستبعدة. ذاكرة الموديل هنا متأخرة بالتعريف.

## كيف تعاملت مع D-114 (بيت واحد، والمشاركة بزاوية مبرهنة)

D-114 يسمح للعائلة ببيت ثاني بثلاثة شروط: **حل مختلف** لا صياغة مختلفة، و**نوع عنصر مختلف** لا صعوبة مختلفة، وكل زاوية **تعدّي اختبار تحديها وحدها**. وعائلتان بنفس المحتوى واسمين مختلفين مرفوضتان. فقبل ما أكتب عائلة جديدة دوّرت على بيت ثاني، ورفضت البيت الثاني لما يكون نفس السؤال بخيارات:

| البيت الثاني المرفوض | ليش |
|---|---|
| Overwatch `who-said-it` ← اقرأ خصمك | نفس الحل (جملة ← بطل) بخيارات. صياغة مختلفة بس. |
| Overwatch `visual-recognition` (دولة البطل) ← اقرأ خصمك | دولة البطل موجودة أصلًا في القنبلة. نفس السؤال بلا صورة. |
| Resident Evil `survival-recipes` و`umbrella-files` ← القنبلة أو اقرأ خصمك | نفس الوصفة أو نفس الملف. D-137 يقول خيارات المرحلة من نفس الوصفات. ما فيه حل ثاني. |
| Resident Evil `umbrella-files` ← القنبلة (صورة الوحش بدل الملف) | نفس العناصر (شخصيات وB.O.W.) بدليل ثاني، فيسقط الشرط الثاني. وهي عمليًا عائلة تعرّف بصري جديدة باسم قديم. |
| God of War `gameplay-numbers` ← المرحلة | نفس رقم مين أقرب بأربع خيارات. |
| God of War `visual-recognition` ← المرحلة | نفس السؤال (صورة ← اسم) بخيارات. سابقة COD (2026-12-11) فتحتها عن قصد خلاف D-114، وما أقترح أكررها. |

---

## 1 · اقرأ خصمك في Overwatch

**البيت الثاني:** ما فيه. العوائل النشطة كلها إما قنبلة (صورة ← اسم) أو مرحلة (صوت أو جملة ← بطل)، ونقلها لاقرأ خصمك يصير نفس الحل بخيارات.

**لكن فيه عائلة لاقرأ خصمك أصلًا ومركونة بسبب الوسيط بس:** `odd-ability` «القدرة الدخيلة» (أربع أيقونات، وحدة مو حق البطل). بيتها اقرأ خصمك (EXCELLENT)، وموقوفة لأنها تحتاج تركيب صورة من أربع أيقونات. **النسخة النصية تشيل العائق:** أربع قدرات بأسمائها بدل أيقوناتها. هذا نفس فرع «القدرة الدخيلة» اللي اعتمده معاذ في مارفل رايفلز (D-132). فأضفت للعائلة قالبين: `ability-icons` (الأيقونات، موقوف) و`ability-names` (النص، موقوف لين الموافقة).

**وعائلة جديدة:** `wrong-role` «الدور الغلط»، نفس عائلة مارفل رايفلز (D-132) اللي قال عنها معاذ «excellent» في دفعة staging. أوفرواتش لعبة أبطال بأدوار مثل مارفل رايفلز، فالدور هنا معرفة أصلية في السكوب وليست زاوية منسوخة (D-041).

**هل الصوت يعطي زاوية ثانية لاقرأ خصمك؟ (فحص بطلب جلسة الجرد، 2026-12-12)** صفحات Quotes في ويكي Overwatch فيها مئات الملفات لكل بطل (D.Va وحدها قرابة 930)، واسم كل ملف فيه نص الجملة («D.Va - Nothing gets past me.ogg»)، والمحرك يقرأ هالويكي من قبل (`fandomWiki: "overwatch"`، D-130). المصدر موجود، لكن:

- **«جملة بصوتها ← مين القائل؟» في اقرأ خصمك:** نفس حل `who-said-it` (جملة مكتوبة ← بطل) و`recognize-sound` (صوت ← بطل)، وبيتهم المرحلة. خيارات بدل خيارات، فهي إعادة تغليف ومرفوضة (D-114). وفوق هذا، الصوت نفسه يكشف البطل لأي أحد يعرف أصواتهم، فالثقة تقرب من 100% وتموت القراءة (اختبار اليقين).
- **زاوية مختلفة فعلًا:** «D.Va تقول هالجملة لمين؟». جمل التفاعل بين الأبطال (pre-match interactions)، والجواب البطل اللي تكلّمه مو المتكلم. الحل هنا معرفة علاقات الأبطال، ونوع الجواب مختلف. لكن الصوت ما يضيف شي للحل (المتكلم مكتوب بالسؤال)، والطرف الثاني ما يجي من اسم الملف، يجي من نص الصفحة نفسها، فيحتاج Data يقرأ قسم التفاعلات. أخليها **فكرة لاحقة بلا كتالوج**، ولو انفتحت تكون نصية، وما أحشر الصوت فيها.
- **الفايدة الأكيدة:** اسم الملف اللي فيه النص يخلّي جمل `who-said-it` و`recognize-sound` في المرحلة قابلة للتحقق حرفيًا. هذا يقوّي البيت الحالي، وما يفتح اقرأ خصمك.

ما اقترحت `ultimate-owner` لأوفرواتش: أسماء الألتمت تتقاطع مع `recognize-sound` في المرحلة (الألتمت يُسمع ويُسأل لمين، D-130)، ومع `odd-ability` بالنص. كفاية عائلتين.

### `odd-ability` · قالب `ability-names` (موجودة، تُفتح بالنص)
- **الفكرة:** أربع قدرات بأسمائها في اللعبة، ثلاث لبطل وواحدة دخيلة. السؤال «أي قدرة مو حق Kiriko؟».
- **اللحظة:** الدخيلة تشبه قدرات البطل بالاسم أو بالفكرة (Swift Strike حق Genji بين قدرات Kiriko). اللي يعرف يتردد، واللي ما يعرف يتصنّع الثقة.
- **الجواب من:** بنك قدرات من صفحات الأبطال الرسمية في overwatch.blizzard.com، مثبّت على Season. ممنوع اسم قدرة فيه اسم البطل.
- **الوسيط:** بلا. **السعة:** قرابة 40 (أبطال كثيرين، بس الدخيلة لازم تغري فعلًا).
- **المخاطر:** إعادة تصميم قدرة في Season جديد. البنك يحمل رقم الـSeason ويُراجع مع كل Season.

### `wrong-role` «الدور الغلط» (جديدة)
- **الفكرة:** أربعة أبطال، ثلاثة من دور واحد (Tank أو Damage أو Support) وواحد لا. السؤال «مين فيهم مو Damage؟» أو «مين فيهم Tank؟».
- **اللحظة:** كل سؤال فيه بطل شكله أو أسلوبه يوحي بدور ثاني (Bastion روبوت ضخم وهو Damage، Illari معها بندقية وهي Support). **ممنوع** السؤال القائم على بطل تغيّر دوره قبل (Doomfist، Symmetra): هذا شك بين اللاعب والسؤال، مو بين اللاعبين (D-040، ملاحظة الناقد).
- **الجواب من:** صفحة الأبطال الرسمية (فلتر الدور)، مثبّتة على Season. الأدوار الفرعية مستبعدة.
- **الوسيط:** بلا. **السعة:** 25.
- **المخاطر:** الأبطال المشهورين يخلّون السؤال محسوم. البنك يشترط بطل «يلخبط» في كل سؤال.

## 2 · اقرأ خصمك في Valorant

**البيت الثاني:** ما فيه. العوائل النشطة: `visual-recognition` (قنبلة، صورة سلاح أو عميل) و`recognize-sound` (مرحلة، صوت الألتمت). الصورة والصوت بخيارات نفس الحل.

**عائلتان جديدتان** بنفس نموذج D-132:

### `wrong-role` «الدور الغلط»
- أربعة عملاء، ثلاثة من دور (Duelist، Initiator، Controller، Sentinel) وواحد لا. أربعة أدوار تعطي تنويع أكثر من أوفرواتش.
- **اللحظة:** Clove تنلعب كأنها Duelist وهي Controller؛ KAY/O يعطّل القدرات فيبان Sentinel وهو Initiator؛ العملاء الجدد ما يعرف أدوارهم إلا اللي يلعب.
- **الجواب من:** قائمة العملاء الرسمية في playvalorant.com، مثبّتة على Patch. **السعة:** 20.

### `ability-owner` «القدرة لمين؟»
- اسم قدرة عادية أو Signature ← العميل، أو «أي قدرة مو حق Clove؟». **الألتمت مستبعد** لأنه مكان `recognize-sound` في المرحلة (D-133).
- **اللحظة:** الخيارات الأربعة من نفس الدور، فالدخان يشبه الدخان والفلاش يشبه الفلاش.
- **الجواب من:** بيانات العملاء الرسمية، مثبّتة على Patch. **السعة:** 50.
- **المخاطر:** Riot تغيّر القدرات (Harbor في 11.10). ممنوع القدرات اللي يعرفها كل أحد (Tailwind، Updraft).

## 3 · اقرأ خصمك في Call of Duty

COD ما فيه أبطال ولا أدوار، فنموذج D-132 ما يركب. لكن فيه **بيتين ثانيين حقيقيين**:

### `killstreak-recognition` · بيت ثاني «كم قتلة؟» (`kill-cost`)
- **البيت الأول (القنبلة):** صورة الـkillstreak ← اسمه. **الثاني (اقرأ خصمك):** الجزء وعدد القتلات مكتوبين ← أي killstreak يحتاج هالعدد، والخيارات أسماء killstreaks من نفس الجزء. السؤال يقول «بدون Hardline» (الـperk ينقّص قتلة).
- **ليش زاوية مختلفة:** الحل تذكّر سلّم المكافآت مو تعرّف بصري، والدليل رقم مو صورة. وعدد القتلات لحظة COD أصلية: «كم باقي لي على الـChopper Gunner؟».
- **الجواب من:** جدول الـkillstreaks لكل جزء في ويكي السلسلة. **فقط الأجزاء اللي سلّمها بالقتلات** (CoD4، World at War، MW2 2009، Black Ops، MW3 2011). Black Ops II وبعده بالنقاط، مستبعدة. **السعة:** قرابة 30.
- **المخاطر:** D-042 يقول اقرأ خصمك ما يكون كله أرقام، فالخيارات أسماء مو أرقام. والـNuke (25) يعرفه كل أحد فهو مستبعد، وما يجتمع خياران بنفس العدد (Chopper Gunner وAC130 الاثنين 11).

### `place-and-map` · بيت ثالث «أول جزء نزلت فيه» (`debut-game`)
- **البيت الأول والثاني:** صورة ← اسم الخريطة (القنبلة والمرحلة). **الثالث:** اسم الخريطة مكتوب ← أول جزء نزلت فيه.
- **ليش زاوية مختلفة:** الحل تاريخ السلسلة مو التعرّف، والجواب جزء مو خريطة. والشك حقيقي لأن خرائط كثيرة رجعت ريميك (Rust، Shipment، Terminal).
- **الجواب من:** خانة «first appearance» في صفحة كل خريطة. **السعة:** قرابة 60.
- **المخاطر:** هذي ثالث مهمة لنفس العائلة بعد ما فتحها معاذ للمرحلة خلاف D-114 (2026-12-11). أقدّمها كخيار ثاني؛ لو تبي بيت واحد بس فـ`kill-cost` تكفي. وغموض MW2 وMW3 (اسم لجزأين) يُحل بكتابة السنة دائمًا.

## 4 · اقرأ خصمك في GTA

### `mission-memory` · بيت ثاني «مين يعطيك المهمة؟» (`mission-giver`)
- **البيت الأول (المرحلة):** لقطة مهمة ← اسم المهمة. **الثاني (اقرأ خصمك):** اسم المهمة والجزء مكتوبين ← الشخصية اللي تعطيها.
- **ليش زاوية مختلفة:** الحل تذكّر القصة مو التعرّف على لقطة، والجواب شخصية مو مهمة.
- **شرط:** وصف العائلة اليوم يقول «اسم المهمة **أو الشخصية المرتبطة بها**». لما يفتح البيت الثاني، تتضيّق زاوية المرحلة لاسم المهمة بس، عشان ما يتقاطعون.
- **الجواب من:** خانة «Mission giver» في صفحة كل مهمة بويكي GTA (gta.fandom.com). ممنوع مهمة اسمها اسم المعطي (Ryder، OG Loc، Madd Dogg). **شرط الشهرة:** المهمات المشهورة بس (السرقات الكبيرة، مهمات القصة المعروفة)، لأن المهمة اللي ما يتذكرها أحد تصير تخمين أعمى وما فيه ثقة يقرأها الخصم. **السعة:** قرابة 40 بعد شرط الشهرة.
- **المخاطر:** مهمات لها أكثر من معطي، أو معطيها في الطور الجماعي. تُستبعد في البنك.

## 5 · اقرأ خصمك والقنبلة في Resident Evil

ما فيه بيت ثاني (الجدول فوق). فعائلتان جديدتان، وواحدة منهما تخدم التحديين بزاويتين مختلفتين، وهذا هو الشكل اللي D-114 يسمح فيه.

### `inventory-items` «من شنطة النجاة» (جديدة، القنبلة + اقرأ خصمك)
- **القنبلة (`item-icon`، `weapon-render`):** أيقونة غرض من شاشة الشنطة أو render سلاح بشكله الافتراضي، والجواب اسمه بنظرة. «وش اسم هذا الغرض؟» / «وش اسم هذا السلاح؟» (قالب ثابت).
- **اقرأ خصمك (`item-effect`):** الغرض مكتوب والجزء مذكور، والسؤال «وش يسوي؟»، والخيارات تأثيرات حقيقية لأغراض ثانية.
- **برهان D-114:** القنبلة تعرّف بصري والجواب اسم. اقرأ خصمك معرفة استعمال والجواب تأثير. حل مختلف ونوع جواب مختلف، والأغراض نفسها هي المادة.
- **الجواب من:** صفحات Evil Resource لكل جزء، نفس المصدر اللي بُني منه `recipes.json` (D-137): الاسم والأيقونة والتأثير. للقنبلة تُقفل الإجابات بقائمة `answers`.
- **الوسيط:** القنبلة صورة (`retrieve` في البداية). **الأحسن بعدين:** ملف صور يختاره المالك (`bomb-pictures.json`) من أيقونات Evil Resource، لكن المسار هذا في المحرك مربوط اليوم بعائلة `food-photo` بس، فيحتاج تعديل صغير في `bomb-pictures.ts`.
- **ممنوع:** خلطات الأعشاب في القنبلة (صورتها تكشف مكوناتها، D-137)، وأي غرض يختلف تأثيره بين الأصل والريميك إلا إذا الجزء مكتوب.
- **السعة:** القنبلة قرابة 80 صورة (أغراض وأسلحة من RE2 وRE3 وRE4 الريميكات وRE7 وVillage). اقرأ خصمك قرابة 20، لأن الأعشاب تغلب على البنك: سؤال عشبة واحد بالكثير في الدفعة، والخيارات تأثيرات حقيقية بس.

### `where-it-happens` «وين صارت؟» (جديدة، اقرأ خصمك)
- اسم مكان (جزيرة، مدينة، منشأة) ← الجزء اللي تدور فيه الأحداث. الخيارات أجزاء من نفس الحقبة.
- **الجواب من:** صفحات الأماكن لكل جزء في ويكي السلسلة. ممنوع الأماكن اللي يعرفها كل أحد (Raccoon City، Spencer Mansion)، وممنوع مكان في أكثر من جزء إلا بصيغة «أول ظهور». **السعة:** 40.

## 6 · المرحلة في God of War

### `hidden-boss` · بيت ثاني «قتال الزعيم في أي جزء؟» (`which-game`)
- **البيت الأول (القنبلة):** صورة الزعيم ← اسمه. **الثاني (المرحلة):** اسم الزعيم مكتوب ← الجزء اللي تقاتله فيه، بأربع خيارات (D-123).
- **ليش زاوية مختلفة:** الحل وضع الزعيم في تاريخ السلسلة، والجواب جزء مو شخصية. والمرحلة تحب هالشي: الدرجة تتحكم بقرب الخيارات (سهل: يوناني ضد إسكندنافي؛ صعب: Ghost of Sparta ضد Chains of Olympus).
- **الجواب من:** قائمة الزعماء لكل جزء في ويكي السلسلة. **الحقبة اليونانية بس** (سبعة أجزاء): الزعماء الإسكندنافيين ما يعطون إلا خيارين قريبين (2018 وRagnarök)، فالخياران الباقيان يموتون. زعيم انقاتل في أكثر من جزء (Zeus في II وIII) مستبعد. **السعة:** قرابة 20.
- **الوسيط:** بلا (نصي). صورة الزعيم تبقى للقنبلة، فما فيه تكرار صور بين التحديين.
- **ليش مو `required-weapon` أو `runic-attacks`:** جلسة ثانية تجمع بياناتهما الحين، فما لمستهم.

---

## 7 · `which-entry` «أي جزء هذا؟» (فكرة المالك، عائلة على مستوى العالم)

**الفكرة:** لقطة من داخل اللعبة (الواجهة أو شاشة الخسارة)، والسؤال «أي جزء هذا؟». الجواب والخيارات من بنك أجزاء السلسلة، والمشتتات أجزاء حقيقية ثانية. الصورة **مختارة ومثبّتة على صف البنك**، ما تجي من البحث.

**حكم الناقد يغيّر الفكرة شوي:** في خمسة من ستة أمثلة، اللي حسم الجواب ما كان الواجهة نفسها. كان جيل الرسوم أو الشخصية أو المكان. فالعائلة فعليًا «أي جزء من لقطة»، وقاعدة الاختيار اللي انكتبت في `playerSolve`: **اللي يحسم الجواب لازم يكون الواجهة أو جيل الرسوم، بلا شخصية ولا زعيم ولا مكان مشهور في اللقطة.** لو فيه CJ في لوس سانتوس، السؤال صار «مين هذي الشخصية».

**`hud` و`game-over` مو حلّين (D-114):** الاثنين نفس الحل، تعرف الجزء من شاشة، والفرق في نوع الإطار بس. فما ياخذون بيتين مختلفين، والقالبان يشاركون بيت السكوب. وشاشة الخسارة نفسها ما تنفع: «WASTED» في GTA و«YOU ARE DEAD» في أجزاء RE Engine شبه متطابقة، فاللي يفرّقها يصير الشخصية أو العدو اللي في الخلفية. عشان كذا `game-over` موقوف في الثلاث سكوبات، ويبقى مصدر صور محتمل داخل نفس العائلة لو لقى Data شاشة تتميّز فعلًا. و`main-menu` موقوف لأن القوائم تكتب اسم اللعبة أو شعارها.

**القنبلة:** مو بيت ثاني (نفس الحل). أسماء أجزاء GTA سهلة تنكتب («GTA IV»)، فممكن تكون **بديل** لاقرأ خصمك في GTA، مو إضافة. أقترح اقرأ خصمك لأن قنبلة GTA مفتوحة أصلًا، واقرأ خصمك هو المقفل. في RE وGoW الأسماء طويلة وفيها أرقام وسنين، فالكتابة تظلم اللاعب.

| السكوب | البيت | يشتغل؟ | البنك | السعة الصادقة |
|---|---|---|---|---|
| GTA | اقرأ خصمك | **نعم، أقوى سكوب.** كل حقبة لها واجهة مختلفة: حلقة الصحة حول رادار IV، أشرطة V، صحة SA وVC فوق يمين | III، Vice City، San Andreas، IV، V. بدون LCS وVCS وChinatown Wars وحلقات IV. III ضد VC بالواجهة وحدها صعب، فما يجتمعون إلا والصورة تفرّقهم | ~10؛ بعدها نفس الخمس إجابات تتكرر |
| Resident Evil | اقرأ خصمك | **بس للأجزاء اللي تشترك في المحرك**، وبالواجهة بس | RE4 Remake، RE2 Remake، RE3 Remake، Village، ومعها RE5 وRE6. بدون الأصل ضد الريميك (هذا سؤال جودة رسوم) وبدون RE7 ضد Village (واجهتين شبه فاضية) | ~8 |
| God of War | المرحلة | نعم، بس **يصطدم بـ`hidden-boss`/`which-game`**: نفس السؤال ونفس بنك الأجزاء | PS2 ضد PS3 ضد 2018 يتفرقون. بدون 2018 ضد Ragnarök. أجزاء PSP خطرة إلا لو قياس الصورة يفضحها | ~6 |
| Call of Duty | — | **لا.** واجهات الـMultiplayer عامة ومتقاربة (AW وBO3 وIW شبه متطابقة)، واللاعب يعرف الجزء من الخريطة مو من الواجهة. الفرق الواضح الوحيد شريط صحة BO4 أو قفزة حقبة (WWII ضد الحديث)، وهذا سهل جدًا لاقرأ خصمك | — | ≤4، ما تستاهل عائلة. **ما انضافت للكتالوج** |
| FIFA / FC | — | **لا.** الواجهة ولوحة النتيجة تتغيّر قليل من سنة لسنة، ولوحات البث تختلف بالدوري مو بالإصدار. القفزات بين العقود بس تفرّق، وهذي سهلة | — | ما انضافت |

**التكرار في العالم:** هذي رابع زاوية «في أي جزء؟» بعد `debut-game` (COD) و`where-it-happens` (RE) و`which-game` (GoW). لو وافقت على `which-entry`: احذف `debut-game` (COD أصلًا ما عنده `which-entry`، فلو تبيه في COD يبقى `debut-game` وحده)، وفي GoW اختر واحد: `which-entry` (صورة) أو `which-game` (اسم زعيم). أنا أميل لـ`which-game` في GoW لأن بنكه أكبر وما يحتاج صور. وفي RE العائلتين تختلفان (مكان مكتوب ضد لقطة واجهة)، لكن لو حسّيت بالتكرار خلّ `where-it-happens`.

### تعديل المحرك الأصغر (تصميم بس، ما انبنى)

المحرك عنده اليوم صورة مثبّتة: `PinnedMedia {url, pageUrl, licence, author?}` و`pinnedMediaOf` في `candidate-media-intent.ts`. ولما يكون `intent.pinned` موجود، `candidate-media-enrichment.service.ts` يجيب الصورة كما هي بمزوّد `owner-pinned` بلا بحث. هذا اللي يستخدمه «لا تحرقها» (`la-tahriqha-dishes.ts` يحط `mediaIntent.pinned` من `record.image`).

التعديل:
1. `family-bank.ts`: حقل اختياري `picture?: PinnedMedia` على `FamilyBankEntry`، يُقرأ بـ`pinnedMediaOf` (الصف اللي صورته ناقصة أو رابطها مو https يُرفض وقت قراءة الكتالوج، مو وقت التوليد).
2. `candidate-generator.service.ts` (مسار تطبيق البنك على المسودة، عند `mergedAuthoring.mediaIntent`): لو صف البنك فيه `picture`، يُكتب في `mediaIntent.pinned`، ويمر على نفس طريق «لا تحرقها».
3. الادعاء المكتوب (D-116): يُضاف `claim` نصي للصف، ويُنسخ لسجل المصدر عشان المراجع يشوف وش المفروض تعرضه الصورة.
4. اختبار: صف بصورة يطلع بسؤال صورته هي نفسها بالضبط، وبدون بحث.

نفس الحقل يخدم صور ألغاز RE في PR #448 (`missing-symbol`)، وصور أغراض قنبلة RE لو اخترت ملف الصور (السؤال 3 تحت). ما يحتاج نظام صور جديد.

### الأمثلة بعد الناقد

حكم الناقد: 0 اعتماد، 3 تعديل، 3 رفض. وكل ادعاءات الصور **غير متحققة**؛ ولا صف يدخل البنك قبل ما يتأكد Data من اللقطة.

| المثال | الحكم | وش تغيّر |
|---|---|---|
| W1 GTA IV واجهة | تعديل: الحلقة حول الرادار تخليه شبه أكيد لمحب GTA | الثقة `likely`، واللقطة من IV الأصلي بلا محتوى الحلقات وبلا الجوال |
| W2 SA «WASTED» | **رفض**: CJ في لوس سانتوس يجاوب قبل الشاشة | انحذف، و`game-over` انوقف |
| W3 RE4 2005 واجهة | تعديل: اللي يفرّق 2005 عن الريميك هو الرسوم، والريميك خيار يفضح نفسه | انقلب: الجواب RE4 Remake، والخيارات RE2 Remake وRE3 Remake وVillage (نفس المحرك والجودة، فالواجهة هي اللي تشتغل) |
| W4 RE7 شاشة الخسارة | **رفض**: شاشات RE Engine متشابهة | انحذف |
| W5 CoD BO3 واجهة | **رفض**: AW وBO3 وIW شبه متطابقة | انحذف، وCOD طلع من العائلة |
| W6 GoW III، المرحلة متوسط | تعديل: Olympus في اللقطة يفرّقه عن Ascension، والسؤال يصطدم بـ`which-game` | ساحة محايدة بلا Olympus، ويبقى «اختر واحد للمرحلة» |

#### W1 · GTA · اقرأ خصمك · which-entry / hud
```json
{"prompt":"أي جزء هذا؟","answerPayload":{"mode":"multiple_choice","options":[{"id":"a","label":"GTA IV"},{"id":"b","label":"GTA V"},{"id":"c","label":"GTA San Andreas"},{"id":"d","label":"GTA Vice City"}],"correctOptionId":"a"},
 "media":{"pinned":"لقطة مختارة، Niko ماشي من ورا في شارع عادي بليبرتي سيتي، بلا جوال","claim":"واجهة GTA IV الأصلية: رادار دائري تحت يسار والصحة والدرع حلقات حوله؛ بلا شعار ولا عنوان ولا محتوى الحلقات (يحتاج تحقق)"},
 "concept":"صحة IV حلقة حول الرادار، وفي V أشرطة تحته، وفي SA وVC فوق يمين",
 "distractorRationale":{"b":"V رادار بنفس المكان، واللي ما ينتبه للحلقة يختاره","c":"San Andreas رادار دائري بعد","d":"Vice City للي يحس اللقطة قديمة"},
 "estimatedConfidence":"likely"}
```

#### W3 · Resident Evil · اقرأ خصمك · which-entry / hud
```json
{"prompt":"أي جزء هذا؟","answerPayload":{"mode":"multiple_choice","options":[{"id":"a","label":"Resident Evil 4 Remake"},{"id":"b","label":"Resident Evil 2 Remake"},{"id":"c","label":"Resident Evil 3 Remake"},{"id":"d","label":"Resident Evil Village"}],"correctOptionId":"a"},
 "media":{"pinned":"لقطة مختارة من فوق الكتف في مكان داخلي محايد، بلا عدو مشهور وبلا Ashley","claim":"واجهة Resident Evil 4 Remake: عدّاد الصحة والذخيرة تحت يمين بشكله في الريميك؛ بلا شعار ولا عنوان (يحتاج تحقق إن شكل العداد يختلف عن RE2 Remake وRE3 Remake)"},
 "concept":"الأربعة بنفس المحرك والجودة، فالفرق في شكل العداد مو في الرسوم",
 "distractorRationale":{"b":"RE2 Remake نفس الكاميرا ونفس المحرك","c":"RE3 Remake نفس عائلة الواجهة","d":"Village نفس المحرك، وفيه وضع منظور ثالث بعد"},
 "estimatedConfidence":"even"}
```

#### W6 · God of War · المرحلة · which-entry / hud
```json
{"prompt":"أي جزء هذا؟","mechanicPayload":{"marhalaDifficulty":"medium"},"answerPayload":{"mode":"multiple_choice","options":[{"id":"a","label":"God of War III"},{"id":"b","label":"God of War II"},{"id":"c","label":"God of War: Ascension"},{"id":"d","label":"God of War (2005)"}],"correctOptionId":"a"},
 "media":{"pinned":"لقطة مختارة في ساحة قتال محايدة بلا Olympus وبلا زعيم","claim":"واجهة God of War III للصحة والسحر وبرسوم PS3؛ بلا شعار ولا عنوان (يحتاج تحقق إن واجهة III تختلف عن Ascension)"},
 "distractorRationale":{"b":"II نفس الحقبة اليونانية بواجهة قريبة","c":"Ascension نفس محرك III وجيله","d":"الجزء الأول نفس الحقبة"}}
```

## 8 · `which-entry` في Call of Duty وFIFA (متابعة المالك 2026-12-12)

المالك طلب يرجّع COD وFIFA بزوايا ثانية: في COD القائمة الرئيسية، ولقطة لعب، وصوت معلّق الـMultiplayer؛ وفي FIFA القائمة الرئيسية. الصور مختارة، فممكن نقص لقطة القائمة من الشعار والعنوان والسنة واسم نجم الغلاف. حكم الناقد على 8 أمثلة: 0 اعتماد، 5 تعديل، 3 رفض. وكل ادعاءات الصور والصوت **غير متحققة** (D-116).

| الزاوية | البيت | الحكم | ليش | السعة |
|---|---|---|---|---|
| COD · القائمة الرئيسية | — | **لا كعائلة** | بعد القص يبقى مشهد الخلفية وبس. القوائم اللي مشهدها معروف قليلة: غرفة التحقيق في Black Ops (2010)، ويمكن MW2 (2009) وWWII. الباقي نص فوق صورة، وما أحد يفرّق Ghosts عن AW عن BO2 بالخط والخلفية. وبعد 2019 كل الأجزاء داخل واجهة CoD HQ نفسها | ~3، ما تستاهل عائلة |
| COD · لقطة خريطة من جزء واحد | — | **لا كـ`which-entry`** | اللي يعرف الخريطة متأكد، واللي ما يعرفها يخمّن من جيل الرسوم، فما فيه شك بين اللاعبين (D-040). والحل نفسه «لقطة ← خريطة» (`place-and-map`) زائد «خريطة ← جزء» (`debut-game`)، فهي صياغة ثانية مو حل ثاني (D-114). والخرائط المعادة كثيرة: كل خرائط MW2 (2009) رجعت في MWIII (2023)، وخرائط CoD4 في MW Remastered، وكثير منها في CoD Mobile | — |
| COD · صوت المعلّق | المرحلة (`recognize-sound`، D-122) | **قالب داخل العائلة الموقوفة، مو زاوية قائمة** | الصوت والفصيل يعطون الجزء بعدل للي لعب (مثلًا «FBI» فصيل BO2). لكن فحص ويكي COD اليوم: مقاطع الـMultiplayer لثلاثة أجزاء بس، MW2 (19، منها 6 نفس جملة AC-130 بأصوات الفصائل)، MW3 (25، منها 10 جمل Littlebird)، BO2 (12، صوت FBI واحد). CoD4 فيه 3، وAW ما فيه إلا موسيقى الفصائل، فتقدير 2026-12-06 («أغلبها MW2 وMW3 وAW») انصحّح. الجواب دايم واحد من ثلاثة، والمشتتات الباقية تموت بسرعة. اقرأ خصمك ما ياخذها: D-122 يقول المرحلة بس | ~10 بعد حذف المكرر؛ تُفتح لما يصير فيه 5 أجزاء على الأقل بمقاطع |
| FIFA · القائمة الرئيسية | **المرحلة** | **نعم، بممثّل لكل حقبة** | القائمة أكثر شاشة يشوفها لاعب FIFA، فهي أعدل من COD. اللي يحسم هو تخطيط الحقبة وبلاطات الأطوار، وأقواها الطور اللي بدأ في إصدار معيّن (The Journey بدأ في FIFA 17). داخل الحقبة تخمين، فالبنك ممثّل واحد لكل حقبة. حقب مقترحة تنتظر التحقق: 09–11 قوائم قائمة، 14–16 شبكة بلاطات، 17–19 مع The Journey، 20–23 مع VOLTA، و24 وما بعد بعد تغيير الاسم لـFC | ~6 |

**بيت FIFA:** المرحلة. بُعد الحقب يركب على درجات المرحلة (السهل حقب بعيدة، والصعب متجاورة)، والمرحلة في FIFA ما فيها اليوم إلا `masked-player-card`. اقرأ خصمك لا: الفرق بين الحقب يخلي أغلب الأسئلة إما واضحة وإما تخمين أعمى، وما يبقى مجال للخداع. وهي مو تنويع وبس: السؤال أصلي في FIFA.

**اقرأ خصمك في COD يبقى مساره** بيت `kill-cost` الثاني لـ`killstreak-recognition` (القسم 3). ولو المالك يبي «أي جزء؟» في COD، `debut-game` (اسم الخريطة مكتوب) يغطيه ويتعامل مع الخرائط المعادة أحسن. ولو يبيها بصورة، تصير خيار صورة داخل `debut-game` مو عائلة جديدة. والقائمة الرئيسية لـBlack Ops (2010) تصلح سؤالًا أو سؤالين يدويين، مو عائلة.

**تعديلات الكتالوج:**
- `fifa`: عائلة `which-entry` جديدة (`paused`، المرحلة، قالب `main-menu`).
- `call-of-duty` · `recognize-sound`: قالب `announcer`، وسبب الإيقاف انكتب بالأرقام المصححة. العائلة باقية موقوفة.
- `call-of-duty`: **ما فيه** `which-entry`.

### الأمثلة بعد الناقد

| المثال | الحكم | وش تغيّر |
|---|---|---|
| C1 قائمة Black Ops (غرفة التحقيق) | تعديل | السنة في الأسماء، والمشتت (د) انكتب صح، ويتأكد إن اللقطة من القائمة الرئيسية وإن ما فيه جزء ثاني يشبهها (BO6) |
| C2 قائمة Ghosts | **رفض**: خلفية وخط، ما فيه لحظة | انحذف |
| C3 Arkaden، C4 Stonehaven | **رفض**: `place-and-map` + `debut-game` | انحذفت، و`map-shot` ما انكتب في الكتالوج |
| C5 BO2 «FBI Mission Is Go» | تعديل | السنة في الأسماء. FBI الفصيل الوحيد من BO2 بين الخيارات الأربعة (ويكي COD: الفصيل في BO2 وMobile وMW 2019) |
| C6 MW2 Pave Low | تعديل: Pave Low موجود في MW3 بعد (تأكدت من الويكي) | صار Chopper Gunner: بين الخيارات الأربعة موجود في MW2 بس (موجود في Black Ops الأول أيضًا، فهذا الجزء ما يدخل الخيارات) |
| F1 قائمة FC 24 | تعديل | تنقص أي صورة لاعب أو سفير |
| F2 قائمة FIFA 17 وبلاطة The Journey | تعديل | 18 و19 ما يدخلون الخيارات أبدًا، ويتأكد إن FIFA 15 ما فيها بلاطة قصة |

#### C1 · COD · سؤال يدوي، مو عائلة
```json
{"prompt":"أي جزء هذا؟","answerPayload":{"mode":"multiple_choice","options":[{"id":"a","label":"Call of Duty: Black Ops (2010)"},{"id":"b","label":"Call of Duty: Black Ops II (2012)"},{"id":"c","label":"Call of Duty: Modern Warfare 3 (2011)"},{"id":"d","label":"Call of Duty: World at War (2008)"}],"correctOptionId":"a"},
 "media":{"pinned":"لقطة مختارة من القائمة الرئيسية، مقصوصة","claim":"القائمة الرئيسية لـBlack Ops (2010): غرفة التحقيق بالكرسي وجدار الشاشات خلف القائمة؛ الشعار والعنوان مقصوصين (يحتاج تحقق إن مافيه جزء ثاني بنفس المشهد)"},
 "distractorRationale":{"b":"نفس السلسلة الفرعية وفيه Mason بعد","c":"نفس الفترة، المنافس المباشر","d":"Treyarch قبلها، للي يخلط الاستوديو"},
 "estimatedConfidence":"likely"}
```

#### C5 · COD · المرحلة · recognize-sound / announcer
```json
{"prompt":"اسمع: من أي جزء؟","mechanicPayload":{"marhalaDifficulty":"medium"},"answerPayload":{"mode":"multiple_choice","options":[{"id":"a","label":"Call of Duty: Black Ops II (2012)"},{"id":"b","label":"Call of Duty: Black Ops (2010)"},{"id":"c","label":"Call of Duty: Modern Warfare 3 (2011)"},{"id":"d","label":"Call of Duty: Modern Warfare 2 (2009)"}],"correctOptionId":"a"},
 "media":{"pinned":"ملف الويكي «FBI Mission Is Go BOII.ogg»","claim":"معلّق فصيل FBI في Multiplayer Black Ops II، جملة بداية المباراة، بلا اسم Killstreak"},
 "distractorRationale":{"b":"Black Ops الأول نفس السلسلة","c":"نفس الحقبة","d":"نفس الحقبة"}}
```

#### C6 · COD · المرحلة · recognize-sound / announcer
```json
{"prompt":"اسمع: من أي جزء؟","mechanicPayload":{"marhalaDifficulty":"easy"},"answerPayload":{"mode":"multiple_choice","options":[{"id":"a","label":"Call of Duty: Modern Warfare 2 (2009)"},{"id":"b","label":"Call of Duty: Modern Warfare 3 (2011)"},{"id":"c","label":"Call of Duty 4: Modern Warfare (2007)"},{"id":"d","label":"Call of Duty: Black Ops II (2012)"}],"correctOptionId":"a"},
 "media":{"pinned":"ملف الويكي «MW2 Killstreak ChopperGunner.ogg»","claim":"معلّق MW2 يعلن Chopper Gunner؛ بين الخيارات الأربعة الـKillstreak موجود في MW2 بس (ويكي COD: Chopper Gunner في MW2 وBlack Ops وMW 2019 وما بعد)"},
 "distractorRationale":{"b":"اللي بعده بأصوات قريبة","c":"اللي قبله","d":"جزء ثاني فيه طيارات"}}
```

#### F1 · FIFA · المرحلة · which-entry / main-menu (سهل)
```json
{"prompt":"أي جزء هذا؟","mechanicPayload":{"marhalaDifficulty":"easy"},"answerPayload":{"mode":"multiple_choice","options":[{"id":"a","label":"EA SPORTS FC 24"},{"id":"b","label":"FIFA 14"},{"id":"c","label":"FIFA 18"},{"id":"d","label":"FIFA 10"}],"correctOptionId":"a"},
 "media":{"pinned":"لقطة مختارة من القائمة الرئيسية، مقصوصة","claim":"القائمة الرئيسية لـFC 24 بعد تغيير الاسم: تخطيط وألوان جديدة؛ الشعار وعلامة FC وأي صورة لاعب مقصوصة (يحتاج تحقق)"},
 "distractorRationale":{"b":"حقبة البلاطات","c":"حقبة The Journey","d":"الجيل القديم"}}
```

#### F2 · FIFA · المرحلة · which-entry / main-menu (متوسط)
```json
{"prompt":"أي جزء هذا؟","mechanicPayload":{"marhalaDifficulty":"medium"},"answerPayload":{"mode":"multiple_choice","options":[{"id":"a","label":"FIFA 17"},{"id":"b","label":"FIFA 15"},{"id":"c","label":"FIFA 21"},{"id":"d","label":"FIFA 12"}],"correctOptionId":"a"},
 "media":{"pinned":"لقطة مختارة من القائمة الرئيسية، مقصوصة","claim":"القائمة الرئيسية لـFIFA 17 وفيها بلاطة The Journey (أول إصدار فيه الطور)؛ الشعار مقصوص (يحتاج تحقق، ويتأكد إن FIFA 15 ما فيها بلاطة قصة)"},
 "distractorRationale":{"b":"قبلها بسنتين بنفس شكل البلاطات","c":"بعدها بأربع","d":"حقبة أقدم"}}
```

## أمثلة محلولة

بشكل العقد الحقيقي. الإجابة الصحيحة أولًا في الوصف، والمحرك يخلط الترتيب. كل الحقائق تحتاج تتأكد مرة ثانية لما يُبنى البنك (Data)، والمكتوب هنا للتصميم.

### E1 · Overwatch · اقرأ خصمك · odd-ability / ability-names
```json
{"prompt":"أي قدرة مو حق Kiriko؟","answerPayload":{"mode":"multiple_choice","options":[{"id":"a","label":"Swift Step"},{"id":"b","label":"Protection Suzu"},{"id":"c","label":"Kitsune Rush"},{"id":"d","label":"Swift Strike"}],"correctOptionId":"d"},
 "concept":"Swift Strike قدرة Genji، واسمها قريب من Swift Step حق Kiriko، والاثنين نينجا يابانيين",
 "distractorRationale":{"a":"Swift Step اسمه يشبه Swift Strike، فاللي ما يتذكر بالضبط يحسبه الدخيل","b":"Protection Suzu اسم ياباني غريب على اللي ما يلعب Kiriko","c":"Kitsune Rush ألتمت، واللي يتوقع السؤال عن القدرات العادية يشك فيه"},
 "estimatedConfidence":"likely"}
```
### E2 · Overwatch · اقرأ خصمك · odd-ability / ability-names
```json
{"prompt":"أي قدرة مو حق Moira؟","answerPayload":{"mode":"multiple_choice","options":[{"id":"a","label":"Biotic Orb"},{"id":"b","label":"Fade"},{"id":"c","label":"Biotic Grasp"},{"id":"d","label":"Biotic Grenade"}],"correctOptionId":"d"},
 "concept":"Biotic Grenade حق Ana، وكلمة Biotic تخليها تبان من قدرات Moira",
 "distractorRationale":{"a":"Biotic Orb وBiotic Grenade نفس الكلمة، فاللاعب يحتار أيهم لـMoira","b":"Fade اسم عام يناسب أكثر من بطل","c":"ثلاث قدرات فيها Biotic، فاللي ما يتذكر يختار أي وحدة منها"},
 "estimatedConfidence":"likely"}
```

### E3 · Overwatch · اقرأ خصمك · wrong-role / odd-one-out
```json
{"prompt":"مين فيهم مو Tank؟","answerPayload":{"mode":"multiple_choice","options":[{"id":"a","label":"Mauga"},{"id":"b","label":"Junker Queen"},{"id":"c","label":"Ramattra"},{"id":"d","label":"Bastion"}],"correctOptionId":"d"},
 "concept":"Bastion روبوت ضخم وهو Damage، والثلاثة الباقين Tank",
 "distractorRationale":{"a":"Mauga يرمي بسلاحين فيبان Damage","b":"Junker Queen تقاتل قريب بسكين وفأس، أسلوب Damage","c":"Ramattra يتحوّل ويضرب بقبضاته، والجدد ما يعرفون دوره"},
 "estimatedConfidence":"likely"}
```

### E4 · Overwatch · اقرأ خصمك · wrong-role / pick-the-role
```json
{"prompt":"مين فيهم Support؟","answerPayload":{"mode":"multiple_choice","options":[{"id":"a","label":"Illari"},{"id":"b","label":"Sojourn"},{"id":"c","label":"Ashe"},{"id":"d","label":"Widowmaker"}],"correctOptionId":"a"},
 "concept":"Illari معها بندقية شمسية وتقنص، لكنها Support",
 "distractorRationale":{"b":"Sojourn معها بندقية وتنزلق، تبان أقرب للجديدة","c":"Ashe معها B.O.B. يساعد الفريق، فيبان دعم","d":"Widowmaker قنّاصة مثل Illari بالشكل"},
 "estimatedConfidence":"likely"}
```

### E5 · Valorant · اقرأ خصمك · wrong-role / odd-one-out
```json
{"prompt":"مين فيهم مو Duelist؟","answerPayload":{"mode":"multiple_choice","options":[{"id":"a","label":"Iso"},{"id":"b","label":"Neon"},{"id":"c","label":"Yoru"},{"id":"d","label":"Clove"}],"correctOptionId":"d"},
 "concept":"Clove Controller لكنها تنلعب هجومية كأنها Duelist",
 "distractorRationale":{"a":"Iso من الجدد ودرعه يوحي بـSentinel","b":"Neon سريعة لكن الجدد يخلطونها","c":"Yoru يخدع وينتقل، فيبان Initiator"},
 "estimatedConfidence":"even"}
```
### E6 · Valorant · اقرأ خصمك · wrong-role / pick-the-role
```json
{"prompt":"مين فيهم Sentinel؟","answerPayload":{"mode":"multiple_choice","options":[{"id":"a","label":"Deadlock"},{"id":"b","label":"KAY/O"},{"id":"c","label":"Fade"},{"id":"d","label":"Skye"}],"correctOptionId":"a"},
 "concept":"Deadlock Sentinel والثلاثة الباقين Initiators",
 "distractorRationale":{"b":"KAY/O روبوت يعطّل القدرات، فيبان Sentinel","c":"Fade تتبّع وتخوّف، والجدد ما يعرفون دورها","d":"Skye تعالج، فيحسبونها Sentinel مثل Sage"},
 "estimatedConfidence":"even"}
```
### E7 · Valorant · اقرأ خصمك · ability-owner / ability-name
```json
{"prompt":"Gravity Well لأي عميل؟","answerPayload":{"mode":"multiple_choice","options":[{"id":"a","label":"Astra"},{"id":"b","label":"Omen"},{"id":"c","label":"Viper"},{"id":"d","label":"Clove"}],"correctOptionId":"a"},
 "concept":"Gravity Well من نجوم Astra، والخيارات كلها Controllers",
 "distractorRationale":{"b":"Omen عنده قدرات ظلام وانتقال تشبه الفضاء","c":"Viper تحط شي على الأرض يأثر على اللي حوله","d":"Clove قدراتها فيها سحب وضعف للأعداء"},
 "estimatedConfidence":"likely"}
```

### E8 · Valorant · اقرأ خصمك · ability-owner / odd-ability
```json
{"prompt":"أي قدرة مو حق Clove؟","answerPayload":{"mode":"multiple_choice","options":[{"id":"a","label":"Ruse"},{"id":"b","label":"Meddle"},{"id":"c","label":"Pick-Me-Up"},{"id":"d","label":"Dark Cover"}],"correctOptionId":"d"},
 "concept":"Dark Cover دخان Omen، وRuse دخان Clove",
 "distractorRationale":{"a":"Ruse دخان مثل Dark Cover، فاللاعب ما يدري أي دخان لمين","b":"Meddle اسم غريب","c":"Pick-Me-Up يبان اسم قدرة Duelist"},
 "estimatedConfidence":"likely"}
```
### E9 · Call of Duty · اقرأ خصمك · killstreak-recognition (second home: kill-cost)
```json
{"prompt":"في Modern Warfare 2 (2009)، بدون Hardline، أي Killstreak يحتاج 11 قتلة؟","answerPayload":{"mode":"multiple_choice","options":[{"id":"a","label":"Chopper Gunner"},{"id":"b","label":"Pave Low"},{"id":"c","label":"Harrier Strike"},{"id":"d","label":"EMP"}],"correctOptionId":"a"},
 "concept":"Chopper Gunner 11 (مثل AC130 اللي مو بين الخيارات)، والناس تخلطه مع Pave Low (9) وEMP (15)",
 "distractorRationale":{"b":"Pave Low هليكوبتر ثقيلة قريبة منه بالسلّم (9)","c":"Harrier Strike طيران هجومي (7)، اللي يتذكر «طيارة» يروح له","d":"EMP (15) أعلى منه، واللي يحسب 11 رقم كبير يختاره"},
 "estimatedConfidence":"even"}
```

### E10 · Call of Duty · اقرأ خصمك · place-and-map (second home: debut-game)
```json
{"prompt":"خريطة Rust، أول ما نزلت كانت في أي جزء؟","answerPayload":{"mode":"multiple_choice","options":[{"id":"a","label":"Modern Warfare 2 (2009)"},{"id":"b","label":"Call of Duty 4: Modern Warfare"},{"id":"c","label":"Modern Warfare 3 (2011)"},{"id":"d","label":"Black Ops"}],"correctOptionId":"a"},
 "concept":"Rust من MW2 الأصلية، ورجعت في MW2 (2022) فتخلط الناس",
 "distractorRationale":{"b":"CoD4 فيها خرائط صغيرة مشهورة مثل Shipment","c":"MW3 تكملة نفس القصة ونفس الطابع","d":"Black Ops نفس الحقبة وخرائطها الصغيرة مشهورة (Nuketown)"},
 "estimatedConfidence":"likely"}
```
### E11 · GTA · اقرأ خصمك · mission-memory (second home: mission-giver)
```json
{"prompt":"مهمة The Jewel Store Job في GTA V، مين يعطيك إياها؟","answerPayload":{"mode":"multiple_choice","options":[{"id":"a","label":"Lester"},{"id":"b","label":"Martin Madrazo"},{"id":"c","label":"Devin Weston"},{"id":"d","label":"Dave Norton"}],"correctOptionId":"a"},
 "concept":"أول سرقة كبيرة في GTA V يخطط لها Lester (يحتاج تحقق من خانة Mission giver)",
 "distractorRationale":{"b":"Madrazo هو سبب ديون Michael اللي تدفعه للسرقة","c":"Devin Weston يعطي مهمات سرقة سيارات ويتحكم في الفريق بعدين","d":"Dave Norton من FIB ويعطي مهمات لـMichael"},
 "estimatedConfidence":"likely"}
```

### E12 · Resident Evil · اقرأ خصمك · inventory-items / item-effect
```json
{"prompt":"وش يسوي الـYellow Herb في Resident Evil 4؟","answerPayload":{"mode":"multiple_choice","options":[{"id":"a","label":"يرفع الحد الأقصى للصحة"},{"id":"b","label":"يعالج التسمم"},{"id":"c","label":"يرجّع الصحة كاملة"},{"id":"d","label":"يرجّع جزء من الصحة"}],"correctOptionId":"a"},
 "concept":"العشبة الصفراء في RE4 ترفع الحد الأقصى (لما تنخلط)، والزرقاء في أجزاء ثانية تعالج السم",
 "distractorRationale":{"b":"Blue Herb يعالج السم، والألوان تلخبط","c":"First Aid Spray يرجّع الصحة كاملة، والخلطات تقرّب منه","d":"Green Herb يرجّع جزء من الصحة، واللي يحسب كل الأعشاب علاج يختاره"},
 "estimatedConfidence":"even"}
```

### E13 · Resident Evil · اقرأ خصمك · inventory-items / item-effect
```json
{"prompt":"وش يسوي الـHip Pouch في Resident Evil 2 (2019)؟","answerPayload":{"mode":"multiple_choice","options":[{"id":"a","label":"يزيد خانات الشنطة"},{"id":"b","label":"يحفظ اللعبة عند الآلة الكاتبة"},{"id":"c","label":"يرجّع الصحة كاملة"},{"id":"d","label":"يعالج التسمم"}],"correctOptionId":"a"},
 "concept":"Hip Pouch يوسّع الشنطة، والخيارات تأثيرات أغراض ثانية (Ink Ribbon، First Aid Spray، Blue Herb)",
 "distractorRationale":{"b":"Ink Ribbon غرض صغير ينحمل في الشنطة مثله","c":"First Aid Spray غرض نادر مثل Hip Pouch","d":"Blue Herb من نفس الشنطة"},
 "estimatedConfidence":"likely"}
```

### E14 · Resident Evil · اقرأ خصمك · where-it-happens
```json
{"prompt":"Rockfort Island في أي جزء؟","answerPayload":{"mode":"multiple_choice","options":[{"id":"a","label":"Resident Evil – Code: Veronica"},{"id":"b","label":"Resident Evil 0"},{"id":"c","label":"Resident Evil: Revelations"},{"id":"d","label":"Resident Evil 5"}],"correctOptionId":"a"},
 "concept":"جزيرة Rockfort بداية Claire في Code: Veronica",
 "distractorRationale":{"b":"RE0 نفس الحقبة وفيها منشأة تدريب معزولة","c":"Revelations في البحر وعلى سفينة، فـ«جزيرة» تقرّبه","d":"RE5 فيها منطقة جزر ومستنقعات في آخرها"},
 "estimatedConfidence":"likely"}
```
### E15 · Resident Evil · اقرأ خصمك · where-it-happens
```json
{"prompt":"Tall Oaks في أي جزء؟","answerPayload":{"mode":"multiple_choice","options":[{"id":"a","label":"Resident Evil 6"},{"id":"b","label":"Resident Evil 7: Biohazard"},{"id":"c","label":"Resident Evil 2"},{"id":"d","label":"Resident Evil Outbreak"}],"correctOptionId":"a"},
 "concept":"Tall Oaks المدينة الأمريكية اللي يبدأ فيها Leon في RE6",
 "distractorRationale":{"b":"RE7 في ريف أمريكي (Louisiana)","c":"RE2 مدينة أمريكية وفيها Leon بعد","d":"Outbreak كله في مدينة أمريكية وأماكنه مو مشهورة"},
 "estimatedConfidence":"even"}
```

### E16 · Resident Evil · القنبلة · inventory-items / item-icon
```json
{"prompt":"وش اسم هذا الغرض؟","answerPayload":{"mode":"match","acceptedAnswers":["Ink Ribbon","Ink Ribbons","شريط الحبر","شريط حبر"]},
 "media":{"source":"Evil Resource item page (Resident Evil 2 remake)","claim":"the Ink Ribbon inventory icon on a plain background, no caption"}}
```
### E17 · Resident Evil · القنبلة · inventory-items / weapon-render
```json
{"prompt":"وش اسم هذا السلاح؟","answerPayload":{"mode":"match","acceptedAnswers":["Red9","Red 9","Red-9","ريد 9","ريد٩","ريد ناين"]},
 "media":{"source":"Evil Resource weapon page (Resident Evil 4)","claim":"the default Red9 pistol, stock detached, plain background, no name"}}
```
### E18 · God of War · المرحلة · hidden-boss (second home: which-game)
```json
{"prompt":"قتال Thanatos في أي جزء؟","mechanicPayload":{"marhalaDifficulty":"medium"},"answerPayload":{"mode":"multiple_choice","options":[{"id":"a","label":"God of War: Ghost of Sparta"},{"id":"b","label":"God of War: Chains of Olympus"},{"id":"c","label":"God of War: Ascension"},{"id":"d","label":"God of War II"}],"correctOptionId":"a"},
 "distractorRationale":{"b":"Chains of Olympus الجزء المحمول الثاني، ونفس الحقبة","c":"Ascension فيها آلهة عقاب (Furies)، ويخلطونها بإله الموت","d":"God of War II فيها آلهة وتايتنز كثير"}}
```
### E19 · God of War · المرحلة · hidden-boss (second home: which-game)
```json
{"prompt":"قتال Colossus of Rhodes في أي جزء؟","mechanicPayload":{"marhalaDifficulty":"easy"},"answerPayload":{"mode":"multiple_choice","options":[{"id":"a","label":"God of War II"},{"id":"b","label":"God of War III"},{"id":"c","label":"God of War: Ghost of Sparta"},{"id":"d","label":"God of War: Chains of Olympus"}],"correctOptionId":"a"},
 "distractorRationale":{"b":"III يبدأ بقتال ضخم على جبل أوليمبوس، ويخلطونه ببداية II","c":"Ghost of Sparta فيه مدن يونانية وأعداء ضخام","d":"Chains of Olympus يبدأ بقتال ضخم في Attica"}}
```

## مراجعة الناقد

راجع الأمثلة الـ19 ناقد مستقل (`akwaan-content-critic`) ما شاف تبريري، وحكم كأنه معاذ. النتيجة الأولى: **9 اعتماد، 8 تعديل، 2 رفض.** الأمثلة فوق هي النسخة **بعد** التعديل.

| المثال | حكم الناقد | وش تغيّر |
|---|---|---|
| E2 Moira | اعتماد، مع تبديل Coalescence (ألتمت مشهور) | صار Biotic Grasp: ثلاث قدرات فيها «Biotic» |
| E3 «مو Damage» | تعديل: Brigitte الوحيدة Support وتنكشف بثانية | صار «مين مو Tank؟» وBastion الدخيل بين ثلاثة Tanks |
| E4 «Tank اليوم» (Doomfist) | تعديل: الشك قائم على تغيير دور قديم، فهو بين اللاعب والسؤال (D-040) | صار «مين فيهم Support؟» (Illari بين قنّاصين)، وانمنع أساس «الدور اللي تغيّر» في وصف العائلة |
| E7 Gravity Well | تعديل: تبرير Harbor غلط، وقدراته تغيّرت في 11.10 | Harbor طلع من الخيارات، ودخلت Viper |
| E8 Clove | اعتماد؛ الإملاء الرسمي Pick-Me-Up | انعدل الإملاء (يتأكد في البنك) |
| E9 Chopper Gunner | تعديل: Hardline يخليها 10، وسؤال أرقام محفوظة | «بدون Hardline» في السؤال، والخيارات صارت أسماء Killstreaks بدل أرقام |
| E11 Life's a Beach | تعديل: مهمة غير مشهورة = تخمين أعمى، ما فيه ثقة تنقرأ | صارت The Jewel Store Job (GTA V)، وانضاف شرط الشهرة للبيت الثاني |
| E12 Yellow Herb | تعديل: الخيار د تأثير مخترع | صار تأثير Green Herb الحقيقي |
| E13 Blue Herb | **رفض**: نفس قالب E12 وجوابه مشتت E12 | انبدل بـHip Pouch، وانضاف «سؤال عشبة واحد بالكثير في الدفعة» |
| E15 Tall Oaks | تعديل: المشتتات بترتيب الإصدار مو بالإغراء | مشتتات فيها مدن أمريكية (RE7، RE2، Outbreak) |
| E17 Red9 | اعتماد بعد فحص الصورة | انضاف Red-9 وريد٩ للإجابات المقبولة |
| E19 Baldur | **رفض**: الزعماء الإسكندنافيين ما يعطون إلا خيارين قريبين | انبدل بـColossus of Rhodes، وصار القالب للحقبة اليونانية بس |

**حكم الناقد على العوائل:** Valorant أقوى مجموعة (أربعة أدوار ولعب متداخل مثل Clove وSkye). Overwatch زينة وأصلية بشرط نبعد عن «الدور اللي تغيّر». COD: `kill-cost` تعدّي D-114 لكن تميل لحفظ الأرقام، فصارت خياراتها أسماء؛ و`debut-game` زاوية مختلفة فعلًا. GTA: الفكرة تشتغل بشرط شهرة المهمة. RE: `inventory-items` قسمة D-114 حقيقية، لكن «وش يسوي؟» بنكها صغير ويتكرر بسرعة، فسعتها محدودة. GoW: `which-game` مو إعادة تغليف، بشرط الحقبة اليونانية.

**يبقى للتحقق عند بناء البنك (Data، `akwaan-fact-research`):** أدوار أوفرواتش في الـSeason الحالي وهل الأدوار الفرعية غيّرت أي دور رئيسي؛ قدرات فالورانت بعد 11.10؛ معطي The Jewel Store Job؛ إملاء Pick-Me-Up.

## تعديلات الكتالوج في هذا الفرع

كلها **موقوفة**، ولا وحدة تنسحب في أي دفعة (الاختبار `keeps the 2026-12-12 proposals for the locked challenges unwired` في `video-games-family-catalog.spec.ts` يثبت إن التحديات الخمسة لسا ترفض).

| السكوب | التعديل | الحالة |
|---|---|---|
| overwatch | `odd-ability`: قالبان `ability-icons` و`ability-names` | العائلة `paused` كما كانت، والقالبان `paused` |
| overwatch | عائلة جديدة `wrong-role` | `paused` |
| valorant | عائلتان جديدتان `wrong-role` و`ability-owner` | `paused` |
| resident-evil | عائلتان جديدتان `inventory-items` و`where-it-happens` | `paused` |
| god-of-war | `hidden-boss`: قالب جديد `which-game` | القالب `paused`، والعائلة باقية `pausedFor: marhala`، وقنبلتها ما تغيّرت |
| gta، resident-evil، god-of-war | عائلة جديدة `which-entry` بقوالب `hud` و`game-over` (موقوف) و`main-menu` (موقوف) | `paused`؛ ما انضافت لـcall-of-duty |
| fifa | عائلة جديدة `which-entry` (المرحلة، قالب `main-menu`) | `paused` (القسم 8، فرع ثاني) |
| call-of-duty | `recognize-sound`: قالب `announcer` وسبب إيقاف بأرقام الصوت المصححة | العائلة باقية `paused` |

**البيوت الثانية في COD وGTA ما انكتبت في الكتالوج:** `place-and-map` و`killstreak-recognition` و`mission-memory` بدون قوالب. لو أضفت قالبًا موقوفًا واحدًا، كل قوالب العائلة تصير موقوفة للقنبلة والمرحلة، فالمحرك يشيلها من تحدياتها الشغالة (`creative-slot-allocator.ts`، «every variant paused»). فالتعديل هنا للتطبيق بعد الموافقة:

```json
// call-of-duty · killstreak-recognition (بعد الموافقة)
"mechanicFit": { "marhala": "EXCELLENT", "read-your-opponent": "EXCELLENT", "bomb": "EXCELLENT", "closest": "DO_NOT_FORCE" },
"pausedFor": ["marhala"],
"variants": [
  { "key": "streak-picture", "name": "صورة الـKillstreak", "brief": "صورة أو أيقونة أو لقطة تشغيل Killstreak؛ تحديد اسمه", "pausedFor": ["read-your-opponent"] },
  { "key": "kill-cost", "name": "كم قتلة؟", "brief": "الجزء وعدد القتلات مكتوبين (CoD4، WaW، MW2 2009، Black Ops، MW3 2011 فقط)، والسؤال يقول «بدون Hardline»؛ «أي Killstreak يحتاج <العدد> قتلة؟» والخيارات أسماء Killstreaks من نفس الجزء، ولا خياران بنفس العدد. الأعداد من البنك.", "evidenceType": "none", "pausedFor": ["bomb"] }
],
"mechanicAngles": {
  "bomb": "تعرّف بصري: صورة الـKillstreak، والجواب اسمه",
  "read-your-opponent": "سلّم المكافآت: العدد مكتوب، والجواب الـKillstreak اللي يحتاجه"
}

// call-of-duty · place-and-map (بعد الموافقة، خيار ثاني)
"mechanicFit": { ..., "read-your-opponent": "EXCELLENT" },
"pausedFor": [],
"variants": [
  { "key": "map-shot", "name": "لقطة الخريطة", "brief": "لقطة واضحة من خريطة Multiplayer أو Warzone؛ تحديد اسمها", "pausedFor": ["read-your-opponent"] },
  { "key": "debut-game", "name": "أول جزء نزلت فيه", "brief": "اسم خريطة مكتوب؛ السؤال «أول ما نزلت كانت في أي جزء؟» والخيارات أجزاء بسنتها (MW2 (2009)). الجواب من خانة first appearance.", "evidenceType": "none", "pausedFor": ["bomb", "marhala"] }
],
"mechanicAngles": { "marhala": "…كما هي", "bomb": "…كما هي", "read-your-opponent": "تاريخ السلسلة: الاسم مكتوب، والجواب الجزء الأول" }

// gta · mission-memory (بعد الموافقة)
"description": "لقطة مهمة أو هدف بارز؛ تحديد اسم المهمة",
"mechanicFit": { ..., "read-your-opponent": "EXCELLENT" },
"pausedFor": ["bomb"],
"variants": [
  { "key": "mission-shot", "name": "لقطة المهمة", "brief": "لقطة مهمة أو هدف بارز؛ تحديد اسم المهمة", "pausedFor": ["read-your-opponent"] },
  { "key": "mission-giver", "name": "مين يعطيك المهمة؟", "brief": "اسم مهمة والجزء مكتوبين؛ السؤال «مين يعطيك إياها؟» والخيارات أربع شخصيات تعطي مهمات في نفس الجزء. مهمات مشهورة بس، وممنوع مهمة اسمها اسم المعطي.", "evidenceType": "none", "pausedFor": ["marhala"] }
],
"mechanicAngles": {
  "marhala": "تعرّف على لقطة: الجواب اسم المهمة",
  "read-your-opponent": "تذكّر القصة: المهمة مكتوبة، والجواب الشخصية اللي تعطيها"
}
```

**عند الموافقة على أي عائلة جديدة:** `status` يصير `active`، و`pausedReason` ينحذف، ويُضاف لها `bank` يبنيه Data. وفي `odd-ability`: `answerModes` يصير `["multiple_choice"]` والعائلة تفتح لاقرأ خصمك بالقالب النصي بس. وفي `hidden-boss`: `marhala` تنشال من `pausedFor`، وقالب `portrait` ياخذ `pausedFor: ["marhala"]`، وتُضاف `mechanicAngles` للقنبلة والمرحلة.

## اللي ما لقيت له عائلة زينة

- **ولا تحدي بقى بلا مسار.** لكن ثقتي أقل في قنبلة Resident Evil: صور أغراض الشنطة من البحث العام ممكن تجي مع اسم الغرض مكتوب أو من نسخة ثانية، مثل اللي صار في Valorant. المسار الأضمن ملف صور يختاره المالك، ويحتاج تعديل محرك صغير.
- **رفضت:** «اسمع الوحش» لـResident Evil (ما فيه أصوات وحوش في الويكي، D-133)، و«من القائل؟» لـGTA وGoW (النص من الذاكرة، والصوت بلا نص معروف)، و«محطة الراديو في أي جزء؟» لـGTA (حلوة، لكن ثالث سؤال «أي جزء؟» في عالم واحد).
- **تنبيه تكرار:** ثلاث من الزوايا شكلها «في أي جزء؟» (خرائط COD، أماكن RE، زعماء GoW). كل وحدة في سكوب وتحدٍّ مختلفين، وتاريخ الأجزاء معرفة أصلية في سلاسل مرقّمة، لكن لو حسّيت إنها نمط واحد يتكرر في العالم، احذف `debut-game` أولًا لأن COD عنده `kill-cost`.

## أسئلة للمالك

1. **نموذج D-132 في Overwatch وValorant:** «الدور الغلط» نفس فكرة مارفل رايفلز. هل تقبلها كمعرفة أصلية لكل لعبة أبطال، أو تبيها مختلفة في كل سكوب (D-041)؟
2. **COD:** `kill-cost` وحدها، أو معها `debut-game` كبيت ثالث لـ`place-and-map`؟
3. **قنبلة RE:** نبدأ بالبحث العام (`retrieve`) ونشوف، أو نبني ملف الصور من Evil Resource أول (تعديل محرك صغير ثم صور تختارها)؟
   - **جواب المالك 2026-12-18:** ملف الصور. وافق على `inventory-items` للقنبلة، وأضاف `character-picture` «مين هذي الشخصية؟»، وأعطى `which-entry` بيتًا في القنبلة بصيغ قصيرة مقبولة. المحرك صار يقرأ `bomb-pictures.json` لأي عائلة (`families` في الملف)، والصور في `content-sources/video-games/resident-evil/bomb-pictures.json` تنتظر اختيار المالك. التفاصيل في `resident-evil/STATUS.md`.
4. **`which-entry`:** توافق عليها في GTA وRE؟ وفي GoW: `which-entry` (صورة) أو `which-game` (اسم زعيم)؟ ولو وافقت، نحذف `debut-game` من COD؟ وفي FIFA توافق على قوائم الحقب في المرحلة؟ ونفس منطق القص يفتح قالب `main-menu` في GTA وRE وGoW، تبيه؟
5. **Valorant في الإنتاج:** ما فيه Scope لـvalorant في قاعدة الإنتاج (جرد 2026-12-12: صفر أسئلة). لازم يُنشأ قبل أي دفعة هناك.

## التجربة اللي أقترحها (ما شغّلتها)

الشرط قبل أي دفعة: Data يبني البنك للعائلة (بلا تكلفة API). بعدها دفعة صغيرة على staging لكل مسار، 3 أسئلة لكل عائلة، ثم 10 إذا مرّت. التقدير من تكلفة الدفعات السابقة في `STATUS.md` (اقرأ خصمك 20 = 0.20–0.22 ر.س؛ القنبلة 20 = 0.25–0.28 ر.س).

| التحدي | المسار | الثقة | الدفعة التجريبية (staging، بعد بناء البنك) | التكلفة التقديرية |
|---|---|---|---|---|
| اقرأ خصمك · Overwatch | `odd-ability` (نص) + `wrong-role` | عالية | 3 + 3 | ~0.07 ر.س |
| اقرأ خصمك · Valorant | `wrong-role` + `ability-owner` | عالية | 3 + 3 | ~0.07 ر.س |
| اقرأ خصمك · Call of Duty | `killstreak-recognition` › `kill-cost` (و`place-and-map` › `debut-game` إذا وافقت) | متوسطة | 3 (+3) | ~0.035 (~0.07) ر.س |
| اقرأ خصمك · GTA | `mission-memory` › `mission-giver` | متوسطة إلى عالية | 3 | ~0.035 ر.س |
| اقرأ خصمك · Resident Evil | `inventory-items` › `item-effect` + `where-it-happens` | متوسطة إلى عالية | 3 + 3 | ~0.07 ر.س |
| القنبلة · Resident Evil | `inventory-items` › `item-icon` + `weapon-render` | متوسطة (الصور) | 3 + 3 | ~0.09 ر.س |
| المرحلة · God of War | `hidden-boss` › `which-game` (يوناني) | عالية | 3 | ~0.04 ر.س |
| اقرأ خصمك · GTA + RE، المرحلة · GoW | `which-entry` › `hud` | GTA متوسطة إلى عالية؛ RE وGoW متوسطة | 3 لكل سكوب، **بعد** تعديل المحرك وبعد ما يختار المالك الصور | ~0.10 ر.س (الصور مثبّتة، فما فيه بحث صور ولا توليد صور) |
| المرحلة · FIFA | `which-entry` › `main-menu` (ممثّل لكل حقبة) | متوسطة | 3، بعد تعديل المحرك وبعد ما يختار المالك الصور | ~0.04 ر.س |

**المجموع لو انجربت كلها:** قرابة 0.55 إلى 0.60 ر.س على staging، 42 سؤالًا تقريبًا (منها `which-entry` ~0.14). صوت معلّق COD ما له دفعة: ينتظر مصدر صوت أوسع. التقدير خطي من تكلفة دفعات الـ20 السابقة، والدفعات الصغيرة غالبًا أغلى للسؤال الواحد لأن فيها تكلفة ثابتة (الحَكَم والتحقق)، فخلّها «تقريبًا». ما شغّلت ولا دفعة.
