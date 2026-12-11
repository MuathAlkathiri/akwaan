# «قصّ الأثر» — Animals World special challenge (design + logic handoff)

> **2026-12-11:** the owner renamed the challenge on screen to «خمّن المخفي». The internal key `qassa-athar` and this file's name are unchanged; «قصّ الأثر» below is the earlier name.

Copy of the project doc `claude/akwaan-animals-qassa-athar-design.md` (claude.ai Project "Akwan"), placed in the repo on 2026-12-11 so a Claude Code session can read it. Mockup source: `docs/design/QASSA_ATHAR_MOCKUP_SOURCE.md` (same folder).

**Status 2026-12-11:** idea, rules and look **approved by Muath** in chat (rules: «اعتمد»; look: «صراحه روعه»; the table-with-all-columns-at-once variant chosen over progressive reveal: «كذا افضل»).

**Not approved / not done yet:** no real animal data (everything in the mockup is illustrative), no ledger entry (draft in §9; add only when Muath confirms), nothing implemented, nothing deployed. Do not deploy or write to production data.

Mockup canvas: https://claude.ai/artifact/UTpvBqPSg8nUzRvucK1Lz6, files under `project/`: `Main.dc.html` (TV, mid-round, 1600×900), `TVReveal.dc.html` (TV, animal revealed, 1600×900), `PhoneGuess.dc.html` (captain phone, 390×844). They are a design canvas (reference for sizes, colours, copy), not code to paste.

**Repo check done 2026-12-11 (grep in `~/akwaan`, branch `feat/board-scope-chips`):** no "Animals World" / «عالم الحيوانات» World, Scope or family exists, and `docs/content/OWNER_CONTENT_DECISIONS.md` has no entry about it (the only "animals" hit is a Bomb-pictures preference, line ~254). So this is a **new World with no recorded decisions**. If the implementing session finds anything that disagrees with this doc, show Muath the conflict; don't pick one.

## 1. The idea in one paragraph

Each round a hidden animal is drawn. Two teams take turns guessing animals from a searchable list. Every guess is revealed publicly as one row in a clue table: five fixed columns (الفئة، الأكل، البيئة، الحجم، الأرجل), each cell says whether that attribute matches the hidden animal (✓ / ✗) and, for size and legs, an arrow if the hidden one is bigger / has more (or smaller / fewer). First team to guess the hidden animal wins the round; fewer guesses = more points. 3 rounds per match. Lineage: Loldle / Pokedle-style "guess by attributes", but two teams, one shared board, and teams learn from the opponent's guesses.

The **question is the game**; the table only reflects guesses. Muath rejected board-centred ideas (e.g. «الكمين» on a 4×4 grid): "the board should only help decide the winner, not be the game." Do not reintroduce a spatial board mechanic.

Columns are **not** progressive. Rows are turns; all five columns of a row are revealed together.

## 2. Approved rules

1. **Max 8 guesses per round** (4 per team, alternating). If nobody finds it, reveal the animal, no points.
2. **Points by the guess number at which the animal is found:** guesses 1–3 → 3 points, 4–6 → 2 points, 7–8 → 1 point. Max 3 points per round.
3. **Each animal has exactly one primary value per column.** An animal enters the list only if every column has a clear single value (Lion = savanna, Camel = desert). Ambiguous animals (wolf, bear, …) are excluded, not special-cased. **No continent column**; habitat (البيئة) replaces it.
4. **Who decides = captain rule (global, Muath 2026-11-25):** if the team chose a captain, only the captain sends the guess; otherwise the deciding player rotates each time. Teammates see the same screen read-only with a line naming who decides (e.g. «القرار عند محمد»). The server already models this for Marhala / Moving XO (`assignedParticipantId`, `isAssignedActor`): mirror it.
5. 3 rounds per match, a new hidden animal each round; **never the same animal twice in a match** (and per ledger D-007, same question never twice).

## 3. Round logic (state machine)

Per round: `status` ∈ `awaiting_guess` → `revealing` → (`won` | `exhausted`).

- Start: draw hidden animal H (server-only). Choose starting team (see Open). `guessNumber = 1`.
- Turn (`awaiting_guess`): the active team has a turn timer (**assumed 60 s**, same spirit as D-062; tell Muath). The assigned player submits `animalId`.
- Server validates: animal exists in the round's list, **not already guessed in this round by either team**, submitter is the assigned actor, turn is live. Reject otherwise (no state change).
- On accept: compute feedback row (§4), append `{guessNumber, teamId, animalId, feedback}`, move to `revealing` (short reveal beat on TV), then:
  - if `animalId == H` → `won`, winner = guessing team, points by §2.2, add to match score.
  - else if `guessNumber == 8` → `exhausted`, reveal H, no points.
  - else `guessNumber++`, switch active team, back to `awaiting_guess`.
- **Timeout:** the turn is skipped (no animal added), **it consumes the guess number** (keeps the 8-guess bound, prevents stalling), turn passes. Table shows an empty «انتهى الوقت» row. *(assumed, confirm with Muath)*
- Disconnection of the deciding player: fall back per the existing rotation mechanism used by other challenges; do not invent a new one.
- Reveal screen (`won`): gold sticker with the animal, winner team, points, guesses used; button to continue to the next round (or back to the board after round 3). `exhausted`: same card, neutral wording, no winner.

**Security:** the hidden animal's id/name must never be in any projection sent to TV or phones before reveal. Feedback rows are computed server-side.

## 4. Feedback computation

Animal record (per list entry): `{id, nameAr, class, diet, habitat, sizeBand, legs}`.

- Categorical columns (`class`, `diet`, `habitat`): equal → ✓ (match), else ✗.
- Ordered columns `sizeBand` (ordered bands) and `legs` (number): equal → ✓; guess < hidden → ↑ ("hidden is bigger / has more"); guess > hidden → ↓ ("hidden is smaller / has fewer"). ↑/↓ cells are **not matches** and are drawn in the wrong colour.
- The mockup's size labels (صغير / متوسط / كبير / ضخم) and legs (2, 4) are placeholders. **Band definitions (how many bands, what thresholds) are open and must be sourced, not guessed.**

### Phone "clue summary" («اللي عرفناه لين الحين») — derived from all rows so far
Per column: if any row matched → one confirmed chip (e.g. «ثدييات», «عاشب», «4 أرجل»); else one «مو X» chip per excluded value (e.g. «مو لاحم»). For ordered columns, show the tightest bound as a neutral chip («أكبر من الحصان»). Colour rules in §6.

## 5. Content / data contract

- List size target ≈ 100 animals (start with a 10-animal sample to test the attribute scheme). Allowed values per column are a closed vocabulary set once, then verified.
- **Every attribute is answer-critical.** Per project rules: no invented facts (D-006); unknown or disputed values are withheld; nothing recommended for approval until verified. Use the `akwaan-fact-research` skill to build and verify the table; the `akwaan-family-designer` skill for the family entry.
- The Content Engine cannot generate this mechanic yet → it is authored data first (like «المرحلة»). Decide storage with the developer: a static dataset file + a per-round draw is the likely fit; follow how Marhala keeps its board data (`marhala-board.ts` + a frontend presentation mirror) — **verify in the repo, don't assume.**
- Search list on the phone: all animals of the dataset, Arabic text search (normalize alef/yeh/taa-marbuta/diacritics; match prefix and substring); already-guessed animals shown disabled with «اتخمّن قبل».

## 6. Screens (approved look; tokens from the home-redesign handoff)

Use the unified challenge shell exactly as other challenges (TV: header with logo + score capsules + VS + captain button; navy context strip; main sticker card; two team status cards; footer «العودة إلى اللوحة». Phone: header with world/challenge, «دوركم» gold chip, team chip; main sticker card; footer note).

Tokens: Navy `#1B173B` (text, all borders, hard shadows), Gold `#D9B168` (points / game state / primary action), Purple `#7C62D5` (decoration only), Mint `#5FD6A0` / tint `#DDF7EA`, Coral `#FF7B6B` / tint `#FFE4DF`, page `#FFFFFF`, card `#FEFDFB`, grey text `#4A5468`, lavender `#F6F3FC #EFECF8 #B9B2D9 #4B4380 #E3DFF0`. Fonts: Noto Kufi Arabic 800/900 (headings, buttons), Readex Pro 400–700 (body, digits). Sticker style: 3px navy border, hard shadow (e.g. `7px 8px 0`), radius 14–28, pill buttons; no soft shadows, no gradients. Team dots only as dot + name: Team 1 `#1F5BFF`, Team 2 `#E00B6E`; names «الفريق الأول» / «الفريق الثاني». Western digits.

**Red/green rule (project-wide):** green/red only mean correct/incorrect, only as a **fill with navy border and navy text** (never as text colour or thin outline). Tinted cells also carry the filled disc glyph (✓ ✗ ↑) and screen-reader text; chips on the phone state the verdict in words («مو لاحم»).

- **TV mid-round (`Main`):** context strip «العالم الثاني · عالم الحيوانات · تحدي العالم» / «قصّ الأثر» / «الجولة n من 3» + 3 dashes. Main card: title «وش هو الحيوان المخفي؟», clue table (grid `220px repeat(5, 1fr)`, header pills, guess cell = team dot + animal + «الفريق · تخمين n», value cells = tint + navy border + value + disc glyph), legend, side panel with the «؟» mystery circle, turn timer, and a points card («لو عرفتوه الحين تاخذون» + current points + **3-segment** ladder + «التخمين n من 8»). Current-turn row is dashed «<team> يختارون…», remaining rows are empty dashed placeholders. Status cards: last guess of team 1, «الدور عليهم» for the active team.
- **TV reveal (`TVReveal`):** same table complete; side panel = gold sticker, mint stamp «عرفوه!», «الحيوان المخفي كان» + big name, winner dot + name, chips «+ نقطتين» / «بعد 4 تخمينات»; button «كمّلوا للجولة n+1»; strip text «اكتملت الجولة n من 3». The winning guess cell is gold.
- **Captain phone (`PhoneGuess`):** round + dashes, «التخمين n من 8 · لو عرفتوه تاخذون …», round timer circle, clue summary card, search field, result list (already-guessed disabled dashed «اتخمّن قبل», selected = gold with ✓), gold pill «خمّنوا: <animal>», footer «الكابتن بس هو اللي يرسل التخمين». **Non-deciding teammates:** same screen without the search/button, with «القرار عند <name>». **Waiting team (not their turn):** summary + «الفريق الثاني يختارون…», no controls. *(these two phone variants are not drawn yet; they follow the captain rule.)*
- **Height budget (real problem):** the mock shows 4 rows. The TV main card has ≈ 474 px of content height; with the title row, legend and gaps ≈ 100 px, the table gets ≈ 370 px. 8 rows × 58 px + header 38 px + 8 px gaps ≈ 566 px **does not fit.** Implement row height that scales with row count (≈ 40 px at 6+ rows) or a compact variant, verify at 1600×900 with 8 rows, and tell Muath if the layout has to change.

## 7. Copy (Saudi voice, game interface; keep these)

«وش هو الحيوان المخفي؟» · «كل تخمين ينكشف للفريقين» · «يطابق الحيوان المخفي» / «ما يطابق» / «السهم: الحيوان المخفي أكبر أو أكثر» · «لو عرفتوه الحين تاخذون نقطتين» · «التخمين 4 من 8 · كل تخمين ينقّص النقاط» · «اقرأوا الأدلة من تخمينات الخصم قبل ما تخمّنون…» · «اللي عرفناه لين الحين» · «اتخمّن قبل» · «خمّنوا: الحمار» · «عرفوه!» · «هذي كانت الأدلة» · «كمّلوا للجولة 2» · «الجولة الجاية بحيوان جديد…».

Player-facing text never says «سلايدر». The explainer (every challenge needs one; **exactly 3 steps**) is not written yet; propose it to Muath after the data scheme is settled.

## 8. Open decisions (do not silently pick)

- Match the 3/2/1 per round with the point scale of other challenges on the board.
- Who starts each round (proposal: the team with fewer points; round 1 by coin flip).
- Size-band definitions and the closed vocabularies for class, diet, habitat.
- Turn timer length (assumed 60 s) and whether a timeout consumes a guess slot (assumed yes).
- Table layout for 5–8 rows (§6).
- Dataset storage and how a hand-authored challenge is registered in the engine/catalog.

## 9. Ledger entry to propose (add ONLY when Muath confirms; ledger = `docs/content/OWNER_CONTENT_DECISIONS.md`)

> **قصّ الأثر (عالم الحيوانات، التحدي الخاص):** 8 تخمينات كحد أقصى في الجولة. النقاط: 1–3 = 3، 4–6 = 2، 7–8 = 1. كل حيوان له قيمة رئيسية واحدة لكل عمود، والغامض يُستبعد، ولا يوجد عمود قارة. اللعبة في السؤال وليست في البورد.

After a ledger change, remind Muath to rebuild and re-upload the content skills.

## 10. Suggested order for the implementing session

1. Read this doc and the mockup source.
2. Settle the data scheme with a **10-animal verified sample** (via `akwaan-fact-research`).
3. Backend: round state machine + projections (hidden animal never leaked), following the Marhala / Moving XO pattern.
4. Frontend: TV table + reveal, phone captain / teammate / waiting views, on the unified shell.
5. Tests: feedback computation (all column types, ties, ↑/↓), duplicate-guess rejection, timeout, 8-guess exhaustion, scoring ladder, captain/rotation, no leak of the hidden animal.
6. Verify visually (Playwright) at 1600×900 and 390×844 with 8 rows; report to Muath before committing. No deploy, no production writes without explicit approval.
