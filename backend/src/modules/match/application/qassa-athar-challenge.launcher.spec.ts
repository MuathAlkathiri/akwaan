import { GameplayRuntimeState } from '../../live-game-sessions/domain/gameplay-runtime';
import { validateQassaAtharDataset } from '../../live-game-sessions/domain/qassa-athar-clues';
import { QASSA_ATHAR_DATASET } from '../../live-game-sessions/domain/qassa-athar-dataset';
import { QASSA_ATHAR_MODE_KEY } from '../../live-game-sessions/domain/qassa-athar-gameplay.plugin';
import {
  drawQassaAtharSecrets,
  qassaAtharHiddenPool,
} from '../../live-game-sessions/application/start-qassa-athar-gameplay.use-case';
import { MatchChallengeLaunchContext } from './challenge-launcher.registry';
import { QassaAtharChallengeLauncher } from './qassa-athar-challenge.launcher';

const A = 'team-a';
const B = 'team-b';

function launcher(scopeSlugs: string[] = ['savanna', 'desert']) {
  const registry = { register: jest.fn() };
  const start = { execute: jest.fn() };
  const runtimes = {
    findBySessionId: jest.fn().mockResolvedValue({ id: 'runtime-1' }),
  };
  const matches = {
    findById: jest.fn().mockResolvedValue({
      selectedScopeIds: jest.fn(() => scopeSlugs.map((slug) => `id-${slug}`)),
    }),
  };
  const scopes = {
    findByIds: jest.fn((ids: string[]) =>
      Promise.resolve(ids.map((id) => ({ slug: id.replace('id-', '') }))),
    ),
  };
  return {
    registry,
    start,
    matches,
    launcher: new QassaAtharChallengeLauncher(
      registry as never,
      start as never,
      runtimes as never,
      matches as never,
      scopes as never,
    ),
  };
}

const context = (over: Partial<MatchChallengeLaunchContext> = {}) =>
  ({
    sessionId: 's',
    actorId: 'host',
    matchId: 'm',
    occurrenceIndex: 1,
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

describe('خمّن المخفي launcher', () => {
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
    const problems = validateQassaAtharDataset(QASSA_ATHAR_DATASET);
    const outcome = await code(() => subject.validateLaunch(context()));
    // Holds whichever way the list currently stands: an unapproved or empty
    // list must stop the launch before anything else is asked.
    if (problems.length) expect(outcome).toBe('QASSA_ATHAR_DATASET_NOT_READY');
    else expect(outcome).not.toBe('QASSA_ATHAR_DATASET_NOT_READY');
  });

  it('hands the chosen Scopes’ slugs to the start, read from the Match', async () => {
    const { launcher: subject, start, matches } = launcher(['marine', 'birds']);
    await subject.launch(context());
    expect(matches.findById).toHaveBeenCalledWith('m');
    expect(start.execute).toHaveBeenCalledWith(
      expect.objectContaining({ hiddenScopeIds: ['marine', 'birds'] }),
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
    animals: ['a', 'b', 'c', 'd', 'e', 'x', 'y'].map((id) => ({
      id,
      nameAr: id,
      // Five savanna animals, two marine ones.
      scopeId: id === 'x' || id === 'y' ? 'marine' : 'savanna',
      values: {},
    })),
  };

  it('draws one animal per round and never the same one twice', () => {
    // Always index 0: a draw that put animals back would repeat `a`.
    expect(drawQassaAtharSecrets(dataset, ['savanna'], () => 0)).toEqual([
      'a',
      'b',
      'c',
    ]);
    for (let seed = 0; seed < 50; seed += 1) {
      let calls = 0;
      const drawn = drawQassaAtharSecrets(
        dataset,
        ['savanna', 'marine'],
        (max) => (seed * 7 + (calls += 1) * 3) % max,
      );
      expect(drawn).toHaveLength(3);
      expect(new Set(drawn).size).toBe(3);
    }
  });

  it('follows the random source it is given', () => {
    expect(
      drawQassaAtharSecrets(dataset, ['savanna'], (max) => max - 1),
    ).toEqual(['e', 'd', 'c']);
  });

  it('hides only animals of the chosen Scopes', () => {
    expect(qassaAtharHiddenPool(dataset, ['marine'])).toEqual(['x', 'y']);
    expect(qassaAtharHiddenPool(dataset, [])).toEqual([]);
    for (let seed = 0; seed < 50; seed += 1) {
      const drawn = drawQassaAtharSecrets(
        dataset,
        ['savanna'],
        (max) => (seed * 5) % max,
      );
      expect(drawn.some((id) => id === 'x' || id === 'y')).toBe(false);
    }
  });

  it('draws fewer than three when the chosen Scopes hold fewer', () => {
    // The launcher refuses this before any draw; the draw itself never repeats.
    expect(drawQassaAtharSecrets(dataset, ['marine'], () => 0)).toEqual([
      'x',
      'y',
    ]);
  });
});
