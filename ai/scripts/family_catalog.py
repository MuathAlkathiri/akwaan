#!/usr/bin/env python3
"""Changes one family of a Scope's catalog, in both places it is written.

A family lives twice in `KNOWLEDGE.md`: in the `akwaan-families` block the
engine reads, and in the table people read. Some Scopes list it a third time,
in `SCOPE.md`. The engine refuses a catalog whose lists disagree, so a change
writes them all. Only the family named is rewritten; the rest of the file keeps
its bytes, whatever its JSON style.

    text = pause(text, "how-old", "Owner review 2026-12-26: …")
    text = put_family(text, family)          # adds it, or replaces it
    scope = put_row(scope, family)           # the same, in SCOPE.md's table
"""

from __future__ import annotations

import json
import re
from typing import Any

Family = dict[str, Any]

BLOCK_OPEN = "```akwaan-families\n"
FAMILY_HEADER = re.compile(r"^(family(\s+slug)?|slug)$", re.I)
NAME_HEADER = re.compile(r"^(arabic(\s+name)?|name)$", re.I)
MODES_HEADER = re.compile(r"^(answer\s+modes?|modes?)$", re.I)
STATUS_HEADER = re.compile(r"^status$", re.I)
PHONE_HEADER = re.compile(r"phone\s+interaction", re.I)
MEDIA_HEADER = re.compile(r"^(primary\s+media|media)$", re.I)
PAUSED_MARK = " (موقوفة)"
#: Table headings by the challenge they stand for (`MECHANIC_HEADER_MAP`).
CHALLENGE_HEADERS = {
    "ryo": "read-your-opponent", "اقرأ خصمك": "read-your-opponent",
    "bomb": "bomb", "القنبلة": "bomb", "closest": "closest", "مين أقرب": "closest",
    "moving xo": "moving-xo", "أفضل 5": "top-5", "الكومبو": "combo", "المرحلة": "marhala",
    "القطها": "laqatha", "لا تحرقها": "la-tahriqha", "من أول نغمة": "first-note",
    "رسالة من المسافر": "travel-call", "خمّن المخفي": "qassa-athar",
}


def _families_array(text: str) -> tuple[int, list[tuple[int, int, Family]]]:
    """Where the `families` array starts, and each family's span and value."""
    opened = text.index(BLOCK_OPEN)
    start = re.compile(r'"families":\s*\[').search(text, opened)
    if not start:
        raise ValueError("the block has no families array")
    decoder, at, found = json.JSONDecoder(), start.end(), []
    while True:
        at = re.compile(r"[\s,]*").match(text, at).end()
        if text[at] == "]":
            return start.end(), found
        value, end = decoder.raw_decode(text, at)
        found.append((at, end, value))
        at = end


def families(text: str) -> list[Family]:
    return [value for _, _, value in _families_array(text)[1]] if BLOCK_OPEN in text else []


def _cells(line: str) -> list[str]:
    return [cell.strip() for cell in line.strip()[1:-1].split("|")]


def _column(header: list[str], pattern: re.Pattern[str]) -> int | None:
    return next((at for at, cell in enumerate(header) if pattern.match(cell)), None)


def _family_tables(lines: list[str]) -> list[tuple[int, int]]:
    """First and last line of each table with a family column and its challenges or answers."""
    tables, at = [], 0
    while at < len(lines):
        end = at
        while end < len(lines) and lines[end].strip().startswith("|"):
            end += 1
        if end - at >= 2:
            header = [cell.lower() for cell in _cells(lines[at])]
            if _column(header, FAMILY_HEADER) is not None and any(
                h in CHALLENGE_HEADERS or MODES_HEADER.match(h) for h in header
            ):
                tables.append((at, end - 1))
        at = max(end, at + 1)
    return tables


def _edit_row(text: str, key: str, edit: Any) -> str:
    lines = text.split("\n")
    for first, last in _family_tables(lines):
        header = _cells(lines[first])
        column = _column(header, FAMILY_HEADER)
        for at in range(first + 2, last + 1):
            cells = _cells(lines[at])
            if len(cells) == len(header) and cells[column].strip("`") == key:
                lines[at] = f"| {' | '.join(edit(header, cells))} |"
    return "\n".join(lines)


def _paused_row(header: list[str], cells: list[str]) -> list[str]:
    status, name = _column(header, STATUS_HEADER), _column(header, NAME_HEADER)
    if status is not None:
        cells[status] = "paused"
    elif name is not None and PAUSED_MARK not in cells[name]:
        cells[name] += PAUSED_MARK
    return cells


def pause_row(text: str, key: str) -> str:
    """The family marked as paused wherever a table lists it."""
    return _edit_row(text, key, _paused_row)


def pause(text: str, key: str, reason: str) -> str:
    """The catalog with this family out of generation, and why."""
    for start, end, value in _families_array(text)[1]:
        if value["familyKey"] != key:
            continue
        body = text[start:end]
        # The family's own fields sit one level in; a template's sit deeper.
        said = '"status": "paused",\n      "pausedReason": ' + json.dumps(reason, ensure_ascii=False)
        body = re.sub(r',?\n {6}"pausedReason": "(?:[^"\\]|\\.)*"', "", body)
        body, placed = re.subn(r'(?<=\n {6})"status": "[a-z]+"', lambda _: said, body)
        if not placed:
            close = body.rindex("\n")
            body = f"{body[:close]},\n      {said}{body[close:]}"
        after = json.loads(body)
        if {**value, "status": "paused", "pausedReason": reason} != after:
            raise ValueError(f"{key}: pausing it would change something else")
        return pause_row(text[:start] + body + text[end:], key)
    raise KeyError(key)


PHONE_NAMES = {
    "multiple_choice": "Multiple Choice (4 options)", "match": "Match (typed)", "closest": "1D Numeric Slider",
}
MEDIA_NAMES = {"none": "Text only", "image": "Photo", "audio": "Audio"}


def _row(header: list[str], family: Family, number: int, sample: str, media: str) -> str:
    bold = "**" in sample
    cells = []
    for title in header:
        challenge = CHALLENGE_HEADERS.get(title.lower())
        if challenge:
            fit = family["mechanicFit"].get(challenge, "DO_NOT_FORCE")
            cells.append(f"**{fit}**" if bold and fit != "DO_NOT_FORCE" else fit)
        elif title == "#":
            cells.append(str(number))
        elif FAMILY_HEADER.match(title):
            cells.append(f"`{family['familyKey']}`")
        elif NAME_HEADER.match(title):
            # A row already marked as paused keeps its mark while the family is.
            marked = PAUSED_MARK in sample and family.get("status") == "paused"
            cells.append(family["name"] + (PAUSED_MARK if marked else ""))
        elif STATUS_HEADER.match(title):
            cells.append(family.get("status", "active"))
        elif MODES_HEADER.match(title):
            modes = ", ".join(family["answerModes"])
            cells.append(f"`{modes}`" if sample.rstrip().endswith("` |") else modes)
        elif PHONE_HEADER.search(title):
            cells.append(", ".join(PHONE_NAMES.get(mode, mode) for mode in family["answerModes"]))
        elif MEDIA_HEADER.match(title):
            cells.append(media)
        else:
            raise ValueError(f"the family table has a column nobody here can fill: {title}")
    return f"| {' | '.join(cells)} |"



def put_family(text: str, family: Family, media: str | None = None) -> str:
    """The catalog with this family: replaced where it is, or added last."""
    begin, found = _families_array(text)
    body = json.dumps(family, ensure_ascii=False, indent=2).replace("\n", "\n    ")
    span = next(((s, e) for s, e, value in found if value["familyKey"] == family["familyKey"]), None)
    if span:
        text = text[: span[0]] + body + text[span[1]:]
    elif found:
        text = text[: found[-1][1]] + ",\n    " + body + text[found[-1][1]:]
    else:
        text = text[:begin] + "\n    " + body + "\n  " + text[begin:].lstrip()
    return put_row(text, family, media)


def put_row(text: str, family: Family, media: str | None = None) -> str:
    """The family's row in the file's table of families, if it has one."""
    lines = text.split("\n")
    tables = _family_tables(lines)
    if not tables:
        return text
    # The catalog's own table is the one that lists the most families.
    first, last = max(tables, key=lambda table: table[1] - table[0])
    header = _cells(lines[first])
    column = _column(header, FAMILY_HEADER)
    listed = {_cells(lines[at])[column].strip("`"): at for at in range(first + 2, last + 1)}
    media = media or MEDIA_NAMES.get(family.get("evidenceType", "none"), "Text only")
    at = listed.get(family["familyKey"])
    if at is None:
        lines.insert(last + 1, _row(header, family, last - first, lines[last], media))
    else:
        lines[at] = _row(header, family, at - first - 1, lines[at], media)
    return "\n".join(lines)
