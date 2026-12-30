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
import {
  AuthenticatedUser,
  CurrentUser,
} from '../../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { GetLiveGameSession } from '../../live-game-sessions/application/get-live-game-session.use-case';
import { LiveGameSessionSnapshot } from '../../live-game-sessions/application/live-game-session.snapshot';
import { LiveSessionHttpExceptionFilter } from '../../live-game-sessions/presentation/live-session-http-exception.filter';
import { RefusedCommandInterceptor } from '../../live-game-sessions/presentation/refused-command.interceptor';
import { MatchUseCases } from '../application/match.use-cases';
import { MatchChallengePauseUseCases } from '../application/match-challenge-pause.use-cases';
import { MoveMatchPlayer } from '../application/move-match-player.use-case';
import { MatchCommandDto } from './match.dto';
import {
  AdjustMatchScoreDto,
  ArmBoardDoubleDto,
  ChangeOccurrenceScopesDto,
  CreateUnifiedMatchDto,
  LaunchUnifiedChallengeDto,
  MoveMatchPlayerDto,
  PickUnifiedChallengeDto,
  ReplayFinishedMatchDto,
} from './unified-match.dto';

/**
 * The production route that creates a fully configured Match.
 *
 * Deliberately its own controller, mounted only on the stable `/match` path.
 * Authentication and authorship follow the existing Match conventions — every
 * route is authenticated, and only the live session's controller may drive a
 * Match.
 */
@ApiTags('match')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@UseFilters(LiveSessionHttpExceptionFilter)
@UseInterceptors(RefusedCommandInterceptor)
@Controller('live-game-sessions/:sessionId/match')
export class UnifiedMatchController {
  constructor(
    private readonly matches: MatchUseCases,
    private readonly getSession: GetLiveGameSession,
    private readonly pauses: MatchChallengePauseUseCases,
    private readonly movePlayer: MoveMatchPlayer,
  ) {}

  /**
   * «العودة إلى اللوحة»: the challenge waits on the board, whole. Nothing is
   * cancelled, released or scored; reopening its position resumes it.
   */
  @Post('unified/challenges/pause')
  @ApiOperation({
    summary: 'Pause the challenge in play and return to the board',
  })
  async pauseChallenge(
    @Param('sessionId') sessionId: string,
    @Body() body: MatchCommandDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<LiveGameSessionSnapshot> {
    await this.pauses.pause({ sessionId, actorId: user.id, ...body });
    return this.getSession.execute(sessionId, user.id);
  }

  /** Reopens the paused position: same questions, same round, same scores. */
  @Post('unified/challenges/resume')
  @ApiOperation({ summary: 'Resume the paused challenge from its position' })
  async resumeChallenge(
    @Param('sessionId') sessionId: string,
    @Body() body: PickUnifiedChallengeDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<LiveGameSessionSnapshot> {
    await this.pauses.resume({
      sessionId,
      actorId: user.id,
      commandId: body.commandId,
      expectedMatchRevision: body.expectedMatchRevision,
      occurrenceIndex: body.occurrenceIndex,
      slotKey: body.slotKey,
    });
    return this.getSession.execute(sessionId, user.id);
  }

  /** The host moves a player to the other team, between challenges only. */
  @Post('unified/players/:participantId/team')
  @ApiOperation({
    summary: 'Move a player to the other team between challenges',
  })
  async moveMatchPlayer(
    @Param('sessionId') sessionId: string,
    @Param('participantId') participantId: string,
    @Body() body: MoveMatchPlayerDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<LiveGameSessionSnapshot> {
    await this.movePlayer.execute({
      sessionId,
      actorId: user.id,
      participantId,
      teamId: body.teamId,
      commandId: body.commandId,
      expectedMatchRevision: body.expectedMatchRevision,
    });
    return this.getSession.execute(sessionId, user.id);
  }

  /**
   * Creates the Match atomically. Either the whole configuration is valid and one
   * Match exists at its board with twelve playable positions, or nothing is
   * written at all.
   */
  @Post('unified')
  @ApiOperation({
    summary: 'Create a fully configured Match and open its board',
    description:
      'Validates three World occurrences with exactly four Scopes each, resolves the coin toss server-side, initialises all twelve board positions, and persists once. No world_selection or scope_selection command follows.',
  })
  async createUnified(
    @Param('sessionId') sessionId: string,
    @Body() body: CreateUnifiedMatchDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<LiveGameSessionSnapshot> {
    await this.matches.createUnified({
      sessionId,
      actorId: user.id,
      occurrences: body.occurrences.map((occurrence) => ({
        occurrenceIndex: occurrence.occurrenceIndex,
        worldId: occurrence.worldId,
        selectedScopeIds: occurrence.selectedScopeIds,
      })),
    });
    return this.getSession.execute(sessionId, user.id);
  }

  /**
   * Replaces one World's four Scopes before the room begins. Free, validated
   * as creation is, and refused for a replay or once anything is prepared.
   */
  @Post('unified/occurrences/scopes')
  @ApiOperation({
    summary: "Change one World's Scopes in the waiting room",
  })
  async changeOccurrenceScopes(
    @Param('sessionId') sessionId: string,
    @Body() body: ChangeOccurrenceScopesDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<LiveGameSessionSnapshot> {
    await this.matches.changeOccurrenceScopes({
      sessionId,
      actorId: user.id,
      commandId: body.commandId,
      expectedMatchRevision: body.expectedMatchRevision,
      occurrenceIndex: body.occurrenceIndex,
      selectedScopeIds: body.selectedScopeIds,
    });
    return this.getSession.execute(sessionId, user.id);
  }

  /**
   * Plays a finished Match again in this session: the same board and the same
   * questions in every position, as a new Match. Free, and only for the account
   * that played the finished one.
   */
  @Post('unified/replay')
  @ApiOperation({
    summary: 'Replay a finished Match with the same questions',
  })
  async replayFinished(
    @Param('sessionId') sessionId: string,
    @Body() body: ReplayFinishedMatchDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<LiveGameSessionSnapshot> {
    await this.matches.replayFinished({
      sessionId,
      actorId: user.id,
      sourceMatchId: body.sourceMatchId,
    });
    return this.getSession.execute(sessionId, user.id);
  }

  /**
   * Holds a board position and reports what it needs before it can start.
   *
   * No runtime is created and no content is drawn. For a phone-required mechanic
   * this is where the join code comes from, and the preflight stays on the snapshot
   * until it is launched or cancelled.
   */
  @Post('unified/challenges/prepare')
  @ApiOperation({
    summary: 'Prepare one board position without starting it',
    description:
      "Validates the position and selection authority, resolves the mechanic and whether it needs phones, reuses the session's join access when it does, and moves the Match to its preflight stage. Starts no runtime.",
  })
  async prepareUnifiedChallenge(
    @Param('sessionId') sessionId: string,
    @Body() body: LaunchUnifiedChallengeDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<LiveGameSessionSnapshot> {
    await this.matches.prepareUnifiedChallenge({
      sessionId,
      actorId: user.id,
      commandId: body.commandId,
      expectedMatchRevision: body.expectedMatchRevision,
      occurrenceIndex: body.occurrenceIndex,
      slotKey: body.slotKey,
      ...(body.selectingTeamId
        ? { selectingTeamId: body.selectingTeamId }
        : {}),
    });
    return this.getSession.execute(sessionId, user.id);
  }

  @Post('unified/double')
  @ApiOperation({
    summary: "Arm the selecting team's Double for its next challenge",
  })
  async armBoardDouble(
    @Param('sessionId') sessionId: string,
    @Body() body: ArmBoardDoubleDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<LiveGameSessionSnapshot> {
    await this.matches.armBoardDouble({ sessionId, actorId: user.id, ...body });
    return this.getSession.execute(sessionId, user.id);
  }

  @Post('unified/score')
  @ApiOperation({ summary: 'Apply a signed one-point scoreboard correction' })
  async adjustScore(
    @Param('sessionId') sessionId: string,
    @Body() body: AdjustMatchScoreDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<LiveGameSessionSnapshot> {
    await this.matches.adjustManualScore({
      sessionId,
      actorId: user.id,
      ...body,
    });
    return this.getSession.execute(sessionId, user.id);
  }

  @Post('unified/turn')
  @ApiOperation({ summary: 'Switch board selection to the other team' })
  async switchTurn(
    @Param('sessionId') sessionId: string,
    @Body() body: MatchCommandDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<LiveGameSessionSnapshot> {
    await this.matches.switchBoardTurn({
      sessionId,
      actorId: user.id,
      ...body,
    });
    return this.getSession.execute(sessionId, user.id);
  }

  /** Returns to the board. Consumes no content and changes no turn. */
  @Post('unified/challenges/cancel')
  @ApiOperation({ summary: 'Abandon a prepared board position' })
  async cancelUnifiedPreflight(
    @Param('sessionId') sessionId: string,
    @Body() body: MatchCommandDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<LiveGameSessionSnapshot> {
    await this.matches.cancelUnifiedPreflight({
      sessionId,
      actorId: user.id,
      ...body,
    });
    return this.getSession.execute(sessionId, user.id);
  }

  /**
   * Leaves the challenge result screen.
   *
   * The single, explicit transition out of `challenge_result`: back to the board,
   * or on to the end of the Match when the last position has been played. It
   * awards nothing — the points were imported when the result was recorded — so a
   * repeated press is safe and a replay is recognised by its command id.
   */
  @Post('unified/challenges/continue')
  @ApiOperation({
    summary: 'Return to the board from a challenge result',
    description:
      'Moves the Match from challenge_result to board, or to match_complete when every board position is finished. Never awards or recalculates a score.',
  })
  async continueFromChallengeResult(
    @Param('sessionId') sessionId: string,
    @Body() body: MatchCommandDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<LiveGameSessionSnapshot> {
    await this.matches.continueFromChallengeResult({
      sessionId,
      actorId: user.id,
      ...body,
    });
    return this.getSession.execute(sessionId, user.id);
  }

  /**
   * Launches one of the twelve board positions.
   *
   * Any available position of any occurrence, in any order. The server picks the
   * content: the request carries a position, a revision, and a command id, and
   * cannot name a ContentItem even if it wanted to.
   */
  @Post('unified/challenges/launch')
  @ApiOperation({
    summary: 'Launch one board position of a preconfigured Match',
    description:
      "Names a position by occurrenceIndex + slotKey. The server derives the World, the occurrence's Scope pool, the configured mechanic, how many ContentItems it needs, and which ones to play. Client-supplied ContentItem ids are not accepted.",
  })
  async launchUnifiedChallenge(
    @Param('sessionId') sessionId: string,
    @Body() body: LaunchUnifiedChallengeDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<LiveGameSessionSnapshot> {
    await this.matches.launchUnifiedChallenge({
      sessionId,
      actorId: user.id,
      commandId: body.commandId,
      expectedMatchRevision: body.expectedMatchRevision,
      occurrenceIndex: body.occurrenceIndex,
      slotKey: body.slotKey,
      ...(body.selectingTeamId
        ? { selectingTeamId: body.selectingTeamId }
        : {}),
    });
    return this.getSession.execute(sessionId, user.id);
  }
}
