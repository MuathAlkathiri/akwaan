"""Locate the Akwaan repo and the bundled snapshot; report which one is in use.

Shared by every Akwaan content skill. Stdlib only, so it runs anywhere Python 3.8+ does.

Mode rules (owner decision, 2026-12-02):
  * full     — the repo is reachable. Repo files win over the bundled snapshot.
  * degraded — no repo. Bundled snapshot is used and its date is always printed.
"""
from __future__ import annotations

import json
import os
import subprocess
from pathlib import Path

SKILL_ROOT = Path(__file__).resolve().parent.parent  # <skill>/ (scripts/ lives inside)
MARKER = Path("ai/.opencode/authoring-manifest.json")


def _candidates():
    env = os.environ.get("AKWAAN_REPO")
    if env:
        yield Path(env).expanduser()
    here = Path.cwd().resolve()
    for p in [here, *here.parents]:
        yield p
    home = Path.home()
    for rel in ("akwaan", "mnt/akwaan", "code/akwaan", "projects/akwaan"):
        yield home / rel
    # The skill may itself live inside the repo (ai/content-skills/<skill>/).
    for p in SKILL_ROOT.parents:
        yield p


def find_repo() -> Path | None:
    seen = set()
    for p in _candidates():
        try:
            key = str(p)
            if key in seen:
                continue
            seen.add(key)
            if (p / MARKER).is_file():
                return p
        except OSError:
            continue
    return None


def repo_commit(repo: Path) -> str:
    try:
        out = subprocess.run(
            ["git", "-C", str(repo), "rev-parse", "--short", "HEAD"],
            capture_output=True, text=True, timeout=10,
        )
        if out.returncode == 0:
            return out.stdout.strip()
    except Exception:
        pass
    return "unknown"


def snapshot_info() -> dict:
    f = SKILL_ROOT / "references" / "SNAPSHOT.json"
    if f.is_file():
        try:
            return json.loads(f.read_text(encoding="utf-8"))
        except ValueError:
            pass
    return {"date": "unknown", "commit": "unknown", "note": "SNAPSHOT.json missing — rebuild the skill"}


def mode() -> dict:
    repo = find_repo()
    snap = snapshot_info()
    if repo:
        return {"mode": "full", "repo": str(repo), "commit": repo_commit(repo), "snapshot": snap}
    return {"mode": "degraded", "repo": None, "commit": None, "snapshot": snap}


def banner(m: dict | None = None) -> str:
    m = m or mode()
    s = m["snapshot"]
    if m["mode"] == "full":
        return f"[akwaan] FULL mode — repo {m['repo']} @ {m['commit']} (bundled snapshot {s.get('date')} @ {s.get('commit')} ignored)"
    return (f"[akwaan] DEGRADED mode — repo not found; using bundled snapshot {s.get('date')} @ {s.get('commit')}. "
            "Say this to the user. Set AKWAAN_REPO=/path/to/akwaan to use the live repo.")


if __name__ == "__main__":
    m = mode()
    print(banner(m))
    print(json.dumps(m, ensure_ascii=False, indent=2))
