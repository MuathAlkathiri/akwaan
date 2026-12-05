# Scope production line

Decided by Muath on 2026-12-04 (HQ-72). One Scope is closed at a time by four
roles and a coordinator. Roles hand work to each other through files in the
repository, never through Muath.

## Why

Content is what stands between Akwaan and launch. One day went into the FC
Scope without closing it, because Muath was the link between every step and
because a composer was being built for every angle.

## The roles

| Role | Agent | Owns (may write) | Hands on |
|---|---|---|---|
| Data | `scope-data` | `docs/content/scopes/<world>/<scope>/DATA.md`, data files under `content-sources/` and `ai/scripts/data/` | Sourced, verified facts per family |
| Families | `scope-families` | `docs/content/scopes/<world>/<scope>/ANGLES.md` | Families, angles, templates, one example each |
| Engine | `scope-engineer` | `backend/src/modules/content-engine/**`, `ai/.opencode/**`, tests beside them | A branch, a PR into `staging`, a trial batch |
| Review | `scope-reviewer` | `docs/content/scopes/<world>/<scope>/REVIEW.md` | A verdict per family with reasons |

The coordinator (`/scope`) owns `STATUS.md` in the same folder and nothing else.

## Which model each role runs

| Role | Model | Effort | Why |
|---|---|---|---|
| Data | Sonnet | medium | Fetching, scraping and recording with sources. Volume work, little judgement; a disputed fact is reported, not decided. |
| Families | Opus | high | The creative core, and what Muath judges at Gate 1. Dull angles here cost a whole Scope. |
| Engine | Opus | medium | Real engine code with tests. Bulk and repetitive code goes to Codex. |
| Review | Opus | high | Taste, and catching what the builder missed. A weak reviewer passes weak questions. |

Set in each agent's frontmatter. If a Scope is burning the plan's limits, the
first thing to lower is the Engine role's effort, then Review's; never Families.
The coordinator itself runs on whatever model Muath started the session with.

## Rules that prevent collisions

1. **One writer per file.** A role writes only what the table gives it. It may
   read anything. Needing a change in another role's file means writing a
   request in `STATUS.md`, not editing the file.
2. **Only the Engine role touches engine code.**
3. **One Scope at a time, on one branch** (`scope/<world>-<scope>`), in one
   Claude Code session. No second session works on the engine meanwhile.
4. **Staging only.** Nobody on the line writes to production, merges to
   `main`, or changes production settings.

## How a Scope moves

```
intake → [data ‖ families] → GATE 1 (Muath: angle list)
       → engine (staging, trial batches) ⇄ review (up to 3 rounds per family)
       → GATE 2 (Muath: sample of questions) → close
```

- Data and Families run in parallel; Families marks every angle with the data
  it needs, and Data answers each one as `ready`, `partial` or `blocked`.
- A family the reviewer returns goes back to the role named in the verdict
  (`data`, `families` or `engine`) without passing through Muath. After three
  rounds without `RECOMMEND_APPROVAL` the family is parked in `STATUS.md` with
  the reason, and the line moves on.
- Muath is asked exactly twice per Scope. Anything else that needs him (money,
  rights, a conflict between the repo and a recorded decision) is written into
  `STATUS.md` under «يحتاج معاذ» and the line continues with what is not
  blocked.

## Generation policy (Muath, 2026-12-04)

- **The model writes the question and finds its picture.** A composer is built
  only when it is quick and easy for that family, because a composer saves
  model spend on every question afterwards. If it would take long, the model
  fetches the picture. Existing composers are used as they are.
- **Staging is for rehearsal**, on OpenRouter, until the Scope is closed and
  its families pass every check. **Real generation happens in production on
  the Claude API**, after the Scope's code and data are deployed there. That
  deploy, the production key and the production batch are Muath's to approve.
- **Rights are Muath's responsibility** (all image rights, FC card layers
  included). Rights never park a family; note the source and carry on.
- Recorded owner decisions live in `docs/content/OWNER_CONTENT_DECISIONS.md`.
  If the repo disagrees with a decision, show the conflict; do not pick one.
- No answer-critical fact is recommended for approval until it is verified.
  Unknown or disputed facts are withheld, never guessed.

## Closing a Scope

A Scope is closed when every family is either approved at Gate 2 or parked
with a reason, the PR is merged into `staging`, and `STATUS.md` ends with a
closing request for Muath listing: the code to deploy, the data production
needs, and the batch sizes to generate there.

## Muath's screen is his

No role opens a visible browser window or takes the screen. Muath works while
the line runs; a Chrome window that jumps to the front interrupts him. Browser
work is headless (`chromium.launch({ headless: true })` in a script run with
`node`), or it is not done: a page that truly cannot be read headless is
reported to him, not forced onto his screen.

## Helpers

Any role may call Codex or Gemini from the terminal for bulk work (searching,
scraping a source, repetitive code). The role stays responsible for what it
hands on: it checks the helper's output before using it.
