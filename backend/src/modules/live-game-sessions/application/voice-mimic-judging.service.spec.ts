import { LiveSessionDomainError } from '../domain/live-session.errors';
import { GameplayObserverRegistry } from './gameplay-observer.registry';
import { VoiceMimicJudgeUnavailableError } from './voice-mimic-judge.service';
import {
  VOICE_COMPARE_GRACE_MS,
  VoiceMimicJudgingService,
  VoiceTakeToJudge,
} from './voice-mimic-judging.service';

type Execute = {
  commandType: string;
  roundId?: string;
  payload: Record<string, unknown>;
};

const deferred = <T>() => {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
};
const verdict = (score: number, source: 'ai' | 'dsp-fallback' = 'ai') => ({
  score,
  commentAr: `تعليق ${score}`,
  source,
});
const settle = async () => {
  for (let i = 0; i < 30; i += 1) await Promise.resolve();
};

function setup() {
  /** team → clip id, as the server's state holds it. */
  const pending: Record<string, string> = {};
  const world = { roundId: 'round-1', suspended: false, runtime: true };
  const judge = { judge: jest.fn(), compareTakes: jest.fn() };
  judge.compareTakes.mockResolvedValue(null);
  const recorded: Execute['payload'][] = [];
  const execute = jest.fn(async (command: Execute, provenance: unknown) => {
    expect(provenance).toEqual({ serverOwned: true });
    if (world.suspended) {
      throw new LiveSessionDomainError('GAMEPLAY_RUNTIME_SUSPENDED', 'paused');
    }
    if (command.roundId !== world.roundId) {
      throw new LiveSessionDomainError('GAMEPLAY_ROUND_MISMATCH', 'old round');
    }
    if (
      pending[String(command.payload.teamId)] !== command.payload.voiceClipId
    ) {
      throw new LiveSessionDomainError('CLOSEST_VOICE_VERDICT_STALE', 'stale');
    }
    delete pending[String(command.payload.teamId)];
    recorded.push(command.payload);
    return {};
  });
  const observers = new GameplayObserverRegistry();
  const savedClips = { keep: jest.fn().mockResolvedValue(undefined) };
  const service = new VoiceMimicJudgingService(
    {
      findById: jest.fn(async () => ({
        id: 's1',
        revision: 1,
        controllerActorId: 'host',
      })),
    } as never,
    {
      findBySessionId: jest.fn(async () =>
        world.runtime
          ? {
              id: 'rt',
              revision: 1,
              serialize: () => ({
                suspendedAt: world.suspended ? '2026-01-01T00:00:00Z' : null,
                activeRound: { id: world.roundId, status: 'active' },
                runtimeState: { voicePendingJson: JSON.stringify(pending) },
              }),
            }
          : null,
      ),
    } as never,
    judge as never,
    { execute } as never,
    observers,
    savedClips as never,
  );
  service.onModuleInit();
  const start = (teamId: string, over: Partial<VoiceTakeToJudge> = {}) => {
    const clipId = over.clipId ?? `clip-${teamId}`;
    pending[teamId] = clipId;
    service.start({
      sessionId: 's1',
      roundId: 'round-1',
      itemId: 'item-1',
      teamId,
      clipId,
      take: { buffer: Buffer.from(`take-${teamId}`), mimeType: 'audio/wav' },
      brief: { referenceAudioUrl: '/ref.mp3', clipKind: 'speech' },
      durationMs: 3000,
      ...over,
    });
  };
  return {
    service,
    judge,
    execute,
    recorded,
    start,
    world,
    pending,
    observers,
    savedClips,
  };
}

describe('VoiceMimicJudgingService', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('offers each judged take for keeping, after its verdict is in', async () => {
    const { judge, start, recorded, savedClips } = setup();
    judge.judge.mockResolvedValueOnce(verdict(81));
    savedClips.keep.mockImplementation(async () => {
      expect(recorded).toHaveLength(1);
    });
    start('a', {
      brief: { clipKind: 'speech', promptAr: 'قلّد المعلّق' },
    });
    await settle();
    expect(savedClips.keep.mock.calls).toEqual([
      [
        {
          sessionId: 's1',
          clipId: 'clip-a',
          itemId: 'item-1',
          prompt: 'قلّد المعلّق',
          score: 81,
          durationMs: 3000,
          take: { buffer: Buffer.from('take-a'), mimeType: 'audio/wav' },
        },
      ],
    ]);
  });

  it('offers a take the judge could not score as well, without a score', async () => {
    const { judge, start, savedClips } = setup();
    judge.judge.mockRejectedValue(new VoiceMimicJudgeUnavailableError());
    start('a');
    await settle();
    expect(savedClips.keep).toHaveBeenCalledWith(
      expect.objectContaining({ clipId: 'clip-a', score: null }),
    );
  });

  it('records both verdicts while keeping hangs', async () => {
    const { judge, start, recorded, savedClips } = setup();
    judge.judge.mockResolvedValue(verdict(70));
    savedClips.keep.mockReturnValue(new Promise(() => undefined));
    start('a');
    await settle();
    start('b');
    await settle();
    expect(recorded).toHaveLength(2);
  });

  it('returns at once and records the verdict when the model answers', async () => {
    const { judge, start, recorded } = setup();
    const model = deferred<ReturnType<typeof verdict>>();
    judge.judge.mockReturnValue(model.promise);
    start('a');
    await settle();
    expect(recorded).toEqual([]);
    model.resolve(verdict(81));
    await settle();
    expect(recorded).toEqual([
      {
        teamId: 'a',
        voiceClipId: 'clip-a',
        value: 81,
        voiceCommentAr: 'تعليق 81',
        voiceJudgeSource: 'ai',
      },
    ]);
  });

  it('hears the same take once more when the model fails, then scores it', async () => {
    const { judge, start, recorded } = setup();
    judge.judge
      .mockRejectedValueOnce(new VoiceMimicJudgeUnavailableError())
      .mockResolvedValueOnce(verdict(70));
    start('a');
    await settle();
    expect(judge.judge).toHaveBeenCalledTimes(2);
    expect(judge.judge.mock.calls[1]).toEqual(judge.judge.mock.calls[0]);
    expect(recorded[0]).toMatchObject({ value: 70 });
  });

  it('says it failed after two failures, and invents no score', async () => {
    const { judge, start, recorded } = setup();
    judge.judge.mockRejectedValue(new VoiceMimicJudgeUnavailableError());
    start('a');
    await settle();
    expect(judge.judge).toHaveBeenCalledTimes(2);
    expect(recorded).toEqual([
      { teamId: 'a', voiceClipId: 'clip-a', failed: true },
    ]);
  });

  it('does not pay for a second try once nobody waits for the take', async () => {
    const { judge, start, pending, recorded } = setup();
    const model = deferred<never>();
    judge.judge.mockReturnValueOnce(model.promise);
    start('a');
    await settle();
    delete pending.a;
    model.reject(new VoiceMimicJudgeUnavailableError());
    await settle();
    expect(judge.judge).toHaveBeenCalledTimes(1);
    expect(recorded).toEqual([]);
  });

  describe('side-by-side comparison', () => {
    it('moves only the second score, once both takes are in', async () => {
      const { judge, start, recorded } = setup();
      judge.judge
        .mockResolvedValueOnce(verdict(80))
        .mockResolvedValueOnce(verdict(60));
      judge.compareTakes.mockResolvedValue('second');
      start('a');
      await settle();
      expect(judge.compareTakes).not.toHaveBeenCalled();
      start('b');
      await settle();
      expect(judge.compareTakes).toHaveBeenCalledWith(
        expect.objectContaining({
          first: { buffer: Buffer.from('take-a'), mimeType: 'audio/wav' },
          second: { buffer: Buffer.from('take-b'), mimeType: 'audio/wav' },
        }),
      );
      expect(recorded.map((entry) => entry.value)).toEqual([80, 81]);
      expect(recorded[1]!.voiceCommentAr).toBe('تعليق 60');
    });

    it('still settles when the first take is the slower one', async () => {
      const { judge, start, recorded } = setup();
      const first = deferred<ReturnType<typeof verdict>>();
      judge.judge
        .mockReturnValueOnce(first.promise)
        .mockResolvedValueOnce(verdict(90));
      judge.compareTakes.mockResolvedValue('first');
      start('a');
      start('b');
      await settle();
      first.resolve(verdict(50));
      await settle();
      expect(
        Object.fromEntries(recorded.map((e) => [e.teamId, e.value])),
      ).toEqual({ a: 50, b: 49 });
    });

    it('does not hold up two known scores for a comparison that hangs', async () => {
      const { judge, start, recorded } = setup();
      judge.judge.mockResolvedValue(verdict(60));
      judge.compareTakes.mockReturnValue(new Promise(() => undefined));
      start('a');
      start('b');
      await settle();
      expect(recorded).toHaveLength(1);
      await jest.advanceTimersByTimeAsync(VOICE_COMPARE_GRACE_MS);
      expect(recorded.map((entry) => entry.value)).toEqual([60, 60]);
    });

    it('is skipped when the first take was never heard by the model', async () => {
      const { judge, start, recorded } = setup();
      judge.judge
        .mockResolvedValueOnce(verdict(0, 'dsp-fallback'))
        .mockResolvedValueOnce(verdict(60));
      start('a');
      start('b');
      await settle();
      expect(judge.compareTakes).not.toHaveBeenCalled();
      expect(recorded[1]).toMatchObject({ value: 60 });
    });

    it('never compares across items', async () => {
      const { judge, start } = setup();
      judge.judge.mockResolvedValue(verdict(60));
      start('a');
      start('b', { itemId: 'item-2' });
      await settle();
      expect(judge.compareTakes).not.toHaveBeenCalled();
    });

    it('leaves the scores alone when the comparison breaks', async () => {
      const { judge, start, recorded } = setup();
      judge.judge.mockResolvedValue(verdict(60));
      judge.compareTakes.mockRejectedValue(new Error('down'));
      start('a');
      start('b');
      await settle();
      expect(recorded.map((entry) => entry.value)).toEqual([60, 60]);
    });
  });

  it('tries again when another command commits at the same moment', async () => {
    const { judge, start, recorded, execute } = setup();
    judge.judge.mockResolvedValue(verdict(60));
    execute
      .mockRejectedValueOnce(
        new LiveSessionDomainError('STALE_RUNTIME_REVISION', 'stale'),
      )
      .mockRejectedValueOnce(
        new LiveSessionDomainError('CONCURRENT_UPDATE', 'stale'),
      );
    start('a');
    await settle();
    await jest.advanceTimersByTimeAsync(2000);
    expect(recorded).toHaveLength(1);
  });

  it('drops a verdict for a round that is over, quietly', async () => {
    const { judge, start, recorded, world, execute } = setup();
    judge.judge.mockResolvedValue(verdict(60));
    world.roundId = 'round-2';
    start('a');
    await settle();
    await jest.advanceTimersByTimeAsync(60_000);
    expect(recorded).toEqual([]);
    expect(execute).toHaveBeenCalledTimes(1);
  });

  it('drops a verdict when the challenge is gone', async () => {
    const { judge, start, world, execute } = setup();
    judge.judge.mockResolvedValue(verdict(60));
    world.runtime = false;
    start('a');
    await settle();
    await jest.advanceTimersByTimeAsync(60_000);
    expect(execute).not.toHaveBeenCalled();
  });

  it('keeps a verdict that lands while the challenge is paused, and hands it in on resume', async () => {
    const { judge, start, recorded, world, observers } = setup();
    judge.judge.mockResolvedValue(verdict(60));
    world.suspended = true;
    start('a');
    await settle();
    expect(recorded).toEqual([]);
    world.suspended = false;
    await observers.notifyRuntimeMutated({
      sessionId: 's1',
      runtimeId: 'rt',
      runtimeState: {} as never,
    });
    await settle();
    expect(recorded).toEqual([expect.objectContaining({ value: 60 })]);
    // Handed in once.
    await observers.notifyRuntimeMutated({
      sessionId: 's1',
      runtimeId: 'rt',
      runtimeState: {} as never,
    });
    await settle();
    expect(recorded).toHaveLength(1);
  });
});
