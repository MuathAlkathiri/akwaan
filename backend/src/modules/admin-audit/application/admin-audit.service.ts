import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model } from 'mongoose';
import { AdminDeletionLogReader } from '../../world-content/persistence/admin-deletion-log.reader';
import type { AuditArea } from '../domain/audit-actions';
import {
  type AuditActor,
  type AuditEntryRecord,
  type AuditOutcome,
  type AuditRow,
  DELETION_ACTIONS,
  mergeAuditPage,
} from '../domain/audit-log';
import { AdminAuditEntry } from '../schemas/admin-audit-entry.schema';

export interface AuditPageQuery {
  before?: Date;
  limit: number;
  actorId?: string;
  area?: AuditArea;
  outcome?: AuditOutcome;
}

@Injectable()
export class AdminAuditService {
  constructor(
    @InjectModel(AdminAuditEntry.name)
    private readonly entries: Model<AdminAuditEntry>,
    private readonly deletions: AdminDeletionLogReader,
  ) {}

  async page(query: AuditPageQuery): Promise<{
    rows: AuditRow[];
    nextBefore: string | null;
    actors: AuditActor[];
  }> {
    const filter: FilterQuery<AdminAuditEntry> = {};
    if (query.before) filter.at = { $lt: query.before };
    if (query.actorId) filter['actor.id'] = query.actorId;
    if (query.area) filter.area = query.area;
    if (query.outcome) filter.outcome = query.outcome;
    // A deletion that went through is in the deletion log, which says more.
    if (query.outcome !== 'failed') {
      filter.$nor = [{ action: { $in: DELETION_ACTIONS }, outcome: 'ok' }];
    }
    const wantDeletions =
      (!query.area || query.area === 'content') && query.outcome !== 'failed';

    const [entries, deletions, actors] = await Promise.all([
      this.entries
        .find(filter)
        .sort({ at: -1 })
        .limit(query.limit)
        .lean()
        .exec(),
      wantDeletions
        ? this.deletions.list({
            before: query.before,
            limit: query.limit,
            actorId: query.actorId,
          })
        : Promise.resolve([]),
      this.actors(),
    ]);

    return {
      ...mergeAuditPage(
        entries.map((entry): AuditEntryRecord => ({
          id: String(entry._id),
          at: entry.at,
          actor: entry.actor,
          action: entry.action,
          area: entry.area,
          method: entry.method,
          route: entry.route,
          params: entry.params ?? {},
          outcome: entry.outcome,
          status: entry.status ?? null,
        })),
        deletions,
        query.limit,
      ),
      actors,
    };
  }

  /** Every admin who appears in the log, for the filter. A handful at most. */
  private async actors(): Promise<AuditActor[]> {
    const rows = await this.entries
      .aggregate<{ _id: string; email: string; name: string }>([
        { $sort: { at: -1 } },
        {
          $group: {
            _id: '$actor.id',
            email: { $first: '$actor.email' },
            name: { $first: '$actor.name' },
          },
        },
        { $limit: 50 },
      ])
      .exec();
    return rows.map((row) => ({
      id: row._id,
      email: row.email,
      name: row.name,
    }));
  }
}
