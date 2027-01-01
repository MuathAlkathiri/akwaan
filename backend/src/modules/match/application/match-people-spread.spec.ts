import { SongSingers } from '../../content-engine/domain/song-singers';
import { ContentItemRepository } from '../../world-content/persistence/content-item.repository';
import {
  ChallengeAnswerMode,
  WorldChallengeSlotKey,
} from '../../world-content/domain/world-content.constants';
import {
  namePeopleBy,
  type DrawPeopleReader,
} from '../persistence/draw-people.reader';
import {
  DRAW_TAG_GUARD,
  type MatchChallengeLaunchRequirements,
} from './challenge-launcher.registry';
import type { ContentExposureService } from './content-exposure.service';
import { MatchContentSelector } from './match-content-selection.service';

/**
 * A match meets one football player or one singer once while it can (owner,
 * 2027-01-01). A preference only: a short stock repeats as few as possible and
 * never leaves a challenge short.
 */

interface FakeItem {
  _id: string;
  worldId: string;
  scopeId: string;
  prompt: { ar: string };
  answerPayload: { mode: string };
  mechanicPayload?: Record<string, unknown>;
  media?: unknown;
  metadata?: { familyKey?: string; entityId?: string };
  isFallback?: boolean;
}

let serial = 0;
const item = (
  scopeId: string,
  name: string,
  overrides: Partial<FakeItem> = {},
): FakeItem => ({
  _id: `${scopeId}|${name}|${(serial += 1)}`,
  worldId: 'world',
  scopeId,
  prompt: { ar: 'سؤال' },
  answerPayload: { mode: ChallengeAnswerMode.MULTIPLE_CHOICE },
  ...overrides,
});
/** One FIFA card of a player; every card has its own hard tag besides. */
const card = (player: string, scopeId = 'fifa', more: Partial<FakeItem> = {}) =>
  item(scopeId, player, {
    mechanicPayload: { drawTags: [`old-card-${player}`] },
    ...more,
  });
/** A clip of these songs; song N is sung by singer N / 10. */
const clip = (tracks: number[], scopeId = 'songs') =>
  item(scopeId, tracks.join('+'), {
    mechanicPayload: { drawTags: tracks.map((id) => `song:${id}`) },
    media: { type: 'audio' },
  });
const singerOf = (track: number) => Math.floor(track / 10);
const LIBRARY = Array.from({ length: 400 }, (_, trackId) => ({
  trackId,
  artistId: 900_000 + singerOf(trackId),
  singerAr: `مغني ${singerOf(trackId)}`,
  singerLatin: `Singer ${singerOf(trackId)}`,
}));
const name = namePeopleBy(new SongSingers(LIBRARY), new Map([['77', 'messi']]));

interface Options {
  requirements?: Partial<MatchChallengeLaunchRequirements>;
  count?: number;
  matchId?: string;
  slotKey?: WorldChallengeSlotKey;
  seen?: string[];
  used?: string[];
  played?: FakeItem[];
  scopeTurn?: { turnNumber: number; turnsPerScope: number };
  /** The draw as it was before people counted. */
  before?: boolean;
}

function draw(pool: FakeItem[], options: Options = {}): Promise<string[]> {
  const played = options.played ?? [];
  const matchId = options.matchId ?? 'match-1';
  return new MatchContentSelector(
    {
      listPlayableForOccurrence: () => Promise.resolve(pool),
      findByIds: (ids: string[]) =>
        Promise.resolve(
          [...pool, ...played].filter((one) => ids.includes(one._id)),
        ),
    } as unknown as ContentItemRepository,
    {
      selectable: (_scope: unknown, ids: string[]) =>
        Promise.resolve(ids.filter((id) => !options.seen?.includes(id))),
    } as unknown as ContentExposureService,
    {
      findByIds: (ids: string[]) =>
        Promise.resolve(ids.map((id) => ({ _id: id, slug: id }))),
    } as never,
    undefined,
    { namer: () => Promise.resolve(name) } as unknown as DrawPeopleReader,
  ).select({
    matchId,
    occurrenceIndex: 0,
    worldId: 'world',
    selectedScopeIds: [...new Set(pool.map((one) => one.scopeId))],
    slotKey: options.slotKey ?? WorldChallengeSlotKey.SLOT_1,
    challengeTypeId: 'type',
    requirements: {
      contentItemCount: options.count ?? 3,
      requiresPhones: true,
      ...options.requirements,
    },
    usedContentItemIds: options.used ?? [],
    exposureScope: { ownerAccountId: 'host', challengeTypeKey: 'key', matchId },
    ...(options.before
      ? {}
      : { matchContentItemIds: played.map((one) => one._id) }),
    ...(options.scopeTurn ? { scopeTurn: options.scopeTurn } : {}),
  });
}

const MATCHES = Array.from({ length: 40 }, (_, index) => `match-${index}`);
const nameOf = (id: string) => id.split('|')[1];
const scopeOf = (id: string) => id.split('|')[0];
const singersIn = (ids: string[]) =>
  ids.flatMap((id) => nameOf(id).split('+').map(Number).map(singerOf));
const repeats = (values: unknown[]) => values.length - new Set(values).size;

describe('a match meets each person once while it can', () => {
  it('shows different players inside one challenge', async () => {
    const pool = ['messi', 'messi', 'messi', 'messi', 'neymar', 'xavi'].map(
      (player) => card(player),
    );
    for (const matchId of MATCHES)
      expect(repeats((await draw(pool, { matchId })).map(nameOf))).toBe(0);
  });

  it('leaves out whom another challenge or World already showed', async () => {
    const pool = ['messi', 'messi', 'neymar', 'xavi', 'kaka'].map((player) =>
      card(player),
    );
    for (const matchId of MATCHES) {
      const drawn = await draw(pool, {
        matchId,
        played: [card('messi', 'another-scope')],
      });
      expect(drawn.map(nameOf)).not.toContain('messi');
      expect(drawn).toHaveLength(3);
    }
  });

  it('shares nobody across a whole match with stock enough', async () => {
    const players = Array.from({ length: 12 }, (_, index) => `p${index}`);
    const bank = players.flatMap((player) => [
      card(player),
      card(player),
      card(player),
    ]);
    for (const matchId of MATCHES) {
      const played: FakeItem[] = [];
      for (const slotKey of [
        WorldChallengeSlotKey.SLOT_1,
        WorldChallengeSlotKey.SLOT_2,
        WorldChallengeSlotKey.SLOT_3,
        WorldChallengeSlotKey.SLOT_4,
      ]) {
        const used = played.map((one) => one._id);
        const ids = await draw(bank, { matchId, slotKey, played, used });
        played.push(...bank.filter((one) => ids.includes(one._id)));
      }
      expect(played).toHaveLength(12);
      expect(repeats(played.map((one) => nameOf(one._id)))).toBe(0);
    }
  });

  it('fills the challenge from a thin stock, repeating as few as it can', async () => {
    const pool = [card('messi'), card('messi'), card('messi'), card('xavi')];
    for (const matchId of MATCHES) {
      const drawn = await draw(pool, { matchId, played: [card('messi')] });
      expect(drawn).toHaveLength(3);
      expect(drawn.map(nameOf)).toContain('xavi');
    }
    const one = [card('messi'), card('messi'), card('messi')];
    expect(await draw(one, { played: [card('messi')] })).toHaveLength(3);
  });

  it('never gives up a question for it under the hard tag guard', async () => {
    // The guard lets one card of a player into القنبلة whatever is preferred.
    const pool = [
      ...['a', 'b', 'c', 'd'].map((player) => card(player)),
      ...['a', 'b', 'c', 'd'].map((player) => card(player)),
    ];
    const requirements = { subjectGuard: DRAW_TAG_GUARD };
    for (const matchId of MATCHES) {
      const options = { matchId, requirements, count: 4 };
      const played = ['a', 'b', 'c', 'd'].map((player) => card(player, 'x'));
      expect(await draw(pool, { ...options, played })).toHaveLength(4);
    }
  });

  it('never shows a seen question to avoid a repeat', async () => {
    const fresh = [card('messi'), card('messi'), card('messi')];
    const seen = [card('xavi'), card('neymar')];
    const drawn = await draw([...fresh, ...seen], {
      seen: seen.map((one) => one._id),
    });
    expect(drawn.sort()).toEqual(fresh.map((one) => one._id).sort());
  });

  it('keeps «احتياطي» last even so', async () => {
    const fresh = [card('messi'), card('messi'), card('messi')];
    const reserve = card('xavi', 'fifa', { isFallback: true });
    expect(await draw([...fresh, reserve])).not.toContain(reserve._id);
  });

  it('prefers whom the account met less before', async () => {
    const seen = [card('messi'), card('messi'), card('xavi')];
    const pool = [card('messi'), card('xavi'), card('neymar'), ...seen];
    for (const matchId of MATCHES) {
      const options = { matchId, seen: seen.map((one) => one._id) };
      expect((await draw(pool, { ...options, count: 1 })).map(nameOf)).toEqual([
        'neymar',
      ]);
      expect((await draw(pool, { ...options, count: 2 })).map(nameOf)).toEqual([
        'neymar',
        'xavi',
      ]);
    }
  });

  it('knows one player behind an FC card and an old card', async () => {
    const fc = item('fifa', 'fc-messi', {
      metadata: { entityId: 'composed:fc:stats:fc27:77' },
    });
    for (const matchId of MATCHES)
      expect(
        await draw([fc, card('xavi')], {
          matchId,
          count: 1,
          played: [card('messi')],
        }),
      ).not.toContain(fc._id);
  });
});

describe('singers', () => {
  it('counts every voice of a clip, in any song of theirs', async () => {
    // Twelve singers with two songs each, and clips that share some of them.
    const pool = [
      clip([10, 20, 30, 40]),
      clip([11, 50, 60, 70]),
      clip([51, 61, 71, 80]),
      clip([90, 100, 110, 120]),
    ];
    for (const matchId of MATCHES) {
      const drawn = await draw(pool, { matchId, count: 3 });
      expect(repeats(singersIn(drawn))).toBe(0);
    }
  });

  it('does not count a singer a question only writes about', async () => {
    const text = (track: number) =>
      item('songs', String(track), {
        mechanicPayload: { drawTags: [`song:${track}`] },
      });
    const pool = [text(10), text(11), text(20), text(30)];
    for (const matchId of MATCHES)
      expect(await draw(pool, { matchId })).toEqual(
        await draw(pool, { matchId, before: true }),
      );
  });

  it('keeps the turn on its own Scope', async () => {
    const pool = [
      ...[10, 11, 12].map((track) => clip([track], 's0')),
      ...[20, 21, 22].map((track) => clip([track], 's1')),
    ];
    for (const matchId of MATCHES)
      for (const turnNumber of [1, 3]) {
        const options = {
          matchId,
          count: 1,
          scopeTurn: { turnNumber, turnsPerScope: 2 },
        };
        const [before] = await draw(pool, { ...options, before: true });
        const [after] = await draw(pool, {
          ...options,
          played: [clip([13], 'x'), clip([23], 'x')],
        });
        expect(scopeOf(after)).toBe(scopeOf(before));
      }
  });
});

describe('what it leaves alone', () => {
  it('draws old items without anybody exactly as before', async () => {
    const pool = ['s0', 's1', 's2'].flatMap((scopeId) =>
      Array.from({ length: 6 }, () => item(scopeId, 'plain')),
    );
    for (const matchId of MATCHES)
      expect(
        await draw(pool, { matchId, count: 7, played: [card('messi')] }),
      ).toEqual(await draw(pool, { matchId, count: 7, before: true }));
  });

  it('draws the same questions for a retried launch', async () => {
    const pool = Array.from({ length: 30 }, (_, index) =>
      clip([10 + index, 150 + ((index * 7) % 90), 250 + ((index * 13) % 90)]),
    );
    for (const matchId of MATCHES) {
      const options = { matchId, count: 6, played: [clip([10])] };
      expect(await draw(pool, options)).toEqual(await draw(pool, options));
    }
  });

  it('spreads people over the stages of a staged challenge too', async () => {
    const staged = (player: string, comboStage: number) =>
      card(player, 'fifa', {
        mechanicPayload: { drawTags: [`old-card-${player}`], comboStage },
      });
    const pool = [
      ...['a', 'b', 'c'].map((player) => staged(player, 1)),
      ...['a', 'b', 'c'].map((player) => staged(player, 2)),
      ...['a', 'b', 'c'].map((player) => staged(player, 3)),
    ];
    for (const matchId of MATCHES) {
      const drawn = await draw(pool, {
        matchId,
        requirements: {
          selectionStrata: {
            strata: [1, 2, 3],
            perStratum: 1,
            stratumOf: (one) => one.comboStage,
          },
        },
      });
      expect(repeats(drawn.map(nameOf))).toBe(0);
    }
  });
});
