# Overwatch — sourced data

Two datasets back Overwatch's اقرأ خصمك families. Both are pinned to **Season 6: Chasing Shadows** (the patch of 2026-12-08; the 2026-12-11 patch was bug fixes only), read on **2026-12-12**.

| File | Family | What it holds | How the engine uses it |
|---|---|---|---|
| `hero-roles.json` | wrong-role (اقرأ خصمك) | every hero on the official gallery, with role and sub-role | its bankable heroes are the options of the family's `bank` in `KNOWLEDGE.md` (`domain/family-bank.ts`) |
| `hero-abilities.json` | odd-ability, template `ability-names` (اقرأ خصمك) | every ability each official hero page lists, with the page's description | the options of the family's `bank` |

## Sources

- **Blizzard's official hero pages.**
  - The gallery is `overwatch.blizzard.com/en-us/heroes/`. Each hero card carries `data-role` and `data-subrole`.
  - Each hero has a page at `/heroes/<hero>/`, listing the abilities in game order with descriptions.
  - All 55 pages were fetched directly.
- **Overwatch Wiki (Fandom).**
  - Each hero's infobox role, its lead sentence («Bastion is a Specialist Damage hero in Overwatch.»), its `ability_name` list (perks included) and its patch history.
  - Pages were read through the MediaWiki API. The URLs cited are the normal wiki pages.
- **Season:** from the official patch notes page (2026-12-08: «Season 6: Chasing Shadows», Hudson added to the Damage roster).

## hero-roles.json

- **55 heroes: 55 verified · 0 single · 0 disputed.** Blizzard and the wiki agree on every role.
  - Damage: 24.
  - Support: 16.
  - Tank: 15.
- **4 heroes are kept out of every question (`bankable: false`, D-040):**
  - **Doomfist:** the wiki patch history says «Moved from Damage to Tank role».
  - **Symmetra:** moved from Support to Damage in 2018 (the wiki's patch history and developer comment).
  - **Sombra:** the wiki says she is the only Damage hero reworked into a Support.
  - **Hudson:** released 2026-12-08, four days before this read. The wiki says he was first teased as a Support.
- **Not counted as a role change:** the 2018 merge of Offense and Defense into Damage (Bastion, Junkrat, Torbjörn, …). That was a rename of the category; no hero moved between Tank, Damage and Support.
- **Sub-roles are recorded but never asked.** Their list changed during 2026 (for example, Hazard moved from Stalwart to Initiator), as the family's description says.

## hero-abilities.json

- **283 abilities: 283 verified · 0 single · 0 disputed.** Every name on a Blizzard page is on the same hero's wiki list.
- **6 rows share a name with another hero.** They are never options:
  - D.Va and D.Mon: Call Mech, Eject!
  - Freja's Take Aim: Ashe has a Take Aim on the wiki.
  - Hanzo's Wall Climb: Kiriko has a Wall Climb on the wiki.
- **The intruder is checked against the hero's perks too.** The wiki list includes perks, so no intruder is one of the asked hero's perks.

## The banks (KNOWLEDGE.md)

Every bank question is written in full: the question, four options (the correct one first), and one reason per wrong option. The engine writes the question and options, and the model only words the rest (`family-bank.ts`). `ai/workbench/scripts/ow_ryo_banks.py` (scratch, not committed) built them and checked:

- **wrong-role: 20 questions.**
  - 10 «مين فيهم مو <الدور>؟» (odd-one-out) and 10 «مين فيهم <الدور>؟» (pick-the-role).
  - Three heroes share one verified role, and the answer has another.
  - No hero answers twice.
  - Each question has a hero whose look or style points to another role (Bastion among Tanks, Ana among Damage snipers, Roadhog beside Junkrat).
- **odd-ability (`ability-names`): 30 questions**, one per hero: «أي قدرة مو حق <البطل>؟».
  - Three of the hero's verified abilities, plus one verified ability of exactly one other hero.
  - The intruder looks like the hero's kit, by name (Swift Step / Swift Strike, Biotic Grasp / Biotic Grenade, Grappling Hook / Grappling Claw) or by idea (Ice Wall / Jagged Wall).
  - No option holds the asked hero's name.
  - **No ability name is in two questions.** The reveal of one question confirms all four of its names, so a shared name would give another question away in the same match (critic, 2026-12-12). The engine has no same-match exclusion, so the bank avoids it.
- **Readings:**
  - wrong-role carries the wiki lead sentence of each of the four heroes.
  - odd-ability carries the intruder's description on its owner's official page, and the asked hero's official ability list.
- **capacity = bank size (20 and 30).** It is honest: the engine never writes a question outside the bank. Once the library holds every entry, the bank repeats.

## Not done

- **No generation or paid batch was run.**
- **Review at every new Season.** A role change or an ability rework can invalidate a row. Re-read the two sources, rerun the builder, and drop any hero whose role moved.
- **Icons:** the `ability-icons` template stays paused. The engine does not compose four icons into one picture.
