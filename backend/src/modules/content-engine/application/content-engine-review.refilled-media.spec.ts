import type { CandidateMediaSlot } from '../domain/candidate-media-plan';
import { recordMediaReview } from '../domain/candidate-media-plan';
import { ContentEngineReviewService } from './content-engine-review.service';

/**
 * A question the media stage parked (`screened_reject` with a blocking
 * finding) whose picture a reviewer then uploads by hand. Production,
 * 2026-12-19: 16 «وش هالمنتج؟» questions got their picture this way and could
 * never be approved, because a re-screen cleared the finding and kept the
 * status.
 *
 * The store below applies the writes it is given, so each step reads what the
 * service wrote.
 */
type Row = Record<string, any>;

const chain = <T>(value: T) => {
  const query = {
    lean: () => query,
    session: () => query,
    select: () => query,
    limit: () => query,
    sort: () => query,
    exec: async () => value,
  };
  return query;
};

const actor = { id: 'reviewer-1', email: 'reviewer@example.test' } as never;
const URL_A = '/uploads/world-content/content-items/engine-a.webp';

const emptySlot = {
  slotKey: 'item-image',
  purpose: 'gameplay',
  required: true,
  status: 'failed',
  failureReason: 'MEDIA_ANSWER_VISIBLE_IN_ALL',
  asset: null,
};
const uploadedSlot = {
  slotKey: 'item-image',
  purpose: 'gameplay',
  required: true,
  status: 'resolved',
  asset: { url: URL_A },
  rights: { status: 'CLEARED', source: 'media-rights' },
  review: null,
};
const finding = (code: string) => ({
  code,
  severity: 'blocking',
  message: `parked: ${code}`,
});

const parked = (
  code: string | null,
  mediaPlan: unknown[] | null,
  overrides: Row = {},
): Row => ({
  _id: 'candidate-db-id',
  candidateId: 'candidate-1',
  jobId: 'job-1',
  ordinal: 0,
  status: 'screened_reject',
  failureReason: code ? `${code}: parked: ${code}` : null,
  contextHash: 'ctx-hash-1',
  promptVersion: 'v1',
  provider: 'openai',
  model: 'model',
  authoring: {
    assignedSlot: { familyKey: 'food-photo', familyModality: 'image' },
  },
  draft: {
    prompt: { ar: 'وش هالمنتج؟' },
    media: { type: 'image', assets: [{ url: URL_A }] },
    answerPayload: { mode: 'match', acceptedAnswers: ['ليز', "Lay's"] },
  },
  factualClaims: [],
  findings: code ? [finding(code)] : [],
  mediaPlan,
  mediaReviewRevision: 0,
  reviewRevision: 1,
  reviewStatus: 'pending',
  compatibilityEvaluation: { preDraft: { blockers: [] } },
  publishedContentItemId: null,
  reviewEvents: [],
  ...overrides,
});

const build = (initial: Row, screenFindings: unknown[] = []) => {
  const store = { row: initial };
  const candidates = {
    findOne: jest.fn(() => chain(store.row)),
    find: jest.fn(() => chain([])),
    findOneAndUpdate: jest.fn((_filter: Row, update: Row) => {
      const pushed = update.$push?.reviewEvents;
      const next: Row = { ...store.row, ...(update.$set ?? {}) };
      for (const [key, by] of Object.entries(update.$inc ?? {}))
        next[key] = (next[key] ?? 0) + (by as number);
      if (pushed)
        next.reviewEvents = [
          ...(next.reviewEvents ?? []),
          ...(pushed.$each ?? [pushed]),
        ];
      store.row = next;
      return chain(next);
    }),
    updateOne: jest.fn(async () => ({ modifiedCount: 1 })),
  };
  const job = {
    _id: 'job-1',
    mechanicKey: 'bomb',
    worldKey: 'world',
    scopeKey: 'scope',
    status: 'awaiting_review',
  };
  const screen = {
    beginBatch: jest.fn(),
    // Like the real text screen: it knows nothing about media.
    screen: jest.fn(() => ({
      passed: screenFindings.length === 0,
      findings: [...screenFindings],
    })),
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
  const models: Row = {
    World: {
      find: () =>
        chain([
          { _id: '111111111111111111111111', slug: 'world', name: 'World' },
        ]),
    },
    Scope: {
      find: () =>
        chain([
          { _id: '222222222222222222222222', slug: 'scope', name: 'Scope' },
        ]),
    },
  };
  const fence = { updateOne: () => chain({ matchedCount: 1 }) };
  const service = new ContentEngineReviewService(
    candidates as never,
    { findById: () => chain(job) } as never,
    {} as never,
    { findOne: () => chain(null) } as never,
    {
      startSession: async () => ({
        withTransaction: async (fn: () => Promise<void>) => fn(),
        endSession: async () => undefined,
      }),
      model: (name: string) => models[name] ?? fence,
    } as never,
    screen as never,
    compatibility as never,
    { create: jest.fn() } as never,
    {
      findBySlug: async () => ({
        _id: '111111111111111111111111',
        status: 'active',
      }),
    } as never,
    {
      findBySlugInWorld: async () => ({
        _id: '222222222222222222222222',
        worldId: '111111111111111111111111',
        name: 'Scope',
        slug: 'scope',
        status: 'active',
        excludedChallengeTypeIds: [],
      }),
    } as never,
    {
      findBySlug: async () => ({
        _id: '333333333333333333333333',
        name: 'Bomb',
        slug: 'bomb',
        status: 'active',
      }),
    } as never,
  );
  const rescreen = () =>
    service.rescreenCandidate(
      'candidate-1',
      store.row.reviewRevision as number,
      actor,
    );
  // Exactly what bulkApproveAndPublish and the quick-review button send.
  const quickApprove = () =>
    service.approve(
      'candidate-1',
      {
        expectedRevision: store.row.reviewRevision,
        assessmentBasis: 'HUMAN_DIRECT_REVIEW',
        readyPublicationAuthorized: true,
      } as never,
      actor,
    );
  const approvePicture = () => {
    const reviewed = recordMediaReview(
      {
        mediaPlan: store.row.mediaPlan as CandidateMediaSlot[],
        mediaReviewRevision: store.row.mediaReviewRevision as number,
      },
      {
        slotKey: 'item-image',
        expectedMediaReviewRevision: store.row.mediaReviewRevision as number,
        status: 'approved',
        actorId: 'reviewer-1',
        actorEmail: 'reviewer@example.test',
        at: new Date(),
      },
    );
    store.row = {
      ...store.row,
      mediaPlan: reviewed.mediaPlan,
      mediaReviewRevision: reviewed.mediaReviewRevision,
    };
  };
  /** A non-material edit: only metadata notes change. */
  const editNotes = () =>
    service.edit(
      'candidate-1',
      {
        expectedRevision: store.row.reviewRevision,
        explanation: 'typo',
        draft: { ...store.row.draft, metadata: { notes: 'typo' } },
      } as never,
      actor,
    );
  return { service, store, rescreen, editNotes, quickApprove, approvePicture };
};

/** The quick-review refusal for a status or finding that blocks. */
const BLOCKED = {
  response: {
    code: 'QUICK_REVIEW_INELIGIBLE',
    reasons: expect.arrayContaining(['توجد ملاحظات مانعة.']),
  },
};

const codes = (row: Row) => row.findings.map((f: Row) => f.code);

describe('a parked question whose media was filled by hand', () => {
  describe.each(['rescreen', 'editNotes'] as const)('%s', (action) => {
    it.each(['PICTURE_REQUIRED_NOT_FOUND', 'AUDIO_REQUIRED_NOT_FOUND'])(
      'returns to review once the slot parked by %s is filled',
      async (code) => {
        const harness = build(parked(code, [uploadedSlot]));
        await harness[action]();
        expect(harness.store.row.status).toBe('awaiting_review');
        expect(codes(harness.store.row)).toEqual([]);
      },
    );

    it.each([
      ['an empty slot', [emptySlot]],
      ['no media plan at all', null],
    ])('stays blocked, with its reason, for %s', async (_label, plan) => {
      const harness = build(parked('PICTURE_REQUIRED_NOT_FOUND', plan));
      await harness[action]();
      expect(harness.store.row.status).toBe('screened_reject');
      expect(codes(harness.store.row)).toEqual(['PICTURE_REQUIRED_NOT_FOUND']);
    });

    it('stays blocked when an earlier re-screen already lost the finding', async () => {
      const harness = build(
        parked('PICTURE_REQUIRED_NOT_FOUND', [emptySlot], { findings: [] }),
      );
      await harness[action]();
      expect(harness.store.row.status).toBe('screened_reject');
      expect(codes(harness.store.row)).toEqual(['PICTURE_REQUIRED_NOT_FOUND']);
    });

    it.each([
      'PICTURE_SUBJECT_REPEATED_IN_BATCH',
      'PICTURE_FILE_REPEATED_IN_BATCH',
    ])('does not release a question parked for %s', async (code) => {
      const harness = build(parked(code, [uploadedSlot]));
      await harness[action]();
      expect(harness.store.row.status).toBe('screened_reject');
      expect(codes(harness.store.row)).toEqual([code]);
    });

    it('stays blocked when the fresh text screen fails', async () => {
      const harness = build(
        parked('PICTURE_REQUIRED_NOT_FOUND', [uploadedSlot]),
        [finding('PROMPT_TOO_LONG')],
      );
      await harness[action]();
      expect(harness.store.row.status).toBe('screened_reject');
      expect(codes(harness.store.row)).toEqual(['PROMPT_TOO_LONG']);
    });

    it.each(['fact_blocked', 'generation_failed', 'screened_pass'])(
      'leaves a %s candidate as it is',
      async (status) => {
        const harness = build(parked(null, [uploadedSlot], { status }));
        await harness[action]();
        expect(harness.store.row.status).toBe(status);
      },
    );

    it('reads an old failure reason no more once the question was rewritten', async () => {
      const harness = build(
        parked('PICTURE_SUBJECT_REPEATED_IN_BATCH', [uploadedSlot], {
          findings: [],
          reviewEvents: [
            { action: 'edited', details: { materialChange: true } },
          ],
        }),
      );
      await harness[action]();
      expect(harness.store.row.status).toBe('awaiting_review');
    });

    it('returns a question whose fact check found a contradiction to fact_blocked', async () => {
      const harness = build(
        parked('PICTURE_REQUIRED_NOT_FOUND', [uploadedSlot], {
          factVerification: { state: 'CONTRADICTED' },
        }),
      );
      await harness[action]();
      expect(harness.store.row.status).toBe('fact_blocked');
    });
  });

  it('does not release a question screened out for compatibility blockers', async () => {
    const harness = build(
      parked(null, [uploadedSlot], {
        compatibilityEvaluation: {
          preDraft: { blockers: [{ code: 'X', message: 'x' }] },
        },
      }),
    );
    await harness.rescreen();
    expect(harness.store.row.status).toBe('screened_reject');
  });

  it('can be quick-approved after the re-screen, and only once a person approved the picture', async () => {
    const harness = build(parked('PICTURE_REQUIRED_NOT_FOUND', [uploadedSlot]));
    await expect(harness.quickApprove()).rejects.toMatchObject(BLOCKED);

    const before = (await harness.rescreen()) as Row;
    expect(before.reviewEligibility.quickReview).toMatchObject({
      eligible: false,
      eligibleWithMediaSteps: true,
      mediaSteps: [{ slotKey: 'item-image', review: true }],
    });
    await expect(harness.quickApprove()).rejects.toMatchObject({
      response: { reasons: ['الوسائط أو حقوقها غير جاهزة.'] },
    });
    expect(harness.store.row.reviewStatus).toBe('pending');

    harness.approvePicture();
    const after = (await harness.service.detail('candidate-1')) as Row;
    expect(after.reviewEligibility.quickReview).toMatchObject({
      eligible: true,
      reasons: [],
    });
    await harness.quickApprove();
    expect(harness.store.row.reviewStatus).toBe('approved');
  });

  it('cannot be quick-approved while the slot is empty', async () => {
    const harness = build(parked('PICTURE_REQUIRED_NOT_FOUND', [emptySlot]));
    const detail = (await harness.rescreen()) as Row;
    expect(detail.reviewEligibility.quickReview).toMatchObject({
      eligible: false,
      eligibleWithMediaSteps: false,
    });
    await expect(harness.quickApprove()).rejects.toMatchObject(BLOCKED);
  });
});
