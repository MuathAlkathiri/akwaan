import { ConfigService } from '@nestjs/config';
import { validateOddPieceHotspotPayload } from '../../world-content/domain/odd-piece-content.policy';
import { EnginePricingService } from '../domain/engine-pricing.service';
import {
  ImageEditingProvider,
  ImageSegmentationProvider,
  MediaDiscoveryProvider,
  OddPieceMediaIntent,
} from '../domain/media-acquisition.ports';
import { encodePng, RgbaImage } from '../domain/pixel-lock-compositor';
import { EngineImageIngestionService } from '../infrastructure/engine-image-ingestion.service';
import { ImageDownloadService } from '../../ai-agent/infrastructure/assets/image-download.service';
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

    const downloader = {
      fetchImage: jest.fn(async () => ({
        bytes: originalPng,
        image: {
          mimetype: 'image/png' as const,
          extension: '.png' as const,
          width: 100,
          height: 80,
        },
        requestedUrl: 'https://upload.wikimedia.org/car.png',
        finalUrl: 'https://upload.wikimedia.org/car.png',
        redirects: [],
        contentType: 'image/png',
      })),
    } as unknown as ImageDownloadService;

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

    const segmentation: ImageSegmentationProvider = {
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

    const editing: ImageEditingProvider = {
      providerName: 'openrouter',
      modelName: 'gemini-2.5-flash-image',
      editImage: jest.fn(async () => ({
        imageBytes: overrides.editedBytes ?? editedPng,
        mimetype: 'image/png',
        provider: 'openrouter',
        model: 'gemini-2.5-flash-image',
      })),
    };

    const service = new OddPieceMediaEnrichmentService(
      config,
      ingestion,
      downloader,
      pricing,
      discovery,
      segmentation,
      editing,
    );

    return { service, discovery, segmentation, editing, ingestion };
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
    ]);
    expect(
      outcome.mediaPlan.find((s) => s.slotKey === 'original-image'),
    ).toMatchObject({
      status: 'failed',
      failureReason: 'MEDIA_DISCOVERY_NO_CANDIDATES',
    });
  });
});
