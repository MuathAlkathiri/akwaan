#!/usr/bin/env python3
import os
import re
import unittest
from pathlib import Path
from unittest.mock import patch

import open_kashkool_world as tool

ROOT = Path(__file__).resolve().parents[2]


class FakeAdmin:
    """The few Admin routes the tool uses, kept in memory."""

    def __init__(self, eraser_status=None):
        self.writes = []
        self.world = {"id": "w", "slug": "kashkool", "name": "كشكول", "status": "draft"}
        self.scopes = [
            {"id": f"s-{slug}", "slug": slug, "status": "draft"}
            for slug in (*tool.SCOPES, "ramadan")
        ]
        self.types = [
            {"id": f"t-{slug}", "slug": slug, "status": "active"}
            for _, slug in tool.BOARD
            if slug != tool.ERASER
        ]
        if eraser_status:
            self.types.append(
                {"id": "t-eraser", "slug": "eraser", "status": eraser_status}
            )
        self.items = []
        self.board = []

    def call(self, method, path, json=None, params=None):
        if method == "GET" and path == "content-items":
            return [
                item
                for item in self.items
                if item["scopeId"] == params["scopeId"]
                and item["status"] == params["status"]
            ]
        if method == "GET":
            return {
                "worlds": [self.world],
                "worlds/w/scopes": self.scopes,
                "challenge-types": list(self.types),
                "worlds/w/challenge-configurations": {"configurations": self.board},
                "challenge-types/metadata": {
                    "productionMechanics": [
                        {
                            "slug": "eraser",
                            "family": "signature",
                            "itemStructure": "continuous",
                            "answerMode": "eraser",
                            "matchScoringRuleId": "challenge-win",
                        }
                    ]
                },
            }[path]
        self.writes.append((method, path, json))
        if method == "PATCH":
            for entry in [self.world, *self.scopes, *self.types, *self.items]:
                if path.endswith(f"/{entry['id']}"):
                    entry.update(json)
                    return entry
            raise AssertionError(path)
        made = {"id": f"new-{len(self.writes)}", **json}
        if path == "challenge-types":
            self.types.append(made)
        elif path == "content-items":
            self.items.append(made)
        else:
            slug = next(
                t["slug"] for t in self.types if t["id"] == json["challengeTypeId"]
            )
            self.board.append({**made, "challengeType": {"slug": slug}})
        return made


def run(admin, step):
    steps = getattr(tool.Kashkool(admin), step)()
    for entry in steps:
        entry.run()
    return steps


class OpenKashkoolWorld(unittest.TestCase):
    def test_planning_writes_nothing(self):
        admin = FakeAdmin()
        self.assertTrue(tool.Kashkool(admin).prepare())
        self.assertEqual(admin.writes, [])

    def test_prepare_leaves_the_world_and_ramadan_as_drafts(self):
        admin = FakeAdmin()
        run(admin, "prepare")
        self.assertEqual(admin.world["status"], "draft")
        status = {scope["slug"]: scope["status"] for scope in admin.scopes}
        self.assertEqual(status.pop("ramadan"), "draft")
        self.assertEqual(set(status.values()), {"active"})
        self.assertEqual(
            [(b["slotKey"], b["challengeType"]["slug"]) for b in admin.board],
            list(tool.BOARD),
        )
        self.assertFalse(any(i["scopeId"] == "s-ramadan" for i in admin.items))

    def test_a_word_of_two_scopes_is_added_once(self):
        admin = FakeAdmin()
        run(admin, "prepare")
        keys = [tool.word_key(i["mechanicPayload"]["word"]) for i in admin.items]
        self.assertEqual(len(keys), len(set(keys)))
        self.assertEqual(keys.count(tool.word_key("صاروخ")), 1)

    def test_every_word_belongs_to_the_challenge_that_was_created(self):
        admin = FakeAdmin()
        run(admin, "prepare")
        eraser = next(t for t in admin.types if t["slug"] == "eraser")
        self.assertEqual(eraser["scoringRuleId"], "challenge-win")
        self.assertTrue(
            all(i["compatibleChallengeTypeIds"] == [eraser["id"]] for i in admin.items)
        )

    def test_running_prepare_again_does_nothing(self):
        admin = FakeAdmin(eraser_status="draft")
        run(admin, "prepare")
        self.assertEqual(run(admin, "prepare"), [])

    def test_an_archived_word_stays_out(self):
        admin = FakeAdmin()
        run(admin, "prepare")
        admin.items[0]["status"] = "archived"
        self.assertEqual(run(admin, "prepare"), [])

    def test_another_challenge_on_the_board_stops_it(self):
        admin = FakeAdmin()
        admin.board = [{"slotKey": "slot_2", "challengeType": {"slug": "combo"}}]
        with self.assertRaisesRegex(RuntimeError, "slot_2 already holds combo"):
            tool.Kashkool(admin).prepare()
        self.assertEqual(admin.writes, [])

    def test_open_refuses_an_unprepared_world(self):
        with self.assertRaisesRegex(RuntimeError, "Not prepared"):
            tool.Kashkool(FakeAdmin()).open()

    def test_open_hide_and_undo(self):
        admin = FakeAdmin()
        run(admin, "prepare")
        run(admin, "open")
        self.assertEqual(admin.world["status"], "active")
        run(admin, "hide")
        self.assertEqual(admin.world["status"], "draft")
        run(admin, "open")
        run(admin, "undo")
        self.assertEqual(admin.world["status"], "draft")
        self.assertEqual({s["status"] for s in admin.scopes}, {"draft"})
        self.assertEqual({i["status"] for i in admin.items}, {"draft"})
        self.assertNotIn("DELETE", [method for method, _, _ in admin.writes])

    def test_undo_leaves_the_worlds_own_questions_alone(self):
        admin = FakeAdmin()
        question = {
            "id": "q",
            "scopeId": "s-tech",
            "status": "ready",
            "compatibleChallengeTypeIds": ["t-bomb"],
        }
        admin.items = [question]
        run(admin, "prepare")
        run(admin, "undo")
        self.assertEqual(question["status"], "ready")

    def test_report_says_which_four_scopes_are_short(self):
        admin = FakeAdmin()
        run(admin, "prepare")
        admin.writes.clear()
        admin.items += [
            {
                "id": f"{slug}-{n}",
                "scopeId": "s-trends",
                "status": "ready",
                "compatibleChallengeTypeIds": [f"t-{slug}"],
            }
            for slug, need in tool.NEEDS.items()
            if slug != tool.ERASER
            for n in range(need)
        ]
        report = tool.Kashkool(admin).report()
        self.assertIn("full  brands, tech, inventions, trends", report)
        self.assertIn(
            "SHORT brands, tech, inventions, aviation: read-your-opponent 0 of 3",
            report,
        )
        self.assertEqual(admin.writes, [])

    def test_a_list_the_server_cut_is_refused(self):
        admin = FakeAdmin()
        with patch.object(tool, "LIST_LIMIT", 2):
            admin.items = [
                {"id": str(n), "scopeId": "s-tech", "status": "ready"} for n in range(2)
            ]
            with self.assertRaisesRegex(RuntimeError, "tech has too many"):
                tool.Kashkool(admin).prepare()

    def test_no_token_means_no_request(self):
        with patch.dict(os.environ, {}, clear=True), patch.object(
            tool.requests, "request"
        ) as request, patch("provision_active_world_scopes.requests.post") as post:
            self.assertEqual(tool.main(["report"]), 1)
            request.assert_not_called()
            post.assert_not_called()

    def test_a_remote_write_needs_its_own_flag(self):
        with patch.object(tool, "Kashkool") as world:
            code = tool.main(["open", "--target", "https://x.example", "--execute"])
        self.assertEqual(code, 1)
        world.assert_not_called()

    def test_the_seed_is_the_servers_own(self):
        domain = ROOT / "backend/src/modules/world-content/domain"
        definition = (domain / "production-mechanic.definition.ts").read_text("utf-8")
        constants = (domain / "world-content.constants.ts").read_text("utf-8")
        self.assertIn(f"name: '{tool.ERASER_SEED['name']}'", definition)
        self.assertIn(tool.ERASER_SEED["description"], definition)
        seconds = tool.ERASER_SEED["defaultPresentation"]["timerSeconds"]
        self.assertIn(f"ERASER_ROUND_SECONDS = {seconds};", constants)

    def test_the_list_limit_is_the_servers_own(self):
        repository = ROOT / (
            "backend/src/modules/world-content/persistence/content-item.repository.ts"
        )
        self.assertIn(
            f"CONTENT_ITEM_LIST_LIMIT = {tool.LIST_LIMIT};",
            repository.read_text("utf-8"),
        )

    def test_every_status_of_the_server_is_read(self):
        constants = ROOT / (
            "backend/src/modules/world-content/domain/world-content.constants.ts"
        )
        body = constants.read_text("utf-8").split("enum ContentItemStatus {")[1]
        self.assertEqual(
            re.findall(r"= '([^']+)'", body.split("}")[0]), list(tool.ITEM_STATUSES)
        )


if __name__ == "__main__":
    unittest.main()
