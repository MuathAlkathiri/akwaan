import {
  ContentEngineReviewService,
  oddPieceMediaFailureLabel,
} from './content-engine-review.service';

const chain = <T>(value: T) => {
  const query = {
    lean: () => query,
    session: () => query,
    limit: () => query,
    sort: () => query,
    select: () => query,
    exec: async () => value,
  };
  return query;
};

describe('ContentEngineReviewService — odd-piece failed media review summary', () => {
  it.each([
    ['ODD_PIECE_NO_MATCHING_PHOTO', 'ما لقينا صورة مطابقة للسيارة المطلوبة'],
    ['MASK_AREA_TOO_SMALL', 'القطعة المطلوبة غير واضحة في الصورة'],
    ['IMAGE_EDIT_HTTP_ERROR', 'فشل تعديل الصورة عند المزوّد'],
    ['IMAGE_EDIT_FAILED', 'فشل تعديل الصورة عند المزوّد'],
    ['SEGMENTATION_HTTP_ERROR', 'فشل تحديد القطعة عند المزوّد'],
    ['SEGMENTATION_FAILED', 'فشل تحديد القطعة عند المزوّد'],
    ['ODD_PIECE_PHOTO_CHECK_UNAVAILABLE', 'فحص الصورة غير مفعّل'],
    ['UNKNOWN_NEW_FAILURE_CODE', 'تجهيز الصورة فشل'],
    [null, 'تجهيز الصورة فشل'],
    [undefined, 'تجهيز الصورة فشل'],
  ])('maps %s to %s', (code, expected) => {
    expect(oddPieceMediaFailureLabel(code)).toBe(expected);
  });

  const buildService = (mediaPlan: Array<Record<string, unknown>>) => {
    const row = {
      _id: 'cand-odd-1',
      candidateId: 'cand-odd-1',
      jobId: 'job-odd-1',
      ordinal: 0,
      status: 'awaiting_review',
      reviewStatus: 'pending',
      reviewRevision: 0,
      draft: {
        prompt: { ar: 'وين القطعة الدخيلة في هذه السيارة؟' },
        answerPayload: { mode: 'odd_piece' },
      },
      findings: [],
      factualClaims: [],
      compatibilityEvaluation: { preDraft: { blockers: [] } },
      mediaPlan,
      mediaReviewRevision: 1,
      publishedContentItemId: null,
      reviewEvents: [],
    };
    const job = {
      _id: 'job-odd-1',
      mechanicKey: 'odd-piece',
      worldKey: 'cars',
      scopeKey: 'american-cars',
      status: 'awaiting_review',
    };
    const candidates = {
      findOne: jest.fn(() => chain(row)),
      find: jest.fn(() => chain([row])),
    };
    const jobs = {
      findById: jest.fn(() => chain(job)),
      find: jest.fn(() => chain([job])),
    };
    const compatibility = {
      evaluate: jest.fn(() => ({
        status: 'INCOMPATIBLE',
        preDraft: {
          readiness: 'blocked',
          blockers: [{ code: 'ODD_PIECE_MODIFIED_IMAGE_MISSING', message: 'missing' }],
          warnings: [],
        },
      })),
    };
    const worlds = {
      findBySlug: jest.fn(async () => ({ _id: 'w1', status: 'active' })),
    };
    const scopes = {
      findBySlugInWorld: jest.fn(async () => ({
        _id: 's1',
        worldId: 'w1',
        name: 'American Cars',
        slug: 'american-cars',
        status: 'active',
        excludedChallengeTypeIds: [],
      })),
    };
    const challengeTypes = {
      findBySlug: jest.fn(async () => ({
        _id: 'ct1',
        name: 'القطعة الدخيلة',
        slug: 'odd-piece',
        answerMode: 'odd_piece',
        status: 'active',
      })),
    };
    return new ContentEngineReviewService(
      candidates as never,
      jobs as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      compatibility as never,
      {} as never,
      worlds as never,
      scopes as never,
      challengeTypes as never,
    );
  };

  it.each([
    [
      'original-image failed with ODD_PIECE_NO_MATCHING_PHOTO',
      [
        {
          slotKey: 'original-image',
          purpose: 'gameplay',
          required: true,
          status: 'failed',
          failureReason: 'ODD_PIECE_NO_MATCHING_PHOTO',
          failureDetail: 'wrong vehicle — museum interior',
        },
      ],
      'ما لقينا صورة مطابقة للسيارة المطلوبة',
    ],
    [
      'modified-image failed with MASK_AREA_TOO_SMALL while original-image resolved',
      [
        {
          slotKey: 'original-image',
          purpose: 'gameplay',
          required: true,
          status: 'resolved',
          asset: { url: '/uploads/world-content/content-items/orig.png' },
        },
        {
          slotKey: 'modified-image',
          purpose: 'gameplay',
          required: true,
          status: 'failed',
          failureReason: 'MASK_AREA_TOO_SMALL',
        },
      ],
      'القطعة المطلوبة غير واضحة في الصورة',
    ],
    [
      'modified-image failed with IMAGE_EDIT_HTTP_ERROR',
      [
        {
          slotKey: 'original-image',
          purpose: 'gameplay',
          required: true,
          status: 'resolved',
          asset: { url: '/uploads/world-content/content-items/orig.png' },
        },
        {
          slotKey: 'modified-image',
          purpose: 'gameplay',
          required: true,
          status: 'failed',
          failureReason: 'IMAGE_EDIT_HTTP_ERROR',
          failureDetail: 'Image editing provider responded 422: bad mask',
        },
      ],
      'فشل تعديل الصورة عند المزوّد',
    ],
    [
      'original-image failed with ODD_PIECE_PHOTO_CHECK_UNAVAILABLE',
      [
        {
          slotKey: 'original-image',
          purpose: 'gameplay',
          required: true,
          status: 'failed',
          failureReason: 'ODD_PIECE_PHOTO_CHECK_UNAVAILABLE',
        },
      ],
      'فحص الصورة غير مفعّل',
    ],
  ])(
    'surfaces the Arabic failure reason first instead of generic detailed-review line when %s',
    async (_label, mediaPlan, expectedReason) => {
      const service = buildService(mediaPlan);
      const presented = await service.detail('cand-odd-1');
      const quick = presented.reviewEligibility.quickReview;

      expect(quick.eligible).toBe(false);
      expect(quick.eligibleWithMediaSteps).toBe(false);
      expect(quick.reasons[0]).toBe(expectedReason);
      expect(quick.reasons).not.toContain('تتطلب الميكانيكية مراجعة تفصيلية.');
    },
  );
});
