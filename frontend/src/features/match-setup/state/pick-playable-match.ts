import type { ScopeCheckResult } from "../api/setup-content-check";
import {
  OCCURRENCE_COUNT,
  SCOPES_PER_OCCURRENCE,
  type DraftOccurrence,
} from "./match-setup-draft";

/** How many times a draw is put to the server before giving up. */
export const PICK_ATTEMPTS = 5;

export interface PickPlayableMatchInput {
  /** How many Worlds to draw: a whole Match unless the host picked one. */
  count?: number;
  worldIds: readonly string[];
  /**
   * The Scopes of a World this account can still play: browsable, and not used
   * up. Asked only for Worlds the draw actually reaches.
   */
  openScopeIds: (worldId: string) => Promise<readonly string[]>;
  /** Whether four Scopes can play the World's board — the launch's own draw. */
  checkScopes: (
    worldId: string,
    scopeIds: string[],
  ) => Promise<ScopeCheckResult>;
  random?: () => number;
}

interface Drawn {
  worldId: string;
  /** What this World can still be drawn from, the picked four included. */
  pool: string[];
  scopeIds: string[];
  passed: boolean;
  redrawn: boolean;
}

/**
 * Different Worlds and four Scopes each that this account can play, or
 * `undefined` when none came up.
 *
 * One attempt is one full set put to the server. A World that comes back short
 * is drawn again without the Scope the server named, then replaced by another
 * World; the ones that passed are kept and not asked about twice.
 */
export async function pickPlayableMatch({
  count = OCCURRENCE_COUNT,
  worldIds,
  openScopeIds,
  checkScopes,
  random = Math.random,
}: PickPlayableMatchInput): Promise<DraftOccurrence[] | undefined> {
  const waiting = shuffled(worldIds, random);

  const nextWorld = async (): Promise<Drawn | undefined> => {
    for (let id = waiting.shift(); id !== undefined; id = waiting.shift()) {
      const pool = [...(await openScopeIds(id))];
      if (pool.length < SCOPES_PER_OCCURRENCE) continue;
      return {
        worldId: id,
        pool,
        scopeIds: four(pool, random),
        passed: false,
        redrawn: false,
      };
    }
    return undefined;
  };

  const drawn: Drawn[] = [];
  while (drawn.length < count) {
    const next = await nextWorld();
    if (!next) return undefined;
    drawn.push(next);
  }

  for (let attempt = 1; attempt <= PICK_ATTEMPTS; attempt += 1) {
    await Promise.all(
      drawn.map(async (entry) => {
        if (entry.passed) return;
        const result = await checkScopes(entry.worldId, entry.scopeIds);
        entry.passed = result.ok;
        if (!result.ok) {
          const { scopeId } = result.shortfall;
          entry.pool = entry.pool.filter((id) => id !== scopeId);
        }
      }),
    );
    if (drawn.every((entry) => entry.passed)) {
      return drawn.map((entry, occurrenceIndex) => ({
        occurrenceIndex,
        worldId: entry.worldId,
        selectedScopeIds: entry.scopeIds,
      }));
    }
    if (attempt === PICK_ATTEMPTS) break;

    for (const [index, entry] of drawn.entries()) {
      if (entry.passed) continue;
      const canRedraw = entry.pool.length >= SCOPES_PER_OCCURRENCE;
      const replacement =
        canRedraw && !entry.redrawn ? undefined : await nextWorld();
      if (replacement) {
        drawn[index] = replacement;
      } else if (canRedraw) {
        entry.scopeIds = four(entry.pool, random);
        entry.redrawn = true;
      } else {
        return undefined;
      }
    }
  }
  return undefined;
}

const four = (pool: readonly string[], random: () => number) =>
  shuffled(pool, random).slice(0, SCOPES_PER_OCCURRENCE);

function shuffled<T>(items: readonly T[], random: () => number): T[] {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    [copy[index], copy[swap]] = [copy[swap], copy[index]];
  }
  return copy;
}
