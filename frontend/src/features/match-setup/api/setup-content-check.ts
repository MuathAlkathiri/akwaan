import { queryOptions, useQuery } from "@tanstack/react-query";
import apiClient from "@/lib/api/client";
import { SCOPES_PER_OCCURRENCE } from "../state/match-setup-draft";

/**
 * What the setup screen asks the server about the host's own account before
 * Continue (owner, 2026-12-15). Both are reads; nothing is created.
 *
 * - which Scopes the account has used up, so they are hidden, and which Worlds
 *   no longer have four Scopes left, so they cannot be picked;
 * - whether this account has seen too much of four picked Scopes to play the
 *   World's board — the same draw a launch runs. A challenge the catalogue
 *   cannot fill for anyone is not refused here; the board shows it as
 *   «غير متاح» (owner, 2026-12-16).
 */

export interface WorldScopeAvailability {
  worldId: string;
  spentScopeIds: string[];
  openScopeCount: number;
}

export interface ScopeContentShortfall {
  slotKey: string;
  challengeTypeSlug: string;
  challengeName: string;
  scopeId: string;
  scopeName: string;
  unseen: number;
  /** Arabic, ready to show: «نطاق … ما فيه أسئلة كافية، اختر نطاق ثاني». */
  message: string;
}

export type ScopeCheckResult =
  { ok: true } | { ok: false; shortfall: ScopeContentShortfall };

/** Shared by the setup screen and the random pick, so both read one answer. */
export function scopeAvailabilityQuery(worldIds: string[]) {
  const ids = [...new Set(worldIds)].sort().slice(0, 30);
  return queryOptions({
    queryKey: ["match-setup", "scope-availability", ids.join(",")] as const,
    enabled: ids.length > 0,
    queryFn: async (): Promise<Map<string, WorldScopeAvailability>> => {
      const response = await apiClient.get<WorldScopeAvailability[]>(
        "/match-setup/scope-availability",
        { params: { worldIds: ids.join(",") } },
      );
      return new Map(response.data.map((row) => [row.worldId, row]));
    },
    staleTime: 30_000,
    // A failed read hides nothing and blocks nothing: Match creation checks
    // the same thing again on the server.
    retry: false,
  });
}

export const useScopeAvailability = (worldIds: string[]) =>
  useQuery(scopeAvailabilityQuery(worldIds));

export const checkScopes = async (
  worldId: string,
  selectedScopeIds: string[],
): Promise<ScopeCheckResult> =>
  (
    await apiClient.post<ScopeCheckResult>("/match-setup/scope-check", {
      worldId,
      selectedScopeIds,
    })
  ).data;

export function useScopeCheck(worldId: string, selectedScopeIds: string[]) {
  const ids = [...selectedScopeIds].sort();
  const complete = ids.length === SCOPES_PER_OCCURRENCE;
  return useQuery({
    queryKey: ["match-setup", "scope-check", worldId, ids.join(",")] as const,
    enabled: Boolean(worldId) && complete,
    queryFn: () => checkScopes(worldId, selectedScopeIds),
    staleTime: 30_000,
    retry: 1,
  });
}
