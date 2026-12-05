# Mechanics cheatsheet — DEGRADED-MODE FALLBACK

**Snapshot of the repo mechanic profiles (see `SNAPSHOT.json` for date and commit).** With the repo reachable,
don't use this file: read the real section with `repo.py section <mechanic> "<heading>"`. Contracts change, and
this page is a summary, not the contract.

Each entry: what the moment is · how it's answered · what kills it · where the full contract lives.

## القنبلة — `bomb` (shared)
- **Moment:** 1v1 recognition race on a running clock. Glance, know, type.
- **Answer:** `match` — one short typed answer with `acceptedAnswers` (spelling variants, Arabic/English forms).
  One picture per item, always (D-020). Prompt is a bare instruction (D-023); a year/season is allowed (D-024).
  Fixed prompts come from the family template for pictured-person families (`FIXED_PROMPT_NOT_USED`).
- **Kills it:** a clue in the prompt; asking a pictured person's club (the badge is in the photo); naming runs;
  anything needing working-out; answers two experts would type differently.
- **Repo:** `bomb/SKILL.md` → "Gameplay / Authoring Contract", "<World> specialization", "Anti-Patterns".
  Engine angles: `BOMB_ANGLES` in `candidate-generator.service.ts`.

## اقرأ خصمك — `read-your-opponent` (shared)
- **Moment:** one team answers privately; the other chooses Steal/Trust blind. The read is the game (D-040).
- **Answer:** `multiple_choice` (the engine writes four options, D-043) or `closest`. Each distractor carries a rationale.
- **Kills it:** certainty near 0% or 100% (the "certainty test": target ~40–80% table confidence); trick answers;
  reusing another challenge's question types (D-042).
- **Repo:** `read-your-opponent/SKILL.md` → "The certainty test", "Reviewing an RYO candidate: five separate judgements".

## مين أقرب — `closest` (shared)
- **Moment:** teams throw an approximate number on the slider (المؤشر); closest wins; ties go to the faster team (D-053).
- **Answer:** `closest` + `mechanicPayload.closestSlider` (`numeric-range` | `between-anchors` | colour-hue);
  bounds are domain-first ("could these endpoints be justified if the answer were hidden?").
- **Two directions:** knowledge-anchored and reasoning-derived. A question with no anchor is a lottery.
- **Kills it:** direct visual counting, incl. «كم مرة يظهر؟» (D-051, D-057) — estimating a real statistic is fine; bounds that leak the answer; unanchored dates.
- **Repo:** `closest/SKILL.md` → "Two valid content directions", "THE RULE: bounds are domain-first", "Year questions".

## إكس أو المتحرك — `moving-xo` (puzzles signature)
- **Moment:** a correct answer earns a mark on a shared 3×3 board; positional tension.
- **Answer:** `multiple_choice` (default, four options) or `match` (one short unambiguous word). No `mechanicPayload`.
- **Time:** 60 s per question in the runtime (verified 2026-12-03, D-062); the SKILL text still says 15 s (stale). Puzzles need real reasoning and fair difficulty but needn't fill the minute (D-063).
- **Repo:** `moving-xo/SKILL.md` → "Input Contract", "Content Structure", "Anti-patterns".

## توب 5 — `top-5` (football signature)
- **Moment:** ten name cards, keep-or-give, five are truly top 5; the staged reveal is the payoff.
- **Answer:** one continuous item, `top_5` mode: topic prompt, objective ranking basis, one authoritative source,
  as-of date, exactly ten entries (5 ranked, 5 traps). Composed by the engine from ranked tables.
- **Kills it:** tutorial wording in the prompt; numbers on cards; mixing incompatible datasets.
- **Repo:** `top-5/SKILL.md` → "Content Structure", "Validation Rules".

## الكومبو — `combo` (anime signature)
- **Moment:** «نوقف أو نكمل؟» — four-rung ladder, unbanked points at risk.
- **Answer:** `match` with `acceptedAnswers`; `mechanicPayload.comboStage` 1–4 (متوسط → صعب جدًا), two items per stage.
- **Repo:** `combo/SKILL.md` → "Difficulty progression", "Writing the accepted answers", "The stakes test".

## المرحلة — `marhala` (video-games signature)
- **Moment:** co-op traversal; the team picks the risk band (easy/medium/hard) before seeing the question.
- **Answer:** typed `match`; `mechanicPayload.marhalaDifficulty`. **Not engine-generatable** at the snapshot
  (absent from `MECHANIC_ANSWER_MODES`; brief `claude/akwaan-video-games-engine-brief.md`).
- **Repo:** `marhala/SKILL.md` (short) + `world-content/domain/marhala-content.policy.ts`.

## Others on the manifest
`odd-piece` (cars), `ekshifni` (celebrities), `first-note` (music), `laqatha` (movies — not approved yet) are
AUTHORABLE in the manifest but **not engine-generatable**. `distributed-information`/rakkibha is
RETAINED_INACTIVE; one-clue, split, split-clue, same-wavelength, twenty-inquiries, guess-your-teammate,
who-among-us are LEGACY — don't design for them unless the owner asks.
