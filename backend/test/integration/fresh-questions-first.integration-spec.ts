import { Connection, Model, Types } from 'mongoose';
import {
  connectTestDatabase,
  resetTestDatabase,
} from '../helpers/test-database';
import { ContentExposureRepository } from '../../src/modules/match/persistence/content-exposure.repository';
import {
  ContentExposureService,
  MatchContentExhaustedError,
} from '../../src/modules/match/application/content-exposure.service';
import {
  ContentExposureDocument,
  ContentExposureSchema,
} from '../../src/modules/match/persistence/content-exposure.schema';
import { ContentItemSchema } from '../../src/modules/world-content/schemas/content-item.schema';
import { ContentItemRepository } from '../../src/modules/world-content/persistence/content-item.repository';
import { MatchContentSelector } from '../../src/modules/match/application/match-content-selection.service';
import { MatchContentAvailability } from '../../src/modules/match/application/match-content-availability.service';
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
 * Fresh questions first, «احتياطي» as the reserve, never a repeat
 * (owner, 2026-12-11) — against real Mongo, through the real selector and the
 * real exposure ledger.
 *
 * The story is the one the owner described: the same group plays again on the
 * same host account. The first game gets the fresh questions, the next gets the
 * reserve ones instead of anything it already saw, and once both are spent the
 * position is reported as finished rather than replayed.
 */
describe('fresh questions first, reserve as fallback', () => {
  let database: Connection;
  let exposures: ContentExposureService;
  let items: ContentItemRepository;
  let selector: MatchContentSelector;

  const KEY = 'fresh-first';
  const NOW = new Date('2026-12-11T10:00:00.000Z');
  const HOST = 'host-account';
  const OTHER_HOST = 'another-host';
  const RYO = 'read-your-opponent';
  const WORLD = new Types.ObjectId();
  const SCOPE = new Types.ObjectId();
  const RYO_TYPE = new Types.ObjectId();
  let freshIds: string[];
  let reserveIds: string[];

  beforeAll(async () => {
    database = await connectTestDatabase(KEY);
    await resetTestDatabase(database);
    const ledger = database.model(
      ContentExposureDocument.name,
      ContentExposureSchema,
    ) as unknown as Model<ContentExposureDocument>;
    await ledger.syncIndexes();
    exposures = new ContentExposureService(
      new ContentExposureRepository(ledger),
      // The per-World summary is not what this suite is about.
      {
        noteExposed: () => Promise.resolve(),
      } as unknown as WorldRemainingService,
    );
    const itemModel = database.model(
      'ContentItem',
      ContentItemSchema,
      'content_items',
    );
    items = new ContentItemRepository(itemModel as never);
    selector = new MatchContentSelector(items, exposures, {
      findByIds: () => Promise.resolve([{ _id: SCOPE, slug: 'scope' }]),
    } as never);

    const question = (index: number) => ({
      scopeId: SCOPE,
      worldId: WORLD,
      prompt: { ar: `سؤال ${index}` },
      compatibleChallengeTypeIds: [RYO_TYPE],
      answerPayload: {
        mode: ChallengeAnswerMode.MATCH,
        acceptedAnswers: [`a${index}`],
      },
      status: ContentItemStatus.READY,
      isReusableAcrossSessions: false,
    });
    // Written straight to the collection, without the new field at all: this
    // is how every question stored before today looks.
    const inserted = await itemModel.collection.insertMany(
      Array.from({ length: 6 }, (_, index) => question(index + 1)),
    );
    const ids = Object.values(inserted.insertedIds).map(String);
    freshIds = ids.slice(0, 3);
    reserveIds = ids.slice(3);
    // The Admin's bulk switch, on the real collection.
    await expect(items.setFallback(reserveIds, true)).resolves.toBe(3);
  }, 180_000);

  afterAll(async () => {
    await resetTestDatabase(database);
    await database?.close();
  });

  beforeEach(async () => {
    await database.collection('content_exposures').deleteMany({});
  });

  const draw = (ownerAccountId: string, matchId: string) =>
    selector.select({
      matchId,
      occurrenceIndex: 0,
      worldId: String(WORLD),
      selectedScopeIds: [String(SCOPE)],
      slotKey: WorldChallengeSlotKey.SLOT_1,
      challengeTypeId: String(RYO_TYPE),
      requirements: {
        contentItemCount: 3,
        requiresPhones: false,
        isPlayableItem: () => true,
      },
      usedContentItemIds: [],
      exposureScope: { ownerAccountId, challengeTypeKey: RYO, matchId },
      now: NOW,
    });

  /** Draw, then show it to the players, the way a played challenge does. */
  const play = async (ownerAccountId: string, matchId: string) => {
    const drawn = await draw(ownerAccountId, matchId);
    await exposures.recordPresented(
      { ownerAccountId, challengeTypeKey: RYO, matchId },
      drawn,
      NOW,
    );
    return drawn;
  };

  it('treats a question stored before the field existed as fresh', async () => {
    const stored = await database
      .collection('content_items')
      .findOne({ _id: new Types.ObjectId(freshIds[0]) });
    expect(stored).not.toHaveProperty('isFallback');
    expect((await draw(HOST, 'match-probe')).sort()).toEqual(
      [...freshIds].sort(),
    );
  });

  it('gives the same group the reserve questions next game, never a repeat', async () => {
    const first = await play(HOST, 'match-1');
    expect(first.sort()).toEqual([...freshIds].sort());

    // «لعبة ثانية، نفس اللاعبين»: same host account, a new Match.
    const second = await play(HOST, 'match-2');
    expect(second.sort()).toEqual([...reserveIds].sort());
    for (const id of second) expect(first).not.toContain(id);

    // Both tiers spent: the third game is told it has finished them all.
    const error = await draw(HOST, 'match-3').catch((cause: unknown) => cause);
    expect(error).toBeInstanceOf(MatchContentExhaustedError);
  });

  it('still gives another host the fresh questions first', async () => {
    await play(HOST, 'match-1');
    expect((await draw(OTHER_HOST, 'match-other')).sort()).toEqual(
      [...freshIds].sort(),
    );
  });

  it('marks the finished position «خلّصتوها» on the board instead of failing', async () => {
    await play(HOST, 'match-1');
    await play(HOST, 'match-2');

    const positionKey = '0#slot_1';
    const match = {
      id: 'match-3',
      revision: 1,
      unifiedBoard: () => [
        {
          positionKey,
          occurrenceIndex: 0,
          worldId: String(WORLD),
          slotKey: WorldChallengeSlotKey.SLOT_1,
          challengeTypeId: String(RYO_TYPE),
          challengeTypeSlug: RYO,
          status: MatchSlotStatus.AVAILABLE,
        },
      ],
      selectedScopeIds: () => [String(SCOPE)],
      usedContentItemIds: () => [],
    } as unknown as Match;
    const availability = new MatchContentAvailability(
      selector,
      {
        find: () => ({
          launchRequirements: {
            contentItemCount: 3,
            requiresPhones: false,
            isPlayableItem: () => true,
          },
        }),
      } as never,
      { launchabilityFor: () => MatchSlotLaunchability.LAUNCHABLE } as never,
      {
        findById: () => Promise.resolve({ controllerActorId: HOST }),
      } as never,
    );

    const { spent } = await availability.positionContentState(
      match,
      'session-1',
      NOW,
    );
    expect([...spent]).toEqual([positionKey]);
  });

  it('puts a question back in the fresh tier when the Admin switches it back', async () => {
    await expect(items.setFallback([reserveIds[0]], false)).resolves.toBe(1);
    try {
      // Four fresh now, two reserve: three are needed, so the two reserve
      // questions must never be drawn, whatever the shuffle does.
      const fresh = new Set([...freshIds, reserveIds[0]]);
      for (let index = 0; index < 12; index += 1) {
        const drawn = await draw(OTHER_HOST, `match-switch-${index}`);
        expect(drawn.every((id) => fresh.has(id))).toBe(true);
      }
    } finally {
      await items.setFallback([reserveIds[0]], true);
    }
  });
});
