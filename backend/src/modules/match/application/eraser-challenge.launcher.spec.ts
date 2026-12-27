import { ChallengeAnswerMode } from '../../world-content/domain/world-content.constants';
import {
  ERASER_ENABLED,
  EraserChallengeLauncher,
} from './eraser-challenge.launcher';

const make = (enabled?: string) => {
  const execute = jest.fn();
  const launcher = new EraserChallengeLauncher(
    { register: jest.fn() } as never,
    { execute } as never,
    { findBySessionId: async () => ({ id: 'runtime' }) } as never,
    { get: (key: string) => (key === ERASER_ENABLED ? enabled : 'x') } as never,
  );
  return { launcher, execute };
};
const ids = (count: number) =>
  Array.from({ length: count }, (_, index) => `word-${index}`);

describe('EraserChallengeLauncher', () => {
  it.each([undefined, '', 'false', '0', 'off', 'maybe'])(
    'is closed to players when the switch is %j',
    async (value) => {
      const { launcher } = make(value);
      expect(
        launcher.launchRequirements.isPlayableItem({
          answerMode: ChallengeAnswerMode.ERASER,
        } as never),
      ).toBe(false);
      await expect(
        launcher.validateLaunch({ contentItemIds: ids(8) } as never),
      ).rejects.toMatchObject({ response: { code: 'ERASER_NOT_OPEN' } });
    },
  );

  it('plays only its own words when it is open', () => {
    const { isPlayableItem } = make('true').launcher.launchRequirements;
    expect(isPlayableItem({ answerMode: 'eraser' } as never)).toBe(true);
    expect(isPlayableItem({ answerMode: 'match' } as never)).toBe(false);
  });

  it('needs eight words, and in a replay the four that were drawn', async () => {
    const { launcher } = make('true');
    const check = (contentItemIds: string[], replay = false) =>
      launcher.validateLaunch({ contentItemIds, replay } as never);
    await expect(check(ids(8))).resolves.toBeUndefined();
    await expect(check(ids(4), true)).resolves.toBeUndefined();
    await expect(check(ids(4))).rejects.toThrow();
    await expect(check(ids(3), true)).rejects.toThrow();
    await expect(check([...ids(7), 'word-0'])).rejects.toThrow();
  });

  it('knows which words the character can draw', () => {
    const { predicate } =
      make('true').launcher.launchRequirements.maxMatchingItems;
    expect(predicate({ eraserWord: 'طيّارة' } as never)).toBe(true);
    expect(predicate({ eraserWord: 'فانوس' } as never)).toBe(false);
  });

  it('lets the team that picked the challenge draw first', async () => {
    const { launcher, execute } = make('true');
    await launcher.launch({
      sessionId: 's',
      startingTeamId: 'B',
      contentItemIds: ids(8),
    } as never);
    expect(execute).toHaveBeenCalledWith(
      expect.objectContaining({ startingTeamId: 'B' }),
    );
  });

  it('credits the drawer, the guesser and the eraser, and hands over the winner', () => {
    const round = (over: object) => ({
      drawTeamId: 'A',
      eraseTeamId: 'B',
      drawerId: 'a1',
      eraserId: 'b1',
      guessedBy: null,
      resolvedAt: '2026-12-27T18:00:00.000Z',
      ...over,
    });
    const summary = make('true').launcher.buildCompletionSummary({
      runtimeState: {
        resultsJson: JSON.stringify([
          round({ guessedBy: 'a2', points: { A: 3, B: 0 } }),
          round({ points: { A: 0, B: 1 } }),
        ]),
        resultJson: JSON.stringify({
          winnerTeamId: 'A',
          tie: false,
          totals: { A: 3, B: 1 },
        }),
      },
    } as never);
    expect(summary).toMatchObject({
      challengeKey: 'eraser',
      winnerTeamId: 'A',
      mechanicSummary: { A: 3, B: 1 },
    });
    expect(summary.details.titleStat).toEqual({ a1: 3, a2: 3, b1: 1 });
  });
});

describe('the hint', () => {
  it('is gone, places and all, when the owner switches it off', () => {
    jest.isolateModules(() => {
      const path = '../../world-content/domain/world-content.constants';
      jest.doMock(path, () => ({
        ...jest.requireActual<object>(path),
        ERASER_LETTER_SECONDS: null,
      }));
      const { EraserGame } = jest.requireActual<
        typeof import('../../live-game-sessions/domain/eraser.fixture')
      >('../../live-game-sessions/domain/eraser.fixture');
      const game = new EraserGame().drawing(1);
      expect(game.runtime.deadlineAt).toBe(game.runtime.endsAt);
      expect(game.at(59.9).view().lettersJson).toBe('[]');
      expect(game.until('revealed').results()).toHaveLength(1);
      jest.dontMock(path);
    });
  });
});
