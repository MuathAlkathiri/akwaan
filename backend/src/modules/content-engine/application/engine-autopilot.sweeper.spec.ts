import { Logger } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { EngineAutopilotService } from './engine-autopilot.service';
import { EngineAutopilotSweeper } from './engine-autopilot.sweeper';
import type { GenerationJobService } from './generation-job.service';

const MINUTE = EngineAutopilotSweeper.INTERVAL_MS;

const setup = ({ engine = true, serverKey = 'true' } = {}) => {
  const autopilot = {
    runRound: jest.fn<Promise<null>, [Date?]>(async () => null),
    cancelOpen: jest.fn<Promise<void>, [{ running?: boolean }?]>(
      async () => undefined,
    ),
  };
  const sweeper = new EngineAutopilotSweeper(
    { get: () => serverKey } as unknown as ConfigService,
    { enabled: () => engine } as unknown as GenerationJobService,
    autopilot as unknown as EngineAutopilotService,
  );
  return { sweeper, ...autopilot };
};

describe('EngineAutopilotSweeper', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.spyOn(Logger, 'log').mockImplementation(() => undefined);
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('has no timer when the server key is off, and stops what is automatic', async () => {
    const { sweeper, runRound, cancelOpen } = setup({ serverKey: 'false' });
    await sweeper.onApplicationBootstrap();
    expect(cancelOpen.mock.calls).toEqual([[{ running: true }]]);
    expect(jest.getTimerCount()).toBe(0);
    await jest.advanceTimersByTimeAsync(MINUTE * 2);
    expect(runRound).not.toHaveBeenCalled();
    expect(cancelOpen).toHaveBeenCalledTimes(1);
  });

  it('has no timer when the engine is off', async () => {
    const { sweeper, runRound, cancelOpen } = setup({ engine: false });
    await sweeper.onApplicationBootstrap();
    expect(jest.getTimerCount()).toBe(0);
    expect(cancelOpen).not.toHaveBeenCalled();
    expect(runRound).not.toHaveBeenCalled();
  });

  it('starts the server even when it cannot stop the open batches', async () => {
    const { sweeper, cancelOpen } = setup({ serverKey: '' });
    cancelOpen.mockRejectedValueOnce(new Error('no database'));
    await expect(sweeper.onApplicationBootstrap()).resolves.toBeUndefined();
  });

  it('runs nothing at boot, then asks once a minute', async () => {
    const { sweeper, runRound, cancelOpen } = setup();
    await sweeper.onApplicationBootstrap();
    await jest.advanceTimersByTimeAsync(MINUTE - 1);
    expect(runRound).not.toHaveBeenCalled();
    await jest.advanceTimersByTimeAsync(1);
    expect(runRound).toHaveBeenCalledTimes(1);
    await jest.advanceTimersByTimeAsync(MINUTE);
    expect(runRound).toHaveBeenCalledTimes(2);
    expect(cancelOpen).not.toHaveBeenCalled();
    sweeper.onModuleDestroy();
  });

  it('never overlaps a slow round, and outlives a failed one', async () => {
    const { sweeper, runRound } = setup();
    let end!: () => void;
    runRound.mockImplementationOnce(
      () => new Promise<null>((resolve) => (end = () => resolve(null))),
    );
    const slow = sweeper.tick();
    await sweeper.tick();
    expect(runRound).toHaveBeenCalledTimes(1);
    end();
    await slow;

    runRound.mockRejectedValueOnce(new Error('no database'));
    await expect(sweeper.tick()).resolves.toBeUndefined();
    const now = new Date('2026-12-24T12:00:30Z');
    await sweeper.tick(now);
    expect(runRound).toHaveBeenCalledTimes(3);
    expect(runRound).toHaveBeenLastCalledWith(now);
  });

  it('starts no round on the way out', async () => {
    const { sweeper, runRound } = setup();
    await sweeper.onApplicationBootstrap();
    sweeper.onModuleDestroy();
    expect(jest.getTimerCount()).toBe(0);
    await sweeper.tick();
    expect(runRound).not.toHaveBeenCalled();
  });
});
