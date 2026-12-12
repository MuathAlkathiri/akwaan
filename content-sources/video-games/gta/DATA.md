# GTA — sourced data

| File | Family | What it holds | How the engine uses it |
|---|---|---|---|
| `gameplay-numbers.json` | gameplay-numbers (مين أقرب) | prices, wanted stars, counts | see `docs/content/scopes/video-games/gta/DATA.md` |
| `mission-givers.json` | mission-memory › `mission-giver` (اقرأ خصمك) | famous story mission → the character who gives it, per main game | its rows marked `"bank": true` are the family's `bank` in `KNOWLEDGE.md` (`domain/family-bank.ts`): the engine writes the question and the four options, all from the same game |
| `characters.json` | character-face «وجه الشخصية» (القنبلة since 2026-12-12; المرحلة closed) | 59 famous characters across III, VC, SA, LCS, VCS, IV, The Lost and Damned, The Ballad of Gay Tony, V, each with its entry, in-game name, Fandom page and a second source | every verified row is a `bank` entry in `KNOWLEDGE.md`: «في GTA، مين هذي الشخصية؟», answered by typing: the row's `accepted` spellings are the item's accepted answers; its `difficulty` picks the entry for an easy, medium or hard slot. Also the option pool of `quotes.json` |
| `entries.json` | entry-from-cover-or-map «الجزء من غلافه أو خريطته» (cover: القنبلة, map: المرحلة) | 11 entries with their cover (Fandom + Wikipedia) and, for 6, the city map (Fandom) | 17 `bank` entries: a cover is «أي جزء من GTA هذا الغلاف؟» typed (`cover.accepted`), a map is «أي جزء من GTA؟» with nearby entries as options |
| `parody-brands.json` | parody-brand «الماركة الساخرة» (المرحلة) | 11 in-game brands → the real brand they parody, two sources each | every verified row is a `bank` entry: «في GTA، ماركة «X» تقليد ساخر لأي ماركة حقيقية؟», four real brands of the same category; text, no picture |
| `quotes.json` | quote-who-said «اقتباس مكتوب ← مين قاله» (المرحلة) | 19 famous English lines with their speaker and entry, two sources each | every verified row is a `bank` entry: «"line" — في <الجزء>، مين قال هذي الجملة؟», four characters of the same entry from `characters.json` |
| `districts.json` | district-from-map «الحي من الخريطة» (القنبلة) | 37 famous districts (SA 14, VC 9, IV 8, V 6) with their Fandom locator map, checked for written names | every verified row is a `bank` entry: «في <الجزء>، وش اسم هذا الحي؟», typed (`accepted`); the brief names the locator map file and any crop |
| `collectibles.json` | collectible-counts «أرقام المقتنيات» (مين أقرب) | 25 fixed collectible counts, two sources each; 16 marked `bank` | every row with `"bank": true` is a `bank` entry: its prompt, its count, and the family's one slider (0–250, step 1) |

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

## The owner's changes on 2026-12-12 (after #465)

- **characters.json:** each row has `accepted`, the spellings a player may type in القنبلة, the name the game uses first (CJ / Carl Johnson / Carl / سي جي / كارل جونسون / كارل). A surname two bank characters share (Leone, Bellic, Cipriani, De Santa, Cassidy, Johnson, Vance) and «Tony» are never accepted alone, and no spelling is accepted for two characters. The Arabic spellings are the coordinator's, not sourced.
- **entries.json:** each `cover` has `accepted` (San Andreas / GTA SA / سان أندرياس…). «Vice City» is Vice City's only, never Vice City Stories'.

## parody-brands.json (read 2026-12-12)

Family «الماركة الساخرة» (parody-brand), المرحلة: «أي ماركة حقيقية تسخر منها X؟». Answer = the real brand; three wrong options = real brands of the same category.

- **12 rows, all verified** (small pool): fast-food 4 (Burger Shot, Up-n-Atom, TUBE, Substandard), media 3 (Lifeinvader, Bleeter, Weazel News), drink 2 (Sprunk, eCola), tech 1 (Fruit), retail 1 (Krapea), other 1 (BAWSAQ).
- **Difficulty** (Data-role fame judgement, not sourced): easy 5, medium 6, hard 1.
- **Two sources per row**, both read through the MediaWiki API: GTA Wiki (gta.fandom.com) and Grand Theft Wiki. Each row quotes both and tags the wording (`parody`, `based-on`, `caricature`, `take-on`, `spoof`). Rows where one source says only "based on" (Up-n-Atom on Fandom, Lifeinvader on GTW) or "take on"/"caricature" are visibly tagged: the reviewer decides if that is explicit enough.
- **Logos:** all 12 `logo.fandomFile` pages exist (checked by API, 2026-12-12). Sizes from 137x137 up to 1000x562; the BAWSAQ logo is wide (493x114), Burger Shot's is 240x120 (LCS logo; the HD page has no infobox image).
- **Entries** come from each Fandom infobox games field; GTA VI left out.
- **Options:** none is another brand the same in-game name parodies (Mountain Dew, McDonald's, Hardee's, Apple and Microsoft were kept out for that reason), none sits inside another's words.
- **Flags for the reviewer:**
  - Burger Shot: Fandom adds that it "suggests that it also parodies McDonald's" (hedged). Kept; McDonald's is not an option.
  - Substandard and TUBE share the answer Subway: never draw both in one match.
  - eCola's Fandom quote is from the Sprunk page (the eCola pages do not state it); same page as the Sprunk row.
- **Withheld: 29 entries** (see `withheld`): mostly one source only (Well Stacked Pizza, Taco Bomb, Lucky Plucker, Tinkle, Bite!, Tarbrush, Phat Chips), hedged ("likely/may be": Pizza This, Rimmers, Crevis, Raine), or two brands (Cluckin' Bell = Taco Bell + KFC, Rusty Brown's, Eyefind, Whiz, You Tool, Swallow, Bean Machine, ProLaps, Sumo).
- **Pool:** 12 is small. At 3 per match the pool repeats fast; fix by finding second sources for Well Stacked Pizza, Taco Bomb, Lucky Plucker and Tarbrush (each has one explicit source already).
- **Coordinator, 2026-12-12:** Substandard moved to `withheld`: same answer as TUBE (Subway), and its second source only says "take on". The bank holds 11.
- Text question: the logo is on Fandom, whose CDN refuses the engine's cloud servers, so a picture cannot be relied on. `logo.fandomFile` is kept for a later upload.

## quotes.json (read 2026-12-12)

- **Family:** quote-who-said «اقتباس مكتوب ← مين قاله» (المرحلة, text question). The question shows a famous English line, then «مين قال هذي الجملة؟». The four options are the speaker and three characters of the same entry, all from `characters.json`.
- **24 rows verified**: GTA San Andreas 10, Vice City 3, GTA III 3, GTA IV 3, GTA V 3, Vice City Stories 1, The Ballad of Gay Tony 1. Liberty City Stories and The Lost and Damned have none (no famous line cleared two sources). Difficulty: 4 easy, 13 medium, 7 hard (a Data-role fame judgement, not a sourced fact).
- **Pool size:** small. San Andreas is the only entry with a usable spread; the other entries have one to three rows each, so repeats come fast. Vice City Stories and The Ballad of Gay Tony have one row each.
- **Two sources per row, both read through the MediaWiki API:**
  - GTA Fandom (mission transcript, mission page, or character-page quote).
  - Grand Theft Wiki (mission script or mission page).
  - A row is `verified` when both quote the line and name the same speaker. Each row quotes both.
- **Wording:** `quote` is the in-game text. Where a source differs in punctuation, a stage direction or a leading sentence, the source's own text is in `sources[].quote`. Four rows have a real word variant between sources (Ken Rosenberg, Dimitri, Lester, Tenpenny «we own you»); they are listed in the file's `note`.
- **Leak rule applied.**
  - Dropped lines naming the speaker or an option: Big Smoke «follow the damn train, CJ», Woozie «I'm blind, Carl», Lance Vance Dance, Umberto Robina, Kent Paul, Trevor Philips Industries.
  - Two kept rows name a character who is not one of the options, on purpose: Vlad names Roman, Dimitri names Niko Bellic.
- **Oddities for the reviewer:**
  - Phil Cassidy is filed under Vice City Stories but the line is from GTA III (Arms Shortage).
  - GTW credits the Prologue line to "Michael Townley".
  - The Yusuf row uses all four TBoGT characters, one of whom (Gay Tony) is the person spoken to.
  - Strong profanity in several lines.
  - `reasons` are generic Arabic lines.
- **Withheld (26):**
  - 6 leaks.
  - 12 one-source: Johnny, Brucie, Franklin, two Trevor lines, Devin, Michael «legs», Jimmy, Salvatore, CJ «what the hood done», Diaz, Woozie. GTW has no scripts for most GTA V missions.
  - 4 wording disagreements, unverified: Niko «Life is complicated» (a trailer line), Niko «What is fun?», Ray Bulgarin «one leg», Roman «bowling».
  - 3 verified but left out for fame or repeat: Cesar, Big Smoke «Everybody is my cousin», and no famous line found for Tommy or Lamar.
  - The LCS and The Lost and Damned cast.
- **Coordinator, 2026-12-12:** 5 more rows moved to `withheld`, leaving 19: Phil Cassidy (a GTA III line under a Vice City Stories character), three lines whose point is the f-word (CJ «Grove Street - Home», Ryder «genius», Vlad «film of it», which also names Roman), and Tenpenny «God himself has crapped on you» (tone). «Ah shit, here we go again» stays: the owner's own example.
- `reasons` are now a list in option order, each naming the character's role (the bank's shape).

## districts.json (read 2026-12-12)

| File | Family | What it holds | How the engine uses it |
|---|---|---|---|
| `districts.json` | district-from-map «الحي من الخريطة» (القنبلة) | 37 famous districts with their locator map (Fandom) and a second source (Grand Theft Wiki); 19 candidates withheld | one picture per question, fixed text «وش اسم هذا الحي؟» with the entry added («في GTA San Andreas، وش اسم هذا الحي؟»); typed answer matched against `accepted` |

- **Sources:** each row quotes the GTA Fandom page lead and infobox and the Grand Theft Wiki lead, both read through the MediaWiki API (HTML is behind a bot check). The map file comes from the infobox `map` gallery; every file was downloaded and looked at.
- **Pool:** 37 verified rows: GTA San Andreas 14 (12 Los Santos, 1 San Fierro, 1 Las Venturas), GTA Vice City 9, GTA IV 8, GTA V 6. This is a small pool: within one entry the bomb will repeat after 6-14 questions, and GTA V has only 6.
- **Picture used per entry:**
  - San Andreas: the city-level map (`…-LosSantosMap.jpg`, 1548x1228; SF/LV 1300x1384). No text; the district is shaded red.
  - Vice City: the full-city map (`…-MapFull.jpg`, 3660x3660). No text; shaded purple.
  - GTA IV: the zoomed borough map (`…-Map.jpg`, 1600x1600). No text; shaded red. The full-city map (6000x3800) makes districts about 20 px wide at phone size, so it is not used.
  - GTA V: the in-game GPS city map (`…-IngameGPS-GTAV-LosSantosMap.png`, 3072x3072). Red is the target; blue/green are neighbours. Small grey place labels are printed.
- **Leak check (the critical part):**
  - `mapWritesName` is false on all 37 rows.
  - 19 candidates are in `withheld`. 16 of them are GTA V districts whose name is printed on the map inside or beside the shading (Del Perro, Rockford Hills, Vinewood, East Vinewood, Downtown Los Santos, Little Seoul, Richman, Vespucci Beach, Vinewood Hills, Pacific Bluffs, Morningwood, Chumash, La Puerta, Paleto Bay, Sandy Shores, Harmony); a 17th GTA V one, Grapeseed, prints no name but its shading overlaps a neighbour overlay, so unclear. A crop cannot remove a label inside the shaded area.
  - Also withheld: Grove Street (a street in Ganton, no map of its own) and Come-A-Lot (a casino).
  - GTA V rows list `otherLabels` (tiny labels for other areas). Labels were checked by OCR on the whole map and by eye on a crop of the shaded area.
- **Crops:** 2 rows (GTA V Chamberlain Hills and Mission Row) suggest a crop only to make the small block bigger; no row needs a crop to hide a name.
- **Aliases:** English name, short form, 2-5 Arabic spellings; never the city name. "The Strip" is not accepted for Old Venturas Strip, "Bohan" not for South Bohan.
- **Difficulty:** the Data role's judgement of fame, not measured.
- **Ambiguity:** East Los Santos, Vinewood, Downtown Los Santos and Downtown exist in more than one game; the prompt names the entry, so the answer is unique within it.
- **Not included, checked and clean (spares, 10):** SA Playa del Seville, Las Colinas, Juniper Hollow, Calton Heights, Paradiso; GTA V Pillbox Hill, Banning, Textile City; GTA IV Berchem, Outlook (Mulholland has two shaded blocks).
- **Images:** downloaded under `/private/tmp/claude-502/s/510071977613/scratchpad/district-maps/` only; the runtime should fetch `fandom.mapImageUrl` (or the owner copies the files into media storage). Hotlinking Fandom is a decision for the Producer.
- **Coordinator, 2026-12-12:** the bare «Downtown» is no longer accepted for Downtown Los Santos or Downtown San Fierro (one entry, two maps); each takes its city (Downtown LS, داونتاون لوس سانتوس…). Vice City's district is called Downtown and keeps it.
- **Pictures:** the maps are on Fandom, whose CDN returns 403 to the engine's cloud servers, so the engine's web search drops them. The engine looks in the Admin's media library by subject first: uploading each `mapFile` there under its district's name is what makes this family's pictures reliable. Not done: it writes runtime data.

## collectibles.json (read 2026-12-12)

Family «أرقام المقتنيات» (collectible-counts), challenge مين أقرب. Question: how many of a fixed collectible exist in one GTA game.

- **Sources:** each row has two quotes. GTA Wiki (Fandom) and Grand Theft Wiki, both through the MediaWiki API. Every quote was checked as a substring of the page wikitext (markup stripped) by the build script. Two rows (Monkey Mosaics, Epsilon Tracts) take GamesRadar as the second source, because Grand Theft Wiki has no GTA V page for them.
- **25 rows verified, 17 banked.** Pool is small: rotate, do not repeat inside a session.
- **Banked answer values:** 10 x1, 20 x1, 26 x1, 30 x2, 35 x1, 36 x1, 50 x4, 70 x1, 99 x1, 100 x3, 200 x1. Largest share 50 at 23.5%, then 100 at 17.6%.
- **Repetition cap:** no value above 25% of banked rows; per match at most one 100, one 50, never two rows with the same value, one row per collectible type.
- **Slider (one shared continuum):** min 0, max 250, step 1, unit «قطعة» (per-row `unitAr` available). 200 (GTA IV Flying Rats) is the largest fixed set in the series per Grand Theft Wiki Collectibles; 250 is headroom above it. Step 1 because 26, 27, 35, 36 and 99 are not reachable at step 5. Every row sits on the grid; no row is unholdable.
- **Pinned versions:** Peyote Plants and Monkey Mosaics exist only on PS4/Xbox One/PC GTA V, prompts say so. Peyote is not banked (hallucinogen theme, tone check).
- **Flag:** V Submarine Parts = 30 on both wikis' lists, but Grand Theft Wiki's Collectibles table says "all 50 parts" in the same page. Row kept as verified with a `note`; drop it if the Scope owner prefers.
- **Withheld (8 groups):** VCS stunt jumps and rampages (PSP vs PS2 differ), SA Hidden Packages (unused script only), SA rampages (5, PS2/Xbox only), VCS Hidden Packages (none), IV/V rampages (none / missions, no second source), Seagulls in the IV episodes, Advance and Chinatown Wars items. Reasons in `withheld`.
- **Difficulty is a judgement** (Data role, Sonnet), not measured.
- **Coordinator, 2026-12-12:** V Submarine Parts is no longer banked: Grand Theft Wiki's Collectibles table says 50 where its list says 30. 16 rows are banked; 50 is the most common answer (4 of 16, 25%).
