import { randomUUID } from 'crypto';
import { INestApplication } from '@nestjs/common';
import {
  GAMEPLAY_RUNTIME_REPOSITORY,
  GameplayRuntimeRepository,
} from '../../src/modules/live-game-sessions/domain/gameplay-runtime.repository';
import { SubmitGameplayCommand } from '../../src/modules/live-game-sessions/application/submit-gameplay-command.use-case';
import {
  RYO_CONFRONTATION_PHASE,
  RYO_REVEAL_PHASE,
  ryoAssignedParticipants,
} from '../../src/modules/live-game-sessions/domain/ryo-gameplay.plugin';

/**
 * The reader's «ثابت»: ends the eight-second confrontation at once, as the
 * assigned player would from their phone. Does nothing outside one.
 */
export async function lockRyoRead(
  app: INestApplication,
  sessionId: string,
  sessionRevision: (sessionId: string) => Promise<number>,
): Promise<void> {
  const runtime = (
    await app
      .get<GameplayRuntimeRepository>(GAMEPLAY_RUNTIME_REPOSITORY)
      .findBySessionId(sessionId)
  )?.serialize();
  if (runtime?.runtimeState.phase !== RYO_CONFRONTATION_PHASE) return;
  const participantId = ryoAssignedParticipants(
    runtime.runtimeState,
  ).deciderParticipantId;
  await app.get(SubmitGameplayCommand).execute({
    sessionId,
    actor: {
      kind: 'participant',
      actorId: participantId,
      participantId,
      sessionId,
      role: 'team-player',
      credentialVersion: 1,
    },
    commandId: randomUUID(),
    expectedSessionRevision: await sessionRevision(sessionId),
    expectedRuntimeRevision: runtime.revision,
    commandType: 'lock-ryo-read',
    payload: {},
  });
}

/**
 * The host's «التالي» after an اقرأ خصمك item resolves.
 *
 * Each resolved item now holds its reveal until the host moves on (or the hold
 * runs out), so a suite that plays items back to back presses on between them,
 * exactly as the host would. Does nothing when no reveal is being held.
 */
export async function advancePastRyoReveal(
  app: INestApplication,
  sessionId: string,
  controllerId: string,
  sessionRevision: (sessionId: string) => Promise<number>,
): Promise<void> {
  const runtime = (
    await app
      .get<GameplayRuntimeRepository>(GAMEPLAY_RUNTIME_REPOSITORY)
      .findBySessionId(sessionId)
  )?.serialize();
  if (runtime?.runtimeState.phase !== RYO_REVEAL_PHASE) return;
  await app.get(SubmitGameplayCommand).execute({
    sessionId,
    actor: { kind: 'user', actorId: controllerId },
    commandId: randomUUID(),
    expectedSessionRevision: await sessionRevision(sessionId),
    expectedRuntimeRevision: runtime.revision,
    commandType: 'advance-ryo-item',
    payload: {},
  });
}

/**
 * Waits out اقرأ خصمك's one-time count before the first question.
 *
 * The first item opens with `visibleFrom` `RYO_COUNTDOWN_MS` after activation
 * and refuses submissions until then, exactly as a phone that skipped the
 * count would be refused. A suite that answers straight after activating
 * waits here first; later items have no count and this returns at once.
 */
export async function waitForRyoItemVisible(
  visibleFrom: Date | string | undefined,
): Promise<void> {
  if (!visibleFrom) return;
  const wait = new Date(visibleFrom).getTime() - Date.now();
  if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait + 25));
}

/**
 * The same one-time count, now shared by القنبلة and «مين أقرب» (batch 2):
 * their first item opens at the runtime's `visibleFrom` and refuses answers
 * and skips until then with `CHALLENGE_ITEM_NOT_STARTED`.
 */
export const waitForChallengeItemVisible = waitForRyoItemVisible;
