import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../../../common/decorators/current-user.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { UserRole } from '../../users/schemas/user.schema';
import {
  AnswerAliasAdminService,
  AnswerAliasInput,
} from '../application/answer-alias-admin.service';

const envelope = <T>(data: T) => ({ data });

@ApiTags('Content Engine Answer Aliases')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
@Controller('admin/content-engine/answer-aliases')
export class ContentEngineAnswerAliasController {
  constructor(private readonly aliases: AnswerAliasAdminService) {}

  @Get(':worldId')
  async list(
    @Param('worldId') worldId: string,
    @Query('scopeId') scopeId?: string,
    @Query('kind') kind?: string,
  ) {
    return envelope(
      await this.aliases.list(worldId, {
        ...(scopeId ? { scopeId } : {}),
        ...(kind ? { kind } : {}),
      }),
    );
  }

  @Post(':worldId')
  async create(
    @Param('worldId') worldId: string,
    @Body() input: AnswerAliasInput,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return envelope(await this.aliases.create(worldId, input, user.id));
  }

  @Put(':worldId/:aliasId')
  async update(
    @Param('worldId') worldId: string,
    @Param('aliasId') aliasId: string,
    @Body() input: AnswerAliasInput,
  ) {
    return envelope(await this.aliases.update(worldId, aliasId, input));
  }

  @Delete(':worldId/:aliasId')
  async remove(
    @Param('worldId') worldId: string,
    @Param('aliasId') aliasId: string,
  ) {
    return envelope(await this.aliases.remove(worldId, aliasId));
  }
}
