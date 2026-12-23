import type { GameplayModeRegistry } from '../domain/gameplay-mode.registry';
import type { GameplayRuntime } from '../domain/gameplay-runtime';
import type { LiveGameSession } from '../domain/live-game-session';
import { LiveSessionDomainError } from '../domain/live-session.errors';
import {
  advanceRyoChallengeState,
  holdRyoReveal,
  RYO_CONFRONTATION_PHASE,
  RYO_CONFRONTATION_SECONDS,
  ryoAssignedParticipants,
  ryoItemPoints,
} from '../domain/ryo-gameplay.plugin';
import { effectiveRyoSubmissions } from '../domain/ryo-private-choice';
import type { ScoringService } from '../../scoring/application/scoring.service';
import type { RyoPayoffInput } from '../../scoring/application/ryo-payoff-matrix.rule';
import { SCORING_RULE_IDS } from '../../scoring/domain/scoring-rule';

/** What one اقرأ خصمك item needs to move on, whichever path reached its end. */
export interface RyoItemStep {
  runtime: GameplayRuntime;
  session: LiveGameSession;
  now: Date;
  /** Identifies the command that caused the step; suffixed, never reused. */
  commandId: string;
}

/**
 * Both sides have said something, so the reader's word goes up on the screen.
 *
 * Expects the interaction to be closed already: from here nobody can send or
 * change an answer. The end is written once, as an instant.
 *
 * Returns false when either side is missing. There is nothing to confront then,
 * and the caller settles the item straight away.
 */
export function beginRyoConfrontation(step: RyoItemStep): boolean {
  const state = step.runtime.serialize();
  const round = state.activeRound;
  const { answer, read } = effectiveRyoSubmissions(state);
  if (!round || !answer || !read) return false;
  step.runtime.applyModeState({
    commandId: `${step.commandId}:confront`,
    actorId: 'system',
    runtimeState: {
      ...state.runtimeState,
      phase: RYO_CONFRONTATION_PHASE,
      deadlineAt: new Date(
        step.now.getTime() + RYO_CONFRONTATION_SECONDS * 1000,
      ).toISOString(),
      confrontationRead: String(read.payload.decision),
      confrontationReadChanged: false,
      confrontationReaderId: read.participantId,
    },
    roundState: { ...round.modeState, phase: RYO_CONFRONTATION_PHASE },
    eventType: 'ryo-confrontation-started',
    eventPayload: { itemIndex: Number(round.modeState.itemIndex) },
    now: step.now,
    sessionRevision: step.session.revision,
  });
  return true;
}

/**
 * Scores the item, records its outcome and holds the reveal.
 *
 * The one place an item ends: the second submission cannot, the confrontation's
 * end does, and so does a window that closed with a side missing. All of it is
 * one transaction with whatever caused it. An item that pays nobody is an
 * ordinary result with no events.
 */
export function settleRyoItem(
  step: RyoItemStep & { modes: GameplayModeRegistry; scoring: ScoringService },
): void {
  const { runtime, session, now } = step;
  const state = runtime.serialize();
  const round = state.activeRound;
  const interaction = round?.interaction;
  const plugin = step.modes.resolve(
    runtime.modeKey,
    runtime.modeVersion,
  ).interaction;
  if (!round || !interaction || !plugin) {
    throw new LiveSessionDomainError(
      'INTERACTION_NOT_FOUND',
      'No interaction exists for the active round',
    );
  }
  const { answer, read } = effectiveRyoSubmissions(state);
  const { outcome } = plugin.createOutcome(
    [answer, read].filter((entry) => entry !== undefined),
    now,
    {
      ...interaction.prompt,
      // For a side that never acted, the reveal names whoever holds the action
      // now rather than whoever held it when the question opened.
      internalPayload: {
        ...interaction.prompt.internalPayload,
        ...ryoAssignedParticipants(state.runtimeState),
      },
    },
  );
  if (typeof outcome.privatePayload.scoringInputJson !== 'string') {
    throw new LiveSessionDomainError(
      'INVALID_RYO_OUTCOME',
      'RYO scoring facts are missing',
    );
  }
  const events = step.scoring.score(
    SCORING_RULE_IDS.RYO_PAYOFF_MATRIX,
    JSON.parse(outcome.privatePayload.scoringInputJson) as RyoPayoffInput,
    { matchId: session.id, challengeSessionId: runtime.id, occurredAt: now },
  ) as unknown as Record<string, unknown>[];
  const publicPayload = {
    ...outcome.publicPayload,
    ...ryoItemPoints(
      events,
      String(outcome.publicPayload.answeringTeamId ?? ''),
      String(outcome.publicPayload.opposingTeamId ?? ''),
    ),
  };
  runtime.resolveInteraction(
    plugin.validateOutcome({
      ...outcome,
      publicPayload,
      // A pick that was never sent has no submission of its own to point at.
      selectedSubmissionIds: outcome.selectedSubmissionIds.filter(Boolean),
    }),
    `${step.commandId}:resolve`,
    'system',
    now,
    session.revision,
  );
  const {
    confrontationRead: _read,
    confrontationReadChanged: _changed,
    confrontationReaderId: _reader,
    ...rest
  } = state.runtimeState;
  void _read;
  void _changed;
  void _reader;
  const runtimeState = advanceRyoChallengeState(rest, events, publicPayload);
  const itemIndex = Number(runtimeState.currentItemIndex) - 1;
  // The item holds on its reveal — the last one too, so the room sees the whole
  // of it before the recap. The next item (or the end) is opened by
  // `advance-ryo-item`: a press, or the scheduler when the hold runs out.
  runtime.applyModeState({
    commandId: `${runtime.id}:item-${itemIndex}:state`,
    actorId: 'system',
    runtimeState: holdRyoReveal(runtimeState, now),
    roundState: { ...round.modeState, phase: 'resolved' },
    eventType: 'ryo-item-resolved',
    eventPayload: { itemIndex },
    now,
    sessionRevision: session.revision,
  });
  // Spent: the outcome now carries everything the picks could still say.
  if (state.privateChoices) runtime.setPrivateChoices(null);
}
