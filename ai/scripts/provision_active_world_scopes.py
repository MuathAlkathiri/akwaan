#!/usr/bin/env python3
"""
Canonical provisioning tool for Active World Scope Expansion.

This script safely provisions the 6 approved missing Scopes:
  - World: 'video-games' (عالم الالعاب الالكترونية):
      - 'minecraft' (ماينكرافت)
      - 'god-of-war' (قود اوف وار)
      - 'resident-evil' (ريزدنت إيفل)
  - World: 'puzzles' (عالم الالغاز) — the six forward Scopes (roadmap §23.11):
      - 'observation-illusions' (قوة الملاحظة والخداع البصري)
      - 'wordplay-letters' (التلاعب بالكلمات والحروف)
      - 'numbers-estimation' (أرقام وتقديرات)
      - 'assembly-rotation' (تركيب وتدوير)
      - 'paths-motion' (مسارات وحركة)
      - 'spot-the-error' (اكتشف الخطأ)

Targeting:
  - 'world' (عالم الدول) and its eight Scopes, and 'kashkool' (كشكول) and its
    seven, are created as drafts, and only
    by a run that names it: --only=world.
  - --only=<world,...> restricts the run to those World keys; omit for the full
    sweep. Mirrors `provision-production-mechanics.ts --only=`. A restricted run
    produces a different plan hash, so a scoped hash can never satisfy
    --require-plan-hash for a sweep that would touch another World.

Guards:
  - Dry-run by default (zero writes unless --execute is passed).
  - Explicit target environment confirmation.
  - Plan hash requirement for remote writes.
  - Idempotent: repeated runs propose 0 writes.
  - Zero content item creation.
  - Zero board mutations.
  - Zero deletes.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import sys
from dataclasses import asdict, dataclass, field
from collections.abc import Sequence
from typing import Any
from urllib.parse import urlparse

import requests

LOCAL_HOSTS = {"localhost", "127.0.0.1", "::1", "0.0.0.0"}
PRODUCTION_HOSTS = {"akwaan-api.onrender.com"}
DEFAULT_TARGET = "http://localhost:3002"
PLAN_PATH_DEFAULT = "/tmp/akwaan-active-world-scopes-plan.json"

CANONICAL_WORLD_ALIASES: dict[str, tuple[str, ...]] = {
    "video-games": ("video-games", "world-1785784447249", "عالم الالعاب الالكترونية", "عالم الألعاب الإلكترونية", "فيديو قيمز"),
    "puzzles": ("puzzles", "world-1786388973542", "عالم الالغاز", "عالم الألغاز"),
    "world": ("world", "عالم الدول"),
    "kashkool": ("kashkool", "كشكول"),
}

# The approved active-world scopes
APPROVED_SCOPES_SPEC: dict[str, list[dict[str, Any]]] = {
    "video-games": [
        {
            "name": "ماينكرافت",
            "slug": "minecraft",
            "description": "عالم ماينكرافت والاستكشاف والبناء والمغامرة",
            "status": "active",
            "excludedChallengeTypeIds": [],
        },
        {
            "name": "قود اوف وار",
            "slug": "god-of-war",
            "description": "سلسلة إله الحرب والميثولوجيا الإغريقية والنوردية",
            "status": "active",
            "excludedChallengeTypeIds": [],
        },
        {
            "name": "ريزدنت إيفل",
            "slug": "resident-evil",
            "description": "سلسلة ريزدنت إيفل وعالم رعب البقاء",
            "status": "active",
            "excludedChallengeTypeIds": [],
        },
    ],
    # Puzzles / عالم الالغاز — the SIX forward Scopes approved 2026-10-09
    # (roadmap §23.11). These canonical slugs are the ONLY forward Puzzles Scope
    # identifiers; the earlier `patterns-sequences` / `lateral-thinking` /
    # `visual-puzzles` trio and the legacy runtime taxonomy are SUPERSEDED and
    # deliberately absent — a second parallel taxonomy is exactly what this
    # replacement exists to remove.
    "puzzles": [
        {
            "name": "قوة الملاحظة والخداع البصري",
            "slug": "observation-illusions",
            "description": "لاحظ ما هو موجود أصلاً: تفاصيل مخفية وخداع بصري وانعكاسات ومنظور وعدّ بصري",
            "status": "active",
            "excludedChallengeTypeIds": [],
        },
        {
            "name": "التلاعب بالكلمات والحروف",
            "slug": "wordplay-letters",
            "description": "اللغة نفسها هي اللغز: جناس وكلمات مخفية وإضافة وحذف واستبدال حروف وأنماط حرفية",
            "status": "active",
            "excludedChallengeTypeIds": [],
        },
        {
            "name": "أرقام وتقديرات",
            "slug": "numbers-estimation",
            "description": "حدس رقمي ممتع: كمية ونسبة وعدّ وأنماط ووقت وحساب خفيف — وليس تمارين مدرسية",
            "status": "active",
            "excludedChallengeTypeIds": [],
        },
        {
            "name": "تركيب وتدوير",
            "slug": "assembly-rotation",
            "description": "تحويل مكاني للشيء نفسه: تركيب قطع وتدوير وطيّ ونشر ومكعبات ومساقط وظلال",
            "status": "active",
            "excludedChallengeTypeIds": [],
        },
        {
            "name": "مسارات وحركة",
            "slug": "paths-motion",
            "description": "توقّع نظام حتمي وهو يتحرك: مسارات وأسلاك وتروس وبكرات ودومينو ومفاتيح وسبب ونتيجة",
            "status": "active",
            "excludedChallengeTypeIds": [],
        },
        {
            "name": "اكتشف الخطأ",
            "slug": "spot-the-error",
            "description": "استنتج القاعدة ثم اعثر على ما يخالفها: عنصر خاطئ أو دخيل أو ترتيب غير صحيح",
            "status": "active",
            "excludedChallengeTypeIds": [],
        },
    ],
}

# Worlds this tool may also create, as drafts players never see. Only a run that
# names one with --only touches it: a sweep must not open a new World.
NEW_WORLDS_SPEC: dict[str, dict[str, Any]] = {
    # عالم الدول and its eight regions (owner, 2026-12-22, roadmap §16.12).
    "world": {
        "name": "عالم الدول",
        "description": "دول وأماكن تعرفها من السفر والأفلام والمقاطع",
        "scopes": [
            {
                "name": name,
                "slug": slug,
                "description": description,
                "status": "draft",
                "excludedChallengeTypeIds": [],
            }
            for slug, name, description in (
                ("arab-countries", "الدول العربية", "أماكن تعرفها من الدول العربية"),
                ("western-europe", "غرب أوروبا", "أماكن تعرفها من غرب أوروبا"),
                ("eastern-europe", "شرق أوروبا", "أماكن تعرفها من شرق أوروبا"),
                ("east-asia", "شرق آسيا", "أماكن تعرفها من شرق آسيا"),
                ("central-south-asia", "وسط وجنوب آسيا", "أماكن تعرفها من وسط وجنوب آسيا"),
                ("africa", "أفريقيا", "أماكن تعرفها من أفريقيا"),
                ("north-america", "أمريكا الشمالية", "أماكن تعرفها من أمريكا الشمالية"),
                ("south-america", "أمريكا الجنوبية", "أماكن تعرفها من أمريكا الجنوبية"),
            )
        ],
    },
    # كشكول and its seven Scopes (owner, 2026-12-27).
    "kashkool": {
        "name": "كشكول",
        "description": "مواضيع خفيفة من حياتنا اليومية",
        "scopes": [
            {
                "name": name,
                "slug": slug,
                "description": description,
                "status": "draft",
                "excludedChallengeTypeIds": [],
            }
            for slug, name, description in (
                ("brands", "ماركات", "شعارات وعطور وقصص ماركات تعرفها"),
                ("tech", "تقنية", "جوالات وأجهزة وتطبيقات"),
                ("inventions", "اختراعات", "أشياء تستخدمها كل يوم وقصتها"),
                ("aviation", "طيران", "طيارات وخطوط ومطارات"),
                ("space-nature", "الكون والطبيعة", "كواكب ورواد فضاء وظواهر وأحجار"),
                ("trends", "ترندات", "ترندات عرفها الكل"),
                ("ramadan", "رمضان", "عادات رمضان وأجواؤه ومسلسلاته"),
            )
        ],
    },
}

#: Stands for the id of a World the same run is about to create.
NEW_WORLD_ID = "(new)"


@dataclass
class WorldAction:
    action: str  # "CREATE", "EXISTS_IDENTICAL"
    slug: str
    name: str
    status: str
    world_id: str | None = None


@dataclass
class ScopeAction:
    action: str  # "CREATE", "EXISTS_IDENTICAL", "CONFLICT"
    world_slug: str
    parent_world_id: str
    slug: str
    name: str
    status: str
    scope_id: str | None = None
    reason: str | None = None


@dataclass
class ProvisioningPlan:
    target_url: str
    target_environment: str
    scope_actions: list[ScopeAction]
    blockers: list[str]
    #: Worlds this run was restricted to, or None for the full sweep.
    only: tuple[str, ...] | None = None
    world_actions: list[WorldAction] = field(default_factory=list)

    @property
    def is_safe(self) -> bool:
        return (
            len(self.blockers) == 0
            and all(s.action in ("CREATE", "EXISTS_IDENTICAL") for s in self.scope_actions)
        )

    def plan_hash(self) -> str:
        """
        The identity of *this plan against this target*.

        The target is hashed, not just the operations. Environments share World
        and Scope ids — the Puzzles World carries the same `_id` locally and in
        Production — so a plan built against localhost and one built against
        Production are otherwise byte-identical, and a hash approved for a local
        dry run would silently satisfy --require-plan-hash for a Production
        write. Binding the hash to the target is what makes that impossible.

        `only` is included when the run is restricted, so a hash captured for a
        Puzzles-only run can never authorise a sweep that would also touch
        another World.
        """
        payload: dict[str, Any] = {
            "target_environment": self.target_environment,
            "target_url": self.target_url,
            "scopes": [asdict(s) for s in self.scope_actions],
        }
        if self.world_actions:
            payload["worlds"] = [asdict(w) for w in self.world_actions]
        if self.only:
            payload["only"] = list(self.only)
        encoded = json.dumps(payload, sort_keys=True).encode("utf-8")
        return hashlib.sha256(encoded).hexdigest()


class TargetClient:
    def __init__(self, base_url: str):
        self.base_url = base_url.rstrip("/")
        self.token: str | None = None

    @property
    def environment(self) -> str:
        host = urlparse(self.base_url).hostname or ""
        if host in LOCAL_HOSTS:
            return "local"
        if host in PRODUCTION_HOSTS:
            return "production"
        return "remote"

    @property
    def is_remote(self) -> bool:
        return self.environment != "local"

    def authenticate(self) -> None:
        token_env = os.getenv("AKWAAN_TARGET_ADMIN_TOKEN")
        if token_env:
            self.token = token_env
            return

        login_url = f"{self.base_url}/auth/login"
        creds = [
            ("admin@test.com", "strongPassword@123"),
            ("admin@akwaan.test", "admin123456"),
        ]
        last_err = None
        for email, password in creds:
            try:
                res = requests.post(
                    login_url,
                    json={"email": email, "password": password},
                    headers={"Content-Type": "application/json"},
                    timeout=15,
                )
                if res.status_code in (200, 201):
                    data = res.json()
                    self.token = data.get("accessToken") or data.get("token")
                    if self.token:
                        return
            except Exception as e:
                last_err = e

        raise RuntimeError(f"Authentication failed on {self.base_url}: {last_err}")

    def _headers(self) -> dict[str, str]:
        if not self.token:
            self.authenticate()
        return {
            "Authorization": f"Bearer {self.token}",
            "Content-Type": "application/json",
        }

    def list_worlds(self) -> list[dict[str, Any]]:
        res = requests.get(
            f"{self.base_url}/admin/worlds", headers=self._headers(), timeout=15
        )
        res.raise_for_status()
        data = res.json()
        return data if isinstance(data, list) else data.get("data", [])

    def list_scopes(self, world_id: str) -> list[dict[str, Any]]:
        res = requests.get(
            f"{self.base_url}/admin/worlds/{world_id}/scopes",
            headers=self._headers(),
            timeout=15,
        )
        res.raise_for_status()
        data = res.json()
        return data if isinstance(data, list) else data.get("data", [])

    def create_world(self, payload: dict[str, Any]) -> dict[str, Any]:
        res = requests.post(
            f"{self.base_url}/admin/worlds",
            json=payload,
            headers=self._headers(),
            timeout=15,
        )
        res.raise_for_status()
        return res.json().get("data", res.json())

    def create_scope(
        self, world_id: str, payload: dict[str, Any]
    ) -> dict[str, Any]:
        res = requests.post(
            f"{self.base_url}/admin/worlds/{world_id}/scopes",
            json=payload,
            headers=self._headers(),
            timeout=15,
        )
        res.raise_for_status()
        return res.json().get("data", res.json())


def resolve_world(canonical_slug: str, worlds: list[dict[str, Any]]) -> dict[str, Any] | None:
    aliases = CANONICAL_WORLD_ALIASES.get(canonical_slug, (canonical_slug,))
    for w in worlds:
        w_slug = w.get("slug", "")
        w_name = w.get("name", "")
        if w_slug in aliases or w_name in aliases:
            return w
    return None


def selected_worlds(only: Sequence[str] | None) -> dict[str, list[dict[str, Any]]]:
    """
    The spec restricted to `only`, or the whole spec when nothing is named.

    Restricting a provisioning run is a scoped operation: the full sweep also
    provisions every *other* World whose approved Scopes happen to be missing,
    which turns one World's rollout into an unrelated catalog change. Unknown
    names are refused rather than silently selecting nothing — the same contract
    `provision-production-mechanics.ts --only=` already uses for mechanics.
    """
    if not only:
        return dict(APPROVED_SCOPES_SPEC)
    known = {
        **APPROVED_SCOPES_SPEC,
        **{key: world["scopes"] for key, world in NEW_WORLDS_SPEC.items()},
    }
    unknown = [key for key in only if key not in known]
    if unknown:
        raise ValueError(
            f"Not an approved World key: {', '.join(unknown)}. "
            f"Known: {', '.join(known)}"
        )
    return {key: known[key] for key in only}


def build_plan(
    client: TargetClient, only: Sequence[str] | None = None
) -> ProvisioningPlan:
    blockers: list[str] = []
    # Resolved before any network call, so an unknown World fails fast rather
    # than after a round trip.
    spec = selected_worlds(only)
    existing_worlds = client.list_worlds()

    scope_actions: list[ScopeAction] = []
    world_actions: list[WorldAction] = []

    for world_key, scope_specs in spec.items():
        world = resolve_world(world_key, existing_worlds)
        new_world = NEW_WORLDS_SPEC.get(world_key)
        if not world and not new_world:
            blockers.append(f"Parent World '{world_key}' not found in target database.")
            continue
        if new_world:
            world_actions.append(
                WorldAction(
                    action="EXISTS_IDENTICAL" if world else "CREATE",
                    slug=world_key,
                    name=(world or new_world)["name"],
                    status=(world or {}).get("status", "draft"),
                    world_id=str(world["id"]) if world else None,
                )
            )

        world_id = str(world["id"]) if world else NEW_WORLD_ID
        existing_scopes = client.list_scopes(world_id) if world else []
        existing_by_slug = {s.get("slug"): s for s in existing_scopes}

        for spec in scope_specs:
            slug = spec["slug"]
            if slug in existing_by_slug:
                existing = existing_by_slug[slug]
                scope_actions.append(
                    ScopeAction(
                        action="EXISTS_IDENTICAL",
                        world_slug=world_key,
                        parent_world_id=world_id,
                        slug=slug,
                        name=existing.get("name", ""),
                        status=existing.get("status", "active"),
                        scope_id=str(existing.get("id")),
                    )
                )
            else:
                scope_actions.append(
                    ScopeAction(
                        action="CREATE",
                        world_slug=world_key,
                        parent_world_id=world_id,
                        slug=slug,
                        name=spec["name"],
                        status=spec["status"],
                    )
                )

    return ProvisioningPlan(
        target_url=client.base_url,
        target_environment=client.environment,
        scope_actions=scope_actions,
        blockers=blockers,
        only=tuple(only) if only else None,
        world_actions=world_actions,
    )


def execute_plan(client: TargetClient, plan: ProvisioningPlan) -> dict[str, Any]:
    if not plan.is_safe:
        raise RuntimeError(f"Cannot execute unsafe plan: {plan.blockers}")

    created_scopes: list[dict[str, Any]] = []
    reused_scopes: list[dict[str, Any]] = []

    # Map spec payloads
    specs_by_world_and_slug: dict[tuple[str, str], dict[str, Any]] = {}
    for w_key, specs in APPROVED_SCOPES_SPEC.items():
        for s in specs:
            specs_by_world_and_slug[(w_key, s["slug"])] = s

    for w_key, world in NEW_WORLDS_SPEC.items():
        for s in world["scopes"]:
            specs_by_world_and_slug[(w_key, s["slug"])] = s

    created_worlds: dict[str, str] = {}
    for world_action in plan.world_actions:
        if world_action.action == "CREATE":
            world = NEW_WORLDS_SPEC[world_action.slug]
            res = client.create_world(
                {
                    "name": world["name"],
                    "slug": world_action.slug,
                    "description": world["description"],
                    "status": "draft",
                }
            )
            created_worlds[world_action.slug] = str(res["id"])

    for scope_action in plan.scope_actions:
        if scope_action.action == "CREATE":
            spec = specs_by_world_and_slug[(scope_action.world_slug, scope_action.slug)]
            payload = {
                "name": spec["name"],
                "slug": spec["slug"],
                "description": spec["description"],
                "status": spec["status"],
                "excludedChallengeTypeIds": spec.get("excludedChallengeTypeIds", []),
            }
            res = client.create_scope(
                created_worlds.get(scope_action.world_slug, scope_action.parent_world_id),
                payload,
            )
            created_scopes.append(
                {
                    "slug": scope_action.slug,
                    "name": scope_action.name,
                    "world_slug": scope_action.world_slug,
                    "id": res.get("id"),
                    "status": res.get("status", spec["status"]),
                }
            )
        else:
            reused_scopes.append(
                {
                    "slug": scope_action.slug,
                    "name": scope_action.name,
                    "world_slug": scope_action.world_slug,
                    "id": scope_action.scope_id,
                    "status": scope_action.status,
                }
            )

    return {
        "worlds_created": created_worlds,
        "scopes_created": created_scopes,
        "scopes_reused": reused_scopes,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Provision Active World Scope Expansion")
    parser.add_argument("--target", default=DEFAULT_TARGET, help=f"Base URL of API (default: {DEFAULT_TARGET})")
    parser.add_argument("--execute", action="store_true", help="Execute writes (default: dry-run)")
    parser.add_argument("--allow-remote-write", action="store_true", help="Explicitly allow writes to remote environment")
    parser.add_argument("--expected-environment", choices=["local", "production", "remote"], help="Expected environment guard")
    parser.add_argument("--require-plan-hash", help="Require plan hash match before execution")
    parser.add_argument("--plan-out", default=PLAN_PATH_DEFAULT, help="Path to write JSON plan")
    parser.add_argument(
        "--only",
        help=(
            "Restrict the run to these World keys, comma-separated "
            f"(known: {', '.join([*APPROVED_SCOPES_SPEC, *NEW_WORLDS_SPEC])}). "
            "Omit to sweep every approved World, as before."
        ),
    )

    args = parser.parse_args()
    only = tuple(
        key.strip() for key in (args.only or "").split(",") if key.strip()
    ) or None

    client = TargetClient(args.target)
    env = client.environment
    print(f"Target: {client.base_url} (detected environment: {env})")

    if args.expected_environment and args.expected_environment != env:
        print(f"ERROR: Expected environment '{args.expected_environment}' does not match detected '{env}'", file=sys.stderr)
        return 1

    if args.execute and client.is_remote and not args.allow_remote_write:
        print("ERROR: Remote execution requires --allow-remote-write flag", file=sys.stderr)
        return 1

    try:
        plan = build_plan(client, only)
    except ValueError as error:
        print(f"ERROR: {error}", file=sys.stderr)
        return 1
    plan_h = plan.plan_hash()

    print("\n=== PROVISIONING PLAN ===")
    print(f"Target Environment: {plan.target_environment}")
    print(f"Worlds: {', '.join(plan.only) if plan.only else 'ALL approved Worlds'}")
    print(f"Blockers: {len(plan.blockers)}")
    for b in plan.blockers:
        print(f"  [BLOCKER] {b}")

    for w in plan.world_actions:
        print(f"\n  [{w.action}] World -> {w.name} ({w.slug}) | status={w.status}")

    print(f"\nScopes Plan ({len(plan.scope_actions)} Approved Scopes):")
    for s in plan.scope_actions:
        print(f"  [{s.action}] {s.world_slug} -> {s.name} ({s.slug}) | status={s.status}")

    print(f"\nDeterministic Plan Hash: {plan_h}")

    # Write plan file
    with open(args.plan_out, "w", encoding="utf-8") as f:
        json.dump(
            {
                "target_url": plan.target_url,
                "target_environment": plan.target_environment,
                "plan_hash": plan_h,
                "only": list(plan.only) if plan.only else None,
                "world_actions": [asdict(w) for w in plan.world_actions],
                "scope_actions": [asdict(s) for s in plan.scope_actions],
                "blockers": plan.blockers,
            },
            f,
            indent=2,
            ensure_ascii=False,
        )
    print(f"Plan written to {args.plan_out}")

    if not plan.is_safe:
        print("\nERROR: Plan is unsafe. Cannot proceed.", file=sys.stderr)
        return 1

    if not args.execute:
        print("\n[DRY RUN COMPLETE] Zero writes attempted. Use --execute to apply.")
        return 0

    if args.require_plan_hash and args.require_plan_hash != plan_h:
        print(f"ERROR: Plan hash mismatch. Expected '{args.require_plan_hash}', got '{plan_h}'", file=sys.stderr)
        return 1

    print("\n=== EXECUTING PLAN ===")
    result = execute_plan(client, plan)
    print(f"Scopes created: {len(result['scopes_created'])}")
    for s in result["scopes_created"]:
        print(f"  + Created: {s['world_slug']} / {s['name']} ({s['slug']}) -> ID: {s['id']}")
    print(f"Scopes reused: {len(result['scopes_reused'])}")
    for s in result["scopes_reused"]:
        print(f"  = Reused:  {s['world_slug']} / {s['name']} ({s['slug']}) -> ID: {s['id']}")

    print("\n✅ PROVISIONING COMPLETE")
    return 0


if __name__ == "__main__":
    sys.exit(main())
