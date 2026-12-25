import { useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  checkScopes,
  scopeAvailabilityQuery,
} from "@/features/match-setup/api/setup-content-check";
import {
  SCOPES_PER_OCCURRENCE,
  type DraftOccurrence,
} from "@/features/match-setup/state/match-setup-draft";
import { pickPlayableMatch } from "@/features/match-setup/state/pick-playable-match";
import { fetchPlayableScopes } from "../api/player-catalog.api";
import type { PlayableWorld } from "../types";
import { isSelectableScope } from "../utils/scopes";
import { playerCatalogKeys } from "./use-player-catalog";

/**
 * The random draw, wired to the server. «العب الحين» asks it for a whole Match;
 * a World the host picks asks it for that World alone.
 *
 * A guest has no history to run out of, and both setup checks need an account,
 * so a guest's draw asks neither.
 */
export function useMatchPick(
  worlds: readonly PlayableWorld[],
  isAuthenticated: boolean,
) {
  const client = useQueryClient();
  return useCallback(
    async (onlyWorldId?: string): Promise<DraftOccurrence[] | undefined> => {
      const worldIds = worlds.map((world) => world.id);
      // A check that cannot be read hides nothing and blocks nothing, as on the
      // setup screen: creating the Match asks the server the same thing again.
      const availability =
        isAuthenticated && worldIds.length
          ? await client
              .fetchQuery(scopeAvailabilityQuery(worldIds))
              .catch(() => undefined)
          : undefined;

      return pickPlayableMatch({
        ...(onlyWorldId ? { count: 1 } : {}),
        worldIds: (onlyWorldId ? [onlyWorldId] : worldIds).filter((id) => {
          const open = availability?.get(id)?.openScopeCount;
          return open === undefined || open >= SCOPES_PER_OCCURRENCE;
        }),
        openScopeIds: async (worldId) => {
          const scopes = await client.fetchQuery({
            queryKey: playerCatalogKeys.scopes(worldId),
            queryFn: () => fetchPlayableScopes(worldId),
          });
          const spent = new Set(availability?.get(worldId)?.spentScopeIds);
          return scopes
            .filter((scope) => isSelectableScope(scope) && !spent.has(scope.id))
            .map((scope) => scope.id);
        },
        checkScopes: async (worldId, scopeIds) =>
          isAuthenticated
            ? checkScopes(worldId, scopeIds).catch(() => ({
                ok: true as const,
              }))
            : { ok: true },
      });
    },
    [client, isAuthenticated, worlds],
  );
}
