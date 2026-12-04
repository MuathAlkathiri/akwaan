/**
 * The owner's day at a glance: what sold, what was played, who joined, what
 * players reported and what the engine spent.
 *
 * Every number here is read, never stored: the overview has no collection of
 * its own, so it can never drift from the records it summarises.
 */

/** Riyadh has no daylight saving: a day starts at 21:00 UTC the evening before. */
export const RIYADH_OFFSET_MS = 3 * 60 * 60 * 1000;
export const RIYADH_UTC_OFFSET = '+03:00';
const DAY_MS = 24 * 60 * 60 * 1000;

/** A Match still active whose stage has not moved for this long has stalled. */
export const STUCK_MATCH_MINUTES = 120;
/** A checkout opened this long ago and never paid is reported as unfinished. */
export const UNFINISHED_PURCHASE_MINUTES = 30;
/** How many days the trend covers, today included. */
export const TREND_DAYS = 14;

export interface StatsRange {
  from: Date;
  to: Date;
}

export interface OverviewWindows {
  now: Date;
  today: StatsRange;
  last7: StatsRange;
  previous7: StatsRange;
  trend: StatsRange;
  /** Riyadh calendar days of the trend, oldest first: 2026-12-04. */
  trendDays: string[];
}

/** Midnight in Riyadh, as an instant. */
export function riyadhDayStart(instant: Date): Date {
  const shifted = instant.getTime() + RIYADH_OFFSET_MS;
  return new Date(Math.floor(shifted / DAY_MS) * DAY_MS - RIYADH_OFFSET_MS);
}

/** The Riyadh calendar date of an instant: 2026-12-04. */
export function riyadhDate(instant: Date): string {
  return new Date(instant.getTime() + RIYADH_OFFSET_MS)
    .toISOString()
    .slice(0, 10);
}

/**
 * «آخر ٧ أيام» is today and the six days before it; «الأسبوع اللي قبل» is the
 * seven before those. Both end now, not at midnight, so today counts so far.
 */
export function overviewWindows(now: Date): OverviewWindows {
  const midnight = riyadhDayStart(now);
  const daysAgo = (days: number) =>
    new Date(midnight.getTime() - days * DAY_MS);
  const trendFrom = daysAgo(TREND_DAYS - 1);
  return {
    now,
    today: { from: midnight, to: now },
    last7: { from: daysAgo(6), to: now },
    previous7: { from: daysAgo(13), to: daysAgo(6) },
    trend: { from: trendFrom, to: now },
    trendDays: Array.from({ length: TREND_DAYS }, (_, index) =>
      riyadhDate(new Date(trendFrom.getTime() + index * DAY_MS)),
    ),
  };
}

/** Counts keyed by Riyadh date, as the readers' daily groupings return them. */
export type DailyCounts = Record<string, number>;

export interface SalesFigures {
  count: number;
  halalas: number;
  /** Of those, paid with a discount code. */
  discounted: number;
}

export interface SalesStats {
  today: SalesFigures;
  last7: SalesFigures;
  previous7: SalesFigures;
  /** Checkouts opened in the last 7 days and never paid — mostly abandoned. */
  unfinished7: number;
  dailyHalalas: DailyCounts;
  dailyCount: DailyCounts;
}

export interface MatchStats {
  startedToday: number;
  completedToday: number;
  cancelledToday: number;
  activeNow: number;
  stuck: number;
  /** Minutes since the longest-stalled Match last moved, or null. */
  oldestStuckMinutes: number | null;
  playedLast7: number;
  dailyStarted: DailyCounts;
}

export interface PlayerStats {
  total: number;
  newToday: number;
  new7: number;
  dailyNew: DailyCounts;
}

export interface FeedbackStats {
  defectsToday: number;
  defects7: number;
  questionsReported7: number;
}

export interface EngineStats {
  periodKey: string;
  capMicros: number;
  spentMicros: number;
  reservedMicros: number;
  failedJobs7: number;
  awaitingReviewJobs: number;
}

export interface TrendDay {
  date: string;
  salesHalalas: number;
  salesCount: number;
  matchesStarted: number;
  newPlayers: number;
}

export interface AdminOverview {
  generatedAt: string;
  timezone: 'Asia/Riyadh';
  /** Admin accounts are left out of sales, Matches and players. */
  excludesAdminAccounts: true;
  thresholds: { stuckMatchMinutes: number; unfinishedPurchaseMinutes: number };
  sales: Omit<SalesStats, 'dailyHalalas' | 'dailyCount'>;
  matches: Omit<MatchStats, 'dailyStarted' | 'playedLast7'> & {
    refundedToday: number;
  };
  players: Omit<PlayerStats, 'dailyNew'> & { playedLast7: number };
  feedback: FeedbackStats;
  /** Null until the engine provides its figures, or when they cannot be read. */
  engine: EngineStats | null;
  trend: TrendDay[];
}

export function buildOverview(input: {
  windows: OverviewWindows;
  sales: SalesStats;
  matches: MatchStats;
  refundedToday: number;
  players: PlayerStats;
  feedback: FeedbackStats;
  engine: EngineStats | null;
}): AdminOverview {
  const { windows, sales, matches, players } = input;
  const { dailyHalalas, dailyCount, ...salesFigures } = sales;
  const { dailyStarted, playedLast7, ...matchFigures } = matches;
  const { dailyNew, ...playerFigures } = players;
  return {
    generatedAt: windows.now.toISOString(),
    timezone: 'Asia/Riyadh',
    excludesAdminAccounts: true,
    thresholds: {
      stuckMatchMinutes: STUCK_MATCH_MINUTES,
      unfinishedPurchaseMinutes: UNFINISHED_PURCHASE_MINUTES,
    },
    sales: salesFigures,
    matches: { ...matchFigures, refundedToday: input.refundedToday },
    players: { ...playerFigures, playedLast7 },
    feedback: input.feedback,
    engine: input.engine,
    trend: windows.trendDays.map((date) => ({
      date,
      salesHalalas: dailyHalalas[date] ?? 0,
      salesCount: dailyCount[date] ?? 0,
      matchesStarted: dailyStarted[date] ?? 0,
      newPlayers: dailyNew[date] ?? 0,
    })),
  };
}

/** The engine's figures, provided by the engine module when it has them. */
export const ENGINE_OVERVIEW_READER = Symbol('ENGINE_OVERVIEW_READER');
export interface EngineOverviewReader {
  read(input: { now: Date; since: Date }): Promise<EngineStats>;
}
