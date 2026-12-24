import type { EngineInventoryRow } from "./api";
import { targetKey } from "./production-batch";

/** Matches the stock should serve per account per World (owner, 2026-12-16). */
export const TARGET_MATCHES = 5;
/** Questions one «ولّد الأهم» adds up to, about. */
export const TOP_BUDGET = 40;

export interface ProductionSettings {
  /** The World the list is held to; empty for all of them. */
  worldKey: string;
  matches: number;
  topBudget: number;
}

export const SETTING_LIMITS = { matches: 50, topBudget: 200 } as const;

const STORAGE_KEY = "akwaan.production.settings";

export const validSetting = (key: keyof typeof SETTING_LIMITS, value: unknown): value is number =>
  Number.isInteger(value) && (value as number) >= 1 && (value as number) <= SETTING_LIMITS[key];

export function readProductionSettings(): ProductionSettings {
  let saved: Partial<ProductionSettings> | null = null;
  try {
    saved = JSON.parse(window.localStorage?.getItem(STORAGE_KEY) ?? "null");
  } catch {
    // Unreadable: the defaults apply.
  }
  return {
    worldKey: typeof saved?.worldKey === "string" ? saved.worldKey : "",
    matches: validSetting("matches", saved?.matches) ? saved.matches : TARGET_MATCHES,
    topBudget: validSetting("topBudget", saved?.topBudget) ? saved.topBudget : TOP_BUDGET,
  };
}

export function saveProductionSettings(settings: ProductionSettings): void {
  try {
    window.localStorage?.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Not remembered; the choice still applies.
  }
}

/** «مباراة وحدة», «مباراتين», «5 مباريات», «12 مباراة». */
export function matchCount(count: number): string {
  if (count === 1) return "مباراة وحدة";
  if (count === 2) return "مباراتين";
  return `${count} ${count >= 3 && count <= 10 ? "مباريات" : "مباراة"}`;
}

/** «يكفي مباراتين», or that it does not serve even one. */
export const matchesLeftLabel = (count: number): string =>
  count === 0 ? "ما يكفي ولا مباراة" : `يكفي ${matchCount(count)}`;

export interface ProductionPlan {
  /** Cells to generate for, most urgent first. */
  short: EngineInventoryRow[];
  /** Short cells the engine will not generate for, shown after the rest. */
  paused: EngineInventoryRow[];
  complete: EngineInventoryRow[];
}

/** Splits the server's rows, which already come most urgent first. */
export function buildProductionPlan(rows: EngineInventoryRow[], worldKey: string): ProductionPlan {
  // A cell that could not be counted has no line; the inventory says why.
  const known = rows.filter((row) => row.matchesLeft !== null && (!worldKey || row.worldKey === worldKey));
  return {
    short: known.filter((row) => row.shortfall > 0 && !row.paused),
    paused: known.filter((row) => row.shortfall > 0 && row.paused),
    complete: known.filter((row) => row.shortfall === 0),
  };
}

export interface BatchLimits {
  minTargetCount: number;
  maxTargetCount: number;
}

/** One press on a line asks for what it is short of, within one batch. */
export const lineCount = (row: EngineInventoryRow, limits: BatchLimits): number =>
  Math.max(limits.minTargetCount, Math.min(row.shortfall, limits.maxTargetCount));

/**
 * What «ولّد الأهم» starts: the most urgent lines, one batch each, until the
 * budget is used; the last batch is trimmed to what is left. The server says
 * what each line is worth asking for: less what waits for a decision, and
 * nothing while its questions are being made, so a second press does not pay
 * for the same gap twice.
 */
export function planTop(
  rows: EngineInventoryRow[],
  limits: BatchLimits,
  budget: number,
  isBusy: (key: string) => boolean,
): Array<{ row: EngineInventoryRow; count: number }> {
  const batches: Array<{ row: EngineInventoryRow; count: number }> = [];
  let left = budget;
  for (const row of rows) {
    if (left < limits.minTargetCount) break;
    const worth = row.askable ?? 0;
    if (worth === 0 || isBusy(targetKey(row))) continue;
    const count = Math.min(Math.max(limits.minTargetCount, worth), limits.maxTargetCount, left);
    batches.push({ row, count });
    left -= count;
  }
  return batches;
}
