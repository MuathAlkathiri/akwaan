import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model } from 'mongoose';
import { AdminDeletionLog } from '../schemas/admin-deletion-log.schema';

export interface DeletionLogRow {
  requestId: string;
  at: Date;
  operation: string;
  entity: { kind: string; id: string; name: string };
  actor: { id: string; email: string };
  counts: Record<string, number>;
}

/**
 * Read-only view of `admin_deletion_log` for the admin's activity log: who
 * deleted what, and how much went with it. Never the id lists or media.
 */
@Injectable()
export class AdminDeletionLogReader {
  constructor(
    @InjectModel(AdminDeletionLog.name)
    private readonly model: Model<AdminDeletionLog>,
  ) {}

  async list(options: {
    before?: Date;
    limit: number;
    actorId?: string;
  }): Promise<DeletionLogRow[]> {
    const filter: FilterQuery<AdminDeletionLog> = {};
    if (options.before) filter.committedAt = { $lt: options.before };
    if (options.actorId) filter['actor.id'] = options.actorId;
    const rows = await this.model
      .find(filter, {
        requestId: 1,
        operation: 1,
        entity: 1,
        actor: 1,
        counts: 1,
        committedAt: 1,
      })
      .sort({ committedAt: -1 })
      .limit(options.limit)
      .lean()
      .exec();
    return rows.map((row) => ({
      requestId: row.requestId,
      at: row.committedAt,
      operation: row.operation,
      entity: {
        kind: String(row.entity?.kind ?? ''),
        id: String(row.entity?.id ?? ''),
        name: String(row.entity?.name ?? ''),
      },
      actor: {
        id: String(row.actor?.id ?? ''),
        email: String(row.actor?.email ?? ''),
      },
      counts: (row.counts ?? {}) as Record<string, number>,
    }));
  }
}
