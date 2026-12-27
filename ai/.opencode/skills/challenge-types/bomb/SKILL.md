# Mechanic Profile: Bomb (سؤال القنبلة)

## Identity & Player Experience
Rapid-fire, high-pressure recognition. The clock is continuous; hesitation is punished. Players must recognize the subject instantly from clean, distinctive evidence.

## Gameplay / Authoring Contract
No extra reading. No complex inference. The prompt must be $<70$ chars. The image MUST be instantly clear.

**The picture is the question; the prompt is a bare instruction** (owner, 2026-11-28).
It never repeats what the picture shows and never adds a clue beside it — no
epithet, no nickname, no hint of the era, the club or the arc. «في ناروتو، إيش
اسم هذي الشخصية؟» is the whole prompt; «وميض كونوها الأصفر… مين؟» is not a Bomb
prompt at all, because the clue belongs in the image or nowhere. A prompt that
would still be answerable with the image removed is the wrong prompt.

A season or a year in the prompt is **not** one of those clues, and it is
asked for: it does not say who is pictured, it says which fact about them is
being asked, and the owner's own example is «كم كم انتهت نتيجة الكلاسيكو عام
2018-2019؟». An answer that can change — who someone plays for, who manages a
club, who holds a record — must name its moment in the prompt, and repeat it
in `timeAnchor`. «حاليًا» and «هذا الموسم» are still refused, because they pin
nothing.

A screen rule that blocked every four-digit number in a Bomb prompt was added
on 2026-11-28 and credited to an owner decision that was never made. It
refused most of two batches before the owner caught it on 2026-11-30. It is
gone.

**Never ask a pictured person which club, team or national side they belong
to.** A photograph of a footballer or a coach is taken in their working clothes,
so the badge is on the chest and the sponsor on the sleeve: the answer is
printed inside the picture, and the visual check refuses every photograph of
them in turn. On 2026-11-28 a whole champions-league batch came back with no
pictures at all for this one reason — every suggestion refused with «the badge
on the jacket displays Bayern München». Ask instead for what the person carries
invisibly: their name, or their nationality («من أي بلد هذا المدرب؟» cleared on
that same batch). A crest, a trophy or a stadium may still be asked which club
it belongs to, because there the answer names the pictured thing itself rather
than a second thing standing beside it.

The ban held and the batches still came back empty, because a ban is not an
instruction: on 2026-11-29 the champions-league batch produced two usable
cards out of a full grid, and every lost one asked a photographed player or
manager about a club. The generator was being asked to invent the wording
while three of the example questions it is shown are exactly this shape. So
where a family's picture is a person, the question
is no longer the author's to write: the template in the Scope's catalogue
carries the sentence («مين هذا اللاعب؟», «من أي بلد هذا اللاعب؟»), the author
chooses only who is in the picture, and a prompt that comes back different is
refused as `FIXED_PROMPT_NOT_USED`. Write the sentence the template gives,
word for word.

## Item Structure
1 Prompt (Text). Exactly 1 image. In the Music World only, exactly 1 sound of
3 seconds or less instead (see Music World specialization).

**Every Bomb item carries an image** (Product decision 2026-11-22, roadmap §23.4).
A text-only item is not a Bomb item. This holds for every World and every
archetype, name completion included: the item still asks for the name, and it
shows the person, club or thing the prompt is about.

## Payload Contract
`mode: 'match'`
Run cardinality: 10–30 items per run. A play shows about half; the rest stay
unspent for that account.

## Answer Semantics
1-10 accepted aliases. Max 120 chars each.
Brevity must preserve uniqueness.

## Modality Constraints
- Required: `image` — exactly one, on every item but a Music sound item.
- FORBIDDEN: `none` (text-only). Forward authoring only: text-only items that
  already exist keep running, and the runtime contract still accepts them.
- FORBIDDEN: `audio`, in every World but Music (roadmap §25.2, owner 2026-12-27).

## Mechanic-Native Quality Bar
- Fast-Answer Naming: Prefer the SHORTEST widely recognized unique designation.
- Prompt & Answer Granularity Alignment (e.g. "وش هذا السلاح؟" -> "Ray Gun").

### Cars World specialization

When Bomb is used with the Cars World, apply the mechanic-specific fast-answer
contract here: use the shortest unambiguous model or trim designation; reject
generic labels such as `Turbo`, `Sport`, `RS`, or `GT` when they are ambiguous;
align prompt granularity with the requested model/trim; normalize only
punctuation, spacing, and equivalent Arabic/English transliterations; and do
not accept a manufacturer-only fallback for a model question. Manufacturer
branding may remain, but readable model/trim badges or plate text that answer
the prompt must be cropped or obscured. This specializes Bomb and does not
replace the global contextual leakage rule in QUESTION-CRAFT.

### Football World specialization

When Bomb is used with the Football World, each 3-item set carries exactly one
name-completion item (`NAME_FRAGMENT`) and at least two media-recognition items
(roadmap §23.4: ≈ 1/3 name fragment, ≈ 2/3 media recognition).

- Name completion: the famous surname is in the prompt and the less familiar
  first name is the answer (`"وش الاسم الأول لمودريتش؟"` → `"لوكا"`). Avoid
  obvious missing names, obscure players, and ambiguous surnames. The item
  carries a picture of the person named — Modrić's photo for the Modrić
  question. The picture is context, not the clue, so it must not show the
  answer as readable text (a caption, a name card, a shirt printed with it).
- Media recognition: player, stadium, or crest images (`"من هذا اللاعب؟"`,
  `"وش اسم هذا الملعب؟"`).
- Football's name-fragment ratio does not generalise to any other World.

### Anime World specialization

When Bomb is used with the Anime World, items are 100% media recognition
(`"من هذه الشخصية؟"`, `"وش اسم هذه المنظمة؟"`, `"وش اسم هذا الشيء؟"`). No
name-completion templates.

### Video Games World specialization

When Bomb is used with the Video Games World, items are 100% game-native media
(`"وش اسم هذا السلاح؟"`, `"وش اسم هذا المكان؟"`, `"من هذه الشخصية؟"`). No
name-completion templates. Forward Bomb authoring is text/image only: roadmap
§25.2 bans audio for forward Bomb and is the current policy, superseding the
earlier audio mention for Video Games Bomb in §23.4 (and the former global
example `"وش هذا الصوت؟"`). The backend and frontend Bomb audio capability is
preserved but does not authorize authoring audio Bomb items.

### Puzzles World specialization

When Bomb is used with the Puzzles World, items are 100% rapid visual
micro-puzzles (shape recognition, pattern step, visual count, spatial
transformation), not trivia. No name-completion templates.

### Music World specialization

A Music item may be one sound instead of one picture (owner, 2026-12-27):

- 3 seconds at most, played by itself on the shared screen. The clock waits for
  the clip; a clip that cannot play costs the team nothing.
- Only a song people recognise from those 3 seconds. A doubtful one is refused.
- The answer (song or cartoon name, or the hidden word) is never sung or spoken
  in the clip.
- The engine writes it whole from the approved «من أول نغمة» clip of a live
  question in the same Scope: no other source, no model. A person hears every
  one in review.
- One question in three at most is a sound, and never the first of a run.
- Prompts: «وش اسم الأغنية؟»; in سبيستون «الشارة من أي كرتون؟» and «كمّل الشارة».
  «من أي كرتون؟» is allowed in سبيستون's Bomb only.

## Anti-Patterns
- Complex multi-step reasoning.
- Long prompts.
- Audio media outside the Music World, or longer than 3 seconds.
- A text-only item, in any World.

## QA Gates
- `BOMB_FAST_ANSWER_UNIQUENESS`
- `NO_AUDIO` (every World but Music)
- `BOMB_CLIP_SOURCE_REQUIRED`, `BOMB_CLIP_TOO_LONG` (Music sound items)
- `BOMB_ITEM_IMAGE_REQUIRED` (every item but a Music sound item)
