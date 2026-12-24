import { holdId, isHeld } from './autopilot-holds';
import type { AutopilotSettings, CellKey, Hold } from './autopilot.types';
import { askable, type AskableRow } from './production-top';

/** One round of the hourly automatic generation, and its batches. */
export const ROUND_QUESTIONS = 30;
export const BATCH_MIN = 10;
export const BATCH_MAX = 15;
export const MAX_BATCHES = 3;
/** A round prices no more than this, however many cells turn it away. */
export const MAX_PRICE_CHECKS = 20;

/** They need the owner to choose a clip, so no round draws from them. */
export const VOICE_FAMILY_KEYS = ['voice-mimic', 'animal-voice-mimic'] as const;

/** What a round reads of a line of the production list (`InventoryRow`). */
export interface RoundRow extends CellKey, AskableRow {
  ready: number | null;
}

export interface RoundCell extends CellKey {
  /** Players can open its Scope today. */
  seen: boolean;
  /** Questions still missing, less those that wait for a decision. */
  ask: number;
}

/** The UTC hour a round belongs to: `2026-12-24T09`. */
export const hourKey = (now: Date): string => now.toISOString().slice(0, 13);

/** Questions a round may add before the waiting limit, 0 when too few fit. */
export function roundBudget(ready: number, maxWaiting: number): number {
  const room = maxWaiting - ready;
  return room >= BATCH_MIN ? Math.min(ROUND_QUESTIONS, room) : 0;
}

/** The cells the settings allow, that miss questions and are not held. */
export function roundCells({
  rows,
  settings,
  holds,
  now,
  seen,
}: {
  rows: readonly RoundRow[];
  settings: AutopilotSettings;
  holds: readonly Hold[];
  now: Date;
  /** `world/scope`, both active. */
  seen: ReadonlySet<string>;
}): RoundCell[] {
  const held = new Set(holds.filter((hold) => isHeld(hold, now)).map(holdId));
  return rows.flatMap((row) => {
    const { worldKey, scopeKey, mechanicKey, ready } = row;
    if (
      ready === null ||
      !settings.mechanicKeys.includes(mechanicKey) ||
      settings.excludedWorldKeys.includes(worldKey) ||
      held.has(holdId({ worldKey, scopeKey, mechanicKey }))
    )
      return [];
    const ask = askable(row, settings.stockTarget - ready);
    return ask > 0
      ? [
          {
            worldKey,
            scopeKey,
            mechanicKey,
            seen: seen.has(`${worldKey}/${scopeKey}`),
            ask,
          },
        ]
      : [];
  });
}

/**
 * What players can see first, then a World this round has not used yet, then
 * the largest gap. A tie keeps the list's own order.
 */
export function nextCell(
  cells: readonly RoundCell[],
  usedWorlds: ReadonlySet<string>,
): RoundCell | null {
  const lead = (a: RoundCell, b: RoundCell) =>
    Number(a.seen) - Number(b.seen) ||
    Number(usedWorlds.has(b.worldKey)) - Number(usedWorlds.has(a.worldKey)) ||
    a.ask - b.ask;
  return cells.reduce<RoundCell | null>(
    (best, cell) => (best === null || lead(cell, best) > 0 ? cell : best),
    null,
  );
}

/**
 * Questions for the next batch. What it leaves of the round is enough for
 * another batch or nothing, where the numbers allow it.
 */
export function batchSize(left: number, ask: number): number {
  const size = Math.min(BATCH_MAX, left, ask);
  const rest = left - size;
  const shorter = left - BATCH_MIN;
  return rest > 0 && rest < BATCH_MIN && shorter >= BATCH_MIN
    ? Math.min(size, shorter)
    : size;
}

/**
 * How many of the `asked` questions what is left of the day pays for. Fewer
 * than a batch, when more than that is missing, is not worth a batch: 0.
 */
export function fittingCount(
  asked: number,
  ask: number,
  estimate: { micros: number; searches: number },
  left: { micros: number; searches: number },
): number {
  const share = (need: number, have: number) =>
    need <= have ? asked : Math.floor((asked * have) / need);
  const count = Math.min(
    share(estimate.micros, left.micros),
    share(estimate.searches, left.searches),
  );
  return count === asked || count >= Math.min(BATCH_MIN, ask) ? count : 0;
}
