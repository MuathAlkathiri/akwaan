import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import type { StatsRange } from '../../admin-overview/domain/overview';
import { TokenBalanceDocument } from './token-balance.schema';
import { TokenLedgerEntryDocument } from './token-ledger-entry.schema';

/** Token movements, for the admin overview. Read-only. */
@Injectable()
export class TokenStatsReader {
  constructor(
    @InjectModel(TokenLedgerEntryDocument.name)
    private readonly entries: Model<TokenLedgerEntryDocument>,
    @InjectModel(TokenBalanceDocument.name)
    private readonly balances: Model<TokenBalanceDocument>,
  ) {}

  /**
   * For a page of the users list: each account's balance and when it last
   * moved. Accounts that never held a token read as 0 and null.
   */
  async accountsBalances(
    accountIds: string[],
  ): Promise<Map<string, { balance: number; lastMovedAt: string | null }>> {
    if (!accountIds.length) return new Map();
    const [balances, moves] = await Promise.all([
      this.balances
        .find({ accountId: { $in: accountIds } }, { accountId: 1, balance: 1 })
        .lean()
        .exec(),
      this.entries
        .aggregate<{ _id: string; last: Date | null }>([
          { $match: { accountId: { $in: accountIds } } },
          { $group: { _id: '$accountId', last: { $max: '$createdAt' } } },
        ])
        .exec(),
    ]);
    const balanceOf = new Map(balances.map((b) => [b.accountId, b.balance]));
    const movedOf = new Map(moves.map((m) => [m._id, m.last]));
    return new Map(
      accountIds.map((id) => {
        const moved = movedOf.get(id);
        return [
          id,
          {
            balance: balanceOf.get(id) ?? 0,
            lastMovedAt: moved ? new Date(moved).toISOString() : null,
          },
        ];
      }),
    );
  }

  /** Matches whose token was given back: charged for, never played. */
  refunds(range: StatsRange, excludeAccountIds: string[]): Promise<number> {
    return this.entries
      .countDocuments({
        reason: 'match.refund',
        accountId: { $nin: excludeAccountIds },
        createdAt: { $gte: range.from, $lt: range.to },
      })
      .exec();
  }
}
