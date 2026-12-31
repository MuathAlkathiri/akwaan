import { ContentItemRepository } from '../../world-content/persistence/content-item.repository';
import {
  ChallengeAnswerMode,
  WorldChallengeSlotKey,
} from '../../world-content/domain/world-content.constants';
import { BombChallengeLauncher } from './bomb-challenge.launcher';
import {
  DRAW_TAG_GUARD,
  MatchChallengeLaunchRequirements,
} from './challenge-launcher.registry';
import { ClosestChallengeLauncher } from './closest-challenge.launcher';
import { ContentExposureService } from './content-exposure.service';
import { MatchContentSelector } from './match-content-selection.service';
import { ODD_PIECE_LAUNCHER_REQUIREMENTS } from './odd-piece-challenge.launcher';

/**
 * How one challenge spreads its questions over the question families of a
 * Scope (owner, 2026-12-29). A preference only: it never refuses a launch,
 * never moves a Scope's turn, and never pulls «احتياطي» before a fresh item.
 */

interface FakeItem {
  _id: string;
  worldId: string;
  scopeId: string;
  prompt: { ar: string };
  answerPayload: { mode: string };
  mechanicPayload?: Record<string, unknown>;
  media?: unknown;
  metadata?: { familyKey?: string };
  isFallback?: boolean;
}

let serial = 0;
/** `count` items of one family in one Scope; no family when it is undefined. */
const family = (
  familyKey: string | undefined,
  count: number,
  scopeId = 's0',
  overrides: Partial<FakeItem> = {},
): FakeItem[] =>
  Array.from({ length: count }, () => ({
    _id: `${scopeId}-${familyKey ?? 'none'}-${(serial += 1)}`,
    worldId: 'world',
    scopeId,
    prompt: { ar: 'سؤال' },
    answerPayload: { mode: ChallengeAnswerMode.MULTIPLE_CHOICE },
    ...(familyKey ? { metadata: { familyKey } } : {}),
    ...overrides,
  }));
const RESERVE = { isFallback: true };
const closest = (mode: string): Partial<FakeItem> => ({
  answerPayload: { mode: ChallengeAnswerMode.CLOSEST },
  mechanicPayload: { closestSlider: { mode } },
});

const plain = (contentItemCount: number): MatchChallengeLaunchRequirements => ({
  contentItemCount,
  requiresPhones: true,
});
const CLOSEST = new ClosestChallengeLauncher(
  {} as never,
  {} as never,
  {} as never,
).launchRequirements;
/** القنبلة's own counts, clip mixing and guard; only its payload check is left out. */
const BOMB: MatchChallengeLaunchRequirements = {
  ...new BombChallengeLauncher({} as never, {} as never, {} as never)
    .launchRequirements,
  isPlayableItem: undefined,
};

async function draw(
  pool: FakeItem[],
  options: {
    requirements?: MatchChallengeLaunchRequirements;
    matchId?: string;
    seen?: string[];
    used?: string[];
    playedChallenges?: string[][];
    scopeTurn?: { turnNumber: number; turnsPerScope: number };
  } = {},
): Promise<string[]> {
  const service = new MatchContentSelector(
    {
      listPlayableForOccurrence: () => Promise.resolve(pool),
      findByIds: (ids: string[]) =>
        Promise.resolve(pool.filter((one) => ids.includes(one._id))),
    } as unknown as ContentItemRepository,
    {
      selectable: (_scope: unknown, ids: string[]) =>
        Promise.resolve(ids.filter((id) => !options.seen?.includes(id))),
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
    selectedScopeIds: [...new Set(pool.map((one) => one.scopeId))],
    slotKey: WorldChallengeSlotKey.SLOT_1,
    challengeTypeId: 'type',
    requirements: options.requirements ?? plain(3),
    usedContentItemIds: options.used ?? [],
    playedChallenges: options.playedChallenges,
    exposureScope: {
      ownerAccountId: 'host',
      challengeTypeKey: 'key',
      matchId: options.matchId ?? 'match-1',
    },
    ...(options.scopeTurn ? { scopeTurn: options.scopeTurn } : {}),
  });
}

const MATCHES = Array.from({ length: 60 }, (_, index) => `match-${index}`);
const familyOf = (id: string) => id.split('-')[1];
const scopeOf = (id: string) => id.split('-')[0];
const distinct = (values: string[]) => new Set(values).size;
const tally = (values: string[]) =>
  values.reduce<Record<string, number>>(
    (counts, value) => ({ ...counts, [value]: (counts[value] ?? 0) + 1 }),
    {},
  );
/** The same pool as the draw saw it before families counted. */
const unlabelled = (pool: FakeItem[]) =>
  pool.map((one) => ({ ...one, metadata: undefined }));

describe('one challenge asks different families while it can', () => {
  it('gives three families from one Scope, however large one of them is', async () => {
    const pool = [...family('a', 12), ...family('b', 1), ...family('c', 1)];
    for (const matchId of MATCHES) {
      const drawn = await draw(pool, { matchId });
      expect(drawn.map(familyOf).sort()).toEqual(['a', 'b', 'c']);
    }
  });

  it('comes back to a skipped question once every family was asked', async () => {
    const pool = [...family('a', 2), ...family('b', 1)];
    for (const matchId of MATCHES) {
      const drawn = await draw(pool, { matchId });
      expect([...drawn].sort()).toEqual(pool.map((one) => one._id).sort());
      // The one family that repeats does so last.
      expect(distinct(drawn.slice(0, 2).map(familyOf))).toBe(2);
    }
  });

  it('draws exactly as before when there is one family only', async () => {
    const pool = family('a', 8);
    for (const matchId of MATCHES) {
      expect(await draw(pool, { matchId })).toEqual(
        await draw(unlabelled(pool), { matchId }),
      );
    }
  });

  it('takes families that look and play alike for one (owner, 2026-12-31)', async () => {
    const alike = ['battery-level', 'how-far-along', 'how-much-left'];
    const pool = [
      ...alike.flatMap((key) => family(key, 6)),
      ...family('a', 1),
      ...family('b', 1),
    ];
    for (const matchId of MATCHES) {
      const drawn = await draw(pool, { matchId });
      const alikeDrawn = drawn.filter((id) =>
        alike.some((key) => id.includes(key)),
      );
      expect(alikeDrawn).toHaveLength(1);
    }
  });

  it('counts a family across the Scopes, not inside each', async () => {
    const pool = ['s0', 's1', 's2'].flatMap((scopeId) => [
      ...family('a', 6, scopeId),
      ...family('b', 1, scopeId),
      ...family('c', 1, scopeId),
    ]);
    for (const matchId of MATCHES) {
      const drawn = await draw(pool, { matchId });
      expect(distinct(drawn.map(scopeOf))).toBe(3);
      expect(distinct(drawn.map(familyOf))).toBe(3);
    }
  });

  it('never moves a Scope’s turn for the sake of a family', async () => {
    const pool = [
      ...family('a', 4, 's0'),
      ...family('a', 4, 's1'),
      ...family('a', 4, 's2'),
      ...['b', 'c', 'd'].flatMap((key) => family(key, 2, 's3')),
    ];
    for (const matchId of MATCHES) {
      const drawn = await draw(pool, { matchId });
      expect(distinct(drawn.map(scopeOf))).toBe(3);
      expect(drawn.map(scopeOf)).toEqual(
        (await draw(unlabelled(pool), { matchId })).map(scopeOf),
      );
    }
  });

  it('treats an item without a family as a family of its own', async () => {
    const pool = [...family('a', 9), ...family(undefined, 2)];
    for (const matchId of MATCHES) {
      const drawn = await draw(pool, { matchId });
      expect(tally(drawn.map(familyOf))).toEqual({ a: 1, none: 2 });
    }
  });

  it('draws the same questions again for the same Match state', async () => {
    const pool = [...family('a', 5), ...family('b', 3), ...family('c', 2)];
    for (const matchId of MATCHES.slice(0, 10)) {
      expect(await draw(pool, { matchId })).toEqual(
        await draw(pool, { matchId }),
      );
    }
  });
});

describe('family variety never outranks the rules before it', () => {
  it('asks a fresh question of a used family before a reserve one of a new family', async () => {
    const pool = [
      ...family('a', 3),
      ...family('b', 2, 's0', RESERVE),
      ...family('c', 2, 's0', RESERVE),
    ];
    for (const matchId of MATCHES) {
      expect(tally((await draw(pool, { matchId })).map(familyOf))).toEqual({
        a: 3,
      });
    }
  });

  it('keeps one family count from the fresh tier to the reserve one', async () => {
    const pool = [
      ...family('a', 1),
      ...family('a', 9, 's0', RESERVE),
      ...family('b', 1, 's0', RESERVE),
      ...family('c', 1, 's0', RESERVE),
    ];
    for (const matchId of MATCHES) {
      const drawn = await draw(pool, { matchId });
      expect(drawn.map(familyOf).sort()).toEqual(['a', 'b', 'c']);
    }
  });

  it('never brings back a question the account has seen', async () => {
    const seen = [...family('b', 3), ...family('c', 3)];
    const pool = [...family('a', 3), ...seen];
    for (const matchId of MATCHES) {
      const drawn = await draw(pool, {
        matchId,
        seen: seen.map((one) => one._id),
      });
      expect(tally(drawn.map(familyOf))).toEqual({ a: 3 });
    }
  });

  it.each([
    ['with no challenge played yet', undefined],
    ['after another challenge', [['s1-x']]],
  ])(
    'never refuses a launch the plain order could fill, %s',
    async (_, played) => {
      const tags = (...drawTags: string[]) => ({
        mechanicPayload: { drawTags },
      });
      // Taking `b` second for its family blocks both of the last two.
      const pool = [
        ...family('a', 1),
        ...family('a', 1, 's0', tags('1')),
        ...family('a', 1, 's0', tags('2')),
        ...family('b', 1, 's0', tags('1', '2')),
        ...family('x', 1, 's1', tags('1', '2')),
      ];
      const requirements = { ...plain(3), subjectGuard: DRAW_TAG_GUARD };
      const playedChallenges = played && [[pool[4]._id]];
      let playable = 0;
      for (const matchId of MATCHES) {
        const run = (items: FakeItem[]) =>
          draw(items, { matchId, requirements, playedChallenges }).catch(
            () => undefined,
          );
        if (!(await run(unlabelled(pool)))) continue;
        playable += 1;
        expect(await run(pool)).toHaveLength(3);
      }
      expect(playable).toBeGreaterThan(0);
    },
  );
});

describe('the draws inside one challenge share the family count', () => {
  it('counts the preferred voice-mimic question', async () => {
    const pool = [
      ...family('a', 2, 's0', closest('voice-mimic')),
      ...family('a', 9, 's0', closest('numeric-range')),
      ...family('b', 1, 's0', closest('numeric-range')),
      ...family('c', 1, 's0', closest('numeric-range')),
    ];
    for (const matchId of MATCHES) {
      const drawn = await draw(pool, { matchId, requirements: CLOSEST });
      expect(drawn.map(familyOf).sort()).toEqual(['a', 'b', 'c']);
    }
  });

  it('spreads the preferred questions themselves', async () => {
    const voice = closest('voice-mimic');
    const pool = ['s0', 's1', 's2'].flatMap((scopeId) => [
      ...family('a', 6, scopeId, voice),
      ...family('b', 1, scopeId, voice),
      ...family('c', 1, scopeId, voice),
    ]);
    const requirements = {
      ...CLOSEST,
      maxMatchingItems: {
        ...CLOSEST.maxMatchingItems!,
        max: 3,
        preferAtLeast: 3,
      },
    };
    for (const matchId of MATCHES) {
      const drawn = await draw(pool, { matchId, requirements });
      expect(distinct(drawn.map(familyOf))).toBe(3);
    }
  });

  it('counts across the easy, medium and hard stages', async () => {
    const pool = ['easy', 'medium', 'hard'].flatMap((difficulty) => {
      const stage = {
        answerPayload: { mode: ChallengeAnswerMode.ODD_PIECE },
        mechanicPayload: { variant: 'odd-piece', version: 2, difficulty },
      };
      return [
        ...family('a', 6, 's0', stage),
        ...family('b', 1, 's0', stage),
        ...family('c', 1, 's0', stage),
      ];
    });
    for (const matchId of MATCHES) {
      const drawn = await draw(pool, {
        matchId,
        requirements: ODD_PIECE_LAUNCHER_REQUIREMENTS,
      });
      expect(drawn.map(familyOf).sort()).toEqual(['a', 'b', 'c']);
    }
  });
});

describe('القنبلة spreads its families evenly', () => {
  it('shows as many of each family while each still has some', async () => {
    const pool = [
      ...family('a', 40),
      ...['b', 'c', 'd', 'e'].flatMap((key) => family(key, 6)),
    ];
    for (const matchId of MATCHES) {
      const drawn = await draw(pool, { matchId, requirements: BOMB });
      expect(drawn).toHaveLength(30);
      expect(tally(drawn.slice(0, 15).map(familyOf))).toEqual({
        a: 3,
        b: 3,
        c: 3,
        d: 3,
        e: 3,
      });
    }
  });

  it('keeps sound questions one in three, never first', async () => {
    const pool = [
      ...family('clip', 20, 's0', { media: { type: 'audio' } }),
      ...['b', 'c', 'd'].flatMap((key) => family(key, 10)),
    ];
    for (const matchId of MATCHES) {
      const drawn = await draw(pool, { matchId, requirements: BOMB });
      const places = drawn.flatMap((id, place) =>
        familyOf(id) === 'clip' ? [place] : [],
      );
      expect(places.length).toBeGreaterThan(0);
      expect(places.every((place) => place % 3 === 2)).toBe(true);
    }
  });

  it('never shows one subject in two kinds of picture for the sake of a family', async () => {
    const subject = (index: number, subjectPresentation: string) => ({
      answerPayload: {
        mode: ChallengeAnswerMode.MATCH,
        acceptedAnswers: [`حيوان ${index}`],
      },
      mechanicPayload: { subjectPresentation },
    });
    const pool = Array.from({ length: 14 }, (_, index) => [
      ...family(`near${index}`, 1, 's0', subject(index, 'close-up')),
      ...family('full', 1, 's0', subject(index, 'full-photo')),
    ]).flat();
    const answerOf = new Map(
      pool.map((one) => [one._id, JSON.stringify(one.answerPayload)]),
    );
    for (const matchId of MATCHES) {
      const drawn = await draw(pool, { matchId, requirements: BOMB });
      expect(drawn).toHaveLength(14);
      expect(distinct(drawn.map((id) => answerOf.get(id)!))).toBe(14);
    }
  });
});

describe('a mechanic that draws one question a turn', () => {
  const turns = async (pool: FakeItem[], matchId: string, count: number) => {
    const used: string[] = [];
    for (let turnNumber = 1; turnNumber <= count; turnNumber += 1) {
      used.push(
        ...(await draw(pool, {
          matchId,
          used,
          requirements: plain(1),
          scopeTurn: { turnNumber, turnsPerScope: 2 },
        })),
      );
    }
    return used;
  };

  it('remembers the families of the turns before', async () => {
    const pool = [...family('a', 12), ...family('b', 2), ...family('c', 2)];
    for (const matchId of MATCHES) {
      const drawn = await turns(pool, matchId, 6);
      expect(tally(drawn.map(familyOf))).toEqual({ a: 2, b: 2, c: 2 });
    }
  });

  it('keeps the Scope lap and asks a Scope’s fresh question first', async () => {
    const pool = ['s0', 's1'].flatMap((scopeId) => [
      ...family('a', 2, scopeId),
      ...family('b', 2, scopeId, RESERVE),
    ]);
    for (const matchId of MATCHES) {
      const drawn = await turns(pool, matchId, 4);
      expect(drawn.map(scopeOf)).toEqual(
        (await turns(unlabelled(pool), matchId, 4)).map(scopeOf),
      );
      expect(tally(drawn.map(familyOf))).toEqual({ a: 4 });
    }
  });
});
