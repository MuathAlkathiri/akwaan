import { LiveGameSession } from './live-game-session';

export const LIVE_GAME_SESSION_REPOSITORY = Symbol(
  'LIVE_GAME_SESSION_REPOSITORY',
);

export type OwnedSessionStatus =
  | 'waiting'
  | 'ready'
  | 'active'
  | 'paused'
  | 'finished'
  | 'cancelled'
  | 'expired';

/**
 * The minimum a caller needs to reason about ownership and resumability without
 * rehydrating a whole session aggregate. It carries only the owner-scoped
 * lifecycle facts — status and expiry — that decide whether a bound Match can be
 * resumed, and never any participant-private state.
 */
export interface OwnedSessionRef {
  sessionId: string;
  status: OwnedSessionStatus;
  expiresAt: Date;
}

/**
 * Who played in a session, as the end-of-Match titles read it: names, the
 * character, the team, and each team's captain. Nothing private (no tokens,
 * no presence) — the same fields the live snapshot already shows every screen.
 */
export interface SessionTitleRoster {
  sessionId: string;
  participants: Array<{
    id: string;
    displayName: string;
    avatarKey?: string;
    teamId?: string;
  }>;
  teams: Array<{ id: string; name: string; captainParticipantId?: string }>;
}

export interface LiveGameSessionRepository {
  create(session: LiveGameSession): Promise<void>;
  findById(sessionId: string): Promise<LiveGameSession | null>;
  /**
   * Every session this account controls, as lightweight refs. This is the one
   * owner-authoritative query behind "My Games": ownership is the persisted
   * `controllerActorId`, never a client-supplied filter.
   */
  findOwnedSessionRefs(controllerActorId: string): Promise<OwnedSessionRef[]>;
  /**
   * The title rosters of these sessions, in one read. A session that is not
   * stored is simply absent from the result.
   */
  findTitleRosters(sessionIds: string[]): Promise<SessionTitleRoster[]>;
  /**
   * Unexpired Bomb sessions currently counting down (`ready`). Presence
   * reconciliation's backstop: such a session has no gameplay runtime yet, and
   * a missed cancellation would otherwise leave it stuck in `ready`.
   */
  findSessionIdsInBombCountdown(): Promise<string[]>;
  /**
   * This account's sessions touched since `since`, most recent first. Used to
   * find the game whose players a newly opened game should take over.
   */
  findRecentlyActiveOwnedSessionIds(
    controllerActorId: string,
    since: Date,
    limit: number,
  ): Promise<string[]>;
  save(session: LiveGameSession, expectedRevision: number): Promise<void>;
}
