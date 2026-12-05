import { UserStatsReader } from './persistence/user-stats.reader';
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { User, UserSchema } from './schemas/user.schema';
import { UsersService } from './users.service';
import { UserRepository } from './persistence/user.repository';
import { UsersController } from './users.controller';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: User.name, schema: UserSchema }]),
  ],
  controllers: [UsersController],
  providers: [UsersService, UserRepository, UserStatsReader],
  exports: [UsersService, UserRepository, UserStatsReader],
})
export class UsersModule {}
