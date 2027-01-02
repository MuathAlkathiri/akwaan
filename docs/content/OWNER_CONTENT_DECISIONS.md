# Owner Content Decisions Ledger — أكوان

The canonical home for **content decisions made by the owner (Muath)**. The content skills read it
through `decisions.py`, which returns only the entries that apply to a request. Do not load the
whole file into a prompt.

- **Snapshot:** ledger v2 · 2026-12-04 · repo commit 9dbe324b (`feat/new-identity`)
- **2027-01-01 additions:** D-144 (بطاقات أحداث FIFA: مين اللاعب، وش اسم الحدث، كم الريت).
- **2026-12-19 additions:** D-142 (البحر والبادية والطيور: الأسئلة النصية تسأل عن حيوانات أوسع من قائمة Gate 1؛ الصور و«خمّن المخفي» كما هي).
- **2026-12-13 additions:** D-140 (القنبلة: السؤال اللي ما له صورة سؤاله القصير في prompt.ar ويظهر عنوانًا عاديًا، والمحرك يرسم محتواه (سطر الأغنية بمربع ؟ الأصفر، أو كلماتها، أو تفاصيل سؤال اللعبة) صورةً للعنصر في قالب البطاقة النصية؛ توضيح، وD-020 وD-021 باقيين بدون تغيير). D-141 (الأغاني، القنبلة: «الكلمة الناقصة» تعرض سطرًا واحدًا من الأغنية حتى 6 كلمات مع الفراغ، و«اسم الأغنية أو الفنان» تبقى على 4 كلمات؛ يعدّل حد الكلمات المكتوب في WORLD.md وملفات SCOPE.md).
- **2026-12-12 additions:** D-138 (خمّن المخفي: الحيوانات محتوى منشور، المحرك يقترح والمراجعة توافق؛ الأعمدة عقد في الكود).
- **2026-12-11 additions:** D-137 (وصفات Resident Evil يرسمها المحرك: مكوّن ناقص أو ناتج مخفي). D-135 (قصّ الأثر: القواعد الأولى، حلّ محلها D-136 في نفس اليوم) وD-136 (الأعمدة من الداتا، الوزن رقم، رفض التطابق، المخفي من السكوبات المختارة).
- **2026-12-05 additions:** D-126…D-128 (Minecraft: صياغة القيمرز، شبكة Crafting بخانة ناقصة، موب بدروب واحد).
- **2026-12-04 additions:** D-111…D-120 (بطاقات FC: العقد، الخط البديل، إصدار واحد، تعليقاتنا، ذهبيات FC27 المضافة بلا حراس؛ وعائلة لكل تحدي؛ والموديل المؤلِّف يجيب الوسيط؛ ومسارا البرومو D-120). **وحُسم تعارضان:** D-100 نسخه D-113، و D-117/D-118 صُحّح عالمهما إلى `video-games`.
- **v2 changes (2026-12-03):** owner resolved D-045, D-056, D-062, D-074, D-101 → new entries D-046, D-057, D-063, D-075, D-103.
- **Initial sources:** the owner's own statements recorded in Claude project memory (each tagged
  `[stated]` there) from 2026-11-22 to 2026-12-02, the project docs `claude/akwaan-engine-rules-audit.md`
  and `claude/akwaan-families-current-state.md`, and `.agents/skills/akwaan-media/SKILL.md` (product decision 2026-10-04).
- **Not yet included:** decisions made before 2026-11-22 that live only in the roadmap or in other
  chats, and any decision recorded only in the engine database. Add them as they're confirmed.

## How to read an entry

| Field | Meaning |
|---|---|
| `id` | Stable. Never renumber or reuse it. A changed decision gets a new id and `supersedes:`. |
| `date` / `provenance` | When the owner said it, and where that's recorded. |
| `applies` | `world`, `scope`, `mechanic`, `family`. `*` means all. Mechanic keys are the repo's (`bomb`, `closest`, `read-your-opponent`, `moving-xo`, `top-5`, `combo`, `marhala`, `odd-piece`…). |
| `type` | `hard-rule` (content must follow it) · `preference` (taste: weigh it, don't fail an item on it alone) · `exception` (a named carve-out from a wider rule) · `proposal` (discussed, **not approved**: never enforce it) |
| `status` | `active` · `superseded` · `paused` · `open` (owner hasn't decided) · `conflict` (repo disagrees, needs owner review) |
| `enforced` | Where it's actually enforced: an engine screen code, a catalog field, mechanic SKILL prose, or `human` (owner review only). `none` means nothing enforces it. |

## Rules for editing this file

1. Only the owner's own words or approvals become `hard-rule` / `preference` / `exception`.
   An assistant's inference goes in as `proposal` with `status: open`, and it's labelled that way.
2. Don't generalize one rejected item into a global rule. Record it at the narrowest level where
   the owner put it (family, then Scope, then mechanic) unless the owner said it applies wider.
3. When the repo disagrees with an entry, set `status: conflict` and describe the disagreement in
   `enforced`. Don't change the repo from the ledger without the owner's approval.
4. Keep the entry format exactly as below. `decisions.py` parses it.

---

## Global (all Worlds, all challenges)

### D-001 · Player-facing text is friendly Saudi dialect
- date: 2026-11 (standing)
- provenance: project memory /preferences.md [stated]
- applies: world=*; scope=*; mechanic=*; family=*
- type: hard-rule
- status: active
- enforced: human; engine screen `PROMPT_NOT_ARABIC` (warning) checks Arabic only, not dialect
- decision: All player-facing text is friendly, colloquial Saudi Arabic («دايم نصوص بطريقة friendly ولهجة سعودية»).
- rationale: Akwaan is a social party game; formal trivia wording kills the mood.

### D-002 · Western digits only
- date: 2026-11 (standing)
- provenance: project memory /preferences.md [stated]
- applies: world=*; scope=*; mechanic=*; family=*
- type: hard-rule
- status: active
- enforced: human
- decision: Numerals are always Western (1, 2, 3), never Arabic-Indic (١، ٢، ٣).
- rationale: Owner's standing rule for every Akwaan text.

### D-003 · Short, clear wording; no naive questions
- date: 2026-11-22
- provenance: project memory areas/akwaan.md [stated], from his own Content Engine trial
- applies: world=*; scope=*; mechanic=*; family=*
- type: hard-rule
- status: active
- enforced: human
- decision: Reject naive questions. A good question with needlessly long or bad wording gets shortened before approval, not approved as is.
- rationale: His example of naive: «أي نادي يلقب بالعميد / العالمي / الملكي» in the Saudi League.

### D-004 · Variety: many templates per angle, no repeated pattern
- date: 2026-11-26
- provenance: project memory areas/akwaan.md [stated]
- applies: world=*; scope=*; mechanic=*; family=*
- type: hard-rule
- status: active
- enforced: engine planner/slot allocator (angle caps) partially; human
- decision: Every angle needs as many templates as possible, a cap per angle, and each batch of 5 must differ from the previous (at most one question from an angle the previous batch used). Questions that are the same pattern with only the numbers and answer changed are a problem.
- rationale: A player who buys many games must not feel repetition.

### D-005 · Time-unstable answers must be pinned
- date: 2026-11-23
- provenance: project memory areas/akwaan.md [stated]
- applies: world=*; scope=*; mechanic=*; family=*
- type: hard-rule
- status: active
- enforced: screen `ANSWER_MAY_BE_TIME_UNSTABLE` (warning, all mechanics), `BOMB_ANSWER_NOT_PINNED_IN_TIME` (blocking, bomb)
- decision: An answer that can change over time is allowed only when the question is pinned to a specific date or season.
- rationale: Content must stay correct after it's approved.

### D-006 · No invented facts; generation from real data is wanted
- date: 2026-11-29
- provenance: project memory areas/akwaan-content-engine.md [stated]
- applies: world=*; scope=*; mechanic=*; family=*
- type: hard-rule
- status: active
- enforced: engine fact verification (advisory) + composed families read repo data; human
- decision: «ماابغى اي شي يكون توليد» means no invented facts, not no generation. Data held in the repo that the engine composes from (as with the World Cup group tables) is what he wants. The goal is families and angles that let the engine generate endlessly, not a fixed question file.
- rationale: Correctness and scale together.

### D-007 · Duplicate policy: same question never twice; same answer is fine
- date: 2026-12-01
- provenance: project memory areas/akwaan-content-engine.md [stated]
- applies: world=*; scope=*; mechanic=*; family=*
- type: hard-rule
- status: active
- enforced: screen `DUPLICATE_IN_BATCH`, `CONFLICTING_ANSWER_KEY_IN_BATCH`; cross-mechanic library duplicates: human
- decision: The same question may not exist twice in the library, even under two different mechanics. The same answer may serve several different questions. Example: «وش اسم هذا الملعب؟ → سان سيرو» under اقرأ خصمك is rejected when the same question exists under القنبلة; other questions answered by San Siro are fine.
- rationale: Library-wide repetition, not answer reuse, is what players notice.

### D-008 · Every challenge's question comes from the World
- date: 2026-11-26
- provenance: project memory areas/akwaan-challenge-screens.md [stated]
- applies: world=*; scope=*; mechanic=*; family=*
- type: hard-rule
- status: active
- enforced: engine (generation is per Scope)
- decision: مين أقرب, اقرأ خصمك and القنبلة are shared challenges; in each World their question must come from that World (anime World → anime question).
- rationale: The World is what the players picked.

### D-009 · Difficulty labels are internal
- date: 2026-11-26
- provenance: project memory areas/akwaan-challenge-screens.md [stated]
- applies: world=*; scope=*; mechanic=*; family=*
- type: hard-rule
- status: active
- enforced: human
- decision: Labels like «متوسط صعب», «صعب», «صعب جدًا» are internal wording only and must never be shown to players that way.
- rationale: Owner's ruling on the challenge screens.

### D-010 · Player word for the slider is «المؤشر»
- date: 2026-11-27
- provenance: project memory areas/akwaan-challenge-screens.md [stated]
- applies: world=*; scope=*; mechanic=closest; family=*
- type: hard-rule
- status: active
- enforced: human
- decision: Player-facing text says «المؤشر», never «سلايدر».
- rationale: Owner's wording ruling.

### D-011 · Real media fetched by the engine; owner approves
- date: 2026-11-28
- provenance: project memory areas/akwaan-content-engine.md [stated]
- applies: world=*; scope=*; mechanic=*; family=*
- type: hard-rule
- status: active
- enforced: engine media discovery (Brave, Wikimedia, Wikidata) + review grid
- decision: He doesn't add pictures by hand. The engine fetches the image when it generates the question; approving stays his manual step. Real images are preferred over generated ones (2026-11-22).
- rationale: Media was his biggest Content Engine problem; it must scale.

### D-012 · Image rights: advisory, never assumed
- date: 2026-11-26
- provenance: project memory areas/akwaan.md [stated]; `.agents/skills/akwaan-media/SKILL.md` (product decision 2026-10-04); 2026-11-28 rights check softened
- applies: world=*; scope=*; mechanic=*; family=*
- type: hard-rule
- status: active
- enforced: engine shows unknown rights as a warning, not a block
- decision: Rights are not a readiness gate; the owner takes responsibility for handling any claim. Unknown rights show a warning but don't block approval. Never record an asset as cleared, licensed or permitted without evidence.
- rationale: He can't obtain rights; he won't let rights hold the image work up, but the record must stay honest.

### D-013 · An image must not show the answer in writing
- date: 2026-11-22
- provenance: project memory areas/akwaan.md [stated]
- applies: world=*; scope=*; mechanic=*; family=*
- type: hard-rule
- status: active
- enforced: screen `BOMB_ANSWER_WORN_IN_THE_PICTURE` (bomb); media visual check; human
- decision: An image that shows the answer in writing (club name inside a crest, player name on a shirt) is a problem to catch.
- rationale: Leakage makes the question free.

### D-014 · Approval is one click, batch approval wanted
- date: 2026-11-28
- provenance: project memory areas/akwaan-content-engine.md [stated]
- applies: world=*; scope=*; mechanic=*; family=*
- type: preference
- status: active
- enforced: engine admin UI
- decision: Approve a whole batch with one click, on condition he sees each item's picture + question + answer quickly first. The engine must be able to produce 30–40 questions in a few minutes.
- rationale: Reviewing has to be fast enough to keep up.

### D-015 · Discuss proposals before building
- date: 2026-11-28
- provenance: project memory /preferences.md [stated]
- applies: world=*; scope=*; mechanic=*; family=*
- type: hard-rule
- status: active
- enforced: human
- decision: On a new piece of work, give proposals first and discuss them before building anything («عطني اقتراحاتك اول شي قبل ماتسوي شي عشان نتناقش»).
- rationale: Owner's working rule.

### D-016 · A Scope is closed only when every challenge has content
- date: 2026-11-27
- provenance: project memory areas/akwaan-content-engine.md [stated]
- applies: world=*; scope=*; mechanic=*; family=*
- type: hard-rule
- status: active
- enforced: human
- decision: A Scope counts as closed only when it has content for every challenge on its World's board (for puzzles: إكس أو, اقرأ خصمك, مين أقرب, القنبلة), not just one.
- rationale: A half-filled Scope can't be played fully.

### D-017 · Close open Scopes before opening new ones
- date: 2026-11-26
- provenance: project memory areas/akwaan-content-engine.md [stated]
- applies: world=puzzles; scope=*; mechanic=*; family=*
- type: preference
- status: active
- enforced: human
- decision: In عالم الألغاز, close the Scopes already open before opening a new one; «اكتشف الخطأ» starts only after the three visual Scopes are closed.
- rationale: Working order he set; may generalize, but he stated it for puzzles.

### D-018 · Every Scope gets a family catalog
- date: 2026-11-28
- provenance: project memory areas/akwaan-content-engine.md [stated]
- applies: world=*; scope=*; mechanic=*; family=*
- type: hard-rule
- status: active
- enforced: engine (no catalog → nothing to generate)
- decision: Every Scope gets a family catalog like Puzzles, covering its World's own signature challenge plus the three shared ones (اقرأ خصمك، مين أقرب، القنبلة).
- rationale: The catalog is what makes a Scope generatable.

### D-019 · Prefer recognizable, fair content over obscure trivia
- date: 2026-11 (standing, imported memory)
- provenance: memory /areas/akwaan.md and /topics/game-content-interests.md [stated]
- applies: world=*; scope=*; mechanic=*; family=*
- type: preference
- status: active
- enforced: human; QUESTION-CRAFT `ANTI_OBSCURE`
- decision: Recognizable, defensible facts that are challenging without becoming obscure. Short conversational wording a group can read in about 4–6 seconds.
- rationale: Fun and fairness over difficulty for its own sake.

---

## القنبلة (bomb)

### D-020 · Every Bomb item carries a picture
- date: 2026-11-22
- provenance: project memory areas/akwaan.md [stated]
- applies: world=*; scope=*; mechanic=bomb; family=*
- type: hard-rule
- status: active
- enforced: screen `BOMB_IMAGE_SUBJECT_REQUIRED`; engine media requirement
- decision: Every Bomb item must carry an image; a text-only Bomb question is forbidden, name-completion questions included (e.g. Modrić's first name shows Modrić's photo).
- rationale: He finds the question dull without a picture.

### D-021 · Real or drawn pictures are both fine
- date: 2026-11-26
- provenance: project memory areas/akwaan-content-engine.md [stated]
- applies: world=*; scope=*; mechanic=bomb; family=*
- type: hard-rule
- status: active
- supersedes: none (clarifies D-020)
- enforced: human
- decision: He never required real photos for Bomb; the only rule is that every item carries a picture. For more Bomb content he prefers real rights-free photos (fruit, objects, animals) shown zoomed, part-covered or as a shadow over only enlarging the drawn library (2026-11-27).
- rationale: Clarification of D-020.

### D-022 · One picture, one fast answer — not a naming run
- date: 2026-11-28
- provenance: project memory areas/akwaan-content-engine.md [stated]
- applies: world=*; scope=*; mechanic=bomb; family=*
- type: hard-rule
- status: active
- enforced: catalog design + mechanic SKILL; human
- decision: The challenge is explicit and fast, not a naming run («سمِّ لاعبين…» is wrong): one picture, one answer («مين هذا اللاعب؟»).
- rationale: Bomb is a recognition race.

### D-023 · Bare prompt: no clue that identifies the pictured subject
- date: 2026-11-28 (extended 2026-11-30)
- provenance: project memory areas/akwaan-content-engine.md [stated]
- applies: world=*; scope=*; mechanic=bomb; family=*
- type: hard-rule
- status: active
- enforced: screen `BOMB_PROMPT_TOO_LONG` (partial); the "no identifying clue" part is human only (rules audit 2026-11-30)
- decision: When there is a picture, the prompt adds no extra clue: not «وميض كونوها الأصفر… مين؟» but «في ناروتو ايش اسم هذي الشخصية؟». It should cover most of Bomb and any question whose picture is mandatory: the prompt is only «مين هذا اللي في الصورة» or «ايش الشي اللي في الصورة», with no extra explanation.
- rationale: The picture is the question.

### D-024 · A year or season is not a clue
- date: 2026-11-30
- provenance: project memory areas/akwaan-content-engine.md [stated]; rules audit 2026-11-30
- applies: world=*; scope=*; mechanic=bomb; family=*
- type: hard-rule
- status: active
- supersedes: a screen rule (added 2026-11-28 in his name, never approved) that blocked any four-digit number in a Bomb prompt
- enforced: rule removed 2026-11-30
- decision: He never banned dates in Bomb prompts. A season or year is not a clue that identifies the pictured subject (his example: «كم انتهت نتيجة الكلاسيكو عام 2018-2019»).
- rationale: The bare-prompt rule is about identifying clues only.

### D-025 · Numeric answers allowed in Bomb
- date: 2026-11-30
- provenance: project memory areas/akwaan-content-engine.md [stated]
- applies: world=*; scope=*; mechanic=bomb; family=*
- type: hard-rule
- status: active
- enforced: `ACCEPTED_ANSWER_CONTAINS_DIGITS` is not present in the screen at commit 7e9073f8; generator guidance not re-checked
- decision: Numeric answers are allowed («عادي نخليه مسموح»).
- rationale: Settles the pending decision in the 2026-11-30 rules audit.

### D-026 · Bomb difficulty target
- date: 2026-11-23 (refined 2026-11-27)
- provenance: project memory areas/akwaan.md and akwaan-content-engine.md [stated]
- applies: world=*; scope=*; mechanic=bomb; family=*
- type: preference
- status: active
- enforced: human
- decision: Not very hard and not very easy: someone good at the Scope needs about 2–3 seconds. A few questions taking 5–8 seconds are fine to raise difficulty, but not so many that the Bomb eats questions and they feel like decider (حسم) questions.
- rationale: Pace of a 1v1 race.

### D-027 · Bomb must be the challenge with the most content
- date: 2026-11-26
- provenance: project memory areas/akwaan-content-engine.md [stated]
- applies: world=*; scope=*; mechanic=bomb; family=*
- type: hard-rule
- status: active
- enforced: human (capacity planning)
- decision: One game can use 2–10 Bomb pictures, more when the questions are easy, so Bomb needs the most content of any challenge.
- rationale: Consumption rate.

### D-028 · Bomb variety: not the same 3–4 phrasings
- date: 2026-11-23
- provenance: project memory areas/akwaan.md [stated]
- applies: world=football; scope=*; mechanic=bomb; family=*
- type: hard-rule
- status: active
- enforced: engine `BOMB_ANGLES` + angle-spread guidance; human
- decision: Engine questions were boring because they repeated player first name, club name, manager name, stadium name. Wanted angles: a player's last 3 clubs → who is it (his idea); where a player moved from/to; the opponent in a famous match; who came before or after.
- rationale: Variety.

### D-029 · No gradual-reveal pictures in Bomb
- date: 2026-11-26
- provenance: project memory areas/akwaan-content-engine.md [stated]
- applies: world=*; scope=*; mechanic=bomb; family=*
- type: hard-rule
- status: active
- enforced: human
- decision: A picture that gets clearer over time doesn't fit Bomb — unfair to the player whose turn it is. Fine for إكس أو.
- rationale: Fairness under a clock.

### D-030 · Bomb has no wrong-answer penalty; small-range guessing accepted
- date: 2026-11-27
- provenance: project memory areas/akwaan-content-engine.md [stated]
- applies: world=*; scope=*; mechanic=bomb; family=*
- type: exception
- status: active
- enforced: human
- decision: Small-range answers can be guessed by trying values; he keeps such questions anyway (spamming costs about 3 seconds, and only if the player notices early).
- rationale: Accepted trade-off.

### D-031 · No trophy → competition questions
- date: 2026-11-24 (family paused 2026-11-30)
- provenance: project memory areas/akwaan.md and akwaan-content-engine.md [stated]
- applies: world=football; scope=*; mechanic=*; family=trophy-photo
- type: hard-rule
- status: active
- enforced: catalog `trophy-photo` status paused (football-legends)
- decision: He dislikes the question that shows a trophy and asks which competition it stands for («وش البطولة اللي ترمز لها هذي الكأس؟»); the trophy-picture family is paused.
- rationale: Owner taste.

### D-032 · «اللحظة المشهورة» becomes a one-answer question
- date: 2026-11-30
- provenance: project memory areas/akwaan-content-engine.md [stated]
- applies: world=football; scope=*; mechanic=bomb; family=iconic-moment
- type: hard-rule
- status: active
- enforced: catalog (not re-checked)
- decision: Turn «اللحظة المشهورة» into a question with one written answer; the moment stays as the photo's source.
- rationale: Bomb contract.

### D-140 · Bomb: a question with no photo has its content drawn by the engine as its picture (the text card)
- date: 2026-12-13
- provenance: chat with the owner 2026-12-13 [stated]; design in claude/akwaan-bomb-text-card-handoff.md; chip removed and short heading set by the owner the same day
- applies: world=*; scope=*; mechanic=bomb; family=*
- type: clarification
- status: active
- supersedes: none; D-020 and D-021 unchanged: the drawn card is the item's picture (D-021)
- enforced: engine. A slot whose family or variant declares `evidenceType: "none"` is marked `Text card: NO PHOTO` in the brief and returns two texts: the short question in `prompt` and the content in `cardText`, stored as `mechanicPayload.bombTextCard.text` (`BOMB_TEXT_CARD_TEXT_REQUIRED` when it is missing). The parser does not ask it for an `imageSubject` (`BOMB_IMAGE_SUBJECT_REQUIRED` and the screen's `BOMB_IMAGE_SUBJECT_MISSING` are skipped for that slot only) and gives it no fetch `mediaIntent`. `BOMB_PROMPT_TOO_LONG` applies to `prompt.ar` as for every Bomb item; the card text has its own limit of 160 characters and one missing word (`BOMB_TEXT_CARD_TOO_LONG`, `BOMB_TEXT_CARD_TOO_MANY_BLANKS`), and may not show an accepted answer (`BOMB_TEXT_CARD_ANSWER_LEAK`). The composer (`ComposedVisualService.drawBombTextCard`) draws the card text in the template and stores the PNG in the ordinary `item-image` slot, rights CLEARED; the screen's `COMPOSED_VISUAL_MISSING` blocks a text card whose drawing failed; `MEDIA_NOT_READY` and the human media approval apply as to any Bomb picture. The game shows the item exactly as a photo item: the prompt as the heading, the card as the picture.
- decision: A Bomb question with no photo has its short question in prompt.ar, shown as the normal heading like every Bomb question, and the engine draws the content (a lyric line with the missing word as a yellow dashed box with ؟, the words of a song, or a game question's detail) as the item's picture in the owner's text-card template. The picture is stored and shown like any other Bomb picture; D-020, D-021 and every other picture rule apply. Song-lyric rights are the owner's responsibility.
- rationale: the owner wants every Bomb question on a picture, asked the same way as every other question; a drawn card keeps D-020, and the Scope badge already says where the question is from, so the card carries no label of its own.

### D-141 · Music Bomb text card: a missing-word line may run to 6 words; song/artist stays at 4
- date: 2026-12-13
- provenance: chat with the owner 2026-12-13 [stated]: he approved the recommendation with «اعتمد»
- applies: world=music; scope=*; mechanic=bomb; family=lyric-missing-word,lyric-to-song
- type: hard-rule
- status: active
- supersedes: none; changes the written lyric cap («Verbatim lyrics longer than 4 words are strictly forbidden») in the Music `WORLD.md` and the lyric line of each Music `SCOPE.md` except zaman-al-tayyibin, which stays open
- enforced: catalog prose (`WORLD.md`, `SCOPE.md`, the two families in each Scope's `KNOWLEDGE.md`) + human; on the card text (`mechanicPayload.bombTextCard.text`) the engine checks one blank (`BOMB_TEXT_CARD_TOO_MANY_BLANKS`), 160 characters (`BOMB_TEXT_CARD_TOO_LONG`) and no accepted answer shown (`BOMB_TEXT_CARD_ANSWER_LEAK`), not the word count, the single-line condition or the title-word rule
- decision: In «الكلمة الناقصة» (`lyric-missing-word`) the card may show one line of the song of up to 6 words, the blank included, on three conditions: a single line that never runs into the next line of the song, exactly one blank, and the blank is never a word of the song's title. «اسم الأغنية أو الفنان» (`lyric-to-song`) keeps the cap of 4 words shown. Every other Music lyric use keeps 4 words.
- rationale: 4 words cut most lyric lines short; a whole short line is what the player hears in their head. Design in `docs/content/scopes/music/BOMB_TEXT_CARD_ANGLES.md`.

---

## اقرأ خصمك (read-your-opponent)

### D-040 · Doubt is between the players
- date: 2026-11-25
- provenance: project memory areas/akwaan.md [stated]
- applies: world=*; scope=*; mechanic=read-your-opponent; family=*
- type: hard-rule
- status: active
- enforced: mechanic SKILL + human
- decision: The doubt must be between the players, not between the question and the player — closer to a mind game. Reject types built on a trick answer that fools the answering team. The challenge's difficulty is in the opponent reading you, not in the question.
- rationale: Defines the mechanic.

### D-041 · Direct questions you either know or don't, native to each Scope
- date: 2026-11-25
- provenance: project memory areas/akwaan.md [stated]
- applies: world=*; scope=*; mechanic=read-your-opponent; family=*
- type: hard-rule
- status: active
- enforced: catalog design; human
- decision: Model: direct questions like «ما اسم هذه اللعبة؟» / «ما اسم هذا السلاح؟». A slightly hard one gives room to bluff; a very easy one leaves the opponent unsure whether to trust the certainty. Question types must be native to each Scope, not one set of angles applied everywhere.
- rationale: Bluff space.

### D-042 · RYO must not reuse إكس أو question types
- date: 2026-11-25
- provenance: project memory areas/akwaan.md [stated]
- applies: world=puzzles; scope=*; mechanic=read-your-opponent; family=*
- type: hard-rule
- status: active
- enforced: catalog design; human
- decision: Generated اقرأ خصمك questions that were literally the same as the إكس أو ones are «not good at all». RYO gets its own brand-new types, not reused/moved angles, and not all about numbers.
- rationale: Each challenge must feel different. Stated for puzzles; the content-lead charter applies the same principle to every World (treat as preference elsewhere).

### D-043 · 4 answer choices (RYO and إكس أو)
- date: 2026-11-27
- provenance: project memory areas/akwaan-content-engine.md [stated]
- applies: world=*; scope=*; mechanic=read-your-opponent,moving-xo; family=*
- type: hard-rule
- status: active
- enforced: generator guidance ("exactly four options"); screen allows 2–4 (roadmap §6.1)
- decision: 4 answer choices instead of 3 for إكس أو and اقرأ خصمك.
- rationale: Three choices made guessing too easy.

### D-044 · RYO in puzzles: one level, medium leaning easy
- date: 2026-11-25
- provenance: project memory areas/akwaan.md [stated]
- applies: world=puzzles; scope=*; mechanic=read-your-opponent; family=*
- type: hard-rule
- status: active
- enforced: human
- decision: Difficulty stays one level (medium leaning easy); riddles (فوازير) may be added. Approved types: فوازير, كمّل المثل, كمّل الكلمة, وش عكسها؟, حساب ذهني, كمّل السلسلة, تحويلات يومية, نسبة مباشرة, فزورة رقمية. Rejected «اقراها بالعكس» (the answer would be written in the options).
- rationale: Owner approval list.

### D-045 · Nickname questions are naive
- date: 2026-11-22
- provenance: project memory areas/akwaan.md [stated]
- applies: world=football; scope=saudi-league; mechanic=read-your-opponent; family=club-nickname
- type: hard-rule
- status: superseded
- enforced: superseded by D-046 (2026-12-03). Historical note: `club-nickname` was active and EXCELLENT for read-your-opponent in saudi-league, premier-league, la-liga and serie-a at commit 7e9073f8
- decision: He rejects naive questions; his named example was Saudi League «which club is nicknamed العميد / العالمي / الملكي».
- rationale: The decision was stated for the Saudi League examples; the owner settled its reach in D-046.

### D-046 · Obvious nickname questions rejected in every league; family kept
- date: 2026-12-03
- provenance: owner, chat («Akwaan Content Skills — Final Approval & Closeout», decision 1)
- applies: world=football; scope=*; mechanic=*; family=club-nickname
- type: hard-rule
- status: active
- supersedes: D-045
- enforced: none yet — `club-nickname` is still active and EXCELLENT for read-your-opponent in saudi-league, premier-league, la-liga and serie-a; human review and the critic apply this rule until the catalog is revisited (follow-up FU-01)
- decision: Reject obvious, widely known nickname questions in every league when they offer no meaningful gameplay value. Do not ban the whole nickname family. Judge suitability for the specific mechanic.
- rationale: Owner's own example («العميد / العالمي / الملكي») is naive; less-known nicknames may still create a real read or a fair Bomb moment.

---

## مين أقرب (closest)

### D-050 · Slider only
- date: 2026-11-23
- provenance: project memory areas/akwaan.md [stated]
- applies: world=*; scope=*; mechanic=closest; family=*
- type: hard-rule
- status: active
- enforced: screen `CLOSEST_SLIDER_MODE_REQUIRED` and slider rules
- decision: Every مين أقرب question is answered with a slider — no typing a number.
- rationale: Owner rule.

### D-051 · The fun is guessing (~60% rough guess); no counting games
- date: 2026-11-28
- provenance: project memory areas/akwaan-content-engine.md [stated]
- applies: world=*; scope=*; mechanic=closest; family=*
- type: hard-rule
- status: active
- enforced: human
- decision: Its fun is in guessing — teams throw an approximate number. Some questions may be exactly knowable, but about 60% should be a rough guess. Counting-style families (how many letters in a sentence, how often a letter repeats, how many words hold a letter) are «literally a counting game», not fun; he had them removed.
- rationale: Defines the mechanic's feel.

### D-052 · Raise difficulty a little to avoid ties
- date: 2026-11-24
- provenance: project memory areas/akwaan.md [stated]
- applies: world=puzzles; scope=*; mechanic=closest; family=*
- type: preference
- status: active
- enforced: human
- decision: If everyone answers correctly there are more ties and that kills the excitement; raise the difficulty a little.
- rationale: Stated for puzzles.

### D-053 · Equal distance: first to answer wins
- date: 2026-12-02
- provenance: project memory areas/akwaan-challenge-screens.md [stated]
- applies: world=*; scope=*; mechanic=closest; family=*
- type: hard-rule
- status: active
- supersedes: 2026-11-24 "no tie-breaker for now"
- enforced: runtime (not content)
- decision: An equal distance is not a draw — the team that answered first takes the point.
- rationale: Playtest ruling. Affects content only in that exact-answer questions now have a winner.

### D-054 · Coverage target for puzzles مين أقرب
- date: 2026-11-27
- provenance: project memory areas/akwaan-content-engine.md [stated]
- applies: world=puzzles; scope=*; mechanic=closest; family=*
- type: preference
- status: active
- enforced: human
- decision: At least 5–6 families and about 30 templates for every Puzzles Scope, each with a between-two-anchors angle plus whatever other angles suit the Scope. The coming Scopes get the same treatment.
- rationale: Stated for puzzles. Not a universal count; other Worlds set their own targets.

### D-055 · Puzzles مين أقرب approved and excluded angles
- date: 2026-11-24 / 2026-11-26
- provenance: project memory areas/akwaan.md [stated]
- applies: world=puzzles; scope=*; mechanic=closest; family=*
- type: hard-rule
- status: active
- enforced: catalog
- decision: Approved: شحن الجوال, من لغتنا, في الاستراحة, في الدوري, وين في الترتيب؟, وين في السنة؟, انقل العلامة, تذكّر اللون (both kinds). Left out: عدّ اللي تعرفه, عقرب الساعات, لون بين لونين. Called maths-test-like angles very bad. «كم مرة يظهر؟», «أرقام من حياتك», «المجموع السريع» were «acceptable but better can be found» (2026-11-24).
- rationale: Owner approval list.

### D-056 · Counting families still active in numbers-estimation
- date: 2026-12-02
- provenance: assistant observation (not an owner decision)
- applies: world=puzzles; scope=numbers-estimation; mechanic=closest; family=occurrence-count
- type: proposal
- status: superseded
- enforced: superseded by D-057 (2026-12-03). Historical note: `occurrence-count`, `quick-total`, `everyday-quantities` were active and EXCELLENT for closest at commit 7e9073f8
- decision: Ask the owner whether D-051's counting removal covers «كم مرة يظهر؟» (occurrence-count). Do not treat it as rejected until he says so.
- rationale: D-051 named letter and word counting; this family counts shapes/items and was earlier called acceptable. Owner answered in D-057.

### D-057 · مين أقرب: direct visual counting is out; estimating a real statistic is in
- date: 2026-12-03
- provenance: owner, chat (closeout, decision 2)
- applies: world=*; scope=*; mechanic=closest; family=*
- type: hard-rule
- status: active
- supersedes: D-056
- enforced: none yet — `occurrence-count` («كم مرة يظهر؟») is still active and EXCELLENT for closest in puzzles/numbers-estimation; `quick-total` and `everyday-quantities` need a family-level check against this rule (follow-up FU-02)
- decision: Counting-based questions are excluded when the solving process is direct visual counting, including «كم مرة يظهر؟». Estimating a real-world statistic is different and remains allowed when appropriate.
- rationale: Extends D-051: the test is how the player solves it (counting what's on screen = excluded; estimating from familiarity or reasoning = allowed).

---

## إكس أو المتحرك (moving-xo)

### D-060 · Show-style puzzles and many angles in puzzles
- date: 2026-11-24
- provenance: project memory areas/akwaan.md [stated]
- applies: world=puzzles; scope=*; mechanic=moving-xo; family=*
- type: preference
- status: active
- enforced: catalog
- decision: إكس أو content need not be all riddles and pattern sequences; ideas like a TV quiz show (cube net with Saudi city names, coloured balls "which statement must be true", footballers from behind with a who-am-I clue, word written without lifting the pen). Approved المكعب المطوي, لازم يكون صح, من أنا بالاستبعاد. Cube nets must not form an obvious cross shape.
- rationale: Owner list.

### D-061 · «أول حرف» typed, no choices; «الرسمة الزايدة» dropped
- date: 2026-11-27
- provenance: project memory areas/akwaan-content-engine.md [stated]
- applies: world=puzzles; scope=wordplay-letters; mechanic=moving-xo,read-your-opponent; family=picture-initials
- type: hard-rule
- status: active
- supersedes: 2026-11-26 approval of four «أول حرف» forms including الرسمة الزايدة
- enforced: catalog (not re-checked for answer mode)
- decision: «أول حرف» is answered by typing with no choices (some forms become trivial with choices); «الرسمة الزايدة» is dropped (too hard — pictures in random order). Plain «أول حرف» is too easy and childish; make it harder or nicer.
- rationale: Owner review of generated items.

### D-062 · إكس أو and اقرأ خصمك questions get a full minute
- date: 2026-12-02
- provenance: project memory areas/akwaan-challenge-screens.md [stated] (playtest ruling)
- applies: world=*; scope=*; mechanic=moving-xo,read-your-opponent; family=*
- type: hard-rule
- status: active
- supersedes: 2026-11-25 "question time stays 15 seconds"
- enforced: runtime verified 2026-12-03 at commit 7e9073f8 — `MOVING_XO_QUESTION_SECONDS = 60` (`live-game-sessions/domain/moving-xo-gameplay.plugin.ts`) and `RYO_TIMER_SECONDS = 60` (`ryo-gameplay.plugin.ts`). **Stale prose:** `moving-xo/SKILL.md` Input Contract still says 15 seconds (follow-up FU-03)
- decision: إكس أو and اقرأ خصمك questions get a fixed full minute each (the old timer was too fast to think).
- rationale: Changes how much thinking a إكس أو puzzle may demand; see D-063.

### D-063 · إكس أو puzzles: real reasoning, fair difficulty, not timed to fill the minute
- date: 2026-12-03
- provenance: owner, chat (closeout, decision 3)
- applies: world=*; scope=*; mechanic=moving-xo; family=*
- type: hard-rule
- status: active
- enforced: human; the critic applies it
- decision: Design puzzles with meaningful reasoning and appropriate difficulty, without requiring every puzzle to consume the full minute.
- rationale: The longer timer allows thinking; it isn't a target length.

---

## Puzzles — wordplay-letters

### D-070 · Dotless reading: single word rejected; «كم قراءة» cancelled
- date: 2026-11-27
- provenance: project memory areas/akwaan-content-engine.md [stated]
- applies: world=puzzles; scope=wordplay-letters; mechanic=*; family=dotless-disambiguation
- type: hard-rule
- status: active
- enforced: catalog `dotless-disambiguation` paused
- decision: A famous phrase without dots is very trivial; the single word without context is very bad. «كم قراءة» was liked, then cancelled because it would cause confusion. The form worth borrowing: an ordinary, not-famous sentence written without dots that the reader works out.
- rationale: Owner review.

### D-071 · «رتّب الحروف» hint must not give it away
- date: 2026-11-27
- provenance: project memory areas/akwaan-content-engine.md [stated]
- applies: world=puzzles; scope=wordplay-letters; mechanic=*; family=anagram-rearrange
- type: hard-rule
- status: active
- enforced: human
- decision: Reject hints that give too much away (e.g. describing the watermelon by size and colour).
- rationale: Owner review.

### D-072 · Wordle written questions were vague
- date: 2026-11-27
- provenance: project memory areas/akwaan-content-engine.md [stated]
- applies: world=puzzles; scope=wordplay-letters; mechanic=*; family=wordle-single-guess
- type: preference
- status: active
- enforced: catalog: paused for read-your-opponent
- decision: The written «ووردل» questions were very vague — neither what is asked nor the idea was clear. Wordle colours: yellow for a letter in the wrong place (bright, not gold) (2026-11-24).
- rationale: Owner review.

### D-073 · Rejected replacement angles
- date: 2026-11-27
- provenance: project memory areas/akwaan-content-engine.md [stated]
- applies: world=puzzles; scope=wordplay-letters; mechanic=*; family=*
- type: hard-rule
- status: active
- enforced: not in catalog
- decision: Rejected «سلّم الكلمات», «معادلة الرسمات», and the synonyms angle («ما معنى كلمة مرهق»).
- rationale: Owner review.

### D-074 · Rebus «تحدي الصور» overused
- date: 2026-11-26
- provenance: project memory areas/akwaan-content-engine.md [stated]
- applies: world=puzzles; scope=*; mechanic=*; family=*
- type: preference
- status: superseded
- enforced: superseded by D-075
- decision: The rebus kind (pictures whose words join: «سم» + «بوسة» = «سمبوسة») is overused and close to boring; small quantity only; undecided whether to improve or drop it.
- rationale: Settled by D-075.

### D-075 · Picture rebus paused pending redesign
- date: 2026-12-03
- provenance: owner, chat (closeout, decision 4)
- applies: world=puzzles; scope=*; mechanic=*; family=*
- type: hard-rule
- status: paused
- supersedes: D-074
- enforced: none yet — no catalog family is named «تحدي الصور»; whichever family carries the rebus form must be marked paused when identified (follow-up FU-02)
- decision: The picture rebus («تحدي الصور»: pictures whose words join into one) is paused pending redesign and review. Do not remove it permanently.
- rationale: Overused and close to boring (D-074), but worth redesigning.

---

## Puzzles — other Scopes

### D-080 · Puzzles generate only from approved angles; one difficulty level
- date: 2026-11-24
- provenance: project memory areas/akwaan.md [stated]
- applies: world=puzzles; scope=*; mechanic=*; family=*
- type: hard-rule
- status: active
- enforced: catalog (only approved families)
- decision: The engine generates only from the angles approved that day, not from the older puzzle-type library. One medium difficulty level, no easy-to-hard grading.
- rationale: Owner rule.

### D-081 · Number puzzles for Bomb in numbers-estimation
- date: 2026-11-27
- provenance: project memory areas/akwaan-content-engine.md [stated]
- applies: world=puzzles; scope=numbers-estimation; mechanic=bomb; family=bomb-number-puzzles
- type: hard-rule
- status: active
- enforced: catalog
- decision: The dice-total batch was boring and too easy (every item the same question with a different answer). Approved his own list: الرمز السري، الميزان المجهول، الرقم المفقود، الآلة الغامضة، الدومينو الناقص، السلسلة المتناوبة، أقل عدد من القطع.
- rationale: Owner list.

### D-082 · Assembly-rotation Bomb
- date: 2026-11-27
- provenance: project memory areas/akwaan-content-engine.md [stated]
- applies: world=puzzles; scope=assembly-rotation; mechanic=bomb; family=*
- type: hard-rule
- status: active
- enforced: catalog
- decision: Approved «المتكسرة 2.0» (pieces swapped and some rotated 90°/180°) and «متكسّر» if done properly. Rejected the folded-cube «الوجه المقابل» for Bomb (hard, unclear, already in other challenges).
- rationale: Owner review.

### D-083 · «وش الفرق؟» scenes
- date: 2026-11-27
- provenance: project memory areas/akwaan-content-engine.md [stated]
- applies: world=puzzles; scope=spot-the-error; mechanic=bomb; family=bomb-spot-difference
- type: hard-rule
- status: active
- enforced: engine difference-scene service
- decision: Real illustrated scenes with people (not emoji or drawn shapes), generated with an image model once and reused; Bomb only — no إكس أو / اقرأ خصمك version (too easy with choices).
- rationale: Owner review.

---

## Football

### D-090 · No composed/invented content; counting questions wanted
- date: 2026-11-28
- provenance: project memory areas/akwaan-content-engine.md [stated]
- applies: world=football; scope=*; mechanic=*; family=*
- type: hard-rule
- status: active
- enforced: catalog (`title-count-choice`, `season-goals-choice`)
- decision: Football has an ocean of real questions; counting questions («كم هدف في موسم», «كم بطولة») are wanted there. See D-006 for what "no generation" means.
- rationale: Owner rule.

### D-091 · Exception: counting allowed in football despite WORLD.md limit
- date: 2026-11-28
- provenance: premier-league KNOWLEDGE.md "Scope-Specific Taste" (records the owner's naming)
- applies: world=football; scope=*; mechanic=read-your-opponent,closest; family=title-count-choice,season-goals-choice
- type: exception
- status: active
- enforced: catalog
- decision: `title-count-choice` and `season-goals-choice` are a named exception to WORLD.md's "generic stat counting" limit. Keep them on famous figures a fan can approach, off mid-table season stats.
- rationale: Owner named both as good material.

### D-092 · Scope badge replaces competition padding
- date: 2026-11-29
- provenance: project memory areas/akwaan-content-engine.md [stated]
- applies: world=*; scope=*; mechanic=*; family=*
- type: hard-rule
- status: active
- enforced: human
- decision: The challenge screen carries a prominent Scope badge, so a question no longer pads its competition name in to explain the Scope; the name stays only where it is the subject of the question.
- rationale: Shorter prompts.

### D-093 · Lineup families
- date: 2026-11-28 / 2026-11-30
- provenance: project memory areas/akwaan-content-engine.md [stated]
- applies: world=football; scope=*; mechanic=*; family=lineup-flags
- type: hard-rule
- status: active
- enforced: composed football families + repo datasets
- decision: «خمّن الفريق من جنسيات لاعبيه» (a club lineup shown as flags) is wanted. «هذي التشكيلة في أي مونديال؟» means a real match's starting eleven drawn on a pitch in its positions — any documented match; the match and round are recorded and the question asks the year or edition.
- rationale: Owner definitions.

### D-094 · UEFA Super Cup not on the site yet
- date: 2026-11-28
- provenance: project memory areas/akwaan-content-engine.md [stated]
- applies: world=football; scope=uefa-super-cup; mechanic=*; family=*
- type: exception
- status: active
- enforced: none needed
- decision: السوبر الأوروبي is not defined on the site yet; keep its catalog so the engine knows it for later.
- rationale: Owner instruction.

### D-095 · Finish all football Scopes first
- date: 2026-11-29
- provenance: project memory areas/akwaan-content-engine.md [stated]
- applies: world=football; scope=*; mechanic=*; family=*
- type: preference
- status: active
- enforced: human
- decision: All كرة القدم Scopes finished completely before moving to any other content task. Video games next (he's preparing a file); anime deferred until then.
- rationale: Owner ordering.

---

## Video games

### D-100 · FC cards: real card, «[ ؟ ]» box over the asked slot
- date: 2026-12-01
- provenance: project memory areas/akwaan-content-engine.md [stated]
- applies: world=video-games; scope=fifa; mechanic=*; family=*
- type: hard-rule
- status: superseded
- enforced: none (superseded by D-113)
- decision: The card picture stays the real card, nothing erased; a «[ ؟ ]» box the size of the real slot is drawn over whatever the question asks (a play style, or a stat like pace), so one stored card serves several questions. Card data is collected into a recorded set (ChatGPT is on it), not looked up at generation time.
- rationale: Owner design.
- note: مرسوم المربع «[ ؟ ]» نسخه D-113 (2026-12-03): الخانة المخفية تُترك فارغة ولا تُملأ ببديل. ما يبقى من D-100 حيًّا داخل D-113 هو مبدآه الآخران: الصورة تبقى البطاقة الحقيقية بلا محو، والبيانات مجموعة في مجموعة مسجّلة لا تُستعلم وقت التوليد. `ANGLES.md` اتبع D-113. سُجّل التعارض وحُسم بموافقة معاذ 2026-12-04.

### D-101 · FC card difficulty and masking (earlier policy)
- date: before 2026-11-12
- provenance: memory /areas/akwaan.md [stated]; `.agents/skills/akwaan-media/SKILL.md`
- applies: world=video-games; scope=fifa; mechanic=*; family=*
- type: hard-rule
- status: superseded
- enforced: superseded by D-103; `.agents/skills/akwaan-media/SKILL.md` still states the old rule (follow-up FU-05)
- decision: Standard/base Gold cards are Easy, special/event cards Hard; masking hides identifying details without destroying card information.
- rationale: Earlier policy, replaced by D-103.

### D-103 · FC cards: difficulty comes from the question, not the card type
- date: 2026-12-03
- provenance: owner, chat (closeout, decision 5)
- applies: world=video-games; scope=fifa; mechanic=*; family=*
- type: hard-rule
- status: active
- supersedes: D-101
- enforced: none yet (dataset being collected; D-113)
- decision: Card type must not be the primary difficulty rule. Difficulty depends on the hidden attribute, player familiarity, the visual information still available, and how reasonably the answer can be inferred.
- rationale: The same card can carry an easy or a hard question depending on what is hidden (D-100's «[ ؟ ]» box).

### D-102 · Answer matching must be fair
- date: 2026-11-15
- provenance: project memory areas/akwaan.md [stated]
- applies: world=*; scope=*; mechanic=marhala,bomb,combo; family=*
- type: hard-rule
- status: active
- enforced: runtime answer normalization + `acceptedAnswers`
- decision: Wrong rejections of typed answers are unfair («حرام» / «ظلم»). His example: the chemistry card answer "Hunter" / «الصياد» must also accept «صياد» and «هنتر». Typed-answer items need complete accepted-answer sets.
- rationale: Fairness.

---

## Anime

### D-110 · No spoiler limit; nothing from unadapted manga
- date: 2026-11-28
- provenance: project memory areas/akwaan-content-engine.md [stated]
- applies: world=anime; scope=*; mechanic=*; family=*
- type: hard-rule
- status: active
- enforced: human
- decision: No spoiler restriction (whoever picks a Scope has watched it; few "what happened" questions), except no questions from unadapted manga.
- rationale: Owner rule.

### D-111 · FC card questions use FC24 onward
- date: 2026-12-03
- provenance: owner, chat
- applies: world=video-games; scope=fifa; mechanic=*; family=*
- type: hard-rule
- status: active
- enforced: none yet (dataset being collected; D-100)
- decision: Card-picture questions use cards from FC24 onward only. Each card carries its edition, and a question may only ask about a slot that existed in that edition (PlayStyles began in FC24, so no PlayStyle question on a FIFA 23 card). Older editions remain allowed as angles for non-card families.
- rationale: Owner: no single pinned edition; mixing editions is fine as long as each question respects what that edition's card actually carries.


### D-112 · The engine composes Gold and Icon cards only
- date: 2026-12-03
- provenance: owner, chat
- applies: world=video-games; scope=fifa; mechanic=*; family=*
- type: hard-rule
- status: active
- enforced: none yet (composer not built)
- decision: The engine composes two card designs only — Gold Rare and Icon. Event/promo cards are not composed; the authoring model supplies a ready image instead. Masked-slot questions (a stat, a PlayStyle, skill moves, the name) therefore exist only on Gold and Icon cards. Event cards carry whole-card questions — which promo is this, who is the player — with no mask.
- rationale: Owner: FIFA promos are endless, and composing a layout for each design would never finish.


### D-113 · A hidden slot is left empty, never filled with a stand-in
- date: 2026-12-03
- provenance: owner, chat
- applies: world=video-games; scope=fifa; mechanic=*; family=*
- type: hard-rule
- status: active
- supersedes: D-100 (مرسوم المربع «[ ؟ ]» فقط؛ بقية D-100 سارية داخل هذا الإدخال)
- enforced: none yet (composer not built)
- decision: Every masked slot on a composed card is an omission, never a substitution. When a question hides the player's name, the face is removed too and both slots are simply left empty — no silhouette, no blur, no question-mark figure, no placeholder art of any kind. The same holds for a hidden stat, PlayStyle, foot, star rating or badge. The clues that remain after the mask are the question; the difficulty band decides how many remain (D-103).
- rationale: Owner: a stand-in image is art we invented sitting where EA's art belongs — the player reads it as a glitch, and it carries no information either way. It also spares us maintaining substitute art across every frame.


### D-114 · عائلة لتحدٍّ واحد، والمشاركة بزاوية مبرهنة
- date: 2026-12-03
- provenance: owner, chat
- applies: world=*; scope=*; mechanic=*; family=*
- type: hard-rule
- status: active
- enforced: catalog design; parser (angle line); human
- decision: الأصل أن كل عائلة تنتمي لتحدٍّ واحد. وتُشارَك بين تحديين فقط إذا قدّمت لكل واحد زاوية مختلفة فعلًا، بثلاثة شروط: حلّ مختلف لا صياغة مختلفة؛ واختلاف في نوع العنصر لا في صعوبته؛ وكل زاوية تعدّي اختبار تحديها وحدها. وكل مدخل `mechanicFit` غير ممنوع يحمل سطر `angle` يصف زاويته، وبلا هذا السطر تكون العائلة لتحدٍّ واحد. وعائلتان بنفس المحتوى واسمين مختلفين مرفوضتان — الفصل في التصميم لا في التسمية. يُعمَّم D-042 من الألغاز إلى كل العوالم.
- rationale: Owner: sharing one family across challenges felt wrong in football, and a player entering القنبلة should be able to expect a kind of question. The angle line exists so «زاوية مختلفة» is checked by the parser and a reviewer rather than asserted.


### D-115 · بطاقات FC تُركَّب بخط Archivo، لا بخط EA
- date: 2026-12-04
- provenance: owner, chat
- type: hard-rule
- status: active
- supersedes: نفسه بصيغته الأولى (Cruyff Sans) — سُجّلت ثم سقطت في نفس الجلسة بعد التحقق من الترخيص
- applies: world=video-games; scope=fifa; mechanic=*; family=*
- enforced: composer (not built yet); `docs/content/fc-cards/fc_layout_spec.json` v11
- decision: المركّب يكتب بـ`Archivo` و`Archivo Narrow` بوزنيهما 400 و500. وبقية البطاقة تبقى أصلية: الإطار والوجه والعلم وشعار الدوري والنادي. فالبطاقة حقيقية بخط مقارب، لا بطاقة مُقلَّدة. وأي خط يُسجَّل باسم عائلته لا باسم ملفه؛ الاسم الخطأ يسقط على خط النظام بلا رسالة خطأ.
- rationale: خط EA اسمه Cruyff Sans، صمّمه مسبك F37 بتكليف من Uncommon Creative Studio **للاستعمال الحصري** لـEA Sports. فهو ليس منتجًا يُشترى، ولا صفحة ترخيص له؛ والنسخ المتداولة على مواقع الخطوط بترخيص «Unknown» تسريبات لا تصلح لمنتج تجاري. والمالك عاين البطاقتين جنبًا إلى جنب واعتمد البديل.
- note: أحجام النص ومواضعه في `fc_layout_spec.json` مقروءة من CSS بطاقة EA نفسها وتبقى صالحة؛ الخط وحده هو ما تغيّر. وأرقام Archivo تختلف عرضًا عن كرويف، فأي شكوى من ازدحام أو فراغ في عمود تُعالَج بالمعايرة لا بتغيير النِسَب.


### D-116 · الموديل المؤلِّف يجيب الوسيط حيث لا يركّبه المحرك
- date: 2026-12-04
- provenance: owner, chat
- applies: world=*; scope=*; mechanic=*; family=*
- type: hard-rule
- status: active
- enforced: review before approval; human
- decision: المحرك يركّب الوسيط حيث يستطيع، والموديل المؤلِّف يجيبه حيث لا يستطيع. ولا يُنتظر بناء مركّب لكل سكوب قبل فتحه. وكل صورة يجيبها الموديل تحمل **مصدرها** و**ادّعاءً مكتوبًا بما تعرضه**، وتُراجَع قبل الاعتماد لا بعده؛ والصورة التي يعتمد عليها الجواب تُتحقَّق ولا تُفترض. وقدرة المحرك على التركيب تتوسّع مع الوقت حتى يستغني عن الجلب.
- rationale: Owner: لو انتظرنا المحرك يركّب كل شي، ما نخلص السكوبات إلا بعد شهور. والتركيب صدفة معمارية في فيفا — بطاقاته أصول مفككة مُعنونة — ولا تتكرر في خرائط الألعاب وأيقوناتها. وشرط الادّعاء والمراجعة لسبب عملي لا قانوني: صورة «خريطة Dust 2» تطلع Mirage تجعل الجواب خاطئًا ولا شي في المحرك يكشفه، لأن الصورة هنا مصدر الجواب لا زينته.
- generalises: D-112 (بطاقات الأحداث يجيب صورتها الموديل) من سكوب واحد إلى كل السكوبات.


### D-117 · بطاقات FC تُعتمد من إصدار واحد
- date: 2026-12-04
- provenance: owner, chat
- applies: world=video-games; scope=fifa; mechanic=*; family=*
- type: hard-rule
- status: active
- enforced: `--edition` in fetch-fc-card-layers; human
- decision: المعتمد للأسئلة هو بطاقات **FC27** وحدها (69 بطاقة: 49 ذهبية نادرة و20 أيقونة). وبطاقات FC26 المجموعة (26 بطاقة) تبقى في السجل كبيانات صحيحة ولا تدخل أي سؤال. والندرة تبقى محورًا مشروعًا لأنها جزء من البطاقة.
- rationale: Owner: الإصدار ليس صفة في اللاعب بل أثر من مكان جلب الصورة. فخلط إصدارين في سؤال واحد يجعل اختلاف شكل الإطار محورًا زائفًا يصيب به اللاعب لسبب لم نقصده — وهذا بالضبط ما لوّث أول تحليل للقطعة الدخيلة. والإصدار الواحد يثبّت الإطار ويترك الفروق المقصودة وحدها.
- note: FC27 وحده لا يحتاج جلبًا جديدًا: 153 طبقة كلها مخزّنة، صفر محجوبة.

---

### D-118 · تعليقاتنا على بطاقة FC تُرسم بلوننا في مواضعها المقيسة
- date: 2026-12-04
- provenance: owner, chat
- applies: world=video-games; scope=fifa; mechanic=*; family=*
- type: hard-rule
- status: active
- enforced: `FC_PILLS` + `FC_PILL_STYLE`; fc-card-layout.spec.ts; human
- decision: المركز البديل والمهارات والقدم الضعيفة والقدم **ليست من تصميم EA** — البطاقة الحقيقية لا تعرض أيًّا منها — فتُرسم بالبنفسجي `#4B4380` على ورقي `#FEFDFB` داخل البطاقة في المواضع المقيسة، فتبقى عناصر EA كما هي ولا يلتبس أن التعليق منّا. وأسلوب اللعب من تصميم EA فيُرسم في موضعه الأصلي أسفل اليسار. وكل منها خانة إخفاء مستقلة.
- rationale: بدونها كانت القدم والمهارات والقدم الضعيفة بيانات نملكها ولا نقدر نسأل عنها لأن اللاعب لا يراها. ولا شيء على بطاقة FC يخرج عن حوافها، فكل المواضع مقيسة من بنية بطاقة فيوتويز (بيليه، FC27، 285×389) لا مُقدَّرة بالنظر: المركز البديل (.8491, .2288)، لوح الإحصاءات (.8491, .5835)، أسلوب اللعب (.0281, .5913).
- note: فيوتويز يضع إضافاته في لوح رمادي داكن `#1C2426`؛ أبقينا موضعه واستبدلنا لونه، فالموضع مُجرَّب واللون ملكنا.

---

### D-119 · ذهبيات FC27 النادرة المشهورة تُضاف إلى المعتمد، بلا حراس
- date: 2026-12-04
- provenance: owner, chat (Scope line, video-games/fifa, after GATE 1)
- applies: world=video-games; scope=fifa; mechanic=*; family=*
- type: hard-rule
- status: active
- enforced: `content-sources/video-games/fifa/fc27-gold-rare-import.json` → import-fc-cards; human
- decision: المعتمد من FC27 لا يقف عند الـ69 بطاقة المذكورة في D-117: تُضاف إليه بطاقات ذهبية نادرة (Gold rare) من FC27 مجموعة من fut.gg، **بلا حراس مرمى**، وبطاقات اللاعبات باقية. يبقى إصدار واحد (FC27) كما في D-117، والتركيب للذهبية والأيقونة وحدهما كما في D-112، وأي بطاقة ناقصة أو مختلف عليها تُحجب لا تُخمَّن.
- rationale: Owner: «Import them, no GKs». 46 من 49 ذهبية في الـ69 مغمورة وتقييمها 76، فزاوية «طلع لك في البكج» (القنبلة) ومعها أسئلة الهوية ما تشتغل إلا على 23 بطاقة. الذهبيات المشهورة توسّع البطاقات وتنوّع التقييمات.
- note: يعدّل العدد في D-117 لا مبدأه. 194 مرشحًا قبل حذف 14 حارسًا و3 موجودة أصلًا (Mbappé, Putellas, Haaland).

---

### D-120 · البرومو يُخدَم بزوايا لا تمسّ الصورة، أو بخانة واحدة ثابتة

- date: 2026-12-04
- provenance: owner, chat
- applies: world=video-games; scope=fifa; mechanic=*; family=*
- type: hard-rule
- status: active
- enforced: none yet (لا بيانات برومو بعد)
- decision: بطاقات الأحداث والبرومو تُخدَم بأحد مسارين، ولا ثالث لهما: **زوايا لا تمسّ الصورة** (سؤال عن البطاقة كاملة)، أو **إخفاء أسلوب اللعب وحده** إن ثبت أن خانته ثابتة الموضع عبر التصاميم. ويُقاس هذا الثبات على خمسة تصاميم برومو مختلفة **قبل** بناء أي عائلة برومو؛ فإن لم يثبت، فالمسار الأول وحده. ولا يُركَّب تخطيط لكل تصميم برومو.
- rationale: معاذ: نتوسع بزوايا تناسب البرومو بدل ما نلاحق تصاميمه. وخانة واحدة ثابتة الموضع تكسر «البرومو لا ينتهي» بإحداثيات واحدة تغطي كل التصاميم، بدل تخطيط لكل واحد. والتفكير الأدق يؤجَّل لوقت التوسّع.
- note: يؤكد D-112 و D-116 (الموديل يجيب صورة ما لا يركّبه المحرك) ولا يعدّلهما. والعائق العملي في البرومو ليس التصميم بل البيانات: زاوية «أي برومو؟» مسجّلة blocked لانعدامها، فأي عائلة برومو تبدأ من دور Data. وملاحظة على التنفيذ: مزوّدو اكتشاف الصور في المحرك (Wikidata · Wikimedia Commons · Brave) موسوعيون ولا يحملون فن بطاقات FUT، فيُتوقع ضعف العائد من مسار الاكتشاف على البرومو تحديدًا — يُختبر على عشر بطاقات قبل الاعتماد عليه، والبديل أن تجمع Data صور البرومو مرة واحدة كما جمعت الطبقات.

---


### D-121 · شفرات الغش تُكتب باليد، والإجابة هي الشفرة نفسها

- date: 2026-12-04
- provenance: owner, chat
- applies: world=video-games; scope=*; mechanic=*; family=cheat-codes
- type: hard-rule
- status: active
- enforced: none yet (العائلة ما زالت active/retrieve في كتالوج GTA)
- decision: عائلة شفرات الغش لا يولّدها المحرك. لكل سكوب **5–10 أسئلة إجمالًا** تُكتب باليد. **الإجابة هي الشفرة كما يُدخلها اللاعب**: تسلسل الأزرار على اليد (مثل ↑ ↓ ← →) أو الكلمة على PC، والسؤال يحدد المنصة. لا سؤال من نوع «أي شفرة تستدعي هذه المركبة؟» تكون إجابته اسم الشفرة.
- rationale: معاذ: «ماعجبتني الطريقة»، والإجابة يجب أن تكون كلمة السر فعلًا. ودفعة المرحلة على staging (6b12b046…) أخرجت 6 أسئلة شفرات، فيها خطآن: AEZAKMI معناها «لا مطلوبية أبدًا» لا «إزالة النجوم»، وPANZER ليست شفرة San Andreas.
- note: التنفيذ إيقاف cheat-codes في التوليد (pausedReason يشير إلى D-121) وكتابة الأسئلة يدويًا بـakwaan-question-writer من مصدر موثّق لكل منصة.

---

### D-122 · «اسمع الصوت: من أي جزء؟» زاوية صوت للمرحلة في Call of Duty

- date: 2026-12-04
- provenance: owner, chat
- applies: world=video-games; scope=call-of-duty; mechanic=marhala; family=recognize-sound
- type: design
- status: active
- enforced: none yet (recognize-sound موقوفة: لا مصدر صوت ولا مسار صوت في المحرك)
- decision: زاوية صوت جديدة في المرحلة: يسمع اللاعب مقطعًا قصيرًا، صوت إعلان killstreak أو صوت المعلق/الـannouncer، ويجيب **من أي جزء من Call of Duty** هو. الإجابة اسم الجزء، لا اسم الـkillstreak. الزاوية للمرحلة فقط، لا القنبلة.
- rationale: معاذ: «اسمع الصوت، هذا من أي جزء». صوت الإعلان ينطق اسم الـkillstreak («UAV online»)، فسؤال «وش اسم الـkillstreak» يكشف إجابته. أما السؤال عن الجزء فلا يكشفها، والفرق بين الأجزاء مسموع (المعلق، الإعلانات، لهجة الفريق).
- note: يحتاج مصدر صوت أصليًا ومسار صوت في المحرك قبل التوليد. يُضاف المقطع إلى زوايا recognize-sound عند فتحها.

---

### D-123 · المرحلة تُجاب باختيار من خيارات، لا بكتابة الإجابة

- date: 2026-12-04
- provenance: owner, chat
- applies: world=*; scope=*; mechanic=marhala; family=*
- type: hard-rule
- status: active
- enforced: none yet (conflict: المحرك ما زال يولّد المرحلة `match` في `generation-specification.ts`، ولا أحد يعرف إن كانت واجهة اللعب تعرضها خيارات)
- decision: تحدي المرحلة صار فيه اختيارات: اللاعب يختار الإجابة من **4 خيارات** بدل ما يكتبها، وفيها إجابة صحيحة واحدة و3 مشتتات **قريبة من الإجابة**. الأسئلة المنشورة سابقًا تُعدَّل وتُضاف لها الخيارات.
- rationale: معاذ: «تحدي المرحلة صار فيه اختيارات بدال مايكون ماتش». «قرار جديد دوبني قررته». «اول شي نعدل الاسئلة اللي انتشرت ونضيف لها خيارات قريبه من الاجابه، والخيارات تكون ٤».
- note: التطبيق يحتاج تعديل المحرك (answer mode المرحلة وعقد التوليد والمشتتات)، ودعم الواجهة، وتحويل الأسئلة المنشورة (كلها match اليوم).

---

### D-124 · الإجابة تُكتب بالصيغة اللي يعرفها اللاعبون: بالإنجليزي إذا معروفة بالإنجليزي، بدون ترجمة

- date: 2026-12-05
- provenance: owner, chat
- applies: world=*; scope=*; mechanic=*; family=*
- type: hard-rule
- status: active
- enforced: none yet (human)
- decision: الإجابة الصحيحة والخيارات تُكتب بالاسم اللي يعرفه اللاعبون. إذا الاسم معروف بالإنجليزي، يُكتب بالإنجليزي كما هو، وما يُترجم (Future Stars، لا «أبطال المستقبل»). إذا الاسم معروف بالعربي أيضًا، يُكتب بالعربي (FUT Champions تصير «فوت شامبيونز»).
- rationale: معاذ: «اذا الاجابه معروفه بالانقليزي نكتبها بالانقليزي بدون ترجمة، يعني مثلًا حدث في فيفا اسمه future stars ماينفع نترجمه ويصير ابطال المستقبل لانه معروف بالانقليزي، بس مثلًا زي fut champion معروف بالعربي كمان فوت شامبيونز ف عادي نكتبه بالعربي». جاء في سياق تحويل أسئلة المرحلة إلى خيارات (D-123).
- note: في تحويل أسئلة المرحلة المنشورة، الخيار الصحيح يأخذ الصيغة المعروفة من الإجابات المقبولة، والمشتتات تُكتب بنفس اللغة حتى ما تفضح اللغة الإجابة الصحيحة.

---

### D-125 · خيارات بطاقات FC في المرحلة: اسم اللاعب اللاتيني كما هو مكتوب على البطاقة

- date: 2026-12-05
- provenance: owner, chat
- applies: world=video-games; scope=fifa; mechanic=marhala; family=*
- type: hard-rule
- status: active
- enforced: engine (`identityChoices` في `fc-card-question.service.ts`)
- decision: في أسئلة بطاقات FC بالمرحلة، الخيارات الأربعة تُكتب باسم اللاعب اللاتيني كما هو مكتوب على البطاقة، لا بالعربي. الاسم القصير اللي يشترك فيه أكثر من لاعب يُكتب كاملًا.
- rationale: معاذ اختار «Latin as on card» لما خُيّر بين العربي واللاتيني لأسماء اللاعبين في الخيارات.
- note: تطبيق لـD-124 على بطاقات FC.

---

### D-126 · صياغة ماينكرافت بكلام القيمرز، لا ترجمة حرفية

- date: 2026-12-05
- provenance: owner, review of the Minecraft batches on staging (via the coordinating session)
- applies: world=video-games; scope=minecraft; mechanic=*; family=*
- type: hard-rule
- status: active
- enforced: catalog prose (`minecraft/KNOWLEDGE.md`, every active family); human
- decision: كل أسئلة ماينكرافت تُكتب بلهجة سعودية طبيعية بالطريقة اللي يتكلم فيها اللاعبون، لا ترجمة حرفية من الإنجليزي. والمصطلحات اللي يقولها اللاعبون بالإنجليزي تبقى بالإنجليزي (Crafting، Mob، Furnace، Drop، Biome…). أسماء البلوكات والأدوات والموبات بالإنجليزي حسب D-124.
- rationale: معاذ رفض «وش الغنيمة المميزة اللي يسقط من هذا الموب؟» لأنها ترجمة حرفية؛ اللاعب يقول «وش يطيح هذا الموب؟». ورفض الأسماء المترجمة مثل «قضيب البليز»: «الترجمة ما تضبط».
- note: يطبّق D-001 وD-124 على ماينكرافت ولا يعدّلهما. القبول العادل (D-102) يسمح بكتابة الاسم الإنجليزي بحروف عربية («بليز رود») كإجابة مقبولة، لا بالترجمة.

---

### D-127 · سؤال التصنيع: شبكة Crafting يرسمها المحرك وفيها خانة ناقصة

- date: 2026-12-05
- provenance: owner, review of the Minecraft batches on staging (via the coordinating session)
- applies: world=video-games; scope=minecraft; mechanic=*; family=crafting-grid
- type: hard-rule
- status: active
- enforced: engine composer (`minecraft-crafting` in content-engine) + dataset `content-sources/video-games/minecraft/crafting-recipes.json`; human
- decision: لا يُسأل «وش الناتج من هذا الترتيب؟». المحرك يرسم شبكة Crafting 3×3 بوصفة حقيقية وخانة الناتج ظاهرة، **ومكوّن واحد ناقص**، واللاعب يحدد المكوّن الناقص (Enchanting Table بلا Book، أو Bow ناقصه Stick). والخانة الناقصة لازم ما يناسبها إلا عنصر واحد: لا خانة تقبل بدائل (Coal/Charcoal، أنواع الخشب)، ولا وصفة ثانية لنفس الناتج تقبل عنصرًا آخر، ولا يكون الترتيب بدون الخانة وصفة صحيحة بحد ذاته.
- rationale: معاذ: صور الوصفات الجاهزة تكشف الناتج، و«وش الناتج» سؤال ضعيف. اختار بناء رسّام للشبكة على نمط مركّب بطاقات FC (D-116: المحرك يركّب الوسيط حيث يستطيع).
- note: الوصفات من بيانات اللعبة (misode/mcmeta، Java 26.3) والأيقونات من minecraft.wiki (Invicon). الحقوق مسؤولية المالك.
- amendment: 2026-12-05 (owner, review of the grids in admin) — نص السؤال ثابت لكل شبكة: «كمّل الوصفة: وش الشي الناقص؟». لا يُستعمل كلام الموديل لهذي الخانة، ولا يُذكر اسم الناتج في النص لأن الصورة تعرضه. معاذ عن شبكة الـRepeater: «الريبيتر ممتاز ونخلي طريقة السؤال كذا»، بعد ما شاف شبكات حملت أسماء نواتج غلط (Spyglass على شبكة Note Block، وCake على Spyglass). ولا تُسأل خانة يشارك اسم عنصرها كلمةً من اسم الناتج أو يقع داخله (Iron Ingot في Iron Pickaxe، Book في Bookshelf). enforced: `CRAFTING_PROMPT` و`askableCells` في `minecraft-crafting.ts`.

---

### D-128 · غنائم الموبات: فقط موب له Drop مميز واحد

- date: 2026-12-05
- provenance: owner, review of the Minecraft batches on staging (via the coordinating session)
- applies: world=video-games; scope=minecraft; mechanic=*; family=mob-drops
- type: hard-rule
- status: active
- enforced: catalog prose (`mob-drops` in `minecraft/KNOWLEDGE.md`); human
- decision: عائلة غنائم الموبات تستعمل فقط الموبات اللي لها Drop مميز واحد (Blaze → Blaze Rod). الموب اللي يطيح أكثر من شي معروف مستبعد: Cow (Leather + Raw Beef)، Chicken (Feather + Raw Chicken)، وأمثالها.
- rationale: معاذ رفض أسئلة فيها موب يطيح أكثر من شي، لأن السؤال يقبل أكثر من جواب صحيح.

---

### D-129 · مين أقرب بالصوت (voice-mimic): تقليد صوتي متزامن في كل العوالم

- date: 2026-12-06
- provenance: owner, chat (Closest `voice-mimic` feature design approval)
- applies: world=*; scope=*; mechanic=closest; family=*
- type: hard-rule
- status: active
- enforced: `ContentItemCompatibilityPolicy` (`CLOSEST_VOICE_*`), `MatchContentSelector` (`maxMatchingItems`), `ClosestChallengeLauncher`, Closest gameplay runtime
- decision: وضع «تقليد الصوت» (`voice-mimic`) مفعّل داخل تحدي «مين أقرب» في كل العوالم، ويُعد استثناءً صريحًا من قاعدة السلايدر فقط (D-050) إلى جانب «تذكّر اللون» (`colour-hue`). يشتغل مقطع صوتي مرجعي، ويسجّل اللاعب المكلّف (الكابتن/صاحب الدور) في كل فريق **بالتزامن** خلال **20 ثانية** وبحد أقصى **2 محاولات** (مدة التسجيل `maxRecordSeconds` بين 3 و10 ثوانٍ، افتراضيًا 8). النطاق ثابت `0..100` و`correctValue: 100` والأقرب إلى 100 يفوز. نوع المقطع `clipKind` يحدد التقييم: في `'speech'` الوزن 60% للنبرة والأداء و40% للكلمات (`targetTranscript` اختياري)، وفي `'sound-effect'` الوزن 100% للنبرة والطاقة والإيقاع. **الحد الأقصى 1 سؤال `voice-mimic` فقط من أصل 3 أسئلة** في تحدي «مين أقرب» الواحد. التسجيلات الصوتية مؤقتة (ephemeral) ولا تُحفظ دائمًا، ويُقيَّم الأداء عبر `OPENROUTER_API_KEY` ثم `GEMINI_API_KEY` مع fallback تحليلي (DSP).
- rationale: تنويع حيّ وممتع في «مين أقرب» يعمل عبر كل العوالم مع الحفاظ على هوية السلايدر كأصل للتحدي عبر سقف سؤال صوتي واحد لكل جولة من 3 أسئلة.
- note: استثناء صريح لـD-050 إلى جانب `colour-hue`، ولا يلغي D-050 لأسئلة التقدير الرقمي. يشترط إرفاق وسائط صوتية مرجعية صالحة (`media.type = 'audio'`).

---

### D-130 · أوفرواتش: القدرة تُسمَع ويُسأل عن صاحبها، والـvoice line تُكتب ويُسأل من القائل

- date: 2026-12-06
- provenance: owner, chat (review of an Overwatch bomb batch)
- applies: world=video-games; scope=overwatch; mechanic=marhala,bomb; family=recognize-sound,who-said-it,visual-recognition
- type: design
- status: active
- enforced: catalog prose (`overwatch/KNOWLEDGE.md`: visual-recognition وrecognize-sound وwho-said-it)؛ `video-games-family-catalog.spec.ts`؛ بحث الصوت في الويكي (`FandomWikiDiscoveryProvider.searchAudioOnWiki`، `CandidateMediaEnrichmentService.offerAudio`)؛ human (المراجع يختار المقطع ويعتمده)
- decision: (1) ما نسأل «وش اسم هذي القدرة» من صورة. القدرة تُعرض **صوتًا** (مثل صوت قنبلة D.Va)، والسؤال «الألتمت هذا لأي بطل؟»، والإجابة اسم البطل. (2) عائلة جديدة «من القائل؟»: جملة بطل (voice line) مكتوبة بالنص حرفيًا كما في اللعبة، والسؤال من القائل. نبدأ بجمل الرسبن (أول ما يرسبن البطل) عشان ما تكون صعبة جدًا. (3) السؤالان للمرحلة فقط، بأربع خيارات (D-123). القنبلة تبقى صورة بس (§23.4)، فـvisual-recognition في القنبلة صارت عن البطل (هويته أو معلومة ثابتة عنه مثل دولته)، لا عن اسم القدرة.
- rationale: معاذ: «اسئلة وش اسم هذي القدرة ابغاها ماتبحث عن صورة، تبحث عن صوتية لان غالبًا الصور بيكون فيها اسم القدرة، وبدال مانسأل وش اسم القدرة نسأل القدرة هذي لأي شخصيه». «ممكن نجيب فويس لاين لشخصيه بس يكون مكتوب بالنص ونسأل من القائل». «نختار في البدايه صوتيات الشخصيات اول ماترسبن عشان ماتكون جدًا صعبه». لما خُيّر بين المرحلة بس والقنبلة والمرحلة، اختار المرحلة بس.
- note: المحرك ما يدوّر على صوت؛ يكتب أي مقطع مطلوب (audioSubject/audioCue) والمراجع يرفع الـMP3 من صفحة المراجعة. **تحديث 2026-12-06 (معاذ: «Build audio search»):** المحرك صار يدوّر على المقطع في ويكي السكوب (`pictureSubject.fandomWiki`) ويعرض الأصوات على خانة الصوت، والمراجع يسمعها ويضغط «استخدم هذا الصوت». المتصفح هو اللي يجيب الملف ويحوّله WAV ويرفعه، لأن Fandom يحجب Render. عن باقي دفعة القنبلة قال معاذ: «باقي الدفعه الاسئلة ممتازه».

### D-131 · مارفل رايفلز: نفس عائلات الصوت حق أوفرواتش (D-130)

- date: 2026-12-06
- provenance: owner, chat
- applies: world=video-games; scope=marvel-rivals; mechanic=marhala; family=recognize-sound,who-said-it
- type: design
- status: active
- enforced: catalog prose (`marvel-rivals/KNOWLEDGE.md`: recognize-sound وwho-said-it و`pictureSubject.fandomWiki: "marvelrivals"`)؛ `video-games-family-catalog.spec.ts`؛ بحث الصوت في الويكي (`FandomWikiDiscoveryProvider.searchAudioOnWiki`)؛ human (المراجع يختار المقطع ويعتمده)
- decision: مارفل رايفلز تاخذ عائلتي D-130 كما هي: (1) `recognize-sound` مفتوحة للمرحلة: نسمع صرخة الألتمت ونسأل «الألتمت هذا لأي بطل؟»، والإجابة اسم البطل بالإنجليزي (D-124). (2) `who-said-it` جديدة للمرحلة: جملة اختيار البطل أو بداية الماتش مكتوبة حرفيًا، والسؤال من القائل. القنبلة ما تاخذ صوت ولا جملة (§23.4).
- rationale: معاذ: «مارفل رايفلز ماسوينا لها نفس العائلة حق صوت الالتمت؟»، ولما انعرضت عليه التعديلات (تشغيل اعرف الصوت، عائلة من القائل، ربط الويكي) قال: سوّها.
- note: ويكي اللعبة `marvelrivals.fandom.com` فيه ملف صرخة ألتمت لكل بطل تقريبًا (69 ملف وقت الفحص 2026-12-06) باسم «<Hero> - Ultimate Self and Enemy.ogg»، فـaudioSubject يُكتب بهالصيغة. بعض الأبطال اسمهم في الويكي مختلف: «Hulk Hero»، «CD Cloak»، «CD Dagger». البحث بهالصيغة يجيب الملف الصحيح أول نتيجة.

---

### D-132 · مارفل رايفلز: عائلتان نصيتان لاقرأ خصمك

- date: 2026-12-06
- provenance: owner, chat
- applies: world=video-games; scope=marvel-rivals; mechanic=read-your-opponent; family=wrong-role,ultimate-owner
- type: design
- status: active
- enforced: catalog prose (`marvel-rivals/KNOWLEDGE.md`)؛ `video-games-family-catalog.spec.ts`؛ human (المراجع)
- decision: اقرأ خصمك في مارفل رايفلز تاخذ عائلتين نصيتين بلا وسيط: (1) `wrong-role` «الدور الغلط»: أربعة أبطال، ثلاثة من دور واحد (Vanguard / Duelist / Strategist) وواحد لا، والسؤال مين الدخيل أو مين صاحب الدور. (2) `ultimate-owner` «الألتمت لمين؟»: اسم ألتمت أو قدرة كما في اللعبة، أو وصف قصير للألتمت، والسؤال لمين؛ وفرع «القدرة الدخيلة». الأسماء بالإنجليزي (D-124)، والأدوار والأسماء تُتحقق من ويكي اللعبة (D-006)، ولا اسم قدرة فيه اسم البطل.
- rationale: دفعة اقرأ خصمك في الإنتاج (`6b15a8aaa5c86bd1e51b781e`) فشلت لأن كل عوائل السكوب موقوفة لهالتحدي، والعائلة الوحيدة المصممة له («البطل من دليلين») تحتاج صورتين مرفوعة. انعرضت العائلتان على معاذ وقال: «Both families».
- note: انرفضت أثناء التصميم: أرقام الصحة والضرر (السكوب يستثنيها)، «متى نزل البطل» (حفظ تواريخ)، أسماء الأبطال الحقيقية (معلومة كوميكس مو لعبة)، وTeam-Up (موقوفة وتتغير كل Season).

---

### D-133 · فالورانت وماينكرافت: «اعرف الصوت» تنفتح للمرحلة من ويكي Fandom

- date: 2026-12-06
- provenance: owner, chat («اول شي نبدأ في تفعيل العوائل اللي تحتاج صوتيات»)
- applies: world=video-games; scope=valorant,minecraft; mechanic=marhala; family=recognize-sound
- type: design
- status: active
- enforced: catalog prose + `pictureSubject.fandomWiki` (`valorant/KNOWLEDGE.md`, `minecraft/KNOWLEDGE.md`)؛ `video-games-family-catalog.spec.ts`؛ فحص الصوت (`MediaAudioCheckService`)؛ human (المراجع)
- decision: `recognize-sound` تصير active للمرحلة بنفس طريقة أوفرواتش (D-130): المحرك يدوّر على المقطع في ويكي Fandom حق السكوب ويعرضه على المراجع. **فالورانت:** جملة الألتمت اللي يسمعها الخصم، والسؤال «الألتمت هذا لأي عميل؟»؛ ملفات الويكي «<Agent>UltEnemyCast.mp3» (29 عميل). **ماينكرافت:** صوت موب، والسؤال «الصوت هذا لأي موب؟»؛ ملفات الويكي «<Mob> idle1.ogg» وأخواتها. الإجابة بالإنجليزي (D-124).
- rationale: فحص الويكيات بتاريخ 2026-12-06: فالورانت فيها أكثر من 15 ألف ملف صوت مرتبة بالاسم، وماينكرافت فيها أصوات كل الموبات. باقي السكوبات ما تكفي: كول أوف ديوتي حوالي 40 إعلان killstreak من ثلاثة أجزاء بس، قود أوف وور 15 ملف بالويكي كله، وGTA مقطع لكل شخصية بس نصه مجهول فيرفضه فحص الصوت. هذي تبقى موقوفة وسبب الإيقاف مكتوب في الكتالوج.
- note: ريزدنت إيفل ما فيها أصوات وحوش في الويكي (فرع «صوت الوحش» في unknown-monster يبقى موقوف). أول دفعة مرحلة على staging هي اللي تحكم.

---

### D-134 · مين أقرب موحّد في كل العوالم: أربعة أنواع، وكل سكوب ياخذ اللي يركب عليه

- date: 2026-12-06
- provenance: owner, chat («نضيف قرار التوحيد الجديد في كل تحديات مين اقرب نضيف ٤ انواع … هذي ثابته بتكون في كل العوالم ولو في سكوب ماتضبط عليه وحده منهم عادي مو لازم نحشرها غصب»؛ ثم «Approve the map»)
- applies: world=*; scope=*; mechanic=closest; family=*
- type: hard-rule
- status: active
- enforced: catalog (`order-position` / `colour-recall` / `voice-mimic` بـ`closestSliderMode`)؛ `video-games-family-catalog.spec.ts` (`CLOSEST_MODES`)؛ parity specs لكرة القدم؛ `ContentItemCompatibilityPolicy` و`MatchContentSelector` (سقف voice-mimic من D-129)
- decision: تحدي «مين أقرب» في كل عالم يتكوّن من أربعة أنواع ثابتة: **(1) الأقرب عدديًا** (`numeric-range` / `numeric-references`)، **(2) بين مرساتين** (`between-anchors`: موضع على خط بين طرفين معروفين بدون أرقام)، **(3) تقليد الصوت** (`voice-mimic`، D-129)، **(4) تذكّر اللون** (`colour-hue`). كل سكوب ياخذ الأنواع اللي تركب عليه بشكل ممتاز بس؛ النوع اللي ما يضبط ما يُحشر. خريطة 2026-12-06 المعتمدة: فيديو قيمز — أوفرواتش ومارفل رايفلز وفالورانت: لون + صوت (العدد موقوف لين يجي dataset)؛ ماينكرافت: عدد + مرساتين + لون + صوت؛ كول أوف ديوتي: عدد + مرساتين؛ GTA وقود أوف وور: عدد + مرساتين + لون؛ ريزدنت إيفل: مرساتين + لون؛ فيفا: عدد + مرساتين + لون. كرة القدم (السكوبات التسعة): عدد + مرساتين + لون القميص أو الشعار، وتقليد الصوت (تعليق مشهور) موقوف لين يصير فيه مصدر صوت. الأنمي فيه الأربعة من قبل. الألغاز ما تتغيّر (اللون والعدد موجودين، والصوت ما يناسب).
- rationale: توحيد تجربة مين أقرب بين العوالم وتنويع الجولة الواحدة، بدون إجبار نوع على سكوب ما يناسبه.
- note: الصوت لتقليد الصوت يجي من ويكي Fandom حق السكوب (D-130). اللون يجي من صورة يجيبها المحرك ويقيس درجتها. العوالم اللي ما لها كتالوج بعد تاخذ القاعدة لما تنبني عوائلها. أول دفعة مين أقرب على staging لكل سكوب هي اللي تحكم على العائلات الجديدة.

---

### D-135 · قصّ الأثر (عالم الحيوانات، التحدي الخاص): قواعد الجولة وأعمدة الأدلة والقائمة الأولى

- date: 2026-12-11
- provenance: owner, chat (اعتمد قيد الـledger كما عُرض عليه: «اعتمدها»؛ وقبله «اعتمد التوصيات» و«اعتمد الـ 27»)؛ التصميم في `docs/design/QASSA_ATHAR_CHALLENGE.md`
- applies: world=animals; scope=*; mechanic=qassa-athar; family=*
- type: hard-rule
- status: superseded
- enforced: `qassa-athar-clues.ts` (`validateQassaAtharDataset`، سلّم النقاط، حد التخمينات)؛ `qassa-athar-dataset.ts` + `qassa-athar-dataset.spec.ts` (العدد وأزواج التطابق)؛ human (اختيار الحيوانات)
- decision: 8 تخمينات كحد أقصى في الجولة. النقاط: 1–3 = 3، 4–6 = 2، 7–8 = 1. كل حيوان له قيمة رئيسية واحدة لكل عمود، والغامض يُستبعد، ولا يوجد عمود قارة. اللعبة في السؤال وليست في البورد. الأكل ثلاث قيم (لاحم، عاشب، قارت). البيئة سبع قيم (سافانا، صحراء، غابة، جبال، قطبي، بحر، مياه عذبة). الحجم أربع فئات بحدود 10 و100 و1000 كجم. القائمة الأولى 27 حيوان (2026-12-11).
- rationale: الجدول ما يشتغل إلا إذا كل خانة لها جواب واحد واضح، فالحيوان اللي يعيش في أكثر من بيئة أو يقع وزنه على حد فئتين يطلع دليل يختلف عليه اللاعبون.
- note: ثلاثة أزواج في القائمة متطابقة في الأعمدة الخمسة ومقبولة (قط الرمال وقنفذ الصحراء، التونة وقرش النمر، قرش الحوت والمانتا). 11 حيوان مبني على مصدر واحد في عمود واحد على الأقل. إضافة حيوان أو تغيير قيمة قرار محتوى للمالك.
- superseded-by: D-136

---

### D-136 · قصّ الأثر: الأعمدة من الداتا، الوزن رقم، والتطابق خطأ، والمخفي من السكوبات المختارة

- date: 2026-12-11
- provenance: owner, chat (اعتمد التعديل رقم 1 ثم قال «طبّقه»)؛ النص في `docs/design/QASSA_ATHAR_AMENDMENT_1_COLUMNS.md`
- applies: world=animals; scope=*; mechanic=qassa-athar; family=*
- type: hard-rule
- status: active
- supersedes: D-135
- enforced: `qassa-athar-clues.ts` (`validateQassaAtharDataset`: 3 إلى 7 أعمدة، نوع القيمة، سكوب واحد لكل حيوان، ورفض التطابق)؛ `qassa-athar-dataset.ts` (الأعمدة المعلنة)؛ `QassaAtharChallengeLauncher` و`drawQassaAtharSecrets` (المخفي من السكوبات المختارة)؛ human (اختيار الحيوانات وقيمها)
- decision: 8 تخمينات كحد أقصى في الجولة. النقاط: 1–3 = 3، 4–6 = 2، 7–8 = 1. اللعبة في السؤال وليست في البورد. الأعمدة تُعلَن في القائمة نفسها وتبقى ثابتة طول المباراة وفي كل السكوبات، بحد أقصى 7. أعمدة البداية: الفئة، الأكل (لاحم، عاشب، قارت)، البيئة (سافانا، صحراء، غابة، جبال، قطبي، بحر، مياه عذبة)، الوزن بالكيلو كرقم، وعدد الأرجل. فئات الحجم الأربع ملغاة. كل حيوان له قيمة واحدة لكل عمود وسكوب واحد، ولا يوجد عمود قارة. ممنوع حيوانان بنفس القيم في كل الأعمدة. الحيوان المخفي يُسحب من السكوبات المختارة للمباراة فقط، والتخمين من قائمة العالم كلها.
- rationale: بالأعمدة الخمسة القديمة الفيل والزرافة ووحيد القرن وفرس النهر كلهم «ثدييات، عاشب، سافانا، ضخم، 4»، فتخمين واحد منهم والثاني مخفي يعطي خمس ✓ وهو غلط، والجدول ما يبقى فيه دليل.
- note: الرقم يطابق فقط إذا تساوى بالضبط. قائمة الـ27 الأولى (D-135) أُفرغت لأنها بلا وزن وبلا سكوب وفيها ثلاثة أزواج متطابقة؛ الحيوانات ترجع بوزن له مصدر وسكوب واحد. مفتوح: توزيع الجولات الثلاث على السكوبات، وهامش للأرقام بدل التساوي، وإعادة ضبط حد الثمانية بعد تجربة لعب.
- note (2026-12-11، قرار معاذ): الاسم المعروض للتحدي صار «خمّن المخفي» بدل «قصّ الأثر»، عشان يكون واضح وصريح مثل باقي أسماء التحديات. المفتاح الداخلي `qassa-athar` ما تغيّر.
- note (2026-12-12، D-138): الحيوانات صارت محتوى منشور بدل قائمة في الكود، فـ«human (اختيار الحيوانات وقيمها)» في `enforced` صار: المحرك يقترح، التحقق والمراجعة يوافقان. والأعمدة صارت عقدًا في الكود (`qassa-athar-columns.ts`)، فتغيير عمود يحتاج release وليس تعديل داتا. باقي القرار كما هو.

### D-137 · وصفات Resident Evil: صورة دمج يرسمها المحرك، والمخفي مكوّن أو الناتج

- date: 2026-12-11
- provenance: owner, review of the recipe compositor design and samples (session feat-recipe-image-compositor)
- applies: world=video-games; scope=resident-evil; mechanic=*; family=survival-recipes (variants missing-ingredient, ingredients)
- type: hard-rule
- status: active
- enforced: recipe compositor (`recipe-combine.ts`, `RecipeQuestionService`, layout `combine-row`) + dataset `content-sources/video-games/resident-evil/recipes.json`; human
- decision: المحرك يرسم وصفة دمج حقيقية (عنصر + عنصر ← ناتج) على لوحة داكنة مكتوب فوقها اسم الجزء، ويخفي خانة واحدة: مكوّن («كمّل الوصفة: وش الشي الناقص؟») أو الناتج («وش يطلع لك لو دمجتهم؟»). النص ثابت ولا يكتبه الموديل. الخانة المخفية ما يناسبها إلا عنصر واحد، ولا يكشفها اسم الناتج ولا صورته، وكل عنصر في الوصفة له صورة وإلا ما تُستعمل. البداية بـResident Evil 2 (2019)، والصور من Evil Resource.
- rationale: معاذ وافق على التصميم وشكل الصورة ومصدر الصور («موافق، ابدأ»)، ثم على صيغة سؤال الناتج المخفي («اعتمدها»).
- note: الوصفات متحقق منها من صفحات Evil Resource، والبارود كذلك من ملف «Uses of Gunpowder» داخل اللعبة. حقوق الصور غير معروفة (D-012). خلطات الأعشاب مستبعدة لأن صورتها واسمها يكشفان مكوّناتها. في المرحلة (D-123) الخيارات الأربعة يختارها المحرك من نفس الوصفات، والأقرب أولًا. وصفة الـDetonator مستبعدة من المرحلة فقط (`notFor: ["marhala"]`) لأنها الناتج الوحيد اللي مو ذخيرة وخياراتها تفضحها، وتبقى في باقي التحديات: معاذ بعد العينات «Leave Detonator out» (2026-12-11).

---

### D-138 · خمّن المخفي: الحيوانات محتوى منشور، والمحرك يقترح والمراجعة توافق

- date: 2026-12-12
- provenance: owner, chat (رفض المحتوى الثابت في الكود: إضافة حيوان ما تحتاج release؛ ثم وافق على التصميم والاختيارات المقترحة: «نعم، ابدأ»)
- applies: world=animals; scope=*; mechanic=qassa-athar; family=*
- type: hard-rule
- status: active
- enforced: `qassa-athar-content.ts` (`qassaAtharPayloadProblems`، `qassaAtharConflicts`، `buildQassaAtharDataset`)؛ `ContentItemCompatibilityPolicy` (قيم الحيوان قبل READY)؛ `ContentItemService` (رفض التوأم والاسم المكرر عند النشر)؛ `QassaAtharChallengeLauncher` (يقرأ المنشور ويثبّته طول المباراة)؛ المحرك والمراجعة (اقتراح الحيوانات وقيمها والتحقق منها)
- decision: كل حيوان عنصر محتوى واحد في سكوبه: الاسم، والأسماء البديلة كإجابات مقبولة، وقيمة واحدة لكل عمود من أعمدة D-136، ومصدر لكل قيمة. المحرك يقترح الحيوانات، والتحقق يفحص كل قيمة، والمراجعة توافق، والنشر لكل سكوب. إضافة حيوان ما تحتاج كود. الأعمدة عقد في الكود، وتغييرها release. اللعبة تقرأ حيوانات العالم المنشورة كلها وتثبّتها طول المباراة؛ التخمين من العالم كله والمخفي من السكوبات المختارة، ويُفضَّل اللي ما شافه الحساب قبل. الحيوان التوأم في كل الأعمدة، أو اللي اسمه اسم حيوان ثاني، يُرفض عند النشر.
- rationale: معاذ ما يبغى محتوى ثابت في الكود؛ الحيوان مثل أي سؤال: يُكتب ويُراجع ويُنشر بدون إصدار.
- note: نُقل 52 حيوانًا من القائمة القديمة للسكوبات الأربعة الحية (wild 18، birds 15، desert 10، marine 9) كعناصر منشورة. الـ25 الباقية (`jungle` 13 و`venomous` 12) مؤجلة لين يتقرر مستقبل السكوبين، لأن العنصر يحتاج سكوب. الأرقام المقترحة في `docs/content/scopes/animals/LEDGER_PROPOSED_D137_D138.md` و`LEDGER_PROPOSED_D139.md` تتغير عند إضافتها.

---

### D-142 · البحر والبادية والطيور: الأسئلة النصية أوسع من قائمة الصور

- date: 2026-12-19
- provenance: owner, chat 2026-12-19 [stated] (وافق على توسيع الحيوانات للأسئلة النصية فقط، بعد ما كانت كل حيوانات السكوب محصورة في قائمة Gate 1)
- applies: world=animals; scope=marine,desert,birds; mechanic=read-your-opponent,closest; family=*
- type: exception
- status: active
- supersedes: none; يوسّع حدود Gate 1 (2026-12-12) للنص فقط، وقوائم الصور و«خمّن المخفي» باقية كما هي
- enforced: `SCOPE.md` للسكوبات الثلاثة + human؛ `animals-scopes-registration.spec.ts` يثبّت قوائم القنبلة كما وافق عليها المالك؛ `animals-researched-banks.spec.ts` يثبّت إن العوائل الجديدة نص فقط وإن السؤال ما يتكرر بين السكوبات
- decision: الأسئلة النصية («اقرأ خصمك» و«مين أقرب») في `marine` و`desert` و`birds` تقدر تسأل عن حيوان برا قائمة Gate 1، ومنها المستبعد وقتها (الحبار، أبو سيف، سمكة المهرج، المرجان، الوعل، الجربوع، اللقلق، الطنّان)، بشرط اسم عربي واحد شائع وسكوب واحد لكل حيوان. القنبلة بالصور و«خمّن المخفي» تبقى على قوائمها المعتمدة بالضبط. `wild` ما يشمله القرار.
- rationale: القوائم القصيرة خلّت السكوبات الثلاثة أقل السكوبات أسئلة؛ والسبب اللي حصرها (حيوان ينعرف من الصورة) ما ينطبق على سؤال مكتوب فيه اسم الحيوان.
- note: توزيع الحيوانات على السكوبات مكتوب في `SCOPE.md` لكل سكوب.

---

### D-143 · بطاقات FIFA القديمة: أي جزء، وكم كان التقييم

- date: 2026-12-31
- provenance: owner, chat [stated] («ماابغى الاسعار لان فعلًا تتغير بس ابغى مثلًا نحط البطاقه ونسأل هذي اي جزء ، او في جزء فيفا ٢٢ كم كان ريت رونالدو ؟ نحط الصورة ونشيل الريت»)
- applies: world=video-games; scope=fifa; mechanic=closest,read-your-opponent,bomb; family=card-rating,card-edition,card-edition-quick
- type: exception
- status: active
- supersedes: none؛ استثناء من «إصدار واحد» (D-117) لهذي العوائل الثلاث فقط، وعوائل بطاقات FC27 باقية كما هي
- enforced: `fifa-old-cards.spec.ts`؛ `test_build_fifa_old_cards.py`؛ human (الصور)
- decision: تُعرض بطاقة قديمة لأي لاعب مشهور ويُسأل عن جزئها، أو يُشال منها التقييم ويُسأل عنه. بدون أسعار.
- note: وافق المالك في 2026-12-31 على تحميل نحو 12 صورة من FUT.GG للتجربة فقط («إيه، حمّلها»). وفي 2027-01-01 وافق على تنزيل الباقي («نزل كل اللي باقي») وعلى رفع الـ221 صورة. ثم وافق على فتح العوائل الثلاث («إيه، افتحها»). البيانات والمستبعد في `content-sources/video-games/fifa/DATA.md`.

### D-145 · الصورة الناقصة ترجع كاملة بعد الجواب

- date: 2027-01-01
- type: rule
- status: active
- supersedes: none
- enforced: `bomb-gameplay.plugin.spec.ts`؛ `closest-gameplay.plugin.spec.ts`؛ `akwaan-bomb.integration-spec.ts` (الكاملة ما تنرسل قبل الجواب)؛ `bomb-answer-beat.test.tsx`؛ `closest-media.test.tsx`؛ `bomb-page.test.tsx`
- decision: أي بطاقة انشال منها شي (الريت أو اللاعب) تظهر كاملة بمكانها بعد ما ينتهي السؤال: صح، خطأ، تخطي، أو انفجار. في «مين أقرب» والقنبلة و«قنبلة أكوان».
- note: كلام المالك: «خلينا نعرض الشي الناقص مع الكشف بعد ماتتم الاجابه». الصورة الكاملة تنكتب في `wholePicture` بالبنك (`revealMedia` في السؤال)، وفي `reveal` لأسئلة «قنبلة أكوان».

---

### D-144 · بطاقات أحداث FIFA: مين اللاعب، وش اسم الحدث، كم الريت

- date: 2027-01-01
- provenance: owner, chat (شاف 16 سؤال عينة ووافق على الشكل)
- applies: world=video-games; scope=fifa; mechanic=closest,read-your-opponent,bomb; family=event-card-player,event-card-name-quick,event-card-name,event-card-rating
- type: exception
- status: active
- supersedes: none؛ نفس استثناء D-143 من «إصدار واحد» (D-117)
- enforced: `fifa-old-cards.spec.ts`؛ `bomb-deck.spec.ts`؛ human (الصور)
- decision: بطاقات الأحداث مع الذهبية للتنويع. القنبلة: «مين اللاعب؟» بدون صورته واسمه ومكانه يبقى فاضي بدون علامة استفهام، و«وش اسم الحدث؟». اقرأ خصمك: «وش اسم الحدث؟». مين أقرب: «كم ريت هالبطاقة؟». و«كم الريت؟» في «قنبلة أكوان» بس، لأن فيها أربعة خيارات.
- limit: بطاقتين بالكثير لكل لاعب، لأن تكرار اللاعب يبين من أول نظرة إنه نفس السؤال («إيه، طبّقه»، نفس الليلة). صاروا 190 بطاقة لـ132 لاعب.
- note: الريت واسم الحدث من مصدر واحد (FUT.GG)، والمالك عنده خبر. التفصيل في `content-sources/video-games/fifa/DATA.md`.

---

### D-146 · عالم الأفلام: نسأل عن المشهد والشخصية، مو عن الممثل والمدة

- date: 2027-01-02
- provenance: owner, مراجعة سؤال من كل عائلة (منقولة من جلسة المراجعة)
- applies: world=movies; scope=*; mechanic=read-your-opponent,closest,bomb; family=who-said,quote-to-movie,who-did,not-there,odd-movie-out,actor-or-voice,film-length,film-in-drawings,iconic-prop
- type: rule
- status: active
- supersedes: none؛ يوقف `film-length` اللي انفتحت في 2026-12-26
- enforced: `movies-family-catalog.spec.ts`؛ `movies-bomb-quote-banks.spec.ts`؛ `test_family_catalog.py`؛ human (صحة الأسئلة)
- decision: (1) «مين قالها؟» تسمّي الفيلم، وخياراتها كلها شخصيات من نفس الفيلم. (2) «من أي فيلم؟» تنتقل من القنبلة إلى اقرأ خصمك بأربعة أفلام. (3) توقفت «الفيلم بالرسمات» و«مين الممثل أو الصوت؟» و«كم مدته؟»، و«الفيلم الدخيل» إلا في ديزني وبيكسار بصفة وحدة: بيكسار أو لا. (4) عائلتين جديدة في اقرأ خصمك: «مين سوّاها؟» و«مين ما كان موجود؟». (5) الأرقام من داخل القصة بس، في «أرقام من الشاشة». (6) السفينة سؤالها «وش اسم هالسفينة؟».
- limit: في «مين ما كان موجود؟» جواب واحد بس صحيح، والأربعة كلهم متحقق منهم.
- note: «الأغنية بالرسمات» و«كلمات مين؟» في عالم الموسيقى ما تغيّرت.

---

### D-147 · القطها: خمسة مشاهد من الفيلم، من الأصعب للأسهل

- date: 2027-01-02
- provenance: owner, اعتماد شكل السؤال مع مثالين (منقولة من جلسة المراجعة)
- applies: world=movies; scope=*; mechanic=laqatha; family=five-clue-movie-ladder
- type: rule
- status: active
- supersedes: none؛ يحل محل وصف «تفصيلة يعرفها المتابع» وصورة الدليل الرابع والعنوان العربي أول في `WORLD_PLAN.md`
- enforced: `laqatha-films.spec.ts`؛ `laqatha-films-lists.spec.ts`؛ `laqatha-generation.spec.ts`؛ human (المتعة)
- decision: كل دليل شي يصير داخل الفيلم، 8 كلمات أو أقل، بسعودي بسيط، وأسماء الأفلام والشخصيات بالإنجليزي. بدون ممثل ولا مخرج ولا سنة ولا إيرادات ولا جوائز، وبدون الاسم ولا كلمة تكشفه، وبدون حرق النهاية. أغلب الناس يعرفونه عند الدليل الثالث أو الرابع، والخامس شبه واضح. نص بس، وكل دليل له مصدر.
- limit: الفيلم ينسأل مرة وحدة في عالم الأفلام، وما ينسأل في القطها إذا القنبلة تسأل عن اسمه في نفس السكوب.
- note: جزء من سلسلة له جوابه: اسمه أو السلسلة مع رقمه. «Harry Potter» لحالها ما تنحسب.

---

## Open questions for the owner

Collected by `python3 decisions.py --status open,conflict`. As of v2 (2026-12-03): none open. Decisions whose enforcement lags the repo are listed in `ai/content-skills/FOLLOW_UPS.md`.
