import { LiveSessionDomainError } from './live-session.errors';
import {
  canSeeVisibility,
  GameplayInteractionPlugin,
  InteractionActorProjection,
} from './gameplay-interaction.plugin';
import { EligibleParticipant } from './team-action-assignment';

export type GameplayStateValue = string | number | boolean | null;
export type GameplayModeState = Record<string, GameplayStateValue>;
export type GameplayCommandPayload = Record<string, GameplayStateValue>;

/**
 * The safe, capability-shaped identity of one presentation surface.
 *
 * This is what a client is ever told about its own role in a multi-surface
 * fair-start: a capability keyword, never participant ids, never team ids, never
 * an assignment. Everything sensitive stays server-side; the client only learns
 * which of its surfaces it must acknowledge.
 */
export type PresentationSurfaceCapability = 'shared' | 'answering' | 'decision';

/**
 * Why a surface could not present.
 *
 * Deliberately a small closed set of keywords rather than a message: it is
 * projected to every client in the session, including the two teams, so it has
 * to be safe to render on a television. It names the *class* of failure so the
 * host knows which control to reach for — reload the clip, or let the browser
 * play it — and nothing about the asset that failed.
 */
export const PRESENTATION_FAILURE_REASONS = [
  /** The asset could not be fetched or decoded: 404, wrong type, bad bytes. */
  'media-unavailable',
  /** It could be fetched, but browser policy refuses to play it unprompted. */
  'autoplay-blocked',
  /** Nobody reported anything in time; the mechanic's policy is to not start. */
  'readiness-timeout',
] as const;
export type PresentationFailureReason =
  (typeof PRESENTATION_FAILURE_REASONS)[number];

/**
 * What the server does when a held presentation runs out of time.
 *
 * The default is `activate`, which is the behaviour every fair-start mechanic
 * had before a failure outcome existed: a late screen costs the room its
 * buffering, not its question. That is right when the content is already on
 * screen and the barrier only guarded layout — a board, a grid, a prompt.
 *
 * `fail` is for content the question cannot be asked without. Starting a
 * ten-second blind window on a clip nobody can hear is not a degraded
 * question, it is an unanswerable one, so اقرأ خصمك asks for `fail` when the
 * held item carries audio — and for `activate` when it does not.
 */
export type PresentationTimeoutPolicy = 'activate' | 'fail';

/**
 * One surface that must acknowledge before a multi-surface mechanic activates.
 *
 * `capability` is the only thing projected to any client. `participantId` is a
 * server-side binding — the current answerer, the current decider — used to
 * confirm that the ack actually came from the right actor; it is derived from
 * committed state at the moment readiness is evaluated.
 */
export interface PresentationSurfaceRequirement {
  capability: PresentationSurfaceCapability;
  /** Server-derived binding for participant-bound surfaces. */
  participantId?: string;
  /** Server-derived team binding when any eligible teammate may acknowledge. */
  teamId?: string;
}

export type GameplayAuthorizationRequirement =
  | 'controller'
  | 'connected-player'
  | 'active-team-player'
  | 'controller-or-active-team-player'
  | 'controller-or-active-participant'
  /**
   * The host, or **any** connected team player on either team.
   *
   * Distinct from `controller-or-active-participant`, which admits only the one
   * participant the round has made active. Used where an action belongs to the
   * table rather than to a turn — replaying a shared audio clip, where both
   * teams are listening to the same thing and either may ask to hear it again.
   */
  | 'controller-or-connected-player'
  /**
   * The host, or the one player اقرأ خصمك names to move past a held reveal:
   * the answering team's captain while connected, else that team's connected
   * `ryo.answer` holder (see `ryoNavigator`). Nobody else on either team.
   */
  | 'controller-or-ryo-navigator'
  /**
   * The host, or the one player the mechanic names to move the room on past a
   * held reveal right now (see `currentNavigator`): «اقرأ خصمك» answers with
   * `ryoNavigator`, «مين أقرب» with `closestNavigator`. Nobody else.
   */
  | 'controller-or-navigator'
  | 'active-participant'
  | 'observer-safe'
  | 'internal';

export type GameplaySessionEffect =
  | {
      type: 'start-team-turn';
      teamId: string;
      reason: string;
      /**
       * When the team's clock begins to burn, if not at once. The turn is the
       * team's from now, but the clock does not consume before this instant —
       * القنبلة starts its first team's clock when the question appears after
       * the one-time count, not when the count begins.
       */
      clockStartsAt?: Date;
    }
  | { type: 'pause-active-turn' }
  | { type: 'resume-active-turn' }
  | {
      type: 'switch-active-team';
      teamId: string;
      reason: string;
      /** When the receiving team's clock begins to burn, if not at once. */
      clockStartsAt?: Date;
    }
  | { type: 'stop-active-turn'; reason: string }
  | { type: 'finish-live-session'; reason: string }
  | {
      type: 'adjust-active-team-time';
      deltaMs: number;
      /** When a clock left running burns again, if not at once. */
      clockStartsAt?: Date;
    }
  | { type: 'emit-runtime-event'; eventType: string };

export interface GameplayPluginContext {
  sessionId: string;
  runtimeId: string;
  roundId?: string;
  activeTeamId?: string;
  activeParticipantId?: string;
  /**
   * The participant who actually issued this command, resolved from the
   * authenticated actor by the session layer. A turn-based mechanic reads
   * `activeParticipantId`; a simultaneous one needs to know who is speaking.
   */
  submitterParticipantId?: string;
  /**
   * Every player the session currently considers connected, as the assignment
   * layer sees them. Present for mechanics that hand one authoritative action to
   * one participant (see `team-action-assignment`); a mechanic that does not opt
   * in simply ignores it.
   */
  eligibleParticipants?: readonly EligibleParticipant[];
  initialState?: GameplayModeState;
  runtimeState?: GameplayModeState;
  /**
   * The active interaction's authoritative deadline, where the round has one.
   *
   * A mode command issued during a timed interaction may need to refuse once
   * the window has closed, and the deadline lives on the interaction rather
   * than in mode state. Supplied by the session layer; mechanics without a
   * timed command ignore it.
   */
  interactionDeadlineAt?: Date;
  /** When the active interaction's question is first shown, if it says so. */
  interactionVisibleFrom?: Date;
  /**
   * On القنبلة's `expire-team`: the instant the holder's clock ran out, which
   * can be earlier than `now`. Absent when a skip's penalty spent it.
   */
  clockRanOutAt?: Date;
  /**
   * True while a multi-surface mechanic has not yet activated its first
   * presentation. A mechanic that holds its initial item's clock until every
   * required surface is ready reads this to omit its playable deadline so the
   * scheduler stays unarmed until activation re-anchors it.
   */
  awaitingPresentationActivation?: boolean;
  /** Server-owned command time; reducers must never consult the wall clock. */
  now?: Date;
  /**
   * True only when the server's own application code issued this command
   * in-process. Server-side suppliers act *as* the session controller, which is
   * also the host's user, so the actor alone cannot tell a server conclusion
   * from a host's request. No socket or HTTP request can set this.
   */
  serverOwnedCommand?: boolean;
  /**
   * Which presentation activation is running when `activatePresentation` is
   * invoked. `initial` (the default when omitted) is the one-time launch
   * activation whose truth is `presentationActivatedAt`; `recurring` is a later
   * `currentPresentation` generation. A plugin re-anchors its playable deadline
   * from `now` either way, but must read this — never `presentationActivatedAt` —
   * to tell a recurring activation from the initial one.
   */
  presentationKind?: 'initial' | 'recurring';
  /** The recurring presentation generation being activated (recurring only). */
  presentationGeneration?: number;
  /** Server-derived participant identities whose surfaces acknowledged this activation. */
  presentationReadyParticipantIds?: readonly string[];
}

/**
 * Every mode command a plugin can answer to.
 *
 * `availableActions` has to ask each plugin about commands *by name* — the
 * plugin contract is a lookup, not an enumeration — so this list is what tells a
 * client which buttons it may show. A command missing from here is invisible:
 * the server would accept it, but no phone would ever be told it could send it,
 * which is exactly how Top 5's decision buttons disappeared once `assign-card`
 * became `decide-card`. `gameplay-mode.registry.spec.ts` keeps it complete.
 */
export const MODE_COMMAND_TYPES: readonly string[] = [
  // Moving XO (Puzzles Signature): the answer, the board move, both server-owned
  // clocks, the puzzle the server drew, and the honest end when none remain.
  'submit-moving-xo-answer',
  'place-moving-xo-mark',
  'expire-moving-xo-question',
  'expire-moving-xo-placement',
  'open-moving-xo-question',
  'exhaust-moving-xo-content',
  // خمّن المخفي: the guess, the turn clock, and the host moving past a round.
  'submit-qassa-athar-guess',
  'expire-qassa-athar-turn',
  'advance-qassa-athar',
  // Neutral reference mode.
  'advance-phase',
  // Bomb.
  'submit-answer',
  'skip',
  'expire-team',
  // Bomb's Start, offered to the host and to the phone that picked it.
  'start-bomb-challenge',
  // The room's screen about a sound question's clip: ready, blocked, failed.
  'report-bomb-clip',
  // Top 5.
  'decide-card',
  'skip-card',
  'expire-top5-card',
  // Top 5, «ازرعوا الفخ»: the traps as they are chosen, planting them, the one
  // name of a turn, and the server's own wake-up.
  'set-top5-traps',
  'plant-top5-traps',
  'pick-top5-name',
  'expire-top5-phase',
  // ركّبها.
  'submit-candidate',
  'expire-race',
  // اقرأ خصمك: past an item's reveal, by the host or when the hold ends.
  'advance-ryo-item',
  'lock-ryo-read',
  'change-ryo-read',
  'end-ryo-confrontation',
  // مين أقرب.
  'submit-estimate',
  'advance-closest-item',
  'expire-closest-item',
  'receive-voice-take',
  'record-voice-verdict',
  // بدليل واحد.
  'submit-one-clue-answer',
  'advance-one-clue-item',
  'expire-one-clue-stage',
  // الكومبو.
  'submit-combo-answer',
  'cash-out-combo',
  'continue-combo',
  'arm-combo-break',
  'advance-combo-run',
  'expire-combo-question',
  'expire-combo-decision',
  'expire-combo-break-reveal',
  // المرحلة: a difficulty choice, the server-supplied question, the answer, the
  // clock, the turn, and the honest end when no content remains.
  'choose-marhala-difficulty',
  'open-marhala-question',
  'submit-marhala-answer',
  'expire-marhala-question',
  'roll-marhala-dice',
  'expire-marhala-roll',
  'expire-marhala-difficulty',
  'advance-marhala-turn',
  'refresh-marhala-availability',
  'exhaust-marhala-content',
  // القطعة الدخيلة.
  'claim-odd-piece-hotspot',
  'submit-odd-piece-hotspot',
  'advance-odd-piece-hotspot',
  'expire-odd-piece-hotspot-discussion',
  'expire-odd-piece-hotspot-answer',
  // القطها.
  'claim-laqatha',
  'submit-laqatha',
  'advance-laqatha',
  'expire-laqatha-phase',
  // من أول نغمة.
  'submit-first-note-bid',
  'pass-first-note-bid',
  'submit-first-note-answer',
  'advance-first-note',
  // The answering team plays the clip on the shared screen. Presentation only.
  'play-first-note-clip',
  // اكشفني: the region a team spends its initiative on, the open answer race,
  // the host's advance, and the technical safety expiry.
  'reveal-ekshifni-region',
  'submit-ekshifni',
  'advance-ekshifni',
  'expire-ekshifni-image',
  // لا تحرقها: the dish captain's two card commands, the commit, the host's
  // advance past the reveal, and the dish window running out.
  'select-la-tahriqha-ingredient',
  'deselect-la-tahriqha-ingredient',
  'lock-la-tahriqha-dish',
  'advance-la-tahriqha',
  'expire-la-tahriqha-dish',
  // رسالة من المسافر: the traveller's photo, the pin, its lock, the server's
  // wake-up, and moving on.
  'ready-travel-call-photo',
  'send-travel-call-message',
  'place-travel-call-pin',
  'lock-travel-call-pin',
  'finish-travel-call-description',
  'claim-travel-call-reading',
  'finish-travel-call-reading',
  'expire-travel-call',
  'advance-travel-call',
  // اقرأ خصمك: replay the shared audio clip. Presentation only — it moves no
  // phase, no clock and no score.
  'request-ryo-replay',
  // رسمسح.
  'pick-eraser-word',
  'guess-eraser-word',
  'expire-eraser',
  'advance-eraser',
];

export interface GameplayCommandDefinition {
  type: string;
  authorization: GameplayAuthorizationRequirement;
  allowedRoundStatuses: Array<'active' | 'paused'>;
  validatePayload(payload: GameplayCommandPayload): GameplayCommandPayload;
}

/**
 * How a mechanic's own deadline is expired, declared by the mechanic itself.
 *
 * This exists so the deadline reducer is not a list of mode keys that somebody
 * has to remember to extend. A mechanic that keeps a clock says so here; the
 * lifecycle infrastructure reads the declaration and guarantees a timer. A
 * mechanic that has no clock declares nothing and is never armed.
 *
 * Interaction deadlines are deliberately *not* declared: any mechanic that
 * publishes `prompt.deadlineAt` is already telling clients to run a countdown,
 * and the reducer enforces every one of those without being told. Declare here
 * only when the deadline instant lives outside the interaction.
 */
export type GameplayDeadlineDeclaration =
  | {
      /** The instant lives on `runtimeState.deadlineAt` as an ISO string. */
      readonly source: 'runtime-state';
      /** The mode command that expires it. `command()` must answer to it. */
      readonly commandType: string;
      /**
       * The `runtimeState.phase` values in which the deadline is live. A
       * mechanic that keeps `deadlineAt` populated after the clock stops
       * mattering — "ركّبها" does — relies on this to stay unarmed.
       */
      readonly activePhases: readonly string[];
      /**
       * Phases that expire through a *different* command than `commandType`.
       *
       * A mechanic with one window omits this and nothing changes. A mechanic
       * with more than one — Moving XO answers for 15s and then places for 10s —
       * names the command for each extra phase here, so one scheduler still owns
       * every clock and the reducer stays the single derivation. The keys are
       * armed phases in their own right: `activePhases` need not repeat them.
       */
      readonly commandTypeByPhase?: Readonly<Record<string, string>>;
      /**
       * Opt into fair-start: the deadline stays unarmed until the runtime records
       * `presentationActivatedAt`, so slow client cold-start never burns gameplay
       * time. A mechanic that opts in must implement `activatePresentation` to
       * re-anchor its deadline to activation time.
       */
      readonly requiresPresentationActivation?: boolean;
    }
  | {
      /**
       * The instant is the active team's remaining session clock rather than
       * anything on the runtime. Bomb is the only mechanic that burns the
       * session's own clock, so it is the only one that answers this way.
       */
      readonly source: 'session-clock';
      readonly commandType: string;
      readonly requiresPresentationActivation?: boolean;
      /**
       * Holds that replace the clock deadline while they last: when
       * `runtimeState[stateField]` holds an ISO instant, that instant is the
       * deadline and `commandType` ends it. Bomb's final boom, and the beat
       * that shows its last answer.
       */
      readonly holds?: ReadonlyArray<{
        readonly stateField: string;
        readonly commandType: string;
      }>;
    };

export interface GameplayCommandResult {
  runtimeState: GameplayModeState;
  roundState: GameplayModeState;
  eventType: string;
  eventPayload: GameplayModeState;
  effects: GameplaySessionEffect[];
  /** Ask the aggregate to open a fresh recurring Fair-Start checkpoint. */
  prepareNextPresentation?: boolean;
  /**
   * Who is authoritative for the team action this command opened, when the
   * mechanic opted into single-participant team authority. The session layer
   * writes it onto the round, which is what `active-participant` authorisation
   * then reads — so the server, and only the server, decides who may act next.
   *
   * `null` says nobody may: the mechanic is moving on by itself («أفضل 5»
   * placing its last cards), and no phone is to be offered a command.
   */
  assignment?: { teamId: string; participantId: string } | null;
  /**
   * The command completed a setup that was holding the one-time presentation
   * activation (see `presentationActivationHeld`). The session layer activates
   * in the same transaction when every required surface has already
   * acknowledged — otherwise the next acknowledgement activates as usual.
   */
  activatePresentationIfReady?: boolean;
  /**
   * The command opens the next item of an interaction mechanic (اقرأ خصمك after
   * its reveal). The session layer prepares the prompt from `input` through the
   * plugin's own `interaction.preparePrompt`, in the same transaction, and opens
   * it unless the item is held for its presentation surfaces.
   */
  nextInteraction?: {
    activeTeamId: string;
    activeParticipantId?: string;
    input: GameplayCommandPayload;
    awaitingPresentationActivation: boolean;
  };
}

export interface GameplayPresentationActivationResult {
  runtimeState: GameplayModeState;
  effects?: readonly GameplaySessionEffect[];
  /**
   * Optional re-presentation of a prepared interaction at activation time.
   *
   * A multi-surface mechanic holds its first item's interaction in `prepared`
   * so that nothing can be submitted and no clock runs before every required
   * surface is ready. When activation fires, the mechanic asks to open it and
   * (re-)anchor its deadline to the activation instant. The runtime applies
   * this inside the same authoritative transaction as `presentationActivatedAt`,
   * so the playable window starts exactly at activation and never at launch.
   */
  interaction?: {
    status: 'open';
    deadlineAt?: Date;
    visibleFrom?: Date;
  };
}

export interface GameplayModePlugin {
  readonly key: string;
  readonly version: number;
  readonly stateSchemaVersion: number;
  createInitialRuntimeState(context: GameplayPluginContext): GameplayModeState;
  createInitialRoundState(context: GameplayPluginContext): GameplayModeState;
  validateRuntimeState(state: GameplayModeState): GameplayModeState;
  validateRoundState(state: GameplayModeState): GameplayModeState;
  command(type: string): GameplayCommandDefinition | undefined;
  handleCommand(
    context: GameplayPluginContext,
    command: {
      type: string;
      payload: GameplayCommandPayload;
      runtimeState: GameplayModeState;
      roundState: GameplayModeState;
    },
  ): GameplayCommandResult;
  projectRuntimeState(state: GameplayModeState): GameplayModeState;
  /**
   * The runtime as *this* actor may see it.
   *
   * Optional and additive: a mechanic where everyone sees the same thing keeps
   * using `projectRuntimeState`. A mechanic that hands each participant private
   * information implements this instead, so the split lives with the mechanic
   * that owns the secret rather than in a snapshot mapper.
   */
  /**
   * The authored item the player is looking at right now (optional, additive).
   *
   * An opinion about a question belongs to that question, and only the mechanic
   * knows which of its items is on screen at this moment — that state is its
   * own shape. Answering here lets ONE shared control on the phone carry the
   * opinion for every mechanic, instead of each panel growing its own and nine
   * of them being forgotten.
   *
   * Return the content item's id, the same id the content engine stores, not a
   * composite or an index. A mechanic that omits this shows no verdict control,
   * which is the right answer for one whose round is not a single authored item.
   */
  currentContentItemId?(
    runtimeState: GameplayModeState,
    roundState: GameplayModeState,
  ): string | undefined;
  /**
   * The Scope name of the question on screen, for a mechanic that draws its
   * questions after launch (المرحلة, Moving XO) and so carries the name on the
   * drawn question itself. The launch-time map is asked first.
   */
  currentScopeName?(
    runtimeState: GameplayModeState,
    roundState: GameplayModeState,
  ): string | undefined;
  /**
   * Every content item this runtime will play, however its state holds them.
   *
   * Asked once at creation, so the Scope each question came from can be named
   * on the snapshot without a lookup while a match is running — the snapshot
   * is synchronous and reaches no database, and the badge on the question
   * card has to change from question to question inside one challenge.
   *
   * A mechanic that omits this names no Scope, and the card shows none. That
   * is the right answer for a round that is not an authored item at all.
   */
  contentItemIds?(runtimeState: GameplayModeState): string[];
  projectRuntimeStateForActor?(
    state: GameplayModeState,
    actor: InteractionActorProjection,
  ): GameplayModeState;
  /**
   * Multi-surface fair-start requirement (optional, additive).
   *
   * A mechanic that needs *more than one* surface to have acknowledged before it
   * may present returns the current required set, derived from committed state
   * (who the current answerer/decider are, etc.). The gateway validates each ack
   * against this set and the runtime activates only once every surface has acked.
   *
   * A mechanic that omits this keeps today's single-surface contract: any
   * controller or actionable team-player acknowledgement activates it. Absence is
   * the safe default; nothing about existing mechanics changes.
   */
  requiredPresentationSurfaces?(context: {
    runtimeState: GameplayModeState;
    roundState: GameplayModeState;
  }): PresentationSurfaceRequirement[] | undefined;
  /**
   * What this mechanic wants when a held presentation times out.
   *
   * Optional and additive: a mechanic that does not answer keeps `activate`,
   * which is exactly what every fair-start mechanic did before failure existed.
   * Answered per held item, because the right policy can depend on what is
   * being held — اقرأ خصمك fails an audio item and activates a text one from
   * the same hook.
   */
  presentationTimeoutPolicy?(context: {
    runtimeState: GameplayModeState;
    roundState: GameplayModeState;
  }): PresentationTimeoutPolicy;
  /**
   * Fair-start hook (optional, additive): return the mode runtime state after
   * presentation activation. Mechanics with runtime-owned clocks can re-anchor
   * their deadline to activation time; mechanics whose deadline lives on session
   * state can return canonical session effects to apply in the same transaction.
   */
  activatePresentation?(
    state: GameplayModeState,
    now: Date,
    context: GameplayPluginContext,
  ): GameplayModeState | GameplayPresentationActivationResult;
  /**
   * Optional and additive: the mechanic still owes a setup before play may
   * start (Bomb's initial holders). While true, the one-time presentation
   * activation is held — surfaces' acknowledgements are recorded, but nothing
   * activates and no clock starts, not even on the barrier timeout.
   */
  presentationActivationHeld?(state: GameplayModeState): boolean;
  /**
   * What surfaces may see while activation is held for that setup. Merged
   * into the safe `awaitingPresentation` shell; must carry no content.
   */
  projectPresentationPreparation?(state: GameplayModeState): GameplayModeState;
  /**
   * When the activation barrier began, if not at round start — Bomb counts
   * its screen wait from the host's Start, not from launch.
   */
  presentationBarrierStartedAt?(state: GameplayModeState): string | undefined;
  projectRoundState(state: GameplayModeState): GameplayModeState;
  /**
   * Which content items this runtime has authoritatively **presented** so far.
   *
   * Optional and additive: a mechanic that does not answer simply never burns
   * content, which is the safe default.
   *
   * The distinction this exists to draw is that **selection is not exposure**. A
   * mechanic may draw, plan, or reserve far more content than a team reaches —
   * Combo plans eight questions for a run that may end at two, Bomb selects up to
   * thirty items for a clock that may expire at seven. Only what a player was
   * actually shown may be spent. So this returns the *cumulative* presented set
   * for the state as committed, never the plan.
   *
   * Cumulative rather than incremental on purpose: re-reporting the same items is
   * harmless because the ledger is idempotent, and it means a write that failed on
   * an earlier mutation is repaired by the next one.
   *
   * `orderedContentItemIds` is the Match's own ordered binding for this
   * challenge, for mechanics whose runtime deliberately does not carry content
   * ids — Bomb strips them so the plugin never learns what a ContentItem is, and
   * answers by position instead.
   */
  presentedContentItemIds?(input: {
    runtimeState: GameplayModeState;
    roundState: GameplayModeState;
    orderedContentItemIds: readonly string[];
    /** Now, for a mechanic whose item counts only after a moment on screen. */
    now?: Date;
  }): string[];
  /**
   * The next `limit` media files after the item on screen, for a shared screen
   * to decode before they are due. Addresses only: never a prompt, an
   * alternative text or an answer.
   */
  upcomingMedia?(
    runtimeState: GameplayModeState,
    roundState: GameplayModeState,
    limit: number,
  ): ReadonlyArray<{ type: 'image' | 'audio'; url: string }>;
  /**
   * What this mechanic does when a player comes or goes, or the host names a
   * captain, for one that keeps its own roles instead of `teamActionJson`.
   *
   * Returns the state to save, or null when nothing changes: it is asked again
   * by every connection and by a periodic scan. It may move `deadlineAt`; the
   * caller tells the scheduler. Absent means the shared assignment decides.
   */
  onRosterChanged?(
    state: GameplayModeState,
    input: {
      participants: readonly EligibleParticipant[];
      now: Date;
      captain?: { teamId: string; captainId: string | undefined };
    },
  ): GameplayModeState | null;
  readonly interaction?: GameplayInteractionPlugin;
  /**
   * This mechanic's own deadline contract, when it keeps a clock outside its
   * interaction. Absent means "this mechanic has no runtime-owned deadline" —
   * which is a real answer, not an oversight, and `gameplay-deadline.wiring.spec`
   * makes every mechanic state it explicitly.
   */
  readonly deadline?: GameplayDeadlineDeclaration;
}

const phases = ['waiting', 'presenting', 'resolving', 'completed'] as const;
type ReferencePhase = (typeof phases)[number];

function validatePhaseState(state: GameplayModeState): GameplayModeState {
  if (
    Object.keys(state).length !== 1 ||
    typeof state.phase !== 'string' ||
    !phases.includes(state.phase as ReferencePhase)
  ) {
    throw new LiveSessionDomainError(
      'INVALID_MODE_STATE',
      'Reference mode state must contain one supported phase',
    );
  }
  return { phase: state.phase };
}

export const CORE_ROUND_RUNTIME_PLUGIN: GameplayModePlugin = {
  key: 'core-round-runtime',
  version: 1,
  stateSchemaVersion: 1,
  createInitialRuntimeState: () => ({ phase: 'waiting' }),
  createInitialRoundState: () => ({ phase: 'waiting' }),
  validateRuntimeState: validatePhaseState,
  validateRoundState: validatePhaseState,
  command: (type) =>
    type === 'advance-phase'
      ? {
          type,
          authorization: 'controller-or-active-team-player',
          allowedRoundStatuses: ['active'],
          validatePayload(payload) {
            if (Object.keys(payload).length > 0) {
              throw new LiveSessionDomainError(
                'INVALID_GAMEPLAY_COMMAND',
                'advance-phase does not accept a payload',
              );
            }
            return {};
          },
        }
      : undefined,
  handleCommand(context, command) {
    const state = validatePhaseState(command.roundState);
    const index = phases.indexOf(state.phase as ReferencePhase);
    if (index < 0 || index >= phases.length - 1) {
      throw new LiveSessionDomainError(
        'MODE_COMMAND_UNAVAILABLE',
        'The neutral phase cannot advance further',
      );
    }
    const phase = phases[index + 1];
    return {
      runtimeState: validatePhaseState({ phase }),
      roundState: validatePhaseState({ phase }),
      eventType: 'round-state-changed',
      eventPayload: { phase },
      effects: [
        { type: 'emit-runtime-event', eventType: 'neutral-phase-advanced' },
      ],
    };
  },
  projectRuntimeState: validatePhaseState,
  projectRoundState: validatePhaseState,
  interaction: {
    submissionAuthorization: 'active-team-player',
    submissionPolicy: 'one-per-participant',
    preparePrompt(context, input, now) {
      if (
        Object.keys(input).some((key) => !['deadlineMs'].includes(key)) ||
        (input.deadlineMs !== undefined &&
          (typeof input.deadlineMs !== 'number' ||
            input.deadlineMs < 1_000 ||
            input.deadlineMs > 3_600_000))
      ) {
        throw new LiveSessionDomainError(
          'INVALID_INTERACTION_PROMPT',
          'Neutral prompt accepts only a deadline between 1 second and 1 hour',
        );
      }
      return {
        type: 'development-signal',
        schemaVersion: 1,
        publicPayload: { message: 'Send a signal' },
        participantPayload: { message: 'Send a signal' },
        hostPayload: { message: 'Send a signal', development: true },
        internalPayload: { internalPolicy: 'neutral-signal' },
        visibility: 'public',
        metadata: { development: true },
        visibleFrom: now,
        deadlineAt:
          typeof input.deadlineMs === 'number'
            ? new Date(now.getTime() + input.deadlineMs)
            : undefined,
      };
    },
    validatePrompt(prompt) {
      if (
        prompt.type !== 'development-signal' ||
        prompt.schemaVersion !== 1 ||
        prompt.publicPayload.message !== 'Send a signal'
      ) {
        throw new LiveSessionDomainError(
          'INVALID_INTERACTION_PROMPT',
          'Neutral prompt is invalid',
        );
      }
      return prompt;
    },
    validateSubmission(payload) {
      if (Object.keys(payload).length !== 1 || payload.signal !== 'ready') {
        throw new LiveSessionDomainError(
          'INVALID_INTERACTION_SUBMISSION',
          'Neutral submission must contain signal ready',
        );
      }
      return { signal: 'ready' };
    },
    projectPrompt(prompt, actor) {
      if (!canSeeVisibility(prompt.visibility, actor, {}, 'open')) {
        return undefined;
      }
      if (actor.controller) return prompt.hostPayload;
      if (actor.participantId) return prompt.participantPayload;
      return prompt.publicPayload;
    },
    projectSubmission(submission, actor) {
      if (
        !canSeeVisibility(
          submission.resultVisibility,
          actor,
          submission,
          submission.status,
        )
      ) {
        return undefined;
      }
      return {
        signal: submission.payload.signal ?? null,
        status: submission.status,
      };
    },
    createOutcome(submissions) {
      const selected = submissions
        .filter((submission) => submission.status === 'accepted')
        .map((submission) => submission.id);
      return {
        outcome: {
          type: 'development-signal-result',
          schemaVersion: 1,
          publicPayload: { state: 'resolved' },
          teamPayload: { state: 'resolved' },
          participantPayload: { state: 'resolved' },
          hostPayload: { state: 'resolved', selectedCount: selected.length },
          privatePayload: { processed: true },
          completionReason: 'host-resolved',
          selectedSubmissionIds: selected,
        },
        effects: [
          {
            type: 'switch-active-team',
            teamId: '',
            reason: 'neutral-interaction-resolved',
          },
        ],
      };
    },
    validateOutcome(outcome) {
      if (
        outcome.type !== 'development-signal-result' ||
        outcome.schemaVersion !== 1 ||
        outcome.publicPayload.state !== 'resolved'
      ) {
        throw new LiveSessionDomainError(
          'INVALID_INTERACTION_OUTCOME',
          'Neutral outcome is invalid',
        );
      }
      return outcome;
    },
    projectOutcome(outcome, actor) {
      if (actor.controller) return outcome.hostPayload;
      if (actor.participantId) return outcome.participantPayload;
      return outcome.publicPayload;
    },
  },
};
