# GTA — sourced data

| File | Family | What it holds | How the engine uses it |
|---|---|---|---|
| `gameplay-numbers.json` | gameplay-numbers (مين أقرب) | prices, wanted stars, counts | see `docs/content/scopes/video-games/gta/DATA.md` |
| `mission-givers.json` | mission-memory › `mission-giver` (اقرأ خصمك) | famous story mission → the character who gives it, per main game | its rows marked `"bank": true` are the family's `bank` in `KNOWLEDGE.md` (`domain/family-bank.ts`): the engine writes the question and the four options, all from the same game |
| `characters.json` | character-face «وجه الشخصية» (المرحلة) | 59 famous characters across III, VC, SA, LCS, VCS, IV, The Lost and Damned, The Ballad of Gay Tony, V, each with its entry, in-game name, Fandom page and a second source | every verified row is a `bank` entry in `KNOWLEDGE.md`: «مين هذي الشخصية؟», the name and three characters of the same entry; its `difficulty` picks the entry for an easy, medium or hard slot |
| `entries.json` | entry-from-cover-or-map «الجزء من غلافه أو خريطته» (المرحلة) | 11 entries with their cover (Fandom + Wikipedia) and, for 6, the city map (Fandom) | 17 `bank` entries: one per cover, one per map; «أي جزء من GTA؟» with nearby entries as options |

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

## characters.json (read 2026-12-12)

- **59 characters, all verified**: GTA III 8, Vice City 8, San Andreas 10, LCS 5, VCS 5, IV 7, The Lost and Damned 4, The Ballad of Gay Tony 4, V 8. At least four per entry, so the three wrong options always come from the same entry.
- **Two sources per row, through the MediaWiki API:** GTA Wiki (gta.fandom.com, section 0 of the page, game-icon templates such as `{{SA}}` written out as the game's name) and Grand Theft Wiki. A row is `verified` when both intros name the character in that entry; each row quotes both.
- **One entry per character.** Characters who appear in several games are filed under one (Catalina under III, Lance Vance and Ken Rosenberg under VC, Toni Cipriani and Donald Love under LCS, Phil Cassidy under VCS), so no name is the answer under two entries.
- **Name** is the one the game uses (CJ, Sweet, Woozie, Michael, Franklin, Trevor); the full name is `fullName`.
- **Difficulty** is a Data-role judgement of fame, not a sourced fact: 11 easy (protagonists and the best-known faces), 24 medium, 24 hard.
- **Picture:** `fandom.infoboxImage` is the page's own picture, for the reviewer. Some are from a later appearance (GTA Online portraits for most of the GTA V cast). The engine searches for the picture itself (`imageAcquisition: retrieve`); see the PR for how in-game pictures are searched.

## entries.json (read 2026-12-12)

- **11 entries:** III, Vice City, San Andreas, Liberty City Stories, Vice City Stories, Advance, Chinatown Wars, IV, The Lost and Damned, The Ballad of Gay Tony, V.
- **Cover:** the box art in each entry's GTA Fandom infobox, checked against the English Wikipedia infobox file. Advance's Wikipedia infobox shows only the logo; The Lost and Damned's Wikipedia file is named after GTA IV. Both use the Fandom box art.
- **Map:** six city maps from GTA Fandom (III, VC, SA, IV, Chinatown Wars, V), each at least 2000 px. No map for LCS (same as III), VCS (same as VC), the two IV episodes (same as IV) or Advance (drawn like III): a map cannot tell those apart.
- **Options:** nearby entries. A map's options never hold its same-city twin. Vice City and Vice City Stories never share an option set, because the bank refuses one option whose words sit inside another's.
- **17 questions in all** (11 covers, 6 maps); the template capacities say so.
