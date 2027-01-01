import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Put,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { UserRole } from '../../users/schemas/user.schema';
import { BombGame } from '../application/bomb-game';
import { BombSwitch } from '../application/bomb-switch';
import { BombTally } from '../application/bomb-tally';
import { BombSwitchDto, BombTurnParamDto } from './bomb.dto';

@ApiTags('Bomb')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
@Controller('admin/bomb')
export class BombAdminController {
  constructor(
    private readonly game: BombGame,
    private readonly power: BombSwitch,
    private readonly tally: BombTally,
  ) {}

  @Get()
  @ApiOperation({ summary: 'The switch, the days in numbers and the names' })
  async read() {
    const [enabled, days, names] = await Promise.all([
      this.power.on(),
      this.tally.report(),
      this.game.names(),
    ]);
    return { data: { enabled, days, names } };
  }

  @Put('switch')
  @ApiOperation({ summary: 'Turns the page on or off, at once' })
  async switch(@Body() { enabled }: BombSwitchDto) {
    await this.power.set(enabled);
    return { data: { enabled } };
  }

  @Delete('names/:turnId')
  @HttpCode(204)
  @ApiOperation({ summary: 'Takes one name off the board' })
  async clearName(@Param() { turnId }: BombTurnParamDto): Promise<void> {
    await this.game.clearName(turnId);
  }
}
