import { Body, Controller, HttpCode, Post, Req } from '@nestjs/common';
import { ApiOperation, ApiProperty, ApiTags } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsInt, IsString, Matches, Max, Min } from 'class-validator';
import type { Request } from 'express';
import { clientIp } from '../auth/otp/presentation/otp.controller';
import {
  TRIAL_EVENTS,
  TRIAL_SOURCES,
  TrialCounterLimiter,
  trialSource,
} from './trial-counter.domain';
import type { TrialEvent, TrialSource } from './trial-counter.domain';
import { TrialCounterRepository } from './trial-counter.repository';

export class TrialCounterDto {
  @ApiProperty({ example: 'games-1' })
  @IsString()
  @Matches(/^[a-z0-9-]{1,40}$/)
  packId!: string;

  @ApiProperty({ minimum: 1, maximum: 999 })
  @IsInt()
  @Min(1)
  @Max(999)
  version!: number;

  /** An unknown source is worth counting too, so it is filed, not refused. */
  @ApiProperty({ enum: TRIAL_SOURCES, required: false })
  @Transform(({ value }) => trialSource(value))
  @IsIn(TRIAL_SOURCES)
  source: TrialSource = 'other';

  @ApiProperty({ enum: TRIAL_EVENTS })
  @IsIn(TRIAL_EVENTS)
  event!: TrialEvent;
}

@ApiTags('Trial')
@Controller('trial-counters')
export class TrialCounterController {
  constructor(
    private readonly counters: TrialCounterRepository,
    private readonly limiter: TrialCounterLimiter,
  ) {}

  @Post()
  @HttpCode(204)
  @ApiOperation({
    operationId: 'trialCounterAdd',
    summary: 'Count one anonymous step of the solo trial',
  })
  async add(
    @Body() body: TrialCounterDto,
    @Req() request: Request,
  ): Promise<void> {
    this.limiter.consume(clientIp(request) ?? 'unknown');
    await this.counters.add(body);
  }
}
