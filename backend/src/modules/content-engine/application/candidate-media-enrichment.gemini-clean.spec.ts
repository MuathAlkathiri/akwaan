import { CandidateMediaEnrichmentService } from './candidate-media-enrichment.service';
import { MediaDiscoveryService } from './media-discovery.service';
import { EngineImageIngestionService } from '../infrastructure/engine-image-ingestion.service';
import { MediaVisualCheckService } from './media-visual-check.service';
import {
  GEMINI_IMAGE_CLEAN_PROVIDER,
  GeminiImageTextCleanerProvider,
} from '../infrastructure/gemini-image-text-cleaner.provider';
import { DiscoveredMedia } from '../domain/media-discovery';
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
  );
  service.pause = async () => undefined;

  return { service, discovery, ingestion, visual, cleaner, cleanLeakedText };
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
          : { status: 'leaks', evidence: 'SNICKERS text printed on wrapper' },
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
          : { status: 'leaks', evidence: 'Logo visible' },
    });

    const first = await h.service.enrich(baseInput('job-cap', 'cand-1'));
    const second = await h.service.enrich(baseInput('job-cap', 'cand-2'));

    expect(first.resolved).toEqual(['item-image']);
    expect(second.resolved).toEqual([]);
    expect(h.cleanLeakedText).toHaveBeenCalledTimes(1);
  });
});
