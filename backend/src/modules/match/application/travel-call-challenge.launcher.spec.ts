import { ChallengeAnswerMode } from '../../world-content/domain/world-content.constants';
import { TravelCallChallengeLauncher } from './travel-call-challenge.launcher';

const team = (
  teamId: string,
  holderId: string,
  points: number,
  travellerId: string | null = null,
) => ({ teamId, holderId, travellerId, points });

const rounds = [
  {
    roundIndex: 0,
    resolvedAt: '2026-12-22T18:00:00.000Z',
    teams: [team('A', 'a1', 3), team('B', 'b1', 0)],
  },
  {
    roundIndex: 1,
    resolvedAt: '2026-12-22T18:01:00.000Z',
    teams: [team('A', 'a2', 0), team('B', 'b1', 2, 'b2')],
  },
];

const make = () => {
  const register = jest.fn();
  const launcher = new TravelCallChallengeLauncher(
    { register } as never,
    { execute: jest.fn() } as never,
    { findBySessionId: jest.fn() } as never,
  );
  return { launcher, register };
};

describe('TravelCallChallengeLauncher', () => {
  it('asks for three places of its own kind and registers itself', () => {
    const { launcher, register } = make();
    launcher.onModuleInit();
    expect(register).toHaveBeenCalledWith(launcher);
    expect(launcher.launchRequirements.contentItemCount).toBe(3);
    const playable = (answerMode: ChallengeAnswerMode) =>
      launcher.launchRequirements.isPlayableItem({ answerMode } as never);
    expect(playable(ChallengeAnswerMode.TRAVEL_CALL)).toBe(true);
    expect(playable(ChallengeAnswerMode.LA_TAHRIQHA)).toBe(false);
  });

  it('refuses a launch without three different places', async () => {
    const { launcher } = make();
    const validate = (contentItemIds: string[]) =>
      launcher.validateLaunch({ contentItemIds } as never);
    await expect(validate(['a', 'b'])).rejects.toThrow();
    await expect(validate(['a', 'b', 'b'])).rejects.toThrow();
    await expect(validate(['a', 'b', 'c'])).resolves.toBeUndefined();
  });

  it('hands the Match the winner, the totals and the rounds', () => {
    const summary = make().launcher.buildCompletionSummary({
      runtimeState: {
        resultsJson: JSON.stringify(rounds),
        resultJson: JSON.stringify({
          winnerTeamId: 'A',
          tie: false,
          totals: { A: 3, B: 2 },
        }),
      },
    } as never);
    expect(summary).toMatchObject({
      challengeKey: 'travel-call',
      winnerTeamId: 'A',
      mechanicSummary: { A: 3, B: 2 },
      details: { rounds, tie: false, mechanicTotals: { A: 3, B: 2 } },
    });
  });

  it('credits a round that scored to its holder and its traveller', () => {
    const { details } = make().launcher.buildCompletionSummary({
      runtimeState: { resultsJson: JSON.stringify(rounds) },
    } as never);
    expect(details.playerStats).toEqual({
      a1: { correct: 1, lastCorrectAt: '2026-12-22T18:00:00.000Z' },
      a2: { correct: 0 },
      b1: { correct: 1, lastCorrectAt: '2026-12-22T18:01:00.000Z' },
      b2: { correct: 1, lastCorrectAt: '2026-12-22T18:01:00.000Z' },
    });
    expect(details.titleStat).toEqual({ a1: 3, a2: 0, b1: 2, b2: 2 });
  });

  it('is finished only when the plugin says so', () => {
    const { launcher } = make();
    expect(
      launcher.detectTerminal({ runtimeState: { phase: 'revealed' } } as never),
    ).toBe(false);
    expect(
      launcher.detectTerminal({
        runtimeState: { phase: 'completed' },
      } as never),
    ).toBe(true);
  });
});
