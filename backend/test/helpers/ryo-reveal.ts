import { randomUUID } from 'crypto';
import { INestApplication } from '@nestjs/common';
import {
  GAMEPLAY_RUNTIME_REPOSITORY,
  GameplayRuntimeRepository,
} from '../../src/modules/live-game-sessions/domain/gameplay-runtime.repository';
import { SubmitGameplayCommand } from '../../src/modules/live-game-sessions/application/submit-gameplay-command.use-case';
import { RYO_REVEAL_PHASE } from '../../src/modules/live-game-sessions/domain/ryo-gameplay.plugin';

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
