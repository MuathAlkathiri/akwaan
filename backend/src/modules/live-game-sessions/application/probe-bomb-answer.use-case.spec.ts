import { BOMB_GAMEPLAY_PLUGIN } from '../domain/bomb-gameplay.plugin';
import {
  BOMB_PROBE_MIN_INTERVAL_MS,
  ProbeBombAnswer,
} from './probe-bomb-answer.use-case';
import { BombHeardMemory } from './bomb-heard-memory';
import { bombAnswerLogEntry } from './submit-gameplay-command.use-case';

/**
 * A reading still being spoken, judged on the server.
 *
 * القنبلة used to wait for the speech engine to decide the sentence was over
 * before anything was judged, and in a loud room that moment does not come.
 * A probe asks one question — "is the answer in this yet?" — and has exactly
 * two outcomes: a hit becomes the ordinary answer command, and a miss leaves
 * no trace. These pin the second half: a miss writes nothing, moves no
 * revision, and tells the phone nothing but "not yet".
 */

const START = Date.parse('2026-12-10T00:00:00.000Z');
const pool = [{ acceptedAnswers: ['جيرايا'] }, { acceptedAnswers: ['ناروتو'] }];

function harness(
  overrides: {
    itemIndex?: number;
    phase?: string;
    modeKey?: string;
    allocatedMs?: number;
    authorised?: boolean;
    submit?: jest.Mock;
    visibleFrom?: string;
    itemVisibleFrom?: string;
  } = {},
) {
  let now = START + 1_000;
  const itemIndex = overrides.itemIndex ?? 0;
  const session = {
    id: 'session-1',
    revision: 7,
    serialize: () => ({
      activeTeamId: 'team-1',
      teams: [
        {
          id: 'team-1',
          clock: {
            running: true,
            startedAt: new Date(START),
            allocatedMs: overrides.allocatedMs ?? 30_000,
            consumedMs: 0,
          },
        },
      ],
    }),
  };
  const runtime = {
    id: 'runtime-1',
    revision: 12,
    serialize: () => ({
      modeKey: overrides.modeKey ?? 'bomb',
      modeVersion: 1,
      runtimeState: {
        phase: 'ready',
        questionIndex: 0,
        questionsJson: JSON.stringify([
          { id: 'q1', prompt: 'من؟', items: pool },
        ]),
        ...(overrides.visibleFrom
          ? { visibleFrom: overrides.visibleFrom }
          : {}),
        ...(overrides.itemVisibleFrom
          ? { itemVisibleFrom: overrides.itemVisibleFrom }
          : {}),
      },
      activeRound: {
        id: 'round-1',
        status: 'active',
        modeState: {
          phase: overrides.phase ?? 'presenting',
          questionId: 'q1',
          prompt: 'من؟',
          itemIndex,
          itemCount: pool.length,
          answersJson: JSON.stringify(pool[itemIndex].acceptedAnswers),
        },
      },
    }),
  };
  const context = {
    findSession: jest.fn().mockResolvedValue(session),
    findRuntime: jest.fn().mockResolvedValue(runtime),
    saveSession: jest.fn(),
    saveRuntime: jest.fn(),
  };
  const submit =
    overrides.submit ?? jest.fn().mockResolvedValue({ sessionId: 'session-1' });
  const authorization = {
    assert: jest.fn(() => {
      if (overrides.authorised === false) throw new Error('forbidden');
    }),
  };
  const useCase = new ProbeBombAnswer(
    {
      execute: (work: (c: typeof context) => unknown) => work(context),
    } as never,
    { resolve: () => BOMB_GAMEPLAY_PLUGIN } as never,
    authorization as never,
    { now: () => new Date(now) } as never,
    { execute: submit, bombHeard: new BombHeardMemory() } as never,
  );
  const probe = (heard: string, more: Record<string, unknown> = {}) =>
    useCase.execute({
      sessionId: 'session-1',
      roundId: 'round-1',
      itemIndex: 0,
      heard,
      commandId: 'probe-1',
      actor: {
        kind: 'participant',
        actorId: 'actor-1',
        participantId: 'p1',
        sessionId: 'session-1',
      } as never,
      ...more,
    });
  return {
    probe,
    context,
    submit,
    authorization,
    advance: (ms: number) => (now += ms),
  };
}

describe('probing a Bomb answer while it is still being spoken', () => {
  it('leaves no trace of a reading that does not hold the answer', async () => {
    const { probe, context, submit } = harness();

    await expect(probe('يا شباب بسرعه')).resolves.toEqual({ matched: false });

    expect(submit).not.toHaveBeenCalled();
    expect(context.saveSession).not.toHaveBeenCalled();
    expect(context.saveRuntime).not.toHaveBeenCalled();
  });

  it('turns a reading that holds the answer into the ordinary answer command', async () => {
    const { probe, submit } = harness();

    const result = await probe('لا لا جيرية', {
      clientJson: '{"src":"interim"}',
    });

    expect(result).toEqual({
      matched: true,
      snapshot: { sessionId: 'session-1' },
    });
    expect(submit).toHaveBeenCalledTimes(1);
    expect(submit.mock.calls[0][0]).toMatchObject({
      sessionId: 'session-1',
      roundId: 'round-1',
      commandType: 'submit-answer',
      commandId: 'probe-1',
      // Against exactly the state that was judged: if anything landed in
      // between, the command is refused rather than judged against it.
      expectedSessionRevision: 7,
      expectedRuntimeRevision: 12,
      payload: { answer: 'لا لا جيرية', clientJson: '{"src":"interim"}' },
    });
  });

  it('says only "not yet" — never the answer, never how close', async () => {
    const { probe } = harness();

    expect(Object.keys(await probe('جير'))).toEqual(['matched']);
  });

  it('does not judge a reading meant for a picture that has moved on', async () => {
    const { probe, submit } = harness({ itemIndex: 1 });

    // Said for item 0, which is «جيرايا»; item 1 is on screen now.
    await expect(probe('ناروتو')).resolves.toEqual({ matched: false });
    expect(submit).not.toHaveBeenCalled();
  });

  it('does not judge for anyone but the player holding the bomb', async () => {
    const { probe, submit } = harness({ authorised: false });

    await expect(probe('جيرايا')).resolves.toEqual({ matched: false });
    expect(submit).not.toHaveBeenCalled();
  });

  it('leaves a spent clock to the expiry path', async () => {
    const { probe, submit } = harness({ allocatedMs: 500 });

    await expect(probe('جيرايا')).resolves.toEqual({ matched: false });
    expect(submit).not.toHaveBeenCalled();
  });

  it('hears nothing during the count before the first picture, then judges as usual', async () => {
    const { probe, submit, advance } = harness({
      visibleFrom: new Date(START + 3_000).toISOString(),
    });

    // "Not yet", like every other refusal: the mic keeps listening.
    await expect(probe('جيرايا')).resolves.toEqual({ matched: false });
    expect(submit).not.toHaveBeenCalled();

    advance(2_000);
    await expect(probe('جيرايا')).resolves.toMatchObject({ matched: true });
    expect(submit).toHaveBeenCalledTimes(1);
  });

  it('hears nothing in the beat between two questions', async () => {
    const { probe, submit, advance } = harness({
      itemVisibleFrom: new Date(START + 1_700).toISOString(),
    });
    await expect(probe('جيرايا')).resolves.toEqual({ matched: false });
    expect(submit).not.toHaveBeenCalled();
    advance(700);
    await expect(probe('جيرايا')).resolves.toMatchObject({ matched: true });
  });

  it('ignores a round that is not presenting, and any other mechanic', async () => {
    const done = harness({ phase: 'completed' });
    await expect(done.probe('جيرايا')).resolves.toEqual({ matched: false });
    const other = harness({ modeKey: 'top5' });
    await expect(other.probe('جيرايا')).resolves.toEqual({ matched: false });
    expect(done.submit).not.toHaveBeenCalled();
    expect(other.submit).not.toHaveBeenCalled();
  });

  it('is throttled per player, without reading anything', async () => {
    const { probe, context, advance } = harness();

    await probe('يا');
    await expect(probe('يا شباب')).resolves.toEqual({ matched: false });
    expect(context.findRuntime).toHaveBeenCalledTimes(1);

    advance(BOMB_PROBE_MIN_INTERVAL_MS);
    await probe('يا شباب بسرعه');
    expect(context.findRuntime).toHaveBeenCalledTimes(2);
  });

  it('treats a hit that lost a race as "not yet": the next reading asks again', async () => {
    const submit = jest
      .fn()
      .mockRejectedValue(
        Object.assign(new Error('stale'), { code: 'STALE_RUNTIME_REVISION' }),
      );
    const { probe } = harness({ submit });

    await expect(probe('جيرايا')).resolves.toEqual({ matched: false });
  });

  it('refuses an oversized or empty reading before reading anything', async () => {
    const { probe, context } = harness();

    await expect(probe('   ')).resolves.toEqual({ matched: false });
    await expect(probe('ا'.repeat(500))).resolves.toEqual({ matched: false });
    expect(context.findRuntime).not.toHaveBeenCalled();
  });
});

describe('the log line for a judged Bomb answer', () => {
  it("carries the player's words and the phone's measurements, never an accepted answer", () => {
    const entry = bombAnswerLogEntry(
      {
        answer: 'جيرية',
        alternativesJson: JSON.stringify(['جيراية', 'جيرايا']),
        clientJson: JSON.stringify({ src: 'final', eng: 'ios', hearMs: 640 }),
      },
      'bomb-answer-correct',
      3,
    );

    expect(entry).toEqual({
      itemIndex: 3,
      verdict: 'correct',
      heard: 'جيرية',
      alternatives: 2,
      client: { src: 'final', eng: 'ios', hearMs: 640 },
    });
  });

  it('survives measurements it cannot read', () => {
    expect(
      bombAnswerLogEntry(
        { answer: 'x', clientJson: 'not json', alternativesJson: 'nor this' },
        'bomb-answer-incorrect',
        0,
      ),
    ).toEqual({ itemIndex: 0, verdict: 'wrong', heard: 'x', alternatives: 0 });
  });
});
