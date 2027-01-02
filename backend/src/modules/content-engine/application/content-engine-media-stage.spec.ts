import { ContentEngineOrchestratorService } from './content-engine-orchestrator.service';
import {
  AmbiguousProviderOutcomeError,
  ENGINE_PIPELINE_STAGES,
} from '../domain/content-engine.constants';
import { EffectiveRuleSet } from '../domain/effective-rules';

/**
 * Where media planning sits in the pipeline (roadmap §30.22 decision 2).
 *
 * The position is the guarantee: after the free deterministic checks and the
 * paid quality judgement, on survivors only, and before the human. A stage that
 * ran earlier would spend on candidates that were about to be thrown away; one
 * that ran later would hand the reviewer a question whose media nobody had
 * even planned.
 */
const ruleSet = (): EffectiveRuleSet => ({
  version: 1,
  rules: [],
  resolved: [],
  conflicts: [],
  digest: 'd'.repeat(64),
  structuredSources: [],
});

const context = (mechanicKey: string, scopeKey: string) => ({
  mechanicKey,
  worldKey: 'w',
  scopeKey,
  global: '',
  mechanic: '',
  world: '',
  scope: '',
  knowledge: '',
  exemplars: '',
  historicalExemplars: '',
  exemplarDiagnostics: [],
  contextHash: 'c'.repeat(64),
  sources: {},
  effectiveRules: ruleSet(),
});

const job = (over: Record<string, unknown> = {}) => ({
  jobId: 'job-1',
  leaseEpoch: 1,
  attempts: 1,
  mechanicKey: 'read-your-opponent',
  worldKey: 'w',
  scopeKey: 'arab-media-stars',
  targetCount: 3,
  ...over,
});

const build = (
  rows: Record<string, unknown>[],
  env: Record<string, string> = {},
  mechanicKey = 'read-your-opponent',
  extra: { enrichment?: unknown; judge?: jest.Mock } = {},
) => {
  // Typed as plain mocks so a call can be read positionally: these assertions
  // are about what was written, not merely that something was.
  const checkpoint: jest.Mock = jest.fn(async () => undefined);
  const awaitReview: jest.Mock = jest.fn(async () => undefined);
  const updateOne: jest.Mock = jest.fn(() => ({
    exec: async () => ({ matchedCount: 1 }),
  }));
  const service = new ContentEngineOrchestratorService(
    {
      find: () => ({
        sort: () => ({ lean: () => ({ exec: async () => rows }) }),
      }),
      updateOne,
    } as never,
    {
      checkpoint,
      awaitReview,
      releaseForRetry: jest.fn(async () => undefined),
      renew: jest.fn(async () => undefined),
      isCancellationRequested: async () => false,
      holdsLease: async () => true,
    } as never,
    {
      hasLedgerEntry: async () => false,
      reservationIds: async () => [],
    } as never,
    { resolve: () => context(mechanicKey, 'arab-media-stars') } as never,
    { generate: jest.fn() } as never,
    {
      createSession: () => undefined,
      loadHistoricalScope: async () => ({ status: 'COMPLETE' }),
      beginBatch: jest.fn(),
      seedBatch: jest.fn(),
      screen: jest.fn(),
    } as never,
    { verify: jest.fn() } as never,
    { evaluate: jest.fn() } as never,
    { judge: extra.judge ?? jest.fn() } as never,
    undefined as never,
    { get: (key: string) => env[key] } as never,
    extra.enrichment as never,
  );
  return { service, checkpoint, awaitReview, updateOne };
};

const plans = (updateOne: jest.Mock) =>
  updateOne.mock.calls.map((call) => call[1].$set.mediaPlan);

describe('media planning stage', () => {
  it('is a durable checkpoint of its own', () => {
    expect(ENGINE_PIPELINE_STAGES).toContain('media_enriched');
    // Resuming is a re-lease, not a restart, so the stage needs its own mark.
    expect(ENGINE_PIPELINE_STAGES.indexOf('media_enriched')).toBeGreaterThan(
      ENGINE_PIPELINE_STAGES.indexOf('judged'),
    );
  });

  it('runs after judging and before the human handoff', async () => {
    const { service, checkpoint, awaitReview } = build([]);
    await service.run(job() as never);
    const stages = checkpoint.mock.calls.map((call) => call[0].stage);
    expect(stages).toEqual([
      'context_resolved',
      'generated',
      'screened',
      'verified',
      'compatibility_checked',
      'judged',
      'media_enriched',
    ]);
    expect(awaitReview).toHaveBeenCalledTimes(1);
    // The order that matters, asserted as an order and not as two facts.
    expect(checkpoint.mock.invocationCallOrder.at(-1)).toBeLessThan(
      awaitReview.mock.invocationCallOrder[0],
    );
  });

  it('writes nothing for a candidate outside the media contract', async () => {
    const { service, updateOne, checkpoint } = build([
      { _id: 'c1', status: 'awaiting_review' },
    ]);
    await (
      service as unknown as { planMedia: (j: unknown) => Promise<void> }
    ).planMedia(job());
    expect(updateOne).not.toHaveBeenCalled();
    // It still marks the stage: nothing to do is a completed stage, not a gap.
    expect(checkpoint).toHaveBeenCalledWith(
      expect.objectContaining({ stage: 'media_enriched' }),
    );
  });

  it('records the required slot for a governed candidate', async () => {
    const { service, updateOne } = build(
      [{ _id: 'c1', status: 'awaiting_review' }],
      {},
      'ekshifni',
    );
    await (
      service as unknown as { planMedia: (j: unknown) => Promise<void> }
    ).planMedia(job({ mechanicKey: 'ekshifni' }));
    expect(plans(updateOne)).toEqual([
      [
        {
          slotKey: 'subject-image',
          purpose: 'gameplay',
          required: true,
          status: 'planned',
          failureReason: 'MEDIA_ENRICHMENT_DISABLED',
        },
      ],
    ]);
  });

  it('plans every row the review lists, and nothing the review hides', async () => {
    // A row a person can open must carry its plan, or it reads "no media
    // record yet" with no way forward. A rejected or unfinished row is not
    // shown, so it is left untouched.
    const { service, updateOne } = build(
      [
        { _id: 'c1', status: 'screened_reject' },
        { _id: 'c2', status: 'fact_blocked' },
        { _id: 'c3', status: 'generation_failed' },
        { _id: 'c4', status: 'generated' },
        { _id: 'c5', status: 'awaiting_review' },
        { _id: 'c6', status: 'screened_pass' },
      ],
      {},
      'ekshifni',
    );
    await (
      service as unknown as { planMedia: (j: unknown) => Promise<void> }
    ).planMedia(job({ mechanicKey: 'ekshifni' }));
    expect(updateOne.mock.calls.map((call) => call[0]._id)).toEqual([
      'c2',
      'c5',
      'c6',
    ]);
  });

  it('reads the flags fail-closed, so the switch decides and nothing else', async () => {
    const live = build(
      [{ _id: 'c1', status: 'awaiting_review' }],
      {
        CONTENT_ENGINE_ENABLED: 'true',
        ENGINE_MEDIA_ENRICHMENT_ENABLED: 'true',
      },
      'ekshifni',
    );
    await (
      live.service as unknown as { planMedia: (j: unknown) => Promise<void> }
    ).planMedia(job({ mechanicKey: 'ekshifni' }));
    expect(plans(live.updateOne)[0][0].failureReason).toBe(
      'MEDIA_RETRIEVAL_NOT_CONFIGURED',
    );

    // Enrichment on with the engine itself off is not enrichment.
    const stray = build(
      [{ _id: 'c1', status: 'awaiting_review' }],
      { ENGINE_MEDIA_ENRICHMENT_ENABLED: 'true' },
      'ekshifni',
    );
    await (
      stray.service as unknown as { planMedia: (j: unknown) => Promise<void> }
    ).planMedia(job({ mechanicKey: 'ekshifni' }));
    expect(plans(stray.updateOne)[0][0].failureReason).toBe(
      'MEDIA_ENRICHMENT_DISABLED',
    );
  });

  it('plans nothing at all without a ConfigService', async () => {
    const { service, updateOne } = build(
      [{ _id: 'c1', status: 'awaiting_review' }],
      {},
      'ekshifni',
    );
    (service as unknown as { config: undefined }).config = undefined;
    await (
      service as unknown as { planMedia: (j: unknown) => Promise<void> }
    ).planMedia(job({ mechanicKey: 'ekshifni' }));
    // A wiring mistake has to disable enrichment, never authorize a call.
    expect(plans(updateOne)[0][0].failureReason).toBe(
      'MEDIA_ENRICHMENT_DISABLED',
    );
  });

  it('does not rewrite a slot an Admin already filled', async () => {
    const { service, updateOne } = build(
      [
        {
          _id: 'c1',
          status: 'awaiting_review',
          mediaPlan: [
            {
              slotKey: 'subject-image',
              purpose: 'gameplay',
              required: true,
              status: 'resolved',
              asset: { url: 'https://cdn.example/engine-abc.jpg' },
            },
          ],
        },
      ],
      {},
      'ekshifni',
    );
    await (
      service as unknown as { planMedia: (j: unknown) => Promise<void> }
    ).planMedia(job({ mechanicKey: 'ekshifni' }));
    expect(updateOne).not.toHaveBeenCalled();
  });

  it('writes only the media plan, and never a text field', async () => {
    const { service, updateOne } = build(
      [{ _id: 'c1', status: 'awaiting_review' }],
      {},
      'ekshifni',
    );
    await (
      service as unknown as { planMedia: (j: unknown) => Promise<void> }
    ).planMedia(job({ mechanicKey: 'ekshifni' }));
    expect(Object.keys(updateOne.mock.calls[0][1].$set).sort()).toEqual([
      'mediaPlan',
      'writeEpoch',
    ]);
  });
});

/**
 * Staging job 6b129ddda5c86bd1e5f64f14 (video-games/gta, القنبلة, place-and-map):
 * the quality call came back ambiguous, the job parked for review with its five
 * candidates still `screened_pass`, and the media stage never ran — every one
 * showed MEDIA_REQUIRED_SLOT_MISSING ("لا يوجد سجل وسائط بعد") on item-image.
 * A contradicted fact check (`fact_blocked`) lost its slot the same way.
 */
describe('a GTA place under القنبلة that reaches review outside the happy path', () => {
  const LIVE = {
    CONTENT_ENGINE_ENABLED: 'true',
    ENGINE_MEDIA_ENRICHMENT_ENABLED: 'true',
    ENGINE_MEDIA_VISION_CHECK_ENABLED: 'true',
  };
  const authoring = {
    assignedSlot: {
      slotIndex: 0,
      familyKey: 'place-and-map',
      familyModality: 'image',
      evidenceType: 'image',
      imageAcquisition: 'retrieve',
    },
    mediaIntent: {
      slotKey: 'item-image',
      subject: 'Vinewood Sign, GTA V',
      kind: 'place',
      mustNotShow: [],
    },
  };
  const gta = (over: Record<string, unknown> = {}) =>
    job({
      mechanicKey: 'bomb',
      worldKey: 'video-games',
      scopeKey: 'gta',
      ...over,
    });
  const enrichment = () => ({
    isAvailable: () => true,
    enrich: jest.fn(async () => ({ set: {}, resolved: [], unresolved: [] })),
  });

  it('is planned whatever review status it waits in, and searched for only as a survivor', async () => {
    const finder = enrichment();
    const { service, updateOne } = build(
      [
        { _id: 'blocked', status: 'fact_blocked', authoring },
        { _id: 'parked', status: 'screened_pass', authoring },
        { _id: 'survivor', status: 'awaiting_review', authoring },
      ],
      LIVE,
      'bomb',
      { enrichment: finder },
    );
    await (
      service as unknown as { planMedia: (j: unknown) => Promise<void> }
    ).planMedia(gta());

    const written = Object.fromEntries(
      updateOne.mock.calls.map((call) => [
        call[0]._id,
        call[1].$set.mediaPlan[0],
      ]),
    );
    expect(Object.keys(written).sort()).toEqual([
      'blocked',
      'parked',
      'survivor',
    ]);
    for (const id of ['blocked', 'parked']) {
      expect(written[id]).toEqual({
        slotKey: 'item-image',
        purpose: 'gameplay',
        required: true,
        status: 'planned',
        failureReason: 'MEDIA_ENRICHMENT_NOT_ATTEMPTED',
      });
    }
    // Discovery spends searches and vision checks: survivors only.
    expect(finder.enrich).toHaveBeenCalledTimes(1);
    expect(written.survivor.slotKey).toBe('item-image');
  });

  it('looks for the picture of a question the judge recommends rejecting', async () => {
    const finder = enrichment();
    const { service, updateOne } = build(
      [
        {
          _id: 'judged-out',
          status: 'awaiting_review',
          authoring,
          qualityEvaluation: { recommendation: 'REJECT' },
        },
        {
          _id: 'judged-ok',
          status: 'awaiting_review',
          authoring,
          qualityEvaluation: { recommendation: 'REVIEW' },
        },
      ],
      LIVE,
      'bomb',
      { enrichment: finder },
    );
    await (
      service as unknown as { planMedia: (j: unknown) => Promise<void> }
    ).planMedia(gta());

    // The judge only advises: the owner approved 135 of the 155 it rejected.
    expect(finder.enrich).toHaveBeenCalledTimes(2);
    const written = new Map(
      updateOne.mock.calls.map((call) => [call[0]._id, call[1].$set]),
    );
    expect(written.get('judged-out')).toEqual(written.get('judged-ok'));
  });

  it('goes to the person unjudged when the quality call is ambiguous', async () => {
    const finder = enrichment();
    const judge = jest.fn(async () => {
      throw new AmbiguousProviderOutcomeError(
        'quality',
        'OpenRouter responded 404: No endpoints found that can handle the requested parameters',
      );
    });
    const { service, updateOne, awaitReview, checkpoint } = build(
      [
        {
          _id: 'c1',
          candidateId: 'c1',
          status: 'screened_pass',
          authoring,
          factVerification: { state: 'SUPPORTED', claims: [] },
          compatibilityEvaluation: { preDraft: { blockers: [] } },
        },
      ],
      LIVE,
      'bomb',
      { enrichment: finder, judge },
    );
    await service.run(gta() as never);

    expect(judge).toHaveBeenCalledTimes(1);
    expect(awaitReview).not.toHaveBeenCalledWith(
      expect.objectContaining({ stage: 'provider_outcome_ambiguous' }),
    );
    expect(updateOne.mock.calls.map((call) => call[1].$set)).toContainEqual(
      expect.objectContaining({
        qualityEvaluation: { error: 'QUALITY_OUTCOME_REQUIRES_RECONCILIATION' },
      }),
    );
    expect(checkpoint.mock.calls.map((call) => call[0].stage)).toContain(
      'media_enriched',
    );
  });
});

/**
 * Staging job 6b130eeea5c86bd1e505db0b (video-games/call-of-duty, القنبلة):
 * 17 of 20 picture questions were advised REJECT as "text-only, no image" —
 * judged before `planMedia` attached the picture each then received.
 */
describe('the judge of a picture question that has no picture yet', () => {
  const judged = async (
    rows: Record<string, unknown>[],
    mechanicKey: string,
    scopeKey: string,
  ) => {
    const judge = jest.fn(async () => ({ recommendation: 'PASS' }));
    const { service } = build(rows, {}, mechanicKey, { judge });
    await service.run(job({ mechanicKey, scopeKey }) as never);
    return judge.mock.calls.map(
      (call) => (call as unknown as [{ media?: unknown }])[0].media,
    );
  };
  const survivor = (over: Record<string, unknown> = {}) => ({
    _id: 'c1',
    candidateId: 'c1',
    status: 'screened_pass',
    factVerification: { state: 'SUPPORTED', claims: [] },
    compatibilityEvaluation: { preDraft: { blockers: [] } },
    authoring: {
      assignedSlot: { familyKey: 'equipment', familyModality: 'image' },
    },
    draft: { prompt: { ar: 'وش اسم هذي المعدة؟' } },
    ...over,
  });

  it('is told the picture is planned', async () => {
    expect(await judged([survivor()], 'bomb', 'call-of-duty')).toEqual([
      { picturePlanned: true },
    ]);
  });

  it('is not told so for a question with no picture in its contract', async () => {
    expect(
      await judged(
        [survivor({ authoring: { concept: 'c' } })],
        'read-your-opponent',
        'arab-media-stars',
      ),
    ).toEqual([{ picturePlanned: false }]);
  });

  it('is not told so when the draft already carries its image', async () => {
    expect(
      await judged(
        [
          survivor({
            draft: {
              prompt: { ar: 'وش اسم هذي المعدة؟' },
              media: { type: 'image', assets: [{ url: '/uploads/x.jpg' }] },
            },
          }),
        ],
        'bomb',
        'call-of-duty',
      ),
    ).toEqual([{ picturePlanned: false }]);
  });
});

describe('the paid judge and items the engine drew', () => {
  const mayJudge = (row: Record<string, unknown>): boolean =>
    (
      build([]).service as unknown as {
        mayJudge: (row: Record<string, unknown>) => boolean;
      }
    ).mayJudge(row);
  const survivor = {
    status: 'screened_pass',
    factVerification: { state: 'SUPPORTED' },
  };

  it('judges a written item that survived', () => {
    expect(mayJudge({ ...survivor, authoring: { concept: 'c' } })).toBe(true);
  });

  it('never pays to judge a drawn item: its words are not the puzzle', () => {
    expect(
      mayJudge({
        ...survivor,
        authoring: { composedVisual: { familyKey: 'wire-trace-terminal' } },
      }),
    ).toBe(false);
  });
});

/**
 * Animals prod-1 (2026-12-12): 9 of 48 picture questions reached
 * `awaiting_review` with no picture (whale and shark full photos, kangaroo
 * and rhino close-ups, the raven, the scorpion, the camel), the sea turtle
 * was written twice in one close-up batch, and one peacock file was attached
 * to two questions. A real-photo family (`photographOnly`) now parks each of
 * these with its reason before a person is asked.
 */
describe('a real-photo animal picture at the end of the media stage', () => {
  const LIVE = {
    CONTENT_ENGINE_ENABLED: 'true',
    ENGINE_MEDIA_ENRICHMENT_ENABLED: 'true',
    ENGINE_MEDIA_VISION_CHECK_ENABLED: 'true',
  };
  const animal = (
    id: string,
    answer: string,
    over: Record<string, unknown> = {},
  ) => ({
    _id: id,
    candidateId: id,
    status: 'awaiting_review',
    findings: [{ code: 'EARLIER', severity: 'warning', message: 'kept' }],
    draft: {
      prompt: { ar: 'وش هذا الحيوان؟' },
      answerPayload: { mode: 'match', acceptedAnswers: [answer] },
    },
    authoring: {
      catalogAnswer: { status: 'matched', answer },
      assignedSlot: {
        slotIndex: 0,
        familyKey: 'animal-close-up',
        familyModality: 'image',
        evidenceType: 'image',
        imageAcquisition: 'retrieve',
      },
      mediaIntent: {
        slotKey: 'item-image',
        subject: `${answer} close-up`,
        kind: 'other',
        mustNotShow: [],
        photographOnly: true,
      },
    },
    ...over,
  });
  const resolvedPlan = (
    sha: string,
    sourceUrl = `https://img.example/${sha}.jpg`,
  ) => ({
    set: {
      mediaPlan: [
        {
          slotKey: 'item-image',
          purpose: 'gameplay',
          required: true,
          status: 'resolved',
          asset: {
            url: `/uploads/engine-${sha}.jpg`,
            sha256: sha.padEnd(64, '0'),
          },
          provenance: { acquisition: 'retrieve', sourceUrl },
        },
      ],
    },
    resolved: ['item-image'],
    unresolved: [],
  });
  const unresolvedPlan = (failureReason: string) => ({
    set: {
      mediaPlan: [
        {
          slotKey: 'item-image',
          purpose: 'gameplay',
          required: true,
          status: 'planned',
          failureReason,
        },
      ],
    },
    resolved: [],
    unresolved: ['item-image'],
  });
  const stage = async (
    rows: Record<string, unknown>[],
    enrich: jest.Mock,
    env: Record<string, string> = LIVE,
  ) => {
    const { service, updateOne } = build(rows, env, 'bomb', {
      enrichment: { isAvailable: () => true, enrich },
    });
    await (
      service as unknown as { planMedia: (j: unknown) => Promise<void> }
    ).planMedia(
      job({ mechanicKey: 'bomb', worldKey: 'animals', scopeKey: 'marine' }),
    );
    const sets = new Map<string, Record<string, unknown>>();
    for (const call of updateOne.mock.calls)
      sets.set(call[0]._id, {
        ...(sets.get(call[0]._id) ?? {}),
        ...call[1].$set,
      });
    return sets;
  };

  it('parks a question whose picture was not found, with the slot’s reason', async () => {
    const enrich = jest.fn(async () =>
      unresolvedPlan('MEDIA_DISCOVERY_NO_CONFIDENT_MATCH'),
    );
    const sets = await stage([animal('whale', 'الحوت')], enrich);
    const whale = sets.get('whale')!;
    expect(whale.status).toBe('screened_reject');
    expect(whale.failureReason).toContain('PICTURE_REQUIRED_NOT_FOUND');
    expect(whale.findings).toEqual([
      { code: 'EARLIER', severity: 'warning', message: 'kept' },
      expect.objectContaining({
        code: 'PICTURE_REQUIRED_NOT_FOUND',
        severity: 'blocking',
        message: expect.stringContaining('MEDIA_DISCOVERY_NO_CONFIDENT_MATCH'),
      }),
    ]);
  });

  it('parks one the engine did not search for (a fact-blocked hedgehog)', async () => {
    const enrich = jest.fn();
    const sets = await stage(
      [animal('hedgehog', 'القنفذ', { status: 'fact_blocked' })],
      enrich,
    );
    expect(enrich).not.toHaveBeenCalled();
    expect(sets.get('hedgehog')).toMatchObject({ status: 'screened_reject' });
    expect(String(sets.get('hedgehog')!.failureReason)).toContain(
      'MEDIA_ENRICHMENT_NOT_ATTEMPTED',
    );
  });

  it('keeps a question whose picture was attached', async () => {
    const enrich = jest.fn(async () => resolvedPlan('a'));
    const sets = await stage([animal('dolphin', 'الدلفين')], enrich);
    expect(sets.get('dolphin')).not.toHaveProperty('status');
  });

  it('parks the second question about the same animal in one family, before any search', async () => {
    const enrich = jest.fn(async () => resolvedPlan('a'));
    const sets = await stage(
      [animal('turtle-1', 'السلحفاة'), animal('turtle-2', 'السلحفاة')],
      enrich,
    );
    expect(enrich).toHaveBeenCalledTimes(1);
    expect(sets.get('turtle-1')).not.toHaveProperty('status');
    expect(sets.get('turtle-2')).toMatchObject({
      status: 'screened_reject',
      failureReason: expect.stringContaining(
        'PICTURE_SUBJECT_REPEATED_IN_BATCH',
      ),
    });
  });

  it('still searches for the second when the first found no picture', async () => {
    const enrich = jest
      .fn()
      .mockResolvedValueOnce(unresolvedPlan('MEDIA_ANSWER_VISIBLE_IN_ALL'))
      .mockResolvedValueOnce(unresolvedPlan('MEDIA_ANSWER_VISIBLE_IN_ALL'))
      .mockResolvedValueOnce(resolvedPlan('b'));
    const sets = await stage(
      [animal('turtle-1', 'السلحفاة'), animal('turtle-2', 'السلحفاة')],
      enrich,
    );
    // Two looks for the first, one for the second.
    expect(enrich).toHaveBeenCalledTimes(3);
    expect(sets.get('turtle-1')).toMatchObject({ status: 'screened_reject' });
    expect(sets.get('turtle-2')).not.toHaveProperty('status');
  });

  it('lets the same animal stand once in each family', async () => {
    const enrich = jest
      .fn()
      .mockResolvedValueOnce(resolvedPlan('a'))
      .mockResolvedValueOnce(resolvedPlan('b'));
    const full = animal('turtle-full', 'السلحفاة');
    (full.authoring.assignedSlot as { familyKey: string }).familyKey =
      'animal-full-photo';
    const sets = await stage([animal('turtle-cu', 'السلحفاة'), full], enrich);
    expect(enrich).toHaveBeenCalledTimes(2);
    expect(sets.get('turtle-full')).not.toHaveProperty('status');
  });

  it('lets no two questions take one file, and parks a file attached twice', async () => {
    const address = 'https://img.example/peacock.jpg';
    type Given = { claimSources: (urls: string[]) => boolean };
    const claimed: boolean[] = [];
    const enrich = jest
      .fn()
      .mockImplementationOnce(async (given: Given) => {
        claimed.push(given.claimSources([address]));
        return resolvedPlan('peacock');
      })
      .mockImplementationOnce(async (given: Given) => {
        claimed.push(given.claimSources([address]));
        return resolvedPlan('peacock', 'https://img.example/other-address.jpg');
      });
    const sets = await stage(
      [animal('peacock', 'الطاووس'), animal('hoopoe', 'الهدهد')],
      enrich,
    );
    expect(claimed).toEqual([true, false]);
    expect(sets.get('hoopoe')).toMatchObject({
      status: 'screened_reject',
      failureReason: expect.stringContaining('PICTURE_FILE_REPEATED_IN_BATCH'),
    });
  });

  it('tells the look which option is right, for a real picture', async () => {
    const row = animal('bagnold', 'unused') as {
      draft: Record<string, unknown>;
      authoring: { mediaIntent: Record<string, unknown> };
    };
    delete row.authoring.mediaIntent.photographOnly;
    row.authoring.mediaIntent.realPicture = true;
    row.draft = {
      prompt: { ar: 'الكثبان الرملية هذي وين؟' },
      answerPayload: {
        mode: 'multiple_choice',
        options: [
          { id: 'a', label: { ar: 'الأرض' } },
          { id: 'b', label: { ar: 'المريخ' } },
        ],
        correctOptionId: 'b',
      },
    };
    const enrich = jest.fn(async () => resolvedPlan('dune'));
    await stage([row], enrich);
    expect(enrich).toHaveBeenCalledWith(
      expect.objectContaining({
        check: expect.objectContaining({ acceptedAnswers: ['المريخ'] }),
      }),
    );
  });

  it('gives one file to one question of a real picture too', async () => {
    const real = (id: string, answer: string) => {
      const row = animal(id, answer);
      const intent = row.authoring.mediaIntent as Record<string, unknown>;
      delete intent.photographOnly;
      intent.realPicture = true;
      return row;
    };
    const enrich = jest.fn(async () => resolvedPlan('dune'));
    const sets = await stage(
      [real('namib', 'الأرض'), real('bagnold', 'المريخ')],
      enrich,
    );
    const parked = ['namib', 'bagnold'].filter((id) =>
      String(sets.get(id)?.failureReason).includes(
        'PICTURE_FILE_REPEATED_IN_BATCH',
      ),
    );
    expect(parked).toHaveLength(1);
  });

  it('keeps a question whose second look found its picture', async () => {
    const enrich = jest
      .fn()
      .mockResolvedValueOnce({
        ...unresolvedPlan('MEDIA_RETRIEVAL_FAILED'),
        tried: ['https://img.example/1.jpg'],
      })
      .mockResolvedValueOnce(resolvedPlan('a'));
    const sets = await stage([animal('dolphin', 'الدلفين')], enrich);
    expect(enrich.mock.calls[1][0]).toMatchObject({
      retryAfter: ['https://img.example/1.jpg'],
    });
    expect(sets.get('dolphin')).not.toHaveProperty('status');
    expect(sets.get('dolphin')!.mediaPlan).toMatchObject([
      { status: 'resolved' },
    ]);
  });

  it('parks a missing picture outside a real-photo family too, but nothing while enrichment is off', async () => {
    const plain = animal('gta', 'Vinewood');
    delete (plain.authoring.mediaIntent as { photographOnly?: boolean })
      .photographOnly;
    const sets = await stage(
      [
        plain,
        animal('twin', 'Vinewood', {
          authoring: { ...plain.authoring },
        }),
      ],
      jest.fn(async () => unresolvedPlan('MEDIA_DISCOVERY_NO_RESULT')),
    );
    // Two questions on one subject are the real-photo rule's business only:
    // both are parked here for their missing picture.
    expect(sets.size).toBe(2);
    for (const [, set] of sets)
      expect(set).toMatchObject({
        status: 'screened_reject',
        failureReason: expect.stringContaining('MEDIA_DISCOVERY_NO_RESULT'),
      });

    const off = await stage([animal('whale', 'الحوت')], jest.fn(), {
      CONTENT_ENGINE_ENABLED: 'true',
    });
    expect(off.get('whale')).not.toHaveProperty('status');
  });
});
