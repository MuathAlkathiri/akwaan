import type { MultipleChoiceOption } from '../../world-content/domain/multiple-choice-payload';
import {
  C4_GUARDED_V1,
  EXACT_ANSWER_MATCH,
  matchAcceptedAnswer,
  type AnswerGuard,
  type AnswerMatchPolicy,
} from '../../../common/utils/answer-matching.util';
import { isTolerantAnswerMatchingEnabled } from '../../../common/utils/answer-matching-activation';
import {
  GameplayCommandPayload,
  GameplayCommandResult,
  GameplayModePlugin,
  GameplayModeState,
  GameplayPluginContext,
} from './gameplay-mode.plugin';
import { InteractionActorProjection } from './gameplay-interaction.plugin';
import { LiveSessionDomainError } from './live-session.errors';
import {
  clockStartAfterReveal,
  RESOLUTION_REVEAL_MS,
} from './resolution-pacing';
import {
  assertChallengeItemVisible,
  challengeCountVisibleFrom,
} from './challenge-count';
import {
  MARHALA_DEFAULT_DIFFICULTY,
  MARHALA_DIFFICULTIES,
  MARHALA_DIFFICULTY_SECONDS,
  MARHALA_FINISH_POSITION,
  MARHALA_MODE_KEY,
  MARHALA_MOVEMENT_RANGES,
  MARHALA_QUESTION_SECONDS,
  MARHALA_ROLL_SECONDS,
  MarhalaDifficulty,
  MarhalaRuntimeMedia,
  MarhalaTileKind,
  marhalaMoveRevealMs,
  marhalaMovementRoll,
  marhalaPossibleLandings,
  marhalaRollSeed,
  marhalaTileDestination,
  marhalaTileKind,
} from './marhala-board';
import {
  assertTeamActionAuthorized,
  assignmentFor,
  assignNextTeamActionOrHold,
  clearTeamAction,
  parseTeamActionAssignments,
  serializeTeamActionAssignments,
  teamActionStandInWindow,
  teamActionClock,
} from './team-action-assignment';

/**
 * The one team action a Marhala turn has: whoever holds it elects the
 * difficulty *and* answers the question it draws. Held by the team's lobby
 * captain while connected, otherwise rotated over the team's whole roster,
 * once per team turn. Movement, scoring, the deadline and the difficulty rules
 * are untouched — this only decides *which* teammate's phone carries the turn.
 */
export const MARHALA_TURN_ACTION = 'marhala.turn';

/**
 * "المرحلة" — the Video Games Signature.
 *
 * Two teams race a 21-station level. Knowledge decides whether a team moves;
 * the **difficulty the team elects before seeing the question** decides how far it
 * could move, and the board decides whether that width is worth the risk. The
 * strategic decision is positional, which is why the phase order matters: a team
 * commits to a difficulty first and is shown a question second, never the reverse.
 *
 * Content is drawn **on demand**. The plugin never holds a deck: it moves to
 * `question-pending` when a difficulty is chosen and waits for the application
 * layer to hand it exactly one unseen item. A mechanic domain owns no repository.
 */

export type MarhalaPhase =
  | 'difficulty-choice'
  | 'question-pending'
  | 'question'
  | 'rolling'
  | 'movement-reveal'
  | 'turn-transition'
  | 'completed';

export const MARHALA_COMMANDS = {
  chooseDifficulty: 'choose-marhala-difficulty',
  openQuestion: 'open-marhala-question',
  submitAnswer: 'submit-marhala-answer',
  expireQuestion: 'expire-marhala-question',
  /** «ارموا النرد» from the turn holder's phone, after a right answer. */
  rollDice: 'roll-marhala-dice',
  /** The roll the server makes itself when nobody pressed in time. */
  expireRoll: 'expire-marhala-roll',
  /** «وش تختارون؟» ran out: the server picks «متوسط» for the team. */
  expireDifficulty: 'expire-marhala-difficulty',
  advanceTurn: 'advance-marhala-turn',
  refreshAvailability: 'refresh-marhala-availability',
  exhausted: 'exhaust-marhala-content',
} as const;

/** One question, as the runtime holds it. Authored answers never leave the state. */
export interface MarhalaRuntimeQuestion {
  contentItemId: string;
  scopeId: string;
  /** The Scope's public name, for the badge. Absent on questions drawn before 2026-12-04. */
  scopeName?: string;
  difficulty: MarhalaDifficulty;
  prompt: unknown;
  media?: MarhalaRuntimeMedia;
  /** Present on match items only: the transition path, and questions already in play. */
  acceptedAnswers?: string[];
  /** Present on multiple-choice items: already shuffled, so authored order never reaches a client. */
  options?: MultipleChoiceOption[];
  correctOptionId?: string;
  /**
   * The collision guard built when the question was drawn, only while typo
   * tolerance is switched on. Private like the answers: never projected.
   */
  answerGuard?: AnswerGuard;
}

/**
 * How this question is judged. Exact unless the server has switched tolerance
 * on for المرحلة *and* the question carries a guard — and even then the matcher
 * itself refuses a guard that is not current for these answers.
 */
function answerMatchPolicy(
  question: MarhalaRuntimeQuestion,
): AnswerMatchPolicy {
  if (!isTolerantAnswerMatchingEnabled(MARHALA_MODE_KEY)) {
    return EXACT_ANSWER_MATCH;
  }
  return {
    kind: 'guarded-tolerant',
    config: C4_GUARDED_V1,
    ...(question.answerGuard ? { guard: question.answerGuard } : {}),
  };
}

/** What one resolved turn did, kept so the board can narrate it. */
export interface MarhalaTurnResult {
  turnNumber: number;
  teamId: string;
  difficulty: MarhalaDifficulty;
  contentItemId: string;
  correct: boolean;
  resolvedBy: 'answer' | 'timeout';
  /**
   * Who answered: the teammate holding the turn. Absent on a timeout and on a
   * turn recorded before batch 7.
   */
  participantId?: string;
  /** What the team sent. `null` when the clock ran out with nothing submitted. */
  submittedAnswer?: string | null;
  /** The canonical answer, written only onto a turn that has already resolved. */
  correctAnswer?: string;
  /**
   * Multiple-choice turns only: the option the team tapped (`null` on a
   * timeout) and the correct one, so the reveal can mark both. Written once the
   * turn is over, like the answers; absent on a match question's turn.
   */
  submittedOptionId?: string | null;
  correctOptionId?: string;
  /** Absent when the answer was wrong: no movement happened at all. */
  movement?: number;
  /** Where the move started, so a screen can walk it even past the finish. */
  fromPosition?: number;
  baseLanding?: number;
  tile?: MarhalaTileKind;
  finalLanding?: number;
  resolvedAt: string;
}

export interface MarhalaResult {
  winnerTeamId: string | null;
  /** Why the race ended: a finish, or no content left to race with. */
  endedBy: 'finish' | 'content-exhausted';
  positions: Record<string, number>;
  turnsPlayed: number;
}

function fail(message: string): never {
  throw new LiveSessionDomainError('INVALID_MARHALA_STATE', message);
}

function reject(code: string, message: string): never {
  throw new LiveSessionDomainError(code, message);
}

function parse<T>(value: unknown, label: string): T {
  if (typeof value !== 'string') return fail(`${label} is missing`);
  try {
    return JSON.parse(value) as T;
  } catch {
    return fail(`${label} is invalid`);
  }
}

function teamsOf(state: GameplayModeState): string[] {
  return parse<string[]>(state.teamIdsJson, 'Marhala teams');
}

function positionsOf(state: GameplayModeState): Record<string, number> {
  return parse<Record<string, number>>(
    state.positionsJson,
    'Marhala positions',
  );
}

function turnsOf(state: GameplayModeState): MarhalaTurnResult[] {
  return typeof state.turnsJson === 'string'
    ? parse<MarhalaTurnResult[]>(state.turnsJson, 'Marhala turns')
    : [];
}

/** Every resolved turn, or none when the record is missing or unreadable. */
export function marhalaTurns(state: GameplayModeState): MarhalaTurnResult[] {
  try {
    return turnsOf(state);
  } catch {
    return [];
  }
}

function questionOf(
  state: GameplayModeState,
): MarhalaRuntimeQuestion | undefined {
  return typeof state.questionJson === 'string' && state.questionJson
    ? parse<MarhalaRuntimeQuestion>(state.questionJson, 'Marhala question')
    : undefined;
}

/**
 * Whether a question is answered by tapping an option. A question drawn before
 * the switch holds only `acceptedAnswers` and keeps the typed path.
 */
function isMultipleChoice(
  question: MarhalaRuntimeQuestion,
): question is MarhalaRuntimeQuestion & { options: MultipleChoiceOption[] } {
  return Array.isArray(question.options) && question.options.length > 0;
}

function optionLabel(
  question: MarhalaRuntimeQuestion,
  optionId: string | null | undefined,
): string | undefined {
  const label = question.options?.find((option) => option.id === optionId)
    ?.label?.ar;
  return typeof label === 'string' ? label : undefined;
}

/** Which difficulties the server currently has unseen content for. */
function availabilityOf(state: GameplayModeState): MarhalaDifficulty[] {
  if (typeof state.availableDifficultiesJson !== 'string') {
    // Nothing said yet means nothing is ruled out; the draw is the authority and
    // will refuse a difficulty it cannot satisfy.
    return [...MARHALA_DIFFICULTIES];
  }
  const parsed = parse<string[]>(
    state.availableDifficultiesJson,
    'Marhala availability',
  );
  return MARHALA_DIFFICULTIES.filter((difficulty) =>
    parsed.includes(difficulty),
  );
}

export function marhalaActiveTeamId(state: GameplayModeState): string {
  const teams = teamsOf(state);
  const index = Number(state.activeTeamIndex);
  if (!Number.isInteger(index) || index < 0 || index >= teams.length) {
    fail('Marhala has no active team');
  }
  return teams[index];
}

function validateRuntime(state: GameplayModeState): GameplayModeState {
  const teams = teamsOf(state);
  const positions = positionsOf(state);
  if (teams.length !== 2 || new Set(teams).size !== 2) {
    fail('Marhala is played by exactly two distinct teams');
  }
  if (!MARHALA_PHASES.includes(String(state.phase) as MarhalaPhase)) {
    fail(`Unknown Marhala phase "${String(state.phase)}"`);
  }
  for (const teamId of teams) {
    const position = positions[teamId];
    if (
      !Number.isInteger(position) ||
      position < 1 ||
      position > MARHALA_FINISH_POSITION
    ) {
      fail(`Team ${teamId} has no valid board position`);
    }
  }
  const index = Number(state.activeTeamIndex);
  if (!Number.isInteger(index) || index < 0 || index >= teams.length) {
    fail('Marhala has no active team');
  }
  return {
    ...state,
    teamIdsJson: JSON.stringify(teams),
    positionsJson: JSON.stringify(positions),
    turnsJson: JSON.stringify(turnsOf(state)),
  };
}

const MARHALA_PHASES: MarhalaPhase[] = [
  'difficulty-choice',
  'question-pending',
  'question',
  'rolling',
  'movement-reveal',
  'turn-transition',
  'completed',
];

function validateRound(state: GameplayModeState): GameplayModeState {
  if (!MARHALA_PHASES.includes(String(state.phase) as MarhalaPhase)) {
    fail('Marhala round carries no valid phase');
  }
  return state;
}

/** The turn number a roll and a result belong to, 1-based. */
function turnNumberOf(state: GameplayModeState): number {
  return turnsOf(state).length + 1;
}

function deadlineFor(now: Date): string {
  return new Date(
    now.getTime() + MARHALA_QUESTION_SECONDS * 1000,
  ).toISOString();
}

/**
 * When the next team's «وش تختارون؟» clock ends.
 *
 * It starts once the room's screen has finished narrating the turn that just
 * resolved — the dice, the hops and the ladder or slide for a move, the usual
 * reveal beat for a miss — so the next team never loses seconds under the
 * animation.
 */
function difficultyDeadlineAfter(
  now: Date,
  turn: MarhalaTurnResult | undefined,
): string {
  const beat =
    turn && turn.correct && typeof turn.movement === 'number'
      ? marhalaMoveRevealMs({ movement: turn.movement, tile: turn.tile })
      : turn
        ? RESOLUTION_REVEAL_MS
        : 0;
  return new Date(
    now.getTime() + beat + MARHALA_DIFFICULTY_SECONDS * 1000,
  ).toISOString();
}

/**
 * End the race.
 *
 * `finish` is a real win. `content-exhausted` is not: nobody reached the finish,
 * so there is no winner to invent, and the Match is told why through the result
 * rather than being handed a fabricated victory.
 */
function complete(
  state: GameplayModeState,
  input: { endedBy: MarhalaResult['endedBy']; winnerTeamId: string | null },
): GameplayModeState {
  const positions = positionsOf(state);
  const result: MarhalaResult = {
    winnerTeamId: input.winnerTeamId,
    endedBy: input.endedBy,
    positions,
    turnsPlayed: turnsOf(state).length,
  };
  return validateRuntime({
    ...state,
    phase: 'completed',
    questionJson: null,
    deadlineAt: null,
    selectedDifficulty: null,
    pendingTurnJson: null,
    revealQuestionJson:
      revealQuestionOf(state) ?? state.revealQuestionJson ?? null,
    resultJson: JSON.stringify(result),
  });
}

/**
 * Move to the other team and reopen the difficulty decision, with its clock
 * starting once the turn just resolved has been shown.
 */
function passTurn(state: GameplayModeState, now: Date): GameplayModeState {
  const teams = teamsOf(state);
  return validateRuntime({
    ...state,
    revealQuestionJson: revealQuestionOf(state),
    phase: 'difficulty-choice',
    activeTeamIndex: (Number(state.activeTeamIndex) + 1) % teams.length,
    questionJson: null,
    selectedDifficulty: null,
    pendingTurnJson: null,
    deadlineAt: difficultyDeadlineAfter(now, turnsOf(state).at(-1)),
    lastTurnJson: state.lastTurnJson ?? null,
  });
}

/**
 * The question a turn just resolved, as the room's screen shows it under the
 * reveal: the prompt, the options and the picture. Public — the turn is over —
 * and never the accepted answers or the guard.
 */
function revealQuestionOf(state: GameplayModeState): string | null {
  const question = questionOf(state);
  if (!question) return null;
  return JSON.stringify({
    contentItemId: question.contentItemId,
    prompt: question.prompt,
    ...(isMultipleChoice(question)
      ? {
          options: question.options.map(({ id, label }) => ({ id, label })),
        }
      : {}),
    ...(question.media && question.media.type !== 'none'
      ? {
          media: {
            type: question.media.type,
            url: question.media.url,
            ...(question.media.altText
              ? { altText: question.media.altText }
              : {}),
          },
        }
      : {}),
  });
}

/**
 * A right answer: the question is won, and the team now rolls.
 *
 * Nothing moves yet. The turn's answer side is kept as `pendingTurnJson` —
 * public, since the answer is already out — and the turn holder presses
 * «ارموا النرد», or the server rolls after `MARHALA_ROLL_SECONDS`. The value is
 * the same seeded roll either way: the phone only decides *when*.
 */
function awaitRoll(
  state: GameplayModeState,
  input: {
    now: Date;
    submittedAnswer: string;
    submittedOptionId?: string;
    participantId?: string;
  },
): GameplayModeState {
  const question = questionOf(state);
  if (!question) fail('Marhala has no question to resolve');
  const pending = describeTurn(state, {
    ...(input.participantId ? { participantId: input.participantId } : {}),
    turnNumber: turnNumberOf(state),
    teamId: marhalaActiveTeamId(state),
    difficulty: question.difficulty,
    contentItemId: question.contentItemId,
    correct: true,
    resolvedBy: 'answer',
    submittedAnswer: input.submittedAnswer,
    ...(input.submittedOptionId !== undefined
      ? { submittedOptionId: input.submittedOptionId }
      : {}),
    resolvedAt: input.now.toISOString(),
  });
  return validateRuntime({
    ...state,
    phase: 'rolling',
    pendingTurnJson: JSON.stringify(pending),
    deadlineAt: new Date(
      input.now.getTime() + MARHALA_ROLL_SECONDS * 1000,
    ).toISOString(),
  });
}

/**
 * Only the team on the clock may act on its own turn.
 *
 * `connected-player` gets a *participant* past the session layer; it deliberately
 * says nothing about whose turn it is, because which participant may act is the
 * mechanic's own rule. In المرحلة the whole decision belongs to the team standing
 * on the tile — electing a band for the opponent, or answering in their place,
 * would hand their turn to the other side.
 *
 * The team is resolved from the authenticated submitter the session layer supplies
 * against the live roster, never from anything the client asserts about itself, and
 * compared with the mechanic's own active team rather than the round's — Marhala
 * alternates turns in its own state, and the round-level team does not follow it.
 */
function assertSubmitterIsActiveTeam(
  state: GameplayModeState,
  context: GameplayPluginContext,
  action: string,
): void {
  const submitterTeamId = (context.eligibleParticipants ?? []).find(
    (candidate: { participantId: string; teamId?: string }) =>
      candidate.participantId === context.submitterParticipantId,
  )?.teamId;
  // Refused rather than waved through when the submitter cannot be placed on a
  // team at all: an unidentifiable actor is not evidence of permission.
  if (!submitterTeamId || submitterTeamId !== marhalaActiveTeamId(state)) {
    reject(
      'MARHALA_NOT_YOUR_TURN',
      `Only the team whose turn it is may ${action}`,
    );
  }
}

/**
 * Only the teammate holding the turn may act on it.
 *
 * Runs after the team check, so the other team still hears "not your turn".
 * A runtime started before turns were assigned has no `teamActionJson` and
 * keeps the team-wide rule it was started with. A stale `assignmentSequence` —
 * a phone that held the turn before a disconnect handed it on — is refused.
 */
function assertSubmitterHoldsTurn(
  state: GameplayModeState,
  context: GameplayPluginContext,
  payload: GameplayCommandPayload,
): void {
  if (typeof state.teamActionJson !== 'string') return;
  assertTeamActionAuthorized(parseTeamActionAssignments(state.teamActionJson), {
    ...teamActionStandInWindow(context),
    action: MARHALA_TURN_ACTION,
    teamId: marhalaActiveTeamId(state),
    participantId: context.submitterParticipantId,
    ...(typeof payload.assignmentSequence === 'number'
      ? { sequence: payload.assignmentSequence }
      : {}),
  });
}

/**
 * Keep the turn's holder in step with the turn.
 *
 * Every reducer passes through here, so no resolution path can move the turn
 * to the other team without also handing that team's phone the turn: when the
 * active team changes the next holder is assigned (captain first, then the
 * rotation, held for an absent player if the whole team is away), and when the
 * race completes the action closes.
 */
function syncTurnAssignment(
  before: GameplayModeState,
  after: GameplayModeState,
  context: GameplayPluginContext,
): GameplayModeState {
  if (typeof after.teamActionJson !== 'string') return after;
  const assignments = parseTeamActionAssignments(after.teamActionJson);
  if (after.phase === 'completed') {
    return {
      ...after,
      teamActionJson: serializeTeamActionAssignments(
        clearTeamAction(assignments, MARHALA_TURN_ACTION),
      ),
    };
  }
  const teamId = marhalaActiveTeamId(after);
  if (
    teamId === marhalaActiveTeamId(before) &&
    assignmentFor(assignments, MARHALA_TURN_ACTION)?.teamId === teamId
  ) {
    return after;
  }
  return {
    ...after,
    teamActionJson: serializeTeamActionAssignments(
      assignNextTeamActionOrHold(assignments, {
        teamId,
        action: MARHALA_TURN_ACTION,
        participants: context.eligibleParticipants ?? [],
        now: teamActionClock(context),
      }).state,
    ),
  };
}

/**
 * Resolve a correct answer into movement.
 *
 * Order is load-bearing: the base landing is checked against the finish *before*
 * any tile is consulted, so passing 16 wins outright and a boost or trap on the
 * way is irrelevant. A landed tile then resolves exactly once — the board
 * configuration guarantees its destination is safe, so no chain is possible.
 */
function resolveCorrect(
  state: GameplayModeState,
  input: {
    runtimeId: string;
    now: Date;
  },
): GameplayModeState {
  const question = questionOf(state);
  if (!question) fail('Marhala has no question to resolve');
  const pending =
    typeof state.pendingTurnJson === 'string' && state.pendingTurnJson
      ? parse<MarhalaTurnResult>(state.pendingTurnJson, 'Marhala pending turn')
      : fail('Marhala has no right answer waiting for its roll');
  const teamId = marhalaActiveTeamId(state);
  const positions = positionsOf(state);
  const from = positions[teamId];
  const turnNumber = turnNumberOf(state);
  const difficulty = question.difficulty;

  const movement = marhalaMovementRoll(
    marhalaRollSeed({
      runtimeId: input.runtimeId,
      turnNumber,
      teamId,
      difficulty,
    }),
    difficulty,
  );
  const baseLanding = from + movement;

  // Reaching or passing the finish wins before any tile is looked at.
  if (baseLanding >= MARHALA_FINISH_POSITION) {
    const finished = recordTurn(state, {
      turnNumber,
      teamId,
      difficulty,
      contentItemId: question.contentItemId,
      correct: true,
      resolvedBy: 'answer',
      ...(pending.participantId
        ? { participantId: pending.participantId }
        : {}),
      submittedAnswer: pending.submittedAnswer ?? null,
      ...(pending.submittedOptionId !== undefined
        ? { submittedOptionId: pending.submittedOptionId }
        : {}),
      movement,
      fromPosition: from,
      baseLanding: MARHALA_FINISH_POSITION,
      tile: 'finish',
      finalLanding: MARHALA_FINISH_POSITION,
      resolvedAt: input.now.toISOString(),
    });
    return complete(
      {
        ...finished,
        positionsJson: JSON.stringify({
          ...positions,
          [teamId]: MARHALA_FINISH_POSITION,
        }),
      },
      { endedBy: 'finish', winnerTeamId: teamId },
    );
  }

  const tile = marhalaTileKind(baseLanding);
  const finalLanding = marhalaTileDestination(baseLanding);
  const moved = recordTurn(state, {
    turnNumber,
    teamId,
    difficulty,
    contentItemId: question.contentItemId,
    correct: true,
    resolvedBy: 'answer',
    ...(pending.participantId ? { participantId: pending.participantId } : {}),
    submittedAnswer: pending.submittedAnswer ?? null,
    ...(pending.submittedOptionId !== undefined
      ? { submittedOptionId: pending.submittedOptionId }
      : {}),
    movement,
    fromPosition: from,
    baseLanding,
    tile,
    finalLanding,
    resolvedAt: input.now.toISOString(),
  });
  const advanced = {
    ...moved,
    positionsJson: JSON.stringify({ ...positions, [teamId]: finalLanding }),
  };

  // A boost may itself carry a team to the finish.
  if (finalLanding >= MARHALA_FINISH_POSITION) {
    return complete(advanced, { endedBy: 'finish', winnerTeamId: teamId });
  }
  return passTurn(advanced, input.now);
}

/** A wrong answer or an expired clock: the question is spent, nothing moves. */
function resolveFailure(
  state: GameplayModeState,
  input: {
    resolvedBy: 'answer' | 'timeout';
    now: Date;
    submittedAnswer?: string | null;
    submittedOptionId?: string;
    participantId?: string;
  },
): GameplayModeState {
  const question = questionOf(state);
  if (!question) fail('Marhala has no question to resolve');
  const recorded = recordTurn(state, {
    ...(input.participantId ? { participantId: input.participantId } : {}),
    turnNumber: turnNumberOf(state),
    teamId: marhalaActiveTeamId(state),
    difficulty: question.difficulty,
    contentItemId: question.contentItemId,
    correct: false,
    resolvedBy: input.resolvedBy,
    submittedAnswer: input.submittedAnswer ?? null,
    ...(input.submittedOptionId !== undefined
      ? { submittedOptionId: input.submittedOptionId }
      : {}),
    resolvedAt: input.now.toISOString(),
  });
  return passTurn(recorded, input.now);
}

/**
 * Write a resolved turn.
 *
 * The canonical answer is attached here rather than at each call site: a turn
 * only ever exists because the question is over, so this is the first moment the
 * answer is safe to keep — and the single funnel means no future resolution path
 * can record a turn that quietly omits it.
 */
function recordTurn(
  state: GameplayModeState,
  turn: MarhalaTurnResult,
): GameplayModeState {
  const resolved = describeTurn(state, turn);
  return {
    ...state,
    turnsJson: JSON.stringify([...turnsOf(state), resolved]),
    lastTurnJson: JSON.stringify(resolved),
  };
}

/** A turn with the open question's answer attached, as the reveal needs it. */
function describeTurn(
  state: GameplayModeState,
  turn: MarhalaTurnResult,
): MarhalaTurnResult {
  const question = questionOf(state);
  // A multiple-choice turn names the correct option by label and by id, and the
  // tapped one too — `null` when the clock ran out — so the reveal can mark
  // both. A match turn keeps the first accepted answer, as it always has.
  const choice = question && isMultipleChoice(question) ? question : undefined;
  const correctAnswer = choice
    ? optionLabel(choice, choice.correctOptionId)
    : question?.acceptedAnswers?.[0];
  const resolved: MarhalaTurnResult = {
    ...turn,
    submittedAnswer: turn.submittedAnswer ?? null,
    ...(correctAnswer ? { correctAnswer } : {}),
    ...(choice
      ? {
          submittedOptionId: turn.submittedOptionId ?? null,
          ...(choice.correctOptionId
            ? { correctOptionId: choice.correctOptionId }
            : {}),
        }
      : {}),
  };
  return resolved;
}

function handle(
  context: GameplayPluginContext,
  command: {
    type: string;
    payload: GameplayCommandPayload;
    runtimeState: GameplayModeState;
    roundState: GameplayModeState;
  },
): GameplayCommandResult {
  const now = context.now ?? new Date();
  const state = validateRuntime(command.runtimeState);
  const phase = String(state.phase) as MarhalaPhase;

  const settle = (
    next: GameplayModeState,
    eventType: string,
    eventPayload: GameplayModeState,
    options?: { prepareNextPresentation?: boolean },
  ): GameplayCommandResult => ({
    runtimeState: syncTurnAssignment(state, next, context),
    roundState: validateRound({ phase: next.phase }),
    eventType,
    eventPayload,
    effects: [],
    ...options,
  });

  if (phase === 'completed') {
    reject('MARHALA_ALREADY_COMPLETED', 'This المرحلة race has already ended');
  }

  if (command.type === MARHALA_COMMANDS.chooseDifficulty) {
    assertSubmitterIsActiveTeam(state, context, 'elect a difficulty');
    assertSubmitterHoldsTurn(state, context, command.payload);
    if (phase !== 'difficulty-choice') {
      reject(
        'MARHALA_DIFFICULTY_NOT_OPEN',
        'A difficulty can only be chosen before the question is drawn',
      );
    }
    assertChallengeItemVisible(
      typeof state.visibleFrom === 'string' ? state.visibleFrom : null,
      now,
    );
    const difficulty = String(command.payload.difficulty ?? '');
    if (!(MARHALA_DIFFICULTIES as readonly string[]).includes(difficulty)) {
      reject('MARHALA_DIFFICULTY_INVALID', 'Unknown المرحلة difficulty');
    }
    // Availability is the server's, computed from what unseen content exists. A
    // team may not elect a difficulty the catalog cannot answer.
    if (!availabilityOf(state).includes(difficulty as MarhalaDifficulty)) {
      reject(
        'MARHALA_DIFFICULTY_UNAVAILABLE',
        'No unseen content remains for that difficulty',
      );
    }
    // No question yet: the application layer draws exactly one and opens it.
    return settle(
      validateRuntime({
        ...state,
        phase: 'question-pending',
        selectedDifficulty: difficulty,
        deadlineAt: null,
      }),
      'marhala-difficulty-chosen',
      { teamId: marhalaActiveTeamId(state), difficulty },
    );
  }

  if (command.type === MARHALA_COMMANDS.expireDifficulty) {
    if (phase !== 'difficulty-choice') {
      reject(
        'MARHALA_DIFFICULTY_NOT_OPEN',
        'A difficulty can only be chosen before the question is drawn',
      );
    }
    if (
      typeof state.deadlineAt !== 'string' ||
      now.getTime() < Date.parse(state.deadlineAt)
    ) {
      reject(
        'MARHALA_DEADLINE_NOT_REACHED',
        'The difficulty choice cannot expire before its deadline',
      );
    }
    // «متوسط» when the catalog can serve it; otherwise the nearest band it can.
    const available = availabilityOf(state);
    const difficulty =
      [MARHALA_DEFAULT_DIFFICULTY, 'easy', 'hard'].find((band) =>
        available.includes(band as MarhalaDifficulty),
      ) ?? MARHALA_DEFAULT_DIFFICULTY;
    return settle(
      validateRuntime({
        ...state,
        phase: 'question-pending',
        selectedDifficulty: difficulty,
        deadlineAt: null,
      }),
      'marhala-difficulty-chosen',
      { teamId: marhalaActiveTeamId(state), difficulty, byTimeout: true },
    );
  }

  if (
    command.type === MARHALA_COMMANDS.rollDice ||
    command.type === MARHALA_COMMANDS.expireRoll
  ) {
    const byHand = command.type === MARHALA_COMMANDS.rollDice;
    if (byHand) {
      assertSubmitterIsActiveTeam(state, context, 'roll the dice');
      assertSubmitterHoldsTurn(state, context, command.payload);
    }
    if (phase !== 'rolling') {
      reject('MARHALA_NOT_ROLLING', 'There is no roll waiting');
    }
    if (
      !byHand &&
      (typeof state.deadlineAt !== 'string' ||
        now.getTime() < Date.parse(state.deadlineAt))
    ) {
      reject(
        'MARHALA_DEADLINE_NOT_REACHED',
        'The dice cannot roll by themselves before their deadline',
      );
    }
    const teamId = marhalaActiveTeamId(state);
    return settle(
      resolveCorrect(state, { runtimeId: context.runtimeId, now }),
      'marhala-dice-rolled',
      { teamId, byTimeout: !byHand },
    );
  }

  if (command.type === MARHALA_COMMANDS.openQuestion) {
    if (phase !== 'question-pending') {
      reject(
        'MARHALA_QUESTION_NOT_PENDING',
        'No المرحلة question was requested',
      );
    }
    // Only the server's own draw may open a question. The command is authorised
    // for the session controller — which the host's user also is — so the
    // provenance, not the actor, is what keeps a host from supplying a question
    // with answers, and a collision guard, of its own choosing.
    if (context.serverOwnedCommand !== true) {
      reject(
        'MARHALA_QUESTION_NOT_SERVER_OWNED',
        'An المرحلة question can only be opened by the server',
      );
    }
    const question = command.payload.questionJson;
    if (typeof question !== 'string' || !question) {
      reject('MARHALA_QUESTION_MISSING', 'No المرحلة question was supplied');
    }
    const parsed = parse<MarhalaRuntimeQuestion>(question, 'Marhala question');
    if (parsed.difficulty !== state.selectedDifficulty) {
      // Never answer a Hard request with an easier question.
      reject(
        'MARHALA_QUESTION_DIFFICULTY_MISMATCH',
        'The supplied question does not match the chosen difficulty',
      );
    }
    return settle(
      validateRuntime({
        ...state,
        phase: 'question',
        questionJson: question,
        deadlineAt: null,
      }),
      'marhala-question-opened',
      {
        teamId: marhalaActiveTeamId(state),
        difficulty: parsed.difficulty,
        contentItemId: parsed.contentItemId,
      },
      { prepareNextPresentation: true },
    );
  }

  if (command.type === MARHALA_COMMANDS.submitAnswer) {
    assertSubmitterIsActiveTeam(state, context, 'answer this question');
    assertSubmitterHoldsTurn(state, context, command.payload);
    if (phase !== 'question') {
      reject('MARHALA_NO_OPEN_QUESTION', 'No المرحلة question is open');
    }
    if (context.awaitingPresentationActivation) {
      reject(
        'MARHALA_PRESENTATION_NOT_ACTIVE',
        'The question is not playable until presentation activation',
      );
    }
    const question = questionOf(state);
    if (!question) {
      reject('MARHALA_NO_OPEN_QUESTION', 'No المرحلة question is open');
    }
    if (isMultipleChoice(question)) {
      // Judged by id, never by text. A typed answer has nothing to match here,
      // and an id that is not one of the options is refused before it can be
      // scored: it moves nobody and leaves the question open.
      const optionId = command.payload.optionId;
      if (typeof optionId !== 'string' || !optionId) {
        reject(
          'MARHALA_ANSWER_SHAPE_INVALID',
          'This المرحلة question is answered by choosing an option',
        );
      }
      const label = optionLabel(question, optionId);
      if (label === undefined) {
        reject('MARHALA_OPTION_UNKNOWN', 'That option is not on this question');
      }
      const correct = optionId === question.correctOptionId;
      const next = correct
        ? awaitRoll(state, {
            now,
            submittedAnswer: label,
            submittedOptionId: optionId,
            participantId: context.submitterParticipantId,
          })
        : resolveFailure(state, {
            resolvedBy: 'answer',
            now,
            submittedAnswer: label,
            submittedOptionId: optionId,
            participantId: context.submitterParticipantId,
          });
      return settle(
        next,
        correct ? 'marhala-answer-correct' : 'marhala-answer-incorrect',
        { correct, teamId: marhalaActiveTeamId(state) },
      );
    }
    // A question drawn before the switch: typed, and only typed.
    if (command.payload.optionId !== undefined) {
      reject(
        'MARHALA_ANSWER_SHAPE_INVALID',
        'This المرحلة question is answered by typing',
      );
    }
    const answer = String(command.payload.answer ?? '');
    // The shared matcher, over the canonical normalizer Bomb and Combo grade
    // through, so two spellings of one Arabic answer are one answer everywhere.
    // Exact unless tolerance is switched on and the question's guard is current.
    const correct = matchAcceptedAnswer(
      answer,
      question.acceptedAnswers ?? [],
      answerMatchPolicy(question),
    ).matched;
    const next = correct
      ? awaitRoll(state, {
          now,
          submittedAnswer: answer,
          participantId: context.submitterParticipantId,
        })
      : resolveFailure(state, {
          resolvedBy: 'answer',
          now,
          submittedAnswer: answer,
          participantId: context.submitterParticipantId,
        });
    return settle(
      next,
      correct ? 'marhala-answer-correct' : 'marhala-answer-incorrect',
      { correct, teamId: marhalaActiveTeamId(state) },
    );
  }

  if (command.type === MARHALA_COMMANDS.expireQuestion) {
    if (phase !== 'question') {
      reject('MARHALA_NO_OPEN_QUESTION', 'No المرحلة question is open');
    }
    if (context.awaitingPresentationActivation) {
      reject(
        'MARHALA_PRESENTATION_NOT_ACTIVE',
        'The question cannot expire until presentation activation',
      );
    }
    // The persisted deadline has to have passed. The scheduler only fires once
    // it has, but the command is authorised for the session controller — the
    // host's user too — and a host must not be able to end the other team's
    // question early. The same proof Moving XO's expiries already require.
    if (
      typeof state.deadlineAt !== 'string' ||
      now.getTime() < Date.parse(state.deadlineAt)
    ) {
      reject(
        'MARHALA_DEADLINE_NOT_REACHED',
        'The question cannot expire before its deadline',
      );
    }
    // A timeout costs exactly what a wrong answer costs: the question is spent,
    // nothing moves, the turn passes.
    return settle(
      resolveFailure(state, { resolvedBy: 'timeout', now }),
      'marhala-question-expired',
      { teamId: marhalaActiveTeamId(state) },
    );
  }

  // Availability and depletion are what the server's catalog says, not what a
  // request says: a host could otherwise withdraw the bands the other team
  // wanted, or end a race it was losing with no winner at all.
  if (
    (command.type === MARHALA_COMMANDS.refreshAvailability ||
      command.type === MARHALA_COMMANDS.exhausted) &&
    context.serverOwnedCommand !== true
  ) {
    reject(
      'MARHALA_COMMAND_NOT_SERVER_OWNED',
      'Only the server can change what المرحلة can still serve',
    );
  }

  if (command.type === MARHALA_COMMANDS.refreshAvailability) {
    const raw = command.payload.availableDifficultiesJson;
    if (typeof raw !== 'string') {
      reject(
        'MARHALA_AVAILABILITY_MISSING',
        'No المرحلة availability was supplied',
      );
    }
    const available = MARHALA_DIFFICULTIES.filter((difficulty) =>
      parse<string[]>(raw, 'Marhala availability').includes(difficulty),
    );
    if (phase !== 'difficulty-choice' && phase !== 'question-pending') {
      reject(
        'MARHALA_AVAILABILITY_NOT_OPEN',
        'Availability can only change while a team is choosing',
      );
    }
    // From `question-pending` this withdraws a choice the catalog turned out not
    // to be able to serve — a concurrent Match took the last item. The team is
    // returned to the decision rather than handed an easier question, and rather
    // than being punished for a choice that was legal when they made it.
    return settle(
      validateRuntime({
        ...state,
        availableDifficultiesJson: JSON.stringify(available),
        ...(phase === 'question-pending'
          ? {
              phase: 'difficulty-choice',
              selectedDifficulty: null,
              deadlineAt: difficultyDeadlineAfter(now, undefined),
            }
          : {}),
      }),
      'marhala-availability-refreshed',
      {
        available: JSON.stringify(available),
        withdrew: phase === 'question-pending',
      },
    );
  }

  if (command.type === MARHALA_COMMANDS.exhausted) {
    // Nobody reached the finish and no difficulty can be served. Ending with no
    // winner is the honest outcome; inventing one would award a race nobody won.
    return settle(
      complete(state, { endedBy: 'content-exhausted', winnerTeamId: null }),
      'marhala-content-exhausted',
      { turnsPlayed: turnsOf(state).length },
    );
  }

  reject(
    'MARHALA_UNKNOWN_COMMAND',
    `Unknown المرحلة command "${command.type}"`,
  );
}

/**
 * What everyone may see.
 *
 * The board is public: positions, whose turn it is, which difficulties are legal,
 * the prompt once it is open, and what the last turn did. The authored answers are
 * never projected to anyone.
 */
function publicState(
  state: GameplayModeState,
  actor?: InteractionActorProjection,
): GameplayModeState {
  const valid = validateRuntime(state);
  const teams = teamsOf(valid);
  const activeTeamId = marhalaActiveTeamId(valid);
  const question = questionOf(valid);
  const difficulty = valid.selectedDifficulty;

  const shared: GameplayModeState = {
    phase: valid.phase,
    activeTeamId,
    teamIdsJson: JSON.stringify(teams),
    positionsJson: valid.positionsJson,
    turnNumber: turnsOf(valid).length + 1,
    availableDifficultiesJson: JSON.stringify(availabilityOf(valid)),
    movementRangesJson: JSON.stringify(MARHALA_MOVEMENT_RANGES),
    ...(difficulty ? { selectedDifficulty: difficulty } : {}),
    // The landings the chosen difficulty could produce, so the board can show the
    // risk before the roll — never which value will actually come up.
    ...(difficulty
      ? {
          possibleLandingsJson: JSON.stringify(
            marhalaPossibleLandings(
              positionsOf(valid)[activeTeamId],
              difficulty as MarhalaDifficulty,
            ),
          ),
        }
      : {}),
    ...(valid.deadlineAt ? { deadlineAt: valid.deadlineAt } : {}),
    // The one-time «3، 2، 1، يلا!» before the first choice.
    ...(typeof valid.visibleFrom === 'string'
      ? { visibleFrom: valid.visibleFrom }
      : {}),
    // A right answer waiting for its roll: the answer is already out, the
    // movement is not decided until the dice are thrown.
    ...(valid.phase === 'rolling' && typeof valid.pendingTurnJson === 'string'
      ? { pendingTurnJson: valid.pendingTurnJson }
      : {}),
    ...(valid.lastTurnJson ? { lastTurnJson: valid.lastTurnJson } : {}),
    // The question the last turn answered, for its reveal on the room's screen.
    ...(typeof valid.revealQuestionJson === 'string' && valid.revealQuestionJson
      ? { revealQuestionJson: valid.revealQuestionJson }
      : {}),
    ...(valid.resultJson ? { resultJson: valid.resultJson } : {}),
    // The prompt and media, never the accepted answers or private authoring metadata.
    ...(question
      ? {
          questionPrompt: JSON.stringify(question.prompt),
          questionScopeId: question.scopeId,
          questionContentItemId: question.contentItemId,
          // The choices, in the server's shuffled order: id and label only. The
          // correct id stays in the runtime until the turn has resolved.
          ...(isMultipleChoice(question)
            ? {
                questionOptionsJson: JSON.stringify(
                  question.options.map(({ id, label }) => ({ id, label })),
                ),
              }
            : {}),
          ...(question.media && question.media.type !== 'none'
            ? {
                questionMediaJson: JSON.stringify({
                  type: question.media.type,
                  url: question.media.url,
                  ...(question.media.altText
                    ? { altText: question.media.altText }
                    : {}),
                }),
              }
            : {}),
        }
      : {}),
  };

  // Who carries the turn. Public: the room should see whose phone it is on.
  const turn =
    typeof valid.teamActionJson === 'string'
      ? assignmentFor(
          parseTeamActionAssignments(valid.teamActionJson),
          MARHALA_TURN_ACTION,
        )
      : undefined;
  const assigned = turn && turn.teamId === activeTeamId ? turn : undefined;
  const withHolder: GameplayModeState = assigned
    ? { ...shared, assignedParticipantId: assigned.participantId }
    : shared;

  if (!actor) return withHolder;
  const isActiveTeam = actor.teamId != null && actor.teamId === activeTeamId;
  return {
    ...withHolder,
    actorTeamId: actor.teamId ?? null,
    isActiveTeam,
    // A runtime without assignment keeps the old team-wide rule: anyone on the
    // active team may act, so every one of them "holds" the turn.
    isAssignedActor: assigned
      ? assigned.participantId === actor.participantId
      : isActiveTeam,
    ...(assigned && assigned.participantId === actor.participantId
      ? { ownAssignmentSequence: assigned.sequence }
      : {}),
  };
}

/** The result the launcher reports to the Match, when the race produced one. */
export function marhalaResult(
  state: GameplayModeState,
): MarhalaResult | undefined {
  return typeof state.resultJson === 'string' && state.resultJson
    ? (JSON.parse(state.resultJson) as MarhalaResult)
    : undefined;
}

export const MARHALA_GAMEPLAY_PLUGIN: GameplayModePlugin = {
  key: MARHALA_MODE_KEY,
  version: 1,
  stateSchemaVersion: 1,
  contentItemIds: (runtimeState) => {
    try {
      if (typeof runtimeState.questionJson !== 'string') return [];
      const question = JSON.parse(runtimeState.questionJson);
      const id = question?.contentItemId;
      return typeof id === 'string' && id ? [id] : [];
    } catch {
      return [];
    }
  },
  currentScopeName: (runtimeState) => {
    try {
      const question: unknown =
        typeof runtimeState.questionJson === 'string'
          ? JSON.parse(runtimeState.questionJson)
          : undefined;
      const name =
        question && typeof question === 'object' && !Array.isArray(question)
          ? (question as { scopeName?: unknown }).scopeName
          : undefined;
      return typeof name === 'string' && name.trim() ? name.trim() : undefined;
    } catch {
      return undefined;
    }
  },
  currentContentItemId: (runtimeState, roundState) => {
    try {
      if (typeof runtimeState.questionJson !== 'string') return undefined;
      const question = JSON.parse(runtimeState.questionJson);
      const id = question?.contentItemId;
      return typeof id === 'string' && id ? id : undefined;
    } catch {
      return undefined;
    }
  },
  /**
   * The clock belongs to the question, not to the session, and it is the same for
   * every difficulty — the risk a team elects is the movement range, never the time.
   */
  deadline: {
    source: 'runtime-state',
    commandType: MARHALA_COMMANDS.expireQuestion,
    activePhases: ['question'],
    // «وش تختارون؟» picks «متوسط», and «ارموا النرد» rolls by itself.
    commandTypeByPhase: {
      'difficulty-choice': MARHALA_COMMANDS.expireDifficulty,
      rolling: MARHALA_COMMANDS.expireRoll,
    },
  },
  createInitialRuntimeState: (context) =>
    validateRuntime(context.initialState ?? {}),
  createInitialRoundState: (context) =>
    validateRound({
      phase: String(
        validateRuntime(context.runtimeState ?? {}).phase,
      ) as MarhalaPhase,
    }),
  validateRuntimeState: validateRuntime,
  validateRoundState: validateRound,
  command(type) {
    if (
      type === MARHALA_COMMANDS.chooseDifficulty ||
      type === MARHALA_COMMANDS.submitAnswer ||
      type === MARHALA_COMMANDS.rollDice
    ) {
      return {
        type,
        authorization: 'connected-player',
        allowedRoundStatuses: ['active'],
        validatePayload: (payload) => payload,
      };
    }
    if (
      type === MARHALA_COMMANDS.expireDifficulty ||
      type === MARHALA_COMMANDS.expireRoll
    ) {
      return {
        type,
        authorization: 'internal',
        allowedRoundStatuses: ['active'],
        validatePayload: (payload) => payload,
      };
    }
    if (
      type === MARHALA_COMMANDS.openQuestion ||
      type === MARHALA_COMMANDS.expireQuestion ||
      type === MARHALA_COMMANDS.refreshAvailability ||
      type === MARHALA_COMMANDS.exhausted
    ) {
      // Server-owned: content arrives from the application layer, and expiry and
      // exhaustion are the server's conclusions rather than a player's action.
      return {
        type,
        authorization: 'controller',
        allowedRoundStatuses: ['active'],
        validatePayload: (payload) => payload,
      };
    }
    return undefined;
  },
  handleCommand: handle,
  requiredPresentationSurfaces: ({ runtimeState }) =>
    runtimeState.phase === 'question' ? [{ capability: 'shared' }] : undefined,
  activatePresentation: (state, now, context) => {
    // The challenge opens on «3، 2، 1، يلا!» before the first choice; the
    // 20-second «وش تختارون؟» clock starts when the count ends.
    if (
      state.phase === 'difficulty-choice' &&
      context?.presentationKind !== 'recurring' &&
      turnsOf(state).length === 0 &&
      typeof state.visibleFrom !== 'string'
    ) {
      const opensAt = challengeCountVisibleFrom(now);
      return validateRuntime({
        ...state,
        visibleFrom: opensAt.toISOString(),
        deadlineAt: new Date(
          opensAt.getTime() + MARHALA_DIFFICULTY_SECONDS * 1000,
        ).toISOString(),
      });
    }
    if (state.phase !== 'question' || state.deadlineAt) return state;
    // The previous turn's reveal is still up on the room's screen for a beat,
    // so the next clock starts when it comes down, never under it.
    const start = clockStartAfterReveal(now, turnsOf(state).at(-1)?.resolvedAt);
    return validateRuntime({ ...state, deadlineAt: deadlineFor(start) });
  },
  /**
   * Only the questions actually put in front of a team.
   *
   * Marhala draws one at a time, so this is naturally incremental: every recorded
   * turn was a presented question, plus the one currently open. Nothing is ever
   * planned ahead, so nothing unseen can be burned.
   */
  presentedContentItemIds({ runtimeState }) {
    try {
      const presented = turnsOf(runtimeState).map((turn) => turn.contentItemId);
      const open = questionOf(runtimeState);
      if (open) presented.push(open.contentItemId);
      return [...new Set(presented.filter(Boolean))];
    } catch {
      return [];
    }
  },
  projectRuntimeState: (state) => publicState(state),
  projectRuntimeStateForActor: (state, actor) => publicState(state, actor),
  projectRoundState: validateRound,
};
