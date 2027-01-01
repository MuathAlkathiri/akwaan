import {
  phonesPresentationSurfaces,
  surfaceIsReady,
} from './phones-presentation';
import { randomUUID } from 'crypto';
import {
  GameplayModePlugin,
  GameplayModeState,
  GameplayPresentationActivationResult,
  GameplaySessionEffect,
  PresentationFailureReason,
  PresentationSurfaceCapability,
} from './gameplay-mode.plugin';
import {
  LiveSessionDomainError,
  StaleGameplayRuntimeRevisionError,
} from './live-session.errors';
import {
  GameplayInteraction,
  GameplayInteractionState,
  GameplayOutcomeState,
  GameplayPromptState,
  GameplaySubmissionState,
} from './gameplay-interaction';

export type GameplayRuntimeStatus =
  | 'initialized'
  | 'awaiting-round'
  | 'round-active'
  | 'round-paused'
  | 'between-rounds'
  | 'completed'
  | 'cancelled';
export type GameplayRoundStatus =
  'pending' | 'active' | 'paused' | 'completed' | 'cancelled';

/** A runtime that will never mutate again, so a new one may take its place. */
export function isTerminalRuntimeStatus(
  status: GameplayRuntimeStatus,
): boolean {
  return status === 'completed' || status === 'cancelled';
}

export interface GameplayRuntimeEventState {
  id: string;
  sequence: number;
  type: string;
  roundId?: string;
  actorId?: string;
  timestamp: Date;
  payload: GameplayModeState;
  runtimeRevision: number;
  sessionRevision?: number;
}

export interface GameplayRoundState {
  id: string;
  runtimeId: string;
  sequence: number;
  status: GameplayRoundStatus;
  createdAt: Date;
  startedAt?: Date;
  pausedAt?: Date;
  resumedAt?: Date;
  completedAt?: Date;
  cancelledAt?: Date;
  activeTeamId?: string;
  activeParticipantId?: string;
  modeStateSchemaVersion: number;
  modeState: GameplayModeState;
  result?: GameplayModeState;
  completionReason?: string;
  transitionRevision: number;
  interaction?: GameplayInteractionState;
}

export interface CompletedGameplayRoundSummary {
  id: string;
  sequence: number;
  completedAt: Date;
  completionReason: string;
}

export interface GameplayTransitionState {
  revision: number;
  type: string;
  roundId?: string;
  actorId?: string;
  timestamp: Date;
}

export interface GameplayRuntimeState {
  id: string;
  sessionId: string;
  modeKey: string;
  modeVersion: number;
  stateSchemaVersion: number;
  status: GameplayRuntimeStatus;
  revision: number;
  /**
   * When a required presentation surface first acknowledged it could present the
   * gameplay, or null/absent while still preparing. A mechanic that opts into
   * fair-start (`GameplayDeadlineDeclaration.requiresPresentationActivation`)
   * arms no deadline and projects no playable content until this is set, so
   * client cold-start time is never charged to the gameplay clock.
   */
  presentationActivatedAt?: string | null;
  /**
   * Set while the Match has put this challenge aside on the board
   * («العودة إلى اللوحة», owner 2026-12-21). A suspended runtime arms no
   * deadline and refuses every gameplay mutation; resuming shifts every
   * still-future instant by the length of the pause, so nobody loses time
   * they had not yet played.
   */
  suspendedAt?: string | null;
  /**
   * The public Scope name of each content item this runtime plays, by item id.
   *
   * Written once when the runtime is created and never again. The snapshot is
   * synchronous and reaches no database, and the Scope badge on the question
   * card has to change from question to question inside one challenge — so
   * the names are resolved at launch, when a lookup is free, rather than
   * while a match is running.
   *
   * Absent for a runtime created before this existed, and for a mechanic
   * whose rounds are not authored items. The card then shows no badge, which
   * is what the frontend already does with no name.
   */
  scopeNameByItemId?: Record<string, string>;
  /**
   * The players' ids when their phones are the only screens («أكوان مصغّر»).
   * Absent when a TV shows the challenge.
   */
  phones?: string[];
  /**
   * Surfaces that have acknowledged they can present the gameplay since launch.
   *
   * Kept as identity-keyed provenance so a specific acknowledged connection can
   * be withdrawn. `capability` is the safe surface keyword; `connectionId` is the
   * server-observed socket identity that acked (the controller shared surface is
   * bound to the controller's own socket connection id, a participant-bound
   * surface to that participant's acking connection). One-shot mechanics clear
   * these entries on activation; Odd Piece V2 retains them so a disconnected
   * phone can be revoked after activation.
   */
  presentationReady?: Array<{
    capability: PresentationSurfaceCapability;
    connectionId: string;
    participantId?: string;
  }>;
  /**
   * Why the presentation currently cannot proceed, when a surface has reported
   * a failure rather than readiness.
   *
   * A barrier has three outcomes, not two: acknowledged, still waiting, and
   * **cannot**. Before this, the third collapsed into the first — a clip that
   * 404'd released the barrier exactly like a clip that had loaded, and the
   * question started its blind window with nothing to hear. Holding the failure
   * explicitly is what lets the clock stay stopped while the room is told why.
   *
   * Set only by the shared surface (or by a timeout under a mechanic whose
   * policy is to fail) and cleared by a host retry, which opens a fresh
   * generation. Carries no media metadata: a reason keyword, never a URL.
   */
  presentationFailure?: {
    reason: PresentationFailureReason;
    capability: PresentationSurfaceCapability;
    at: string;
    /** The generation that failed, for a recurring barrier. */
    generation?: number;
  };
  /** Additive checkpoint for recurring presentations; absent on legacy runtimes. */
  currentPresentation?: {
    generation: number;
    status: 'prepared' | 'activated';
    preparedAt: string;
    activatedAt?: string;
    readiness: Array<{
      capability: PresentationSurfaceCapability;
      connectionId: string;
      participantId?: string;
    }>;
  };
  /**
   * What players have picked but not committed, and nobody else may learn.
   *
   * Kept beside the mode state rather than inside it, because mode state is
   * what every surface is projected from. Writing it moves no `revision`,
   * records no transition and publishes nothing: that a player changed their
   * mind is itself the secret. Only the owner's own phone is ever told, through
   * an explicit projection.
   */
  privateChoices?: Record<string, unknown> | null;
  /**
   * Counts writes to `privateChoices`. Saves are guarded on it as well as on
   * `revision`, so a save built from an older read cannot silently undo one.
   */
  privateRevision?: number;
  runtimeState: GameplayModeState;
  activeRound?: GameplayRoundState;
  completedRounds: CompletedGameplayRoundSummary[];
  processedCommandIds: string[];
  transitions: GameplayTransitionState[];
  events: GameplayRuntimeEventState[];
  createdAt: Date;
  startedAt?: Date;
  completedAt?: Date;
  cancelledAt?: Date;
  expiresAt: Date;
}

function isPresentationActivationResult(
  value: GameplayModeState | GameplayPresentationActivationResult,
): value is GameplayPresentationActivationResult {
  return (
    typeof value.runtimeState === 'object' &&
    value.runtimeState !== null &&
    !Array.isArray(value.runtimeState)
  );
}

const MAX_COMMANDS = 100;

/**
 * What may still happen to a runtime while it waits on the board: being picked
 * up again, being cancelled, and a departing connection losing its readiness.
 * Nothing that plays, scores or moves a clock.
 */
const COMMITS_ALLOWED_WHILE_SUSPENDED = new Set([
  'runtime-suspended',
  'runtime-resumed',
  'runtime-cancelled',
  'presentation-readiness-withdrawn',
]);

const ISO_INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;

/**
 * Every instant inside `value` later than `after`, moved forward by `shiftMs`.
 * Walks plain objects and arrays; Dates stay Dates and ISO strings stay ISO
 * strings, so a mechanic's own state validation sees the shape it wrote.
 */
export function shiftFutureInstants<T>(
  value: T,
  after: number,
  shiftMs: number,
): T {
  if (value instanceof Date) {
    return (
      value.getTime() > after ? new Date(value.getTime() + shiftMs) : value
    ) as T;
  }
  if (typeof value === 'string') {
    if (!ISO_INSTANT.test(value)) return value;
    const time = Date.parse(value);
    return (
      Number.isFinite(time) && time > after
        ? new Date(time + shiftMs).toISOString()
        : value
    ) as T;
  }
  if (Array.isArray(value)) {
    return value.map((entry) =>
      shiftFutureInstants(entry, after, shiftMs),
    ) as T;
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([key, entry]) => [
        key,
        shiftFutureInstants(entry, after, shiftMs),
      ]),
    ) as T;
  }
  return value;
}
const MAX_TRANSITIONS = 100;
const MAX_EVENTS = 100;
const MAX_COMPLETED_ROUNDS = 50;

export class GameplayRuntime {
  /** `privateRevision` as it was read, which is what a save is guarded on. */
  readonly loadedPrivateRevision: number | undefined;

  private constructor(
    private readonly state: GameplayRuntimeState,
    private readonly plugin: GameplayModePlugin,
  ) {
    this.loadedPrivateRevision = state.privateRevision;
  }

  /**
   * Replaces the uncommitted picks, silently.
   *
   * No revision, transition, event or processed command id: anything another
   * device could notice would give the change away.
   */
  setPrivateChoices(choices: Record<string, unknown> | null): void {
    if (this.state.suspendedAt) {
      throw new LiveSessionDomainError(
        'GAMEPLAY_RUNTIME_SUSPENDED',
        'This challenge is paused on the board; resume it first',
      );
    }
    this.state.privateChoices = choices;
    this.state.privateRevision = (this.state.privateRevision ?? 0) + 1;
  }

  static create(input: {
    id?: string;
    sessionId: string;
    plugin: GameplayModePlugin;
    commandId: string;
    actorId: string;
    now: Date;
    expiresAt: Date;
    initialState?: GameplayModeState;
    scopeNameByItemId?: Record<string, string>;
    phones?: string[];
  }): GameplayRuntime {
    const id = input.id ?? randomUUID();
    const context = {
      sessionId: input.sessionId,
      runtimeId: id,
      initialState: input.initialState,
      now: input.now,
    };
    const runtime = new GameplayRuntime(
      {
        id,
        sessionId: input.sessionId,
        modeKey: input.plugin.key,
        modeVersion: input.plugin.version,
        stateSchemaVersion: input.plugin.stateSchemaVersion,
        status: 'initialized',
        revision: 0,
        runtimeState: input.plugin.validateRuntimeState(
          input.plugin.createInitialRuntimeState(context),
        ),
        completedRounds: [],
        processedCommandIds: [],
        transitions: [],
        events: [],
        createdAt: input.now,
        expiresAt: input.expiresAt,
        ...(input.scopeNameByItemId &&
        Object.keys(input.scopeNameByItemId).length
          ? { scopeNameByItemId: input.scopeNameByItemId }
          : {}),
        ...(input.phones?.length ? { phones: [...input.phones] } : {}),
      },
      input.plugin,
    );
    runtime.commit(
      'runtime-created',
      input.commandId,
      input.actorId,
      input.now,
    );
    return runtime;
  }

  /**
   * Names the Scope of every item this runtime plays, once, at creation.
   *
   * Called before the runtime is persisted and never after: these names are a
   * snapshot of what the Scopes were called when the challenge launched, and
   * a later rename must not rewrite a match in progress — the same rule the
   * Match projection already follows for World names.
   */
  attachScopeNames(scopeNameByItemId: Record<string, string>): void {
    if (!Object.keys(scopeNameByItemId).length) return;
    this.state.scopeNameByItemId = { ...scopeNameByItemId };
  }

  static restore(
    state: GameplayRuntimeState,
    plugin: GameplayModePlugin,
  ): GameplayRuntime {
    if (
      state.modeKey !== plugin.key ||
      state.modeVersion !== plugin.version ||
      state.stateSchemaVersion !== plugin.stateSchemaVersion
    ) {
      throw new LiveSessionDomainError(
        'GAMEPLAY_MODE_VERSION_MISMATCH',
        'Persisted gameplay state does not match the registered plugin',
      );
    }
    return new GameplayRuntime(
      {
        ...state,
        runtimeState: plugin.validateRuntimeState(state.runtimeState),
        createdAt: new Date(state.createdAt),
        startedAt: state.startedAt ? new Date(state.startedAt) : undefined,
        completedAt: state.completedAt
          ? new Date(state.completedAt)
          : undefined,
        cancelledAt: state.cancelledAt
          ? new Date(state.cancelledAt)
          : undefined,
        expiresAt: new Date(state.expiresAt),
        activeRound: state.activeRound
          ? GameplayRuntime.restoreRound(state.activeRound, plugin)
          : undefined,
        completedRounds: state.completedRounds.map((round) => ({
          ...round,
          completedAt: new Date(round.completedAt),
        })),
        transitions: state.transitions.map((transition) => ({
          ...transition,
          timestamp: new Date(transition.timestamp),
        })),
        events: state.events.map((event) => ({
          ...event,
          timestamp: new Date(event.timestamp),
        })),
      },
      plugin,
    );
  }

  get id() {
    return this.state.id;
  }
  get sessionId() {
    return this.state.sessionId;
  }
  get revision() {
    return this.state.revision;
  }
  get modeKey() {
    return this.state.modeKey;
  }
  get modeVersion() {
    return this.state.modeVersion;
  }
  get status(): GameplayRuntimeStatus {
    return this.state.status;
  }
  /** Cheap terminality check; `serialize()` rebuilds the whole aggregate. */
  get isSuspended(): boolean {
    return Boolean(this.state.suspendedAt);
  }

  get isTerminal(): boolean {
    return isTerminalRuntimeStatus(this.state.status);
  }

  isDuplicate(commandId: string): boolean {
    return this.state.processedCommandIds.includes(commandId);
  }

  assertRevision(expected: number): void {
    if (expected !== this.state.revision) {
      throw new StaleGameplayRuntimeRevisionError(
        expected,
        this.state.revision,
      );
    }
  }

  start(commandId: string, actorId: string, now: Date): void {
    this.assertStatus(['initialized']);
    this.state.status = 'awaiting-round';
    this.state.startedAt = now;
    this.commit('runtime-started', commandId, actorId, now);
  }

  createRound(
    input: {
      commandId: string;
      actorId: string;
      activeTeamId?: string;
      activeParticipantId?: string;
    },
    now: Date,
  ): GameplayRoundState {
    this.assertStatus(['awaiting-round', 'between-rounds']);
    if (this.state.activeRound) {
      throw new LiveSessionDomainError(
        'ACTIVE_ROUND_EXISTS',
        'Complete or cancel the active round first',
      );
    }
    const id = randomUUID();
    const round: GameplayRoundState = {
      id,
      runtimeId: this.id,
      sequence: this.state.completedRounds.length + 1,
      status: 'pending',
      createdAt: now,
      activeTeamId: input.activeTeamId,
      activeParticipantId: input.activeParticipantId,
      modeStateSchemaVersion: this.plugin.stateSchemaVersion,
      modeState: this.plugin.validateRoundState(
        this.plugin.createInitialRoundState({
          sessionId: this.sessionId,
          runtimeId: this.id,
          roundId: id,
          activeTeamId: input.activeTeamId,
          activeParticipantId: input.activeParticipantId,
          runtimeState: this.state.runtimeState,
          now,
        }),
      ),
      transitionRevision: this.revision + 1,
    };
    this.state.activeRound = round;
    this.commit('round-created', input.commandId, input.actorId, now, id);
    return round;
  }

  startRound(
    roundId: string,
    commandId: string,
    actorId: string,
    now: Date,
  ): void {
    const round = this.requireRound(roundId, ['pending']);
    round.status = 'active';
    round.startedAt = now;
    this.state.status = 'round-active';
    this.commit('round-started', commandId, actorId, now, roundId);
  }

  pauseRound(
    roundId: string,
    commandId: string,
    actorId: string,
    now: Date,
  ): void {
    const round = this.requireRound(roundId, ['active']);
    round.status = 'paused';
    round.pausedAt = now;
    this.state.status = 'round-paused';
    this.commit('round-paused', commandId, actorId, now, roundId);
  }

  resumeRound(
    roundId: string,
    commandId: string,
    actorId: string,
    now: Date,
  ): void {
    const round = this.requireRound(roundId, ['paused']);
    round.status = 'active';
    round.resumedAt = now;
    this.state.status = 'round-active';
    this.commit('round-resumed', commandId, actorId, now, roundId);
  }

  /**
   * One-time, server-authoritative gameplay activation.
   *
   * A runtime can exist and persist before its first playable content is shown.
   * The mechanic's own `activatePresentation` hook re-anchors its deadline to
   * activation time, so no playable time is lost to client cold-start/hydration.
   * Idempotent by construction: once activated, a later acknowledgement records
   * provenance but never moves the deadline.
   */
  activatePresentation(
    commandId: string,
    actorId: string,
    now: Date,
  ): readonly GameplaySessionEffect[] {
    if (this.state.presentationActivatedAt) {
      if (this.state.phones?.length) return [];
      this.commit(
        'presentation-activated',
        commandId,
        actorId,
        now,
        this.state.activeRound?.id,
      );
      return [];
    }
    // A setup the mechanic still owes holds activation outright — whoever
    // asks, and however long the barrier has waited. The readiness already
    // recorded stays; completing the setup activates.
    if (this.isPresentationActivationHeld()) return [];
    const required = this.requiredPresentationSurfaces() ?? [];
    const readyParticipants = required
      .map((surface) => {
        const ready = this.state.presentationReady?.find(
          (entry) => entry.capability === surface.capability,
        );
        return ready?.participantId ?? surface.participantId;
      })
      .filter((participantId): participantId is string =>
        Boolean(participantId),
      );
    const reanchored = this.plugin.activatePresentation?.(
      this.state.runtimeState,
      now,
      {
        sessionId: this.state.sessionId,
        runtimeId: this.state.id,
        roundId: this.state.activeRound?.id,
        activeTeamId: this.state.activeRound?.activeTeamId,
        activeParticipantId: this.state.activeRound?.activeParticipantId,
        runtimeState: this.state.runtimeState,
        presentationReadyParticipantIds: readyParticipants,
      },
    );
    if (reanchored) {
      const runtimeState = isPresentationActivationResult(reanchored)
        ? reanchored.runtimeState
        : reanchored;
      if (
        isPresentationActivationResult(reanchored) &&
        reanchored.interaction
      ) {
        this.applyActivationInteraction(reanchored.interaction, now);
      }
      this.state.runtimeState = this.plugin.validateRuntimeState(runtimeState);
    }
    this.state.presentationActivatedAt = now.toISOString();
    // V2 keeps the identity/connection provenance live after activation so a
    // phone disconnect can revoke its image-readiness claim. Other mechanics
    // retain the historical one-shot barrier semantics.
    if (!(this.state.modeKey === 'odd-piece' && this.state.modeVersion === 2)) {
      this.state.presentationReady = [];
    }
    this.commit(
      'presentation-activated',
      commandId,
      actorId,
      now,
      this.state.activeRound?.id,
    );
    return reanchored && isPresentationActivationResult(reanchored)
      ? (reanchored.effects ?? [])
      : [];
  }

  prepareNextPresentation(
    commandId: string,
    actorId: string,
    now: Date,
  ): number {
    const generation = (this.state.currentPresentation?.generation ?? 0) + 1;
    this.state.currentPresentation = {
      generation,
      status: 'prepared',
      preparedAt: now.toISOString(),
      readiness: [],
    };
    this.commit(
      'presentation-prepared',
      commandId,
      actorId,
      now,
      this.state.activeRound?.id,
    );
    return generation;
  }

  recordCurrentPresentationReady(input: {
    generation: number;
    capability: PresentationSurfaceCapability;
    connectionId: string;
    participantId?: string;
    commandId: string;
    actorId: string;
    now: Date;
  }): void {
    const checkpoint = this.state.currentPresentation;
    if (
      !checkpoint ||
      checkpoint.status !== 'prepared' ||
      checkpoint.generation !== input.generation
    ) {
      throw new LiveSessionDomainError(
        'STALE_PRESENTATION_GENERATION',
        'Presentation generation is not current',
      );
    }
    if (
      checkpoint.readiness.some(
        (entry) =>
          entry.capability === input.capability &&
          entry.connectionId === input.connectionId,
      )
    )
      return;
    checkpoint.readiness.push({
      capability: input.capability,
      connectionId: input.connectionId,
      ...(input.participantId ? { participantId: input.participantId } : {}),
    });
    this.commit(
      'presentation-surface-ready',
      input.commandId,
      input.actorId,
      input.now,
      this.state.activeRound?.id,
    );
  }

  withdrawCurrentPresentationReadiness(connectionId: string): void {
    const checkpoint = this.state.currentPresentation;
    if (!checkpoint || checkpoint.status !== 'prepared') return;
    const next = checkpoint.readiness.filter(
      (entry) => entry.connectionId !== connectionId,
    );
    if (next.length === checkpoint.readiness.length) return;
    checkpoint.readiness = next;
    this.commit(
      'presentation-readiness-withdrawn',
      'system',
      'system',
      new Date(),
    );
  }

  /**
   * Activate the current prepared recurring presentation generation.
   *
   * Mirrors the INITIAL `activatePresentation`: the mechanic's own hook re-anchors
   * this generation's playable deadline from `now` (activation time), and returns
   * any session effects to apply in the same transaction. The activation context
   * carries `presentationKind: 'recurring'` and the generation, so a plugin never
   * has to infer the kind from `presentationActivatedAt` — which stays the
   * immutable INITIAL activation truth and is never touched here. Idempotent once
   * activated; validates the generation is still current.
   */
  activateCurrentPresentation(
    generation: number,
    commandId: string,
    actorId: string,
    now: Date,
  ): readonly GameplaySessionEffect[] {
    const checkpoint = this.state.currentPresentation;
    if (!checkpoint || checkpoint.generation !== generation)
      throw new LiveSessionDomainError(
        'STALE_PRESENTATION_GENERATION',
        'Presentation generation is not current',
      );
    if (checkpoint.status === 'activated') return [];
    const required = this.requiredPresentationSurfaces() ?? [];
    const readyParticipants = required
      .map((surface) => {
        const ready = checkpoint.readiness.find(
          (entry) => entry.capability === surface.capability,
        );
        return ready?.participantId ?? surface.participantId;
      })
      .filter((participantId): participantId is string =>
        Boolean(participantId),
      );
    const reanchored = this.plugin.activatePresentation?.(
      this.state.runtimeState,
      now,
      {
        sessionId: this.state.sessionId,
        runtimeId: this.state.id,
        roundId: this.state.activeRound?.id,
        activeTeamId: this.state.activeRound?.activeTeamId,
        activeParticipantId: this.state.activeRound?.activeParticipantId,
        runtimeState: this.state.runtimeState,
        presentationKind: 'recurring',
        presentationGeneration: generation,
        presentationReadyParticipantIds: readyParticipants,
      },
    );
    let effects: readonly GameplaySessionEffect[] = [];
    if (reanchored) {
      const runtimeState = isPresentationActivationResult(reanchored)
        ? reanchored.runtimeState
        : reanchored;
      if (
        isPresentationActivationResult(reanchored) &&
        reanchored.interaction
      ) {
        this.applyActivationInteraction(reanchored.interaction, now);
      }
      this.state.runtimeState = this.plugin.validateRuntimeState(runtimeState);
      effects = isPresentationActivationResult(reanchored)
        ? (reanchored.effects ?? [])
        : [];
    }
    checkpoint.status = 'activated';
    checkpoint.activatedAt = now.toISOString();
    if (this.state.modeKey === 'odd-piece' && this.state.modeVersion === 2) {
      this.state.presentationReady = [
        ...(this.state.presentationReady ?? []),
        ...checkpoint.readiness.filter(
          (entry) =>
            !this.state.presentationReady?.some(
              (existing) =>
                existing.capability === entry.capability &&
                existing.connectionId === entry.connectionId,
            ),
        ),
      ];
    }
    checkpoint.readiness = [];
    this.commit(
      'presentation-activated',
      commandId,
      actorId,
      now,
      this.state.activeRound?.id,
    );
    return effects;
  }

  /**
   * Open and deadline-re-anchor the prepared interaction at activation.
   *
   * The deadline is rewritten *before* `open`, because `open` rejects a now that
   * has already passed the prompt's existing deadline — and the whole point of a
   * held `prepared` interaction is that its eventual deadline is activation time,
   * not launch time. Applied in the same transaction that records activation, so
   * the playable window and the deadline commit together.
   */
  private applyActivationInteraction(
    interaction: {
      status: 'open';
      deadlineAt?: Date;
      visibleFrom?: Date;
    },
    now: Date,
  ): void {
    const round = this.requireActiveRound();
    if (!round.interaction || round.interaction.status !== 'prepared') return;
    const value = GameplayInteraction.restore(round.interaction);
    value.setPromptTimeline({
      visibleFrom: interaction.visibleFrom ?? now,
      deadlineAt: interaction.deadlineAt,
    });
    value.open(now);
    round.interaction = value.serialize();
  }

  /** Withdraw a specific acknowledged connection's readiness (disconnect). */
  clearSurfaceReadiness(connectionId: string): void {
    if (!this.state.presentationReady) return;
    const removed = this.state.presentationReady.filter(
      (entry) => entry.connectionId === connectionId,
    );
    const next = this.state.presentationReady.filter(
      (entry) => entry.connectionId !== connectionId,
    );
    if (next.length !== this.state.presentationReady.length) {
      this.state.presentationReady = next;
      const remainingParticipantIds = new Set(
        next
          .map((entry) => entry.participantId)
          .filter((participantId): participantId is string =>
            Boolean(participantId),
          ),
      );
      const removedParticipantIds = new Set(
        removed
          .map((entry) => entry.participantId)
          .filter((participantId): participantId is string =>
            Boolean(participantId),
          ),
      );
      if (removedParticipantIds.size) {
        try {
          const acknowledged = JSON.parse(
            String(
              this.state.runtimeState.presentationReadyParticipantIdsJson ??
                '[]',
            ),
          );
          if (Array.isArray(acknowledged)) {
            this.state.runtimeState = {
              ...this.state.runtimeState,
              presentationReadyParticipantIdsJson: JSON.stringify(
                acknowledged.filter(
                  (participantId) =>
                    typeof participantId !== 'string' ||
                    !removedParticipantIds.has(participantId) ||
                    remainingParticipantIds.has(participantId),
                ),
              ),
            };
          }
        } catch {
          // Invalid readiness metadata is already treated as no acknowledged
          // participant by the V2 plugin and is safe to leave untouched here.
        }
      }
      this.commit(
        'presentation-readiness-withdrawn',
        'system',
        'system',
        new Date(),
      );
    }
  }

  /**
   * The surface set this runtime currently requires to activate, or `undefined`
   * when the mechanic uses the single-surface default.
   *
   * Derived from committed state at the moment it is asked, so a disconnect
   * reassignment that moves the answerer/decider immediately changes what the
   * remaining surfaces must satisfy.
   */
  requiredPresentationSurfaces():
    | ReturnType<
        NonNullable<GameplayModePlugin['requiredPresentationSurfaces']>
      >
    | undefined {
    const round = this.state.activeRound;
    return phonesPresentationSurfaces(
      this.plugin.requiredPresentationSurfaces?.({
        runtimeState: this.state.runtimeState,
        roundState: round?.modeState ?? {},
      }),
      this.state.phones,
    );
  }

  /**
   * With no TV: the phones the next start waits for. Kept with whatever this
   * transaction saves, so on its own it is no change. A Match with a TV keeps
   * no such list and gets none.
   */
  waitForPhones(phones: readonly string[]): void {
    if (this.state.phones?.length && phones.length) {
      this.state.phones = [...phones];
    }
  }

  /** The mechanic keeps a list of ready phones, and this one is not on it. */
  private isMissingFromReadyList(participantId?: string): boolean {
    const list = this.state.runtimeState.presentationReadyParticipantIdsJson;
    if (!participantId || typeof list !== 'string') return false;
    try {
      const parsed: unknown = JSON.parse(list);
      return Array.isArray(parsed) && !parsed.includes(participantId);
    } catch {
      return false;
    }
  }

  /** Record that one required surface has acknowledged (idempotent). */
  recordSurfaceReady(
    capability: PresentationSurfaceCapability,
    connectionId: string,
    commandId: string,
    actorId: string,
    now: Date,
    participantId?: string,
  ): void {
    // With no TV two phones hold the one surface, and a word that arrives after
    // the challenge has begun is about a wait that is over.
    if (this.state.phones?.length && this.state.presentationActivatedAt) return;
    const existing = this.state.presentationReady ?? [];
    // Already given on this connection. Compared entry by entry: rebuilding the
    // list moved a repeat to its end, so with two phones every repeat looked
    // new, raised the revision, and made the other phone repeat itself.
    // Unless a later picture opened without this phone: that picture's own list
    // is what lets it play, and the phone would wait outside it until the end.
    if (
      existing.some(
        (entry) =>
          entry.capability === capability &&
          entry.connectionId === connectionId &&
          entry.participantId === participantId,
      ) &&
      !this.isMissingFromReadyList(participantId)
    )
      return;
    const next = [
      ...existing.filter(
        (entry) =>
          entry.capability !== capability ||
          entry.connectionId !== connectionId,
      ),
      {
        capability,
        connectionId,
        ...(participantId ? { participantId } : {}),
      },
    ];
    this.state.presentationReady = next;
    if (participantId) {
      let acknowledged: string[] = [];
      try {
        const parsed = JSON.parse(
          String(
            this.state.runtimeState.presentationReadyParticipantIdsJson ?? '[]',
          ),
        );
        if (Array.isArray(parsed)) {
          acknowledged = parsed.filter(
            (value): value is string => typeof value === 'string',
          );
        }
      } catch {
        acknowledged = [];
      }
      if (!acknowledged.includes(participantId)) {
        this.state.runtimeState = {
          ...this.state.runtimeState,
          presentationReadyParticipantIdsJson: JSON.stringify([
            ...acknowledged,
            participantId,
          ]),
        };
      }
    }
    this.commit(
      'presentation-surface-ready',
      commandId,
      actorId,
      now,
      this.state.activeRound?.id,
    );
  }

  /** Whether every currently required surface has acknowledged. */
  /** Whether the mechanic is holding its one-time activation for a setup. */
  isPresentationActivationHeld(): boolean {
    if (this.state.presentationActivatedAt) return false;
    return (
      this.plugin.presentationActivationHeld?.(this.state.runtimeState) === true
    );
  }

  areAllRequiredSurfacesReady(): boolean {
    const required = this.requiredPresentationSurfaces();
    if (!required || required.length === 0) return false;
    const ready = this.state.presentationReady ?? [];
    return required.every((surface) => surfaceIsReady(surface, ready));
  }

  /**
   * The current recurring presentation's generation and status, or `undefined`
   * when no recurring presentation has ever been prepared (a legacy/initial-only
   * runtime). Lets the lifecycle route a generation-scoped acknowledgement without
   * a full serialize.
   */
  /**
   * Record that a surface cannot present, instead of that it can.
   *
   * The barrier stays up. That is the entire point: the gameplay clock is only
   * ever started by an activation, so refusing to activate is what keeps an
   * unplayable question from burning its window. Readiness recorded so far is
   * left alone — the other two phones really are ready, and a retry should not
   * make them say so again.
   *
   * Idempotent on reason and capability, so a client that reports the same
   * failure twice (a retried socket send, a duplicate `error` event) does not
   * churn the revision.
   */
  recordPresentationFailure(input: {
    reason: PresentationFailureReason;
    capability: PresentationSurfaceCapability;
    commandId: string;
    actorId: string;
    now: Date;
  }): void {
    const generation =
      this.state.currentPresentation?.status === 'prepared'
        ? this.state.currentPresentation.generation
        : undefined;
    const existing = this.state.presentationFailure;
    if (
      existing &&
      existing.reason === input.reason &&
      existing.capability === input.capability &&
      existing.generation === generation
    ) {
      return;
    }
    this.state.presentationFailure = {
      reason: input.reason,
      capability: input.capability,
      at: input.now.toISOString(),
      ...(generation !== undefined ? { generation } : {}),
    };
    this.commit(
      'presentation-failed',
      input.commandId,
      input.actorId,
      input.now,
      this.state.activeRound?.id,
    );
  }

  /**
   * Clear a recorded failure so the surfaces can try again.
   *
   * Only ever a *retry*: whatever reopens the barrier is responsible for giving
   * the surfaces something new to acknowledge, because readiness already
   * recorded against a generation that failed must not be allowed to satisfy
   * the next attempt on its own.
   */
  clearPresentationFailure(
    commandId: string,
    actorId: string,
    now: Date,
  ): boolean {
    if (!this.state.presentationFailure) return false;
    this.state.presentationFailure = undefined;
    this.commit(
      'presentation-retry',
      commandId,
      actorId,
      now,
      this.state.activeRound?.id,
    );
    return true;
  }

  presentationFailure(): GameplayRuntimeState['presentationFailure'] {
    return this.state.presentationFailure;
  }

  currentPresentationCheckpoint():
    { generation: number; status: 'prepared' | 'activated' } | undefined {
    const checkpoint = this.state.currentPresentation;
    return checkpoint
      ? { generation: checkpoint.generation, status: checkpoint.status }
      : undefined;
  }

  /**
   * Whether every currently required surface has acknowledged the CURRENT prepared
   * recurring presentation. Required surfaces are rederived from committed state
   * (so a reassignment changes them), and readiness is read from the recurring
   * checkpoint — never the initial `presentationReady` set. A single-surface
   * mechanic (no declared surfaces) is satisfied by any one recorded readiness.
   */
  areAllRequiredSurfacesReadyForCurrentPresentation(): boolean {
    const checkpoint = this.state.currentPresentation;
    if (!checkpoint || checkpoint.status !== 'prepared') return false;
    const required = this.requiredPresentationSurfaces();
    if (!required || required.length === 0) {
      return checkpoint.readiness.length > 0;
    }
    return required.every((surface) =>
      surfaceIsReady(surface, checkpoint.readiness),
    );
  }

  applyModeState(input: {
    commandId: string;
    actorId: string;
    runtimeState: GameplayModeState;
    roundState: GameplayModeState;
    eventType: string;
    eventPayload: GameplayModeState;
    now: Date;
    sessionRevision: number;
    activeTeamId?: string;
    activeParticipantId?: string;
  }): void {
    const round = this.requireActiveRound();
    this.state.runtimeState = this.plugin.validateRuntimeState(
      input.runtimeState,
    );
    round.modeState = this.plugin.validateRoundState(input.roundState);
    if (input.activeTeamId !== undefined) {
      round.activeTeamId = input.activeTeamId;
      round.activeParticipantId = input.activeParticipantId;
    }
    this.commit(
      input.eventType,
      input.commandId,
      input.actorId,
      input.now,
      round.id,
      input.eventPayload,
      input.sessionRevision,
    );
  }

  prepareInteraction(
    prompt: Omit<GameplayPromptState, 'id' | 'preparedAt'>,
    commandId: string,
    actorId: string,
    now: Date,
  ): GameplayInteractionState {
    const round = this.requireRound(this.requireActiveRound().id, [
      'active',
      'paused',
    ]);
    if (
      round.interaction &&
      !['resolved', 'cancelled', 'expired'].includes(round.interaction.status)
    ) {
      throw new LiveSessionDomainError(
        'ACTIVE_INTERACTION_EXISTS',
        'Resolve or cancel the active interaction first',
      );
    }
    round.interaction = GameplayInteraction.prepare({
      roundId: round.id,
      prompt,
      now,
    }).serialize();
    this.commit('interaction-prepared', commandId, actorId, now, round.id);
    return round.interaction;
  }

  mutateInteraction(
    commandId: string,
    actorId: string,
    now: Date,
    mutate: (interaction: GameplayInteraction, now: Date) => void,
    eventType: string,
    sessionRevision?: number,
  ): GameplayInteractionState {
    const round = this.requireActiveRound();
    if (!round.interaction) {
      throw new LiveSessionDomainError(
        'INTERACTION_NOT_FOUND',
        'No interaction exists for the active round',
      );
    }
    const interaction = GameplayInteraction.restore(round.interaction);
    mutate(interaction, now);
    round.interaction = interaction.serialize();
    this.commit(
      eventType,
      commandId,
      actorId,
      now,
      round.id,
      {},
      sessionRevision,
    );
    return round.interaction;
  }

  submitInteraction(
    input: Omit<GameplaySubmissionState, 'id' | 'receivedAt' | 'status'> & {
      now: Date;
      actorId: string;
    },
  ): GameplaySubmissionState {
    let result: GameplaySubmissionState | undefined;
    this.mutateInteraction(
      input.requestId,
      input.actorId,
      input.now,
      (interaction) => {
        result = interaction.submit(input);
      },
      'submission-received',
    );
    if (!result) {
      throw new LiveSessionDomainError(
        'SUBMISSION_NOT_FOUND',
        'Submission was not created',
      );
    }
    return result;
  }

  resolveInteraction(
    outcome: GameplayOutcomeState,
    requestId: string,
    actorId: string,
    now: Date,
    sessionRevision: number,
  ): void {
    this.mutateInteraction(
      requestId,
      actorId,
      now,
      (interaction) => interaction.resolve(outcome, requestId, now),
      'interaction-resolved',
      sessionRevision,
    );
  }

  completeRound(input: {
    roundId: string;
    commandId: string;
    actorId: string;
    reason: string;
    result?: GameplayModeState;
    now: Date;
  }): void {
    // Same reasoning as `complete`: a round that is already recorded as
    // finished has nothing left to do, and re-completing it must not undo the
    // transaction that finished it.
    if (
      this.state.completedRounds.some((round) => round.id === input.roundId)
    ) {
      return;
    }
    const round = this.requireRound(input.roundId, ['active', 'paused']);
    round.status = 'completed';
    round.completedAt = input.now;
    round.completionReason = input.reason;
    round.result = input.result;
    this.state.completedRounds.push({
      id: round.id,
      sequence: round.sequence,
      completedAt: input.now,
      completionReason: input.reason,
    });
    this.state.completedRounds =
      this.state.completedRounds.slice(-MAX_COMPLETED_ROUNDS);
    this.state.activeRound = undefined;
    this.state.status = 'between-rounds';
    this.commit(
      'round-completed',
      input.commandId,
      input.actorId,
      input.now,
      round.id,
    );
  }

  cancelRound(
    roundId: string,
    commandId: string,
    actorId: string,
    now: Date,
  ): void {
    const round = this.requireRound(roundId, ['pending', 'active', 'paused']);
    round.status = 'cancelled';
    round.cancelledAt = now;
    this.state.activeRound = undefined;
    this.state.status = 'between-rounds';
    this.commit('round-cancelled', commandId, actorId, now, round.id);
  }

  complete(commandId: string, actorId: string, now: Date, force = false): void {
    // Finalization is reached from several directions — a player's last
    // command, an expired deadline, a reconnect replaying a resolution — and
    // more than one of them can arrive for the same challenge. Completing an
    // already-completed runtime is the expected outcome of that race, not an
    // error: throwing here aborts the surrounding transaction and rolls the
    // completion back, which is what leaves a finished challenge looking
    // "in progress" and blocks the next one.
    if (this.state.status === 'completed') return;
    this.assertStatus(['awaiting-round', 'between-rounds']);
    if (this.state.activeRound && !force) {
      throw new LiveSessionDomainError(
        'ACTIVE_ROUND_UNRESOLVED',
        'Complete or cancel the active round first',
      );
    }
    this.state.activeRound = undefined;
    this.state.status = 'completed';
    this.state.completedAt = now;
    this.commit('runtime-completed', commandId, actorId, now);
  }

  cancel(commandId: string, actorId: string, now: Date): void {
    if (['completed', 'cancelled'].includes(this.state.status)) {
      throw new LiveSessionDomainError(
        'GAMEPLAY_RUNTIME_IMMUTABLE',
        'Terminal gameplay runtime cannot be changed',
      );
    }
    this.state.activeRound = undefined;
    this.state.status = 'cancelled';
    this.state.cancelledAt = now;
    this.commit('runtime-cancelled', commandId, actorId, now);
  }

  /**
   * Puts the challenge aside without ending it. Its rounds, scores, drawn
   * content and current question all stay exactly as they are; only time
   * stops. Idempotent: suspending a suspended runtime changes nothing.
   */
  suspend(commandId: string, actorId: string, now: Date): void {
    if (isTerminalRuntimeStatus(this.state.status)) {
      throw new LiveSessionDomainError(
        'GAMEPLAY_RUNTIME_IMMUTABLE',
        'Terminal gameplay runtime cannot be changed',
      );
    }
    if (this.state.suspendedAt) return;
    this.state.suspendedAt = now.toISOString();
    this.commit('runtime-suspended', commandId, actorId, now);
  }

  /**
   * Picks the challenge up where it was put down.
   *
   * Fair resume, the same for every mechanic: whatever instant still lay ahead
   * when the challenge was suspended — an answer deadline, a reveal, a clock
   * that had not started — moves forward by exactly the time spent on the
   * board, so the remaining time is what it was. Instants already in the past
   * (when a question opened, when an answer came) are history and stay.
   * A presentation barrier that was waiting starts its wait again.
   */
  resumeFromSuspension(commandId: string, actorId: string, now: Date): void {
    if (!this.state.suspendedAt) return;
    const suspendedAt = new Date(this.state.suspendedAt).getTime();
    const shiftMs = Math.max(0, now.getTime() - suspendedAt);
    if (shiftMs > 0) {
      this.state.runtimeState = this.plugin.validateRuntimeState(
        shiftFutureInstants(this.state.runtimeState, suspendedAt, shiftMs),
      );
      const round = this.state.activeRound;
      if (round) {
        round.modeState = shiftFutureInstants(
          round.modeState,
          suspendedAt,
          shiftMs,
        );
        if (round.interaction) {
          round.interaction = shiftFutureInstants(
            round.interaction,
            suspendedAt,
            shiftMs,
          );
        }
        // The initial fair-start barrier is timed from round start; one that
        // was still waiting gets its whole wait back.
        if (!this.state.presentationActivatedAt && round.startedAt) {
          round.startedAt = new Date(round.startedAt.getTime() + shiftMs);
        }
      }
      const checkpoint = this.state.currentPresentation;
      if (checkpoint?.status === 'prepared') {
        checkpoint.preparedAt = now.toISOString();
      }
    }
    this.state.suspendedAt = null;
    this.commit('runtime-resumed', commandId, actorId, now);
  }

  serialize(): GameplayRuntimeState {
    return GameplayRuntime.restore(this.state, this.plugin).state;
  }

  private commit(
    type: string,
    commandId: string,
    actorId: string,
    now: Date,
    roundId?: string,
    payload: GameplayModeState = {},
    sessionRevision?: number,
  ): void {
    if (this.state.suspendedAt && !COMMITS_ALLOWED_WHILE_SUSPENDED.has(type)) {
      throw new LiveSessionDomainError(
        'GAMEPLAY_RUNTIME_SUSPENDED',
        'This challenge is paused on the board; resume it first',
      );
    }
    this.state.revision += 1;
    this.state.processedCommandIds.push(commandId);
    this.state.processedCommandIds =
      this.state.processedCommandIds.slice(-MAX_COMMANDS);
    this.state.transitions.push({
      revision: this.state.revision,
      type,
      roundId,
      actorId,
      timestamp: now,
    });
    this.state.transitions = this.state.transitions.slice(-MAX_TRANSITIONS);
    this.state.events.push({
      id: randomUUID(),
      sequence: this.state.events.length + 1,
      type,
      roundId,
      actorId,
      timestamp: now,
      payload,
      runtimeRevision: this.state.revision,
      sessionRevision,
    });
    this.state.events = this.state.events.slice(-MAX_EVENTS);
    if (this.state.activeRound) {
      this.state.activeRound.transitionRevision = this.state.revision;
    }
  }

  private assertStatus(allowed: GameplayRuntimeStatus[]): void {
    if (!allowed.includes(this.state.status)) {
      throw new LiveSessionDomainError(
        'INVALID_GAMEPLAY_RUNTIME_TRANSITION',
        `Cannot perform this action while runtime is ${this.state.status}`,
      );
    }
  }

  private requireActiveRound(): GameplayRoundState {
    if (!this.state.activeRound) {
      throw new LiveSessionDomainError(
        'GAMEPLAY_ROUND_NOT_FOUND',
        'No gameplay round is active',
      );
    }
    return this.state.activeRound;
  }

  private requireRound(
    roundId: string,
    statuses: GameplayRoundStatus[],
  ): GameplayRoundState {
    const round = this.requireActiveRound();
    if (round.id !== roundId) {
      throw new LiveSessionDomainError(
        'GAMEPLAY_ROUND_NOT_FOUND',
        'Gameplay round does not belong to this runtime',
      );
    }
    if (!statuses.includes(round.status)) {
      throw new LiveSessionDomainError(
        'INVALID_GAMEPLAY_ROUND_TRANSITION',
        `Cannot perform this action while round is ${round.status}`,
      );
    }
    return round;
  }

  private static restoreRound(
    round: GameplayRoundState,
    plugin: GameplayModePlugin,
  ): GameplayRoundState {
    if (round.modeStateSchemaVersion !== plugin.stateSchemaVersion) {
      throw new LiveSessionDomainError(
        'GAMEPLAY_MODE_VERSION_MISMATCH',
        'Round state schema is not supported',
      );
    }
    return {
      ...round,
      modeState: plugin.validateRoundState(round.modeState),
      interaction: round.interaction
        ? GameplayInteraction.restore(round.interaction).serialize()
        : undefined,
      createdAt: new Date(round.createdAt),
      startedAt: round.startedAt ? new Date(round.startedAt) : undefined,
      pausedAt: round.pausedAt ? new Date(round.pausedAt) : undefined,
      resumedAt: round.resumedAt ? new Date(round.resumedAt) : undefined,
      completedAt: round.completedAt ? new Date(round.completedAt) : undefined,
      cancelledAt: round.cancelledAt ? new Date(round.cancelledAt) : undefined,
    };
  }
}
