# Scope Knowledge Profile: numbers-estimation (أرقام وتقديرات)

> **Status:** APPROVED CANONICAL FAMILY LIBRARY V1 — HUMAN PRODUCT APPROVED (2026-10-20)  
> **Scope ID:** `puzzles.numbers-estimation`  
> **Canonical Slug:** `numbers-estimation`  
> **World ID:** `puzzles` (عالم الألغاز)  
> **Player-Facing Arabic Name:** **أرقام وتقديرات**  
> **Primary Cognitive Identity:** **Playful numerical intuition, visual estimation, and pattern discovery.**  
> **Core Question:** «كم المقدار، أو ما هو الرقم الناقص؟»  
> **Strict Operational Boundary:** Estimations must be visually anchored or reasoning-derived. Patterns must provide an immediate 'aha!' discovery. Direct school arithmetic worksheet calculations, long multi-digit operations, and memorized math tables are strictly excluded.

---

## 1. Identity & Scope Boundaries

### Core Cognitive Identity
`numbers-estimation` (أرقام وتقديرات) is the numerical and quantitative territory of Puzzles World. It emphasizes rapid perceptual estimation, visual proportions, scale intuition, and short discoverable number sequences. It is **not** a mathematics classroom exam. The player succeeds through sharp visual-spatial approximation, clever relational reasoning, or noticing an elegant pattern, never through grueling pencil-and-paper computation.

### What Is Strictly Inside
- Perceptual visual quantity estimation (scatters, clusters, jars without exact one-by-one counting).
- Proportional estimation (fill levels, shaded fractions, geometric partitions on 0–100% sliders).
- Short discoverable number patterns and grids that produce a quick "aha!" insight.
- Spatial/temporal quantitative intuition (clock angles, Between-Two-Anchors graduations, ratio mixes).
- Playful physical balance equivalences.

### What Is Strictly Excluded
- **No School Arithmetic Worksheets:** Long multi-digit addition, subtraction, multiplication, or division problems.
- **No Memorized Math Fact Recall:** Trivial multiplication tables (جدول الضرب) or rote formula recall.
- **No Arbitrary "Guess My Rule" Traps:** Sequences with obscure or ambiguous generative rules.
- **No Direct Arithmetic Drills:** `digital-sum-root` and mechanical digit summing are strictly excluded.
- **No Factual/Statistical Trivia:** Questions asking for real-world statistics (e.g. population, distance between cities) violate `PUZZLES_WORLD_NO_TRIVIA`.

---

## 2. Strong vs. Weak Territories

### Strong Content Territories
- **Visual Analog Quantities:** Partially filled beakers, battery gauges, clusters of dots, shaded pie slices.
- **Geometric Number Relations:** Triangle corners multiplying to a center, balance scales with intuitive shapes.
- **Continuous 1D Sliders:** Where being "closer" represents genuine quantitative intuition and partial success.

### Weak / Boring Territories
- Pure arithmetic drills disguised with icons.
- Obscure algebraic puzzles requiring simultaneous linear equations with fractions.
- High-precision counts that force players into frantic, unfun one-by-one counting.

---

## 3. Evidence Opportunities & Assets
- High-contrast vector graphics for dials, gauges, containers, and scatter clusters.
- Prominent numerals and clear layout legible from 3 meters on a shared TV screen.
- Smooth, responsive 1D slider controls for Closest on mobile devices.

---

## 4. Canonical Puzzle Family Definitions (12 Approved Families)

### 1. `missing-number-pattern` (الرقم الناقص في المتتالية)
- **Player Solve:** استنتاج القاعدة الحسابية لمتتالية أرقام وإيجاد الرقم الناقص.
- **Scope Identity:** Number sequence reasoning. The player spots an intuitive pattern (e.g. +3, double, squares, alternating step) and identifies the missing value.
- **Interaction Shapes:**
  - Shape A: Linear sequence with an empty node in the middle: `3 · 7 · [ ? ] · 15 · 19`.
  - Shape B: Geometric progression with small integers: `2 · 6 · 18 · [ ? ]`.
  - Shape C: Alternating two-step progression: `5 · 10 · 8 · 16 · 14 · [ ? ]`.
- **Mechanic Fit:**
  - Moving XO: `EXCELLENT` (15s rapid pattern spot; 4 multiple choice options).
  - RYO: `EXCELLENT` (High confidence variance between intuitive spotters and hesitaters).
  - Bomb: `EXCELLENT` (Short, sharp solve under pressure).
  - Closest: `DO_NOT_FORCE` (The missing term is an exact derived logical answer; guessing 41 when the answer is 42 is an error, not an estimate. Proximity has no meaningful gameplay interpretation).
- **Mechanic Notes:** Multiple choice options must contain plausible rule-distractors.
- **Target Solve Time:** 7–11 seconds.
- **Shared Screen:** Large horizontal number track with clear spacing and a bold `[ ? ]`.
- **Phone UI:** 4 text buttons with numbers: `[11]`, `[12]`, `[13]`, `[14]`.
- **Concrete Arabic Examples:**
  - «ما الرقم المفقود في المتتالية: (٤ · ٨ · ١٦ · [ ? ] · ٦٤)؟» ➔ ٣٢.
  - «أكمل المتتالية العددية التالية: (٣ · ٧ · ١١ · ١٥ · [ ? ])؟» ➔ ١٩.
- **Anti-Patterns:** Arbitrary, highly obscure polynomial sequences; multi-digit arithmetic; trivial +1 sequences. Must produce a short, discoverable pattern / aha moment.
- **Distinction:** Differs from `order-violation` in `spot-the-error` because here all existing numbers are valid and one missing number is derived.
- **Scalability:** `HIGH`.
- **Asset Req:** Clean typography on number track.

---

### 2. `visual-quantity-estimate` (تقدير الكميات والمجموعات البصرية)
- **Player Solve:** تقدير عدد العناصر المتناثرة بصرياً دون عد فردي بطيء.
- **Scope Identity:** Perceptual estimation of unorganized scatters (e.g. 30–100 items in a jar or field).
- **Interaction Shapes:**
  - Shape A: Marbles in a transparent glass container.
  - Shape B: Scattered coins or stars across a canvas.
  - Shape C: Flock of flying birds in a silhouette sky.
- **Mechanic Fit:**
  - Moving XO: `EXCELLENT` (4 well-separated multiple choice ranges).
  - RYO: `EXCELLENT` (Teams bet on estimation accuracy).
  - Bomb: `GOOD` (Rapid visual estimation under countdown).
  - Closest: `EXCELLENT` (The premier canonical Closest family: 1D continuous slider from 10 to 120).
- **Mechanic Notes:** In Moving XO, options must be wide enough to be fair (e.g. 25, 45, 75, 110). In Closest, a continuous slider allows proximity scoring.
- **Target Solve Time:** 6–9 seconds.
- **Shared Screen:** High-contrast graphic showing the scattered items.
- **Phone UI:** 1D slider (Closest) or 4 range choices (Moving XO).
- **Concrete Arabic Examples:**
  - «قدّر عدد الكرات الزجاجية في هذا الإناء تقريباً.» (العدد الفعلي: 58).
  - «كم نجمة مضيئة تظهر في هذا المشهد تقريباً؟» (الخيارات: 20 · 45 · 75 · 110).
- **Anti-Patterns:** Displays with fewer than 15 items (which invites exact counting) or exceeding 150 (which turns into wild guessing).
- **Distinction:** Non-organized distribution requiring true estimation rather than counting.
- **Scalability:** `HIGH`.
- **Asset Req:** 2D vector scatter illustrations.

---

### 3. `proportion-estimate` (تقدير النسبة المئوية والامتلاء)
- **Player Solve:** تقدير النسبة المئوية للجزء المظلل أو كمية السائل داخل وعاء.
- **Scope Identity:** Proportional and fractional visual estimation.
- **Interaction Shapes:**
  - Shape A: Beaker or cylindrical tank filled to an unmarked level (e.g. 68%).
  - Shape B: Pie chart or ring meter with a colored arc (e.g. 35%).
  - Shape C: Progress bar or battery meter without tick marks (e.g. 72%).
- **Mechanic Fit:**
  - Moving XO: `EXCELLENT` (4 distinct percentage options: 25%, 45%, 65%, 85%).
  - RYO: `EXCELLENT`.
  - Bomb: `GOOD`.
  - Closest: `EXCELLENT` (Native 1D continuous slider 0% to 100%).
- **Mechanic Notes:** Avoid obvious benchmark lines (quarters, halves) in the image itself; the player must estimate the fill ratio purely by eye.
- **Target Solve Time:** 6–9 seconds.
- **Shared Screen:** Large clean render of the container or meter without tick marks.
- **Phone UI:** 1D continuous percentage slider (0% to 100%) or 4 percentage buttons.
- **Concrete Arabic Examples:**
  - «قدّر النسبة المئوية لكمية العصير المتبقية في هذا الكوب.» (النسبة الفعلية: 65%).
  - «ما نسبة المساحة المظللة باللون الأزرق في هذا القرص الدائري تقريباً؟» (الخيارات: 15% · 35% · 55% · 75%).
- **Anti-Patterns:** Containers with embossed measurement marks or grid lines that turn the puzzle into trivial reading.
- **Distinction:** Estimates continuous proportion (0–100%) rather than discrete item count.
- **Scalability:** `HIGH`.
- **Asset Req:** Clean 2D vector meters and containers.

---

### 4. `balance-scale-weight` (أوزان كفة الميزان)
- **Player Solve:** استنتاج الوزن المكافئ لمجسم هندسي من موازين ذات كفتين.
- **Scope Identity:** Visual algebraic balance deduction with integer shape equivalences.
- **Interaction Shapes:**
  - Shape A: Scale 1: 1 Cube = 2 Spheres; Scale 2 shows 1 Cube + 1 Sphere = [ ? ] Spheres.
  - Shape B: Pan scale balanced with numbered weights and geometric tokens.
- **Mechanic Fit:**
  - Moving XO: `EXCELLENT` (15s deductive substitution; 4 multiple choice options).
  - RYO: `EXCELLENT`.
  - Bomb: `GOOD`.
  - Closest: `DO_NOT_FORCE` (Weight equivalence is an exact derived integer value; guessing 3 when the exact answer is 4 is an algebraic error, not an estimation).
- **Mechanic Notes:** Keep substitutions to 1 or 2 steps maximum with single-digit integers.
- **Target Solve Time:** 8–12 seconds.
- **Shared Screen:** Clean pan scales with colored 3D tokens.
- **Phone UI:** 4 text buttons with candidate integer values.
- **Concrete Arabic Examples:**
  - «الميزان الأول: أسطوانة = مكعبان. الميزان الثاني: مكعب = كرتان. كم كرة تعادل أسطوانة واحدة؟» ➔ ٤ كرات.
  - «إذا كانت كفة الميزان متوازنة بثلاثة مربعات في اليمين ووزن 18 كجم في اليسار، فما وزن المربع الواحد؟» ➔ ٦ كجم.
- **Anti-Patterns:** Fractional weights or 3-variable equations that take longer than 15s to compute.
- **Distinction:** Differs from `spot-the-error` (`broken-balance-rule`) because here all scales are true and the player computes the unknown weight.
- **Scalability:** `HIGH`.
- **Asset Req:** 2D/3D vector balance scales.

---

### 5. `number-relationship-grid` (علاقات الأرقام في الشبكة)
- **Player Solve:** استنباط العملية الرياضية بين أرقام صفوف وأعمدة شبكة 3×3 لإيجاد الرقم المجهول.
- **Scope Identity:** 2D relational grid deduction. Rows or columns share a consistent arithmetic relation.
- **Interaction Shapes:**
  - Shape A: 3x3 grid where Row Sum is constant (e.g. Row 1: 3+5+7=15; Row 2: 4+5+6=15; Row 3: 2+?+5=15).
  - Shape B: 3x3 grid where Center = (Left + Right) / 2.
- **Mechanic Fit:**
  - Moving XO: `EXCELLENT` (Deductive discovery of row/col rule).
  - RYO: `EXCELLENT`.
  - Bomb: `GOOD`.
  - Closest: `DO_NOT_FORCE` (The missing cell is an exact derived number; proximity has no meaning).
- **Mechanic Notes:** Avoid obscure formulas; relationships must be simple addition, subtraction, or doubling.
- **Target Solve Time:** 9–13 seconds.
- **Shared Screen:** High-contrast 3x3 number grid with one empty cell containing `[ ? ]`.
- **Phone UI:** 4 multiple choice numbers.
- **Concrete Arabic Examples:**
  - «شبكة أرقام 3×3، مجموع أرقام كل صف فيها يساوي 20. ما الرقم الذي يجب وضعه في الخلية المجهولة؟» ➔ 8.
- **Anti-Patterns:** Arbitrary "guess my formula" puzzles; multiplication drills; heavy multi-step arithmetic. Must provide a quick, discoverable aha moment.
- **Distinction:** Differs from linear sequences by operating across two grid dimensions.
- **Scalability:** `HIGH`.
- **Asset Req:** Clean 2D vector grid.

---

### 6. `time-angle-intuition` (حدس زوايا عقارب الساعة والزمن)
- **Player Solve:** تقدير الزاوية بين عقربي الساعة أو الوقت الناتج عن حركة زاوية محددة.
- **Scope Identity:** Angular geometry and circular time intuition.
- **Interaction Shapes:**
  - Shape A: Clock showing 3:00 (90°), 4:00 (120°), or non-quarter times (e.g. 2:20).
  - Shape B: Angle between two directional arrows on a compass dial.
- **Mechanic Fit:**
  - Moving XO: `EXCELLENT` (4 multiple choice angle options).
  - RYO: `EXCELLENT`.
  - Bomb: `GOOD`.
  - Closest: `EXCELLENT` (Continuous angular slider from 0° to 180°).
- **Mechanic Notes:** Highly intuitive physical geometry. Players estimate the opening angle between hands.
- **Target Solve Time:** 7–10 seconds.
- **Shared Screen:** Large minimalist analog clock face with prominent hands.
- **Phone UI:** 1D angular slider (0°–180°) for Closest, or 4 angle choices.
- **Concrete Arabic Examples:**
  - «كم قياس الزاوية الصغرى بين عقربي الساعة عند تمام الساعة 4:00 تماماً؟» ➔ 120 درجة.
  - «قدّر الزاوية الحادة المتشكلة بين عقربي هذه الساعة بالدرجات تقريباً.»
- **Anti-Patterns:** Complex split-second fractional calculations (e.g. 3:47 and 12 seconds).
- **Distinction:** Connects time representation with angular geometry on a continuous spectrum.
- **Scalability:** `HIGH`.
- **Asset Req:** High-contrast 2D vector clock dials.

---

### 7. `between-two-anchors` (التقدير بين نقطتين مرجعيتين)
- **Player Solve:** تقدير موضع قيمة أو مؤشر على خط مستقيم مدرج بين نقطتي بداية ونهاية معروفتين.
- **Scope Identity:** Canonical 1D interpolation. An unmarked slider line has anchor A on the left and anchor B on the right. An arrow points to an intermediate location.
- **Interaction Shapes:**
  - Shape A: Number line from 0 to 100 with an arrow at ~63.
  - Shape B: Scale from 100 to 500 with a marker at ~350.
  - Shape C: Celsius thermometer between 0° and 50° with liquid at ~32°.
- **Mechanic Fit:**
  - Moving XO: `EXCELLENT` (4 distinct numeric values).
  - RYO: `EXCELLENT`.
  - Bomb: `GOOD`.
  - Closest: `EXCELLENT` (The definition of Closest Between-Two-Anchors).
- **Mechanic Notes:** Shared screen displays the line and marker. Phone displays a continuous slider anchored to Min/Max.
- **Target Solve Time:** 6–9 seconds.
- **Shared Screen:** Horizontal number line anchored at ends with a bold target marker.
- **Phone UI:** 1D slider matching the anchor span.
- **Concrete Arabic Examples:**
  - «ما القيمة التقريبية التي يشير إليها السهم على هذا الخط الممتد من 0 إلى 200؟» (القيمة: 140).
  - «إذا كانت البداية (أ) تمثل 0 والنهاية (ب) تمثل 500، فأين تقع القيمة 320 تقريباً؟»
- **Anti-Patterns:** Trivial midpoints (exact 50%) or lines cluttered with dozens of intermediate tick marks.
- **Distinction:** Pure spatial interpolation between two explicit reference anchors.
- **Scalability:** `HIGH`.
- **Asset Req:** Clean 1D vector line and marker graphics.

---

### 8. `relative-magnitude-sort` (المقارنة النسبية بين المقادير)
- **Player Solve:** تحديد المقدار الأكبر أو الأصغر عبر المقارنة البصرية والرياضية السريعة.
- **Scope Identity:** Rapid comparative evaluation without full computation.
- **Interaction Shapes:**
  - Shape A: 4 visual clusters, which has the greatest density?
  - Shape B: 4 simple multiplication/addition expressions, which yields the largest result?
- **Mechanic Fit:**
  - Moving XO: `EXCELLENT` (Immediate 4-choice comparison).
  - RYO: `EXCELLENT` (Speed comparison rewards decisive teams).
  - Bomb: `EXCELLENT` (Rapid evaluation under fuse).
  - Closest: `DO_NOT_FORCE` (Selecting the largest/smallest item is a categorical choice).
- **Mechanic Notes:** Expressions or clusters must be designed so that estimation/insight reveals the winner without pen and paper.
- **Target Solve Time:** 7–10 seconds.
- **Shared Screen:** 4 panels labeled A, B, C, D.
- **Phone UI:** 4 text buttons `[أ]`, `[ب]`, `[ج]`, `[د]`.
- **Concrete Arabic Examples:**
  - «أي الصناديق الأربعة التالية يحتوي على أكبر عدد من القطع؟»
  - «أي العمليات الحسابية البسيطة التالية تعطي الناتج الأكبر دون حساب يدوي دقيق؟»
- **Anti-Patterns:** Requiring exact calculation of multi-digit numbers to find a difference of 1.
- **Distinction:** Comparative ranking rather than estimating a single absolute quantity.
- **Scalability:** `HIGH`.
- **Asset Req:** Clean 2D vector comparison cards.

---

### 9. `geometric-area-estimate` (تقدير المساحات الهندسية النسبية)
- **Player Solve:** تقدير نسبة مساحة جزء هندسي مظلل إلى المساحة الكلية للشكل.
- **Scope Identity:** Visual-spatial area estimation.
- **Interaction Shapes:**
  - Shape A: Square with an irregular shaded triangle inside (e.g. 37% area).
  - Shape B: Circle with an inscribed polygon.
  - Shape C: Grid of 100 squares with scattered filled cells.
- **Mechanic Fit:**
  - Moving XO: `EXCELLENT` (4 percentage choices).
  - RYO: `EXCELLENT`.
  - Bomb: `GOOD`.
  - Closest: `EXCELLENT` (Continuous 0–100% percentage slider).
- **Mechanic Notes:** Shading must be non-trivial (not a simple half or quarter) to reward visual area intuition.
- **Target Solve Time:** 7–10 seconds.
- **Shared Screen:** Clear geometric polygon with high-contrast shaded region.
- **Phone UI:** Continuous slider (0% to 100%) or 4 percentage choices.
- **Concrete Arabic Examples:**
  - «قدّر النسبة المئوية للمساحة المظللة باللون الرمادي داخل هذا المربع الكبير.» (النسبة: 42%).
  - «ما نسبة مساحة المثلث المظلل إلى مساحة المستطيل الإجمالية تقريباً؟»
- **Anti-Patterns:** Regular simple divisions (half, fourth) or shapes with fractal noise.
- **Distinction:** Focuses on 2D surface area rather than 3D container volume.
- **Scalability:** `HIGH`.
- **Asset Req:** High-contrast 2D vector geometry.

---

### 10. `structured-subitizing-count` (العد السريع للمجموعات المنظمة)
- **Player Solve:** تحديد العدد الدقيق لعناصر مصفوفة بنمط منتظم عبر التجميع البصري الفوري.
- **Scope Identity:** Rapid subitizing and grouped counting (e.g. 15–30 items arranged in recognizable clusters: pairs, triplets, dice patterns).
- **Interaction Shapes:**
  - Shape A: 4 groups of 5 dots with 3 leftover dots (4×5 + 3 = 23).
  - Shape B: Triangular formation of bowling pins or billiard balls.
- **Mechanic Fit:**
  - Moving XO: `EXCELLENT` (Exact fast count, 4 multiple choice options).
  - RYO: `EXCELLENT` (Fast subitizers dominate).
  - Bomb: `EXCELLENT` (Instant visual grouping under pressure).
  - Closest: `LIMITED` (Subitizing is an exact recognition solve; unlike scatter estimation, a count off by 1 is an arithmetic miss rather than an estimation. Closest is usable with narrow discrete ranges, but multiple choice is strongly preferred).
- **Mechanic Notes:** Shared screen shows items in clean, instantly recognizable clusters.
- **Target Solve Time:** 6–8 seconds.
- **Shared Screen:** High-contrast grouped token layout.
- **Phone UI:** 4 multiple choice numbers.
- **Concrete Arabic Examples:**
  - «ما العدد الإجمالي لهذه الدوائر المنظمة في مجموعات ثلاثية؟» ➔ 21 دائرة.
  - «احسب عدد النقاط في هذا التشكيل المنظم بأسرع ما يمكن.»
- **Anti-Patterns:** Disorganized random scatters (that belongs to `visual-quantity-estimate`). Must be structured in groups.
- **Distinction:** Structured geometric grouping (subitizing) vs random scatter estimation.
- **Scalability:** `HIGH`.
- **Asset Req:** Clean 2D vector token arrays.

---

### 11. `ratio-intuition` (حدس النسب الرياضية)
- **Player Solve:** استنتاج النسبة والتناسب بين مجموعتين أو خلطتين من العناصر الملونة.
- **Scope Identity:** Proportional comparison between two parts (Part-to-Part ratio).
- **Interaction Shapes:**
  - Shape A: Tray of red and blue tokens; what is the simplified ratio of red to blue (e.g. 2:1)?
  - Shape B: Two mixing beakers showing liquid proportions.
- **Mechanic Fit:**
  - Moving XO: `EXCELLENT` (4 multiple choice ratio options).
  - RYO: `EXCELLENT`.
  - Bomb: `GOOD`.
  - Closest: `EXCELLENT` (Proportion slider from 1:1 to 5:1).
- **Mechanic Notes:** Ratios must simplify to small whole integers (e.g. 1:2, 2:3, 3:1).
- **Target Solve Time:** 8–11 seconds.
- **Shared Screen:** High-contrast dual-color token layout or divided bar.
- **Phone UI:** 4 text buttons with ratios: `[1:2]`, `[2:3]`, `[3:4]`, `[1:3]`.
- **Concrete Arabic Examples:**
  - «ما هي النسبة المبسطة بين عدد الكرات الحمراء والكرات الزرقاء في هذا الصندوق؟» ➔ 2 إلى 1.
  - «إذا كان هذا الشريط مقسوماً بنسبة معينة بين الأصفر والأخضر، فما هي النسبة الأقرب؟»
- **Anti-Patterns:** Complex fractional ratios like 17:39.
- **Distinction:** Relational ratio between two quantities rather than absolute count.
- **Scalability:** `HIGH`.
- **Asset Req:** Dual-color 2D vector assets.

---

### 12. `ordering-values-span` (مدى الفروق وترتيب القيم)
- **Player Solve:** تقدير الفارق العددي بين أعلى وأدنى قيمة في مجموعة أرقام أو قياسات معروضة.
- **Scope Identity:** Range and numerical span estimation (Range = Max - Min).
- **Interaction Shapes:**
  - Shape A: 5 temperature readings or bar heights; player estimates the spread (difference between top and bottom).
  - Shape B: Multiple price or score tags; player identifies the difference between extremes.
- **Mechanic Fit:**
  - Moving XO: `EXCELLENT` (4 multiple choice range options).
  - RYO: `EXCELLENT`.
  - Bomb: `GOOD`.
  - Closest: `EXCELLENT` (Continuous 1D numeric slider for the span).
- **Mechanic Notes:** Designed for quick scanning: locate the max, locate the min, subtract.
- **Target Solve Time:** 7–11 seconds.
- **Shared Screen:** Clean comparative bar chart or set of numbered badges.
- **Phone UI:** 1D slider for Closest or 4 range choices for Moving XO.
- **Concrete Arabic Examples:**
  - «قدّر الفارق (المدى) بين أعلى قيمة وأدنى قيمة في هذه القراءات الخمس.» (القيم: 15، 28، 42، 55، 89 ➔ الفارق: 74).
  - «ما الفارق التقريبي بين أطول وأقصر عمود في هذا الرسم البياني؟»
- **Anti-Patterns:** Calculating variance or standard deviation; keep strictly to simple Range (Max - Min).
- **Distinction:** Measures numerical interval/span across a dataset.
- **Scalability:** `HIGH`.
- **Asset Req:** Clean 2D vector data badges/charts.

---

## 5. Mechanic Compatibility Matrix

| # | Family Slug | Arabic Name | Moving XO | RYO | Bomb | Closest | Primary Media | Typical Phone Interaction |
|---|---|---|:---:|:---:|:---:|:---:|---|---|
| 1 | `missing-number-pattern` | الرقم الناقص في المتتالية | **EXCELLENT** | **EXCELLENT** | **EXCELLENT** | DO_NOT_FORCE | Typographic Track | Multiple Choice (4 numbers) |
| 2 | `visual-quantity-estimate` | تقدير الكميات والمجموعات | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | Composed picture | Multiple Choice (4 numbers) |
| 3 | `proportion-estimate` | تقدير النسبة المظللة | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | Composed picture | Multiple Choice (4 percentages) |
| 4 | `balance-scale-weight` | أوزان كفة الميزان | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | Composed picture | Multiple Choice (4 numbers) |
| 5 | `number-relationship-grid` | علاقات الأرقام في الشبكة | **EXCELLENT** | **EXCELLENT** | **GOOD** | DO_NOT_FORCE | 2D Grid Vector | Multiple Choice (4 numbers) |
| 6 | `time-angle-intuition` | زوايا عقارب الساعة | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | Composed picture | Multiple Choice (4 angles) |
| 7 | `between-two-anchors` | التقدير بين نقطتين مرجعيتين | **EXCELLENT** | **EXCELLENT** | **GOOD** | **EXCELLENT** | 1D Vector Track | 1D Slider (Min to Max) |
| 8 | `relative-magnitude-sort` | المقارنة النسبية بين المقادير | **EXCELLENT** | **EXCELLENT** | **EXCELLENT** | DO_NOT_FORCE | 2D Vector Cards | Multiple Choice (4 options) |
| 9 | `geometric-area-estimate` | تقدير المساحات الهندسية | **EXCELLENT** | **EXCELLENT** | **GOOD** | **EXCELLENT** | 2D Geometry Vector | 1D Continuous Slider (0–100%) |
| 10 | `structured-subitizing-count` | العد السريع للمجموعات | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | Composed picture | Multiple Choice (4 numbers) |
| 11 | `ratio-intuition` | حدس النسب الرياضية | **EXCELLENT** | **EXCELLENT** | **GOOD** | **EXCELLENT** | 2D Dual-Color Tokens | 1D Slider / MC |
| 12 | `ordering-values-span` | مدى الفروق وترتيب القيم | **EXCELLENT** | **EXCELLENT** | **GOOD** | **EXCELLENT** | 2D Data Badges | 1D Slider (Numeric span) |
| 13 | `occurrence-count` | كم مرة يظهر؟ | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Text only | 1D Numeric Slider |
| 14 | `everyday-quantities` | أرقام من حياتك | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Text only | 1D Numeric Slider |
| 15 | `quick-total` | المجموع السريع | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Text only | 1D Numeric Slider |
| 16 | `gathering-pairs` | في الاستراحة | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Text only | 1D Numeric Slider |
| 17 | `tournament-matches` | في الدوري | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Text only | 1D Numeric Slider |
| 18 | `calendar-position` | وين في السنة؟ (موقوفة) | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Text only | 1D Slider (Between Anchors) |
| 19 | `must-be-true` | لازم يكون صح | **EXCELLENT** | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text only | Multiple Choice (3 statements) |
| 20 | `deceptive-ratio` | النسبة الخادعة | **EXCELLENT** | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text only | Multiple Choice (4 numbers) |
| 21 | `age-trap` | فخ العمر | **EXCELLENT** | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text only | Multiple Choice (4 numbers) |
| 22 | `symbol-arithmetic` | بكم البرجر؟ (موقوفة) | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Composed picture | Multiple Choice (4 numbers) |
| 23 | `colour-pattern-position` | النمط الملوّن | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | Composed picture | Multiple Choice (4 colours/numbers) |
| 24 | `mental-arithmetic` | حساب ذهني | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text only | Multiple Choice (4 options) |
| 25 | `sequence-next` | كمّل السلسلة | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text only | Multiple Choice (4 options) |
| 26 | `everyday-conversions` | تحويلات يومية | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text only | Multiple Choice (4 options) |
| 27 | `direct-fraction` | نسبة مباشرة | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text only | Multiple Choice (4 options) |
| 28 | `number-riddle` | فزورة رقمية | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text only | Multiple Choice (4 options) |
| 29 | `battery-level` | شحن الجوال | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Composed picture | 1D Slider (Between Anchors) |
| 30 | `copy-the-mark` | انقل العلامة | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Composed picture | 1D Slider (Between Anchors) |
| 31 | `colour-recall` | تذكّر اللون | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Composed picture | 1D Colour Slider |
| 32 | `bomb-number-puzzles` | ألغاز الأرقام | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | Composed picture | Match (typed) |
| 33 | `stack-height` | كم واحد بطوله؟ (موقوفة) | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Composed picture | Closest slider |
| 34 | `how-much-left` | كم باقي؟ | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Composed picture | Closest slider |
| 35 | `how-many-fill` | كم واحد يعبّيه؟ (موقوفة) | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Composed picture | Closest slider |
| 36 | `count-the-legs` | كم رجل عندهم؟ (موقوفة) | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Composed picture | Multiple Choice (4 options) |
| 37 | `longest-time` | أيهم أطول؟ | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Composed picture | Multiple Choice (4 options) |
| 38 | `how-far-along` | وين واصل؟ | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Composed picture | 1D Numeric Slider |

---

## 6. Closest Dedicated Review (Numbers & Estimation)

In Puzzles World, Closest must remain **reasoning-derived estimation**, never trivia recall (§23.11).  
**Runtime Reality:** Akwaan runtime does NOT support 2D minimaps, coordinate pickers, or spatial screen tapping. All Closest interactions use 1D continuous or discrete sliders, or Between-Two-Anchors.

### Rigorous Review: Exact Answers vs. Genuine Estimation:
Do NOT rate an exact logical answer as `EXCELLENT` for Closest merely because it is numeric. Proximity scoring is only meaningful when a close guess reflects genuine perceptual or quantitative intuition:
- **Exact Logical Answers (Rated `DO_NOT_FORCE`):**
  - `missing-number-pattern`: If the sequence rule yields 42, a guess of 41 is an incorrect calculation, not an estimation. Proximity has no gameplay meaning.
  - `number-relationship-grid`: The missing cell has one exact mathematical value derived from row/col rules.
  - `balance-scale-weight`: The substituted weight is an exact derived integer.
- **Exact Rapid Recognition (Rated `LIMITED`):**
  - `structured-subitizing-count`: Subitizing tests immediate exact pattern recognition. A miss by 1 is an arithmetic mistake. Multiple choice is strongly preferred; Closest is only usable with narrow discrete step margins.
- **Genuine Estimation-Native Domains (Rated `EXCELLENT`):**
  - `visual-quantity-estimate`: Continuous 1D slider measuring scattered items (e.g. 58 items). Being close (e.g. 55 or 62) earns graduated points.
  - `proportion-estimate`: Continuous 0–100% percentage slider for liquid levels and battery bars.
  - `geometric-area-estimate`: Continuous 0–100% slider for shaded polygon fractions.
  - `time-angle-intuition`: Continuous 0°–180° angular slider.
  - `between-two-anchors`: Continuous 1D interpolation between Anchor A and Anchor B.
  - `ratio-intuition`: Proportions and ratios on a 1D slider.
  - `ordering-values-span`: Continuous numerical span (Max - Min) on a 1D slider.

---

## 7. Overlap Audit & Scope Routing Rules

| Scope | Primary Cognitive Identity | Operational Routing Invariant |
|---|---|---|
| **`numbers-estimation`**<br>(أرقام وتقديرات) | **Playful numerical intuition, visual estimation, and pattern discovery.** | **RULE:** The puzzle asks for a quantitative estimate, proportion, or missing number in a valid pattern. **No school worksheet calculation, no memorized math trivia.** |
| **`spot-the-error`**<br>(اكتشف الخطأ) | **Infer an objective rule, then locate what breaks it.** | **ROUTING:** If all numbers or scales are present, but one is an explicit ERROR violating an inferred mathematical rule, route to **`spot-the-error`** (`wrong-number-mapping`, `broken-balance-rule`). |
| **`observation-illusions`**<br>(قوة الملاحظة والخداع البصري) | **The answer already exists in the static scene; player must notice it.** | **ROUTING:** If counting small visible items in a visual scene (e.g. counting hidden birds), route to **`observation-illusions`** (`count-in-clutter`). (If estimating a large unstructured scatter or liquid volume, it belongs to `numbers-estimation`). |
| **`paths-motion`**<br>(مسارات وحركة) | **Simulate dynamic evolution across time or kinematic chain.** | **ROUTING:** If calculating gear speed ratios ($1:3$), route to **`numbers-estimation`**. (If tracing rotational direction, route to `paths-motion`). |

---

## 8. Generation Scalability

| Scalability Tier | Families Included | Justification |
|---|---|---|
| **HIGH** | `missing-number-pattern`, `visual-quantity-estimate`, `proportion-estimate`, `balance-scale-weight`, `number-relationship-grid`, `time-angle-intuition`, `between-two-anchors`, `relative-magnitude-sort`, `geometric-area-estimate`, `structured-subitizing-count`, `ratio-intuition`, `ordering-values-span` | Endless variations of geometric proportions, scatter densities, balance token combinations, and sequence pattern progressions. |
| **MEDIUM** | — | All 12 approved families possess robust combinatorial depth. |
| **SPECIALIZED** | — | Zero families in Numbers & Estimation are restricted to specialized tier. |

---

## 9. Batch-Level Variety Rules

When generating or reviewing an authored batch for `numbers-estimation`:
1. **Max Single Family Concentration:** No single Family may exceed **25%** of a batch (e.g. max 3 items of the same Family in a 12-item batch).
2. **Consecutive Repetition Limit:** No more than **2 consecutive items** from the same Family.
3. **Cognitive Operation Rotation:** A batch of 12 items must include at least **4 distinct Families** spanning at least 3 distinct numerical modalities:
   - *Modality A (Continuous Perceptual Estimates):* `visual-quantity-estimate`, `proportion-estimate`, `geometric-area-estimate`, `between-two-anchors`.
   - *Modality B (Pattern & Grid Deduction):* `missing-number-pattern`, `number-relationship-grid`, `ordering-values-span`.
   - *Modality C (Physical Scales, Angles & Ratios):* `balance-scale-weight`, `time-angle-intuition`, `ratio-intuition`, `structured-subitizing-count`.
4. **Zero Layout Duplication:** Never reuse the same container silhouette, clock face, or number grid with merely numbers swapped in the same batch.
5. **Dynamic Shuffling:** Note that answer option presentation order is randomized dynamically at session runtime by the game engine; authors should write clear, distinct distractors without worrying about artificial manual position balancing.

---

## 10. Library Evolution Rules

1. **Discovery & Proposal:** A new interaction shape must be documented using all 14 standard contract fields.
2. **Distinctness Proof:** The author must prove that none of the 12 approved Families can naturally accommodate the cognitive operation without diluting its identity.
3. **Boundary Audit:** Must pass the overlap check against `spot-the-error` and `observation-illusions`.
4. **Mechanic Feasibility:** Must have at least 2 mechanics rated `GOOD` or `EXCELLENT`.
5. **Human Product Sign-Off:** Canonical promotion requires formal Human Product Review approval.
6. **Generator Write Protection:** Content generation scripts must strictly read from the registered library and **NEVER** write or declare new canonical Families during batch authoring.

---

## 11. Product Selection — 2026-11-24 (Human Product Decision)

The owner reviewed this World's question types on 2026-11-24 and narrowed what
the engine generates to the families he chose. Rows 13–23 of the matrix above
were **approved by him that day** and are canonical. Rows 1–12 stay in the
library with their ratings, and are **paused**: nothing is deleted, and a family
returns to generation by changing its `status` in the catalog below.

Two tests decide every item in this Scope, whatever the family:

- **It is solved, not recalled.** Everything the player needs is in the prompt
  or is something every player knows (the alphabet, the days of the week, how
  many minutes are in an hour). Local colour — cities, dishes, clubs — is
  decoration, never a fact the player must know.
- **It must not feel like a maths test.** No visible worksheet, no formula to
  recall, no long multiplication on show. The player should feel they are
  sizing something up, not sitting an exam.

One level of difficulty: **medium**. Not graded easy to hard.

No item here has a picture yet. Until the image composer exists, never write a
prompt that refers to something "shown", "drawn" or "in the picture".

### Families answered with the slider (مين أقرب)

The answer is an **exact number we can compute**, that a player **cannot reach
exactly in the time**. They estimate, and the nearer team wins.

Closest in this World is deliberately **harder than medium**. If both teams land
on the exact answer the question is a tie and nobody scores, so:

- No shortcut that yields the exact number in a few seconds. If a player who
  spots the trick can state the answer precisely, the item belongs to Moving XO,
  not here.
- Prefer larger sets and answers that are not round.
- The range must be wide enough that a careless guess is clearly worse than a
  thoughtful one, and the answer must not sit in the middle of it.

| Key | What it asks | Example | Answer |
|---|---|---|---|
| `occurrence-count` | How many times something appears in a stated span | كم مرة ينكتب الرقم 1 لو عدّيت من 1 إلى 200؟ | 140 |
| `everyday-quantities` | A big number built from units everyone knows | كم ثانية في الأسبوع؟ | 604800 |
| `quick-total` | The total of a series stated in one sentence | كم مجموع الأرقام من 1 إلى 40؟ | 820 |
| `gathering-pairs` | Interactions in a familiar social scene | 45 واحد في الاستراحة وكل واحد صافح الباقين مرة. كم مصافحة؟ | 990 |
| `tournament-matches` | Matches in a tournament whose format the prompt explains | مونديال فيه 48 منتخب: 12 مجموعة من 4، وكل فريق يلعب مع فرق مجموعته. كم مباراة في دور المجموعات؟ | 72 |
| `calendar-position` | Where a fixed, well-known date falls on the line of the year (between-anchors: a bare line, two labelled ends, no numbers; the target is never in the middle fifth) | بين 1 يناير و31 ديسمبر، وين يجي يوم التأسيس؟ | day 53 of 365 |

Per-family notes:

- `gathering-pairs` — state plainly whether the interaction runs one way or
  both. A handshake between two people is one handshake; a private message from
  each to each is two. An item that leaves this open has two defensible answers.
- `tournament-matches` — the prompt explains the format in full. Never rely on a
  real competition's rules or history; the number of teams is the only "fact".
- `everyday-quantities` — only units with one universally agreed size. A month
  and a year are not: 28–31 days, 365 or 366. Use seconds, minutes, hours, days
  and weeks, or say "سنة من 365 يوم" in the prompt.
- `quick-total` — one series, described in one sentence. Never a famous total
  everyone has memorised (1 to 100).
- `calendar-position` — a **between-anchors** slider: the players see a bare
  line from «1 يناير» to «31 ديسمبر» and no numbers, and place a mark. The line
  is days 1–365 and the answer is the day's number in a 365-day year. Only a
  date fixed in the Gregorian calendar that everyone here knows without looking
  it up (يوم التأسيس، اليوم الوطني، أول يوم في فصل). **Never a Hijri date** — it
  moves through the year — and never a date only a specialist knows. The target
  is never in the middle fifth of the line and not at either end.

### Families answered by choosing (إكس أو المتحرك · اقرأ خصمك)

The stimulus is on the shared screen and the phone shows text buttons only.
Exactly one option is correct, and each wrong option is the answer a specific,
natural mistake would produce.

| Key | What it asks | Example | Answer |
|---|---|---|---|
| `must-be-true` | Which statement is certain, whatever happens | في الصحن 4 سمبوسة لحم و2 جبن. أخذ فهد 3 وهو ما يشوف. أي عبارة صحيحة أكيد؟ | أخذ واحدة لحم على الأقل |
| `deceptive-ratio` | A ratio whose instinctive answer is wrong | 3 قطط تصيد 3 فيران في 3 دقايق. كم قط يصيد 100 فار في 100 دقيقة؟ | 3 |
| `age-trap` | An age gap presented as if it were a ratio | عمر أحمد 4 وأخته نص عمره. لما يصير عمره 100، كم عمرها؟ | 98 |
| `symbol-arithmetic` | The value of a symbol in two or three short equations | 🍎 + 🍎 = 10، و🍎 + 🍌 = 8. كم 🍌؟ | 3 |
| `colour-pattern-position` | The colour at a far position in a repeating pattern | 🔴🔵🔵🔴🔵🔵… وش لون الدائرة العاشرة؟ | أحمر |

Per-family notes:

- `must-be-true` — exactly one statement is guaranteed. The others must be
  *possible*, not impossible: a statement that can never happen is too easy to
  discard. Keep the numbers small enough to reason about without paper.
- `deceptive-ratio` and `age-trap` — the instinctive wrong answer must be one of
  the options. That is the whole point of the family.
- `symbol-arithmetic` — since 2026-12-25 a drawn اقرأ خصمك family: two things,
  two sums, whole numbers up to 10. إكس أو no longer uses it.
- `colour-pattern-position` — show at least two full cycles so the pattern is
  discoverable, and ask for a position beyond what is shown.

### اقرأ خصمك in this Scope — owner decision 2026-11-25

اقرأ خصمك no longer shares its families with إكس أو المتحرك. The owner's rule:
**the difficulty of this challenge is reading the other team, not the
question.** So its items here are the plain "you know it or you don't" kind the
knowledge Worlds ask — direct, one answer, four options, **medium leaning
easy**, never a trap and never a multi-step puzzle. A team must know in itself
whether it knew the answer, so that it has something to hide or to act.

"Solved, not recalled" is relaxed **for this mechanic only**: riddles, proverbs
and everyday word knowledge are allowed, as long as they are the ones people
really say. The choosing families above are switched off for اقرأ خصمك
(`pausedFor`) and stay with إكس أو المتحرك.

| Key | What it asks | Example | Answer |
|---|---|---|---|
| `mental-arithmetic` | One direct sum done in the head | كم يساوي 12 × 12؟ | 144 |
| `sequence-next` | The next number in a short, one-rule sequence | 2، 4، 8، 16، ؟ | 32 |
| `everyday-conversions` | One step between units everyone knows | كم دقيقة في ساعتين ونص؟ | 150 |
| `direct-fraction` | A simple fraction or share, asked directly | كم نص الربع؟ | الثُمن |
| `number-riddle` | A number from one direct description | رقم لو ضربته في نفسه طلع 81؟ | 9 |

### Composed pictures — مركّب الصور (2026-11-25)

`battery-level` and `copy-the-mark` have **no author**. The engine draws the
picture and sets the answer from one value, so the answer is correct by
construction; whatever a model returns for these slots is discarded. Both are
answered on a between-anchors slider from 0 to 100, and the value is never in
the middle fifth or at either end. A candidate whose picture could not be drawn
or stored is blocked by the screen (`COMPOSED_VISUAL_MISSING`).

| Key | Picture | Prompt | Ends |
|---|---|---|---|
| `battery-level` | A phone battery with no number, charged as one solid block | كم نسبة شحن هذا الجوال؟ | فاضية · مليانة |
| `copy-the-mark` | A plain line with one mark and no ticks | حط مؤشرك في نفس مكان العلامة على الخط. | أول الخط · آخر الخط |
| `colour-recall` | One thing in one colour, or three things in three colours a quarter of the wheel apart | وش كان لون البالون؟ | the colour slider |

`colour-recall` is «تذكّر اللون»: the picture is shown in colour for 3 seconds
(one thing) or 5 (three things), then in grey, and each team finds the colour
again on the colour slider. The colour drawn is exactly the colour the phone
shows for the same hue. Only everyday things are drawn — never a character or
a brand. It sits in this Scope until «الملاحظة والخدع» has a family list of its
own, which is where it belongs.

### Templates and capacity — owner decision 2026-11-26

The owner saw that every item of a family was the family's one example with
the numbers changed, and that a player who buys many games would feel the
questions repeat. So each active family now names several **templates**
(`variants` in the catalog below): different scenarios that share its solve.

- The planner gives every slot one template and tells the generator to write
  in it. Two items of one family differ in kind, not only in their numbers.
- **A batch differs from the one before it.** Families the previous batch for
  the same Scope and mechanic used get at most one slot in the next; where
  there are too few other families for that, the templates rotate instead.
- **A family fills up.** Once it holds 6 approved items per template (or its
  own `capacity`), the planner stops drawing it. A family that names neither
  templates nor a capacity is not capped. When every family is full the
  planner refuses the batch and says so: the answer is more templates or more
  families, not more of the same.

Adding a template is one entry in `variants`: a kebab-case `key`, a short
Arabic `name`, and a `brief` the generator can act on.

## Every challenge, drawn — owner decision 2026-11-27

The owner asked that every Puzzles Scope serve all four challenges. The engine
draws these families itself and proves each answer from its own drawing; none
is shared between إكس أو and اقرأ خصمك: `bomb-number-puzzles` (القنبلة). Since
2026-12-25 it draws the next number and the growing dots only, 53 questions.

القنبلة asks a drawing by name only when the drawing is listed in
`backend/assets/drawn-things/bomb-names.txt` with every name a player may type
for it. Numbers are accepted in Western digits, Arabic digits and words.

## 12. Machine-Readable Family Catalog

The block below is the structured form of the 23 families in the matrix of §5.
It exists so the engine can read family identities, mechanic fit and generation
status deterministically. `status: "paused"` keeps a family in the library and
out of generation; `pausedReason` says why.

```akwaan-families
{
  "version": 1,
  "scope": "puzzles.numbers-estimation",
  "families": [
    {
      "familyKey": "missing-number-pattern",
      "name": "الرقم الناقص في المتتالية",
      "description": "استنتاج النمط الحسابي المباشر لإكمال رقم مفقود في متتالية.",
      "playerSolve": "استنتاج النمط الحسابي المباشر لإكمال رقم مفقود في متتالية.",
      "modality": "numeric-visual",
      "scalability": "HIGH",
      "mechanicFit": {
        "moving-xo": "EXCELLENT",
        "read-your-opponent": "EXCELLENT",
        "bomb": "EXCELLENT",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "status": "paused",
      "pausedReason": "Not in the 2026-11-24 product selection for this World."
    },
    {
      "familyKey": "visual-quantity-estimate",
      "name": "تقدير الكميات والمجموعات",
      "description": "تقدير عدد عناصر متناثرة مرسومة (كرات في برطمان، نجوم، عملات) بين أربعة خيارات متباعدة.",
      "playerSolve": "تقدير العدد التقريبي بالعين دون عدّ فردي بطيء.",
      "modality": "composed-visual",
      "scalability": "HIGH",
      "mechanicFit": {
        "moving-xo": "EXCELLENT",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "variants": [
        {
          "key": "marbles-jar",
          "name": "كرات في برطمان",
          "brief": "Scattered coloured marbles inside a drawn glass jar."
        },
        {
          "key": "star-field",
          "name": "سماء النجوم",
          "brief": "Scattered gold stars on a dark night sky panel."
        },
        {
          "key": "coin-scatter",
          "name": "عملات مبعثرة",
          "brief": "Scattered gold coins on a felt tray."
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "proportion-estimate",
      "name": "تقدير النسبة المظللة",
      "description": "تقدير النسبة المئوية للجزء المظلل في قرص دائري أو كوب أو شبكة مربعات دون تدريج.",
      "playerSolve": "تقدير النسبة المئوية بالعين بين أربعة خيارات متباعدة.",
      "modality": "composed-visual",
      "scalability": "HIGH",
      "mechanicFit": {
        "moving-xo": "EXCELLENT",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "variants": [
        {
          "key": "pie-slice",
          "name": "قرص دائري",
          "brief": "Unmarked pie chart with one shaded sector."
        },
        {
          "key": "beaker-fill",
          "name": "امتلاء الكوب",
          "brief": "Unmarked glass beaker partially filled with coloured liquid."
        },
        {
          "key": "shaded-grid",
          "name": "شبكة مربعات",
          "brief": "20-cell geometric grid with a subset of cells shaded."
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "balance-scale-weight",
      "name": "أوزان كفة الميزان",
      "description": "استنتاج الوزن المكافئ لمجسم هندسي من موازين ذات كفتين مرسومة.",
      "playerSolve": "تعويض بسيط بين كفتي الميزان لإيجاد الوزن أو العدد المطلوب.",
      "modality": "composed-visual",
      "scalability": "HIGH",
      "mechanicFit": {
        "moving-xo": "EXCELLENT",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "variants": [
        {
          "key": "two-scales",
          "name": "ميزانان",
          "brief": "One equivalence on scale 1, substitute into scale 2."
        },
        {
          "key": "chain-scales",
          "name": "سلسلة موازين",
          "brief": "Chain A = k1 B and B = k2 C to find A in terms of C."
        },
        {
          "key": "numbered-pan",
          "name": "أوزان مرقمة",
          "brief": "Two balanced scales with numbered kg weights."
        }
      ],
      "capacity": 200,
      "status": "paused",
      "pausedReason": "Owner review 2026-12-25: معادلات متخفية."
    },
    {
      "familyKey": "number-relationship-grid",
      "name": "علاقات الأرقام في الشبكة",
      "description": "استنباط علاقة الجمع/الضرب بين أرقام صفوف وأعمدة شبكة 3×3.",
      "playerSolve": "استنباط علاقة الجمع/الضرب بين أرقام صفوف وأعمدة شبكة 3×3.",
      "modality": "numeric-visual",
      "scalability": "HIGH",
      "mechanicFit": {
        "moving-xo": "EXCELLENT",
        "read-your-opponent": "EXCELLENT",
        "bomb": "GOOD",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "status": "paused",
      "pausedReason": "Not in the 2026-11-24 product selection for this World."
    },
    {
      "familyKey": "time-angle-intuition",
      "name": "زوايا عقارب الساعة",
      "description": "تحديد الزاوية الصغرى بالدرجات بين عقربي ساعة أو مؤشري قرص مرسوم.",
      "playerSolve": "قراءة الزاوية الصغرى بين العقربين من الرسم مباشرة.",
      "modality": "composed-visual",
      "scalability": "HIGH",
      "mechanicFit": {
        "moving-xo": "EXCELLENT",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "variants": [
        {
          "key": "on-the-hour",
          "name": "على رأس الساعة",
          "brief": "Analog clock showing an exact hour."
        },
        {
          "key": "half-hour",
          "name": "نصف الساعة",
          "brief": "Analog clock showing a half-hour (h:30)."
        },
        {
          "key": "dial-angle",
          "name": "زاوية القرص",
          "brief": "Two pointers on a circular dial forming a multiple of 15 degrees."
        }
      ],
      "capacity": 200,
      "status": "paused",
      "pausedReason": "Owner review 2026-12-25: درس هندسة."
    },
    {
      "familyKey": "between-two-anchors",
      "name": "التقدير بين نقطتين مرجعيتين",
      "description": "تقدير موضع علامة على خط مستقيم مدرج بين نقطتي بداية ونهاية معروفتين.",
      "playerSolve": "تقدير موضع علامة على خط مستقيم مدرج بين نقطتي بداية ونهاية معروفتين.",
      "modality": "numeric-visual",
      "scalability": "HIGH",
      "mechanicFit": {
        "moving-xo": "EXCELLENT",
        "read-your-opponent": "EXCELLENT",
        "bomb": "GOOD",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "multiple_choice",
        "closest"
      ],
      "status": "paused",
      "pausedReason": "Approved 2026-11-24; waits for the image composer to draw its picture."
    },
    {
      "familyKey": "relative-magnitude-sort",
      "name": "المقارنة النسبية بين المقادير",
      "description": "مقارنة سريعة لتحديد التعبير أو الصندوق الأكبر/الأصغر.",
      "playerSolve": "مقارنة سريعة لتحديد التعبير أو الصندوق الأكبر/الأصغر.",
      "modality": "numeric-visual",
      "scalability": "HIGH",
      "mechanicFit": {
        "moving-xo": "EXCELLENT",
        "read-your-opponent": "EXCELLENT",
        "bomb": "EXCELLENT",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "status": "paused",
      "pausedReason": "Not in the 2026-11-24 product selection for this World."
    },
    {
      "familyKey": "geometric-area-estimate",
      "name": "تقدير المساحات الهندسية",
      "description": "تقدير نسبة مساحة جزء هندسي مظلل داخل مضلع.",
      "playerSolve": "تقدير نسبة مساحة جزء هندسي مظلل داخل مضلع.",
      "modality": "numeric-visual",
      "scalability": "HIGH",
      "mechanicFit": {
        "moving-xo": "EXCELLENT",
        "read-your-opponent": "EXCELLENT",
        "bomb": "GOOD",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "multiple_choice",
        "closest"
      ],
      "status": "paused",
      "pausedReason": "Not in the 2026-11-24 product selection for this World."
    },
    {
      "familyKey": "structured-subitizing-count",
      "name": "العد السريع للمجموعات",
      "description": "عدّ فوري لنقاط مرتبة في مجموعات متناسقة أو وجوه نرد مرسومة.",
      "playerSolve": "التجميع البصري السريع لحساب المجموع الكلي دون عدّ واحدًا واحدًا.",
      "modality": "composed-visual",
      "scalability": "HIGH",
      "mechanicFit": {
        "moving-xo": "EXCELLENT",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "variants": [
        {
          "key": "equal-groups",
          "name": "مجموعات متساوية",
          "brief": "Equal dot cards arranged in a clean grid."
        },
        {
          "key": "groups-plus-extra",
          "name": "مجموعات وزيادة",
          "brief": "Equal dot cards plus one dashed remainder card."
        },
        {
          "key": "dice-clusters",
          "name": "وجوه النرد",
          "brief": "Four to six drawn dice faces to sum quickly."
        }
      ],
      "capacity": 120
    },
    {
      "familyKey": "ratio-intuition",
      "name": "حدس النسب الرياضية",
      "description": "استنتاج النسبة المبسطة بين نوعين من العناصر الملونة.",
      "playerSolve": "استنتاج النسبة المبسطة بين نوعين من العناصر الملونة.",
      "modality": "numeric-visual",
      "scalability": "HIGH",
      "mechanicFit": {
        "moving-xo": "EXCELLENT",
        "read-your-opponent": "EXCELLENT",
        "bomb": "GOOD",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "multiple_choice",
        "closest"
      ],
      "status": "paused",
      "pausedReason": "Not in the 2026-11-24 product selection for this World."
    },
    {
      "familyKey": "ordering-values-span",
      "name": "مدى الفروق وترتيب القيم",
      "description": "تقدير الفارق (المدى) بين أعلى وأدنى قيمة في قراءات معروضة.",
      "playerSolve": "تقدير الفارق (المدى) بين أعلى وأدنى قيمة في قراءات معروضة.",
      "modality": "numeric-visual",
      "scalability": "HIGH",
      "mechanicFit": {
        "moving-xo": "EXCELLENT",
        "read-your-opponent": "EXCELLENT",
        "bomb": "GOOD",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "multiple_choice",
        "closest"
      ],
      "status": "paused",
      "pausedReason": "Not in the 2026-11-24 product selection for this World."
    },
    {
      "familyKey": "occurrence-count",
      "name": "كم مرة يظهر؟",
      "description": "عدّ مرات ظهور رقم أو حدث داخل مدى يحدده السؤال كاملاً، حين يكون العدّ حالةً حالةً أطول من وقت السؤال فيضطر الفريق للتقدير.",
      "playerSolve": "تقدير عدد مرات الظهور من نمط التكرار (الآحاد والعشرات والمئات مثلاً) دون المرور على كل حالة.",
      "modality": "counting-estimation",
      "scalability": "HIGH",
      "mechanicFit": {
        "moving-xo": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "variants": [
        {
          "key": "digit-in-count",
          "name": "رقم في العدّ",
          "brief": "How many times one digit is written when counting from 1 to a stated number."
        },
        {
          "key": "book-pages",
          "name": "صفحات كتاب",
          "brief": "A book with numbered pages: how many times one digit is printed across all the page numbers."
        },
        {
          "key": "numbers-containing",
          "name": "أعداد فيها الرقم",
          "brief": "How many NUMBERS in a stated range contain a given digit at least once — houses on a street, seats in a stand, lockers. Counts numbers, not digits."
        },
        {
          "key": "total-digits",
          "name": "كم خانة تنكتب",
          "brief": "How many digits are written in total when every number from 1 to a stated number is written out."
        },
        {
          "key": "divisible-by",
          "name": "تنقسم على",
          "brief": "How many numbers from 1 to a stated number divide exactly by a given small number (7, 9, 11, 13)."
        },
        {
          "key": "ending-in",
          "name": "تنتهي بـ",
          "brief": "How many numbers in a stated range end in one of two given digits, in an everyday setting: tickets, seats, room numbers."
        }
      ],
      "status": "paused",
      "pausedReason": "Owner review 2026-12-25: ما أحد يعرف يقدّرها."
    },
    {
      "familyKey": "everyday-quantities",
      "name": "أرقام من حياتك",
      "description": "كمية كبيرة تُشتق من وحدات يعرفها كل الناس (ثوانٍ، دقائق، ساعات، أيام، أسابيع) ولا يحفظها أحد كمعلومة.",
      "playerSolve": "تحويل وحدات مألوفة في الذهن وتقدير ناتج كبير لا يُحسب بدقة في الوقت.",
      "modality": "counting-estimation",
      "scalability": "HIGH",
      "mechanicFit": {
        "moving-xo": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "variants": [
        {
          "key": "time-units",
          "name": "وحدات الوقت",
          "brief": "A big count of small time units in a familiar span: seconds in days, minutes in weeks, hours in a stated number of weeks."
        },
        {
          "key": "daily-habit",
          "name": "عادة يومية",
          "brief": "A daily habit with a stated daily count, totalled over a stated number of weeks or days: cups, prayers, phone unlocks."
        },
        {
          "key": "rate-over-time",
          "name": "معدّل على مدة",
          "brief": "A steady stated rate held for a stated time: steps per minute over an hour and a half, heartbeats, typing."
        },
        {
          "key": "work-and-shifts",
          "name": "دوام وورديات",
          "brief": "Hours or shifts over a stated number of weeks, from a stated days-per-week and hours-per-day."
        },
        {
          "key": "pages-and-episodes",
          "name": "صفحات وحلقات",
          "brief": "Reading or watching at a stated daily amount: pages over weeks, minutes of episodes across a season."
        },
        {
          "key": "sleep-and-meals",
          "name": "نوم ووجبات",
          "brief": "Hours slept or meals eaten over a stated long stretch of days, from a stated nightly or daily figure."
        }
      ],
      "status": "paused",
      "pausedReason": "Owner review 2026-12-25: حساب ممل."
    },
    {
      "familyKey": "quick-total",
      "name": "المجموع السريع",
      "description": "مجموع سلسلة أعداد يعرّفها السؤال بجملة واحدة، أطول من أن تُجمع عدداً عدداً في الوقت.",
      "playerSolve": "تقدير المجموع من وسط السلسلة وعدد عناصرها بدل جمعها واحداً واحداً.",
      "modality": "counting-estimation",
      "scalability": "HIGH",
      "mechanicFit": {
        "moving-xo": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "variants": [
        {
          "key": "one-to-n",
          "name": "من 1 إلى عدد",
          "brief": "The sum of every whole number from 1 to a stated number."
        },
        {
          "key": "multiples-sum",
          "name": "مجموع المضاعفات",
          "brief": "The sum of the multiples of a small number between two stated ends."
        },
        {
          "key": "odd-or-even",
          "name": "فردي أو زوجي",
          "brief": "The sum of the odd numbers, or of the even numbers, up to a stated number."
        },
        {
          "key": "between-two",
          "name": "بين رقمين",
          "brief": "The sum of every whole number between two stated numbers, neither of them 1."
        },
        {
          "key": "stacked-rows",
          "name": "صفوف متراكمة",
          "brief": "Things stacked in rows that grow by one — cans, chairs, bricks: one in the first row, two in the second, up to a stated row. How many in all?"
        },
        {
          "key": "growing-savings",
          "name": "تحويشة تزيد",
          "brief": "Saving one riyal the first day, two the second, and so on for a stated number of days. How much in all?"
        }
      ],
      "status": "paused",
      "pausedReason": "Owner review 2026-12-25: حساب ممل."
    },
    {
      "familyKey": "gathering-pairs",
      "name": "في الاستراحة",
      "description": "موقف اجتماعي مألوف يتعامل فيه كل شخص مع كل الباقين (مصافحة، رسالة خاصة، صورة ثنائية) والمطلوب عدد هذه التعاملات.",
      "playerSolve": "تقدير عدد التعاملات في مجموعة، والانتباه هل التعامل في اتجاه واحد أم اتجاهين.",
      "modality": "counting-estimation",
      "scalability": "HIGH",
      "mechanicFit": {
        "moving-xo": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "variants": [
        {
          "key": "handshakes",
          "name": "مصافحات",
          "brief": "Everyone shakes hands with everyone else once. State the group size; a handshake between two is one handshake."
        },
        {
          "key": "private-messages",
          "name": "رسائل خاصة",
          "brief": "Everyone sends one private message to every other person. A to B and B to A are two messages; say so."
        },
        {
          "key": "two-sides-greet",
          "name": "فريقين يسلّمون",
          "brief": "Two groups of stated sizes: each person greets every person of the OTHER group only, never their own."
        },
        {
          "key": "gift-exchange",
          "name": "تبادل هدايا",
          "brief": "Everyone gives one gift to every other person. How many gifts were bought?"
        },
        {
          "key": "friendly-matches",
          "name": "مباريات بين الشلة",
          "brief": "Friends playing one against one: every pair plays a stated number of games."
        },
        {
          "key": "pair-photos",
          "name": "صور ثنائية",
          "brief": "Every two people take one photo together. How many photos?"
        },
        {
          "key": "calls-counted-once",
          "name": "مكالمات",
          "brief": "Everyone phones everyone else once; a call between two counts as one call. Say so plainly."
        }
      ],
      "status": "paused",
      "pausedReason": "Owner review 2026-12-25: مسألة مدرسة."
    },
    {
      "familyKey": "tournament-matches",
      "name": "في الدوري",
      "description": "عدد المباريات في بطولة يشرح السؤال نظامها كاملاً (دوري ذهاب وإياب، مجموعات) دون الحاجة لأي معلومة رياضية حقيقية.",
      "playerSolve": "تقدير عدد المباريات من عدد الفرق ونظام البطولة المشروح في السؤال.",
      "modality": "counting-estimation",
      "scalability": "HIGH",
      "mechanicFit": {
        "moving-xo": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "variants": [
        {
          "key": "league-home-away",
          "name": "دوري ذهاب وإياب",
          "brief": "A league where every team hosts every other team once. State the number of teams."
        },
        {
          "key": "league-single",
          "name": "دوري من دور واحد",
          "brief": "A league where every team meets every other team exactly once."
        },
        {
          "key": "group-stage",
          "name": "دور مجموعات",
          "brief": "Teams split into equal groups of a stated size; each team plays the others in its group once. Matches in the whole group stage?"
        },
        {
          "key": "knockout",
          "name": "خروج المغلوب",
          "brief": "A straight knockout from a stated number of teams to one champion. How many matches?"
        },
        {
          "key": "groups-then-knockout",
          "name": "مجموعات ثم إقصاء",
          "brief": "Groups first, then a stated number of teams advance to a knockout. Total matches in the whole tournament; explain the format in full."
        },
        {
          "key": "two-legged-knockout",
          "name": "إقصاء ذهاب وإياب",
          "brief": "A knockout where every tie is two matches, and the final is one. How many matches in all?"
        }
      ],
      "status": "paused",
      "pausedReason": "Owner review 2026-12-25: مسألة مدرسة."
    },
    {
      "familyKey": "calendar-position",
      "name": "وين في السنة؟",
      "description": "وضع تاريخ ثابت يعرفه الجميع (مناسبة وطنية، بداية فصل) في مكانه على خط السنة بين أول يوم وآخر يوم.",
      "playerSolve": "تحويل تاريخ معروف إلى موضع نسبي على خط يمثل السنة كاملة.",
      "modality": "position-estimation",
      "scalability": "HIGH",
      "mechanicFit": {
        "moving-xo": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "variants": [
        {
          "key": "national-days",
          "name": "أيام وطنية",
          "brief": "A Saudi national day fixed in the Gregorian calendar that everyone here knows."
        },
        {
          "key": "month-start",
          "name": "بداية شهر",
          "brief": "The first day of a named Gregorian month, never one in the middle of the year."
        },
        {
          "key": "month-end",
          "name": "نهاية شهر",
          "brief": "The last day of a named Gregorian month, never one in the middle of the year."
        },
        {
          "key": "world-days",
          "name": "أيام عالمية معروفة",
          "brief": "A fixed worldwide date ordinary people here know without looking it up. If in doubt that it is widely known, choose another template."
        }
      ],
      "status": "paused",
      "pausedReason": "Owner review 2026-12-26: شالها المالك في مراجعة العوائل."
    },
    {
      "familyKey": "must-be-true",
      "name": "لازم يكون صح",
      "description": "سحب أو توزيع عشوائي بأعداد صغيرة، وثلاث عبارات: واحدة فقط صحيحة مهما حصل، والباقي ممكن وليس مضموناً.",
      "playerSolve": "التفكير في أسوأ حالة لاستبعاد العبارات الممكنة فقط وإيجاد العبارة المضمونة.",
      "modality": "logic-certainty",
      "scalability": "HIGH",
      "mechanicFit": {
        "moving-xo": "EXCELLENT",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "pausedFor": [
        "read-your-opponent"
      ],
      "status": "paused",
      "pausedReason": "Owner decision 2026-12-16: numbers-estimation Moving XO uses drawn visual puzzles only.",
      "variants": [
        {
          "key": "bag-of-balls",
          "name": "كيس كرات",
          "brief": "Coloured balls in a bag, some drawn without looking."
        },
        {
          "key": "plate-of-food",
          "name": "صحن أكل",
          "brief": "Two kinds of the same food on one plate — samosa, dates, sweets — some taken without looking."
        },
        {
          "key": "drawer-in-the-dark",
          "name": "درج في الظلام",
          "brief": "Two colours of socks or gloves in a drawer, taken with the light off."
        },
        {
          "key": "picking-players",
          "name": "اختيار لاعبين",
          "brief": "Players from two named groups, some picked at random for a team."
        },
        {
          "key": "cards-face-down",
          "name": "أوراق مقلوبة",
          "brief": "Cards of two colours face down on a table, some turned over."
        },
        {
          "key": "seats-and-tickets",
          "name": "تذاكر",
          "brief": "Tickets of two kinds in a box, some handed out at random."
        }
      ]
    },
    {
      "familyKey": "deceptive-ratio",
      "name": "النسبة الخادعة",
      "description": "مسألة نسبة وتناسب من جملة أو جملتين، جوابها البديهي السريع خطأ والصحيح يظهر بعد لحظة تفكير.",
      "playerSolve": "مقاومة الجواب البديهي والانتباه لما يتغيّر فعلاً وما يبقى ثابتاً.",
      "modality": "logic-trap",
      "scalability": "HIGH",
      "mechanicFit": {
        "moving-xo": "EXCELLENT",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "pausedFor": [
        "read-your-opponent"
      ],
      "status": "paused",
      "pausedReason": "Owner decision 2026-12-16: numbers-estimation Moving XO uses drawn visual puzzles only.",
      "variants": [
        {
          "key": "machines-and-time",
          "name": "مكائن ووقت",
          "brief": "Machines making things in a stated time, then more machines and more things."
        },
        {
          "key": "workers-and-walls",
          "name": "عمال وجدران",
          "brief": "Workers finishing a job in a stated time, then a different number of workers or jobs."
        },
        {
          "key": "taps-and-tanks",
          "name": "صنابير وخزانات",
          "brief": "Taps filling tanks at one rate, then more taps and more tanks."
        },
        {
          "key": "animals-and-catch",
          "name": "حيوانات تصيد",
          "brief": "Animals each catching or eating at one rate, then a different count over a different time."
        },
        {
          "key": "printers-and-pages",
          "name": "طابعات وصفحات",
          "brief": "Printers printing pages at one rate, then a different number of printers and pages."
        },
        {
          "key": "ovens-and-loaves",
          "name": "أفران وخبز",
          "brief": "Ovens or cooks producing food at one rate, then a different number of them."
        }
      ]
    },
    {
      "familyKey": "age-trap",
      "name": "فخ العمر",
      "description": "عمران بينهما فرق ثابت يُعرض كأنه نسبة (نصف، ضعف)، والسؤال عن أحد العمرين في زمن آخر.",
      "playerSolve": "تثبيت الفرق بين العمرين بدل النسبة بينهما.",
      "modality": "logic-trap",
      "scalability": "HIGH",
      "mechanicFit": {
        "moving-xo": "EXCELLENT",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "pausedFor": [
        "read-your-opponent"
      ],
      "status": "paused",
      "pausedReason": "Owner decision 2026-12-16: numbers-estimation Moving XO uses drawn visual puzzles only.",
      "variants": [
        {
          "key": "half-age-later",
          "name": "نص العمر بعدين",
          "brief": "Someone was half another person's age at a stated time; how old much later? The gap stays the same."
        },
        {
          "key": "gap-stays",
          "name": "الفرق ثابت",
          "brief": "Two ages now; one of them at a later stated age — how old is the other then?"
        },
        {
          "key": "twice-as-old-then",
          "name": "ضعف العمر وقتها",
          "brief": "Someone is twice another's age now; how old will the younger be when the older reaches a stated age?"
        },
        {
          "key": "years-ago",
          "name": "قبل سنين",
          "brief": "Two ages now; how old was one when the other was a stated younger age?"
        },
        {
          "key": "sum-after-years",
          "name": "مجموع الأعمار",
          "brief": "The sum of two or three ages now; what is the sum after a stated number of years? Every person ages."
        }
      ]
    },
    {
      "familyKey": "symbol-arithmetic",
      "name": "بكم البرجر؟",
      "description": "سطرين مرسومين: شي مع نفسه، ثم معه شي ثاني. المطلوب قيمة الثاني. رقمين بس.",
      "playerSolve": "نص الأول، واطرحه من الثاني.",
      "modality": "composed-visual",
      "scalability": "HIGH",
      "mechanicFit": {
        "moving-xo": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "variants": [
        {
          "key": "two-fruits",
          "name": "فاكهتين",
          "brief": "Two fruits: one added to itself, then the other added to it."
        },
        {
          "key": "three-in-a-chain",
          "name": "ثلاثة بالتسلسل",
          "brief": "Three emoji where each equation unlocks the next, then ask for the last.",
          "status": "paused",
          "pausedReason": "Owner review 2026-12-25: two numbers only."
        },
        {
          "key": "final-sum",
          "name": "احسب الأخير",
          "brief": "Two or three emoji found from equations, then ask for a new sum of them.",
          "status": "paused",
          "pausedReason": "Owner review 2026-12-25: two numbers only."
        },
        {
          "key": "doubles",
          "name": "المضاعف",
          "brief": "An emoji added to itself, then combined with another; whole-number values in the head.",
          "status": "paused",
          "pausedReason": "Owner review 2026-12-25: two numbers only."
        },
        {
          "key": "price-list",
          "name": "بكم؟",
          "brief": "Two foods: the price of two of one, then of one of each."
        }
      ],
      "capacity": 150,
      "status": "paused",
      "pausedReason": "Owner review 2026-12-26: رفضت أربعة، وكتبت «ممل»."
    },
    {
      "familyKey": "colour-pattern-position",
      "name": "النمط الملوّن",
      "description": "سلسلة أشكال ودوائر ملونة مرسومة ومرقّمة تتكرر في دورة ثابتة، والسؤال عن لون موضع بعيد أو عدد مرات ظهور لون.",
      "playerSolve": "اكتشاف طول الدورة المرسومة ثم تحديد لون الموضع المطلوب أو عدده.",
      "modality": "composed-visual",
      "scalability": "HIGH",
      "mechanicFit": {
        "moving-xo": "EXCELLENT",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "variants": [
        {
          "key": "nth-in-cycle",
          "name": "رقم كم في التكرار",
          "brief": "A drawn repeating chain of coloured circles; which colour sits at a stated later index?"
        },
        {
          "key": "two-shape-cycle",
          "name": "أشكال وألوان متكررة",
          "brief": "A drawn repeating chain of coloured geometric beads; which colour sits at a stated later index?"
        },
        {
          "key": "how-many-of-one",
          "name": "كم واحد من لون",
          "brief": "A drawn repeating chain of colours; how many of one colour appear in the first N beads?"
        }
      ],
      "capacity": 200,
      "status": "paused",
      "pausedReason": "Owner review 2026-12-25: نسأل عن اللون الجاي، مو رقم 30."
    },
    {
      "familyKey": "mental-arithmetic",
      "name": "حساب ذهني",
      "description": "عملية حسابية واحدة مباشرة تنحسب في الراس (ضرب، جمع، طرح، قسمة) بأعداد صغيرة أو متوسطة.",
      "playerSolve": "حساب ذهني مباشر: يا حسبتها يا خمّنت.",
      "modality": "direct-mental-arithmetic",
      "scalability": "HIGH",
      "mechanicFit": {
        "moving-xo": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "variants": [
        {
          "key": "times-one-digit",
          "name": "ضرب في خانة",
          "brief": "A two-digit number times a one-digit number."
        },
        {
          "key": "add-two-numbers",
          "name": "جمع رقمين",
          "brief": "Two two- or three-digit numbers added."
        },
        {
          "key": "change-from-note",
          "name": "الباقي من ورقة",
          "brief": "Change from a round note after a stated price — subtraction from 100, 200 or 500."
        },
        {
          "key": "exact-division",
          "name": "قسمة بدون باقي",
          "brief": "A division that comes out whole."
        },
        {
          "key": "squares",
          "name": "رقم في نفسه",
          "brief": "A number from 11 to 25 times itself."
        },
        {
          "key": "double-and-half",
          "name": "ضعف ونص",
          "brief": "Double, or half, of a two- or three-digit number."
        }
      ],
      "capacity": 60,
      "status": "paused",
      "pausedReason": "Owner review 2026-12-25: جدول ضرب."
    },
    {
      "familyKey": "sequence-next",
      "name": "كمّل السلسلة",
      "description": "سلسلة أرقام قصيرة بقاعدة واحدة واضحة، والمطلوب الرقم التالي.",
      "playerSolve": "اكتشاف قاعدة واحدة بسيطة وتطبيقها مرة واحدة.",
      "modality": "direct-number-sequence",
      "scalability": "HIGH",
      "mechanicFit": {
        "moving-xo": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "variants": [
        {
          "key": "doubling",
          "name": "يتضاعف",
          "brief": "Each number is twice the one before."
        },
        {
          "key": "fixed-step",
          "name": "خطوة ثابتة",
          "brief": "Each number is the one before plus the same amount — not 1, 2, 5 or 10."
        },
        {
          "key": "squares",
          "name": "مربعات",
          "brief": "The square numbers in order."
        },
        {
          "key": "going-down",
          "name": "تنازلي",
          "brief": "A sequence that falls by a fixed amount."
        },
        {
          "key": "add-the-last-two",
          "name": "مجموع آخر اثنين",
          "brief": "Each number is the sum of the two before it."
        },
        {
          "key": "growing-step",
          "name": "خطوة تكبر",
          "brief": "The gap grows by one each time: +1, +2, +3."
        }
      ],
      "capacity": 40,
      "status": "paused",
      "pausedReason": "Owner review 2026-12-25: نمط أسهل."
    },
    {
      "familyKey": "everyday-conversions",
      "name": "تحويلات يومية",
      "description": "تحويل بين وحدات يعرفها الجميع (دقائق وساعات، أيام وأسابيع، ريال وهللة) بخطوة واحدة.",
      "playerSolve": "تحويل مباشر بخطوة واحدة من وحدة مألوفة إلى أخرى.",
      "modality": "direct-unit-conversion",
      "scalability": "HIGH",
      "mechanicFit": {
        "moving-xo": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "variants": [
        {
          "key": "hours-and-minutes",
          "name": "ساعات ودقائق",
          "brief": "Hours and a fraction of an hour into minutes, or minutes into hours and minutes."
        },
        {
          "key": "days-and-weeks",
          "name": "أيام وأسابيع",
          "brief": "Weeks into days, or days into weeks and days."
        },
        {
          "key": "riyals-and-halalas",
          "name": "ريال وهللة",
          "brief": "Riyals into halalas or halalas into riyals."
        },
        {
          "key": "kilos-and-grams",
          "name": "كيلو وجرام",
          "brief": "Kilograms and a fraction into grams, or the reverse."
        },
        {
          "key": "kilometres-and-metres",
          "name": "كيلو ومتر",
          "brief": "Kilometres and a fraction into metres, or the reverse."
        },
        {
          "key": "dozens",
          "name": "درازن",
          "brief": "Dozens into pieces, or pieces into dozens."
        }
      ],
      "capacity": 40
    },
    {
      "familyKey": "direct-fraction",
      "name": "نسبة مباشرة",
      "description": "كسر أو نسبة بسيطة تُسأل مباشرة (نص الربع، ربع المئة، 10% من عدد مدوّر).",
      "playerSolve": "معرفة أو حساب كسر بسيط بخطوة واحدة.",
      "modality": "direct-fraction",
      "scalability": "HIGH",
      "mechanicFit": {
        "moving-xo": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "variants": [
        {
          "key": "part-of-a-number",
          "name": "جزء من رقم",
          "brief": "A half, a third or a quarter of a stated number."
        },
        {
          "key": "fraction-of-fraction",
          "name": "جزء من جزء",
          "brief": "A simple fraction of a simple fraction: half of a quarter, a third of a half."
        },
        {
          "key": "percent-of-round",
          "name": "نسبة من رقم مدوّر",
          "brief": "10%, 20%, 25% or 50% of a round number."
        },
        {
          "key": "fraction-as-percent",
          "name": "الكسر كم بالمية",
          "brief": "A simple fraction named, asked as a percentage."
        },
        {
          "key": "how-many-in",
          "name": "كم ربع في",
          "brief": "How many halves or quarters are in a small whole number."
        }
      ],
      "status": "paused",
      "pausedReason": "Owner review 2026-12-25: جدول ضرب."
    },
    {
      "familyKey": "number-riddle",
      "name": "فزورة رقمية",
      "description": "فزورة قصيرة جوابها رقم واحد، من وصف مباشر للرقم (لو ضربته في نفسه طلع 81).",
      "playerSolve": "التعرّف على الرقم من وصف مباشر واحد.",
      "modality": "direct-number-riddle",
      "scalability": "HIGH",
      "mechanicFit": {
        "moving-xo": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "variants": [
        {
          "key": "times-itself",
          "name": "في نفسه",
          "brief": "A number described by its square."
        },
        {
          "key": "half-or-double",
          "name": "نصه أو ضعفه",
          "brief": "A number described by its half or its double."
        },
        {
          "key": "add-to-reach",
          "name": "زدته صار",
          "brief": "A number that becomes a stated number when a stated amount is added or taken away."
        },
        {
          "key": "smallest-or-largest",
          "name": "أصغر وأكبر",
          "brief": "The smallest or largest number of a plain kind: three digits, two different digits, even with two digits."
        },
        {
          "key": "counting-zeros",
          "name": "كم صفر",
          "brief": "How many zeros in a familiar big number: a thousand, a million, a hundred thousand."
        }
      ]
    },
    {
      "familyKey": "battery-level",
      "name": "شحن الجوال",
      "description": "بطارية جوال مرسومة بدون رقم، والمطلوب تقدير نسبة شحنها على خط بين «فاضية» و«مليانة». المحرك يرسم الصورة ويحدد الجواب بنفسه.",
      "playerSolve": "تقدير نسبة الامتلاء بالعين ونقلها إلى السلايدر.",
      "modality": "composed-visual",
      "scalability": "HIGH",
      "mechanicFit": {
        "moving-xo": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "capacity": 50
    },
    {
      "familyKey": "copy-the-mark",
      "name": "انقل العلامة",
      "description": "خط مرسوم عليه علامة واحدة، والمطلوب وضع المؤشر في نفس موضعها على السلايدر. المحرك يرسم الصورة ويحدد الجواب بنفسه.",
      "playerSolve": "نقل موضع نسبي من خط مرسوم إلى السلايدر بالعين.",
      "modality": "composed-visual",
      "scalability": "HIGH",
      "mechanicFit": {
        "moving-xo": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "capacity": 50
    },
    {
      "familyKey": "colour-recall",
      "name": "تذكّر اللون",
      "description": "رسمة لشيء واحد أو ثلاثة أشياء ملوّنة تظهر ثواني ثم تصير رمادية، والمطلوب تذكّر لون شيء منها على سلايدر الألوان. المحرك يرسم الصورة ويحدد اللون بنفسه. الألوان بس اللي لها اسم واضح: أحمر، برتقالي، أصفر، أخضر، سماوي، أزرق، بنفسجي، وردي.",
      "playerSolve": "حفظ اللون وهو ظاهر ثم إيجاده على سلايدر الألوان.",
      "modality": "composed-visual",
      "scalability": "HIGH",
      "mechanicFit": {
        "moving-xo": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "capacity": 150
    },
    {
      "familyKey": "bomb-number-puzzles",
      "name": "ألغاز الأرقام",
      "description": "رقم أو نقاط تنشاف من نظرة: الرقم الجاي، والنقاط اللي تزيد. الأقفال والمعادلات والدومينو موقوفة (مراجعة المالك 2026-12-25).",
      "playerSolve": "شوف كم تزيد كل مرة، وزدها مرة.",
      "modality": "composed-visual",
      "scalability": "HIGH",
      "mechanicFit": {
        "moving-xo": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "EXCELLENT",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "match"
      ],
      "variants": [
        {
          "key": "secret-code",
          "name": "الرمز السري",
          "brief": "A two-digit lock; the sum of its digits and their difference.",
          "status": "paused",
          "pausedReason": "Owner review 2026-12-25: keep the easy patterns; no locks, no equations."
        },
        {
          "key": "secret-code-product",
          "name": "الرمز السري بالضرب",
          "brief": "A two-digit lock; the product of its digits and their difference.",
          "status": "paused",
          "pausedReason": "Owner review 2026-12-25: keep the easy patterns; no locks, no equations."
        },
        {
          "key": "hidden-symbol",
          "name": "الميزان المجهول",
          "brief": "Two cards of symbols with totals; the value of the second symbol.",
          "status": "paused",
          "pausedReason": "Owner review 2026-12-25: keep the easy patterns; no locks, no equations."
        },
        {
          "key": "domino-gap",
          "name": "الدومينو الناقص",
          "brief": "Four dominoes of one total, the last half blank.",
          "status": "paused",
          "pausedReason": "Owner review 2026-12-25: tiles that add up to one total are a sum; keep the easy patterns."
        },
        {
          "key": "fewest-coins",
          "name": "أقل عدد من القطع",
          "brief": "Three coin values and a sum; the fewest coins, mostly where biggest-first is wrong.",
          "status": "paused",
          "pausedReason": "Owner review 2026-12-25: keep the easy patterns; no locks, no equations."
        },
        {
          "key": "number-grid",
          "name": "الرقم المفقود",
          "brief": "A 4×4 grid of 1 to 4; a square neither its row nor its column fixes alone. Slow.",
          "status": "paused",
          "pausedReason": "Owner review 2026-12-25: keep the easy patterns; no locks, no equations."
        },
        {
          "key": "mystery-machine",
          "name": "الآلة الغامضة",
          "brief": "Three numbers in and out of a machine; the fourth out. Every rule that fits must agree. Slow.",
          "status": "paused",
          "pausedReason": "Owner review 2026-12-25: keep the easy patterns; no locks, no equations."
        },
        {
          "key": "alternating-sequence",
          "name": "السلسلة المتناوبة",
          "brief": "Five numbers built by two steps in turn; the sixth. Slow.",
          "status": "paused",
          "pausedReason": "Owner review 2026-12-25: keep the easy patterns; no locks, no equations."
        },
        {
          "key": "next-number",
          "name": "وش الرقم الجاي؟",
          "brief": "Four numbers with one step between them; the fifth."
        },
        {
          "key": "growing-dots",
          "name": "النقاط تزيد",
          "brief": "Three cards of dots that grow or shrink by one step; the fourth."
        }
      ],
      "capacity": 53
    },
    {
      "familyKey": "stack-height",
      "name": "كم واحد بطوله؟",
      "description": "شي طويل وجنبه شي صغير على نفس الأرض. كم واحد من الصغير فوق بعض يوصل لطول الكبير؟ المحرك يرسم الاثنين بمقاس محسوب من حبر الرسمة نفسها.",
      "playerSolve": "مشّ الصغير على طول الكبير بعينك.",
      "modality": "composed-visual",
      "scalability": "HIGH",
      "mechanicFit": {
        "moving-xo": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "variants": [
        {
          "key": "tall-animals",
          "name": "حيوان طويل",
          "brief": "A small thing beside a tall animal."
        },
        {
          "key": "tall-plants",
          "name": "شجرة أو نبتة",
          "brief": "A small thing beside a tree, a palm, a cactus or a sunflower."
        },
        {
          "key": "tall-things",
          "name": "مبنى أو شي طويل",
          "brief": "A small thing beside a castle, a house, a snowman, a door or a trophy."
        }
      ],
      "capacity": 150,
      "status": "paused",
      "pausedReason": "Owner review 2026-12-26: شالها المالك في مراجعة العوائل."
    },
    {
      "familyKey": "how-much-left",
      "name": "كم باقي؟",
      "description": "شي نعرفه كلنا ناقص منه جزء، والجواب كم بالمية باقي. النسب السهلة 25 و50 و75 وجيرانها ما تنرسم.",
      "playerSolve": "قارن الباقي بالشكل الكامل حوله.",
      "modality": "composed-visual",
      "scalability": "HIGH",
      "mechanicFit": {
        "moving-xo": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "variants": [
        {
          "key": "pizza",
          "name": "بيتزا",
          "brief": "A pizza with a wedge left."
        },
        {
          "key": "fuel",
          "name": "بنزين",
          "brief": "A fuel gauge between empty and full."
        },
        {
          "key": "juice",
          "name": "عصير",
          "brief": "A glass of juice part drunk."
        },
        {
          "key": "chocolate",
          "name": "شوكولاتة",
          "brief": "A chocolate bar part eaten."
        }
      ],
      "capacity": 80
    },
    {
      "familyKey": "how-many-fill",
      "name": "كم واحد يعبّيه؟",
      "description": "مرمى أو صندوق فاضي وجنبه شي واحد بمقاسه. كم واحد منه يعبّيه صفوف؟ المساحة مقسومة على مقاس الشي بالضبط.",
      "playerSolve": "قدّر كم واحد تحت، وكم صف.",
      "modality": "composed-visual",
      "scalability": "HIGH",
      "mechanicFit": {
        "moving-xo": "DO_NOT_FORCE",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "EXCELLENT"
      },
      "answerModes": [
        "closest"
      ],
      "variants": [
        {
          "key": "goal",
          "name": "المرمى",
          "brief": "Balls that fill a football goal."
        },
        {
          "key": "food-box",
          "name": "صندوق فواكه",
          "brief": "Fruit or cookies that fill a box."
        },
        {
          "key": "animal-box",
          "name": "صندوق حيوانات",
          "brief": "Small animals that fill a box."
        }
      ],
      "capacity": 90,
      "status": "paused",
      "pausedReason": "Owner review 2026-12-26: شالها المالك في مراجعة العوائل."
    },
    {
      "familyKey": "count-the-legs",
      "name": "كم رجل عندهم؟",
      "description": "حيوانات على بطاقات، واللاعب يجمع رجولهم.",
      "playerSolve": "عد رجول كل حيوان، وانتبه للثعبان.",
      "modality": "composed-visual",
      "scalability": "HIGH",
      "mechanicFit": {
        "moving-xo": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "variants": [
        {
          "key": "three-animals",
          "name": "ثلاثة حيوانات",
          "brief": "The legs of three very different animals."
        },
        {
          "key": "four-animals",
          "name": "أربعة حيوانات",
          "brief": "The legs of four very different animals."
        }
      ],
      "capacity": 150,
      "status": "paused",
      "pausedReason": "Owner review 2026-12-26: شالها المالك في مراجعة العوائل."
    },
    {
      "familyKey": "longest-time",
      "name": "أيهم أطول؟",
      "description": "أربع مدد مكتوبة بوحدات مختلفة، ووحدة بس هي الأطول.",
      "playerSolve": "حوّلها في راسك لوحدة وحدة، واختر الأطول.",
      "modality": "composed-visual",
      "scalability": "MEDIUM",
      "mechanicFit": {
        "moving-xo": "DO_NOT_FORCE",
        "read-your-opponent": "EXCELLENT",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "variants": [
        {
          "key": "clock",
          "name": "ثواني ودقايق وساعات",
          "brief": "Four lengths of time told in seconds, minutes and hours.",
          "capacity": 40
        },
        {
          "key": "calendar",
          "name": "أيام وأسابيع وشهور",
          "brief": "Four lengths of time told in days, weeks, months and years.",
          "capacity": 40
        }
      ],
      "capacity": 80
    },
    {
      "familyKey": "how-far-along",
      "name": "وين واصل؟",
      "description": "شريط فيلم أو تحميل أو رسالة صوتية وقف في مكان، واللاعب يقدّر كم بالمية راح منه.",
      "playerSolve": "قارن اللي راح باللي باقي وحط رقمك.",
      "modality": "composed-visual",
      "closestSliderMode": "numeric-range",
      "scalability": "MEDIUM",
      "mechanicFit": {
        "moving-xo": "DO_NOT_FORCE",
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
          "key": "film",
          "name": "الفيلم",
          "brief": "A film bar stopped part of the way.",
          "capacity": 30,
          "closestSliderMode": "numeric-range"
        },
        {
          "key": "download",
          "name": "التحميل",
          "brief": "A download bar stopped part of the way.",
          "capacity": 30,
          "closestSliderMode": "numeric-range"
        },
        {
          "key": "voice-note",
          "name": "الرسالة الصوتية",
          "brief": "A voice note stopped part of the way.",
          "capacity": 30,
          "closestSliderMode": "numeric-range"
        }
      ],
      "capacity": 90
    }
  ]
}
```
