import { GameplayObserverRegistry } from '../../live-game-sessions/application/gameplay-observer.registry';
import type { Match } from '../domain/match';
import {
  MatchStopTraceRecorder,
  REFUSAL_WRITE_INTERVAL_MS,
} from './match-stop-trace.recorder';

const START = new Date('2026-12-29T18:00:00Z');
const at = (seconds: number) => new Date(START.getTime() + seconds * 1000);
const settle = () => new Promise((resolve) => setImmediate(resolve));

function setup() {
  let now = START;
  const traces = {
    addPause: jest.fn().mockResolvedValue(undefined),
    setRefusal: jest.fn().mockResolvedValue(undefined),
  };
  const observers = new GameplayObserverRegistry();
  const recorder = new MatchStopTraceRecorder(traces as never, observers, {
    now: () => now,
  } as never);
  recorder.onModuleInit();
  return {
    traces,
    recorder,
    refuse: (code: string, sessionId = 's1') =>
      observers.notifyCommandRefused({ sessionId, code }),
    advance: (ms: number) => (now = new Date(now.getTime() + ms)),
  };
}

const pausedMatch = {
  serialize: () => ({
    id: 'm1',
    stageHistory: [
      { stage: 'board', enteredAt: START },
      { stage: 'challenge', enteredAt: at(10) },
      { stage: 'board', enteredAt: at(41) },
    ],
    pausedChallenge: {
      challengeKey: 'qassa-athar',
      startedAt: at(10),
      pausedAt: at(41),
    },
  }),
} as unknown as Match;

describe('MatchStopTraceRecorder', () => {
  it('keeps which challenge was paused, how far in, and when', async () => {
    const h = setup();
    h.recorder.onPaused(pausedMatch);
    await settle();
    expect(h.traces.addPause).toHaveBeenCalledWith('m1', {
      challenge: 'qassa-athar',
      afterMs: 31_000,
      at: at(41),
    });
  });

  it('keeps a refusal a player hit, as its code and time only', async () => {
    const h = setup();
    h.refuse('PHONE_NOT_READY');
    await settle();
    expect(h.traces.setRefusal.mock.calls).toEqual([
      ['s1', { code: 'PHONE_NOT_READY', at: START }],
    ]);
  });

  it.each([
    'STALE_RUNTIME_REVISION',
    'STALE_SESSION_REVISION',
    'BOMB_ITEM_MOVED_ON',
    'SESSION_FORBIDDEN',
    'سارة ما جاوبت',
    'Participant Sara is not ready',
  ])(
    'leaves out what no player saw, and anything not a code: %s',
    async (code) => {
      const h = setup();
      h.refuse(code);
      await settle();
      expect(h.traces.setRefusal).not.toHaveBeenCalled();
    },
  );

  it('writes at most once per room in the interval', async () => {
    const h = setup();
    h.refuse('A_CODE');
    h.refuse('A_CODE');
    h.refuse('A_CODE', 's2');
    h.advance(REFUSAL_WRITE_INTERVAL_MS);
    h.refuse('B_CODE');
    await settle();
    expect(h.traces.setRefusal.mock.calls.map((call) => call[0])).toEqual([
      's1',
      's2',
      's1',
    ]);
  });

  it('never fails or holds up the game when the database does', async () => {
    const h = setup();
    h.traces.addPause.mockRejectedValue(new Error('down'));
    h.traces.setRefusal.mockImplementation(() => {
      throw new Error('down');
    });
    expect(() => h.recorder.onPaused(pausedMatch)).not.toThrow();
    expect(() => h.refuse('A_CODE')).not.toThrow();
    await settle();
    expect(h.traces.addPause).toHaveBeenCalled();
  });
});
