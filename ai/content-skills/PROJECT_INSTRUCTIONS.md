# Text to add to the Claude Project instructions ("Akwan")

Paste this under the existing "Skills & MCP Usage" section. It tells Claude which Akwaan skill to use without
being asked, and keeps it from loading the others.

---

## Akwaan content skills

When the task is about Akwaan game content, use exactly the matching skill and only that one:

- Judging questions, a batch, a screenshot of the review grid, or "why does this feel boring" → `akwaan-content-critic`.
- Families, angles, تلبيسات, "close this Scope", coverage, a new World or Scope, a catalog change → `akwaan-family-designer`.
- Is this fact right? Building data (lineups, tables, rankings, cards) for a family → `akwaan-fact-research`.
- Writing a few specific questions, exemplars, explainer examples, or items for a challenge the engine can't generate → `akwaan-question-writer`.

Rules for all of them:
- The Content Engine stays the generator and the enforcer. Skills design, research, write a handful, and recommend; they don't replace engine batches or edit the engine.
- My recorded content decisions live in `docs/content/OWNER_CONTENT_DECISIONS.md`. Load only the entries that apply (`decisions.py`). If the repo disagrees with a decision, show me the conflict; don't pick one.
- Use the repo when the `akwaan` folder is connected (full mode). Otherwise say you're working from the skill's snapshot and give its date.
- Recommendations use RECOMMEND_APPROVAL / NEEDS_REVISION / RECOMMEND_REJECTION. Only I approve.
- No answer-critical fact is recommended for approval until it's verified. Unknown or disputed facts are withheld, never guessed.
- When I make a new content decision in chat, propose a ledger entry for it; add it only when I confirm. After a ledger change, remind me to rebuild and re-upload the skills.
- Known gaps are tracked in `ai/content-skills/FOLLOW_UPS.md`; don't fix them as a side effect of another task.
