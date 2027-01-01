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
import { RoomVoiceService } from '../../live-game-sessions/application/room-voice.service';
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

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;

/**
 * What one phone may ask in an hour. A game of each World a day is the rule of
 * the game itself; the rest is links nobody opened and Worlds tried and left.
 */
export const MINI_MATCH_PHONE_ROOMS_PER_HOUR = 10;
export const MINI_MATCH_PHONE_DRAWS_PER_HOUR = 60;

/**
 * What one address may ask. A mobile network puts thousands of phones behind
 * one, so this only stops a flood: a phone id is made up by whoever sends it.
 * Counted by the minute, so that a refused player gets in a minute later. The
 * numbers together keep one address under about a third of the half CPU this
 * server has. The hour bounds what a flood can leave in the database.
 */
export const MINI_MATCH_ADDRESS_ROOMS_PER_MINUTE = 60;
export const MINI_MATCH_ADDRESS_ROOMS_PER_HOUR = 1_000;
export const MINI_MATCH_ADDRESS_DRAWS_PER_MINUTE = 180;

@ApiTags('mini-match')
@UseFilters(LiveSessionHttpExceptionFilter)
@Controller('mini-match')
export class MiniMatchController {
  constructor(
    private readonly mini: MiniMatchUseCases,
    private readonly limiter: PublicJoinRateLimiter,
    private readonly voice: RoomVoiceService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Whether the mini game is open, and its Worlds' })
  status() {
    return {
      enabled: this.mini.enabled,
      worldSlugs: this.mini.enabled ? [...MINI_MATCH_WORLD_SLUGS] : [],
      // The tap that opens a room asks for the microphone only with a call.
      ...(this.mini.enabled && this.voice.enabled ? { voice: true } : {}),
    };
  }

  @Post('scopes')
  @HttpCode(200)
  @ApiOperation({ summary: 'Four Scopes that can play all four challenges' })
  scopes(@Body() body: DrawMiniMatchScopesDto, @Req() request: Request) {
    this.mini.assertEnabled();
    this.limiter.consumeAll([
      {
        key: `mini-match-scopes:phone:${phoneKey(body)}`,
        maximum: MINI_MATCH_PHONE_DRAWS_PER_HOUR,
        windowMs: HOUR_MS,
      },
      {
        key: `mini-match-scopes:${request.ip}`,
        maximum: MINI_MATCH_ADDRESS_DRAWS_PER_MINUTE,
        windowMs: MINUTE_MS,
      },
    ]);
    return this.mini.drawScopes(body);
  }

  @Post()
  @ApiOperation({ summary: 'Open a one-World match on two phones, no account' })
  create(@Body() body: CreateMiniMatchDto, @Req() request: Request) {
    this.mini.assertEnabled();
    this.limiter.consumeAll([
      {
        key: `mini-match:phone:${phoneKey(body)}`,
        maximum: MINI_MATCH_PHONE_ROOMS_PER_HOUR,
        windowMs: HOUR_MS,
      },
      {
        key: `mini-match:minute:${request.ip}`,
        maximum: MINI_MATCH_ADDRESS_ROOMS_PER_MINUTE,
        windowMs: MINUTE_MS,
      },
      {
        key: `mini-match:hour:${request.ip}`,
        maximum: MINI_MATCH_ADDRESS_ROOMS_PER_HOUR,
        windowMs: HOUR_MS,
      },
    ]);
    return this.mini.create(body);
  }
}

/** A UUID is the same id in capitals. */
function phoneKey({ phoneId }: DrawMiniMatchScopesDto): string {
  return phoneId.toLowerCase();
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
