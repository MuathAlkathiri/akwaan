import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { MatchStatus } from '../domain/match.constants';
import {
  MatchStopTraceDocument,
  MAX_TRACED_PAUSES,
} from './match-stop-trace.schema';
import { MatchDocument } from './match.schema';

@Injectable()
export class MatchStopTraceRepository {
  constructor(
    @InjectModel(MatchStopTraceDocument.name)
    private readonly traces: Model<MatchStopTraceDocument>,
    @InjectModel(MatchDocument.name)
    private readonly matches: Model<MatchDocument>,
  ) {}

  async addPause(
    matchId: string,
    pause: { challenge: string; afterMs: number | null; at: Date },
  ): Promise<void> {
    await this.traces
      .updateOne(
        { matchId },
        { $push: { pauses: { $each: [pause], $slice: -MAX_TRACED_PAUSES } } },
        { upsert: true },
      )
      .exec();
  }

  /** Kept on the session's active Match; a room with none keeps nothing. */
  async setRefusal(
    sessionId: string,
    refusal: { code: string; at: Date },
  ): Promise<void> {
    const match = await this.matches
      .findOne(
        { liveSessionId: sessionId, status: MatchStatus.ACTIVE },
        { _id: 0, matchId: 1 },
      )
      .lean()
      .exec();
    if (!match) return;
    await this.traces
      .updateOne(
        { matchId: match.matchId },
        { $set: { lastRefusal: refusal } },
        { upsert: true },
      )
      .exec();
  }

  async byMatch(
    matchIds: string[],
  ): Promise<Map<string, MatchStopTraceDocument>> {
    if (!matchIds.length) return new Map();
    const rows = await this.traces
      .find({ matchId: { $in: matchIds } })
      .lean()
      .exec();
    return new Map(rows.map((row) => [row.matchId, row]));
  }
}
