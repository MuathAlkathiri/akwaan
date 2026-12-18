# World Experience Profile: food

Approved at Gate 1 (owner, 2026-12-10). Text from the Families role
(`docs/content/scopes/food/ANGLES.md` §1), with the owner's Gate 1 answers
applied: dish questions belong to Food only; Saudi coffee lives in
`saudi-gulf-dishes`; Yemeni dishes in `arab-cuisine`; calories excluded; no
brand excluded for boycott campaigns, all shown neutrally; voice mimicry left
out; in `snacks-baqala` a بقالة product stands for the dish in «لا تحرقها»
(the Scope placements and that last rule are superseded by the 2026-12-18
redesign below).
Owner corrections the same day, after Gate 1: «لا تحرقها» ingredients are the
commonly known ones, not sourced recipes, and his review of the dish list is
the approval.

**Food redesign (owner, 2026-12-18)**, `docs/content/scopes/food/REDESIGN-2026-12-18.md`,
supersedes the Gate 1 Scope and family lists where they differ. Generation had
stopped because the questions were dull or unclear to Saudi players (mascots
nobody here knows, dishes far from the Saudi table). Now:
- five Scopes, keys kept, names changed: `saudi-gulf-dishes` «سفرة البيت»
  (Saudi home food + the Levantine/Egyptian dishes on Saudi tables + Ramadan
  and Eid food), `world-dishes` «أطباق عالمية», `restaurants-fast-food`
  «مطاعمنا», `sweets-coffee` «حلا وقهوة», `snacks-baqala` «البقالة».
  `arab-cuisine` is retired; its clear dishes moved to سفرة البيت.
- the clarity test for every dish, product and restaurant: shown its picture
  for three seconds, at least 7 of 10 Saudis aged 18–35 recognise it.
- «لا تحرقها» only in سفرة البيت and أطباق عالمية.
- the family list per Scope and challenge is in each Scope's `KNOWLEDGE.md`;
  removed families stay there as `paused` with their reason.

## World Identity
الأكل اللي يعرفه الكل في السعودية: سفرة البيت، ومطاعمنا، والحلا والقهوة، والأطباق العالمية اللي نطلبها، والبقالة.
عالم بصري وخفيف وتعرفه من أول نظرة. معاذ سمّاه «أسهل عالم».

## Player Experience
لحظة «هذي أكلتنا!»، ونقاش على السفرة: «لا والله الكبسة ما فيها كذا».
المعرفة تجي من الأكل نفسه، مو من كتب الطبخ.

## Strong Content Territories
- صورة الطبق أو المنتج اللي تعرفه من نظرة.
- المكونات الأساسية لطبق معروف (للتوقيع وحده).
- أول فرع وين، وأصل منتج البقالة اللي يفاجئ (فيمتو ← بريطانيا).
- الطبق المناطقي المعتمد، والاسم الثاني للطبق في بلد ثاني.
- كم عمر المطعم أو المنتج، بين مرساتين معروفتين.
- أرقام الاستهلاك المنشورة من مصدر رسمي (رز، دجاج، تمر).

## Weak / Meta Territories
- الوصفات بالجرامات والمقادير.
- السعرات والقيم الغذائية.
- أسعار المنيو اليوم.
- عدد الفروع.
- عروض المنيو المؤقتة.
- أسماء مؤسسين ما يعرفهم أحد.
- أطباق ومنتجات وشخصيات ما يعرفها 7 من 10 سعوديين من صورتها (بازوكا، كادبوري، هاريبو، سيفيتشي، سلتة).
- معنى اسم الطبق، و«البلد ← الطبق»، و«الدخيلة»، و«مو من البلد»، والخط الزمني بين مطعمين (انحذفت 2026-12-18).
## Natural Evidence Forms
- صورة حقيقية للطبق، أو للوجبة المميزة بدون علبة ولا شعار.
- صورة المنتج بغلافه واسمه وشعاره مغطّيين (تنظيف Gemini، مرة وحدة للصورة).
- أدوات القهوة.
- نص لأسئلة المناطق والأسماء والأصول والسنوات.
- الشخصيات التجارية (المسكوت) ما تدخل (انحذفت 2026-12-18).
- ما فيه صوت: تقليد الصوت مو في عالم الأكل (المالك، البوابة 1).

## World vs Scope Responsibility
العالم يحدد النبرة والسلامة وقاعدة المكونات. السكوب يحدد قائمة الأطباق والعلامات.

## World-Specific Anti-Patterns
- معلومة عامة بغلاف أكل («كم سعرة في…»).
- سؤال مكونات خارج «لا تحرقها».
- سؤال أصل لطبق عليه خلاف.
- صورة فيها اسم المنتج مكتوب (D-013).

# World: الأكل (Food)

- `worldId`: `food`
- Identity: dishes (home, regional, world), restaurant chains and their famous
  meals, desserts and coffee, packaged snacks and drinks of the Gulf بقالة.
- Tone: light, visual, instantly recognizable, nostalgic, argument-friendly.
  Saudi/Gulf friends 18–35 on one TV with phones.
- Media anchors: real dish photos, a chain's signature item without box or
  logo, products with name and logo covered (Gemini clean), coffee tools; dish
  photo at reveal for «لا تحرقها». No brand mascots (removed 2026-12-18).
- Safety:
  - no health, diet or calorie claims ("أصح"، "يسمّن"); calories are
    excluded entirely (owner, Gate 1);
  - no halal/haram judgement questions, and no pork or alcohol as a card,
    a subject or an answer;
  - nothing that mocks a country's or a region's food; regional dishes are
    phrased «يرتبط تقليديًا بـ»;
  - brands shown neutrally: no taste rankings, no "worst", no boycott or
    political context, no food-safety incidents; no brand is excluded because
    of a boycott campaign (owner, Gate 1);
  - origin questions only for undisputed origins (no hummus, falafel,
    shawarma, kunafa, baklava, tabbouleh, kabsa, mansaf, couscous origin
    questions).
- Time-sensitive: prices, menus, flavours, ownership and branch counts change.
  Ask only items stable for years, or pin them to a dated source (D-005).
- Signature mechanic: `la-tahriqha` (لا تحرقها) — exclusive to this World and
  never on another World's board (§16.10). Three dishes; each eight ingredient
  cards, five canonical correct and three plausible distractors; three to five
  picks; one wrong card burns the dish. Dish name is shown from the first
  second. The engine composes each dish from a Data record the owner approved
  (`status: "approved"`) and never writes one from the model (D-006); the
  dish picture shows at the reveal
  only. The same dish returns only with three or more of its eight cards
  changed (owner, Gate 1). Played only in سفرة البيت and أطباق عالمية
  (owner, 2026-12-18): desserts, restaurant sandwiches and packaged products
  have no clear, agreed ingredients. Every dish must pass the single-recipe
  rule. The typed mode (below) is a second way to play it, behind two switches.
- Board composition (roadmap §3.1, authoritative): four slots — this World's
  Signature plus the Shared Core, `read-your-opponent` (اقرأ خصمك),
  `closest` (مين أقرب) and `bomb` (القنبلة). The composition is the invariant,
  not the slot numbers. A challenge with no active family in a Scope shows
  «غير متاح» there (as RYO in five video-games Scopes); the gaps are named in
  each Scope's `KNOWLEDGE.md`. Do not invent a family to fill one.

## Question Palette
Per the 2026-12-18 redesign (families per Scope in each `KNOWLEDGE.md`):
- القنبلة: «وش هالأكلة؟» (سفرة البيت، أطباق عالمية، حلا وقهوة); «وش هالمنتج؟»
  with name and logo covered (البقالة); «من أي مطعم؟», a signature item that
  points to one chain only (مطاعمنا).
- اقرأ خصمك: «أكلة أي منطقة؟» and «وش يسمونها هناك؟» (سفرة البيت); «أصله من
  وين؟» (البقالة); «أول فرع وين؟» (مطاعمنا).
- مين أقرب: «نصيب الفرد» من رز ودجاج وتمر (سفرة البيت); «كم عمره؟», a year
  between two well-known anchors (مطاعمنا، البقالة; paused in حلا وقهوة for
  thin data); «مؤشر البيق ماك» (مطاعمنا); «لون الغلاف / الكوب» (البقالة،
  مطاعمنا).
- Every fact a question rests on is a `verified` record in
  `content-sources/food/<scope>/`; `single`, `disputed` and `unverified` are
  never used.
- Colour recall (مين أقرب `colour-hue`, `character-colour-recall`, now only
  a بقالة pack or a chain's box or cup): the question names the thing; the
  engine fetches a real picture and measures the hue from it, never from
  memory or a colour file (D-134). Brown, beige, black, white and grey are
  refused by the mode.
- Left out (owner, Gate 1): voice mimicry anywhere in Food.
- Rotate through: home dishes · street food · chains · desserts · coffee ·
  world dishes · بقالة nostalgia.

## قاعدة المكونات (للتوقيع)

القاعدة في قلب العالم: إذا انكسرت، ينحرق الطبق والفريق يحس إنه انظلم.

1. **المكوّنات المعروفة، مو الوصفة الدقيقة** (المالك، 2026-12-10). البطاقة الصحيحة مكوّن يعرف الناس الطبق فيه، مثل
   «برقر: خس، خيار، طماطم». ما نجيب مقادير ولا وصفات بحقوق، والمصادر اختيارية.
2. **مراجعة المالك هي الاعتماد.** Data يكتب قائمة الأطباق ويعرضها على المالك. الطبق يدخل الدفعات لما يكون
   `status: "approved"`، وهو `pending` ما يُسحب أبدًا. الأطباق اللي تحققت قبل كذا بثلاثة مصادر تبقى معتمدة.
3. **البطاقة الغلط غلط بوضوح:** الناس يعرفون إنها مو في الطبق، وما هي إضافة شائعة أو اختيارية («أحيانًا»، «بعضهم
   يضيف»، «حسب الطلب»). إذا فيه شك، ما تطلع بطاقة.
4. **المكوّن اللي «يضاف أحيانًا» ما يطلع بطاقة أبدًا**، لا صح ولا غلط. مثلًا:
   - الزبيب والمكسرات في الكبسة.
   - الخس في التبولة (ويكيبيديا: «Some variations add lettuce»).
   - الجبن على الوبر (حسب الطلب).
5. **أحسن مشتت** هو مكوّن يعرّف **طبقًا جارًا** ومو موجود في هذا الطبق. اللاعب يقع لأنه خلط بين الطبقين، مو لأننا لعبنا عليه. أمثلة:
   - الطماطم في البيق ماك (موجودة في الوبر).
   - الجيلاتين في التشيز كيك المخبوز (موجود في غير المخبوز).
   - الخبز المحمص في التبولة (موجود في الفتوش).
6. **النسخة تُثبَّت بالاسم.** الطبق اللي له أكثر من شكل ينكتب باسم النسخة في `dishName` («كبسة دجاج»، «سلطة يونانية»)، والوصف في `dishNote` («النسخة الأصلية»). المشتت يُحكم عليه ضد النسخة المسماة.
7. **نظافة البطاقات:**
   - كلمة إلى ثلاث كلمات.
   - ما فيها اسم الطبق («صوص البيق ماك» على طبق البيق ماك تصير بطاقة مجانية).
   - ما فيه بطاقتين هم نفس الشي (طحينة وسمسم).
   - ما فيه «ماء» ولا «ملح».
   - ما فيه «أو» إلا للضرورة.
   - **لا لحم خنزير ولا كحول أبدًا**، والطبق اللي ما يقوم بدونهما ما يدخل (كاربونارا).
8. **الصعوبة داخل الطبق:**
   - من الخمس الصحيحة: 3 واضحة و2 على الحافة (صحيحة لكن تتردد فيها).
   - من الثلاث الغلط: 2 على الأقل من طبق جار.
9. **التحدي الواحد:** ثلاثة أطباق بصعوبات مختلفة. وما يجتمع طبقان مشتتات واحد منهما هي صحيحات الثاني (بيق ماك مع وبر).
10. **المحرك ما يكتب الطبق من ذاكرة الموديل** (D-006). الطبق يُركَّب من سجل Data اللي اعتمده المالك.

## «لا تحرقها» بالكتابة (2026-12-18، خلف مفتاحين مقفلين)

طريقة ثانية لنفس التوقيع؛ البطاقات تبقى الافتراضية. المواصفة:
`docs/superpowers/specs/2026-12-18-la-tahriqha-typed-ingredients-design.md`.

1. **اللاعب يشوف اسم الطبق بس.** قائد الطبق يكتب ويختار من اقتراحات مخزن المكونات
   (`content-sources/food/pantry.json`، حوالي 300 مكوّن، بالاسم الخليجي أولًا ومعه الصيغ الثانية).
   من 3 إلى 5 اختيارات، والوقت 45 ثانية.
2. **كل مكوّن أساسي حقيقي يُحسب** (المالك، 2026-12-18): مكوّنات الطبق هي كل مكوّن موجود في مصدرين على
   الأقل، وهي 5 أو أكثر بدون حد أعلى، وتدخل فيها أنواع البروتين إذا ما انذكر البروتين في الاسم. أي واحد منها
   صحيح، و5 صحيحة = طبق كامل (7). **أي اختيار مو من مكوّنات الطبق يحرقه.**
   **قاعدة الأب والأخ (لـData):** اللاعب يكتب الكلمة الطبيعية. إذا الطبق فيه «جبن موزاريلا» واللاعب كتب «جبن»،
   ينحرق الطبق لأن «جبن» مو من مكوّناته. لذلك إذا مكوّن من نفس مجموعة المخزن (العام أو الخاص أو الأخ القريب)
   يعتبره اللاعبون صحيحًا لهذا الطبق، ينحط في `typedKeys` مع المكوّن الأساسي. الأب الأساسي (سكر، زيت، بصل…) ما
   يحتاج: اختياره يُرفض وما يحرق. مجموعات المخزن (العام ← الخاص والأخوة):
   - لحم ← لحم غنم، لحم بقر، لحم حاشي، لحم مفروم
   - سمك ← هامور، كنعد، سلمون، تونة، سردين، أنشوفة، زبيدي
   - جبن ← جبن موزاريلا، جبن شيدر، جبن بارميزان، جبن فيتا، جبن أبيض، جبن حلوم، جبن كريمي، جبن قشقوان، ماسكربوني، ريكوتا، صلصة جبن
   - خبز ← خبز محمص، توست، صامولي، رقاق، تميس، خبز فرنسي، تورتيلا، بقسماط
   - عجين ← جلاش، عجينة بف، عجينة كنافة
   - طماطم ← صلصة طماطم، كاتشب
   - كزبرة ← كزبرة ناشفة
   - فلفل رومي ← فلفل حار، فلفل مشوي، شطة، بابريكا
   - ليمون ← ليمون أسود، ليمون مخلل، ملح ليمون
   - حليب ← حليب مكثف، حليب مبخر، حليب بودرة، حليب جوز الهند
   - زبادي ← لبن، لبنة
   - كريمة ← كريمة مخفوقة، كريمة حامضة، قشطة
   - مكسرات ← لوز، فستق، جوز، بندق، كاجو، صنوبر، فول سوداني، بيكان
   - فاصوليا خضراء ← فاصوليا بيضاء، فاصوليا حمراء، فاصوليا سوداء، لوبيا
   - دقيق ← دقيق بر، دقيق ذرة، سميد
   - قمح ← جريش، برغل، فريكة
   - معكرونة ← شعيرية، لسان عصفور، نودلز
   - خل ← خل بلسمي
   - شاي ← شاي أخضر
   - شوكولاتة ← شوكولاتة بيضاء، كاكاو
   - تمر ← دبس
   - توت ← توت أزرق، توت بري
   - يانسون ← يانسون نجمي
   - بسكويت ← بسكويت ليدي فنقرز
   - مخلل ← ليمون مخلل، عنبة
   - فواكه مشكلة ← تفاح، موز، فراولة، أناناس، عنب، كيوي، مانجو
3. **الأساسيات تُرفض ولا تحرق:** ملح، ماء، زيت، سمن، زبدة، سكر، فلفل أسود، بهارات مشكلة، بصل، ثوم.
   تطلع في الاقتراحات مثل غيرها، واختيارها يُرفض برسالة «هذا من المكونات الأساسية، اختر غيره». الطماطم والهيل
   والقرفة مكوّنات عادية. ولا يكون الأساسي من مكوّنات أي طبق.
4. **المذكور في الاسم يُرفض:** المكوّن اللي في اسم الطبق (الدجاج في «كبسة دجاج») ينكتب في `nameKeys`، واختياره
   يُرفض برسالة «مذكور في اسم الطبق، اختر غيره».
5. **وصفة وحدة:** الطبق يدخل بالكتابة إذا له وصفة وحدة معروفة. الفرق في البروتين بس (مضغوط، جريش) ما يمنعه؛
   الفرق في غير البروتين (فلافل حمص أو فول، مطبق حلو أو مالح) أو أقل من 5 مكوّنات أساسية = ما يدخل.
6. **السجل:** `singleRecipe: true`، و`typedKeys` (كل المكوّنات الأساسية بمفاتيح المخزن، بدون أساسيات وبدون
   `nameKeys`)، و`nameKeys`، و`coreCheck` (`keys` = `typedKeys` بالضبط، ومصدرين على الأقل من مصادر السجل).
   Data يبحث، والمالك يعتمد (`status: "approved"`).
7. **المفتاحين مقفلين:** `ENGINE_LA_TAHRIQHA_TYPED_ENABLED` (المحرك يركّب أطباق الكتابة) و
   `LA_TAHRIQHA_TYPED_PLAY_ENABLED` (اللعب يسحب أطباق الكتابة بدل البطاقات). والمخزن ما ينزل في أي عالم قبل ما
   يعتمده المالك.

### Before switching on (قبل فتح المفاتيح)

ما تنفّذ شي منها بدون موافقة المالك. التفاصيل الكاملة في
`ai/.opencode/skills/challenge-types/la-tahriqha/SKILL.md` («Before switching on»).

1. **استيراد المخزن لعالم الأكل** (مرة لكل بيئة):
   - شكل الملف غير شكل الاستيراد: الملف `{ version, entries: [{ canonicalKey, forms }] }`، والاستيراد يبغى
     **مصفوفة** صفوف `{ forms }` (بدون `scopeId`، يعني على مستوى العالم)، و`forms[0]` يصير المفتاح.
     مثال: `jq '[.entries[] | {forms}]' content-sources/food/pantry.json > pantry-rows.json`.
   - الطلب: `POST /admin/content-engine/answer-aliases/<foodWorldId>/import?kind=ingredient`
     (مشرف، `multipart/form-data`، الملف في الحقل `entries`). بدون `?kind=ingredient` تنحفظ كـ `character`
     واللعب ما يشوف مخزن. شاشة الأسماء في الإدارة ما ترسل `kind`، فهو طلب API.
   - افحص قبل: عدد أسماء عالم الأكل + ~300 ≤ `ANSWER_ALIAS_CATALOG_CEILING` (2000)، وما فيه اسم من **أي نوع**
     يشارك مفتاح أو صيغة مع المخزن (التصادم يرفض الملف كامل).
2. **مفتاح المحرك `ENGINE_LA_TAHRIQHA_TYPED_ENABLED`:** بعد ما تكون السجلات المعتمدة فيها `typedKeys`
   و`nameKeys` (كلها من المخزن) و`coreCheck`، وبطاقة المراجعة تعرض أطباق الكتابة، والـScope فيه أطباق بطاقات
   معتمدة (فحص الامتلاء `readiness()`/`dishCanReturn` على البطاقات، وأطباق الكتابة تاخذ الخانات الفردية بس).
3. **مفتاح اللعب `LA_TAHRIQHA_TYPED_PLAY_ENABLED`:** بعد استيراد المخزن في نفس البيئة، وأطباق كتابة معتمدة
   ومنشورة كفاية، و**شاشات الجوال والتلفزيون الجديدة للكتابة منشورة**. لا تفتحه قبلها.

This World supplies presentation context only.
