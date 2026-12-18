import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiTags } from '@nestjs/swagger';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../../../common/decorators/current-user.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { isAnswerAliasKind } from '../../world-content/domain/answer-alias.policy';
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

  @Post(':worldId/import')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('entries', {
      limits: { fileSize: 10 * 1024 * 1024, files: 1, fields: 0 },
    }),
  )
  async importCharacters(
    @Param('worldId') worldId: string,
    @UploadedFile() file: { buffer: Buffer } | undefined,
    @CurrentUser() user: AuthenticatedUser,
    @Query('kind') kind?: string,
  ) {
    if (kind !== undefined && !isAnswerAliasKind(kind))
      throw new BadRequestException('Invalid kind');
    let entries: unknown;
    try {
      entries = JSON.parse(file?.buffer.toString('utf8') ?? '');
    } catch {
      throw new BadRequestException('Invalid import entries');
    }
    return envelope(
      await this.aliases.importNames(
        worldId,
        entries,
        user.id,
        kind ?? 'character',
      ),
    );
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
