import { Inject, Injectable, Optional } from '@nestjs/common';
import { MatchStatsReader } from '../../match/persistence/match-stats.reader';
import { TokenStatsReader } from '../../entitlements/persistence/token-stats.reader';
import { PurchaseStatsReader } from '../../payments/persistence/purchase-stats.reader';
import { UserStatsReader } from '../../users/persistence/user-stats.reader';
import {
  AccountProfile,
  ActivityPage,
  AdminMatch,
  AdminPurchase,
  latestOf,
  MatchFilter,
  matchIdle,
  nextBefore,
  PLAYERS_LEFT_THRESHOLD,
  PurchaseFilter,
  purchaseState,
  unknownAccount,
  UsersPage,
} from '../domain/activity';
import { matchStop } from '../domain/match-stop';
import {
  STUCK_MATCH_MINUTES,
  UNFINISHED_PURCHASE_MINUTES,
} from '../domain/overview';
import { OVERVIEW_CLOCK } from './admin-overview.service';

export interface ActivityQuery<F> {
  filter: F;
  before?: Date;
  limit: number;
  /** Admin accounts are left out unless asked for, as on the dashboard. */
  includeAdmins: boolean;
  /** One account's rows only; its own rows show even if it is an admin. */
  accountId?: string;
}

/**
 * The purchases and Matches behind the dashboard's figures, with the account
 * on each row named. Read-only and uncached: a list is opened to look at one
 * thing now, not glanced at.
 */
@Injectable()
export class AdminActivityService {
  constructor(
    private readonly users: UserStatsReader,
    private readonly purchases: PurchaseStatsReader,
    private readonly matches: MatchStatsReader,
    private readonly tokens: TokenStatsReader,
    @Optional()
    @Inject(OVERVIEW_CLOCK)
    private readonly clock: () => Date = () => new Date(),
  ) {}

  async purchasesPage(
    query: ActivityQuery<PurchaseFilter>,
  ): Promise<ActivityPage<AdminPurchase>> {
    const now = this.clock();
    const rows = await this.purchases.list(
      query.filter,
      {
        before: query.before,
        limit: query.limit,
        accountId: query.accountId,
        excludeAccountIds: query.accountId
          ? []
          : await this.excluded(query.includeAdmins),
      },
      new Date(now.getTime() - UNFINISHED_PURCHASE_MINUTES * 60_000),
    );
    const accounts = await this.users.accounts(
      rows.map((row) => row.accountId),
    );
    return {
      items: rows.map(({ accountId, ...row }) => ({
        ...row,
        state: purchaseState({ accountId, ...row }, now),
        account: accounts.get(accountId) ?? unknownAccount(accountId),
      })),
      nextBefore: nextBefore(rows, query.limit),
    };
  }

  async matchesPage(
    query: ActivityQuery<MatchFilter>,
  ): Promise<ActivityPage<AdminMatch>> {
    const now = this.clock();
    const rows = await this.matches.list(
      query.filter,
      {
        before: query.before,
        limit: query.limit,
        accountId: query.accountId,
        excludeAccountIds: query.accountId
          ? []
          : await this.excluded(query.includeAdmins),
      },
      new Date(now.getTime() - STUCK_MATCH_MINUTES * 60_000),
    );
    const accounts = await this.users.accounts(
      rows.flatMap((row) => (row.ownerAccountId ? [row.ownerAccountId] : [])),
    );
    return {
      items: rows.map(({ ownerAccountId, stopFacts, ...row }) => ({
        ...row,
        ...matchIdle(row, now),
        stopped: stopFacts && matchStop(stopFacts, now),
        account: ownerAccountId
          ? (accounts.get(ownerAccountId) ?? unknownAccount(ownerAccountId))
          : null,
      })),
      nextBefore: nextBefore(rows, query.limit),
    };
  }

  /**
   * The users list: a page of accounts with balance, Matches, purchases and
   * last activity beside each. Admins are listed (and marked) like anyone.
   * Four grouped reads for the whole page, never one per account.
   */
  async usersPage(query: {
    query?: string;
    cursor?: string;
    limit: number;
  }): Promise<UsersPage> {
    const { rows, nextCursor } = await this.users.page(query);
    const ids = rows.map((row) => row.accountId);
    const [balances, purchases, matches] = await Promise.all([
      this.tokens.accountsBalances(ids),
      this.purchases.accountsTotals(ids),
      this.matches.accountsTotals(ids),
    ]);
    return {
      items: rows.map((account) => {
        const balance = balances.get(account.accountId);
        const paid = purchases.get(account.accountId);
        const played = matches.get(account.accountId);
        return {
          account,
          balance: balance?.balance ?? 0,
          matches: {
            completed: played?.completed ?? 0,
            lastStartedAt: played?.lastStartedAt ?? null,
          },
          purchases: {
            paid: paid?.paid ?? 0,
            paidHalalas: paid?.paidHalalas ?? 0,
          },
          lastActiveAt:
            latestOf(
              played?.lastStartedAt,
              paid?.lastPaidAt,
              balance?.lastMovedAt,
            ) ?? account.createdAt,
        };
      }),
      nextCursor,
    };
  }

  /** One account at a glance; null when there is no such user. */
  async accountProfile(accountId: string): Promise<AccountProfile | null> {
    const account = await this.users.profile(accountId);
    if (!account) return null;
    const [purchases, matches] = await Promise.all([
      this.purchases.accountTotals(accountId),
      this.matches.accountTotals(accountId),
    ]);
    return { account, purchases, matches };
  }

  /** Players close to running out, per World; admin accounts left out. */
  async playersLeft() {
    return {
      threshold: PLAYERS_LEFT_THRESHOLD,
      worlds: await this.matches.playersLeft(
        await this.users.adminAccountIds(),
      ),
    };
  }

  private async excluded(includeAdmins: boolean): Promise<string[]> {
    return includeAdmins ? [] : this.users.adminAccountIds();
  }
}
