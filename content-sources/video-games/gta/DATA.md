# GTA — sourced data

| File | Family | What it holds | How the engine uses it |
|---|---|---|---|
| `gameplay-numbers.json` | gameplay-numbers (مين أقرب) | prices, wanted stars, counts | see `docs/content/scopes/video-games/gta/DATA.md` |
| `mission-givers.json` | mission-memory › `mission-giver` (اقرأ خصمك) | famous story mission → the character who gives it, per main game | its rows marked `"bank": true` are the family's `bank` in `KNOWLEDGE.md` (`domain/family-bank.ts`): the engine writes the question and the four options, all from the same game |

## mission-givers.json (read 2026-12-12)

- **Games:** GTA III, Vice City, San Andreas, IV, V. Story missions only: no Online, no DLC episodes, no strangers and freaks.
- **Two sources per row, both read through the MediaWiki API** (Fandom HTML is behind a bot check):
  - GTA Wiki (gta.fandom.com).
  - Grand Theft Wiki (grandtheftwiki.com).
  - A row is `verified` only when both name the same giver, in the intro or in the infobox `for` field. Each row quotes both.
  - The cited URLs are the normal wiki pages.
- **48 rows verified** (III 9, VC 10, SA 10, IV 10, V 9). **45 candidate missions withheld**, listed in `withheld` with the reason. They fall into five groups:
  - **The two wikis name different givers:**
    - Los Desperados and A Home in the Hills (SA).
    - Hostile Negotiation (IV).
    - Rub Out (VC).
    - Seven GTA V missions.
  - **More than one giver:** Burning Desire (SA); Crime and Punishment, Rigged to Blow and Out of Commission (IV); Monkey Business, Three's Company and The Long Stretch (V).
  - **No clean giver:** Vice City asset missions, and San Andreas missions the wiki says are "accessed independently".
  - **All GTA V heists:** both wikis list several parties for each. This includes The Jewel Store Job and The Paleto Score, which were the design's own examples.
  - **The giver's name is in the title:** Luigi's Girls, Pegorino's Pride, Mr. Richards.
- **The bank takes 28 of the 48.** An independent `akwaan-content-critic` review on 2026-12-12 judged all 48. Each row records its verdict in `review`.
  - **20 cut:**
    - 16 for fame (D-019): a mission no casual fan remembers is a blind guess.
    - 3 because the title gives the answer away (D-040): Juju Scramble, Alloy Wheels of Steel, Casing the Jewel Store.
    - 1 for tone: Dildo Dodo.
  - **6 fixed:**
    - Four had a wrong option the player can rule out without knowing the mission, mostly a name in the title, so each was swapped:
      - Sayonara Salvatore: Salvatore → Ray Machowski.
      - Uncle Vlad: Vlad → Brucie.
      - Phnom Penh '86: Mr. Black → Phil Cassidy.
      - Tanker Commander: OG Loc → Cesar.
    - Two got a rewritten reason: Franklin and Lamar, By the Book.
- **Bank spread:** SA 8, VC 7, V 6, IV 4, III 3. III and IV are thin; add to them only with iconic missions.
- **Distractor pools** are per game: characters who give story missions in that game, each with a wiki URL. Names are the short forms fans use; the full names are in the file's `note`.
- **Question:** «في GTA V، مين يعطيك مهمة «X»؟». The four options are the giver and three givers from the same game.
- **Capacities:**
  - The `mission-giver` template has capacity 28, which is the bank.
  - The `mission-shot` template (المرحلة, the family's live picture angle) has capacity 60. The family had no templates before, so it was uncapped, and the planner's default of 6 per template would have closed it early. 60 is an estimate: about 12 famous missions per main game.
