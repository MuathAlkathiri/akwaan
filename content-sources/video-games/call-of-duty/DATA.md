# Call of Duty — sourced data

| File | Family | What it holds | How the engine uses it |
|---|---|---|---|
| `gameplay-numbers.json` | gameplay-numbers (مين أقرب) | sourced game numbers | see `docs/content/scopes/video-games/call-of-duty/STATUS.md` |
| `killstreak-costs.json` | killstreak-recognition › `kill-cost` (اقرأ خصمك) | killstreak → kills needed, per entry, and the question rows | its questions marked `"bank": true` are the family's `bank` in `KNOWLEDGE.md` (`domain/family-bank.ts`): the engine writes the question and the four options, all from the same entry |
| `specialists.json` | specialist-kit «سلاح وقدرة الـSpecialist» (اقرأ خصمك) | Specialist weapons and abilities in Black Ops 3 and Black Ops 4, and who is new in Black Ops 4 | every row is a `bank` entry in `KNOWLEDGE.md`: its question and four Specialists of the same game |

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
- **Tactical Nuke (MW2, 25):** first withheld because everyone knows it. The owner added it on 2026-12-12 as an easy item (`mw2-tactical-nuke-25`). Its cost has three sources: Fandom, hXcHector, and the game's own `mp/killstreakTable.csv` (a dump on GitHub, akaTrxgic/CoD-Tables).
- **Equal costs:** most rungs hold two streaks, for example the MW2 Chopper Gunner and AC130, both 11. The partner is never among the options; each row lists it in `omittedSameCost`.
- **38 question rows. The bank takes 26.** An independent `akwaan-content-critic` review on 2026-12-12 judged the first 29. Each row records its verdict in `review`.
  - **12 cut:** each had the same question text as its twin at the same kill count with a different answer (D-007). The better-known twin is kept, so there is one question per (entry, kill count).
  - **1 fixed:** mw2-emp-15, where Counter-UAV (4) was too far from 15 to tempt and was swapped for Stealth Bomber (9).
  - **8 reversed (owner, 2026-12-12):** the critic proposed these for 8 of the cut twins. Each one names the streak and asks «الـX كم قتلة ورا بعض يبي؟». The options are four kill counts, each a real cost of a streak in the same entry, and one is correct (rows `form: "reverse"`, keys `*-kill-count`). Each prompt names its streak, so no two questions share text. They have not been re-reviewed as finished items.
    - MW2: Counter-UAV 4, Sentry Gun 5, Attack Helicopter 7, Chopper Gunner 11.
    - Black Ops: Spy Plane 3, Care Package 5, Blackbird 8, Gunship 11.
  - **1 added (owner, 2026-12-12):** the Tactical Nuke, as an easy question. Its wrong options are EMP, Chopper Gunner and AC130.
- **Data fixes before the review:** four rows had one option name inside another (UAV/Counter-UAV, Spy Plane/Counter-Spy Plane), which the engine refuses. The inner or outer option was swapped for another streak from the same entry, as recorded in each row's `note`.
- **Spelling (confirmed 2026-12-12):** the bank uses the in-game names.
  - **MW2: «AC130».** The game's English string table has `KILLSTREAKS_AC130` = "AC130" (dump on GitHub, Hefesto0/CoD-Localized-Strings), and the Fandom MW2 infobox says `name=AC130`. «AC-130» is only Fandom's page title and hXcHector's spelling.
  - **Black Ops: «Blackbird».** The game's English string table has `KILLSTREAK_SATELLITE` = "Blackbird" (dump on GitHub, B2ORG/locstrings), and the Fandom infobox says `name = Blackbird`. «SR-71 Blackbird» is only the page title.
  - Every other banked name matches the same string tables too.
  - Each streak row records this in `inGameName` and `inGameNameSources`.
- **Questions:**
  - Forward: «في Modern Warfare 2 (2009)، بدون Hardline: أي Killstreak يبي 11 قتلة ورا بعض؟» It says «قتلات» for 3 to 10 and «قتلة» from 11.
  - Reversed: «في Black Ops (2010)، بدون Hardline: الـBlackbird كم قتلة ورا بعض يبي؟», with the options 8 / 3 / 7 / 11.
  - Both forms sit in the one `kill-cost` template («كم قتلة؟»). Its brief describes both.
- **Capacities:**
  - The `kill-cost` template has capacity 26, which is the bank (17 + 8 reversed + the Nuke).
  - The `streak-picture` template (القنبلة, the family's live picture angle) has capacity 60. The family had no templates before, so it was uncapped, and the planner's default of 6 per template would have closed it early. 60 is an estimate of the named killstreaks and scorestreaks across the series.
- **Owner decisions applied (2026-12-12):** the 8 reversed questions, the Nuke as an easy item, and in-game spelling. The `streak-picture` cap of 60 stays.

## specialists.json (read 2026-12-19)

- **21 rows, all verified and banked:** 8 Black Ops 3 weapons, 7 Black Ops 3 abilities, 4 Black Ops 4 kits, 2 on who is new or returning in Black Ops 4. Approved by the owner on 2026-12-19 (C1 in `docs/content/scopes/video-games/OWNER_IDEAS_COD_FIFA_2026-12-19.md`).
- **Two sources per row:**
  - Call of Duty Wiki (callofduty.fandom.com), read through the MediaWiki API.
  - Game Informer for Black Ops 3, Windows Central for Black Ops 4.
- **The game is always written**, because kits move: Vision Pulse is Outrider's in Black Ops 3 and Recon's in Black Ops 4.
- **Judged with `akwaan-content-critic`** by the session that wrote the bank, not by an independent reviewer. Nothing was cut.
- **Withheld (8):**
  - Scythe → Reaper (both games): The two names give each other away (owner's rule).
  - Heat Wave → Firebreak (Black Ops 3): The name gives it away.
  - Active Camo → Spectre (Black Ops 3): The name gives it away.
  - Shadow Blade → Spectre, Icepick → Zero, Sparrow → Outrider (Black Ops 4): Specialists added after launch; one source only (Call of Duty Wiki).
  - Grav Slam → Ruin (Black Ops 4): Too close to the Gravity Spikes question, same answer.
  - Vision Pulse → Recon (Black Ops 4): The same ability is Outrider's in Black Ops 3, so the two questions would look like one with two answers.
  - Tempest, War Machine, Annihilator and Purifier in Black Ops 4: Same pair as in Black Ops 3: the same question twice.
  - Blackjack (Black Ops 3) and Advanced Warfare: Blackjack borrows the others' kits; no source confirms Specialists in Advanced Warfare.
