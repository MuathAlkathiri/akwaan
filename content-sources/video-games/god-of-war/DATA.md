# God of War — sourced data

Four datasets back the God of War Scope's families. Each row carries the page it was read from and that page's own words.

| File | Family | What it holds | How the engine uses it |
|---|---|---|---|
| `gameplay-numbers.json` | gameplay-numbers (مين أقرب) | collectible totals, trophies, years | `domain/sourced-numbers.ts` draws the number |
| `required-weapon.json` | required-weapon (اقرأ خصمك) | obstacle or environment → the one weapon/tool that solves it, per game | its 14 verified one-tool rows are the family's `bank` in `KNOWLEDGE.md` (`domain/family-bank.ts`): the engine writes the question and the four options, all from the same game |
| `boss-fights.json` | hidden-boss › which-game (المرحلة) | Greek-era boss fights, each with the one game Kratos fights it in | its 32 banked rows are the `bank` of `hidden-boss` (template `which-game` only): the engine writes «قتال <الزعيم> في أي جزء؟» and four Greek-era games |
| `runic-attacks.json` | runic-attacks (القنبلة) | Runic Attack names per game and weapon; Greek-era magic and rage names | nothing yet: the family stays paused (no usable icon) |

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
