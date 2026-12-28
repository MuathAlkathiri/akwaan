import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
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
import { FactHarvestService } from '../application/fact-harvest.service';
import { FACT_TOPUP_BELOW } from '../domain/fact-store.constants';
import {
  FactFamilyDto,
  FactListDto,
  FactRunDto,
} from './content-engine-facts.dto';

/**
 * The fact store of one family: what it holds, the jobs that collected it, a
 * new job, and a fact taken out. A job answers at once and works on after.
 */
@ApiTags('Content Engine Facts')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
@Controller('admin/content-engine/facts')
export class ContentEngineFactsController {
  constructor(private readonly harvest: FactHarvestService) {}

  @Get()
  async list(@Query() query: FactListDto) {
    return { data: await this.harvest.list(query, query.status) };
  }

  @Get('runs')
  async runs(@Query() query: FactFamilyDto) {
    return { data: await this.harvest.listRuns(query) };
  }

  @Post('runs')
  @HttpCode(202)
  async start(
    @Body() body: FactRunDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const { runId } = await this.harvest.start({
      ...body,
      target: body.target ?? FACT_TOPUP_BELOW,
      startedBy: user.id,
    });
    return { data: { runId } };
  }

  @Post('runs/:runId/stop')
  @HttpCode(202)
  async stopRun(@Param('runId') runId: string) {
    await this.harvest.stopRun(runId);
    return { data: { runId, stopAsked: true } };
  }

  @Post(':key/stop')
  @HttpCode(200)
  async stop(@Param('key') key: string, @Body() body: FactFamilyDto) {
    await this.harvest.stop({ ...body, key });
    return { data: { key, status: 'stopped' } };
  }
}
