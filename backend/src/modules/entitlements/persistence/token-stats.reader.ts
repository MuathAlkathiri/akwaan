import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import type { StatsRange } from '../../admin-overview/domain/overview';
import { TokenLedgerEntryDocument } from './token-ledger-entry.schema';

/** Token movements, for the admin overview. Read-only. */
@Injectable()
export class TokenStatsReader {
  constructor(
    @InjectModel(TokenLedgerEntryDocument.name)
    private readonly entries: Model<TokenLedgerEntryDocument>,
  ) {}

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
