"""Mark «لا تحرقها» dish records approved after the owner's review.

Owner, 2026-12-10: a dish's ingredients are the commonly known ones, and his
review of the dish list is the approval. The engine draws a record only when
it is ``status: "approved"`` (``backend/src/modules/content-engine/domain/
la-tahriqha-dishes.ts``). This flips the records he reviewed, and nothing else:

    python3 ai/scripts/approve_dish_records.py --scope arab-cuisine \\
        --dish koshary --dish tabbouleh --by owner            # dry run
    python3 ai/scripts/approve_dish_records.py --scope arab-cuisine \\
        --all-pending --by owner --apply                      # write

It sets ``status``, ``approvedBy``, ``approvedAt`` and, when absent,
``basis: "common-knowledge"``. It refuses a dish key the file does not hold,
and leaves already-approved records untouched. It does not judge the cards:
the engine's card checks still refuse a record that fails one.
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import os
import re
import sys
import tempfile
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
SCOPE_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")


class ApprovalError(Exception):
    """Nothing is written."""


def records_path(root: Path, scope: str) -> Path:
    if not SCOPE_RE.match(scope):
        raise ApprovalError(f"scope must be a slug such as arab-cuisine: {scope!r}")
    return root / "content-sources" / "food" / scope / "dishes.json"


def is_approved(record: dict) -> bool:
    if "status" in record:
        return record.get("status") == "approved"
    return record.get("confidence") == "verified"


def approve(
    data: dict,
    *,
    dish_keys: list[str],
    all_pending: bool,
    by: str,
    date: str,
) -> list[str]:
    """Approve in place; return the dish keys that changed."""
    dishes = data.get("dishes") if isinstance(data, dict) else None
    if not isinstance(dishes, list):
        raise ApprovalError('the file has no "dishes" list')
    by = by.strip()
    if not by:
        raise ApprovalError("--by names who approved (e.g. owner)")
    if bool(dish_keys) == all_pending:
        raise ApprovalError("give --dish keys or --all-pending, not both or neither")
    known = {d.get("dishKey") for d in dishes if isinstance(d, dict)}
    missing = [key for key in dish_keys if key not in known]
    if missing:
        raise ApprovalError(f"no such dish in the file: {', '.join(missing)}")
    wanted = set(dish_keys)
    changed: list[str] = []
    for record in dishes:
        if not isinstance(record, dict):
            continue
        key = record.get("dishKey")
        if all_pending:
            if is_approved(record):
                continue
        elif key not in wanted:
            continue
        if record.get("status") == "approved":
            continue
        record["status"] = "approved"
        record.setdefault("basis", "common-knowledge")
        record["approvedBy"] = by
        record["approvedAt"] = date
        changed.append(key)
    return changed


def write_atomic(path: Path, data: dict) -> None:
    fd, tmp = tempfile.mkstemp(dir=path.parent, prefix=".dishes.", suffix=".json")
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as handle:
            json.dump(data, handle, ensure_ascii=False, indent=2)
            handle.write("\n")
        os.replace(tmp, path)
    except BaseException:
        if os.path.exists(tmp):
            os.unlink(tmp)
        raise


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--scope", required=True)
    parser.add_argument("--dish", action="append", default=[], dest="dishes")
    parser.add_argument("--all-pending", action="store_true")
    parser.add_argument("--by", required=True)
    parser.add_argument("--date", default=dt.date.today().isoformat())
    parser.add_argument("--root", default=str(REPO))
    parser.add_argument("--apply", action="store_true")
    args = parser.parse_args(argv)
    try:
        if not re.match(r"^\d{4}-\d{2}-\d{2}$", args.date):
            raise ApprovalError("--date is YYYY-MM-DD")
        path = records_path(Path(args.root), args.scope)
        if not path.exists():
            raise ApprovalError(f"{path} does not exist")
        data = json.loads(path.read_text(encoding="utf-8"))
        changed = approve(
            data,
            dish_keys=args.dishes,
            all_pending=args.all_pending,
            by=args.by,
            date=args.date,
        )
    except (ApprovalError, json.JSONDecodeError) as error:
        print(f"refused: {error}", file=sys.stderr)
        return 2
    verb = "approved" if args.apply else "would approve"
    print(f"{args.scope}: {verb} {len(changed)}: {', '.join(changed) or '-'}")
    if args.apply and changed:
        write_atomic(path, data)
    elif not args.apply:
        print("dry run; add --apply to write")
    return 0


if __name__ == "__main__":
    sys.exit(main())
