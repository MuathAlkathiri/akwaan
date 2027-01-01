import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Req,
  UseFilters,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  ChooseOwnTeam,
  JoinLiveSession,
  ReconnectLiveParticipant,
  SetParticipantReadiness,
} from '../application/live-participant.use-cases';
import { ResolveJoinCode } from '../application/live-session-join-access.use-cases';
import { FollowNextSession } from '../application/next-session.use-cases';
import { LiveSessionForbiddenError } from '../domain/live-session.errors';
import { PublicJoinRateLimiter } from '../infrastructure/public-join-rate-limiter';
import {
  ChooseOwnTeamDto,
  JoinLiveSessionDto,
  LiveSessionMutationDto,
} from './live-game-session.dto';
import { LiveSessionHttpExceptionFilter } from './live-session-http-exception.filter';
import {
  CurrentLiveParticipant,
  ParticipantCredentialGuard,
} from './participant-auth';

/**
 * Reads of one room, per public IP. A living room is one IP, and each phone
 * still on the join form re-reads the room every 2s (`ROOM_POLL_MS` in
 * player-join-page.tsx): 12 phones, one per character, make 360 a minute. The
 * rest is for reloads. The key carries the code, so this was never what stops
 * someone guessing codes.
 */
export const RESOLVE_LIMIT_PER_MINUTE = 480;

/**
 * Joins into one room, per public IP. A full room is 12 phones on one Wi-Fi,
 * often in the same minute, and a refused join (a character or a side taken a
 * moment earlier) is tried again. At 10 the eleventh player of a living room
 * was turned away. The key carries the code, as above.
 */
export const JOIN_LIMIT_PER_MINUTE = 30;

/**
 * Returns to a seat, per player. Every phone that opens a mini room comes
 * through here on its way in, and a mobile network is one address: counted by
 * address, ten in a minute was the whole network's.
 */
export const RECONNECT_LIMIT_PER_MINUTE = 10;
/** The same per public IP: only a flood, not a crowd, gets here. */
export const RECONNECT_ADDRESS_LIMIT_PER_MINUTE = 600;

@ApiTags('live-game-session-join')
@UseFilters(LiveSessionHttpExceptionFilter)
@Controller('live-game-session-join')
export class LiveGameSessionJoinController {
  constructor(
    private readonly resolveJoinCode: ResolveJoinCode,
    private readonly joinSession: JoinLiveSession,
    private readonly limiter: PublicJoinRateLimiter,
  ) {}

  @Get(':joinCode')
  resolve(@Param('joinCode') joinCode: string, @Req() request: Request) {
    this.limiter.consume(
      `resolve:${request.ip}:${joinCode}`,
      RESOLVE_LIMIT_PER_MINUTE,
    );
    return this.resolveJoinCode.execute(joinCode);
  }

  @Post(':joinCode')
  join(
    @Param('joinCode') joinCode: string,
    @Body() body: JoinLiveSessionDto,
    @Req() request: Request,
  ) {
    this.limiter.consume(
      `join:${request.ip}:${joinCode}`,
      JOIN_LIMIT_PER_MINUTE,
    );
    return this.joinSession.execute({ joinCode, ...body });
  }
}

@ApiTags('live-game-participants')
@ApiBearerAuth()
@UseFilters(LiveSessionHttpExceptionFilter)
@UseGuards(ParticipantCredentialGuard)
@Controller('live-game-participants')
export class LiveGameParticipantsController {
  constructor(
    private readonly reconnectParticipant: ReconnectLiveParticipant,
    private readonly readiness: SetParticipantReadiness,
    private readonly ownTeam: ChooseOwnTeam,
    private readonly limiter: PublicJoinRateLimiter,
    private readonly followNext: FollowNextSession,
  ) {}

  /** Moves this player into the game the host opened after theirs. */
  @Post('follow-next')
  followNextSession(
    @CurrentLiveParticipant()
    participant: {
      actor: import('../application/live-session-actor').LiveSessionActor;
      credential: string;
    },
    @Req() request: Request,
  ) {
    this.limiter.consume(`follow-next:${request.ip}`, 30);
    return this.followNext.execute(participant.credential);
  }

  @Post('reconnect')
  reconnect(
    @CurrentLiveParticipant()
    participant: {
      actor: import('../application/live-session-actor').LiveSessionActor;
      credential: string;
    },
    @Req() request: Request,
  ) {
    this.limiter.consumeAll([
      {
        key: `reconnect:player:${participant.actor.actorId}`,
        maximum: RECONNECT_LIMIT_PER_MINUTE,
        windowMs: 60_000,
      },
      {
        key: `reconnect:${request.ip}`,
        maximum: RECONNECT_ADDRESS_LIMIT_PER_MINUTE,
        windowMs: 60_000,
      },
    ]);
    return this.reconnectParticipant.execute(participant.credential);
  }

  @Post(':participantId/ready')
  ready(
    @Param('participantId') participantId: string,
    @Body() body: LiveSessionMutationDto,
    @CurrentLiveParticipant()
    participant: {
      actor: import('../application/live-session-actor').LiveSessionActor;
    },
  ) {
    this.assertSameParticipant(participant.actor, participantId);
    return this.readiness.execute({
      actor: participant.actor,
      ready: true,
      ...body,
    });
  }

  /**
   * A player moving themselves between the two teams.
   *
   * Theirs to decide, not the host's: the room works because people sort
   * themselves out. The domain allows it only before the match starts, so this
   * cannot become a way to change sides mid-game.
   */
  @Post(':participantId/team')
  chooseTeam(
    @Param('participantId') participantId: string,
    @Body() body: ChooseOwnTeamDto,
    @CurrentLiveParticipant()
    participant: {
      actor: import('../application/live-session-actor').LiveSessionActor;
    },
  ) {
    this.assertSameParticipant(participant.actor, participantId);
    return this.ownTeam.execute({ actor: participant.actor, ...body });
  }

  @Post(':participantId/not-ready')
  notReady(
    @Param('participantId') participantId: string,
    @Body() body: LiveSessionMutationDto,
    @CurrentLiveParticipant()
    participant: {
      actor: import('../application/live-session-actor').LiveSessionActor;
    },
  ) {
    this.assertSameParticipant(participant.actor, participantId);
    return this.readiness.execute({
      actor: participant.actor,
      ready: false,
      ...body,
    });
  }

  private assertSameParticipant(
    actor: import('../application/live-session-actor').LiveSessionActor,
    participantId: string,
  ): void {
    if (actor.kind !== 'participant' || actor.participantId !== participantId) {
      throw new LiveSessionForbiddenError();
    }
  }
}
