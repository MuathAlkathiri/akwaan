import { ContentItemRepository } from '../../world-content/persistence/content-item.repository';
import {
  ChallengeAnswerMode,
  WorldChallengeSlotKey,
} from '../../world-content/domain/world-content.constants';
import {
  DRAW_TAG_GUARD,
  MatchChallengeLaunchRequirements,
} from './challenge-launcher.registry';
import { ClosestChallengeLauncher } from './closest-challenge.launcher';
import { ContentExposureService } from './content-exposure.service';
import { MatchContentSelector } from './match-content-selection.service';
import { ODD_PIECE_LAUNCHER_REQUIREMENTS } from './odd-piece-challenge.launcher';

/**
 * How a Match spreads its questions over the Scopes of a World
 * (owner, 2026-12-26): inside one challenge no Scope repeats while another
 * still has a question to give, and across a World the Scopes that appeared in
 * the fewest challenges go first.
 */

const SCOPES = ['s0', 's1', 's2', 's3'];
const SLOTS = [
  WorldChallengeSlotKey.SLOT_1,
  WorldChallengeSlotKey.SLOT_2,
  WorldChallengeSlotKey.SLOT_3,
  WorldChallengeSlotKey.SLOT_4,
];

interface FakeItem {
  _id: string;
  worldId: string;
  scopeId: string;
  prompt: { ar: string };
  answerPayload: { mode: string };
  mechanicPayload?: Record<string, unknown>;
  isFallback?: boolean;
}

const item = (
  id: string,
  scopeId: string,
  overrides: Partial<FakeItem> = {},
): FakeItem => ({
  _id: id,
  worldId: 'world',
  scopeId,
  prompt: { ar: `سؤال ${id}` },
  answerPayload: { mode: ChallengeAnswerMode.MULTIPLE_CHOICE },
  ...overrides,
});
const voice = (id: string, scopeId: string, isFallback = false) =>
  item(id, scopeId, {
    answerPayload: { mode: ChallengeAnswerMode.CLOSEST },
    mechanicPayload: { closestSlider: { mode: 'voice-mimic' } },
    isFallback,
  });
const numeric = (id: string, scopeId: string, isFallback = false) =>
  item(id, scopeId, {
    answerPayload: { mode: ChallengeAnswerMode.CLOSEST },
    mechanicPayload: { closestSlider: { mode: 'numeric-range' } },
    isFallback,
  });
const several = (
  scopeIds: readonly string[],
  copies: number,
  make: (id: string, scopeId: string) => FakeItem,
  prefix = '',
) =>
  scopeIds.flatMap((scopeId) =>
    Array.from({ length: copies }, (_, copy) =>
      make(`${prefix}${scopeId}:${copy}`, scopeId),
    ),
  );

const plain = (contentItemCount: number): MatchChallengeLaunchRequirements => ({
  contentItemCount,
  requiresPhones: true,
});
const THREE = plain(3);
const CLOSEST = new ClosestChallengeLauncher(
  {} as never,
  {} as never,
  {} as never,
).launchRequirements;
/** القنبلة: at least ten pictures, fifteen when it can. */
const BOMB: MatchChallengeLaunchRequirements = {
  ...plain(10),
  preferredContentItemCount: 15,
};

/** One draw. `library` holds every item, so past questions keep their Scope. */
async function draw(
  pool: FakeItem[],
  options: {
    requirements?: MatchChallengeLaunchRequirements;
    matchId?: string;
    slotKey?: WorldChallengeSlotKey;
    selectedScopeIds?: string[];
    playedChallenges?: string[][];
    library?: FakeItem[];
    scopeTurn?: { turnNumber: number; turnsPerScope: number };
  } = {},
): Promise<string[]> {
  const library = options.library ?? pool;
  const selected = options.selectedScopeIds ?? SCOPES;
  const service = new MatchContentSelector(
    {
      listPlayableForOccurrence: () =>
        Promise.resolve(pool.filter((one) => selected.includes(one.scopeId))),
      findByIds: (ids: string[]) =>
        Promise.resolve(library.filter((one) => ids.includes(one._id))),
    } as unknown as ContentItemRepository,
    {
      selectable: (_scope: unknown, ids: string[]) => Promise.resolve(ids),
    } as unknown as ContentExposureService,
    {
      findByIds: (ids: string[]) =>
        Promise.resolve(ids.map((id) => ({ _id: id, slug: id }))),
    } as never,
  );
  return service.select({
    matchId: options.matchId ?? 'match-1',
    occurrenceIndex: 0,
    worldId: 'world',
    selectedScopeIds: selected,
    slotKey: options.slotKey ?? WorldChallengeSlotKey.SLOT_1,
    challengeTypeId: 'type',
    requirements: options.requirements ?? THREE,
    usedContentItemIds: [],
    playedChallenges: options.playedChallenges,
    ...(options.scopeTurn ? { scopeTurn: options.scopeTurn } : {}),
  });
}

const scopesOf = (ids: string[], pool: FakeItem[]) =>
  ids.map((id) => pool.find((one) => one._id === id)!.scopeId);
const matches = Array.from({ length: 60 }, (_, index) => `match-${index}`);

describe('one challenge never asks a Scope twice while another can still give', () => {
  it('counts the Scope of the preferred voice-mimic question', async () => {
    const pool = [
      ...several(SCOPES, 5, numeric),
      ...several(SCOPES, 2, voice, 'voice-'),
    ];
    for (const matchId of matches) {
      const drawn = await draw(pool, { matchId, requirements: CLOSEST });
      expect(drawn.filter((id) => id.startsWith('voice-'))).toHaveLength(1);
      expect(new Set(scopesOf(drawn, pool)).size).toBe(3);
    }
  });

  it('takes the voice-mimic question where it is the only one, when the rest cannot cover the challenge', async () => {
    const pool = [
      ...several(['s0', 's1'], 4, numeric),
      voice('voice-s0', 's0'),
      voice('voice-s2', 's2'),
    ];
    for (const matchId of matches) {
      const drawn = await draw(pool, { matchId, requirements: CLOSEST });
      expect(new Set(scopesOf(drawn, pool)).size).toBe(3);
    }
  });

  it('keeps counting when fresh questions run out and reserve ones follow', async () => {
    // s0 gives the only fresh question; s0 and two others hold reserve ones.
    const pool = [
      item('fresh', 's0'),
      ...several(['s0', 's1', 's2'], 3, (id, scopeId) =>
        item(id, scopeId, { isFallback: true }),
      ),
    ];
    for (const matchId of matches) {
      const drawn = await draw(pool, { matchId });
      expect(drawn).toContain('fresh');
      expect(new Set(scopesOf(drawn, pool)).size).toBe(3);
    }
  });

  it('still asks every fresh question before any reserve one, even in one Scope', async () => {
    const pool = [
      ...several(['s0'], 3, item),
      ...several(['s1', 's2'], 3, (id, scopeId) =>
        item(id, scopeId, { isFallback: true }),
      ),
    ];
    const drawn = await draw(pool);
    expect(scopesOf(drawn, pool)).toEqual(['s0', 's0', 's0']);
  });

  it('spreads the stages of a mechanic that draws one question per difficulty', async () => {
    const pool = ['easy', 'medium', 'hard'].flatMap((difficulty) =>
      several(
        SCOPES,
        2,
        (id, scopeId) =>
          item(id, scopeId, {
            answerPayload: { mode: ChallengeAnswerMode.ODD_PIECE },
            mechanicPayload: { variant: 'odd-piece', version: 2, difficulty },
          }),
        `${difficulty}-`,
      ),
    );
    for (const matchId of matches) {
      const drawn = await draw(pool, {
        matchId,
        requirements: ODD_PIECE_LAUNCHER_REQUIREMENTS,
      });
      expect(drawn.map((id) => id.split('-')[0])).toEqual([
        'easy',
        'medium',
        'hard',
      ]);
      expect(new Set(scopesOf(drawn, pool)).size).toBe(3);
    }
  });
});

describe('a World gives its least used Scopes first', () => {
  const pool = several(SCOPES, 6, item);

  it('brings in the Scope the last challenge left out', async () => {
    for (const matchId of matches) {
      const drawn = await draw(pool, {
        matchId,
        playedChallenges: [['s0:0', 's1:0', 's2:0']],
      });
      expect(scopesOf(drawn, pool)[0]).toBe('s3');
    }
  });

  it('counts challenges, not questions: a long Bomb does not push its Scopes away', async () => {
    const bomb = several(['s0', 's1'], 6, item);
    const three = ['s2:0', 's2:1', 's3:0'];
    const leads = new Set<string>();
    for (const matchId of matches) {
      const drawn = await draw(pool, {
        matchId,
        playedChallenges: [bomb.map((one) => one._id), three],
        requirements: plain(1),
      });
      leads.add(scopesOf(drawn, pool)[0]);
    }
    // Every Scope appeared in one challenge, so the seeded shuffle decides.
    expect([...leads].sort()).toEqual(SCOPES);
  });

  it('gives a one-question challenge the least used Scope that has one', async () => {
    // s3 was never used but has nothing for this mechanic; s2 is next.
    const drawn = await draw(
      pool.filter((one) => one.scopeId !== 's3'),
      {
        library: pool,
        requirements: plain(1),
        playedChallenges: [
          ['s0:0', 's1:0', 's2:0'],
          ['s0:1', 's1:1'],
        ],
      },
    );
    expect(drawn[0]).toMatch(/^s2:/);
  });

  it('never lets balance bring a reserve question before a fresh one', async () => {
    const mixed = [
      ...several(['s0', 's1', 's2'], 3, item),
      item('reserve', 's3', { isFallback: true }),
    ];
    const drawn = await draw(mixed, {
      playedChallenges: [['s0:0', 's1:0', 's2:0']],
    });
    expect(drawn).not.toContain('reserve');
  });

  it('fills the challenge when the least used Scopes have too little', async () => {
    const two = several(['s0', 's1'], 3, item);
    const drawn = await draw(two, {
      playedChallenges: [['s0:0', 's1:0']],
    });
    expect(drawn).toHaveLength(3);
    expect(new Set(scopesOf(drawn, two)).size).toBe(2);
  });

  it('works with any number of selected Scopes', async () => {
    for (const count of [1, 2, 3, 4]) {
      const drawn = await draw(pool, {
        selectedScopeIds: SCOPES.slice(0, count),
        playedChallenges: [['s0:0']],
      });
      expect(new Set(scopesOf(drawn, pool)).size).toBe(Math.min(3, count));
    }
  });

  it('draws unbalanced rather than refuse when a guard leaves the balanced order short', async () => {
    const tagged = (id: string, scopeId: string, tags: string[]) =>
      item(id, scopeId, { mechanicPayload: { drawTags: tags } });
    // Starting from s3 blocks both others and leaves the challenge short.
    const guarded = [
      tagged('a', 's0', ['song:1']),
      tagged('b', 's1', ['song:2']),
      tagged('wide', 's3', ['song:1', 'song:2']),
    ];
    const requirements = { ...plain(2), subjectGuard: DRAW_TAG_GUARD };
    let playable = 0;
    for (const matchId of matches) {
      const run = (playedChallenges?: string[][]) =>
        draw(guarded, {
          matchId,
          requirements,
          playedChallenges,
          library: pool,
        }).catch(() => undefined);
      const before = await run();
      const after = await run([['s0:0', 's1:0']]);
      expect(Boolean(after)).toBe(Boolean(before));
      if (before) playable += 1;
    }
    expect(playable).toBeGreaterThan(0);
  });

  it('draws the same questions again for the same Match state', async () => {
    const playedChallenges = [['s0:0', 's1:0', 's2:0'], ['s3:1']];
    for (const matchId of matches.slice(0, 10)) {
      const first = await draw(pool, { matchId, playedChallenges });
      // The database answers in any order.
      const again = await draw(pool, {
        matchId,
        playedChallenges: [...playedChallenges].reverse(),
        library: [...pool].reverse(),
      });
      expect(again).toEqual(first);
    }
  });

  it('leaves the one-question-per-turn Scope lap alone', async () => {
    for (let turnNumber = 1; turnNumber <= 8; turnNumber += 1) {
      const turn = {
        requirements: plain(1),
        scopeTurn: { turnNumber, turnsPerScope: 2 },
      };
      expect(
        await draw(pool, { ...turn, playedChallenges: [['s0:0', 's1:0']] }),
      ).toEqual(await draw(pool, turn));
    }
  });

  it('keeps every World even, in any launch order', async () => {
    const kinds: Array<{
      pool: FakeItem[];
      requirements: MatchChallengeLaunchRequirements;
    }> = [
      { pool: several(SCOPES, 6, item, 'ryo-'), requirements: THREE },
      {
        pool: [
          ...several(SCOPES, 6, numeric, 'num-'),
          ...several(['s0', 's1'], 2, voice, 'voice-'),
        ],
        requirements: CLOSEST,
      },
      { pool: several(SCOPES, 8, item, 'bomb-'), requirements: BOMB },
      { pool: several(SCOPES, 3, item, 'song-'), requirements: THREE },
    ];
    const library = kinds.flatMap((kind) => kind.pool);
    for (const [index, matchId] of matches.entries()) {
      const order = kinds.map((_, step) => (step + index) % kinds.length);
      if (index % 2) order.reverse();
      const played: string[][] = [];
      for (const position of order) {
        const kind = kinds[position];
        const drawn = await draw(kind.pool, {
          matchId,
          slotKey: SLOTS[position],
          requirements: kind.requirements,
          playedChallenges: played,
          library,
        });
        expect(new Set(scopesOf(drawn, library)).size).toBeGreaterThanOrEqual(
          3,
        );
        played.push(drawn);
      }
      const appearances = SCOPES.map(
        (scopeId) =>
          played.filter((ids) => scopesOf(ids, library).includes(scopeId))
            .length,
      );
      // Voice-mimic lives in two Scopes only here, and is always asked.
      expect(
        Math.max(...appearances) - Math.min(...appearances),
      ).toBeLessThanOrEqual(2);
      expect(Math.min(...appearances)).toBeGreaterThanOrEqual(2);
    }
  });
});
