"""Write the owner's picture picks into a Scope's ``bomb-pictures.json``.

القنبلة asks a subject by picture only once the owner has chosen its picture
(``backend/src/modules/content-engine/domain/bomb-pictures.ts``): a subject
whose ``image`` is null is not asked. The data step leaves 2–4
``candidates`` per subject; the owner clicks one per row on the review page,
which exports a picks file:

    {"dataset": "content-sources/video-games/resident-evil/bomb-pictures.json",
     "picks": {"re2r-ink-ribbon": 1, "char-leon": 0, "re4r-red9": "none"}}

A number is the 0-based index of the chosen candidate; ``"none"`` means no
candidate is good enough (the subject stays unasked and is marked
``ownerRejected``). Subjects missing from the picks are left as they are.

    python3 ai/scripts/apply_bomb_picture_picks.py picks.json            # dry run
    python3 ai/scripts/apply_bomb_picture_picks.py picks.json --apply    # write

It refuses the whole file, writing nothing, if a pick names a subject the
dataset does not hold or a candidate it does not have. It copies only the
candidate's ``url``, ``pageUrl``, ``licence`` and ``author`` into ``image``,
the fields the engine reads (``pinnedMediaOf``).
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
DATASET_RE = re.compile(
    r"^content-sources/[a-z0-9]+(?:-[a-z0-9]+)*/[a-z0-9]+(?:-[a-z0-9]+)*/bomb-pictures\.json$"
)


class PickError(Exception):
    """Nothing is written."""


def _image_of(candidate: dict) -> dict:
    image = {}
    for field in ("url", "pageUrl", "licence", "author"):
        value = candidate.get(field)
        if isinstance(value, str) and value.strip():
            image[field] = value.strip()
    if not image.get("url", "").startswith("https://") or not image.get(
        "pageUrl", ""
    ).startswith("https://") or not image.get("licence"):
        raise PickError(f"candidate lacks an https url, pageUrl or licence: {candidate!r}")
    return image


def apply_picks(data: dict, picks: dict, *, by: str, at: str) -> list[str]:
    """Change ``data`` in place; return one line per change."""
    subjects = {row.get("key"): row for row in data.get("subjects", []) if isinstance(row, dict)}
    changes: list[str] = []
    for key, choice in picks.items():
        row = subjects.get(key)
        if row is None:
            raise PickError(f"no subject {key!r} in the dataset")
        candidates = row.get("candidates") or []
        if choice == "none":
            row["image"] = None
            row["ownerRejected"] = True
            row["pickedBy"], row["pickedAt"] = by, at
            changes.append(f"{key}: no picture (rejected)")
            continue
        if isinstance(choice, bool) or not isinstance(choice, int):
            raise PickError(f"{key}: pick must be a candidate index or \"none\", got {choice!r}")
        if not 0 <= choice < len(candidates):
            raise PickError(f"{key}: candidate {choice} does not exist ({len(candidates)} candidates)")
        row["image"] = _image_of(candidates[choice])
        row.pop("ownerRejected", None)
        row["pickedBy"], row["pickedAt"] = by, at
        changes.append(f"{key}: candidate {choice} → {row['image']['url']}")
    return changes


def _write_atomic(path: Path, data: dict) -> None:
    text = json.dumps(data, indent=2, ensure_ascii=False) + "\n"
    fd, tmp = tempfile.mkstemp(dir=path.parent, prefix=".bomb-pictures-", suffix=".json")
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as handle:
            handle.write(text)
        os.replace(tmp, path)
    except BaseException:
        if os.path.exists(tmp):
            os.unlink(tmp)
        raise


def main(argv: list[str] | None = None, root: Path = REPO) -> int:
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    parser.add_argument("picks", type=Path, help="picks JSON exported by the review page")
    parser.add_argument("--dataset", help="override the dataset path named in the picks file")
    parser.add_argument("--by", default="owner")
    parser.add_argument("--apply", action="store_true", help="write (default: dry run)")
    args = parser.parse_args(argv)
    try:
        exported = json.loads(args.picks.read_text(encoding="utf-8"))
        dataset = args.dataset or exported.get("dataset", "")
        if not DATASET_RE.match(dataset):
            raise PickError(f"dataset must be content-sources/<world>/<scope>/bomb-pictures.json: {dataset!r}")
        picks = exported.get("picks")
        if not isinstance(picks, dict) or not picks:
            raise PickError("the picks file holds no picks")
        path = root / dataset
        data = json.loads(path.read_text(encoding="utf-8"))
        at = dt.date.today().isoformat()
        changes = apply_picks(data, picks, by=args.by, at=at)
    except (PickError, OSError, json.JSONDecodeError) as error:
        print(f"refused, nothing written: {error}", file=sys.stderr)
        return 1
    for line in changes:
        print(line)
    picked = sum(1 for row in data.get("subjects", []) if row.get("image"))
    print(f"{len(changes)} pick(s); {picked}/{len(data.get('subjects', []))} subjects now have a picture")
    if args.apply:
        _write_atomic(path, data)
        print(f"written: {dataset}")
    else:
        print("dry run: add --apply to write")
    return 0


if __name__ == "__main__":
    sys.exit(main())
