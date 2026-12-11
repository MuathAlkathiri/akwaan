import { ContentItemRepository } from '../../world-content/persistence/content-item.repository';
import {
  ChallengeAnswerMode,
  WorldChallengeSlotKey,
} from '../../world-content/domain/world-content.constants';
import { MatchChallengeLaunchRequirements } from './challenge-launcher.registry';
import {
  ContentExposureService,
  MatchContentExhaustedError,
} from './content-exposure.service';
import { MatchContentSelector } from './match-content-selection.service';

/**
 * «احتياطي» — reserve questions (owner, 2026-12-11).
 *
 * The rules, in the order the draw applies them:
 * 1. unseen non-reserve questions first;
 * 2. then unseen reserve questions, only for what the first tier cannot fill;
 * 3. then nothing: an account that has seen it all gets the exhaustion outcome,
 *    never a repeat (roadmap §5.5).
 */

const WORLD = 'world-1';
const SCOPES = ['s0', 's1', 's2', 's3'];

interface FakeItem {
  _id: string;
  worldId: string;
  scopeId: string;
  answerPayload: { mode: string };
  isFallback?: boolean;
}

const fresh = (id: string, scopeId: string): FakeItem => ({
  _id: id,
  worldId: WORLD,
  scopeId,
  answerPayload: { mode: ChallengeAnswerMode.MULTIPLE_CHOICE },
});
const reserve = (id: string, scopeId: string): FakeItem => ({
  ...fresh(id, scopeId),
  isFallback: true,
});

const THREE: MatchChallengeLaunchRequirements = {
  contentItemCount: 3,
  requiresPhones: false,
};
const ONE: MatchChallengeLaunchRequirements = {
  contentItemCount: 1,
  requiresPhones: false,
};

function draw(
  items: FakeItem[],
  options: {
    seen?: string[];
    requirements?: MatchChallengeLaunchRequirements;
    matchId?: string;
    scopeTurn?: { turnNumber: number; turnsPerScope: number };
  } = {},
): Promise<string[]> {
  const seen = options.seen ?? [];
  const target = new MatchContentSelector(
    {
      listPlayableForOccurrence: () => Promise.resolve(items),
    } as unknown as ContentItemRepository,
    {
      selectable: (_scope: unknown, ids: string[]) =>
        Promise.resolve(ids.filter((id) => !seen.includes(id))),
    } as unknown as ContentExposureService,
    {
      findByIds: (ids: string[]) =>
        Promise.resolve(ids.map((id) => ({ _id: id, slug: id }))),
    } as never,
  );
  return target.select({
    matchId: options.matchId ?? 'match-1',
    occurrenceIndex: 0,
    worldId: WORLD,
    selectedScopeIds: SCOPES,
    slotKey: WorldChallengeSlotKey.SLOT_1,
    challengeTypeId: 'type-1',
    requirements: options.requirements ?? THREE,
    usedContentItemIds: [],
    exposureScope: {
      ownerAccountId: 'host-account',
      challengeTypeKey: 'read-your-opponent',
      matchId: options.matchId ?? 'match-1',
    },
    now: new Date('2026-12-11T10:00:00.000Z'),
    ...(options.scopeTurn ? { scopeTurn: options.scopeTurn } : {}),
  });
}

/** Two fresh and two reserve questions in every Scope. */
const mixed = () =>
  SCOPES.flatMap((scopeId) => [
    fresh(`${scopeId}-f1`, scopeId),
    fresh(`${scopeId}-f2`, scopeId),
    reserve(`${scopeId}-r1`, scopeId),
    reserve(`${scopeId}-r2`, scopeId),
  ]);
const isReserve = (id: string) => id.includes('-r');

describe('«احتياطي» reserve questions', () => {
  it('never draws a reserve question while fresh ones can fill the challenge', async () => {
    // Many Matches, so the shuffle cannot hide a reserve pick by luck.
    for (let index = 0; index < 40; index += 1) {
      const chosen = await draw(mixed(), { matchId: `match-${index}` });
      expect(chosen).toHaveLength(3);
      expect(chosen.filter(isReserve)).toEqual([]);
    }
  });

  it('still spreads the fresh draw across Scopes', async () => {
    const chosen = await draw(mixed());
    expect(new Set(chosen.map((id) => id.split('-')[0])).size).toBe(3);
  });

  it('tops up from reserve only for the part fresh questions cannot fill', async () => {
    const items = [
      fresh('s0-f1', 's0'),
      reserve('s0-r1', 's0'),
      reserve('s1-r1', 's1'),
      reserve('s2-r1', 's2'),
    ];
    const chosen = await draw(items);
    expect(chosen).toHaveLength(3);
    expect(chosen).toContain('s0-f1');
    expect(chosen.filter(isReserve)).toHaveLength(2);
  });

  it('turns to reserve once this account has seen the fresh ones', async () => {
    const seenFresh = mixed()
      .filter((candidate) => !candidate.isFallback)
      .map((candidate) => candidate._id);
    const chosen = await draw(mixed(), { seen: seenFresh });
    expect(chosen).toHaveLength(3);
    expect(chosen.every(isReserve)).toBe(true);
  });

  it('never repeats a reserve question either', async () => {
    const seen = ['s0-f1', 's0-f2', 's1-f1', 's1-f2', 's2-f1', 's2-f2'];
    const chosen = await draw(mixed(), { seen: [...seen, 's3-r1', 's3-r2'] });
    expect(chosen).toHaveLength(3);
    for (const id of [...seen, 's3-r1', 's3-r2']) {
      expect(chosen).not.toContain(id);
    }
  });

  it('reports exhaustion, not a repeat, once fresh and reserve are both seen', async () => {
    const everything = mixed().map((candidate) => candidate._id);
    const error = await draw(mixed(), { seen: everything.slice(2) }).catch(
      (cause: unknown) => cause,
    );
    expect(error).toBeInstanceOf(MatchContentExhaustedError);
  });

  it('treats an item with no marker as fresh', async () => {
    const items = [
      { ...fresh('old-1', 's0'), isFallback: undefined },
      fresh('s1-f1', 's1'),
      fresh('s2-f1', 's2'),
      reserve('s3-r1', 's3'),
    ];
    const chosen = await draw(items);
    expect(chosen.sort()).toEqual(['old-1', 's1-f1', 's2-f1']);
  });

  describe('one question per turn', () => {
    it("takes the turn's own Scope's reserve before another Scope's fresh question", async () => {
      // Find which Scope turn 1 leads with, then leave it only a reserve item.
      const [lead] = await draw(mixed(), {
        requirements: ONE,
        scopeTurn: { turnNumber: 1, turnsPerScope: 2 },
      });
      const leadScope = lead.split('-')[0];
      const items = mixed().filter(
        (candidate) =>
          candidate.scopeId !== leadScope || candidate.isFallback === true,
      );
      const [chosen] = await draw(items, {
        requirements: ONE,
        scopeTurn: { turnNumber: 1, turnsPerScope: 2 },
      });
      expect(chosen.split('-')[0]).toBe(leadScope);
      expect(isReserve(chosen)).toBe(true);
    });

    it("prefers the turn's Scope's fresh question over its reserve", async () => {
      for (let turnNumber = 1; turnNumber <= 8; turnNumber += 1) {
        const [chosen] = await draw(mixed(), {
          requirements: ONE,
          scopeTurn: { turnNumber, turnsPerScope: 2 },
        });
        expect(isReserve(chosen)).toBe(false);
      }
    });
  });
});
