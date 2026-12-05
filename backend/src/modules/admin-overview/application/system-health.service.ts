import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection } from 'mongoose';
import { deployedCommit } from '../../../health.controller';
import { MatchStatsReader } from '../../match/persistence/match-stats.reader';
import { PurchaseStatsReader } from '../../payments/persistence/purchase-stats.reader';
import { UserStatsReader } from '../../users/persistence/user-stats.reader';
import type { SystemHealth } from '../domain/system-health';

const STARTED_AT = new Date(Date.now() - process.uptime() * 1000);

/**
 * What the system-health page needs beyond the overview: which code is
 * running, whether the database answers, whether payments can work, and when
 * a player last paid and played. Read-only; admin test accounts left out.
 */
@Injectable()
export class SystemHealthService {
  constructor(
    @InjectConnection() private readonly connection: Connection,
    private readonly config: ConfigService,
    private readonly users: UserStatsReader,
    private readonly purchases: PurchaseStatsReader,
    private readonly matches: MatchStatsReader,
  ) {}

  async read(): Promise<SystemHealth> {
    const now = new Date();
    const database = await this.ping();
    const configured = (name: string) =>
      Boolean(this.config.get<string>(name)?.trim());
    const base = {
      checkedAt: now.toISOString(),
      server: { commit: deployedCommit(), startedAt: STARTED_AT.toISOString() },
      database,
      payments: {
        secretKeyConfigured: configured('MOYASAR_SECRET_KEY'),
        webhookSecretConfigured: configured('MOYASAR_WEBHOOK_SECRET'),
        lastPaidAt: null as string | null,
      },
      play: { lastMatchStartedAt: null as string | null },
    };
    if (!database.ok) return base;

    const admins = await this.users.adminAccountIds();
    const page = { limit: 1, excludeAccountIds: admins };
    const [paid, played] = await Promise.all([
      this.purchases.list('paid', page, now),
      this.matches.list('all', page, now),
    ]);
    base.payments.lastPaidAt = paid[0]?.fulfilledAt ?? null;
    base.play.lastMatchStartedAt =
      played[0]?.startedAt ?? played[0]?.createdAt ?? null;
    return base;
  }

  private async ping(): Promise<SystemHealth['database']> {
    const started = Date.now();
    try {
      await this.connection.db?.admin().ping();
      return { ok: true, pingMs: Date.now() - started };
    } catch {
      return { ok: false, pingMs: null };
    }
  }
}
