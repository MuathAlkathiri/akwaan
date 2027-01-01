/**
 * The two lists behind the dashboard's numbers: every purchase and every
 * Match, newest first, one page at a time. Read-only.
 */
import type { MatchStop, MatchStopFacts } from './match-stop';
import { STUCK_MATCH_MINUTES, UNFINISHED_PURCHASE_MINUTES } from './overview';

export const ACTIVITY_PAGE_LIMIT = 50;
export const ACTIVITY_PAGE_MAX = 100;

/** paid; unfinished = opened over 30 minutes ago and never paid; pending = younger. */
export type PurchaseState = 'paid' | 'unfinished' | 'pending';
export const PURCHASE_FILTERS = ['all', 'paid', 'unfinished'] as const;
export type PurchaseFilter = (typeof PURCHASE_FILTERS)[number];

export const MATCH_FILTERS = [
  'all',
  'active',
  'stuck',
  'completed',
  'cancelled',
] as const;
export type MatchFilter = (typeof MATCH_FILTERS)[number];

export interface PageQuery {
  /** Rows created strictly before this instant: the previous page's last row. */
  before?: Date;
  limit: number;
  excludeAccountIds: string[];
  /** One account's rows only (its profile). Admins are not left out then. */
  accountId?: string;
}

export interface ActivityAccount {
  accountId: string;
  fullName: string | null;
  email: string | null;
  phone: string | null;
  isAdmin: boolean;
}

export interface PurchaseRow {
  providerPaymentId: string;
  provider: string;
  accountId: string;
  packId: string;
  amountHalalas: number;
  listPriceHalalas: number | null;
  discountCode: string | null;
  createdAt: string;
  fulfilledAt: string | null;
}

export interface AdminPurchase extends Omit<PurchaseRow, 'accountId'> {
  state: PurchaseState;
  account: ActivityAccount;
}

export interface MatchRow {
  matchId: string;
  liveSessionId: string;
  ownerAccountId: string | null;
  status: string;
  stage: string;
  stageEnteredAt: string | null;
  createdAt: string;
  startedAt: string | null;
  completedAt: string | null;
  worldIds: string[];
  teams: Array<{ id: string; name: string; score: number }>;
  challengesPlayed: number;
  /** What is stored about where it stopped; null once it was completed. */
  stopFacts: MatchStopFacts | null;
}

export interface AdminMatch extends Omit<
  MatchRow,
  'ownerAccountId' | 'stopFacts'
> {
  /** Where it stopped; null when it was completed or is being played. */
  stopped: MatchStop | null;
  stuck: boolean;
  /** Minutes since the stage last moved, for an active Match; else null. */
  idleMinutes: number | null;
  account: ActivityAccount | null;
}

export interface ActivityPage<T> {
  items: T[];
  /** Pass as `before` for the next page; null on the last page. */
  nextBefore: string | null;
}

export function purchaseState(row: PurchaseRow, now: Date): PurchaseState {
  if (row.fulfilledAt) return 'paid';
  const age = now.getTime() - new Date(row.createdAt).getTime();
  return age >= UNFINISHED_PURCHASE_MINUTES * 60_000 ? 'unfinished' : 'pending';
}

export function matchIdle(
  row: Pick<MatchRow, 'status' | 'stageEnteredAt'>,
  now: Date,
): { stuck: boolean; idleMinutes: number | null } {
  if (row.status !== 'active' || !row.stageEnteredAt)
    return { stuck: false, idleMinutes: null };
  const idleMinutes = Math.floor(
    (now.getTime() - new Date(row.stageEnteredAt).getTime()) / 60_000,
  );
  return { stuck: idleMinutes >= STUCK_MATCH_MINUTES, idleMinutes };
}

/** The page's cursor: the last row's creation time, when the page was full. */
export function nextBefore(
  rows: Array<{ createdAt: string }>,
  limit: number,
): string | null {
  return rows.length === limit ? rows[rows.length - 1].createdAt : null;
}

/** An account the lists could not find still shows, by its id only. */
export const unknownAccount = (accountId: string): ActivityAccount => ({
  accountId,
  fullName: null,
  email: null,
  phone: null,
  isAdmin: false,
});

/** One account at a glance: who, since when, and what it has bought and played. */
export interface AccountProfile {
  account: ActivityAccount & { createdAt: string | null };
  purchases: { paid: number; paidHalalas: number; lastPaidAt: string | null };
  matches: {
    total: number;
    completed: number;
    active: number;
    lastStartedAt: string | null;
  };
}

export interface AccountPurchaseTotals {
  paid: number;
  paidHalalas: number;
  lastPaidAt: string | null;
}

export interface AccountMatchTotals {
  total: number;
  completed: number;
  active: number;
  lastStartedAt: string | null;
}

/**
 * A player is running low on a World when fewer than this many of its
 * questions are still new to them: about three Matches' worth (owner, 2026-12-04).
 */
export const PLAYERS_LEFT_THRESHOLD = 30;

/** How close a World's players are to having seen everything, from `world_remaining`. */
export interface WorldPlayersLeft {
  worldId: string;
  /** Players with a reading for this World: they have opened or played it. */
  players: number;
  /** Of those, under the threshold but not at zero. */
  runningLow: number;
  /** Of those, nothing new left. */
  outOfQuestions: number;
  /** The fewest questions any one player has left; null with no players. */
  lowestRemaining: number | null;
  /** Playable questions the World held at the latest reading. */
  totalReady: number;
}

/** The users list: a page of accounts, newest sign-up first (owner, 2026-12-05). */
export const USERS_PAGE_LIMIT = 50;

/** One account on the users list, with the four figures beside its name. */
export interface AdminUserRow {
  account: ActivityAccount & { createdAt: string | null };
  /** Matches it can still start from its balance. */
  balance: number;
  /** Matches played to the end, and when it last started one. */
  matches: { completed: number; lastStartedAt: string | null };
  /** Paid purchases, all time. */
  purchases: { paid: number; paidHalalas: number };
  /**
   * The latest of its last Match, last payment and last balance change; its
   * sign-up when it has none. No sign-in time is recorded, so this is what
   * the account did, not when it last opened the site.
   */
  lastActiveAt: string | null;
}

export interface UsersPage {
  items: AdminUserRow[];
  /** Pass as `cursor` for the next page; null on the last page. */
  nextCursor: string | null;
}

/** The latest of the given instants, or null when none is set. */
export function latestOf(
  ...instants: Array<string | null | undefined>
): string | null {
  let latest: string | null = null;
  for (const instant of instants) {
    if (!instant) continue;
    if (!latest || new Date(instant).getTime() > new Date(latest).getTime())
      latest = instant;
  }
  return latest;
}

/**
 * Sign-ups can share an instant (imports, fixtures), so the users list pages
 * by sign-up time and id together: `<iso>_<id>`.
 */
export const userCursor = (createdAt: Date, id: string) =>
  `${createdAt.toISOString()}_${id}`;

export function parseUserCursor(
  cursor: string,
): { createdAt: Date; id: string } | null {
  const [iso, id] = cursor.split('_');
  const createdAt = new Date(iso ?? '');
  if (!id || Number.isNaN(createdAt.getTime()) || !/^[a-f\d]{24}$/i.test(id))
    return null;
  return { createdAt, id };
}
