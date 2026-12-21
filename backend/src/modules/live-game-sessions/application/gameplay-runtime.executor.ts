import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  GAMEPLAY_RUNTIME_REPOSITORY,
  GameplayRuntimeRepository,
} from '../domain/gameplay-runtime.repository';
import {
  LIVE_GAME_SESSION_REPOSITORY,
  LiveGameSessionRepository,
} from '../domain/live-game-session.repository';
import {
  GameplayRuntimeNotFoundError,
  LiveSessionDomainError,
  LiveSessionForbiddenError,
  LiveSessionNotFoundError,
} from '../domain/live-session.errors';
import { GameplayRuntime } from '../domain/gameplay-runtime';
import type { PresentationFailureReason } from '../domain/gameplay-mode.plugin';
import { LiveGameSession } from '../domain/live-game-session';
import { LIVE_SESSION_CLOCK, LiveSessionClock } from './live-session-clock';
import { GameplayRuntimeSnapshotMapper } from './gameplay-runtime.snapshot';
import {
  LiveGameSessionSnapshot,
  LiveGameSessionSnapshotMapper,
} from './live-game-session.snapshot';
import { LiveSessionActor, actorSnapshotId } from './live-session-actor';
import {
  LIVE_SESSION_TRANSITION_PUBLISHER,
  LiveSessionTransitionPublisher,
} from './live-session-transition.publisher';
import { GameplayObserverRegistry } from './gameplay-observer.registry';

export interface GameplayRuntimeCommand {
  sessionId: string;
  actor: LiveSessionActor;
  commandId: string;
  expectedRuntimeRevision: number;
  expectedSessionRevision: number;
  clientTimestamp?: string;
  /**
   * The server-observed transport connection id that issued a presentation
   * acknowledgement over a socket. Only required for the multi-surface contract
   * (a mechanic declaring `requiredPresentationSurfaces`): the surface is bound
   * to the exact acking connection so a disconnect can withdraw it.
   */
  connectionId?: string;
  /**
   * The server-issued recurring presentation generation this acknowledgement is
   * for. The client echoes the generation the server projected; it never creates
   * or advances one. Required only when the runtime has a recurring presentation
   * checkpoint (a legacy/initial acknowledgement omits it and is unaffected).
   */
  presentationGeneration?: number;
  /**
   * Server-initiated activation of a prepared presentation whose surfaces never
   * acknowledged in time.
   *
   * Set only by the deadline scheduler, never by a client: the socket DTOs do
   * not carry it. It skips the surface-capability check (there is no acking
   * connection to bind) and activates the named generation directly, which is
   * what keeps an unacknowledged barrier from freezing the challenge for ever.
   * It never *shortens* a window — activation re-anchors the deadline to the
   * activation instant exactly as a real acknowledgement would.
   */
  forcePresentationActivation?: boolean;
  /**
   * What this acknowledgement is actually saying.
   *
   * `ready` (the default, and what every existing caller means) is "this
   * surface can present". `media-unavailable` and `autoplay-blocked` are the
   * shared screen saying it *cannot* — which must not release the barrier,
   * because the gameplay clock starts at activation and a question nobody can
   * hear should not have one running. `retry` is the host clearing a recorded
   * failure and reopening the barrier.
   */
  presentationOutcome?: 'ready' | PresentationFailureReason | 'retry';
}

const EVENTS_ALLOWED_WHILE_SUSPENDED = new Set([
  'live-session:runtime-suspended',
  'live-session:runtime-resumed',
  'live-session:runtime-cancelled',
]);

@Injectable()
export class GameplayRuntimeExecutor {
  private readonly logger = new Logger(GameplayRuntimeExecutor.name);

  constructor(
    @Inject(GAMEPLAY_RUNTIME_REPOSITORY)
    private readonly runtimes: GameplayRuntimeRepository,
    @Inject(LIVE_GAME_SESSION_REPOSITORY)
    private readonly sessions: LiveGameSessionRepository,
    @Inject(LIVE_SESSION_CLOCK) private readonly clock: LiveSessionClock,
    private readonly sessionSnapshots: LiveGameSessionSnapshotMapper,
    private readonly gameplaySnapshots: GameplayRuntimeSnapshotMapper,
    @Inject(LIVE_SESSION_TRANSITION_PUBLISHER)
    private readonly publisher: LiveSessionTransitionPublisher,
    private readonly observers: GameplayObserverRegistry,
  ) {}

  async execute(
    event: string,
    command: GameplayRuntimeCommand,
    authorize: (session: LiveGameSession, runtime: GameplayRuntime) => void,
    mutate: (
      session: LiveGameSession,
      runtime: GameplayRuntime,
      now: Date,
    ) => void,
  ): Promise<LiveGameSessionSnapshot> {
    const session = await this.sessions.findById(command.sessionId);
    if (!session) throw new LiveSessionNotFoundError(command.sessionId);
    const runtime = await this.runtimes.findBySessionId(command.sessionId);
    if (!runtime) throw new GameplayRuntimeNotFoundError(command.sessionId);
    this.assertActorSession(command.actor, command.sessionId);
    authorize(session, runtime);
    const now = this.clock.now();
    if (runtime.isDuplicate(command.commandId)) {
      this.logger.log({
        event: 'duplicate_gameplay_command_ignored',
        sessionId: command.sessionId,
        runtimeId: runtime.id,
        commandId: command.commandId,
        actorId: command.actor.actorId,
        revision: runtime.revision,
      });
      return this.observers.enrichSnapshot(
        this.snapshot(session, runtime, command.actor, now),
        command.actor,
      );
    }
    session.assertRevision(command.expectedSessionRevision);
    runtime.assertRevision(command.expectedRuntimeRevision);
    // A challenge paused on the board plays nothing until it is resumed. The
    // runtime refuses too; refusing here first keeps it from being touched.
    if (runtime.isSuspended && !EVENTS_ALLOWED_WHILE_SUSPENDED.has(event)) {
      throw new LiveSessionDomainError(
        'GAMEPLAY_RUNTIME_SUSPENDED',
        'This challenge is paused on the board; resume it first',
      );
    }
    const previousRevision = runtime.revision;
    mutate(session, runtime, now);
    await this.runtimes.save(runtime, previousRevision);
    // Layers above the session (the Match) reconcile terminal runtimes here, so
    // the projection they add below already reflects this mutation.
    await this.observers.notifyRuntimeMutated({
      sessionId: command.sessionId,
      runtimeId: runtime.id,
      runtimeState: runtime.serialize(),
    });
    const snapshot = await this.observers.enrichSnapshot(
      this.snapshot(session, runtime, command.actor, now),
      command.actor,
    );
    this.publisher.publishEvent(command.sessionId, event, {
      runtimeId: runtime.id,
      runtimeRevision: runtime.revision,
      sessionRevision: session.revision,
    });
    this.logger.log({
      event,
      sessionId: command.sessionId,
      runtimeId: runtime.id,
      modeKey: runtime.modeKey,
      modeVersion: runtime.modeVersion,
      commandId: command.commandId,
      actorId: command.actor.actorId,
      previousRevision,
      revision: runtime.revision,
      sessionRevision: session.revision,
      clientTimestamp: command.clientTimestamp,
    });
    return snapshot;
  }

  snapshot(
    session: LiveGameSession,
    runtime: GameplayRuntime,
    actor: LiveSessionActor,
    now = this.clock.now(),
  ): LiveGameSessionSnapshot {
    const snapshot = this.sessionSnapshots.toSnapshot(
      session,
      actorSnapshotId(actor),
      now,
    );
    snapshot.availableActions = snapshot.availableActions.filter(
      (action) => action !== 'runtime:create',
    );
    snapshot.gameplay = this.gameplaySnapshots.toSnapshot(
      runtime,
      session,
      actor,
      now,
    );
    return snapshot;
  }

  assertController(session: LiveGameSession, actor: LiveSessionActor): void {
    if (actor.kind !== 'user' || session.controllerActorId !== actor.actorId) {
      throw new LiveSessionForbiddenError();
    }
  }

  private assertActorSession(actor: LiveSessionActor, sessionId: string): void {
    if (actor.kind === 'participant' && actor.sessionId !== sessionId) {
      throw new LiveSessionForbiddenError();
    }
  }
}
