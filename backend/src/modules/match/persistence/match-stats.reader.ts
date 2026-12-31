import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  MatchStats,
  RIYADH_UTC_OFFSET,
  STUCK_MATCH_MINUTES,
  type OverviewWindows,
} from '../../admin-overview/domain/overview';
import {
  PLAYERS_LEFT_THRESHOLD,
  type WorldPlayersLeft,
} from '../../admin-overview/domain/activity';
import type {
  AccountMatchTotals,
  MatchFilter,
  MatchRow,
  PageQuery,
} from '../../admin-overview/domain/activity';
import { MatchStatus } from '../domain/match.constants';
import {
  matchStopFacts,
  type StoredMatchStop,
  type StoredParticipant,
  type StoredPresence,
} from './match-stop-facts';
import { MatchStopTraceRepository } from './match-stop-trace.repository';
import { MatchDocument } from './match.schema';
import { WorldRemainingDocument } from './world-remaining.schema';

/** The collection the live-session module writes; read here for the owner only. */
const LIVE_SESSIONS = 'live_game_sessions';
const PRESENCE = 'live_session_presence';

interface Facets {
  startedToday: Array<{ n: number }>;
  completedToday: Array<{ n: number }>;
  cancelledToday: Array<{ n: number }>;
  activeNow: Array<{ n: number }>;
  stuck: Array<{ n: number; oldest: Date }>;
  playedLast7: Array<{ n: number }>;
  daily: Array<{ _id: string; n: number }>;
}

const count = (rows: Array<{ n: number }>) => rows[0]?.n ?? 0;

/**
 * What was played, for the admin overview. Read-only.
 *
 * A Match does not carry its owner; the live session that hosts it does
 * (`controllerActorId`, the account that paid or claimed the free Match). The
 * owner is joined in only to leave admin test Matches out.
 */
@Injectable()
export class MatchStatsReader {
  constructor(
    @InjectModel(MatchDocument.name)
    private readonly matches: Model<MatchDocument>,
    @InjectModel(WorldRemainingDocument.name)
    private readonly remaining: Model<WorldRemainingDocument>,
    private readonly stopTraces: MatchStopTraceRepository,
  ) {}

  /**
   * Per World, how many players are close to having seen all of it. Read from
   * the per-account summary the home page keeps, so it is one grouped scan of
   * a small collection; a summary can lag the catalogue by a rebuild.
   */
  async playersLeft(excludeAccountIds: string[]): Promise<WorldPlayersLeft[]> {
    const rows = await this.remaining
      .aggregate<WorldPlayersLeft & { _id: string }>([
        { $match: { accountId: { $nin: excludeAccountIds } } },
        {
          $group: {
            _id: '$worldId',
            players: { $sum: 1 },
            runningLow: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $gt: ['$remaining', 0] },
                      { $lt: ['$remaining', PLAYERS_LEFT_THRESHOLD] },
                    ],
                  },
                  1,
                  0,
                ],
              },
            },
            outOfQuestions: {
              $sum: { $cond: [{ $lte: ['$remaining', 0] }, 1, 0] },
            },
            lowestRemaining: { $min: '$remaining' },
            totalReady: { $max: '$totalReady' },
          },
        },
        { $sort: { _id: 1 } },
      ])
      .exec();
    return rows.map(({ _id, ...row }) => ({
      worldId: String(_id),
      players: row.players,
      runningLow: row.runningLow,
      outOfQuestions: row.outOfQuestions,
      lowestRemaining: row.lowestRemaining ?? null,
      totalReady: row.totalReady ?? 0,
    }));
  }

  async read(
    windows: OverviewWindows,
    excludeAccountIds: string[],
  ): Promise<MatchStats> {
    const today = windows.today.from;
    const stalledBefore = new Date(
      windows.now.getTime() - STUCK_MATCH_MINUTES * 60_000,
    );
    const [facets] = await this.matches
      .aggregate<Facets>([
        // Only the Matches any figure can need: recent, finished today, or live.
        {
          $match: {
            $or: [
              { createdAt: { $gte: windows.trend.from } },
              { completedAt: { $gte: today } },
              { status: MatchStatus.CANCELLED, updatedAt: { $gte: today } },
              { status: MatchStatus.ACTIVE },
            ],
          },
        },
        {
          $lookup: {
            from: LIVE_SESSIONS,
            localField: 'liveSessionId',
            foreignField: 'sessionId',
            as: 'session',
            pipeline: [{ $project: { _id: 0, controllerActorId: 1 } }],
          },
        },
        { $set: { owner: { $first: '$session.controllerActorId' } } },
        { $match: { owner: { $nin: excludeAccountIds } } },
        {
          $facet: {
            startedToday: [
              { $match: { createdAt: { $gte: today } } },
              { $count: 'n' },
            ],
            completedToday: [
              {
                $match: {
                  status: MatchStatus.COMPLETED,
                  completedAt: { $gte: today },
                },
              },
              { $count: 'n' },
            ],
            cancelledToday: [
              {
                $match: {
                  status: MatchStatus.CANCELLED,
                  updatedAt: { $gte: today },
                },
              },
              { $count: 'n' },
            ],
            activeNow: [
              { $match: { status: MatchStatus.ACTIVE } },
              { $count: 'n' },
            ],
            stuck: [
              {
                $match: {
                  status: MatchStatus.ACTIVE,
                  stageEnteredAt: { $lt: stalledBefore },
                },
              },
              {
                $group: {
                  _id: null,
                  n: { $sum: 1 },
                  oldest: { $min: '$stageEnteredAt' },
                },
              },
            ],
            playedLast7: [
              { $match: { createdAt: { $gte: windows.last7.from } } },
              { $group: { _id: '$owner' } },
              { $count: 'n' },
            ],
            daily: [
              { $match: { createdAt: { $gte: windows.trend.from } } },
              {
                $group: {
                  _id: {
                    $dateToString: {
                      format: '%Y-%m-%d',
                      date: '$createdAt',
                      timezone: RIYADH_UTC_OFFSET,
                    },
                  },
                  n: { $sum: 1 },
                },
              },
            ],
          },
        },
      ])
      .exec();
    const oldest = facets.stuck[0]?.oldest;
    return {
      startedToday: count(facets.startedToday),
      completedToday: count(facets.completedToday),
      cancelledToday: count(facets.cancelledToday),
      activeNow: count(facets.activeNow),
      stuck: count(facets.stuck),
      oldestStuckMinutes: oldest
        ? Math.floor(
            (windows.now.getTime() - new Date(oldest).getTime()) / 60_000,
          )
        : null,
      playedLast7: count(facets.playedLast7),
      dailyStarted: Object.fromEntries(facets.daily.map((d) => [d._id, d.n])),
    };
  }

  /**
   * One page of Matches, newest first, each with its owner joined in from the
   * live session. `stuck` is an active Match whose stage has not moved since
   * `stalledBefore`.
   */
  /** One account's Matches, all time: how many, how they ended, the latest. */
  async accountTotals(accountId: string): Promise<AccountMatchTotals> {
    const sessions = await this.sessionsOf(accountId);
    if (!sessions.length)
      return { total: 0, completed: 0, active: 0, lastStartedAt: null };
    const [row] = await this.matches
      .aggregate<{
        total: number;
        completed: number;
        active: number;
        last: Date | null;
      }>([
        { $match: { liveSessionId: { $in: sessions } } },
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            completed: {
              $sum: {
                $cond: [{ $eq: ['$status', MatchStatus.COMPLETED] }, 1, 0],
              },
            },
            active: {
              $sum: { $cond: [{ $eq: ['$status', MatchStatus.ACTIVE] }, 1, 0] },
            },
            last: { $max: { $ifNull: ['$startedAt', '$createdAt'] } },
          },
        },
      ])
      .exec();
    return {
      total: row?.total ?? 0,
      completed: row?.completed ?? 0,
      active: row?.active ?? 0,
      lastStartedAt: row?.last ? new Date(row.last).toISOString() : null,
    };
  }

  /**
   * For a page of the users list: per account, Matches played to the end and
   * when it last started one. Owners are found through their sessions, as in
   * `accountTotals`, but for the whole page at once.
   */
  async accountsTotals(
    accountIds: string[],
  ): Promise<Map<string, { completed: number; lastStartedAt: string | null }>> {
    if (!accountIds.length) return new Map();
    const sessions = await this.matches.db
      .collection<{ sessionId: string; controllerActorId: string }>(
        LIVE_SESSIONS,
      )
      .find(
        { controllerActorId: { $in: accountIds } },
        { projection: { _id: 0, sessionId: 1, controllerActorId: 1 } },
      )
      .toArray();
    if (!sessions.length) return new Map();
    const ownerOf = new Map(
      sessions.map((s) => [s.sessionId, s.controllerActorId]),
    );
    const rows = await this.matches
      .aggregate<{ _id: string; completed: number; last: Date | null }>([
        { $match: { liveSessionId: { $in: [...ownerOf.keys()] } } },
        {
          $group: {
            _id: '$liveSessionId',
            completed: {
              $sum: {
                $cond: [{ $eq: ['$status', MatchStatus.COMPLETED] }, 1, 0],
              },
            },
            last: { $max: { $ifNull: ['$startedAt', '$createdAt'] } },
          },
        },
      ])
      .exec();
    const totals = new Map<
      string,
      { completed: number; lastStartedAt: string | null }
    >();
    for (const row of rows) {
      const owner = ownerOf.get(row._id);
      if (!owner) continue;
      const current = totals.get(owner) ?? {
        completed: 0,
        lastStartedAt: null,
      };
      const last = row.last ? new Date(row.last).toISOString() : null;
      totals.set(owner, {
        completed: current.completed + row.completed,
        lastStartedAt:
          last && (!current.lastStartedAt || last > current.lastStartedAt)
            ? last
            : current.lastStartedAt,
      });
    }
    return totals;
  }

  /**
   * The live sessions an account ran. A Match's owner is its session's
   * controller, and `controllerActorId` is indexed, so this stays cheap.
   */
  private async sessionsOf(accountId: string): Promise<string[]> {
    const rows = await this.matches.db
      .collection<{ sessionId: string }>(LIVE_SESSIONS)
      .find(
        { controllerActorId: accountId },
        { projection: { _id: 0, sessionId: 1 } },
      )
      .toArray();
    return rows.map((row) => row.sessionId);
  }

  async list(
    filter: MatchFilter,
    page: PageQuery,
    stalledBefore: Date,
  ): Promise<MatchRow[]> {
    const status: Record<MatchFilter, Record<string, unknown>> = {
      all: {},
      active: { status: MatchStatus.ACTIVE },
      stuck: {
        status: MatchStatus.ACTIVE,
        stageEnteredAt: { $lt: stalledBefore },
      },
      completed: { status: MatchStatus.COMPLETED },
      cancelled: { status: MatchStatus.CANCELLED },
    };
    const rows = await this.matches
      .aggregate<
        Omit<
          MatchRow,
          'teams' | 'worldIds' | 'challengesPlayed' | 'stopFacts'
        > &
          Omit<StoredMatchStop, 'occurrences'> & {
            teams: Array<{ id: string; name: string }> | null;
            occurrences: Array<
              NonNullable<StoredMatchStop['occurrences']>[number] & {
                worldId?: string;
              }
            > | null;
            scoreEvents: Array<{ teamId?: string; delta?: number }> | null;
          }
      >([
        {
          $match: {
            ...status[filter],
            ...(page.before ? { createdAt: { $lt: page.before } } : {}),
            ...(page.accountId
              ? {
                  liveSessionId: { $in: await this.sessionsOf(page.accountId) },
                }
              : {}),
          },
        },
        { $sort: { createdAt: -1, _id: -1 } },
        {
          $lookup: {
            from: LIVE_SESSIONS,
            localField: 'liveSessionId',
            foreignField: 'sessionId',
            as: 'session',
            pipeline: [{ $project: { _id: 0, controllerActorId: 1 } }],
          },
        },
        {
          $set: {
            ownerAccountId: {
              $ifNull: [{ $first: '$session.controllerActorId' }, null],
            },
          },
        },
        ...(page.accountId
          ? []
          : [{ $match: { ownerAccountId: { $nin: page.excludeAccountIds } } }]),
        { $limit: page.limit },
        {
          $project: {
            _id: 0,
            matchId: 1,
            liveSessionId: 1,
            ownerAccountId: 1,
            status: 1,
            stage: 1,
            stageEnteredAt: 1,
            createdAt: 1,
            startedAt: 1,
            completedAt: 1,
            teams: 1,
            occurrences: 1,
            scoreEvents: 1,
            challengeResults: 1,
            stageHistory: 1,
            currentChallenge: 1,
            pausedChallenge: 1,
            pendingChallenge: 1,
            configuredBoardPositions: 1,
          },
        },
      ])
      .exec();
    const rooms = await this.roomsOf(
      rows.filter((row) => row.status !== (MatchStatus.COMPLETED as string)),
    );
    const iso = (value: unknown) =>
      value ? new Date(value as string).toISOString() : null;
    return rows.map((row) => {
      const events = Array.isArray(row.scoreEvents) ? row.scoreEvents : [];
      return {
        matchId: row.matchId,
        liveSessionId: row.liveSessionId,
        ownerAccountId: row.ownerAccountId ?? null,
        status: row.status,
        stage: row.stage,
        stageEnteredAt: iso(row.stageEnteredAt),
        createdAt: iso(row.createdAt) ?? new Date(0).toISOString(),
        startedAt: iso(row.startedAt),
        completedAt: iso(row.completedAt),
        worldIds: [
          ...new Set(
            (Array.isArray(row.occurrences) ? row.occurrences : [])
              .map((occurrence) => occurrence?.worldId)
              .filter((id): id is string => typeof id === 'string'),
          ),
        ],
        teams: (Array.isArray(row.teams) ? row.teams : []).map((team) => ({
          id: team.id,
          name: team.name,
          score: events
            .filter((event) => event.teamId === team.id)
            .reduce((total, event) => total + (event.delta ?? 0), 0),
        })),
        challengesPlayed: Array.isArray(row.challengeResults)
          ? row.challengeResults.length
          : 0,
        stopFacts: matchStopFacts(
          row,
          rooms.participants.get(row.liveSessionId) ?? null,
          rooms.presence.get(row.liveSessionId) ?? [],
          rooms.traces.get(row.matchId),
        ),
      };
    });
  }

  /** Who was in the room and what was noted about it, one read each per page. */
  private async roomsOf(
    rows: Array<{ matchId: string; liveSessionId: string }>,
  ) {
    const participants = new Map<string, StoredParticipant[]>();
    const presence = new Map<string, StoredPresence[]>();
    const sessionId = { $in: rows.map((row) => row.liveSessionId) };
    if (!rows.length) return { participants, presence, traces: new Map() };
    const [sessions, connections, traces] = await Promise.all([
      this.matches.db
        .collection<{
          sessionId: string;
          state?: { participants?: StoredParticipant[] };
        }>(LIVE_SESSIONS)
        .find(
          { sessionId },
          {
            projection: {
              _id: 0,
              sessionId: 1,
              'state.participants.id': 1,
              'state.participants.role': 1,
              'state.participants.removedAt': 1,
            },
          },
        )
        .toArray(),
      this.matches.db
        .collection<StoredPresence & { sessionId: string }>(PRESENCE)
        .find({ sessionId }, { projection: { _id: 0 } })
        .toArray(),
      this.stopTraces.byMatch(rows.map((row) => row.matchId)),
    ]);
    for (const session of sessions) {
      if (Array.isArray(session.state?.participants))
        participants.set(session.sessionId, session.state.participants);
    }
    for (const row of connections) {
      presence.set(row.sessionId, [
        ...(presence.get(row.sessionId) ?? []),
        row,
      ]);
    }
    return { participants, presence, traces };
  }
}
