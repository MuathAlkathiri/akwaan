import {
  Body,
  Controller,
  Param,
  Post,
  UseFilters,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { GetLiveGameSession } from '../../live-game-sessions/application/get-live-game-session.use-case';
import { LiveSessionActor } from '../../live-game-sessions/application/live-session-actor';
import {
  CurrentLiveParticipant,
  ParticipantCredentialGuard,
} from '../../live-game-sessions/presentation/participant-auth';
import { LiveSessionHttpExceptionFilter } from '../../live-game-sessions/presentation/live-session-http-exception.filter';
import { RefusedCommandInterceptor } from '../../live-game-sessions/presentation/refused-command.interceptor';
import { MatchUseCases } from '../application/match.use-cases';
import { MatchChallengePauseUseCases } from '../application/match-challenge-pause.use-cases';
import { MatchCommandDto, SetMatchDoubleDto } from './match.dto';
import { PickUnifiedChallengeDto } from './unified-match.dto';

@ApiTags('match-participant')
@ApiBearerAuth()
@UseGuards(ParticipantCredentialGuard)
@UseFilters(LiveSessionHttpExceptionFilter)
@UseInterceptors(RefusedCommandInterceptor)
@Controller('live-game-sessions/:sessionId/match')
export class MatchParticipantController {
  constructor(
    private readonly matches: MatchUseCases,
    private readonly getSession: GetLiveGameSession,
    private readonly pauses: MatchChallengePauseUseCases,
  ) {}

  @Post('double')
  @ApiOperation({ summary: "Arm or cancel the assigned team's Match Double" })
  async setDouble(
    @Param('sessionId') sessionId: string,
    @Body() body: SetMatchDoubleDto,
    @CurrentLiveParticipant() participant: { actor: LiveSessionActor },
  ) {
    await this.matches.setTeamDouble({
      sessionId,
      actor: participant.actor,
      ...body,
    });
    return this.getSession.execute(sessionId, participant.actor);
  }

  /**
   * The picker chooses the next challenge from their phone: from the result
   * screen (which it leaves in the same step) or from the board, into the
   * position's preflight. Only the picker the snapshot names may.
   */
  @Post('unified/challenges/pick')
  @ApiOperation({ summary: 'Pick the next board position from the phone' })
  async pickChallenge(
    @Param('sessionId') sessionId: string,
    @Body() body: PickUnifiedChallengeDto,
    @CurrentLiveParticipant() participant: { actor: LiveSessionActor },
  ) {
    // The paused position is picked up where it was, not prepared again.
    const resume = await this.pauses.isPausedPosition({
      sessionId,
      occurrenceIndex: body.occurrenceIndex,
      slotKey: body.slotKey,
    });
    await (
      resume
        ? this.pauses.resumeFromPhone.bind(this.pauses)
        : this.matches.pickFromPhone.bind(this.matches)
    )({
      sessionId,
      actor: participant.actor,
      commandId: body.commandId,
      expectedMatchRevision: body.expectedMatchRevision,
      occurrenceIndex: body.occurrenceIndex,
      slotKey: body.slotKey,
    });
    return this.getSession.execute(sessionId, participant.actor);
  }

  /** The picker starts the prepared challenge, as the big screen's button does. */
  @Post('unified/challenges/start')
  @ApiOperation({ summary: 'Start the prepared challenge from the phone' })
  async startChallenge(
    @Param('sessionId') sessionId: string,
    @Body() body: MatchCommandDto,
    @CurrentLiveParticipant() participant: { actor: LiveSessionActor },
  ) {
    await this.matches.startFromPhone({
      sessionId,
      actor: participant.actor,
      commandId: body.commandId,
      expectedMatchRevision: body.expectedMatchRevision,
    });
    return this.getSession.execute(sessionId, participant.actor);
  }
}
