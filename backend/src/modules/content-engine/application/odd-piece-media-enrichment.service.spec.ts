import { ConfigService } from '@nestjs/config';
import { Logger } from '@nestjs/common';
import { validateOddPieceHotspotPayload } from '../../world-content/domain/odd-piece-content.policy';
import { EnginePricingService } from '../domain/engine-pricing.service';
import {
  ImageEditingProvider,
  ImageSegmentationProvider,
  MediaDiscoveryCandidate,
  MediaDiscoveryProvider,
  MediaProviderError,
  OddPieceMediaIntent,
} from '../domain/media-acquisition.ports';
import { MediaVisualCheck } from '../domain/candidate-media-plan';
import { encodePng, RgbaImage } from '../domain/pixel-lock-compositor';
import { EngineImageIngestionService } from '../infrastructure/engine-image-ingestion.service';
import { ImageDownloadService } from '../../ai-agent/infrastructure/assets/image-download.service';
import { MediaVisualCheckService } from './media-visual-check.service';
import { OddPieceMediaEnrichmentService } from './odd-piece-media-enrichment.service';

const makeSolidPng = (
  width: number,
  height: number,
  rgba: [number, number, number, number],
): Buffer => {
  const data = new Uint8Array(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    data[i * 4] = rgba[0];
    data[i * 4 + 1] = rgba[1];
    data[i * 4 + 2] = rgba[2];
    data[i * 4 + 3] = rgba[3];
  }
  return encodePng({ width, height, data } as RgbaImage);
};

const makeRectMaskPng = (
  width: number,
  height: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
): Buffer => {
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const inside = x >= x0 && x < x1 && y >= y0 && y < y1;
      const v = inside ? 255 : 0;
      const idx = (y * width + x) * 4;
      data[idx] = v;
      data[idx + 1] = v;
      data[idx + 2] = v;
      data[idx + 3] = 255;
    }
  }
  return encodePng({ width, height, data });
};

const makeConfig = (values: Record<string, string | undefined>) =>
  ({
    get: (key: string) => values[key],
  }) as unknown as ConfigService;

const INTENT: OddPieceMediaIntent = {
  targetVehicleIdentity: 'bmw-m4-g82-2021',
  targetVehicleLabel: 'BMW M4 (G82)',
  intruderVehicleIdentity: 'mercedes-amg-c63-w205-2019',
  intruderVehicleLabel: 'Mercedes-AMG C63',
  intruderPartIdentity: 'front-grille',
  intruderPartLabel: 'الشبك الأمامي',
  viewType: 'exterior-front',
  targetSearchQuery: 'BMW M4 G82 2021 front exterior',
  intruderSearchQuery: 'Mercedes AMG C63 Panamericana grille',
  segmentationPrompt: 'front grille',
  editInstruction: 'Replace front grille with Mercedes-AMG Panamericana grille',
};

const PASSING_CHECK: MediaVisualCheck = {
  status: 'clear',
  evidence: 'Clear front exterior shot of BMW M4 G82 with grille visible.',
  oddPieceCheck: {
    showsTargetVehicle: true,
    generationMatches: true,
    viewMatches: true,
    partVisible: true,
    partFrameShare: 0.12,
    targetIsMainSubject: true,
    revealingText: false,
  },
};

const makeCandidate = (
  idx: number,
  overrides: Partial<MediaDiscoveryCandidate> = {},
): MediaDiscoveryCandidate => ({
  imageUrl: `https://upload.wikimedia.org/car-${idx}.png`,
  sourcePageUrl: `https://commons.wikimedia.org/wiki/File:Car-${idx}.png`,
  title: `File:Car-${idx}.png`,
  width: 1600,
  height: 1200,
  mimetype: 'image/png',
  licence: 'CC BY-SA 4.0',
  artist: 'Photographer',
  provider: 'wikimedia-commons',
  ...overrides,
});

describe('OddPieceMediaEnrichmentService', () => {
  const originalPng = makeSolidPng(100, 80, [40, 60, 80, 255]);
  // Edited image deliberately has different dimensions & shifted background to
  // prove Pixel-Lock resizes and restores background pixels verbatim!
  const editedPng = makeSolidPng(120, 96, [220, 40, 30, 255]);
  const validMaskPng = makeRectMaskPng(100, 80, 30, 20, 65, 55);
  const tinyMaskPng = makeRectMaskPng(100, 80, 48, 48, 50, 50);

  const buildHarness = (
    envOverrides: Record<string, string | undefined> = {},
    overrides: {
      maskPng?: Buffer;
      editedBytes?: Buffer;
      discovery?: MediaDiscoveryProvider;
      editing?: ImageEditingProvider;
      segmentation?: ImageSegmentationProvider;
      visualCheck?:
        | Pick<MediaVisualCheckService, 'isAvailable' | 'checkOddPieceOriginal'>
        | null;
      downloader?: ImageDownloadService;
    } = {},
  ) => {
    const pricingMap = JSON.stringify({
      'fal/grounded-sam-2': { perImageMicros: 20_000 },
      'openrouter/gemini-2.5-flash-image': { perImageMicros: 150_000 },
    });
    const config = makeConfig({
      CONTENT_ENGINE_ENABLED: 'true',
      ENGINE_MEDIA_ENRICHMENT_ENABLED: 'true',
      ENGINE_IMAGE_SEGMENTATION_ENABLED: 'true',
      ENGINE_IMAGE_EDITING_ENABLED: 'true',
      ENGINE_MODEL_PRICING: pricingMap,
      ...envOverrides,
    });
    const pricing = new EnginePricingService(config);

    let ingestCounter = 0;
    const ingestion = {
      ingestBytes: jest.fn(async ({ bytes, acquisition, provenance }) => {
        ingestCounter += 1;
        const hash = `abc${ingestCounter}`.padEnd(64, '0');
        return {
          status: 'resolved' as const,
          asset: {
            url: `/uploads/world-content/content-items/engine-${hash}.png`,
            mimetype: 'image/png',
            width: 100,
            height: 80,
            sha256: hash,
          },
          provenance: { acquisition, ...provenance },
          rights: { status: 'UNKNOWN' as const, source: 'unrecorded' as const },
          storage: {
            objectKey: `world-content/content-items/engine-${hash}.png`,
            mirrored: true,
            reusedLocalFile: false,
          },
        };
      }),
    } as unknown as EngineImageIngestionService;

    const downloader =
      overrides.downloader ??
      ({
        fetchImage: jest.fn(async (url: string) => ({
          bytes: originalPng,
          image: {
            mimetype: 'image/png' as const,
            extension: '.png' as const,
            width: 100,
            height: 80,
          },
          requestedUrl: url,
          finalUrl: url,
          redirects: [],
          contentType: 'image/png',
        })),
      } as unknown as ImageDownloadService);

    const discovery: MediaDiscoveryProvider = overrides.discovery ?? {
      providerName: 'wikimedia-commons',
      discoverImages: jest.fn(async () => [
        {
          imageUrl: 'https://upload.wikimedia.org/car.png',
          sourcePageUrl: 'https://commons.wikimedia.org/wiki/File:Car.png',
          title: 'File:Car.png',
          width: 1600,
          height: 1200,
          mimetype: 'image/png',
          licence: 'CC BY-SA 4.0',
          artist: 'Photographer',
          provider: 'wikimedia-commons',
        },
      ]),
    };

    const segmentation: ImageSegmentationProvider = overrides.segmentation ?? {
      providerName: 'fal',
      modelName: 'grounded-sam-2',
      segmentPart: jest.fn(async () => ({
        maskPngBytes: overrides.maskPng ?? validMaskPng,
        width: 100,
        height: 80,
        confidence: 0.94,
        provider: 'fal',
        model: 'grounded-sam-2',
      })),
    };

    const editing: ImageEditingProvider = overrides.editing ?? {
      providerName: 'openrouter',
      modelName: 'gemini-2.5-flash-image',
      editImage: jest.fn(async () => ({
        imageBytes: overrides.editedBytes ?? editedPng,
        mimetype: 'image/png',
        provider: 'openrouter',
        model: 'gemini-2.5-flash-image',
      })),
    };

    const visualCheck =
      overrides.visualCheck === null
        ? undefined
        : (overrides.visualCheck ?? {
            isAvailable: jest.fn(() => true),
            checkOddPieceOriginal: jest.fn(async () => PASSING_CHECK),
          });

    const service = new OddPieceMediaEnrichmentService(
      config,
      ingestion,
      downloader,
      pricing,
      discovery,
      segmentation,
      editing,
      visualCheck as unknown as MediaVisualCheckService | undefined,
    );

    return {
      service,
      discovery,
      segmentation,
      editing,
      ingestion,
      downloader,
      visualCheck,
    };
  };

  it('runs full cloud pipeline (discover -> segment -> polygon -> edit -> pixel-lock -> QA) and produces a canonical V2 payload with 0 issues', async () => {
    const { service, editing } = buildHarness();

    const outcome = await service.enrichCandidate({
      candidateId: 'cand-1',
      jobId: 'job-1',
      scopeKey: 'german-cars',
      intent: INTENT,
    });

    expect(outcome.changed).toBe(true);
    expect(outcome.estimatedCostMicros).toBe(170_000);
    expect(outcome.mediaPlan).toHaveLength(2);
    expect(
      outcome.mediaPlan.every((slot) => slot.status === 'resolved'),
    ).toBe(true);
    expect(editing.editImage).toHaveBeenCalledWith(
      expect.objectContaining({
        referenceImageBytes: expect.any(Buffer),
        editedRegion: 'front-grille',
      }),
    );

    const payload = {
      variant: 'odd-piece' as const,
      version: 2 as const,
      difficulty: 'medium' as const,
      targetVehicleIdentity: INTENT.targetVehicleIdentity,
      targetVehicleLabel: INTENT.targetVehicleLabel,
      intruderVehicleIdentity: INTENT.intruderVehicleIdentity,
      intruderVehicleLabel: INTENT.intruderVehicleLabel,
      intruderPartIdentity: INTENT.intruderPartIdentity,
      intruderPartLabel: INTENT.intruderPartLabel,
      originalImage: outcome.draftSetPatch[
        'draft.mechanicPayload.originalImage'
      ] as never,
      modifiedImage: outcome.draftSetPatch[
        'draft.mechanicPayload.modifiedImage'
      ] as never,
      hotspot: outcome.draftSetPatch['draft.mechanicPayload.hotspot'] as never,
    };

    expect(validateOddPieceHotspotPayload(payload)).toEqual([]);
  });

  it('fails closed without calling providers when media enrichment flag is off', async () => {
    const { service, discovery, segmentation, editing } = buildHarness({
      ENGINE_MEDIA_ENRICHMENT_ENABLED: 'false',
    });

    const outcome = await service.enrichCandidate({
      candidateId: 'cand-2',
      jobId: 'job-1',
      intent: INTENT,
    });

    expect(outcome.changed).toBe(false);
    expect(outcome.warnings).toContain('MEDIA_ENRICHMENT_DISABLED');
    expect(discovery.discoverImages).not.toHaveBeenCalled();
    expect(segmentation.segmentPart).not.toHaveBeenCalled();
    expect(editing.editImage).not.toHaveBeenCalled();
  });

  it('fails closed before paid segmentation/editing when per-image pricing is missing', async () => {
    const { service, segmentation, editing } = buildHarness({
      ENGINE_MODEL_PRICING: '{}',
    });

    const outcome = await service.enrichCandidate({
      candidateId: 'cand-3',
      jobId: 'job-1',
      intent: INTENT,
    });

    expect(outcome.estimatedCostMicros).toBe(0);
    expect(segmentation.segmentPart).not.toHaveBeenCalled();
    expect(editing.editImage).not.toHaveBeenCalled();
    const modifiedSlot = outcome.mediaPlan.find(
      (s) => s.slotKey === 'modified-image',
    );
    expect(modifiedSlot?.status).toBe('failed');
    expect(modifiedSlot?.failureReason).toBe('MEDIA_PRICING_UNAVAILABLE');
  });

  it('aborts BEFORE paying for image editing when segmentation mask area is too small for mobile tap', async () => {
    const { service, segmentation, editing } = buildHarness(
      {},
      { maskPng: tinyMaskPng },
    );

    const outcome = await service.enrichCandidate({
      candidateId: 'cand-4',
      jobId: 'job-1',
      intent: INTENT,
    });

    expect(segmentation.segmentPart).toHaveBeenCalledTimes(1);
    expect(editing.editImage).not.toHaveBeenCalled();
    expect(outcome.estimatedCostMicros).toBe(20_000);
    const modifiedSlot = outcome.mediaPlan.find(
      (s) => s.slotKey === 'modified-image',
    );
    expect(modifiedSlot?.status).toBe('failed');
    expect(modifiedSlot?.failureReason).toBe('MASK_AREA_TOO_SMALL');
  });

  it('never overwrites a human-settled original-image slot', async () => {
    const { service, discovery } = buildHarness();

    const outcome = await service.enrichCandidate({
      candidateId: 'cand-5',
      jobId: 'job-1',
      intent: { ...INTENT, intruderSearchQuery: undefined },
      existingOriginalBytes: originalPng,
      existingOriginalMimetype: 'image/png',
      mediaPlan: [
        {
          slotKey: 'original-image',
          purpose: 'gameplay',
          required: true,
          status: 'resolved',
          asset: {
            url: '/uploads/world-content/content-items/engine-human.png',
            width: 100,
            height: 80,
          },
          provenance: {
            acquisition: 'upload',
            provider: 'admin-upload',
            sourceUrl: 'https://example.com/human-car.png',
          },
        },
      ],
    });

    expect(discovery.discoverImages).not.toHaveBeenCalled();
    expect(
      outcome.mediaPlan.find((s) => s.slotKey === 'original-image')?.asset?.url,
    ).toBe('/uploads/world-content/content-items/engine-human.png');
    expect(
      outcome.mediaPlan.find((s) => s.slotKey === 'modified-image')?.status,
    ).toBe('resolved');
  });

  it('retries a search that finds nothing in looser forms, keeping the car and the angle', async () => {
    const found = {
      imageUrl: 'https://upload.wikimedia.org/car.png',
      sourcePageUrl: 'https://commons.wikimedia.org/wiki/File:Car.png',
      title: 'File:Car.png',
      width: 1600,
      height: 1200,
      mimetype: 'image/png',
      licence: 'CC BY-SA 4.0',
      artist: 'Photographer',
      provider: 'wikimedia-commons',
    };
    const discoverImages = jest
      .fn()
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([found]);
    const { service } = buildHarness(
      {},
      { discovery: { providerName: 'wikimedia-commons', discoverImages } },
    );

    const outcome = await service.enrichCandidate({
      candidateId: 'cand-6',
      jobId: 'job-1',
      intent: {
        ...INTENT,
        viewType: 'exterior-side',
        targetVehicleIdentity: 'jeep-grand-cherokee-wk2-2011',
        targetSearchQuery: 'Jeep Grand Cherokee WK2 side profile photograph',
      },
      mediaPlan: [],
    });

    // The third call, if any, is the intruder's reference search.
    expect(
      discoverImages.mock.calls.slice(0, 2).map(([q]) => q.query),
    ).toEqual([
      'Jeep Grand Cherokee WK2 side profile photograph',
      'Jeep Grand Cherokee WK2 side',
    ]);
    expect(
      outcome.mediaPlan.find((s) => s.slotKey === 'original-image')?.status,
    ).toBe('resolved');
  });

  it('reports no candidates only after every search form came back empty', async () => {
    const discoverImages = jest.fn().mockResolvedValue([]);
    const { service } = buildHarness(
      {},
      { discovery: { providerName: 'wikimedia-commons', discoverImages } },
    );

    const outcome = await service.enrichCandidate({
      candidateId: 'cand-7',
      jobId: 'job-1',
      intent: {
        ...INTENT,
        viewType: 'interior-cockpit',
        targetVehicleIdentity: 'ford-mustang-s550-2015',
        targetSearchQuery: 'Ford Mustang S550 interior dashboard photograph',
      },
      mediaPlan: [],
    });

    expect(discoverImages.mock.calls.map(([q]) => q.query)).toEqual([
      'Ford Mustang S550 interior dashboard photograph',
      'Ford Mustang S550 interior dashboard',
      'ford mustang s550 interior',
      'ford mustang s550 dashboard',
      'ford mustang s550 cockpit',
    ]);
    expect(
      outcome.mediaPlan.find((s) => s.slotKey === 'original-image'),
    ).toMatchObject({
      status: 'failed',
      failureReason: 'MEDIA_DISCOVERY_NO_CANDIDATES',
    });
  });

  it('collects candidates across all discovery queries, deduplicates by URL, prioritizes matching titles, drops wrong-view titles, and picks the first passing photo', async () => {
    const discoverImages = jest
      .fn()
      .mockResolvedValueOnce([
        makeCandidate(1, { title: 'File:Ford_F-150_front.jpg' }), // dropped for interior
        makeCandidate(2, { title: 'File:Ford_F-150_plain.jpg' }), // neutral -> checked after matching titles
        makeCandidate(3, { title: 'File:Ford_F-150_dashboard.jpg' }), // matching -> checked 1st
      ])
      .mockResolvedValueOnce([
        makeCandidate(2, { title: 'File:Ford_F-150_plain.jpg' }), // duplicate of query 1
        makeCandidate(4, { title: 'File:Ford_F-150_cockpit.jpg' }), // matching -> checked 2nd
      ])
      .mockResolvedValueOnce([
        makeCandidate(5, { title: 'File:Ford_F-150_interior.jpg' }), // matching -> checked 3rd
      ])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([]);

    const checkOddPieceOriginal = jest
      .fn()
      .mockResolvedValueOnce({
        status: 'off-subject',
        evidence: 'wrong vehicle — museum interior in Manila',
      })
      .mockResolvedValueOnce({
        status: 'off-subject',
        evidence: 'wrong generation — 1969 truck instead of 2021',
      })
      .mockResolvedValueOnce(PASSING_CHECK);

    const { service, downloader, segmentation, editing } = buildHarness(
      {},
      {
        discovery: { providerName: 'wikimedia-commons', discoverImages },
        visualCheck: {
          isAvailable: jest.fn(() => true),
          checkOddPieceOriginal,
        },
      },
    );

    const outcome = await service.enrichCandidate({
      candidateId: 'cand-vision-pick',
      jobId: 'job-1',
      intent: {
        ...INTENT,
        viewType: 'interior-cockpit',
        targetVehicleIdentity: 'ford-f150-2021',
        targetSearchQuery: 'Ford F-150 2021 interior photograph',
        intruderSearchQuery: undefined,
      },
      mediaPlan: [],
    });

    // Ran all 5 interior queries to collect candidates (not stopping after query 1)
    expect(discoverImages).toHaveBeenCalledTimes(5);
    // Checked matching-title candidates 3, 4 (rejected) then 5 (accepted); never downloaded dropped candidate 1 or neutral candidate 2
    expect(checkOddPieceOriginal).toHaveBeenCalledTimes(3);
    expect(
      (downloader.fetchImage as jest.Mock).mock.calls.map(([u]) => u),
    ).toEqual([
      'https://upload.wikimedia.org/car-3.png',
      'https://upload.wikimedia.org/car-4.png',
      'https://upload.wikimedia.org/car-5.png',
    ]);

    const origSlot = outcome.mediaPlan.find(
      (s) => s.slotKey === 'original-image',
    );
    expect(origSlot?.status).toBe('resolved');
    expect(origSlot?.provenance?.sourceUrl).toBe(
      'https://commons.wikimedia.org/wiki/File:Car-5.png',
    );
    expect(origSlot?.visualCheck).toEqual(PASSING_CHECK);
    expect(segmentation.segmentPart).toHaveBeenCalledTimes(1);
    expect(editing.editImage).toHaveBeenCalledTimes(1);
  });

  it('caps collected candidates at 16 across queries and stops paid vision checks at 10 (download failures do not count)', async () => {
    const batch1 = Array.from({ length: 8 }, (_, i) => makeCandidate(i + 1));
    const batch2 = [
      makeCandidate(8), // duplicate
      ...Array.from({ length: 8 }, (_, i) => makeCandidate(i + 9)),
    ]; // brings unique total to 16 (car-1..car-16)
    const batch3 = [makeCandidate(17), makeCandidate(18)]; // must not be queried once 16 collected

    const discoverImages = jest
      .fn()
      .mockResolvedValueOnce(batch1)
      .mockResolvedValueOnce(batch2)
      .mockResolvedValueOnce(batch3);

    // First 2 downloads fail -> must NOT count toward the 10 vision-check cap
    let downloadAttempt = 0;
    const downloader = {
      fetchImage: jest.fn(async (url: string) => {
        downloadAttempt += 1;
        if (downloadAttempt <= 2) {
          throw new Error('HTTP 503');
        }
        return {
          bytes: originalPng,
          image: {
            mimetype: 'image/png' as const,
            extension: '.png' as const,
            width: 100,
            height: 80,
          },
          requestedUrl: url,
          finalUrl: url,
          redirects: [],
          contentType: 'image/png',
        };
      }),
    } as unknown as ImageDownloadService;

    const checkOddPieceOriginal = jest.fn(async ({ reservationKey }) => ({
      status: 'off-subject' as const,
      evidence: `wrong view (${reservationKey})`,
    }));

    const { service, segmentation, editing } = buildHarness(
      {},
      {
        discovery: { providerName: 'wikimedia-commons', discoverImages },
        downloader,
        visualCheck: {
          isAvailable: jest.fn(() => true),
          checkOddPieceOriginal,
        },
      },
    );

    const outcome = await service.enrichCandidate({
      candidateId: 'cand-none-pass',
      jobId: 'job-1',
      intent: {
        ...INTENT,
        viewType: 'interior-cockpit',
        targetVehicleIdentity: 'ford-f150-2021',
        targetSearchQuery: 'Ford F-150 2021 interior photograph',
        intruderSearchQuery: undefined,
      },
      mediaPlan: [],
    });

    // Stopped discovery as soon as 16 unique candidates were collected (after query 2)
    expect(discoverImages).toHaveBeenCalledTimes(2);
    // 2 failed downloads + 10 successful downloads that were vision-checked = 12 fetches, 10 paid vision checks
    expect(downloader.fetchImage).toHaveBeenCalledTimes(12);
    expect(checkOddPieceOriginal).toHaveBeenCalledTimes(10);
    expect(segmentation.segmentPart).not.toHaveBeenCalled();
    expect(editing.editImage).not.toHaveBeenCalled();
    expect(outcome.estimatedCostMicros).toBe(0);

    const origSlot = outcome.mediaPlan.find(
      (s) => s.slotKey === 'original-image',
    );
    expect(origSlot).toMatchObject({
      status: 'failed',
      failureReason: 'ODD_PIECE_NO_MATCHING_PHOTO',
    });
    expect(origSlot?.failureDetail).toContain('wrong view');
    expect((origSlot?.failureDetail ?? '').length).toBeLessThanOrEqual(300);
  });

  it('fails with ODD_PIECE_NO_MATCHING_PHOTO without downloads or vision checks when all discovered titles name a wrong view', async () => {
    const discoverImages = jest
      .fn()
      .mockResolvedValue([
        makeCandidate(1, { title: 'File:Corvette_front.jpg' }),
        makeCandidate(2, { title: 'File:Corvette_interior.jpg' }),
      ]);
    const checkOddPieceOriginal = jest.fn();

    const { service, downloader, segmentation, editing } = buildHarness(
      {},
      {
        discovery: { providerName: 'wikimedia-commons', discoverImages },
        visualCheck: {
          isAvailable: jest.fn(() => true),
          checkOddPieceOriginal,
        },
      },
    );

    const outcome = await service.enrichCandidate({
      candidateId: 'cand-all-dropped',
      jobId: 'job-1',
      intent: {
        ...INTENT,
        viewType: 'exterior-rear',
        targetVehicleIdentity: 'chevrolet-corvette-c8-2020',
        targetSearchQuery: 'Chevrolet Corvette C8 rear',
        intruderSearchQuery: undefined,
      },
      mediaPlan: [],
    });

    expect(downloader.fetchImage).not.toHaveBeenCalled();
    expect(checkOddPieceOriginal).not.toHaveBeenCalled();
    expect(segmentation.segmentPart).not.toHaveBeenCalled();
    expect(editing.editImage).not.toHaveBeenCalled();
    const origSlot = outcome.mediaPlan.find(
      (s) => s.slotKey === 'original-image',
    );
    expect(origSlot).toMatchObject({
      status: 'failed',
      failureReason: 'ODD_PIECE_NO_MATCHING_PHOTO',
    });
    expect(origSlot?.failureDetail).toContain('wrong view in file title');
  });

  it('fails closed with ODD_PIECE_PHOTO_CHECK_UNAVAILABLE when vision check is disabled or missing, making no paid calls', async () => {
    for (const visualCheck of [
      null,
      {
        isAvailable: jest.fn(() => false),
        checkOddPieceOriginal: jest.fn(),
      },
    ]) {
      const { service, discovery, segmentation, editing } = buildHarness(
        {},
        { visualCheck },
      );

      const outcome = await service.enrichCandidate({
        candidateId: 'cand-check-off',
        jobId: 'job-1',
        intent: INTENT,
      });

      expect(outcome.estimatedCostMicros).toBe(0);
      expect(discovery.discoverImages).not.toHaveBeenCalled();
      expect(segmentation.segmentPart).not.toHaveBeenCalled();
      expect(editing.editImage).not.toHaveBeenCalled();
      expect(
        outcome.mediaPlan.find((s) => s.slotKey === 'original-image'),
      ).toMatchObject({
        status: 'failed',
        failureReason: 'ODD_PIECE_PHOTO_CHECK_UNAVAILABLE',
      });
    }
  });

  it('fails closed with ODD_PIECE_PHOTO_CHECK_UNAVAILABLE when every vision check returns unchecked (never uses unchecked photo)', async () => {
    const checkOddPieceOriginal = jest.fn(async () => ({
      status: 'unchecked' as const,
    }));
    const { service, segmentation, editing } = buildHarness(
      {},
      {
        visualCheck: {
          isAvailable: jest.fn(() => true),
          checkOddPieceOriginal,
        },
      },
    );

    const outcome = await service.enrichCandidate({
      candidateId: 'cand-unchecked',
      jobId: 'job-1',
      intent: INTENT,
    });

    expect(outcome.estimatedCostMicros).toBe(0);
    expect(segmentation.segmentPart).not.toHaveBeenCalled();
    expect(editing.editImage).not.toHaveBeenCalled();
    expect(
      outcome.mediaPlan.find((s) => s.slotKey === 'original-image'),
    ).toMatchObject({
      status: 'failed',
      failureReason: 'ODD_PIECE_PHOTO_CHECK_UNAVAILABLE',
    });
  });

  it('logs failed slots and stores sanitized failureDetail (stripping data URIs and keys) on provider error', async () => {
    const warnSpy = jest
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => undefined);
    try {
      const editing: ImageEditingProvider = {
        providerName: 'fal',
        modelName: 'fal-ai/flux-pro/v1/fill',
        editImage: jest.fn(async () => {
          throw new MediaProviderError(
            'IMAGE_EDIT_HTTP_ERROR',
            'Image editing provider responded 422: bad image data:image/jpeg;base64,AAAA1234BBBB and Authorization: Bearer sk-or-v1-secret123456789',
          );
        }),
      };

      const { service } = buildHarness(
        {
          ENGINE_MODEL_PRICING: JSON.stringify({
            'fal/grounded-sam-2': { perImageMicros: 20_000 },
            'fal/fal-ai/flux-pro/v1/fill': { perImageMicros: 150_000 },
          }),
        },
        { editing },
      );

      const outcome = await service.enrichCandidate({
        candidateId: 'cand-edit-fail',
        jobId: 'job-99',
        intent: { ...INTENT, intruderSearchQuery: undefined },
      });

      const modifiedSlot = outcome.mediaPlan.find(
        (s) => s.slotKey === 'modified-image',
      );
      expect(modifiedSlot).toMatchObject({
        status: 'failed',
        failureReason: 'IMAGE_EDIT_HTTP_ERROR',
      });
      expect(modifiedSlot?.failureDetail).toContain('422');
      expect(modifiedSlot?.failureDetail).not.toContain('data:image/jpeg');
      expect(modifiedSlot?.failureDetail).not.toContain('AAAA1234BBBB');
      expect(modifiedSlot?.failureDetail).not.toContain(
        'sk-or-v1-secret123456789',
      );
      expect((modifiedSlot?.failureDetail ?? '').length).toBeLessThanOrEqual(
        300,
      );

      expect(warnSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          event: 'engine_odd_piece_slot_failed',
          jobId: 'job-99',
          candidateId: 'cand-edit-fail',
          slotKey: 'modified-image',
          code: 'IMAGE_EDIT_HTTP_ERROR',
        }),
      );
    } finally {
      warnSpy.mockRestore();
    }
  });
});
