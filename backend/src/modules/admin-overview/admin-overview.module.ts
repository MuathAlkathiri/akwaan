import { Module } from '@nestjs/common';
import { ContentEngineModule } from '../content-engine/content-engine.module';
import { ContentSignalModule } from '../content-signal/content-signal.module';
import { EntitlementsModule } from '../entitlements/entitlements.module';
import { MatchModule } from '../match/match.module';
import { PaymentsModule } from '../payments/payments.module';
import { UsersModule } from '../users/users.module';
import { AdminOverviewService } from './application/admin-overview.service';
import { AdminOverviewController } from './presentation/admin-overview.controller';

/**
 * The admin dashboard's figures. Owns no collection: each module lends a
 * read-only reader of its own records, and nothing here writes.
 *
 * The content engine is imported for its optional overview reader; until it
 * exports one, the engine section reads as null.
 */
@Module({
  imports: [
    UsersModule,
    PaymentsModule,
    MatchModule,
    EntitlementsModule,
    ContentSignalModule,
    ContentEngineModule,
  ],
  controllers: [AdminOverviewController],
  providers: [AdminOverviewService],
})
export class AdminOverviewModule {}
