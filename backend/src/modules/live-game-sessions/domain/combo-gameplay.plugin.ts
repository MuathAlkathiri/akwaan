import { nestedArrayContentIdsIn } from './gameplay-content-ids';
import { normalizeAnswer } from '../../../common/utils/answer-normalization.util';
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
  AnswerAutocompleteSpec,
  answerChoicesProjection,
  answerKeyLabel,
  isAnswerAutocompleteSpec,
  judgeAnswerSubmission,
  readAnswerSubmission,
} from './answer-autocomplete';
import {
  assertTeamActionAuthorized,
  assignmentFor,
  assignNextTeamActionOrHold,
  clearTeamAction,
  EligibleParticipant,
  parseTeamActionAssignments,
  serializeTeamActionAssignments,
  teamActionStandInWindow,
} from './team-action-assignment';
import {
  captainOrRotatingPlayer,
  nextLastHolderId,
  TeamNavigator,
} from './team-navigator';
import { SafeQuestionMedia } from './safe-question-media';
import {
  assertChallengeItemVisible,
  challengeCountVisibleFrom,
} from './challenge-count';

/**
 * Who answers the open Combo question — and then owns the تثبيت / كمل decision
 * that follows it. Held by the team's lobby captain while connected, otherwise
 * rotated over the team's whole roster, **once per question**: the rotation
 * moves only when the next question opens, never between answer and decision.
 * كسر الكومبو is deliberately not part of this: any connected player on the
 * opposing team may still arm it (approved 2026-11-15).
 */
export const COMBO_ANSWER_ACTION = 'combo.answer';

/** Hand the question about to open to one phone of the playing team. */
/**
 * كسر الكومبو belongs to the other team, so it cannot share the answer's
 * assignment — that one follows the team actually playing the run. The
 * opposing captain decides whether to spend the charge, the same way their own
 * captain decides whether to continue or bank.
 */
export const COMBO_BREAK_ACTION = 'combo.break';

export function assignComboQuestion(
  state: GameplayModeState,
  participants: readonly EligibleParticipant[],
  now: Date,
): GameplayModeState {
  if (typeof state.teamActionJson !== 'string') return state;
  const teamId = comboActiveTeamId(state);
  if (!teamId) return state;
  const answering = assignNextTeamActionOrHold(
    parseTeamActionAssignments(state.teamActionJson),
    {
      teamId,
      action: COMBO_ANSWER_ACTION,
      participants,
      now,
    },
  );
  const opponent = teamsOf(state).find((candidate) => candidate !== teamId);
  const withBreak = opponent
    ? assignNextTeamActionOrHold(answering.state, {
        teamId: opponent,
        action: COMBO_BREAK_ACTION,
        participants,
        now,
      }).state
    : answering.state;
  return {
    ...state,
    teamActionJson: serializeTeamActionAssignments(withBreak),
  };
}

/** A Run is over: nobody holds the playing team's question any more. */
/** Only a picture reaches the screens with a Combo question. */
const PICTURE_MEDIA = 'image';
function isPictureMedia(media: { type?: unknown } | null | undefined): boolean {
  return media?.type === PICTURE_MEDIA;
}

function closeComboQuestion(state: GameplayModeState): GameplayModeState {
  if (typeof state.teamActionJson !== 'string') return state;
  return {
    ...state,
    teamActionJson: serializeTeamActionAssignments(
      clearTeamAction(
        parseTeamActionAssignments(state.teamActionJson),
        COMBO_ANSWER_ACTION,
      ),
    ),
  };
}

/**
 * Only the phone holding the question may answer it, bank or continue. A
 * stale `assignmentSequence` — a phone the question moved away from during a
 * disconnect — is refused. A Run started before assignment keeps the old
 * team-wide rule.
 */
function assertHoldsComboQuestion(
  context: GameplayPluginContext,
  state: GameplayModeState,
  payload: GameplayCommandPayload,
): void {
  if (typeof state.teamActionJson !== 'string') return;
  assertTeamActionAuthorized(parseTeamActionAssignments(state.teamActionJson), {
    ...teamActionStandInWindow(context),
    action: COMBO_ANSWER_ACTION,
    teamId: comboActiveTeamId(state) ?? undefined,
    participantId: context.submitterParticipantId,
    ...(typeof payload.assignmentSequence === 'number'
      ? { sequence: payload.assignmentSequence }
      : {}),
  });
}

/** The open question's holder, if questions are assigned. */
function comboQuestionHolder(state: GameplayModeState) {
  if (typeof state.teamActionJson !== 'string') return undefined;
  const holder = assignmentFor(
    parseTeamActionAssignments(state.teamActionJson),
    COMBO_ANSWER_ACTION,
  );
  return holder && holder.teamId === comboActiveTeamId(state)
    ? holder
    : undefined;
}

/**
 * "الكومبو" — the Anime Signature mechanic.
 *
 * Knowledge plus push-your-luck. A team plays a Run of up to four questions of
 * rising stage, banking nothing as it goes: every correct answer adds one point
 * to an *unbanked* balance the team can either secure (تثبيت) or gamble on the
 * next question (كمل الكومبو). One wrong answer, or one expired clock, and the
 * whole unbanked balance is gone.
 *
 * The opponent holds one charge of "كسر الكومبو" per challenge. Armed secretly
 * against a live question, it does not change the question — it removes the
 * *right to stop*. Survive the forced question and the team is paid double for
 * it; miss it and the entire Run is lost. That is the pressure the mechanic
 * exists to create, and it is why the armed flag never appears in the target's
 * projection (see `publicState`).
 *
 * Two Runs per challenge, one each, then the challenge is over. Combo points are
 * the mechanic's own margin, never Match score — the launcher reports them as
 * `mechanicSummary` and the Match awards its ordinary Signature win to whoever
 * banked more.
 */

export const COMBO_MODE_KEY = 'combo';
/**
 * Every question, every stage — the forced one included. The clock is not the
 * difficulty lever (owner, redesign batch 4: 60 s, was 30).
 */
export const COMBO_QUESTION_SECONDS = Number(
  process.env.COMBO_QUESTION_SECONDS ?? 60,
);
/**
 * «نوقف ولا نكمّل» — how long the holder has to bank or continue. A team that
 * does not decide banks, exactly as if it had pressed «ثبّتوا».
 */
export const COMBO_DECISION_SECONDS = Number(
  process.env.COMBO_DECISION_SECONDS ?? 20,
);
/**
 * «تورّطتوا!» — how long the reveal stands before the forced question opens by
 * itself. The holder's phone may open it sooner.
 */
export const COMBO_BREAK_REVEAL_SECONDS = Number(
  process.env.COMBO_BREAK_REVEAL_SECONDS ?? 10,
);
/** Expires an undecided «نوقف ولا نكمّل»: the team banks. */
export const COMBO_EXPIRE_DECISION_COMMAND = 'expire-combo-decision';
/** Expires «تورّطتوا!»: the forced question opens. */
export const COMBO_EXPIRE_BREAK_REVEAL_COMMAND = 'expire-combo-break-reveal';
export const COMBO_QUESTIONS_PER_RUN = 4;
export const COMBO_RUNS_PER_CHALLENGE = 2;
/**
 * How long the hand-over recap holds before the server opens the next Run.
 *
 * **This is a lifecycle recovery fallback, not gameplay balance.** It is not the
 * approved 30-second question timer and must not be conflated with it: the host
 * normally advances the recap deliberately, and this only exists because
 * `run-complete` must not be a state that only the controller can leave. If they
 * drop there, nothing else would ever move the challenge — the freeze class this
 * lifecycle exists to prevent — so the phase carries a deadline like any other.
 *
 * Deliberately configurable and deliberately separate from
 * `COMBO_QUESTION_SECONDS`: tuning the recap window is an operational decision,
 * and changing it must never change how long a team gets to answer.
 */
export const COMBO_RUN_HANDOVER_SECONDS = Number(
  process.env.COMBO_RUN_HANDOVER_SECONDS ?? 20,
);
/** Surviving a forced question is worth this on top of the ordinary point. */
export const COMBO_BREAK_SURVIVAL_BONUS = 1;
export const COMBO_STAGES = [1, 2, 3, 4] as const;

export type ComboStage = (typeof COMBO_STAGES)[number];
export type ComboPhase =
  'question' | 'decision' | 'break-reveal' | 'run-complete' | 'completed';
export type ComboChargeState = 'available' | 'spent';

/** One planned question. `acceptedAnswers` is authored, never projected. */
export interface ComboPlannedQuestion {
  contentItemId: string;
  scopeId: string;
  stage: ComboStage;
  prompt: unknown;
  acceptedAnswers: string[];
  /**
   * Present when the answer is a name in the World's library and the pool is
   * large enough: the phone picks a suggestion and is judged by key. Absent,
   * the question is free text exactly as before. Never projected as is.
   */
  autocomplete?: AnswerAutocompleteSpec;
  /**
   * The question's picture, already narrowed to the player-safe shape (see
   * `toSafeQuestionMedia`). Absent or `null` for a text-only question.
   */
  media?: SafeQuestionMedia | null;
}

export interface ComboRunResult {
  teamId: string;
  runIndex: number;
  bankedPoints: number;
  questionsAnswered: number;
  /** Why the Run ended — the recap reads this rather than inferring it. */
  endedBy: 'cash-out' | 'combo-break' | 'timeout' | 'final-question';
  brokenByTeamId: string | null;
  endedAt: string;
}

export interface ComboResult {
  winnerTeamId: string | null;
  tie: boolean;
  points: Record<string, number>;
}

function fail(message: string): never {
  throw new LiveSessionDomainError('INVALID_COMBO_STATE', message);
}

function reject(code: string, message: string): never {
  throw new LiveSessionDomainError(code, message);
}

function parse<T>(value: unknown, label: string): T {
  if (typeof value !== 'string' || !value) fail(`${label} is missing`);
  try {
    return JSON.parse(value) as T;
  } catch {
    return fail(`${label} is not valid JSON`);
  }
}

function teamsOf(state: GameplayModeState): string[] {
  return parse<string[]>(state.teamIdsJson, 'Combo teams');
}

/** The full plan: one array of four questions per Run, fixed before play. */
function planOf(state: GameplayModeState): ComboPlannedQuestion[][] {
  return parse<ComboPlannedQuestion[][]>(
    state.questionPlanJson,
    'Combo question plan',
  );
}

function resultsOf(state: GameplayModeState): ComboRunResult[] {
  return parse<ComboRunResult[]>(state.runResultsJson, 'Combo run results');
}

function chargesOf(state: GameplayModeState): Record<string, ComboChargeState> {
  return parse<Record<string, ComboChargeState>>(
    state.chargesJson,
    'Combo break charges',
  );
}

/**
 * Resolve the authenticated command actor to a participating Combo team.
 *
 * `connected-player` is the outer session authorization boundary. Combo still
 * has to establish team ownership itself because its active Run changes from
 * Team A to Team B inside one generic gameplay round; the round's active team
 * follows the Match/session turn and is not a second source of Combo truth.
 */
function comboSubmitterTeamId(
  context: GameplayPluginContext,
  teams: readonly string[],
): string {
  const participant = (context.eligibleParticipants ?? []).find(
    (candidate) => candidate.participantId === context.submitterParticipantId,
  );
  if (!participant?.teamId || !teams.includes(participant.teamId)) {
    reject(
      'COMBO_COMMAND_FORBIDDEN',
      'Only an eligible competing Combo player may act',
    );
  }
  return participant.teamId;
}

function assertActiveComboTeam(
  context: GameplayPluginContext,
  state: GameplayModeState,
  activeTeamId: string | null,
): void {
  const submitterTeamId = comboSubmitterTeamId(context, teamsOf(state));
  if (!activeTeamId || submitterTeamId !== activeTeamId) {
    reject(
      'COMBO_COMMAND_FORBIDDEN',
      'Only a player on the active Combo team may issue this command',
    );
  }
}

/**
 * The team whose Run is being played. Runs are taken in the order the plan was
 * built, so the active team is a function of `runIndex` and never stored twice.
 */
export function comboActiveTeamId(state: GameplayModeState): string | null {
  const teams = teamsOf(state);
  const runIndex = Number(state.runIndex);
  return runIndex >= 0 && runIndex < teams.length ? teams[runIndex] : null;
}

function currentQuestion(
  state: GameplayModeState,
): ComboPlannedQuestion | undefined {
  return planOf(state)[Number(state.runIndex)]?.[Number(state.questionIndex)];
}

/**
 * Whether a further question exists after the current one.
 *
 * `كسر الكومبو` is only legal while this is true: the ability works by forcing
 * the next question, so with nothing left to force there is nothing to arm.
 */
export function comboHasNextQuestion(state: GameplayModeState): boolean {
  const run = planOf(state)[Number(state.runIndex)] ?? [];
  return Number(state.questionIndex) + 1 < run.length;
}

function validateRuntime(state: GameplayModeState): GameplayModeState {
  const teams = teamsOf(state);
  const plan = planOf(state);
  const results = resultsOf(state);
  const charges = chargesOf(state);
  const phases: ComboPhase[] = [
    'question',
    'decision',
    'break-reveal',
    'run-complete',
    'completed',
  ];
  if (
    teams.length !== COMBO_RUNS_PER_CHALLENGE ||
    new Set(teams).size !== teams.length ||
    plan.length !== COMBO_RUNS_PER_CHALLENGE ||
    plan.some(
      (run) =>
        run.length !== COMBO_QUESTIONS_PER_RUN ||
        run.some(
          (question, index) =>
            !question.contentItemId ||
            !question.scopeId ||
            question.stage !== COMBO_STAGES[index] ||
            !Array.isArray(question.acceptedAnswers) ||
            !question.acceptedAnswers.length,
        ),
    ) ||
    !phases.includes(state.phase as ComboPhase) ||
    !Number.isInteger(state.runIndex) ||
    Number(state.runIndex) < 0 ||
    Number(state.runIndex) > COMBO_RUNS_PER_CHALLENGE ||
    !Number.isInteger(state.questionIndex) ||
    Number(state.questionIndex) < 0 ||
    Number(state.questionIndex) >= COMBO_QUESTIONS_PER_RUN ||
    !Number.isInteger(state.unbankedPoints) ||
    Number(state.unbankedPoints) < 0 ||
    results.length > COMBO_RUNS_PER_CHALLENGE ||
    teams.some((teamId) => !['available', 'spent'].includes(charges[teamId])) ||
    typeof state.forcedQuestion !== 'boolean'
  ) {
    return fail(
      'Combo requires two teams, two four-stage runs, and a coherent phase',
    );
  }
  const armedBy = state.armedBreakByTeamId;
  if (armedBy !== null && !teams.includes(String(armedBy))) {
    return fail('Combo break can only be armed by a participating team');
  }
  return {
    ...state,
    teamIdsJson: JSON.stringify(teams),
    questionPlanJson: JSON.stringify(plan),
    runResultsJson: JSON.stringify(results),
    chargesJson: JSON.stringify(charges),
  };
}

function validateRound(state: GameplayModeState): GameplayModeState {
  if (
    !Number.isInteger(state.runIndex) ||
    !Number.isInteger(state.questionIndex) ||
    typeof state.phase !== 'string'
  ) {
    return fail('Combo round progress is incomplete');
  }
  return state;
}

function answerPayload(
  payload: GameplayCommandPayload,
): GameplayCommandPayload {
  // `{ answer }` for free text, `{ answerKey }` for a chosen suggestion; which
  // one the open question takes is decided when it is judged.
  readAnswerSubmission(
    payload,
    ['assignmentSequence'],
    'INVALID_COMBO_SUBMISSION',
  );
  if (
    payload.assignmentSequence !== undefined &&
    typeof payload.assignmentSequence !== 'number'
  ) {
    reject('INVALID_COMBO_SUBMISSION', 'Submit one non-empty answer');
  }
  return payload;
}

/**
 * Cash Out / Continue carry nothing but, optionally, the holder's assignment
 * sequence — the proof the deciding phone still holds the question.
 */
function decisionPayload(
  payload: GameplayCommandPayload,
): GameplayCommandPayload {
  const keys = Object.keys(payload);
  if (
    keys.some((key) => key !== 'assignmentSequence') ||
    (payload.assignmentSequence !== undefined &&
      typeof payload.assignmentSequence !== 'number')
  ) {
    reject('INVALID_COMBO_COMMAND', 'This command does not accept a payload');
  }
  return typeof payload.assignmentSequence === 'number'
    ? { assignmentSequence: payload.assignmentSequence }
    : {};
}

function noPayload(payload: GameplayCommandPayload): GameplayCommandPayload {
  if (Object.keys(payload).length) {
    reject('INVALID_COMBO_COMMAND', 'This command does not accept a payload');
  }
  return {};
}

/** A fresh clock for the question at `questionIndex`. */
function questionDeadline(now: Date): string {
  return new Date(now.getTime() + COMBO_QUESTION_SECONDS * 1000).toISOString();
}

function secondsFrom(now: Date, seconds: number): string {
  return new Date(now.getTime() + seconds * 1000).toISOString();
}

/**
 * End the active Run and hand over, or finish the challenge.
 *
 * Every ending funnels through here — cash out, wrong answer, expired clock and
 * the final question all converge, so there is exactly one place that decides
 * what a finished Run means. That is what keeps `combo-break` from growing a
 * second copy of end-of-run logic.
 */
function endRun(
  state: GameplayModeState,
  input: {
    bankedPoints: number;
    endedBy: ComboRunResult['endedBy'];
    brokenByTeamId: string | null;
    now: Date;
  },
): GameplayModeState {
  const teams = teamsOf(state);
  const runIndex = Number(state.runIndex);
  const teamId = teams[runIndex];
  const results = [
    ...resultsOf(state),
    {
      teamId,
      runIndex,
      bankedPoints: input.bankedPoints,
      questionsAnswered: Number(state.questionIndex) + 1,
      endedBy: input.endedBy,
      brokenByTeamId: input.brokenByTeamId,
      endedAt: input.now.toISOString(),
    },
  ];
  const nextRunIndex = runIndex + 1;
  const finished = nextRunIndex >= COMBO_RUNS_PER_CHALLENGE;
  const base: GameplayModeState = {
    ...closeComboQuestion(state),
    runResultsJson: JSON.stringify(results),
    unbankedPoints: 0,
    // The armed charge is consumed by the attempt, not by the outcome, so it is
    // cleared here whether or not it ever became visible.
    armedBreakByTeamId: null,
    forcedQuestion: false,
    deadlineAt: null,
  };
  if (!finished) {
    return validateRuntime({
      ...base,
      runIndex: nextRunIndex,
      questionIndex: 0,
      phase: 'run-complete',
      // Armed so the hand-over cannot depend on the host coming back.
      deadlineAt: new Date(
        input.now.getTime() + COMBO_RUN_HANDOVER_SECONDS * 1000,
      ).toISOString(),
    });
  }
  const points = Object.fromEntries(
    teams.map((candidate) => [
      candidate,
      results
        .filter((result) => result.teamId === candidate)
        .reduce((total, result) => total + result.bankedPoints, 0),
    ]),
  );
  const best = Math.max(...Object.values(points));
  const leaders = teams.filter((candidate) => points[candidate] === best);
  const result: ComboResult = {
    // A tie is reported as a tie. The Match already knows how to record a
    // challenge with no winner; inventing a tie-breaker here would be a product
    // decision this mechanic is not entitled to make.
    winnerTeamId: leaders.length === 1 ? leaders[0] : null,
    tie: leaders.length !== 1,
    points,
  };
  return validateRuntime({
    ...base,
    runIndex: nextRunIndex - 1,
    phase: 'completed',
    resultJson: JSON.stringify(result),
  });
}

/** Open the next question of the active Run with a fresh clock. */
function openQuestion(
  state: GameplayModeState,
  input: {
    questionIndex: number;
    forced: boolean;
    now: Date;
    participants: readonly EligibleParticipant[];
  },
): GameplayModeState {
  const assigned = {
    ...assignComboQuestion(state, input.participants, input.now),
  };
  // Only the challenge's first question opens behind the count.
  delete assigned.visibleFrom;
  return validateRuntime({
    // The rotation advances here, and only here: one holder per question.
    ...assigned,
    questionIndex: input.questionIndex,
    phase: 'question',
    forcedQuestion: input.forced,
    // The previous question's truth never trails into this one.
    lastQuestionRevealJson: null,
    deadlineAt: questionDeadline(input.now),
  });
}

/** What one resolved Combo question was, for the reveal that follows it. */
export interface ComboQuestionReveal {
  questionIndex: number;
  teamId: string;
  submittedAnswer: string | null;
  correctAnswer: string;
  correct: boolean;
  resolvedBy: 'answer' | 'timeout';
  earned: number;
  /** When the server resolved it, so a reveal can pace itself honestly. */
  resolvedAt: string;
}

/**
 * Attach the answer truth of the question that has just ended.
 *
 * Written at resolution and nowhere else: the canonical answer is read from the
 * question the team has already finished, so there is no state in which this
 * record exists and the question is still open. `openQuestion` clears it, so it
 * can never trail into the next one.
 */
function recordQuestionReveal(
  state: GameplayModeState,
  input: {
    submittedAnswer: string | null;
    correct: boolean;
    resolvedBy: 'answer' | 'timeout';
    earned: number;
    now: Date;
  },
): GameplayModeState {
  const question = currentQuestion(state);
  const teamId = comboActiveTeamId(state);
  // No question or no team on it means there is nothing that just resolved.
  if (!question || !teamId) return state;
  const reveal: ComboQuestionReveal = {
    questionIndex: Number(state.questionIndex),
    teamId,
    submittedAnswer: input.submittedAnswer,
    correctAnswer:
      answerKeyLabel(question.autocomplete) ??
      question.acceptedAnswers[0] ??
      '',
    correct: input.correct,
    resolvedBy: input.resolvedBy,
    earned: input.earned,
    resolvedAt: input.now.toISOString(),
  };
  return { ...state, lastQuestionRevealJson: JSON.stringify(reveal) };
}

/**
 * One answer a player gave, kept for the end-of-Match titles (batch 7): who
 * answered which question of which Run, and whether it was right. A Run
 * started before this existed simply has no entries.
 */
export interface ComboAnswerLogEntry {
  runIndex: number;
  teamId: string;
  participantId: string;
  correct: boolean;
  at: string;
}

export function comboAnswerLog(
  state: GameplayModeState,
): ComboAnswerLogEntry[] {
  if (typeof state.answerLogJson !== 'string' || !state.answerLogJson) {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(state.answerLogJson);
    return Array.isArray(parsed) ? (parsed as ComboAnswerLogEntry[]) : [];
  } catch {
    return [];
  }
}

function logComboAnswer(
  state: GameplayModeState,
  entry: Omit<ComboAnswerLogEntry, 'participantId'> & {
    participantId?: string;
  },
): GameplayModeState {
  if (!entry.participantId) return state;
  return {
    ...state,
    answerLogJson: JSON.stringify([
      ...comboAnswerLog(state),
      { ...entry, participantId: entry.participantId },
    ]),
  };
}

/**
 * Resolve a lost question — wrong answer or expired clock, they are the same
 * event as far as the Run is concerned.
 */
function comboBreak(
  state: GameplayModeState,
  input: { endedBy: 'combo-break' | 'timeout'; now: Date },
): GameplayModeState {
  const armedBy = state.armedBreakByTeamId;
  return endRun(state, {
    // The whole unbanked balance, including anything earned before the opponent
    // armed their charge.
    bankedPoints: 0,
    endedBy: input.endedBy,
    brokenByTeamId: armedBy === null ? null : String(armedBy),
    now: input.now,
  });
}

/**
 * Resolve a won question.
 *
 * Three outcomes, in strict order of precedence: a forced question pays its
 * survival bonus and returns the right to stop; the final question banks
 * automatically because there is nothing left to gamble on; anything else opens
 * the ordinary تثبيت/كمل decision. If a charge was armed against this question,
 * the reveal replaces that decision with a forced next question.
 */
function comboCorrect(state: GameplayModeState, now: Date): GameplayModeState {
  const wasForced = state.forcedQuestion === true;
  // +1 for the answer, +1 more if this was a question the team was forced into.
  const earned = 1 + (wasForced ? COMBO_BREAK_SURVIVAL_BONUS : 0);
  const unbanked = Number(state.unbankedPoints) + earned;
  const questionIndex = Number(state.questionIndex);
  const isFinal = questionIndex + 1 >= COMBO_QUESTIONS_PER_RUN;
  const banked: GameplayModeState = {
    ...state,
    unbankedPoints: unbanked,
    forcedQuestion: false,
    deadlineAt: null,
  };
  if (isFinal) {
    // Automatic تثبيت. Offering "continue" with no question behind it would be
    // a decision with one legal answer.
    return endRun(banked, {
      bankedPoints: unbanked,
      endedBy: 'final-question',
      // Surviving is not being broken, even if a charge was spent trying.
      brokenByTeamId: null,
      now,
    });
  }
  const armedBy = state.armedBreakByTeamId;
  if (armedBy !== null && !wasForced) {
    // The charge becomes visible only now, and only because the team survived
    // the question it was armed against.
    return validateRuntime({
      ...banked,
      phase: 'break-reveal',
      armedBreakByTeamId: armedBy,
      // The forced question opens by itself if nobody presses.
      deadlineAt: secondsFrom(now, COMBO_BREAK_REVEAL_SECONDS),
    });
  }
  return validateRuntime({
    ...banked,
    phase: 'decision',
    armedBreakByTeamId: null,
    // An undecided team banks when this runs out.
    deadlineAt: secondsFrom(now, COMBO_DECISION_SECONDS),
  });
}

/** The scheduler drives expiry as the controller: prove the clock elapsed. */
function assertComboDeadlineElapsed(state: GameplayModeState, now: Date) {
  const deadlineAt = state.deadlineAt;
  if (
    typeof deadlineAt !== 'string' ||
    Date.parse(deadlineAt) > now.getTime()
  ) {
    reject('COMBO_DEADLINE_NOT_REACHED', 'The Combo clock has not expired');
  }
}

/**
 * «كمّلوا», or the forced question after «تورّطتوا!» — by a press or by the
 * clock, the same transition.
 */
function continueRun(
  state: GameplayModeState,
  input: {
    forced: boolean;
    now: Date;
    participants: readonly EligibleParticipant[];
  },
): GameplayModeState {
  // The arming team is deliberately *not* cleared when the forced question
  // opens: if that question is lost, the recap has to be able to say who
  // forced it. It is already public by this point — the reveal happened.
  return openQuestion(
    input.forced ? state : { ...state, armedBreakByTeamId: null },
    {
      questionIndex: Number(state.questionIndex) + 1,
      forced: input.forced,
      now: input.now,
      participants: input.participants,
    },
  );
}

/**
 * Who opens the next Run from their phone during the hand-over: the team that
 * plays next — its captain while connected, otherwise its players take turns
 * (`captainOrRotatingPlayer`). Only while the hand-over is held.
 *
 * `participants` must be the session's team players in roster order; the
 * permission check and the snapshot pass the same list.
 */
export function comboNavigator(input: {
  runtimeState: GameplayModeState;
  participants: readonly EligibleParticipant[];
  captains?: Readonly<Record<string, string | undefined>>;
}): TeamNavigator | undefined {
  const runtime = input.runtimeState;
  if (runtime.phase !== 'run-complete') return undefined;
  let teamId: string | null;
  try {
    teamId = comboActiveTeamId(runtime);
  } catch {
    return undefined;
  }
  if (!teamId) return undefined;
  let captainId: string | undefined;
  try {
    captainId =
      typeof runtime.teamActionJson === 'string'
        ? parseTeamActionAssignments(runtime.teamActionJson).rotations.find(
            (rotation) => rotation.teamId === teamId,
          )?.captainId
        : undefined;
  } catch {
    captainId = undefined;
  }
  return captainOrRotatingPlayer({
    teamId,
    participants: input.participants,
    captainId: captainId ?? input.captains?.[teamId],
    lastHolderId:
      typeof runtime.navigatorLastId === 'string'
        ? runtime.navigatorLastId
        : undefined,
  });
}

/** Record that the hand-over's navigator turn was used. */
function withNavigatorUsed(
  state: GameplayModeState,
  participants: readonly EligibleParticipant[],
): GameplayModeState {
  const last = nextLastHolderId(
    comboNavigator({ runtimeState: state, participants }),
    typeof state.navigatorLastId === 'string'
      ? state.navigatorLastId
      : undefined,
  );
  return last ? { ...state, navigatorLastId: last } : state;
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
  const activeTeamId = comboActiveTeamId(state);
  const phase = String(state.phase) as ComboPhase;
  const participants = context.eligibleParticipants ?? [];

  const settle = (
    next: GameplayModeState,
    eventType: string,
    eventPayload: GameplayModeState,
  ): GameplayCommandResult => ({
    runtimeState: next,
    roundState: validateRound({
      runIndex: next.runIndex,
      questionIndex: next.questionIndex,
      phase: next.phase,
    }),
    eventType,
    eventPayload,
    effects: [],
  });

  if (command.type === 'submit-combo-answer') {
    assertActiveComboTeam(context, state, activeTeamId);
    assertHoldsComboQuestion(context, state, command.payload);
    if (phase !== 'question') {
      reject('COMBO_NO_ACTIVE_QUESTION', 'No Combo question is open');
    }
    // Nothing is answered while «3، 2، 1، يلا!» is still on screen.
    assertChallengeItemVisible(
      typeof state.visibleFrom === 'string' ? state.visibleFrom : null,
      now,
    );
    const question = currentQuestion(state);
    if (!question) {
      reject('COMBO_NO_ACTIVE_QUESTION', 'No Combo question is open');
    }
    // Autocomplete questions are judged by the chosen key and refuse free
    // text; every other question keeps the free-text rule unchanged.
    const { correct, submittedLabel: submitted } = judgeAnswerSubmission(
      question.autocomplete,
      readAnswerSubmission(
        command.payload,
        ['assignmentSequence'],
        'INVALID_COMBO_SUBMISSION',
      ),
      (answer) =>
        question.acceptedAnswers
          .map(normalizeAnswer)
          .includes(normalizeAnswer(answer)),
      'INVALID_COMBO_SUBMISSION',
    );
    // Recorded before the run advances, so the reveal describes the question
    // that just ended rather than whatever the Run moved on to.
    const resolved = logComboAnswer(
      recordQuestionReveal(state, {
        submittedAnswer: submitted,
        correct,
        resolvedBy: 'answer',
        earned: correct
          ? 1 + (state.forcedQuestion === true ? COMBO_BREAK_SURVIVAL_BONUS : 0)
          : 0,
        now,
      }),
      {
        runIndex: Number(state.runIndex),
        teamId: String(activeTeamId ?? ''),
        participantId: context.submitterParticipantId,
        correct,
        at: now.toISOString(),
      },
    );
    const next = correct
      ? comboCorrect(resolved, now)
      : comboBreak(resolved, { endedBy: 'combo-break', now });
    return settle(
      next,
      correct ? 'combo-answer-correct' : 'combo-answer-incorrect',
      {
        correct,
        teamId: activeTeamId,
        questionIndex: state.questionIndex,
        unbankedPoints: next.unbankedPoints,
      },
    );
  }

  if (
    command.type === COMBO_EXPIRE_DECISION_COMMAND ||
    command.type === COMBO_EXPIRE_BREAK_REVEAL_COMMAND
  ) {
    const expected =
      command.type === COMBO_EXPIRE_DECISION_COMMAND
        ? 'decision'
        : 'break-reveal';
    if (phase !== expected) {
      reject('COMBO_NO_ACTIVE_QUESTION', 'No Combo clock is running');
    }
    assertComboDeadlineElapsed(state, now);
    if (phase === 'decision') {
      // Nobody decided: the balance is kept, the same as «ثبّتوا».
      const next = endRun(state, {
        bankedPoints: Number(state.unbankedPoints),
        endedBy: 'cash-out',
        brokenByTeamId: null,
        now,
      });
      return settle(next, 'combo-decision-expired', {
        teamId: activeTeamId,
        bankedPoints: state.unbankedPoints,
      });
    }
    const next = continueRun(state, { forced: true, now, participants });
    return settle(next, 'combo-forced-question', {
      teamId: activeTeamId,
      questionIndex: next.questionIndex,
      forced: true,
      advancedBy: 'deadline',
    });
  }

  if (command.type === 'expire-combo-question') {
    // One deadline owner, two things it can be counting: a live question, or the
    // hand-over recap. Both are resolved here so the mechanic keeps a single
    // expiry command and the scheduler keeps a single contract.
    if (phase !== 'question' && phase !== 'run-complete') {
      reject('COMBO_NO_ACTIVE_QUESTION', 'No Combo clock is running');
    }
    assertComboDeadlineElapsed(state, now);
    if (phase === 'run-complete') {
      const opened = openQuestion(withNavigatorUsed(state, participants), {
        questionIndex: 0,
        forced: false,
        now,
        participants,
      });
      return settle(opened, 'combo-run-started', {
        teamId: comboActiveTeamId(opened),
        runIndex: opened.runIndex,
        advancedBy: 'deadline',
      });
    }
    // A timeout submitted nothing; the record says so rather than inventing one.
    const next = comboBreak(
      recordQuestionReveal(state, {
        submittedAnswer: null,
        correct: false,
        resolvedBy: 'timeout',
        earned: 0,
        now,
      }),
      { endedBy: 'timeout', now },
    );
    return settle(next, 'combo-question-expired', {
      teamId: activeTeamId,
      questionIndex: state.questionIndex,
    });
  }

  if (command.type === 'cash-out-combo') {
    assertActiveComboTeam(context, state, activeTeamId);
    assertHoldsComboQuestion(context, state, command.payload);
    // Only reachable from the ordinary decision. `break-reveal` deliberately
    // does not accept it — removing the right to stop is the whole ability.
    if (phase !== 'decision') {
      reject('COMBO_CASH_OUT_NOT_AVAILABLE', 'Combo cannot be banked now');
    }
    const next = endRun(state, {
      bankedPoints: Number(state.unbankedPoints),
      endedBy: 'cash-out',
      brokenByTeamId: null,
      now,
    });
    return settle(next, 'combo-cashed-out', {
      teamId: activeTeamId,
      bankedPoints: state.unbankedPoints,
    });
  }

  if (command.type === 'continue-combo') {
    assertActiveComboTeam(context, state, activeTeamId);
    assertHoldsComboQuestion(context, state, command.payload);
    if (phase !== 'decision' && phase !== 'break-reveal') {
      reject(
        'COMBO_CONTINUE_NOT_AVAILABLE',
        'Combo has no question to continue to',
      );
    }
    if (!comboHasNextQuestion(state)) {
      reject(
        'COMBO_CONTINUE_NOT_AVAILABLE',
        'Combo has no question to continue to',
      );
    }
    const forced = phase === 'break-reveal';
    const next = continueRun(state, { forced, now, participants });
    return settle(next, forced ? 'combo-forced-question' : 'combo-continued', {
      teamId: activeTeamId,
      questionIndex: next.questionIndex,
      forced,
    });
  }

  if (command.type === 'advance-combo-run') {
    // The handover beat. A Run ending leaves the recap on screen rather than
    // starting the next team's clock behind it, so the host opens the next Run
    // deliberately — the same shape as `advance-closest-item`.
    if (phase !== 'run-complete') {
      reject('COMBO_NO_RUN_TO_ADVANCE', 'No finished Combo run is waiting');
    }
    // Whoever opened it — the next team's phone or the host — that phone's
    // turn to move the room on is used.
    const next = openQuestion(withNavigatorUsed(state, participants), {
      questionIndex: 0,
      forced: false,
      now,
      participants,
    });
    return settle(next, 'combo-run-started', {
      teamId: comboActiveTeamId(next),
      runIndex: next.runIndex,
    });
  }

  if (command.type === 'arm-combo-break') {
    // Resolved from the authenticated submitter the session layer supplies, not
    // from anything the client asserts about itself.
    const armingTeamId = comboSubmitterTeamId(context, teamsOf(state));
    if (armingTeamId === activeTeamId) {
      reject(
        'COMBO_BREAK_FORBIDDEN',
        'كسر الكومبو can only be used against the other team',
      );
    }
    if (phase !== 'question') {
      reject('COMBO_BREAK_NOT_AVAILABLE', 'كسر الكومبو needs a live question');
    }
    assertChallengeItemVisible(
      typeof state.visibleFrom === 'string' ? state.visibleFrom : null,
      now,
    );
    // Structural rule, enforced here and not merely hidden by the client: the
    // ability works by forcing the *next* question, so the final one is immune.
    if (!comboHasNextQuestion(state)) {
      reject(
        'COMBO_BREAK_NOT_AVAILABLE',
        'كسر الكومبو cannot be used on the final question',
      );
    }
    const charges = chargesOf(state);
    if (charges[armingTeamId] !== 'available') {
      reject('COMBO_BREAK_ALREADY_SPENT', 'كسر الكومبو has already been used');
    }
    if (state.armedBreakByTeamId !== null) {
      reject('COMBO_BREAK_ALREADY_SPENT', 'كسر الكومبو is already armed');
    }
    // Which team may break is settled above; this settles which phone.
    if (typeof state.teamActionJson === 'string') {
      const assignments = parseTeamActionAssignments(state.teamActionJson);
      // Not opened yet on a runtime that predates this: never freeze a charge
      // the team is entitled to spend.
      if (assignmentFor(assignments, COMBO_BREAK_ACTION)) {
        assertTeamActionAuthorized(assignments, {
          ...teamActionStandInWindow(context),
          action: COMBO_BREAK_ACTION,
          teamId: armingTeamId,
          participantId: context.submitterParticipantId,
        });
      }
    }
    const next = validateRuntime({
      ...state,
      chargesJson: JSON.stringify({ ...charges, [armingTeamId]: 'spent' }),
      armedBreakByTeamId: armingTeamId,
    });
    // The event type is part of every viewer's snapshot (the runtime's recent
    // transitions), so it is deliberately neutral: it must not tell the
    // playing team that a charge was just armed against them.
    return settle(next, 'combo-state-updated', { armedByTeamId: armingTeamId });
  }

  return reject(
    'UNSUPPORTED_COMBO_COMMAND',
    `Combo cannot handle "${command.type}"`,
  );
}

/**
 * What a viewer may see.
 *
 * Two secrets live in this state and neither is ever projected: the authored
 * `acceptedAnswers` of every planned question, and — until it is revealed — the
 * fact that a charge of كسر الكومبو is armed.
 *
 * The armed flag is **omitted**, not falsified. The running team receives a
 * state with no key for it at all, so there is nothing for a client to notice,
 * log, or reveal early. Only the arming team is told, and only about its own
 * action.
 */
function publicState(
  state: GameplayModeState,
  actor?: InteractionActorProjection,
): GameplayModeState {
  const valid = validateRuntime(state);
  const teams = teamsOf(valid);
  const plan = planOf(valid);
  const runIndex = Number(valid.runIndex);
  const questionIndex = Number(valid.questionIndex);
  const phase = String(valid.phase) as ComboPhase;
  const activeTeamId = comboActiveTeamId(valid);
  const question = plan[runIndex]?.[questionIndex];
  const armedBy = valid.armedBreakByTeamId;
  const revealed = phase === 'break-reveal';
  const charges = chargesOf(valid);
  // Between arming and «تورّطوا!» the arming team's charge is a secret: to
  // everyone but that team it still reads `available`, so neither the playing
  // team nor the shared screen can tell it was just spent. Once revealed (or
  // once the Run it was armed against is over) it reads as it is.
  const secretlyArmed =
    armedBy !== null && !revealed && valid.forcedQuestion !== true;
  const chargesSeenBy = (viewerTeamId: string | null | undefined) =>
    JSON.stringify(
      secretlyArmed && viewerTeamId !== String(armedBy)
        ? { ...charges, [String(armedBy)]: 'available' }
        : charges,
    );

  const shared: GameplayModeState = {
    phase,
    runIndex,
    questionIndex,
    questionNumber: questionIndex + 1,
    questionsPerRun: COMBO_QUESTIONS_PER_RUN,
    activeTeamId,
    unbankedPoints: valid.unbankedPoints,
    forcedQuestion: valid.forcedQuestion,
    teamIdsJson: JSON.stringify(teams),
    runResultsJson: valid.runResultsJson,
    // Whether a charge was used is public once it is no longer a secret (see
    // `chargesSeenBy`); while armed and unrevealed it reads `available`.
    chargesJson: chargesSeenBy(undefined),
    ...(valid.deadlineAt ? { deadlineAt: valid.deadlineAt } : {}),
    // The first question opens behind the shared count; every screen derives
    // «3، 2، 1، يلا!» from this instant.
    ...(typeof valid.visibleFrom === 'string'
      ? { visibleFrom: valid.visibleFrom }
      : {}),
    ...(valid.resultJson ? { resultJson: valid.resultJson } : {}),
    // Present only because a question already resolved: `openQuestion` clears
    // it, so it can never be readable while its question is still open.
    ...(valid.lastQuestionRevealJson
      ? { lastQuestionRevealJson: valid.lastQuestionRevealJson }
      : {}),
    // The prompt and its stage, never the accepted answers.
    ...(question
      ? {
          questionPrompt: JSON.stringify(question.prompt),
          questionStage: question.stage,
          questionScopeId: question.scopeId,
          questionContentItemId: question.contentItemId,
          // The picture the question asks about, in the player-safe shape.
          ...(isPictureMedia(question.media) && question.media?.url
            ? { questionMediaJson: JSON.stringify(question.media) }
            : {}),
          // The suggestion list, never the answer key. Absent = free text.
          ...(isAnswerAutocompleteSpec(question.autocomplete)
            ? answerChoicesProjection(question.autocomplete)
            : {}),
        }
      : {}),
    // Revealed to everyone the moment the target survives the armed question.
    // Public from the reveal onward, including while the forced question is
    // being played — the screen has to keep showing who forced it.
    ...((revealed || valid.forcedQuestion === true) && armedBy !== null
      ? { comboBreakRevealedByTeamId: String(armedBy) }
      : {}),
  };

  // Whose phone holds the question. Public: it says nothing about the break.
  const holder = comboQuestionHolder(valid);
  if (holder) shared.assignedParticipantId = holder.participantId;

  if (!actor) return shared;

  const isArmingTeam =
    armedBy !== null &&
    actor.teamId != null &&
    actor.teamId === String(armedBy);
  const isActiveTeam = actor.teamId != null && actor.teamId === activeTeamId;
  // Which phone of the *other* team holds «ورّطوهم» — its captain, or its turn
  // in the rotation. Told only to that team: it is their own business.
  const breakHolder =
    !isActiveTeam &&
    actor.teamId != null &&
    typeof valid.teamActionJson === 'string'
      ? assignmentFor(
          parseTeamActionAssignments(valid.teamActionJson),
          COMBO_BREAK_ACTION,
        )
      : undefined;
  const ownBreakHolder =
    breakHolder && breakHolder.teamId === actor.teamId
      ? breakHolder
      : undefined;
  return {
    ...shared,
    chargesJson: chargesSeenBy(actor.teamId),
    actorTeamId: actor.teamId ?? null,
    isActiveTeam,
    // Answering, banking and continuing belong to the question's holder; a
    // Run started before assignment keeps the whole-team rule.
    isAssignedActor: holder
      ? holder.participantId === actor.participantId
      : isActiveTeam,
    ...(holder && holder.participantId === actor.participantId
      ? { ownAssignmentSequence: holder.sequence }
      : {}),
    canArmComboBreak:
      phase === 'question' &&
      actor.teamId != null &&
      actor.teamId !== activeTeamId &&
      charges[actor.teamId] === 'available' &&
      armedBy === null &&
      comboHasNextQuestion(valid),
    ...(ownBreakHolder
      ? {
          breakHolderParticipantId: ownBreakHolder.participantId,
          isBreakHolder: ownBreakHolder.participantId === actor.participantId,
        }
      : {}),
    // Private acknowledgement, for the arming side only. Before the reveal no
    // other projection carries any form of this key.
    ...(isArmingTeam && !revealed ? { ownComboBreakArmed: true } : {}),
  };
}

export const COMBO_GAMEPLAY_PLUGIN: GameplayModePlugin = {
  key: COMBO_MODE_KEY,
  version: 1,
  stateSchemaVersion: 1,
  contentItemIds: (runtimeState) =>
    nestedArrayContentIdsIn(runtimeState.questionPlanJson, 'contentItemId'),
  currentContentItemId: (runtimeState) => {
    try {
      const plan = JSON.parse(String(runtimeState.questionPlanJson));
      if (runtimeState.runIndex == null || runtimeState.questionIndex == null)
        return undefined;
      const run = Number(runtimeState.runIndex);
      const index = Number(runtimeState.questionIndex);
      if (
        !Array.isArray(plan) ||
        !Number.isInteger(run) ||
        run < 0 ||
        !Number.isInteger(index) ||
        index < 0
      )
        return undefined;
      const id = plan[run]?.[index]?.contentItemId;
      return typeof id === 'string' && id ? id : undefined;
    } catch {
      return undefined;
    }
  },
  // Each question carries its own clock, so the deadline lives on the runtime.
  // The question and the hand-over expire through `expire-combo-question`;
  // «نوقف ولا نكمّل» (banks) and «تورّطتوا!» (opens the forced question) each
  // through their own command. `completed` is never armed.
  deadline: {
    source: 'runtime-state',
    commandType: 'expire-combo-question',
    activePhases: ['question', 'run-complete'],
    commandTypeByPhase: {
      decision: COMBO_EXPIRE_DECISION_COMMAND,
      'break-reveal': COMBO_EXPIRE_BREAK_REVEAL_COMMAND,
    },
    // Fair-start: the first question's clock is armed only once a presentation
    // surface is ready (see `activatePresentation`), so a slow client cold-start
    // never eats into the 30-second question.
    requiresPresentationActivation: true,
  },
  // Re-anchor the first question's deadline to activation time. Combo launches in
  // the `question` phase (its invariant that a question always carries a clock is
  // preserved), so activation re-stamps that clock; the configured window is
  // unchanged — only its origin moves from launch to activation.
  //
  // The challenge's first question opens behind the shared one-time count: it
  // becomes visible at `visibleFrom` and its clock starts there.
  activatePresentation: (state, now, context) => {
    if (String((state as { phase?: unknown }).phase) !== 'question') {
      return state;
    }
    const counted =
      context?.presentationKind !== 'recurring' &&
      Number(state.runIndex ?? 0) === 0 &&
      Number(state.questionIndex ?? 0) === 0;
    const opensAt = counted ? challengeCountVisibleFrom(now) : now;
    return {
      ...state,
      ...(counted ? { visibleFrom: opensAt.toISOString() } : {}),
      deadlineAt: questionDeadline(opensAt),
    };
  },
  createInitialRuntimeState: (context) =>
    validateRuntime(context.initialState ?? {}),
  createInitialRoundState(context) {
    const runtime = validateRuntime(context.runtimeState ?? {});
    return validateRound({
      runIndex: runtime.runIndex,
      questionIndex: runtime.questionIndex,
      phase: runtime.phase,
    });
  },
  validateRuntimeState: validateRuntime,
  validateRoundState: validateRound,
  command(type) {
    if (type === 'submit-combo-answer') {
      return {
        type,
        authorization: 'connected-player',
        allowedRoundStatuses: ['active'],
        validatePayload: answerPayload,
      };
    }
    if (type === 'cash-out-combo' || type === 'continue-combo') {
      return {
        type,
        authorization: 'connected-player',
        allowedRoundStatuses: ['active'],
        validatePayload: decisionPayload,
      };
    }
    if (type === 'arm-combo-break') {
      return {
        type,
        authorization: 'connected-player',
        allowedRoundStatuses: ['active'],
        validatePayload: noPayload,
      };
    }
    if (type === 'advance-combo-run') {
      // The next team's phone opens its Run (`comboNavigator`); the host's
      // button stays as the fallback, and the clock opens it after 20 s.
      return {
        type,
        authorization: 'controller-or-navigator',
        allowedRoundStatuses: ['active'],
        validatePayload: noPayload,
      };
    }
    if (
      type === 'expire-combo-question' ||
      type === COMBO_EXPIRE_DECISION_COMMAND ||
      type === COMBO_EXPIRE_BREAK_REVEAL_COMMAND
    ) {
      return {
        type,
        authorization: 'controller',
        allowedRoundStatuses: ['active'],
        validatePayload: noPayload,
      };
    }
    return undefined;
  },
  handleCommand: handle,
  /**
   * The questions a team actually reached — never the plan.
   *
   * Combo builds all eight questions before play, and a run that ends at Q2
   * leaves six of them unseen. Those must stay eligible for future Matches, so
   * this counts reached questions per run rather than returning the plan: a
   * finished run reports the question it ended on (`questionsAnswered`), and the
   * run in progress reports up to the question currently open.
   */
  presentedContentItemIds: ({ runtimeState }) => {
    // Never throws. This runs after every committed mutation, and an exception
    // here would be swallowed by the observer registry — silently skipping
    // exposure, which is the one failure mode that loses content quietly.
    if (typeof runtimeState.questionPlanJson !== 'string') return [];
    const plan = planOf(runtimeState);
    if (!plan.length) return [];
    const runIndex = Number(runtimeState.runIndex);
    const questionIndex = Number(runtimeState.questionIndex);
    const finished = resultsOf(runtimeState);
    const presented: string[] = [];
    for (const [index, run] of plan.entries()) {
      const result = finished.find((entry) => entry.runIndex === index);
      const reached = result
        ? result.questionsAnswered
        : index === runIndex
          ? questionIndex + 1
          : 0;
      for (const question of run.slice(0, Math.max(0, reached))) {
        presented.push(question.contentItemId);
      }
    }
    return [...new Set(presented)];
  },
  projectRuntimeState: (state) => publicState(state),
  projectRuntimeStateForActor: (state, actor) => publicState(state, actor),
  projectRoundState: validateRound,
};

/** The mechanic's own margin, for the launcher's completion summary. */
export function comboResult(state: GameplayModeState): ComboResult | undefined {
  return typeof state.resultJson === 'string' && state.resultJson
    ? (JSON.parse(state.resultJson) as ComboResult)
    : undefined;
}
