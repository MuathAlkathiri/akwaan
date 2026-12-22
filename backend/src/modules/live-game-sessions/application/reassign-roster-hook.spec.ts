import { ReassignTeamActions } from './reassign-team-actions.use-case';
import { LiveGameSessionSnapshotMapper } from './live-game-session.snapshot';
import { CORE_TIMED_TURNS_MODE } from '../domain/live-game-mode.registry';
import { LiveGameSession } from '../domain/live-game-session';
import { LiveSessionConcurrencyError } from '../domain/live-session.errors';

/**
 * The path a mechanic with its own roles takes through the same use case.
 *
 * What matters is what surrounds the mechanic's answer: the save is guarded and
 * retried like every other one, and the deadline scheduler hears of it. Without
 * that last part an earlier wake-up is saved and never armed.
 */
const NOW = new Date('2026-12-22T18:00:00.000Z');

function setup(
  answer: (state: Record<string, unknown>) => Record<string, unknown> | null,
  over: Record<string, unknown> = {},
) {
  const session = LiveGameSession.create({
    controllerActorId: 'host',
    controllerDisplayName: 'Host',
    teamNames: ['One', 'Two'],
    reconnectTokenHash: 'hash',
    rules: CORE_TIMED_TURNS_MODE,
    now: NOW,
  });
  let stored = {
    id: 'runtime-1',
    modeKey: 'own-roles',
    modeVersion: 1,
    revision: 5,
    runtimeState: { phase: 'playing', deadlineAt: 'later' } as Record<
      string,
      unknown
    >,
    activeRound: { status: 'active', modeState: { phase: 'playing' } },
    ...over,
  };
  const order: string[] = [];
  let failures = 0;
  const asked: Record<string, unknown>[] = [];
  const notified: { runtimeState: { runtimeState: unknown } }[] = [];
  const instance = new ReassignTeamActions(
    { findById: () => Promise.resolve(session) } as never,
    {
      findBySessionId: () => {
        const working = JSON.parse(JSON.stringify(stored)) as typeof stored;
        return Promise.resolve({
          id: working.id,
          modeKey: working.modeKey,
          get revision() {
            return working.revision;
          },
          serialize: () => working,
          applyModeState: (input: {
            runtimeState: Record<string, unknown>;
          }) => {
            working.revision += 1;
            working.runtimeState = input.runtimeState;
          },
        });
      },
      save: (runtime: { serialize: () => typeof stored }) => {
        if (failures > 0) {
          failures -= 1;
          return Promise.reject(new LiveSessionConcurrencyError());
        }
        stored = runtime.serialize();
        order.push('saved');
        return Promise.resolve();
      },
    } as never,
    { now: () => NOW },
    new LiveGameSessionSnapshotMapper(),
    {
      publish: () => order.push('published'),
      publishEvent: () => undefined,
    } as never,
    {
      resolve: () => ({
        onRosterChanged: (
          state: Record<string, unknown>,
          input: Record<string, unknown>,
        ) => {
          asked.push(input);
          return answer(state);
        },
      }),
    } as never,
    {
      notifyRuntimeMutated: (input: never) => {
        order.push('told the scheduler');
        notified.push(input);
        return Promise.resolve();
      },
    } as never,
  );
  return {
    instance,
    order,
    asked,
    notified,
    stored: () => stored,
    loseOnce: () => {
      failures = 1;
    },
  };
}

describe('a mechanic that keeps its own roles', () => {
  it('has its answer saved, published and reported to the scheduler', async () => {
    const run = setup((state) => ({ ...state, deadlineAt: 'sooner' }));
    await run.instance.forSession('session-1');
    expect(run.order).toEqual(['saved', 'published', 'told the scheduler']);
    expect(run.stored().runtimeState.deadlineAt).toBe('sooner');
    expect(run.notified[0]).toMatchObject({
      sessionId: 'session-1',
      runtimeId: 'runtime-1',
      runtimeState: { revision: 6, runtimeState: { deadlineAt: 'sooner' } },
    });
  });

  it('writes and says nothing when nothing changes', async () => {
    const run = setup(() => null);
    expect(await run.instance.forSession('session-1')).toEqual([]);
    expect(run.asked).toHaveLength(1);
    expect(run.order).toEqual([]);
  });

  it('is told which captain the host named', async () => {
    const run = setup(() => null);
    await run.instance.retargetCaptain('session-1', 'team-1', 'player-9');
    expect(run.asked[0]).toMatchObject({
      now: NOW,
      captain: { teamId: 'team-1', captainId: 'player-9' },
    });
    await run.instance.forSession('session-1');
    expect(run.asked[1]).not.toHaveProperty('captain');
  });

  it('asks again on what is true now when another save wins', async () => {
    const run = setup((state) => ({ ...state, deadlineAt: 'sooner' }));
    run.loseOnce();
    await run.instance.forSession('session-1');
    expect(run.asked).toHaveLength(2);
    expect(run.order).toEqual(['saved', 'published', 'told the scheduler']);
  });

  it.each([
    ['on the board', { suspendedAt: NOW.toISOString() }],
    ['without a round', { activeRound: undefined }],
    [
      'after its round',
      { activeRound: { status: 'completed', modeState: {} } },
    ],
  ])('is left alone %s', async (_where, over) => {
    const run = setup((state) => ({ ...state }), over);
    expect(await run.instance.forSession('session-1')).toEqual([]);
    expect(run.asked).toEqual([]);
  });
});
