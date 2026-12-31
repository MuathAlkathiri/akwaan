import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Req,
  UseFilters,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { GetLiveGameSession } from '../../live-game-sessions/application/get-live-game-session.use-case';
import { LiveSessionActor } from '../../live-game-sessions/application/live-session-actor';
import { PublicJoinRateLimiter } from '../../live-game-sessions/infrastructure/public-join-rate-limiter';
import { LiveSessionHttpExceptionFilter } from '../../live-game-sessions/presentation/live-session-http-exception.filter';
import { RefusedCommandInterceptor } from '../../live-game-sessions/presentation/refused-command.interceptor';
import {
  CurrentLiveParticipant,
  ParticipantCredentialGuard,
} from '../../live-game-sessions/presentation/participant-auth';
import { MiniMatchUseCases } from '../application/mini-match.use-cases';
import { MINI_MATCH_WORLD_SLUGS } from '../domain/mini-match';
import {
  ChangeMiniMatchScopesDto,
  CreateMiniMatchDto,
  DrawMiniMatchScopesDto,
} from './mini-match.dto';

/** Rooms one address may open in an hour: a school or a café shares one. */
export const MINI_MATCH_ROOMS_PER_HOUR = 20;
/** Scope draws, one for each World picked: more than rooms, still bounded. */
export const MINI_MATCH_DRAWS_PER_HOUR = 120;

@ApiTags('mini-match')
@UseFilters(LiveSessionHttpExceptionFilter)
@Controller('mini-match')
export class MiniMatchController {
  constructor(
    private readonly mini: MiniMatchUseCases,
    private readonly limiter: PublicJoinRateLimiter,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Whether the mini game is open, and its Worlds' })
  status() {
    return {
      enabled: this.mini.enabled,
      worldSlugs: this.mini.enabled ? [...MINI_MATCH_WORLD_SLUGS] : [],
    };
  }

  @Post('scopes')
  @HttpCode(200)
  @ApiOperation({ summary: 'Four Scopes that can play all four challenges' })
  scopes(@Body() body: DrawMiniMatchScopesDto, @Req() request: Request) {
    this.mini.assertEnabled();
    this.limiter.consume(
      `mini-match-scopes:${request.ip}`,
      MINI_MATCH_DRAWS_PER_HOUR,
      3_600_000,
    );
    return this.mini.drawScopes(body);
  }

  @Post()
  @ApiOperation({ summary: 'Open a one-World match on two phones, no account' })
  create(@Body() body: CreateMiniMatchDto, @Req() request: Request) {
    this.mini.assertEnabled();
    this.limiter.consume(
      `mini-match:${request.ip}`,
      MINI_MATCH_ROOMS_PER_HOUR,
      3_600_000,
    );
    return this.mini.create(body);
  }
}

@ApiTags('mini-match')
@ApiBearerAuth()
@UseGuards(ParticipantCredentialGuard)
@UseFilters(LiveSessionHttpExceptionFilter)
@UseInterceptors(RefusedCommandInterceptor)
@Controller('live-game-sessions/:sessionId/mini-match')
export class MiniMatchPlayerController {
  constructor(
    private readonly mini: MiniMatchUseCases,
    private readonly getSession: GetLiveGameSession,
  ) {}

  @Post('begin')
  @HttpCode(200)
  @ApiOperation({ summary: 'The first player begins once both are in' })
  async begin(
    @Param('sessionId') sessionId: string,
    @CurrentLiveParticipant() participant: { actor: LiveSessionActor },
  ) {
    await this.mini.begin(sessionId, participant.actor);
    return this.getSession.execute(sessionId, participant.actor);
  }

  @Post('scopes')
  @HttpCode(200)
  @ApiOperation({ summary: 'The first player changes the four Scopes' })
  async scopes(
    @Param('sessionId') sessionId: string,
    @Body() body: ChangeMiniMatchScopesDto,
    @CurrentLiveParticipant() participant: { actor: LiveSessionActor },
  ) {
    await this.mini.changeScopes(sessionId, participant.actor, body);
    return this.getSession.execute(sessionId, participant.actor);
  }

  @Post('continue')
  @HttpCode(200)
  @ApiOperation({ summary: 'From the last result to the end' })
  async continue(
    @Param('sessionId') sessionId: string,
    @CurrentLiveParticipant() participant: { actor: LiveSessionActor },
  ) {
    await this.mini.finish(sessionId, participant.actor);
    return this.getSession.execute(sessionId, participant.actor);
  }

  @Post('end')
  @HttpCode(200)
  @ApiOperation({ summary: 'End it when the other player left' })
  async end(
    @Param('sessionId') sessionId: string,
    @CurrentLiveParticipant() participant: { actor: LiveSessionActor },
  ) {
    await this.mini.end(sessionId, participant.actor);
    return this.getSession.execute(sessionId, participant.actor);
  }
}
