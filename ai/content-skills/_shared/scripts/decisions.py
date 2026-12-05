#!/usr/bin/env python3
"""Targeted retrieval from the Owner Content Decisions Ledger.

Returns only the decisions that apply to a request, so a skill never loads the
whole ledger.

  decisions.py --mechanic bomb --world football             # active rules for that context
  decisions.py --mechanic closest --world puzzles --brief    # one line each
  decisions.py --id D-045 D-056                              # exact entries
  decisions.py --status open,conflict                        # what needs the owner
  decisions.py --grep "نص مجرد"                              # keyword search

Matching: an entry applies when, for every filter you pass, its field is `*`
or contains the value. `--strict` drops `*` entries (only entries that name the
context explicitly). Default status: active,conflict,open,paused (superseded hidden; use --status all to see them).
"""
from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from akwaan_env import SKILL_ROOT, find_repo, banner  # noqa: E402

REPO_LEDGER = Path("docs/content/OWNER_CONTENT_DECISIONS.md")
SNAPSHOT_LEDGER = SKILL_ROOT / "references" / "OWNER_CONTENT_DECISIONS.snapshot.md"
HEAD = re.compile(r"^### (D-\d{3,})\s*·\s*(.+)$")
FIELD = re.compile(r"^- (\w+):\s*(.*)$")


def ledger_path() -> tuple[Path, str]:
    repo = find_repo()
    if repo and (repo / REPO_LEDGER).is_file():
        return repo / REPO_LEDGER, "repo"
    if SNAPSHOT_LEDGER.is_file():
        return SNAPSHOT_LEDGER, "snapshot"
    sys.exit("[akwaan] No ledger found (neither repo nor bundled snapshot). Stop and tell the user.")


def parse(text: str) -> list[dict]:
    entries, cur, section = [], None, ""
    for line in text.splitlines():
        if line.startswith("## "):
            section = line[3:].strip()
        m = HEAD.match(line)
        if m:
            cur = {"id": m.group(1), "title": m.group(2).strip(), "section": section}
            entries.append(cur)
            continue
        if cur is None:
            continue
        f = FIELD.match(line)
        if f:
            cur[f.group(1)] = f.group(2).strip()
        elif line.startswith("## ") or line.startswith("---"):
            cur = None
    for e in entries:
        app = {}
        for part in e.get("applies", "").split(";"):
            if "=" in part:
                k, v = part.split("=", 1)
                app[k.strip()] = [x.strip() for x in v.split(",") if x.strip()]
        e["_applies"] = app
    return entries


def matches(e: dict, key: str, value: str | None, strict: bool) -> bool:
    if not value:
        return True
    vals = e["_applies"].get(key, ["*"])
    if "*" in vals:
        return not strict
    return value in vals


def main() -> None:
    ap = argparse.ArgumentParser()
    for k in ("world", "scope", "mechanic", "family"):
        ap.add_argument(f"--{k}")
    ap.add_argument("--type", help="comma list: hard-rule,preference,exception,proposal")
    ap.add_argument("--status", default="active,conflict,open,paused")
    ap.add_argument("--id", nargs="*")
    ap.add_argument("--grep")
    ap.add_argument("--strict", action="store_true")
    ap.add_argument("--brief", action="store_true")
    a = ap.parse_args()

    path, origin = ledger_path()
    text = path.read_text(encoding="utf-8")
    snap = re.search(r"\*\*Snapshot:\*\*\s*(.+)", text)
    print(banner())
    print(f"[ledger] {origin}: {path} — {snap.group(1).strip() if snap else 'version unknown'}")

    entries = parse(text)
    if a.id:
        want = set(a.id)
        sel = [e for e in entries if e["id"] in want]
    else:
        statuses = {s.strip() for s in a.status.split(",")} if a.status != "all" else None
        types = {t.strip() for t in a.type.split(",")} if a.type else None
        sel = []
        for e in entries:
            if statuses and e.get("status") not in statuses:
                continue
            if types and e.get("type") not in types:
                continue
            if not all(matches(e, k, getattr(a, k), a.strict) for k in ("world", "scope", "mechanic", "family")):
                continue
            if a.grep:
                blob = " ".join(str(v) for v in e.values())
                if a.grep.lower() not in blob.lower():
                    continue
            sel.append(e)

    print(f"[ledger] {len(sel)} of {len(entries)} decisions match.\n")
    for e in sel:
        if a.brief:
            print(f"{e['id']} [{e.get('type')}/{e.get('status')}] {e['title']} — {e.get('applies','')}")
            continue
        print(f"{e['id']} · {e['title']}")
        for k in ("date", "applies", "type", "status", "supersedes", "enforced", "decision", "amendment", "rationale"):
            if e.get(k):
                print(f"  {k}: {e[k]}")
        print()


if __name__ == "__main__":
    main()
