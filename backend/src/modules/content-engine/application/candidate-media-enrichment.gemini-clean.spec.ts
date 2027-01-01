import { CandidateMediaEnrichmentService } from './candidate-media-enrichment.service';
import { MediaDiscoveryService } from './media-discovery.service';
import { EngineImageIngestionService } from '../infrastructure/engine-image-ingestion.service';
import { MediaVisualCheckService } from './media-visual-check.service';
import {
  GEMINI_IMAGE_CLEAN_PROVIDER,
  GeminiImageTextCleanerProvider,
} from '../infrastructure/gemini-image-text-cleaner.provider';
import { DiscoveredMedia } from '../domain/media-discovery';
import { MediaProviderError } from '../domain/media-acquisition.ports';
import { MediaVisualCheck } from '../domain/candidate-media-plan';

const FAKE_ORIGINAL_BYTES = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]);
const FAKE_CLEANED_BYTES = Buffer.from([0x89, 0x50, 0x4e, 0x47, 5, 6, 7, 8]);

function discovered(overrides: Partial<DiscoveredMedia> = {}): DiscoveredMedia {
  return {
    provider: 'brave',
    rank: 1,
    matchedPhrase: 'Snickers',
    title: 'Snickers chocolate bar wrapper',
    downloadUrl: 'https://images.example.com/snickers-wrapper.jpg',
    originalUrl: 'https://images.example.com/snickers-wrapper.jpg',
    originalMimetype: 'image/jpeg',
    pageUrl: 'https://example.com/snickers',
    width: 1200,
    height: 800,
    licence: { name: null, url: null, attributionRequired: null },
    author: null,
    credit: null,
    ...overrides,
  };
}

function makeHarness(options: {
  candidates: DiscoveredMedia[];
  visualCheck: (imageUrl: string) => MediaVisualCheck;
  cleanerEnabled?: boolean;
  cleanerMaxPerJob?: number;
  cleanerFn?: jest.Mock;
  /** False: no budget service bound. A function: what `reserve` does. */
  budget?: false | (() => Promise<unknown>);
}) {
  const discovery = {
    isAvailable: () => true,
    hasFallback: () => false,
    discover: jest.fn(async () => ({
      candidates: options.candidates,
      reports: [],
    })),
    discoverByProvider: jest.fn(async () => ({
      candidates: options.candidates,
      reports: [],
    })),
  } as unknown as MediaDiscoveryService;

  const ingestion = {
    ingestRemote: jest.fn(async ({ url, provenance }) => ({
      status: 'resolved' as const,
      asset: {
        url: 'https://cdn.akwaan.test/engine/original.jpg',
        mimetype: 'image/jpeg',
        width: 1200,
        height: 800,
      },
      provenance: {
        acquisition: 'retrieve' as const,
        provider: provenance.provider,
        sourceUrl: url,
      },
      rights: { status: 'UNKNOWN' as const, source: 'unrecorded' as const },
    })),
    readStoredBytes: jest.fn(async () => ({
      bytes: FAKE_ORIGINAL_BYTES,
      mimetype: 'image/jpeg',
    })),
    ingestBytes: jest.fn(async ({ provenance }) => ({
      status: 'resolved' as const,
      asset: {
        url: 'https://cdn.akwaan.test/engine/cleaned.png',
        mimetype: 'image/png',
        width: 1200,
        height: 800,
      },
      provenance: {
        acquisition: 'edit' as const,
        provider: provenance.provider,
        model: provenance.model,
        sourceUrl: provenance.sourceUrl,
        derivedFromUrl: provenance.derivedFromUrl,
      },
      rights: { status: 'UNKNOWN' as const, source: 'unrecorded' as const },
    })),
  } as unknown as EngineImageIngestionService;

  const visual = {
    isAvailable: () => true,
    check: jest.fn(async (input: { imageUrl: string }) =>
      options.visualCheck(input.imageUrl),
    ),
  } as unknown as MediaVisualCheckService;

  const cleanLeakedText =
    options.cleanerFn ??
    jest.fn(async () => ({
      imageBytes: FAKE_CLEANED_BYTES,
      mimetype: 'image/png',
      provider: GEMINI_IMAGE_CLEAN_PROVIDER,
      model: 'gemini-2.5-flash-image',
    }));

  const cleaner = {
    isEnabled: () => options.cleanerEnabled ?? true,
    maxPerJob: options.cleanerMaxPerJob ?? 20,
    modelName: 'gemini-2.5-flash-image',
    cleanLeakedText,
  } as unknown as GeminiImageTextCleanerProvider;

  const reserved: string[] = [];
  const reserve = jest.fn(async (input: { reservationId: string }) => {
    if (typeof options.budget === 'function') return options.budget();
    reserved.push(input.reservationId);
    return { reservedMicros: 150000 };
  });
  const reservationIds = jest.fn(async () => [...reserved]);
  const settle = jest.fn(async () => ({ actualMicros: 150000 }));
  const budget =
    options.budget === false
      ? undefined
      : ({ reserve, settle, reservationIds } as never);

  const service = new CandidateMediaEnrichmentService(
    discovery,
    ingestion,
    visual,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    cleaner,
    budget,
  );
  service.pause = async () => undefined;

  return {
    service,
    discovery,
    ingestion,
    visual,
    cleaner,
    cleanLeakedText,
    reserve,
    settle,
  };
}

function baseInput(jobId = 'job-1', candidateId = 'cand-1') {
  return {
    mechanicKey: 'bomb',
    scopeKey: 'snacks-baqala',
    familyKey: 'food-photo',
    mediaPlan: [
      {
        slotKey: 'item-image',
        purpose: 'gameplay' as const,
        required: true,
        status: 'planned' as const,
        failureReason: 'MEDIA_RETRIEVAL_NOT_CONFIGURED',
      },
    ],
    mediaReviewRevision: 1,
    draft: {
      prompt: { ar: 'وش هذا؟' },
      answerPayload: { mode: 'match', acceptedAnswers: ['سنيكرز', 'Snickers'] },
    },
    authoring: {
      mediaIntent: {
        slotKey: 'item-image',
        subject: 'Snickers',
        subjectAr: 'سنيكرز',
        kind: 'object',
        mustNotShow: ['Snickers', 'سنيكرز'],
      },
    },
    check: {
      jobId,
      candidateId,
      question: 'وش هذا؟',
      acceptedAnswers: ['سنيكرز', 'Snickers'],
    },
  };
}

describe('CandidateMediaEnrichmentService — Gemini text-clean fallback', () => {
  it('spends ZERO Gemini calls when a clean image is already found', async () => {
    const h = makeHarness({
      candidates: [discovered()],
      visualCheck: () => ({ status: 'clear' }),
    });

    const outcome = await h.service.enrich(baseInput());

    expect(outcome.resolved).toEqual(['item-image']);
    expect(h.cleanLeakedText).not.toHaveBeenCalled();
  });

  it('cleans a leaking image via Gemini, re-verifies it, and attaches when clear', async () => {
    const h = makeHarness({
      candidates: [discovered()],
      visualCheck: (url) =>
        url.includes('cleaned.png')
          ? { status: 'clear' }
          : {
              status: 'leaks',
              evidence: 'SNICKERS text printed on wrapper',
              hasReadableText: true,
            },
    });

    const outcome = await h.service.enrich(baseInput());

    expect(outcome.resolved).toEqual(['item-image']);
    expect(h.cleanLeakedText).toHaveBeenCalledTimes(1);
    expect(h.cleanLeakedText).toHaveBeenCalledWith(
      expect.objectContaining({
        subject: 'Snickers',
        leakedEvidence: 'SNICKERS text printed on wrapper',
      }),
    );
    expect(outcome.set['draft.media']).toEqual({
      type: 'image',
      assets: [{ url: 'https://cdn.akwaan.test/engine/cleaned.png' }],
    });
    const plan = outcome.set.mediaPlan as Array<{
      provenance?: { acquisition?: string; provider?: string; model?: string };
      visualCheck?: MediaVisualCheck;
    }>;
    expect(plan[0]?.provenance?.acquisition).toBe('edit');
    expect(plan[0]?.provenance?.provider).toBe(GEMINI_IMAGE_CLEAN_PROVIDER);
    expect(plan[0]?.provenance?.model).toBe('gemini-2.5-flash-image');
    expect(plan[0]?.visualCheck?.status).toBe('clear');
  });

  it('rejects the edited image if post-edit visual check still sees leaked text', async () => {
    const h = makeHarness({
      candidates: [discovered()],
      visualCheck: () => ({
        status: 'leaks',
        evidence: 'SNICKERS still partially readable',
        hasReadableText: true,
      }),
    });

    const outcome = await h.service.enrich(baseInput());

    expect(h.cleanLeakedText).toHaveBeenCalledTimes(1);
    expect(outcome.resolved).toEqual([]);
    expect(outcome.unresolved).toEqual(['item-image']);
  });

  it('never invokes Gemini for off-subject images (only leaks)', async () => {
    const h = makeHarness({
      candidates: [discovered()],
      visualCheck: () => ({ status: 'off-subject', evidence: 'Wrong item' }),
    });

    const outcome = await h.service.enrich(baseInput());

    expect(h.cleanLeakedText).not.toHaveBeenCalled();
    expect(outcome.resolved).toEqual([]);
  });

  it('enforces the per-job cap so one batch cannot overspend the budget', async () => {
    const h = makeHarness({
      candidates: [discovered()],
      cleanerMaxPerJob: 1,
      visualCheck: (url) =>
        url.includes('cleaned.png')
          ? { status: 'clear' }
          : {
              status: 'leaks',
              evidence: 'Logo visible',
              hasReadableText: true,
            },
    });

    const first = await h.service.enrich(baseInput('job-cap', 'cand-1'));
    const second = await h.service.enrich(baseInput('job-cap', 'cand-2'));

    expect(first.resolved).toEqual(['item-image']);
    expect(second.resolved).toEqual([]);
    expect(h.cleanLeakedText).toHaveBeenCalledTimes(1);
  });

  it('reserves the clean against the job before sending it, and settles one image', async () => {
    const h = makeHarness({
      candidates: [discovered()],
      visualCheck: (url) =>
        url.includes('cleaned.png')
          ? { status: 'clear' }
          : { status: 'leaks', evidence: 'SNICKERS', hasReadableText: true },
    });

    await h.service.enrich(baseInput('job-9', 'cand-9'));

    expect(h.reserve).toHaveBeenCalledWith(
      expect.objectContaining({
        reservationId: 'job-9:cand-9:gemini-clean',
        jobId: 'job-9',
        stage: 'media_edit',
        provider: GEMINI_IMAGE_CLEAN_PROVIDER,
        model: 'gemini-2.5-flash-image',
        expected: { images: 1 },
      }),
    );
    expect(h.reserve.mock.invocationCallOrder[0]).toBeLessThan(
      h.cleanLeakedText.mock.invocationCallOrder[0],
    );
    expect(h.settle).toHaveBeenCalledWith({
      reservationId: 'job-9:cand-9:gemini-clean',
      imageCount: 1,
    });
  });

  it('sends nothing when the budget refuses (no price, or the cap is spent)', async () => {
    const h = makeHarness({
      candidates: [discovered()],
      budget: async () => {
        throw new Error('PRICING_UNAVAILABLE');
      },
      visualCheck: () => ({
        status: 'leaks',
        evidence: 'SNICKERS',
        hasReadableText: true,
      }),
    });

    const outcome = await h.service.enrich(baseInput());

    expect(h.reserve).toHaveBeenCalledTimes(1);
    expect(h.cleanLeakedText).not.toHaveBeenCalled();
    expect(outcome.resolved).toEqual([]);
  });

  it('sends nothing without a budget service or a job to charge', async () => {
    const leak = () => ({
      status: 'leaks' as const,
      evidence: 'SNICKERS',
      hasReadableText: true,
    });
    const unbudgeted = makeHarness({
      candidates: [discovered()],
      budget: false,
      visualCheck: leak,
    });
    await unbudgeted.service.enrich(baseInput());
    expect(unbudgeted.cleanLeakedText).not.toHaveBeenCalled();

    const jobless = makeHarness({
      candidates: [discovered()],
      visualCheck: leak,
    });
    const input = baseInput();
    await jobless.service.enrich({
      ...input,
      check: { ...input.check, jobId: undefined as unknown as string },
    });
    expect(jobless.cleanLeakedText).not.toHaveBeenCalled();
  });

  it('settles a failed clean as billable, since the edit may have run', async () => {
    const h = makeHarness({
      candidates: [discovered()],
      cleanerFn: jest.fn(async () => {
        throw new Error('socket hang up');
      }),
      visualCheck: () => ({
        status: 'leaks',
        evidence: 'SNICKERS',
        hasReadableText: true,
      }),
    });

    const outcome = await h.service.enrich(baseInput('job-f', 'cand-f'));

    expect(h.settle).toHaveBeenCalledWith({
      reservationId: 'job-f:cand-f:gemini-clean',
      timedOut: true,
    });
    expect(outcome.resolved).toEqual([]);
  });

  it('never pays to clean a leak that is shown, not written', async () => {
    // The must-not-show item is in the picture, with no writing: removing
    // text cannot fix it.
    const h = makeHarness({
      candidates: [discovered()],
      visualCheck: () => ({
        status: 'leaks',
        evidence: 'the wrapper itself is the forbidden item',
        hasReadableText: false,
      }),
    });

    await h.service.enrich(baseInput());

    expect(h.reserve).not.toHaveBeenCalled();
    expect(h.cleanLeakedText).not.toHaveBeenCalled();
  });

  it('never pays to clean a leaking picture of something else', async () => {
    const h = makeHarness({
      candidates: [discovered()],
      visualCheck: () => ({
        status: 'leaks',
        evidence: 'TWIX printed on wrapper',
        hasReadableText: true,
        depictsSubject: false,
      }),
    });

    await h.service.enrich(baseInput());

    expect(h.reserve).not.toHaveBeenCalled();
    expect(h.cleanLeakedText).not.toHaveBeenCalled();
  });

  it('cleans the leaking picture confirmed to show the subject before an unconfirmed one', async () => {
    const unsure = discovered({
      downloadUrl: 'https://images.example.com/unsure.jpg',
      originalUrl: 'https://images.example.com/unsure.jpg',
      title: 'chocolate bar',
    });
    const confirmed = discovered({
      rank: 2,
      downloadUrl: 'https://images.example.com/confirmed.jpg',
      originalUrl: 'https://images.example.com/confirmed.jpg',
    });
    const h = makeHarness({
      candidates: [unsure, confirmed],
      visualCheck: (url) =>
        url.includes('cleaned.png')
          ? { status: 'clear' }
          : url.includes('confirmed')
            ? {
                status: 'leaks',
                evidence: 'SNICKERS',
                hasReadableText: true,
                depictsSubject: true,
              }
            : { status: 'leaks', evidence: 'SNICKERS', hasReadableText: true },
    });

    await h.service.enrich(baseInput());

    expect(h.cleanLeakedText).toHaveBeenCalledTimes(1);
    expect(h.ingestion.ingestRemote).toHaveBeenLastCalledWith(
      expect.objectContaining({
        url: 'https://images.example.com/confirmed.jpg',
      }),
    );
  });
});

describe('a place photo is never cleaned of its writing', () => {
  it('leaves the slot empty when every licensed photo shows the answer', async () => {
    const { service, cleanLeakedText, reserve } = makeHarness({
      candidates: [
        discovered({
          title: 'Mount Fuji sign.jpg',
          licence: { name: 'CC0', url: null, attributionRequired: false },
        }),
      ],
      visualCheck: () => ({
        status: 'leaks',
        hasReadableText: true,
        depictsSubject: true,
      }),
    });
    const outcome = await service.enrich({
      ...baseInput(),
      mechanicKey: 'travel-call',
      scopeKey: 'east-asia',
      mediaPlan: [
        {
          slotKey: 'place-photo',
          purpose: 'gameplay' as const,
          required: true,
          status: 'planned' as const,
        },
      ],
      authoring: {
        mediaIntent: {
          slotKey: 'place-photo',
          subject: 'Mount Fuji',
          kind: 'place',
          mustNotShow: [],
          placePhoto: true,
        },
      },
    } as never);
    expect(outcome.resolved).toEqual([]);
    expect(cleanLeakedText).not.toHaveBeenCalled();
    expect(reserve).not.toHaveBeenCalled();
  });
});

describe('a real logo or product (realPicture)', () => {
  it('has only its written name painted over, and is looked at again', async () => {
    const h = makeHarness({
      candidates: [discovered()],
      visualCheck: (url) =>
        url.includes('cleaned')
          ? { status: 'off-subject', evidence: 'redrawn' }
          : {
              status: 'leaks',
              hasReadableText: true,
              depictsSubject: true,
              cleanable: true,
            },
    });
    const base = baseInput();
    const outcome = await h.service.enrich({
      ...base,
      authoring: {
        mediaIntent: { ...base.authoring.mediaIntent, realPicture: true },
      },
    });
    expect(h.cleanLeakedText).toHaveBeenCalledWith(
      expect.objectContaining({ nameOnly: true }),
    );
    // The edit changed the mark: it is not the real picture any more.
    expect(outcome.resolved).toEqual([]);
  });

  // Job kk1230-brands-bomb: 7 edits, 1.05 SAR, no usable picture.
  describe('what is worth a paid edit (kk1230-brands-bomb)', () => {
    const bag = (candidateId: string, slotIndex?: number) => {
      const base = baseInput('kk1230', candidateId);
      return {
        ...base,
        authoring: {
          mediaIntent: { ...base.authoring.mediaIntent, realPicture: true },
          ...(slotIndex === undefined ? {} : { assignedSlot: { slotIndex } }),
        },
      };
    };
    const named = (cleanable?: boolean): MediaVisualCheck => ({
      status: 'leaks',
      hasReadableText: true,
      depictsSubject: true,
      ...(cleanable === undefined ? {} : { cleanable }),
    });

    it.each([
      ['a HERMÈS bag for the answer Tiffany', named(false)],
      ['a look that never answered', named()],
    ])('pays nothing for %s', async (_case, verdict) => {
      const h = makeHarness({
        candidates: [discovered()],
        visualCheck: () => verdict,
      });
      await h.service.enrich(bag('q1'));
      expect(h.reserve).not.toHaveBeenCalled();
      expect(h.cleanLeakedText).not.toHaveBeenCalled();
    });

    it('takes a refusal as final: no retry, no second picture, no edit for its replacement', async () => {
      const h = makeHarness({
        candidates: [
          discovered(),
          discovered({
            rank: 2,
            downloadUrl: 'https://images.example.com/second.jpg',
            originalUrl: 'https://images.example.com/second.jpg',
          }),
        ],
        visualCheck: () => named(true),
        cleanerFn: jest.fn(async () => {
          throw new MediaProviderError(
            'GEMINI_IMAGE_CLEAN_HTTP_ERROR',
            '403 SAFETY',
            undefined,
            true,
          );
        }),
      });

      const first = await h.service.enrich(bag('q1', 3));
      await h.service.enrich({ ...bag('q1', 3), retryAfter: first.tried });
      await h.service.enrich(bag('q1-replacement', 3));
      expect(h.cleanLeakedText).toHaveBeenCalledTimes(1);
      expect(h.settle).toHaveBeenCalledWith({
        reservationId: 'kk1230:slot-3:gemini-clean',
        providerRejected: true,
      });

      // Another question of the batch still has its own.
      await h.service.enrich(bag('q2', 4));
      expect(h.cleanLeakedText).toHaveBeenCalledTimes(2);
    });
  });
});
