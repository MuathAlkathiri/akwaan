import { WorldContentValidationError } from '../../world-content/domain/world-content.errors';
import { BadRequestException, ConflictException } from '@nestjs/common';
import { CandidateMediaReviewService } from './candidate-media-review.service';
import { ContentEngineReviewService } from './content-engine-review.service';

const chain = <T>(value: T) => {
  const query = {
    lean: () => query,
    session: () => query,
    limit: () => query,
    select: () => query,
    exec: async () => value,
  };
  return query;
};

const actor = { id: 'reviewer-1', email: 'reviewer@example.test' } as never;

const candidate = (overrides: Record<string, unknown> = {}) => ({
  _id: 'candidate-db-id',
  candidateId: 'candidate-1',
  jobId: 'job-1',
  ordinal: 0,
  status: 'awaiting_review',
  contextHash: 'ctx-hash-1',
  promptVersion: 'mc-v2',
  provider: 'openai',
  model: 'gpt-4.1-mini',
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

const build = (
  options: {
    current?: Record<string, unknown>;
    updated?: Record<string, unknown> | null;
    publication?: Record<string, unknown> | null;
    screen?: Record<string, unknown>;
    canonicalReferences?: boolean;
    jobOverride?: Record<string, unknown> | null;
    compatibilityBlockers?: Array<{ code: string; message: string }>;
    inventoryStatus?: string;
    siblings?: Array<Record<string, unknown>>;
    contentItemRows?: Array<Record<string, unknown>>;
  } = {},
) => {
  const current = options.current ?? candidate();
  const updated = options.updated === undefined ? current : options.updated;
  const hasCanonical = options.canonicalReferences ?? true;
  const candidates = {
    findOne: jest.fn(() => chain(current)),
    findOneAndUpdate: jest.fn(() => chain(updated)),
    updateOne: jest.fn(async () => ({ modifiedCount: 1 })),
    find: jest.fn(() => chain(options.siblings ?? [])),
  };
  const defaultJob = {
    _id: 'job-1',
    mechanicKey: 'read-your-opponent',
    worldKey: 'world',
    scopeKey: 'scope',
    status: 'awaiting_review',
  };
  const jobs = {
    findById: jest.fn(() =>
      chain(
        options.jobOverride !== undefined
          ? options.jobOverride
          : hasCanonical
            ? defaultJob
            : null,
      ),
    ),
  };
  const publications = {
    findOne: jest.fn(() => chain(options.publication ?? null)),
  };
  const screen = {
    beginBatch: jest.fn(),
    screen: jest.fn(() => options.screen ?? { passed: true, findings: [] }),
    createSession: jest.fn(() => ({})),
    loadHistoricalScope: jest.fn(async () => ({
      status: options.inventoryStatus ?? 'COMPLETE',
    })),
  };
  const blockers = options.compatibilityBlockers ?? [];
  const compatibility = {
    evaluate: jest.fn(() => ({
      status: blockers.length ? 'INCOMPATIBLE' : 'COMPATIBLE',
      preDraft: {
        readiness: blockers.length ? 'blocked' : 'ready',
        blockers,
        warnings: [],
      },
      usedCanonicalReferences: true,
      deferredChecks: [],
    })),
  };
  const contentItems = { create: jest.fn() };
  const worlds = {
    findBySlug: jest.fn(async () =>
      hasCanonical ? { _id: 'world-id', status: 'active' } : null,
    ),
  };
  const scopes = {
    findBySlugInWorld: jest.fn(async () =>
      hasCanonical
        ? {
            _id: 'scope-id',
            worldId: 'world-id',
            name: 'Scope',
            slug: 'scope',
            status: 'active',
            excludedChallengeTypeIds: [],
          }
        : null,
    ),
  };
  const challengeTypes = {
    findBySlug: jest.fn(async () =>
      hasCanonical
        ? {
            _id: 'challenge-id',
            name: 'Read Your Opponent',
            slug: 'read-your-opponent',
            family: 'RYO',
            itemStructure: 'discrete-triple',
            answerMode: 'ryo',
            defaultPresentation: { inputType: 'multiple-choice' },
            scoringRuleId: 'ryo-payoff-matrix',
            status: 'active',
          }
        : null,
    ),
  };
  const mongoSession = {
    withTransaction: async (fn: () => Promise<void>) => fn(),
    endSession: async () => undefined,
  };
  const fence = { updateOne: jest.fn(() => chain({ matchedCount: 1 })) };
  const worldModel = {
    find: jest.fn(() =>
      // Not `world`: that is the key of عالم الدول.
      chain([{ _id: 'world-id', slug: 'test-world', name: 'Test World' }]),
    ),
  };
  const scopeModel = {
    find: jest.fn(() =>
      chain([{ _id: 'scope-id', slug: 'scope', name: 'Scope' }]),
    ),
  };
  const contentItemModel = {
    find: jest.fn(() => chain(options.contentItemRows ?? [])),
  };
  const connection = {
    startSession: async () => mongoSession,
    model: (name: string) =>
      name === 'World'
        ? worldModel
        : name === 'Scope'
          ? scopeModel
          : name === 'ContentItem'
            ? contentItemModel
            : fence,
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
  return {
    service,
    candidates,
    publications,
    screen,
    compatibility,
    contentItems,
  };
};

describe('ContentEngineReviewService enforcement characterization', () => {
  it('allows direct human review without automated factual verification', async () => {
    const { service } = build({
      current: candidate({
        humanAssessment: null,
        factVerification: null,
        qualityEvaluation: null,
      }),
    });
    const detail = await service.detail('candidate-1');
    expect(detail.reviewEligibility.quickReview).toEqual({
      eligible: true,
      reasons: [],
      eligibleWithMediaSteps: false,
      eligibleWithNotDuplicate: false,
      notDuplicateSteps: [],
      mediaSteps: [],
    });
  });

  describe('quick review of a typed إكس أو item', () => {
    const xoJob = {
      _id: 'job-1',
      mechanicKey: 'moving-xo',
      worldKey: 'puzzles',
      scopeKey: 'wordplay-letters',
      status: 'awaiting_review',
    };
    const typed = (acceptedAnswers: unknown) =>
      candidate({
        humanAssessment: null,
        factVerification: { state: 'UNRESOLVED' },
        draft: {
          prompt: {
            ar: 'خذ آخر حرف من اسم كل رسمة، بالترتيب من اليمين. وش الكلمة؟',
          },
          answerPayload: { mode: 'match', acceptedAnswers },
        },
      });
    const reasons = async (current: Record<string, unknown>) =>
      (
        await build({ current, jobOverride: xoJob }).service.detail(
          'candidate-1',
        )
      ).reviewEligibility.quickReview.reasons;

    it('takes accepted answers in place of options', async () => {
      expect(await reasons(typed(['ذهب']))).not.toContain(
        'خيارات الإجابة أو الإجابة الصحيحة غير مكتملة.',
      );
      expect(await reasons(typed(['ذهب']))).not.toContain(
        'الإجابات المقبولة غير مكتملة.',
      );
    });

    it('still refuses one with nothing to accept', async () => {
      expect(await reasons(typed([]))).toContain(
        'الإجابات المقبولة غير مكتملة.',
      );
      expect(await reasons(typed(['  ']))).toContain(
        'الإجابات المقبولة غير مكتملة.',
      );
    });
  });

  describe('quick review of a رسالة من المسافر place', () => {
    const quickOf = async (payload: Record<string, unknown> = {}) =>
      (
        await build({
          jobOverride: {
            _id: 'job-travel',
            mechanicKey: 'travel-call',
            worldKey: 'world',
            scopeKey: 'east-asia',
            status: 'awaiting_review',
          },
          current: candidate({
            humanAssessment: null,
            factVerification: null,
            qualityEvaluation: null,
            mediaReviewRevision: 1,
            mediaPlan: [
              {
                slotKey: 'place-photo',
                purpose: 'gameplay',
                required: true,
                status: 'resolved',
                asset: { url: 'https://cdn.example/fuji.jpg' },
              },
            ],
            draft: {
              prompt: { ar: 'وين هذا المكان؟' },
              answerPayload: { mode: 'travel_call' },
              media: {
                type: 'image',
                assets: [{ url: 'https://cdn.example/fuji.jpg' }],
              },
              mechanicPayload: {
                variant: 'travel-call',
                mapKey: 'east-asia',
                answer: 'landmark',
                placeName: { ar: 'جبل فوجي', en: 'Mount Fuji' },
                country: { ar: 'اليابان', en: 'Japan' },
                countryIso3: 'JPN',
                lat: 35.36,
                lng: 138.73,
                positionSource: 'https://en.wikipedia.org/wiki/Mount_Fuji',
                forbidden: [
                  { label: 'فوجي', forms: ['فوجي', 'Fuji'] },
                  { label: 'اليابان', forms: ['اليابان', 'Japan'] },
                  { label: 'بركان', forms: ['بركان', 'volcano'] },
                ],
                clues: [{ ar: 'أ' }, { ar: 'ب' }, { ar: 'ج' }],
                clueSources: [
                  'https://en.wikipedia.org/wiki/Mount_Fuji',
                  'https://en.wikipedia.org/wiki/Mount_Fuji',
                  'https://en.wikipedia.org/wiki/Mount_Fuji',
                ],
                ...payload,
              },
            },
          }),
        }).service.detail('candidate-1')
      ).reviewEligibility.quickReview;

    const indonesia = {
      answer: 'country',
      placeName: { ar: 'إندونيسيا' },
      country: { ar: 'إندونيسيا' },
      countryIso3: 'IDN',
      sight: { ar: 'بركان برومو' },
      lat: undefined,
      lng: undefined,
      positionSource: undefined,
    };

    it.each([
      ['a landmark', {}],
      ['a whole country', indonesia],
    ])(
      'is decided on its card, not in a detailed review: %s',
      async (_, of) => {
        // The photo is approved by the same click, as a Bomb's is.
        expect(await quickOf(of)).toMatchObject({
          eligibleWithMediaSteps: true,
          mediaSteps: [{ slotKey: 'place-photo', review: true }],
        });
      },
    );

    it('asks for no point on the map when a whole country is broken', async () => {
      const { eligible, reasons } = await quickOf({
        ...indonesia,
        sight: { ar: 'جزيرة كومودو' },
      });
      expect(eligible).toBe(false);
      expect(reasons[0]).toBe(
        'بيانات الدولة ناقصة: لازم اسم اللي في الصورة ويكون من الكلمات الممنوعة، وثلاث تلميحات ومن 3 إلى 5 كلمات ممنوعة.',
      );
    });

    it('says what is missing from a broken one', async () => {
      const { eligible, reasons } = await quickOf({ clues: [{ ar: 'أ' }] });
      expect(eligible).toBe(false);
      expect(reasons).toEqual([
        'بيانات المكان ناقصة: لازم نقطة على الخريطة وثلاث تلميحات ومن 3 إلى 5 كلمات ممنوعة.',
        'الوسائط أو حقوقها غير جاهزة.',
      ]);
    });
  });

  describe('quick review of an أفضل 5 item (one tap, owner 2026-12-14)', () => {
    const top5Job = {
      _id: 'job-top5',
      mechanicKey: 'top-5',
      worldKey: 'football',
      scopeKey: 'saudi-league',
      status: 'awaiting_review',
    };
    const entries = Array.from({ length: 10 }, (_, index) => ({
      id: `e${index + 1}`,
      label: `نادي ${index + 1}`,
      rank: index < 5 ? index + 1 : null,
    }));
    const top5Item = (payload: Record<string, unknown> = {}) =>
      candidate({
        humanAssessment: null,
        factVerification: null,
        qualityEvaluation: null,
        draft: {
          prompt: { ar: 'أفضل 5 أندية من حيث فارق الأهداف في الدوري السعودي' },
          answerPayload: { mode: 'top_5' },
          mechanicPayload: {
            variant: 'keep-or-give',
            title: 'أفضل 5 أندية من حيث فارق الأهداف',
            instruction: 'احتفظ أو دسّها',
            rankingBasis: 'فارق الأهداف',
            sourceLabel: 'الدوري السعودي',
            sourceUrl: 'https://example.test/table',
            asOfDate: '2023-06-01',
            entries,
            ...payload,
          },
        },
      });
    const quickOf = async (item: Record<string, unknown>) =>
      (
        await build({ current: item, jobOverride: top5Job }).service.detail(
          'candidate-1',
        )
      ).reviewEligibility.quickReview;

    it('is eligible for 1-click batch approval when the card is whole', async () => {
      const quick = await quickOf(top5Item());
      expect(quick.reasons).toEqual([]);
      expect(quick.eligible).toBe(true);
    });

    it('approves in one tap (HUMAN_DIRECT_REVIEW) a whole card, and refuses a broken one', async () => {
      const whole = build({ current: top5Item(), jobOverride: top5Job });
      jest
        .spyOn(whole.service as never, 'canonicalDto' as never)
        .mockResolvedValue({} as never);
      await whole.service.approve(
        'candidate-1',
        { expectedRevision: 1, assessmentBasis: 'HUMAN_DIRECT_REVIEW' },
        actor,
      );
      expect(whole.candidates.findOneAndUpdate).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          $set: expect.objectContaining({
            reviewDecision: expect.objectContaining({
              assessmentBasis: 'HUMAN_DIRECT_REVIEW',
            }),
          }),
        }),
        expect.anything(),
      );

      const broken = build({
        current: top5Item({ entries: entries.slice(0, 9) }),
        jobOverride: top5Job,
      });
      await expect(
        broken.service.approve(
          'candidate-1',
          { expectedRevision: 1, assessmentBasis: 'HUMAN_DIRECT_REVIEW' },
          actor,
        ),
      ).rejects.toThrow();
      expect(broken.candidates.findOneAndUpdate).not.toHaveBeenCalled();
    });

    it('is no longer held for a detailed review just for being أفضل 5', async () => {
      const quick = await quickOf(top5Item());
      expect(quick.reasons).not.toContain('تتطلب الميكانيكية مراجعة تفصيلية.');
    });

    it.each([
      ['nine entries', { entries: entries.slice(0, 9) }],
      [
        'a rank given twice',
        {
          entries: entries.map((entry, index) =>
            index === 5 ? { ...entry, rank: 1 } : entry,
          ),
        },
      ],
      [
        'two entries that read the same',
        {
          entries: entries.map((entry, index) =>
            index === 9 ? { ...entry, label: 'نادي 1' } : entry,
          ),
        },
      ],
      ['no ranking basis', { rankingBasis: ' ' }],
    ])('still blocks a card with %s', async (_label, payload) => {
      const quick = await quickOf(top5Item(payload));
      expect(quick.eligible).toBe(false);
      expect(quick.reasons).toContain(
        'بطاقات أفضل 5 غير مكتملة: عشر، خمس مرتبة من 1 إلى 5 وخمس فخ.',
      );
    });
  });

  describe('quick review of a الكومبو item', () => {
    const comboJob = {
      _id: 'job-combo',
      mechanicKey: 'combo',
      worldKey: 'anime',
      scopeKey: 'naruto',
      status: 'awaiting_review',
    };
    const comboItem = (over: Record<string, unknown> = {}) =>
      candidate({
        humanAssessment: null,
        factVerification: null,
        qualityEvaluation: null,
        draft: {
          prompt: { ar: 'من يُلقّب بالحكيم المنحرف؟' },
          answerPayload: { mode: 'match', acceptedAnswers: ['جيرايا'] },
          mechanicPayload: { comboStage: 1 },
          ...over,
        },
      });

    it('is eligible for 1-click batch approval when answers and comboStage are valid', async () => {
      const { quickReview } = (
        await build({ current: comboItem(), jobOverride: comboJob }).service.detail(
          'candidate-1',
        )
      ).reviewEligibility;
      expect(quickReview.eligible).toBe(true);
      expect(quickReview.reasons).toEqual([]);
    });

    it('blocks quick review when acceptedAnswers or comboStage is missing', async () => {
      const missingAnswers = (
        await build({
          current: comboItem({
            answerPayload: { mode: 'match', acceptedAnswers: [] },
          }),
          jobOverride: comboJob,
        }).service.detail('candidate-1')
      ).reviewEligibility.quickReview.reasons;
      expect(missingAnswers).toContain('الإجابات المقبولة غير مكتملة.');

      const missingStage = (
        await build({
          current: comboItem({ mechanicPayload: {} }),
          jobOverride: comboJob,
        }).service.detail('candidate-1')
      ).reviewEligibility.quickReview.reasons;
      expect(missingStage).toContain('مرحلة الكومبو غير مكتملة.');
    });
  });

  describe('quick review of a المرحلة item', () => {
    const marhalaJob = {
      _id: 'job-1',
      mechanicKey: 'marhala',
      worldKey: 'video-games',
      scopeKey: 'gta',
      status: 'awaiting_review',
    };
    const item = (marhalaDifficulty: unknown) =>
      candidate({
        draft: {
          prompt: { ar: 'من بطل قصة سان أندرياس؟' },
          answerPayload: {
            mode: 'multiple_choice',
            options: [
              { id: 'a', label: { ar: 'CJ' } },
              { id: 'b', label: { ar: 'Tommy Vercetti' } },
              { id: 'c', label: { ar: 'Niko Bellic' } },
              { id: 'd', label: { ar: 'Claude' } },
            ],
            correctOptionId: 'a',
          },
          mechanicPayload: { marhalaDifficulty },
        },
      });
    const eligibility = async (marhalaDifficulty: unknown) =>
      (
        await build({
          current: item(marhalaDifficulty),
          jobOverride: marhalaJob,
        }).service.detail('candidate-1')
      ).reviewEligibility;

    it('refuses a typed answer and anything but four distinct options (D-123)', async () => {
      const reasonsFor = async (answerPayload: unknown) =>
        (
          await build({
            current: candidate({
              draft: {
                prompt: { ar: 'من بطل قصة سان أندرياس؟' },
                answerPayload,
                mechanicPayload: { marhalaDifficulty: 'easy' },
              },
            }),
            jobOverride: marhalaJob,
          }).service.detail('candidate-1')
        ).reviewEligibility.quickReview.reasons;
      expect(
        await reasonsFor({ mode: 'match', acceptedAnswers: ['سي جي'] }),
      ).toContain('خيارات الإجابة أو الإجابة الصحيحة غير مكتملة.');
      expect(
        await reasonsFor({
          mode: 'multiple_choice',
          options: [
            { id: 'a', label: { ar: 'CJ' } },
            { id: 'b', label: { ar: 'Claude' } },
          ],
          correctOptionId: 'a',
        }),
      ).toContain('المرحلة تحتاج أربعة خيارات مختلفة بالضبط.');
      expect(
        await reasonsFor(item('easy').draft.answerPayload),
      ).not.toContain('المرحلة تحتاج أربعة خيارات مختلفة بالضبط.');
    });

    it('allows a valid band and refuses missing or invalid bands', async () => {
      expect((await eligibility('easy')).quickReview.reasons).not.toContain(
        'بند الصعوبة ناقص أو غير صالح.',
      );
      expect((await eligibility(undefined)).quickReview.reasons).toContain(
        'بند الصعوبة ناقص أو غير صالح.',
      );
      expect((await eligibility('سهل')).quickReview.reasons).toContain(
        'بند الصعوبة ناقص أو غير صالح.',
      );
      expect((await eligibility('سهل')).approvalBlockers).toContain(
        'بند الصعوبة ناقص أو غير صالح.',
      );
    });

    it('persists human approval for a valid band and refuses an invalid one', async () => {
      const valid = build({
        current: item('medium'),
        jobOverride: marhalaJob,
      });
      jest
        .spyOn(valid.service as never, 'canonicalDto' as never)
        .mockResolvedValue({} as never);
      await valid.service.approve(
        'candidate-1',
        { expectedRevision: 1, assessmentBasis: 'HUMAN_DIRECT_REVIEW' },
        actor,
      );
      expect(valid.candidates.findOneAndUpdate).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          $set: expect.objectContaining({
            reviewDecision: expect.objectContaining({
              assessmentBasis: 'HUMAN_DIRECT_REVIEW',
            }),
          }),
        }),
        expect.anything(),
      );

      const invalid = build({
        current: item('سهل'),
        jobOverride: marhalaJob,
      });
      await expect(
        invalid.service.approve(
          'candidate-1',
          { expectedRevision: 1, assessmentBasis: 'HUMAN_DIRECT_REVIEW' },
          actor,
        ),
      ).rejects.toThrow();
      expect(invalid.candidates.findOneAndUpdate).not.toHaveBeenCalled();
    });
  });

  describe('quick review of a القنبلة item', () => {
    const bombJob = {
      _id: 'job-1',
      mechanicKey: 'bomb',
      worldKey: 'football',
      scopeKey: 'premier-league',
      status: 'awaiting_review',
    };
    const URL = `/uploads/world-content/content-items/engine-${'a'.repeat(64)}.jpg`;
    const slot = (over: Record<string, unknown> = {}) => ({
      slotKey: 'item-image',
      purpose: 'gameplay',
      required: true,
      status: 'resolved',
      asset: { url: URL },
      provenance: { acquisition: 'retrieve', provider: 'wikidata' },
      rights: { status: 'UNKNOWN', source: 'unrecorded' },
      review: null,
      rightsAcknowledgement: null,
      visualCheck: { status: 'clear' },
      ...over,
    });
    const bomb = (
      over: Record<string, unknown> = {},
      slotOver: Record<string, unknown> = {},
    ) =>
      candidate({
        humanAssessment: null,
        factVerification: { state: 'UNRESOLVED' },
        draft: {
          prompt: { ar: 'من هذا اللاعب؟' },
          answerPayload: { mode: 'match', acceptedAnswers: ['تييري هنري'] },
          media: { type: 'image', assets: [{ url: URL }] },
        },
        mediaPlan: [slot(slotOver)],
        mediaReviewRevision: 1,
        ...over,
      });
    const quick = async (current: Record<string, unknown>) =>
      (
        await build({ current, jobOverride: bombJob }).service.detail(
          'candidate-1',
        )
      ).reviewEligibility.quickReview;

    // Owner, 2026-11-28: uncleared rights warn rather than block, so the one
    // click no longer has an acknowledgment to make and a web-search image is
    // no longer sent to detailed review for its licence.
    it('offers one click that also approves the image', async () => {
      expect(await quick(bomb())).toMatchObject({
        eligible: false,
        eligibleWithMediaSteps: true,
        mediaSteps: [
          { slotKey: 'item-image', review: true, acknowledgeRights: false },
        ],
      });
    });

    it('asks only for what is still missing', async () => {
      const reviewed = {
        status: 'approved',
        assetUrl: URL,
        mediaReviewRevision: 1,
        actorId: 'a',
        actorEmail: 'a',
        at: 'x',
      };
      expect((await quick(bomb({}, { review: reviewed }))).mediaSteps).toEqual(
        [],
      );
    });

    it('takes a web-search image in one click like any other', async () => {
      expect(
        await quick(
          bomb(
            {},
            {
              provenance: { acquisition: 'retrieve', provider: 'brave-search' },
            },
          ),
        ),
      ).toMatchObject({
        eligibleWithMediaSteps: true,
      });
    });

    it.each([
      [
        'an image a model saw the answer written in',
        { visualCheck: { status: 'leaks', evidence: 'HENRY 14' } },
      ],
      [
        'blocked rights',
        { rights: { status: 'BLOCKED', source: 'media-rights' } },
      ],
      ['no image at all', { status: 'planned', asset: null }],
    ])('sends %s to detailed review', async (_name, slotOver) => {
      expect(await quick(bomb({}, slotOver))).toMatchObject({
        eligible: false,
        eligibleWithMediaSteps: false,
      });
    });

    it('requires accepted answers', async () => {
      const result = await quick(
        bomb({
          draft: {
            prompt: { ar: 'من هذا؟' },
            answerPayload: { mode: 'match', acceptedAnswers: [] },
          },
        }),
      );
      expect(result.reasons).toContain('الإجابات المقبولة غير مكتملة.');
      expect(result.eligibleWithMediaSteps).toBe(false);
    });
  });

  it('records direct human judgment without fabricating an assessment', async () => {
    const { service, candidates } = build({
      current: candidate({
        humanAssessment: null,
        factVerification: null,
        qualityEvaluation: null,
      }),
    });
    jest
      .spyOn(service as never, 'canonicalDto' as never)
      .mockResolvedValue({} as never);
    await service.approve(
      'candidate-1',
      { expectedRevision: 1, assessmentBasis: 'HUMAN_DIRECT_REVIEW' },
      actor,
    );
    expect(candidates.findOneAndUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ reviewRevision: 1, reviewStatus: 'pending' }),
      expect.objectContaining({
        $set: expect.objectContaining({
          reviewDecision: expect.objectContaining({
            assessmentBasis: 'HUMAN_DIRECT_REVIEW',
            factualStateAtApproval: null,
            reviewerId: 'reviewer-1',
          }),
        }),
      }),
      expect.anything(),
    );
    const update = (
      candidates.findOneAndUpdate.mock.calls as unknown as Array<
        [unknown, { $set: Record<string, unknown> }]
      >
    )[0][1];
    expect(update.$set.humanAssessment).toBeUndefined();
  });

  it('records explicit publication intent separately from legacy approvals', async () => {
    const { service, candidates } = build({
      current: candidate({
        humanAssessment: null,
        factVerification: null,
        qualityEvaluation: null,
      }),
    });
    jest
      .spyOn(service as never, 'canonicalDto' as never)
      .mockResolvedValue({} as never);
    await service.approve(
      'candidate-1',
      {
        expectedRevision: 1,
        assessmentBasis: 'HUMAN_DIRECT_REVIEW',
        readyPublicationAuthorized: true,
      },
      actor,
    );
    expect(candidates.findOneAndUpdate).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        $set: expect.objectContaining({
          reviewDecision: expect.objectContaining({
            readyPublicationAuthorized: true,
            reviewerId: 'reviewer-1',
          }),
        }),
      }),
      expect.anything(),
    );
  });

  it('routes overlaps to detailed review while keeping automated contradictions eligible for direct review', async () => {
    const { service: contradictedService } = build({
      current: candidate({
        status: 'fact_blocked',
        factVerification: { state: 'CONTRADICTED' },
      }),
    });
    expect(
      (await contradictedService.detail('candidate-1')).reviewEligibility
        .quickReview.eligible,
    ).toBe(true);

    const { service } = build({
      current: candidate({
        findings: [
          {
            code: 'POTENTIAL_OVERLAP_IN_BATCH',
            severity: 'warning',
            message: 'overlap',
          },
        ],
      }),
    });
    expect(
      (await service.detail('candidate-1')).reviewEligibility.quickReview
        .eligible,
    ).toBe(false);
    await expect(
      service.approve(
        'candidate-1',
        { expectedRevision: 1, assessmentBasis: 'HUMAN_DIRECT_REVIEW' },
        actor,
      ),
    ).rejects.toThrow('Detailed review is required');
  });

  it.each([
    {
      findings: [
        {
          code: 'DUPLICATE_IN_BATCH',
          severity: 'blocking',
          message: 'duplicate',
        },
      ],
    },
    {
      findings: [
        {
          code: 'FAMILY_COMPLIANCE_MISMATCH',
          severity: 'warning',
          message: 'family',
        },
      ],
    },
  ])(
    'blocks direct review for unresolved hard or exceptional findings %#',
    async (overrides) => {
      const { service } = build({ current: candidate(overrides) });
      expect(
        (await service.detail('candidate-1')).reviewEligibility.quickReview
          .eligible,
      ).toBe(false);
      await expect(
        service.approve(
          'candidate-1',
          { expectedRevision: 1, assessmentBasis: 'HUMAN_DIRECT_REVIEW' },
          actor,
        ),
      ).rejects.toThrow();
    },
  );

  it('keeps direct review open when a family simply has no automatic rule', async () => {
    // Most families have none, so "unverified" is the ordinary state of a
    // candidate, not an exception: the reviewer approving it is the manual
    // check. A detected mismatch (above) still takes the full form.
    const { service } = build({
      current: candidate({
        findings: [
          {
            code: 'FAMILY_COMPLIANCE_UNVERIFIED',
            severity: 'warning',
            message: 'family',
          },
        ],
      }),
    });
    const { quickReview } = (await service.detail('candidate-1'))
      .reviewEligibility;
    expect(quickReview.reasons).not.toContain(
      'تتطلب ملاءمة العائلة مراجعة تفصيلية.',
    );
  });

  it('blocks direct review when live canonical compatibility fails', async () => {
    const { service } = build({
      compatibilityBlockers: [{ code: 'BAD', message: 'bad' }],
    });
    expect(
      (await service.detail('candidate-1')).reviewEligibility.quickReview
        .eligible,
    ).toBe(false);
    await expect(
      service.approve(
        'candidate-1',
        { expectedRevision: 1, assessmentBasis: 'HUMAN_DIRECT_REVIEW' },
        actor,
      ),
    ).rejects.toThrow();
  });

  it('rechecks direct-review eligibility inside the transaction', async () => {
    const current = candidate({
      humanAssessment: null,
      factVerification: null,
      qualityEvaluation: null,
    });
    const { service, candidates } = build({ current });
    jest
      .spyOn(service as never, 'canonicalDto' as never)
      .mockResolvedValue({} as never);
    candidates.findOne
      .mockImplementationOnce(() => chain(current))
      .mockImplementationOnce(() =>
        chain(
          candidate({
            findings: [
              {
                code: 'FAMILY_COMPLIANCE_MISMATCH',
                severity: 'warning',
                message: 'family',
              },
            ],
          }),
        ),
      );
    await expect(
      service.approve(
        'candidate-1',
        { expectedRevision: 1, assessmentBasis: 'HUMAN_DIRECT_REVIEW' },
        actor,
      ),
    ).rejects.toThrow('Detailed review is required');
    expect(candidates.findOneAndUpdate).not.toHaveBeenCalled();
  });
  it('records a standard rejection without an explanation and preserves attribution', async () => {
    const { service, candidates } = build();
    await service.reject(
      'candidate-1',
      { expectedRevision: 1, reasonCode: 'DUPLICATE' },
      actor,
    );
    expect(candidates.findOneAndUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        reviewRevision: 1,
        reviewStatus: { $in: ['pending', 'approved', null] },
      }),
      expect.objectContaining({
        $set: expect.objectContaining({
          reviewDecision: expect.objectContaining({
            reasonCode: 'DUPLICATE',
            explanation: '',
            reviewerId: 'reviewer-1',
            revision: 2,
          }),
        }),
      }),
      expect.anything(),
    );
  });

  it('stores the owner note beside the reason', async () => {
    const noted = build();
    await noted.service.reject(
      'candidate-1',
      {
        expectedRevision: 1,
        reasonCode: 'LOW_QUALITY',
        explanation: 'سهل',
        note: 'الكل يعرفها',
      },
      actor,
    );
    const update = (service: ReturnType<typeof build>) =>
      (service.candidates.findOneAndUpdate.mock.calls as unknown[][])[0][1] as {
        $set: { reviewDecision: Record<string, unknown> };
        $push: { reviewEvents: { details: unknown } };
      };
    expect(update(noted).$set.reviewDecision).toMatchObject({
      explanation: 'سهل',
      note: 'الكل يعرفها',
    });
    expect(update(noted).$push.reviewEvents.details).toEqual({
      note: 'الكل يعرفها',
    });

    const plain = build();
    await plain.service.reject(
      'candidate-1',
      { expectedRevision: 1, reasonCode: 'LOW_QUALITY', explanation: 'سهل' },
      actor,
    );
    expect(update(plain).$set.reviewDecision.note).toBeNull();
    expect(update(plain).$push.reviewEvents.details).toBeNull();
  });

  it('requires an explanation for OTHER and rejects repeated decisions', async () => {
    const { service, candidates } = build();
    await expect(
      service.reject(
        'candidate-1',
        { expectedRevision: 1, reasonCode: 'OTHER' },
        actor,
      ),
    ).rejects.toThrow('non-empty explanation');
    expect(candidates.findOneAndUpdate).not.toHaveBeenCalled();
    const rejected = build({
      current: candidate({ reviewStatus: 'rejected' }),
    });
    await expect(
      rejected.service.reject(
        'candidate-1',
        { expectedRevision: 1, reasonCode: 'DUPLICATE' },
        actor,
      ),
    ).rejects.toThrow('already rejected');
  });

  it('fails closed on a saved in-batch overlap with no stable reference', async () => {
    const { service, candidates } = build({
      current: candidate({
        findings: [
          {
            code: 'POTENTIAL_OVERLAP_IN_BATCH',
            severity: 'warning',
            message: 'potential overlap',
          },
        ],
      }),
    });
    await expect(
      service.approve(
        'candidate-1',
        { expectedRevision: 1, explanation: 'reviewed' } as never,
        actor,
      ),
    ).rejects.toMatchObject({
      response: { code: 'OVERLAP_EVIDENCE_UNVERIFIABLE' },
    });
    expect(candidates.findOneAndUpdate).not.toHaveBeenCalled();
  });
  it('fails approval when fresh inventory is incomplete', async () => {
    const { service, candidates } = build({ inventoryStatus: 'PARTIAL' });
    await expect(
      service.approve(
        'candidate-1',
        { expectedRevision: 1, explanation: 'reviewed' } as never,
        actor,
      ),
    ).rejects.toThrow('Historical inventory is incomplete');
    expect(candidates.findOneAndUpdate).not.toHaveBeenCalled();
  });

  it('fails approval when fresh screening detects a duplicate', async () => {
    const { service, candidates } = build({
      screen: {
        passed: false,
        findings: [
          {
            code: 'DUPLICATE_HISTORICAL_CONTENT',
            severity: 'blocking',
            message: 'duplicate',
          },
        ],
      },
    });
    await expect(
      service.approve(
        'candidate-1',
        { expectedRevision: 1, explanation: 'reviewed' } as never,
        actor,
      ),
    ).rejects.toThrow('Historical duplicate screening changed');
    expect(candidates.findOneAndUpdate).not.toHaveBeenCalled();
  });
  it('rejects an approval when the reviewer revision is stale', async () => {
    const { service, candidates } = build({
      current: candidate({
        reviewRevision: 2,
        humanAssessment: { factualState: 'SUPPORTED', assessedRevision: 2 },
      }),
      updated: null,
    });

    await expect(
      service.approve(
        'candidate-1',
        { expectedRevision: 1, explanation: 'stale' } as never,
        actor,
      ),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(candidates.findOneAndUpdate).not.toHaveBeenCalled();
  });

  it('invalidates factual and quality assessments when a material edit is saved and preserves historical snapshot', async () => {
    const current = candidate({
      authoring: { stepsFromMin: 3, rationale: 'keep' },
      factVerification: { state: 'SUPPORTED' },
      qualityEvaluation: { recommendation: 'PASS' },
      humanAssessment: { factualState: 'SUPPORTED', assessedRevision: 1 },
    });
    const { service, candidates, screen, compatibility } = build({
      current,
      canonicalReferences: true,
    });

    await service.edit(
      'candidate-1',
      {
        expectedRevision: 1,
        draft: current.draft,
        factualClaims: [' updated claim '],
        explanation: 'edited wording',
      } as never,
      actor,
    );

    expect(screen.beginBatch).toHaveBeenCalledTimes(1);
    expect(screen.screen).toHaveBeenCalledWith(
      current.draft,
      { rationale: 'keep' },
      expect.anything(),
    );
    expect(compatibility.evaluate).toHaveBeenCalled();
    expect(candidates.findOneAndUpdate).toHaveBeenCalledWith(
      {
        candidateId: 'candidate-1',
        reviewRevision: 1,
        publishedContentItemId: null,
      },
      expect.objectContaining({
        $set: expect.objectContaining({
          factVerification: null,
          qualityEvaluation: null,
          humanAssessment: null,
          lastInvalidatedAssessments: expect.objectContaining({
            invalidatedAtRevision: 2,
            previousRevision: 1,
            factVerification: { state: 'SUPPORTED' },
            qualityEvaluation: { recommendation: 'PASS' },
            humanAssessment: { factualState: 'SUPPORTED', assessedRevision: 1 },
          }),
          reviewStatus: 'pending',
        }),
        $inc: { reviewRevision: 1 },
      }),
      { returnDocument: 'after', runValidators: true },
    );
  });

  it('preserves assessments and advances assessedRevision on a non-material metadata-only edit', async () => {
    const current = candidate({
      factVerification: { state: 'SUPPORTED' },
      qualityEvaluation: { recommendation: 'PASS' },
      humanAssessment: {
        factualState: 'SUPPORTED',
        assessedRevision: 1,
        evidence: [{ url: 'https://example.test/ev' }],
      },
    });
    const { service, candidates } = build({
      current,
      canonicalReferences: true,
    });

    await service.edit(
      'candidate-1',
      {
        expectedRevision: 1,
        draft: {
          ...(current.draft as Record<string, unknown>),
          metadata: { notes: 'admin editorial note' },
        },
        factualClaims: ['claim 1'],
        explanation: 'Added editorial metadata note only',
      } as never,
      actor,
    );

    expect(candidates.findOneAndUpdate).toHaveBeenCalledWith(
      {
        candidateId: 'candidate-1',
        reviewRevision: 1,
        publishedContentItemId: null,
      },
      expect.objectContaining({
        $set: expect.objectContaining({
          humanAssessment: expect.objectContaining({
            factualState: 'SUPPORTED',
            assessedRevision: 2,
            previousAssessedRevision: 1,
          }),
        }),
        $inc: { reviewRevision: 1 },
        $push: {
          reviewEvents: expect.objectContaining({
            action: 'edited',
            details: expect.objectContaining({
              materialChange: false,
              assessmentsInvalidated: false,
              changedFields: ['draft.metadata'],
            }),
          }),
        },
      }),
      { returnDocument: 'after', runValidators: true },
    );
  });

  it('rejects candidate edits that attempt to retarget world, scope, mechanic, or status', async () => {
    const current = candidate();
    const { service, candidates } = build({ current });

    await expect(
      service.edit(
        'candidate-1',
        {
          expectedRevision: 1,
          draft: {
            ...(current.draft as Record<string, unknown>),
            scopeId: 'different-scope-id',
          },
          factualClaims: ['claim 1'],
          explanation: 'try retargeting scope',
        } as never,
        actor,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);

    await expect(
      service.edit(
        'candidate-1',
        {
          expectedRevision: 1,
          draft: {
            ...(current.draft as Record<string, unknown>),
            status: 'ready',
          },
          factualClaims: ['claim 1'],
          explanation: 'try promoting status',
        } as never,
        actor,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(candidates.findOneAndUpdate).not.toHaveBeenCalled();
  });

  it('lets an edited text card keep its many names, and no other typed answer', async () => {
    const edited = (draft: Record<string, unknown>) => {
      const current = candidate();
      const { service } = build({ current, canonicalReferences: true });
      return service.edit(
        'candidate-1',
        {
          expectedRevision: 1,
          draft: {
            prompt: { ar: 'عملة أي دولة؟' },
            answerPayload: {
              mode: 'match',
              acceptedAnswers: Array.from(
                { length: 70 },
                (_, i) => `دولة ${i}`,
              ),
            },
            ...draft,
          },
          factualClaims: ['claim 1'],
          explanation: 'one word',
        } as never,
        actor,
      );
    };
    const codes = (write: Promise<unknown>) =>
      write.then(
        () => [],
        (error: { getResponse?: () => { fieldErrors?: { code: string }[] } }) =>
          (error.getResponse?.().fieldErrors ?? []).map(({ code }) => code),
      );
    expect(await codes(edited({}))).toContain(
      'MATCH_ACCEPTED_ANSWERS_COUNT_INVALID',
    );
    expect(
      await codes(
        edited({
          mechanicPayload: { bombTextCard: { text: 'دولار، غير أمريكا' } },
        }),
      ),
    ).not.toContain('MATCH_ACCEPTED_ANSWERS_COUNT_INVALID');
  });

  it('rejects duplicate normalized multiple-choice options during edit validation', async () => {
    const current = candidate();
    const { service, candidates } = build({ current });

    await expect(
      service.edit(
        'candidate-1',
        {
          expectedRevision: 1,
          draft: {
            prompt: { ar: 'من فاز؟' },
            answerPayload: {
              mode: 'multiple_choice',
              options: [
                { id: 'a', label: { ar: 'الأهلي' } },
                { id: 'b', label: { ar: 'الاهلي!' } },
              ],
              correctOptionId: 'a',
            },
          },
          factualClaims: ['claim 1'],
          explanation: 'duplicate normalized options',
        } as never,
        actor,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(candidates.findOneAndUpdate).not.toHaveBeenCalled();
  });

  it('requires an explicit factual override for non-supported assessments', async () => {
    const { service, candidates } = build({
      current: candidate({
        humanAssessment: {
          factualState: 'UNSUPPORTED',
          assessedRevision: 1,
        },
      }),
    });

    await expect(
      service.approve(
        'candidate-1',
        { expectedRevision: 1, explanation: 'approve anyway' } as never,
        actor,
      ),
    ).rejects.toThrow(
      'UNSUPPORTED factual assessment requires explicit resolution',
    );
    expect(candidates.findOneAndUpdate).not.toHaveBeenCalled();
  });

  it('rejects ACCEPTED_WITH_EVIDENCE when humanAssessment has no recorded evidence URLs', async () => {
    const { service, candidates } = build({
      current: candidate({
        humanAssessment: {
          factualState: 'UNSUPPORTED',
          assessedRevision: 1,
          evidence: [],
        },
      }),
    });

    await expect(
      service.approve(
        'candidate-1',
        {
          expectedRevision: 1,
          explanation: 'approve with evidence override',
          factualOverrideCode: 'ACCEPTED_WITH_EVIDENCE',
          factualOverrideExplanation: 'claimed evidence without url',
        } as never,
        actor,
      ),
    ).rejects.toThrow(
      'ACCEPTED_WITH_EVIDENCE requires at least one recorded evidence URL',
    );
    expect(candidates.findOneAndUpdate).not.toHaveBeenCalled();
  });

  it('disallows routine CLAIM_NOT_ANSWER_CRITICAL override on CONTRADICTED assessments', async () => {
    const { service, candidates } = build({
      current: candidate({
        humanAssessment: {
          factualState: 'CONTRADICTED',
          assessedRevision: 1,
          evidence: [{ url: 'https://example.test/ev' }],
        },
      }),
    });

    await expect(
      service.approve(
        'candidate-1',
        {
          expectedRevision: 1,
          explanation: 'approve contradicted',
          factualOverrideCode: 'CLAIM_NOT_ANSWER_CRITICAL',
          factualOverrideExplanation: 'not critical',
        } as never,
        actor,
      ),
    ).rejects.toThrow(
      'CONTRADICTED factual assessment can only be resolved with ACCEPTED_WITH_EVIDENCE',
    );
    expect(candidates.findOneAndUpdate).not.toHaveBeenCalled();
  });

  it('fails closed during approval when canonical compatibility has blockers or target provenance is broken', async () => {
    const { service, candidates } = build({
      compatibilityBlockers: [
        { code: 'MECHANIC_EXCLUDED_BY_SCOPE', message: 'Excluded' },
      ],
    });

    await expect(
      service.approve(
        'candidate-1',
        { expectedRevision: 1, explanation: 'approve' } as never,
        actor,
      ),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(candidates.findOneAndUpdate).not.toHaveBeenCalled();
  });

  it('prevents rejected candidates from creating canonical drafts', async () => {
    const { service } = build({
      current: candidate({ reviewStatus: 'rejected' }),
    });

    await expect(service.createDraft('candidate-1', 1, actor)).rejects.toThrow(
      'Rejected candidates cannot create drafts',
    );
  });

  it('returns the existing publication instead of creating a duplicate draft', async () => {
    const { service, publications } = build({
      publication: { contentItemId: 'content-1' },
    });

    await expect(service.createDraft('candidate-1', 1, actor)).resolves.toEqual(
      {
        contentItemId: 'content-1',
        status: 'draft',
        alreadyCreated: true,
      },
    );
    expect(publications.findOne).toHaveBeenCalledWith({
      candidateId: 'candidate-1',
    });
  });

  it('a refusal names its rule: a READY issue, a stored finding', () => {
    const { service } = build();
    const codeOf = (error: unknown) =>
      (
        service as unknown as {
          extractBulkError(e: unknown): { errorCode: string };
        }
      ).extractBulkError(error).errorCode;
    expect(
      codeOf(
        new WorldContentValidationError([
          { code: 'QASSA_ATHAR_WORLD_CONFLICT', message: 'x' },
        ]),
      ),
    ).toBe('QASSA_ATHAR_WORLD_CONFLICT');
    const refusal = (over: Record<string, unknown>) => {
      try {
        (
          service as unknown as { assertDraftCreationSafety(c: unknown): void }
        ).assertDraftCreationSafety(over);
      } catch (error) {
        return codeOf(error);
      }
      return null;
    };
    const approved = (over: Record<string, unknown>) =>
      candidate({
        reviewStatus: 'approved',
        reviewRevision: 2,
        reviewDecision: {
          decision: 'approved',
          reviewerId: 'reviewer-1',
          reviewerEmail: 'reviewer@example.test',
          revision: 2,
          assessmentBasis: 'HUMAN_DIRECT_REVIEW',
        },
        reviewEvents: [
          {
            action: 'approved',
            actorId: 'reviewer-1',
            actorEmail: 'reviewer@example.test',
            revision: 2,
          },
        ],
        ...over,
      }) as unknown as Record<string, unknown>;
    expect(refusal(approved({}))).toBeNull();
    expect(
      refusal(
        approved({
          findings: [
            { code: 'ANSWER_IN_PROMPT', severity: 'blocking', message: 'x' },
          ],
        }),
      ),
    ).toBe('ANSWER_IN_PROMPT');
  });

  it('the detailed path still needs evidence before a contradicted question gets a draft', async () => {
    const detailed = (evidence: unknown[]) =>
      build({
        current: candidate({
          status: 'fact_blocked',
          factVerification: { state: 'CONTRADICTED' },
          reviewStatus: 'approved',
          reviewRevision: 2,
          humanAssessment: {
            factualState: 'CONTRADICTED',
            assessedRevision: 1,
            evidence,
          },
          reviewDecision: {
            decision: 'approved',
            factualOverrideCode: 'ACCEPTED_WITH_EVIDENCE',
            factualOverrideExplanation: 'A newer source settles it.',
            reviewerId: 'reviewer-1',
            reviewerEmail: 'reviewer@example.test',
            revision: 2,
          },
          reviewEvents: [
            {
              action: 'approved',
              actorId: 'reviewer-1',
              actorEmail: 'reviewer@example.test',
              revision: 2,
            },
          ],
        }),
      });
    for (const [evidence, message] of [
      [[], 'requires recorded human evidence'],
      [[{ url: 'https://a.test' }], 'requires claim-associated evidence'],
    ] as const) {
      const { service, contentItems } = detailed([...evidence]);
      jest
        .spyOn(service as never, 'canonicalDto' as never)
        .mockResolvedValue({ scopeId: 'scope-id' } as never);
      await expect(
        service.createDraft('candidate-1', 2, actor),
      ).rejects.toThrow(message);
      expect(contentItems.create).not.toHaveBeenCalled();
    }
  });

  it('creates no draft for a ready publication the fresh screening would refuse', async () => {
    // A draft publication then refuses can neither be published nor rejected.
    const { service, contentItems } = build({
      current: candidate({
        reviewStatus: 'approved',
        reviewRevision: 2,
        reviewDecision: {
          decision: 'approved',
          readyPublicationAuthorized: true,
          reviewerId: 'reviewer-1',
          reviewerEmail: 'reviewer@example.test',
          revision: 2,
        },
        reviewEvents: [
          {
            action: 'approved',
            actorId: 'reviewer-1',
            actorEmail: 'reviewer@example.test',
            revision: 2,
            details: { readyPublicationAuthorized: true },
          },
        ],
      }),
      screen: {
        passed: false,
        findings: [{ code: 'NEW_RULE', severity: 'blocking', message: 'x' }],
      },
    });
    jest
      .spyOn(service as never, 'canonicalDto' as never)
      .mockResolvedValue({ scopeId: 'scope-id' } as never);
    await expect(service.createDraft('candidate-1', 2, actor)).rejects.toThrow(
      'Fresh screening has blocking findings',
    );
    expect(contentItems.create).not.toHaveBeenCalled();
  });

  describe('Phase C Final Safety Audit characterization', () => {
    it('rejects human assessment trying to directly mark a CONTRADICTED candidate as SUPPORTED', async () => {
      const { service } = build({
        current: candidate({
          factVerification: { state: 'CONTRADICTED' },
          status: 'fact_blocked',
          factualClaims: ['Claim 1'],
        }),
      });

      await expect(
        service.assess(
          'candidate-1',
          {
            expectedRevision: 0,
            factualState: 'SUPPORTED',
            factualExplanation: 'Reviewer thinks it is supported.',
            evidence: [
              {
                url: 'https://example.test/source',
                title: 'Official correction note',
                note: 'Explicit note explaining why the claim is valid.',
              },
            ],
            quality: {
              correctness: 4,
              mechanicFit: 4,
              clarity: 4,
              multiplayerFit: 4,
              originality: 4,
              explanation: 'Quality is sound.',
            },
          } as never,
          actor,
        ),
      ).rejects.toThrow(
        'Candidate has contradictory automated factual verification; it cannot be marked SUPPORTED directly',
      );
    });

    it('rejects bare evidence URLs without explanatory note on CONTRADICTED assessments', async () => {
      const { service } = build({
        current: candidate({
          factVerification: { state: 'CONTRADICTED' },
          status: 'fact_blocked',
          factualClaims: ['Claim 1'],
        }),
      });

      await expect(
        service.assess(
          'candidate-1',
          {
            expectedRevision: 0,
            factualState: 'CONTRADICTED',
            factualExplanation:
              'Automated verification contradicted the claim.',
            evidence: [{ url: 'https://example.test/unrelated' }],
            quality: {
              correctness: 2,
              mechanicFit: 4,
              clarity: 4,
              multiplayerFit: 4,
              originality: 4,
              explanation: 'Requires factual review.',
            },
          } as never,
          actor,
        ),
      ).rejects.toThrow(
        'Evidence for contradicted claims must include an explanatory title or note',
      );
    });

    it('rejects evidence with out-of-range claimIndex', async () => {
      const { service } = build({
        current: candidate({
          factualClaims: ['Claim 1'],
        }),
      });

      await expect(
        service.assess(
          'candidate-1',
          {
            expectedRevision: 0,
            factualState: 'UNSUPPORTED',
            factualExplanation: 'Verification unsupported.',
            evidence: [
              {
                url: 'https://example.test/source',
                claimIndex: 99,
                note: 'Invalid claim index reference.',
              },
            ],
            quality: {
              correctness: 3,
              mechanicFit: 4,
              clarity: 4,
              multiplayerFit: 4,
              originality: 4,
              explanation: 'Quality explanation.',
            },
          } as never,
          actor,
        ),
      ).rejects.toThrow('is out of bounds for candidate factual claims');
    });

    it('voids prior approval decision and resets reviewStatus to pending on non-material edit after approval', async () => {
      const current = candidate({
        reviewStatus: 'approved',
        reviewRevision: 2,
        humanAssessment: {
          factualState: 'SUPPORTED',
          assessedRevision: 2,
          evidence: [{ url: 'https://example.test/ev' }],
        },
        reviewDecision: {
          decision: 'approved',
          explanation: 'Approved at revision 2',
          revision: 2,
        },
      });
      const { service, candidates } = build({
        current,
        canonicalReferences: true,
      });

      await service.edit(
        'candidate-1',
        {
          expectedRevision: 2,
          draft: {
            ...(current.draft as Record<string, unknown>),
            metadata: { notes: 'Post-approval editorial tag' },
          },
          factualClaims: ['claim 1'],
          explanation: 'Editorial note added post-approval',
        } as never,
        actor,
      );

      expect(candidates.findOneAndUpdate).toHaveBeenCalledWith(
        {
          candidateId: 'candidate-1',
          reviewRevision: 2,
          publishedContentItemId: null,
        },
        expect.objectContaining({
          $set: expect.objectContaining({
            reviewStatus: 'pending',
            reviewDecision: null,
            humanAssessment: expect.objectContaining({
              assessedRevision: 3,
              previousAssessedRevision: 2,
            }),
          }),
          $inc: { reviewRevision: 1 },
          $push: {
            reviewEvents: expect.objectContaining({
              action: 'edited',
              details: expect.objectContaining({
                materialChange: false,
                previousApprovalVoided: true,
              }),
            }),
          },
        }),
        { returnDocument: 'after', runValidators: true },
      );
    });

    it('records automatedContradictionOverridden and originalFactVerification on valid ACCEPTED_WITH_EVIDENCE override', async () => {
      const current = candidate({
        reviewRevision: 1,
        status: 'awaiting_review',
        factualClaims: ['Mercy heals allies'],
        factVerification: { state: 'CONTRADICTED', confidence: 0.9 },
        humanAssessment: {
          factualState: 'CONTRADICTED',
          assessedRevision: 1,
          evidence: [
            {
              url: 'https://example.test/patch-notes',
              claimIndex: 0,
              claimText: 'Mercy heals allies',
              title: 'Official patch note',
              note: 'Patch 2.0 confirms healing behavior overrides initial contradiction.',
            },
          ],
        },
      });
      const { service, candidates } = build({
        current,
        canonicalReferences: true,
      });

      await service.approve(
        'candidate-1',
        {
          expectedRevision: 1,
          explanation:
            'Approving with verified official patch evidence override.',
          factualOverrideCode: 'ACCEPTED_WITH_EVIDENCE',
          factualOverrideExplanation:
            'A newer official patch note resolves the contradicted claim completely.',
          searchContradictionShown: true,
        } as never,
        actor,
      );

      expect(candidates.findOneAndUpdate).toHaveBeenCalledWith(
        {
          candidateId: 'candidate-1',
          reviewRevision: 1,
          publishedContentItemId: null,
        },
        expect.objectContaining({
          $set: expect.objectContaining({
            reviewStatus: 'approved',
            reviewDecision: expect.objectContaining({
              decision: 'approved',
              exceptionalOverride: true,
              automatedContradictionOverridden: true,
              factualOverrideCode: 'ACCEPTED_WITH_EVIDENCE',
              originalFactVerification: {
                state: 'CONTRADICTED',
                confidence: 0.9,
              },
            }),
          }),
        }),
        expect.objectContaining({
          returnDocument: 'after',
          runValidators: true,
          session: expect.any(Object),
        }),
      );
    });
  });

  describe('Slice 3C Family Compliance Enforcement & Invalidation', () => {
    it('blocks approval and throws ConflictException when candidate has FAMILY_COMPLIANCE_MISMATCH finding', async () => {
      const current = candidate({
        findings: [
          {
            code: 'FAMILY_COMPLIANCE_MISMATCH',
            severity: 'warning',
            message: 'Candidate content breaches assigned family directive',
          },
        ],
      });
      const { service } = build({ current });
      await expect(
        service.approve(
          'candidate-1',
          {
            expectedRevision: 1,
            explanation: 'Trying to approve mismatched candidate',
          } as never,
          actor,
        ),
      ).rejects.toThrow(ConflictException);
    });

    it('computeReviewEligibility blocks canApprove when candidate has FAMILY_COMPLIANCE_MISMATCH finding', async () => {
      const current = candidate({
        findings: [
          {
            code: 'FAMILY_COMPLIANCE_MISMATCH',
            severity: 'warning',
            message: 'Candidate content breaches assigned family directive',
          },
        ],
      });
      const { service } = build({ current });
      const presented = await service.detail('candidate-1');
      expect(presented.reviewEligibility.canApprove).toBe(false);
      expect(presented.reviewEligibility.canCreateDraft).toBe(false);
      expect(
        presented.reviewEligibility.approvalBlockers.some((b: string) =>
          b.includes('FAMILY_COMPLIANCE_MISMATCH'),
        ),
      ).toBe(true);
    });

    it('allows approval of candidate with FAMILY_COMPLIANCE_UNVERIFIED recording manual_review in familyCompliance and reviewDecision', async () => {
      const current = candidate({
        findings: [
          {
            code: 'FAMILY_COMPLIANCE_UNVERIFIED',
            severity: 'warning',
            message: 'No automated structural rules for assigned family',
          },
        ],
        authoring: {
          assignedSlot: {
            slotIndex: 0,
            familyKey: 'trivia-history',
          },
        },
      });
      const { service, candidates } = build({ current });
      await service.approve(
        'candidate-1',
        {
          expectedRevision: 1,
          explanation:
            'Human reviewer confirmed candidate matches trivia-history family.',
        } as never,
        actor,
      );
      expect(candidates.findOneAndUpdate).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          $set: expect.objectContaining({
            reviewStatus: 'approved',
            authoring: expect.objectContaining({
              familyCompliance: expect.objectContaining({
                assignedFamilyKey: 'trivia-history',
                isCompliant: true,
                verificationMethod: 'manual_review',
                resolvedByReviewerId: 'reviewer-1',
              }),
            }),
            reviewDecision: expect.objectContaining({
              familyComplianceResolution: expect.objectContaining({
                resolvedByReviewer: true,
                assignedFamilyKey: 'trivia-history',
                reviewerExplanation:
                  'Human reviewer confirmed candidate matches trivia-history family.',
              }),
            }),
          }),
        }),
        expect.anything(),
      );
    });

    it('edit re-evaluates family compliance against modified draft and updates authoring', async () => {
      const current = candidate({
        authoring: {
          assignedSlot: {
            slotIndex: 0,
            familyKey: 'anagram-rearrange',
          },
          familyCompliance: {
            assignedFamilyKey: 'anagram-rearrange',
            isCompliant: false,
            verificationMethod: 'rule_evaluated',
          },
        },
      });
      const { service, candidates } = build({ current });
      await service.edit(
        'candidate-1',
        {
          expectedRevision: 1,
          explanation: 'Fixing anagram prompt and options to match family',
          draft: {
            prompt: { ar: 'رتب الحروف: (س - م - ك)' },
            answerPayload: {
              mode: 'multiple_choice',
              options: [
                { id: '1', label: { ar: 'سمك' } },
                { id: '2', label: { ar: 'لحم' } },
              ],
              correctOptionId: '1',
            },
          },
        } as never,
        actor,
      );
      expect(candidates.findOneAndUpdate).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          $set: expect.objectContaining({
            authoring: expect.objectContaining({
              familyCompliance: expect.objectContaining({
                assignedFamilyKey: 'anagram-rearrange',
                isCompliant: true,
                verificationMethod: 'rule_evaluated',
              }),
            }),
          }),
        }),
        expect.anything(),
      );
    });

    it('allows normal approval of legacy V1 candidate without assignedSlot', async () => {
      const current = candidate({
        findings: [],
        authoring: {},
      });
      const { service, candidates } = build({ current });
      await service.approve(
        'candidate-1',
        {
          expectedRevision: 1,
          explanation: 'Approving legacy candidate',
        } as never,
        actor,
      );
      expect(candidates.findOneAndUpdate).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          $set: expect.objectContaining({
            reviewStatus: 'approved',
          }),
        }),
        expect.anything(),
      );
    });

    it('propagates assignedSlot.familyKey and respects approved family reassignment into canonical ContentItem DRAFT metadata without mutating assignedSlot', async () => {
      const slotAssigned = candidate({
        reviewStatus: 'approved',
        draft: {
          prompt: { ar: 'رتب الحروف: (س - م - ك)' },
          answerPayload: {
            mode: 'multiple_choice',
            options: [
              { id: 'a', label: { ar: 'سمك' } },
              { id: 'b', label: { ar: 'لحم' } },
              { id: 'c', label: { ar: 'خبز' } },
              { id: 'd', label: { ar: 'تمر' } },
            ],
            correctOptionId: 'a',
          },
          metadata: { notes: 'concept | solve' },
        },
        authoring: {
          concept: 'concept',
          assignedSlot: {
            slotIndex: 0,
            familyKey: 'anagram-rearrange',
            familyNameAr: 'ترتيب الحروف المبعثرة',
          },
          familyCompliance: {
            assignedFamilyKey: 'anagram-rearrange',
            isCompliant: true,
            verificationMethod: 'rule_evaluated',
          },
        },
      });
      const { service } = build({ current: slotAssigned });
      jest
        .spyOn(
          service as unknown as {
            references: () => Promise<unknown>;
          },
          'references',
        )
        .mockResolvedValue({
          job: {
            _id: 'job-1',
            worldKey: 'puzzles',
            scopeKey: 'wordplay-letters',
            mechanicKey: 'read-your-opponent',
          },
          scope: { _id: '660000000000000000000010' },
          challengeType: { _id: '660000000000000000000020' },
          compatibility: {},
        });
      const dto = await (
        service as unknown as {
          canonicalDto: (cand: unknown) => Promise<{
            metadata?: Record<string, unknown>;
          }>;
        }
      ).canonicalDto(slotAssigned);
      expect(dto.metadata).toEqual({
        notes: 'concept | solve',
        familyKey: 'anagram-rearrange',
      });
      expect(
        (
          slotAssigned as unknown as {
            authoring: { assignedSlot: { familyKey: string } };
          }
        ).authoring.assignedSlot.familyKey,
      ).toBe('anagram-rearrange');

      // Reassigned family case
      const reassigned = candidate({
        reviewStatus: 'approved',
        draft: {
          prompt: { ar: 'ما جمع كلمة قلم؟' },
          answerPayload: {
            mode: 'multiple_choice',
            options: [
              { id: 'a', label: { ar: 'أقلام' } },
              { id: 'b', label: { ar: 'قلمون' } },
              { id: 'c', label: { ar: 'قلمات' } },
              { id: 'd', label: { ar: 'أقاليم' } },
            ],
            correctOptionId: 'a',
          },
          metadata: { notes: 'concept | solve' },
        },
        authoring: {
          concept: 'concept',
          assignedSlot: {
            slotIndex: 0,
            familyKey: 'anagram-rearrange',
          },
          familyCompliance: {
            assignedFamilyKey: 'anagram-rearrange',
            reassignedFamilyKey: 'plural-form',
            effectiveFamilyKey: 'plural-form',
            isCompliant: true,
            verificationMethod: 'manual_review',
            resolvedByReviewerId: 'reviewer-1',
          },
        },
      });
      const builtReassigned = build({ current: reassigned });
      jest
        .spyOn(
          builtReassigned.service as unknown as {
            references: () => Promise<unknown>;
          },
          'references',
        )
        .mockResolvedValue({
          job: {
            _id: 'job-1',
            worldKey: 'puzzles',
            scopeKey: 'wordplay-letters',
            mechanicKey: 'read-your-opponent',
          },
          scope: { _id: '660000000000000000000010' },
          challengeType: { _id: '660000000000000000000020' },
          compatibility: {},
        });
      const reassignedDto = await (
        builtReassigned.service as unknown as {
          canonicalDto: (cand: unknown) => Promise<{
            metadata?: Record<string, unknown>;
          }>;
        }
      ).canonicalDto(reassigned);
      expect(reassignedDto.metadata).toEqual({
        notes: 'concept | solve',
        familyKey: 'plural-form',
      });
      expect(
        (
          reassigned as unknown as {
            authoring: { assignedSlot: { familyKey: string } };
          }
        ).authoring.assignedSlot.familyKey,
      ).toBe('anagram-rearrange');
    });
  });
});

describe('«مو مكرر»: quick approval that acknowledges an overlap', () => {
  const ITEM_ID = '64b7f0c2a1b2c3d4e5f60718';
  const FP = `ovl1:${'a'.repeat(64)}`;
  const overlap = (overrides: Record<string, unknown> = {}) => ({
    code: 'POTENTIAL_OVERLAP_HISTORICAL_CONTENT',
    severity: 'warning',
    message: 'Potential overlap',
    fingerprint: FP,
    evidence: {
      candidateContentHash: 'c'.repeat(64),
      reasonCode: 'SAME_SUBJECT_DIFFERENT_ANGLE',
      reference: {
        kind: 'CANONICAL_READY',
        id: ITEM_ID,
        contentHash: 'r'.repeat(64),
      },
    },
    ...overrides,
  });
  const quick = (findings: unknown[], extra: Record<string, unknown> = {}) =>
    candidate({
      humanAssessment: null,
      factVerification: null,
      qualityEvaluation: null,
      findings,
      ...extra,
    });
  const overlappingItem = {
    _id: ITEM_ID,
    status: 'ready',
    prompt: { ar: 'من سجّل هدف الفوز في نهائي ٢٠١٢؟' },
    answerPayload: {
      mode: 'multiple_choice',
      options: [
        { id: 'a', label: { ar: 'دروغبا' } },
        { id: 'b', label: { ar: 'لامبارد' } },
      ],
      correctOptionId: 'a',
    },
  };
  const approveNotDuplicate = (
    service: ContentEngineReviewService,
    fingerprint = FP,
    over: object = {},
  ) =>
    service.approve(
      'candidate-1',
      {
        expectedRevision: 1,
        assessmentBasis: 'HUMAN_DIRECT_REVIEW',
        overlapAcknowledgments: [{ fingerprint }],
        ...over,
      },
      actor,
    );

  it.each([
    [{ favourite: true }, true],
    [{ favourite: false }, undefined],
    [{}, undefined],
  ])('keeps «عجبني» with the approval only when tapped: %p', async (over, kept) => {
    const { service, candidates } = build({
      current: quick([overlap()]),
      screen: { passed: true, findings: [overlap()] },
    });
    jest
      .spyOn(service as never, 'canonicalDto' as never)
      .mockResolvedValue({} as never);
    await approveNotDuplicate(service, FP, over);
    const [, update] = candidates.findOneAndUpdate.mock
      .calls[0] as unknown as [
      unknown,
      { $set: { reviewDecision: { favourite?: boolean } } },
    ];
    expect(update.$set.reviewDecision.favourite).toBe(kept);
  });

  it('offers the button with the overlapping question beside it', async () => {
    const { service } = build({
      current: quick([overlap()]),
      contentItemRows: [overlappingItem],
    });
    const { quickReview } = (await service.detail('candidate-1'))
      .reviewEligibility;
    expect(quickReview.eligible).toBe(false);
    expect(quickReview.eligibleWithNotDuplicate).toBe(true);
    expect(quickReview.notDuplicateSteps).toEqual([
      {
        fingerprint: FP,
        code: 'POTENTIAL_OVERLAP_HISTORICAL_CONTENT',
        reasonCode: 'SAME_SUBJECT_DIFFERENT_ANGLE',
        reference: { kind: 'CANONICAL_READY', id: ITEM_ID },
        prompt: 'من سجّل هدف الفوز في نهائي ٢٠١٢؟',
        answer: 'دروغبا',
      },
    ]);
  });

  it('reads a sibling candidate as the overlapping question in a batch', async () => {
    const { service } = build({
      current: quick([
        overlap({
          code: 'POTENTIAL_OVERLAP_APPROVED_CANDIDATE',
          evidence: {
            candidateContentHash: 'c'.repeat(64),
            reasonCode: null,
            reference: {
              kind: 'APPROVED_CANDIDATE',
              id: 'candidate-9',
              contentHash: 'r'.repeat(64),
            },
          },
        }),
      ]),
      siblings: [
        {
          candidateId: 'candidate-9',
          draft: {
            prompt: { ar: 'كم مرة فاز؟' },
            answerPayload: { mode: 'closest', correctValue: 5 },
          },
        },
      ],
    });
    const { quickReview } = (await service.detail('candidate-1'))
      .reviewEligibility;
    expect(quickReview.eligibleWithNotDuplicate).toBe(true);
    expect(quickReview.notDuplicateSteps[0]).toMatchObject({
      prompt: 'كم مرة فاز؟',
      answer: '5',
    });
  });

  it('withholds the button when the overlapping question cannot be shown', async () => {
    const { service } = build({ current: quick([overlap()]) });
    const { quickReview } = (await service.detail('candidate-1'))
      .reviewEligibility;
    expect(quickReview.notDuplicateSteps[0].prompt).toBeNull();
    expect(quickReview.eligibleWithNotDuplicate).toBe(false);
  });

  it('clears the flag and approves in one act, recorded like the detailed path', async () => {
    const { service, candidates } = build({
      current: quick([overlap()]),
      screen: { passed: true, findings: [overlap()] },
    });
    jest
      .spyOn(service as never, 'canonicalDto' as never)
      .mockResolvedValue({} as never);
    await approveNotDuplicate(service);
    const update = (
      candidates.findOneAndUpdate.mock.calls as unknown as Array<
        [
          unknown,
          {
            $set: { reviewDecision: Record<string, unknown> };
            $push: {
              reviewEvents: {
                $each: Array<{
                  action: string;
                  details: { overlapAcknowledgments?: string[] };
                }>;
              };
            };
          },
        ]
      >
    )[0][1];
    expect(update.$set.reviewDecision).toMatchObject({
      decision: 'approved',
      assessmentBasis: 'HUMAN_DIRECT_REVIEW',
      overlapAcknowledgments: [
        expect.objectContaining({
          fingerprint: FP,
          code: 'POTENTIAL_OVERLAP_HISTORICAL_CONTENT',
          reference: expect.objectContaining({ id: ITEM_ID }),
          acknowledgedRevision: 1,
        }),
      ],
    });
    const approved = update.$push.reviewEvents.$each.find(
      (event) => event.action === 'approved',
    );
    expect(approved?.details.overlapAcknowledgments).toEqual([FP]);
  });

  it.each([
    [
      'a proven historical duplicate',
      [
        overlap(),
        {
          code: 'DUPLICATE_HISTORICAL_CONTENT',
          severity: 'blocking',
          message: 'duplicate',
        },
      ],
    ],
    [
      'a duplicate in the batch',
      [
        overlap(),
        { code: 'DUPLICATE_IN_BATCH', severity: 'blocking', message: 'dup' },
      ],
    ],
    [
      'incomplete historical verification',
      [
        overlap(),
        {
          code: 'HISTORICAL_INVENTORY_PARTIAL',
          severity: 'warning',
          message: 'partial',
        },
      ],
    ],
    [
      'overlap evidence that cannot be verified',
      [overlap({ fingerprint: undefined })],
    ],
  ])('refuses it alongside %s', async (_label, findings) => {
    const { service, candidates } = build({
      current: quick(findings),
      contentItemRows: [overlappingItem],
    });
    expect(
      (await service.detail('candidate-1')).reviewEligibility.quickReview
        .eligibleWithNotDuplicate,
    ).toBe(false);
    await expect(approveNotDuplicate(service)).rejects.toThrow(
      'Detailed review is required',
    );
    expect(candidates.findOneAndUpdate).not.toHaveBeenCalled();
  });

  it.each([
    [
      'a family mismatch',
      {
        findings: [
          overlap(),
          {
            code: 'FAMILY_COMPLIANCE_MISMATCH',
            severity: 'warning',
            message: 'family',
          },
        ],
      },
    ],
  ])(
    'refuses it when the overlap is not the only blocker: %s',
    async (_label, extra) => {
      const { service, candidates } = build({
        current: quick([overlap()], extra),
        contentItemRows: [overlappingItem],
      });
      expect(
        (await service.detail('candidate-1')).reviewEligibility.quickReview
          .eligibleWithNotDuplicate,
      ).toBe(false);
      await expect(approveNotDuplicate(service)).rejects.toThrow(
        'Detailed review is required',
      );
      expect(candidates.findOneAndUpdate).not.toHaveBeenCalled();
    },
  );

  it('refuses it when compatibility has a blocker', async () => {
    const { service, candidates } = build({
      current: quick([overlap()]),
      contentItemRows: [overlappingItem],
      compatibilityBlockers: [{ code: 'BAD', message: 'bad' }],
    });
    expect(
      (await service.detail('candidate-1')).reviewEligibility.quickReview
        .eligibleWithNotDuplicate,
    ).toBe(false);
    await expect(approveNotDuplicate(service)).rejects.toThrow();
    expect(candidates.findOneAndUpdate).not.toHaveBeenCalled();
  });

  it('refuses it when the fresh screen inside the transaction proves a duplicate', async () => {
    const { service, candidates } = build({
      current: quick([overlap()]),
      screen: {
        passed: false,
        findings: [
          {
            code: 'DUPLICATE_HISTORICAL_CONTENT',
            severity: 'blocking',
            message: 'duplicate',
          },
        ],
      },
    });
    jest
      .spyOn(service as never, 'canonicalDto' as never)
      .mockResolvedValue({} as never);
    await expect(approveNotDuplicate(service)).rejects.toThrow(
      'Fresh screening has blocking findings',
    );
    expect(candidates.findOneAndUpdate).not.toHaveBeenCalled();
  });

  it('refuses an acknowledgment that no longer matches the fresh evidence', async () => {
    const { service, candidates } = build({
      current: quick([overlap()]),
      screen: { passed: true, findings: [overlap()] },
    });
    jest
      .spyOn(service as never, 'canonicalDto' as never)
      .mockResolvedValue({} as never);
    await expect(
      approveNotDuplicate(service, `ovl1:${'b'.repeat(64)}`),
    ).rejects.toMatchObject({
      response: expect.objectContaining({
        code: 'OVERLAP_ACKNOWLEDGMENT_REQUIRED',
      }),
    });
    expect(candidates.findOneAndUpdate).not.toHaveBeenCalled();
  });

  it('still keeps factual overrides out of quick review', async () => {
    const { service } = build({ current: quick([overlap()]) });
    await expect(
      service.approve(
        'candidate-1',
        {
          expectedRevision: 1,
          assessmentBasis: 'HUMAN_DIRECT_REVIEW',
          overlapAcknowledgments: [{ fingerprint: FP }],
          factualOverrideCode: 'CLAIM_NOT_ANSWER_CRITICAL',
        } as never,
        actor,
      ),
    ).rejects.toThrow('Exceptional decisions require detailed review');
  });

  it('keeps a plain quick approval refusing an unacknowledged overlap', async () => {
    const { service } = build({
      current: quick([overlap()]),
      contentItemRows: [overlappingItem],
    });
    await expect(
      service.approve(
        'candidate-1',
        { expectedRevision: 1, assessmentBasis: 'HUMAN_DIRECT_REVIEW' },
        actor,
      ),
    ).rejects.toThrow('Detailed review is required');
  });
});

describe('ContentEngineReviewService.bulkApproveAndPublish', () => {
  const URL_COMPOSER =
    '/uploads/world-content/content-items/composer-cleared.png';
  const URL_WIKI = '/uploads/world-content/content-items/wiki-photo.png';

  const makeHarness = (
    initialCandidates: Array<Record<string, unknown>>,
    jobMap: Record<string, Record<string, unknown>>,
  ) => {
    const store = new Map<string, Record<string, unknown>>(
      initialCandidates.map((c) => [String(c.candidateId), structuredClone(c)]),
    );
    const candidates = {
      findOne: jest.fn((filter: { candidateId?: string }) =>
        chain(filter?.candidateId ? (store.get(filter.candidateId) ?? null) : null),
      ),
      findOneAndUpdate: jest.fn(),
      updateOne: jest.fn(
        (
          filter: { candidateId?: string; mediaReviewRevision?: number },
          update: {
            $set?: Record<string, unknown>;
            $push?: { mediaEvents?: unknown };
          },
        ) => {
          const doc = filter.candidateId ? store.get(filter.candidateId) : null;
          if (!doc) return chain({ matchedCount: 0, modifiedCount: 0 });
          if (
            filter.mediaReviewRevision !== undefined &&
            (doc.mediaReviewRevision ?? 0) !== filter.mediaReviewRevision
          ) {
            return chain({ matchedCount: 0, modifiedCount: 0 });
          }
          if (update.$set) Object.assign(doc, update.$set);
          if (update.$push?.mediaEvents) {
            const events = Array.isArray(doc.mediaEvents) ? doc.mediaEvents : [];
            events.push(update.$push.mediaEvents);
            doc.mediaEvents = events;
          }
          return chain({ matchedCount: 1, modifiedCount: 1 });
        },
      ),
      find: jest.fn(() => chain([])),
    };
    const jobs = {
      findById: jest.fn((id: string) => chain(jobMap[id] ?? null)),
    };
    const publications = { findOne: jest.fn(() => chain(null)) };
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
    const contentItems = { create: jest.fn(), update: jest.fn(), findOne: jest.fn() };
    const worlds = {
      findBySlug: jest.fn(async () => ({ _id: 'world-id', status: 'active' })),
    };
    const scopes = {
      findBySlugInWorld: jest.fn(async (_worldId: string, slug: string) => ({
        _id: `scope-${slug}`,
        worldId: 'world-id',
        name: slug,
        slug,
        status: 'active',
        excludedChallengeTypeIds: [],
      })),
    };
    const challengeTypes = {
      findBySlug: jest.fn(async (slug: string) => ({
        _id: `challenge-${slug}`,
        name: slug,
        slug,
        family: slug,
        itemStructure: 'discrete-triple',
        answerMode: 'multiple_choice',
        defaultPresentation: { inputType: 'multiple-choice' },
        scoringRuleId: 'standard',
        status: 'active',
      })),
    };
    const mongoSession = {
      withTransaction: async (fn: () => Promise<void>) => fn(),
      endSession: async () => undefined,
    };
    const connection = {
      startSession: jest.fn(async () => mongoSession),
      model: jest.fn(() => ({
        updateOne: jest.fn(() => chain({ matchedCount: 1 })),
        find: jest.fn(() => chain([])),
        findById: jest.fn(() => chain(null)),
      })),
    };

    const service = new ContentEngineReviewService(
      candidates as never,
      jobs as never,
      { find: jest.fn(() => chain([])) } as never,
      publications as never,
      connection as never,
      screen as never,
      compatibility as never,
      contentItems as never,
      worlds as never,
      scopes as never,
      challengeTypes as never,
    );

    const mediaReview = new CandidateMediaReviewService(
      candidates as never,
      jobs as never,
      {} as never,
      service,
    );

    return { service, mediaReview, store };
  };

  it('approves and publishes multiple candidates, auto-approving CLEARED akwaan-composer media via CandidateMediaReviewService', async () => {
    const { service, mediaReview, store } = makeHarness(
      [
        candidate({
          candidateId: 'cand-text',
          jobId: 'job-text',
          reviewRevision: 1,
          mediaPlan: [],
          mediaReviewRevision: 0,
        }),
        candidate({
          candidateId: 'cand-composer',
          jobId: 'job-media',
          reviewRevision: 1,
          mediaReviewRevision: 1,
          mediaEvents: [],
          draft: {
            prompt: { ar: 'من هذا؟' },
            media: { type: 'image', assets: [{ url: URL_COMPOSER }] },
            answerPayload: {
              mode: 'multiple_choice',
              options: [
                { id: 'a', label: { ar: 'أ' } },
                { id: 'b', label: { ar: 'ب' } },
              ],
              correctOptionId: 'a',
            },
          },
          mediaPlan: [
            {
              slotKey: 'subject-image',
              purpose: 'gameplay',
              required: true,
              status: 'resolved',
              asset: { url: URL_COMPOSER, mimetype: 'image/png' },
              provenance: {
                acquisition: 'generate',
                provider: 'akwaan-composer',
              },
              rights: { status: 'CLEARED', source: 'provider' },
              review: null,
              rightsAcknowledgement: null,
            },
          ],
        }),
      ],
      {
        'job-text': {
          _id: 'job-text',
          mechanicKey: 'read-your-opponent',
          worldKey: 'world',
          scopeKey: 'scope',
          status: 'awaiting_review',
        },
        'job-media': {
          _id: 'job-media',
          mechanicKey: 'ekshifni',
          worldKey: 'world',
          scopeKey: 'arab-media-stars',
          status: 'awaiting_review',
        },
      },
    );

    const recordReviewSpy = jest.spyOn(mediaReview, 'recordReview');
    const approveSpy = jest
      .spyOn(service, 'approve')
      .mockImplementation(async (candidateId, dto) => {
        const doc = store.get(candidateId)!;
        // Enforce that any governed slot is already media-approved before approve succeeds.
        const slots = (doc.mediaPlan ?? []) as Array<{
          required?: boolean;
          review?: { status?: string } | null;
        }>;
        if (slots.some((s) => s.required && s.review?.status !== 'approved')) {
          throw new ConflictException({
            code: 'MEDIA_REVIEW_REQUIRED',
            message: 'Required gameplay media needs a human media approval.',
          });
        }
        doc.reviewStatus = 'approved';
        doc.reviewRevision = dto.expectedRevision + 1;
        return {
          candidateId,
          reviewRevision: doc.reviewRevision as number,
          publishedContentItemId: null,
        } as never;
      });
    const createDraftSpy = jest
      .spyOn(service, 'createDraft')
      .mockImplementation(async (candidateId, expectedRevision) => {
        const doc = store.get(candidateId)!;
        const contentItemId = `item-${candidateId}`;
        doc.publishedContentItemId = contentItemId;
        doc.reviewRevision = expectedRevision + 1;
        return {
          contentItemId,
          status: 'draft',
          alreadyCreated: false,
        } as never;
      });
    const publishReadySpy = jest
      .spyOn(service, 'publishReady')
      .mockImplementation(async (candidateId, expectedRevision) => {
        const doc = store.get(candidateId)!;
        doc.reviewRevision = expectedRevision + 1;
        return {
          id: doc.publishedContentItemId,
          status: 'ready',
        } as never;
      });

    const result = await service.bulkApproveAndPublish(
      {
        candidates: [
          { candidateId: 'cand-text', expectedRevision: 1 },
          {
            candidateId: 'cand-composer',
            expectedRevision: 1,
            mediaReviewRevision: 1,
          },
        ],
      },
      actor,
      mediaReview,
    );

    expect(result).toEqual({
      approvedCount: 2,
      failedCount: 0,
      results: [
        {
          candidateId: 'cand-text',
          status: 'approved',
          contentItemId: 'item-cand-text',
        },
        {
          candidateId: 'cand-composer',
          status: 'approved',
          contentItemId: 'item-cand-composer',
        },
      ],
    });
    expect(recordReviewSpy).toHaveBeenCalledTimes(1);
    expect(recordReviewSpy).toHaveBeenCalledWith(
      'cand-composer',
      'subject-image',
      { expectedMediaReviewRevision: 1, status: 'approved' },
      actor,
    );
    const updatedComposer = store.get('cand-composer')!;
    expect(updatedComposer.mediaReviewRevision).toBe(2);
    expect(
      (updatedComposer.mediaPlan as Array<{ review?: { status?: string } }>)[0]
        .review?.status,
    ).toBe('approved');
    expect(updatedComposer.mediaEvents).toEqual([
      expect.objectContaining({ action: 'media_reviewed' }),
    ]);
    expect(approveSpy).toHaveBeenCalledWith(
      'cand-composer',
      {
        expectedRevision: 1,
        assessmentBasis: 'HUMAN_DIRECT_REVIEW',
        readyPublicationAuthorized: true,
      },
      actor,
    );
    expect(createDraftSpy).toHaveBeenCalledWith(
      'cand-composer',
      2,
      actor,
      undefined,
    );
    expect(publishReadySpy).toHaveBeenCalledWith(
      'cand-composer',
      3,
      actor,
      undefined,
    );
  });

  it('isolates failures for stale revisions and unapproved non-composer media while succeeding for other candidates', async () => {
    const { service, mediaReview, store } = makeHarness(
      [
        candidate({
          candidateId: 'cand-stale',
          jobId: 'job-text',
          reviewRevision: 5,
          mediaPlan: [],
        }),
        candidate({
          candidateId: 'cand-non-composer',
          jobId: 'job-media',
          reviewRevision: 1,
          mediaReviewRevision: 1,
          draft: {
            prompt: { ar: 'من هذا؟' },
            media: { type: 'image', assets: [{ url: URL_WIKI }] },
            answerPayload: {
              mode: 'multiple_choice',
              options: [
                { id: 'a', label: { ar: 'أ' } },
                { id: 'b', label: { ar: 'ب' } },
              ],
              correctOptionId: 'a',
            },
          },
          mediaPlan: [
            {
              slotKey: 'subject-image',
              purpose: 'gameplay',
              required: true,
              status: 'resolved',
              asset: { url: URL_WIKI, mimetype: 'image/png' },
              provenance: {
                acquisition: 'retrieve',
                provider: 'wikimedia-commons',
              },
              rights: { status: 'CLEARED', source: 'media-rights' },
              review: null,
              rightsAcknowledgement: null,
            },
          ],
        }),
        candidate({
          candidateId: 'cand-ok',
          jobId: 'job-text',
          reviewRevision: 2,
          mediaPlan: [],
        }),
      ],
      {
        'job-text': {
          _id: 'job-text',
          mechanicKey: 'read-your-opponent',
          worldKey: 'world',
          scopeKey: 'scope',
          status: 'awaiting_review',
        },
        'job-media': {
          _id: 'job-media',
          mechanicKey: 'ekshifni',
          worldKey: 'world',
          scopeKey: 'arab-media-stars',
          status: 'awaiting_review',
        },
      },
    );

    const recordReviewSpy = jest.spyOn(mediaReview, 'recordReview');
    jest
      .spyOn(service, 'approve')
      .mockImplementation(async (candidateId, dto) => {
        const doc = store.get(candidateId)!;
        const slots = (doc.mediaPlan ?? []) as Array<{
          required?: boolean;
          review?: { status?: string } | null;
        }>;
        if (slots.some((s) => s.required && s.review?.status !== 'approved')) {
          throw new ConflictException({
            code: 'MEDIA_REVIEW_REQUIRED',
            message: 'Required gameplay media needs a human media approval.',
          });
        }
        doc.reviewStatus = 'approved';
        doc.reviewRevision = dto.expectedRevision + 1;
        return {
          candidateId,
          reviewRevision: doc.reviewRevision as number,
          publishedContentItemId: null,
        } as never;
      });
    jest
      .spyOn(service, 'createDraft')
      .mockImplementation(async (candidateId, expectedRevision) => {
        const doc = store.get(candidateId)!;
        const contentItemId = `item-${candidateId}`;
        doc.publishedContentItemId = contentItemId;
        doc.reviewRevision = expectedRevision + 1;
        return {
          contentItemId,
          status: 'draft',
          alreadyCreated: false,
        } as never;
      });
    jest
      .spyOn(service, 'publishReady')
      .mockImplementation(async (candidateId, expectedRevision) => {
        const doc = store.get(candidateId)!;
        doc.reviewRevision = expectedRevision + 1;
        return {
          id: doc.publishedContentItemId,
          status: 'ready',
        } as never;
      });

    const result = await service.bulkApproveAndPublish(
      {
        candidates: [
          { candidateId: 'cand-stale', expectedRevision: 1 },
          {
            candidateId: 'cand-non-composer',
            expectedRevision: 1,
            mediaReviewRevision: 1,
          },
          { candidateId: 'cand-ok', expectedRevision: 2 },
        ],
      },
      actor,
      mediaReview,
    );

    expect(recordReviewSpy).not.toHaveBeenCalled();
    expect(result.approvedCount).toBe(1);
    expect(result.failedCount).toBe(2);
    expect(result.results).toEqual([
      expect.objectContaining({
        candidateId: 'cand-stale',
        status: 'failed',
        errorCode: 'ConflictException',
        errorMessage: 'Candidate changed; reload before reviewing',
      }),
      expect.objectContaining({
        candidateId: 'cand-non-composer',
        status: 'failed',
        errorCode: 'MEDIA_REVIEW_REQUIRED',
      }),
      {
        candidateId: 'cand-ok',
        status: 'approved',
        contentItemId: 'item-cand-ok',
      },
    ]);
  });

  describe('bulk retry of an accepted question that never published', () => {
    const textJob = {
      'job-text': {
        _id: 'job-text',
        mechanicKey: 'read-your-opponent',
        worldKey: 'world',
        scopeKey: 'scope',
        status: 'awaiting_review',
      },
    };
    const approvedEvent = {
      action: 'approved',
      actorId: 'reviewer-1',
      actorEmail: 'reviewer@example.test',
      revision: 2,
      details: { readyPublicationAuthorized: true },
    };
    const accepted = (over: Record<string, unknown> = {}) =>
      candidate({
        candidateId: 'c',
        jobId: 'job-text',
        reviewStatus: 'approved',
        reviewRevision: 2,
        mediaPlan: [],
        reviewDecision: {
          readyPublicationAuthorized: true,
          reviewerId: 'reviewer-1',
          reviewerEmail: 'reviewer@example.test',
          revision: 2,
        },
        reviewEvents: [approvedEvent],
        ...over,
      });
    const pending = (over: Record<string, unknown> = {}) =>
      candidate({
        candidateId: 'c',
        jobId: 'job-text',
        reviewRevision: 1,
        mediaPlan: [],
        ...over,
      });
    const refusal = new ConflictException({ code: 'X', message: 'م' });

    const setup = (row: Record<string, unknown>) => {
      const harness = makeHarness([row], textJob);
      const { service, store } = harness;
      const doc = store.get('c')!;
      const approve = jest
        .spyOn(service, 'approve')
        .mockImplementation(async () => {
          doc.reviewStatus = 'approved';
          doc.reviewRevision = (doc.reviewRevision as number) + 1;
          return {
            reviewRevision: doc.reviewRevision,
            publishedContentItemId: null,
          } as never;
        });
      const createDraft = jest
        .spyOn(service, 'createDraft')
        .mockImplementation(async () => {
          doc.publishedContentItemId = 'item-1';
          doc.reviewRevision = (doc.reviewRevision as number) + 1;
          return { contentItemId: 'item-1' } as never;
        });
      const publishReady = jest
        .spyOn(service, 'publishReady')
        .mockImplementation(async () => {
          doc.reviewRevision = (doc.reviewRevision as number) + 1;
          return { id: 'item-1' } as never;
        });
      const run = async (expectedRevision: number, over: object = {}) =>
        (
          await service.bulkApproveAndPublish(
            { candidates: [{ candidateId: 'c', expectedRevision, ...over }] },
            actor,
            harness.mediaReview,
          )
        ).results[0];
      return { service, doc, approve, createDraft, publishReady, run };
    };

    it('passes «عجبني» on with the approval, and never adds it by itself', async () => {
      const loved = setup(pending());
      await loved.run(1, { favourite: true });
      expect(loved.approve.mock.calls[0][1]).toMatchObject({ favourite: true });
      const plain = setup(pending());
      await plain.run(1);
      expect(plain.approve.mock.calls[0][1]).not.toHaveProperty('favourite');
    });

    it('marks one that was accepted before and only publishes now', async () => {
      const t = setup(accepted());
      const mark = jest.spyOn(t.service, 'setFavourite');
      await t.run(2, { favourite: true });
      expect(mark).toHaveBeenCalledWith('c', true);
      expect(t.approve).not.toHaveBeenCalled();
      const plain = setup(accepted());
      const untouched = jest.spyOn(plain.service, 'setFavourite');
      await plain.run(2);
      expect(untouched).not.toHaveBeenCalled();
    });

    it('takes «عجبني» back without touching the approval', async () => {
      const { service, store } = makeHarness([accepted()], textJob);
      expect(await service.setFavourite('c', false)).toEqual({
        candidateId: 'c',
        favourite: false,
      });
      expect(store.get('c')).toMatchObject({
        reviewStatus: 'approved',
        reviewRevision: 2,
        'reviewDecision.favourite': false,
      });
      await expect(service.setFavourite('gone', true)).rejects.toThrow(
        ConflictException,
      );
    });

    it('publishes a question accepted before without approving it again', async () => {
      const t = setup(accepted());
      expect(await t.run(2)).toEqual({
        candidateId: 'c',
        status: 'approved',
        contentItemId: 'item-1',
      });
      expect(t.approve).not.toHaveBeenCalled();
      expect(t.createDraft).toHaveBeenCalledTimes(1);
      expect(t.createDraft).toHaveBeenCalledWith('c', 2, actor, undefined);
      expect(t.publishReady).toHaveBeenCalledTimes(1);
      expect(t.publishReady).toHaveBeenCalledWith('c', 3, actor, undefined);
    });

    it('resumes from the draft', async () => {
      const t = setup(
        accepted({ publishedContentItemId: 'item-1', reviewRevision: 3 }),
      );
      expect(await t.run(3)).toMatchObject({ status: 'approved' });
      expect(t.approve).not.toHaveBeenCalled();
      expect(t.createDraft).not.toHaveBeenCalled();
      expect(t.publishReady).toHaveBeenCalledWith('c', 3, actor, undefined);
    });

    it('refuses an approved question without authorisation', async () => {
      const t = setup(accepted({ reviewEvents: [] }));
      t.approve.mockRestore();
      expect(await t.run(2)).toMatchObject({
        status: 'failed',
        errorCode: 'QUICK_REVIEW_INELIGIBLE',
      });
      expect(t.createDraft).not.toHaveBeenCalled();
      expect(t.publishReady).not.toHaveBeenCalled();
    });

    it('stores why publication was refused', async () => {
      const atDraft = setup(pending());
      atDraft.createDraft.mockRejectedValue(refusal);
      expect(await atDraft.run(1)).toMatchObject({
        status: 'failed',
        errorCode: 'X',
        errorMessage: 'م',
      });
      expect(atDraft.doc.reviewRevision).toBe(2);
      expect(atDraft.doc.publishFailure).toMatchObject({
        code: 'X',
        message: 'م',
        revision: 2,
      });

      const atApprove = setup(pending());
      atApprove.approve.mockRejectedValue(refusal);
      await atApprove.run(1);
      expect(atApprove.doc.reviewStatus).toBe('pending');
      expect(atApprove.doc.reviewRevision).toBe(1);
      expect(atApprove.doc.publishFailure).toMatchObject({
        code: 'X',
        revision: 1,
      });
    });

    it('a revision conflict stores nothing and says where the question is now', async () => {
      const behind = setup(pending({ reviewRevision: 5 }));
      expect(await behind.run(1)).toMatchObject({
        status: 'failed',
        currentRevision: 5,
      });
      expect(behind.doc).not.toHaveProperty('publishFailure');

      const lostRace = setup(pending());
      lostRace.approve.mockRejectedValue(
        new ConflictException({ message: 'changed', currentRevision: 2 }),
      );
      expect(await lostRace.run(1)).toMatchObject({ currentRevision: 2 });
      expect(lostRace.doc).not.toHaveProperty('publishFailure');
    });

    it('success clears the stored reason', async () => {
      const t = setup(
        accepted({
          publishFailure: { code: 'X', message: 'م', revision: 2 },
        }),
      );
      expect(await t.run(2)).toMatchObject({ status: 'approved' });
      expect(t.doc.publishFailure).toBeNull();
    });

    it('retrying a published question makes no second item', async () => {
      const t = setup(
        accepted({
          publishedContentItemId: 'item-1',
          reviewRevision: 4,
          reviewEvents: [
            approvedEvent,
            { action: 'ready_published', revision: 4 },
          ],
        }),
      );
      expect(await t.run(4)).toEqual({
        candidateId: 'c',
        status: 'approved',
        contentItemId: 'item-1',
      });
      expect(t.createDraft).not.toHaveBeenCalled();
      expect(t.publishReady).not.toHaveBeenCalled();
    });
  });
});
