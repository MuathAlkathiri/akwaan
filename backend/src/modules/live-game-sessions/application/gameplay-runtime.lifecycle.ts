import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  GameplayRuntimeNotFoundError,
  LiveSessionDomainError,
  LiveSessionForbiddenError,
  LiveSessionNotFoundError,
} from '../domain/live-session.errors';
import {
  GameplayRuntimeCommand,
  GameplayRuntimeExecutor,
} from './gameplay-runtime.executor';
import {
  findEligibleTeamParticipant,
  isEligibleTeamParticipant,
  type TeamParticipantEligibilityCandidate,
} from '../domain/team-participant-eligibility';
import {
  GAMEPLAY_TRANSACTION_UNIT_OF_WORK,
  GameplayTransactionUnitOfWork,
} from './gameplay-transaction.unit-of-work';
import { LIVE_SESSION_CLOCK, LiveSessionClock } from './live-session-clock';
import { GameplayObserverRegistry } from './gameplay-observer.registry';
import {
  LIVE_SESSION_TRANSITION_PUBLISHER,
  LiveSessionTransitionPublisher,
} from './live-session-transition.publisher';
import {
  GAMEPLAY_DEADLINE_SYNCHRONIZER,
  GameplayDeadlineSynchronizer,
} from './gameplay-deadline.port';
import { applyGameplaySessionEffects } from './gameplay-session-effects';
import {
  PresentationSurfaceCapability,
  PresentationSurfaceRequirement,
} from '../domain/gameplay-mode.plugin';
import { LiveSessionActor } from './live-session-actor';
import { LiveGameSession } from '../domain/live-game-session';

export function resolveGameplayRoundParticipant<
  T extends TeamParticipantEligibilityCandidate,
>(
  participants: readonly T[],
  input: {
    teamId: string;
    modeKey: string;
    explicitParticipantId?: string;
  },
): T | undefined {
  if (input.explicitParticipantId) {
    const explicit = participants.find(
      (candidate) => candidate.id === input.explicitParticipantId,
    );
    return explicit &&
      isEligibleTeamParticipant(explicit, {
        teamId: input.teamId,
        requiresConnectedPresence: input.modeKey === 'bomb',
      })
      ? explicit
      : undefined;
  }
  return findEligibleTeamParticipant(participants, {
    teamId: input.teamId,
    requiresConnectedPresence: true,
    // This fallback is the legacy readiness-driven selection path. Unified
    // Match Bomb supplies an explicit representative selected by preflight.
    requiresReady: true,
  });
}

@Injectable()
export class StartGameplayRuntime {
  constructor(private readonly executor: GameplayRuntimeExecutor) {}
  execute(command: GameplayRuntimeCommand) {
    return this.executor.execute(
      'live-session:runtime-changed',
      command,
      (session) => this.executor.assertController(session, command.actor),
      (session, runtime, now) => {
        if (session.serialize().status !== 'active') {
          throw new LiveSessionDomainError(
            'SESSION_NOT_ACTIVE',
            'Live session must remain active',
          );
        }
        runtime.start(command.commandId, command.actor.actorId, now);
      },
    );
  }
}

@Injectable()
export class CreateGameplayRound {
  constructor(private readonly executor: GameplayRuntimeExecutor) {}
  execute(
    command: GameplayRuntimeCommand & {
      activeTeamId?: string;
      activeParticipantId?: string;
    },
  ) {
    return this.executor.execute(
      'live-session:round-created',
      command,
      (session) => this.executor.assertController(session, command.actor),
      (session, runtime, now) => {
        const state = session.serialize();
        if (state.status !== 'active') {
          throw new LiveSessionDomainError(
            'SESSION_NOT_ACTIVE',
            'Live session must be active',
          );
        }
        if (
          command.activeTeamId &&
          !state.teams.some(
            (team) => team.id === command.activeTeamId && team.active,
          )
        ) {
          throw new LiveSessionDomainError(
            'UNKNOWN_TEAM',
            'Active team does not belong to this session',
          );
        }
        const activeTeamId =
          command.activeTeamId ?? state.activeTeamId ?? state.teams[0]?.id;
        const resolvedParticipant = resolveGameplayRoundParticipant(
          state.participants,
          {
            teamId: activeTeamId ?? '',
            modeKey: runtime.modeKey,
            ...(command.activeParticipantId
              ? { explicitParticipantId: command.activeParticipantId }
              : {}),
          },
        );
        if (command.activeParticipantId) {
          if (!resolvedParticipant) {
            throw new LiveSessionDomainError(
              'INVALID_ACTIVE_PARTICIPANT',
              'Active participant is not eligible for this round',
            );
          }
        }
        const activeParticipantId =
          command.activeParticipantId ?? resolvedParticipant?.id;
        if (runtime.modeKey === 'bomb' && !activeParticipantId) {
          throw new LiveSessionDomainError(
            'BOMB_REPRESENTATIVE_REQUIRED',
            'The active Bomb team requires a connected ready representative',
          );
        }
        runtime.createRound(
          {
            commandId: command.commandId,
            actorId: command.actor.actorId,
            activeTeamId,
            activeParticipantId,
          },
          now,
        );
      },
    );
  }
}

abstract class RoundMutation {
  constructor(protected readonly executor: GameplayRuntimeExecutor) {}

  protected run(
    event: string,
    command: GameplayRuntimeCommand & { roundId: string },
    mutate: (
      runtime: Parameters<Parameters<GameplayRuntimeExecutor['execute']>[3]>[1],
      now: Date,
    ) => void,
  ) {
    return this.executor.execute(
      event,
      command,
      (session) => this.executor.assertController(session, command.actor),
      (_session, runtime, now) => mutate(runtime, now),
    );
  }
}

@Injectable()
export class StartGameplayRound extends RoundMutation {
  constructor(executor: GameplayRuntimeExecutor) {
    super(executor);
  }
  execute(command: GameplayRuntimeCommand & { roundId: string }) {
    return this.run('live-session:round-started', command, (runtime, now) =>
      runtime.startRound(
        command.roundId,
        command.commandId,
        command.actor.actorId,
        now,
      ),
    );
  }
}

@Injectable()
export class PauseGameplayRound extends RoundMutation {
  constructor(executor: GameplayRuntimeExecutor) {
    super(executor);
  }
  execute(command: GameplayRuntimeCommand & { roundId: string }) {
    return this.run('live-session:round-paused', command, (runtime, now) =>
      runtime.pauseRound(
        command.roundId,
        command.commandId,
        command.actor.actorId,
        now,
      ),
    );
  }
}

@Injectable()
export class ResumeGameplayRound extends RoundMutation {
  constructor(executor: GameplayRuntimeExecutor) {
    super(executor);
  }
  execute(command: GameplayRuntimeCommand & { roundId: string }) {
    return this.run('live-session:round-resumed', command, (runtime, now) =>
      runtime.resumeRound(
        command.roundId,
        command.commandId,
        command.actor.actorId,
        now,
      ),
    );
  }
}

@Injectable()
export class CompleteGameplayRound extends RoundMutation {
  constructor(executor: GameplayRuntimeExecutor) {
    super(executor);
  }
  execute(
    command: GameplayRuntimeCommand & { roundId: string; reason: string },
  ) {
    return this.run('live-session:round-completed', command, (runtime, now) =>
      runtime.completeRound({
        roundId: command.roundId,
        commandId: command.commandId,
        actorId: command.actor.actorId,
        reason: command.reason,
        now,
      }),
    );
  }
}

@Injectable()
export class CancelGameplayRound extends RoundMutation {
  constructor(executor: GameplayRuntimeExecutor) {
    super(executor);
  }
  execute(command: GameplayRuntimeCommand & { roundId: string }) {
    return this.run('live-session:round-cancelled', command, (runtime, now) =>
      runtime.cancelRound(
        command.roundId,
        command.commandId,
        command.actor.actorId,
        now,
      ),
    );
  }
}

@Injectable()
export class CompleteGameplayRuntime {
  constructor(private readonly executor: GameplayRuntimeExecutor) {}
  execute(command: GameplayRuntimeCommand) {
    return this.executor.execute(
      'live-session:runtime-completed',
      command,
      (session) => this.executor.assertController(session, command.actor),
      (_session, runtime, now) =>
        runtime.complete(command.commandId, command.actor.actorId, now),
    );
  }
}

@Injectable()
export class CancelGameplayRuntime {
  constructor(private readonly executor: GameplayRuntimeExecutor) {}
  execute(command: GameplayRuntimeCommand) {
    return this.executor.execute(
      'live-session:runtime-cancelled',
      command,
      (session) => this.executor.assertController(session, command.actor),
      (_session, runtime, now) =>
        runtime.cancel(command.commandId, command.actor.actorId, now),
    );
  }
}

/**
 * Puts the challenge aside while the room goes back to the board. Nothing ends:
 * the Match keeps the position, and {@link ResumeSuspendedGameplayRuntime}
 * picks it up exactly where it was.
 */
@Injectable()
export class SuspendGameplayRuntime {
  constructor(private readonly executor: GameplayRuntimeExecutor) {}
  execute(command: GameplayRuntimeCommand) {
    return this.executor.execute(
      'live-session:runtime-suspended',
      command,
      (session) => this.executor.assertController(session, command.actor),
      (_session, runtime, now) =>
        runtime.suspend(command.commandId, command.actor.actorId, now),
    );
  }
}

@Injectable()
export class ResumeSuspendedGameplayRuntime {
  constructor(private readonly executor: GameplayRuntimeExecutor) {}
  execute(command: GameplayRuntimeCommand) {
    return this.executor.execute(
      'live-session:runtime-resumed',
      command,
      (session) => this.executor.assertController(session, command.actor),
      (_session, runtime, now) =>
        runtime.resumeFromSuspension(
          command.commandId,
          command.actor.actorId,
          now,
        ),
    );
  }
}

/**
 * Fair-start: a required presentation surface tells the server it has adopted this
 * exact runtime/revision and can present the gameplay. The server then performs the
 * one-time gameplay activation (re-anchoring the mechanic's deadline to *now*), so
 * no playable time was consumed while the client was cold-starting.
 *
 * Authorization is server-derived: only the session controller (the shared screen)
 * or an actionable team-player participant qualifies — never an observer or a
 * non-member. CAS + command-id idempotency (in the executor) make activation
 * commit at most once and make a stale/duplicate acknowledgement a safe no-op.
 */
@Injectable()
export class PresentationReady {
  private readonly logger = new Logger(PresentationReady.name);

  constructor(
    private readonly executor: GameplayRuntimeExecutor,
    @Inject(GAMEPLAY_TRANSACTION_UNIT_OF_WORK)
    private readonly unitOfWork: GameplayTransactionUnitOfWork,
    @Inject(LIVE_SESSION_CLOCK) private readonly clock: LiveSessionClock,
    private readonly observers: GameplayObserverRegistry,
    @Inject(LIVE_SESSION_TRANSITION_PUBLISHER)
    private readonly publisher: LiveSessionTransitionPublisher,
    @Inject(GAMEPLAY_DEADLINE_SYNCHRONIZER)
    private readonly deadlines: GameplayDeadlineSynchronizer,
  ) {}

  async execute(command: GameplayRuntimeCommand) {
    if (
      command.forcePresentationActivation ||
      command.presentationOutcome === 'readiness-timeout'
    ) {
      throw new LiveSessionForbiddenError();
    }
    return this.executeWithDeadlineValidation(command);
  }

  /** Server-only scheduler entry point; deadline is rechecked within the transaction. */
  async executeDeadline(command: GameplayRuntimeCommand, deadlineKey: string) {
    if (typeof deadlineKey !== 'string' || deadlineKey.length === 0) {
      throw new LiveSessionForbiddenError();
    }
    return this.executeWithDeadlineValidation(command, deadlineKey);
  }

  private async executeWithDeadlineValidation(
    command: GameplayRuntimeCommand,
    deadlineKey?: string,
  ) {
    let now = this.clock.now();
    const result = await this.unitOfWork.execute(async (context) => {
      const session = await context.findSession(command.sessionId);
      if (!session) throw new LiveSessionNotFoundError(command.sessionId);
      const runtime = await context.findRuntime(command.sessionId);
      if (!runtime) throw new GameplayRuntimeNotFoundError(command.sessionId);
      now = this.clock.now();
      // Somebody may have left, or come back, since the challenge opened.
      runtime.waitForPhones(session.phonesToWaitFor().map(({ id }) => id));
      if (
        command.actor.kind === 'participant' &&
        command.actor.sessionId !== command.sessionId
      ) {
        throw new LiveSessionForbiddenError();
      }
      const actor = command.actor;
      const isController =
        actor.kind === 'user' && session.controllerActorId === actor.actorId;
      const isTeamPlayer =
        actor.kind === 'participant' && actor.role === 'team-player';
      if (!isController && !isTeamPlayer) {
        throw new LiveSessionDomainError(
          'PRESENTATION_SURFACE_INVALID',
          'Only the shared screen or an actionable participant can activate the challenge',
        );
      }
      if (deadlineKey !== undefined) {
        if (
          !isController ||
          (command.forcePresentationActivation
            ? command.presentationOutcome !== undefined &&
              command.presentationOutcome !== 'ready'
            : command.presentationOutcome !== 'readiness-timeout')
        ) {
          throw new LiveSessionForbiddenError();
        }
        if (!this.deadlines.assertPresentationDeadline)
          throw new LiveSessionForbiddenError();
        this.deadlines.assertPresentationDeadline(
          session,
          runtime,
          now,
          deadlineKey,
          command.presentationGeneration,
          command.forcePresentationActivation ? 'activate' : 'fail',
        );
      }
      if (runtime.isDuplicate(command.commandId)) {
        this.logger.log({
          event: 'duplicate_gameplay_command_ignored',
          sessionId: command.sessionId,
          runtimeId: runtime.id,
          commandId: command.commandId,
          actorId: command.actor.actorId,
          revision: runtime.revision,
        });
        return {
          session,
          runtime,
          previousRuntimeRevision: runtime.revision,
          sessionChanged: false,
          runtimeChanged: false,
        };
      }
      session.assertRevision(command.expectedSessionRevision);
      runtime.assertRevision(command.expectedRuntimeRevision);
      const previousSessionRevision = session.revision;
      const previousRuntimeRevision = runtime.revision;

      const outcome = command.presentationOutcome ?? 'ready';

      // A runtime that is gone can neither be failed nor retried, exactly as it
      // can no longer be activated. All three are writes to a challenge that
      // has already ended — an abort while the room was waiting on a clip is
      // the case this covers.
      if (outcome !== 'ready' && runtime.isTerminal) {
        throw new LiveSessionDomainError(
          'PRESENTATION_SURFACE_INVALID',
          'The challenge is no longer active',
        );
      }

      // Generation scoping applies to every outcome, not just readiness. A
      // failure or a retry carrying a generation the server has already moved
      // past is a report about a barrier that no longer exists, and letting it
      // through would let a stale screen fail the item that replaced the one it
      // was actually looking at.
      if (outcome !== 'ready') {
        const scoped = runtime.currentPresentationCheckpoint();
        if (scoped && command.presentationGeneration !== scoped.generation) {
          throw new LiveSessionDomainError(
            'STALE_PRESENTATION_GENERATION',
            'Presentation generation is not current',
          );
        }
      }

      // A host clearing a failure so the surfaces can try again.
      //
      // Reopening is a *new generation* wherever one exists: readiness recorded
      // against the generation that failed must not be allowed to satisfy the
      // retry on its own, or the screen that could not play the clip would be
      // counted as ready for the clip it still cannot play.
      if (outcome === 'retry') {
        if (!isController) {
          throw new LiveSessionDomainError(
            'PRESENTATION_SURFACE_INVALID',
            'Only the session host can retry a failed presentation',
          );
        }
        const cleared = runtime.clearPresentationFailure(
          command.commandId,
          actor.actorId,
          now,
        );
        if (cleared && runtime.currentPresentationCheckpoint()) {
          runtime.prepareNextPresentation(
            `${command.commandId}:retry`,
            actor.actorId,
            now,
          );
        }
        await context.saveRuntime(runtime, previousRuntimeRevision);
        return {
          session,
          runtime,
          previousRuntimeRevision,
          sessionChanged: false,
          runtimeChanged: cleared,
        };
      }

      // A surface reporting that it *cannot* present.
      //
      // The barrier stays up and nothing activates, so the gameplay clock never
      // starts. Only the shared screen can say this: it is the only surface
      // that plays the clip, and a phone's local trouble is not the room's.
      if (outcome !== 'ready') {
        const failing = runtime.requiredPresentationSurfaces();
        const capability = failing?.length
          ? this.resolveSurfaceCapability(actor, isController, failing, session)
          : 'shared';
        if (capability !== 'shared') {
          throw new LiveSessionDomainError(
            'PRESENTATION_SURFACE_INVALID',
            'Only the shared screen can report a presentation failure',
          );
        }
        // An already-activated generation cannot be un-started. The room is
        // playing; a late failure report is noise, not a reason to stop a
        // question whose clock is already running.
        const current = runtime.currentPresentationCheckpoint();
        if (
          (current && current.status === 'activated') ||
          (!current && runtime.serialize().presentationActivatedAt)
        ) {
          return {
            session,
            runtime,
            previousRuntimeRevision,
            sessionChanged: false,
            runtimeChanged: false,
          };
        }
        runtime.recordPresentationFailure({
          reason: outcome,
          capability: 'shared',
          commandId: command.commandId,
          actorId: actor.actorId,
          now,
        });
        await context.saveRuntime(runtime, previousRuntimeRevision);
        return {
          session,
          runtime,
          previousRuntimeRevision,
          sessionChanged: false,
          runtimeChanged: true,
        };
      }

      // A readiness acknowledgement while a failure stands clears nothing by
      // itself — but it does mean the surface recovered, so the stale failure
      // must not keep the room looking at an error for a barrier that is now
      // satisfiable. (A retry opens a new generation; this covers the simpler
      // case of the same surface succeeding on a later attempt.)
      if (runtime.presentationFailure()) {
        runtime.clearPresentationFailure(
          `${command.commandId}:recovered`,
          actor.actorId,
          now,
        );
      }

      // Recurring contract: once a recurring presentation has been prepared, every
      // acknowledgement is generation-scoped. The client echoes the generation the
      // server projected; a stale or future generation, or a missing one, is
      // refused. Required surfaces are rederived from current state, readiness is
      // held on the recurring checkpoint, and the final ack activates that exact
      // generation once — never touching the immutable INITIAL activation. Recurring
      // deadline/exposure re-anchoring is deferred to A3, so no session effects are
      // applied and no deadline is synchronised here.
      const checkpoint = runtime.currentPresentationCheckpoint();
      // A recurring generation remains in the runtime after activation. If a
      // participant reconnects during the live puzzle, its projection carries
      // a generation-less reconnect surface; handle that acknowledgement via
      // the active-surface bookkeeping below instead of rejecting it as a
      // missing recurring generation.
      const reconnectingActiveSurface =
        checkpoint?.status === 'activated' &&
        command.presentationGeneration === undefined;
      if (checkpoint && !reconnectingActiveSurface) {
        let recurringSessionChanged = false;
        if (command.presentationGeneration === undefined) {
          throw new LiveSessionDomainError(
            'PRESENTATION_GENERATION_REQUIRED',
            'This runtime requires a recurring presentation generation',
          );
        }
        if (command.presentationGeneration !== checkpoint.generation) {
          throw new LiveSessionDomainError(
            'STALE_PRESENTATION_GENERATION',
            'Presentation generation is not current',
          );
        }
        if (checkpoint.status === 'activated') {
          // Idempotent: this generation already activated (a duplicate or a
          // retry that lost the concurrent race). No mutation, safe snapshot.
          return {
            session,
            runtime,
            previousRuntimeRevision,
            sessionChanged: false,
            runtimeChanged: false,
          };
        }
        if (runtime.isTerminal) {
          // An aborted/completed runtime can never activate a presentation. CAS
          // already blocks a final ack that raced an abort; this refuses the case
          // where the readiness arrives after the challenge is already gone.
          throw new LiveSessionDomainError(
            'PRESENTATION_SURFACE_INVALID',
            'The challenge is no longer active',
          );
        }
        // A forced activation has no acking connection to derive a capability
        // from, so it deliberately resolves to the single-surface branch below
        // and activates this generation directly. Everything before this point
        // still applies: the generation must be current, the runtime must not be
        // terminal, and an already-activated generation is still a no-op.
        const requiredRecurring = command.forcePresentationActivation
          ? undefined
          : runtime.requiredPresentationSurfaces();
        if (requiredRecurring && requiredRecurring.length > 0) {
          if (!command.connectionId) {
            throw new LiveSessionDomainError(
              'PRESENTATION_SURFACE_INVALID',
              'A multi-surface acknowledgement must come over a socket connection',
            );
          }
          const capability = this.resolveSurfaceCapability(
            actor,
            isController,
            requiredRecurring,
            session,
          );
          if (!capability) {
            throw new LiveSessionDomainError(
              'PRESENTATION_SURFACE_INVALID',
              'This connection is not an acknowledged required surface',
            );
          }
          runtime.recordCurrentPresentationReady({
            generation: checkpoint.generation,
            capability,
            connectionId: command.connectionId,
            participantId:
              actor.kind === 'participant' ? actor.participantId : undefined,
            commandId: command.commandId,
            actorId: actor.actorId,
            now,
          });
          if (runtime.areAllRequiredSurfacesReadyForCurrentPresentation()) {
            const effects = runtime.activateCurrentPresentation(
              checkpoint.generation,
              command.commandId,
              actor.actorId,
              now,
            );
            recurringSessionChanged = applyGameplaySessionEffects(
              effects,
              session,
              now,
            );
          }
        } else {
          // Single-surface recurring: any valid controller/actionable ack
          // activates this generation immediately.
          const effects = runtime.activateCurrentPresentation(
            checkpoint.generation,
            command.commandId,
            actor.actorId,
            now,
          );
          recurringSessionChanged = applyGameplaySessionEffects(
            effects,
            session,
            now,
          );
        }
        // Content exposure for this generation is recorded post-commit by the
        // same match-reconciliation seam the initial activation uses (the
        // presented-content gate is lifted once the generation is activated);
        // the deadline re-anchor commits with the runtime here.
        if (recurringSessionChanged) {
          session.completeCommand(command.commandId, now);
        }
        const runtimeChanged = runtime.revision !== previousRuntimeRevision;
        if (runtimeChanged) {
          await context.saveRuntime(runtime, previousRuntimeRevision);
        }
        if (recurringSessionChanged) {
          await context.saveSession(session, previousSessionRevision);
        }
        return {
          session,
          runtime,
          previousRuntimeRevision,
          sessionChanged: recurringSessionChanged,
          runtimeChanged,
        };
      }

      // Multi-surface contract: a mechanic that declares required surfaces holds
      // activation until every surface has acknowledged readiness. Each ack is
      // validated against the actor's current binding and recorded against the
      // exact server-observed connection id. The last ack triggers activation,
      // which re-anchors the deadline through the mechanic's own hook.
      const required =
        command.forcePresentationActivation && deadlineKey !== undefined
          ? undefined
          : runtime.requiredPresentationSurfaces();
      if (required && required.length > 0) {
        if (!command.connectionId) {
          throw new LiveSessionDomainError(
            'PRESENTATION_SURFACE_INVALID',
            'A multi-surface acknowledgement must come over a socket connection',
          );
        }
        const capability = this.resolveSurfaceCapability(
          actor,
          isController,
          required,
          session,
        );
        if (!capability) {
          throw new LiveSessionDomainError(
            'PRESENTATION_SURFACE_INVALID',
            'This connection is not an acknowledged required surface',
          );
        }
        runtime.recordSurfaceReady(
          capability,
          command.connectionId,
          command.commandId,
          actor.actorId,
          now,
          actor.kind === 'participant' ? actor.participantId : undefined,
        );
        let sessionChanged = false;
        if (runtime.areAllRequiredSurfacesReady()) {
          const effects = runtime.activatePresentation(
            command.commandId,
            actor.actorId,
            now,
          );
          sessionChanged = applyGameplaySessionEffects(effects, session, now);
        }
        if (sessionChanged) session.completeCommand(command.commandId, now);
        // An acknowledgement already given changes nothing, so there is
        // nothing to save and nobody to tell; the sender still gets its answer.
        const runtimeChanged = runtime.revision !== previousRuntimeRevision;
        if (runtimeChanged) {
          await context.saveRuntime(runtime, previousRuntimeRevision);
        }
        if (sessionChanged) {
          await context.saveSession(session, previousSessionRevision);
        }
        return {
          session,
          runtime,
          previousRuntimeRevision,
          sessionChanged,
          runtimeChanged,
        };
      }

      // Single-surface default: any controller or actionable team-player ack
      // activates immediately (Combo/Bomb/Closest/OneClue/Rakkibha and friends).
      const effects = runtime.activatePresentation(
        command.commandId,
        command.actor.actorId,
        now,
      );
      const sessionChanged = applyGameplaySessionEffects(effects, session, now);
      if (sessionChanged) session.completeCommand(command.commandId, now);
      const runtimeChanged = runtime.revision !== previousRuntimeRevision;
      if (runtimeChanged) {
        await context.saveRuntime(runtime, previousRuntimeRevision);
      }
      if (sessionChanged) {
        await context.saveSession(session, previousSessionRevision);
      }
      return {
        session,
        runtime,
        previousRuntimeRevision,
        sessionChanged,
        runtimeChanged,
      };
    });

    if (result.runtimeChanged) {
      await this.observers.notifyRuntimeMutated({
        sessionId: command.sessionId,
        runtimeId: result.runtime.id,
        runtimeState: result.runtime.serialize(),
      });
    }
    const snapshot = await this.observers.enrichSnapshot(
      this.executor.snapshot(
        result.session,
        result.runtime,
        command.actor,
        now,
      ),
      command.actor,
    );
    if (result.runtimeChanged) {
      this.publisher.publishEvent(
        command.sessionId,
        'live-session:presentation-activated',
        {
          runtimeId: result.runtime.id,
          runtimeRevision: result.runtime.revision,
          sessionRevision: result.session.revision,
        },
      );
      this.logger.log({
        event: 'live-session:presentation-activated',
        sessionId: command.sessionId,
        runtimeId: result.runtime.id,
        modeKey: result.runtime.modeKey,
        modeVersion: result.runtime.modeVersion,
        commandId: command.commandId,
        actorId: command.actor.actorId,
        previousRevision: result.previousRuntimeRevision,
        revision: result.runtime.revision,
        sessionRevision: result.session.revision,
        clientTimestamp: command.clientTimestamp,
      });
    }
    if (result.sessionChanged) {
      await this.synchronizeDeadlines(command.sessionId);
    }
    return snapshot;
  }

  /**
   * Which required surface, if any, the acknowledging actor is currently bound
   * to. Server-derived and checked against committed assignment state: the shared
   * surface belongs to the session controller (a user actor); the participant
   * surfaces belong to whichever participant the runtime currently assigns to
   * answering / decision (a participant actor). A spectator, an observer, or a
   * player who has been reassigned away is refused.
   */
  private resolveSurfaceCapability(
    actor: LiveSessionActor,
    isController: boolean,
    required: PresentationSurfaceRequirement[],
    session: LiveGameSession,
  ): PresentationSurfaceCapability | undefined {
    if (isController) {
      const surface = required.find(
        (candidate) => candidate.capability === 'shared',
      );
      return surface ? 'shared' : undefined;
    }
    if (actor.kind === 'participant') {
      const participant = session
        .serialize()
        .participants.find((candidate) => candidate.id === actor.participantId);
      const surface = required.find(
        (candidate) =>
          candidate.participantId === actor.participantId ||
          (candidate.participantId === undefined &&
            candidate.teamId !== undefined &&
            candidate.teamId === participant?.teamId),
      );
      return surface
        ? (surface.capability as PresentationSurfaceCapability)
        : undefined;
    }
    return undefined;
  }

  private async synchronizeDeadlines(sessionId: string): Promise<void> {
    try {
      await this.deadlines.synchronize(sessionId);
    } catch (error) {
      this.logger.error({
        event: 'gameplay_deadline_synchronization_failed',
        sessionId,
        message: error instanceof Error ? error.message : String(error),
      });
    }
  }
}
