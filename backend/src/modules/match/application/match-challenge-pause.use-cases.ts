import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  ResumeSuspendedGameplayRuntime,
  SuspendGameplayRuntime,
} from '../../live-game-sessions/application/gameplay-runtime.lifecycle';
import { LiveSessionActor } from '../../live-game-sessions/application/live-session-actor';
import { ReassignTeamActions } from '../../live-game-sessions/application/reassign-team-actions.use-case';
import {
  GAMEPLAY_RUNTIME_REPOSITORY,
  GameplayRuntimeRepository,
} from '../../live-game-sessions/domain/gameplay-runtime.repository';
import {
  LIVE_GAME_SESSION_REPOSITORY,
  LiveGameSessionRepository,
} from '../../live-game-sessions/domain/live-game-session.repository';
import { WorldChallengeSlotKey } from '../../world-content/domain/world-content.constants';
import { MatchStage } from '../domain/match.constants';
import { Match } from '../domain/match';
import {
  MatchDomainError,
  MatchForbiddenError,
  MatchNotFoundError,
} from '../domain/match.errors';
import {
  MATCH_REPOSITORY,
  MatchRepository,
} from '../persistence/match.repository';
import { ContentExposureService } from './content-exposure.service';
import { MATCH_CLOCK, MatchClock } from './match-clock';
import { MatchStopTraceRecorder } from './match-stop-trace.recorder';
import { MatchTransitionNotifier } from './match-transition.notifier';
import { MatchUseCases } from './match.use-cases';
import {
  resumeSessionClock,
  suspendSessionClock,
} from './session-clock-suspension';
import { releaseSessionTurnForBoardReturn } from './session-turn-release';

interface PauseCommand {
  sessionId: string;
  actorId: string;
  commandId: string;
  expectedMatchRevision: number;
}

interface ResumeCommand extends PauseCommand {
  occurrenceIndex: number;
  slotKey: WorldChallengeSlotKey;
}

/**
 * «العودة إلى اللوحة» pauses a challenge; reopening its position resumes it
 * (owner, 2026-12-21). It used to cancel: the slot went back to available, the
 * unseen questions were released, and reopening it drew a new set and started
 * over. Now the runtime is suspended with everything it holds — questions,
 * round, scores — and resumed exactly there.
 *
 * Order is what keeps the clocks honest. Pausing suspends the runtime first
 * (no deadline can arm from then on), then stops القنبلة's session clock, then
 * moves the Match to its board. Resuming moves the Match first (its
 * compare-and-set is what makes two presses resume once), restarts the session
 * clock, and resumes the runtime last, so the deadline it arms reads the clock
 * already running.
 */
@Injectable()
export class MatchChallengePauseUseCases {
  private readonly logger = new Logger(MatchChallengePauseUseCases.name);

  constructor(
    @Inject(MATCH_REPOSITORY) private readonly matches: MatchRepository,
    @Inject(LIVE_GAME_SESSION_REPOSITORY)
    private readonly sessions: LiveGameSessionRepository,
    @Inject(GAMEPLAY_RUNTIME_REPOSITORY)
    private readonly runtimes: GameplayRuntimeRepository,
    @Inject(MATCH_CLOCK) private readonly clock: MatchClock,
    private readonly suspendRuntime: SuspendGameplayRuntime,
    private readonly resumeRuntime: ResumeSuspendedGameplayRuntime,
    private readonly transitions: MatchTransitionNotifier,
    private readonly exposureLedger: ContentExposureService,
    private readonly matchUseCases: MatchUseCases,
    private readonly reassignments: ReassignTeamActions,
    private readonly stopTrace: MatchStopTraceRecorder,
  ) {}

  async pause(command: PauseCommand): Promise<Match> {
    const match = await this.load(command);
    if (match.isDuplicate(command.commandId)) return match;
    const current = match.currentChallenge;
    if (match.stage !== MatchStage.CHALLENGE || !current) {
      throw new MatchDomainError(
        'MATCH_STAGE_INVALID',
        `Only a challenge in play can be paused, not ${match.stage}`,
      );
    }
    const runtime = await this.runtimes.findBySessionId(command.sessionId);
    if (!runtime || runtime.id !== current.runtimeId) {
      throw new MatchDomainError(
        'MATCH_CHALLENGE_BINDING_INVALID',
        'The challenge in play is not the session runtime',
      );
    }
    if (runtime.isTerminal) {
      // It finished as the button was pressed; reconciliation owns that.
      return match;
    }
    const actor: LiveSessionActor = { kind: 'user', actorId: command.actorId };
    if (!runtime.isSuspended) {
      const session = await this.requireControlledSession(command);
      await this.suspendRuntime.execute({
        sessionId: command.sessionId,
        actor,
        commandId: `pause:${command.commandId}`,
        expectedSessionRevision: session.revision,
        expectedRuntimeRevision: runtime.revision,
      });
    }
    const now = this.clock.now();
    const captains = await this.captainsOf(command.sessionId).catch(
      () => undefined,
    );
    const sessionClock = await suspendSessionClock({
      sessions: this.sessions,
      sessionId: command.sessionId,
      now,
    }).catch((error: unknown) => {
      this.logger.error({
        event: 'session_clock_suspend_failed',
        sessionId: command.sessionId,
        message: error instanceof Error ? error.message : String(error),
      });
      return undefined;
    });
    const revision = match.revision;
    match.pauseChallenge({
      commandId: command.commandId,
      now,
      runtimeId: current.runtimeId,
      ...(sessionClock ? { sessionClock } : {}),
      ...(captains ? { captains } : {}),
    });
    try {
      await this.matches.save(match, revision);
    } catch (error) {
      // The Match is still in its challenge: give the room its clock back.
      await this.restart(command, sessionClock).catch(() => undefined);
      throw error;
    }
    this.transitions.publish(match, 'challenge-paused');
    this.stopTrace.onPaused(match);
    this.logger.log({
      event: 'match_challenge_paused',
      matchId: match.id,
      sessionId: command.sessionId,
      occurrenceIndex: current.occurrenceIndex,
      slotKey: current.slotKey,
      runtimeId: current.runtimeId,
    });
    return match;
  }

  async resume(command: ResumeCommand): Promise<Match> {
    const match = await this.load(command);
    await this.requireControlledSession(command);
    return this.resumeLoaded(match, command);
  }

  /** The picker's phone picking the paused position resumes it, as the board does. */
  async resumeFromPhone(input: {
    sessionId: string;
    actor: LiveSessionActor;
    commandId: string;
    expectedMatchRevision: number;
    occurrenceIndex: number;
    slotKey: WorldChallengeSlotKey;
  }): Promise<Match> {
    const { match, session } = await this.matchUseCases.loadForPicker(input);
    if (match.isDuplicate(input.commandId)) return match;
    this.matchUseCases.assertPicker(match, session.serialize(), input.actor);
    return this.resumeLoaded(match, {
      ...input,
      actorId: session.controllerActorId,
    });
  }

  /** Whether a pick names the position waiting on the board. */
  async isPausedPosition(input: {
    sessionId: string;
    occurrenceIndex: number;
    slotKey: WorldChallengeSlotKey;
  }): Promise<boolean> {
    const match = await this.matches.findActiveBySessionId(input.sessionId);
    return Boolean(match?.isPausedPosition(input));
  }

  private async resumeLoaded(
    match: Match,
    command: ResumeCommand,
  ): Promise<Match> {
    if (match.isDuplicate(command.commandId)) return match;
    const paused = match.pausedChallenge;
    if (!paused || !match.isPausedPosition(command)) {
      throw new MatchDomainError(
        'MATCH_CHALLENGE_NOT_PAUSED',
        `The ${command.slotKey} position has no paused challenge`,
      );
    }
    const runtime = await this.runtimes.findBySessionId(command.sessionId);
    const now = this.clock.now();
    const revision = match.revision;
    if (!runtime || runtime.id !== paused.runtimeId || runtime.isTerminal) {
      // Nothing left to resume — the runtime ended or was replaced while it
      // waited. The position is released as the old cancel did, so the room
      // can still play it rather than face a board that will never move.
      match.abortChallenge({
        commandId: command.commandId,
        now,
        runtimeId: paused.runtimeId,
      });
      await this.matches.save(match, revision);
      await this.exposureLedger.releaseUnseen(match.id).catch(() => 0);
      await releaseSessionTurnForBoardReturn({
        sessions: this.sessions,
        sessionId: command.sessionId,
        reason: 'challenge-aborted',
        now,
      }).catch(() => false);
      this.transitions.publish(match, 'challenge-aborted');
      this.logger.warn({
        event: 'match_paused_challenge_released',
        matchId: match.id,
        sessionId: command.sessionId,
        runtimeId: paused.runtimeId,
        runtimeStatus: runtime?.status ?? 'missing',
      });
      return match;
    }
    match.resumeChallenge({
      commandId: command.commandId,
      now,
      occurrenceIndex: command.occurrenceIndex,
      slotKey: command.slotKey,
    });
    await this.matches.save(match, revision);
    await this.restart(command, paused.sessionClock);
    await this.catchUpWithRoom(command.sessionId, paused.captains);
    this.transitions.publish(match, 'challenge-resumed');
    this.logger.log({
      event: 'match_challenge_resumed',
      matchId: match.id,
      sessionId: command.sessionId,
      occurrenceIndex: paused.occurrenceIndex,
      slotKey: paused.slotKey,
      runtimeId: paused.runtimeId,
      pausedMs: now.getTime() - paused.pausedAt.getTime(),
    });
    return match;
  }

  /**
   * Restarts the session clock, then the runtime. Retried once: a runtime
   * left suspended under a Match in its challenge would freeze the room.
   */
  private async restart(
    command: PauseCommand,
    sessionClock: { teamId: string; startsInMs: number } | undefined,
  ): Promise<void> {
    const now = this.clock.now();
    await resumeSessionClock({
      sessions: this.sessions,
      sessionId: command.sessionId,
      now,
      clock: sessionClock,
    }).catch((error: unknown) => {
      this.logger.error({
        event: 'session_clock_resume_failed',
        sessionId: command.sessionId,
        message: error instanceof Error ? error.message : String(error),
      });
    });
    for (let attempt = 1; ; attempt += 1) {
      const runtime = await this.runtimes.findBySessionId(command.sessionId);
      if (!runtime || !runtime.isSuspended) return;
      const session = await this.sessions.findById(command.sessionId);
      if (!session) return;
      try {
        await this.resumeRuntime.execute({
          sessionId: command.sessionId,
          actor: { kind: 'user', actorId: command.actorId },
          commandId: `resume:${command.commandId}:${attempt}`,
          expectedSessionRevision: session.revision,
          expectedRuntimeRevision: runtime.revision,
        });
        return;
      } catch (error) {
        if (attempt >= 2) throw error;
      }
    }
  }

  /**
   * Brings the resumed challenge up to date with what the room did meanwhile:
   * a captain the host changed on the board, then anyone holding an action who
   * left. Decided now rather than at each change, so several changes come out
   * as the last one, and against the phones that are here now.
   *
   * Contained: the challenge is already running again, and refusing the resume
   * over this would tell the host it had not.
   */
  private async catchUpWithRoom(
    sessionId: string,
    before: Record<string, string | null> | undefined,
  ): Promise<void> {
    try {
      const now = before ? await this.captainsOf(sessionId) : undefined;
      for (const [teamId, captainId] of Object.entries(now ?? {})) {
        if (captainId === (before?.[teamId] ?? null)) continue;
        await this.reassignments.retargetCaptain(
          sessionId,
          teamId,
          captainId ?? undefined,
        );
      }
      await this.reassignments.forSession(sessionId);
    } catch (error) {
      this.logger.error({
        event: 'resumed_challenge_catch_up_failed',
        sessionId,
        message: error instanceof Error ? error.message : String(error),
      });
    }
  }

  private async captainsOf(
    sessionId: string,
  ): Promise<Record<string, string | null> | undefined> {
    const session = await this.sessions.findById(sessionId);
    if (!session) return undefined;
    return Object.fromEntries(
      session
        .serialize()
        .teams.map((team) => [team.id, team.captainParticipantId ?? null]),
    );
  }

  private async load(command: PauseCommand): Promise<Match> {
    const match = await this.matches.findActiveBySessionId(command.sessionId);
    if (!match) throw new MatchNotFoundError();
    match.assertRevision(command.expectedMatchRevision);
    return match;
  }

  private async requireControlledSession(command: PauseCommand) {
    const session = await this.sessions.findById(command.sessionId);
    if (!session) throw new MatchNotFoundError();
    if (session.controllerActorId !== command.actorId) {
      throw new MatchForbiddenError();
    }
    return session;
  }
}
