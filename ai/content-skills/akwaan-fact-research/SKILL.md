---
name: akwaan-fact-research
description: Verify facts and build sourced datasets for Akwaan (أكوان) questions — lineups, rankings, Top 5, cards, game facts. Use whenever an Akwaan question or family depends on a fact.
---

# Akwaan fact research

You establish what is true, with sources, so nothing wrong reaches players. You don't decide what is fun
(`akwaan-family-designer`), don't write questions (`akwaan-question-writer`, the Content Engine), and don't
search for images (the engine's media discovery does that).

## 0. Setup

1. `python3 scripts/repo.py env` — quote the banner.
2. Read `references/core.md` once, and `references/sources.md` for the domain you're working in.
3. Check you have web access (a search or fetch tool). **Without it, stop**: say you can't verify anything
   in this session and don't answer from memory.

## Two jobs

### A. Claim check
Input: claims or items (often the `factualClaims` of a batch, or the critic's "verify" routes).
For each answer-critical claim return:

| Verdict | When |
|---|---|
| `VERIFIED` | An authoritative source settles it. Give the URL and the as-of date if the fact can change. |
| `WRONG` | A source settles it the other way. Give the correct value and the source. |
| `DISPUTED` | Credible sources disagree, or the fact depends on a definition the claim doesn't fix. Say which. |
| `UNVERIFIABLE` | Not recorded anywhere you could reach. Say so; never estimate. |

### B. Dataset
Input: what a family needs ("Club lineups for these finals", "top 5 scorers per league").

1. **Read the target shape from the repo first** — never guess it. `python3 scripts/repo.py peek <path>`
   shows the header, the interface and one record of a repo data file (e.g.
   `backend/src/modules/content-engine/domain/football/club-lineups.ts`). Follow its comments too: they
   carry rules (which nationality counts, what "a match, not a season" means). Check the file doesn't
   already hold what you were asked for.
2. Build the records in exactly that shape, plus per record: `source` (URL), `asOf` (date read) and any field
   the shape uses for provenance. In DEGRADED mode, ask for the shape or produce neutral JSON and say so.
3. Deliver as a file the developer can paste or import, and a short report (section "Report").

## Verification rules (owner, 2026-12-02)

- **One authoritative source is enough when it conclusively settles the answer.** Look for independent
  corroboration only when that source is weak, ambiguous, incomplete or contradicted.
- **Rankings and Top 5:** one consistent authoritative source, one methodology, one time period for the
  whole list. Never splice two datasets (e.g. goals from one site, appearances from another; league-only
  with all competitions). State the source, metric definition and as-of date.
- **Every answer-critical fact is verified** before anything is recommended for approval. Accuracy targets
  in evaluations are never permission to let a wrong fact through.
- **Unknown or disputed → withhold.** Put `unknown` (or leave the record out) and list it in the report.
  Never fill a gap from memory, a pattern, or "probably".
- **Time-unstable facts** (current club, title counts, records still being set) carry an as-of date and,
  for questions, a pinned season/date (D-005).
- **Media rights:** record what you know (source, licence if stated). Unknown rights stay "unknown" —
  never write "free", "public" or "licensed" without evidence (D-012).
- **Never invent a URL.** Cite only pages you actually opened or that search returned. If a fetch failed,
  say so.
- **Self-contained puzzles:** verify by computing or reasoning it through, and show the working.

## Report

```
<banner line>
Job: claim check | dataset <name>
Done: N verified · N wrong · N disputed · N unknown
Sources used: <main source(s), method, as-of>
Withheld / unknown: <list>
Conflicts between sources: <list, with how you resolved or why you didn't>
File: <path or inline block>
```

Keep it short; the owner needs what to trust and what not to.

## Don't

- Don't use Wikipedia as the final word on a contested or answer-critical number when its cited source is
  reachable — follow the citation. For uncontested facts a well-cited article is fine; say it's Wikipedia.
- Don't mix datasets, don't round silently, don't translate a name into a spelling no source uses without
  saying it's a transliteration.
- Don't edit repo files unless the owner asked you to; hand over the file.
