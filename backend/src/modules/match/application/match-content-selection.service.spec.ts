import { ContentItemRepository } from '../../world-content/persistence/content-item.repository';
import {
  ChallengeAnswerMode,
  ContentItemStatus,
  WorldChallengeSlotKey,
} from '../../world-content/domain/world-content.constants';
import { MatchChallengeLaunchRequirements } from './challenge-launcher.registry';
import {
  mixMatchingItems,
  MatchContentSelector,
  toMatchSelectable,
} from './match-content-selection.service';
import { ConfigService } from '@nestjs/config';
import { LaTahriqhaChallengeLauncher } from './la-tahriqha-challenge.launcher';
import { MatchDomainError } from '../domain/match.errors';
import {
  ContentExposureService,
  MatchContentExhaustedError,
} from './content-exposure.service';
import { isMovingXoPlayableItem } from './moving-xo-content.policy';
import { ODD_PIECE_LAUNCHER_REQUIREMENTS } from './odd-piece-challenge.launcher';
import { ClosestChallengeLauncher } from './closest-challenge.launcher';
import { CLOSEST_VOICE_MIMIC_MAX_PER_CHALLENGE } from '../../world-content/domain/world-content.types';
import { BombChallengeLauncher } from './bomb-challenge.launcher';
import { RyoChallengeLauncher } from './ryo-challenge.launcher';
import { TravelCallChallengeLauncher } from './travel-call-challenge.launcher';

const ANIME = 'world-anime';
const MATCH_ID = 'match-1';
const RYO_TYPE = 'type-ryo';

interface FakeItem {
  _id: string;
  worldId: string;
  scopeId: string;
  answerPayload: { mode: string; acceptedAnswers?: string[] };
  prompt?: { ar?: string };
  mechanicPayload?: Record<string, unknown>;
  isFallback?: boolean;
}

const item = (
  id: string,
  scopeId: string,
  overrides: Partial<FakeItem> = {},
): FakeItem => ({
  _id: id,
  worldId: ANIME,
  scopeId,
  // Every real item carries a prompt; القنبلة refuses to draw one without.
  prompt: { ar: `سؤال ${id}` },
  answerPayload: { mode: ChallengeAnswerMode.MULTIPLE_CHOICE },
  ...overrides,
});

/**
 * Behaves like the real query: only ready items of this World, in these Scopes,
 * compatible with this mechanic, ever reach the selector.
 */
function selector(items: FakeItem[]) {
  const queries: Array<{
    worldId: string;
    scopeIds: string[];
    challengeTypeId: string;
  }> = [];
  const repository = {
    listPlayableForOccurrence: (query: {
      worldId: string;
      scopeIds: string[];
      challengeTypeId: string;
    }) => {
      queries.push(query);
      return Promise.resolve(
        items.filter(
          (candidate) =>
            candidate.worldId === query.worldId &&
            query.scopeIds.includes(candidate.scopeId),
        ),
      );
    },
  } as unknown as ContentItemRepository;
  // No account history in these tests: exposure is covered by its own suites, and
  // a pass-through keeps every assertion here about the draw itself.
  return {
    selector: new MatchContentSelector(
      repository,
      {
        selectable: (_scope: unknown, ids: string[]) => Promise.resolve(ids),
        reserve: (_scope: unknown, ids: string[]) =>
          Promise.resolve({ claimed: ids, lost: [] }),
        recordPresented: () => Promise.resolve(0),
        releaseUnseen: () => Promise.resolve(0),
      } as unknown as ContentExposureService,
      {
        findByIds: (ids: string[]) =>
          Promise.resolve(ids.map((id) => ({ _id: id, slug: id }))),
      } as never,
    ),
    queries,
  };
}

const RYO_REQUIREMENTS: MatchChallengeLaunchRequirements = {
  contentItemCount: 3,
  requiresPhones: true,
  isPlayableItem: (candidate) =>
    candidate.answerMode === ChallengeAnswerMode.MULTIPLE_CHOICE ||
    candidate.answerMode === ChallengeAnswerMode.CLOSEST,
};

const BOMB_REQUIREMENTS: MatchChallengeLaunchRequirements = {
  contentItemCount: 10,
  requiresPhones: true,
  isPlayableItem: (candidate) =>
    candidate.answerMode === ChallengeAnswerMode.MATCH,
};

const POOL_0 = ['s0', 's1', 's2', 's3'];
const POOL_2 = ['s4', 's5', 's6', 's7'];

/** Two items in each of eight Scopes: four for occurrence 0, four for occurrence 2. */
const library = () =>
  [...POOL_0, ...POOL_2].flatMap((scopeId) => [
    item(`${scopeId}-a`, scopeId),
    item(`${scopeId}-b`, scopeId),
  ]);

const select = (
  items: FakeItem[],
  overrides: {
    occurrenceIndex?: number;
    selectedScopeIds?: string[];
    slotKey?: WorldChallengeSlotKey;
    requirements?: MatchChallengeLaunchRequirements;
    usedContentItemIds?: string[];
    matchId?: string;
    scopeTurn?: { turnNumber: number; turnsPerScope: number };
  } = {},
) => {
  const context = selector(items);
  return {
    ...context,
    result: context.selector.select({
      matchId: overrides.matchId ?? MATCH_ID,
      occurrenceIndex: overrides.occurrenceIndex ?? 0,
      worldId: ANIME,
      selectedScopeIds: overrides.selectedScopeIds ?? POOL_0,
      slotKey: overrides.slotKey ?? WorldChallengeSlotKey.SLOT_2,
      challengeTypeId: RYO_TYPE,
      requirements: overrides.requirements ?? RYO_REQUIREMENTS,
      usedContentItemIds: overrides.usedContentItemIds ?? [],
      ...(overrides.scopeTurn ? { scopeTurn: overrides.scopeTurn } : {}),
    }),
  };
};

describe('MatchContentSelector', () => {
  it('draws exactly the count the mechanic declares', async () => {
    for (const contentItemCount of [1, 2, 3]) {
      const { result } = select(library(), {
        requirements: { ...RYO_REQUIREMENTS, contentItemCount },
      });
      const selected = await result;
      expect(selected).toHaveLength(contentItemCount);
      expect(new Set(selected).size).toBe(contentItemCount);
    }
  });

  it('asks World Content only for this occurrence World, Scopes and mechanic', async () => {
    const { queries, result } = select(library(), {
      occurrenceIndex: 2,
      selectedScopeIds: POOL_2,
    });
    await result;

    expect(queries).toEqual([
      { worldId: ANIME, scopeIds: POOL_2, challengeTypeId: RYO_TYPE },
    ]);
  });

  it('draws only from the occurrence Scope pool it was given', async () => {
    const selected = await select(library(), {
      occurrenceIndex: 2,
      selectedScopeIds: POOL_2,
    }).result;

    expect(selected).toHaveLength(3);
    for (const id of selected) {
      expect(POOL_2.some((scopeId) => id.startsWith(scopeId))).toBe(true);
      expect(POOL_0.some((scopeId) => id.startsWith(scopeId))).toBe(false);
    }
  });

  /** The case a repeated World must survive: same worldId, different pools. */
  it('keeps two occurrences of one World on their own pools', async () => {
    const first = await select(library(), {
      occurrenceIndex: 0,
      selectedScopeIds: POOL_0,
    }).result;
    const repeated = await select(library(), {
      occurrenceIndex: 2,
      selectedScopeIds: POOL_2,
    }).result;

    expect(first.some((id) => repeated.includes(id))).toBe(false);
    expect(first.every((id) => POOL_0.some((s) => id.startsWith(s)))).toBe(
      true,
    );
    expect(repeated.every((id) => POOL_2.some((s) => id.startsWith(s)))).toBe(
      true,
    );
  });

  it('spreads the draw across different Scopes rather than draining one', async () => {
    const selected = await select(library()).result;
    const scopes = selected.map((id) => id.split('-')[0]);

    expect(new Set(scopes).size).toBe(3);
  });

  describe('Bomb balanced Scope interleaving', () => {
    const bombItem = (scopeId: string, copy: number) =>
      item(`${scopeId}:${copy}`, scopeId, {
        answerPayload: { mode: ChallengeAnswerMode.MATCH },
      });
    const bombLibrary = (scopeIds: string[], copies: number) =>
      scopeIds.flatMap((scopeId) =>
        Array.from({ length: copies }, (_, copy) => bombItem(scopeId, copy)),
      );
    const scopesOf = (ids: string[]) => ids.map((id) => id.split(':')[0]);

    it('interleaves ten items across four usable selected Scopes', async () => {
      const scopes = ['naruto', 'demon-slayer', 'jujutsu-kaisen', 'bleach'];
      const selected = await select(bombLibrary(scopes, 4), {
        selectedScopeIds: scopes,
        requirements: BOMB_REQUIREMENTS,
      }).result;
      const sequence = scopesOf(selected);
      const counts = scopes.map(
        (scopeId) => sequence.filter((value) => value === scopeId).length,
      );

      expect(new Set(selected).size).toBe(10);
      expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1);
      expect(
        sequence
          .slice(1)
          .every((scopeId, index) => scopeId !== sequence[index]),
      ).toBe(true);
    });

    it('uses remaining Scopes safely after one is exhausted', async () => {
      const scopes = ['scope-a', 'scope-b', 'scope-c'];
      const selected = await select(
        [bombItem('scope-a', 0), ...bombLibrary(scopes.slice(1), 6)],
        { selectedScopeIds: scopes, requirements: BOMB_REQUIREMENTS },
      ).result;
      const sequence = scopesOf(selected);

      expect(sequence.filter((scopeId) => scopeId === 'scope-a')).toHaveLength(
        1,
      );
      expect(new Set(selected).size).toBe(10);
    });

    it('allows repetition when only one selected Scope is usable', async () => {
      const selected = await select(bombLibrary(['naruto'], 10), {
        selectedScopeIds: ['naruto'],
        requirements: BOMB_REQUIREMENTS,
      }).result;

      expect(scopesOf(selected)).toEqual(Array(10).fill('naruto'));
      expect(new Set(selected).size).toBe(10);
    });

    it('never borrows an unselected Scope or an item failing Bomb eligibility', async () => {
      const selectedScopes = ['naruto', 'bleach'];
      const invalid = Array.from({ length: 10 }, (_, copy) =>
        item(`naruto-invalid:${copy}`, 'naruto', {
          answerPayload: { mode: ChallengeAnswerMode.MULTIPLE_CHOICE },
        }),
      );
      const selected = await select(
        [
          ...bombLibrary(selectedScopes, 5),
          ...bombLibrary(['unselected'], 10),
          ...invalid,
        ],
        { selectedScopeIds: selectedScopes, requirements: BOMB_REQUIREMENTS },
      ).result;

      expect(
        scopesOf(selected).every((scope) => selectedScopes.includes(scope)),
      ).toBe(true);
      expect(selected.some((id) => id.includes('invalid'))).toBe(false);
    });
  });

  it('never replays content this occurrence already used', async () => {
    const items = library().filter((candidate) =>
      ['s0', 's1'].includes(candidate.scopeId),
    );
    const used = ['s0-a', 's1-a'];
    const selected = await select(items, {
      selectedScopeIds: POOL_0,
      usedContentItemIds: used,
      requirements: { ...RYO_REQUIREMENTS, contentItemCount: 2 },
    }).result;

    expect(selected.sort()).toEqual(['s0-b', 's1-b']);
    expect(selected.some((id) => used.includes(id))).toBe(false);
  });

  it('refuses an item the mechanic itself would refuse', async () => {
    const items = [
      // Compatible and ready, but not machine-checkable, so RYO cannot play it.
      ...POOL_0.map((scopeId) =>
        item(`${scopeId}-open`, scopeId, {
          answerPayload: { mode: ChallengeAnswerMode.MATCH },
        }),
      ),
      item('s0-ok', 's0'),
      item('s1-ok', 's1'),
      item('s2-ok', 's2'),
    ];
    const selected = await select(items).result;

    expect(selected.sort()).toEqual(['s0-ok', 's1-ok', 's2-ok']);
  });

  it('honours a payload contract beyond the answer mode', async () => {
    const requirements: MatchChallengeLaunchRequirements = {
      contentItemCount: 1,
      requiresPhones: true,
      isPlayableItem: (candidate) =>
        candidate.mechanicVariant === 'poison-deck' &&
        candidate.authorSafetyConfirmation === true,
    };
    const items = [
      item('wrong-variant', 's0', {
        mechanicPayload: { variant: 'other', authorSafetyConfirmation: true },
      }),
      item('unconfirmed', 's1', {
        mechanicPayload: {
          variant: 'poison-deck',
          authorSafetyConfirmation: false,
        },
      }),
      item('usable', 's2', {
        mechanicPayload: {
          variant: 'poison-deck',
          authorSafetyConfirmation: true,
        },
      }),
    ];

    expect(await select(items, { requirements }).result).toEqual(['usable']);
  });

  describe('Odd Piece V2 selection', () => {
    const oddPiece = (
      id: string,
      scopeId: string,
      version?: number,
      difficulty?: 'easy' | 'medium' | 'hard',
    ): FakeItem =>
      item(id, scopeId, {
        answerPayload: { mode: ChallengeAnswerMode.ODD_PIECE },
        mechanicPayload: {
          variant: 'odd-piece',
          ...(version === undefined ? {} : { version }),
          ...(difficulty ? { difficulty } : {}),
        },
      });

    it('draws one V2 hotspot puzzle per difficulty (easy, medium, hard) and ignores legacy/V1 puzzles', async () => {
      const items = [
        oddPiece('legacy', 's0'),
        oddPiece('v1', 's1', 1),
        oddPiece('v1-b', 's2', 1),
        oddPiece('v2-easy', 's0', 2, 'easy'),
        oddPiece('v2-medium', 's1', 2, 'medium'),
        oddPiece('v2-hard', 's3', 2, 'hard'),
      ];

      const selected = await select(items, {
        requirements: ODD_PIECE_LAUNCHER_REQUIREMENTS,
      }).result;

      expect(selected).toEqual(['v2-easy', 'v2-medium', 'v2-hard']);
    });

    it('refuses to launch when only legacy/V1 puzzles exist or a V2 difficulty stratum is missing', async () => {
      const legacyOnly = [oddPiece('legacy', 's0'), oddPiece('v1', 's1', 1)];
      await expect(
        select(legacyOnly, { requirements: ODD_PIECE_LAUNCHER_REQUIREMENTS })
          .result,
      ).rejects.toThrow();

      const missingStrata = POOL_0.map((scopeId) =>
        oddPiece(`${scopeId}-v2`, scopeId, 2, 'easy'),
      );
      await expect(
        select(missingStrata, { requirements: ODD_PIECE_LAUNCHER_REQUIREMENTS })
          .result,
      ).rejects.toThrow();
    });
  });

  /**
   * المرحلة and Moving XO draw one question per turn. Product decision
   * 2026-12-04, after a playtest that served six Resident Evil questions in a
   * row: the Scope changes every two turns — one turn per team, so both teams
   * meet the same Scope — and the Scopes take turns before any repeats.
   */
  describe('one-at-a-time draws rotate Scopes every two turns', () => {
    const ONE: MatchChallengeLaunchRequirements = {
      ...RYO_REQUIREMENTS,
      contentItemCount: 1,
    };
    const deep = () =>
      POOL_0.flatMap((scopeId) =>
        Array.from({ length: 5 }, (_, copy) =>
          item(`${scopeId}-${copy}`, scopeId),
        ),
      );
    const scopeOf = (id: string) => id.split('-')[0];
    const play = async (
      items: FakeItem[],
      turns: number,
      used: string[] = [],
    ) => {
      const drawn: string[] = [];
      for (let turnNumber = 1; turnNumber <= turns; turnNumber += 1) {
        const [chosen] = await select(items, {
          requirements: ONE,
          usedContentItemIds: [...used, ...drawn],
          scopeTurn: { turnNumber, turnsPerScope: 2 },
        }).result;
        drawn.push(chosen);
      }
      return drawn;
    };

    it('keeps each pair of turns on one Scope and moves on after it', async () => {
      const scopes = (await play(deep(), 8)).map(scopeOf);

      for (let pair = 0; pair < 4; pair += 1) {
        expect(scopes[pair * 2]).toBe(scopes[pair * 2 + 1]);
      }
      // Four pairs, four different Scopes: every Scope before any repeats.
      expect(new Set([0, 2, 4, 6].map((index) => scopes[index])).size).toBe(4);
    });

    it('starts the second lap in the same Scope order', async () => {
      const scopes = (await play(deep(), 16)).map(scopeOf);

      expect(scopes.slice(8)).toEqual(scopes.slice(0, 8));
    });

    it("falls to the next Scope when the turn's Scope has nothing left", async () => {
      const [first] = await play(deep(), 1);
      const emptied = deep()
        .filter((candidate) => candidate.scopeId === scopeOf(first))
        .map((candidate) => candidate._id);
      const scopes = (await play(deep(), 2, emptied)).map(scopeOf);

      expect(scopes[0]).not.toBe(scopeOf(first));
      // Both turns of the pair still share whatever Scope stood in.
      expect(scopes[1]).toBe(scopes[0]);
    });

    it('re-picks the same item when a turn is drawn again', async () => {
      const draw = () =>
        select(deep(), {
          requirements: ONE,
          scopeTurn: { turnNumber: 3, turnsPerScope: 2 },
        }).result;

      expect(await draw()).toEqual(await draw());
    });
  });

  describe('determinism', () => {
    it('draws the same set for the same Match and position', async () => {
      const first = await select(library()).result;
      const again = await select(library()).result;

      expect(again).toEqual(first);
    });

    it('draws a different set for a different position of the same Match', async () => {
      const slotTwo = await select(library()).result;
      const slotThree = await select(library(), {
        slotKey: WorldChallengeSlotKey.SLOT_3,
      }).result;

      // Not a guarantee of disjointness, but the two positions must not be
      // pinned to the same draw.
      expect(slotThree).not.toEqual(slotTwo);
    });

    it('draws a different set for a different Match at the same position', async () => {
      const one = await select(library()).result;
      const other = await select(library(), { matchId: 'match-2' }).result;

      expect(other).not.toEqual(one);
    });
  });

  describe('insufficient content', () => {
    const expectRefusal = async (
      items: FakeItem[],
      overrides: Parameters<typeof select>[1] = {},
    ) => {
      await expect(select(items, overrides).result).rejects.toMatchObject({
        response: { code: 'MATCH_INSUFFICIENT_PLAYABLE_CONTENT' },
      });
    };

    it('refuses rather than launching with too little content', async () => {
      await expectRefusal([item('s0-a', 's0'), item('s1-a', 's1')]);
    });

    it('counts only items this occurrence can still play', async () => {
      const items = [
        item('s0-a', 's0'),
        item('s1-a', 's1'),
        item('s2-a', 's2'),
      ];
      // Enough on paper, but one is already played.
      await expectRefusal(items, { usedContentItemIds: ['s2-a'] });
      await expect(select(items).result).resolves.toHaveLength(3);
    });

    it('names the occurrence that ran short', async () => {
      await expect(
        select([item('s4-a', 's4')], {
          occurrenceIndex: 2,
          selectedScopeIds: POOL_2,
        }).result,
      ).rejects.toMatchObject({
        response: {
          message: expect.stringContaining('occurrence 2'),
        },
      });
    });
  });

  describe('selectionStrata', () => {
    const STAGE_SCOPES = ['s0', 's1', 's2', 's3'];

    const stagedItem = (id: string, scopeId: string, stage: number) =>
      item(id, scopeId, {
        answerPayload: { mode: ChallengeAnswerMode.MATCH },
        mechanicPayload: { comboStage: stage },
      });

    const stagedLibrary = (copies = 3) =>
      STAGE_SCOPES.flatMap((scopeId) =>
        [1, 2, 3, 4].flatMap((stage) =>
          Array.from({ length: copies }, (_, copy) =>
            stagedItem(`${scopeId}-${stage}-${copy}`, scopeId, stage),
          ),
        ),
      );

    const STRATA_REQUIREMENTS: MatchChallengeLaunchRequirements = {
      contentItemCount: 8,
      requiresPhones: true,
      isPlayableItem: (candidate) =>
        candidate.answerMode === ChallengeAnswerMode.MATCH,
      selectionStrata: {
        stratumOf: (candidate) => candidate.comboStage,
        strata: [1, 2, 3, 4],
        perStratum: 2,
      },
    };

    const selectStrata = (
      items: FakeItem[],
      overrides: {
        occurrenceIndex?: number;
        selectedScopeIds?: string[];
        slotKey?: WorldChallengeSlotKey;
        matchId?: string;
        usedContentItemIds?: string[];
        requirements?: MatchChallengeLaunchRequirements;
      } = {},
    ) =>
      select(items, {
        selectedScopeIds: STAGE_SCOPES,
        requirements: STRATA_REQUIREMENTS,
        ...overrides,
      });

    it('returns exactly the requested count from each stratum', async () => {
      const { result } = selectStrata(stagedLibrary());
      const selected = await result;

      expect(selected).toHaveLength(8);
      const byStage = new Map<number, string[]>();
      for (const id of selected) {
        const stage = Number(id.split('-')[1]);
        byStage.set(stage, [...(byStage.get(stage) ?? []), id]);
      }
      for (const stage of [1, 2, 3, 4]) {
        expect(byStage.get(stage)).toHaveLength(2);
      }
    });

    it('is deterministic for the same seed, input and strata definition', async () => {
      const first = await selectStrata(stagedLibrary()).result;
      const again = await selectStrata(stagedLibrary()).result;

      expect(again).toEqual(first);
    });

    it('spreads across Scopes within each stratum when enough exist', async () => {
      const selected = await selectStrata(stagedLibrary()).result;

      for (const stage of [1, 2, 3, 4]) {
        const atStage = selected.filter(
          (id) => Number(id.split('-')[1]) === stage,
        );
        const scopes = atStage.map((id) => id.split('-')[0]);
        expect(new Set(scopes).size).toBe(atStage.length);
      }
    });

    it('fails cleanly when a stratum lacks enough items, without borrowing', async () => {
      const items = stagedLibrary().filter(
        (candidate) => !/\-4\-/.test(candidate._id),
      );
      await expect(selectStrata(items).result).rejects.toMatchObject({
        response: { code: 'MATCH_INSUFFICIENT_PLAYABLE_CONTENT' },
      });
      const pool2 = STAGE_SCOPES.slice(0, 2);
      const shortItems = [
        ...pool2.flatMap((scopeId) =>
          [1, 2, 3].flatMap((stage) =>
            Array.from({ length: 3 }, (_, copy) =>
              stagedItem(`${scopeId}-${stage}-${copy}`, scopeId, stage),
            ),
          ),
        ),
        stagedItem('s0-4-0', 's0', 4),
      ];
      await expect(
        selectStrata(shortItems, { selectedScopeIds: pool2 }).result,
      ).rejects.toMatchObject({
        response: { code: 'MATCH_INSUFFICIENT_PLAYABLE_CONTENT' },
      });
    });

    it('names the starved stratum in the shortage error', async () => {
      const items = stagedLibrary().filter(
        (candidate) => !/\-4\-/.test(candidate._id),
      );
      await expect(selectStrata(items).result).rejects.toMatchObject({
        response: {
          message: expect.stringContaining('stage 4'),
        },
      });
    });

    it('never selects the same item twice across strata', async () => {
      const selected = await selectStrata(stagedLibrary()).result;

      expect(new Set(selected).size).toBe(selected.length);
    });

    describe('backward compatibility — non-stratified path is unchanged', () => {
      it('ignores comboStage and draws the declared count when selectionStrata is absent', async () => {
        const nonStratified: MatchChallengeLaunchRequirements = {
          contentItemCount: 3,
          requiresPhones: true,
          isPlayableItem: (candidate) =>
            candidate.answerMode === ChallengeAnswerMode.MATCH,
        };
        const items = stagedLibrary();
        const selected = await select(items, {
          selectedScopeIds: STAGE_SCOPES,
          requirements: nonStratified,
        }).result;

        expect(selected).toHaveLength(3);
        expect(new Set(selected).size).toBe(3);
        for (const id of selected) {
          expect(STAGE_SCOPES.some((s) => id.startsWith(s))).toBe(true);
        }
      });

      it('produces the same result as before selectionStrata existed for identical input', async () => {
        const nonStratified: MatchChallengeLaunchRequirements = {
          contentItemCount: 3,
          requiresPhones: true,
          isPlayableItem: (candidate) =>
            candidate.answerMode === ChallengeAnswerMode.MATCH,
        };
        const items = STAGE_SCOPES.flatMap((scopeId) => [
          stagedItem(`${scopeId}-1-0`, scopeId, 1),
          stagedItem(`${scopeId}-2-0`, scopeId, 2),
        ]);
        const withStageFields = await select(items, {
          selectedScopeIds: STAGE_SCOPES,
          requirements: nonStratified,
        }).result;
        const withoutStageFields = await select(
          items.map((entry) => ({
            ...entry,
            mechanicPayload: undefined,
          })),
          {
            selectedScopeIds: STAGE_SCOPES,
            requirements: nonStratified,
          },
        ).result;

        expect(withStageFields).toEqual(withoutStageFields);
      });
    });
  });
});

describe('content already seen by the account', () => {
  const SIX = Array.from({ length: 6 }, (_, index) =>
    item(`i${index + 1}`, 'scope-1'),
  );

  /** The same fake repository, with a ledger that reports `seen` as spent. */
  const withHistory = (items: FakeItem[], seen: string[]) => {
    const repository = {
      listPlayableForOccurrence: () => Promise.resolve(items),
    } as unknown as ContentItemRepository;
    return new MatchContentSelector(
      repository,
      {
        selectable: (_scope: unknown, ids: string[]) =>
          Promise.resolve(ids.filter((id) => !seen.includes(id))),
      } as unknown as ContentExposureService,
      { findByIds: () => Promise.resolve([]) } as never,
    );
  };

  const draw = (target: MatchContentSelector) =>
    target.select({
      matchId: 'match-1',
      occurrenceIndex: 0,
      worldId: ANIME,
      selectedScopeIds: ['scope-1'],
      slotKey: WorldChallengeSlotKey.SLOT_1,
      challengeTypeId: 'type-ryo',
      requirements: RYO_REQUIREMENTS,
      usedContentItemIds: [],
      exposureScope: {
        ownerAccountId: 'account-a',
        challengeTypeKey: 'read-your-opponent',
        matchId: 'match-1',
      },
      now: new Date('2026-08-20T10:00:00.000Z'),
    });

  it('never draws an item this account has already been shown', async () => {
    const selected = await draw(withHistory(SIX, ['i1', 'i2']));
    expect(selected).not.toContain('i1');
    expect(selected).not.toContain('i2');
    expect(selected).toHaveLength(RYO_REQUIREMENTS.contentItemCount);
  });

  it('refuses rather than silently repeating when the account has seen the rest', async () => {
    // Six eligible, four seen, three needed. Topping the draw back up with seen
    // content is the one thing that must never happen.
    const error = await draw(withHistory(SIX, ['i1', 'i2', 'i3', 'i4'])).catch(
      (cause: MatchContentExhaustedError) => cause,
    );

    expect(error).toBeInstanceOf(MatchContentExhaustedError);
    const exhausted = error as MatchContentExhaustedError;
    // The code travels in the response body, as every Match error does.
    expect(exhausted.getResponse()).toMatchObject({
      code: 'MATCH_CONTENT_EXHAUSTED_FOR_ACCOUNT',
    });
    // Machine-readable, so a future product surface can act on it.
    expect(exhausted.details).toEqual({
      challengeTypeKey: 'read-your-opponent',
      required: 3,
      unseenAvailable: 2,
      alreadySeen: 4,
    });
  });

  it('still reports a plain shortage when the catalog itself is too small', async () => {
    // Nothing seen: a content problem, not an account problem, and the two must
    // stay distinguishable.
    const error = await draw(withHistory([item('i1', 'scope-1')], [])).catch(
      (cause: MatchContentExhaustedError) => cause,
    );
    expect(error).not.toBeInstanceOf(MatchContentExhaustedError);
    expect((error as MatchContentExhaustedError).getResponse()).toMatchObject({
      code: 'MATCH_INSUFFICIENT_PLAYABLE_CONTENT',
    });
  });

  describe('per stage (Combo, Odd-Piece)', () => {
    const staged = (id: string, stage: number) =>
      item(id, 'scope-1', { mechanicPayload: { comboStage: stage } });
    const drawStaged = (items: FakeItem[], seen: string[]) =>
      withHistory(items, seen)
        .select({
          matchId: 'match-1',
          occurrenceIndex: 0,
          worldId: ANIME,
          selectedScopeIds: ['scope-1'],
          slotKey: WorldChallengeSlotKey.SLOT_1,
          challengeTypeId: 'type-staged',
          requirements: {
            contentItemCount: 2,
            requiresPhones: true,
            selectionStrata: {
              stratumOf: (candidate) => candidate.comboStage,
              strata: [1],
              perStratum: 2,
            },
          },
          usedContentItemIds: [],
          exposureScope: {
            ownerAccountId: 'account-a',
            challengeTypeKey: 'staged',
            matchId: 'match-1',
          },
        })
        .catch((cause: unknown) => cause);

    it('blames the account when its history is what empties the stage', async () => {
      expect(
        await drawStaged([staged('a', 1), staged('b', 1)], ['a']),
      ).toBeInstanceOf(MatchContentExhaustedError);
    });

    it('blames the catalogue when nobody could fill the stage, whatever was seen', async () => {
      const error = await drawStaged([staged('a', 1)], ['a']);
      expect(error).not.toBeInstanceOf(MatchContentExhaustedError);
      expect((error as MatchDomainError).getResponse()).toMatchObject({
        code: 'MATCH_INSUFFICIENT_PLAYABLE_CONTENT',
      });
    });
  });

  describe('one of each country (رسالة من المسافر)', () => {
    const drawPlaces = (ids: string[], seen: string[]) =>
      withHistory(
        ids.map((id) =>
          item(id, 'scope-1', {
            answerPayload: { mode: ChallengeAnswerMode.TRAVEL_CALL },
            mechanicPayload: {
              variant: 'travel-call',
              countryIso3: id.slice(0, 3),
            },
          }),
        ),
        seen,
      )
        .select({
          matchId: 'match-1',
          occurrenceIndex: 0,
          worldId: ANIME,
          selectedScopeIds: ['scope-1'],
          slotKey: WorldChallengeSlotKey.SLOT_1,
          challengeTypeId: 'type-travel-call',
          requirements: new TravelCallChallengeLauncher(
            { register: () => undefined } as never,
            {} as never,
            {} as never,
          ).launchRequirements,
          usedContentItemIds: [],
          exposureScope: {
            ownerAccountId: 'account-a',
            challengeTypeKey: 'travel-call',
            matchId: 'match-1',
          },
        })
        .catch((cause: unknown) => cause);

    it('blames the account when it has seen all but two countries', async () => {
      // Four places left, three of them in Egypt.
      const error = await drawPlaces(
        ['EGY-a', 'EGY-b', 'EGY-c', 'KWT-a', 'OMN-a'],
        ['OMN-a'],
      );
      expect(error).toBeInstanceOf(MatchContentExhaustedError);
      expect((error as MatchContentExhaustedError).details).toEqual({
        challengeTypeKey: 'travel-call',
        required: 3,
        unseenAvailable: 2,
        alreadySeen: 1,
      });
    });

    it('blames the catalogue when it never held three', async () => {
      const error = await drawPlaces(
        ['EGY-a', 'EGY-b', 'EGY-c', 'KWT-a', 'KWT-b'],
        ['KWT-b'],
      );
      expect(error).not.toBeInstanceOf(MatchContentExhaustedError);
      expect((error as MatchDomainError).getResponse()).toMatchObject({
        code: 'MATCH_INSUFFICIENT_PLAYABLE_CONTENT',
      });
    });
  });

  it('applies no history at all when no owner could be resolved', async () => {
    // A Match with no resolvable session must still be able to draw.
    const target = withHistory(SIX, ['i1', 'i2', 'i3', 'i4', 'i5', 'i6']);
    await expect(
      target.select({
        matchId: 'match-1',
        occurrenceIndex: 0,
        worldId: ANIME,
        selectedScopeIds: ['scope-1'],
        slotKey: WorldChallengeSlotKey.SLOT_1,
        challengeTypeId: 'type-ryo',
        requirements: RYO_REQUIREMENTS,
        usedContentItemIds: [],
      }),
    ).resolves.toHaveLength(3);
  });
});

describe('Moving XO usable inventory gate', () => {
  const movingItem = (id: string, overrides: Record<string, unknown> = {}) => ({
    _id: id,
    worldId: ANIME,
    scopeId: 'scope-1',
    status: ContentItemStatus.READY,
    compatibleChallengeTypeIds: ['moving-xo-type'],
    prompt: { ar: `لغز ${id}` },
    answerPayload: { mode: 'match', acceptedAnswers: ['جواب'] },
    ...overrides,
  });

  const gate = (
    items: Array<Record<string, unknown>>,
    blocked: string[] = [],
    minimumUsableContentItems = 24,
  ) => {
    const repository = {
      listPlayableForOccurrence: (query: {
        worldId: string;
        scopeIds: string[];
        challengeTypeId: string;
      }) =>
        Promise.resolve(
          items.filter(
            (entry) =>
              entry.worldId === query.worldId &&
              query.scopeIds.includes(String(entry.scopeId)) &&
              entry.status === ContentItemStatus.READY &&
              (entry.compatibleChallengeTypeIds as string[]).includes(
                query.challengeTypeId,
              ),
          ),
        ),
    } as unknown as ContentItemRepository;
    const target = new MatchContentSelector(
      repository,
      {
        selectable: (_scope: unknown, ids: string[]) =>
          Promise.resolve(ids.filter((id) => !blocked.includes(id))),
      } as unknown as ContentExposureService,
      {
        findByIds: () =>
          Promise.resolve([{ _id: 'scope-1', slug: 'wordplay-letters' }]),
      } as never,
    );
    return target.select({
      matchId: MATCH_ID,
      occurrenceIndex: 0,
      worldId: ANIME,
      selectedScopeIds: ['scope-1'],
      slotKey: WorldChallengeSlotKey.SLOT_1,
      challengeTypeId: 'moving-xo-type',
      requirements: {
        contentItemCount: 0,
        minimumUsableContentItems,
        requiresPhones: true,
        isPlayableItem: isMovingXoPlayableItem,
      },
      usedContentItemIds: [],
      exposureScope: {
        ownerAccountId: 'account-a',
        challengeTypeKey: 'moving-xo',
        matchId: MATCH_ID,
      },
    });
  };

  it('passes at exactly 24 usable items without selecting a launch deck', async () => {
    const items = Array.from({ length: 24 }, (_, index) =>
      movingItem(`i${index}`),
    );
    await expect(gate(items)).resolves.toEqual([]);
  });

  it('blocks at 23 and honors a configured lower threshold', async () => {
    const items = Array.from({ length: 23 }, (_, index) =>
      movingItem(`i${index}`),
    );
    await expect(gate(items)).rejects.toMatchObject({
      response: expect.objectContaining({
        code: 'MATCH_INSUFFICIENT_PLAYABLE_CONTENT',
      }),
    });
    await expect(gate(items, [], 12)).resolves.toEqual([]);
  });

  it('counts valid match and multiple-choice items but rejects malformed modes', async () => {
    const valid = Array.from({ length: 12 }, (_, index) =>
      movingItem(`match-${index}`),
    );
    valid.push(
      ...Array.from({ length: 12 }, (_, index) =>
        movingItem(`choice-${index}`, {
          answerPayload: {
            mode: 'multiple_choice',
            options: [
              { id: 'a', label: { ar: 'أ' } },
              { id: 'b', label: { ar: 'ب' } },
            ],
            correctOptionId: 'a',
          },
        }),
      ),
    );
    expect(await gate(valid)).toEqual([]);
    await expect(
      gate([
        ...valid.slice(0, 18),
        ...Array.from({ length: 12 }, (_, index) =>
          movingItem(`bad-${index}`, {
            answerPayload: { mode: 'closest' },
          }),
        ),
      ]),
    ).rejects.toBeInstanceOf(MatchDomainError);
  });

  it('applies account exposure and live reservations to the floor', async () => {
    const items = Array.from({ length: 30 }, (_, index) =>
      movingItem(`i${index}`),
    );
    await expect(
      gate(
        items,
        items.slice(0, 7).map((entry) => String(entry._id)),
      ),
    ).rejects.toBeInstanceOf(MatchContentExhaustedError);
  });

  it('does not count wrong-Scope, wrong-mechanic, or non-READY rows', async () => {
    const usable = Array.from({ length: 21 }, (_, index) =>
      movingItem(`valid-${index}`),
    );
    const noise = [
      movingItem('wrong-scope', { scopeId: 'scope-2' }),
      movingItem('wrong-mechanic', {
        compatibleChallengeTypeIds: ['another-type'],
      }),
      movingItem('draft', { status: ContentItemStatus.DRAFT }),
    ];
    await expect(gate([...usable, ...noise])).rejects.toBeInstanceOf(
      MatchDomainError,
    );
  });
});

describe('maxMatchingItems — Closest voice-mimic cap (D-129)', () => {
  const closestLauncher = new ClosestChallengeLauncher(
    {} as never,
    {} as never,
    {} as never,
  );
  const voiceItem = (id: string, scopeId: string): FakeItem =>
    item(id, scopeId, {
      answerPayload: { mode: ChallengeAnswerMode.CLOSEST },
      mechanicPayload: {
        closestSlider: {
          mode: 'voice-mimic',
          min: 0,
          max: 100,
          clipKind: 'speech',
        },
      },
    });
  const numericClosestItem = (id: string, scopeId: string): FakeItem =>
    item(id, scopeId, {
      answerPayload: { mode: ChallengeAnswerMode.CLOSEST },
      mechanicPayload: {
        closestSlider: {
          mode: 'numeric-range',
          min: 0,
          max: 100,
          step: 5,
        },
      },
    });

  it('picks at most 1 voice-mimic item and fills the rest with numeric items across any seed', async () => {
    const pool = [
      voiceItem('voice-1', 's0'),
      voiceItem('voice-2', 's1'),
      voiceItem('voice-3', 's2'),
      numericClosestItem('num-1', 's0'),
      numericClosestItem('num-2', 's3'),
    ];

    for (let index = 0; index < 25; index += 1) {
      const selected = await select(pool, {
        matchId: `match-voice-${index}`,
        requirements: closestLauncher.launchRequirements,
      }).result;

      expect(selected).toHaveLength(3);
      expect(new Set(selected).size).toBe(3);
      const voiceSelected = selected.filter((id) => id.startsWith('voice-'));
      const numericSelected = selected.filter((id) => id.startsWith('num-'));
      expect(voiceSelected.length).toBeLessThanOrEqual(
        CLOSEST_VOICE_MIMIC_MAX_PER_CHALLENGE,
      );
      expect(voiceSelected.length).toBe(1);
      expect(numericSelected.sort()).toEqual(['num-1', 'num-2']);
    }
  });

  it('fails cleanly when non-voice items are insufficient to satisfy the cap', async () => {
    const pool = [
      voiceItem('voice-1', 's0'),
      voiceItem('voice-2', 's1'),
      voiceItem('voice-3', 's2'),
      numericClosestItem('num-1', 's3'),
    ];

    await expect(
      select(pool, { requirements: closestLauncher.launchRequirements }).result,
    ).rejects.toMatchObject({
      response: { code: 'MATCH_INSUFFICIENT_PLAYABLE_CONTENT' },
    });
  });

  it('still selects 3 normal Closest items when no voice-mimic items are in the pool', async () => {
    const pool = [
      numericClosestItem('num-1', 's0'),
      numericClosestItem('num-2', 's1'),
      numericClosestItem('num-3', 's2'),
    ];

    const selected = await select(pool, {
      requirements: closestLauncher.launchRequirements,
    }).result;
    expect(selected.sort()).toEqual(['num-1', 'num-2', 'num-3']);
  });

  it('guarantees 1 voice-mimic item whenever at least one ready voice-mimic item exists in a large numeric pool', async () => {
    const pool: FakeItem[] = [
      voiceItem('voice-only', 's2'),
      ...Array.from({ length: 30 }, (_, i) =>
        numericClosestItem(`num-${i}`, `s${i % 4}`),
      ),
    ];

    for (let seed = 0; seed < 20; seed += 1) {
      const selected = await select(pool, {
        matchId: `match-prefer-voice-${seed}`,
        requirements: closestLauncher.launchRequirements,
      }).result;
      expect(selected).toHaveLength(3);
      expect(selected.filter((id) => id === 'voice-only')).toHaveLength(1);
    }
  });
});

/**
 * A close-up and a full photo of one animal are two questions, but never both
 * in one bomb (owner, animals/wild, 2026-12-11). Only items whose Scope
 * declared a presentation are guarded.
 */
describe('subjectGuard — one animal once per bomb', () => {
  const bomb = new BombChallengeLauncher(
    { register: () => undefined } as never,
    {} as never,
    {} as never,
  ).launchRequirements;
  const picture = (
    id: string,
    scopeId: string,
    acceptedAnswers: string[],
    subjectPresentation?: string,
  ): FakeItem =>
    item(id, scopeId, {
      answerPayload: { mode: ChallengeAnswerMode.MATCH, acceptedAnswers },
      ...(subjectPresentation
        ? { mechanicPayload: { subjectPresentation } }
        : {}),
    });
  const ANIMALS = [
    ['الأسد', 'Lion'],
    ['النمر', 'Tiger'],
    ['الفيل', 'Elephant'],
    ['الزرافة', 'Giraffe'],
    ['الحمار الوحشي', 'Zebra'],
    ['وحيد القرن', 'Rhino'],
    ['الكنغر', 'Kangaroo'],
    ['الباندا', 'Panda'],
    ['التمساح', 'Crocodile'],
    ['الذئب', 'Wolf'],
    ['الدب', 'Bear'],
    ['الضبع', 'Hyena'],
  ];
  /** Each animal as a close-up and as a full photo, worded differently. */
  const wild = (count: number) =>
    ANIMALS.slice(0, count).flatMap(([ar, en], index) => [
      picture(`close-${index}`, POOL_0[index % 4], [ar, en], 'close-up'),
      picture(
        `full-${index}`,
        POOL_0[(index + 1) % 4],
        [ar.replace(/^ال/, ''), en.toLowerCase()],
        'full-photo',
      ),
    ]);
  const animalOf = (id: string) => id.split('-')[1];

  it('is declared by القنبلة', () => {
    expect(bomb.subjectGuard).toBeDefined();
  });

  it('never draws one animal twice, whatever the seed', async () => {
    for (let index = 0; index < 25; index += 1) {
      const selected = await select(wild(12), {
        matchId: `match-wild-${index}`,
        requirements: bomb,
      }).result;
      // Twelve animals, so twelve pictures: the guard keeps the draw under the
      // fifteen it would like, and that is not a shortage.
      expect(selected).toHaveLength(12);
      expect(new Set(selected.map(animalOf)).size).toBe(12);
    }
  });

  it('fails cleanly when only a second picture of an animal could fill the bomb', async () => {
    await expect(
      select(wild(9), { requirements: bomb }).result,
    ).rejects.toMatchObject({
      response: { code: 'MATCH_INSUFFICIENT_PLAYABLE_CONTENT' },
    });
  });

  it('never plays a shadow and a face of one character together (owner, 2026-12-27)', async () => {
    const of = (id: string, answers: string[], familyKey: string) => ({
      ...picture(id, POOL_0[0], answers),
      metadata: { familyKey },
    });
    const pool = ANIMALS.flatMap((answers, index) => [
      of(`shadow-${index}`, answers, 'whose-shadow'),
      of(`face-${index}`, answers, 'character-face'),
    ]);
    for (let index = 0; index < 10; index += 1) {
      const selected = await select(pool as FakeItem[], {
        matchId: `match-shadow-${index}`,
        requirements: bomb,
      }).result;
      expect(new Set(selected.map(animalOf)).size).toBe(selected.length);
    }
  });

  it('never puts a plain item beside a presented one with the same answer', async () => {
    const pool = [
      ...wild(9).filter((entry) => entry._id.startsWith('close-')),
      picture('plain-lion', 's1', ['أسد']),
      picture('plain-other', 's2', ['شي ثاني']),
    ];
    for (let index = 0; index < 10; index += 1) {
      const selected = await select(pool, {
        matchId: `match-plain-${index}`,
        requirements: bomb,
      }).result;
      expect(selected).toHaveLength(10);
      expect(
        selected.includes('close-0') && selected.includes('plain-lion'),
      ).toBe(false);
    }
  });

  it('holds across the fresh and the «احتياطي» tiers together', async () => {
    // Nine fresh close-ups; the reserve holds a full photo of each of the
    // same nine and one new animal. Only the new animal may fill the tenth.
    const closeUps = wild(10).filter((entry) => entry._id.startsWith('close-'));
    const fullPhotos = wild(10).filter((entry) =>
      entry._id.startsWith('full-'),
    );
    const pool = [
      ...closeUps.slice(0, 9),
      ...fullPhotos.map((entry) => ({ ...entry, isFallback: true })),
    ];
    for (let index = 0; index < 10; index += 1) {
      const selected = await select(pool, {
        matchId: `match-tiers-${index}`,
        requirements: bomb,
      }).result;
      expect([...selected].sort()).toEqual(
        [...closeUps.slice(0, 9).map((entry) => entry._id), 'full-9'].sort(),
      );
    }
  });

  it('draws every other bomb exactly as before', async () => {
    // Same answers, no presentation: nothing is guarded, so the draw is the
    // one the plain requirements make.
    const pool = [...library(), ...library()].map((entry, index) =>
      picture(`${entry._id}-${index}`, entry.scopeId, ['نفس الجواب']),
    );
    for (let index = 0; index < 10; index += 1) {
      const matchId = `match-plain-bomb-${index}`;
      const guarded = await select(pool, {
        matchId,
        requirements: bomb,
      }).result;
      const plain = await select(pool, {
        matchId,
        requirements: {
          ...BOMB_REQUIREMENTS,
          preferredContentItemCount: bomb.preferredContentItemCount,
        },
      }).result;
      expect(guarded).toEqual(plain);
    }
  });
});

/**
 * One play of «رسالة من المسافر» never asks about one country twice, whole or by
 * a landmark in it (owner's design, 2026-12-24).
 */
describe('subjectGuard — one country once per travel call', () => {
  const travelCall = new TravelCallChallengeLauncher(
    { register: () => undefined } as never,
    {} as never,
    {} as never,
  ).launchRequirements;
  const place = (id: string, scopeId: string, countryIso3: string): FakeItem =>
    item(id, scopeId, {
      answerPayload: { mode: ChallengeAnswerMode.TRAVEL_CALL },
      mechanicPayload: { variant: 'travel-call', countryIso3 },
    });
  const draw = (items: FakeItem[], matchId = MATCH_ID) =>
    select(items, { matchId, requirements: travelCall }).result;

  it('draws three countries, however many places one of them has', async () => {
    const pool = [
      ...['a', 'b', 'c', 'd', 'e'].map((n) => place(`FRA-${n}`, 's0', 'FRA')),
      place('ITA-a', 's0', 'ITA'),
      place('NLD-a', 's0', 'NLD'),
    ];
    for (let index = 0; index < 25; index += 1) {
      const drawn = await draw(pool, `match-countries-${index}`);
      expect(drawn.map((id) => id.slice(0, 3)).sort()).toEqual([
        'FRA',
        'ITA',
        'NLD',
      ]);
    }
  });

  it('would rather not open than ask about one twice', async () => {
    await expect(
      draw([
        place('FRA-a', 's0', 'FRA'),
        place('FRA-b', 's1', 'FRA'),
        place('ITA-a', 's2', 'ITA'),
        place('ITA-b', 's3', 'ITA'),
      ]),
    ).rejects.toMatchObject({
      response: { code: 'MATCH_INSUFFICIENT_PLAYABLE_CONTENT' },
    });
  });
});

/**
 * Two questions fair on their own can spoil one another in one challenge: one
 * states the other's answer, or both ask one thing. A bank marks them with a
 * tag they share (draw-tags.ts), and the draw keeps them apart.
 */
describe('subjectGuard — questions that share a draw tag', () => {
  const none = [{ register: () => undefined }, {}, {}] as unknown as [
    never,
    never,
    never,
  ];
  const closest: MatchChallengeLaunchRequirements =
    new ClosestChallengeLauncher(...none).launchRequirements;
  const ryo: MatchChallengeLaunchRequirements = new RyoChallengeLauncher(
    ...none,
  ).launchRequirements;
  const bomb: MatchChallengeLaunchRequirements = new BombChallengeLauncher(
    ...none,
  ).launchRequirements;

  const tagged = (drawTags: string[]) =>
    drawTags.length ? { mechanicPayload: { drawTags } } : {};
  const number = (id: string, scopeId: string, ...drawTags: string[]) =>
    item(id, scopeId, {
      answerPayload: { mode: ChallengeAnswerMode.CLOSEST },
      ...tagged(drawTags),
    });
  const typed = (
    id: string,
    scopeId: string,
    acceptedAnswers: string[],
    ...drawTags: string[]
  ) =>
    item(id, scopeId, {
      answerPayload: { mode: ChallengeAnswerMode.MATCH, acceptedAnswers },
      ...tagged(drawTags),
    });
  const both = (drawn: string[], first: string, second: string) =>
    drawn.includes(first) && drawn.includes(second);

  it('never draws two items that share a tag', async () => {
    // «suez» is kept from both others, which may meet one another.
    const pool = [
      number('suez', 's0', 'pair:suez+tube', 'pair:suez+white-house'),
      number('tube', 's1', 'pair:suez+tube'),
      number('white-house', 's2', 'pair:suez+white-house'),
      number('fuji-line', 's3', 'pair:fuji-line+fuji-number'),
      number('fuji-number', 's0', 'pair:fuji-line+fuji-number'),
      number('plain', 's1'),
    ];
    let met = 0;
    for (let seed = 0; seed < 200; seed += 1) {
      const drawn = await select(pool, {
        matchId: `match-tags-${seed}`,
        requirements: closest,
      }).result;
      expect(drawn).toHaveLength(3);
      expect(both(drawn, 'suez', 'tube')).toBe(false);
      expect(both(drawn, 'suez', 'white-house')).toBe(false);
      expect(both(drawn, 'fuji-line', 'fuji-number')).toBe(false);
      if (both(drawn, 'tube', 'white-house')) met += 1;
    }
    expect(met).toBeGreaterThan(0);
  });

  it('keeps them apart in «اقرأ خصمك» too', async () => {
    const choice = (id: string, scopeId: string, ...drawTags: string[]) =>
      item(id, scopeId, {
        answerPayload: {
          mode: ChallengeAnswerMode.MULTIPLE_CHOICE,
          options: ['a', 'b', 'c', 'd'].map((option) => ({
            id: option,
            label: { ar: `خيار ${option}` },
          })),
          correctOptionId: 'a',
        } as FakeItem['answerPayload'],
        ...tagged(drawTags),
      });
    const pool = [
      choice('capital', 's0', 'pair:capital+photo'),
      choice('photo', 's1', 'pair:capital+photo'),
      choice('border', 's2'),
      choice('phrase', 's3'),
    ];
    for (let seed = 0; seed < 50; seed += 1) {
      const drawn = await select(pool, {
        matchId: `match-ryo-tags-${seed}`,
        requirements: ryo,
      }).result;
      expect(drawn).toHaveLength(3);
      expect(both(drawn, 'capital', 'photo')).toBe(false);
    }
  });

  it('draws as before when no item has a tag', async () => {
    const pool = POOL_0.flatMap((scopeId) => [
      number(`${scopeId}-a`, scopeId),
      number(`${scopeId}-b`, scopeId),
    ]);
    for (let seed = 0; seed < 25; seed += 1) {
      const matchId = `match-no-tags-${seed}`;
      expect(
        await select(pool, { matchId, requirements: closest }).result,
      ).toEqual(
        await select(pool, {
          matchId,
          requirements: { ...closest, subjectGuard: undefined },
        }).result,
      );
    }
  });

  it('fails with the insufficient-content error when only tagged twins are left', async () => {
    await expect(
      select(
        [
          number('a1', 's0', 'pair:a1+a2'),
          number('a2', 's1', 'pair:a1+a2'),
          number('b1', 's2', 'pair:b1+b2'),
          number('b2', 's3', 'pair:b1+b2'),
        ],
        { requirements: closest },
      ).result,
    ).rejects.toMatchObject({
      response: { code: 'MATCH_INSUFFICIENT_PLAYABLE_CONTENT' },
    });
  });

  it('keeps a country’s currency card and its flag out of one bomb', async () => {
    const pool = [
      typed('canada-money', 's0', ['دولار'], 'country:ca', 'currency:دولار'),
      typed('canada-flag', 's1', ['كندا'], 'country:ca'),
      ...Array.from({ length: 9 }, (_, index) =>
        typed(`flag-${index}`, POOL_0[index % 4], [`دولة ${index}`]),
      ),
    ];
    for (let seed = 0; seed < 25; seed += 1) {
      const drawn = await select(pool, {
        matchId: `match-bomb-tags-${seed}`,
        requirements: bomb,
      }).result;
      expect(drawn).toHaveLength(10);
      expect(both(drawn, 'canada-money', 'canada-flag')).toBe(false);
    }
  });

  it('draws a text card that accepts many names, and no picture that does', async () => {
    const many = Array.from({ length: 70 }, (_, index) => `اسم ${index}`);
    const pool = [
      item('dollar', 's0', {
        answerPayload: {
          mode: ChallengeAnswerMode.MATCH,
          acceptedAnswers: many,
        },
        mechanicPayload: { bombTextCard: { text: 'دولار، غير أمريكا' } },
      }),
      typed('picture', 's1', many),
      ...Array.from({ length: 9 }, (_, index) =>
        typed(`flag-${index}`, POOL_0[index % 4], [`دولة ${index}`]),
      ),
    ];
    const drawn = await select(pool, { requirements: bomb }).result;
    expect(drawn).toHaveLength(10);
    expect(drawn).toContain('dollar');
    expect(drawn).not.toContain('picture');
  });

  it('does not treat a shared accepted answer as a shared tag', async () => {
    // «دولار، غير أمريكا» takes «كندا», and so does the flag of كندا: two
    // questions, and the bomb needs both of them here.
    const pool = [
      typed('dollar', 's0', ['كندا', 'أستراليا'], 'currency:دولار'),
      typed('canada-flag', 's1', ['كندا'], 'country:ca'),
      ...Array.from({ length: 8 }, (_, index) =>
        typed(`flag-${index}`, POOL_0[index % 4], [`دولة ${index}`]),
      ),
    ];
    const drawn = await select(pool, { requirements: bomb }).result;
    expect(drawn).toHaveLength(10);
    expect(both(drawn, 'dollar', 'canada-flag')).toBe(true);
  });
});

/**
 * القنبلة plays 30 when the account has 30 left, and what it has down to 10
 * (owner, 2026-12-27). An exact count of 30 would have shown «خلّصتوها» on every
 * board holding 10–29 unseen pictures.
 */
describe('preferredContentItemCount — القنبلة draws 30 when it can', () => {
  const launcher = new BombChallengeLauncher(
    { register: () => undefined } as never,
    {} as never,
    {} as never,
  );
  const pictures = (count: number) =>
    Array.from({ length: count }, (_, index) =>
      item(`picture-${index}`, POOL_0[index % 4], {
        answerPayload: {
          mode: ChallengeAnswerMode.MATCH,
          acceptedAnswers: [`جواب ${index}`],
        },
      }),
    );

  it.each([
    [40, 30],
    [30, 30],
    [20, 20],
    [12, 12],
    [10, 10],
  ])('%i unseen → %i drawn, and Bomb plays them', async (unseen, drawn) => {
    const contentItemIds = await select(pictures(unseen), {
      requirements: launcher.launchRequirements,
    }).result;
    expect(new Set(contentItemIds).size).toBe(drawn);
    await expect(
      launcher.validateLaunch({ contentItemIds } as never),
    ).resolves.toBeUndefined();
  });

  it('9 unseen → refused, as before, against the floor of 10', async () => {
    await expect(
      select(pictures(9), { requirements: launcher.launchRequirements }).result,
    ).rejects.toMatchObject({
      response: {
        code: 'MATCH_INSUFFICIENT_PLAYABLE_CONTENT',
        message: expect.stringContaining('needs 10'),
      },
    });
  });

  it('leaves a mechanic that states no preference at its exact count', async () => {
    expect(
      await select(pictures(20), { requirements: BOMB_REQUIREMENTS }).result,
    ).toHaveLength(10);
  });
});

describe('MatchContentSelector.unseenByScope', () => {
  it('counts what each picked Scope still has unseen, through the same pool as the draw', async () => {
    const items = [
      item('a1', 's0'),
      item('a2', 's0'),
      item('b1', 's1'),
      // Not playable by this mechanic: never counted.
      item('b2', 's1', { answerPayload: { mode: ChallengeAnswerMode.MATCH } }),
      item('c1', 's2'),
    ];
    const seen = new Set(['a2', 'c1']);
    const repository = {
      listPlayableForOccurrence: () => Promise.resolve(items),
    } as unknown as ContentItemRepository;
    const service = new MatchContentSelector(
      repository,
      {
        selectable: (_scope: unknown, ids: string[]) =>
          Promise.resolve(ids.filter((id) => !seen.has(id))),
      } as unknown as ContentExposureService,
      {
        findByIds: (ids: string[]) =>
          Promise.resolve(ids.map((id) => ({ _id: id, slug: id }))),
      } as never,
    );

    const unseen = await service.unseenByScope({
      worldId: ANIME,
      selectedScopeIds: POOL_0,
      challengeTypeId: RYO_TYPE,
      requirements: RYO_REQUIREMENTS,
      usedContentItemIds: [],
      exposureScope: {
        ownerAccountId: 'account-1',
        challengeTypeKey: 'read-your-opponent',
        matchId: MATCH_ID,
      },
    });

    expect(Object.fromEntries(unseen)).toEqual({ s0: 1, s1: 1, s2: 0, s3: 0 });
  });
});

describe('MatchContentSelector — a clue that is sound', () => {
  const film = (types: string[]): FakeItem =>
    item('f', 's0', {
      mechanicPayload: {
        variant: 'laqatha',
        clues: types.map((type, index) => ({
          order: index + 1,
          value: 5 - index,
          ...(type === 'text'
            ? { text: { ar: 'دليل' } }
            : { media: { type, assets: [{ url: '/uploads/x' }] } }),
        })),
      },
    });

  it('is marked, so a game on phones only can leave the film out', () => {
    expect(
      toMatchSelectable(film(['text', 'image', 'audio']) as never).soundClue,
    ).toBe(true);
    expect(
      toMatchSelectable(film(['text', 'image', 'text']) as never).soundClue,
    ).toBeFalsy();
    expect(toMatchSelectable(item('x', 's0') as never).soundClue).toBeFalsy();
  });
});

describe('MatchContentSelector — لا تحرقها input mode', () => {
  const typedDish = (id: string, scopeId: string): FakeItem =>
    item(id, scopeId, {
      answerPayload: { mode: ChallengeAnswerMode.LA_TAHRIQHA },
      mechanicPayload: { variant: 'la-tahriqha', inputMode: 'typed' },
    });
  const cardsDish = (id: string, scopeId: string): FakeItem =>
    item(id, scopeId, {
      answerPayload: { mode: ChallengeAnswerMode.LA_TAHRIQHA },
      mechanicPayload: { variant: 'la-tahriqha' },
    });
  const requirements = (enabled?: string) =>
    new LaTahriqhaChallengeLauncher(
      { register: () => undefined } as never,
      {} as never,
      {} as never,
      new ConfigService(
        enabled === undefined
          ? {}
          : { LA_TAHRIQHA_TYPED_PLAY_ENABLED: enabled },
      ),
      {} as never,
      {} as never,
    ).launchRequirements;

  it('projects the dish input mode onto the selectable item', () => {
    expect(
      toMatchSelectable(typedDish('t', 's0') as never).laTahriqhaInputMode,
    ).toBe('typed');
    expect(
      toMatchSelectable(cardsDish('c', 's0') as never).laTahriqhaInputMode,
    ).toBe('cards');
    expect(
      toMatchSelectable(item('x', 's0') as never).laTahriqhaInputMode,
    ).toBeUndefined();
  });

  it('switch on: only 2 typed items reports not enough items, never mixes in cards', async () => {
    const items = [
      typedDish('t0', 's0'),
      typedDish('t1', 's1'),
      cardsDish('c0', 's2'),
      cardsDish('c1', 's3'),
      cardsDish('c2', 's0'),
    ];
    await expect(
      select(items, { requirements: requirements('true') }).result,
    ).rejects.toMatchObject({
      response: { code: 'MATCH_INSUFFICIENT_PLAYABLE_CONTENT' },
    });
  });

  it('switch off: a typed item is never drawn, even when it is all there is', async () => {
    const items = [
      typedDish('t0', 's0'),
      typedDish('t1', 's1'),
      typedDish('t2', 's2'),
    ];
    await expect(
      select(items, { requirements: requirements() }).result,
    ).rejects.toMatchObject({
      response: { code: 'MATCH_INSUFFICIENT_PLAYABLE_CONTENT' },
    });
  });

  it('draws three typed dishes when the switch is on, three cards dishes when off', async () => {
    const items = [
      typedDish('t0', 's0'),
      typedDish('t1', 's1'),
      typedDish('t2', 's2'),
      cardsDish('c0', 's0'),
      cardsDish('c1', 's1'),
      cardsDish('c2', 's3'),
    ];
    const on = await select(items, { requirements: requirements('true') })
      .result;
    expect([...on].sort()).toEqual(['t0', 't1', 't2']);
    const off = await select(items, { requirements: requirements() }).result;
    expect([...off].sort()).toEqual(['c0', 'c1', 'c2']);
  });
});

describe('MatchContentSelector — the replay guard (owner, 2026-12-21)', () => {
  const selectorFor = (isReplay: boolean) => {
    const listed = jest.fn(() => Promise.resolve([]));
    const findById = jest.fn(() => Promise.resolve({ isReplay }));
    const selector = new MatchContentSelector(
      { listPlayableForOccurrence: listed } as unknown as ContentItemRepository,
      {
        selectable: (_scope: unknown, ids: string[]) => Promise.resolve(ids),
      } as never,
      { findByIds: () => Promise.resolve([]) } as never,
      { findById } as never,
    );
    return { selector, listed, findById };
  };
  const draw = (selector: MatchContentSelector) =>
    selector.select({
      matchId: 'match-1',
      occurrenceIndex: 0,
      worldId: 'world-1',
      selectedScopeIds: ['s1'],
      slotKey: 'slot_1' as never,
      challengeTypeId: 'type-1',
      requirements: { contentItemCount: 1, requiresPhones: false },
      usedContentItemIds: [],
    });

  it('refuses any draw for a replay Match, before reading the catalogue', async () => {
    const { selector, listed } = selectorFor(true);

    const refused = await draw(selector).catch((error) => error);

    expect(
      (refused as MatchDomainError).getResponse() as { code: string },
    ).toMatchObject({ code: 'MATCH_REPLAY_DRAW_REFUSED' });
    expect(listed).not.toHaveBeenCalled();
  });

  it('asks once per Match, since a Match never becomes a replay later', async () => {
    const { selector, findById } = selectorFor(false);

    await draw(selector).catch(() => undefined);
    await draw(selector).catch(() => undefined);

    expect(findById).toHaveBeenCalledTimes(1);
  });
});

/**
 * A song's opening, its singer and its year are asked by different challenges
 * of one World, and each answers another.
 */
describe('a song is asked about once in a World of a match', () => {
  const about = (id: string, trackId: number) =>
    item(id, 's0', { mechanicPayload: { drawTags: [`song:${trackId}`] } });
  const opening = {
    ...item('opening', 's0'),
    metadata: { entityId: 'itunes:track:7' },
  };
  const selectWith = (
    pool: FakeItem[],
    played: unknown[],
    requirements: MatchChallengeLaunchRequirements = RYO_REQUIREMENTS,
  ) => {
    const findByIds = jest.fn(async () => played);
    const service = new MatchContentSelector(
      {
        listPlayableForOccurrence: async () => pool,
        findByIds,
      } as unknown as ContentItemRepository,
      {
        selectable: async (_scope: unknown, ids: string[]) => ids,
        reserve: async (_scope: unknown, ids: string[]) => ({
          claimed: ids,
          lost: [],
        }),
        recordPresented: async () => 0,
        releaseUnseen: async () => 0,
      } as unknown as ContentExposureService,
      {
        findByIds: async (ids: string[]) =>
          ids.map((id) => ({ _id: id, slug: id })),
      } as never,
    );
    const draw = (seed: number) =>
      service.select({
        matchId: `match-song-${seed}`,
        occurrenceIndex: 0,
        worldId: ANIME,
        selectedScopeIds: ['s0'],
        slotKey: WorldChallengeSlotKey.SLOT_2,
        challengeTypeId: RYO_TYPE,
        requirements,
        usedContentItemIds: ['opening'],
      });
    return { draw, findByIds };
  };

  it('does not ask who sang the song whose opening was just played', async () => {
    const pool = [
      about('singer-7', 7),
      ...[1, 2, 3].map((n) => about(`a${n}`, n)),
    ];
    const { draw } = selectWith(pool, [opening]);
    for (let seed = 0; seed < 40; seed += 1) {
      const drawn = await draw(seed);
      expect(drawn).toHaveLength(3);
      expect(drawn).not.toContain('singer-7');
    }
  });

  it('plays a shorter run rather than ask it, where the mechanic has a range', async () => {
    const pool = [
      about('singer-7', 7),
      ...[1, 2, 3, 4].map((n) => about(`a${n}`, n)),
    ];
    const { draw } = selectWith(pool, [opening], {
      ...RYO_REQUIREMENTS,
      preferredContentItemCount: 10,
    });
    expect([...(await draw(0))].sort()).toEqual(['a1', 'a2', 'a3', 'a4']);
  });

  it('asks it rather than refuse the challenge when too little is left', async () => {
    const pool = [about('singer-7', 7), about('a1', 1), about('a2', 2)];
    const { draw } = selectWith(pool, [opening]);
    expect([...(await draw(0))].sort()).toEqual(['a1', 'a2', 'singer-7']);
  });

  it('reads nothing more when no item of the pool is about a song', async () => {
    const pool = ['x', 'y', 'z'].map((id) => item(id, 's0'));
    const { draw, findByIds } = selectWith(pool, [opening]);
    expect(await draw(0)).toHaveLength(3);
    expect(findByIds).not.toHaveBeenCalled();
  });
});

describe('mixMatchingItems — sound questions through a bomb', () => {
  const ids = (prefix: string, count: number) =>
    Array.from({ length: count }, (_unused, index) => `${prefix}${index}`);
  const mix = (others: number, clips: number, minimum = 10) => {
    const matching = ids('clip', clips);
    return mixMatchingItems(
      [...matching, ...ids('other', others)],
      new Set(matching),
      3,
      minimum,
    );
  };
  const clipPlaces = (order: string[]) =>
    order.flatMap((id, place) => (id.startsWith('clip') ? [place] : []));

  it('puts a clip third, sixth, ninth: one in three from the start', () => {
    const order = mix(20, 10);
    expect(order).toHaveLength(30);
    expect(clipPlaces(order)).toEqual([2, 5, 8, 11, 14, 17, 20, 23, 26, 29]);
  });

  it('leaves out the clips over the share when enough others remain', () => {
    const order = mix(12, 10);
    expect(order).toHaveLength(18);
    expect(clipPlaces(order)).toHaveLength(6);
  });

  it('keeps more clips only to reach the least a bomb needs, never first', () => {
    const order = mix(5, 12);
    expect(order).toHaveLength(10);
    expect(clipPlaces(order)).toHaveLength(5);
    expect(order[0]).toBe('other0');
  });

  it('keeps the drawn order of each kind, and a bomb with no clip as it was', () => {
    expect(mix(4, 0, 4)).toEqual(ids('other', 4));
    const order = mix(20, 4);
    expect(order.filter((id) => id.startsWith('other'))).toEqual(
      ids('other', 20),
    );
    expect(order.filter((id) => id.startsWith('clip'))).toEqual(ids('clip', 4));
  });
});
