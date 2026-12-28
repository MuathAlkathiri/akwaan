import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { TrialCounterAdminController } from './trial-counter-admin.controller';
import { TrialCounterController } from './trial-counter.controller';
import { TrialCounterLimiter } from './trial-counter.domain';
import { TrialCounterRepository } from './trial-counter.repository';
import { TrialCounter, TrialCounterSchema } from './trial-counter.schema';
import {
  TrialReplyPostAdminController,
  TrialReplyPostController,
} from './trial-reply-post.controller';
import { TrialReplyPostRepository } from './trial-reply-post.repository';
import {
  TrialReplyPost,
  TrialReplyPostSchema,
} from './trial-reply-post.schema';

/** The solo trial at `/try`: its anonymous daily totals, and its posts on X. */
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: TrialCounter.name, schema: TrialCounterSchema },
      { name: TrialReplyPost.name, schema: TrialReplyPostSchema },
    ]),
  ],
  controllers: [
    TrialCounterController,
    TrialCounterAdminController,
    TrialReplyPostController,
    TrialReplyPostAdminController,
  ],
  providers: [
    TrialCounterRepository,
    TrialCounterLimiter,
    TrialReplyPostRepository,
  ],
})
export class TrialCounterModule {}
