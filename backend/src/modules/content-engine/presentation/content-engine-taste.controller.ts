import { Body, Controller, Get, Param, Put, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../../../common/decorators/current-user.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { UserRole } from '../../users/schemas/user.schema';
import { OwnerTasteService } from '../application/owner-taste.service';
import { TasteNoteDto } from './content-engine-taste.dto';

/** The Admin page «ذوقي». */
@ApiTags('Content Engine Taste')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
@Controller('admin/content-engine/taste')
export class ContentEngineTasteController {
  constructor(private readonly taste: OwnerTasteService) {}

  @Get()
  async view() {
    return { data: await this.taste.view() };
  }

  @Put(':worldKey')
  async save(
    @Param('worldKey') worldKey: string,
    @Body() dto: TasteNoteDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return {
      data: await this.taste.save(worldKey, dto.text, dto.updatedAt, user.id),
    };
  }
}
