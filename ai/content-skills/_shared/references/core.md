# Akwaan content — shared core

Read this once per task. It's short on purpose: the details live in the repo and in the ledger, and you
retrieve only the slice you need.

## What Akwaan is (one paragraph)

A Saudi social party game: two teams, one shared screen, every player on their phone. A match runs across
three **Worlds** (عوالم) the group picked; each World has **Scopes** (سكوبات — e.g. football/premier-league)
and a board of challenges: the shared ones (اقرأ خصمك · مين أقرب · القنبلة) plus the World's own signature
(توب 5 for football, إكس أو المتحرك for puzzles, الكومبو for anime, المرحلة for video games…). Content
exists to create a moment at the table — a bluff, a fast recognition, a near-miss guess, an argument — not to
test trivia for its own sake.

## Who does what

| Layer | Owner | Skills may… |
|---|---|---|
| Families, angles, data the engine composes from | design (owner + family designer) | propose; write catalog JSON only after the owner approves |
| Generating candidates, screening, quality judging, fact checks, image search | **Content Engine** (`backend/src/modules/content-engine/`) | read its contracts; **never** re-implement or replace them |
| Verified datasets (lineups, tables, cards) | fact research | build files with sources; never invent |
| Off-engine items (exemplars, explainer examples, mechanics the engine can't generate yet) | question writer | write a handful, in the real contract shape |
| Judging taste before the owner clicks | content critic | recommend only |
| Approval | **the owner, in the admin review grid** | never claim approval |

## Precedence when sources disagree

1. The owner's words in this conversation.
2. The decisions ledger (`decisions.py`) — the owner's recorded decisions.
3. The repo at its current commit (mechanic `SKILL.md`, `WORLD.md`, `SCOPE.md`/`KNOWLEDGE.md`, engine code).
4. The bundled snapshot in this skill — only when the repo isn't reachable, and always say its date.

If 2 and 3 disagree, **don't pick one silently**: report it as a conflict and, if it's new, propose a ledger
entry with `status: conflict`.

## Retrieval — load slices, not files

```
python3 scripts/repo.py env                         # FULL or DEGRADED — run first, quote the banner line
python3 scripts/decisions.py --mechanic bomb --world football --brief    # then --id for the ones you need
python3 scripts/repo.py mechanic bomb               # manifest status + can the engine generate it?
python3 scripts/repo.py headings bomb               # then: repo.py section bomb "<heading>"
python3 scripts/repo.py families football/la-liga   # family table — never open KNOWLEDGE.md whole
python3 scripts/repo.py family football/la-liga career-path
python3 scripts/repo.py coverage football/la-liga
```

**Where to run them.** Run the scripts from this skill's folder. If `env` says DEGRADED but the repo is on
the user's computer and you have a device shell (Claude Desktop with the `akwaan` folder connected), run the
repo's own copy there instead — same commands, full mode:
`cd ~/mnt/akwaan && python3 ai/content-skills/_shared/scripts/repo.py env` (and `decisions.py`, likewise).
Only fall back to the snapshot when neither is reachable.

Never read a whole `KNOWLEDGE.md` (up to ~96 KB), the whole roadmap (8,000+ lines), the whole ledger, or
anything under `ai/.opencode/legacy/`, `_superseded/`, or the `~/akwaan-engine` worktree (stale).

If Python isn't available, open `references/OWNER_CONTENT_DECISIONS.snapshot.md` and read only the
section headed with your mechanic, plus "Global".

## Words

See `glossary.md` when an Arabic term or repo key is unfamiliar.

## Non-negotiables shared by every skill

- **Never invent a fact, a source, a URL, a licence or a decision.** Unknown stays unknown.
- **Never present your inference as the owner's rule.** Label it a proposal.
- **Don't generalize one rejected example into a global rule.** Keep it at the level the owner stated it.
- **Player-facing text:** friendly Saudi dialect, Western digits (1 2 3). Internal difficulty words never shown.
- **Read-only by default.** Don't edit the repo, the engine, the database or production. Hand changes to the
  owner as proposals or files he can apply.
