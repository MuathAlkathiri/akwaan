import { ContentEngineReviewService } from './content-engine-review.service';

/** The real approve, draft and publish steps over one question kept in memory. */
const chain = <T>(value: () => T) => {
  const query: any = {
    lean: () => query,
    session: () => query,
    limit: () => query,
    sort: () => query,
    select: () => query,
    exec: async () => value(),
    then: (ok: any, no: any) => Promise.resolve(value()).then(ok, no),
  };
  return query;
};
const actor = { id: 'owner-1', email: 'owner@example.test' } as never;
const AGAINST = {
  state: 'CONTRADICTED',
  claims: [
    {
      state: 'CONTRADICTED',
      evidence: [
        {
          relation: 'contradicts',
          excerpt: 'no',
          sourceName: 'A',
          url: 'https://a.test',
        },
      ],
    },
  ],
};
const SHOWN = 'البحث لقى كلام يخالف الجواب. حدّث الصفحة واقرأه، وبعدها قرّر.';
const WAIT = 'باقي نفحص هذا السؤال. حدّث الصفحة بعد ما تخلص الدفعة.';

const apply = (doc: any, update: any) => {
  for (const [k, v] of Object.entries(update.$set ?? {})) doc[k] = v;
  for (const [k, v] of Object.entries(update.$inc ?? {}))
    doc[k] = (doc[k] ?? 0) + (v as number);
  for (const [k, v] of Object.entries(update.$push ?? {}))
    doc[k] = [...(doc[k] ?? []), ...((v as any)?.$each ?? [v])];
};
const build = (
  over: Record<string, unknown> = {},
  jobStatus = 'awaiting_review',
  jobOver: Record<string, unknown> = {},
) => {
  const doc: any = {
    _id: 'db-1',
    candidateId: 'c',
    jobId: 'job-1',
    ordinal: 0,
    status: 'awaiting_review',
    draft: {
      prompt: { ar: 'من فاز بكأس العالم 2010؟' },
      answerPayload: {
        mode: 'multiple_choice',
        options: [
          { id: 'a', label: { ar: 'إسبانيا' } },
          { id: 'b', label: { ar: 'هولندا' } },
        ],
        correctOptionId: 'a',
      },
    },
    factualClaims: ['claim'],
    findings: [],
    reviewRevision: 1,
    reviewStatus: 'pending',
    compatibilityEvaluation: { preDraft: { blockers: [] } },
    humanAssessment: null,
    publishedContentItemId: null,
    reviewEvents: [],
    reviewDecision: null,
    factVerification: null,
    ...over,
  };
  const job = {
    _id: 'job-1',
    mechanicKey: 'read-your-opponent',
    worldKey: 'football',
    scopeKey: 'world-cup',
    status: jobStatus,
    ...jobOver,
  };
  let link: any = null;
  let item: any = null;
  const reads: Array<() => void> = [];
  const candidates = {
    findOne: jest.fn(() => {
      const before = reads.shift();
      return chain(() => {
        before?.();
        return structuredClone(doc);
      });
    }),
    findOneAndUpdate: jest.fn((_f: any, u: any) => {
      apply(doc, u);
      return chain(() => structuredClone(doc));
    }),
    updateOne: jest.fn((_f: any, u: any) => {
      apply(doc, u);
      return chain(() => ({ matchedCount: 1, modifiedCount: 1 }));
    }),
    find: jest.fn(() => chain(() => [])),
  };
  const contentItems = {
    create: jest.fn(async (dto: any) => {
      item = {
        ...JSON.parse(JSON.stringify(dto)),
        worldId: '65a000000000000000000001',
        id: 'item-1',
        status: 'draft',
        readiness: { blockers: [] },
      };
      return item;
    }),
    update: jest.fn(async (_id: string, u: any) => {
      Object.assign(item, u);
      return item;
    }),
    findOne: jest.fn(async () => item),
  };
  const service = new ContentEngineReviewService(
    candidates as never,
    { findById: () => chain(() => job) } as never,
    {} as never,
    {
      findOne: () => chain(() => link),
      create: async ([row]: any[]) => {
        link = row;
      },
    } as never,
    {
      startSession: async () => ({
        withTransaction: async (work: () => Promise<void>) => work(),
        endSession: async () => undefined,
      }),
      model: (name: string) =>
        name === 'World'
          ? {
              find: () =>
                chain(() => [
                  { _id: '65a000000000000000000001', slug: 'football' },
                ]),
            }
          : name === 'Scope'
            ? {
                find: () =>
                  chain(() => [
                    { _id: '65a000000000000000000002', slug: 'world-cup' },
                  ]),
              }
            : {
                updateOne: () => chain(() => ({ matchedCount: 1 })),
                find: () => chain(() => []),
                findById: () => chain(() => null),
              },
    } as never,
    {
      createSession: () => ({}),
      loadHistoricalScope: async (_: unknown, s: object) => {
        Object.assign(s, { historicalRecords: [] });
        return { status: 'COMPLETE' };
      },
      screen: () => ({ passed: true, findings: [] }),
    } as never,
    {
      evaluate: () => ({
        status: 'COMPATIBLE',
        preDraft: { readiness: 'ready', blockers: [], warnings: [] },
        usedCanonicalReferences: true,
        deferredChecks: [],
      }),
    } as never,
    contentItems as never,
    {
      findBySlug: async () => ({
        _id: '65a000000000000000000001',
        status: 'active',
      }),
    } as never,
    {
      findBySlugInWorld: async () => ({
        _id: '65a000000000000000000002',
        worldId: '65a000000000000000000001',
        name: 'Scope',
        slug: 'world-cup',
        status: 'active',
        excludedChallengeTypeIds: [],
      }),
    } as never,
    {
      findBySlug: async () => ({
        _id: '65a000000000000000000003',
        name: 'RYO',
        slug: 'read-your-opponent',
        family: 'RYO',
        itemStructure: 'discrete-triple',
        answerMode: 'multiple_choice',
        defaultPresentation: { inputType: 'multiple-choice' },
        scoringRuleId: 'ryo',
        status: 'active',
      }),
    } as never,
  );
  const tap = async (searchContradictionShown?: boolean) =>
    (
      await service.bulkApproveAndPublish(
        {
          candidates: [
            {
              candidateId: 'c',
              expectedRevision: doc.reviewRevision,
              searchContradictionShown,
            },
          ],
        } as never,
        actor,
      )
    ).results[0];
  return {
    doc,
    service,
    contentItems,
    tap,
    reads,
    live: () => item?.status === 'ready',
  };
};
const direct = {
  assessmentBasis: 'HUMAN_DIRECT_REVIEW' as const,
  readyPublicationAuthorized: true,
};

describe('a question the search disagrees with is published only with its warning in view', () => {
  it('one tap: refused without the field, and nothing is written; published with it, and recorded', async () => {
    const t = build({ status: 'fact_blocked', factVerification: AGAINST });
    const before = structuredClone(t.doc);
    expect(await t.tap()).toEqual({
      candidateId: 'c',
      status: 'failed',
      errorCode: 'SEARCH_CONTRADICTION_NOT_SHOWN',
      errorMessage: SHOWN,
    });
    expect(await t.tap(false)).toMatchObject({ status: 'failed' });
    expect(t.doc).toEqual(before); // not even publishFailure
    expect(await t.tap(true)).toEqual({
      candidateId: 'c',
      status: 'approved',
      contentItemId: 'item-1',
    });
    expect(t.live()).toBe(true);
    expect(t.doc.reviewDecision).toMatchObject({
      automatedContradictionOverridden: true,
    });
    const ev = (a: string) =>
      t.doc.reviewEvents.find((e: any) => e.action === a).details;
    expect(ev('approved')).toMatchObject({
      automatedContradictionOverridden: true,
    });
    expect(ev('ready_published')).toMatchObject({
      automatedContradictionOverridden: true,
    });
  });

  it('a clean question needs no field, and a field sent for nothing overrides nothing', async () => {
    const t = build({ factVerification: { state: 'SUPPORTED', claims: [] } });
    expect(await t.tap(true)).toMatchObject({ status: 'approved' });
    expect(t.doc.reviewDecision).toMatchObject({
      automatedContradictionOverridden: false,
    });
    expect(
      await build({
        factVerification: { state: 'SUPPORTED', claims: [] },
      }).tap(),
    ).toMatchObject({ status: 'approved' });
  });

  it('accepted before and never published: each tap needs it again, and a refusal leaves no draft', async () => {
    const t = build({ status: 'fact_blocked', factVerification: AGAINST });
    await t.service.approve(
      'c',
      { expectedRevision: 1, ...direct, searchContradictionShown: true },
      actor,
    );
    t.doc.publishFailure = { code: 'Conflict', message: 'x', revision: 2 };
    const before = structuredClone(t.doc);
    expect(await t.tap()).toMatchObject({
      status: 'failed',
      errorMessage: SHOWN,
    });
    expect(t.contentItems.create).not.toHaveBeenCalled();
    expect(t.doc).toEqual(before);
    expect(await t.tap(true)).toMatchObject({ status: 'approved' });
    expect(t.doc.reviewEvents.at(-1).details).toMatchObject({
      automatedContradictionOverridden: true,
    });
  });

  it('the single routes ask too: approve, draft, publish', async () => {
    const t = build({ status: 'fact_blocked', factVerification: AGAINST });
    const refusal = {
      status: 400,
      response: {
        code: 'SEARCH_CONTRADICTION_NOT_SHOWN',
        message: SHOWN,
        issues: [{ message: SHOWN }],
      },
    };
    await expect(
      t.service.approve('c', { expectedRevision: 1, ...direct }, actor),
    ).rejects.toMatchObject(refusal);
    expect(t.doc.reviewStatus).toBe('pending');
    await t.service.approve(
      'c',
      { expectedRevision: 1, ...direct, searchContradictionShown: true },
      actor,
    );
    await expect(t.service.createDraft('c', 2, actor)).rejects.toMatchObject(
      refusal,
    );
    expect(t.contentItems.create).not.toHaveBeenCalled();
    await t.service.createDraft('c', 2, actor, true);
    await expect(t.service.publishReady('c', 3, actor)).rejects.toMatchObject(
      refusal,
    );
    expect(t.live()).toBe(false);
    await t.service.publishReady('c', 3, actor, true);
    expect(t.live()).toBe(true);
  });

  it('a contradiction stored between the read and the transaction is caught', async () => {
    const t = build({ status: 'screened_pass' });
    let n = 0;
    // The third read is the one inside the approval transaction.
    t.reads.push(
      () => {
        n++;
      },
      () => {
        n++;
      },
      () => {
        n++;
        t.doc.factVerification = AGAINST;
        t.doc.status = 'fact_blocked';
      },
    );
    const r = await t.tap();
    expect(r).toMatchObject({
      status: 'failed',
      errorCode: 'SEARCH_CONTRADICTION_NOT_SHOWN',
    });
    expect(n).toBe(3);
    expect(t.doc.reviewStatus).toBe('pending');
  });
});

describe('a refused accept leaves the picture as it was', () => {
  it.each([
    [
      'contradicted',
      { status: 'fact_blocked', factVerification: AGAINST },
      'awaiting_review',
    ],
    ['not checked yet', { status: 'screened_pass' }, 'leased'],
  ])('%s: no media review is recorded', async (_name, over, jobStatus) => {
    const t = build(
      {
        ...over,
        mediaPlan: [
          {
            slotKey: 'item-image',
            purpose: 'gameplay',
            required: true,
            status: 'resolved',
            asset: { url: '/uploads/a.png' },
            provenance: { provider: 'akwaan-composer' },
            rights: { status: 'CLEARED' },
          },
        ],
      },
      jobStatus,
    );
    const recordReview = jest.fn(async () => ({ mediaReviewRevision: 1 }));
    const { results } = await t.service.bulkApproveAndPublish(
      { candidates: [{ candidateId: 'c', expectedRevision: 1 }] },
      actor,
      { recordReview } as never,
    );
    expect(results[0]).toMatchObject({
      status: 'failed',
      errorCode: expect.stringMatching(/^SEARCH_/),
    });
    expect(recordReview).not.toHaveBeenCalled();
  });
});

describe('a question whose own search has not finished waits for it', () => {
  it.each(['queued', 'leased'])(
    '%s and not checked: refused everywhere, with or without the field',
    async (status) => {
      const t = build({ status: 'screened_pass' }, status);
      const before = structuredClone(t.doc);
      for (const shown of [undefined, true])
        expect(await t.tap(shown)).toEqual({
          candidateId: 'c',
          status: 'failed',
          errorCode: 'SEARCH_NOT_FINISHED',
          errorMessage: WAIT,
        });
      await expect(
        t.service.approve(
          'c',
          { expectedRevision: 1, explanation: 'x' },
          actor,
        ),
      ).rejects.toThrow();
      expect(t.doc).toEqual(before);
      const { quickReview, approvalBlockers } = (await t.service.detail('c'))
        .reviewEligibility;
      expect(quickReview).toMatchObject({
        eligible: false,
        eligibleWithMediaSteps: false,
        reasons: [WAIT],
      });
      expect(approvalBlockers).toContain(WAIT);
    },
  );

  it('checked, in a batch still working on others: accepted', async () => {
    expect(
      await build(
        { factVerification: { state: 'SUPPORTED', claims: [] } },
        'leased',
      ).tap(),
    ).toMatchObject({ status: 'approved' });
    expect(
      await build(
        { status: 'fact_blocked', factVerification: AGAINST },
        'leased',
      ).tap(true),
    ).toMatchObject({ status: 'approved' });
  });

  it('a cancelled batch that went back to the queue checks nothing more: accepted', async () => {
    const t = build({ status: 'screened_pass' }, 'queued', {
      cancellationRequested: true,
    });
    expect(await t.tap()).toMatchObject({ status: 'approved' });
  });

  it.each(['awaiting_review', 'completed', 'failed', 'cancelled'])(
    '%s and never checked: accepted, as today',
    async (status) => {
      expect(
        await build({ status: 'screened_pass' }, status).tap(),
      ).toMatchObject({ status: 'approved' });
    },
  );
});
