import { Inject, Injectable, Logger } from '@nestjs/common';
import { MoveParticipantDuringMatch } from '../../live-game-sessions/application/live-participant.use-cases';
import { MatchNotFoundError } from '../domain/match.errors';
import {
  MATCH_REPOSITORY,
  MatchRepository,
} from '../persistence/match.repository';
import { MatchTransitionNotifier } from './match-transition.notifier';

/**
 * The host moves a player to the other team between challenges (owner,
 * 2026-12-30).
 *
 * "Between" is the board and the result screen. A preflight is not: it already
 * holds who may arm each team's Double, and القنبلة's holder, so the host goes
 * back to the board first. Points stay with the team.
 *
 * The Match is saved first: a challenge being prepared at that instant from the
 * old teams then loses its own compare-and-set. Everything that can refuse the
 * move is asked before that.
 */
@Injectable()
export class MoveMatchPlayer {
  private readonly logger = new Logger(MoveMatchPlayer.name);

  constructor(
    @Inject(MATCH_REPOSITORY) private readonly matches: MatchRepository,
    private readonly participants: MoveParticipantDuringMatch,
    private readonly transitions: MatchTransitionNotifier,
  ) {}

  async execute(command: {
    sessionId: string;
    actorId: string;
    participantId: string;
    teamId: string;
    commandId: string;
    expectedMatchRevision: number;
  }): Promise<void> {
    const match = await this.matches.findActiveBySessionId(command.sessionId);
    if (!match) throw new MatchNotFoundError();
    // Who is asking comes before what the Match is doing.
    const fromTeamId = await this.participants.check(command);
    if (match.isDuplicate(command.commandId)) return;
    match.assertRevision(command.expectedMatchRevision);
    match.assertBetweenChallenges();
    if (fromTeamId === command.teamId) return;
    const revision = match.revision;
    match.recordPlayerMove({ ...command, fromTeamId });
    await this.matches.save(match, revision);
    await this.participants.execute(command);
    this.transitions.publish(match, 'player-moved');
    this.logger.log({
      event: 'match_player_moved',
      matchId: match.id,
      sessionId: command.sessionId,
      participantId: command.participantId,
      fromTeamId,
      toTeamId: command.teamId,
      stage: match.stage,
    });
  }
}
