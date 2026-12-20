import { TRIAL_EVENTS } from './trial-counter.domain';
import type { TrialEvent } from './trial-counter.domain';

/** Riyadh days, `YYYY-MM-DD`, both ends included. */
export interface TrialCountFilter {
  from?: string;
  to?: string;
  packId?: string;
}

export type TrialCountKey = 'day' | 'packId' | 'version' | 'source';
export type TrialTotals = Record<TrialEvent, number>;

/** One sum as the database answers it: the keys asked for, plus the event. */
export type TrialSum = { event: TrialEvent; count: number } & Partial<{
  day: string;
  packId: string;
  version: number;
  source: string;
}>;

/** Adds the counters up in the database, one sum per event and `keys`. */
export function trialSums(filter: TrialCountFilter, keys: TrialCountKey[]) {
  const day = {
    ...(filter.from ? { $gte: filter.from } : {}),
    ...(filter.to ? { $lte: filter.to } : {}),
  };
  const fields = [...keys, 'event'];
  return [
    {
      $match: {
        ...(Object.keys(day).length ? { day } : {}),
        ...(filter.packId ? { packId: filter.packId } : {}),
      },
    },
    {
      $group: {
        _id: Object.fromEntries(fields.map((field) => [field, '$' + field])),
        count: { $sum: '$count' },
      },
    },
    { $replaceWith: { $mergeObjects: ['$_id', { count: '$count' }] } },
  ];
}

/** One number per event, zero where nothing was counted. */
export function trialTotals(sums: TrialSum[]): TrialTotals {
  const totals = Object.fromEntries(
    TRIAL_EVENTS.map((event) => [event, 0]),
  ) as TrialTotals;
  for (const { event, count } of sums)
    totals[event] = (totals[event] ?? 0) + count;
  return totals;
}
