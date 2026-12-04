import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  PlayerStats,
  RIYADH_UTC_OFFSET,
  type OverviewWindows,
} from '../../admin-overview/domain/overview';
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
