import { nestedContentIdsIn } from './gameplay-content-ids';
import { matchSpokenAnswer } from '../../../common/utils/spoken-answer-matching.util';
import {
  rivalNamesOf,
  type SpokenRivals,
} from '../../../common/utils/spoken-rivals.util';
import {
  GameplayCommandPayload,
  GameplayModePlugin,
  GameplayModeState,
  GameplayPluginContext,
  GameplayCommandResult,
} from './gameplay-mode.plugin';
import { LiveSessionDomainError } from './live-session.errors';
import {
  assertChallengeItemVisible,
  challengeCountVisibleFrom,
} from './challenge-count';

/**
 * How many of the speech engine's other guesses a submission may carry.
 *
 * Browser recognition returns a ranked list, and in a room with eight people
 * talking the word the player actually said is often second rather than first.
 * Taking the list is the cheapest accuracy available — the engine's own ranked
 * guesses, not a looser match on our side. Capped at five: the list is one
 * sentence heard five ways, never five answers — a player cannot write it.
 */
export const BOMB_MAX_VOICE_ALTERNATIVES = 5;

/**
 * What the phone measured about one spoken attempt — which engine, how long
 * from the first sound to the send, how it ended. Opaque to the mechanic: it
 * is carried to the server's log so a playtest that says "it was slow" or "it
 * went deaf" can be read back per device. Never judged, never stored.
 */
export const BOMB_MAX_CLIENT_JSON_LENGTH = 600;
export const BOMB_MAX_MIC_EVIDENCE_LENGTH = 300;

export function compactMicEvidence(value: unknown): string | undefined {
  if (typeof value !== 'string' || !value.trim()) return undefined;
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    return undefined;
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return undefined;
  }
  const raw = parsed as Record<string, unknown>;
  const compact: Record<string, unknown> = {};
  if (typeof raw.src === 'string' && raw.src.trim()) {
    compact.src = raw.src.trim().slice(0, 32);
  }
  if (typeof raw.state === 'string' && raw.state.trim()) {
    compact.state = raw.state.trim().slice(0, 32);
  }
  if (typeof raw.eng === 'string' && raw.eng.trim()) {
    compact.eng = raw.eng.trim().slice(0, 32);
  }
  if (typeof raw.cont === 'boolean') {
    compact.cont = raw.cont;
  }
  if (typeof raw.engines === 'number' && Number.isFinite(raw.engines)) {
    compact.engines = Math.trunc(raw.engines);
  }
  if (Array.isArray(raw.errors)) {
    const errors = raw.errors
      .filter((entry): entry is string => typeof entry === 'string' && !!entry)
      .map((entry) => entry.slice(0, 48))
      .slice(-5);
    if (errors.length) compact.errors = errors;
  }
  if (!Object.keys(compact).length) return undefined;
  let json = JSON.stringify(compact);
  while (
    json.length > BOMB_MAX_MIC_EVIDENCE_LENGTH &&
    Array.isArray(compact.errors) &&
    compact.errors.length > 0
  ) {
    compact.errors = (compact.errors as string[]).slice(1);
    if (!(compact.errors as string[]).length) delete compact.errors;
    json = JSON.stringify(compact);
  }
  return json.length <= BOMB_MAX_MIC_EVIDENCE_LENGTH ? json : undefined;
}

function parseClientJson(value: unknown): string | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== 'string') {
    throw new LiveSessionDomainError(
      'INVALID_BOMB_ANSWER',
      'Client measurements must be a JSON string',
    );
  }
  // Too long is dropped rather than refused: a measurement must never cost a
  // player their answer.
  return value.length <= BOMB_MAX_CLIENT_JSON_LENGTH ? value : undefined;
}

/**
 * The authored answer bound, restated rather than imported.
 *
 * Same reasoning as `bomb-content.policy`: a live session must not depend on
 * the authoring module to know what a plausible answer looks like.
 */
const BOMB_MAX_SPOKEN_LENGTH = 120;

function parseVoiceAlternatives(value: unknown): string[] {
  if (value === undefined || value === null) return [];
  let parsed: unknown;
  try {
    parsed = typeof value === 'string' ? JSON.parse(value) : undefined;
  } catch {
    parsed = undefined;
  }
  if (!Array.isArray(parsed) || parsed.some((e) => typeof e !== 'string')) {
    throw new LiveSessionDomainError(
      'INVALID_BOMB_ANSWER',
      'Voice alternatives must be a JSON array of strings',
    );
  }
  return (parsed as string[])
    .map((entry) => entry.trim())
    .filter(
      (entry) => entry.length > 0 && entry.length <= BOMB_MAX_SPOKEN_LENGTH,
    )
    .slice(0, BOMB_MAX_VOICE_ALTERNATIVES);
}
import {
  BOMB_CHOOSE_HOLDER_COMMAND,
  BOMB_START_COMMAND,
  chooseBombHolder,
  connectedBombHolder,
  firstArrivalHolder,
  isBombHolderSetupComplete,
  isBombStarted,
  parseBombHolderSetup,
  startBombChallenge,
} from './bomb-holder-setup';

interface BombRuntimeQuestion {
  id: string;
  prompt: string;
  items: Array<{
    id?: string;
    /**
     * The item's own prompt. Optional so legacy Bomb questions — which carry a
     * single prompt for the whole run — keep working unchanged; the canonical
     * ContentItem path supplies one per item.
     */
    prompt?: string;
    media?: {
      type: 'none' | 'image' | 'audio';
      url?: string;
      altText?: string;
    };
    mediaType?: string;
    mediaUrl?: string;
    imageUrl?: string;
    altText?: string;
    acceptedAnswers: string[];
    rivals?: SpokenRivals;
  }>;
}

export interface BombItemOutcome {
  questionId: string;
  itemIndex: number;
  contentItemId?: string;
  teamId: string | null;
  prompt: string;
  submittedAnswer: string | null;
  correctAnswer: string;
  outcome: 'correct' | 'skipped' | 'timeout';
  /**
   * Who answered it: the player holding the bomb. Set on a correct answer
   * only, and absent on a record from before batch 7.
   */
  participantId?: string;
  /** When it was answered. Same rule as `participantId`. */
  answeredAt?: string;
}

/** Private outcome log; no wrong attempts or future pool entries are recorded. */
function recordOutcome(
  runtime: GameplayModeState,
  round: GameplayModeState,
  teamId: string | undefined,
  outcome: BombItemOutcome['outcome'],
  submittedAnswer: string | null = null,
  answeredBy?: { participantId?: string; now?: Date },
): GameplayModeState {
  const question = questions(runtime).find(
    (entry) => entry.id === round.questionId,
  );
  const item = question?.items[Number(round.itemIndex)];
  if (!item) return runtime;
  const history = JSON.parse(
    String(runtime.outcomeHistoryJson ?? '[]'),
  ) as BombItemOutcome[];
  return {
    ...runtime,
    outcomeHistoryJson: JSON.stringify([
      ...history,
      {
        questionId: String(round.questionId),
        itemIndex: Number(round.itemIndex),
        ...(item.id ? { contentItemId: item.id } : {}),
        teamId: teamId ?? null,
        prompt: String(round.prompt),
        submittedAnswer,
        // Canonical Bomb authoring stores its display spelling first; aliases stay private.
        correctAnswer: item.acceptedAnswers[0],
        outcome,
        ...(answeredBy?.participantId
          ? {
              participantId: answeredBy.participantId,
              ...(answeredBy.now
                ? { answeredAt: answeredBy.now.toISOString() }
                : {}),
            }
          : {}),
      },
    ]),
  };
}

/**
 * The latest outcome, as the room may see it. Public, unlike the private log.
 *
 * `correctAnswer` travels only with a correct answer: the team has just said it
 * aloud to the room, so nothing new leaks. A skip or a timeout never carries
 * it, because Bomb questions come back — `questionIndex` wraps around the list
 * (`advance`) — so an answer shown now could be read before it returns. A wrong
 * attempt never carries it either: the question is still live.
 *
 * The one timeout that does carry it is the final boom — the clock that ends
 * the challenge. Nothing is asked again after it, so the room is told what the
 * answer was.
 */
export interface BombLastOutcome {
  itemIndex: number;
  teamId: string | null;
  outcome: 'correct' | 'wrong' | 'skipped' | 'timeout';
  correctAnswer?: string;
  resolvedAt: string;
  /**
   * The clock ran out and ended the challenge. The room holds on this outcome
   * (the boom) until `boomUntil`, then the result screen follows.
   */
  boom?: true;
}

function lastOutcomeJson(
  round: GameplayModeState,
  teamId: string | undefined,
  outcome: BombLastOutcome['outcome'],
  now: Date | undefined,
  /** The boom that ends the challenge: nothing comes back after it. */
  final = false,
): string {
  const accepted = JSON.parse(String(round.answersJson)) as string[];
  const value: BombLastOutcome = {
    itemIndex: Number(round.itemIndex),
    teamId: teamId ?? null,
    outcome,
    ...((outcome === 'correct' || final) && typeof accepted[0] === 'string'
      ? { correctAnswer: accepted[0] }
      : {}),
    resolvedAt: (now ?? new Date()).toISOString(),
    ...(final ? { boom: true as const } : {}),
  };
  return JSON.stringify(value);
}

/** The furthest item the run has left behind, or -1 before the first. */
function lastLoggedItemIndex(state: GameplayModeState): number {
  try {
    const history = JSON.parse(
      String(state.outcomeHistoryJson ?? '[]'),
    ) as BombItemOutcome[];
    return Math.max(-1, ...history.map((entry) => entry.itemIndex));
  } catch {
    return -1;
  }
}

export function bombTerminalSummary(
  state: GameplayModeState,
): BombItemOutcome[] {
  if (!state.resultJson) return [];
  return JSON.parse(
    String(state.outcomeHistoryJson ?? '[]'),
  ) as BombItemOutcome[];
}

function questions(state: GameplayModeState): BombRuntimeQuestion[] {
  if (typeof state.questionsJson !== 'string') return [];
  try {
    const value: unknown = JSON.parse(state.questionsJson);
    if (!Array.isArray(value)) return [];
    return value as BombRuntimeQuestion[];
  } catch {
    return [];
  }
}

/**
 * Is the item on screen among what was heard? The reading that matched, or
 * nothing.
 *
 * One judgement for a finished answer and for a reading still being spoken
 * (see `ProbeBombAnswer`), so the two can never disagree. A loose match is
 * refused when what was heard is as near to another item of the same pool:
 * near names in one run must not answer for each other.
 */
export function matchBombAnswer(
  runtimeState: GameplayModeState,
  roundState: GameplayModeState,
  heard: readonly string[],
): string | undefined {
  const accepted = JSON.parse(String(roundState.answersJson)) as string[];
  const current = Number(roundState.itemIndex);
  const run = questions(runtimeState);
  const rivals = run.find((question) => question.id === roundState.questionId)
    ?.items[current]?.rivals;
  const otherAnswers = run.flatMap((question) =>
    question.items.flatMap((item, index) =>
      question.id === roundState.questionId && index === current
        ? []
        : (item.acceptedAnswers ?? []),
    ),
  );
  return matchSpokenAnswer(heard, accepted, {
    otherAnswers,
    rivalNames: rivalNamesOf(rivals),
  })?.heard;
}

function validateRuntime(state: GameplayModeState): GameplayModeState {
  const list = questions(state);
  if (
    state.phase !== 'ready' ||
    typeof state.questionIndex !== 'number' ||
    state.questionIndex < 0 ||
    list.length < 1
  ) {
    throw new LiveSessionDomainError(
      'INVALID_BOMB_RUNTIME_STATE',
      'Bomb runtime requires at least one prepared question',
    );
  }
  return {
    phase: 'ready',
    questionIndex: Math.trunc(state.questionIndex),
    questionsJson: JSON.stringify(list),
    ...(typeof state.outcomeHistoryJson === 'string'
      ? { outcomeHistoryJson: state.outcomeHistoryJson }
      : {}),
    // The challenge verdict, written once at completion. It has to live on the
    // runtime rather than the round: completing a round keeps only a summary
    // (id, sequence, reason) and discards the round body, so a winner recorded
    // there would vanish before the Match could read it.
    ...(typeof state.resultJson === 'string'
      ? { resultJson: state.resultJson }
      : {}),
    // Each team's bomb holder, chosen before the first picture.
    ...(typeof state.holderSetupJson === 'string'
      ? { holderSetupJson: state.holderSetupJson }
      : {}),
    ...(typeof state.lastOutcomeJson === 'string'
      ? { lastOutcomeJson: state.lastOutcomeJson }
      : {}),
    // When the first picture appears, after the one-time count. Set once at
    // activation; the first team's clock starts burning at this instant.
    ...(typeof state.visibleFrom === 'string'
      ? { visibleFrom: state.visibleFrom }
      : {}),
    // Until when the final boom stays on screen before the result.
    ...(typeof state.boomUntil === 'string'
      ? { boomUntil: state.boomUntil }
      : {}),
    // Who picked this challenge, so the picker's phone may press Start.
    ...(typeof state.pickingTeamId === 'string'
      ? { pickingTeamId: state.pickingTeamId }
      : {}),
    ...(typeof state.pickerParticipantId === 'string'
      ? { pickerParticipantId: state.pickerParticipantId }
      : {}),
  };
}

function validateRound(state: GameplayModeState): GameplayModeState {
  const requiredStrings = ['phase', 'questionId', 'prompt'];
  if (
    requiredStrings.some((key) => typeof state[key] !== 'string') ||
    typeof state.itemIndex !== 'number' ||
    typeof state.itemCount !== 'number' ||
    typeof state.answersJson !== 'string'
  ) {
    throw new LiveSessionDomainError(
      'INVALID_BOMB_ROUND_STATE',
      'Bomb round state is incomplete',
    );
  }
  const mediaType =
    typeof state.mediaType === 'string'
      ? state.mediaType
      : state.imageUrl
        ? 'image'
        : 'none';
  const mediaUrl =
    typeof state.mediaUrl === 'string'
      ? state.mediaUrl
      : typeof state.imageUrl === 'string'
        ? state.imageUrl
        : '';
  const imageUrl =
    typeof state.imageUrl === 'string'
      ? state.imageUrl
      : mediaType === 'image'
        ? mediaUrl
        : '';
  const altText = typeof state.altText === 'string' ? state.altText : '';

  return {
    // How the round ended, once it has. `clock-expired` is what tells the
    // completion step to award the other team rather than compare clocks.
    ...(typeof state.endedBy === 'string' ? { endedBy: state.endedBy } : {}),
    phase: state.phase,
    questionId: state.questionId,
    prompt: state.prompt,
    itemIndex: Math.trunc(state.itemIndex),
    itemCount: Math.trunc(state.itemCount),
    mediaType,
    mediaUrl,
    imageUrl,
    altText,
    answersJson: state.answersJson,
  };
}

function initialRound(context: GameplayPluginContext): GameplayModeState {
  const runtime = context.runtimeState
    ? validateRuntime(context.runtimeState)
    : undefined;
  const list = runtime ? questions(runtime) : [];
  const index = Number(runtime?.questionIndex ?? 0) % list.length;
  const question = list[index];
  const item = question?.items[0];
  if (!question || !item) {
    throw new LiveSessionDomainError(
      'BOMB_QUESTION_UNAVAILABLE',
      'No prepared Bomb question is available for this round',
    );
  }
  const mediaType =
    item.media?.type ?? item.mediaType ?? (item.imageUrl ? 'image' : 'none');
  const mediaUrl = item.media?.url ?? item.mediaUrl ?? item.imageUrl ?? '';
  const altText = item.media?.altText ?? item.altText ?? '';

  return validateRound({
    phase: 'presenting',
    questionId: question.id,
    // Per-item where authored, falling back to the question-level prompt so a
    // legacy Bomb run behaves exactly as before.
    prompt: item.prompt ?? question.prompt,
    itemIndex: 0,
    itemCount: question.items.length,
    mediaType,
    mediaUrl,
    imageUrl: item.imageUrl ?? (mediaType === 'image' ? mediaUrl : ''),
    altText,
    answersJson: JSON.stringify(item.acceptedAnswers),
  });
}

function advance(
  runtimeState: GameplayModeState,
  roundState: GameplayModeState,
) {
  const runtime = validateRuntime(runtimeState);
  const round = validateRound(roundState);
  const list = questions(runtime);
  const question = list.find((candidate) => candidate.id === round.questionId);
  const nextIndex = Number(round.itemIndex) + 1;
  const item = question?.items[nextIndex];
  if (!question || !item) {
    return {
      runtimeState: validateRuntime({
        ...runtime,
        questionIndex: (Number(runtime.questionIndex) + 1) % list.length,
      }),
      roundState: validateRound({
        ...round,
        phase: 'completed',
        itemIndex: Number(round.itemCount),
        mediaType: 'none',
        mediaUrl: '',
        imageUrl: '',
        altText: '',
        answersJson: '[]',
      }),
    };
  }
  const mediaType =
    item.media?.type ?? item.mediaType ?? (item.imageUrl ? 'image' : 'none');
  const mediaUrl = item.media?.url ?? item.mediaUrl ?? item.imageUrl ?? '';
  const altText = item.media?.altText ?? item.altText ?? '';

  return {
    runtimeState: runtime,
    roundState: validateRound({
      ...round,
      itemIndex: nextIndex,
      // The prompt travels with the item, so advancing changes the question
      // being asked and not just the picture.
      prompt: item.prompt ?? round.prompt,
      mediaType,
      mediaUrl,
      imageUrl: item.imageUrl ?? (mediaType === 'image' ? mediaUrl : ''),
      altText,
      answersJson: JSON.stringify(item.acceptedAnswers),
    }),
  };
}

/** The team the bomb crosses to, from the setup's two teams. */
function otherTeam(
  runtimeState: GameplayModeState,
  activeTeamId: string | undefined,
): string | undefined {
  return parseBombHolderSetup(runtimeState)?.teams.find(
    (team) => team.teamId !== activeTeamId,
  )?.teamId;
}

function parseOptionalItemIndex(
  value: unknown,
  errorCode: string,
): number | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value === 'number' && Number.isInteger(value) && value >= 0) {
    return value;
  }
  if (typeof value === 'string' && /^\d+$/.test(value.trim())) {
    return Number(value.trim());
  }
  throw new LiveSessionDomainError(
    errorCode,
    'Bomb itemIndex must be a non-negative integer',
  );
}

function emptyPayload(payload: GameplayCommandPayload) {
  if (Object.keys(payload).length) {
    throw new LiveSessionDomainError(
      'INVALID_GAMEPLAY_COMMAND',
      'This Bomb command does not accept a payload',
    );
  }
  return {};
}

/**
 * What a skip costs the team holding the bomb. The frontend mirrors it once, in
 * `frontend/src/features/live-game-session/bomb-rules.ts`.
 */
export const BOMB_SKIP_PENALTY_SECONDS = 3;
/** Stable runtime key. Persisted state and tests depend on it. */
export const BOMB_MODE_KEY = 'bomb';
/**
 * How long the final boom holds the room before the result screen, in ms.
 * Owner playtest 2026-12-18: the challenge went straight to the result and the
 * boom was never seen or heard.
 */
export const BOMB_BOOM_HOLD_MS = Number(process.env.BOMB_BOOM_HOLD_MS ?? 3500);
/** The round phase while the final boom is on screen. */
export const BOMB_BOOM_PHASE = 'boom';
/** The server's own command that ends the boom and completes the challenge. */
export const BOMB_FINISH_BOOM_COMMAND = 'finish-bomb-boom';

export const BOMB_GAMEPLAY_PLUGIN: GameplayModePlugin = {
  key: BOMB_MODE_KEY,
  version: 1,
  stateSchemaVersion: 1,
  contentItemIds: (runtimeState) =>
    nestedContentIdsIn(runtimeState.questionsJson, 'items', 'id'),
  currentContentItemId: (runtimeState, roundState) => {
    try {
      const questions = JSON.parse(String(runtimeState.questionsJson));
      if (roundState.itemIndex == null) return undefined;
      const index = Number(roundState.itemIndex);
      if (!Array.isArray(questions) || !Number.isInteger(index) || index < 0)
        return undefined;
      const question = questions.find(
        (entry) => entry?.id === roundState.questionId,
      );
      const id = question?.items?.[index]?.id;
      return typeof id === 'string' && id ? id : undefined;
    } catch {
      return undefined;
    }
  },
  // Bomb is the one mechanic whose clock is the *session's* team clock rather
  // than anything on its own runtime, so it names the source instead of a phase.
  deadline: {
    source: 'session-clock',
    commandType: 'expire-team',
    requiresPresentationActivation: true,
    // While the final boom holds, the spent clock is not a deadline: the
    // boom's own end is.
    hold: { stateField: 'boomUntil', commandType: BOMB_FINISH_BOOM_COMMAND },
  },
  requiredPresentationSurfaces: () => [{ capability: 'shared' }],
  // Nothing plays, and neither clock runs, until both teams are READY and the
  // host has pressed Start Challenge.
  presentationActivationHeld: (state) =>
    !isBombHolderSetupComplete(state) || !isBombStarted(state),
  // The Fair-Start wait for the screen is counted from the host's Start, not
  // from launch: the setup is not a screen failing to load.
  presentationBarrierStartedAt: (state) =>
    parseBombHolderSetup(state)?.startedAt,
  projectPresentationPreparation: (state): GameplayModeState =>
    typeof state.holderSetupJson === 'string'
      ? { holderSetupJson: state.holderSetupJson }
      : {},
  // The first picture opens behind the shared one-time count. The first team
  // gets the turn now, but its clock starts burning only when the picture
  // appears — a future `startedAt`, so a reload mid-count derives the same
  // instant from the session clock and from `visibleFrom`.
  activatePresentation: (state, now, context) => {
    if (!context.activeTeamId) return state;
    const counted = context.presentationKind !== 'recurring';
    const visibleFrom = counted ? challengeCountVisibleFrom(now) : undefined;
    return {
      runtimeState: visibleFrom
        ? { ...state, visibleFrom: visibleFrom.toISOString() }
        : state,
      effects: [
        {
          type: 'start-team-turn',
          teamId: context.activeTeamId,
          reason: 'bomb-round-start',
          ...(visibleFrom ? { clockStartsAt: visibleFrom } : {}),
        },
      ],
    };
  },
  createInitialRuntimeState: (context) =>
    validateRuntime(context.initialState ?? {}),
  createInitialRoundState: initialRound,
  validateRuntimeState: validateRuntime,
  validateRoundState: validateRound,
  command(type) {
    if (type === BOMB_START_COMMAND) {
      return {
        type,
        // The host's Start Challenge — or, once both teams are READY, the
        // phone that picked this challenge (see `bombStartNavigator`).
        authorization: 'controller-or-navigator',
        allowedRoundStatuses: ['active'],
        validatePayload: emptyPayload,
      };
    }
    if (type === BOMB_CHOOSE_HOLDER_COMMAND) {
      return {
        type,
        // Any connected player reaches the reducer, which admits only the
        // team's chooser (its captain, or the fallback while they are away).
        authorization: 'connected-player',
        allowedRoundStatuses: ['active'],
        validatePayload(payload) {
          if (
            Object.keys(payload).length !== 1 ||
            typeof payload.participantId !== 'string' ||
            !payload.participantId
          ) {
            throw new LiveSessionDomainError(
              'INVALID_BOMB_HOLDER_CHOICE',
              'Choosing a bomb holder names exactly one participant',
            );
          }
          return { participantId: payload.participantId };
        },
      };
    }
    if (type === 'submit-answer') {
      return {
        type,
        authorization: 'active-participant',
        allowedRoundStatuses: ['active'],
        validatePayload(payload) {
          const keys = Object.keys(payload);
          if (
            keys.some(
              (key) =>
                key !== 'answer' &&
                key !== 'alternativesJson' &&
                key !== 'clientJson' &&
                key !== 'itemIndex',
            ) ||
            typeof payload.answer !== 'string' ||
            !payload.answer.trim()
          ) {
            throw new LiveSessionDomainError(
              'INVALID_BOMB_ANSWER',
              'Bomb submission requires a non-empty text answer',
            );
          }
          const alternatives = parseVoiceAlternatives(payload.alternativesJson);
          const clientJson = parseClientJson(payload.clientJson);
          const itemIndex = parseOptionalItemIndex(
            payload.itemIndex,
            'INVALID_BOMB_ANSWER',
          );
          return {
            answer: payload.answer.trim(),
            ...(alternatives.length
              ? { alternativesJson: JSON.stringify(alternatives) }
              : {}),
            ...(clientJson ? { clientJson } : {}),
            ...(itemIndex !== undefined ? { itemIndex } : {}),
          };
        },
      };
    }
    if (type === 'skip') {
      return {
        type,
        authorization: 'active-participant',
        allowedRoundStatuses: ['active'],
        validatePayload(payload): GameplayCommandPayload {
          const keys = Object.keys(payload);
          if (
            keys.some(
              (key) =>
                key !== 'itemIndex' && key !== 'via' && key !== 'clientJson',
            )
          ) {
            throw new LiveSessionDomainError(
              'INVALID_GAMEPLAY_COMMAND',
              'Bomb skip accepts only optional itemIndex, via, and clientJson',
            );
          }
          const itemIndex = parseOptionalItemIndex(
            payload.itemIndex,
            'INVALID_GAMEPLAY_COMMAND',
          );
          if (
            payload.via !== undefined &&
            payload.via !== null &&
            payload.via !== 'voice' &&
            payload.via !== 'button'
          ) {
            throw new LiveSessionDomainError(
              'INVALID_GAMEPLAY_COMMAND',
              'Bomb skip via must be "voice" or "button"',
            );
          }
          const via =
            payload.via === 'voice' || payload.via === 'button'
              ? payload.via
              : undefined;
          const clientJson = parseClientJson(payload.clientJson);
          return {
            ...(itemIndex !== undefined ? { itemIndex } : {}),
            ...(via ? { via } : {}),
            ...(clientJson ? { clientJson } : {}),
          };
        },
      };
    }
    if (type === 'expire-team') {
      return {
        type,
        authorization: 'controller-or-active-participant',
        allowedRoundStatuses: ['active'],
        validatePayload: emptyPayload,
      };
    }
    if (type === BOMB_FINISH_BOOM_COMMAND) {
      return {
        type,
        // The deadline scheduler's, when the boom's hold ends. Nobody sends it.
        authorization: 'internal',
        allowedRoundStatuses: ['active'],
        validatePayload: emptyPayload,
      };
    }
    return undefined;
  },
  handleCommand(_context, command): GameplayCommandResult {
    if (command.type === BOMB_CHOOSE_HOLDER_COMMAND) {
      const participants = _context.eligibleParticipants ?? [];
      const chosen = chooseBombHolder(command.runtimeState, {
        submitterParticipantId: _context.submitterParticipantId,
        participantId: command.payload.participantId,
        participants,
      });
      const runtimeState = validateRuntime({
        ...command.runtimeState,
        holderSetupJson: JSON.stringify(chosen.setup),
      });
      // READY, not started: the last choice enables the host's Start and
      // nothing else.
      return {
        runtimeState,
        roundState: command.roundState,
        eventType: 'bomb-holder-chosen',
        eventPayload: {
          teamId: chosen.team.teamId,
          participantId: String(chosen.team.holderParticipantId),
          ready: isBombHolderSetupComplete(runtimeState),
        },
        effects: [],
      };
    }
    if (command.type === BOMB_START_COMMAND) {
      const runtimeState = validateRuntime({
        ...command.runtimeState,
        holderSetupJson: JSON.stringify(
          startBombChallenge(command.runtimeState, {
            startingTeamId: _context.activeTeamId,
            now: _context.now ?? new Date(),
          }),
        ),
      });
      const opener = connectedBombHolder(
        runtimeState,
        _context.activeTeamId,
        _context.eligibleParticipants ?? [],
      );
      return {
        runtimeState,
        roundState: command.roundState,
        eventType: 'bomb-challenge-started',
        eventPayload: { teamId: String(_context.activeTeamId ?? '') },
        effects: [],
        // Activates now if the room's screen has already acknowledged; if not,
        // its acknowledgement activates through the ordinary Fair-Start path.
        activatePresentationIfReady: true,
        ...(opener && _context.activeTeamId
          ? {
              assignment: {
                teamId: _context.activeTeamId,
                participantId: opener,
              },
            }
          : {}),
      };
    }
    if (
      !isBombHolderSetupComplete(command.runtimeState) ||
      !isBombStarted(command.runtimeState)
    ) {
      throw new LiveSessionDomainError(
        'BOMB_NOT_STARTED',
        'The bomb has not started: both teams must be ready and the host must press Start',
      );
    }
    const round = validateRound(command.roundState);
    if (command.type === BOMB_FINISH_BOOM_COMMAND) {
      if (round.phase !== BOMB_BOOM_PHASE) {
        throw new LiveSessionDomainError(
          'BOMB_NO_BOOM',
          'There is no final boom on screen to end',
        );
      }
      // The boom has been seen: complete the challenge exactly as an expired
      // clock always did. The verdict is resolved at completion.
      const runtimeState = { ...command.runtimeState };
      delete runtimeState.boomUntil;
      return {
        runtimeState,
        roundState: validateRound({ ...round, phase: 'completed' }),
        eventType: 'bomb-boom-finished',
        eventPayload: { itemIndex: round.itemIndex },
        effects: [],
      };
    }
    if (round.phase !== 'presenting') {
      throw new LiveSessionDomainError(
        'BOMB_ROUND_COMPLETE',
        'This Bomb question has no remaining items',
      );
    }
    if (command.type === 'expire-team') {
      // Bomb is a board Challenge, not a whole game: a spent clock ends this
      // challenge and hands the win to the other team, while the live session
      // stays active so the Match can score it and open the board again.
      // The winning team is resolved at completion, where the session — and
      // therefore who was active when the clock ran out — is known.
      return {
        runtimeState: {
          ...recordOutcome(
            command.runtimeState,
            round,
            _context.activeTeamId,
            'timeout',
          ),
          lastOutcomeJson: lastOutcomeJson(
            round,
            _context.activeTeamId,
            'timeout',
            _context.now,
            true,
          ),
          // The boom holds the room before the result screen.
          boomUntil: new Date(
            (_context.now ?? new Date()).getTime() + BOMB_BOOM_HOLD_MS,
          ).toISOString(),
        },
        roundState: validateRound({
          ...round,
          phase: BOMB_BOOM_PHASE,
          endedBy: 'clock-expired',
        }),
        eventType: 'bomb-clock-expired',
        eventPayload: { itemIndex: round.itemIndex },
        effects: [
          { type: 'emit-runtime-event', eventType: 'bomb-clock-expired' },
        ],
      };
    }
    // An answer or a skip during the count could only come from a client that
    // skipped it: the picture is not on any screen yet.
    assertChallengeItemVisible(
      command.runtimeState.visibleFrom as string | undefined,
      _context.now ?? new Date(),
    );
    if (
      command.payload.itemIndex !== undefined &&
      Number(command.payload.itemIndex) !== Number(round.itemIndex)
    ) {
      throw new LiveSessionDomainError(
        'BOMB_ITEM_MOVED_ON',
        'This Bomb item is no longer active',
      );
    }
    const mic = compactMicEvidence(command.payload.clientJson);
    const next = advance(command.runtimeState, round);
    if (command.type === 'skip') {
      return {
        ...next,
        runtimeState: {
          ...next.runtimeState,
          outcomeHistoryJson: recordOutcome(
            command.runtimeState,
            round,
            _context.activeTeamId,
            'skipped',
          ).outcomeHistoryJson,
          lastOutcomeJson: lastOutcomeJson(
            round,
            _context.activeTeamId,
            'skipped',
            _context.now,
          ),
        },
        eventType: 'bomb-item-skipped',
        eventPayload: {
          itemIndex: next.roundState.itemIndex,
          ...(command.payload.via ? { via: String(command.payload.via) } : {}),
          ...(mic ? { mic } : {}),
        },
        effects: [
          {
            type: 'adjust-active-team-time',
            deltaMs: -BOMB_SKIP_PENALTY_SECONDS * 1_000,
          },
          { type: 'emit-runtime-event', eventType: 'bomb-item-skipped' },
        ],
      };
    }
    // What the player said, the engine's best guess first. A typed answer is a
    // list of one, so both paths run the same comparison — the spoken one,
    // because القنبلة is mostly answered out loud and a recogniser spells
    // names and numbers its own way.
    const heard = [
      String(command.payload.answer),
      ...parseVoiceAlternatives(command.payload.alternativesJson),
    ];
    const matched = matchBombAnswer(command.runtimeState, round, heard);
    const correct = matched !== undefined;
    // The bomb goes to the receiving team's chosen holder on EVERY arrival,
    // not only the first (owner, 2026-12-08: the player a team picked holds
    // its bomb for the whole challenge). Only when that holder is away does
    // Bomb's existing ownership rule pick a connected teammate instead.
    const receivingTeamId = otherTeam(
      command.runtimeState,
      _context.activeTeamId,
    );
    const firstArrival = correct
      ? firstArrivalHolder(
          command.runtimeState,
          receivingTeamId,
          _context.eligibleParticipants ?? [],
        )
      : undefined;
    const holder = correct
      ? connectedBombHolder(
          command.runtimeState,
          receivingTeamId,
          _context.eligibleParticipants ?? [],
        )
      : undefined;
    const arrival = correct
      ? {
          setup: firstArrival?.setup,
          participantId: holder,
        }
      : undefined;
    return {
      runtimeState: correct
        ? {
            ...next.runtimeState,
            ...(arrival?.setup
              ? { holderSetupJson: JSON.stringify(arrival.setup) }
              : {}),
            outcomeHistoryJson: recordOutcome(
              command.runtimeState,
              round,
              _context.activeTeamId,
              'correct',
              matched ?? String(command.payload.answer),
              {
                participantId: _context.submitterParticipantId,
                now: _context.now,
              },
            ).outcomeHistoryJson,
            lastOutcomeJson: lastOutcomeJson(
              round,
              _context.activeTeamId,
              'correct',
              _context.now,
            ),
          }
        : {
            // Nothing else moves on a miss: the question stays live, and the
            // private log records only completed items.
            ...command.runtimeState,
            lastOutcomeJson: lastOutcomeJson(
              round,
              _context.activeTeamId,
              'wrong',
              _context.now,
            ),
          },
      roundState: correct ? next.roundState : command.roundState,
      eventType: correct ? 'bomb-answer-correct' : 'bomb-answer-incorrect',
      // What was heard travels with a miss, so a playtest that says "it said
      // wrong" can be read back: the player's own words, never the answer.
      eventPayload: correct
        ? {
            correct,
            itemIndex: round.itemIndex,
            ...(mic ? { mic } : {}),
          }
        : {
            correct,
            itemIndex: round.itemIndex,
            heard: String(command.payload.answer)
              .replace(/\p{Cf}/gu, '')
              .slice(0, 120),
            ...(mic ? { mic } : {}),
          },
      ...(arrival?.participantId
        ? {
            assignment: {
              teamId: String(receivingTeamId),
              participantId: arrival.participantId,
            },
          }
        : {}),
      effects: correct
        ? [
            {
              type: 'switch-active-team',
              teamId: '',
              reason: 'bomb-answer-correct',
            },
          ]
        : [{ type: 'emit-runtime-event', eventType: 'bomb-answer-incorrect' }],
    };
  },
  /**
   * Items up to and including the one on screen.
   *
   * Bomb plays its selection in order, so position is identity. `itemIndex` is
   * set to `itemCount` when the run is exhausted, which clamps to the whole
   * selection — every item really was shown in that case.
   *
   * A completed runtime has no round left. There the outcome history says how
   * far the run got: every item is logged as it is left, the one the clock ran
   * out on included, so its last entry is the last picture shown.
   */
  presentedContentItemIds({ runtimeState, roundState, orderedContentItemIds }) {
    const index =
      roundState.itemIndex === undefined
        ? lastLoggedItemIndex(runtimeState)
        : Number(roundState.itemIndex);
    if (!Number.isFinite(index) || index < 0) return [];
    return orderedContentItemIds.slice(
      0,
      Math.min(index + 1, orderedContentItemIds.length),
    );
  },
  projectRuntimeState(state) {
    const valid = validateRuntime(state);
    return {
      phase: valid.phase,
      questionIndex: valid.questionIndex,
      questionCount: questions(valid).length,
      // Safe to project: the verdict is public once the challenge is over, and
      // it carries no answers.
      ...(valid.resultJson ? { resultJson: valid.resultJson } : {}),
      ...(valid.resultJson
        ? { terminalSummaryJson: JSON.stringify(bombTerminalSummary(valid)) }
        : {}),
      // The latest outcome, for the room's flash. See `BombLastOutcome` for
      // why it carries an answer only when the team got it right.
      lastOutcomeJson:
        typeof valid.lastOutcomeJson === 'string'
          ? valid.lastOutcomeJson
          : null,
      // The count before the first picture derives from this and the server
      // clock, so a reload mid-count rejoins it.
      visibleFrom:
        typeof valid.visibleFrom === 'string' ? valid.visibleFrom : null,
      // Set only while the final boom is on screen (round phase `boom`).
      boomUntil: typeof valid.boomUntil === 'string' ? valid.boomUntil : null,
    };
  },
  projectRoundState(state) {
    const valid = validateRound(state);
    return {
      ...(valid.endedBy ? { endedBy: valid.endedBy } : {}),
      phase: valid.phase,
      questionId: valid.questionId,
      prompt: valid.prompt,
      itemIndex: valid.itemIndex,
      itemCount: valid.itemCount,
      mediaType: valid.mediaType,
      mediaUrl: valid.mediaUrl,
      imageUrl: valid.imageUrl,
      altText: valid.altText,
    };
  },
};
