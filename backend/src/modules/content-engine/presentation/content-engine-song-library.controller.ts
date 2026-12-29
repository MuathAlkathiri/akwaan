import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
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
import { SongLibraryService } from '../application/song-library.service';
import {
  SongLibraryDecisionDto,
  SongLibraryQueryDto,
  SongSingerDecisionDto,
} from './content-engine-song-library.dto';

@ApiTags('Content Engine Song Library')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
@Controller('admin/content-engine/song-library')
export class ContentEngineSongLibraryController {
  constructor(private readonly library: SongLibraryService) {}

  @Get()
  async list(@Query() query: SongLibraryQueryDto) {
    return {
      data: await this.library.list({
        status: query.status ?? 'proposed',
        ...(query.scopeKey ? { scopeKey: query.scopeKey } : {}),
      }),
    };
  }

  @Get('singers')
  async singers() {
    return { data: await this.library.newSingers() };
  }

  @Patch('singers/:id')
  async decideSinger(
    @Param('id') id: string,
    @Body() dto: SongSingerDecisionDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    await this.library.decideSinger(id, dto, user.id);
    return { data: { ok: true } };
  }

  @Patch(':id')
  async decide(
    @Param('id') id: string,
    @Body() dto: SongLibraryDecisionDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return { data: await this.library.decide(id, dto, user.id) };
  }
}
