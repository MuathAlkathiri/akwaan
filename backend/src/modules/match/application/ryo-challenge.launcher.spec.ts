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

  it('counts the answering team’s point, not only the read', () => {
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

  it('ranks a team no item paid at 0, so −1 never wins', () => {
    const base = { answeringTeamId: 'a', opposingTeamId: 'b' };
    const summary = launcher().buildCompletionSummary(
      runtime([
        // Scored by the old rule before the update; the next moved nothing.
        { ...base, itemIndex: 0, scoreEventJson: event('a', -1) },
        { ...base, itemIndex: 1, itemScoreEventsJson: '[]' },
      ]),
    );
    expect(summary.winnerTeamId).toBe('b');
    expect(summary.mechanicSummary).toEqual({ a: -1, b: 0 });
  });

  it('gives every item each team’s point and whether each side acted', () => {
    const summary = launcher().buildCompletionSummary(
      runtime([
        {
          itemIndex: 0,
          answeringTeamId: 'a',
          opposingTeamId: 'b',
          selectedAnswer: 'صح',
          decision: 'trust',
          correct: true,
          answerSubmitted: true,
          decisionSubmitted: false,
          itemScoreEventsJson: JSON.stringify([
            JSON.parse(event('b', -1)),
            JSON.parse(event('a', 1)),
          ]),
        },
        {
          itemIndex: 1,
          answeringTeamId: 'b',
          opposingTeamId: 'a',
          selectedAnswer: null,
          decision: 'steal',
          correct: false,
          answerSubmitted: false,
          decisionSubmitted: true,
          itemScoreEventsJson: JSON.stringify([JSON.parse(event('a', 1))]),
        },
      ]),
    );
    const items = (
      summary.details as {
        items: Array<{
          pointsByTeam: Record<string, number>;
          answerSubmitted: boolean;
          decisionSubmitted: boolean;
        }>;
      }
    ).items;
    expect(items[0]).toMatchObject({
      pointsByTeam: { a: 1, b: -1 },
      answerSubmitted: true,
      decisionSubmitted: false,
    });
    // A team the item did not move is still listed, at zero.
    expect(items[1]).toMatchObject({
      pointsByTeam: { a: 1, b: 0 },
      answerSubmitted: false,
      decisionSubmitted: true,
    });
  });

  it('reads a record from before the submission flags as it always did', () => {
    const summary = launcher().buildCompletionSummary(
      runtime([
        {
          itemIndex: 0,
          answeringTeamId: 'a',
          opposingTeamId: 'b',
          selectedAnswer: null,
          scoreEventJson: event('b', 1),
        },
      ]),
    );
    expect(
      (
        summary.details as {
          items: Array<{
            answerSubmitted: boolean;
            decisionSubmitted: boolean;
            pointsByTeam: Record<string, number>;
          }>;
        }
      ).items[0],
    ).toMatchObject({
      answerSubmitted: false,
      decisionSubmitted: true,
      pointsByTeam: { a: 0, b: 1 },
    });
  });

  it('still reads a record that only carries the single read event', () => {
    const summary = launcher().buildCompletionSummary(
      runtime([{ itemIndex: 0, scoreEventJson: event('b', 1) }]),
    );
    expect(summary.mechanicSummary).toEqual({ b: 1 });
  });
});
