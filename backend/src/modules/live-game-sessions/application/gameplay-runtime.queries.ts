import { Inject, Injectable, Logger } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { GameplayModeRegistry } from '../domain/gameplay-mode.registry';
import { GameplayModeState } from '../domain/gameplay-mode.plugin';
import { ScopeNamingService } from './scope-naming.service';
import {
  GameplayRuntime,
  isTerminalRuntimeStatus,
} from '../domain/gameplay-runtime';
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
import { LIVE_SESSION_CLOCK, LiveSessionClock } from './live-session-clock';
import { GameplayRuntimeExecutor } from './gameplay-runtime.executor';
import { GameplayObserverRegistry } from './gameplay-observer.registry';
import { LiveSessionActor } from './live-session-actor';
import {
  LIVE_SESSION_TRANSITION_PUBLISHER,
  LiveSessionTransitionPublisher,
} from './live-session-transition.publisher';

@Injectable()
export class CreateGameplayRuntime {
  private readonly logger = new Logger(CreateGameplayRuntime.name);

  constructor(
    @Inject(GAMEPLAY_RUNTIME_REPOSITORY)
    private readonly runtimes: GameplayRuntimeRepository,
    @Inject(LIVE_GAME_SESSION_REPOSITORY)
    private readonly sessions: LiveGameSessionRepository,
    private readonly modes: GameplayModeRegistry,
    @Inject(LIVE_SESSION_CLOCK) private readonly clock: LiveSessionClock,
    private readonly executor: GameplayRuntimeExecutor,
    @Inject(LIVE_SESSION_TRANSITION_PUBLISHER)
    private readonly publisher: LiveSessionTransitionPublisher,
    private readonly scopeNaming: ScopeNamingService,
  ) {}

  /**
   * Names the Scope behind every question this runtime will play.
   *
   * Done here, once, because the snapshot every surface reads is synchronous
   * and reaches no database — and the badge on the question card has to say
   * which Scope *this* question came from, which changes inside a single
   * challenge. A lookup is free at launch and impossible mid-match.
   *
   * A mechanic that does not answer `contentItemIds` names nothing, and its
   * cards carry no badge. Nothing here can fail a launch: a missing item or
   * a renamed Scope costs a badge, never a match.
   */
  /**
   * Names the Scope behind every question this runtime will play.
   *
   * Done once, at creation, because the snapshot every surface reads is
   * synchronous and the badge must follow the question rather than the
   * challenge. A mechanic that does not answer `contentItemIds` names
   * nothing and its cards carry no badge.
   */
  private async attachScopeNames(
    runtime: GameplayRuntime,
    plugin: { contentItemIds?: (state: GameplayModeState) => string[] },
  ): Promise<void> {
    const ids = plugin.contentItemIds?.(runtime.serialize().runtimeState) ?? [];
    runtime.attachScopeNames(await this.scopeNaming.nameByItemId(ids));
  }

  async execute(input: {
    sessionId: string;
    actor: LiveSessionActor;
    commandId: string;
    expectedSessionRevision: number;
    modeKey?: string;
    modeVersion?: number;
    initialState?: import('../domain/gameplay-mode.plugin').GameplayModeState;
  }) {
    const session = await this.sessions.findById(input.sessionId);
    if (!session) throw new LiveSessionNotFoundError(input.sessionId);
    if (
      input.actor.kind !== 'user' ||
      session.controllerActorId !== input.actor.actorId
    ) {
      throw new LiveSessionForbiddenError();
    }
    const existing = await this.runtimes.findBySessionId(input.sessionId);
    if (existing) {
      if (existing.isDuplicate(input.commandId)) {
        return this.executor.snapshot(session, existing, input.actor);
      }
      // A session hosts one runtime at a time but several in sequence: a Match
      // plays a new challenge once the previous runtime has finished.
      if (!isTerminalRuntimeStatus(existing.serialize().status)) {
        throw new LiveSessionDomainError(
          'GAMEPLAY_RUNTIME_EXISTS',
          'This live session already has a gameplay runtime in progress',
        );
      }
    }
    session.assertRevision(input.expectedSessionRevision);
    const state = session.serialize();
    if (state.status !== 'active') {
      throw new LiveSessionDomainError(
        'SESSION_NOT_ACTIVE',
        'Start the live session before creating gameplay runtime',
      );
    }
    const now = this.clock.now();
    const runtime = GameplayRuntime.create({
      id: randomUUID(),
      sessionId: input.sessionId,
      plugin: this.modes.resolve(
        input.modeKey ?? 'core-round-runtime',
        input.modeVersion ?? 1,
      ),
      initialState: input.initialState,
      commandId: input.commandId,
      actorId: input.actor.actorId,
      now,
      expiresAt: state.expiresAt,
      ...(state.screens === 'phones'
        ? { phones: session.activeTeamPlayers().map((player) => player.id) }
        : {}),
    });
    await this.attachScopeNames(
      runtime,
      this.modes.resolve(
        input.modeKey ?? 'core-round-runtime',
        input.modeVersion ?? 1,
      ),
    );
    await this.runtimes.create(runtime);
    const snapshot = this.executor.snapshot(session, runtime, input.actor, now);
    this.publisher.publishEvent(
      input.sessionId,
      'live-session:runtime-changed',
      {
        runtimeId: runtime.id,
        runtimeRevision: runtime.revision,
        sessionRevision: session.revision,
      },
    );
    this.logger.log({
      event: 'gameplay_runtime_created',
      sessionId: input.sessionId,
      runtimeId: runtime.id,
      modeKey: runtime.modeKey,
      modeVersion: runtime.modeVersion,
      actorId: input.actor.actorId,
      revision: runtime.revision,
    });
    return snapshot;
  }
}

@Injectable()
export class GetGameplayRuntime {
  constructor(
    @Inject(GAMEPLAY_RUNTIME_REPOSITORY)
    private readonly runtimes: GameplayRuntimeRepository,
    @Inject(LIVE_GAME_SESSION_REPOSITORY)
    private readonly sessions: LiveGameSessionRepository,
    private readonly executor: GameplayRuntimeExecutor,
    private readonly observers: GameplayObserverRegistry,
  ) {}

  async execute(sessionId: string, actor: LiveSessionActor) {
    const session = await this.sessions.findById(sessionId);
    if (!session) throw new LiveSessionNotFoundError(sessionId);
    const runtime = await this.runtimes.findBySessionId(sessionId);
    if (!runtime) throw new GameplayRuntimeNotFoundError(sessionId);
    const state = session.serialize();
    const allowed =
      (actor.kind === 'user' && session.controllerActorId === actor.actorId) ||
      (actor.kind === 'participant' &&
        actor.sessionId === sessionId &&
        state.participants.some(
          (participant) =>
            participant.id === actor.participantId &&
            !participant.removedAt &&
            participant.credentialVersion === actor.credentialVersion,
        ));
    if (!allowed) throw new LiveSessionForbiddenError();
    return this.observers.enrichSnapshot(
      this.executor.snapshot(session, runtime, actor),
      actor,
    );
  }
}
