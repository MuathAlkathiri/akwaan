import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { TrialCounterAdminController } from './trial-counter-admin.controller';
import { TrialCounterController } from './trial-counter.controller';
import { TrialCounterLimiter } from './trial-counter.domain';
import { TrialCounterRepository } from './trial-counter.repository';
import { TrialCounter, TrialCounterSchema } from './trial-counter.schema';

/** Anonymous daily totals for the solo trial at `/try`. */
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: TrialCounter.name, schema: TrialCounterSchema },
    ]),
  ],
  controllers: [TrialCounterController, TrialCounterAdminController],
  providers: [TrialCounterRepository, TrialCounterLimiter],
})
export class TrialCounterModule {}
