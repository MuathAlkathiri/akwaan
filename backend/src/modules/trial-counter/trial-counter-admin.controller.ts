import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsOptional, IsString, Matches } from 'class-validator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { UserRole } from '../users/schemas/user.schema';
import { PACK_ID } from './trial-counter.domain';
import { TrialCounterRepository } from './trial-counter.repository';

const DAY = /^\d{4}-\d{2}-\d{2}$/;

export class TrialReportQueryDto {
  /** First Riyadh day, `YYYY-MM-DD`. Left out: from the beginning. */
  @IsOptional()
  @IsString()
  @Matches(DAY)
  from?: string;

  /** Last Riyadh day, included. */
  @IsOptional()
  @IsString()
  @Matches(DAY)
  to?: string;

  @IsOptional()
  @IsString()
  @Matches(PACK_ID)
  packId?: string;
}

@ApiTags('Trial')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
@Controller('admin/trial-counters')
export class TrialCounterAdminController {
  constructor(private readonly counters: TrialCounterRepository) {}

  @Get()
  @ApiOperation({
    operationId: 'adminTrialCounters',
    summary: 'Solo trial totals for a range of Riyadh days',
  })
  async report(@Query() query: TrialReportQueryDto) {
    return { data: await this.counters.report(query) };
  }
}
