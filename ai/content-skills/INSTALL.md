# Installing the Akwaan content skills

Four ZIPs, each installable on its own: `akwaan-content-critic.zip`, `akwaan-family-designer.zip`,
`akwaan-fact-research.zip`, `akwaan-question-writer.zip` (built into `ai/content-skills/dist/`).

## Claude Desktop / claude.ai (any authorised account)

1. Make sure **Code execution and file creation** is on — skills that run scripts need it.
2. Open **Customize > Skills**, click **+**, then **+ Create skill**, then **Upload a skill**, and choose one ZIP.
   Repeat for each skill you want. Each ZIP holds the skill folder at its top level, as Claude expects.
3. Toggle the uploaded skills on. Uploaded skills are private to the account that uploaded them; on a Team or
   Enterprise plan they can be shared or provisioned by an owner.
4. To update: delete the old version and upload the new ZIP (or upload under the same name if your client
   offers replace). Always reinstall after `build.py` produces a new snapshot.

Source: Anthropic Help Center, "Use skills in Claude" and "How to create custom skills".

## Full mode vs degraded mode

| Where you use it | Mode | What to do |
|---|---|---|
| Claude Code inside the repo | Full | Nothing — the scripts find the repo. Skills uploaded to your account also sync into Claude Code. |
| Claude Desktop chat with the `akwaan` folder connected (device shell available) | Full | The skill runs the repo's own scripts through the device shell (`~/mnt/akwaan/ai/content-skills/_shared/scripts/…`). |
| Claude Desktop / web / phone with no folder connected | Degraded | Works from the bundled snapshot; every answer states the snapshot date. Facts and the ledger may be stale. |
| Another account | Same as above | Upload the four ZIPs to that account; nothing account-specific is inside them. |

To force a repo path: set `AKWAAN_REPO=/path/to/akwaan` in the environment where the scripts run.

## Codex and Gemini (Antigravity)

Not switched over yet, on purpose: the existing `.agents/skills/akwaan-content*` stay in place until these are
validated with those agents. To try them, point the agent at `ai/content-skills/dist/<skill>/SKILL.md`
(the folder is self-contained; scripts need Python 3.8+). Replacing the old `.agents` skills needs the owner's
approval.

## Rebuilding

```
python3 ai/content-skills/build.py --check
```

Rebuild after changing the ledger, a family catalog, a mechanic `SKILL.md`, the engine's generatable map,
or any skill file. The build refuses a description over 200 characters (the upload limit) or a frontmatter
name that doesn't match the folder.
