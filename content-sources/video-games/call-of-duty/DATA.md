# Call of Duty — sourced data

| File | Family | What it holds | How the engine uses it |
|---|---|---|---|
| `gameplay-numbers.json` | gameplay-numbers (مين أقرب) | sourced game numbers | see `docs/content/scopes/video-games/call-of-duty/STATUS.md` |
| `killstreak-costs.json` | killstreak-recognition › `kill-cost` (اقرأ خصمك) | killstreak → kills needed, per entry, and the question rows | its questions marked `"bank": true` are the family's `bank` in `KNOWLEDGE.md` (`domain/family-bank.ts`): the engine writes the question and the four options, all from the same entry |

## killstreak-costs.json (read 2026-12-12)

- **Sources:**
  - Call of Duty Wiki (callofduty.fandom.com), the Killstreak page and each streak's own page, read through the MediaWiki API (the HTML is behind a bot check).
  - A second source per entry: hXcHector's MW2 guide, and SegmentNext for Black Ops.
  - All 30 costs agree across the two sources (MW2 15, Black Ops 15).
  - The cited URLs are the normal wiki pages.
- **Entries used: Modern Warfare 2 (2009) and Black Ops (2010).**
  - **CoD4 and World at War are withheld.** Each has only three killstreaks, so a four-option question would need options from another entry.
  - **MW3 (2011) is withheld.** It uses pointstreaks: objectives add points, and Support does not reset on death. "N kills in a row" would be false there.
  - **Later entries are out.** They use scorestreaks.
- **Hardline:** in both entries it takes one kill off every streak (Fandom; Kotaku for MW2, hXcHector for Black Ops). Every question says «بدون Hardline».
- **Stability:**
  - No source records a cost change by patch, mode or Hardcore in either entry. That is an absence of evidence, not a positive check.
  - The Black Ops Wii version lacks Valkyrie Rockets, Chopper Gunner and Gunship (Fandom, one source). That is availability, not cost, so those rows are kept with a `platformCaveat`.
- **Withheld answer:** the Tactical Nuke (25), because everyone knows it. It is recorded and flagged.
- **Equal costs:** most rungs hold two streaks, for example the MW2 Chopper Gunner and AC130, both 11. The partner is never among the options; each row lists it in `omittedSameCost`.
- **29 question rows. The bank takes 17.** An independent `akwaan-content-critic` review on 2026-12-12 judged all 29. Each row records its verdict in `review`.
  - **12 cut:** each had the same question text as its twin at the same kill count with a different answer (D-007). The better-known twin is kept, so there is one question per (entry, kill count).
  - **1 fixed:** mw2-emp-15, where Counter-UAV (4) was too far from 15 to tempt and was swapped for Stealth Bomber (9).
- **Data fixes before the review:** four rows had one option name inside another (UAV/Counter-UAV, Spy Plane/Counter-Spy Plane), which the engine refuses. The inner or outer option was swapped for another streak from the same entry, as recorded in each row's `note`.
- **Spelling:**
  - AC130 is used, as in the Fandom table. The page title and hXcHector write AC-130.
  - Blackbird is used. The page title is SR-71 Blackbird.
  - The in-game spelling is not independently confirmed.
- **Question:** «في Modern Warfare 2 (2009)، بدون Hardline: أي Killstreak يبي 11 قتلة ورا بعض؟» It says «قتلات» for 3 to 10 and «قتلة» from 11.
- **Capacities:**
  - The `kill-cost` template has capacity 17, which is the bank.
  - The `streak-picture` template (القنبلة, the family's live picture angle) has capacity 60. The family had no templates before, so it was uncapped, and the planner's default of 6 per template would have closed it early. 60 is an estimate of the named killstreaks and scorestreaks across the series.
- **Open for the owner:**
  - Reversed questions for 8 of the cut twins, «الـX كم قتلة ورا بعض يبي؟», with numbers as the options.
  - The Nuke as an easy item.
