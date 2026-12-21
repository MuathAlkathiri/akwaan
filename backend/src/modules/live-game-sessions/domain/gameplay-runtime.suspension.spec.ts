import { pendingDeadline } from '../application/gameplay-deadline.scheduler';
import { CORE_ROUND_RUNTIME_PLUGIN } from './gameplay-mode.plugin';
import {
  GameplayRuntime,
  GameplayRuntimeState,
  shiftFutureInstants,
} from './gameplay-runtime';

/**
 * «العودة إلى اللوحة» pauses a challenge instead of cancelling it (owner,
 * 2026-12-21). A suspended runtime keeps everything, runs no clock and accepts
 * no play; resuming gives back exactly the time that was left.
 */
describe('GameplayRuntime suspension', () => {
  const now = new Date('2026-12-21T10:00:00.000Z');
  const later = new Date(now.getTime() + 120_000);

  const started = () => {
    const runtime = GameplayRuntime.create({
      id: 'runtime-1',
      sessionId: 'session-1',
      plugin: CORE_ROUND_RUNTIME_PLUGIN,
      commandId: 'create',
      actorId: 'host-1',
      now,
      expiresAt: new Date(now.getTime() + 3_600_000),
    });
    runtime.start('start', 'host-1', now);
    const round = runtime.createRound(
      { commandId: 'round', actorId: 'host-1', activeTeamId: 'team-1' },
      now,
    );
    runtime.startRound(round.id, 'start-round', 'host-1', now);
    return { runtime, roundId: round.id };
  };

  it('refuses play while suspended', () => {
    const { runtime, roundId } = started();
    runtime.suspend('suspend', 'host-1', now);
    expect(runtime.isSuspended).toBe(true);
    expect(() =>
      runtime.pauseRound(roundId, 'pause-round', 'host-1', now),
    ).toThrow(expect.objectContaining({ code: 'GAMEPLAY_RUNTIME_SUSPENDED' }));
    expect(() =>
      runtime.completeRound({
        roundId,
        commandId: 'complete-round',
        actorId: 'host-1',
        reason: 'done',
        now,
      }),
    ).toThrow(expect.objectContaining({ code: 'GAMEPLAY_RUNTIME_SUSPENDED' }));
  });

  it('is idempotent and resumes into a playable runtime', () => {
    const { runtime, roundId } = started();
    runtime.suspend('suspend', 'host-1', now);
    const revision = runtime.revision;
    runtime.suspend('suspend-again', 'host-1', now);
    expect(runtime.revision).toBe(revision);
    runtime.resumeFromSuspension('resume', 'host-1', later);
    expect(runtime.isSuspended).toBe(false);
    expect(() =>
      runtime.pauseRound(roundId, 'pause-round', 'host-1', later),
    ).not.toThrow();
  });

  it('can still be cancelled while suspended', () => {
    const { runtime } = started();
    runtime.suspend('suspend', 'host-1', now);
    runtime.cancel('cancel', 'host-1', now);
    expect(runtime.status).toBe('cancelled');
  });

  it('arms no deadline of any kind while suspended', () => {
    const { runtime } = started();
    const live: GameplayRuntimeState = {
      ...runtime.serialize(),
      activeRound: {
        ...runtime.serialize().activeRound!,
        interaction: {
          status: 'open',
          revision: 1,
          submissions: [],
          processedRequestIds: [],
          prompt: { id: 'p', deadlineAt: later.toISOString() },
        } as never,
      },
    };
    expect(pendingDeadline(live)).toBeDefined();
    expect(
      pendingDeadline({ ...live, suspendedAt: now.toISOString() }),
    ).toBeUndefined();
  });
});

describe('shiftFutureInstants', () => {
  const pausedAt = Date.parse('2026-12-21T10:00:00.000Z');
  const shift = 60_000;

  it('moves only what still lay ahead, keeping each value its own type', () => {
    const shifted = shiftFutureInstants(
      {
        phase: 'answering',
        openedAt: '2026-12-21T09:59:50.000Z',
        deadlineAt: '2026-12-21T10:00:20.000Z',
        prompt: { deadlineAt: new Date('2026-12-21T10:00:05.000Z') },
        reveals: ['2026-12-21T10:00:30.000Z', 'not a date'],
        count: 3,
      },
      pausedAt,
      shift,
    );
    expect(shifted).toEqual({
      phase: 'answering',
      openedAt: '2026-12-21T09:59:50.000Z',
      deadlineAt: '2026-12-21T10:01:20.000Z',
      prompt: { deadlineAt: new Date('2026-12-21T10:01:05.000Z') },
      reveals: ['2026-12-21T10:01:30.000Z', 'not a date'],
      count: 3,
    });
  });

  it('keeps the remaining time the same across the pause', () => {
    const deadline = '2026-12-21T10:00:20.000Z';
    const resumedAt = pausedAt + shift;
    const moved = shiftFutureInstants(deadline, pausedAt, shift);
    expect(Date.parse(moved) - resumedAt).toBe(Date.parse(deadline) - pausedAt);
  });
});
