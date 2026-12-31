import { createHash } from 'crypto';
import { MatchScreens, MatchStage, MatchStatus } from './match.constants';

/**
 * «أكوان مصغّر», stage 1 (owner, 2026-12-30): the real Match, one World long,
 * on two phones. No account hosts it, so the server does what a host does.
 */

/**
 * Worlds that can be played this way. The rest read «قريب» on the page.
 * A World's slug differs between databases: most were created before they had
 * a real one (football is `test`, `authoring-target-aliases.ts`). So each is
 * named by every slug it may carry, and one that is missing stays closed.
 */
export const MINI_MATCH_WORLD_SLUGS: readonly string[] = [
  'test', // كرة القدم
  'anime',
  'world-1785615381449', // الأنمي
  'food', // الأكل on staging
  'world-1796835723444', // الأكل on production
  'puzzles',
  'world-1786388973542', // الألغاز
  'video-games',
  'world-1785784447249', // الألعاب
  'animals', // الحيوانات
  'movies',
  'world-1787503885931', // الأفلام
  'music', // الأغاني
  'world', // الدول
];

/** A player gone this long pauses the challenge. */
export const MINI_MATCH_AWAY_PAUSE_MS = 10_000;
/** A player gone this long lets the other end the game. */
export const MINI_MATCH_AWAY_END_MS = 2 * 60_000;
/** The last result leaves for the end by itself after this. */
export const MINI_MATCH_LAST_RESULT_MS = 45_000;

export interface MiniMatchPlayer {
  connected: boolean;
  lastSeenAt: Date;
}

export interface MiniMatchView {
  screens: MatchScreens;
  status: MatchStatus;
  stage: MatchStage;
  paused: boolean;
  stageEnteredAt?: Date;
  players: readonly MiniMatchPlayer[];
}

/** The one thing the server owes this game now, if anything. */
export function miniMatchStep(
  view: MiniMatchView,
  now: Date,
): 'pause' | 'resume' | 'finish' | undefined {
  if (view.screens !== 'phones') return undefined;
  if (view.stage === MatchStage.CHALLENGE) {
    return view.players.some((player) =>
      awayFor(player, MINI_MATCH_AWAY_PAUSE_MS, now),
    )
      ? 'pause'
      : undefined;
  }
  if (view.paused) {
    return view.players.every((player) => player.connected)
      ? 'resume'
      : undefined;
  }
  if (
    view.stage === MatchStage.CHALLENGE_RESULT &&
    view.status === MatchStatus.COMPLETED &&
    view.stageEnteredAt &&
    now.getTime() - view.stageEnteredAt.getTime() >= MINI_MATCH_LAST_RESULT_MS
  ) {
    return 'finish';
  }
  return undefined;
}

export function canEndWithoutOpponent(
  opponent: MiniMatchPlayer | undefined,
  now: Date,
): boolean {
  return !opponent || awayFor(opponent, MINI_MATCH_AWAY_END_MS, now);
}

function awayFor(player: MiniMatchPlayer, ms: number, now: Date): boolean {
  return !player.connected && now.getTime() - player.lastSeenAt.getTime() >= ms;
}

/** Riyadh has kept UTC+3 all year round since 1947. */
const RIYADH_OFFSET_MS = 3 * 60 * 60 * 1000;

export function miniMatchDay(now: Date): string {
  return new Date(now.getTime() + RIYADH_OFFSET_MS).toISOString().slice(0, 10);
}

/**
 * Who controls the session: this phone, as no login ever reads (an account's
 * id is an ObjectId), so no token opens the host's routes. It also keeps the
 * phone's own no-repeat history, as an account's id does.
 */
export function miniMatchControllerId(phoneId: string): string {
  return `phone:${createHash('sha256').update(phoneId).digest('hex')}`;
}
