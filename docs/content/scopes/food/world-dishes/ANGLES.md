# ANGLES — food / world-dishes («أكلات عالمية»)

الدور: Families · 2026-12-10 · نسخة 1 (قبل البوابة 1).

القواعد المشتركة في `../ANGLES.md`.

المصادر اللي فتحتها اليوم:
- en.wikipedia: Pizza Margherita، California roll، Greek salad، Caesar salad، Paella، Ramen، Instant noodles، Biryani، Pad thai، Carbonara، Fettuccine Alfredo.
- FAOSTAT عن طريق Our World in Data (`per-capita-meat-type`).

## القائمة لبوابة 1

1. لا تحرقها · «الطبق الأصلي» · بيتزا مارغريتا.
2. القنبلة · «وش اسم هالأكلة؟» و«هالأكلة من أي بلد؟» · رامن.
3. اقرأ خصمك · «أصل الأكلة» · الرامن ← الصين.
4. اقرأ خصمك · «الدخيلة» · البايلا بين أكلات إيطالية.
5. مين أقرب · «نصيب الفرد» · سمك اليابان 2024 ← 42.

**قاعدة السكوب:** أكلات العالم لها «نسخة أصلية» مكتوبة، وفي الخليج «نسخة المطاعم» اللي تختلف عنها. فـ«لا تحرقها» تُثبَّت دايم على النسخة المسماة. واللي نسخته عندنا تختلف كثير عن الأصل ما يدخل.

**أطباق رفضتها القاعدة (عشان Data ما يضيع وقته):**
- **فيتوتشيني ألفريدو:** في إيطاليا زبدة وبارميزان بس، وبرا إيطاليا «cream is sometimes used… chicken, shrimp». نسخة الخليج غير الأصل.
- **باد تاي:** الفول السوداني «often» واللوبيا «may»، وصلصة السمك تتبدل بصويا في النسخة النباتية.
- **كاربونارا:** أساسها لحم خنزير مقدد، فتطيح بقاعدة السلامة في `../ANGLES.md`.
- **برياني:** يختلف من حيدر أباد للخليج. مكانه القنبلة بس.

---

## لا تحرقها · `dish-ingredients`

### الزاوية 1 · «الطبق الأصلي»

- **اللاعب يشوف:** اسم الطبق، ووصف النسخة إذا احتاج، وثماني بطاقات.
- **ليش يركب:** «البيتزا فيها أوريجانو؟» و«السلطة اليونانية فيها خس؟» هذي أسئلة تقسم الطاولة.
- **الصورة:** `new composer (quick)`. صورة للكشف فقط (`model fetches`، Commons).
- **البيانات:** وصف موسوعي ومصدرين ثانيين. والإضافات الشائعة تنكتب في `neverCard`.
- **قوالب الاسم:**
  - «بيتزا مارغريتا»
  - «رول كاليفورنيا»
  - «سلطة يونانية» (`dishNote`: «الأصلية»)
  - «سلطة سيزر» (`dishNote`: «الأصلية»)
  - «غواكامولي» **(يحتاج تحقق: كثير الاختلاف)**
  - «فيش آند تشيبس» **(يحتاج تحقق)**
- **قاعدة التحدي:** سيزر واليونانية ما يجتمعون، لأن مشتتات وحدة صحيحات الثانية.

**1) بيتزا مارغريتا**
- المصدر: en.wikipedia «Pizza Margherita»: «hand-crushed peeled tomatoes, mozzarella (buffalo mozzarella or fior di latte), fresh basil leaves, and extra virgin olive oil. The dough is made by mixing water, salt, and yeast… with flour».

```json
{
  "variant": "la-tahriqha",
  "dishName": { "ar": "بيتزا مارغريتا" },
  "ingredients": [
    { "localId": "i1", "label": { "ar": "عجينة" }, "correct": true },
    { "localId": "i2", "label": { "ar": "صلصة طماطم" }, "correct": true },
    { "localId": "i3", "label": { "ar": "موزاريلا" }, "correct": true },
    { "localId": "i4", "label": { "ar": "ريحان" }, "correct": true },
    { "localId": "i5", "label": { "ar": "زيت زيتون" }, "correct": true },
    { "localId": "i6", "label": { "ar": "أوريجانو" }, "correct": false },
    { "localId": "i7", "label": { "ar": "ثوم" }, "correct": false },
    { "localId": "i8", "label": { "ar": "فطر" }, "correct": false }
  ]
}
```

- **المشتتات:**
  - الأوريجانو والثوم من بيتزا المارينارا، «أخت» المارغريتا في نفس الصفحة.
  - الفطر من البيتزا الإيطالية الثانية.
- **بطاقات الحافة:** الريحان وزيت الزيتون.
- **(يحتاج تحقق):** هل فيه وصفة مارغريتا مرجعية فيها أوريجانو؟ إذا لقى Data وحدة، الأوريجانو ينشال وتجي «فلفل حلو» بداله.

**2) رول كاليفورنيا**
- المصدر: en.wikipedia «California roll»: «contains imitation crab (or, rarely, real crab), avocado, and cucumber… often the outer layer of rice is sprinkled with toasted sesame seeds or roe… nori seaweed».
- `neverCard`: سمسم، بيض سمك، سلطة كابوريا (كلها «often» أو «sometimes»).

```json
{
  "variant": "la-tahriqha",
  "dishName": { "ar": "رول كاليفورنيا" },
  "ingredients": [
    { "localId": "i1", "label": { "ar": "رز" }, "correct": true },
    { "localId": "i2", "label": { "ar": "ورق نوري" }, "correct": true },
    { "localId": "i3", "label": { "ar": "كابوريا" }, "correct": true },
    { "localId": "i4", "label": { "ar": "أفوكادو" }, "correct": true },
    { "localId": "i5", "label": { "ar": "خيار" }, "correct": true },
    { "localId": "i6", "label": { "ar": "سلمون" }, "correct": false },
    { "localId": "i7", "label": { "ar": "جبن كريمي" }, "correct": false },
    { "localId": "i8", "label": { "ar": "تونة" }, "correct": false }
  ]
}
```

- **المشتتات:** السلمون والجبن الكريمي من رول «فيلادلفيا»، والتونة من رولات التونة. ما وحدة منها في الكاليفورنيا.

**3) سلطة يونانية** (`dishNote`: «الأصلية»)
- المصدر: en.wikipedia «Greek salad»: «tomatoes, cucumbers, onion, feta cheese, and olives… dressed with salt, Greek oregano, and olive oil. Common additions include lemon juice, green bell pepper, caper berries… mint or parsley».
- `neverCard`: ليمون، فلفل أخضر، كبر، نعناع، بقدونس، وخس (مطاعم كثيرة في الخليج تضيفه).

```json
{
  "variant": "la-tahriqha",
  "dishName": { "ar": "سلطة يونانية" },
  "dishNote": { "ar": "الأصلية" },
  "ingredients": [
    { "localId": "i1", "label": { "ar": "طماطم" }, "correct": true },
    { "localId": "i2", "label": { "ar": "خيار" }, "correct": true },
    { "localId": "i3", "label": { "ar": "بصل" }, "correct": true },
    { "localId": "i4", "label": { "ar": "جبن فيتا" }, "correct": true },
    { "localId": "i5", "label": { "ar": "زيتون" }, "correct": true },
    { "localId": "i6", "label": { "ar": "خبز محمص" }, "correct": false },
    { "localId": "i7", "label": { "ar": "جبن بارميزان" }, "correct": false },
    { "localId": "i8", "label": { "ar": "فجل" }, "correct": false }
  ]
}
```

- **المشتتات:** الخبز المحمص والبارميزان من السيزر، والفجل من الفتوش.
- **ليش الخس مو بطاقة:** لأن الخس «يضاف أحيانًا» في المطاعم. فلو حطيناه مشتت، الفريق اللي اختاره بيحس إنه انظلم.

---

## القنبلة · `food-photo`

**الصورة:** `model fetches` من Commons. الصورة بدون منيو ولا كتابة.

### الزاوية 2 · «وش اسم هالأكلة؟» / «هالأكلة من أي بلد؟»

- **اللاعب يشوف:** صورة طبق.
- **يكتب:** اسمه (variant `dish`) أو بلده (variant `country`).
- **حراسة:** variant `country` ما يدخل إلا لأصل ما عليه خلاف (مثلًا لا كباب، لا بقلاوة، لا برش).
- **البيانات:** قائمة أطباق مع أسمائها المعروفة بالعربي والإنجليزي (D-124).
- **قوالب (سؤال ثابت لكل variant):**
  - «وش اسم هالأكلة؟»
  - «هالأكلة من أي بلد؟»
- **المثال:** صورة صحن رامن، والسؤال «وش اسم هالأكلة؟».
  - الإجابات المقبولة: «رامن»، «رامين»، «Ramen»، «رامن ياباني».
- **مثال `country`:** صورة تاكو، والسؤال «هالأكلة من أي بلد؟»، والإجابات: «المكسيك»، «مكسيك»، «مكسيكية»، «Mexico».
- **السعة:** كبيرة (60 طبق وأكثر).

---

## اقرأ خصمك

### الزاوية 3 · «أصل الأكلة» — `dish-roots`

- **اللاعب يشوف:** سؤال عن أصل أكلة أو اسمها، وأربع خيارات.
- **ليش يركب:** الجواب «المتوقع» غلط في كثير منها، فاللي يعرف يتصنّع الشك، واللي ما يعرف يتصنّع الثقة.
- **البيانات:** أصل موسوعي ما عليه خلاف، وقصة الاسم.
  - en «Instant noodles»: «Ramen, a Japanese adaptation of Chinese noodle soup».
  - en «Paella»: «takes its name from the wide, shallow traditional pan».
  - en «Caesar salad»: «created… by Caesar Cardini at Caesar's in Tijuana, Mexico».
- **قوالب:**
  - «{أكلة} أصلها مقتبس من مطبخ أي بلد؟»
  - «اسم "{أكلة}" وش معناه؟»
  - «سلطة السيزر انخلقت في أي دولة؟»
  - «{أكلة} أصلها من أي مدينة/منطقة؟»
- **المثال:**

```json
{
  "prompt": { "ar": "الرامن الياباني أصله مقتبس من مطبخ أي بلد؟" },
  "answerPayload": {
    "mode": "multiple_choice",
    "options": [
      { "id": "a", "label": { "ar": "الصين" } },
      { "id": "b", "label": { "ar": "كوريا" } },
      { "id": "c", "label": { "ar": "تايلاند" } },
      { "id": "d", "label": { "ar": "فيتنام" } }
    ],
    "correctOptionId": "a"
  },
  "concept": "الرامن تكييف ياباني لشوربة نودلز صينية",
  "distractorRationale": { "b": "الرامن الكوري مشهور ويخلط الناس بينه", "c": "شوربات النودلز التايلندية معروفة", "d": "الفو الفيتنامي شوربة نودلز مشهورة" },
  "estimatedConfidence": "even"
}
```

- **سيزر في المكسيك:** ممتاز لاقرأ خصمك، لأن الكل يحسبها إيطالية.

### الزاوية 4 · «الدخيلة» — `odd-dish-out`

- **اللاعب يشوف:** أربع أكلات، ثلاث من بلد ووحدة لا.
- **الفرق عن الزاوية 3:** الحل مختلف. هنا الفريق يحدد المشترك بين ثلاث ويطلّع الرابعة، مثل `engineering-odd-one` في السيارات.
- **البيانات:** بلد كل أكلة، ومن غير خلاف.
- **قوالب:**
  - «أي وحدة من هذي الأكلات مو {جنسية}؟»
  - «ثلاث من هذي من نفس البلد. وش الدخيلة؟»
  - «أي أكلة ما تنطلب في مطعم {جنسية}؟»
- **المثال:** «أي وحدة من هذي الأكلات مو إيطالية؟»
  - الخيارات: ريزوتو، لازانيا، نيوكي، **بايلا ✓**.
  - المصدر: en «Paella»: «originally from the Valencian Community».
  - `estimatedConfidence: likely`.

---

## مين أقرب

### الزاوية 5 · «نصيب الفرد» — `food-per-capita`

- **البيت:** `sourced-numbers.ts` (**existing composer**). نفس عائلة الخليجي، ودول العالم.
- **الصورة:** ما تحتاج.
- **اللاعب يشوف:** «في 2024، كم كيلو سمك ومأكولات بحرية نصيب الفرد في اليابان بالسنة؟» والمؤشر من 0 إلى 100.
- **البيانات:** FAOSTAT (OWID). اليابان 2024: سمك 41.9، ودجاج 29.18، ولحم بقر 8.93. الهند 2024: دجاج 3.32.
- **قوالب:**
  - «كم كيلو {صنف} نصيب الفرد في {دولة} بالسنة؟ ({سنة})»
  - «إحنا نصيبنا من الدجاج {رقم السعودية} كيلو. كم نصيب الفرد في {دولة}؟»
  - «الياباني نصيبه من السمك كم كيلو؟ ({سنة})»
- **المثال:**

```json
{
  "prompt": { "ar": "في 2024، كم كيلو سمك ومأكولات بحرية نصيب الفرد في اليابان بالسنة؟" },
  "answerPayload": { "mode": "closest", "correctValue": 42 },
  "mechanicPayload": { "closestSlider": { "mode": "numeric-range", "min": 0, "max": 100, "step": 1, "unit": "كيلو" } }
}
```

- **المصدر:** صف Japan 2024، عمود `fish_and_seafood`: 41.9، وتقرّب لـ42.
- **حراسة:** لا سؤال عن لحم الخنزير (عمود `pig` موجود في البيانات وما يُستعمل).
- **(D-004):** القالب نفسه في الخليجي والعربي. ما يجتمع سؤالان من «نصيب الفرد» في دفعة وحدة من خمسة.
