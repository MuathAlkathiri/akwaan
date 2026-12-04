"use client";

import { AdminListRow } from "@/components/admin";
import { EntityStatusBadge, ReadinessBadge } from "../shared";
import { WorldAvatar } from "./world-avatar";
import { WorldStats } from "./world-stats";
import type { World } from "../../types";

interface WorldCardProps {
  world: World;
  selected: boolean;
  onSelect: () => void;
}

/**
 * One World in the list. Selecting is all a row does: editing and deleting
 * live in the detail header, away from a stray click while scanning the list.
 */
export function WorldCard({ world, selected, onSelect }: WorldCardProps) {
  return (
    <AdminListRow
      selected={selected}
      aria-pressed={selected}
      onClick={onSelect}
      className="flex-row items-center gap-3"
    >
      <WorldAvatar world={world} />
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="truncate text-base font-bold">{world.name}</span>
        <span className="flex flex-wrap gap-1.5">
          <EntityStatusBadge status={world.status} />
          <ReadinessBadge readiness={world.readiness?.readiness} />
        </span>
        <WorldStats world={world} variant="compact" className="truncate" />
      </span>
    </AdminListRow>
  );
}
