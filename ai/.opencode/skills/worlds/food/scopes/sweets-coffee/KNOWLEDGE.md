# Scope Knowledge Profile: sweets-coffee

> Family catalog: Food redesign (owner, 2026-12-18), `docs/content/scopes/food/REDESIGN-2026-12-18.md`. It supersedes the Gate 1 lists (2026-12-10) where they differ. Families the redesign removes or leaves out stay below as `paused`, each with its reason; do not propose them again.

## Identity / Boundaries
«حلا وقهوة». الحلا ومشروبات الكافيه المعروفة في السعودية: كنافة، لقيمات، كيكة زعفران، سان سباستيان، سبانش لاتيه، V60، قهوة سعودية؛ والكافيهات: ستاربكس، تيم هورتنز، بارنز، هاف مليون، د. كيف. See SCOPE.md for the boundary.

## Strong Content Territories
- صورة حلا أو مشروب أو أداة قهوة يعرفها الكل من نظرة.
- «وش هالكافيه؟» لكافيه معروف في السعودية: داخله، أو مشروبه المميز، أو كوبه بدون الاسم، أو واجهته والاسم مخفي (المالك، 2026-12-21). أبداً مو بالشعار لحاله ولا باللافتة.
- أسئلة «اقرأ خصمك» سهلة ويومية عن مشروبات الكافيه وأساس الحلا والفروقات الواضحة بينها.
- «من المنيو» (المالك، 2026-12-22): شي طلبه الناس أو شافوه في كافيه وترددوا فيه: وش جواته أو وش هو. اسم الكافيه في السؤال. البنك في `menu-inside.json`.
- أسئلة «مين أقرب» ممتعة: سعرات الحلا والمشروبات، أرقام الكافيه والقهوة (كافيين، حرارة، استخلاص)، وتذكّر لون الحلا أو المشروب المشبّع.

## Weak / Boring Territories
- معنى الاسم وقصته: انحذف.
- أصل الأكلة ومقاديرها و«وش يصير لو؟»: رفضها المالك (2026-12-22)، «الأكل صار تغليف».
- كم حبة في علبة الكافيه: ما لقينا إلا سؤال واحد يستاهل، فما لها عائلة.
- فرق المشروبات في المكوّنات (coffee-build): مو في التصميم.
- مكوّنات الحلا لـ«لا تحرقها»: مو واضحة ولا متفق عليها.
- مشروبات متشابهة في الكوب بدون اللي يفرّقها.

## Board gaps
ما فيه عائلة شغّالة لـ: لا تحرقها. هالتحدي يطلع «غير متاح» في هالسكوب على اللوحة (roadmap §3.1). لا تخترع عائلة تسدّه؛ الاقتراحات تروح للمالك.

## Items (اختبار الوضوح)

القائمة المعتمدة للسكوب من بنك البيانات (`content-sources/food/sweets-coffee/items.json`، 2026-12-18). العنصر اللي مو فيها ما يدخل سؤال إلا بعد مراجعة المالك. الاختبار: لو شافه 10 سعوديين من 18 إلى 35 سنة ثلاث ثواني، يعرفه 7 على الأقل.

- `arab`: كنافة، بسبوسة، أم علي، بقلاوة، قطايف، معمول، مهلبية، رز بحليب
- `saudi`: لقيمات، كيكة زعفران
- `western`: سان سباستيان، تشيز كيك، تيراميسو، كيكة الحليب، كيكة العسل، ريد فيلفت، كريم كراميل، براونيز، كوكيز، دونات، كرواسون، بان كيك، وافل، سينامون رول
- `coffee`: قهوة سعودية، سبانش لاتيه، V60، شاي كرك، كابتشينو، لاتيه، فلات وايت، إسبريسو، موكا، ماتشا لاتيه، هوت شوكلت، دلة، نسكافيه
- «من المنيو» (المالك، 2026-12-22): الصنف في `menu-inside` يكون من منيو السلسلة الرسمي في السعودية وموجود في بنكه، حتى لو مو في قائمة العناصر هذي.

## Family Table

Human-readable copy of the catalog below; the engine checks both agree (keys, ratings, answer modes).

| Family | Name | لا تحرقها | اقرأ خصمك | مين أقرب | القنبلة | Answer modes | Status |
|---|---|---|---|---|---|---|---|
| `dish-ingredients` | لا تحرقها: مكوّنات الطبق | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | la_tahriqha | paused |
| `food-photo` | وش هالحلا أو الكافيه؟ | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | match | active |
| `date-photo` | وش هالتمر؟ | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | match | paused |
| `name-story` | الاسم وش قصته؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | paused |
| `coffee-build` | وش في الكوب؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | paused |
| `coffee-drink-easy-open` | وش في مشروب القهوة؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `sweet-main-flavor-open` | وش أساس الحلا؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `sweet-coffee-everyday-pick-open` | مين فيهم؟ (فروقات الكافيه والحلا) | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `order-position` | بين مرجعين | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | paused |
| `how-old` | كم عمره؟ | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | paused |
| `sweet-coffee-calories-open` | كم سعرة حرارية فيها؟ | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | paused |
| `coffee-caffeine-and-brew-open` | أرقام الكافيه والقهوة | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | paused |
| `character-colour-recall` | تذكّر اللون | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | active |
| `menu-inside` | من المنيو: وش فيه؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | multiple_choice | active |
| `how-many-in-it` | كم وحدة فيها؟ | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | active |
| `food-call-mimic` | نداءات الأكل | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | closest | paused |

## Machine-Readable Family Catalog

```akwaan-families
{
  "version": 1,
  "scope": "food.sweets-coffee",
  "families": [
    {
      "familyKey": "dish-ingredients",
      "name": "لا تحرقها: مكوّنات الطبق",
      "description": "الحلا المشهور في كافيهات الخليج (تيراميسو، تريس ليتشيز، تشيز كيك…). القهوة ما تدخل: مكوّناتها أقل من خمس. ثماني بطاقات: خمس من المكوّنات اللي يعرف الناس الطبق فيها (معرفة عامة، مو وصفة بالمقادير)، وثلاث من طبق جار وغلط بوضوح. الإضافة اللي «تجي أحيانًا» ما تطلع بطاقة أبدًا. المحرك يركّب الطبق من سجل اعتمده المالك، والموديل ما يكتب شي. الزوايا: الحلا المشهور.",
      "playerSolve": "اختر من ثلاث إلى خمس بطاقات تعرف إنها في الطبق. بطاقة غلط وحدة تحرق الطبق كله.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "MEDIUM",
      "mechanicFit": {
        "la-tahriqha": "EXCELLENT",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "la_tahriqha"
      ],
      "status": "paused",
      "capacity": 25,
      "pausedReason": "«لا تحرقها» في سفرة البيت وأطباق عالمية بس (المالك، 2026-12-18): الحلا وسندويشات المطاعم ومنتجات البقالة مكوّناتها مو واضحة ولا متفق عليها. سجلات content-sources/food/sweets-coffee/dishes.json تبقى بدون استخدام."
    },
    {
      "familyKey": "food-photo",
      "name": "وش هالحلا أو الكافيه؟",
      "description": "الحلا ومشروبات الكافيه المعروفة في السعودية (كنافة، لقيمات، كيكة زعفران، سان سباستيان، بسبوسة، بقلاوة، قطايف، تيراميسو، تشيز كيك، براونيز، كرواسون، وافل، دونات، سبانش لاتيه، V60، قهوة سعودية، ماتشا لاتيه، شاي كرك)، والكافيهات المعروفة في السعودية (ستاربكس، تيم هورتنز، بارنز، هاف مليون، د. كيف؛ المالك، 2026-12-21: «الكافيهات تنسأل في الحلا والقهوه»). صورة فوتوغرافية احترافية عالية الدقة وواضحة جداً وشهية وسهلة التعرّف خلال ثانيتين بدون أي اسم أو شعار أو منيو مكتوب (D-013)، تحمل مصدرها وادعاء مكتوب بما تعرضه (D-116). الإجابات المقبولة بالعربي وكتابته الشائعة وبالإنجليزي إذا كان معروف به (D-124). اختبار الوضوح: لو شافها 10 سعوديين من 18 إلى 35 سنة ثلاث ثواني، يعرفها 7 على الأقل؛ وإلا ما تدخل. المشروبات المتشابهة في الكوب (لاتيه/فلات وايت/كابتشينو) ما تدخل إلا إذا الصورة يبين فيها اللي يفرّقها. الكافيه («وش هالكافيه؟» `cafe`) ينسأل بصورة داخل الكافيه، أو مشروبه المميز، أو تصميم كوبه بدون الاسم، أو واجهته والاسم مخفي؛ أبداً مو بالشعار لحاله ولا باللافتة. محلات الدونات والآيس كريم والسينامون كسلاسل (دانكن، كرسبي كريم، باسكن روبنز، سينابون) في مطاعمنا «وش هالمحل؟». ما فيه صور مختارة بيد المالك لهالعائلة (المالك، 2026-12-21: «ماابغى الصور تنضاف للمحرك ، ابغى المحرك يبحث عن الصوره المناسبه»): المحرك يوزّع العناصر من القائمة (content-sources/food/sweets-coffee/bomb-pictures.json، كل عنصر له نوعه `variant` وسؤاله وأسماؤه) على الأسئلة، ويبحث بنفسه عن صورة احترافية لكل عنصر من اسمه ونوع الصورة، ويشوف كل صورة قبل ما يركّبها: تنرفض إذا فيها الاسم أو الشعار مكتوب، أو إذا ما فيها شي مميز للمكان أو الطبق (سكوب آيس كريم عادي، دونات عادية، شعار لحاله، لافتة باسم المحل). إذا خلصت القائمة يكمل بالبحث، بس الجواب لازم يكون من القائمة ويُقبل بأسمائه كلها، والصورة اللي مبحوث عنها باسم عنصر ثاني من القائمة تنرفض.",
      "playerSolve": "تعرّف على الحلا أو المشروب أو الكافيه اللي في الصورة في ثانيتين وقل اسمه.",
      "modality": "image",
      "evidenceType": "image",
      "scalability": "HIGH",
      "mechanicFit": {
        "la-tahriqha": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "EXCELLENT",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "match"
      ],
      "status": "active",
      "variants": [
        {
          "key": "sweet",
          "name": "حلا",
          "brief": "صورة حلا معروف عندنا (كنافة، لقيمات، سان سباستيان، كيكة زعفران)",
          "prompt": "وش اسم هالحلا؟"
        },
        {
          "key": "coffee",
          "name": "قهوة ومشروب",
          "brief": "صورة مشروب أو أداة قهوة معروفة (قهوة سعودية بالدلة، V60، شاي كرك، ماتشا لاتيه)",
          "prompt": "وش هذا؟"
        },
        {
          "key": "cafe",
          "name": "وش هالكافيه؟",
          "brief": "كافيه معروف في السعودية (ستاربكس، تيم هورتنز، بارنز، هاف مليون، د. كيف): داخل الكافيه، أو مشروبه المميز، أو تصميم كوبه بدون الاسم، أو واجهته والاسم مخفي. ممنوع الشعار لحاله أو اللافتة باسم الكافيه. الجواب اسم الكافيه.",
          "prompt": "وش هالكافيه؟"
        }
      ]
    },
    {
      "familyKey": "date-photo",
      "name": "وش هالتمر؟",
      "description": "أصناف التمر المعروفة في السعودية (سكري، خلاص، عجوة، مجدول، صقعي، برحي، صفاوي، مبروم، نبتة علي، خضري). القنبلة تبي نظرة وحدة واسم واحد قصير مثل منتجات البقالة: لكل عنصر اسم مقبول واحد، ومعه كم كتابة شائعة بس (D-124)، وما يدخل عنصر أسماؤه تختلف من منطقة لمنطقة. صورة واحدة حقيقية بدون اسم مكتوب (لا علبة ولا ملصق ولا لافتة، D-013)، تحمل مصدرها وادعاء مكتوب بما تعرضه (D-116). اختبار الوضوح: لو شافها 10 سعوديين من 18 إلى 35 سنة ثلاث ثواني، يعرفها 7 على الأقل؛ وإلا ما تدخل. الجواب اسم الصنف (سكري، مو «سكري القصيم»). يدخل بس الصنف اللي يبين من شكله ولونه: الأصناف المتشابهة في الصورة (خلاص/خضري، عجوة/صفاوي) ما تدخل إلا إذا الصورة يبين فيها اللي يفرّقها، وإلا يدخل واحد منها بس. العنصر الجديد يحتاج صورة مثبّتة قبل ما يدخل.",
      "playerSolve": "تعرّف على صنف التمر في ثانيتين وقل اسمه.",
      "modality": "image",
      "evidenceType": "image",
      "scalability": "LOW",
      "mechanicFit": {
        "la-tahriqha": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "EXCELLENT",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "match"
      ],
      "status": "paused",
      "pausedReason": "Owner review 2026-12-26: خمسة من ثمانية كانت غلط، والتمور متشابهة في الصورة.",
      "variants": [
        {
          "key": "date",
          "name": "وش هالتمر؟",
          "brief": "صورة قريبة لصنف تمر واحد: سكري، عجوة، مجدول، صقعي، برحي، مبروم",
          "prompt": "وش نوع هالتمر؟"
        }
      ],
      "capacity": 14
    },
    {
      "familyKey": "name-story",
      "name": "الاسم وش قصته؟",
      "description": "قصة اسم حلا أو مشروب من مصدر موسوعي (موكا ← المخا في اليمن، تيراميسو ← «ارفعني»، كابتشينو ← رهبان الكبوشيين). اللي معناه فيه خلاف ما يدخل.",
      "playerSolve": "اللي يعرف القصة يتصنّع، والخصم يقرأ.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "MEDIUM",
      "mechanicFit": {
        "la-tahriqha": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "status": "paused",
      "variants": [
        {
          "key": "name-origin",
          "name": "الاسم جاي من",
          "brief": "«اسم “{حلا/مشروب}” جاي من؟»"
        },
        {
          "key": "literal-meaning",
          "name": "المعنى الحرفي",
          "brief": "«“{اسم}” معناها الحرفي؟»"
        }
      ],
      "capacity": 25,
      "pausedReason": "حذفها المالك في تصميم الطعام 2026-12-18 («معنى الاسم» في قائمة المحذوف، docs/content/scopes/food/REDESIGN-2026-12-18.md). لا تُقترح من جديد باسم ثاني."
    },
    {
      "familyKey": "coffee-build",
      "name": "وش في الكوب؟",
      "description": "تركيب مشروبات القهوة والفرق بينها (الفلات وايت ما فوقه طبقة رغوة ثقيلة مثل الكابتشينو). القهوة برا «لا تحرقها». الخيار الصحيح الوحيد هو اللي يقوله المرجع بالحرف.",
      "playerSolve": "اللي يشرب قهوة مختصة يعرف، والباقي يخمّن بثقة.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "MEDIUM",
      "mechanicFit": {
        "la-tahriqha": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "status": "paused",
      "variants": [
        {
          "key": "drink-difference",
          "name": "الفرق بين مشروبين",
          "brief": "«وش اللي يفرّق {مشروب أ} عن {مشروب ب}؟»"
        },
        {
          "key": "which-has",
          "name": "أي مشروب فيه",
          "brief": "«أي مشروب فيه {مكوّن مميز}؟»"
        }
      ],
      "capacity": 25,
      "pausedReason": "مو من عائلات تصميم الطعام المعتمد (المالك، 2026-12-18، docs/content/scopes/food/REDESIGN-2026-12-18.md)، فما تنولّد. لا تُقترح من جديد بدون المالك."
    },
    {
      "familyKey": "coffee-drink-easy-open",
      "name": "وش في مشروب القهوة؟",
      "description": "سؤال سهل وبسيط جداً عن المكوّن الواضح اللي يميّز مشروب كافيه مشهور في السعودية (مثل: الموكا فيها شوكولاتة، السبانش لاتيه يتميّز بالحليب المكثف المحلى، الأمريكانو إسبريسو مع ماء، الماتشا أصلاً شاي أخضر ياباني، القهوة السعودية المشهورة بالهيل والزعفران). ممنوع فروقات الباريستا الدقيقة والمعقدة؛ المطلوب معرفة كافيه يومية سهلة يعرفها أغلب اللاعبين. السؤال جملة وحدة مباشرة من 9 كلمات بالكثير، بدون قصة ولا مقدمة. السؤال عن فرق نحس فيه بالطعم أو الشكل، والجواب واحد واضح. ممنوع سؤال جوابه في اسم المشروب.",
      "playerSolve": "تذكّر منيو الكافيه اليومي واختر المكوّن أو المشروب الصح.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "HIGH",
      "mechanicFit": {
        "la-tahriqha": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "status": "active",
      "variants": [
        {
          "key": "drink-signature-ingredient",
          "name": "المكوّن المميّز للمشروب",
          "brief": "«مشروب {مشروب كافيه مشهور} وش المكوّن الأساسي اللي يميّزه؟» (موكا ← شوكولاتة، سبانش لاتيه ← حليب مكثف)"
        }
      ]
    },
    {
      "familyKey": "sweet-main-flavor-open",
      "name": "وش أساس الحلا؟",
      "description": "سؤال سهل ومباشر عن النكهة أو المكوّن الرئيسي في حلا عربي أو عالمي مشهور في السعودية (مثل: التيراميسو ← قهوة وبسكويت، البراونيز ← شوكولاتة، الكنافة ← جبن أو قشطة، البقلاوة ← فستق أو مكسرات وشيرة، أم علي ← رقائق عجين وحليب ومكسرات، البسبوسة ← سميد). إجابة واحدة صحيحة وواضحة بلا خلاف. السؤال عن الطعم اللي نحس فيه أو المكوّن اللي نشوفه. ممنوع كيمياء الطبخ وطريقة التحضير.",
      "playerSolve": "تذكّر طعم الحلا ومكوّنه الأساسي واختر الجواب الصح.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "HIGH",
      "mechanicFit": {
        "la-tahriqha": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "status": "active",
      "variants": [
        {
          "key": "sweet-core-base",
          "name": "أساس الحلا أو نكهته",
          "brief": "«وش المكوّن أو النكهة الأساسية في حلا {حلا مشهور}؟» (تيراميسو ← قهوة، بسبوسة ← سميد)"
        }
      ]
    },
    {
      "familyKey": "sweet-coffee-everyday-pick-open",
      "name": "مين فيهم؟ (فروقات الكافيه والحلا)",
      "description": "مقارنة سهلة ومباشرة بين 4 حلويات أو مشروبات قهوة معروفة في السعودية، وواحد بس ينطبق عليه الوصف اليومي البسيط (مثل: أي كيكة مشهورة بلونها الأحمر؟ ← ريد فيلفت؛ أي أداة قهوة مشهورة بالتقطير اليدوي؟ ← V60؛ أي حلا يُقدّم عادةً ساخن ومغمّس بالشيرة أو الدبس؟ ← لقيمات؛ أي حلا مشهور بسطحه المحمّر الكريمي؟ ← سان سباستيان). السؤال جملة وحدة مباشرة من 9 كلمات بالكثير، بدون قصة ولا مقدمة. الشكل: «مين فيهم…؟».",
      "playerSolve": "فرّق بين الحلويات والمشروبات المعروفة واختر الإجابة الواضحة.",
      "modality": "text",
      "evidenceType": "none",
      "scalability": "HIGH",
      "mechanicFit": {
        "la-tahriqha": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "status": "active",
      "variants": [
        {
          "key": "which-sweet-or-drink",
          "name": "أي واحد فيهم؟",
          "brief": "«أي حلا أو مشروب من هذولا ينطبق عليه {وصف بسيط ومشهور}؟»"
        }
      ]
    },
    {
      "familyKey": "order-position",
      "name": "بين مرجعين",
      "description": "موضع تأسيس سلسلة قهوة، أو ظهور حلا أو مشروب، بين حدثين معروفين. بدون أرقام في السؤال؛ السنة والمرساتان من مصدرين يسجلها Data.",
      "playerSolve": "ثبّت المرساتين على طرفي الخط ثم قدّر الموضع الصحيح بينهما.",
      "modality": "position-estimation",
      "evidenceType": "none",
      "closestSliderMode": "between-anchors",
      "scalability": "MEDIUM",
      "mechanicFit": {
        "la-tahriqha": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "status": "paused",
      "variants": [
        {
          "key": "timeline-anchors",
          "name": "خط زمني بين مرساتين",
          "brief": "«وين يجي تأسيس ستاربكس، بين “نسكافيه تنزل” و“القهوة العربية تدخل اليونسكو”؟»",
          "closestSliderMode": "between-anchors"
        }
      ],
      "capacity": 40,
      "pausedReason": "حذفها المالك في تصميم الطعام 2026-12-18 («خط زمني» في قائمة المحذوف، docs/content/scopes/food/REDESIGN-2026-12-18.md). لا تُقترح من جديد باسم ثاني. يحل محلها «كم عمره؟» (how-old)."
    },
    {
      "familyKey": "how-old",
      "name": "كم عمره؟",
      "description": "سنة افتتاح أو نزول حلا أو قهوة أو أداة قهوة معروفة يحطها اللاعبون على خط بين مرساتين. الجواب سنة من سجلات Data المؤكدة (verified) بس، واللي عليه خلاف أو من مصدر واحد ما يدخل. المرساتان حدثان أو منتجان يعرف الكل سنتهم بلا خلاف، وما يكونون مطعمين (الخط الزمني بين مطعمين محذوف). بدون أرقام في السؤال. بحياد: لا مقاطعة ولا سياسة ولا حوادث.",
      "playerSolve": "ثبّت المرساتين على طرفي الخط ثم قدّر وين تجي السنة بينهما.",
      "modality": "position-estimation",
      "evidenceType": "none",
      "closestSliderMode": "between-anchors",
      "scalability": "MEDIUM",
      "mechanicFit": {
        "la-tahriqha": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "closest": "EXCELLENT",
        "bomb": "DO_NOT_FORCE"
      },
      "answerModes": [
        "closest"
      ],
      "status": "paused",
      "pausedReason": "Owner review 2026-12-26: خط زمني، وكنت حاذفه من تصميم الأكل. وقبلها: البيانات ما تكفي لعبة وحدة متنوعة: 5 سنوات مؤكدة بس في content-sources/food/sweets-coffee/facts-dates.json، منها نسكافيه 1938 وكوكيز 1938 (نفس السنة)، وV60 2005، وسينابون 1985 (سلسلة، مكانها مطاعمنا)، وإدراج القهوة السعودية في اليونسكو 2015 (مو سنة نزول). ترجع لما يجمع Data سنوات مؤكدة أكثر.",
      "variants": [
        {
          "key": "year-between-anchors",
          "name": "السنة بين مرساتين",
          "brief": "«وين تجي سنة نزول V60؟» بين مرساتين معروفتين، والجواب 2005",
          "closestSliderMode": "between-anchors"
        }
      ],
      "capacity": 5
    },
    {
      "familyKey": "sweet-coffee-calories-open",
      "name": "كم سعرة حرارية فيها؟",
      "description": "تخمين عدد السعرات الحرارية التقريبي في حلا أو مشروب كافيه معروف في السعودية بحصة واضحة ومحددة بدقة في السؤال (مثل: كوب سبانش لاتيه وسط، قطعة كنافة، حبة دونات مزجّجة، قطعة تشيز كيك، حبة لقيمات، قطعة براونيز، كرواسون زبدة). الحصة والوزن أو الحجم يكون واضح في السؤال وموثّق من مصادر غذائية معتمدة.",
      "playerSolve": "قدّر السعرات الحرارية في الحلا أو المشروب واختر أقرب رقم.",
      "modality": "numeric-estimation",
      "evidenceType": "none",
      "closestSliderMode": "numeric-range",
      "scalability": "HIGH",
      "mechanicFit": {
        "la-tahriqha": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "status": "paused",
      "pausedReason": "Owner review 2026-12-26: سعرات وأرقام تغذية. تحسها درس مو لعبة.",
      "variants": [
        {
          "key": "sweet-drink-calories",
          "name": "سعرات الحلا والمشروب",
          "brief": "«كم سعرة حرارية تقريباً في {كوب/قطعة/حبة} من {حلا أو مشروب مشهور}؟»",
          "closestSliderMode": "numeric-range"
        }
      ]
    },
    {
      "familyKey": "coffee-caffeine-and-brew-open",
      "name": "أرقام الكافيه والقهوة",
      "description": "تخمين أرقام سهلة وممتعة عن القهوة والكافيه يعرفها أو يتجادل فيها محبّو القهوة (مثل: كم ملغ كافيين تقريباً في شوت إسبريسو واحد أو كوب قهوة سوداء، كم درجة مئوية حرارة الماء المثالية لتحضير قهوة V60، كم ثانية تقريباً يستغرق استخلاص شوت الإسبريسو، كم مل في شوت الإسبريسو القياسي). الوحدة والسياق لازم يكونوا واضحين تماماً في السؤال.",
      "playerSolve": "قدّر رقم القهوة أو التحضير الأقرب للواقع.",
      "modality": "numeric-estimation",
      "evidenceType": "none",
      "closestSliderMode": "numeric-range",
      "scalability": "HIGH",
      "mechanicFit": {
        "la-tahriqha": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "status": "paused",
      "pausedReason": "Owner review 2026-12-26: أرقام علمية عن الأكل، مو عن أكلنا له.",
      "variants": [
        {
          "key": "caffeine-and-brew",
          "name": "الكافيين والتحضير",
          "brief": "«كم {ملغ كافيين / درجة مئوية / ثانية / مل} تقريباً في {مشروب أو طريقة تحضير قهوة}؟»",
          "closestSliderMode": "numeric-range"
        }
      ]
    },
    {
      "familyKey": "character-colour-recall",
      "name": "تذكّر اللون",
      "description": "تُعرض صورة حقيقية يجيبها المحرك فيها حلا معروف بالألوان، ثم تتحول أبيض وأسود، ويختار اللاعبون درجة لون قطعة واحدة مسمّاة على دائرة الألوان 0..360°. السؤال يسمّي الشي والقطعة بالضبط («تذكّر لون عجينة الكنافة في هذي الصورة»، «تذكّر لون الفستق على البقلاوة في هذي الصورة»)، والصورة فيها هذا الشي وحده، والقطعة كبيرة وواضحة وبلون واحد مشبّع يملأها. ممنوع الأسود والأبيض والرمادي والبني والبيج والفضي (المحرك يرفضها)، وممنوع ذكر اسم اللون في السؤال أو مكتوب على القطعة. الدرجة الصحيحة يقيسها المحرك من الصورة المجلوبة نفسها، مو من ذاكرة الموديل (D-134، نفس مسار الأنمي والسيارات وكرة القدم): إذا ما قدر يقيس لون القطعة المسمّاة في الصورة، السؤال يسقط. السؤال دائمًا يقول «في هذي الصورة». القطعة جزء واحد بلون مشبّع (كنافة برتقالية، فستق أخضر، ماتشا أخضر، كيكة زعفران صفراء، ريد فيلفت أحمر، توت، ماكرون)؛ القهوة والشوكولاتة والكراميل بنيّة فما تدخل.",
      "playerSolve": "ثبّت لون القطعة المسمّاة في الصورة قبل ما تتحول أبيض وأسود، ثم اختر أقرب درجة لها على دائرة الألوان.",
      "modality": "image",
      "evidenceType": "image",
      "closestSliderMode": "colour-hue",
      "scalability": "HIGH",
      "mechanicFit": {
        "la-tahriqha": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "status": "active",
      "variants": [
        {
          "key": "sweet-part",
          "name": "لون جزء من الحلا",
          "brief": "جزء واحد مسمّى من حلا معروف، بلون مشبّع في الصورة، «في هذي الصورة»",
          "closestSliderMode": "colour-hue"
        }
      ]
    },
    {
      "familyKey": "menu-inside",
      "name": "من المنيو: وش فيه؟",
      "description": "شي طلبته أو شفته بنفسك في منيو سلسلة معروفة وتتردد فيه: وش اللي مو في الصنف، وش جواته، أو وش بيجيك لو طلبته. اسم الكافيه مكتوب في السؤال، فما نسأل «من أي منيو؟»؛ ربط الصنف بالسلسلة مكانه العائلات الثانية. ممنوع الأسعار والسعرات والعروض والأصناف الموسمية. السؤال وجوابه من bank بالحرف (content-sources/food/sweets-coffee/menu-inside.json).",
      "playerSolve": "تتذكر آخر مرة طلبت الصنف وتقرر وش كان فيه",
      "modality": "text",
      "mechanicFit": {
        "la-tahriqha": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "status": "active",
      "evidenceType": "none",
      "variants": [
        {
          "key": "whats-inside",
          "name": "وش جواته؟",
          "brief": "المكوّن أو الصوص أو الخبز اللي يجي في صنف مسمّى؛ السؤال والخيارات من bank بالحرف.",
          "evidenceType": "none",
          "capacity": 3
        },
        {
          "key": "what-is-it",
          "name": "وش هو / وش عندهم؟",
          "brief": "وش بيجيك لو طلبت الصنف، أو أي صنف تلقاه فعلًا عند السلسلة؛ السؤال والخيارات من bank بالحرف.",
          "evidenceType": "none",
          "capacity": 4
        }
      ],
      "bank": [
        {
          "key": "sbux-smallest-cup",
          "variant": "what-is-it",
          "difficulty": "medium",
          "brief": "Short is the smallest Starbucks cup in Saudi Arabia. (sources in content-sources/food/sweets-coffee/menu-inside.json). Text question, no picture.",
          "subject": [
            "Starbucks",
            "cup sizes"
          ],
          "readings": [
            {
              "source": "Starbucks Saudi Arabia",
              "url": "https://www.starbucks.sa/en/article/726/the-7-sar-brew-is-here-to-stay",
              "quote": "Prices for all sizes: Short 6 SAR, Tall 7 SAR, Grande 9 SAR, Venti 11 SAR"
            }
          ],
          "prompt": "وش اسم أصغر كوب في ستاربكس؟",
          "options": [
            "شورت",
            "تول",
            "غراندي",
            "فنتي"
          ],
          "reasons": [
            "أكبر من الأصغر بدرجة",
            "ثالث حجم",
            "أكبر واحد فيهم"
          ]
        },
        {
          "key": "sbux-macchiato-syrup",
          "variant": "whats-inside",
          "difficulty": "hard",
          "brief": "Starbucks' Caramel Macchiato has vanilla-flavoured syrup under the caramel. (sources in content-sources/food/sweets-coffee/menu-inside.json). Text question, no picture.",
          "subject": [
            "Starbucks",
            "Caramel Macchiato"
          ],
          "readings": [
            {
              "source": "Starbucks Saudi Arabia",
              "url": "https://www.starbucks.sa/en/espresso-drinks",
              "quote": "Freshly steamed milk with vanilla-flavoured syrup, marked with espresso and finished with caramel sauce"
            }
          ],
          "prompt": "كراميل ماكياتو من ستاربكس فيه نكهة ثانية غير الكراميل. وش هي؟",
          "options": [
            "فانيلا",
            "بندق",
            "قرفة",
            "جوز هند"
          ],
          "reasons": [
            "مو من مكوناته",
            "مو من مكوناته",
            "مو من مكوناته"
          ]
        },
        {
          "key": "drcafe-biggest-cup",
          "variant": "what-is-it",
          "difficulty": "medium",
          "brief": "Jumbo is the largest dr.CAFE cup. (sources in content-sources/food/sweets-coffee/menu-inside.json). Text question, no picture.",
          "subject": [
            "dr.CAFE",
            "cup sizes"
          ],
          "readings": [
            {
              "source": "dr.CAFE COFFEE Saudi Arabia",
              "url": "https://drcafe.com/en-sa/menu/168?def=1",
              "quote": "Size | Short | Tall | Grande | Jumbo"
            }
          ],
          "prompt": "وش اسم أكبر كوب في د. كيف؟",
          "options": [
            "جامبو",
            "فنتي",
            "غراندي",
            "تول"
          ],
          "reasons": [
            "هذا اسم الكبير في ستاربكس",
            "أصغر منه بدرجة",
            "ثاني أصغر حجم"
          ]
        },
        {
          "key": "barns-pretzel",
          "variant": "what-is-it",
          "difficulty": "hard",
          "brief": "Barn's sells pretzels filled with spinach and cheese, or turkey and cheese. (sources in content-sources/food/sweets-coffee/menu-inside.json). Text question, no picture.",
          "subject": [
            "Barn's",
            "pretzels"
          ],
          "readings": [
            {
              "source": "Barn's",
              "url": "https://www.barns.com.sa/ar/our-menu",
              "quote": "بريتزل تركي وجبنة | بريتزل سبانخ وجبنة"
            }
          ],
          "prompt": "بارنز عندهم بريتزل بالجبن نوعين: واحد مع تركي، والثاني مع وش؟",
          "options": [
            "سبانخ",
            "زعتر",
            "زيتون",
            "هلابينو"
          ],
          "reasons": [
            "مو حشوة البريتزل عندهم",
            "مو حشوة البريتزل عندهم",
            "مو حشوة البريتزل عندهم"
          ]
        },
        {
          "key": "barns-croissant-sticks",
          "variant": "whats-inside",
          "difficulty": "medium",
          "brief": "Barn's croissant sticks are filled with KitKat. (sources in content-sources/food/sweets-coffee/menu-inside.json). Text question, no picture.",
          "subject": [
            "Barn's",
            "Croissant Sticks"
          ],
          "readings": [
            {
              "source": "Barn's",
              "url": "https://www.barns.com.sa/ar/product/product-details?product_id=403",
              "quote": "اعواد كرواسون | رقائق الكرواسون المقرمشة وحشوة كيت كات"
            }
          ],
          "prompt": "«أعواد كرواسون» من بارنز، وش حشوتها؟",
          "options": [
            "كيت كات",
            "كيندر",
            "لوتس",
            "سنيكرز"
          ],
          "reasons": [
            "مو حشوة أعواد الكرواسون",
            "مو حشوة أعواد الكرواسون",
            "مو حشوة أعواد الكرواسون"
          ]
        },
        {
          "key": "barns-bubble-gum",
          "variant": "what-is-it",
          "difficulty": "medium",
          "brief": "Barn's sells a cold sparkling drink that tastes of bubble gum. (sources in content-sources/food/sweets-coffee/menu-inside.json). Text question, no picture.",
          "subject": [
            "Barn's",
            "Bubble Gum Sparkler"
          ],
          "readings": [
            {
              "source": "Barn's",
              "url": "https://www.barns.com.sa/ar/product/product-details?product_id=372",
              "quote": "بابل جام سباركلر | مشروب منعش يجمع بين طعم العلكة اللذيذ والمشروبات الغازية"
            }
          ],
          "prompt": "أي طعم من هذي تلقاه في مشروب بارد من منيو بارنز؟",
          "options": [
            "علكة",
            "فشار",
            "معمول",
            "غزل البنات"
          ],
          "reasons": [
            "مو في مشروبات بارنز",
            "مو في مشروبات بارنز",
            "مو في مشروبات بارنز"
          ]
        },
        {
          "key": "barns-french-coffee",
          "variant": "whats-inside",
          "difficulty": "hard",
          "brief": "Barn's French coffee is flavoured with hazelnut and caramel. (sources in content-sources/food/sweets-coffee/menu-inside.json). Text question, no picture.",
          "subject": [
            "Barn's",
            "French coffee"
          ],
          "readings": [
            {
              "source": "Barn's",
              "url": "https://www.barns.com.sa/ar/product/product-details?product_id=116",
              "quote": "قهوة فرنسية | قهوة عطريه مع مزيج من القهوة المطحونة ناعماً مع الكراميل ونكهة البندق وماء"
            }
          ],
          "prompt": "القهوة الفرنسية من بارنز، أي مكسرات نكهتها فيها؟",
          "options": [
            "بندق",
            "لوز",
            "فستق",
            "بيكان"
          ],
          "reasons": [
            "مو نكهة القهوة الفرنسية عندهم",
            "مو نكهة القهوة الفرنسية عندهم",
            "البيكان في مشروب ثاني عندهم: آيس بيكان"
          ]
        }
      ]
    },
    {
      "familyKey": "how-many-in-it",
      "name": "كم وحدة فيها؟",
      "description": "كم حبة في العلبة أو كم مكوّن في الأكلة. رقم صغير يتخيله اللاعب، مو سعرات ولا سنوات. السؤال وجوابه من bank بالحرف (content-sources/food/sweets-coffee/how-many-in-it.json).",
      "playerSolve": "تخيّل العلبة مفتوحة قدامك وعدّ.",
      "modality": "numeric-estimation",
      "evidenceType": "none",
      "closestSliderMode": "numeric-range",
      "scalability": "MEDIUM",
      "mechanicFit": {
        "la-tahriqha": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "status": "active",
      "variants": [
        {
          "key": "in-the-dish",
          "name": "في الأكلة",
          "brief": "How many of something a well-known dish or drink holds.",
          "closestSliderMode": "numeric-range",
          "evidenceType": "none",
          "capacity": 5
        }
      ],
      "capacity": 5,
      "bank": [
        {
          "key": "swc-many-v60-hole",
          "variant": "in-the-dish",
          "difficulty": "medium",
          "brief": "قمع V60 فيه فتحة وحدة كبيرة تحت.",
          "subject": [
            "V60",
            "Hario V60"
          ],
          "prompt": "كم فتحة تحت في قمع V60؟",
          "correctValue": 1,
          "slider": {
            "mode": "numeric-range",
            "min": 0,
            "max": 40,
            "step": 1,
            "unit": "فتحة"
          },
          "readings": [
            {
              "source": "global.hario.com",
              "url": "https://global.hario.com/sp_v60series.html",
              "quote": "With its conical shape, rib that creates air passages, and a single large hole"
            }
          ]
        },
        {
          "key": "swc-many-mille-feuille",
          "variant": "in-the-dish",
          "difficulty": "medium",
          "brief": "الميلفيه اسمها «ألف ورقة» وهي 3 طبقات عجين بينها كريمة.",
          "subject": [
            "ميلفيه",
            "Mille-feuille"
          ],
          "prompt": "كم طبقة عجين في قطعة الميلفيه؟",
          "correctValue": 3,
          "slider": {
            "mode": "numeric-range",
            "min": 0,
            "max": 40,
            "step": 1,
            "unit": "طبقة"
          },
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Mille-feuille",
              "quote": "Traditionally, a mille-feuille is made up of three layers of puff pastry and two layers of crème pâtissière."
            }
          ]
        },
        {
          "key": "swc-many-tres-leches",
          "variant": "in-the-dish",
          "difficulty": "medium",
          "brief": "كيكة الحليب (تريس ليتشيز) تنسقى بـ 3 أنواع حليب.",
          "subject": [
            "كيكة الحليب",
            "Tres leches cake"
          ],
          "prompt": "كم نوع حليب تنسقى فيه كيكة الحليب؟",
          "correctValue": 3,
          "slider": {
            "mode": "numeric-range",
            "min": 0,
            "max": 40,
            "step": 1,
            "unit": "نوع"
          },
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Tres_leches_cake",
              "quote": "soaked in evaporated milk, condensed milk and whole milk"
            }
          ]
        },
        {
          "key": "swc-many-pound-cake",
          "variant": "in-the-dish",
          "difficulty": "hard",
          "brief": "الباوند كيك التقليدي من 4 مكونات: دقيق وبيض وزبدة وسكر.",
          "subject": [
            "باوند كيك",
            "Pound cake"
          ],
          "prompt": "كم مكوّن في الباوند كيك التقليدي؟",
          "correctValue": 4,
          "slider": {
            "mode": "numeric-range",
            "min": 0,
            "max": 40,
            "step": 1,
            "unit": "مكوّن"
          },
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Pound_cake",
              "quote": "traditionally made with a pound each of four ingredients: flour, eggs, butter and sugar"
            }
          ]
        },
        {
          "key": "swc-many-muffin-tin",
          "variant": "in-the-dish",
          "difficulty": "easy",
          "brief": "صينية المافن العادية تطلع 12 حبة.",
          "subject": [
            "مافن",
            "Muffin tin"
          ],
          "prompt": "كم حبة تطلع من صينية المافن العادية؟",
          "correctValue": 12,
          "slider": {
            "mode": "numeric-range",
            "min": 0,
            "max": 40,
            "step": 1,
            "unit": "حبة"
          },
          "readings": [
            {
              "source": "Wikipedia",
              "url": "https://en.wikipedia.org/wiki/Muffin_tin",
              "quote": "most often has room for 12 muffins"
            }
          ]
        }
      ]
    },
    {
      "familyKey": "food-call-mimic",
      "name": "نداءات الأكل",
      "description": "مقطع قصير من ثانيتين إلى 4 ثواني لنداء أكل حقيقي، والفريقين يقلّدونه بالتسجيل.",
      "playerSolve": "اسمع النداء وقلّد لحنه.",
      "modality": "audio",
      "evidenceType": "audio",
      "closestSliderMode": "voice-mimic",
      "scalability": "MEDIUM",
      "mechanicFit": {
        "la-tahriqha": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "status": "paused",
      "variants": [
        {
          "key": "call",
          "name": "النداء",
          "brief": "الباريستا ينادي الاسم، بيّاع غزل البنات",
          "capacity": 10,
          "closestSliderMode": "voice-mimic"
        }
      ],
      "capacity": 10,
      "pausedReason": "تنتظر مقاطع صوت حقيقية يختارها المالك (2026-12-26). المصادر المقترحة في PR العائلات المرسومة والمصوّرة."
    }
  ]
}
```
