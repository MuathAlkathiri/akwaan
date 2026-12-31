import type { ClientSession } from 'mongoose';
import { WorldChallengeSlotKey } from '../../world-content/domain/world-content.constants';
import { Match } from '../domain/match';
import { MatchStage, MatchStatus } from '../domain/match.constants';

export const MATCH_REPOSITORY = Symbol('MATCH_REPOSITORY');

/**
 * A Match that is still holding a challenge open, and the runtime it bound.
 *
 * This *is* the convergence obligation. A Match records `currentChallenge` when
 * it launches, and clears it in the same write that imports the result — so a
 * Match still naming a runtime is, durably and by construction, a Match that
 * has not yet taken that runtime's outcome. Nothing else needs to be written to
 * know work is outstanding.
 */
export interface PendingMatchConvergence {
  matchId: string;
  sessionId: string;
  runtimeId: string;
}

/** An active Match resting on a result, which may already be finished. */
export interface PendingMatchFinish {
  matchId: string;
  sessionId: string;
  revision: number;
}

/** What `miniMatchStep` needs of a phones-only Match; the players come live. */
export interface PhonesMatchView {
  sessionId: string;
  revision: number;
  status: MatchStatus;
  stage: MatchStage;
  stageEnteredAt?: Date;
  paused?: { occurrenceIndex: number; slotKey: WorldChallengeSlotKey };
}

export interface MatchListRecord {
  matchId: string;
  liveSessionId: string;
  status: string;
  stage: string;
  teams: Array<{ id: string; name: string }>;
  occurrences: Array<{
    index: number;
    worldId: string;
    selectedScopeIds: string[];
    slots: Record<string, { status?: string } | undefined>;
  }>;
  scoreEvents: unknown[];
  /**
   * Completed Matches only, and only what the MVP reads: each result's
   * mechanic, finish time and `details.playerStats`. Absent on active rows.
   */
  challengeResults?: Array<{
    challengeKey: string;
    details: Record<string, unknown> | undefined;
    completedAt?: Date;
  }>;
  /** Players moved mid-Match, so the MVP is not handed to a whole team. */
  playerMoves?: Array<{
    participantId: string;
    fromTeamId: string;
    resultsBefore: number;
  }>;
  createdAt: Date;
  updatedAt: Date;
  completedAt?: Date;
}

export interface MatchListPage {
  active: MatchListRecord[];
  completed: MatchListRecord[];
  completedTotal: number;
}

export interface MatchRepository {
  /** `session`: insert inside the caller's transaction (fenced creation). */
  create(match: Match, session?: ClientSession): Promise<void>;
  findById(matchId: string): Promise<Match | null>;
  /** The draft or active Match wrapping a live session, if any. */
  findActiveBySessionId(sessionId: string): Promise<Match | null>;
  /**
   * The session's most recent Match whatever its status, so a finished Match can
   * still be projected onto snapshots for the result screen.
   */
  findLatestBySessionId(sessionId: string): Promise<Match | null>;
  /**
   * Every Match currently holding a challenge open.
   *
   * Deliberately not filtered by runtime terminality: that judgement belongs to
   * the mechanic's own launcher, which the reconciler consults. This only
   * answers "who could still owe a convergence", which is a small set — at most
   * one per active session.
   */
  findAwaitingConvergence(): Promise<PendingMatchConvergence[]>;
  /**
   * Active Matches resting on a challenge result with no challenge open: the
   * only place a Match whose board is already finished can be left ACTIVE.
   * Ids and revisions only; whether the board is complete is the aggregate's
   * call, not the query's. Optional so hand-built test doubles stay small.
   */
  findAwaitingFinish?(): Promise<PendingMatchFinish[]>;
  /**
   * Phones-only Matches the server may owe a step: a challenge in play, one
   * paused, or a finished Match still on its last result. Bounded by when the
   * stage began, so an abandoned game is not read for ever. Optional as above.
   */
  findPhonesAwaitingStep?(since: Date): Promise<PhonesMatchView[]>;
  /** Lightweight owner-list projection; never restores Match runtimes. */
  findListPageBySessionIds(input: {
    sessionIds: string[];
    page: number;
    limit: number;
  }): Promise<MatchListPage>;

  /**
   * Optimistic save; throws when the stored revision moved on.
   * `session`: write inside the caller's transaction (a fenced change).
   */
  save(
    match: Match,
    expectedRevision: number,
    session?: ClientSession,
  ): Promise<void>;
}
