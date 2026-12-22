import { ContentItemCompatibilityPolicy } from '../../world-content/domain/content-item-compatibility.policy';
import {
  ChallengeAnswerMode,
  ChallengeFamily,
  ChallengeItemStructure,
  WorldContentStatus,
} from '../../world-content/domain/world-content.constants';
import { CandidateCompatibilityService } from './candidate-compatibility.service';
import { ContentEngineReviewService } from './content-engine-review.service';

/**
 * Candidates stored before the generator dropped repeated accepted answers
 * (20 animal Bomb pictures on 2026-12-20). The canonical policy here is the
 * real one, so its DUPLICATE_ACCEPTED_ANSWER still decides.
 */
const SCOPE_ID = '660000000000000000000010';
const WORLD_ID = '660000000000000000000011';
const BOMB_ID = '660000000000000000000020';
const URL = `/uploads/world-content/content-items/engine-${'a'.repeat(64)}.jpg`;
const actor = { id: 'reviewer-1', email: 'reviewer@example.test' } as never;

const chain = <T>(value: T) => {
  const query = {
    lean: () => query,
    session: () => query,
    limit: () => query,
    select: () => query,
    sort: () => query,
    exec: async () => value,
  };
  return query;
};

const harness = (acceptedAnswers: string[]) => {
  const stored: Record<string, unknown> = {
    _id: 'candidate-db-id',
    candidateId: 'candidate-1',
    jobId: 'job-1',
    ordinal: 0,
    status: 'awaiting_review',
    contextHash: 'ctx',
    draft: {
      prompt: { ar: 'وش هذا الحيوان؟' },
      answerPayload: { mode: 'match', acceptedAnswers },
      media: { type: 'image', assets: [{ url: URL }] },
    },
    factualClaims: ['The picture shows a lion.'],
    findings: [],
    reviewRevision: 1,
    reviewStatus: 'pending',
    // What the engine stores: no Bomb profile exists before the references do.
    compatibilityEvaluation: { status: 'DEFERRED', preDraft: { blockers: [] } },
    humanAssessment: null,
    factVerification: null,
    publishedContentItemId: null,
    reviewEvents: [],
    mediaReviewRevision: 1,
    mediaPlan: [
      {
        slotKey: 'item-image',
        purpose: 'gameplay',
        required: true,
        status: 'resolved',
        asset: { url: URL },
        provenance: { acquisition: 'retrieve', provider: 'wikidata' },
        rights: { status: 'CLEARED', source: 'media-rights' },
        review: {
          status: 'approved',
          assetUrl: URL,
          mediaReviewRevision: 1,
          actorId: 'reviewer-1',
          actorEmail: 'reviewer@example.test',
          at: '2026-12-20T00:00:00.000Z',
        },
        rightsAcknowledgement: null,
        visualCheck: { status: 'clear' },
      },
    ],
  };
  const apply = (update: {
    $set?: Record<string, unknown>;
    $push?: { reviewEvents?: { $each?: unknown[] } };
  }) => {
    Object.assign(stored, update.$set);
    const pushed = update.$push?.reviewEvents;
    if (pushed) {
      stored.reviewEvents = [
        ...(stored.reviewEvents as unknown[]),
        ...(pushed.$each ?? [pushed]),
      ];
    }
    stored.reviewRevision = (stored.reviewRevision as number) + 1;
  };
  const candidates = {
    findOne: jest.fn(() => chain({ ...stored })),
    find: jest.fn(() => chain([])),
    findOneAndUpdate: jest.fn((_filter: unknown, update: never) => {
      apply(update);
      return chain({ ...stored });
    }),
    updateOne: jest.fn(async (_filter: unknown, update: never) => {
      apply(update);
      return { modifiedCount: 1 };
    }),
  };
  const jobs = {
    findById: jest.fn(() =>
      chain({
        _id: 'job-1',
        mechanicKey: 'bomb',
        worldKey: 'animals',
        scopeKey: 'wild',
        status: 'awaiting_review',
      }),
    ),
  };
  const scope = {
    _id: SCOPE_ID,
    worldId: WORLD_ID,
    name: 'Wild',
    slug: 'wild',
    status: WorldContentStatus.ACTIVE,
    excludedChallengeTypeIds: [],
  };
  const contentItems = {
    create: jest.fn<Promise<{ id: string }>, [{ answerPayload: unknown }]>(
      async () => ({ id: 'item-1' }),
    ),
  };
  const connection = {
    startSession: async () => ({
      withTransaction: async (run: () => Promise<void>) => run(),
      endSession: async () => undefined,
    }),
    model: (name: string) => ({
      updateOne: () => chain({ matchedCount: 1 }),
      find: () =>
        chain(
          name === 'World'
            ? [{ _id: WORLD_ID, slug: 'animals', name: 'Animals' }]
            : name === 'Scope'
              ? [scope]
              : [],
        ),
    }),
  };
  const service = new ContentEngineReviewService(
    candidates as never,
    jobs as never,
    {} as never,
    { findOne: () => chain(null), create: jest.fn() } as never,
    connection as never,
    {
      beginBatch: jest.fn(),
      screen: () => ({ passed: true, findings: [] }),
      createSession: () => ({}),
      loadHistoricalScope: async () => ({ status: 'COMPLETE' }),
    } as never,
    new CandidateCompatibilityService(
      new ContentItemCompatibilityPolicy(),
    ) as never,
    contentItems as never,
    {
      findBySlug: async () => ({
        _id: WORLD_ID,
        status: WorldContentStatus.ACTIVE,
      }),
    } as never,
    { findBySlugInWorld: async () => scope } as never,
    {
      findBySlug: async () => ({
        _id: BOMB_ID,
        name: 'Bomb',
        slug: 'bomb',
        family: ChallengeFamily.SIGNATURE,
        itemStructure: ChallengeItemStructure.CONTINUOUS,
        answerMode: ChallengeAnswerMode.MATCH,
        defaultPresentation: { inputType: 'text', timerSeconds: null },
        scoringRuleId: 'bomb',
        status: WorldContentStatus.ACTIVE,
      }),
    } as never,
  );
  // READY is the canonical item's own transition, covered elsewhere.
  jest
    .spyOn(service, 'publishReady')
    .mockResolvedValue({ id: 'item-1' } as never);
  const bulk = () =>
    service.bulkApproveAndPublish(
      { candidates: [{ candidateId: 'candidate-1', expectedRevision: 1 }] },
      actor,
    );
  return { service, contentItems, bulk };
};

describe('ContentEngineReviewService — accepted answers that repeat each other', () => {
  it('publishes a stored candidate without a manual edit, first spellings kept', async () => {
    const { bulk, contentItems } = harness(['الأسد', 'أسد', 'ليث', 'Lion']);

    expect(await bulk()).toEqual({
      approvedCount: 1,
      failedCount: 0,
      results: [
        {
          candidateId: 'candidate-1',
          status: 'approved',
          contentItemId: 'item-1',
        },
      ],
    });
    expect(contentItems.create).toHaveBeenCalledTimes(1);
    expect(contentItems.create.mock.calls[0][0].answerPayload).toMatchObject({
      mode: 'match',
      acceptedAnswers: ['الأسد', 'ليث', 'Lion'],
    });
  });

  it('shows no canonical blocker for it on the review page', async () => {
    const { service } = harness(['الأسد', 'أسد', 'Lion']);
    const detail = (await service.detail('candidate-1')) as unknown as {
      compatibilityEvaluation: { preDraft: { blockers: unknown[] } };
    };
    expect(detail.compatibilityEvaluation.preDraft.blockers).toEqual([]);
  });

  it('names the canonical blockers when a bulk approval is refused', async () => {
    const { bulk, contentItems } = harness(['أسد', '؟']);
    const result = await bulk();

    expect(result.failedCount).toBe(1);
    expect(result.results[0]).toMatchObject({
      status: 'failed',
      errorCode: 'EMPTY_ACCEPTED_ANSWER',
      errorMessage:
        'Candidate is incompatible with canonical World Content (EMPTY_ACCEPTED_ANSWER, BOMB_ITEM_ANSWER_INVALID)',
    });
    expect(contentItems.create).not.toHaveBeenCalled();
  });
});
