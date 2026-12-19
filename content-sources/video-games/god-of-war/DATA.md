# God of War — sourced data

Seven datasets back the God of War Scope's families. Each row carries the page it was read from and that page's own words.

| File | Family | What it holds | How the engine uses it |
|---|---|---|---|
| `gameplay-numbers.json` | gameplay-numbers (مين أقرب) | collectible totals, trophies, years | `domain/sourced-numbers.ts` draws the number |
| `required-weapon.json` | required-weapon (اقرأ خصمك) | obstacle or environment → the one weapon/tool that solves it, per game | its 14 verified one-tool rows are the family's `bank` in `KNOWLEDGE.md` (`domain/family-bank.ts`): the engine writes the question and the four options, all from the same game |
| `boss-fights.json` | hidden-boss › which-game (المرحلة) | Greek-era boss fights, each with the one game Kratos fights it in | its 32 banked rows are the `bank` of `hidden-boss` (template `which-game` only): the engine writes «قتال <الزعيم> في أي جزء؟» and four Greek-era games |
| `runic-attacks.json` | runic-attacks (القنبلة) | Runic Attack names per game and weapon; Greek-era magic and rage names | nothing yet: the family stays paused (no usable icon) |
| `famous-ends.json` | famous-ends (اقرأ خصمك) | how a boss or character's story ended, who did it, and what a god's death did to Greece | 32 rows, all of them the family's `bank`, word for word |
| `journey-finds.json` | journey-finds (اقرأ خصمك) | where an item came from, what a Godly Possession does, where an optional boss is | 34 rows, all of them the family's `bank`, word for word |
| `remembered-numbers.json` | remembered-numbers (مين أقرب) | trophy and challenge numbers, and numbers said in the story | 13 rows, all of them the family's `bank`, word for word; one slider per template |

## required-weapon.json (read 2026-12-12)

- 25 rows: **15 verified · 9 single · 1 disputed**, and 14 withheld claims.
  - God of War (2018): 5 rows.
  - Ragnarök: 12 rows.
  - God of War III: 6 rows.
  - God of War II: 2 rows.
  - Ghost of Sparta: 1 row.
  - God of War (2005): 1 row.
- **verified** means one conclusive authoritative page, or two pages that agree.
- **single** means one page that is not fully conclusive.
- **disputed** means the page gives a second solution. That row is the Ragnarök yellow crystal barricade: the Leviathan Axe on a red jug, or Fire Bombs.
- **The bank takes 14 of the 15 verified rows.** It leaves out the 2018 World Tree Sap, because the Shatter Crystal is detonated by Shock Arrows but no page says nothing else detonates it.
- **Red vines (Ragnarök) need two tools:** a Sigil Arrow first, then the Blades of Chaos. That bank entry asks for the first tool, and the Blades are not among its options.
- **Corrections to the rejected batch 6b12fedb:**
  - No page says the Leviathan Axe breaks ice.
  - No page says the Guardian Shield removes a barrier.
  - Both are withheld.
- **Distractor pools** are per game, each tool with its wiki page. One fix was made at review: the Blades of Athena were removed from the God of War (2005) pool, because they are God of War II's weapon.
- **Pictures:**
  - Fandom image files are refused to the game server (403 from cloud IPs).
  - Two GamesRadar pictures were found (wind hole, red vines), and both hint at the answer: a spear in hand, and a sigil already on the vines.
  - So the family is text (`evidenceType: none`). A picture angle returns only with clean pictures the owner uploads.
- Fandom HTML is behind a bot check, so its pages were read through the MediaWiki API. The URLs cited are the normal wiki pages.

## runic-attacks.json (read 2026-12-12)

- **God of War (2018): 31 Runic Attacks, all verified.** Fandom and PowerPyx agree on all of them.
  - Leviathan Axe: 8 light, 8 heavy.
  - Blades of Chaos: 8 light, 7 heavy.
- **God of War Ragnarök: 28 Runic Attacks, 27 verified.** Fandom and Gamepressure agree.
  - Leviathan Axe: 5 light, 5 heavy.
  - Blades of Chaos: 5 light, 5 heavy.
  - Draupnir Spear: 4 light, 4 heavy.
  - The disputed one is the spelling «Honor/Honour the Fallen».
- **Greek-era names are single-source (Fandom):**
  - 6 magic rows: God of War (2005) and God of War II.
  - 7 rage rows: Rage of the Gods, Rage of the Titans (II), Rage of Sparta (III), Thera's Bane, and Spartan Rage.
- **Same attack, two names:** Fire of Ares (2018) is Atlas Eruption in Ragnarök.
- **Icons: none usable.** No clean menu icon exists on any reachable site.
  - The 17 `icon` entries are Fandom gameplay screenshots. They are Fandom-only, so the game server cannot fetch them.
  - They show a Ragnarök HUD even for 2018 attacks.
  - The Blades of Chaos effects look alike.
- So the Bomb icon angle stays paused. It needs owner-uploaded icons, or a text angle that Families designs (for example «سمّ هجمة رونية للـDraupnir Spear»).
- Licence of every picture: unknown (Sony Interactive Entertainment game art).

## boss-fights.json (read 2026-12-12)

- **49 rows** over the six Greek-era games (God of War (2005), II, III, Chains of Olympus, Ghost of Sparta, Ascension): **44 verified · 4 single · 1 disputed**, plus 12 dropped bosses and 5 withheld notes.
  - First source: the God of War Wiki (Fandom) boss list and each boss's page, read through the MediaWiki API.
  - Second source: Gamepressure (II, III, Ascension), Almar's Guides (Chains of Olympus, Ghost of Sparta), StrategyWiki (2005, Chains of Olympus; a wiki too, so guide-style rather than fully independent), Wikipedia (Ascension).
  - GameRevolution, Prima Games, GameSpot and GamesRadar refused (403).
- **Dropped:** bosses fought in more than one game (Zeus, Barbarian King, Hercules, Skorpius, the Chimeras), Kratos' Ghost (the name gives Ghost of Sparta away), Atlas and Gaia (not fought as bosses), the Sisters of Fate as a group, and three minor fights.
- **The bank takes 32 verified rows:** 2005 4 · II 7 · III 6 · Chains of Olympus 4 · Ghost of Sparta 6 · Ascension 5.
  - Left out: Hydra King and Charybdis (the same fight as Hydra and Alecto), Aegaeon's Hand, low-fame minibosses (the Desert Sirens, Dark Rider, the Cerberus fights, the Fates one by one, Piraeus Lion), Tisiphone (a third Fury, rejected by the critic as the same question as Megaera and Alecto), and every single or disputed row.
- **Options:** four Greek-era games, written per row with the reason each wrong one tempts. Look-alike pairs share a leading subject so a batch draws one of them: the Furies, the Gorgon sisters (Medusa, Euryale), the human kings (Persian King, Midas), the sea monsters (Hydra, Kraken, Scylla), the Titans (Typhon, Cronos, Aegaeon).
- **Judgement calls:** Typhon is verified on the wiki and the level's name (the guide says «the Titan»); the Persian King is «a Persian General» in Almar's Guides. `fame` and the Arabic spellings are the Data role's own (transliterations).
- **Capacity:** 32 on the template (`variants[which-game].capacity`), not on the family, so the bomb's portrait keeps its own.

## famous-ends.json, journey-finds.json, remembered-numbers.json (read 2026-12-19)

- **79 questions: 66 for اقرأ خصمك and 13 for مين أقرب.** The research found 108 facts with two sources. 13 were story-order facts and stayed out; the rest of the gap is in each file's `withheld`, with its reason.

| Family | Template | Rows | Cap in a batch |
|---|---|---|---|
| famous-ends | how-they-fell | 23 | none |
| famous-ends | who-did-it | 7 | none |
| famous-ends | after-the-gods | 2 | 10% |
| journey-finds | loot-source | 8 | none |
| journey-finds | godly-possession | 8 | 20% |
| journey-finds | optional-boss-place | 18 | 10% |
| remembered-numbers | big-goals | 4 | none |
| remembered-numbers | small-goals | 5 | none |
| remembered-numbers | story-numbers | 4 | none |

- **Caps:** the cap is the catalogue's `batchShare`, so it needs no engine change. A batch of 10 asks for one Valkyrie or Berserker place at most. Once the other templates have no fresh question left, the planner falls back to the open ones and a batch can pass the cap.
- **Sources:** every row has at least two sites, and every quote was checked against the saved page by the build script. In the wiki's tables, a quote is the row's cells read in order.
- **Trophy texts** on two sites come from the same official list. That list settles the number, so one origin is enough (owner's rule, 2026-12-02).
- **Wrong options:** `wrongOptions` gives each one a page that shows where it really belongs, or says that both sources name only the right answer.
- **Numbers are split by size, not by angle.** Each template needs one slider for all its questions, and 20 and 1000 cannot share one. So trophy and challenge numbers sit together in `big-goals` and `small-goals`; `angle` on each row keeps the original one.
- **Same god, one batch:** Poseidon and Hermes share a first `subject`, and so do Hera's and Hermes' aftermaths and the three goals of 1000, because one question of the group helps with the next.
- **Units are singular** («10 مرة») because the unit stands beside every value on the slider; a plural would say the answer is between 3 and 10.
- **Independent review (2026-12-19):** no answer was refuted. Three questions were dropped, the sliders were widened so 1000 is no longer the middle, and weak options and wording were fixed.
- **Spoilers:** endings are the point of `famous-ends`, so the game is always named first. The wording stays plain («قضى على», «أنهى»).
- **To pause one template:** put `"status": "paused"` on its variant in `KNOWLEDGE.md`.
