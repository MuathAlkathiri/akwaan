# The engine learns the owner's taste

Status: direction approved by the owner on 2026-12-26 («إيه، ابدأ»). Build starts after session `new-families` has opened its PRs, from the newest `origin/staging`, as one PR to `staging`, unmerged.

## Today (production, read 2026-12-26)

- `owner-rejections.ts` shows a batch the newest eight rejections of each family it writes, only for «ممل», «غامض» and «سهل».
- `autopilot-holds.ts` stops a family for automatic batches once it has 10 decisions and under half approved.
- Since 2026-12-16: 255 rejections, of which 115 are «معلومة غلط» and about 93 carry a taste reason. No rejection carries a typed note.
- An approval teaches nothing. `EXEMPLARS` are files written by hand.
- Nothing learned in one family reaches another.
- Songs: a rejection blocks that one track. Pins are shuffled within a fame level.

An approval is a weak signal: many come from accepting a whole page, and in the 2026-12-19 rating the owner found about 3 in 10 of their approved questions not fun. So a plain approval must not be treated as "I love this".

## What changes

### 1. «عجبني» in the review inbox

- One optional tap beside accept: approves the question and marks it as a favourite. Plain accept and accept-all stay exactly as they are and never mark a favourite.
- Stored on the candidate's `reviewDecision` as `favourite: true`. It can be taken back.
- The same publication gate as accept. A favourite never publishes a question that accept would refuse.

### 2. Good examples in the prompt

- New `domain/owner-favourites.ts`, the twin of `owner-rejections.ts`: section «أعجبت صاحب اللعبة: خذ روحها ولا تكررها», at most five a family, newest first, then up to three from other families of the same World and challenge.
- With no favourites for a family, use at most three plain approvals from it, under a weaker heading («قبلها صاحب اللعبة»).
- Read from the inventory load that already happens. No new paid call. Examples also stay in the avoid list, so they are not copied.
- Rejections gain the same reach: up to three taste rejections from other families of the same World and challenge.
- Everything goes in the `batch` part of the prompt, never the cached stable part.

### 3. A taste note per World, which the owner can read and change

- Collection `engine_taste_notes`: `worldKey` (or `all`), `text` (at most 1,200 characters), `updatedBy`, `updatedAt`, and the previous five versions.
- The generator gets the `all` note and the World's note in one section: «ذوق صاحب اللعبة». It is below canonical rules, as operator guidance is, and it is treated as guidance on taste only.
- Admin page «ذوقي»: one card a World with the note, an edit button, and three numbers: accepted, rejected, favourites. Phone first. Arabic.
- First text comes from the owner's own recorded words (below), as a seed in code used until a note is saved. Nothing is written to a database by the PR.
- No automatic rewriting. The page shows families the owner mostly rejects, so the owner decides what to add. A model-written suggestion is a later step with its own cost and yes.

### 4. Songs

- A song's score for ordering comes only from decisions in the library: share of approved songs by the same singer, then the same Scope's approved range of chart days and years. Smoothed, so one rejection does not bury a singer.
- Used in two places: the order of waiting songs in Admin «مكتبة الأغاني», and the order of unused songs in `buildFromPins` within a fame level.
- One song in four stays random, so new singers still appear.
- It never rejects a song by itself. It cannot hear a mood, and the page does not claim it does.

### 5. Automatic rounds

- No change to money, limits or switches. The new sections reach automatic batches because they use the same generator.
- When a cell could go to several families, favourites raise a family's place. It never lifts a stopped family.

## First taste notes

`all`:
> سؤال مباشر بجملة وحدة، من 4 إلى 7 كلمات و9 بالكثير. بدون قصة ولا سيناريو ولا تعليق ولا علامة تعجب. السؤال أو الجواب لازم يكون من العالم نفسه: إذا شلنا العالم وبقى السؤال له معنى، فهو تلبيس ومرفوض. المتعة في الشي اللي نختاره وفي الخيارات الغلط.

`food`:
> بسيط ويناسب العايلة، وفيه لحظة تذكّر أو مفاجأة. اسأل عن الأكل مثل ما ناكله ونطلبه ونشوفه. لا «من أي بلد؟»، ولا نبات أو كيمياء أو إحصائيات.

`world`:
> ثقافة ولهجات وأماكن ولحظات صارت في الدولة نفسها. لا تقدير بحت مثل الأسعار والمسافات ودرجات الحرارة. القنبلة علم وعملة بس. تقليد الصوت بشر يتكلمون بلهجتهم.

`video-games`:
> ثلث من تجربة اللعب، وثلث تذكّر، وثلث للي متعمق في اللعبة.

`music`:
> الأغاني المعروفة في السعودية والترند، واسمها سهل. لا «من أي كرتون؟». أسماء المغنيين الأجانب بالإنجليزي.

`football`:
> أهداف ونهائيات وكرات ذهبية ونجوم. لا قصص غريبة ولا ألقاب أندية.

`movies`:
> أسماء الأفلام الأجنبية وشخصياتها بالإنجليزي. مشاهد وجمل يعرفها الكل.

`puzzles`:
> سهلة الفهم من أول نظرة، وتناسب الكبار. لا رسومات تشبه ألعاب الأطفال.

`animals`:
> أسئلة خفيفة وسريعة. لا أرقام جافة ولا معلومات طويلة.

`anime`: no note yet.

The lines for `football`, `movies`, `puzzles` and `animals` include the coordinating session's reading of the owner's choices. The owner checks all of them on the page.

## Out of scope

Self-approval, changing a published question, model-written notes, audio analysis of songs, the roadmap.

## Done means

- Tests with a stubbed model show: a favourite reaches the prompt of the next batch in its family; a plain accept-all marks no favourite; a note edited in Admin reaches the next batch; a World's note never reaches another World; a prompt with no favourites and no notes keeps today's rejection section unchanged.
- The cached stable part of the prompt is byte-identical before and after for the same cell.
- A failed read of notes or favourites costs a batch its hints, never the batch.
- Notes pass the banned-mentions guard.
- Song ordering is tested with a fixed random source, including the one-in-four share.
- The two Admin screens are checked headless at 375 and 1280 px.
- No paid call and no database write during the work. Estimate, in the report, how many tokens the new sections add to a batch and what that costs.
