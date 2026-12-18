import { ContentEngineReviewService } from './content-engine-review.service';

/**
 * «لا تحرقها» asks for no dish picture since 2026-12-19, and candidates were
 * already waiting for review with a resolved `dish-image` slot. The slot now
 * belongs to no registry entry: it must still open, approve and publish.
 */
const chain = <T>(value: T) => {
  const query = {
    lean: () => query,
    session: () => query,
    limit: () => query,
    sort: () => query,
    exec: async () => value,
  };
  return query;
};

const WORLD_ID = '64b000000000000000000001';
const SCOPE_ID = '64b000000000000000000002';
const MECHANIC_ID = '64b000000000000000000003';
const PICTURE =
  'https://media.example.test/world-content/content-items/engine-a.webp';
const actor = { id: 'reviewer-1', email: 'reviewer@example.test' } as never;

const candidate = (overrides: Record<string, unknown> = {}) => ({
  _id: 'candidate-db-id',
  candidateId: 'candidate-1',
  jobId: 'job-1',
  ordinal: 0,
  status: 'awaiting_review',
  draft: {
    prompt: { ar: 'وش مكوّنات هذا الطبق؟' },
    answerPayload: { mode: 'la_tahriqha' },
    mechanicPayload: {
      variant: 'la-tahriqha',
      dishName: { ar: 'كشري' },
      ingredients: [
        ['رز', true],
        ['عدس', true],
        ['معكرونة', true],
        ['حمص', true],
        ['صلصة طماطم', true],
        ['فول', false],
        ['برغل', false],
        ['لحم مفروم', false],
      ].map(([ar, correct], index) => ({
        localId: `ingredient-${index + 1}`,
        label: { ar },
        correct,
      })),
    },
    revealMedia: {
      type: 'image',
      assets: [{ url: PICTURE, altText: 'صورة كشري' }],
    },
  },
  authoring: {
    mediaIntent: {
      slotKey: 'dish-image',
      subject: 'Koshary',
      subjectAr: 'كشري',
      kind: 'object',
      mustNotShow: [],
      altText: 'صورة كشري',
    },
  },
  mediaPlan: [
    {
      slotKey: 'dish-image',
      purpose: 'decorative',
      required: false,
      status: 'resolved',
      asset: { url: PICTURE, mimetype: 'image/webp' },
      rights: { status: 'UNKNOWN', source: 'unrecorded' },
    },
  ],
  mediaReviewRevision: 1,
  factualClaims: ['claim 1'],
  findings: [],
  reviewRevision: 1,
  reviewStatus: 'pending',
  compatibilityEvaluation: { preDraft: { blockers: [] } },
  humanAssessment: {
    factualState: 'SUPPORTED',
    assessedRevision: 1,
    evidence: [{ url: 'https://example.test/source' }],
  },
  publishedContentItemId: null,
  reviewEvents: [],
  ...overrides,
});

const build = (current: Record<string, unknown>) => {
  const candidates = {
    findOne: jest.fn(() => chain(current)),
    findOneAndUpdate: jest.fn(() => chain(current)),
    updateOne: jest.fn(async () => ({ modifiedCount: 1 })),
  };
  const job = {
    _id: 'job-1',
    mechanicKey: 'la-tahriqha',
    worldKey: 'food',
    scopeKey: 'saudi-gulf-dishes',
    status: 'awaiting_review',
  };
  const jobs = { findById: jest.fn(() => chain(job)) };
  const publications = {
    findOne: jest.fn(() => chain(null)),
    create: jest.fn(async (rows: unknown[]) => rows),
  };
  const screen = {
    beginBatch: jest.fn(),
    screen: jest.fn(() => ({ passed: true, findings: [] })),
    createSession: jest.fn(() => ({})),
    loadHistoricalScope: jest.fn(async () => ({ status: 'COMPLETE' })),
  };
  const compatibility = {
    evaluate: jest.fn(() => ({
      status: 'COMPATIBLE',
      preDraft: { readiness: 'ready', blockers: [], warnings: [] },
      usedCanonicalReferences: true,
      deferredChecks: [],
    })),
  };
  const contentItems = {
    create: jest.fn(async () => ({ id: '64b000000000000000000009' })),
  };
  const worlds = {
    findBySlug: jest.fn(async () => ({ _id: WORLD_ID, status: 'active' })),
  };
  const scopes = {
    findBySlugInWorld: jest.fn(async () => ({
      _id: SCOPE_ID,
      worldId: WORLD_ID,
      name: 'Scope',
      slug: job.scopeKey,
      status: 'active',
      excludedChallengeTypeIds: [],
    })),
  };
  const challengeTypes = {
    findBySlug: jest.fn(async () => ({
      _id: MECHANIC_ID,
      name: 'لا تحرقها',
      slug: 'la-tahriqha',
      status: 'active',
      defaultPresentation: {},
    })),
  };
  const fence = { updateOne: jest.fn(() => chain({ matchedCount: 1 })) };
  const rows: Record<string, unknown> = {
    World: { find: () => chain([{ _id: WORLD_ID, slug: 'food' }]) },
    Scope: { find: () => chain([{ _id: SCOPE_ID, slug: job.scopeKey }]) },
  };
  const connection = {
    startSession: async () => ({
      withTransaction: async (fn: () => Promise<void>) => fn(),
      endSession: async () => undefined,
    }),
    model: (name: string) => rows[name] ?? fence,
  };
  const service = new ContentEngineReviewService(
    candidates as never,
    jobs as never,
    {} as never,
    publications as never,
    connection as never,
    screen as never,
    compatibility as never,
    contentItems as never,
    worlds as never,
    scopes as never,
    challengeTypes as never,
  );
  return { service, candidates, contentItems };
};

describe('a waiting لا تحرقها candidate that already has a dish picture', () => {
  it('opens ready, with nothing blocking', async () => {
    const { service } = build(candidate());
    const detail = (await service.detail('candidate-1')) as unknown as {
      reviewEligibility: {
        mediaReadiness: {
          ready: boolean;
          slots: unknown[];
          blockers: unknown[];
        };
      };
    };
    expect(detail.reviewEligibility.mediaReadiness).toMatchObject({
      ready: true,
      slots: [],
      blockers: [],
    });
  });

  it('approves', async () => {
    const { service, candidates } = build(candidate());
    await service.approve(
      'candidate-1',
      { expectedRevision: 1, explanation: 'reviewed' } as never,
      actor,
    );
    expect(candidates.findOneAndUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ mediaReviewRevision: 1 }),
      expect.objectContaining({
        $set: expect.objectContaining({ reviewStatus: 'approved' }),
      }),
      expect.anything(),
    );
  });

  it('publishes', async () => {
    const { service, contentItems } = build(
      candidate({
        reviewStatus: 'approved',
        reviewDecision: {
          decision: 'approved',
          reviewerId: 'reviewer-1',
          reviewerEmail: 'reviewer@example.test',
          revision: 1,
        },
        reviewEvents: [
          {
            action: 'approved',
            actorId: 'reviewer-1',
            actorEmail: 'reviewer@example.test',
            revision: 1,
          },
        ],
      }),
    );
    await expect(
      service.createDraft('candidate-1', 1, actor),
    ).resolves.toMatchObject({ alreadyCreated: false });
    expect(contentItems.create).toHaveBeenCalledTimes(1);
  });
});
