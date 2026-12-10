import { GameplayRuntimeState } from '../../live-game-sessions/domain/gameplay-runtime';
import { validateQassaAtharDataset } from '../../live-game-sessions/domain/qassa-athar-clues';
import { QASSA_ATHAR_DATASET } from '../../live-game-sessions/domain/qassa-athar-dataset';
import { QASSA_ATHAR_MODE_KEY } from '../../live-game-sessions/domain/qassa-athar-gameplay.plugin';
import { drawQassaAtharSecrets } from '../../live-game-sessions/application/start-qassa-athar-gameplay.use-case';
import { MatchChallengeLaunchContext } from './challenge-launcher.registry';
import { QassaAtharChallengeLauncher } from './qassa-athar-challenge.launcher';

const A = 'team-a';
const B = 'team-b';

function launcher() {
  const registry = { register: jest.fn() };
  const start = { execute: jest.fn() };
  const runtimes = { findBySessionId: jest.fn() };
  return {
    registry,
    start,
    launcher: new QassaAtharChallengeLauncher(
      registry as never,
      start as never,
      runtimes as never,
    ),
  };
}

const context = (over: Partial<MatchChallengeLaunchContext> = {}) =>
  ({
    sessionId: 's',
    actorId: 'host',
    worldId: 'w',
    slotKey: 'slot_1',
    contentItemIds: [],
    startingTeamId: A,
    ...over,
  }) as MatchChallengeLaunchContext;

const code = async (action: () => Promise<unknown>) => {
  try {
    await action();
  } catch (error) {
    // A Match error is an HTTP exception; its code travels in the response.
    const response = (
      error as { getResponse?: () => { code?: string } }
    ).getResponse?.();
    return response?.code;
  }
  return undefined;
};

const runtimeWith = (runtimeState: Record<string, unknown>) =>
  ({ runtimeState }) as unknown as GameplayRuntimeState;

describe('قصّ الأثر launcher', () => {
  it('registers itself and answers to its own key', () => {
    const { launcher: subject, registry } = launcher();
    subject.onModuleInit();
    expect(registry.register).toHaveBeenCalledWith(subject);
    expect(subject.supports({ challengeTypeSlug: QASSA_ATHAR_MODE_KEY })).toBe(
      true,
    );
    expect(subject.supports({ challengeTypeSlug: 'moving-xo' })).toBe(false);
  });

  it('asks for no content and needs phones', () => {
    const { launcher: subject } = launcher();
    expect(subject.launchRequirements).toMatchObject({
      contentItemCount: 0,
      requiresPhones: true,
    });
    expect(subject.presentedContentItemIds()).toEqual([]);
  });

  it('refuses content items and a launch with no starting team', async () => {
    const { launcher: subject } = launcher();
    expect(
      await code(() =>
        subject.validateLaunch(context({ contentItemIds: ['item-1'] })),
      ),
    ).toBe('QASSA_ATHAR_TAKES_NO_LAUNCH_CONTENT');
    expect(
      await code(() =>
        subject.validateLaunch(context({ startingTeamId: undefined })),
      ),
    ).toBe('QASSA_ATHAR_STARTING_TEAM_REQUIRED');
  });

  it('launches only when the animal list in code is playable', async () => {
    const { launcher: subject } = launcher();
    const playable =
      validateQassaAtharDataset(QASSA_ATHAR_DATASET).length === 0;
    // Holds whichever way the list currently stands: an unapproved or empty
    // list must stop the launch, and an approved one must not.
    expect(await code(() => subject.validateLaunch(context()))).toBe(
      playable ? undefined : 'QASSA_ATHAR_DATASET_NOT_READY',
    );
  });

  it('is terminal only once the three rounds are done', () => {
    const { launcher: subject } = launcher();
    expect(subject.detectTerminal(runtimeWith({ phase: 'won' }))).toBe(false);
    expect(
      subject.detectTerminal(
        runtimeWith({
          phase: 'completed',
          resultJson: JSON.stringify({
            winnerTeamId: A,
            tie: false,
            totals: { [A]: 5, [B]: 2 },
            rounds: [],
          }),
        }),
      ),
    ).toBe(true);
  });

  it('reports the winner to the Match, and a tie as nobody', () => {
    const { launcher: subject } = launcher();
    const summary = (result: Record<string, unknown>) =>
      subject.buildCompletionSummary(
        runtimeWith({ phase: 'completed', resultJson: JSON.stringify(result) }),
      );
    expect(
      summary({
        winnerTeamId: B,
        tie: false,
        totals: { [A]: 1, [B]: 4 },
        rounds: [],
      }),
    ).toMatchObject({
      challengeKey: QASSA_ATHAR_MODE_KEY,
      winnerTeamId: B,
      details: { tie: false, totals: { [A]: 1, [B]: 4 } },
    });
    expect(
      summary({
        winnerTeamId: null,
        tie: true,
        totals: { [A]: 3, [B]: 3 },
        rounds: [],
      }),
    ).toMatchObject({ winnerTeamId: null, details: { tie: true } });
  });
});

describe('drawing the hidden animals', () => {
  const dataset = {
    ...QASSA_ATHAR_DATASET,
    animals: ['a', 'b', 'c', 'd', 'e'].map((id) => ({
      id,
      nameAr: id,
      class: 'mammal',
      diet: 'carnivore',
      habitat: 'sea',
      sizeBand: 'small',
      legs: 4,
    })),
  };

  it('draws one animal per round and never the same one twice', () => {
    // Always index 0: a draw that put animals back would repeat `a`.
    expect(drawQassaAtharSecrets(dataset, () => 0)).toEqual(['a', 'b', 'c']);
    for (let seed = 0; seed < 50; seed += 1) {
      let calls = 0;
      const drawn = drawQassaAtharSecrets(
        dataset,
        (max) => (seed * 7 + (calls += 1) * 3) % max,
      );
      expect(drawn).toHaveLength(3);
      expect(new Set(drawn).size).toBe(3);
    }
  });

  it('follows the random source it is given', () => {
    expect(drawQassaAtharSecrets(dataset, (max) => max - 1)).toEqual([
      'e',
      'd',
      'c',
    ]);
  });
});
