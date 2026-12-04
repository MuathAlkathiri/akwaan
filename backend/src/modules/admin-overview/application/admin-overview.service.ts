import { Inject, Injectable, Logger, Optional } from '@nestjs/common';
import { ContentSignalStatsReader } from '../../content-signal/persistence/content-signal-stats.reader';
import { TokenStatsReader } from '../../entitlements/persistence/token-stats.reader';
import { MatchStatsReader } from '../../match/persistence/match-stats.reader';
import { PurchaseStatsReader } from '../../payments/persistence/purchase-stats.reader';
import { UserStatsReader } from '../../users/persistence/user-stats.reader';
import {
  AdminOverview,
  buildOverview,
  ENGINE_OVERVIEW_READER,
  EngineOverviewReader,
  EngineStats,
  overviewWindows,
} from '../domain/overview';

/** How long one reading is served before the database is asked again. */
export const OVERVIEW_CACHE_MS = 60_000;

export const OVERVIEW_CLOCK = Symbol('OVERVIEW_CLOCK');

/**
 * Reads each module's figures in parallel and puts them on one page.
 *
 * Held for a minute: the dashboard is opened often and the figures move
 * slowly, and the staging server is a single small process. Concurrent
 * requests while a reading is in flight share it.
 */
@Injectable()
export class AdminOverviewService {
  private readonly logger = new Logger(AdminOverviewService.name);
  private cached: { at: number; value: Promise<AdminOverview> } | null = null;

  constructor(
    private readonly users: UserStatsReader,
    private readonly purchases: PurchaseStatsReader,
    private readonly matches: MatchStatsReader,
    private readonly tokens: TokenStatsReader,
    private readonly signals: ContentSignalStatsReader,
    @Optional()
    @Inject(ENGINE_OVERVIEW_READER)
    private readonly engine?: EngineOverviewReader,
    @Optional()
    @Inject(OVERVIEW_CLOCK)
    private readonly clock: () => Date = () => new Date(),
  ) {}

  read(): Promise<AdminOverview> {
    const now = this.clock();
    if (this.cached && now.getTime() - this.cached.at < OVERVIEW_CACHE_MS) {
      return this.cached.value;
    }
    const value = this.compute(now);
    this.cached = { at: now.getTime(), value };
    // A failed reading is not served for a minute: the next request retries.
    value.catch(() => {
      if (this.cached?.value === value) this.cached = null;
    });
    return value;
  }

  private async compute(now: Date): Promise<AdminOverview> {
    const windows = overviewWindows(now);
    const admins = await this.users.adminAccountIds();
    const [players, sales, matches, refundedToday, feedback, engine] =
      await Promise.all([
        this.users.read(windows),
        this.purchases.read(windows, admins),
        this.matches.read(windows, admins),
        this.tokens.refunds(windows.today, admins),
        this.signals.read(windows),
        this.readEngine(now, windows.last7.from),
      ]);
    return buildOverview({
      windows,
      sales,
      matches,
      refundedToday,
      players,
      feedback,
      engine,
    });
  }

  /** The engine's figures are a bonus: their failure never blanks the page. */
  private async readEngine(
    now: Date,
    since: Date,
  ): Promise<EngineStats | null> {
    if (!this.engine) return null;
    try {
      return await this.engine.read({ now, since });
    } catch (error) {
      this.logger.warn({
        event: 'admin_overview_engine_unreadable',
        message: error instanceof Error ? error.message : String(error),
      });
      return null;
    }
  }
}
