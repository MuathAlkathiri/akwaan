import { ContentEngineReviewService } from './content-engine-review.service';

type Row = Record<string, unknown>;

/** The values at a dotted path; an array on the way gives one per element. */
const valuesAt = (row: unknown, path: string): unknown[] =>
  path
    .split('.')
    .reduce<unknown[]>(
      (found, key) =>
        found
          .flatMap((value) => (Array.isArray(value) ? value : [value]))
          .map((value) => (value as Row | null | undefined)?.[key]),
      [row],
    );

/** The few MongoDB operators the inbox filter uses, with their real meaning. */
const matches = (row: Row, filter: Row): boolean =>
  Object.entries(filter).every(([key, want]) => {
    if (key === '$or')
      return (want as Row[]).some((part) => matches(row, part));
    if (key === '$and')
      return (want as Row[]).every((part) => matches(row, part));
    const values: unknown[] = valuesAt(row, key).map((value) => value ?? null);
    if (want && typeof want === 'object') {
      return Object.entries(want as Row).every(([operator, operand]) => {
        if (operator === '$in')
          return values.some((value) => (operand as unknown[]).includes(value));
        if (operator === '$ne') return !values.includes(operand);
        throw new Error(`Unsupported operator ${operator}`);
      });
    }
    return values.includes(want);
  });

const collection = (rows: Row[]) => ({
  find: jest.fn((filter: Row) => {
    let found = rows.filter((row) => matches(row, filter));
    const query = {
      sort: () => query,
      select: () => query,
      limit: (count: number) => {
        found = found.slice(0, count);
        return query;
      },
      lean: () => query,
      exec: async () => found,
    };
    return query;
  }),
});

const job = (id: string, over: Row = {}): Row => ({
  _id: id,
  mechanicKey: 'read-your-opponent',
  worldKey: 'animals',
  scopeKey: 'birds',
  status: 'awaiting_review',
  ...over,
});

const candidate = (candidateId: string, over: Row = {}): Row => ({
  _id: `db-${candidateId}`,
  candidateId,
  jobId: 'job-1',
  status: 'awaiting_review',
  draft: {
    prompt: { ar: 'من فاز؟' },
    answerPayload: {
      mode: 'multiple_choice',
      options: [
        { id: 'a', label: { ar: 'أ' } },
        { id: 'b', label: { ar: 'ب' } },
      ],
      correctOptionId: 'a',
    },
  },
  findings: [],
  reviewRevision: 1,
  reviewStatus: 'pending',
  compatibilityEvaluation: { preDraft: { blockers: [] } },
  publishedContentItemId: null,
  reviewDecision: null,
  reviewEvents: [],
  createdAt: new Date('2026-12-01T00:00:00Z'),
  ...over,
});

const accepted = {
  reviewStatus: 'approved',
  reviewRevision: 2,
  reviewDecision: { readyPublicationAuthorized: true },
  reviewEvents: [{ action: 'approved' }],
};

const build = (candidates: Row[], jobs: Row[] = [job('job-1')]) => {
  const jobModel = collection(jobs);
  const service = new ContentEngineReviewService(
    collection(candidates) as never,
    jobModel as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
  );
  return { service, jobModel };
};

const idsOf = (inbox: { entries: Array<{ candidateId: string }> }) =>
  inbox.entries.map((entry) => entry.candidateId).sort();

describe('the review inbox', () => {
  it('lists pending and accepted-but-unpublished, and nothing else', async () => {
    const { service } = build([
      candidate('pending'),
      candidate('no-draft', accepted),
      candidate('draft-only', {
        ...accepted,
        publishedContentItemId: 'item-1',
        reviewEvents: [{ action: 'approved' }, { action: 'draft_created' }],
      }),
      candidate('published', {
        ...accepted,
        publishedContentItemId: 'item-2',
        reviewEvents: [
          { action: 'approved' },
          { action: 'draft_created' },
          { action: 'ready_published' },
        ],
      }),
      candidate('approved-only', {
        ...accepted,
        reviewDecision: { readyPublicationAuthorized: false },
      }),
      candidate('rejected', { reviewStatus: 'rejected' }),
      candidate('screened-out', { status: 'screened_reject' }),
    ]);

    const inbox = await service.inbox({});

    expect(idsOf(inbox)).toEqual(['draft-only', 'no-draft', 'pending']);
    expect(inbox.counts).toEqual({
      ready: 1,
      publish_failed: 2,
      needs_work: 0,
    });
    expect(inbox.entries[0]).toEqual({
      candidateId: 'pending',
      worldKey: 'animals',
      scopeKey: 'birds',
      mechanicKey: 'read-your-opponent',
      section: 'ready',
      createdAt: '2026-12-01T00:00:00.000Z',
    });
  });

  it('puts what one tap cannot settle in needs_work', async () => {
    const { service } = build([candidate('no-answer', { draft: null })]);
    expect((await service.inbox({})).counts.needs_work).toBe(1);
  });

  it('hides a batch that is still running', async () => {
    const rows = [candidate('half-checked')];
    for (const status of ['queued', 'leased']) {
      const running = build(rows, [job('job-1', { status })]).service;
      expect((await running.inbox({})).entries).toEqual([]);
      expect(await running.inboxCards(['half-checked'])).toEqual([]);
    }
    const { service } = build(rows);
    expect(idsOf(await service.inbox({}))).toEqual(['half-checked']);
  });

  it('hides a question whose job is gone', async () => {
    const { service } = build([candidate('orphan', { jobId: 'gone' })]);
    expect((await service.inbox({})).entries).toEqual([]);
  });

  it('is not capped at 200', async () => {
    const { service } = build(
      Array.from({ length: 230 }, (_, index) => candidate(`c-${index}`)),
    );
    expect((await service.inbox({})).entries).toHaveLength(230);
  });

  it('narrows by World and challenge', async () => {
    const { service, jobModel } = build(
      [
        candidate('bird'),
        candidate('bird-closest', { jobId: 'job-2' }),
        candidate('film', { jobId: 'job-3' }),
      ],
      [
        job('job-1'),
        job('job-2', { mechanicKey: 'closest' }),
        job('job-3', { worldKey: 'movies' }),
      ],
    );
    expect(idsOf(await service.inbox({ worldKey: 'animals' }))).toEqual([
      'bird',
      'bird-closest',
    ]);
    expect(
      idsOf(
        await service.inbox({
          worldKey: 'animals',
          mechanicKey: 'read-your-opponent',
        }),
      ),
    ).toEqual(['bird']);
    expect(jobModel.find).toHaveBeenLastCalledWith(
      expect.objectContaining({ _id: { $in: ['job-1', 'job-2', 'job-3'] } }),
    );
  });

  it('cards keep the asked order and skip a decided one', async () => {
    const { service } = build([
      candidate('a'),
      candidate('b'),
      candidate('decided', { reviewStatus: 'rejected' }),
    ]);
    const cards = await service.inboxCards(['b', 'decided', 'a', 'b', 'none']);
    expect(cards.map((card) => (card as Row).candidateId)).toEqual(['b', 'a']);
    expect(cards[0]).toMatchObject({
      reviewEligibility: { quickReview: { eligible: true } },
      job: { worldKey: 'animals', scopeKey: 'birds' },
    });
  });

  describe('why an accepted question did not publish', () => {
    const cardOf = async (over: Row) =>
      (
        await build([candidate('c', over)]).service.inboxCards(['c'])
      )[0] as unknown as Row;

    it('a retry depends on what the refusal is about', async () => {
      const refusal = (code: string) =>
        cardOf({ publishFailure: { code, message: 'x', revision: 1 } });
      expect(await refusal('MENTIONS_ISRAEL')).toMatchObject({
        publishFailure: { code: 'MENTIONS_ISRAEL', retry: false },
      });
      // The other question can go; this one keeps its accept button.
      expect(await refusal('DUPLICATE_HISTORICAL_CONTENT')).toMatchObject({
        publishFailure: { code: 'DUPLICATE_HISTORICAL_CONTENT', retry: true },
      });
      for (const code of [
        'Conflict',
        'MongoServerError',
        'HISTORICAL_VERIFICATION_INCOMPLETE',
      ])
        expect(
          await cardOf({ publishFailure: { code, message: 'x', revision: 1 } }),
        ).toMatchObject({ publishFailure: { retry: true } });
    });

    it('a refusal about the picture offers a retry once the question can be accepted', async () => {
      for (const code of ['MEDIA_NOT_READY', 'QUICK_REVIEW_INELIGIBLE']) {
        const publishFailure = { code, message: 'x', revision: 1 };
        expect(await cardOf({ publishFailure })).toMatchObject({
          publishFailure: { retry: true },
        });
        expect(await cardOf({ publishFailure, draft: null })).toMatchObject({
          publishFailure: { retry: false },
        });
      }
      expect(
        await cardOf({
          publishFailure: {
            code: 'MEDIA_REVISION_CONFLICT',
            message: 'x',
            revision: 1,
          },
        }),
      ).toMatchObject({ publishFailure: { retry: true } });
    });

    it('the refusal of a rule that is gone is not shown, and nothing publishes by itself', async () => {
      const old = {
        ...accepted,
        publishFailure: {
          code: 'Conflict',
          message: 'Contradictory factual evidence requires detailed review',
          revision: 2,
        },
      };
      expect((await cardOf(old)).publishFailure).toBeNull();
      const inbox = await build([candidate('c', old)]).service.inbox({});
      expect(inbox.counts.publish_failed).toBe(1);
    });

    it('a refusal from before an edit or a re-check is not shown', async () => {
      const edited = {
        reviewRevision: 2,
        publishFailure: {
          code: 'DUPLICATE_HISTORICAL_CONTENT',
          message: 'x',
          revision: 1,
        },
      };
      expect((await cardOf(edited)).publishFailure).toBeNull();
    });
  });

  it('says only that compatibility has blockers, with no code and no English', async () => {
    const { service } = await build([
      candidate('c', {
        compatibilityEvaluation: {
          preDraft: {
            blockers: [{ code: 'CONTENT_SCOPE_ARCHIVED', message: 'Archived' }],
          },
        },
      }),
    ]);
    const [card] = (await service.inboxCards(['c'])) as unknown as Row[];
    expect(card.reviewEligibility).toMatchObject({
      quickReview: { reasons: ['التوافق فيه موانع.'] },
    });
  });

  it('every screen that can accept gets what the search found against it', async () => {
    const { service } = build([
      candidate('against', {
        status: 'fact_blocked',
        factVerification: {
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
        },
      }),
      candidate('fine'),
    ]);
    // The batch page and the voice screen read the list; the inbox its cards.
    for (const rows of [
      await service.inboxCards(['against', 'fine']),
      await service.list({}),
    ]) {
      const [against, fine] = rows as unknown as Row[];
      expect(against.searchContradiction).toEqual({
        sources: [{ name: 'A', url: 'https://a.test', excerpt: 'no' }],
      });
      expect(fine.searchContradiction).toBeNull();
    }
  });
});
