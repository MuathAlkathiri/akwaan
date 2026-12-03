#!/usr/bin/env python3
"""Pre-check proposed akwaan-families JSON before it goes to the developer.

  catalog_check.py --show-rules
  catalog_check.py proposed.json [--scope football/la-liga]

Accepts a whole block ({"version":1,"scope":..,"families":[..]}), a list of families, or one family.
Rules (enums, slug pattern, known mechanics, engine answer modes) are READ from the engine type file and
manifest in full mode, or from the bundled snapshot in degraded mode — never hardcoded here.

This is a convenience pre-check. The authority is the engine's own parser and tests
(`canonical-families.ts`, `npx jest canonical-families`), which also enforce parity with the
human-readable family table in KNOWLEDGE.md — this script can't see that table for a proposal.
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from akwaan_env import banner  # noqa: E402
from repo import Source  # noqa: E402

TYPES = Path("backend/src/modules/content-engine/domain/canonical-family.types.ts")
PARSER = Path("backend/src/modules/content-engine/domain/canonical-families.ts")


def rules(src: Source) -> dict:
    man = src.manifest()
    out = {"mechanics": sorted(man["mechanics"]), "generatable": src.generatable()}
    if src.repo:
        t = (src.repo / TYPES).read_text(encoding="utf-8")

        def enum(name: str) -> list[str]:
            m = re.search(name + r"\s*=\s*\[(.*?)\]", t, re.S)
            return re.findall(r"'([^']+)'", m.group(1)) if m else []
        out["mechanicFitRatings"] = enum("MECHANIC_FIT_RATINGS")
        out["statuses"] = enum("FAMILY_GENERATION_STATUSES")
        p = (src.repo / PARSER).read_text(encoding="utf-8")
        m = re.search(r"SLUG_PATTERN\s*=\s*/(.+?)/;", p)
        out["slug"] = m.group(1) if m else r"^[a-z0-9]+(-[a-z0-9]+)*$"
    else:
        fr = src.snap.get("familyRules", {})
        out["mechanicFitRatings"] = fr.get("mechanicFitRatings", [])
        out["statuses"] = fr.get("statuses", [])
        out["slug"] = r"^[a-z0-9]+(-[a-z0-9]+)*$"
    return out


def families_of(data) -> list[dict]:
    if isinstance(data, dict) and "families" in data:
        return data["families"]
    if isinstance(data, list):
        return data
    return [data]


def main() -> None:
    print(banner())
    src = Source()
    r = rules(src)
    if "--show-rules" in sys.argv:
        print(json.dumps(r, ensure_ascii=False, indent=2))
        return
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    scope = None
    if "--scope" in sys.argv:
        scope = sys.argv[sys.argv.index("--scope") + 1]
        args = [a for a in args if a != scope]
    if not args:
        sys.exit(__doc__)
    raw = Path(args[0]).read_text(encoding="utf-8")
    m = re.search(r"```akwaan-families\n(.*?)```", raw, re.S)
    try:
        fams = families_of(json.loads(m.group(1) if m else raw))
    except ValueError as e:
        sys.exit(f"ERROR malformed JSON: {e}")

    slug = re.compile(r["slug"])
    errors, warns = [], []
    existing = set()
    if scope:
        cat = src.catalog(scope)
        existing = {f["familyKey"] for f in (cat or {}).get("families", [])}
    seen = set()
    for i, f in enumerate(fams):
        k = f.get("familyKey", f"<index {i}>")
        where = f"[{k}]"
        for req in ("familyKey", "name", "description"):
            if not f.get(req):
                errors.append(f"{where} missing {req}")
        if "familyKey" in f and not slug.match(f["familyKey"]):
            errors.append(f"{where} familyKey is not a kebab-case slug")
        if k in seen:
            errors.append(f"{where} duplicated in proposal")
        seen.add(k)
        if k in existing:
            warns.append(f"{where} already exists in {scope} — this is a change, not an addition")
        fit = f.get("mechanicFit", {})
        for mech, val in fit.items():
            if mech not in r["mechanics"]:
                errors.append(f"{where} mechanicFit has unknown mechanic '{mech}'")
            if r["mechanicFitRatings"] and val not in r["mechanicFitRatings"]:
                errors.append(f"{where} mechanicFit.{mech}='{val}' not in {r['mechanicFitRatings']}")
            if val == "EXCELLENT" and mech not in r["generatable"]:
                warns.append(f"{where} EXCELLENT for '{mech}', which the engine can't generate yet (fine if intended)")
            if val == "EXCELLENT" and f.get("answerModes") and mech in r["generatable"]:
                mode = r["generatable"][mech]
                if mode not in f["answerModes"] and mech != "read-your-opponent":
                    warns.append(f"{where} answerModes {f['answerModes']} don't include the engine mode '{mode}' for {mech}")
        if not any(v == "EXCELLENT" for v in fit.values()):
            warns.append(f"{where} no EXCELLENT mechanic — the engine will never generate it")
        st = f.get("status", "active")
        if r["statuses"] and st not in r["statuses"]:
            errors.append(f"{where} status '{st}' not in {r['statuses']}")
        for pm in f.get("pausedFor", []) or []:
            if pm not in r["mechanics"]:
                errors.append(f"{where} pausedFor unknown mechanic '{pm}'")
        vkeys = set()
        for v in f.get("variants", []) or []:
            vk = v.get("key", "")
            if not slug.match(vk):
                errors.append(f"{where} variant key '{vk}' is not a slug")
            if vk in vkeys:
                errors.append(f"{where} duplicate variant key '{vk}'")
            vkeys.add(vk)
            if not v.get("name") or not v.get("brief"):
                errors.append(f"{where} variant '{vk}' needs name and brief")
        cap = f.get("capacity")
        if cap is not None and (not isinstance(cap, int) or cap <= 0):
            errors.append(f"{where} capacity must be a positive integer")
        if cap is None:
            warns.append(f"{where} no capacity estimate")

    print(f"checked {len(fams)} families: {len(errors)} errors, {len(warns)} warnings")
    for e in errors:
        print("ERROR  " + e)
    for w in warns:
        print("WARN   " + w)
    print("Reminder: update the Scope's human-readable family table too (parity is enforced by the engine).")
    sys.exit(1 if errors else 0)


if __name__ == "__main__":
    main()
