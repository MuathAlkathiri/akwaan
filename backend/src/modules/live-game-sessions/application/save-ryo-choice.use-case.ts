import { Inject, Injectable } from '@nestjs/common';
import type { GameplayRuntime } from '../domain/gameplay-runtime';
import { LiveSessionDomainError } from '../domain/live-session.errors';
import {
  assertRyoItemVisible,
  RYO_MODE_KEY,
  ryoAssignedParticipants,
  ryoOptionExists,
  RyoRead,
} from '../domain/ryo-gameplay.plugin';
import {
  liveRyoSubmission,
  RyoPrivateChoices,
  ryoPrivateChoices,
} from '../domain/ryo-private-choice';
import { GameplayAuthorization } from './gameplay-authorization';
import {
  GAMEPLAY_TRANSACTION_UNIT_OF_WORK,
  GameplayTransactionUnitOfWork,
} from './gameplay-transaction.unit-of-work';
import { LiveSessionActor } from './live-session-actor';
import { LIVE_SESSION_CLOCK, LiveSessionClock } from './live-session-clock';

export type RyoChoiceInput =
  { kind: 'answer'; optionId: string } | { kind: 'read'; decision: RyoRead };

/**
 * Keeps a player's pick without anybody else being able to tell.
 *
 * Two picks need it: the answer chosen but not yet sent with its secret, which
 * still counts if the minute runs out, and a read changed after the first one.
 *
 * It is deliberately not a gameplay command. A command bumps the revision,
 * records a transition and tells every device to refresh, and in this game that
 * alone says «غيّر رأيه». So nothing here publishes, logs or notifies, and the
 * caller learns only that it was kept.
 */
@Injectable()
export class SaveRyoChoice {
  constructor(
    @Inject(GAMEPLAY_TRANSACTION_UNIT_OF_WORK)
    private readonly unitOfWork: GameplayTransactionUnitOfWork,
    private readonly authorization: GameplayAuthorization,
    @Inject(LIVE_SESSION_CLOCK) private readonly clock: LiveSessionClock,
  ) {}

  async execute(input: {
    sessionId: string;
    actor: LiveSessionActor;
    itemIndex: number;
    choice: RyoChoiceInput;
  }): Promise<{ saved: true }> {
    await this.unitOfWork.execute(async (context) => {
      const { actor } = input;
      const session = await context.findSession(input.sessionId);
      const runtime = await context.findRuntime(input.sessionId);
      if (
        !session ||
        !runtime ||
        actor.kind !== 'participant' ||
        actor.sessionId !== input.sessionId
      ) {
        throw this.unavailable();
      }
      this.authorization.assert(
        'connected-player',
        actor,
        session.serialize(),
        runtime.serialize(),
      );
      const next = this.next(runtime, actor.participantId, input);
      runtime.setPrivateChoices(next as unknown as Record<string, unknown>);
      await context.saveRuntime(runtime, runtime.revision);
      return true;
    });
    return { saved: true };
  }

  /** The picks after this one. */
  private next(
    runtime: GameplayRuntime,
    participantId: string,
    input: { itemIndex: number; choice: RyoChoiceInput },
  ): RyoPrivateChoices {
    const state = runtime.serialize();
    const round = state.activeRound;
    const interaction = round?.interaction;
    const now = this.clock.now();
    const deadline = interaction?.prompt.deadlineAt;
    if (
      state.modeKey !== RYO_MODE_KEY ||
      state.suspendedAt ||
      round?.status !== 'active' ||
      round.modeState.phase !== 'collecting' ||
      Number(round.modeState.itemIndex) !== input.itemIndex ||
      interaction?.status !== 'open' ||
      !deadline ||
      now.getTime() >= deadline.getTime()
    ) {
      throw this.unavailable();
    }
    assertRyoItemVisible(interaction.prompt, now);
    const assigned = ryoAssignedParticipants(state.runtimeState);
    const choices = ryoPrivateChoices(state);
    if (input.choice.kind === 'answer') {
      this.assertHolder(participantId, assigned.answererParticipantId);
      if (liveRyoSubmission(state, 'answer')) {
        throw new LiveSessionDomainError(
          'SUBMISSION_POLICY_VIOLATION',
          'The answer was already sent',
        );
      }
      const { optionId } = input.choice;
      if (!ryoOptionExists(interaction.prompt, optionId)) {
        throw new LiveSessionDomainError(
          'INVALID_RYO_SUBMISSION',
          'The chosen option does not belong to this question',
        );
      }
      return { ...choices, answer: { participantId, optionId } };
    }
    this.assertHolder(participantId, assigned.deciderParticipantId);
    // The first read is an ordinary submission, because that a read exists is
    // public. Only changing it is not.
    if (!liveRyoSubmission(state, 'decision')) throw this.unavailable();
    return {
      ...choices,
      read: { participantId, decision: input.choice.decision },
    };
  }

  private assertHolder(participantId: string, holder: string): void {
    if (participantId !== holder) {
      throw new LiveSessionDomainError(
        'RYO_NOT_ASSIGNED_PARTICIPANT',
        'Only the assigned player may take this action for the team',
      );
    }
  }

  private unavailable(): LiveSessionDomainError {
    return new LiveSessionDomainError(
      'RYO_CHOICE_UNAVAILABLE',
      'This question is not taking choices',
    );
  }
}
