import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  PlayerStats,
  RIYADH_UTC_OFFSET,
  type OverviewWindows,
} from '../../admin-overview/domain/overview';
import {
  parseUserCursor,
  userCursor,
  type ActivityAccount,
} from '../../admin-overview/domain/activity';
import { User, UserRole } from '../schemas/user.schema';

/** Who signed up, for the admin overview. Read-only; admins are not players. */
@Injectable()
export class UserStatsReader {
  constructor(@InjectModel(User.name) private readonly users: Model<User>) {}

  /** The admin accounts, so every other figure can leave them out. */
  async adminAccountIds(): Promise<string[]> {
    const rows = await this.users
      .find({ role: UserRole.ADMIN }, { _id: 1 })
      .lean()
      .exec();
    return rows.map((row) => String(row._id));
  }

  /** Names for the accounts on a page of the admin lists. Ids that are not users are skipped. */
  async accounts(ids: string[]): Promise<Map<string, ActivityAccount>> {
    const valid = [...new Set(ids)].filter((id) => Types.ObjectId.isValid(id));
    if (!valid.length) return new Map();
    const rows = await this.users
      .find(
        { _id: { $in: valid.map((id) => new Types.ObjectId(id)) } },
        { fullName: 1, email: 1, phone: 1, role: 1 },
      )
      .lean()
      .exec();
    return new Map(
      rows.map((row) => [
        String(row._id),
        {
          accountId: String(row._id),
          fullName: row.fullName ?? null,
          email: row.email ?? null,
          phone: row.phone ?? null,
          isAdmin: row.role === UserRole.ADMIN,
        },
      ]),
    );
  }

  /**
   * One page of accounts for the users list, newest sign-up first, admins
   * included. `query` matches the name, email or phone anywhere, case ignored.
   */
  async page(options: {
    query?: string;
    cursor?: string;
    limit: number;
  }): Promise<{
    rows: Array<ActivityAccount & { createdAt: string | null }>;
    nextCursor: string | null;
  }> {
    const filter: Record<string, unknown>[] = [];
    const text = options.query?.trim();
    if (text) {
      const pattern = new RegExp(
        text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
        'i',
      );
      filter.push({
        $or: [{ fullName: pattern }, { email: pattern }, { phone: pattern }],
      });
    }
    const after = options.cursor ? parseUserCursor(options.cursor) : null;
    if (after) {
      const id = new Types.ObjectId(after.id);
      filter.push({
        $or: [
          { createdAt: { $lt: after.createdAt } },
          { createdAt: after.createdAt, _id: { $lt: id } },
        ],
      });
    }
    const docs = await this.users
      .find(filter.length ? { $and: filter } : {}, {
        fullName: 1,
        email: 1,
        phone: 1,
        role: 1,
        createdAt: 1,
      })
      .sort({ createdAt: -1, _id: -1 })
      .limit(options.limit)
      .lean<
        Array<{
          _id: Types.ObjectId;
          fullName?: string;
          email?: string;
          phone?: string;
          role?: string;
          createdAt?: Date;
        }>
      >()
      .exec();
    const last = docs[docs.length - 1];
    return {
      rows: docs.map((row) => ({
        accountId: String(row._id),
        fullName: row.fullName ?? null,
        email: row.email ?? null,
        phone: row.phone ?? null,
        isAdmin: row.role === UserRole.ADMIN,
        createdAt: row.createdAt ? new Date(row.createdAt).toISOString() : null,
      })),
      nextCursor:
        docs.length === options.limit && last
          ? userCursor(new Date(last.createdAt ?? 0), String(last._id))
          : null,
    };
  }

  /** One account for its profile, with when it signed up; null if no such user. */
  async profile(
    id: string,
  ): Promise<(ActivityAccount & { createdAt: string | null }) | null> {
    if (!Types.ObjectId.isValid(id)) return null;
    const row = await this.users
      .findById(id, { fullName: 1, email: 1, phone: 1, role: 1, createdAt: 1 })
      .lean<{
        _id: Types.ObjectId;
        fullName?: string;
        email?: string;
        phone?: string;
        role?: string;
        createdAt?: Date;
      }>()
      .exec();
    if (!row) return null;
    return {
      accountId: String(row._id),
      fullName: row.fullName ?? null,
      email: row.email ?? null,
      phone: row.phone ?? null,
      isAdmin: row.role === UserRole.ADMIN,
      createdAt: row.createdAt ? new Date(row.createdAt).toISOString() : null,
    };
  }

  async read(windows: OverviewWindows): Promise<PlayerStats> {
    const players = { role: { $ne: UserRole.ADMIN } };
    const [total, newToday, new7, daily] = await Promise.all([
      this.users.countDocuments(players).exec(),
      this.users
        .countDocuments({ ...players, createdAt: { $gte: windows.today.from } })
        .exec(),
      this.users
        .countDocuments({ ...players, createdAt: { $gte: windows.last7.from } })
        .exec(),
      this.users
        .aggregate<{ _id: string; count: number }>([
          { $match: { ...players, createdAt: { $gte: windows.trend.from } } },
          {
            $group: {
              _id: {
                $dateToString: {
                  format: '%Y-%m-%d',
                  date: '$createdAt',
                  timezone: RIYADH_UTC_OFFSET,
                },
              },
              count: { $sum: 1 },
            },
          },
        ])
        .exec(),
    ]);
    return {
      total,
      newToday,
      new7,
      dailyNew: Object.fromEntries(daily.map((d) => [d._id, d.count])),
    };
  }
}
