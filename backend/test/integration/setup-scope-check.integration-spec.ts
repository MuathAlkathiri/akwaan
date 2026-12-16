import { Connection, Model, Types } from 'mongoose';
import {
  connectTestDatabase,
  resetTestDatabase,
} from '../helpers/test-database';
import { ContentExposureRepository } from '../../src/modules/match/persistence/content-exposure.repository';
import { ContentExposureService } from '../../src/modules/match/application/content-exposure.service';
import {
  ContentExposureDocument,
  ContentExposureSchema,
} from '../../src/modules/match/persistence/content-exposure.schema';
import { ContentItemSchema } from '../../src/modules/world-content/schemas/content-item.schema';
import { ContentItemRepository } from '../../src/modules/world-content/persistence/content-item.repository';
import { MatchContentSelector } from '../../src/modules/match/application/match-content-selection.service';
import { MatchContentAvailability } from '../../src/modules/match/application/match-content-availability.service';
import { MatchSetupContentCheck } from '../../src/modules/match/application/match-setup-content-check.service';
import { WorldRemainingService } from '../../src/modules/match/application/world-remaining.service';
import {
  ChallengeAnswerMode,
  ContentItemStatus,
  WorldChallengeSlotKey,
} from '../../src/modules/world-content/domain/world-content.constants';
import {
  MatchSlotLaunchability,
  MatchSlotStatus,
} from '../../src/modules/match/domain/match.constants';
import { Match } from '../../src/modules/match/domain/match';

/**
 * The prod XO bug of 2026-12-14, replayed on real Mongo through the real
 * selector, the real exposure ledger and the real `content_exposures`
 * aggregate.
 *
 * Four Puzzles Scopes hold 30 ready XO puzzles; the host account has seen 10,
 * so 20 are unseen where XO needs 24. Before: setup let the four through and
 * the board showed XO as «خلّصتوها ✓». Now: setup refuses the four and names
 * the Scope to swap, and the board does not call XO finished.
 */
describe('setup checks four Scopes against the real draw (XO, 2026-12-15)', () => {
  let database: Connection;
  let ledger: ContentExposureService;
  let check: MatchSetupContentCheck;
  let availability: MatchContentAvailability;

  const KEY = 'setup-scope-check';
  const NOW = new Date('2026-12-15T10:00:00.000Z');
  const HOST = 'host-account';
  /** An account that has played every puzzle of the picked Scopes. */
  const VETERAN = 'veteran-account';
  let owner = HOST;
  const XO = 'moving-xo';
  const XO_MINIMUM = 24;
  const WORLD = new Types.ObjectId();
  const XO_TYPE = new Types.ObjectId();
  const scope = {
    riddles: new Types.ObjectId(),
    logic: new Types.ObjectId(),
    math: new Types.ObjectId(),
    illusions: new Types.ObjectId(),
    words: new Types.ObjectId(),
  };
  const NAMES = new Map([
    [String(scope.riddles), 'الألغاز'],
    [String(scope.logic), 'المنطق'],
    [String(scope.math), 'الرياضيات'],
    [String(scope.illusions), 'الخدع البصرية'],
    [String(scope.words), 'الكلمات'],
  ]);
  const PICKED = [scope.riddles, scope.logic, scope.math, scope.illusions].map(
    String,
  );
  const xoRequirements = {
    contentItemCount: 0,
    minimumUsableContentItems: XO_MINIMUM,
    requiresPhones: true,
  };
  const BOARD = [
    {
      slotKey: WorldChallengeSlotKey.SLOT_3,
      challengeTypeId: String(XO_TYPE),
      challengeTypeSlug: XO,
      displayName: 'إكس أو',
    },
  ];
  /** What the World's board holds; the Anime case adds an empty challenge. */
  let board = BOARD;
  /** Puzzle ids per Scope, in insertion order. */
  const ids: Record<string, string[]> = {};

  beforeAll(async () => {
    database = await connectTestDatabase(KEY);
    await resetTestDatabase(database);
    const exposureModel = database.model(
      ContentExposureDocument.name,
      ContentExposureSchema,
    ) as unknown as Model<ContentExposureDocument>;
    await exposureModel.syncIndexes();
    const exposureRepository = new ContentExposureRepository(exposureModel);
    ledger = new ContentExposureService(exposureRepository, {
      noteExposed: () => Promise.resolve(),
    } as unknown as WorldRemainingService);
    const itemModel = database.model(
      'ContentItem',
      ContentItemSchema,
      'content_items',
    );
    const items = new ContentItemRepository(itemModel as never);
    const scopes = {
      findByIds: (wanted: string[]) =>
        Promise.resolve(
          wanted.map((id) => ({ _id: id, slug: id, name: NAMES.get(id) })),
        ),
    };
    const selector = new MatchContentSelector(items, ledger, scopes as never);
    const launchers = {
      find: () => ({ launchRequirements: xoRequirements }),
    };
    check = new MatchSetupContentCheck(
      {
        launchableBoards: () =>
          Promise.resolve(new Map([[String(WORLD), board]])),
      } as never,
      launchers as never,
      selector,
      {
        listSelectableScopes: () =>
          Promise.resolve(
            Object.values(scope).map((id) => ({
              scopeId: String(id),
              name: NAMES.get(String(id)),
              readyContentItemCount: 1,
              excludedChallengeTypeIds: [],
            })),
          ),
      } as never,
      items,
      scopes as never,
      exposureRepository,
      itemModel as never,
    );
    availability = new MatchContentAvailability(
      selector,
      launchers as never,
      { launchabilityFor: () => MatchSlotLaunchability.LAUNCHABLE } as never,
      {
        findById: () => Promise.resolve({ controllerActorId: owner }),
      } as never,
    );

    // 30 ready XO puzzles: riddles 12, logic 9, math 8, illusions 1 — and
    // words 2, all of which the host will have seen.
    const puzzle = (scopeId: Types.ObjectId, index: number) => ({
      scopeId,
      worldId: WORLD,
      prompt: { ar: `لغز ${index}` },
      compatibleChallengeTypeIds: [XO_TYPE],
      answerPayload: {
        mode: ChallengeAnswerMode.MULTIPLE_CHOICE,
        acceptedAnswers: [`a${index}`],
      },
      status: ContentItemStatus.READY,
      isReusableAcrossSessions: false,
    });
    for (const [name, count] of [
      ['riddles', 12],
      ['logic', 9],
      ['math', 8],
      ['illusions', 1],
      ['words', 2],
    ] as const) {
      const inserted = await itemModel.collection.insertMany(
        Array.from({ length: count }, (_, index) => puzzle(scope[name], index)),
      );
      ids[name] = Object.values(inserted.insertedIds).map(String);
    }
    // Ten seen in the picked Scopes (riddles 6, logic 4) and both of words.
    await ledger.recordPresented(
      { ownerAccountId: HOST, challengeTypeKey: XO, matchId: 'earlier-game' },
      [...ids.riddles.slice(0, 6), ...ids.logic.slice(0, 4), ...ids.words],
      NOW,
    );
    await ledger.recordPresented(
      { ownerAccountId: VETERAN, challengeTypeKey: XO, matchId: 'all-games' },
      [...ids.riddles, ...ids.logic, ...ids.math, ...ids.illusions],
      NOW,
    );
  }, 180_000);

  afterAll(async () => {
    await resetTestDatabase(database);
    await database?.close();
  });

  it('refuses the four Scopes and names the one with the fewest unseen puzzles', async () => {
    const shortfall = await check.checkOccurrence({
      ownerAccountId: HOST,
      worldId: String(WORLD),
      selectedScopeIds: PICKED,
      now: NOW,
    });
    expect(shortfall).toMatchObject({
      challengeTypeSlug: XO,
      scopeId: String(scope.illusions),
      unseen: 1,
      message: 'نطاق الخدع البصرية ما فيه أسئلة كافية، اختر نطاق ثاني',
    });
  });

  it('lets the same four through for an account that has seen nothing', async () => {
    await expect(
      check.checkOccurrence({
        ownerAccountId: 'fresh-account',
        worldId: String(WORLD),
        selectedScopeIds: PICKED,
        now: NOW,
      }),
    ).resolves.toBeUndefined();
  });

  it('hides only the Scope the account has seen to the end', async () => {
    const [puzzles] = await check.scopeAvailability(HOST, [String(WORLD)]);
    expect(puzzles.spentScopeIds).toEqual([String(scope.words)]);
    expect(puzzles.openScopeCount).toBe(4);
    const [fresh] = await check.scopeAvailability('fresh-account', [
      String(WORLD),
    ]);
    expect(fresh.spentScopeIds).toEqual([]);
    expect(fresh.openScopeCount).toBe(5);
  });

  it('does not show XO as «خلّصتوها» while 20 puzzles are unseen, only at 0', async () => {
    const board = (matchId: string) =>
      ({
        id: matchId,
        revision: 1,
        unifiedBoard: () => [
          {
            positionKey: 'o0:slot_3',
            occurrenceIndex: 0,
            worldId: String(WORLD),
            slotKey: WorldChallengeSlotKey.SLOT_3,
            challengeTypeId: String(XO_TYPE),
            challengeTypeSlug: XO,
            status: MatchSlotStatus.AVAILABLE,
          },
        ],
        selectedScopeIds: () => PICKED,
        usedContentItemIds: () => [],
      }) as unknown as Match;

    // The prod case: 20 unseen, 24 needed — short, not finished.
    owner = HOST;
    const unfinished = await availability.positionContentState(
      board('host-match'),
      'session-1',
      NOW,
    );
    expect(unfinished.spent.size).toBe(0);
    expect(unfinished.short.size).toBe(0);

    // Every puzzle of these Scopes seen: now it is finished.
    owner = VETERAN;
    const finished = await availability.positionContentState(
      board('veteran-match'),
      'session-2',
      NOW,
    );
    expect([...finished.spent]).toEqual(['o0:slot_3']);
    owner = HOST;
  });

  describe('a challenge with 0 ready questions in every Scope (Anime closest, 2026-12-16)', () => {
    const CLOSEST_TYPE = new Types.ObjectId();
    const CLOSEST = {
      slotKey: WorldChallengeSlotKey.SLOT_1,
      challengeTypeId: String(CLOSEST_TYPE),
      challengeTypeSlug: 'closest',
      displayName: 'الأقرب',
    };
    beforeAll(() => {
      board = [CLOSEST, ...BOARD];
    });
    afterAll(() => {
      board = BOARD;
    });

    it('keeps the World pickable and lets its Scopes through', async () => {
      const [world] = await check.scopeAvailability('fresh-account', [
        String(WORLD),
      ]);
      expect(world.spentScopeIds).toEqual([]);
      expect(world.openScopeCount).toBe(5);
      await expect(
        check.assertOccurrences(
          'fresh-account',
          [
            {
              occurrenceIndex: 0,
              worldId: String(WORLD),
              selectedScopeIds: PICKED,
            },
          ],
          NOW,
        ),
      ).resolves.toBeUndefined();
    });

    it('still refuses for the challenge the account used up, and only that one', async () => {
      const shortfall = await check.checkOccurrence({
        ownerAccountId: HOST,
        worldId: String(WORLD),
        selectedScopeIds: PICKED,
        now: NOW,
      });
      expect(shortfall?.challengeTypeSlug).toBe(XO);
    });

    it('shows that position as short on the board, not as finished', async () => {
      owner = 'fresh-account';
      const state = await availability.positionContentState(
        {
          id: 'anime-match',
          revision: 1,
          unifiedBoard: () =>
            board.map((slot) => ({
              ...slot,
              positionKey: `0#${slot.slotKey}`,
              occurrenceIndex: 0,
              worldId: String(WORLD),
              status: MatchSlotStatus.AVAILABLE,
            })),
          selectedScopeIds: () => PICKED,
          usedContentItemIds: () => [],
        } as unknown as Match,
        'session-3',
        NOW,
      );
      owner = HOST;
      expect([...state.short]).toEqual(['0#slot_1']);
      expect([...state.spent]).toEqual([]);
    });
  });
});
