import { GameplayRuntimeState } from '../../live-game-sessions/domain/gameplay-runtime';
import { ChallengeLauncherRegistry } from './challenge-launcher.registry';
import { RyoChallengeLauncher } from './ryo-challenge.launcher';

describe('RyoChallengeLauncher completion summary', () => {
  const launcher = () =>
    new RyoChallengeLauncher(
      new ChallengeLauncherRegistry(),
      { execute: jest.fn() } as never,
      { findBySessionId: jest.fn() } as never,
    );
  const event = (teamId: string, delta: number) =>
    JSON.stringify({ teamId, delta, createdAt: '2026-12-07T12:00:00.000Z' });
  const runtime = (results: Array<Record<string, unknown>>) =>
    ({
      runtimeState: {
        phase: 'completed',
        resultsJson: JSON.stringify(results),
      },
    }) as unknown as GameplayRuntimeState;

  it('counts the answering team’s «شاكك فيهم» point, not only the read', () => {
    // Doubted and right: the reader loses one, the answering team gains one.
    const summary = launcher().buildCompletionSummary(
      runtime([
        {
          itemIndex: 0,
          answeringTeamId: 'a',
          opposingTeamId: 'b',
          decision: 'trust',
          correct: true,
          scoreEventJson: event('b', -1),
          itemScoreEventsJson: JSON.stringify([
            JSON.parse(event('b', -1)),
            JSON.parse(event('a', 1)),
          ]),
        },
      ]),
    );
    expect(summary.mechanicSummary).toEqual({ a: 1, b: -1 });
    expect(summary.winnerTeamId).toBe('a');
    expect(
      (summary.details as { items: Array<{ mechanicPoints: unknown }> })
        .items[0].mechanicPoints,
    ).toEqual([
      { teamId: 'b', points: -1 },
      { teamId: 'a', points: 1 },
    ]);
  });

  it('still reads a record that only carries the single read event', () => {
    const summary = launcher().buildCompletionSummary(
      runtime([{ itemIndex: 0, scoreEventJson: event('b', 1) }]),
    );
    expect(summary.mechanicSummary).toEqual({ b: 1 });
  });
});
