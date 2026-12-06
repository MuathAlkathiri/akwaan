#!/usr/bin/env python3
"""Package the Akwaan content skills.

Run from anywhere inside the repo:

    python3 ai/content-skills/build.py            # builds dist/<skill>/ and dist/<skill>.zip for every skill
    python3 ai/content-skills/build.py --check    # build + self-test the bundled scripts in DEGRADED mode

What it does, per skill folder (any folder here with a SKILL.md):
  1. copies the skill's own files (minus evals/),
  2. adds _shared/scripts and _shared/references,
  3. snapshots the ledger (docs/content/OWNER_CONTENT_DECISIONS.md),
  4. writes references/repo-snapshot.json (manifest, engine-generatable map, family-catalog summaries),
  5. stamps references/SNAPSHOT.json with date + commit,
  6. zips dist/<skill>/ as dist/<skill>.zip (top-level folder = skill name), for Claude Desktop upload.

Read-only towards the rest of the repo. Writes only under ai/content-skills/dist/.
"""
from __future__ import annotations

import datetime as dt
import json
import os
import re
import shutil
import subprocess
import sys
import zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO = HERE.parent.parent
DIST = HERE / "dist"
SHARED = HERE / "_shared"
LEDGER = REPO / "docs/content/OWNER_CONTENT_DECISIONS.md"
MANIFEST = REPO / "ai/.opencode/authoring-manifest.json"
GEN_SPEC = REPO / "backend/src/modules/content-engine/domain/generation-specification.ts"
BLOCK = re.compile(r"```akwaan-families\n(.*?)```", re.S)
SKIP = {"evals", "__pycache__", ".DS_Store"}


def commit() -> str:
    try:
        return subprocess.run(["git", "-C", str(REPO), "rev-parse", "--short", "HEAD"],
                              capture_output=True, text=True, timeout=10).stdout.strip() or "unknown"
    except Exception:
        return "unknown"


def generatable() -> dict:
    t = GEN_SPEC.read_text(encoding="utf-8")
    m = re.search(r"MECHANIC_ANSWER_MODES\s*=\s*\{(.*?)\}\s*as const", t, re.S)
    body = re.sub(r"//[^\n]*", "", m.group(1)) if m else ""
    return {k.strip("'\" "): v for k, v in re.findall(r"([\w'\-]+)\s*:\s*'([\w_]+)'", body)}


def repo_snapshot() -> dict:
    man = json.loads(MANIFEST.read_text(encoding="utf-8"))
    cats = {}
    for key, sc in man["scopes"].items():
        p = REPO / sc["knowledgePath"]
        if not p.is_file():
            continue
        m = BLOCK.search(p.read_text(encoding="utf-8"))
        if not m:
            continue
        data = json.loads(m.group(1))
        cats[key] = {"version": data.get("version"), "scope": data.get("scope"), "families": [
            {k: f.get(k) for k in ("familyKey", "name", "description", "playerSolve", "modality",
                                   "mechanicFit", "answerModes", "capacity", "status", "pausedFor")
             if f.get(k) is not None}
            | {"variants": [v.get("key") for v in f.get("variants", [])]}
            for f in data["families"]]}
    types = (REPO / "backend/src/modules/content-engine/domain/canonical-family.types.ts").read_text(encoding="utf-8")
    def enum(name):
        m = re.search(name + r"\s*=\s*\[(.*?)\]", types, re.S)
        return re.findall(r"'([^']+)'", m.group(1)) if m else []
    rules = {"mechanicFitRatings": enum("MECHANIC_FIT_RATINGS"), "statuses": enum("FAMILY_GENERATION_STATUSES")}
    return {"manifest": man, "generatable": generatable(), "catalogs": cats, "familyRules": rules}


def copytree(src: Path, dst: Path) -> None:
    for p in src.rglob("*"):
        if any(part in SKIP for part in p.relative_to(src).parts):
            continue
        t = dst / p.relative_to(src)
        if p.is_dir():
            t.mkdir(parents=True, exist_ok=True)
        else:
            t.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(p, t)


def check_frontmatter(skill: Path) -> None:
    t = (skill / "SKILL.md").read_text(encoding="utf-8")
    fm = re.match(r"^---\n(.*?)\n---\n", t, re.S)
    if not fm:
        sys.exit(f"{skill.name}: SKILL.md must start with YAML frontmatter")
    name = re.search(r"^name:\s*(.+)$", fm.group(1), re.M)
    desc = re.search(r"^description:\s*(.+)$", fm.group(1), re.M)
    if not name or name.group(1).strip() != skill.name:
        sys.exit(f"{skill.name}: frontmatter name must equal the folder name")
    try:
        import yaml  # optional; when present, parse exactly as the uploader does
        meta = yaml.safe_load(fm.group(1))
        if not isinstance(meta, dict) or meta.get("name") != skill.name:
            sys.exit(f"{skill.name}: frontmatter is not valid YAML or name mismatch")
    except ImportError:
        if re.search(r"^description:\s*[^'\"].*:\s", fm.group(1), re.M):
            sys.exit(f"{skill.name}: unquoted ': ' in description breaks YAML — quote it or use a dash")
    if not desc or len(desc.group(1).strip()) > 200:
        sys.exit(f"{skill.name}: description missing or over 200 characters (claude.ai upload limit)")


def build(skill: Path, snap: dict, stamp: dict) -> Path:
    """Assemble in a temp dir, then write the ZIP and refresh dist/<skill>/ by overwriting.

    Nothing is deleted: some checkouts (e.g. a synced or permission-restricted folder) refuse unlink,
    so the ZIP — the deliverable — is always built from a clean temp tree.
    """
    import tempfile
    check_frontmatter(skill)
    with tempfile.TemporaryDirectory() as tmp:
        out = Path(tmp) / skill.name
        copytree(skill, out)
        copytree(SHARED / "scripts", out / "scripts")
        copytree(SHARED / "references", out / "references")
        shutil.copy2(LEDGER, out / "references" / "OWNER_CONTENT_DECISIONS.snapshot.md")
        (out / "references" / "repo-snapshot.json").write_text(json.dumps(snap, ensure_ascii=False), encoding="utf-8")
        (out / "references" / "SNAPSHOT.json").write_text(json.dumps(stamp, ensure_ascii=False, indent=2), encoding="utf-8")
        z = DIST / f"{skill.name}.zip"
        with open(z, "wb") as fh, zipfile.ZipFile(fh, "w", zipfile.ZIP_DEFLATED) as zf:
            for p in sorted(out.rglob("*")):
                if p.is_file():
                    zf.write(p, Path(skill.name) / p.relative_to(out))
        copytree(out, DIST / skill.name)  # overwrite-in-place copy for agents that read folders
    return z


def main() -> None:
    DIST.mkdir(exist_ok=True)
    snap = repo_snapshot()
    ledger_ver = re.search(r"\*\*Snapshot:\*\*\s*(.+)", LEDGER.read_text(encoding="utf-8"))
    stamp = {"date": dt.date.today().isoformat(), "commit": commit(),
             "ledger": ledger_ver.group(1).strip() if ledger_ver else "unknown",
             "catalogs": len(snap["catalogs"]), "scopes": len(snap["manifest"]["scopes"])}
    skills = [p for p in sorted(HERE.iterdir()) if p.is_dir() and (p / "SKILL.md").is_file()]
    print(f"Snapshot {stamp}")
    for s in skills:
        z = build(s, snap, stamp)
        print(f"  built {z.relative_to(REPO)} ({z.stat().st_size // 1024} KB)")
    if "--check" in sys.argv:
        import tempfile
        for s in skills:
            with tempfile.TemporaryDirectory() as tmp:
                t = Path(tmp) / s.name
                zipfile.ZipFile(DIST / f"{s.name}.zip").extractall(tmp)
                print(f"  degraded self-test {s.name}:")
                env = {k: v for k, v in os.environ.items() if k != "AKWAAN_REPO"}
                env["HOME"] = tmp
                for args in (["scripts/repo.py", "env"],
                             ["scripts/decisions.py", "--mechanic", "bomb", "--brief"],
                             ["scripts/repo.py", "coverage", "football/premier-league"]):
                    r = subprocess.run([sys.executable, *args], cwd=t, env=env,
                                       capture_output=True, text=True, timeout=30)
                    first = (r.stdout or r.stderr).strip().splitlines()
                    print(f"    {args[0]} {args[1]} rc={r.returncode}: {first[0][:110] if first else ''}")


if __name__ == "__main__":
    main()
