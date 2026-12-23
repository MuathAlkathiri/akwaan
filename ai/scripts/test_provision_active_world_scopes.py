#!/usr/bin/env python3
import json
import os
import unittest
from unittest.mock import MagicMock

import provision_active_world_scopes as provisioner


# 9 = 3 Video Games Scopes + the 6 forward Puzzles Scopes (roadmap §23.11).
class TestProvisionActiveWorldScopes(unittest.TestCase):
    def setUp(self):
        self.mock_client = MagicMock(spec=provisioner.TargetClient)
        self.mock_client.base_url = "http://localhost:3002"
        self.mock_client.environment = "local"
        self.mock_client.is_remote = False

    def test_plan_when_scopes_absent(self):
        self.mock_client.list_worlds.return_value = [
            {"id": "w_vg", "name": "عالم الالعاب الالكترونية", "slug": "world-1785784447249"},
            {"id": "w_puz", "name": "عالم الالغاز", "slug": "world-1786388973542"},
        ]
        self.mock_client.list_scopes.side_effect = lambda wid: []

        plan = provisioner.build_plan(self.mock_client)
        self.assertTrue(plan.is_safe)
        self.assertEqual(len(plan.blockers), 0)
        self.assertEqual(len(plan.scope_actions), 9)
        self.assertTrue(all(s.action == "CREATE" for s in plan.scope_actions))

    def test_plan_when_scopes_exist(self):
        self.mock_client.list_worlds.return_value = [
            {"id": "w_vg", "name": "عالم الالعاب الالكترونية", "slug": "world-1785784447249"},
            {"id": "w_puz", "name": "عالم الالغاز", "slug": "world-1786388973542"},
        ]
        vg_existing = [
            {"id": "s_mc", "slug": "minecraft", "name": "ماينكرافت", "status": "active"},
            {"id": "s_gow", "slug": "god-of-war", "name": "قود اوف وار", "status": "active"},
            {"id": "s_re", "slug": "resident-evil", "name": "ريزدنت إيفل", "status": "active"},
        ]
        # The six forward Puzzles Scopes (roadmap §23.11). The superseded
        # patterns-sequences / lateral-thinking / visual-puzzles trio is gone.
        puz_existing = [
            {"id": "s_oi", "slug": "observation-illusions", "name": "قوة الملاحظة والخداع البصري", "status": "active"},
            {"id": "s_wl", "slug": "wordplay-letters", "name": "التلاعب بالكلمات والحروف", "status": "active"},
            {"id": "s_ne", "slug": "numbers-estimation", "name": "أرقام وتقديرات", "status": "active"},
            {"id": "s_ar", "slug": "assembly-rotation", "name": "تركيب وتدوير", "status": "active"},
            {"id": "s_pm", "slug": "paths-motion", "name": "مسارات وحركة", "status": "active"},
            {"id": "s_se", "slug": "spot-the-error", "name": "اكتشف الخطأ", "status": "active"},
        ]

        def get_scopes(wid):
            if wid == "w_vg":
                return vg_existing
            if wid == "w_puz":
                return puz_existing
            return []

        self.mock_client.list_scopes.side_effect = get_scopes

        plan = provisioner.build_plan(self.mock_client)
        self.assertTrue(plan.is_safe)
        self.assertEqual(len(plan.scope_actions), 9)
        self.assertTrue(all(s.action == "EXISTS_IDENTICAL" for s in plan.scope_actions))

    def test_missing_parent_world_creates_blocker(self):
        self.mock_client.list_worlds.return_value = [
            {"id": "w_vg", "name": "عالم الالعاب الالكترونية", "slug": "world-1785784447249"},
        ]
        self.mock_client.list_scopes.return_value = []

        plan = provisioner.build_plan(self.mock_client)
        self.assertFalse(plan.is_safe)
        self.assertEqual(len(plan.blockers), 1)
        self.assertIn("puzzles", plan.blockers[0])

    def test_execute_creates_missing_scopes(self):
        self.mock_client.list_worlds.return_value = [
            {"id": "w_vg", "name": "عالم الالعاب الالكترونية", "slug": "world-1785784447249"},
            {"id": "w_puz", "name": "عالم الالغاز", "slug": "world-1786388973542"},
        ]
        self.mock_client.list_scopes.return_value = []
        self.mock_client.create_scope.side_effect = lambda wid, payload: {"id": f"id_{payload['slug']}", "status": payload["status"]}

        plan = provisioner.build_plan(self.mock_client)
        res = provisioner.execute_plan(self.mock_client, plan)
        self.assertEqual(len(res["scopes_created"]), 9)
        self.assertEqual(len(res["scopes_reused"]), 0)
        self.assertEqual(self.mock_client.create_scope.call_count, 9)

    def test_execute_idempotent_creates_zero(self):
        self.mock_client.list_worlds.return_value = [
            {"id": "w_vg", "name": "عالم الالعاب الالكترونية", "slug": "world-1785784447249"},
            {"id": "w_puz", "name": "عالم الالغاز", "slug": "world-1786388973542"},
        ]
        vg_existing = [
            {"id": "s_mc", "slug": "minecraft", "name": "ماينكرافت", "status": "active"},
            {"id": "s_gow", "slug": "god-of-war", "name": "قود اوف وار", "status": "active"},
            {"id": "s_re", "slug": "resident-evil", "name": "ريزدنت إيفل", "status": "active"},
        ]
        # The six forward Puzzles Scopes (roadmap §23.11). The superseded
        # patterns-sequences / lateral-thinking / visual-puzzles trio is gone.
        puz_existing = [
            {"id": "s_oi", "slug": "observation-illusions", "name": "قوة الملاحظة والخداع البصري", "status": "active"},
            {"id": "s_wl", "slug": "wordplay-letters", "name": "التلاعب بالكلمات والحروف", "status": "active"},
            {"id": "s_ne", "slug": "numbers-estimation", "name": "أرقام وتقديرات", "status": "active"},
            {"id": "s_ar", "slug": "assembly-rotation", "name": "تركيب وتدوير", "status": "active"},
            {"id": "s_pm", "slug": "paths-motion", "name": "مسارات وحركة", "status": "active"},
            {"id": "s_se", "slug": "spot-the-error", "name": "اكتشف الخطأ", "status": "active"},
        ]

        def get_scopes(wid):
            return vg_existing if wid == "w_vg" else puz_existing

        self.mock_client.list_scopes.side_effect = get_scopes

        plan = provisioner.build_plan(self.mock_client)
        res = provisioner.execute_plan(self.mock_client, plan)
        self.assertEqual(len(res["scopes_created"]), 0)
        self.assertEqual(len(res["scopes_reused"]), 9)
        self.assertEqual(self.mock_client.create_scope.call_count, 0)


if __name__ == "__main__":
    unittest.main()


class TestWorldTargeting(unittest.TestCase):
    """
    `--only` exists so one World's rollout cannot become an unrelated catalog
    change. These prove the selection is exact in both directions: everything
    the named World needs, and nothing from any other World.
    """

    FORWARD_PUZZLES_SLUGS = [
        "observation-illusions",
        "wordplay-letters",
        "numbers-estimation",
        "assembly-rotation",
        "paths-motion",
        "spot-the-error",
    ]

    def setUp(self):
        self.mock_client = MagicMock(spec=provisioner.TargetClient)
        self.mock_client.base_url = "http://localhost:3002"
        self.mock_client.environment = "local"
        self.mock_client.is_remote = False
        self.mock_client.list_worlds.return_value = [
            {"id": "w_vg", "name": "عالم الالعاب الالكترونية", "slug": "world-1785784447249"},
            {"id": "w_puz", "name": "عالم الالغاز", "slug": "world-1786388973542"},
        ]
        self.mock_client.list_scopes.side_effect = lambda wid: []

    def test_puzzles_only_plans_exactly_the_six_forward_scopes(self):
        plan = provisioner.build_plan(self.mock_client, only=["puzzles"])
        self.assertTrue(plan.is_safe)
        self.assertEqual(len(plan.blockers), 0)
        self.assertEqual(
            [s.slug for s in plan.scope_actions], self.FORWARD_PUZZLES_SLUGS
        )
        self.assertTrue(all(s.action == "CREATE" for s in plan.scope_actions))

    def test_puzzles_only_touches_no_other_world(self):
        plan = provisioner.build_plan(self.mock_client, only=["puzzles"])
        # Zero operations attributed to any other World...
        self.assertEqual({s.world_slug for s in plan.scope_actions}, {"puzzles"})
        # ...and the Video Games Scopes are absent by slug, not merely by count.
        for foreign in ("minecraft", "god-of-war", "resident-evil"):
            self.assertNotIn(foreign, [s.slug for s in plan.scope_actions])
        # A restricted run must not even look at the other World.
        self.assertEqual(
            self.mock_client.list_scopes.call_args_list, [unittest.mock.call("w_puz")]
        )

    def test_unrestricted_run_is_unchanged(self):
        plan = provisioner.build_plan(self.mock_client)
        self.assertEqual(len(plan.scope_actions), 9)
        self.assertEqual({s.world_slug for s in plan.scope_actions}, {"video-games", "puzzles"})
        self.assertIsNone(plan.only)

    def test_empty_selection_means_full_sweep(self):
        # An omitted flag arrives as None/() and must not silently select nothing.
        for empty in (None, (), []):
            plan = provisioner.build_plan(self.mock_client, only=empty)
            self.assertEqual(len(plan.scope_actions), 9)
            self.assertIsNone(plan.only)

    def test_unknown_world_is_refused_before_any_network_call(self):
        with self.assertRaises(ValueError) as caught:
            provisioner.build_plan(self.mock_client, only=["puzzlez"])
        self.assertIn("puzzlez", str(caught.exception))
        self.assertIn("Known:", str(caught.exception))
        # Fails fast: no round trip was spent discovering the typo.
        self.mock_client.list_worlds.assert_not_called()

    def test_restricted_plan_hash_cannot_be_replayed_against_a_sweep(self):
        scoped = provisioner.build_plan(self.mock_client, only=["puzzles"])
        full = provisioner.build_plan(self.mock_client)
        self.assertNotEqual(scoped.plan_hash(), full.plan_hash())
        # And an unrestricted plan still hashes on its scope actions alone, so
        # hashes captured before targeting existed remain valid.
        self.assertEqual(full.plan_hash(), provisioner.build_plan(self.mock_client).plan_hash())

    def test_video_games_only_is_symmetric(self):
        plan = provisioner.build_plan(self.mock_client, only=["video-games"])
        self.assertEqual({s.world_slug for s in plan.scope_actions}, {"video-games"})
        self.assertEqual(len(plan.scope_actions), 3)

    def test_selection_order_follows_the_request(self):
        plan = provisioner.build_plan(self.mock_client, only=["puzzles", "video-games"])
        self.assertEqual(
            [s.world_slug for s in plan.scope_actions][:6], ["puzzles"] * 6
        )
        self.assertEqual(len(plan.scope_actions), 9)


class TestPlanHashBindsTheTarget(unittest.TestCase):
    """
    Environments share ids. The Puzzles World has the same `_id` locally and in
    Production, so two plans can be operation-for-operation identical while
    pointing at completely different databases. A plan hash that did not name
    the target would let a hash approved against localhost authorise the same
    write against Production.
    """

    def _client(self, base_url, environment):
        client = MagicMock(spec=provisioner.TargetClient)
        client.base_url = base_url
        client.environment = environment
        client.is_remote = environment != "local"
        client.list_worlds.return_value = [
            {"id": "w_puz", "name": "عالم الالغاز", "slug": "world-1786388973542"},
        ]
        client.list_scopes.side_effect = lambda wid: []
        return client

    def test_identical_plans_hash_differently_per_environment(self):
        local = provisioner.build_plan(
            self._client("http://localhost:3002", "local"), only=["puzzles"]
        )
        prod = provisioner.build_plan(
            self._client("https://akwaan-api.onrender.com", "production"),
            only=["puzzles"],
        )
        # The operations really are identical — that is the whole danger.
        self.assertEqual(
            [asdict_slug(s) for s in local.scope_actions],
            [asdict_slug(s) for s in prod.scope_actions],
        )
        # ...and the hashes still differ, so one cannot authorise the other.
        self.assertNotEqual(local.plan_hash(), prod.plan_hash())

    def test_same_target_is_still_deterministic(self):
        first = provisioner.build_plan(
            self._client("https://akwaan-api.onrender.com", "production"),
            only=["puzzles"],
        )
        second = provisioner.build_plan(
            self._client("https://akwaan-api.onrender.com", "production"),
            only=["puzzles"],
        )
        self.assertEqual(first.plan_hash(), second.plan_hash())


class TestNewDraftWorld(unittest.TestCase):
    """عالم الدول (owner, 2026-12-22): created as a draft, and only when named."""

    def setUp(self):
        self.client = MagicMock(spec=provisioner.TargetClient)
        self.client.base_url = "http://localhost:3002"
        self.client.environment = "local"
        self.client.is_remote = False
        self.client.list_worlds.return_value = []
        self.client.list_scopes.return_value = []
        self.client.create_world.side_effect = lambda payload: {"id": "w_world", **payload}
        self.client.create_scope.side_effect = lambda wid, payload: {"id": f"id_{payload['slug']}", **payload}

    def test_plans_one_draft_world_and_eight_draft_scopes(self):
        plan = provisioner.build_plan(self.client, only=["world"])
        self.assertTrue(plan.is_safe)
        self.assertEqual([(w.action, w.slug, w.status) for w in plan.world_actions], [("CREATE", "world", "draft")])
        self.assertEqual(len(plan.scope_actions), 8)
        self.assertEqual({(s.action, s.status) for s in plan.scope_actions}, {("CREATE", "draft")})
        # Planning writes nothing.
        self.client.create_world.assert_not_called()
        self.client.create_scope.assert_not_called()

    def test_scope_keys_are_the_manifest_ones(self):
        with open(os.path.join(os.path.dirname(__file__), "../.opencode/authoring-manifest.json"), encoding="utf-8") as f:
            manifest = json.load(f)
        plan = provisioner.build_plan(self.client, only=["world"])
        self.assertEqual({s.slug for s in plan.scope_actions}, set(manifest["worlds"]["world"]["scopes"]))

    def test_a_sweep_never_creates_it(self):
        self.client.list_worlds.return_value = [
            {"id": "w_vg", "name": "x", "slug": "video-games"},
            {"id": "w_puz", "name": "y", "slug": "puzzles"},
        ]
        plan = provisioner.build_plan(self.client)
        self.assertEqual(plan.world_actions, [])
        self.assertEqual({s.world_slug for s in plan.scope_actions}, {"video-games", "puzzles"})

    def test_scopes_go_under_the_world_it_created(self):
        plan = provisioner.build_plan(self.client, only=["world"])
        result = provisioner.execute_plan(self.client, plan)
        self.assertEqual(self.client.create_world.call_args.args[0]["status"], "draft")
        self.assertEqual({call.args[0] for call in self.client.create_scope.call_args_list}, {"w_world"})
        self.assertEqual(len(result["scopes_created"]), 8)

    def test_an_existing_world_is_reused_whatever_its_status(self):
        self.client.list_worlds.return_value = [{"id": "w1", "name": "عالم الدول", "slug": "world", "status": "active"}]
        plan = provisioner.build_plan(self.client, only=["world"])
        self.assertEqual([w.action for w in plan.world_actions], ["EXISTS_IDENTICAL"])
        provisioner.execute_plan(self.client, plan)
        self.client.create_world.assert_not_called()


def asdict_slug(action):
    return (action.action, action.world_slug, action.slug, action.name, action.status)
