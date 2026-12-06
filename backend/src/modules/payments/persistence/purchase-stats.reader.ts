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
import {
  AccountPurchaseTotals,
  PageQuery,
  PurchaseFilter,
  PurchaseRow,
} from '../../admin-overview/domain/activity';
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

  /**
   * One page of purchases, newest checkout first. `unfinished` is never paid
   * and opened before `unfinishedBefore`; younger ones may still be paying.
   */
  async list(
    filter: PurchaseFilter,
    page: PageQuery,
    unfinishedBefore: Date,
  ): Promise<PurchaseRow[]> {
    const createdAt: Record<string, Date> = {};
    if (page.before) createdAt.$lt = page.before;
    if (filter === 'unfinished')
      createdAt.$lt = minDate(createdAt.$lt, unfinishedBefore);
    const query: Record<string, unknown> = {
      accountId: page.accountId ?? { $nin: page.excludeAccountIds },
      ...(Object.keys(createdAt).length ? { createdAt } : {}),
      ...(filter === 'paid' ? { fulfilledAt: { $exists: true } } : {}),
      ...(filter === 'unfinished' ? { fulfilledAt: { $exists: false } } : {}),
    };
    const rows = await this.intents
      .find(query)
      .sort({ createdAt: -1, _id: -1 })
      .limit(page.limit)
      .lean<
        Array<PurchaseIntentDocument & { createdAt?: Date; fulfilledAt?: Date }>
      >()
      .exec();
    return rows.map((row) => ({
      providerPaymentId: row.providerPaymentId,
      provider: row.provider,
      accountId: row.accountId,
      packId: row.packId,
      amountHalalas: row.amountHalalas,
      listPriceHalalas: row.listPriceHalalas ?? null,
      discountCode: row.discountCode ?? null,
      createdAt: (row.createdAt ?? new Date(0)).toISOString(),
      fulfilledAt: row.fulfilledAt
        ? new Date(row.fulfilledAt).toISOString()
        : null,
    }));
  }

  /** For a page of the users list: what each account has paid for, all time. */
  async accountsTotals(
    accountIds: string[],
  ): Promise<Map<string, AccountPurchaseTotals>> {
    if (!accountIds.length) return new Map();
    const rows = await this.intents
      .aggregate<{
        _id: string;
        paid: number;
        paidHalalas: number;
        lastPaidAt: Date;
      }>([
        {
          $match: {
            accountId: { $in: accountIds },
            fulfilledAt: { $exists: true },
          },
        },
        {
          $group: {
            _id: '$accountId',
            paid: { $sum: 1 },
            paidHalalas: { $sum: '$amountHalalas' },
            lastPaidAt: { $max: '$fulfilledAt' },
          },
        },
      ])
      .exec();
    return new Map(
      rows.map((row) => [
        row._id,
        {
          paid: row.paid,
          paidHalalas: row.paidHalalas,
          lastPaidAt: row.lastPaidAt
            ? new Date(row.lastPaidAt).toISOString()
            : null,
        },
      ]),
    );
  }

  /** What one account has paid for, all time. */
  async accountTotals(accountId: string): Promise<AccountPurchaseTotals> {
    const [row] = await this.intents
      .aggregate<{ paid: number; paidHalalas: number; lastPaidAt: Date }>([
        { $match: { accountId, fulfilledAt: { $exists: true } } },
        {
          $group: {
            _id: null,
            paid: { $sum: 1 },
            paidHalalas: { $sum: '$amountHalalas' },
            lastPaidAt: { $max: '$fulfilledAt' },
          },
        },
      ])
      .exec();
    return {
      paid: row?.paid ?? 0,
      paidHalalas: row?.paidHalalas ?? 0,
      lastPaidAt: row?.lastPaidAt
        ? new Date(row.lastPaidAt).toISOString()
        : null,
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

const minDate = (a: Date | undefined, b: Date) => (a && a < b ? a : b);
