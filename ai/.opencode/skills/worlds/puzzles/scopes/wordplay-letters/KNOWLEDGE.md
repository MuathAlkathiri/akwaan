# Scope Knowledge Profile: wordplay-letters (التلاعب بالكلمات والحروف)

> **Status:** APPROVED CANONICAL FAMILY LIBRARY V1 — HUMAN PRODUCT APPROVED (2026-10-20)  
> **Scope ID:** `puzzles.wordplay-letters`  
> **Canonical Slug:** `wordplay-letters`  
> **World ID:** `puzzles` (عالم الألغاز)  
> **Player-Facing Arabic Name:** **التلاعب بالكلمات والحروف**  
> **Primary Cognitive Identity:** **Language itself is the material to inspect, manipulate, reassemble, or decode.**  
> **Core Question:** «كيف يتلاعب اللغز بالحروف والكلمات؟»  
> **Strict Operational Boundary:** Language and orthography are the puzzle material itself, not a cosmetic wrapper for factual knowledge. Trivia questions asking for encyclopedic facts disguised as words violate `PUZZLES_WORLD_NO_TRIVIA`.

---

## 1. Identity & Scope Boundaries

### Core Cognitive Identity
`wordplay-letters` (التلاعب بالكلمات والحروف) is the linguistic puzzle territory of Akwaan. The challenge lies in mental manipulation of Arabic letters, orthographic forms, morphology, and word mechanics. The player is not being tested on factual trivia or obscure historical vocabulary; rather, familiar words and letters become physical objects to dissect, transform, reverse, count, and reassemble under time pressure.

### What Is Strictly Inside
- Structural manipulation of Arabic letters (anagrams, additions, deletions, substitutions, ladders).
- Orthographic mechanics: disambiguating undotted letter skeletons via sentence context (dotless-disambiguation), shifting dots on identical letter skeletons (dot-shift).
- Familiar morphology: fast recognition/production of common plural forms and reverse singulars.
- Word patterns: symmetry (palindromes), embedded words, visual ciphers, and cross-word linkages.

### What Is Strictly Excluded
- **No Factual Trivia Wrapped in Words:** «ما هي عاصمة الدولة التي حروفها كذا؟» violates `PUZZLES_WORLD_NO_TRIVIA`.
- **No Obscure Dictionary Archaism:** The challenge must come from time pressure, clever distractors, and lexical agility, never from rare linguistic trivia.
- **No Diacritic/Tashkeel Disputes:** All text defaults to unvoweled Modern Standard Arabic (نصوص فصيحة غير مشكولة) with canonical letter dots only.
- **No Dialectal Ambiguities:** All vocabulary must be familiar Modern Standard Arabic (فصحى معاصرة مألوفة).

---

## 2. Strong vs. Weak Territories

### Strong Content Territories
- **Familiar Arabic Roots & Stems:** Words instantly known to any native Arabic speaker (e.g., مفتاح، صندوق، شمس، طريق).
- **Orthographic Geometry:** The unique visual skeleton of Arabic writing (رسم الحروف المتصلة، الإعجام والنقاط).
- **Clever Recombinations:** Anagrams and letter math that evoke a sudden "aha!" moment when solved.

### Weak / Boring Territories
- Rare broken plurals from ancient lexicons (معاجم قديمة) that nobody uses.
- Highly obscure vocabulary where difficulty comes from ignorance rather than manipulation.
- Rigid grammar parsing (إعراب) that feels like a school syntax exam.

---

## 3. Evidence Opportunities & Assets
- High-contrast typographic presentation on the shared screen.
- Clear, unambiguous letter spacing and prominent fonts suitable for living-room viewing (3 meters distance).
- Mobile UI strictly uses clean text choices or numbers.

---

## 4. Canonical Puzzle Family Definitions (15 Approved Families)

### 1. `plural-form` (جمع الكلمات ومفرداتها المألوفة)
- **Player Solve:** التعرف السريع على صيغة الجمع الصحيحة (أو المفرد المقابل) لكلمة عربية شائعة ومألوفة.
- **Scope Identity:** Fast lexical recognition and morphological agility using familiar Modern Standard Arabic vocabulary.
- **Interaction Shapes:**
  - Shape A (Singular to Plural): A familiar singular noun is displayed on screen (e.g. «صندوق»); player selects the correct plural form («صناديق») among plausible morphological distractors.
  - Shape B (Plural to Singular): A plural form is displayed (e.g. «أرصفة»); player selects the correct singular («رصيف»).
  - Shape C (Familiar Irregular/Sound Plural): Prompting for the correct standard plural of common words with irregular or multiple familiar forms (e.g. «طريق ➔ طرق»).
- **Mechanic Fit:**
  - Moving XO: `EXCELLENT` (15s fast lexical retrieval, 4 distinct choices on phone).
  - RYO: `EXCELLENT` (Plausible distractors make peer betting highly strategic).
  - Bomb: `EXCELLENT` (High-speed lexical recognition under fuse pressure).
  - Closest: `DO_NOT_FORCE` (Categorical linguistic forms; proximity has no meaning).
- **Mechanic Notes:** Shared screen shows the base word in large clear typography. Phone displays 4 text buttons with plausible lexical variants.
- **Target Solve Time:** 6–10 seconds.
- **Shared Screen:** Large centered word card: «ما جمع: مفتاح؟».
- **Phone UI:** 4 text options: `[مفاتيح]`, `[مفاتح]`, `[مفاتحات]`, `[مفاتيحات]`.
- **Concrete Arabic Examples:**
  - «ما الجمع الصحيح لكلمة (صندوق)؟» ➔ صناديق.
  - «ما مفرد كلمة (أرصفة)؟» ➔ رصيف.
  - «أي من الكلمات التالية تمثل الجمع الشائع لكلمة (طريق)؟» ➔ طرق.
- **Anti-Patterns:** Intentionally rare/obscure literary plurals (e.g. جموع عندليب، كروان، سقرقع), disputed dictionary edge cases, and dialectal colloquialisms. Difficulty must come from lexical distractors, not dictionary obscurity.
- **Distinction:** Differs from trivia because words are universally familiar and test rapid morphological recognition.
- **Scalability:** `HIGH` (Abundant inventory of common Modern Standard Arabic nouns).
- **Asset Req:** Clean text layout.

---

### 2. `anagram-rearrange` (إعادة ترتيب الحروف والكلمات المبعثرة)
- **Player Solve:** فك تبعثر مجموعة حروف محددة وتركيبها ذهنياً لتكوين كلمة عربية ذات معنى محدد.
- **Scope Identity:** Core letter permutation puzzle. A scrambled set of 4–6 letters must be rearranged into a valid word matching a prompt clue.
- **Interaction Shapes:**
  - Shape A: 4–5 floating letters on screen forming a common noun.
  - Shape B: Two words that are exact anagrams of each other.
  - Shape C: Scrambled letters with a category hint (e.g., أداة، فاكهة).
- **Mechanic Fit:**
  - Moving XO: `EXCELLENT` (High energy, immediate team solve).
  - RYO: `EXCELLENT` (Anagrams create great confidence variance).
  - Bomb: `GOOD` (Can cause panic if letters exceed 5).
  - Closest: `DO_NOT_FORCE` (Categorical word solve).
- **Mechanic Notes:** Scrambled letters must have exactly ONE valid common solution.
- **Target Solve Time:** 9–13 seconds.
- **Shared Screen:** Large floating letter tiles: `[ر] [ح] [ب] [س]`.
- **Phone UI:** 4 multiple-choice word options or text entry.
- **Concrete Arabic Examples:**
  - «رتب الحروف التالية لتكوين اسم أداة كتابة: (ق - ل - م)» ➔ قلم.
  - «أي الكلمات التالية تتكون من نفس حروف كلمة (حساب) تماماً؟» ➔ سحاب.
- **Anti-Patterns:** Letter sets with multiple equally common valid solutions (e.g., ب - ل - ح ➔ بلح / لحب).
- **Distinction:** Differs from `add-letter` because no letters are added or removed; it is a pure permutation.
- **Scalability:** `HIGH`.
- **Asset Req:** Typographic vector tiles.

---

### 3. `add-letter` (إضافة حرف لتوليد كلمة جديدة)
- **Player Solve:** تحديد الحرف الواحد الذي إذا أُضيف للكلمة ينتج كلمة جديدة تطابق دلالة مطلوبة.
- **Scope Identity:** Additive letter transformation. A single letter insertion modifies an existing word into a new target word.
- **Interaction Shapes:**
  - Shape A: Adding a letter to the start (prefix).
  - Shape B: Adding a letter to the end (suffix).
  - Shape C: Inserting a letter into the middle.
- **Mechanic Fit:**
  - Moving XO: `EXCELLENT`.
  - RYO: `EXCELLENT`.
  - Bomb: `EXCELLENT`.
  - Closest: `DO_NOT_FORCE`.
- **Target Solve Time:** 7–10 seconds.
- **Concrete Arabic Examples:**
  - «أضف حرفاً واحداً لكلمة (سور) لتحصل على اسم أداة حديقة» ➔ فأس / فأسور؟ «أضف حرفاً في بداية (سور) لتحصل على اسم بلد» ➔ م + سور = مسور؟ لا: «أضف حرفاً لكلمة (علم) لتحصل على ضد الجهل» ➔ ت + علم = تعلم.
  - «أضف حرفاً في أول كلمة (ريق) لتحصل على مسار للمشي» ➔ ط + ريق = طريق.
- **Anti-Patterns:** Cryptic grammar additions that require voweling tricks.
- **Distinction:** Pure single-letter addition.
- **Scalability:** `HIGH`.
- **Asset Req:** Clean text layout.

---

### 4. `remove-letter` (حذف حرف لتوليد معنى جديد)
- **Player Solve:** تحديد الحرف الذي يؤدي حذفه من كلمة إلى تحويلها لكلمة أخرى صحيحة المعنى تلبي الوصف.
- **Scope Identity:** Subtractive letter transformation.
- **Interaction Shapes:**
  - Shape A: Removing initial letter.
  - Shape B: Removing final letter.
  - Shape C: Removing a middle letter.
- **Mechanic Fit:**
  - Moving XO: `EXCELLENT`.
  - RYO: `EXCELLENT`.
  - Bomb: `EXCELLENT`.
  - Closest: `DO_NOT_FORCE`.
- **Target Solve Time:** 6–10 seconds.
- **Concrete Arabic Examples:**
  - «احذف حرفاً من كلمة (قطار) لتحصل على سائل حيوي» ➔ احذف القاف تحصل على (طار)؟ لا: احذف الطاء تحصل على (قار)؟ احذف القاف من (قطرة) تحصل على طرة. مثال محكم: «احذف حرفاً من كلمة (جمال) لتحصل on حيوان صحراوي» ➔ احذف الألف = جمل.
  - «احذف حرفاً من كلمة (سماء) لتحصل على عضو الشم» ➔ سماء - س = ماء؟ لا: «احذف حرفاً من كلمة (فصول) لتحصل on نقيض إجمال» ➔ فصول - و = فصل.
- **Anti-Patterns:** Words where removing different letters yields competing obscure words.
- **Distinction:** Pure single-letter deletion.
- **Scalability:** `HIGH`.
- **Asset Req:** Clean text layout.

---

### 5. `substitute-letter` (استبدال حرف لتغيير الدلالة)
- **Player Solve:** استبدال حرف واحد فقط بحرف آخر لتوليد كلمة جديدة تفي بالمطلوب في اللغز.
- **Scope Identity:** Single letter mutation.
- **Interaction Shapes:**
  - Shape A: Mutating first letter to change meaning.
  - Shape B: Mutating middle vowel/consonant.
  - Shape C: Mutating last letter.
- **Mechanic Fit:**
  - Moving XO: `EXCELLENT`.
  - RYO: `EXCELLENT`.
  - Bomb: `EXCELLENT`.
  - Closest: `DO_NOT_FORCE`.
- **Target Solve Time:** 7–11 seconds.
- **Concrete Arabic Examples:**
  - «استبدل حرفاً واحداً في كلمة (سيف) لتحصل on فصل من فصول السنة» ➔ صيف (استبدال السين بالصاد).
  - «استبدل حرفاً واحداً في كلمة (حبل) لتحصل on تضاريس مرتفعة» ➔ جبل (استبدال الحاء بالجيم).
- **Anti-Patterns:** Requiring diacritic shifts without letter change.
- **Distinction:** Exact one-to-one letter replacement.
- **Scalability:** `HIGH`.
- **Asset Req:** Clean text layout.

---

### 6. `hidden-word` (الكلمة المخبأة بين ثنايا الجملة)
- **Player Solve:** استخراج كلمة ذات معنى متسق مخبأة عبر تقاطع نهاية كلمة وبداية الكلمة التالية في جملة قصيرة.
- **Scope Identity:** Boundary-spanning word search in plain text.
- **Interaction Shapes:**
  - Shape A: Embedded across two adjacent words.
  - Shape B: Embedded across three words.
- **Mechanic Fit:**
  - Moving XO: `EXCELLENT`.
  - RYO: `EXCELLENT`.
  - Bomb: `GOOD`.
  - Closest: `DO_NOT_FORCE`.
- **Target Solve Time:** 9–13 seconds.
- **Concrete Arabic Examples:**
  - «ابحث عن اسم حيوان أليف مخبأ بين الكلمتين: (وقـ[ـت قطـ]ـاف الثمار)» ➔ قط.
  - «ابحث عن اسم فاكهة مخبأ بين الكلمات: (زار [ت مر]يم صديقتها)» ➔ تمر.
- **Anti-Patterns:** Relying on obscure words or forced grammatical gymnastics.
- **Distinction:** Differs from `word-inside-word` because it spans the whitespace boundary between words.
- **Scalability:** `HIGH`.
- **Asset Req:** Clean typography with clear spacing.

---

### 7. `shared-letter-completion` (الحرف المشترك لإكمال الكلمات)
- **Player Solve:** اكتشاف الحرف العربي الواحد الذي يصلح لأن يكون مكملاً أو رابطاً مشتركاً لـ 3 أو 4 كلمات ناقصة.
- **Scope Identity:** Hub-and-spoke missing character deduction.
- **Interaction Shapes:**
  - Shape A: Cross shape with central missing letter.
  - Shape B: 3 words with missing identical prefix.
  - Shape C: 3 words with missing identical suffix.
- **Mechanic Fit:**
  - Moving XO: `EXCELLENT`.
  - RYO: `EXCELLENT`.
  - Bomb: `EXCELLENT`.
  - Closest: `DO_NOT_FORCE`.
- **Target Solve Time:** 8–11 seconds.
- **Concrete Arabic Examples:**
  - «ما الحرف الواحد الذي يكمل الكلمات التالية: (قـ[ـ?]ـر / شـ[ـ?]ـس / عـ[ـ?]ـل)؟» ➔ حرف الميم (قمر / شمس / عمل).
  - «ما الحرف الذي يوضع في الفراغ ليكمل كلمتي (با[?] / نا[?])؟» ➔ حرف الباء (باب / ناب).
- **Anti-Patterns:** Multiple letters completing different unintended common words.
- **Distinction:** Central hub character completing a cluster.
- **Scalability:** `HIGH`.
- **Asset Req:** Vector cross diagram or clean text.

---

### 8. `palindrome-symmetry` (الكلمات والجمل المتناظرة طردياً وعكسياً)
- **Player Solve:** التحقق من تناظر حروف الكلمة أو العبارة عند قراءتها من اليمين لليسار والعكس، وإكمال الحرف الناقص.
- **Scope Identity:** Orthographic and bilateral palindromic symmetry (ما لا يستحيل بالانعكاس).
- **Interaction Shapes:**
  - Shape A: 5-letter palindromic word with one missing symmetric letter.
  - Shape B: Identifying which of 4 words reads identical in both directions.
  - Shape C: Short palindromic phrase verification.
- **Mechanic Fit:**
  - Moving XO: `EXCELLENT`.
  - RYO: `GOOD`.
  - Bomb: `LIMITED`.
  - Closest: `DO_NOT_FORCE`.
- **Target Solve Time:** 9–13 seconds.
- **Concrete Arabic Examples:**
  - «أي الكلمات التالية تقرأ بنفس الترتيب تماماً من اليمين لليسار ومن اليسار لليمين؟ (توت / قمر / كتاب / شمس)» ➔ توت.
  - «أكمل الكلمة المتناظرة: (خ - و - ?)» ➔ خ (خوخ).
- **Anti-Patterns:** Lengthy classical poetry verses that require 30 seconds to parse.
- **Distinction:** Bilateral reading symmetry invariant.
- **Scalability:** `MEDIUM`.
- **Asset Req:** Clean typography.

---

### 9. `letter-subtraction-math` (معادلات طرح وجمع الحروف اللفظية)
- **Player Solve:** إجراء عمليات الجمع والطرح الذهني على حروف الكلمات للوصول إلى الكلمة الناتجة.
- **Scope Identity:** Word algebra and letter arithmetic.
- **Interaction Shapes:**
  - Shape A: Direct subtraction: (Word A) - (Letters) = (Target Word).
  - Shape B: Substitution equation: (Word A) - (Letter X) + (Letter Y) = (Word B).
- **Mechanic Fit:**
  - Moving XO: `EXCELLENT`.
  - RYO: `EXCELLENT`.
  - Bomb: `GOOD`.
  - Closest: `DO_NOT_FORCE`.
- **Target Solve Time:** 8–12 seconds.
- **Concrete Arabic Examples:**
  - «(قمر) - (ر) + (اش) = ؟» ➔ قماش.
  - «(سحاب) - (ح) + (ر) = ؟» ➔ سراب.
- **Anti-Patterns:** Complex equations involving more than two operations in 15 seconds.
- **Distinction:** Mathematical formula presentation of letter operations.
- **Scalability:** `HIGH`.
- **Asset Req:** Clean arithmetic-style text layout.

---

### 10. `dotless-disambiguation` (قراءة الكلام بدون نقاط)
- **Player Solve:** تمييز الكلمة العربية المقصودة من بين كلمات مألوفة تشترك في نفس الرسم المجرد غير المنقوط (الهيكل الحروفي) بالاعتماد على سياق الجملة المقروءة.
- **Scope Identity:** Contextual recovery of unpointed Arabic script (إعجام الرسم المجرد). Language structure, orthography, and contextual syntax combine to resolve an ambiguous skeleton into its unique correct reading:
  $$\text{Undotted Target Word Skeleton (الرسم المجرد)} + \text{Readable Sentence Context (سياق الجملة)} \implies \text{Correct Dotted Word (الإعجام الصحيح)}$$
- **Interaction Shapes:**
  - Shape A (Surrounding Readable Sentence + Single Boxed Target): A fully readable Arabic sentence is displayed on the shared screen, with exactly ONE target word rendered without dots inside a neutral frame. Phone displays 4 normally dotted candidate words sharing that identical undotted skeleton.
  - Shape B (Read Your Opponent Priming Trap): The sentence is crafted so early semantic phrasing primes a tempting wrong word that fits the undotted skeleton, but subsequent syntax/meaning strictly demands another choice.
  - Shape C (Moving XO Rapid Inference): A crisp, vivid sentence with an immediate physical/action clue that lets a team resolve the undotted target word within 6–8 seconds.
- **Mechanic Fit:**
  - Moving XO: `EXCELLENT` (Clean, fast contextual inference that preserves board momentum and delivers satisfying living-room "Aha!" moments in 6–9 seconds).
  - RYO: `EXCELLENT` (Strong bluffing variance when an early cliché or semantic decoy tempts rushed opponents to lock in quickly, while attentive players catch the decisive grammatical/semantic constraint).
  - Bomb: `LIMITED` (Viable only for exceptionally short, high-salience 3-letter words under strict time pressure; do not force).
  - Closest: `DO_NOT_FORCE` (Linguistic categorical solve; discrete/continuous distance metrics have no meaningful semantic proximity).
- **Mechanic Notes:** Shared screen shows the normally readable sentence with the undotted target word highlighted in a neutral frame. Phone displays 4 clearly dotted candidate words.
- **Target Solve Time:**
  - Moving XO: 6–9 seconds.
  - RYO: 9–11 seconds.
  - Bomb: 7–9 seconds (if used).
- **Difficulty Levers:**
  - Clue Distance & Syntax: Placing the decisive contextual clue further from the target word or requiring grammatical agreement (e.g. preposition vs verb).
  - Decoy Strength: In RYO, using a powerful semantic priming trap (e.g. «وجد كرته المفقودة...» primes «بحث» but syntax demands «تحت»).
  - Skeleton Complexity: 3-letter vs 4-letter undotted skeletons (e.g. `حٮر` vs `ٮحٮ` vs `ٮسٮ`).
- **Media & Rendering Intent:**
  - Standard 1920×1080 shared TV display (viewing distance ~3 meters).
  - Surrounding sentence remains normally readable Arabic (clear modern Naskh font, full canonical dots/tashkeel).
  - Only ONE target word is rendered without dots.
  - The target word is highlighted using a neutral frame (e.g. dark slate border/fill, no glowing answer-like accents).
  - High-fidelity rendering: Do NOT rely solely on raw Unicode dotless glyph substitution. Must use deterministic font rendering with verified glyph joining (e.g., initial, medial, final Arabic cursive ligatures), zero accidental dots/harakat on the target word, and human visual QA before production.
- **Familiarity Rules:**
  - 100% familiar Modern Standard Arabic (MSA / pan-Arab) vocabulary.
  - All 4 options and all words in the sentence must be universally known everyday words.
  - Strictly NO obscure dictionary words (معاجم قديمة), archaic vocabulary, or regional dialect spellings.
- **Ambiguity Rules:**
  - The sentence context must yield EXACTLY ONE defensible reading among the 4 choices.
  - The 3 distractors must be indisputably rejected by sentence syntax, grammar, or physical logic.
  - Zero Tashkeel Dependency: All 4 choices must differ through unvoweled letter DOT restoration, NEVER merely through short vowels (harakat: fatha, damma, kasra).
  - Visual skeleton must be positionally and topologically valid for all 4 options.
- **RYO-Specific Trap Rules:**
  - Never confuse "4 words share the same skeleton" with a good RYO puzzle.
  - Weak RYO: The correct answer is obvious immediately from syntax and distractors are meaningless noise.
  - Strong RYO: A familiar wrong reading is genuinely tempting from early context, but a later semantic or grammatical clue resolves the intended reading:
    $$\text{Tempting first interpretation} \longrightarrow \text{Notice decisive context clue} \longrightarrow \text{Correct interpretation} \longrightarrow \text{"Aha!"}$$
- **Anti-Patterns:**
  - ❌ Full-sentence dot removal (creates excessive cognitive deciphering friction; rejected as default).
  - ❌ Using rare/uncommon words to artificially inflate difficulty.
  - ❌ Distractors that differ only by vowel marks (tashkeel).
  - ❌ Broken or disconnected Arabic glyphs from unverified font fallback.
- **QA Requirements:**
  - Verify that all 4 candidate options share the exact same unpointed letter skeleton.
  - Verify that exactly one option satisfies sentence semantics and syntax.
  - Verify 100% lexical familiarity of all 4 choices across the Arab world.
  - Perform visual inspection of the rendered target skeleton to verify ligature connectivity, correct RTL flow, and total absence of dots on the target.
- **Concrete Arabic Examples:**
  - *Example 1 (RYO — Semantic Priming Cliché vs Syntax):* «وَجَدَ الطِّفْلُ كُرَتَهُ المَفْقُودَةَ [ ... ] السَّرِيرِ بَعْدَ غِيَابٍ» — Target skeleton `ٮحٮ`. Options: (تَحْت / بَحَثَ / نَحْت / يَحُثّ). «وجد» makes «بحث» ungrammatical; spatial syntax strictly resolves to «تَحْتَ».
  - *Example 2 (Moving XO — Rapid Living-Room Deduction):* «أَخْرَجَ الخَبَّازُ الـ [ ... ] السَّاخِنَ مِنَ الفُرْنِ فِي الصَّبَاحِ» — Target skeleton `حٮر`. Options: (خُبْز / حِبْر / خَبَر / خَيْر). Baker + hot from oven resolves instantly to «خُبْز» in 6 seconds.
- **Distinction:** Differs from `dot-shift` because `dot-shift` actively adds, moves, or removes a dot to transform one word into another, whereas `dotless-disambiguation` starts from an undotted target skeleton and uses sentence context to recover the intended dotted word.
- **Scalability:** `HIGH` (Dozens of rich, everyday Arabic skeleton roots provide extensive combinatorial depth).
- **Asset Req:** High-contrast typographic vector layout (1920×1080) with neutral framing of the undotted target word.

---

### 11. `dot-shift` (تحويل الكلمات بنقل وتغيير النقاط)
- **Player Solve:** تحريك أو إضافة أو إزالة نقطة من رسم حروف الكلمة لتوليد كلمة عربية جديدة تطابق دلالة معينة.
- **Scope Identity:** Orthographic transformation on the same base letter skeleton (رسم الحروف).
- **Interaction Shapes:**
  - Shape A: Adding a single dot to change the word (e.g., علم ➔ غلم؟ لا: حبر ➔ خبر).
  - Shape B: Moving a dot from one letter to another on the skeleton (e.g., بكر ➔ يكر/نكر).
  - Shape C: Changing a dot from below to above (e.g., جبل ➔ خبل).
- **Mechanic Fit:**
  - Moving XO: `EXCELLENT` (Sudden visual insight).
  - RYO: `EXCELLENT` (High satisfaction on spotting the dot shift).
  - Bomb: `EXCELLENT` (Rapid orthographic shift under pressure).
  - Closest: `DO_NOT_FORCE` (Categorical word solve; distance has no meaning).
- **Mechanic Notes:** Shared screen shows the starting word. Phone lists 4 candidate words.
- **Target Solve Time:** 8–11 seconds.
- **Concrete Arabic Examples:**
  - «بنقل نقطة واحدة فقط من مكانها في كلمة (نمل)، ما الكلمة الجديدة التي تعني شجرة التمر؟» ➔ نخل (نقل نقطة النون لتصبح خاء).
  - «بإضافة نقطة واحدة فقط على أحد حروف كلمة (حبر)، ما الكلمة التي تعني نبأ أو معلومة؟» ➔ خبر (إضافة نقطة فوق الحاء).
- **Anti-Patterns:** Shifting dots to create archaic, non-standard words.
- **Distinction:** Differs from `dotless-disambiguation` because `dot-shift` actively adds, moves, or removes a dot to transform one word into another, whereas `dotless-disambiguation` starts from an undotted target skeleton and uses sentence context to recover the intended dotted word.
- **Scalability:** `HIGH`.
- **Asset Req:** High-contrast typographic vector layout.

---

### 12. `letter-pattern-progression` (متتاليات الحروف والأبجدية)
- **Player Solve:** استنتاج القاعدة الحاكمة لمتتالية من الحروف العربية وإكمال الحرف الناقص.
- **Scope Identity:** Alphabetical skip-logic and sequence deduction.
- **Interaction Shapes:**
  - Shape A: Constant alphabetical skip (e.g. +2 letters).
  - Shape B: Alternating dotted and undotted letters (معجم / مهمل).
  - Shape C: Progressive letter anatomy (e.g. shapes with 1 loop, 2 loops).
- **Mechanic Fit:**
  - Moving XO: `EXCELLENT`.
  - RYO: `EXCELLENT`.
  - Bomb: `GOOD`.
  - Closest: `DO_NOT_FORCE`.
- **Target Solve Time:** 8–12 seconds.
- **Concrete Arabic Examples:**
  - «ما الحرف التالي في المتتالية: (أ · ت · ج · خ · ...)؟» (تخطي حرف واحد في كل خطوة: ب، ث، ح) ➔ ز.
  - «متتالية تتناوب بين حرف منقوط وحرف غير منقوط: (ب · ر · ت · د · ...) ما الحرف التالي؟» ➔ ن.
- **Anti-Patterns:** Arbitrary sequences without a universally inferable logic.
- **Distinction:** Pattern progression of letters rather than numbers.
- **Scalability:** `HIGH`.
- **Asset Req:** Clean typography.

---

### 13. `word-inside-word` (كلمة في بطن كلمة)
- **Player Solve:** استخراج كلمة ذات دلالة مستقلة موجودة ككتلة حروف متصلة كاملة داخل كلمة أخرى أطول.
- **Scope Identity:** Substring extraction within a single word.
- **Interaction Shapes:**
  - Shape A: Extracting a 3-letter noun inside a 5-letter word.
  - Shape B: Identifying the nested word based on a semantic clue.
- **Mechanic Fit:**
  - Moving XO: `EXCELLENT`.
  - RYO: `EXCELLENT`.
  - Bomb: `EXCELLENT`.
  - Closest: `DO_NOT_FORCE`.
- **Target Solve Time:** 7–10 seconds.
- **Concrete Arabic Examples:**
  - «ما اسم الفاكهة الموجود ككلمة متصلة كاملة داخل كلمة (كرمان)؟» ➔ رمان.
  - «ما العضو البشري المخبأ داخل كلمة (معمار)؟» ➔ عمار؟ لا: داخل كلمة (منسف) ➔ أنف؟ كلمة (قوارب) ➔ قارب. مثال محكم: «ما اسم المعدن النفيس المخبأ داخل كلمة (مذهب)؟» ➔ ذهب.
- **Anti-Patterns:** Permuted letters (that is an anagram). The substring must be contiguous.
- **Distinction:** Contiguous substring inside one word, unlike `hidden-word` which spans multiple words.
- **Scalability:** `HIGH`.
- **Asset Req:** Clean typography.

---

### 14. `arabic-cipher-dhad` (شفرات الحروف والرموز البسيطة)
- **Player Solve:** فك تشفير كلمة عربية قصيرة باستعمال مفتاح تشفير رمزي أو رقمي بصري بسيط.
- **Scope Identity:** Visual cipher and 1-to-1 symbol substitution for Arabic letters.
- **Interaction Shapes:**
  - Shape A: 4 visual geometric icons mapping to 4 letters to form a word.
  - Shape B: Numbered alphabet positions forming a 3-letter word.
- **Mechanic Fit:**
  - Moving XO: `EXCELLENT`.
  - RYO: `GOOD`.
  - Bomb: `LIMITED`.
  - Closest: `DO_NOT_FORCE`.
- **Target Solve Time:** 10–14 seconds.
- **Concrete Arabic Examples:**
  - «مفتاح شفرة: (★ = ق)، (▲ = ل)، (● = م). ما الكلمة المشفرة بالرموز: ★ ▲ ● ؟» ➔ قلم.
- **Anti-Patterns:** Cryptic multi-step ciphers requiring pen and paper. Keep substitution 1-to-1 with max 3–4 letters.
- **Distinction:** Symbolic translation key for Arabic script.
- **Scalability:** `HIGH`.
- **Asset Req:** High-contrast vector icons and typography.

---

### 15. `word-ladder-mini` (سلالم الكلمات المصغرة)
- **Player Solve:** الانتقال من كلمة بداية إلى كلمة هدف بتغيير حرف واحد في كل خطوة، وتحديد الكلمة الوسطية.
- **Scope Identity:** 3-step word mutation pathway.
- **Interaction Shapes:**
  - Shape A: Start Word ➔ [ ? ] ➔ Target Word (mutating one letter per step).
- **Mechanic Fit:**
  - Moving XO: `EXCELLENT`.
  - RYO: `GOOD`.
  - Bomb: `LIMITED`.
  - Closest: `DO_NOT_FORCE`.
- **Target Solve Time:** 9–13 seconds.
- **Concrete Arabic Examples:**
  - «سلم كلمات يربط بين (سيف) و(صوت) بتغيير حرف واحد في كل خطوة: (سيف ➔ صيف ➔ [ ? ] ➔ صوت). ما الكلمة المفقودة؟» ➔ صيت.
- **Anti-Patterns:** Word ladders requiring more than 2 intermediate steps in 15 seconds.
- **Distinction:** Multi-step path linking two words.
- **Scalability:** `MEDIUM`.
- **Asset Req:** Clean vertical or horizontal ladder graphic.

---

## 5. Mechanic Compatibility Matrix

| # | Family Slug | Arabic Name | Moving XO | RYO | Bomb | Closest | Primary Media | Typical Phone Interaction |
|---|---|---|:---:|:---:|:---:|:---:|---|---|
| 1 | `plural-form` | مفرد وجمع الكلمات | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | Composed picture | Match (typed) |
| 2 | `anagram-rearrange` | إعادة ترتيب الحروف | **EXCELLENT** | **EXCELLENT** | **GOOD** | DO_NOT_FORCE | Typographic Vector | Multiple Choice (4 words) |
| 3 | `add-letter` | إضافة حرف لتوليد كلمة | **EXCELLENT** | **EXCELLENT** | **EXCELLENT** | DO_NOT_FORCE | Text Layout | Multiple Choice (4 letters) |
| 4 | `remove-letter` | حذف حرف لتوليد معنى | **EXCELLENT** | **EXCELLENT** | **EXCELLENT** | DO_NOT_FORCE | Text Layout | Multiple Choice (4 letters) |
| 5 | `substitute-letter` | استبدال حرف لتغيير الدلالة | **EXCELLENT** | **EXCELLENT** | **EXCELLENT** | DO_NOT_FORCE | Text Layout | Multiple Choice (4 pairs) |
| 6 | `hidden-word` | الكلمة المخبأة بين الكلمات | **EXCELLENT** | **EXCELLENT** | **GOOD** | DO_NOT_FORCE | Text Layout | Multiple Choice (4 words) |
| 7 | `shared-letter-completion` | الحرف المشترك لإكمال الكلمات | **EXCELLENT** | **EXCELLENT** | **EXCELLENT** | DO_NOT_FORCE | Typographic Vector | Multiple Choice (4 letters) |
| 8 | `palindrome-symmetry` | الكلمات والجمل المتناظرة | **EXCELLENT** | **GOOD** | **LIMITED** | DO_NOT_FORCE | Text Layout | Multiple Choice (4 words) |
| 9 | `letter-subtraction-math` | معادلات طرح وجمع الحروف | **EXCELLENT** | **EXCELLENT** | **GOOD** | DO_NOT_FORCE | Text Layout | Multiple Choice (4 words) |
| 10 | `dotless-disambiguation` | قراءة الكلام بدون نقاط | **EXCELLENT** | **EXCELLENT** | **LIMITED** | DO_NOT_FORCE | Typographic Vector | Multiple Choice (4 words) |
| 11 | `dot-shift` | تحويل الكلمات بنقل النقاط | **EXCELLENT** | **EXCELLENT** | **EXCELLENT** | DO_NOT_FORCE | Typographic Vector | Multiple Choice (4 words) |
| 12 | `letter-pattern-progression` | متتاليات الحروف والأبجدية | **EXCELLENT** | **EXCELLENT** | **GOOD** | DO_NOT_FORCE | Text Layout | Multiple Choice (4 letters) |
| 13 | `word-inside-word` | كلمة في بطن كلمة | **EXCELLENT** | **EXCELLENT** | **EXCELLENT** | DO_NOT_FORCE | Text Layout | Multiple Choice (4 words) |
| 14 | `arabic-cipher-dhad` | شفرات الحروف والرموز | **EXCELLENT** | **GOOD** | **LIMITED** | DO_NOT_FORCE | Typographic Vector | Multiple Choice (4 words) |
| 15 | `word-ladder-mini` | سلالم الكلمات المصغرة | **EXCELLENT** | **GOOD** | **LIMITED** | DO_NOT_FORCE | Text Layout | Multiple Choice (4 words) |
| 16 | `wordle-single-guess` | ووردل بتخمينة واحدة | **EXCELLENT** | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Composed tiles | Multiple Choice (4 words) |
| 17 | `alphabet-counts` | من لغتنا | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Text only | 1D Numeric Slider |
| 18 | `alphabet-position` | وين في الترتيب؟ (موقوفة) | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Text only | 1D Slider (Between Anchors) |
| 19 | `classic-riddle` | فوازير | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text only | Multiple Choice (4 options) |
| 20 | `proverb-completion` | كمّل المثل | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text only | Multiple Choice (4 options) |
| 21 | `word-completion` | كمّل الكلمة | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Composed picture | Multiple Choice (4 options) |
| 22 | `antonym` | وش عكسها؟ | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text only | Multiple Choice (4 options) |
| 23 | `picture-initials` | أول حرف | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | Image (drawn) | Match (typed word) |
| 24 | `bomb-first-letters` | ألعاب الحروف | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | Composed picture | Match (typed) |
| 25 | `odd-word-place` | وين الكلمة الغريبة؟ | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Composed picture | Closest slider (between two anchors) |
| 26 | `survivor-words` | كم كلمة نجت؟ | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Composed picture | Closest slider (0—45) |
| 27 | `word-paths` | كم طريق للكلمة؟ | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Composed picture | Closest slider (0—40) |
| 28 | `column-words` | الأعمدة المتحركة | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Composed picture | Closest slider (0—24) |
| 29 | `synonym` | وش مرادفها؟ | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | Text only | Multiple Choice (4 options) |
| 30 | `odd-letter-spot` | وين الحرف المختلف؟ | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Composed picture | Closest slider (between two anchors) |
| 31 | `sentence-dots-count` | كم نقطة في الجملة؟ | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Composed picture | Closest slider (0—55) |
| 32 | `letter-hunt-board` | كم مرة ظهر الحرف؟ | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Composed picture | Closest slider (0—30) |
| 33 | `sentence-dotted-ratio` | نسبة الحروف المنقوطة | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Composed picture | Closest slider (0%—100%) |
| 34 | `word-backwards` | الكلمة المقلوبة | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | DO_NOT_FORCE | Composed picture | Match (typed) |
| 35 | `one-word-fits` | كلمة تركب على الثلاث | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | Composed picture | Multiple Choice (4 options) |
| 36 | `picture-proverb` | المثل بالرسمات | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | Composed picture | Match (typed) |
| 37 | `two-meanings` | كلمة لها معنيين | **EXCELLENT** | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | Composed picture | Match (typed) |
| 38 | `tongue-twister` | قولها بدون ما تغلط | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | **EXCELLENT** | Audio | 1D Numeric Slider |

---

## 6. Closest Dedicated Review (Wordplay & Letters)

In Puzzles World, Closest must remain **reasoning-derived estimation**, never trivia recall (§23.11).  
**Runtime Reality:** Akwaan runtime does NOT support 2D minimaps, coordinate pickers, or spatial screen tapping. All Closest interactions use 1D continuous or discrete sliders, or Between-Two-Anchors.

Because language is fundamentally categorical (a letter or word is either correct or not), forcing sliders onto linguistic answers is an authoring anti-pattern. Following the formal retirement of `dot-count` (where visible-dot counting degraded into mechanical manual tallying without puzzle discovery), Closest is rated `DO_NOT_FORCE` across all 15 Families in `wordplay-letters`.

### Wordplay Closest Guidance:
- `DO_NOT_FORCE` across Scope: Linguistic meaning and orthography are categorical; discrete or continuous proximity scoring has no natural semantic distance metric.
- Do NOT invent artificial numeric wrappers for language (e.g. letter index sliders, character count sliders).

### Explicitly Rejected Fake Closest Adaptations in Wordplay:
- ❌ Direct visible-dot counting on text (`dot-count` retired: mechanical tallying).
- ❌ Encoding alphabetical position as a slider (e.g. «أي حرف يكمل الكلمة؟ اختر رقمه من 1 إلى 28»).
- ❌ Sliders for `plural-form` or anagrams.
- ❌ Counting vowel marks (tashkeel/tanween).

---

## 7. Overlap Audit & Scope Routing Rules

| Scope | Primary Cognitive Identity | Operational Routing Invariant |
|---|---|---|
| **`wordplay-letters`**<br>(التلاعب بالكلمات والحروف) | **Language itself is the material to inspect, manipulate, reassemble, or decode.** | **RULE:** The puzzle manipulates Arabic letters, orthographic dots, familiar plurals, or anagrams. **No factual trivia dressed in words.** |
| **`spot-the-error`**<br>(اكتشف الخطأ) | **Infer an objective rule, then locate what breaks it.** | **ROUTING:** If letters form an intruder puzzle where an emergent rule must be inferred (e.g., finding the word without dotted letters), route to **`spot-the-error`** (`intruder-element`). (If the task is finding a hidden word or anagram, it belongs to `wordplay-letters`). |
| **`numbers-estimation`**<br>(أرقام وتقديرات) | **Playful numerical intuition and mental calculation.** | **ROUTING:** If calculating numerical quantities, equations, or estimates, route to **`numbers-estimation`**. |
| **`observation-illusions`**<br>(قوة الملاحظة والخداع البصري) | **The answer already exists in the static scene; player must notice it.** | **ROUTING:** If finding a disguised visual element in a graphic drawing, route to **`observation-illusions`**. |

---

## 8. Generation Scalability

| Scalability Tier | Families Included | Justification |
|---|---|---|
| **HIGH** | `plural-form`, `anagram-rearrange`, `add-letter`, `remove-letter`, `substitute-letter`, `hidden-word`, `shared-letter-completion`, `letter-subtraction-math`, `dotless-disambiguation`, `dot-shift`, `letter-pattern-progression`, `word-inside-word`, `arabic-cipher-dhad` | Enormous combinatorial depth across the vocabulary of Modern Standard Arabic and standard 28-letter permutations. |
| **MEDIUM** | `palindrome-symmetry`, `word-ladder-mini` | Palindromes and tightly constrained 3-step word mutation ladders require curated linguistic crafting. |
| **SPECIALIZED** | — | No approved family in Wordplay is restricted to specialized tier; Arabic vocabulary depth readily supports sustained play. |

---

## 9. Batch-Level Variety Rules

When generating or reviewing an authored batch for `wordplay-letters`:
1. **Max Single Family Concentration:** No single Family may exceed **25%** of a batch (e.g. max 3 items of the same Family in a 12-item batch).
2. **Consecutive Repetition Limit:** No more than **2 consecutive items** from the same Family.
3. **Cognitive Operation Rotation:** A batch of 12 items must include at least **4 distinct Families** spanning at least 3 distinct linguistic modalities:
   - *Modality A (Morphology & Lexical Recognition):* `plural-form`, `word-inside-word`, `hidden-word`.
   - *Modality B (Letter Permutation & Transformation):* `anagram-rearrange`, `add-letter`, `remove-letter`, `substitute-letter`, `letter-subtraction-math`, `word-ladder-mini`.
   - *Modality C (Orthography, Dots & Codes):* `dotless-disambiguation`, `dot-shift`, `palindrome-symmetry`, `letter-pattern-progression`, `arabic-cipher-dhad`.
4. **Zero Word Duplication:** Never reuse the same base Arabic word across multiple items in the same batch.
5. **Dynamic Shuffling:** Note that answer option presentation order is randomized dynamically at session runtime by the game engine; authors should write clear, distinct distractors without worrying about artificial manual position balancing.

---

## 10. Library Evolution Rules

1. **Discovery & Proposal:** A new interaction shape must be documented using all 14 standard contract fields.
2. **Distinctness Proof:** The author must prove that none of the 15 approved Families can naturally accommodate the cognitive operation without diluting its identity.
3. **Boundary Audit:** Must pass the overlap check against `spot-the-error` and `numbers-estimation`.
4. **Mechanic Feasibility:** Must have at least 2 mechanics rated `GOOD` or `EXCELLENT`.
5. **Human Product Sign-Off:** Canonical promotion requires formal Human Product Review approval.
6. **Generator Write Protection:** Content generation scripts must strictly read from the registered library and **NEVER** write or declare new canonical Families during batch authoring.

---

## 10b. Product Selection — 2026-11-24 (Human Product Decision)

The owner reviewed this World's question types on 2026-11-24 and narrowed what
the engine generates to the families he chose. Rows 16–18 of the matrix in §5
were **approved by him that day** and are canonical. Of rows 1–15, two are
active — `anagram-rearrange` and `dotless-disambiguation` (paused again on
2026-11-27: a famous phrase without its dots reads itself) — and the other
thirteen stay in the library with their ratings, **paused**: nothing is deleted,
and a family returns to generation by changing its `status` in the catalog.

The same two tests as the rest of this World: the item is **solved, not
recalled**, and local colour is decoration, never a fact the player must know.
One level of difficulty: **medium**.

القنبلة was paused for every written family here (`pausedFor: ["bomb"]`): a
Bomb item must carry a picture. Since 2026-11-27 it draws one family of its
own, `bomb-first-letters`, which the engine composes.

| Key | What it asks | Example | Answer |
|---|---|---|---|
| `anagram-rearrange` | Rearrange the letters, **with a hint that fixes the answer** | رتّبها وتطلع فاكهة: ز، م، و | موز |
| `dotless-disambiguation` | Read a familiar phrase written without its dots | «الصٮر مڡٮاح الڡرح» | الصبر مفتاح الفرج |
| `wordle-single-guess` | One or two guesses drawn as coloured tiles, four options, one fits | drawn: ح(grey) ب(green) ل(yellow) — لبن، خبز، كبد، كلب؟ | لبن |
| `alphabet-counts` | A count over the alphabet nobody has memorised (slider) | كم نقطة في حروف الأبجدية العربية كلها؟ | 22 |
| `alphabet-position` | Where a letter sits in an order everyone knows (between-anchors: a bare line, two labelled ends, no numbers; the target is never in the middle fifth) | بين «أ» و«ي»، وين حرف القاف؟ | letter 21 of 28 |

Per-family rules added by this decision:

- `anagram-rearrange` — Arabic letters rearrange into several words (ب، ح، ر
  gives بحر، حرب، ربح، حبر). The prompt **always** carries a hint that leaves
  exactly one answer, and that hint must rule out every other word the letters
  can make.
- `dotless-disambiguation` — a dotless string reads more than one way, so use
  only well-known proverbs and set phrases, where the meaning settles the
  reading. Answer by choosing between readings, or ask for one word of the
  phrase; never ask the player to type the whole sentence.
- `wordle-single-guess` — drawn by the engine, never written by the model:
  green in its place, bright yellow (the owner's choice) in the word but
  elsewhere, grey not in the word, with the key under the tiles. Always
  options, never typed: several words can fit one set of colours. The engine
  proves one option fits and that each wrong option breaks a stated tile.
  Three or four different letters; common words only.
- `alphabet-counts` — the count must be checkable by listing the letters.
  Answered on the slider, so it follows the Closest rule of this World: exact
  and computable by us, not reachable exactly in the time.
- `alphabet-position` — a **between-anchors** slider: the players see a bare
  line with the first letter on its right and the last on its left, as Arabic
  reads, and no numbers, and place a mark. Use the standard 28-letter order
  (أ ب ت ث ج ح خ د ذ ر ز س ش ص ض ط ظ ع غ ف ق ك ل م ن هـ و ي); the answer is the
  letter's place in it, stored as counted from the left end. The prompt names
  both ends and the letter, and never a number. The target is never in the
  middle fifth of the line (letters 12–17) and not the first or last three
  letters.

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
| `classic-riddle` | A well-known riddle with a one-word answer | شي له أسنان وما يعض؟ | المشط |
| `proverb-completion` | The ending of a proverb people really use | اللي ما يعرف الصقر… | يشويه |
| `word-completion` | A common word with some letters blanked | م ـ ت ـ ف ـ ى | مستشفى |
| `antonym` | The opposite of an everyday word | وش عكس كلمة «الكرم»؟ | البخل |

Rejected the same day: «اقراها بالعكس» (what a word becomes read backwards) —
the answer is one of the options on the phone, so it is simply read off.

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

---

## Every challenge, drawn — owner decision 2026-11-27

The owner asked that every Puzzles Scope serve all four challenges. The engine
draws these families itself and proves each answer from its own drawing; none
is shared between إكس أو and اقرأ خصمك: `bomb-first-letters` (القنبلة).

القنبلة asks a drawing by name only when the drawing is listed in
`backend/assets/drawn-things/bomb-names.txt` with every name a player may type
for it. Numbers are accepted in Western digits, Arabic digits and words.

## 11. Machine-Readable Family Catalog

The block below is the structured form of the 15 canonical families approved for this Scope in §4 and §5 above. It exists so the engine can inspect family identities, modalities, and mechanic fit deterministically without parsing unstructured prose.

```akwaan-families
{
  "version": 1,
  "scope": "puzzles.wordplay-letters",
  "families": [
    {
      "familyKey": "plural-form",
      "name": "مفرد وجمع الكلمات",
      "description": "بطاقة مرسومة على نفس قالب الكلمات المقلوبة وبدون نقاط: تظهر كلمة عربية والمطلوب كتابة جمعها أو مفردها في القنبلة.",
      "playerSolve": "قراءة الكلمة في البطاقة وكتابة جمعها أو مفردها الصحيح بسرعة.",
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
          "key": "to-plural",
          "name": "هات الجمع",
          "brief": "A drawn card showing a singular Arabic word; type its standard plural."
        },
        {
          "key": "to-singular",
          "name": "هات المفرد",
          "brief": "A drawn card showing a plural Arabic word; type its standard singular."
        }
      ],
      "capacity": 120
    },
    {
      "familyKey": "anagram-rearrange",
      "name": "إعادة ترتيب الحروف والكلمات المبعثرة",
      "description": "فك تبعثر حروف كلمة شائعة وإعادة تجميعها",
      "playerSolve": "فك تبعثر مجموعة حروف محددة وتركيبها ذهنياً لتكوين كلمة عربية ذات معنى محدد",
      "modality": "letter-permutation",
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
      "pausedFor": [
        "bomb",
        "read-your-opponent"
      ],
      "variants": [
        {
          "key": "food-and-fruit",
          "name": "أكل وفاكهة",
          "brief": "The hint is a food, a fruit or a drink. Name the kind in ONE word and stop («فاكهة», «حيوان», «مهنة»): never describe the answer — no colour, size, taste, use or place. Wording: «رتّبها وتطلع <الكلمة>: ح، ر، و، ف»."
        },
        {
          "key": "animals",
          "name": "حيوانات",
          "brief": "The hint is an animal or a bird. Name the kind in ONE word and stop («فاكهة», «حيوان», «مهنة»): never describe the answer — no colour, size, taste, use or place. Wording: «رتّبها وتطلع <الكلمة>: ح، ر، و، ف»."
        },
        {
          "key": "around-the-house",
          "name": "في البيت",
          "brief": "The hint is something found at home. Name the kind in ONE word and stop («فاكهة», «حيوان», «مهنة»): never describe the answer — no colour, size, taste, use or place. Wording: «رتّبها وتطلع <الكلمة>: ح، ر، و، ف»."
        },
        {
          "key": "sports-and-play",
          "name": "رياضة ولعب",
          "brief": "The hint is a sport, a game or something used in one. Name the kind in ONE word and stop («فاكهة», «حيوان», «مهنة»): never describe the answer — no colour, size, taste, use or place. Wording: «رتّبها وتطلع <الكلمة>: ح، ر، و، ف»."
        },
        {
          "key": "jobs",
          "name": "مهن",
          "brief": "The hint is a job. Name the kind in ONE word and stop («فاكهة», «حيوان», «مهنة»): never describe the answer — no colour, size, taste, use or place. Wording: «رتّبها وتطلع <الكلمة>: ح، ر، و، ف»."
        },
        {
          "key": "on-the-road",
          "name": "في الشارع",
          "brief": "The hint is something seen on the road or a way of getting around. Name the kind in ONE word and stop («فاكهة», «حيوان», «مهنة»): never describe the answer — no colour, size, taste, use or place. Wording: «رتّبها وتطلع <الكلمة>: ح، ر، و، ف»."
        }
      ],
      "capacity": 60,
      "status": "paused",
      "pausedReason": "Owner review 2026-12-25: يعرفها الكل."
    },
    {
      "familyKey": "add-letter",
      "name": "إضافة حرف لتوليد كلمة جديدة",
      "description": "إضافة حرف واحد لكلمة لتوليد كلمة جديدة تلبي الوصف",
      "playerSolve": "تحديد الحرف الواحد الذي إذا أُضيف للكلمة ينتج كلمة جديدة تطابق دلالة مطلوبة",
      "modality": "letter-permutation",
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
      "familyKey": "remove-letter",
      "name": "حذف حرف لتوليد معنى جديد",
      "description": "حذف حرف من كلمة لتوليد معنى جديد",
      "playerSolve": "تحديد الحرف الذي بحذفه تتحول الكلمة إلى كلمة أخرى تطابق المعنى المطلوب",
      "modality": "letter-permutation",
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
      "familyKey": "substitute-letter",
      "name": "استبدال حرف لتغيير الدلالة",
      "description": "استبدال حرف واحد فقط بحرف آخر لتغيير المعنى",
      "playerSolve": "استبدال حرف واحد فقط بحرف آخر في موقع محدد لتغيير دلالة الكلمة بالكامل",
      "modality": "letter-permutation",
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
      "familyKey": "hidden-word",
      "name": "الكلمة المخبأة بين ثنايا الجملة",
      "description": "استخراج كلمة مخبأة عبر تقاطع كلمتين متتاليتين في جملة",
      "playerSolve": "العثور على كلمة عربية ذات معنى محدد مخبأة بتتابع حروفها عبر كلمتين متجاورتين",
      "modality": "morphology-lexical",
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
      "familyKey": "shared-letter-completion",
      "name": "الحرف المشترك لإكمال الكلمات",
      "description": "اكتشاف الحرف الواحد المكمل لعدة كلمات ناقصة",
      "playerSolve": "اكتشاف الحرف الهجائي الواحد الذي يصلح وضعه في الفراغ لإكمال 3 أو 4 كلمات مختلفة",
      "modality": "letter-permutation",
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
      "familyKey": "palindrome-symmetry",
      "name": "الكلمات والجمل المتناظرة طردياً وعكسياً",
      "description": "فحص التناظر الثنائي للكلمات التي تقرأ طردياً وعكسياً",
      "playerSolve": "فحص الكلمات لاكتشاف التناظر اللفظي الذي يقرأ بنفس الترتيب من اليمين واليسار",
      "modality": "orthography-dots",
      "scalability": "MEDIUM",
      "mechanicFit": {
        "moving-xo": "EXCELLENT",
        "read-your-opponent": "GOOD",
        "bomb": "LIMITED",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "status": "paused",
      "pausedReason": "Not in the 2026-11-24 product selection for this World."
    },
    {
      "familyKey": "letter-subtraction-math",
      "name": "معادلات طرح وجمع الحروف اللفظية",
      "description": "معادلات لفظية بسيطة لطرح وجمع الحروف",
      "playerSolve": "إجراء عمليات حسابية لفظية بإضافة أو حذف حروف من كلمات للوصول إلى الكلمة الناتجة",
      "modality": "letter-permutation",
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
      "familyKey": "dotless-disambiguation",
      "name": "قراءة الكلام بدون نقاط",
      "description": "تمييز الكلمة المقصودة من بين كلمات تشترك في نفس الرسم المجرد غير المنقوط بالاعتماد على سياق الجملة",
      "playerSolve": "تمييز الكلمة الصحيحة المجردة من النقاط بالاعتماد الحصري على السياق اللغوي للجملة",
      "modality": "orthography-dots",
      "scalability": "HIGH",
      "mechanicFit": {
        "moving-xo": "EXCELLENT",
        "read-your-opponent": "EXCELLENT",
        "bomb": "LIMITED",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "status": "paused",
      "pausedReason": "Owner 2026-11-27: a famous phrase without its dots reads itself — trivial. Paused until a harder form is approved."
    },
    {
      "familyKey": "dot-shift",
      "name": "تحويل الكلمات بنقل وتغيير النقاط",
      "description": "نقل أو تحريك أو إضافة نقطة على نفس رسم الحروف لتوليد كلمة جديدة",
      "playerSolve": "تغيير مواقع أو عدد النقاط على رسم الكلمة لتوليد كلمة جديدة تطابق دلالة مطلوبة",
      "modality": "orthography-dots",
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
      "familyKey": "letter-pattern-progression",
      "name": "متتاليات الحروف والأبجدية",
      "description": "متتالية حروف عربية وفق نمط أبجدي أو إعجامي منتظم",
      "playerSolve": "استنتاج الحرف الناقص في متتالية حروف تتبع قاعدة أبجدية أو تركيبية محددة",
      "modality": "orthography-dots",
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
      "familyKey": "word-inside-word",
      "name": "كلمة في بطن كلمة",
      "description": "استخراج كلمة ذات معنى مستقل موجودة ككتلة متصلة كاملة داخل كلمة أخرى",
      "playerSolve": "العثور على كلمة فرعية كاملة المعنى كامنة داخل بنية كلمة رئيسية أكبر",
      "modality": "morphology-lexical",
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
      "familyKey": "arabic-cipher-dhad",
      "name": "شفرات الحروف والرموز البسيطة",
      "description": "فك شفرة كلمة عربية قصيرة باستعمال مفتاح رموز بصري مباشر",
      "playerSolve": "فك شفرة كلمة باستبدال الرموز أو الأرقام بالحروف العربية المقابلة لها وفق مفتاح محدد",
      "modality": "orthography-dots",
      "scalability": "HIGH",
      "mechanicFit": {
        "moving-xo": "EXCELLENT",
        "read-your-opponent": "GOOD",
        "bomb": "LIMITED",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "status": "paused",
      "pausedReason": "Not in the 2026-11-24 product selection for this World."
    },
    {
      "familyKey": "word-ladder-mini",
      "name": "سلالم الكلمات المصغرة",
      "description": "سلم كلمات مصغر من 3 خطوات بتغيير حرف واحد في كل خطوة",
      "playerSolve": "الانتقال من كلمة إلى كلمة أخرى عبر خطوة وسيطة بتغيير حرف واحد فقط في كل مرحلة",
      "modality": "letter-permutation",
      "scalability": "MEDIUM",
      "mechanicFit": {
        "moving-xo": "EXCELLENT",
        "read-your-opponent": "GOOD",
        "bomb": "LIMITED",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "multiple_choice"
      ],
      "status": "paused",
      "pausedReason": "Not in the 2026-11-24 product selection for this World."
    },
    {
      "familyKey": "wordle-single-guess",
      "name": "ووردل بتخمينة واحدة",
      "description": "تخمينة لكلمة مخفية تُرسم مربعات ملونة (أخضر: الحرف في مكانه، أصفر: موجود ومكانه غلط، رمادي: مو موجود) ومفتاح الألوان تحتها، وأربع كلمات واحدة منها فقط توافق كل الألوان. المحرك يختار الكلمة ويلوّن التخمينة ويرسمها. (قرار المالك 2026-11-27: الصياغة النصية بالإيموجي كانت مبهمة.)",
      "playerSolve": "استبعاد كل اختيار يخالف لوناً واحداً على الأقل حتى تبقى كلمة واحدة.",
      "modality": "composed-visual",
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
      "variants": [
        {
          "key": "three-letters",
          "name": "ثلاث حروف",
          "brief": "One drawn guess of three letters."
        },
        {
          "key": "four-letters",
          "name": "أربع حروف",
          "brief": "One drawn guess of four letters."
        },
        {
          "key": "two-guesses",
          "name": "تخمينتين",
          "brief": "Two drawn guesses of four letters; the answer agrees with both.",
          "status": "paused",
          "pausedReason": "Owner review 2026-12-25: one guess, green and grey only."
        }
      ],
      "capacity": 140
    },
    {
      "familyKey": "alphabet-counts",
      "name": "من لغتنا",
      "description": "عدّ خاصية في الأبجدية العربية أو في قائمة كلمات يعرفها الجميع (عدد النقاط، الحروف بلا نقاط) لا يحفظ أحد عددها.",
      "playerSolve": "استحضار الحروف في الذهن وتقدير العدد دون كتابتها.",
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
          "key": "dotless-letters",
          "name": "حروف بدون نقط",
          "brief": "How many letters of the alphabet have no dot."
        },
        {
          "key": "total-dots",
          "name": "مجموع النقط",
          "brief": "How many dots there are across a stated set of letters — the whole alphabet, or the letters with dots above."
        },
        {
          "key": "non-connecting",
          "name": "حروف ما تتصل",
          "brief": "How many letters do not join to the letter after them."
        },
        {
          "key": "letters-in-names",
          "name": "حروف أسماء معروفة",
          "brief": "How many letters it takes to write a familiar closed set of names: the days of the week, the months of one calendar."
        },
        {
          "key": "dots-above-or-below",
          "name": "نقط فوق وتحت",
          "brief": "How many letters carry their dots above, or below."
        }
      ],
      "status": "paused",
      "pausedReason": "Owner review 2026-12-25: تحتاج ورقة وقلم."
    },
    {
      "familyKey": "alphabet-position",
      "name": "وين في الترتيب؟",
      "description": "وضع حرف في مكانه من ترتيب يعرفه الجميع (الأبجدية، صف من لوحة مفاتيح الجوال) على خط بين أول حرف وآخر حرف.",
      "playerSolve": "تحويل ترتيب محفوظ إلى موضع نسبي على خط.",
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
          "key": "alphabet-order",
          "name": "ترتيب الأبجدية",
          "brief": "A letter in the standard 28-letter order, between «أ» and «ي»."
        },
        {
          "key": "letter-subset",
          "name": "بين حرفين",
          "brief": "A letter placed between two stated Arabic letters (e.g. between «د» and «ق»)."
        },
        {
          "key": "keyboard-row",
          "name": "صف الكيبورد",
          "brief": "A letter along one familiar Arabic mobile keyboard row, between its first and last key."
        }
      ],
      "status": "paused",
      "pausedReason": "Owner review 2026-12-26: رفضت 4 من 5."
    },
    {
      "familyKey": "classic-riddle",
      "name": "فوازير",
      "description": "فزورة شعبية معروفة جوابها كلمة واحدة (شي له أسنان وما يعض).",
      "playerSolve": "تذكّر أو استنتاج جواب فزورة متداولة.",
      "modality": "riddle-recall",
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
          "key": "around-the-house",
          "name": "أشياء في البيت",
          "brief": "A riddle whose answer is a household thing.",
          "capacity": 20
        },
        {
          "key": "body",
          "name": "الجسم",
          "brief": "A riddle whose answer is a part of the body.",
          "capacity": 7
        },
        {
          "key": "nature",
          "name": "الطبيعة",
          "brief": "A riddle whose answer is in nature: sun, shadow, water, wind, fire.",
          "capacity": 11
        },
        {
          "key": "time-and-days",
          "name": "الوقت",
          "brief": "A riddle whose answer is about time: a clock, a day, a year.",
          "capacity": 5
        },
        {
          "key": "food-and-drink",
          "name": "أكل وشرب",
          "brief": "A riddle whose answer is a food or a drink.",
          "capacity": 7
        },
        {
          "key": "on-the-road",
          "name": "في الطريق",
          "brief": "A riddle whose answer is something met on the road.",
          "capacity": 7
        },
        {
          "key": "think-twice",
          "name": "فكّر فيها",
          "brief": "A light riddle with a twist: a secret, a name, a hole.",
          "capacity": 6
        }
      ],
      "capacity": 63,
      "evidenceType": "none",
      "bank": [
        {
          "key": "riddle-comb",
          "variant": "around-the-house",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي له أسنان وما يعض هو المشط.",
          "subject": [
            "المشط"
          ],
          "prompt": "وش الشي اللي له أسنان وما يعض؟",
          "options": [
            "المشط",
            "السكين",
            "المقص",
            "الفرشاة"
          ],
          "reasons": [
            "تقطع بحدها",
            "له شفرتين",
            "لها شعر"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "له أسنان وما يعض: المشط"
            }
          ]
        },
        {
          "key": "riddle-bottle",
          "variant": "around-the-house",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي له رقبة وما له راس هو القارورة.",
          "subject": [
            "القارورة"
          ],
          "prompt": "وش الشي اللي له رقبة وما له راس؟",
          "options": [
            "القارورة",
            "المخدة",
            "الكرسي",
            "الساعة"
          ],
          "reasons": [
            "بدون رقبة",
            "له رجول",
            "لها عقارب"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "له رقبة وما له راس: القارورة"
            }
          ]
        },
        {
          "key": "riddle-needle",
          "variant": "around-the-house",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي له عين وحدة وما يشوف هو الإبرة.",
          "subject": [
            "الإبرة"
          ],
          "prompt": "وش الشي اللي له عين وحدة وما يشوف؟",
          "options": [
            "الإبرة",
            "الخيط",
            "المسمار",
            "المقص"
          ],
          "reasons": [
            "يدخل في العين",
            "له راس",
            "له فتحتين"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "له عين وحدة وما يشوف: الإبرة"
            }
          ]
        },
        {
          "key": "riddle-towel",
          "variant": "around-the-house",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي ينشّفك وهو يتبلل هو الفوطة.",
          "subject": [
            "الفوطة"
          ],
          "prompt": "وش الشي اللي ينشّفك وهو يتبلل؟",
          "options": [
            "الفوطة",
            "الصابونة",
            "المروحة",
            "الدش"
          ],
          "reasons": [
            "تنظّف ما تنشّف",
            "ما تتبلل",
            "يبللك"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "ينشّفك وهو يتبلل: الفوطة"
            }
          ]
        },
        {
          "key": "riddle-clock-hands",
          "variant": "around-the-house",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي له عقارب وما تلدغ هو الساعة.",
          "subject": [
            "الساعة"
          ],
          "prompt": "وش الشي اللي له عقارب وما تلدغ؟",
          "options": [
            "الساعة",
            "الميزان",
            "المراية",
            "التلفزيون"
          ],
          "reasons": [
            "يوزن",
            "تعكس",
            "شاشة"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "له عقارب وما تلدغ: الساعة"
            }
          ]
        },
        {
          "key": "riddle-book",
          "variant": "around-the-house",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي له أوراق وما هو شجرة هو الكتاب.",
          "subject": [
            "الكتاب"
          ],
          "prompt": "وش الشي اللي له أوراق وما هو شجرة؟",
          "options": [
            "الكتاب",
            "القلم",
            "المسطرة",
            "الكرسي"
          ],
          "reasons": [
            "يكتب عليها",
            "تقيس",
            "من خشب"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "له أوراق وما هو شجرة: الكتاب"
            }
          ]
        },
        {
          "key": "riddle-phone",
          "variant": "around-the-house",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي يتكلم بدون لسان ويسمع بدون آذان هو الجوال.",
          "subject": [
            "الجوال"
          ],
          "prompt": "وش الشي اللي يتكلم بدون لسان ويسمع بدون آذان؟",
          "options": [
            "الجوال",
            "الكتاب",
            "الباب",
            "الكرسي"
          ],
          "reasons": [
            "ساكت",
            "يندق",
            "جماد"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "يتكلم بدون لسان ويسمع بدون آذان: الجوال"
            }
          ]
        },
        {
          "key": "riddle-mirror",
          "variant": "around-the-house",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي إذا ضحكت له ضحك لك هو المراية.",
          "subject": [
            "المراية"
          ],
          "prompt": "وش الشي اللي إذا ضحكت له ضحك لك؟",
          "options": [
            "المراية",
            "الصورة",
            "الساعة",
            "الشباك"
          ],
          "reasons": [
            "ما تتغير",
            "ما ترد",
            "تشوف اللي برا"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "إذا ضحكت له ضحك لك: المراية"
            }
          ]
        },
        {
          "key": "riddle-fridge",
          "variant": "around-the-house",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي بطنه بارد ويحفظ الأكل هو الثلاجة.",
          "subject": [
            "الثلاجة"
          ],
          "prompt": "وش الشي اللي بطنه بارد ويحفظ الأكل؟",
          "options": [
            "الثلاجة",
            "الفرن",
            "الغسالة",
            "الدولاب"
          ],
          "reasons": [
            "حار",
            "للملابس",
            "مو بارد"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "بطنه بارد ويحفظ الأكل: الثلاجة"
            }
          ]
        },
        {
          "key": "riddle-pillow",
          "variant": "around-the-house",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي يشيل راسك وما يتعب هو المخدة.",
          "subject": [
            "المخدة"
          ],
          "prompt": "وش الشي اللي يشيل راسك وما يتعب؟",
          "options": [
            "المخدة",
            "القبعة",
            "اللحاف",
            "الكرسي"
          ],
          "reasons": [
            "هي فوق الراس",
            "على الجسم",
            "تجلس عليه"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "يشيل راسك وما يتعب: المخدة"
            }
          ]
        },
        {
          "key": "riddle-door",
          "variant": "around-the-house",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي الكل يدقه وما يزعل هو الباب.",
          "subject": [
            "الباب"
          ],
          "prompt": "وش الشي اللي الكل يدقه وما يزعل؟",
          "options": [
            "الباب",
            "السرير",
            "الشباك",
            "الجدار"
          ],
          "reasons": [
            "ننام عليه",
            "نفتحه",
            "نعلق عليه"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "الكل يدقه وما يزعل: الباب"
            }
          ]
        },
        {
          "key": "riddle-umbrella",
          "variant": "around-the-house",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي يطلع إذا نزل المطر هو المظلة.",
          "subject": [
            "المظلة"
          ],
          "prompt": "وش الشي اللي يطلع إذا نزل المطر؟",
          "options": [
            "المظلة",
            "الشمس",
            "الغبار",
            "المكيف"
          ],
          "reasons": [
            "تختفي",
            "يروح",
            "للحر"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "يطلع إذا نزل المطر: المظلة"
            }
          ]
        },
        {
          "key": "riddle-key",
          "variant": "around-the-house",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي صغير ويفتح بيت كبير هو المفتاح.",
          "subject": [
            "المفتاح"
          ],
          "prompt": "وش الشي اللي صغير ويفتح بيت كبير؟",
          "options": [
            "المفتاح",
            "الجرس",
            "المسمار",
            "الإبرة"
          ],
          "reasons": [
            "ينادي أهل البيت",
            "يثبّت",
            "للخياطة"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "صغير ويفتح بيت كبير: المفتاح"
            }
          ]
        },
        {
          "key": "riddle-broom",
          "variant": "around-the-house",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي يلف البيت كله وينام بالزاوية هو المكنسة.",
          "subject": [
            "المكنسة"
          ],
          "prompt": "وش الشي اللي يلف البيت كله وينام بالزاوية؟",
          "options": [
            "المكنسة",
            "السجادة",
            "الكنبة",
            "اللمبة"
          ],
          "reasons": [
            "ما تتحرك",
            "ثقيلة",
            "في السقف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "يلف البيت كله وينام بالزاوية: المكنسة"
            }
          ]
        },
        {
          "key": "riddle-stairs",
          "variant": "around-the-house",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي يطلع وينزل وهو مكانه هو الدرج.",
          "subject": [
            "الدرج"
          ],
          "prompt": "وش الشي اللي يطلع وينزل وهو مكانه؟",
          "options": [
            "الدرج",
            "المصعد",
            "الكورة",
            "الطيارة"
          ],
          "reasons": [
            "يتحرك",
            "تتحرك",
            "تتحرك"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "يطلع وينزل وهو مكانه: الدرج"
            }
          ]
        },
        {
          "key": "riddle-chair",
          "variant": "around-the-house",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي له أربع رجول وما يمشي هو الكرسي.",
          "subject": [
            "الكرسي"
          ],
          "prompt": "وش الشي اللي له أربع رجول وما يمشي؟",
          "options": [
            "الكرسي",
            "القطة",
            "السلحفاة",
            "الحصان"
          ],
          "reasons": [
            "تمشي",
            "تمشي ببطء",
            "يركض"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "له أربع رجول وما يمشي: الكرسي"
            }
          ]
        },
        {
          "key": "riddle-pen",
          "variant": "around-the-house",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي يكتب وما يعرف يقرا هو القلم.",
          "subject": [
            "القلم"
          ],
          "prompt": "وش الشي اللي يكتب وما يعرف يقرا؟",
          "options": [
            "القلم",
            "الكتاب",
            "الجريدة",
            "المسطرة"
          ],
          "reasons": [
            "ينقرا",
            "تنقرا",
            "تقيس"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "يكتب وما يعرف يقرا: القلم"
            }
          ]
        },
        {
          "key": "riddle-candle",
          "variant": "around-the-house",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي كل ما عاش أكثر صار أقصر هو الشمعة.",
          "subject": [
            "الشمعة"
          ],
          "prompt": "وش الشي اللي كل ما عاش أكثر صار أقصر؟",
          "options": [
            "الشمعة",
            "النخلة",
            "الزرافة",
            "الشجرة"
          ],
          "reasons": [
            "تطول",
            "تكبر",
            "تطول"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "كل ما عاش أكثر صار أقصر: الشمعة"
            }
          ]
        },
        {
          "key": "riddle-nail",
          "variant": "around-the-house",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي تضربه على راسه وما يبكي هو المسمار.",
          "subject": [
            "المسمار"
          ],
          "prompt": "وش الشي اللي تضربه على راسه وما يبكي؟",
          "options": [
            "المسمار",
            "الطفل",
            "القطة",
            "البيضة"
          ],
          "reasons": [
            "يبكي",
            "تصيح",
            "تنكسر"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "تضربه على راسه وما يبكي: المسمار"
            }
          ]
        },
        {
          "key": "riddle-sock",
          "variant": "around-the-house",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي يجون اثنين ودايم واحد يضيع هو الشراب.",
          "subject": [
            "الشراب"
          ],
          "prompt": "وش الشي اللي يجون اثنين ودايم واحد يضيع؟",
          "options": [
            "الشراب",
            "القميص",
            "الشماغ",
            "البنطلون"
          ],
          "reasons": [
            "واحد",
            "واحد",
            "واحد"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "يجون اثنين ودايم واحد يضيع: الشراب"
            }
          ]
        },
        {
          "key": "riddle-tongue",
          "variant": "body",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي ساكن بين الأسنان ويتكلم هو اللسان.",
          "subject": [
            "اللسان"
          ],
          "prompt": "وش الشي اللي ساكن بين الأسنان ويتكلم؟",
          "options": [
            "اللسان",
            "الخشم",
            "الأذن",
            "العين"
          ],
          "reasons": [
            "يشم",
            "تسمع",
            "تشوف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "ساكن بين الأسنان ويتكلم: اللسان"
            }
          ]
        },
        {
          "key": "riddle-eye",
          "variant": "body",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي يشوف كل شي إلا نفسه هو العين.",
          "subject": [
            "العين"
          ],
          "prompt": "وش الشي اللي يشوف كل شي إلا نفسه؟",
          "options": [
            "العين",
            "اليد",
            "الأذن",
            "الرجل"
          ],
          "reasons": [
            "تمسك",
            "تسمع",
            "تمشي"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "يشوف كل شي إلا نفسه: العين"
            }
          ]
        },
        {
          "key": "riddle-milk-teeth",
          "variant": "body",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي يطيح وأنت صغير ويرجع هو الأسنان.",
          "subject": [
            "الأسنان"
          ],
          "prompt": "وش الشي اللي يطيح وأنت صغير ويرجع؟",
          "options": [
            "الأسنان",
            "الأصابع",
            "الأذن",
            "العيون"
          ],
          "reasons": [
            "ما تطيح",
            "ما تطيح",
            "ما تطيح"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "يطيح وأنت صغير ويرجع: الأسنان"
            }
          ]
        },
        {
          "key": "riddle-hair",
          "variant": "body",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي تقصه وما يوجعك ويرجع يطول هو الشعر.",
          "subject": [
            "الشعر"
          ],
          "prompt": "وش الشي اللي تقصه وما يوجعك ويرجع يطول؟",
          "options": [
            "الشعر",
            "الأذن",
            "الإصبع",
            "الخشم"
          ],
          "reasons": [
            "توجع",
            "يوجع",
            "يوجع"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "تقصه وما يوجعك ويرجع يطول: الشعر"
            }
          ]
        },
        {
          "key": "riddle-fingers",
          "variant": "body",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي خمسة إخوان وكل واحد بطول هو الأصابع.",
          "subject": [
            "الأصابع"
          ],
          "prompt": "وش الشي اللي خمسة إخوان وكل واحد بطول؟",
          "options": [
            "الأصابع",
            "الأسنان",
            "العيون",
            "الأذون"
          ],
          "reasons": [
            "أكثر من خمسة",
            "ثنتين",
            "ثنتين"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "خمسة إخوان وكل واحد بطول: الأصابع"
            }
          ]
        },
        {
          "key": "riddle-heart",
          "variant": "body",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي يدق طول اليوم وما هو باب هو القلب.",
          "subject": [
            "القلب"
          ],
          "prompt": "وش الشي اللي يدق طول اليوم وما هو باب؟",
          "options": [
            "القلب",
            "المعدة",
            "الركبة",
            "الخشم"
          ],
          "reasons": [
            "تهضم",
            "تنثني",
            "يشم"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "يدق طول اليوم وما هو باب: القلب"
            }
          ]
        },
        {
          "key": "riddle-right-elbow",
          "variant": "body",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي تمسكه يدك اليسار وما تمسكه اليمين هو كوعك اليمين.",
          "subject": [
            "كوعك اليمين"
          ],
          "prompt": "وش الشي اللي تمسكه يدك اليسار وما تمسكه اليمين؟",
          "options": [
            "كوعك اليمين",
            "القلم",
            "خشمك",
            "شعرك"
          ],
          "reasons": [
            "بأي يد",
            "بأي يد",
            "بأي يد"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "تمسكه يدك اليسار وما تمسكه اليمين: كوعك اليمين"
            }
          ]
        },
        {
          "key": "riddle-cloud",
          "variant": "nature",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي يمشي بدون رجول ويبكي بدون عيون هو الغيمة.",
          "subject": [
            "الغيمة"
          ],
          "prompt": "وش الشي اللي يمشي بدون رجول ويبكي بدون عيون؟",
          "options": [
            "الغيمة",
            "الريح",
            "القمر",
            "الشمس"
          ],
          "reasons": [
            "ما تبكي",
            "ما يبكي",
            "ما تبكي"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "يمشي بدون رجول ويبكي بدون عيون: الغيمة"
            }
          ]
        },
        {
          "key": "riddle-shadow-water",
          "variant": "nature",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي يدخل الموية وما يتبلل هو الظل.",
          "subject": [
            "الظل"
          ],
          "prompt": "وش الشي اللي يدخل الموية وما يتبلل؟",
          "options": [
            "الظل",
            "السمكة",
            "السفينة",
            "الإسفنجة"
          ],
          "reasons": [
            "مبلولة",
            "تتبلل",
            "تشرب الموية"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "يدخل الموية وما يتبلل: الظل"
            }
          ]
        },
        {
          "key": "riddle-shadow-walk",
          "variant": "nature",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي يمشي معك بالنهار ويختفي بالليل هو ظلك.",
          "subject": [
            "ظلك"
          ],
          "prompt": "وش الشي اللي يمشي معك بالنهار ويختفي بالليل؟",
          "options": [
            "ظلك",
            "القمر",
            "صاحبك",
            "النجوم"
          ],
          "reasons": [
            "يطلع بالليل",
            "ما يختفي",
            "تطلع بالليل"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "يمشي معك بالنهار ويختفي بالليل: ظلك"
            }
          ]
        },
        {
          "key": "riddle-wind",
          "variant": "nature",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي يدق الباب وما له يد هو الريح.",
          "subject": [
            "الريح"
          ],
          "prompt": "وش الشي اللي يدق الباب وما له يد؟",
          "options": [
            "الريح",
            "القمر",
            "الظل",
            "الشمس"
          ],
          "reasons": [
            "بعيد",
            "ما يلمس",
            "بعيدة"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "يدق الباب وما له يد: الريح"
            }
          ]
        },
        {
          "key": "riddle-fire",
          "variant": "nature",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي ياكل كل شي وإذا شرب مات هو النار.",
          "subject": [
            "النار"
          ],
          "prompt": "وش الشي اللي ياكل كل شي وإذا شرب مات؟",
          "options": [
            "النار",
            "الشمس",
            "الدجاجة",
            "السمكة"
          ],
          "reasons": [
            "ما تشرب",
            "تشرب وتعيش",
            "عايشة في الموية"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "ياكل كل شي وإذا شرب مات: النار"
            }
          ]
        },
        {
          "key": "riddle-ice",
          "variant": "nature",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي موية وتقدر تكسره هو الثلج.",
          "subject": [
            "الثلج"
          ],
          "prompt": "وش الشي اللي موية وتقدر تكسره؟",
          "options": [
            "الثلج",
            "المطر",
            "البخار",
            "الندى"
          ],
          "reasons": [
            "سايل",
            "غاز",
            "قطرات"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "موية وتقدر تكسره: الثلج"
            }
          ]
        },
        {
          "key": "riddle-sea",
          "variant": "nature",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي مليان موية وما ينشرب هو البحر.",
          "subject": [
            "البحر"
          ],
          "prompt": "وش الشي اللي مليان موية وما ينشرب؟",
          "options": [
            "البحر",
            "البير",
            "النهر",
            "السيل"
          ],
          "reasons": [
            "حلو",
            "حلو",
            "حلو"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "مليان موية وما ينشرب: البحر"
            }
          ]
        },
        {
          "key": "riddle-echo",
          "variant": "nature",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي يرد عليك وما له لسان هو الصدى.",
          "subject": [
            "الصدى"
          ],
          "prompt": "وش الشي اللي يرد عليك وما له لسان؟",
          "options": [
            "الصدى",
            "الببغاء",
            "الجدار",
            "النخلة"
          ],
          "reasons": [
            "له لسان",
            "ساكت",
            "ساكتة"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "يرد عليك وما له لسان: الصدى"
            }
          ]
        },
        {
          "key": "riddle-moon",
          "variant": "nature",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي مرة هلال ومرة بدر هو القمر.",
          "subject": [
            "القمر"
          ],
          "prompt": "وش الشي اللي مرة هلال ومرة بدر؟",
          "options": [
            "القمر",
            "النجمة",
            "الشمس",
            "الغيمة"
          ],
          "reasons": [
            "ثابتة",
            "دايم مدورة",
            "ما لها شكل"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "مرة هلال ومرة بدر: القمر"
            }
          ]
        },
        {
          "key": "riddle-tree",
          "variant": "nature",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي يلبس في الصيف ويتعرى في الشتا هو الشجر.",
          "subject": [
            "الشجر"
          ],
          "prompt": "وش الشي اللي يلبس في الصيف ويتعرى في الشتا؟",
          "options": [
            "الشجر",
            "الدب",
            "المزارع",
            "الخروف"
          ],
          "reasons": [
            "فروه عليه",
            "العكس",
            "صوفه عليه"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "يلبس في الصيف ويتعرى في الشتا: الشجر"
            }
          ]
        },
        {
          "key": "riddle-dark",
          "variant": "nature",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي كل ما زاد خفّ شوفك هو الظلام.",
          "subject": [
            "الظلام"
          ],
          "prompt": "وش الشي اللي كل ما زاد خفّ شوفك؟",
          "options": [
            "الظلام",
            "النور",
            "الوقت",
            "الصوت"
          ],
          "reasons": [
            "يزيد الشوف",
            "ما له دخل",
            "ما له دخل"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "كل ما زاد خفّ شوفك: الظلام"
            }
          ]
        },
        {
          "key": "riddle-hole",
          "variant": "think-twice",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي كل ما أخذت منه كبر هو الحفرة.",
          "subject": [
            "الحفرة"
          ],
          "prompt": "وش الشي اللي كل ما أخذت منه كبر؟",
          "options": [
            "الحفرة",
            "الكيس",
            "الدلو",
            "الكيكة"
          ],
          "reasons": [
            "يفضى",
            "يفضى",
            "تصغر"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "كل ما أخذت منه كبر: الحفرة"
            }
          ]
        },
        {
          "key": "riddle-tomorrow",
          "variant": "time-and-days",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي دايم جاي وما يوصل أبد هو بكرة.",
          "subject": [
            "بكرة"
          ],
          "prompt": "وش الشي اللي دايم جاي وما يوصل أبد؟",
          "options": [
            "بكرة",
            "أمس",
            "الصباح",
            "الجمعة"
          ],
          "reasons": [
            "راح",
            "يوصل كل يوم",
            "توصل كل أسبوع"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "دايم جاي وما يوصل أبد: بكرة"
            }
          ]
        },
        {
          "key": "riddle-yesterday",
          "variant": "time-and-days",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي راح وما يرجع أبد هو أمس.",
          "subject": [
            "أمس"
          ],
          "prompt": "وش الشي اللي راح وما يرجع أبد؟",
          "options": [
            "أمس",
            "المسافر",
            "الشتا",
            "القمر"
          ],
          "reasons": [
            "يرجع",
            "يرجع كل سنة",
            "يرجع كل ليلة"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "راح وما يرجع أبد: أمس"
            }
          ]
        },
        {
          "key": "riddle-clock-walk",
          "variant": "time-and-days",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي يمشي طول اليوم وهو مكانه هو الساعة.",
          "subject": [
            "الساعة"
          ],
          "prompt": "وش الشي اللي يمشي طول اليوم وهو مكانه؟",
          "options": [
            "الساعة",
            "السيارة",
            "النملة",
            "السلحفاة"
          ],
          "reasons": [
            "تروح بعيد",
            "تروح لبيتها",
            "تتحرك"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "يمشي طول اليوم وهو مكانه: الساعة"
            }
          ]
        },
        {
          "key": "riddle-age",
          "variant": "time-and-days",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي كل ما زاد نقص هو العمر.",
          "subject": [
            "العمر"
          ],
          "prompt": "وش الشي اللي كل ما زاد نقص؟",
          "options": [
            "العمر",
            "الوزن",
            "الطول",
            "العلم"
          ],
          "reasons": [
            "يزيد",
            "يزيد",
            "يزيد"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "كل ما زاد نقص: العمر"
            }
          ]
        },
        {
          "key": "riddle-letter-qaf",
          "variant": "time-and-days",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي في الدقيقة مرتين ومو في الساعة هو حرف القاف.",
          "subject": [
            "حرف القاف"
          ],
          "prompt": "وش الشي اللي في الدقيقة مرتين ومو في الساعة؟",
          "options": [
            "حرف القاف",
            "حرف الدال",
            "حرف الياء",
            "حرف السين"
          ],
          "reasons": [
            "مرة وحدة",
            "مرة وحدة",
            "مو في الدقيقة"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "في الدقيقة مرتين ومو في الساعة: حرف القاف"
            }
          ]
        },
        {
          "key": "riddle-egg",
          "variant": "food-and-drink",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي لازم تكسره قبل تاكله هو البيض.",
          "subject": [
            "البيض"
          ],
          "prompt": "وش الشي اللي لازم تكسره قبل تاكله؟",
          "options": [
            "البيض",
            "الخبز",
            "التمر",
            "الموز"
          ],
          "reasons": [
            "ينقطع",
            "بدون كسر",
            "ينقشر"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "لازم تكسره قبل تاكله: البيض"
            }
          ]
        },
        {
          "key": "riddle-onion",
          "variant": "food-and-drink",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي تقطعه وهو اللي يبكّيك هو البصل.",
          "subject": [
            "البصل"
          ],
          "prompt": "وش الشي اللي تقطعه وهو اللي يبكّيك؟",
          "options": [
            "البصل",
            "الليمون",
            "البطيخ",
            "الجزر"
          ],
          "reasons": [
            "حامض بس",
            "ما يبكّي",
            "ما يبكّي"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "تقطعه وهو اللي يبكّيك: البصل"
            }
          ]
        },
        {
          "key": "riddle-watermelon",
          "variant": "food-and-drink",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي أخضر من برا وأحمر من داخل هو البطيخ.",
          "subject": [
            "البطيخ"
          ],
          "prompt": "وش الشي اللي أخضر من برا وأحمر من داخل؟",
          "options": [
            "البطيخ",
            "الطماطم",
            "الخيار",
            "البرتقال"
          ],
          "reasons": [
            "حمرا من برا",
            "أخضر من داخل",
            "برتقالي"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "أخضر من برا وأحمر من داخل: البطيخ"
            }
          ]
        },
        {
          "key": "riddle-salt",
          "variant": "food-and-drink",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي جا من البحر ويختفي في الموية هو الملح.",
          "subject": [
            "الملح"
          ],
          "prompt": "وش الشي اللي جا من البحر ويختفي في الموية؟",
          "options": [
            "الملح",
            "السمك",
            "الرمل",
            "الروبيان"
          ],
          "reasons": [
            "يسبح",
            "ما يذوب",
            "يسبح"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "جا من البحر ويختفي في الموية: الملح"
            }
          ]
        },
        {
          "key": "riddle-pomegranate",
          "variant": "food-and-drink",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي بيت حباته حمرا وما له باب هو الرمان.",
          "subject": [
            "الرمان"
          ],
          "prompt": "وش الشي اللي بيت حباته حمرا وما له باب؟",
          "options": [
            "الرمان",
            "البرتقال",
            "الموز",
            "الخيار"
          ],
          "reasons": [
            "شرايح",
            "بدون حبات",
            "أخضر"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "بيت حباته حمرا وما له باب: الرمان"
            }
          ]
        },
        {
          "key": "riddle-popcorn",
          "variant": "food-and-drink",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي ينط وهو يستوي هو الفشار.",
          "subject": [
            "الفشار"
          ],
          "prompt": "وش الشي اللي ينط وهو يستوي؟",
          "options": [
            "الفشار",
            "الرز",
            "البطاطس",
            "الخبز"
          ],
          "reasons": [
            "ما ينط",
            "ما ينط",
            "ينتفخ بس"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "ينط وهو يستوي: الفشار"
            }
          ]
        },
        {
          "key": "riddle-banana",
          "variant": "food-and-drink",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي ثوبه أصفر وتنزعه قبل تاكله هو الموز.",
          "subject": [
            "الموز"
          ],
          "prompt": "وش الشي اللي ثوبه أصفر وتنزعه قبل تاكله؟",
          "options": [
            "الموز",
            "التمر",
            "العنب",
            "الفراولة"
          ],
          "reasons": [
            "بني",
            "ما ينقشر",
            "حمرا"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "ثوبه أصفر وتنزعه قبل تاكله: الموز"
            }
          ]
        },
        {
          "key": "riddle-signal",
          "variant": "on-the-road",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي عيونه ثلاث ويوقّف السيارات هو الإشارة.",
          "subject": [
            "الإشارة"
          ],
          "prompt": "وش الشي اللي عيونه ثلاث ويوقّف السيارات؟",
          "options": [
            "الإشارة",
            "الشرطي",
            "المطب",
            "الرصيف"
          ],
          "reasons": [
            "عينين",
            "بدون عيون",
            "ما يوقف أحد"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "عيونه ثلاث ويوقّف السيارات: الإشارة"
            }
          ]
        },
        {
          "key": "riddle-road",
          "variant": "on-the-road",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي يوصل كل المدن وهو ما يتحرك هو الطريق.",
          "subject": [
            "الطريق"
          ],
          "prompt": "وش الشي اللي يوصل كل المدن وهو ما يتحرك؟",
          "options": [
            "الطريق",
            "الباص",
            "القطار",
            "الطيارة"
          ],
          "reasons": [
            "يتحرك",
            "يتحرك",
            "تتحرك"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "يوصل كل المدن وهو ما يتحرك: الطريق"
            }
          ]
        },
        {
          "key": "riddle-bump",
          "variant": "on-the-road",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي له سنام وما هو جمل هو المطب.",
          "subject": [
            "المطب"
          ],
          "prompt": "وش الشي اللي له سنام وما هو جمل؟",
          "options": [
            "المطب",
            "النفق",
            "الرصيف",
            "الإشارة"
          ],
          "reasons": [
            "تحت الأرض",
            "مستوي",
            "عمود"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "له سنام وما هو جمل: المطب"
            }
          ]
        },
        {
          "key": "riddle-tyre",
          "variant": "on-the-road",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي يلف طول الطريق وما يدوخ هو الكفر.",
          "subject": [
            "الكفر"
          ],
          "prompt": "وش الشي اللي يلف طول الطريق وما يدوخ؟",
          "options": [
            "الكفر",
            "الراكب",
            "الرصيف",
            "الإشارة"
          ],
          "reasons": [
            "جالس",
            "ثابت",
            "ثابتة"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "يلف طول الطريق وما يدوخ: الكفر"
            }
          ]
        },
        {
          "key": "riddle-car",
          "variant": "on-the-road",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي يشرب وما ياكل ويمشي وما يتعب هو السيارة.",
          "subject": [
            "السيارة"
          ],
          "prompt": "وش الشي اللي يشرب وما ياكل ويمشي وما يتعب؟",
          "options": [
            "السيارة",
            "الجمل",
            "الحصان",
            "السيكل"
          ],
          "reasons": [
            "ياكل ويتعب",
            "ياكل ويتعب",
            "ما يشرب"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "يشرب وما ياكل ويمشي وما يتعب: السيارة"
            }
          ]
        },
        {
          "key": "riddle-plane",
          "variant": "on-the-road",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي له جناحين وما له ريش هو الطيارة.",
          "subject": [
            "الطيارة"
          ],
          "prompt": "وش الشي اللي له جناحين وما له ريش؟",
          "options": [
            "الطيارة",
            "العصفور",
            "الصقر",
            "الدجاجة"
          ],
          "reasons": [
            "له ريش",
            "له ريش",
            "لها ريش"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "له جناحين وما له ريش: الطيارة"
            }
          ]
        },
        {
          "key": "riddle-train",
          "variant": "on-the-road",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي طويل ويمشي على حديد هو القطار.",
          "subject": [
            "القطار"
          ],
          "prompt": "وش الشي اللي طويل ويمشي على حديد؟",
          "options": [
            "القطار",
            "الباص",
            "الثعبان",
            "السيكل"
          ],
          "reasons": [
            "على الإسفلت",
            "على الرمل",
            "على الشارع"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "طويل ويمشي على حديد: القطار"
            }
          ]
        },
        {
          "key": "riddle-name",
          "variant": "think-twice",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي لك وغيرك يستخدمه أكثر منك هو اسمك.",
          "subject": [
            "اسمك"
          ],
          "prompt": "وش الشي اللي لك وغيرك يستخدمه أكثر منك؟",
          "options": [
            "اسمك",
            "جوالك",
            "بيتك",
            "ثوبك"
          ],
          "reasons": [
            "تستخدمه أنت",
            "تسكنه أنت",
            "تلبسه أنت"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "لك وغيرك يستخدمه أكثر منك: اسمك"
            }
          ]
        },
        {
          "key": "riddle-silence",
          "variant": "think-twice",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي ينكسر إذا نطقت اسمه هو الصمت.",
          "subject": [
            "الصمت"
          ],
          "prompt": "وش الشي اللي ينكسر إذا نطقت اسمه؟",
          "options": [
            "الصمت",
            "الزجاج",
            "البيض",
            "الجوال"
          ],
          "reasons": [
            "ينكسر بالطيحة",
            "ينكسر باليد",
            "ينكسر بالطيحة"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "ينكسر إذا نطقت اسمه: الصمت"
            }
          ]
        },
        {
          "key": "riddle-sleep",
          "variant": "think-twice",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي الكل يحتاجه وما ينشرى بفلوس هو النوم.",
          "subject": [
            "النوم"
          ],
          "prompt": "وش الشي اللي الكل يحتاجه وما ينشرى بفلوس؟",
          "options": [
            "النوم",
            "الأكل",
            "الجوال",
            "البيت"
          ],
          "reasons": [
            "ينشرى",
            "ينشرى",
            "ينشرى"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "الكل يحتاجه وما ينشرى بفلوس: النوم"
            }
          ]
        },
        {
          "key": "riddle-ball",
          "variant": "think-twice",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي الكل يضربه والكل يحبه هو الكورة.",
          "subject": [
            "الكورة"
          ],
          "prompt": "وش الشي اللي الكل يضربه والكل يحبه؟",
          "options": [
            "الكورة",
            "السيارة",
            "القطة",
            "الوردة"
          ],
          "reasons": [
            "ما تنضرب",
            "ما تنضرب",
            "ما تنضرب"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "الكل يضربه والكل يحبه: الكورة"
            }
          ]
        },
        {
          "key": "riddle-secret",
          "variant": "think-twice",
          "difficulty": "easy",
          "brief": "فزورة معروفة: اللي إذا عرفه الكل راح هو السر.",
          "subject": [
            "السر"
          ],
          "prompt": "وش الشي اللي إذا عرفه الكل راح؟",
          "options": [
            "السر",
            "الخبر",
            "العنوان",
            "الاسم"
          ],
          "reasons": [
            "ينتشر ويبقى",
            "يبقى",
            "يبقى"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "إذا عرفه الكل راح: السر"
            }
          ]
        }
      ]
    },
    {
      "familyKey": "proverb-completion",
      "name": "كمّل المثل",
      "description": "مثل شعبي متداول ناقص آخره، والمطلوب تكملته.",
      "playerSolve": "تذكّر نهاية مثل معروف.",
      "modality": "proverb-recall",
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
          "key": "gulf-sayings",
          "name": "أمثال خليجية",
          "brief": "A saying used in Saudi Arabia and the Gulf today.",
          "capacity": 19
        },
        {
          "key": "classical",
          "name": "أمثال فصيحة",
          "brief": "A classical Arabic proverb every schoolchild has heard.",
          "capacity": 13
        },
        {
          "key": "patience-and-work",
          "name": "الصبر والشغل",
          "brief": "A common proverb about patience, effort or haste.",
          "capacity": 8
        },
        {
          "key": "animals-in-proverbs",
          "name": "أمثال فيها حيوان",
          "brief": "A common proverb that names an animal.",
          "capacity": 12
        },
        {
          "key": "people-and-neighbours",
          "name": "الناس والجيران",
          "brief": "A common proverb about friends, neighbours or family.",
          "capacity": 10
        }
      ],
      "capacity": 62,
      "evidenceType": "none",
      "bank": [
        {
          "key": "proverb-falcon",
          "variant": "gulf-sayings",
          "difficulty": "easy",
          "brief": "مثل متداول: «اللي ما يعرف الصقر يشويه».",
          "subject": [
            "اللي ما يعرف الصقر يشويه"
          ],
          "prompt": "كمّل المثل: «اللي ما يعرف الصقر…»",
          "options": [
            "يشويه",
            "يطيّره",
            "يبيعه",
            "يربّيه"
          ],
          "reasons": [
            "«يطيّره» مو تكملة المثل المعروف",
            "«يبيعه» مو تكملة المثل المعروف",
            "«يربّيه» مو تكملة المثل المعروف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "اللي ما يعرف الصقر يشويه"
            }
          ]
        },
        {
          "key": "proverb-quilt",
          "variant": "gulf-sayings",
          "difficulty": "easy",
          "brief": "مثل متداول: «مد رجولك على قد لحافك».",
          "subject": [
            "مد رجولك على قد لحافك"
          ],
          "prompt": "كمّل المثل: «مد رجولك على قد…»",
          "options": [
            "لحافك",
            "سريرك",
            "بيتك",
            "ثوبك"
          ],
          "reasons": [
            "«سريرك» مو تكملة المثل المعروف",
            "«بيتك» مو تكملة المثل المعروف",
            "«ثوبك» مو تكملة المثل المعروف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "مد رجولك على قد لحافك"
            }
          ]
        },
        {
          "key": "proverb-door-wind",
          "variant": "gulf-sayings",
          "difficulty": "easy",
          "brief": "مثل متداول: «الباب اللي يجيك منه الريح سده واستريح».",
          "subject": [
            "الباب اللي يجيك منه الريح سده واستريح"
          ],
          "prompt": "كمّل المثل: «الباب اللي يجيك منه الريح…»",
          "options": [
            "سده واستريح",
            "افتحه وادخل",
            "اتركه مفتوح",
            "ناد جارك"
          ],
          "reasons": [
            "«افتحه وادخل» مو تكملة المثل المعروف",
            "«اتركه مفتوح» مو تكملة المثل المعروف",
            "«ناد جارك» مو تكملة المثل المعروف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "الباب اللي يجيك منه الريح سده واستريح"
            }
          ]
        },
        {
          "key": "proverb-pot",
          "variant": "gulf-sayings",
          "difficulty": "easy",
          "brief": "مثل متداول: «اللي في القدر يطلعه الملاس».",
          "subject": [
            "اللي في القدر يطلعه الملاس"
          ],
          "prompt": "كمّل المثل: «اللي في القدر…»",
          "options": [
            "يطلعه الملاس",
            "ياكله الجيران",
            "يبرد بسرعة",
            "يحترق بالنار"
          ],
          "reasons": [
            "«ياكله الجيران» مو تكملة المثل المعروف",
            "«يبرد بسرعة» مو تكملة المثل المعروف",
            "«يحترق بالنار» مو تكملة المثل المعروف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "اللي في القدر يطلعه الملاس"
            }
          ]
        },
        {
          "key": "proverb-mountain",
          "variant": "gulf-sayings",
          "difficulty": "easy",
          "brief": "مثل متداول: «يا جبل ما يهزك ريح».",
          "subject": [
            "يا جبل ما يهزك ريح"
          ],
          "prompt": "كمّل المثل: «يا جبل ما يهزك…»",
          "options": [
            "ريح",
            "مطر",
            "رعد",
            "سيل"
          ],
          "reasons": [
            "«مطر» مو تكملة المثل المعروف",
            "«رعد» مو تكملة المثل المعروف",
            "«سيل» مو تكملة المثل المعروف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "يا جبل ما يهزك ريح"
            }
          ]
        },
        {
          "key": "proverb-goat",
          "variant": "gulf-sayings",
          "difficulty": "easy",
          "brief": "مثل متداول: «عنز ولو طارت».",
          "subject": [
            "عنز ولو طارت"
          ],
          "prompt": "كمّل المثل: «عنز ولو…»",
          "options": [
            "طارت",
            "نامت",
            "راحت",
            "ضاعت"
          ],
          "reasons": [
            "«نامت» مو تكملة المثل المعروف",
            "«راحت» مو تكملة المثل المعروف",
            "«ضاعت» مو تكملة المثل المعروف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "عنز ولو طارت"
            }
          ]
        },
        {
          "key": "proverb-horses",
          "variant": "gulf-sayings",
          "difficulty": "easy",
          "brief": "مثل متداول: «مع الخيل يا شقرا».",
          "subject": [
            "مع الخيل يا شقرا"
          ],
          "prompt": "كمّل المثل: «مع الخيل يا…»",
          "options": [
            "شقرا",
            "حمرا",
            "بيضا",
            "سمرا"
          ],
          "reasons": [
            "«حمرا» مو تكملة المثل المعروف",
            "«بيضا» مو تكملة المثل المعروف",
            "«سمرا» مو تكملة المثل المعروف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "مع الخيل يا شقرا"
            }
          ]
        },
        {
          "key": "proverb-camel-falls",
          "variant": "gulf-sayings",
          "difficulty": "easy",
          "brief": "مثل متداول: «إذا طاح الجمل كثرت سكاكينه».",
          "subject": [
            "إذا طاح الجمل كثرت سكاكينه"
          ],
          "prompt": "كمّل المثل: «إذا طاح الجمل كثرت…»",
          "options": [
            "سكاكينه",
            "ديونه",
            "صوره",
            "أحماله"
          ],
          "reasons": [
            "«ديونه» مو تكملة المثل المعروف",
            "«صوره» مو تكملة المثل المعروف",
            "«أحماله» مو تكملة المثل المعروف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "إذا طاح الجمل كثرت سكاكينه"
            }
          ]
        },
        {
          "key": "proverb-no-first",
          "variant": "gulf-sayings",
          "difficulty": "easy",
          "brief": "مثل متداول: «اللي ما له أول ما له تالي».",
          "subject": [
            "اللي ما له أول ما له تالي"
          ],
          "prompt": "كمّل المثل: «اللي ما له أول…»",
          "options": [
            "ما له تالي",
            "ما له صاحب",
            "ما له بيت",
            "ما له راي"
          ],
          "reasons": [
            "«ما له صاحب» مو تكملة المثل المعروف",
            "«ما له بيت» مو تكملة المثل المعروف",
            "«ما له راي» مو تكملة المثل المعروف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "اللي ما له أول ما له تالي"
            }
          ]
        },
        {
          "key": "proverb-long-away",
          "variant": "gulf-sayings",
          "difficulty": "easy",
          "brief": "مثل متداول: «من طوّل الغيبات جاب الغنايم».",
          "subject": [
            "من طوّل الغيبات جاب الغنايم"
          ],
          "prompt": "كمّل المثل: «من طوّل الغيبات…»",
          "options": [
            "جاب الغنايم",
            "نسى الطريق",
            "خسر الربع",
            "رجع تعبان"
          ],
          "reasons": [
            "«نسى الطريق» مو تكملة المثل المعروف",
            "«خسر الربع» مو تكملة المثل المعروف",
            "«رجع تعبان» مو تكملة المثل المعروف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "من طوّل الغيبات جاب الغنايم"
            }
          ]
        },
        {
          "key": "proverb-crowd",
          "variant": "gulf-sayings",
          "difficulty": "easy",
          "brief": "مثل متداول: «حشر مع الناس عيد».",
          "subject": [
            "حشر مع الناس عيد"
          ],
          "prompt": "كمّل المثل: «حشر مع الناس…»",
          "options": [
            "عيد",
            "عرس",
            "زحمة",
            "سفر"
          ],
          "reasons": [
            "«عرس» مو تكملة المثل المعروف",
            "«زحمة» مو تكملة المثل المعروف",
            "«سفر» مو تكملة المثل المعروف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "حشر مع الناس عيد"
            }
          ]
        },
        {
          "key": "proverb-eyebrow",
          "variant": "gulf-sayings",
          "difficulty": "easy",
          "brief": "مثل متداول: «العين ما تعلى على الحاجب».",
          "subject": [
            "العين ما تعلى على الحاجب"
          ],
          "prompt": "كمّل المثل: «العين ما تعلى على…»",
          "options": [
            "الحاجب",
            "الجبين",
            "الخشم",
            "الراس"
          ],
          "reasons": [
            "«الجبين» مو تكملة المثل المعروف",
            "«الخشم» مو تكملة المثل المعروف",
            "«الراس» مو تكملة المثل المعروف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "العين ما تعلى على الحاجب"
            }
          ]
        },
        {
          "key": "proverb-kohl",
          "variant": "gulf-sayings",
          "difficulty": "easy",
          "brief": "مثل متداول: «جا يكحلها عماها».",
          "subject": [
            "جا يكحلها عماها"
          ],
          "prompt": "كمّل المثل: «جا يكحلها…»",
          "options": [
            "عماها",
            "زينها",
            "نساها",
            "ضحكها"
          ],
          "reasons": [
            "«زينها» مو تكملة المثل المعروف",
            "«نساها» مو تكملة المثل المعروف",
            "«ضحكها» مو تكملة المثل المعروف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "جا يكحلها عماها"
            }
          ]
        },
        {
          "key": "proverb-beans",
          "variant": "gulf-sayings",
          "difficulty": "easy",
          "brief": "مثل متداول: «لا تقول فول لين يصير بالمكيول».",
          "subject": [
            "لا تقول فول لين يصير بالمكيول"
          ],
          "prompt": "كمّل المثل: «لا تقول فول لين يصير…»",
          "options": [
            "بالمكيول",
            "في القدر",
            "على النار",
            "في السوق"
          ],
          "reasons": [
            "«في القدر» مو تكملة المثل المعروف",
            "«على النار» مو تكملة المثل المعروف",
            "«في السوق» مو تكملة المثل المعروف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "لا تقول فول لين يصير بالمكيول"
            }
          ]
        },
        {
          "key": "proverb-market",
          "variant": "gulf-sayings",
          "difficulty": "easy",
          "brief": "مثل متداول: «ما يمدح السوق إلا من ربح فيه».",
          "subject": [
            "ما يمدح السوق إلا من ربح فيه"
          ],
          "prompt": "كمّل المثل: «ما يمدح السوق إلا من…»",
          "options": [
            "ربح فيه",
            "سكن جنبه",
            "ضاع فيه",
            "مر عليه"
          ],
          "reasons": [
            "«سكن جنبه» مو تكملة المثل المعروف",
            "«ضاع فيه» مو تكملة المثل المعروف",
            "«مر عليه» مو تكملة المثل المعروف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "ما يمدح السوق إلا من ربح فيه"
            }
          ]
        },
        {
          "key": "proverb-palm-kid",
          "variant": "gulf-sayings",
          "difficulty": "easy",
          "brief": "مثل متداول: «الطول طول نخلة والعقل عقل سخلة».",
          "subject": [
            "الطول طول نخلة والعقل عقل سخلة"
          ],
          "prompt": "كمّل المثل: «الطول طول نخلة والعقل…»",
          "options": [
            "عقل سخلة",
            "عقل نملة",
            "عقل بومة",
            "عقل جمل"
          ],
          "reasons": [
            "«عقل نملة» مو تكملة المثل المعروف",
            "«عقل بومة» مو تكملة المثل المعروف",
            "«عقل جمل» مو تكملة المثل المعروف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "الطول طول نخلة والعقل عقل سخلة"
            }
          ]
        },
        {
          "key": "proverb-friend",
          "variant": "people-and-neighbours",
          "difficulty": "easy",
          "brief": "مثل متداول: «الصديق وقت الضيق».",
          "subject": [
            "الصديق وقت الضيق"
          ],
          "prompt": "كمّل المثل: «الصديق وقت…»",
          "options": [
            "الضيق",
            "السفر",
            "العشا",
            "الفرح"
          ],
          "reasons": [
            "«السفر» مو تكملة المثل المعروف",
            "«العشا» مو تكملة المثل المعروف",
            "«الفرح» مو تكملة المثل المعروف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "الصديق وقت الضيق"
            }
          ]
        },
        {
          "key": "proverb-grapes",
          "variant": "gulf-sayings",
          "difficulty": "easy",
          "brief": "مثل متداول: «اللي ما يطول العنب يقول حامض».",
          "subject": [
            "اللي ما يطول العنب يقول حامض"
          ],
          "prompt": "كمّل المثل: «اللي ما يطول العنب…»",
          "options": [
            "يقول حامض",
            "يشتري تمر",
            "يزرع غيره",
            "يجيب سلم"
          ],
          "reasons": [
            "«يشتري تمر» مو تكملة المثل المعروف",
            "«يزرع غيره» مو تكملة المثل المعروف",
            "«يجيب سلم» مو تكملة المثل المعروف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "اللي ما يطول العنب يقول حامض"
            }
          ]
        },
        {
          "key": "proverb-sword",
          "variant": "classical",
          "difficulty": "easy",
          "brief": "مثل متداول: «الوقت كالسيف إن لم تقطعه قطعك».",
          "subject": [
            "الوقت كالسيف إن لم تقطعه قطعك"
          ],
          "prompt": "كمّل المثل: «الوقت كالسيف إن لم تقطعه…»",
          "options": [
            "قطعك",
            "سبقك",
            "تركك",
            "نسيك"
          ],
          "reasons": [
            "«سبقك» مو تكملة المثل المعروف",
            "«تركك» مو تكملة المثل المعروف",
            "«نسيك» مو تكملة المثل المعروف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "الوقت كالسيف إن لم تقطعه قطعك"
            }
          ]
        },
        {
          "key": "proverb-found",
          "variant": "classical",
          "difficulty": "easy",
          "brief": "مثل متداول: «من جدّ وجد».",
          "subject": [
            "من جدّ وجد"
          ],
          "prompt": "كمّل المثل: «من جدّ…»",
          "options": [
            "وجد",
            "لعب",
            "نام",
            "سافر"
          ],
          "reasons": [
            "«لعب» مو تكملة المثل المعروف",
            "«نام» مو تكملة المثل المعروف",
            "«سافر» مو تكملة المثل المعروف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "من جدّ وجد"
            }
          ]
        },
        {
          "key": "proverb-harvest",
          "variant": "classical",
          "difficulty": "easy",
          "brief": "مثل متداول: «من زرع حصد».",
          "subject": [
            "من زرع حصد"
          ],
          "prompt": "كمّل المثل: «من زرع…»",
          "options": [
            "حصد",
            "شبع",
            "تعب",
            "باع"
          ],
          "reasons": [
            "«شبع» مو تكملة المثل المعروف",
            "«تعب» مو تكملة المثل المعروف",
            "«باع» مو تكملة المثل المعروف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "من زرع حصد"
            }
          ]
        },
        {
          "key": "proverb-brief-words",
          "variant": "classical",
          "difficulty": "easy",
          "brief": "مثل متداول: «خير الكلام ما قلّ ودلّ».",
          "subject": [
            "خير الكلام ما قلّ ودلّ"
          ],
          "prompt": "كمّل المثل: «خير الكلام ما قلّ…»",
          "options": [
            "ودلّ",
            "وراح",
            "وانتهى",
            "وطال"
          ],
          "reasons": [
            "«وراح» مو تكملة المثل المعروف",
            "«وانتهى» مو تكملة المثل المعروف",
            "«وطال» مو تكملة المثل المعروف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "خير الكلام ما قلّ ودلّ"
            }
          ]
        },
        {
          "key": "proverb-brother",
          "variant": "classical",
          "difficulty": "easy",
          "brief": "مثل متداول: «رب أخ لك لم تلده أمك».",
          "subject": [
            "رب أخ لك لم تلده أمك"
          ],
          "prompt": "كمّل المثل: «رب أخ لك لم تلده…»",
          "options": [
            "أمك",
            "جدتك",
            "خالتك",
            "عمتك"
          ],
          "reasons": [
            "«جدتك» مو تكملة المثل المعروف",
            "«خالتك» مو تكملة المثل المعروف",
            "«عمتك» مو تكملة المثل المعروف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "رب أخ لك لم تلده أمك"
            }
          ]
        },
        {
          "key": "proverb-bird-hand",
          "variant": "animals-in-proverbs",
          "difficulty": "easy",
          "brief": "مثل متداول: «عصفور باليد ولا عشرة على الشجرة».",
          "subject": [
            "عصفور باليد ولا عشرة على الشجرة"
          ],
          "prompt": "كمّل المثل: «عصفور باليد ولا عشرة…»",
          "options": [
            "على الشجرة",
            "في القفص",
            "في السما",
            "على السطح"
          ],
          "reasons": [
            "«في القفص» مو تكملة المثل المعروف",
            "«في السما» مو تكملة المثل المعروف",
            "«على السطح» مو تكملة المثل المعروف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "عصفور باليد ولا عشرة على الشجرة"
            }
          ]
        },
        {
          "key": "proverb-neighbour",
          "variant": "people-and-neighbours",
          "difficulty": "easy",
          "brief": "مثل متداول: «الجار قبل الدار».",
          "subject": [
            "الجار قبل الدار"
          ],
          "prompt": "كمّل المثل: «الجار قبل…»",
          "options": [
            "الدار",
            "السوق",
            "النوم",
            "العشا"
          ],
          "reasons": [
            "«السوق» مو تكملة المثل المعروف",
            "«النوم» مو تكملة المثل المعروف",
            "«العشا» مو تكملة المثل المعروف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "الجار قبل الدار"
            }
          ]
        },
        {
          "key": "proverb-companion",
          "variant": "people-and-neighbours",
          "difficulty": "easy",
          "brief": "مثل متداول: «الرفيق قبل الطريق».",
          "subject": [
            "الرفيق قبل الطريق"
          ],
          "prompt": "كمّل المثل: «الرفيق قبل…»",
          "options": [
            "الطريق",
            "السوق",
            "المطار",
            "الشنطة"
          ],
          "reasons": [
            "«السوق» مو تكملة المثل المعروف",
            "«المطار» مو تكملة المثل المعروف",
            "«الشنطة» مو تكملة المثل المعروف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "الرفيق قبل الطريق"
            }
          ]
        },
        {
          "key": "proverb-haste-regret",
          "variant": "patience-and-work",
          "difficulty": "easy",
          "brief": "مثل متداول: «في التأني السلامة وفي العجلة الندامة».",
          "subject": [
            "في التأني السلامة وفي العجلة الندامة"
          ],
          "prompt": "كمّل المثل: «في التأني السلامة وفي العجلة…»",
          "options": [
            "الندامة",
            "الغرامة",
            "الزحمة",
            "السرعة"
          ],
          "reasons": [
            "«الغرامة» مو تكملة المثل المعروف",
            "«الزحمة» مو تكملة المثل المعروف",
            "«السرعة» مو تكملة المثل المعروف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "في التأني السلامة وفي العجلة الندامة"
            }
          ]
        },
        {
          "key": "proverb-every-place",
          "variant": "classical",
          "difficulty": "easy",
          "brief": "مثل متداول: «لكل مقام مقال».",
          "subject": [
            "لكل مقام مقال"
          ],
          "prompt": "كمّل المثل: «لكل مقام…»",
          "options": [
            "مقال",
            "كرسي",
            "ضيف",
            "سؤال"
          ],
          "reasons": [
            "«كرسي» مو تكملة المثل المعروف",
            "«ضيف» مو تكملة المثل المعروف",
            "«سؤال» مو تكملة المثل المعروف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "لكل مقام مقال"
            }
          ]
        },
        {
          "key": "proverb-prevention",
          "variant": "classical",
          "difficulty": "easy",
          "brief": "مثل متداول: «درهم وقاية خير من قنطار علاج».",
          "subject": [
            "درهم وقاية خير من قنطار علاج"
          ],
          "prompt": "كمّل المثل: «درهم وقاية خير من…»",
          "options": [
            "قنطار علاج",
            "كيس ذهب",
            "مية طبيب",
            "ألف ريال"
          ],
          "reasons": [
            "«كيس ذهب» مو تكملة المثل المعروف",
            "«مية طبيب» مو تكملة المثل المعروف",
            "«ألف ريال» مو تكملة المثل المعروف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "درهم وقاية خير من قنطار علاج"
            }
          ]
        },
        {
          "key": "proverb-stone",
          "variant": "classical",
          "difficulty": "easy",
          "brief": "مثل متداول: «العلم في الصغر كالنقش على الحجر».",
          "subject": [
            "العلم في الصغر كالنقش على الحجر"
          ],
          "prompt": "كمّل المثل: «العلم في الصغر كالنقش على…»",
          "options": [
            "الحجر",
            "الشجر",
            "الورق",
            "الرمل"
          ],
          "reasons": [
            "«الشجر» مو تكملة المثل المعروف",
            "«الورق» مو تكملة المثل المعروف",
            "«الرمل» مو تكملة المثل المعروف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "العلم في الصغر كالنقش على الحجر"
            }
          ]
        },
        {
          "key": "proverb-gold-silence",
          "variant": "classical",
          "difficulty": "easy",
          "brief": "مثل متداول: «الكلام من فضة والسكوت من ذهب».",
          "subject": [
            "الكلام من فضة والسكوت من ذهب"
          ],
          "prompt": "كمّل المثل: «الكلام من فضة والسكوت من…»",
          "options": [
            "ذهب",
            "ألماس",
            "حديد",
            "خشب"
          ],
          "reasons": [
            "«ألماس» مو تكملة المثل المعروف",
            "«حديد» مو تكملة المثل المعروف",
            "«خشب» مو تكملة المثل المعروف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "الكلام من فضة والسكوت من ذهب"
            }
          ]
        },
        {
          "key": "proverb-lacks",
          "variant": "classical",
          "difficulty": "easy",
          "brief": "مثل متداول: «فاقد الشيء لا يعطيه».",
          "subject": [
            "فاقد الشيء لا يعطيه"
          ],
          "prompt": "كمّل المثل: «فاقد الشيء…»",
          "options": [
            "لا يعطيه",
            "لا ينساه",
            "يشتريه",
            "يدور عليه"
          ],
          "reasons": [
            "«لا ينساه» مو تكملة المثل المعروف",
            "«يشتريه» مو تكملة المثل المعروف",
            "«يدور عليه» مو تكملة المثل المعروف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "فاقد الشيء لا يعطيه"
            }
          ]
        },
        {
          "key": "proverb-misfortunes",
          "variant": "classical",
          "difficulty": "easy",
          "brief": "مثل متداول: «مصائب قوم عند قوم فوائد».",
          "subject": [
            "مصائب قوم عند قوم فوائد"
          ],
          "prompt": "كمّل المثل: «مصائب قوم عند قوم…»",
          "options": [
            "فوائد",
            "موائد",
            "أخبار",
            "قصص"
          ],
          "reasons": [
            "«موائد» مو تكملة المثل المعروف",
            "«أخبار» مو تكملة المثل المعروف",
            "«قصص» مو تكملة المثل المعروف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "مصائب قوم عند قوم فوائد"
            }
          ]
        },
        {
          "key": "proverb-shann",
          "variant": "classical",
          "difficulty": "easy",
          "brief": "مثل متداول: «وافق شنّ طبقة».",
          "subject": [
            "وافق شنّ طبقة"
          ],
          "prompt": "كمّل المثل: «وافق شنّ…»",
          "options": [
            "طبقة",
            "صحنه",
            "جاره",
            "أخاه"
          ],
          "reasons": [
            "«صحنه» مو تكملة المثل المعروف",
            "«جاره» مو تكملة المثل المعروف",
            "«أخاه» مو تكملة المثل المعروف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "وافق شنّ طبقة"
            }
          ]
        },
        {
          "key": "proverb-hunayn",
          "variant": "classical",
          "difficulty": "easy",
          "brief": "مثل متداول: «رجع بخفّي حنين».",
          "subject": [
            "رجع بخفّي حنين"
          ],
          "prompt": "كمّل المثل: «رجع بخفّي…»",
          "options": [
            "حنين",
            "حسين",
            "سليم",
            "أمين"
          ],
          "reasons": [
            "«حسين» مو تكملة المثل المعروف",
            "«سليم» مو تكملة المثل المعروف",
            "«أمين» مو تكملة المثل المعروف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "رجع بخفّي حنين"
            }
          ]
        },
        {
          "key": "proverb-clap",
          "variant": "people-and-neighbours",
          "difficulty": "easy",
          "brief": "مثل متداول: «اليد الواحدة لا تصفق».",
          "subject": [
            "اليد الواحدة لا تصفق"
          ],
          "prompt": "كمّل المثل: «اليد الواحدة لا…»",
          "options": [
            "تصفق",
            "تكتب",
            "تطبخ",
            "تلعب"
          ],
          "reasons": [
            "«تكتب» مو تكملة المثل المعروف",
            "«تطبخ» مو تكملة المثل المعروف",
            "«تلعب» مو تكملة المثل المعروف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "اليد الواحدة لا تصفق"
            }
          ]
        },
        {
          "key": "proverb-relief",
          "variant": "patience-and-work",
          "difficulty": "easy",
          "brief": "مثل متداول: «الصبر مفتاح الفرج».",
          "subject": [
            "الصبر مفتاح الفرج"
          ],
          "prompt": "كمّل المثل: «الصبر مفتاح…»",
          "options": [
            "الفرج",
            "البيت",
            "السيارة",
            "الكنز"
          ],
          "reasons": [
            "«البيت» مو تكملة المثل المعروف",
            "«السيارة» مو تكملة المثل المعروف",
            "«الكنز» مو تكملة المثل المعروف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "الصبر مفتاح الفرج"
            }
          ]
        },
        {
          "key": "proverb-come-along",
          "variant": "gulf-sayings",
          "difficulty": "easy",
          "brief": "مثل متداول: «اللي ما يجي معك تعال معه».",
          "subject": [
            "اللي ما يجي معك تعال معه"
          ],
          "prompt": "كمّل المثل: «اللي ما يجي معك…»",
          "options": [
            "تعال معه",
            "اتركه وامش",
            "اصبر عليه",
            "ناده مرتين"
          ],
          "reasons": [
            "«اتركه وامش» مو تكملة المثل المعروف",
            "«اصبر عليه» مو تكملة المثل المعروف",
            "«ناده مرتين» مو تكملة المثل المعروف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "اللي ما يجي معك تعال معه"
            }
          ]
        },
        {
          "key": "proverb-movement",
          "variant": "patience-and-work",
          "difficulty": "easy",
          "brief": "مثل متداول: «الحركة بركة».",
          "subject": [
            "الحركة بركة"
          ],
          "prompt": "كمّل المثل: «الحركة…»",
          "options": [
            "بركة",
            "رياضة",
            "صحة",
            "سرعة"
          ],
          "reasons": [
            "«رياضة» مو تكملة المثل المعروف",
            "«صحة» مو تكملة المثل المعروف",
            "«سرعة» مو تكملة المثل المعروف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "الحركة بركة"
            }
          ]
        },
        {
          "key": "proverb-haste",
          "variant": "patience-and-work",
          "difficulty": "easy",
          "brief": "مثل متداول: «العجلة من الشيطان».",
          "subject": [
            "العجلة من الشيطان"
          ],
          "prompt": "كمّل المثل: «العجلة من…»",
          "options": [
            "الشيطان",
            "الجوع",
            "النوم",
            "الزحمة"
          ],
          "reasons": [
            "«الجوع» مو تكملة المثل المعروف",
            "«النوم» مو تكملة المثل المعروف",
            "«الزحمة» مو تكملة المثل المعروف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "العجلة من الشيطان"
            }
          ]
        },
        {
          "key": "proverb-past",
          "variant": "patience-and-work",
          "difficulty": "easy",
          "brief": "مثل متداول: «اللي فات مات».",
          "subject": [
            "اللي فات مات"
          ],
          "prompt": "كمّل المثل: «اللي فات…»",
          "options": [
            "مات",
            "نام",
            "عاد",
            "ضحك"
          ],
          "reasons": [
            "«نام» مو تكملة المثل المعروف",
            "«عاد» مو تكملة المثل المعروف",
            "«ضحك» مو تكملة المثل المعروف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "اللي فات مات"
            }
          ]
        },
        {
          "key": "proverb-ships",
          "variant": "patience-and-work",
          "difficulty": "easy",
          "brief": "مثل متداول: «تجري الرياح بما لا تشتهي السفن».",
          "subject": [
            "تجري الرياح بما لا تشتهي السفن"
          ],
          "prompt": "كمّل المثل: «تجري الرياح بما لا تشتهي…»",
          "options": [
            "السفن",
            "الطيور",
            "الجبال",
            "الأسماك"
          ],
          "reasons": [
            "«الطيور» مو تكملة المثل المعروف",
            "«الجبال» مو تكملة المثل المعروف",
            "«الأسماك» مو تكملة المثل المعروف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "تجري الرياح بما لا تشتهي السفن"
            }
          ]
        },
        {
          "key": "proverb-today-work",
          "variant": "patience-and-work",
          "difficulty": "easy",
          "brief": "مثل متداول: «لا تؤجل عمل اليوم إلى الغد».",
          "subject": [
            "لا تؤجل عمل اليوم إلى الغد"
          ],
          "prompt": "كمّل المثل: «لا تؤجل عمل اليوم إلى…»",
          "options": [
            "الغد",
            "العيد",
            "الصيف",
            "الجمعة"
          ],
          "reasons": [
            "«العيد» مو تكملة المثل المعروف",
            "«الصيف» مو تكملة المثل المعروف",
            "«الجمعة» مو تكملة المثل المعروف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "لا تؤجل عمل اليوم إلى الغد"
            }
          ]
        },
        {
          "key": "proverb-knocking",
          "variant": "patience-and-work",
          "difficulty": "easy",
          "brief": "مثل متداول: «كثر الدق يفك اللحام».",
          "subject": [
            "كثر الدق يفك اللحام"
          ],
          "prompt": "كمّل المثل: «كثر الدق يفك…»",
          "options": [
            "اللحام",
            "الباب",
            "الزجاج",
            "المسمار"
          ],
          "reasons": [
            "«الباب» مو تكملة المثل المعروف",
            "«الزجاج» مو تكملة المثل المعروف",
            "«المسمار» مو تكملة المثل المعروف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "كثر الدق يفك اللحام"
            }
          ]
        },
        {
          "key": "proverb-monkey",
          "variant": "animals-in-proverbs",
          "difficulty": "easy",
          "brief": "مثل متداول: «القرد في عين أمه غزال».",
          "subject": [
            "القرد في عين أمه غزال"
          ],
          "prompt": "كمّل المثل: «القرد في عين أمه…»",
          "options": [
            "غزال",
            "أسد",
            "أمير",
            "فراشة"
          ],
          "reasons": [
            "«أسد» مو تكملة المثل المعروف",
            "«أمير» مو تكملة المثل المعروف",
            "«فراشة» مو تكملة المثل المعروف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "القرد في عين أمه غزال"
            }
          ]
        },
        {
          "key": "proverb-goose",
          "variant": "animals-in-proverbs",
          "difficulty": "easy",
          "brief": "مثل متداول: «ابن الوز عوام».",
          "subject": [
            "ابن الوز عوام"
          ],
          "prompt": "كمّل المثل: «ابن الوز…»",
          "options": [
            "عوام",
            "طيار",
            "نوام",
            "طباخ"
          ],
          "reasons": [
            "«طيار» مو تكملة المثل المعروف",
            "«نوام» مو تكملة المثل المعروف",
            "«طباخ» مو تكملة المثل المعروف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "ابن الوز عوام"
            }
          ]
        },
        {
          "key": "proverb-rooster",
          "variant": "animals-in-proverbs",
          "difficulty": "easy",
          "brief": "مثل متداول: «كل ديك على مزبلته صياح».",
          "subject": [
            "كل ديك على مزبلته صياح"
          ],
          "prompt": "كمّل المثل: «كل ديك على مزبلته…»",
          "options": [
            "صياح",
            "نايم",
            "شبعان",
            "زعلان"
          ],
          "reasons": [
            "«نايم» مو تكملة المثل المعروف",
            "«شبعان» مو تكملة المثل المعروف",
            "«زعلان» مو تكملة المثل المعروف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "كل ديك على مزبلته صياح"
            }
          ]
        },
        {
          "key": "proverb-birds",
          "variant": "animals-in-proverbs",
          "difficulty": "easy",
          "brief": "مثل متداول: «الطيور على أشكالها تقع».",
          "subject": [
            "الطيور على أشكالها تقع"
          ],
          "prompt": "كمّل المثل: «الطيور على أشكالها…»",
          "options": [
            "تقع",
            "تنام",
            "تغني",
            "تاكل"
          ],
          "reasons": [
            "«تنام» مو تكملة المثل المعروف",
            "«تغني» مو تكملة المثل المعروف",
            "«تاكل» مو تكملة المثل المعروف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "الطيور على أشكالها تقع"
            }
          ]
        },
        {
          "key": "proverb-egg-rooster",
          "variant": "animals-in-proverbs",
          "difficulty": "easy",
          "brief": "مثل متداول: «الديك الفصيح من البيضة يصيح».",
          "subject": [
            "الديك الفصيح من البيضة يصيح"
          ],
          "prompt": "كمّل المثل: «الديك الفصيح من البيضة…»",
          "options": [
            "يصيح",
            "يطير",
            "يمشي",
            "ينام"
          ],
          "reasons": [
            "«يطير» مو تكملة المثل المعروف",
            "«يمشي» مو تكملة المثل المعروف",
            "«ينام» مو تكملة المثل المعروف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "الديك الفصيح من البيضة يصيح"
            }
          ]
        },
        {
          "key": "proverb-two-birds",
          "variant": "animals-in-proverbs",
          "difficulty": "easy",
          "brief": "مثل متداول: «ضرب عصفورين بحجر واحد».",
          "subject": [
            "ضرب عصفورين بحجر واحد"
          ],
          "prompt": "كمّل المثل: «ضرب عصفورين…»",
          "options": [
            "بحجر واحد",
            "بعصا طويلة",
            "بكورة قدم",
            "بيد وحدة"
          ],
          "reasons": [
            "«بعصا طويلة» مو تكملة المثل المعروف",
            "«بكورة قدم» مو تكملة المثل المعروف",
            "«بيد وحدة» مو تكملة المثل المعروف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "ضرب عصفورين بحجر واحد"
            }
          ]
        },
        {
          "key": "proverb-caravan",
          "variant": "animals-in-proverbs",
          "difficulty": "easy",
          "brief": "مثل متداول: «القافلة تسير والكلاب تنبح».",
          "subject": [
            "القافلة تسير والكلاب تنبح"
          ],
          "prompt": "كمّل المثل: «القافلة تسير والكلاب…»",
          "options": [
            "تنبح",
            "تنام",
            "تلعب",
            "تاكل"
          ],
          "reasons": [
            "«تنام» مو تكملة المثل المعروف",
            "«تلعب» مو تكملة المثل المعروف",
            "«تاكل» مو تكملة المثل المعروف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "القافلة تسير والكلاب تنبح"
            }
          ]
        },
        {
          "key": "proverb-cub",
          "variant": "animals-in-proverbs",
          "difficulty": "easy",
          "brief": "مثل متداول: «هذا الشبل من ذاك الأسد».",
          "subject": [
            "هذا الشبل من ذاك الأسد"
          ],
          "prompt": "كمّل المثل: «هذا الشبل من ذاك…»",
          "options": [
            "الأسد",
            "النمر",
            "الذيب",
            "القط"
          ],
          "reasons": [
            "«النمر» مو تكملة المثل المعروف",
            "«الذيب» مو تكملة المثل المعروف",
            "«القط» مو تكملة المثل المعروف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "هذا الشبل من ذاك الأسد"
            }
          ]
        },
        {
          "key": "proverb-straw",
          "variant": "animals-in-proverbs",
          "difficulty": "easy",
          "brief": "مثل متداول: «القشة اللي قصمت ظهر البعير».",
          "subject": [
            "القشة اللي قصمت ظهر البعير"
          ],
          "prompt": "كمّل المثل: «القشة اللي قصمت ظهر…»",
          "options": [
            "البعير",
            "الحصان",
            "الفيل",
            "الحمار"
          ],
          "reasons": [
            "«الحصان» مو تكملة المثل المعروف",
            "«الفيل» مو تكملة المثل المعروف",
            "«الحمار» مو تكملة المثل المعروف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "القشة اللي قصمت ظهر البعير"
            }
          ]
        },
        {
          "key": "proverb-load",
          "variant": "animals-in-proverbs",
          "difficulty": "easy",
          "brief": "مثل متداول: «الجمل بما حمل».",
          "subject": [
            "الجمل بما حمل"
          ],
          "prompt": "كمّل المثل: «الجمل بما…»",
          "options": [
            "حمل",
            "أكل",
            "شرب",
            "مشى"
          ],
          "reasons": [
            "«أكل» مو تكملة المثل المعروف",
            "«شرب» مو تكملة المثل المعروف",
            "«مشى» مو تكملة المثل المعروف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "الجمل بما حمل"
            }
          ]
        },
        {
          "key": "proverb-cat-away",
          "variant": "animals-in-proverbs",
          "difficulty": "easy",
          "brief": "مثل متداول: «إن غاب القط العب يا فار».",
          "subject": [
            "إن غاب القط العب يا فار"
          ],
          "prompt": "كمّل المثل: «إن غاب القط…»",
          "options": [
            "العب يا فار",
            "نام يا كلب",
            "كل يا عصفور",
            "اهرب يا أرنب"
          ],
          "reasons": [
            "«نام يا كلب» مو تكملة المثل المعروف",
            "«كل يا عصفور» مو تكملة المثل المعروف",
            "«اهرب يا أرنب» مو تكملة المثل المعروف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "إن غاب القط العب يا فار"
            }
          ]
        },
        {
          "key": "proverb-ash",
          "variant": "people-and-neighbours",
          "difficulty": "easy",
          "brief": "مثل متداول: «النار ما تخلّف إلا رماد».",
          "subject": [
            "النار ما تخلّف إلا رماد"
          ],
          "prompt": "كمّل المثل: «النار ما تخلّف إلا…»",
          "options": [
            "رماد",
            "دخان",
            "جمر",
            "حطب"
          ],
          "reasons": [
            "«دخان» مو تكملة المثل المعروف",
            "«جمر» مو تكملة المثل المعروف",
            "«حطب» مو تكملة المثل المعروف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "النار ما تخلّف إلا رماد"
            }
          ]
        },
        {
          "key": "proverb-father",
          "variant": "people-and-neighbours",
          "difficulty": "easy",
          "brief": "مثل متداول: «من شابه أباه فما ظلم».",
          "subject": [
            "من شابه أباه فما ظلم"
          ],
          "prompt": "كمّل المثل: «من شابه أباه…»",
          "options": [
            "فما ظلم",
            "فما كذب",
            "فقد نجح",
            "فقد كبر"
          ],
          "reasons": [
            "«فما كذب» مو تكملة المثل المعروف",
            "«فقد نجح» مو تكملة المثل المعروف",
            "«فقد كبر» مو تكملة المثل المعروف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "من شابه أباه فما ظلم"
            }
          ]
        },
        {
          "key": "proverb-far-eye",
          "variant": "people-and-neighbours",
          "difficulty": "easy",
          "brief": "مثل متداول: «البعيد عن العين بعيد عن القلب».",
          "subject": [
            "البعيد عن العين بعيد عن القلب"
          ],
          "prompt": "كمّل المثل: «البعيد عن العين بعيد عن…»",
          "options": [
            "القلب",
            "البيت",
            "الأذن",
            "اليد"
          ],
          "reasons": [
            "«البيت» مو تكملة المثل المعروف",
            "«الأذن» مو تكملة المثل المعروف",
            "«اليد» مو تكملة المثل المعروف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "البعيد عن العين بعيد عن القلب"
            }
          ]
        },
        {
          "key": "proverb-heaven",
          "variant": "people-and-neighbours",
          "difficulty": "easy",
          "brief": "مثل متداول: «الجنة بدون ناس ما تنداس».",
          "subject": [
            "الجنة بدون ناس ما تنداس"
          ],
          "prompt": "كمّل المثل: «الجنة بدون ناس…»",
          "options": [
            "ما تنداس",
            "ما تنسى",
            "ما تنباع",
            "ما تنشاف"
          ],
          "reasons": [
            "«ما تنسى» مو تكملة المثل المعروف",
            "«ما تنباع» مو تكملة المثل المعروف",
            "«ما تنشاف» مو تكملة المثل المعروف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "الجنة بدون ناس ما تنداس"
            }
          ]
        },
        {
          "key": "proverb-blood",
          "variant": "people-and-neighbours",
          "difficulty": "easy",
          "brief": "مثل متداول: «الدم ما يصير موية».",
          "subject": [
            "الدم ما يصير موية"
          ],
          "prompt": "كمّل المثل: «الدم ما يصير…»",
          "options": [
            "موية",
            "عصير",
            "حليب",
            "حبر"
          ],
          "reasons": [
            "«عصير» مو تكملة المثل المعروف",
            "«حليب» مو تكملة المثل المعروف",
            "«حبر» مو تكملة المثل المعروف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "الدم ما يصير موية"
            }
          ]
        },
        {
          "key": "proverb-own-house",
          "variant": "people-and-neighbours",
          "difficulty": "easy",
          "brief": "مثل متداول: «من طلع من داره قلّ مقداره».",
          "subject": [
            "من طلع من داره قلّ مقداره"
          ],
          "prompt": "كمّل المثل: «من طلع من داره…»",
          "options": [
            "قلّ مقداره",
            "ضاع مشواره",
            "زادت أخباره",
            "بكى جاره"
          ],
          "reasons": [
            "«ضاع مشواره» مو تكملة المثل المعروف",
            "«زادت أخباره» مو تكملة المثل المعروف",
            "«بكى جاره» مو تكملة المثل المعروف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "من طلع من داره قلّ مقداره"
            }
          ]
        },
        {
          "key": "proverb-halves",
          "variant": "gulf-sayings",
          "difficulty": "easy",
          "brief": "مثل متداول: «راعي النصيفة سالم».",
          "subject": [
            "راعي النصيفة سالم"
          ],
          "prompt": "كمّل المثل: «راعي النصيفة…»",
          "options": [
            "سالم",
            "خسران",
            "تعبان",
            "زعلان"
          ],
          "reasons": [
            "«خسران» مو تكملة المثل المعروف",
            "«تعبان» مو تكملة المثل المعروف",
            "«زعلان» مو تكملة المثل المعروف"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "راعي النصيفة سالم"
            }
          ]
        }
      ]
    },
    {
      "familyKey": "word-completion",
      "name": "كمّل الكلمة",
      "description": "كلمة على مربعات ناقصة حروف، ونوعها مكتوب في السؤال. كلمة وحدة بس تركب.",
      "playerSolve": "تمييز كلمة مألوفة من حروفها الظاهرة.",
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
          "key": "places",
          "name": "أماكن",
          "brief": "A place people go: a building or a kind of place, not a named city."
        },
        {
          "key": "food",
          "name": "أكل",
          "brief": "A dish or an ingredient."
        },
        {
          "key": "animals",
          "name": "حيوانات",
          "brief": "An animal or a bird."
        },
        {
          "key": "jobs",
          "name": "مهن",
          "brief": "A job."
        },
        {
          "key": "household",
          "name": "أشياء البيت",
          "brief": "Something found at home."
        },
        {
          "key": "school-and-office",
          "name": "مدرسة ومكتب",
          "brief": "Something found in a school or an office."
        }
      ],
      "capacity": 96
    },
    {
      "familyKey": "antonym",
      "name": "وش عكسها؟",
      "description": "كلمة يومية والمطلوب عكسها في المعنى.",
      "playerSolve": "استحضار ضد كلمة مألوفة.",
      "modality": "antonym-recall",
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
          "key": "describing-words",
          "name": "صفات",
          "brief": "The opposite of an everyday describing word.",
          "capacity": 20
        },
        {
          "key": "doing-words",
          "name": "أفعال",
          "brief": "The opposite of an everyday verb.",
          "capacity": 14
        },
        {
          "key": "feelings",
          "name": "مشاعر",
          "brief": "The opposite of a feeling.",
          "capacity": 8
        },
        {
          "key": "place-and-time",
          "name": "مكان ووقت",
          "brief": "The opposite of a word of place or time.",
          "capacity": 5
        }
      ],
      "capacity": 47,
      "evidenceType": "none",
      "bank": [
        {
          "key": "opposite-stingy",
          "variant": "describing-words",
          "difficulty": "easy",
          "brief": "عكس «بخيل» هو «كريم».",
          "subject": [
            "بخيل",
            "كريم"
          ],
          "prompt": "وش عكس «بخيل»؟",
          "options": [
            "كريم",
            "فقير",
            "ذكي",
            "طويل"
          ],
          "reasons": [
            "«فقير» مو عكس «بخيل»",
            "«ذكي» مو عكس «بخيل»",
            "«طويل» مو عكس «بخيل»"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "بخيل: عكسها كريم"
            }
          ]
        },
        {
          "key": "opposite-brave",
          "variant": "describing-words",
          "difficulty": "easy",
          "brief": "عكس «شجاع» هو «جبان».",
          "subject": [
            "شجاع",
            "جبان"
          ],
          "prompt": "وش عكس «شجاع»؟",
          "options": [
            "جبان",
            "ضعيف",
            "كبير",
            "سريع"
          ],
          "reasons": [
            "«ضعيف» مو عكس «شجاع»",
            "«كبير» مو عكس «شجاع»",
            "«سريع» مو عكس «شجاع»"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "شجاع: عكسها جبان"
            }
          ]
        },
        {
          "key": "opposite-lazy",
          "variant": "describing-words",
          "difficulty": "easy",
          "brief": "عكس «كسول» هو «نشيط».",
          "subject": [
            "كسول",
            "نشيط"
          ],
          "prompt": "وش عكس «كسول»؟",
          "options": [
            "نشيط",
            "نايم",
            "جوعان",
            "قصير"
          ],
          "reasons": [
            "«نايم» مو عكس «كسول»",
            "«جوعان» مو عكس «كسول»",
            "«قصير» مو عكس «كسول»"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "كسول: عكسها نشيط"
            }
          ]
        },
        {
          "key": "opposite-rough",
          "variant": "describing-words",
          "difficulty": "easy",
          "brief": "عكس «خشن» هو «ناعم».",
          "subject": [
            "خشن",
            "ناعم"
          ],
          "prompt": "وش عكس «خشن»؟",
          "options": [
            "ناعم",
            "قاسي",
            "بارد",
            "ثقيل"
          ],
          "reasons": [
            "«قاسي» مو عكس «خشن»",
            "«بارد» مو عكس «خشن»",
            "«ثقيل» مو عكس «خشن»"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "خشن: عكسها ناعم"
            }
          ]
        },
        {
          "key": "opposite-chatty",
          "variant": "describing-words",
          "difficulty": "easy",
          "brief": "عكس «ثرثار» هو «قليل الكلام».",
          "subject": [
            "ثرثار",
            "قليل الكلام"
          ],
          "prompt": "وش عكس «ثرثار»؟",
          "options": [
            "قليل الكلام",
            "مزعج",
            "كذاب",
            "فضولي"
          ],
          "reasons": [
            "«مزعج» مو عكس «ثرثار»",
            "«كذاب» مو عكس «ثرثار»",
            "«فضولي» مو عكس «ثرثار»"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "ثرثار: عكسها قليل الكلام"
            }
          ]
        },
        {
          "key": "opposite-humble",
          "variant": "describing-words",
          "difficulty": "easy",
          "brief": "عكس «متواضع» هو «مغرور».",
          "subject": [
            "متواضع",
            "مغرور"
          ],
          "prompt": "وش عكس «متواضع»؟",
          "options": [
            "مغرور",
            "فقير",
            "هادي",
            "طيب"
          ],
          "reasons": [
            "«فقير» مو عكس «متواضع»",
            "«هادي» مو عكس «متواضع»",
            "«طيب» مو عكس «متواضع»"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "متواضع: عكسها مغرور"
            }
          ]
        },
        {
          "key": "opposite-mysterious",
          "variant": "describing-words",
          "difficulty": "easy",
          "brief": "عكس «غامض» هو «واضح».",
          "subject": [
            "غامض",
            "واضح"
          ],
          "prompt": "وش عكس «غامض»؟",
          "options": [
            "واضح",
            "غريب",
            "مخيف",
            "بعيد"
          ],
          "reasons": [
            "«غريب» مو عكس «غامض»",
            "«مخيف» مو عكس «غامض»",
            "«بعيد» مو عكس «غامض»"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "غامض: عكسها واضح"
            }
          ]
        },
        {
          "key": "opposite-rare",
          "variant": "describing-words",
          "difficulty": "easy",
          "brief": "عكس «نادر» هو «منتشر».",
          "subject": [
            "نادر",
            "منتشر"
          ],
          "prompt": "وش عكس «نادر»؟",
          "options": [
            "منتشر",
            "غالي",
            "قديم",
            "صغير"
          ],
          "reasons": [
            "«غالي» مو عكس «نادر»",
            "«قديم» مو عكس «نادر»",
            "«صغير» مو عكس «نادر»"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "نادر: عكسها منتشر"
            }
          ]
        },
        {
          "key": "opposite-fresh",
          "variant": "describing-words",
          "difficulty": "easy",
          "brief": "عكس «طازج» هو «بايت».",
          "subject": [
            "طازج",
            "بايت"
          ],
          "prompt": "وش عكس «طازج»؟",
          "options": [
            "بايت",
            "حار",
            "مالح",
            "نيّ"
          ],
          "reasons": [
            "«حار» مو عكس «طازج»",
            "«مالح» مو عكس «طازج»",
            "«نيّ» مو عكس «طازج»"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "طازج: عكسها بايت"
            }
          ]
        },
        {
          "key": "opposite-stubborn",
          "variant": "describing-words",
          "difficulty": "easy",
          "brief": "عكس «عنيد» هو «مطيع».",
          "subject": [
            "عنيد",
            "مطيع"
          ],
          "prompt": "وش عكس «عنيد»؟",
          "options": [
            "مطيع",
            "عصبي",
            "قوي",
            "ذكي"
          ],
          "reasons": [
            "«عصبي» مو عكس «عنيد»",
            "«قوي» مو عكس «عنيد»",
            "«ذكي» مو عكس «عنيد»"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "عنيد: عكسها مطيع"
            }
          ]
        },
        {
          "key": "opposite-crooked",
          "variant": "describing-words",
          "difficulty": "easy",
          "brief": "عكس «أعوج» هو «مستقيم».",
          "subject": [
            "أعوج",
            "مستقيم"
          ],
          "prompt": "وش عكس «أعوج»؟",
          "options": [
            "مستقيم",
            "قصير",
            "مكسور",
            "خفيف"
          ],
          "reasons": [
            "«قصير» مو عكس «أعوج»",
            "«مكسور» مو عكس «أعوج»",
            "«خفيف» مو عكس «أعوج»"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "أعوج: عكسها مستقيم"
            }
          ]
        },
        {
          "key": "opposite-famous",
          "variant": "describing-words",
          "difficulty": "easy",
          "brief": "عكس «مشهور» هو «مجهول».",
          "subject": [
            "مشهور",
            "مجهول"
          ],
          "prompt": "وش عكس «مشهور»؟",
          "options": [
            "مجهول",
            "غني",
            "محبوب",
            "كبير"
          ],
          "reasons": [
            "«غني» مو عكس «مشهور»",
            "«محبوب» مو عكس «مشهور»",
            "«كبير» مو عكس «مشهور»"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "مشهور: عكسها مجهول"
            }
          ]
        },
        {
          "key": "opposite-original",
          "variant": "describing-words",
          "difficulty": "easy",
          "brief": "عكس «أصلي» هو «مقلّد».",
          "subject": [
            "أصلي",
            "مقلّد"
          ],
          "prompt": "وش عكس «أصلي»؟",
          "options": [
            "مقلّد",
            "رخيص",
            "جديد",
            "مكسور"
          ],
          "reasons": [
            "«رخيص» مو عكس «أصلي»",
            "«جديد» مو عكس «أصلي»",
            "«مكسور» مو عكس «أصلي»"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "أصلي: عكسها مقلّد"
            }
          ]
        },
        {
          "key": "opposite-loose",
          "variant": "describing-words",
          "difficulty": "easy",
          "brief": "عكس «فضفاض» هو «ضيّق».",
          "subject": [
            "فضفاض",
            "ضيّق"
          ],
          "prompt": "وش عكس «فضفاض»؟",
          "options": [
            "ضيّق",
            "قصير",
            "خفيف",
            "قديم"
          ],
          "reasons": [
            "«قصير» مو عكس «فضفاض»",
            "«خفيف» مو عكس «فضفاض»",
            "«قديم» مو عكس «فضفاض»"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "فضفاض: عكسها ضيّق"
            }
          ]
        },
        {
          "key": "opposite-crowded",
          "variant": "describing-words",
          "difficulty": "easy",
          "brief": "عكس «مزدحم» هو «فاضي».",
          "subject": [
            "مزدحم",
            "فاضي"
          ],
          "prompt": "وش عكس «مزدحم»؟",
          "options": [
            "فاضي",
            "واسع",
            "بعيد",
            "مظلم"
          ],
          "reasons": [
            "«واسع» مو عكس «مزدحم»",
            "«بعيد» مو عكس «مزدحم»",
            "«مظلم» مو عكس «مزدحم»"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "مزدحم: عكسها فاضي"
            }
          ]
        },
        {
          "key": "opposite-noisy",
          "variant": "describing-words",
          "difficulty": "easy",
          "brief": "عكس «مزعج» هو «هادي».",
          "subject": [
            "مزعج",
            "هادي"
          ],
          "prompt": "وش عكس «مزعج»؟",
          "options": [
            "هادي",
            "بعيد",
            "حزين",
            "سريع"
          ],
          "reasons": [
            "«بعيد» مو عكس «مزعج»",
            "«حزين» مو عكس «مزعج»",
            "«سريع» مو عكس «مزعج»"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "مزعج: عكسها هادي"
            }
          ]
        },
        {
          "key": "opposite-deep",
          "variant": "describing-words",
          "difficulty": "easy",
          "brief": "عكس «عميق» هو «ضحل».",
          "subject": [
            "عميق",
            "ضحل"
          ],
          "prompt": "وش عكس «عميق»؟",
          "options": [
            "ضحل",
            "عريض",
            "بارد",
            "نظيف"
          ],
          "reasons": [
            "«عريض» مو عكس «عميق»",
            "«بارد» مو عكس «عميق»",
            "«نظيف» مو عكس «عميق»"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "عميق: عكسها ضحل"
            }
          ]
        },
        {
          "key": "opposite-clumsy",
          "variant": "describing-words",
          "difficulty": "easy",
          "brief": "عكس «أخرق» هو «ماهر».",
          "subject": [
            "أخرق",
            "ماهر"
          ],
          "prompt": "وش عكس «أخرق»؟",
          "options": [
            "ماهر",
            "سريع",
            "طويل",
            "ضعيف"
          ],
          "reasons": [
            "«سريع» مو عكس «أخرق»",
            "«طويل» مو عكس «أخرق»",
            "«ضعيف» مو عكس «أخرق»"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "أخرق: عكسها ماهر"
            }
          ]
        },
        {
          "key": "opposite-wasteful",
          "variant": "describing-words",
          "difficulty": "easy",
          "brief": "عكس «مسرف» هو «موفّر».",
          "subject": [
            "مسرف",
            "موفّر"
          ],
          "prompt": "وش عكس «مسرف»؟",
          "options": [
            "موفّر",
            "غني",
            "كريم",
            "فقير"
          ],
          "reasons": [
            "«غني» مو عكس «مسرف»",
            "«كريم» مو عكس «مسرف»",
            "«فقير» مو عكس «مسرف»"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "مسرف: عكسها موفّر"
            }
          ]
        },
        {
          "key": "opposite-spicy-tongue",
          "variant": "describing-words",
          "difficulty": "easy",
          "brief": "عكس «وقح» هو «مؤدب».",
          "subject": [
            "وقح",
            "مؤدب"
          ],
          "prompt": "وش عكس «وقح»؟",
          "options": [
            "مؤدب",
            "عصبي",
            "ذكي",
            "فضولي"
          ],
          "reasons": [
            "«عصبي» مو عكس «وقح»",
            "«ذكي» مو عكس «وقح»",
            "«فضولي» مو عكس «وقح»"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "وقح: عكسها مؤدب"
            }
          ]
        },
        {
          "key": "opposite-melt",
          "variant": "doing-words",
          "difficulty": "easy",
          "brief": "عكس «يذوب» هو «يتجمد».",
          "subject": [
            "يذوب",
            "يتجمد"
          ],
          "prompt": "وش عكس «يذوب»؟",
          "options": [
            "يتجمد",
            "يغلي",
            "ينكسر",
            "يطفو"
          ],
          "reasons": [
            "«يغلي» مو عكس «يذوب»",
            "«ينكسر» مو عكس «يذوب»",
            "«يطفو» مو عكس «يذوب»"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "يذوب: عكسها يتجمد"
            }
          ]
        },
        {
          "key": "opposite-build",
          "variant": "doing-words",
          "difficulty": "easy",
          "brief": "عكس «يبني» هو «يهدم».",
          "subject": [
            "يبني",
            "يهدم"
          ],
          "prompt": "وش عكس «يبني»؟",
          "options": [
            "يهدم",
            "يرسم",
            "ينقل",
            "يسكن"
          ],
          "reasons": [
            "«يرسم» مو عكس «يبني»",
            "«ينقل» مو عكس «يبني»",
            "«يسكن» مو عكس «يبني»"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "يبني: عكسها يهدم"
            }
          ]
        },
        {
          "key": "opposite-win",
          "variant": "doing-words",
          "difficulty": "easy",
          "brief": "عكس «يكسب» هو «يخسر».",
          "subject": [
            "يكسب",
            "يخسر"
          ],
          "prompt": "وش عكس «يكسب»؟",
          "options": [
            "يخسر",
            "يلعب",
            "يتعب",
            "يشارك"
          ],
          "reasons": [
            "«يلعب» مو عكس «يكسب»",
            "«يتعب» مو عكس «يكسب»",
            "«يشارك» مو عكس «يكسب»"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "يكسب: عكسها يخسر"
            }
          ]
        },
        {
          "key": "opposite-remember",
          "variant": "doing-words",
          "difficulty": "easy",
          "brief": "عكس «يتذكر» هو «ينسى».",
          "subject": [
            "يتذكر",
            "ينسى"
          ],
          "prompt": "وش عكس «يتذكر»؟",
          "options": [
            "ينسى",
            "يفكر",
            "يحلم",
            "يسأل"
          ],
          "reasons": [
            "«يفكر» مو عكس «يتذكر»",
            "«يحلم» مو عكس «يتذكر»",
            "«يسأل» مو عكس «يتذكر»"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "يتذكر: عكسها ينسى"
            }
          ]
        },
        {
          "key": "opposite-pull",
          "variant": "doing-words",
          "difficulty": "easy",
          "brief": "عكس «يسحب» هو «يدفع».",
          "subject": [
            "يسحب",
            "يدفع"
          ],
          "prompt": "وش عكس «يسحب»؟",
          "options": [
            "يدفع",
            "يرفع",
            "يمسك",
            "يربط"
          ],
          "reasons": [
            "«يرفع» مو عكس «يسحب»",
            "«يمسك» مو عكس «يسحب»",
            "«يربط» مو عكس «يسحب»"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "يسحب: عكسها يدفع"
            }
          ]
        },
        {
          "key": "opposite-praise",
          "variant": "doing-words",
          "difficulty": "easy",
          "brief": "عكس «يمدح» هو «يذم».",
          "subject": [
            "يمدح",
            "يذم"
          ],
          "prompt": "وش عكس «يمدح»؟",
          "options": [
            "يذم",
            "يشكر",
            "يسأل",
            "ينصح"
          ],
          "reasons": [
            "«يشكر» مو عكس «يمدح»",
            "«يسأل» مو عكس «يمدح»",
            "«ينصح» مو عكس «يمدح»"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "يمدح: عكسها يذم"
            }
          ]
        },
        {
          "key": "opposite-hide",
          "variant": "doing-words",
          "difficulty": "easy",
          "brief": "عكس «يخبّي» هو «يظهر».",
          "subject": [
            "يخبّي",
            "يظهر"
          ],
          "prompt": "وش عكس «يخبّي»؟",
          "options": [
            "يظهر",
            "يسرق",
            "يشيل",
            "ينسى"
          ],
          "reasons": [
            "«يسرق» مو عكس «يخبّي»",
            "«يشيل» مو عكس «يخبّي»",
            "«ينسى» مو عكس «يخبّي»"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "يخبّي: عكسها يظهر"
            }
          ]
        },
        {
          "key": "opposite-float",
          "variant": "doing-words",
          "difficulty": "easy",
          "brief": "عكس «يطفو» هو «يغرق».",
          "subject": [
            "يطفو",
            "يغرق"
          ],
          "prompt": "وش عكس «يطفو»؟",
          "options": [
            "يغرق",
            "يسبح",
            "يذوب",
            "يطير"
          ],
          "reasons": [
            "«يسبح» مو عكس «يطفو»",
            "«يذوب» مو عكس «يطفو»",
            "«يطير» مو عكس «يطفو»"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "يطفو: عكسها يغرق"
            }
          ]
        },
        {
          "key": "opposite-whisper",
          "variant": "doing-words",
          "difficulty": "easy",
          "brief": "عكس «يهمس» هو «يصرخ».",
          "subject": [
            "يهمس",
            "يصرخ"
          ],
          "prompt": "وش عكس «يهمس»؟",
          "options": [
            "يصرخ",
            "يسكت",
            "يغني",
            "يضحك"
          ],
          "reasons": [
            "«يسكت» مو عكس «يهمس»",
            "«يغني» مو عكس «يهمس»",
            "«يضحك» مو عكس «يهمس»"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "يهمس: عكسها يصرخ"
            }
          ]
        },
        {
          "key": "opposite-save-money",
          "variant": "doing-words",
          "difficulty": "easy",
          "brief": "عكس «يوفّر» هو «يصرف».",
          "subject": [
            "يوفّر",
            "يصرف"
          ],
          "prompt": "وش عكس «يوفّر»؟",
          "options": [
            "يصرف",
            "يبيع",
            "يشتغل",
            "يربح"
          ],
          "reasons": [
            "«يبيع» مو عكس «يوفّر»",
            "«يشتغل» مو عكس «يوفّر»",
            "«يربح» مو عكس «يوفّر»"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "يوفّر: عكسها يصرف"
            }
          ]
        },
        {
          "key": "opposite-agree",
          "variant": "doing-words",
          "difficulty": "easy",
          "brief": "عكس «يوافق» هو «يرفض».",
          "subject": [
            "يوافق",
            "يرفض"
          ],
          "prompt": "وش عكس «يوافق»؟",
          "options": [
            "يرفض",
            "يفكر",
            "ينتظر",
            "يسأل"
          ],
          "reasons": [
            "«يفكر» مو عكس «يوافق»",
            "«ينتظر» مو عكس «يوافق»",
            "«يسأل» مو عكس «يوافق»"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "يوافق: عكسها يرفض"
            }
          ]
        },
        {
          "key": "opposite-tie",
          "variant": "doing-words",
          "difficulty": "easy",
          "brief": "عكس «يربط» هو «يفك».",
          "subject": [
            "يربط",
            "يفك"
          ],
          "prompt": "وش عكس «يربط»؟",
          "options": [
            "يفك",
            "يسحب",
            "يقص",
            "يلف"
          ],
          "reasons": [
            "«يسحب» مو عكس «يربط»",
            "«يقص» مو عكس «يربط»",
            "«يلف» مو عكس «يربط»"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "يربط: عكسها يفك"
            }
          ]
        },
        {
          "key": "opposite-rush",
          "variant": "doing-words",
          "difficulty": "easy",
          "brief": "عكس «يستعجل» هو «يتأنى».",
          "subject": [
            "يستعجل",
            "يتأنى"
          ],
          "prompt": "وش عكس «يستعجل»؟",
          "options": [
            "يتأنى",
            "يتعب",
            "يسافر",
            "يركض"
          ],
          "reasons": [
            "«يتعب» مو عكس «يستعجل»",
            "«يسافر» مو عكس «يستعجل»",
            "«يركض» مو عكس «يستعجل»"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "يستعجل: عكسها يتأنى"
            }
          ]
        },
        {
          "key": "opposite-raise",
          "variant": "doing-words",
          "difficulty": "easy",
          "brief": "عكس «يرفع» هو «ينزّل».",
          "subject": [
            "يرفع",
            "ينزّل"
          ],
          "prompt": "وش عكس «يرفع»؟",
          "options": [
            "ينزّل",
            "يمسك",
            "يفتح",
            "يدور"
          ],
          "reasons": [
            "«يمسك» مو عكس «يرفع»",
            "«يفتح» مو عكس «يرفع»",
            "«يدور» مو عكس «يرفع»"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "يرفع: عكسها ينزّل"
            }
          ]
        },
        {
          "key": "opposite-excited",
          "variant": "feelings",
          "difficulty": "easy",
          "brief": "عكس «متحمس» هو «محبط».",
          "subject": [
            "متحمس",
            "محبط"
          ],
          "prompt": "وش عكس «متحمس»؟",
          "options": [
            "محبط",
            "خجول",
            "مستعجل",
            "فضولي"
          ],
          "reasons": [
            "«خجول» مو عكس «متحمس»",
            "«مستعجل» مو عكس «متحمس»",
            "«فضولي» مو عكس «متحمس»"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "متحمس: عكسها محبط"
            }
          ]
        },
        {
          "key": "opposite-shy",
          "variant": "feelings",
          "difficulty": "easy",
          "brief": "عكس «خجول» هو «جريء».",
          "subject": [
            "خجول",
            "جريء"
          ],
          "prompt": "وش عكس «خجول»؟",
          "options": [
            "جريء",
            "حزين",
            "هادي",
            "طيب"
          ],
          "reasons": [
            "«حزين» مو عكس «خجول»",
            "«هادي» مو عكس «خجول»",
            "«طيب» مو عكس «خجول»"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "خجول: عكسها جريء"
            }
          ]
        },
        {
          "key": "opposite-optimist",
          "variant": "feelings",
          "difficulty": "easy",
          "brief": "عكس «متفائل» هو «متشائم».",
          "subject": [
            "متفائل",
            "متشائم"
          ],
          "prompt": "وش عكس «متفائل»؟",
          "options": [
            "متشائم",
            "متحمس",
            "حزين",
            "واثق"
          ],
          "reasons": [
            "«متحمس» مو عكس «متفائل»",
            "«حزين» مو عكس «متفائل»",
            "«واثق» مو عكس «متفائل»"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "متفائل: عكسها متشائم"
            }
          ]
        },
        {
          "key": "opposite-hungry",
          "variant": "feelings",
          "difficulty": "easy",
          "brief": "عكس «جوعان» هو «شبعان».",
          "subject": [
            "جوعان",
            "شبعان"
          ],
          "prompt": "وش عكس «جوعان»؟",
          "options": [
            "شبعان",
            "عطشان",
            "تعبان",
            "زعلان"
          ],
          "reasons": [
            "«عطشان» مو عكس «جوعان»",
            "«تعبان» مو عكس «جوعان»",
            "«زعلان» مو عكس «جوعان»"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "جوعان: عكسها شبعان"
            }
          ]
        },
        {
          "key": "opposite-sure",
          "variant": "feelings",
          "difficulty": "easy",
          "brief": "عكس «واثق» هو «متردد».",
          "subject": [
            "واثق",
            "متردد"
          ],
          "prompt": "وش عكس «واثق»؟",
          "options": [
            "متردد",
            "زعلان",
            "مغرور",
            "مستعجل"
          ],
          "reasons": [
            "«زعلان» مو عكس «واثق»",
            "«مغرور» مو عكس «واثق»",
            "«مستعجل» مو عكس «واثق»"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "واثق: عكسها متردد"
            }
          ]
        },
        {
          "key": "opposite-hot-tempered",
          "variant": "feelings",
          "difficulty": "easy",
          "brief": "عكس «عصبي» هو «رايق».",
          "subject": [
            "عصبي",
            "رايق"
          ],
          "prompt": "وش عكس «عصبي»؟",
          "options": [
            "رايق",
            "خايف",
            "حزين",
            "كسول"
          ],
          "reasons": [
            "«خايف» مو عكس «عصبي»",
            "«حزين» مو عكس «عصبي»",
            "«كسول» مو عكس «عصبي»"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "عصبي: عكسها رايق"
            }
          ]
        },
        {
          "key": "opposite-relaxed",
          "variant": "feelings",
          "difficulty": "easy",
          "brief": "عكس «مرتاح» هو «متوتر».",
          "subject": [
            "مرتاح",
            "متوتر"
          ],
          "prompt": "وش عكس «مرتاح»؟",
          "options": [
            "متوتر",
            "نعسان",
            "جوعان",
            "زعلان"
          ],
          "reasons": [
            "«نعسان» مو عكس «مرتاح»",
            "«جوعان» مو عكس «مرتاح»",
            "«زعلان» مو عكس «مرتاح»"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "مرتاح: عكسها متوتر"
            }
          ]
        },
        {
          "key": "opposite-love",
          "variant": "feelings",
          "difficulty": "easy",
          "brief": "عكس «الحب» هو «الكره».",
          "subject": [
            "الحب",
            "الكره"
          ],
          "prompt": "وش عكس «الحب»؟",
          "options": [
            "الكره",
            "الخوف",
            "الحزن",
            "الغيرة"
          ],
          "reasons": [
            "«الخوف» مو عكس «الحب»",
            "«الحزن» مو عكس «الحب»",
            "«الغيرة» مو عكس «الحب»"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "الحب: عكسها الكره"
            }
          ]
        },
        {
          "key": "opposite-sunrise",
          "variant": "place-and-time",
          "difficulty": "easy",
          "brief": "عكس «الشروق» هو «الغروب».",
          "subject": [
            "الشروق",
            "الغروب"
          ],
          "prompt": "وش عكس «الشروق»؟",
          "options": [
            "الغروب",
            "الظهر",
            "الفجر",
            "العصر"
          ],
          "reasons": [
            "«الظهر» مو عكس «الشروق»",
            "«الفجر» مو عكس «الشروق»",
            "«العصر» مو عكس «الشروق»"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "الشروق: عكسها الغروب"
            }
          ]
        },
        {
          "key": "opposite-peak",
          "variant": "place-and-time",
          "difficulty": "easy",
          "brief": "عكس «القمة» هو «القاع».",
          "subject": [
            "القمة",
            "القاع"
          ],
          "prompt": "وش عكس «القمة»؟",
          "options": [
            "القاع",
            "الوسط",
            "الجانب",
            "الجبل"
          ],
          "reasons": [
            "«الوسط» مو عكس «القمة»",
            "«الجانب» مو عكس «القمة»",
            "«الجبل» مو عكس «القمة»"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "القمة: عكسها القاع"
            }
          ]
        },
        {
          "key": "opposite-temporary",
          "variant": "place-and-time",
          "difficulty": "easy",
          "brief": "عكس «مؤقت» هو «دايم».",
          "subject": [
            "مؤقت",
            "دايم"
          ],
          "prompt": "وش عكس «مؤقت»؟",
          "options": [
            "دايم",
            "قصير",
            "متأخر",
            "قديم"
          ],
          "reasons": [
            "«قصير» مو عكس «مؤقت»",
            "«متأخر» مو عكس «مؤقت»",
            "«قديم» مو عكس «مؤقت»"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "مؤقت: عكسها دايم"
            }
          ]
        },
        {
          "key": "opposite-past-time",
          "variant": "place-and-time",
          "difficulty": "easy",
          "brief": "عكس «الماضي» هو «المستقبل».",
          "subject": [
            "الماضي",
            "المستقبل"
          ],
          "prompt": "وش عكس «الماضي»؟",
          "options": [
            "المستقبل",
            "الحاضر",
            "التاريخ",
            "أمس"
          ],
          "reasons": [
            "«الحاضر» مو عكس «الماضي»",
            "«التاريخ» مو عكس «الماضي»",
            "«أمس» مو عكس «الماضي»"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "الماضي: عكسها المستقبل"
            }
          ]
        },
        {
          "key": "opposite-arrival",
          "variant": "place-and-time",
          "difficulty": "easy",
          "brief": "عكس «الوصول» هو «المغادرة».",
          "subject": [
            "الوصول",
            "المغادرة"
          ],
          "prompt": "وش عكس «الوصول»؟",
          "options": [
            "المغادرة",
            "الانتظار",
            "الحجز",
            "السفر"
          ],
          "reasons": [
            "«الانتظار» مو عكس «الوصول»",
            "«الحجز» مو عكس «الوصول»",
            "«السفر» مو عكس «الوصول»"
          ],
          "readings": [
            {
              "source": "كلام متداول، كتبه المحرّر من المعرفة العامة",
              "quote": "الوصول: عكسها المغادرة"
            }
          ]
        }
      ]
    },
    {
      "familyKey": "synonym",
      "name": "وش مرادفها؟",
      "description": "كلمة عربية فصيحة أو مألوفة والمطلوب مرادفها الصحيح في المعنى بين أربعة خيارات.",
      "playerSolve": "استحضار المعنى المطابق لكلمة عربية واضحة دون التباس.",
      "modality": "synonym-recall",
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
          "key": "classical-to-everyday",
          "name": "فصحى ومعناها",
          "brief": "A well-known classical Arabic noun matched to its everyday synonym (e.g. اليمّ، المهند، الغيث، الليث)."
        },
        {
          "key": "describing-words",
          "name": "صفات",
          "brief": "The exact synonym of a familiar Arabic adjective (e.g. باسل، شحيح، وجيز، فصيح)."
        },
        {
          "key": "feelings-and-states",
          "name": "مشاعر وأحوال",
          "brief": "The synonym of an emotion or state word (e.g. وجل، جذل، كمد، شغف)."
        },
        {
          "key": "nature-and-places",
          "name": "طبيعة وأماكن",
          "brief": "The synonym of a nature or place word (e.g. الثرى، الروض، الدجى، الوابل)."
        }
      ],
      "capacity": 80
    },
    {
      "familyKey": "picture-initials",
      "name": "أول حرف",
      "description": "صف من رسمات لأشياء معروفة، وكل رسمة تعطي حرفًا من اسمها، والحروف تكوّن كلمة يكتبها اللاعب. المحرك يختار الكلمة والرسمات من مكتبته ويرسم الصف. (اعتماد المالك 2026-11-27: ثلاثة أشكال، الجواب مكتوب بلا اختيارات، وبدون الشكل السهل «أول حرف بالترتيب».)",
      "playerSolve": "تسمية الرسمات وأخذ حرف من كل اسم.",
      "modality": "composed-visual",
      "scalability": "HIGH",
      "mechanicFit": {
        "moving-xo": "EXCELLENT",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "match"
      ],
      "variants": [
        {
          "key": "scrambled",
          "name": "ملخبطة",
          "brief": "First letters of four pictures, out of order; arrange them into the word."
        },
        {
          "key": "last-letter",
          "name": "آخر حرف",
          "brief": "The last letter of each name, read right to left.",
          "status": "paused",
          "pausedReason": "Owner review 2026-12-25: first letter only."
        },
        {
          "key": "cipher",
          "name": "الشفرة",
          "brief": "A number under each picture says which letter of its name to take.",
          "status": "paused",
          "pausedReason": "Owner review 2026-12-25: first letter only."
        }
      ],
      "capacity": 300
    },
    {
      "familyKey": "bomb-first-letters",
      "name": "ألعاب الحروف",
      "description": "أشكال جوابها مكتوب: أول حرف من ثلاث رسمات، الرسمة اللي ما تبدأ أو ما تنتهي بنفس حرف الباقي، وجملة يومية بدون نقاط والمطلوب الكلمة اللي تحتها خط (من قائمة جمل يراجعها المالك).",
      "playerSolve": "تسمية الرسمات واللعب بحروفها، أو قراءة الكلمة بدون نقاط من سياق الجملة.",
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
          "key": "in-order",
          "name": "أول حرف بالترتيب",
          "brief": "First letters of three drawings, read from the right."
        },
        {
          "key": "scrambled",
          "name": "أول حرف ملخبط",
          "brief": "First letters of three drawings, to be arranged."
        },
        {
          "key": "same-first",
          "name": "نفس أول حرف",
          "brief": "Three names begin with one letter; name the fourth."
        },
        {
          "key": "same-last",
          "name": "نفس آخر حرف",
          "brief": "Three names end with one letter; name the fourth."
        },
        {
          "key": "dotless-sentence",
          "name": "جملة بدون نقاط",
          "brief": "A reviewed everyday sentence without its dots; the marked word."
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "odd-word-place",
      "name": "وين الكلمة الغريبة؟",
      "description": "صف 10 كلمات كلها تتبع قاعدة وحدة إلا كلمة. اللاعب يعلّم على المسطرة وين هي، والقاعدة مكتوبة تحت السؤال.",
      "playerSolve": "استنتج القاعدة من أول الكلمات وامشِ لين تلقى اللي خالفتها.",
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
      "status": "paused",
      "pausedReason": "Owner decision 2026-12-16: replaced by clearer TV-legible Closest families.",
      "variants": [
        {
          "key": "same-last",
          "name": "نفس آخر حرف",
          "brief": "All but one end with the same letter."
        },
        {
          "key": "same-first",
          "name": "نفس أول حرف",
          "brief": "All but one start with the same letter."
        },
        {
          "key": "same-length",
          "name": "نفس عدد الحروف",
          "brief": "All but one are the same length."
        },
        {
          "key": "has-letter",
          "name": "فيها نفس الحرف",
          "brief": "All but one hold the same letter."
        },
        {
          "key": "dotless",
          "name": "بدون نقط",
          "brief": "All but one have no dots."
        },
        {
          "key": "dotted",
          "name": "فيها نقط",
          "brief": "All but one carry dots."
        }
      ],
      "capacity": 120
    },
    {
      "familyKey": "survivor-words",
      "name": "كم كلمة نجت؟",
      "description": "حيطة فيها 45 بطاقة كلمة، وفوقها شرط. اللاعب يخمّن كم بطاقة تنجو من الشرط بدون ما يعدّها كلها.",
      "playerSolve": "اقرأ شوية بطاقات، قدّر كم نسبتها اللي تحقق الشرط، واضرب في 45.",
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
      "status": "paused",
      "pausedReason": "Owner decision 2026-12-16: replaced by clearer TV-legible Closest families.",
      "variants": [
        {
          "key": "has-not",
          "name": "حرف موجود وحرف ممنوع",
          "brief": "Cards holding one letter and free of another."
        },
        {
          "key": "has-either",
          "name": "أحد حرفين",
          "brief": "Cards holding either of two letters."
        },
        {
          "key": "length-has",
          "name": "طول وحرف",
          "brief": "Cards of one length that hold a letter."
        },
        {
          "key": "length-not",
          "name": "طول بدون حرف",
          "brief": "Cards of one length free of a letter."
        },
        {
          "key": "starts-group",
          "name": "تبدأ بأحد حروف",
          "brief": "Cards starting with one of three letters."
        },
        {
          "key": "ends-group",
          "name": "تنتهي بأحد حروف",
          "brief": "Cards ending with one of three letters."
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "word-paths",
      "name": "كم طريق للكلمة؟",
      "description": "شبكة كلها من حروف الكلمة الثلاثة، واللاعب يخمّن كم طريق يقدر يكوّن فيه الكلمة بالتنقل بين خانتين متلاصقتين بدون ما يعيد خانة.",
      "playerSolve": "عدّ الخانات اللي تبدأ منها الكلمة، قدّر كم طريق يطلع من كل وحدة، واضرب.",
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
      "status": "paused",
      "pausedReason": "Owner decision 2026-12-16: replaced by clearer TV-legible Closest families.",
      "variants": [
        {
          "key": "grid-small",
          "name": "شبكة 5×5",
          "brief": "The smallest board, twenty-five cells."
        },
        {
          "key": "grid-five",
          "name": "شبكة 5×6",
          "brief": "Thirty cells."
        },
        {
          "key": "grid-six",
          "name": "شبكة 6×6",
          "brief": "Thirty-six cells."
        },
        {
          "key": "grid-wide",
          "name": "شبكة 6×7",
          "brief": "A wider board, forty-two cells."
        },
        {
          "key": "grid-tall",
          "name": "شبكة 8×5",
          "brief": "A tall board, forty cells."
        },
        {
          "key": "grid-big",
          "name": "شبكة 7×7",
          "brief": "The widest board; walks reach the twenties."
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "column-words",
      "name": "الأعمدة المتحركة",
      "description": "أعمدة حروف وقائمة كلمات، واللاعب يخمّن كم كلمة من القائمة تتكوّن بأخذ حرف من كل عمود بالترتيب.",
      "playerSolve": "امشِ على أول حرف من كل كلمة وقارنه بالعمود الأول، واترك اللي ما يطابق من أول.",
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
      "status": "paused",
      "pausedReason": "Owner decision 2026-12-16: replaced by clearer TV-legible Closest families.",
      "variants": [
        {
          "key": "three-columns",
          "name": "ثلاثة أعمدة",
          "brief": "Three columns of six letters, a list of 18."
        },
        {
          "key": "wide-columns",
          "name": "أعمدة واسعة",
          "brief": "Three columns of seven letters."
        },
        {
          "key": "four-columns",
          "name": "أربعة أعمدة",
          "brief": "Four columns for four-letter words."
        },
        {
          "key": "short-columns",
          "name": "أعمدة قصيرة",
          "brief": "Three columns of five letters."
        },
        {
          "key": "long-list",
          "name": "قائمة طويلة",
          "brief": "A list of 24 words."
        },
        {
          "key": "tight-list",
          "name": "قائمة قصيرة",
          "brief": "A list of 12 words."
        }
      ],
      "capacity": 200
    },
    {
      "familyKey": "odd-letter-spot",
      "name": "وين الحرف المختلف؟",
      "description": "صف واحد بخط ضخم من 18 حرفًا متطابقًا يتوسطها حرف واحد مختلف، واللاعب يضع المؤشر في مكانه بين أول الصف وآخره.",
      "playerSolve": "المسح البصري السريع لالتقاط الحرف المختلف وتحديد موضعه على المسطرة.",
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
          "key": "dot-twin",
          "name": "توأم منقوط",
          "brief": "17 dotless letters and 1 dotted twin (e.g. ع with one غ)."
        },
        {
          "key": "dotless-twin",
          "name": "توأم بلا نقطة",
          "brief": "17 dotted letters and 1 dotless twin (e.g. غ with one ع)."
        },
        {
          "key": "lookalike",
          "name": "حرف متشابه",
          "brief": "17 copies of a letter and 1 close lookalike (e.g. ب with one ت)."
        }
      ],
      "capacity": 150
    },
    {
      "familyKey": "sentence-dots-count",
      "name": "كم نقطة في الجملة؟",
      "description": "جملة عربية قصيرة ومألوفة مرسومة بخط ضخم، والمطلوب تقدير عدد النقاط فيها أو عدد حروفها بدون مسافات.",
      "playerSolve": "قراءة سريعة للجملة وتقدير مجموع النقاط أو الحروف دون عدّ بطيء.",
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
          "key": "count-dots",
          "name": "عدّ النقاط",
          "brief": "Estimate the total number of dots across a big-font Arabic proverb."
        },
        {
          "key": "count-letters",
          "name": "عدّ الحروف",
          "brief": "Estimate the total number of Arabic letters (excluding spaces) in a big-font proverb."
        }
      ],
      "capacity": 120,
      "status": "paused",
      "pausedReason": "Owner review 2026-12-25: جملة أقصر."
    },
    {
      "familyKey": "letter-hunt-board",
      "name": "كم مرة ظهر الحرف؟",
      "description": "لوحة واضحة فيها 30 حرفًا عربيًا كبيرًا، والمطلوب تقدير عدد مرات ظهور حرف معيّن أو عدد الحروف المنقوطة.",
      "playerSolve": "تقدير كثافة الحرف المطلوب بالعين من صف أو صفين وتعميمها على اللوحة.",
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
          "key": "single-letter",
          "name": "حرف واحد",
          "brief": "Estimate how many times one target Arabic letter appears on a 30-tile board."
        },
        {
          "key": "dotted-letters",
          "name": "حروف منقوطة",
          "brief": "Estimate how many of the 30 large letters carry dots."
        }
      ],
      "capacity": 150
    },
    {
      "familyKey": "sentence-dotted-ratio",
      "name": "نسبة الحروف المنقوطة",
      "description": "جملة عربية قصيرة بخط ضخم، والمطلوب تقدير النسبة المئوية للحروف المنقوطة أو غير المنقوطة فيها من 0% إلى 100%.",
      "playerSolve": "تقدير نسبة الحروف ذات النقاط بصريًا على مقياس مئوي.",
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
          "key": "dotted-percent",
          "name": "نسبة المنقوطة",
          "brief": "Estimate what percentage of the sentence's letters carry dots."
        },
        {
          "key": "dotless-percent",
          "name": "نسبة بلا نقاط",
          "brief": "Estimate what percentage of the sentence's letters have no dots."
        }
      ],
      "capacity": 120,
      "status": "paused",
      "pausedReason": "Owner review 2026-12-25: حساب ممل."
    },
    {
      "familyKey": "word-backwards",
      "name": "الكلمة المقلوبة",
      "description": "حروف كلمة معروفة على مربعات مرصوصة بالعكس. اللاعب يقراها من الآخر ويقولها.",
      "playerSolve": "اقرا المربعات من اليسار لليمين.",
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
          "key": "animals",
          "name": "حيوانات",
          "brief": "An animal backwards."
        },
        {
          "key": "food",
          "name": "أكل",
          "brief": "A food or a drink backwards."
        },
        {
          "key": "things",
          "name": "أشياء وأماكن",
          "brief": "An everyday thing or place backwards."
        }
      ],
      "capacity": 66
    },
    {
      "familyKey": "one-word-fits",
      "name": "كلمة تركب على الثلاث",
      "description": "ثلاث كلمات قبل كل وحدة فراغ، وكلمة وحدة تركب قبلها كلها.",
      "playerSolve": "جرّب الكلمة على الثلاث، مو على وحدة.",
      "modality": "composed-visual",
      "scalability": "MEDIUM",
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
          "key": "at-home",
          "name": "في البيت",
          "brief": "A word of the house before three others."
        },
        {
          "key": "out-and-about",
          "name": "برّا البيت",
          "brief": "A word of names, places and sport before three others."
        }
      ],
      "capacity": 51
    },
    {
      "familyKey": "picture-proverb",
      "name": "المثل بالرسمات",
      "description": "مثل معروف مرسوم. اللاعب يكتبه بطريقته، ويكفي تكون كلماته المهمة موجودة.",
      "playerSolve": "سمّ الرسمات وبيطلع المثل.",
      "modality": "composed-visual",
      "scalability": "MEDIUM",
      "mechanicFit": {
        "moving-xo": "EXCELLENT",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "match"
      ],
      "variants": [
        {
          "key": "animals",
          "name": "أمثال الحيوانات",
          "brief": "A proverb with animals in it."
        },
        {
          "key": "things",
          "name": "أمثال الأشياء",
          "brief": "A proverb of things and people."
        }
      ],
      "capacity": 41
    },
    {
      "familyKey": "two-meanings",
      "name": "كلمة لها معنيين",
      "description": "تلميحين لكلمة وحدة لها معنيين. اللاعب يكتبها بدون اختيارات.",
      "playerSolve": "دوّر الكلمة اللي تركب على التلميحين مع بعض.",
      "modality": "composed-visual",
      "scalability": "MEDIUM",
      "mechanicFit": {
        "moving-xo": "EXCELLENT",
        "read-your-opponent": "DO_NOT_FORCE",
        "bomb": "DO_NOT_FORCE",
        "closest": "DO_NOT_FORCE"
      },
      "answerModes": [
        "match"
      ],
      "variants": [
        {
          "key": "body-and-home",
          "name": "الجسم والبيت",
          "brief": "A word with one meaning on the body or at home, and another.",
          "capacity": 30
        },
        {
          "key": "out-there",
          "name": "برا البيت",
          "brief": "A word with one meaning in the city, sport or nature, and another.",
          "capacity": 42
        }
      ],
      "capacity": 72
    },
    {
      "familyKey": "tongue-twister",
      "name": "قولها بدون ما تغلط",
      "description": "جملة عربية يصعب نطقها بسرعة. يسمعها الفريقين بصوت واضح ثم يقولونها بنفس السرعة.",
      "playerSolve": "خذ نفس وقولها بدون ما تتلخبط.",
      "modality": "audio",
      "evidenceType": "audio",
      "closestSliderMode": "voice-mimic",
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
      "status": "paused",
      "variants": [
        {
          "key": "twister",
          "name": "جملة تلخبط اللسان",
          "brief": "خيط حرير على حيط خليل، قميص نفيسة نفيس",
          "capacity": 30,
          "closestSliderMode": "voice-mimic"
        }
      ],
      "capacity": 30,
      "pausedReason": "تنتظر تسجيل واضح لكل جملة وتجربة الحكم الصوتي عليها (2026-12-26)."
    }
  ]
}
```

