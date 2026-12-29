import { GameplayRuntimeState } from '../../live-game-sessions/domain/gameplay-runtime';
import { buildQassaAtharDataset } from '../../live-game-sessions/domain/qassa-athar-content';
import {
  QASSA_ATHAR_FIXTURE_DATASET as QASSA_ATHAR_DATASET,
  qassaAtharFixtureRecords,
} from '../../live-game-sessions/domain/qassa-athar.fixture';
import { QASSA_ATHAR_MODE_KEY } from '../../live-game-sessions/domain/qassa-athar-gameplay.plugin';
import {
  drawQassaAtharSecrets,
  qassaAtharHiddenPool,
} from '../../live-game-sessions/application/start-qassa-athar-gameplay.use-case';
import { MatchChallengeLaunchContext } from './challenge-launcher.registry';
import { seededRandom } from './match-content-selection.service';
import { QassaAtharChallengeLauncher } from './qassa-athar-challenge.launcher';

const A = 'team-a';
const B = 'team-b';

function launcher(
  scopeSlugs: string[] = ['wild', 'desert'],
  records = qassaAtharFixtureRecords(),
  seen: string[] = [],
) {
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
  const catalog = {
    load: jest.fn(() => Promise.resolve(buildQassaAtharDataset(records))),
  };
  const exposures = {
    selectable: jest.fn((_scope: unknown, ids: string[]) =>
      Promise.resolve(ids.filter((id) => !seen.includes(id))),
    ),
  };
  return {
    registry,
    start,
    matches,
    catalog,
    exposures,
    launcher: new QassaAtharChallengeLauncher(
      registry as never,
      start as never,
      runtimes as never,
      matches as never,
      scopes as never,
      catalog as never,
      exposures as never,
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

  it('binds no deck and needs phones', () => {
    const { launcher: subject } = launcher();
    expect(subject.launchRequirements).toMatchObject({
      contentItemCount: 0,
      requiresPhones: true,
    });
  });

  it('reports as presented the hidden animal of every opened round', () => {
    const { launcher: subject } = launcher();
    const ids = JSON.stringify(['item-a', 'item-b', 'item-c']);
    const presented = (state: Record<string, unknown>, activated = true) =>
      subject.presentedContentItemIds({
        runtime: {
          runtimeState: { secretContentItemIdsJson: ids, ...state },
          ...(activated ? { presentationActivatedAt: new Date() } : {}),
        } as unknown as GameplayRuntimeState,
        orderedContentItemIds: [],
      });
    expect(
      presented({ phase: 'awaiting_guess', roundIndex: 0 }, false),
    ).toEqual([]);
    expect(presented({ phase: 'awaiting_guess', roundIndex: 0 })).toEqual([
      'item-a',
    ]);
    expect(presented({ phase: 'won', roundIndex: 1 })).toEqual([
      'item-a',
      'item-b',
    ]);
    expect(presented({ phase: 'completed', roundIndex: 2 })).toEqual([
      'item-a',
      'item-b',
      'item-c',
    ]);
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

  it('launches from the World’s published animals', async () => {
    const { launcher: subject, catalog } = launcher();
    expect(await code(() => subject.validateLaunch(context()))).toBeUndefined();
    expect(catalog.load).toHaveBeenCalledWith({ worldId: 'w' });
  });

  it('refuses a World with too few published animals', async () => {
    const { launcher: subject } = launcher(
      ['wild'],
      qassaAtharFixtureRecords().slice(0, 5),
    );
    expect(await code(() => subject.validateLaunch(context()))).toBe(
      'QASSA_ATHAR_DATASET_NOT_READY',
    );
  });

  it('refuses chosen Scopes that hold fewer than three animals', async () => {
    // One marine animal and one bird in the fixture.
    const { launcher: subject } = launcher(['marine', 'birds']);
    expect(await code(() => subject.validateLaunch(context()))).toBe(
      'QASSA_ATHAR_SCOPE_POOL_TOO_SMALL',
    );
  });

  it('hands the start the catalog, the chosen Scopes and the unseen animals', async () => {
    const {
      launcher: subject,
      start,
      matches,
      exposures,
    } = launcher(['wild', 'marine'], qassaAtharFixtureRecords(), [
      'item-lion',
      'item-hippopotamus',
    ]);
    await subject.launch(context());
    expect(matches.findById).toHaveBeenCalledWith('m');
    expect(exposures.selectable).toHaveBeenCalledWith(
      {
        ownerAccountId: 'host',
        challengeTypeKey: QASSA_ATHAR_MODE_KEY,
        matchId: 'm',
      },
      expect.any(Array),
      expect.any(Date),
    );
    const input = start.execute.mock.calls[0][0];
    expect(input.hiddenScopeIds).toEqual(['wild', 'marine']);
    expect(input.catalog.dataset.animals).toHaveLength(11);
    // Every wild and marine animal except the two this account has met.
    expect([...input.unseenAnimalIds].sort()).toEqual(
      [
        'brown-bear',
        'cheetah',
        'giraffe',
        'gray-wolf',
        'plains-zebra',
        'red-fox',
        'spotted-hyena',
        'tiger',
      ].sort(),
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
      // Five wild animals, two marine ones.
      scopeId: id === 'x' || id === 'y' ? 'marine' : 'wild',
      values: {},
    })),
  };

  it('draws one animal per round and never the same one twice', () => {
    // Always index 0: a draw that put animals back would repeat `a`.
    expect(drawQassaAtharSecrets(dataset, ['wild'], () => 0)).toEqual([
      'a',
      'b',
      'c',
    ]);
    for (let seed = 0; seed < 50; seed += 1) {
      let calls = 0;
      const drawn = drawQassaAtharSecrets(
        dataset,
        ['wild', 'marine'],
        (max) => (seed * 7 + (calls += 1) * 3) % max,
      );
      expect(drawn).toHaveLength(3);
      expect(new Set(drawn).size).toBe(3);
    }
  });

  it('follows the random source it is given', () => {
    expect(drawQassaAtharSecrets(dataset, ['wild'], (max) => max - 1)).toEqual([
      'e',
      'd',
      'c',
    ]);
  });

  it('hides only animals of the chosen Scopes', () => {
    expect(qassaAtharHiddenPool(dataset, ['marine'])).toEqual(['x', 'y']);
    expect(qassaAtharHiddenPool(dataset, [])).toEqual([]);
    for (let seed = 0; seed < 50; seed += 1) {
      const drawn = drawQassaAtharSecrets(
        dataset,
        ['wild'],
        (max) => (seed * 5) % max,
      );
      expect(drawn.some((id) => id === 'x' || id === 'y')).toBe(false);
    }
  });

  it('draws only unseen animals when they can fill the challenge', () => {
    for (let seed = 0; seed < 30; seed += 1) {
      const drawn = drawQassaAtharSecrets(
        dataset,
        ['wild'],
        (max) => (seed * 3) % max,
        ['b', 'd', 'e'],
      );
      expect([...drawn].sort()).toEqual(['b', 'd', 'e']);
    }
  });

  it('falls back to the whole pool when too few are unseen', () => {
    expect(
      drawQassaAtharSecrets(dataset, ['wild'], () => 0, ['e', 'x']),
    ).toEqual(['a', 'b', 'c']);
  });

  /** Many repeatable random sources. */
  const sources = Array.from({ length: 200 }, (_, seed) => {
    const next = seededRandom(`draw-${seed}`);
    return (max: number) => Math.floor(next() * max);
  });
  const scopeOf = (id: string) =>
    dataset.animals.find((animal) => animal.id === id)!.scopeId;

  it('takes each animal from the chosen Scope that gave the fewest', () => {
    const three = {
      ...dataset,
      animals: [
        ...dataset.animals,
        { id: 'm', nameAr: 'm', scopeId: 'birds', values: {} },
      ],
    };
    for (const source of sources) {
      const drawn = drawQassaAtharSecrets(
        three,
        ['wild', 'marine', 'birds'],
        source,
      );
      expect(drawn).toContain('m');
      expect(drawn.filter((id) => ['x', 'y'].includes(id))).toHaveLength(1);
    }
    // Two Scopes: the first two animals never share one.
    for (const source of sources) {
      const drawn = drawQassaAtharSecrets(dataset, ['wild', 'marine'], source);
      expect(scopeOf(drawn[0])).not.toBe(scopeOf(drawn[1]));
    }
  });

  it('chooses at random between equal Scopes and inside a Scope', () => {
    const first = new Set(
      sources.map(
        (source) =>
          drawQassaAtharSecrets(dataset, ['wild', 'marine'], source)[0],
      ),
    );
    expect([...first].sort()).toEqual(['a', 'b', 'c', 'd', 'e', 'x', 'y']);
  });

  it('keeps unseen animals ahead of the Scope balance', () => {
    for (const source of sources) {
      const drawn = drawQassaAtharSecrets(dataset, ['wild', 'marine'], source, [
        'a',
        'b',
        'c',
        'd',
      ]);
      expect(drawn.map(scopeOf)).toEqual(['wild', 'wild', 'wild']);
    }
  });

  it('goes on with the other Scopes when one runs out', () => {
    for (const source of sources) {
      const drawn = drawQassaAtharSecrets(dataset, ['wild', 'marine'], source, [
        'a',
        'b',
        'x',
      ]);
      expect([...drawn].sort()).toEqual(['a', 'b', 'x']);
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

describe('خمّن المخفي in a replay (owner, 2026-12-21)', () => {
  const replayLauncher = (recordedItems: string[]) => {
    const built = launcher();
    built.matches.findById.mockResolvedValue({
      selectedScopeIds: jest.fn(() => ['id-wild', 'id-desert']),
      isReplay: true,
      replayRecordFor: jest.fn(() => ({
        presentedContentItemIds: recordedItems,
      })),
    });
    return built;
  };
  const recordedAnimals = () => {
    const catalog = buildQassaAtharDataset(qassaAtharFixtureRecords());
    const animals = qassaAtharHiddenPool(catalog.dataset, ['wild', 'desert'])
      .slice(0, 3)
      .reverse();
    return {
      animals,
      items: animals.map((animal) => catalog.contentItemIdByAnimalId[animal]),
    };
  };

  it('hides exactly the original three animals, in round order, and asks no history', async () => {
    const { animals, items } = recordedAnimals();
    const { launcher: subject, start, exposures } = replayLauncher(items);

    await subject.launch(context());

    const started = start.execute.mock.calls[0][0] as {
      secretAnimalIds?: string[];
      unseenAnimalIds?: string[];
    };
    expect(started.secretAnimalIds).toEqual(animals);
    expect(started.unseenAnimalIds).toBeUndefined();
    expect(exposures.selectable).not.toHaveBeenCalled();
  });

  it('refuses a replay that recorded fewer than three hidden animals', async () => {
    const { items } = recordedAnimals();
    const { launcher: subject, start } = replayLauncher(items.slice(0, 2));

    expect(await code(() => subject.launch(context()))).toBe(
      'MATCH_REPLAY_POSITION_UNAVAILABLE',
    );
    expect(start.execute).not.toHaveBeenCalled();
  });
});
