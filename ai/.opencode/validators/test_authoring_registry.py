#!/usr/bin/env python3
"""Read-only regression checks for canonical registry and Puzzles families."""

from __future__ import annotations

import json
import sys
import unittest
from pathlib import Path

AI_ROOT = Path(__file__).resolve().parents[2]
REPO_ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(Path(__file__).resolve().parent))

from validate_moving_xo import FAMILIES, RETIRED_SCOPES  # noqa: E402


MANIFEST = AI_ROOT / ".opencode" / "authoring-manifest.json"
SKILLS = AI_ROOT / ".opencode" / "skills"


class CanonicalAuthoringRegistryTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))

    def test_canonical_manifest_inventory(self) -> None:
        # 12 → 13 Worlds (Celebrities) and 59 → 71 Scopes (its 10 plus two
        # Football Scopes); 73 with Football's next two; 75 when Cars moved
        # from four Scopes to the six approved 2026-11-20; 79 with Music's four
        # expansion Scopes; 14 Worlds and 85 Scopes with Food and its six
        # (owner, 2026-12-10); 86 with Music's زمن الطيبين; 15 Worlds and 87
        # Scopes with Animals and savanna (owner, 2026-12-11), which became wild
        # the same day; 88 with Music's spacetoon; 91 with Animals' marine,
        # birds and desert (owner, 2026-12-12); 95 when عالم الدول took eight
        # regional Scopes for its four (owner, 2026-12-22); 16 Worlds
        # and 102 Scopes with «كشكول» and its seven (owner, 2026-12-27).
        # Matches test_authoring_context.
        self.assertEqual(len(self.manifest["worlds"]), 16)
        self.assertEqual(len(self.manifest["scopes"]), 102)
        self.assertEqual(
            sum(len(world["scopes"]) for world in self.manifest["worlds"].values()),
            102,
        )
        for combo, scope in self.manifest["scopes"].items():
            world, slug = combo.split("/", 1)
            self.assertEqual(scope["world"], world)
            self.assertIn(slug, self.manifest["worlds"][world]["scopes"])
            self.assertTrue((REPO_ROOT / scope["scopePath"]).exists())
            self.assertTrue((REPO_ROOT / scope["knowledgePath"]).exists())

    def test_mechanic_aliases_and_statuses_are_unchanged(self) -> None:
        mechanics = self.manifest["mechanics"]
        self.assertEqual(mechanics["moving-xo"]["status"], "AUTHORABLE")
        self.assertEqual(mechanics["moving-xo"]["boundWorld"], "puzzles")
        self.assertEqual(mechanics["distributed-information"]["status"], "RETAINED_INACTIVE")
        self.assertIn("rakkibha", mechanics["distributed-information"]["aliases"])
        self.assertEqual(mechanics["one-clue"]["status"], "LEGACY")
        # «خمّن المخفي» is engine-authored since D-138 (2026-12-12): one animal
        # per Content Item, bound to Animals.
        self.assertEqual(mechanics["qassa-athar"]["status"], "AUTHORABLE")
        self.assertEqual(mechanics["qassa-athar"]["boundWorld"], "animals")
        self.assertEqual(mechanics["qassa-athar"]["category"], "SIGNATURE")

    def test_active_audit_and_readme_use_canonical_manifest(self) -> None:
        audit = (AI_ROOT / ".opencode" / "validators" / "audit_active_architecture.py").read_text(
            encoding="utf-8"
        )
        readme = (AI_ROOT / ".opencode" / "README.md").read_text(encoding="utf-8")
        self.assertIn('ACTIVE / "authoring-manifest.json"', audit)
        self.assertIn("authoring-manifest.json` is the sole canonical", readme)
        self.assertIn("historical/compatibility material", readme)

    def test_moving_xo_has_exactly_84_unique_scope_owned_families(self) -> None:
        self.assertEqual(set(FAMILIES), set(self.manifest["worlds"]["puzzles"]["scopes"]))
        family_ids = [family for scope in FAMILIES.values() for family in scope]
        # 78 from Library V1, plus the six choosing families the owner approved
        # on 2026-11-24: five in numbers-estimation and one in wordplay-letters.
        self.assertEqual(len(family_ids), 84)
        self.assertEqual(len(set(family_ids)), 84)
        self.assertTrue(
            {
                "must-be-true",
                "deceptive-ratio",
                "age-trap",
                "symbol-arithmetic",
                "colour-pattern-position",
                "wordle-single-guess",
            }.issubset(family_ids)
        )
        # Families answered only on the مين أقرب slider share the Scope tables
        # and are not Moving XO families.
        self.assertTrue(
            {
                "occurrence-count",
                "everyday-quantities",
                "quick-total",
                "gathering-pairs",
                "tournament-matches",
                "calendar-position",
                "alphabet-counts",
                "alphabet-position",
            }.isdisjoint(family_ids)
        )
        self.assertTrue(
            {"quantity-intuition", "numeric-pattern", "dot-count"}.isdisjoint(family_ids)
        )
        self.assertTrue(RETIRED_SCOPES.isdisjoint(FAMILIES))

    def test_exemplar_approval_states_remain_explicit(self) -> None:
        numbers = (
            SKILLS / "worlds" / "puzzles" / "scopes" / "numbers-estimation" / "EXEMPLARS.md"
        ).read_text(encoding="utf-8")
        self.assertEqual(numbers.count("⬜ **WITHHELD**"), 4)
        # Product Owner decision 2026-11-06 supersedes the 2026-10-21 approval.
        self.assertIn("`missing-number-pattern` | ⛔ **REJECTED**", numbers)
        self.assertNotIn("`missing-number-pattern` | ✅ **APPROVED**", numbers)
        self.assertNotIn("`quantity-intuition` | ✅ **APPROVED**", numbers)
        self.assertNotIn("`numeric-pattern` | ✅ **APPROVED**", numbers)


if __name__ == "__main__":
    unittest.main()
