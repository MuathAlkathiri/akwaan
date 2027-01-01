import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  ContentItem,
  ContentItemSchema,
} from '../world-content/schemas/content-item.schema';
import { World, WorldSchema } from '../world-content/schemas/world.schema';
import { BombClock } from './application/bomb-clock';
import { BombGame } from './application/bomb-game';
import { BombQuestions } from './application/bomb-questions';
import { BombSweeper } from './application/bomb-sweeper';
import { BombSwitch } from './application/bomb-switch';
import { BombTally } from './application/bomb-tally';
import { BombLimiter } from './domain/bomb-limiter';
import {
  Bomb,
  BombDay,
  BombDaySchema,
  BombPhone,
  BombPhoneSchema,
  BombSchema,
  BombState,
  BombStateSchema,
  BombTurn,
  BombTurnSchema,
} from './persistence/bomb.schemas';
import { BombAdminController } from './presentation/bomb-admin.controller';
import { BombController } from './presentation/bomb.controller';

/** «قنبلة أكوان» at `/bomb`: strangers pass a bomb. Off until Admin says so. */
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Bomb.name, schema: BombSchema },
      { name: BombTurn.name, schema: BombTurnSchema },
      { name: BombPhone.name, schema: BombPhoneSchema },
      { name: BombDay.name, schema: BombDaySchema },
      { name: BombState.name, schema: BombStateSchema },
      // Read, never written.
      { name: ContentItem.name, schema: ContentItemSchema },
      { name: World.name, schema: WorldSchema },
    ]),
  ],
  controllers: [BombController, BombAdminController],
  providers: [
    BombClock,
    BombGame,
    BombQuestions,
    BombSweeper,
    BombSwitch,
    BombTally,
    { provide: BombLimiter, useFactory: () => new BombLimiter() },
  ],
})
export class AkwaanBombModule {}
