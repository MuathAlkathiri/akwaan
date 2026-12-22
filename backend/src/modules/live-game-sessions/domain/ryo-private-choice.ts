import type { GameplaySubmissionState } from './gameplay-interaction';
import type { GameplayRuntimeState } from './gameplay-runtime';
import {
  isRyoRead,
  RYO_CONFRONTATION_PHASE,
  ryoAssignedParticipants,
  RyoRead,
} from './ryo-gameplay.plugin';

/**
 * اقرأ خصمك's uncommitted picks: the answer chosen before its secret button was
 * pressed, and the read as last changed.
 *
 * They live in `GameplayRuntimeState.privateChoices`, which nothing projects.
 * Two things read them: the owner's own phone, through `ryoOwnChoice`, and the
 * item's settlement, through `effectiveRyoSubmissions`.
 */
export interface RyoPrivateChoices {
  itemIndex: number;
  answer?: { participantId: string; optionId: string };
  read?: { participantId: string; decision: RyoRead };
}

const LIVE = (submission: GameplaySubmissionState): boolean =>
  submission.status !== 'withdrawn' && submission.status !== 'superseded';

export function liveRyoSubmission(
  state: GameplayRuntimeState,
  kind: 'answer' | 'decision',
): GameplaySubmissionState | undefined {
  return state.activeRound?.interaction?.submissions.find(
    (submission) => LIVE(submission) && submission.payload.kind === kind,
  );
}

/** The picks for the item in play. Anything left from another item is ignored. */
export function ryoPrivateChoices(
  state: GameplayRuntimeState,
): RyoPrivateChoices {
  const itemIndex = Number(state.activeRound?.modeState.itemIndex ?? -1);
  const stored = state.privateChoices as RyoPrivateChoices | null | undefined;
  return stored && stored.itemIndex === itemIndex ? stored : { itemIndex };
}

/**
 * What each side ends up having said, as the submissions the outcome is built
 * from: the last read rather than the first one sent, and a picked answer whose
 * secret was never pressed.
 */
export function effectiveRyoSubmissions(state: GameplayRuntimeState): {
  answer?: GameplaySubmissionState;
  read?: GameplaySubmissionState;
} {
  const choices = ryoPrivateChoices(state);
  const prompt = state.activeRound?.interaction?.prompt;
  const uncommitted = (
    participantId: string,
    payload: GameplaySubmissionState['payload'],
  ): GameplaySubmissionState => ({
    id: '',
    participantId,
    type: 'ryo.uncommitted',
    schemaVersion: 1,
    payload,
    receivedAt: prompt?.preparedAt ?? new Date(0),
    requestId: '',
    status: 'accepted',
    resultVisibility: 'host-only',
  });
  const answer =
    liveRyoSubmission(state, 'answer') ??
    (choices.answer
      ? uncommitted(choices.answer.participantId, {
          kind: 'answer',
          mode: 'multiple_choice',
          optionId: choices.answer.optionId,
        })
      : undefined);
  const sent = liveRyoSubmission(state, 'decision');
  const confronted = state.runtimeState.confrontationRead;
  const last =
    state.runtimeState.phase === RYO_CONFRONTATION_PHASE &&
    isRyoRead(confronted)
      ? {
          participantId: String(state.runtimeState.confrontationReaderId ?? ''),
          decision: confronted,
        }
      : choices.read;
  const read = last
    ? {
        ...(sent ?? uncommitted(last.participantId, {})),
        participantId: last.participantId,
        payload: { kind: 'decision', decision: last.decision },
      }
    : sent;
  return { ...(answer ? { answer } : {}), ...(read ? { read } : {}) };
}

/**
 * A player's own pick, for their own phone only.
 *
 * Returned to the player who currently holds the action and to nobody else —
 * not their teammates, not the shared screen, not the other side. A replacement
 * takes over an unsent answer and the read, which are still theirs to change;
 * an answer already sent stays sent, and its secret belongs to whoever sent it.
 */
export interface RyoOwnChoice {
  role: 'answering' | 'deciding';
  optionId?: string;
  secret?: string;
  /** Set once the answer is final. */
  answerSent?: boolean;
  decision?: RyoRead;
}

export function ryoOwnChoice(
  state: GameplayRuntimeState,
  participantId: string | undefined,
): RyoOwnChoice | undefined {
  const phase = state.activeRound?.modeState.phase;
  if (
    !participantId ||
    (phase !== 'collecting' && phase !== RYO_CONFRONTATION_PHASE)
  ) {
    return undefined;
  }
  const assigned = ryoAssignedParticipants(state.runtimeState);
  if (participantId === assigned.answererParticipantId) {
    const sent = liveRyoSubmission(state, 'answer');
    if (sent) {
      const own = sent.participantId === participantId;
      return {
        role: 'answering',
        answerSent: true,
        ...(own && typeof sent.payload.optionId === 'string'
          ? { optionId: sent.payload.optionId }
          : {}),
        ...(own && typeof sent.payload.secret === 'string'
          ? { secret: sent.payload.secret }
          : {}),
      };
    }
    const draft = ryoPrivateChoices(state).answer;
    return {
      role: 'answering',
      answerSent: false,
      ...(draft ? { optionId: draft.optionId } : {}),
    };
  }
  if (participantId === assigned.deciderParticipantId) {
    const decision = effectiveRyoSubmissions(state).read?.payload.decision;
    return {
      role: 'deciding',
      ...(isRyoRead(decision) ? { decision } : {}),
    };
  }
  return undefined;
}
