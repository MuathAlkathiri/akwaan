# ANGLES — food / sweets-coffee («حلويات وقهوة»)

الدور: Families · 2026-12-10 · نسخة 1 (قبل البوابة 1).

القواعد المشتركة في `../ANGLES.md`.

المصادر اللي فتحتها اليوم:
- en.wikipedia: Tiramisu، Cheesecake، Tres leches cake، Panna cotta، Crème caramel، Knafeh، Basbousa، Om Ali، Muhallebi، Cappuccino، Flat white، Latte، Caffè mocha، Affogato، Vietnamese iced coffee، Arabic coffee، Starbucks، Nescafé.
- ar.wikipedia: بسبوسة.

## القائمة لبوابة 1

1. لا تحرقها · «الحلا المشهور» · تيراميسو.
2. القنبلة · «وش اسم هالحلا؟» · كنافة.
3. القنبلة · «وش اسم هالأداة؟» · V60.
4. اقرأ خصمك · «الاسم وش قصته؟» · موكا ← المخا في اليمن.
5. اقرأ خصمك · «وش في الكوب؟» · الفلات وايت.
6. مين أقرب · «بين تاريخين» · ستاربكس بين نسكافيه واليونسكو ← 1971.

**ملاحظتان على السكوب:**
- **القهوة ما تدخل «لا تحرقها».** الكابتشينو إسبريسو وحليب ورغوة، والفلات وايت إسبريسو وحليب، يعني أقل من خمس بطاقات. فتركيب القهوة يروح لاقرأ خصمك، وهذا الاستثناء الوحيد لقاعدة «لا مكونات في اقرأ خصمك».
- **حلويات عربية رفضتها القاعدة لـ«لا تحرقها»:**
  - **الكنافة:** الثابت عجينة وجبن وقطر وسمن. الفستق والصبغة «غالبًا»، فما تكمل خمس.
  - **البسبوسة:** «تختلف طرق تحضيرها»: زبادي أو حليب، وجوز هند أو لا.
  - **أم علي:** «numerous variations».

  هذي مكانها القنبلة.

---

## لا تحرقها · `dish-ingredients`

### الزاوية 1 · «الحلا المشهور»

- **اللاعب يشوف:** اسم الحلا وثماني بطاقات.
- **ليش يركب:** الحلويات الغربية في كافيهات الخليج يعرفها الكل بالطعم ونادر بالمكونات. «التيراميسو فيه جبن كريمي ولا ماسكربوني؟» نقاش حقيقي.
- **الصورة:** `new composer (quick)`. صورة للكشف فقط (`model fetches`).
- **البيانات:** المرجع الموسوعي ومصدرين، والإضافات في `neverCard`.
- **قوالب الاسم:**
  - «تيراميسو»
  - «تريس ليتشيز»
  - «تشيز كيك» (`dishNote`: «المخبوز، نيويورك»)
  - «بانا كوتا» **(يحتاج تحقق: أربع ثابتة بس؟)**
  - «براونيز» **(يحتاج تحقق)**
  - «كريم كراميل» **(يحتاج تحقق: نسخة الحليب المكثف)**
- **قاعدة التحدي:** التيراميسو والتشيز كيك يجون مع بعض عادي، بشرط ما تكون مشتتات واحد هي صحيحات الثاني بالضبط.

**1) تيراميسو**
- المصدر: en.wikipedia «Tiramisu»: «coffee-soaked ladyfingers (savoiardi) covered with a cream of egg yolks, sugar, mascarpone, and cocoa powder».
- `neverCard`: بيض (نسخ كثيرة في الخليج بدون بيض، بكريمة خفق)، كريمة، ماسالا (كحول؛ ممنوع أصلًا).

```json
{
  "variant": "la-tahriqha",
  "dishName": { "ar": "تيراميسو" },
  "ingredients": [
    { "localId": "i1", "label": { "ar": "ماسكربوني" }, "correct": true },
    { "localId": "i2", "label": { "ar": "بسكويت ليدي فنقرز" }, "correct": true },
    { "localId": "i3", "label": { "ar": "قهوة" }, "correct": true },
    { "localId": "i4", "label": { "ar": "كاكاو" }, "correct": true },
    { "localId": "i5", "label": { "ar": "سكر" }, "correct": true },
    { "localId": "i6", "label": { "ar": "جبن كريمي" }, "correct": false },
    { "localId": "i7", "label": { "ar": "بسكويت دايجستف" }, "correct": false },
    { "localId": "i8", "label": { "ar": "جيلاتين" }, "correct": false }
  ]
}
```

- **المشتتات:** الجبن الكريمي والدايجستف من التشيز كيك، والجيلاتين من التشيز كيك البارد والبانا كوتا.
- **الفخ الكبير:** «جبن كريمي» ضد «ماسكربوني».

**2) تريس ليتشيز**
- المصدر: en.wikipedia «Tres leches cake»: «sponge cake soaked in evaporated milk, condensed milk and whole milk. It is often topped with whipped cream, fruit, and cinnamon».
- الكيك الإسفنجي فيه بيض وطحين بتعريفه.
- `neverCard`: كريمة خفق، فواكه، قرفة («often»)، وفستق (موضة الكافيهات).

```json
{
  "variant": "la-tahriqha",
  "dishName": { "ar": "تريس ليتشيز" },
  "ingredients": [
    { "localId": "i1", "label": { "ar": "حليب مبخر" }, "correct": true },
    { "localId": "i2", "label": { "ar": "حليب مكثف محلى" }, "correct": true },
    { "localId": "i3", "label": { "ar": "حليب سائل" }, "correct": true },
    { "localId": "i4", "label": { "ar": "بيض" }, "correct": true },
    { "localId": "i5", "label": { "ar": "طحين" }, "correct": true },
    { "localId": "i6", "label": { "ar": "جبن كريمي" }, "correct": false },
    { "localId": "i7", "label": { "ar": "قهوة" }, "correct": false },
    { "localId": "i8", "label": { "ar": "جيلاتين" }, "correct": false }
  ]
}
```

- **بطاقات الحافة:** الثلاثة حليب. الاسم يقول «ثلاث حليبات»، لكن أي ثلاث؟ (الاسم بالإسباني، فما يكشف البطاقات.)
- **(يحتاج تحقق):** هل البطاقات الثلاث «شي واحد» حسب قاعدة النظافة؟ رأيي لا: ثلاث منتجات مختلفة على رف البقالة.

**3) تشيز كيك** (`dishNote`: «المخبوز، نيويورك»)
- المصدر: en.wikipedia «Cheesecake»: «soft fresh cheese (typically… cream cheese, mascarpone…), and sugar, with either eggs or cream depending if it is to be baked or not… base made from crushed cookies, digestive biscuits, graham crackers».
- النسخة المخبوزة تثبّت البيض.
- `neverCard`: ماسكربوني (مذكور كنوع جبن)، فانيلا وليمون (نكهات «may be added»)، كريمة.

```json
{
  "variant": "la-tahriqha",
  "dishName": { "ar": "تشيز كيك" },
  "dishNote": { "ar": "المخبوز، على طريقة نيويورك" },
  "ingredients": [
    { "localId": "i1", "label": { "ar": "جبن كريمي" }, "correct": true },
    { "localId": "i2", "label": { "ar": "سكر" }, "correct": true },
    { "localId": "i3", "label": { "ar": "بيض" }, "correct": true },
    { "localId": "i4", "label": { "ar": "بسكويت مطحون" }, "correct": true },
    { "localId": "i5", "label": { "ar": "زبدة" }, "correct": true },
    { "localId": "i6", "label": { "ar": "جيلاتين" }, "correct": false },
    { "localId": "i7", "label": { "ar": "قهوة" }, "correct": false },
    { "localId": "i8", "label": { "ar": "خميرة" }, "correct": false }
  ]
}
```

- **المشتتات:** الجيلاتين من نسخة البارد. والقهوة من التيراميسو. والخميرة معقولة لأي «كيك»، لكن التشيز كيك «not a cake».
- **(يحتاج تحقق):** الزبدة في القاعدة تكون في كل الوصفات المرجعية الثلاث.

---

## القنبلة · `food-photo`

**الصورة:** `model fetches`.

### الزاوية 2 · «وش اسم هالحلا؟» (variant `sweet`)

- **اللاعب يشوف:** صورة حلا بدون كتابة ولا علبة محل.
- **يكتب:** اسمه.
- **البيانات:** قائمة حلويات بأسمائها المقبولة. وقائمة «توائم بصرية» (البسبوسة والهريسة، والبانا كوتا والمهلبية) ما تدخل إلا بصورة تفرّق.
- **قوالب:** سؤال ثابت «وش اسم هالحلا؟».
- **المثال:** صورة كنافة نابلسية من Commons، والإجابات المقبولة: «كنافة»، «كنافه»، «كنافة نابلسية»، «Knafeh».
- **مصدر الاسم:** en «Knafeh»: «Knafeh Nabulseyeh, originated in the Palestinian city of Nablus».
- **السعة:** 40 تقريبًا.

### الزاوية 3 · «وش اسم هالأداة؟» (variant `tool`)

- **اللاعب يشوف:** أداة قهوة.
- **الفرق عن الزاوية 2 (D-114):** نوع العنصر مختلف، أداة مو حلا. وهذي variant داخل `food-photo`، مو عائلة ثانية.
- **أمثلة:** V60، كيمكس، إيروبريس، فرنش برس، موكا بوت، دلة، محماس، نجر، فنجان.
- **البيانات:** قائمة أدوات وأسمائها اللي يقولها الناس (D-124: V60، AeroPress، بالإنجليزي).
- **المثال:** صورة قمع V60 بدون شعار، والإجابات المقبولة: «V60»، «في 60»، «ڤي 60»، «في ستين».
- **مخاطرة:** بعض قموع V60 مكتوب عليها HARIO. هذا اسم الشركة، مو الإجابة، لكن الأفضل صورة نظيفة.

---

## اقرأ خصمك

### الزاوية 4 · «الاسم وش قصته؟» — `name-story` (المشتركة في العالم)

- **اللاعب يشوف:** «اسم "موكا" جاي من؟» وأربع خيارات.
- **ليش يركب:** المتابع للقهوة يعرف، والباقي يخمّن بثقة. والجواب العربي (المخا) مفاجأة حلوة.
- **البيانات:**
  - en «Caffè mocha»: «The name is derived from the city of Mokha in Yemen».
  - en «Tiramisu»: «tirami su, meaning 'pick me up' or 'cheer me up'».
  - en «Cappuccino»: «The name comes from the Capuchin friars, referring to the color of their habits».
  - en «Affogato»: «'drowned'».
  - en «Panna cotta»: «'cooked cream'».
- **قوالب:**
  - «اسم "{حلا/مشروب}" جاي من؟»
  - «وش معنى "{اسم}" بالإيطالي؟»
  - «"{اسم}" معناها الحرفي؟»
  - «ليش سموه {اسم}؟»
- **المثال:**

```json
{
  "prompt": { "ar": "اسم \"موكا\" جاي من؟" },
  "answerPayload": {
    "mode": "multiple_choice",
    "options": [
      { "id": "a", "label": { "ar": "مدينة المخا في اليمن" } },
      { "id": "b", "label": { "ar": "نوع كاكاو من البرازيل" } },
      { "id": "c", "label": { "ar": "كلمة إيطالية معناها شوكولاتة" } },
      { "id": "d", "label": { "ar": "اسم أول مقهى قدّمها" } }
    ],
    "correctOptionId": "a"
  },
  "concept": "الموكا سُميت على ميناء المخا اليمني",
  "distractorRationale": { "b": "الموكا فيها شوكولاتة فالكاكاو منطقي", "c": "أغلب أسماء القهوة إيطالية", "d": "أسماء مشروبات كثيرة جت من مقاهي" },
  "estimatedConfidence": "even"
}
```

### الزاوية 5 · «وش في الكوب؟» — `coffee-build`

- **اللاعب يشوف:** سؤال عن تركيب مشروب قهوة، وأربع خيارات.
- **ليش مسموح هنا:** القهوة برا «لا تحرقها»، فما فيه تكرار للحظة التوقيع.
- **البيانات:**
  - en «Flat white»: «higher proportion of espresso to milk than a latte, and does not have the thick layer of foam of a cappuccino».
  - en «Vietnamese iced coffee»: «sweetened condensed milk».
  - en «Affogato»: «gelato… topped with espresso».
- **قوالب:**
  - «وش اللي يفرّق {مشروب أ} عن {مشروب ب}؟»
  - «أي مشروب فيه {مكوّن مميز}؟»
  - «{مشروب} وش يحلّونه فيه؟»
  - «أي واحد من هذي ما فيه حليب؟»
- **المثال:** «الفلات وايت وش يفرقه عن الكابتشينو؟»
  - الخيارات:
    - **ما فوقه طبقة رغوة ثقيلة ✓**
    - فيه شوت إسبريسو زيادة دايمًا
    - يتقدّم بارد
    - فيه حليب مكثف
  - `estimatedConfidence: even`.
- **مخاطرة:** «شوت زيادة» صحيح في كافيهات كثيرة، فيصير نقاش. فالخيار الصحيح الوحيد هو اللي يقوله المرجع بالحرف. وخيار «شوت زيادة» ينكتب «دايمًا» عشان يطلع غلط بوضوح. **(يحتاج تحقق من المراجع)**

---

## مين أقرب

### الزاوية 6 · «بين تاريخين» — `order-position`

- **البيت:** `between-anchors`. نفس المفتاح.
- **الصورة:** ما تحتاج.
- **البيانات:**
  - Nescafé: 1 أبريل 1938.
  - Starbucks: 1971.
  - القهوة العربية في قائمة اليونسكو: 2015.
  - Cup Noodles: 1971 (بقالة، ما يجي هنا).
  - **(يحتاج Data):** Nespresso، وأول ستاربكس في السعودية.
- **قوالب:**
  - «وين يجي تأسيس {سلسلة}؟»
  - «{مشروب/حلا} انخلق وين بين الحدثين؟»
  - «أول فرع {سلسلة} في السعودية وين يجي؟»
- **المثال:**

```json
{
  "prompt": { "ar": "وين يجي تأسيس ستاربكس؟" },
  "answerPayload": { "mode": "closest", "correctValue": 1971 },
  "mechanicPayload": { "closestSlider": { "mode": "between-anchors", "min": 1938, "max": 2015, "step": 1, "leftAnchor": "نسكافيه تنزل لأول مرة", "rightAnchor": "القهوة العربية تدخل قائمة اليونسكو" } }
}
```

- **المصادر:** en «Starbucks» (founded 1971)، en «Nescafé» (April 1, 1938)، en «Arabic coffee» (UNESCO 2015).
- **الموضع:** 0.43 على الخط، فهو `clear`.
- **⚠️ ملاحظة:** المرساة اليمين عن القهوة العربية. إذا قرر معاذ إن القهوة السعودية مكانها السكوب الخليجي، تبقى هنا كمرساة بس، مو كسؤال.
