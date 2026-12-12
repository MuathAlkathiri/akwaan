# Valorant — sourced data

| File | Family | What it holds | How the engine uses it |
|---|---|---|---|
| `agents.json` | wrong-role, ability-owner (اقرأ خصمك) | every agent's role and its ability names by slot (C, Q, E, X, passive) | the two families' `bank` in `KNOWLEDGE.md` is built from it and checked against it by `video-games-family-catalog.spec.ts` |

## agents.json (read 2026-12-12)

- **30 agents, all verified.** Two sources agree on every agent's role and every non-passive ability name:
  1. **Riot's official agent pages**, `https://playvalorant.com/en-us/agents/<agent>/` (KAY/O is `kay-o`). Each page prints `ROLE` and the four ability titles. Read 2026-12-12; the pages carry no patch number.
  2. **The game files**, through `https://valorant-api.com/v1/agents?isPlayableCharacter=true` (a community API that serves the client's own data). Client `release-13.11`, version `13.11.00.6022148`, build date 2026-11-24, from `https://valorant-api.com/v1/version`.
- **Pinned to release-13.11.** Riot changes kits: Harbor's C is Storm Surge here (Cascade before Patch 11.10). Re-read both sources before trusting a row after a new patch.
- **Roles:** Duelist 9 (Hush, Iso, Jett, Neon, Phoenix, Raze, Reyna, Waylay, Yoru) · Initiator 7 (Breach, Fade, Gekko, KAY/O, Skye, Sova, Tejo) · Controller 7 (Astra, Brimstone, Clove, Harbor, Miks, Omen, Viper) · Sentinel 7 (Chamber, Cypher, Deadlock, Killjoy, Sage, Veto, Vyse).
- **Single-source rows:** only the 8 passives (Terror Trails, Globule, Focus, Drift, Battery, Inner Fire, Vitality, Toxin), which the official pages don't list. No bank entry uses a passive.
- **Disputed rows:** none. Spelling differences only, not disputes:
  - The official pages print most names in capitals (CURVEBALL, ALARMBOT). The files spell Yoru's and Killjoy's in capitals too (FAKEOUT, ALARMBOT). The bank writes them in title case: Fakeout, Blindside, Gatecrash, Alarmbot, Turret.
  - Clove: files «Pick-me-up», page «Pick-Me-Up»; the bank uses the page's.
  - Harbor's page titles its E «COVE (COVE SMOKE)»; Astra's page joins passive and ultimate as «ASTRAL FORM / COSMIC DIVIDE».
- **Slots:** valorant-api names them Grenade (C), Ability1 (Q), Ability2 (E), Ultimate (X). Neither source marks which one is the Signature, so the bank does not claim it.
- **How it was read:** the official pages are server-rendered; the role and ability titles were parsed from their embedded page data. The readings in the bank quote each page's ability title and the first sentence of its description.

## What the banks take

- **wrong-role (20):** four agents, three of one role and one of another. Every role comes from this file.
- **ability-owner (38):** 29 «<ability> لأي عميل؟» with four same-role agents, and 9 «أي قدرة مو حق <agent>؟» with the agent's three non-ultimate abilities plus one from a same-role agent.
- **Left out:** ultimates (that is `recognize-sound`'s ground, D-133), passives, Tailwind and Updraft (everyone knows them), and names that give their agent away: Viper's Poison Cloud, Toxic Screen and Snake Bite, Sage's Healing Orb, and KAY/O's slash names (FRAG/ment, FLASH/drive, ZERO/point). No ability name contains an agent's name.

Media: none. Both families are text.
