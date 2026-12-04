import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  MatchStats,
  RIYADH_UTC_OFFSET,
  STUCK_MATCH_MINUTES,
  type OverviewWindows,
} from '../../admin-overview/domain/overview';
import { MatchStatus } from '../domain/match.constants';
import { MatchDocument } from './match.schema';

/** The collection the live-session module writes; read here for the owner only. */
const LIVE_SESSIONS = 'live_game_sessions';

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
  ) {}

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
}
