# World Experience Profile: animals

Six Scopes approved by name by the owner (2026-12-11,
`docs/content/scopes/animals/WORLD_PLAN.md` §1). The owner then replaced
السافانا with the wider «حيوانات البر» (`wild`, 2026-12-11,
`docs/content/scopes/animals/wild/ANGLES.md`): well-known animals with one
common Arabic name. `marine` «البحر», `birds` «الطيور» and `desert`, shown as
«البادية», passed Gate 1 on 2026-12-12 and are declared too; `jungle` and
`venomous` get a folder when their own Gate 1 passes. Ledger entries D-137 to D-139 are drafts
(`docs/content/scopes/animals/LEDGER_PROPOSED_*.md`) and are not cited here as
decisions.

## World Identity
الحيوانات اللي يعرفها الكل: حيوانات البر، والغابة، والبحر، والطيور، والصحراء، والسامّة.
عالم بصري وصوتي، تعرفه من الصورة أو من الصوت، ويفتح نقاش «لا والله هذا مو كذا».

## Player Experience
لحظة «عرفته!» من جزء صغير من الحيوان، ولحظة «ما كنت أدري» لما تنكسر خرافة،
وضحك الطاولة لما فريق يقلّد زئير الأسد.
المعرفة تجي من الوثائقيات والرحلات والأفلام، مو من كتب الأحياء.

## Strong Content Territories
- صورة حقيقية لحيوان أو لجزء مميز منه.
- خرافة شائعة لها مصدر يصحّحها.
- رقم له مصدر (الحمل، الوزن، أقصى سرعة) يقدّره اللاعب من مرجع يعرفه.
- صوت حيوان حقيقي يقلّده الفريق.
- الشبيه المعروف اللي يخلط الناس بينه وبين حيوان أقل شهرة.

## Weak / Meta Territories
- الأسماء العلمية اللاتينية والتصنيف (الرتبة، الفصيلة).
- أعداد الحيوانات في البرية وحالة الحفظ (تتغير، D-005).
- أرقام بلا مصدر، أو منتصف مدى يُقدَّم كأنه رقم ثابت.
- سلوك عليه خلاف بين المصادر.
- «أي حيوان أخطر» وترتيب القتل.

## Natural Evidence Forms
- صورة حقيقية (لا رسمة ولا كرتون ولا صورة مولّدة) بدون أي كتابة.
- مقطع صوت حيوان حقيقي من مصدر مفتوح، 2 إلى 4 ثوانٍ كحد أقصى، بدون كلام ولا موسيقى.
- نص للخرافات والأرقام.

## World vs Scope Responsibility
العالم يحدد النبرة والسلامة وقاعدة الحقائق وقاعدة «كل حيوان له سكوب واحد».
السكوب يحدد حيواناته (عناصر «خمّن المخفي» المنشورة فيه، D-138) والعائلات وبنك الحقائق.

## World-Specific Anti-Patterns
- معلومة عامة بغلاف حيوان («كم عدد…» من ذاكرة الموديل).
- صورة فيها اسم الحيوان مكتوب، أو لافتة حديقة، أو شعار قناة (D-013).
- سؤال عن حيوان من سكوب ثاني.
- خرافة ما لها مصدر يصحّحها، أو «حقيقة» عليها خلاف.
- رقم مأخوذ من ذاكرة الموديل بدل بنك السكوب.

# World: الحيوانات (Animals)

- `worldId`: `animals`
- Identity: wild animals as players know them from documentaries, zoos, trips
  and films, split into six Scopes by where they live or what they are.
- Scopes (approved by name, owner 2026-12-11; updated display names, owner
  2026-12-20): `wild` (برّية), `marine` (بحرية), `birds` (طيور), `desert`
  (صحراوية), plus planned `jungle` (غابات) and `venomous` (سامّة). Names are
  shown as single words without «حيوانات» before them. Each animal belongs to
  exactly one Scope: the Scope of its published «خمّن المخفي» Content Item
  (D-138). A question about an animal belongs to that animal's Scope only.
- Tone: light, visual, surprising, argument-friendly. Saudi/Gulf friends 18–35
  on one TV with phones. Wording in natural Saudi speech.
- Media anchors: real photographs of the animal or of one distinctive part of
  it, with no text, no cartoon and no drawn or generated likeness; real animal
  sound clips from open sources (Wikimedia Commons, Freesound; CC0, CC BY or
  CC BY-SA with the author named).
- Picture answers (owner, 2026-12-11): no spotted cat — cheetah, leopard,
  jaguar — is ever the answer to a picture in this World; the names «النمر»
  and «الفهد» cross between them in Saudi speech. «النمر» is pictured as an
  orange striped tiger, never a white one.
- Safety:
  - no gore: no kill, carcass, injury or blood picture or clip, no hunting or
    poaching scene;
  - no cruelty, no animal shown suffering or captive in poor conditions;
  - no religious judgement (حلال/حرام) on any animal, and no animal as food
    (dishes belong to the Food World);
  - no disputed «facts»: a claim the sources disagree on is withheld, never
    guessed (D-006); the owner withheld «فرس النهر يقتل أكثر من الأسد» on that
    ground;
  - variable biological values (weight, speed, gestation) are never phrased as
    exact universal constants: the question says «تقريبًا» or «حتى» where the
    source gives a range or a maximum.
- Time-sensitive: populations, ranges and conservation status change. Not asked
  (D-005).
- Boundaries with other Worlds (open, owner's call; WORLD_PLAN §3):
  `general-knowledge.human-body-nature` also lists «animals and their
  abilities/habitats»; `saudi-arabia` touches desert animals through heritage.
  Until the owner draws the line, an animal question in this World is about the
  animal itself, and a desert animal is asked as nature, never as heritage.
- Signature mechanic: `qassa-athar`, shown to players as «خمّن المخفي» (D-136;
  display name changed by the owner on 2026-12-11, the key did not). Exclusive
  to this World. Since D-138 (2026-12-12) every animal is one published Content
  Item in its Scope: the Content Engine proposes new animals through each
  Scope's `qassa-athar-animals` family (profile
  `ai/.opencode/skills/challenge-types/qassa-athar/SKILL.md`), each value is
  fact-checked, review approves and publishing is per Scope. The columns are a
  contract in code (`qassa-athar-columns.ts`). The hidden animal is drawn from
  the match's chosen Scopes; guesses come from the whole World's published
  animals. Weights are visible to players as clues, so a weight question in
  another challenge repeats what they may already have seen. The owner opened
  two weight families all the same on 2026-12-26: «وين يجي بالوزن؟» places an
  animal between two others, and «مين الأقوى فيهم؟» asks for the heaviest.
- Board composition (roadmap §3.1): four slots — this World's Signature
  `qassa-athar` plus the Shared Core, `read-your-opponent` (اقرأ خصمك),
  `closest` (مين أقرب) and `bomb` (القنبلة). The composition is the invariant,
  not the slot numbers.

## Question Palette
- High-value: close-up of one distinctive part; full photo of a known but
  not-obvious animal; a myth corrected by a sourced fact, asked directly; a
  sourced number estimated from a known reference (human pregnancy 9 months, a
  car in town 40 km/h); imitating a real animal call.
- Usable: the famous lookalike of a less-known animal (when the distinguishing
  mark is sourced and visible).
- Colour recall (`colour-hue`, owner 2026-12-20): allowed in مين أقرب ONLY for
  vivid, saturated colours on real animal photographs (feathers, tropical fish,
  coral, frogs, bright beaks/eyes/fur like orange tigers or pink flamingos) —
  strictly never brown, grey, black, white, or washed-out tones.
- Left out of every Scope unless its own Gate 1 says otherwise: between-anchors
  in مين أقرب, counting, Latin names.
- Rotate through: recognition · myths · numbers · sound.

## قاعدة الحقائق

القاعدة في قلب العالم: إذا انكسرت، الفريق اللي خسر عنده حجة.

1. **كل جواب حاسم له مصدر موثّق:** في عوائل البنك (`bank`) يأتي الجواب من بنك السكوب
   (`KNOWLEDGE.md`) أو عنصر «خمّن المخفي» المنشور (D-138). وفي العوائل المفتوحة
   (`scalability: HIGH` بدون `bank`، بقرار المالك 2026-12-20)، يقترح المحرك السؤال
   وادّعاءاته (`factualClaims`) ويتحقق منها تلقائيًا عبر مرحلة البحث (`fact-verify`)
   قبل المراجعة البشرية، بدون اختراع أرقام بلا مصدر.
2. **المحجوب ما يدخل أي سؤال:** اللي اختلف فيه المصدر مع نفسه، أو مصدره ما انفتح،
   أو عليه خلاف. ينكتب في البنك تحت «محجوب» عشان ما يرجع.
3. **الخيار الغلط غلط أكيد** بالمصدر نفسه، مو «غالبًا غلط».
4. **منتصف المدى ما يُقدَّم كرقم:** في مين أقرب ينكتب «تقريبًا»، وفي اقرأ خصمك ما
   يكون جواب.
5. **الحيوان الواحد ما ينسأل «وش هذا الحيوان؟» في تحديين** (D-007): كل سكوب يوزّع
   حيواناته على العائلات.

This World supplies presentation context only.
