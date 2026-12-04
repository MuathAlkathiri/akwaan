import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  RIYADH_UTC_OFFSET,
  SalesFigures,
  SalesStats,
  StatsRange,
  UNFINISHED_PURCHASE_MINUTES,
  type OverviewWindows,
} from '../../admin-overview/domain/overview';
import { PurchaseIntentDocument } from './purchase-intent.schema';

/**
 * What sold, for the admin overview. Read-only.
 *
 * A sale is a paid intent: `fulfilledAt` is set only once the provider's money
 * is confirmed and the Matches were granted, so it is the moment that counts.
 */
@Injectable()
export class PurchaseStatsReader {
  constructor(
    @InjectModel(PurchaseIntentDocument.name)
    private readonly intents: Model<PurchaseIntentDocument>,
  ) {}

  async read(
    windows: OverviewWindows,
    excludeAccountIds: string[],
  ): Promise<SalesStats> {
    const account = { accountId: { $nin: excludeAccountIds } };
    const unfinishedBefore = new Date(
      windows.now.getTime() - UNFINISHED_PURCHASE_MINUTES * 60_000,
    );
    const [today, last7, previous7, unfinished7, daily] = await Promise.all([
      this.figures(windows.today, excludeAccountIds),
      this.figures(windows.last7, excludeAccountIds),
      this.figures(windows.previous7, excludeAccountIds),
      this.intents
        .countDocuments({
          ...account,
          fulfilledAt: { $exists: false },
          createdAt: { $gte: windows.last7.from, $lt: unfinishedBefore },
        })
        .exec(),
      this.intents
        .aggregate<{ _id: string; halalas: number; count: number }>([
          {
            $match: {
              ...account,
              fulfilledAt: { $gte: windows.trend.from, $lt: windows.trend.to },
            },
          },
          {
            $group: {
              _id: {
                $dateToString: {
                  format: '%Y-%m-%d',
                  date: '$fulfilledAt',
                  timezone: RIYADH_UTC_OFFSET,
                },
              },
              halalas: { $sum: '$amountHalalas' },
              count: { $sum: 1 },
            },
          },
        ])
        .exec(),
    ]);
    return {
      today,
      last7,
      previous7,
      unfinished7,
      dailyHalalas: Object.fromEntries(daily.map((d) => [d._id, d.halalas])),
      dailyCount: Object.fromEntries(daily.map((d) => [d._id, d.count])),
    };
  }

  private async figures(
    range: StatsRange,
    excludeAccountIds: string[],
  ): Promise<SalesFigures> {
    const [row] = await this.intents
      .aggregate<SalesFigures>([
        {
          $match: {
            accountId: { $nin: excludeAccountIds },
            fulfilledAt: { $gte: range.from, $lt: range.to },
          },
        },
        {
          $group: {
            _id: null,
            count: { $sum: 1 },
            halalas: { $sum: '$amountHalalas' },
            discounted: {
              $sum: {
                $cond: [
                  { $gt: [{ $ifNull: ['$discountCode', ''] }, ''] },
                  1,
                  0,
                ],
              },
            },
          },
        },
        { $project: { _id: 0, count: 1, halalas: 1, discounted: 1 } },
      ])
      .exec();
    return row ?? { count: 0, halalas: 0, discounted: 0 };
  }
}
