#!/usr/bin/env python3
"""Targeted, read-only views of the Akwaan content system — never whole files.

  repo.py env                                   # FULL or DEGRADED, repo commit, snapshot date
  repo.py world football                        # board of a World: scopes + signature mechanic + catalogs
  repo.py mechanic bomb                         # manifest status, engine-generatable?, answer mode, profile path
  repo.py headings bomb                         # headings of that mechanic's SKILL.md (pick what to read)
  repo.py section bomb "Prompt"                 # one section of the mechanic SKILL.md (heading contains text)
  repo.py section-file <repo-relative.md> "Taste"   # one section of any repo markdown file
  repo.py families football/premier-league      # family table (key, name, status, EXCELLENT mechanics, capacity)
  repo.py family football/premier-league career-path   # one family's full JSON
  repo.py coverage football/premier-league      # active EXCELLENT families per mechanic on that World's board
  repo.py gaps                                  # Scopes with no family catalog
  repo.py peek <repo-relative-file> [grep]      # header + first record of a data file, or lines around a match

In DEGRADED mode (no repo) the commands that have a bundled snapshot answer from
it and say so; the others stop and say what's missing. Nothing here writes.
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from akwaan_env import SKILL_ROOT, banner, find_repo, mode  # noqa: E402

MANIFEST = Path("ai/.opencode/authoring-manifest.json")
GEN_SPEC = Path("backend/src/modules/content-engine/domain/generation-specification.ts")
SNAP = SKILL_ROOT / "references" / "repo-snapshot.json"
BLOCK = re.compile(r"```akwaan-families\n(.*?)```", re.S)


def die(msg: str) -> None:
    print(msg)
    sys.exit(2)


class Source:
    def __init__(self) -> None:
        self.repo = find_repo()
        self.snap = None
        if not self.repo:
            if SNAP.is_file():
                self.snap = json.loads(SNAP.read_text(encoding="utf-8"))
            else:
                die("[akwaan] No repo and no bundled repo-snapshot.json. Tell the user the skill can't see the content system.")

    # ---- manifest -------------------------------------------------------
    def manifest(self) -> dict:
        if self.repo:
            return json.loads((self.repo / MANIFEST).read_text(encoding="utf-8"))
        return self.snap["manifest"]

    def generatable(self) -> dict:
        """mechanic -> answer mode, read from the engine's one map (MECHANIC_ANSWER_MODES)."""
        if self.repo:
            p = self.repo / GEN_SPEC
            if not p.is_file():
                return {}
            t = p.read_text(encoding="utf-8")
            m = re.search(r"MECHANIC_ANSWER_MODES\s*=\s*\{(.*?)\}\s*as const", t, re.S)
            if not m:
                return {}
            body = re.sub(r"//[^\n]*", "", m.group(1))
            return {k.strip("'\" "): v for k, v in re.findall(r"([\w'\-]+)\s*:\s*'([\w_]+)'", body)}
        return self.snap["generatable"]

    # ---- families -------------------------------------------------------
    def catalog(self, scope_key: str) -> dict | None:
        if self.repo:
            sc = self.manifest()["scopes"].get(scope_key)
            if not sc:
                die(f"Unknown scope '{scope_key}'. Use world/scope, e.g. football/premier-league.")
            p = self.repo / sc["knowledgePath"]
            if not p.is_file():
                return None
            m = BLOCK.search(p.read_text(encoding="utf-8"))
            return json.loads(m.group(1)) if m else None
        return self.snap["catalogs"].get(scope_key)

    def read_md(self, rel: str) -> str:
        if not self.repo:
            die(f"[akwaan] DEGRADED mode: can't read {rel} without the repo. Use the bundled references instead and say so.")
        p = self.repo / rel
        if not p.is_file():
            die(f"Not found in repo: {rel}")
        return p.read_text(encoding="utf-8")


def excellent(fam: dict) -> list[str]:
    return [k for k, v in fam.get("mechanicFit", {}).items() if v == "EXCELLENT"]


def fam_status(fam: dict) -> str:
    s = fam.get("status", "active")
    pf = fam.get("pausedFor")
    return f"{s} (paused for {','.join(pf)})" if pf else s


def sections(text: str) -> list[tuple[int, str, int]]:
    out, in_code = [], False
    lines = text.splitlines()
    for i, line in enumerate(lines):
        if line.startswith("```"):
            in_code = not in_code
        if not in_code:
            m = re.match(r"^(#{1,4})\s+(.*)", line)
            if m:
                out.append((len(m.group(1)), m.group(2).strip(), i))
    return out


def print_section(text: str, needle: str, max_lines: int = 160) -> None:
    lines = text.splitlines()
    heads = sections(text)
    hit = [h for h in heads if needle.lower() in h[1].lower()]
    if not hit:
        print("No heading contains that text. Headings:\n" + "\n".join("  " * (l - 1) + h for l, h, _ in heads))
        return
    lvl, title, start = hit[0]
    end = len(lines)
    for l, _, i in heads:
        if i > start and l <= lvl:
            end = i
            break
    chunk = lines[start:end]
    print("\n".join(chunk[:max_lines]))
    if len(chunk) > max_lines:
        print(f"\n… {len(chunk) - max_lines} more lines (section truncated; ask for a narrower heading).")


def main() -> None:
    if len(sys.argv) < 2 or sys.argv[1] in ("-h", "--help"):
        print(__doc__)
        return
    cmd, args = sys.argv[1], sys.argv[2:]
    print(banner())
    if cmd == "env":
        print(json.dumps(mode(), ensure_ascii=False, indent=2))
        return
    src = Source()
    man = src.manifest()
    gen = src.generatable()

    if cmd == "mechanic":
        k = args[0]
        mech = man["mechanics"].get(k)
        if not mech:
            alias = [m for m, v in man["mechanics"].items() if k in v.get("aliases", [])]
            mech = man["mechanics"].get(alias[0]) if alias else None
            k = alias[0] if alias else k
        if not mech:
            die(f"Unknown mechanic '{args[0]}'. Known: {', '.join(man['mechanics'])}")
        print(json.dumps({"mechanic": k, **mech,
                          "engineGeneratable": k in gen,
                          "engineAnswerMode": gen.get(k)}, ensure_ascii=False, indent=2))
        if k not in gen:
            print("NOTE: the Content Engine cannot generate this mechanic at this commit (absent from MECHANIC_ANSWER_MODES).")
    elif cmd in ("headings", "section"):
        k = args[0]
        mech = man["mechanics"].get(k) or die(f"Unknown mechanic '{k}'")
        text = src.read_md(mech["profile"])
        if cmd == "headings":
            for l, h, _ in sections(text):
                print("  " * (l - 1) + h)
        else:
            print_section(text, args[1])
    elif cmd == "section-file":
        print_section(src.read_md(args[0]), args[1])
    elif cmd == "world":
        w = args[0]
        world = man["worlds"].get(w) or die(f"Unknown world '{w}'")
        sig = [m for m, v in man["mechanics"].items() if v.get("boundWorld") == w]
        shared = [m for m, v in man["mechanics"].items() if v.get("category") == "SHARED" and v.get("status") == "AUTHORABLE"]
        print(f"World {w}: signature={sig or 'none'} · shared authorable={shared}")
        print(f"engine-generatable now: {[m for m in sig + shared if m in gen]}")
        for s in world["scopes"]:
            cat = src.catalog(f"{w}/{s}")
            n = len(cat["families"]) if cat else 0
            print(f"  {s:28} families={n if cat else 'NO CATALOG'}")
    elif cmd == "families":
        cat = src.catalog(args[0])
        if not cat:
            print(f"{args[0]}: no akwaan-families catalog — the engine can't generate this Scope.")
            return
        print(f"{args[0]} — {len(cat['families'])} families")
        print("key | name | status | EXCELLENT for | capacity")
        for f in cat["families"]:
            print(f"{f['familyKey']} | {f.get('name','')} | {fam_status(f)} | {','.join(excellent(f)) or '—'} | {f.get('capacity','?')}")
    elif cmd == "family":
        cat = src.catalog(args[0]) or die("No catalog.")
        f = [x for x in cat["families"] if x["familyKey"] == args[1]]
        if not f:
            die(f"No family '{args[1]}' in {args[0]}.")
        if src.snap and "description" not in f[0]:
            print("(snapshot holds a summary only; the full family JSON needs the repo)")
        print(json.dumps(f[0], ensure_ascii=False, indent=2))
    elif cmd == "coverage":
        w = args[0].split("/")[0]
        board = [m for m, v in man["mechanics"].items() if v.get("boundWorld") == w] + \
                [m for m, v in man["mechanics"].items() if v.get("category") == "SHARED" and v.get("status") == "AUTHORABLE"]
        cat = src.catalog(args[0])
        print(f"{args[0]} — board: {board}")
        for m in board:
            fams = [f for f in (cat or {}).get("families", []) if f.get("mechanicFit", {}).get(m) == "EXCELLENT"]
            live = [f for f in fams if f.get("status", "active") == "active" and m not in (f.get("pausedFor") or [])]
            cap = sum(int(f.get("capacity", 0) or 0) for f in live)
            print(f"  {m:20} active EXCELLENT families={len(live):3}  declared capacity={cap:5}  "
                  f"{'(engine can generate)' if m in gen else '(NOT engine-generatable)'}")
            print("    " + ", ".join(f["familyKey"] for f in live))
    elif cmd == "peek":
        text = src.read_md(args[0])  # works for any text file
        lines = text.splitlines()
        if len(args) > 1:
            hits = [i for i, l in enumerate(lines) if args[1].lower() in l.lower()]
            print(f"{len(hits)} matches for '{args[1]}' in {args[0]}")
            for i in hits[:8]:
                print(f"--- line {i + 1}")
                print("\n".join(lines[max(0, i - 3): i + 12]))
        else:
            # header comment + interface + first array element
            end = next((i for i, l in enumerate(lines) if re.search(r"=\s*\[\s*$", l)), min(len(lines), 120))
            first_close = next((i for i in range(end + 1, len(lines)) if re.match(r"^\s{2}\},?\s*$", lines[i])), end + 40)
            print("\n".join(lines[: min(first_close + 1, end + 60)]))
            print(f"\n… file has {len(lines)} lines; use 'peek <file> <text>' to look for an entry.")
    elif cmd == "gaps":
        missing = [s for s in man["scopes"] if not src.catalog(s)]
        print(f"{len(missing)} of {len(man['scopes'])} Scopes have no family catalog:")
        for s in missing:
            print("  " + s)
    else:
        print(__doc__)


if __name__ == "__main__":
    main()
